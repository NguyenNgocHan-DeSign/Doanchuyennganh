import InvitePost from "../models/InvitePost.js";
import Group from "../models/Group.js";
import GroupJoinRequest from "../models/GroupJoinRequest.js";
import { moderateContentSimple } from "../lib/simpleModeration.js";
import { moderateContentWithGroq } from "../lib/groqModeration.js";
import { saveBase64Image } from "../middleware/upload.middleware.js";

// Simple in-memory cache để tránh gọi API nhiều lần cho cùng nội dung
// Cache sẽ tự động expire sau 5 phút
const moderationCache = new Map();

// Rate limiting phía client: giới hạn số request mỗi phút
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 200; // Tối thiểu 200ms giữa các request (5 requests/giây)

// Helper function để sleep
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Rate limiting: đảm bảo không gọi API quá nhanh
async function waitForRateLimit() {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    const waitTime = MIN_REQUEST_INTERVAL - timeSinceLastRequest;
    await sleep(waitTime);
  }
  
  lastRequestTime = Date.now();
}

// Gọi OpenAI Moderation API với retry logic cho lỗi 429
async function callOpenAIModerationAPI(apiKey, content, retryCount = 0, maxRetries = 5) {
  // Đợi rate limit phía client trước
  await waitForRateLimit();
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // Tăng timeout lên 30s
  
  try {
    const response = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        input: content.trim(),
      }),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    // Retry cho các lỗi tạm thời: 429 (rate limit) và 5xx (server errors)
    const isRetryableError = (response.status === 429) || (response.status >= 500 && response.status < 600);
    
    if (isRetryableError && retryCount < maxRetries) {
      // Đọc Retry-After header nếu có (thường có với lỗi 429)
      let retryAfter = response.headers.get('Retry-After');
      let waitTime;
      
      if (retryAfter) {
        // Retry-After có thể là số giây hoặc HTTP date
        const retryAfterSeconds = parseInt(retryAfter);
        if (!isNaN(retryAfterSeconds)) {
          waitTime = retryAfterSeconds * 1000;
        } else {
          // Nếu là HTTP date, tính toán thời gian chờ
          const retryDate = new Date(retryAfter);
          waitTime = Math.max(retryDate.getTime() - Date.now(), 0);
        }
        // Đảm bảo không chờ quá 5 phút
        waitTime = Math.min(waitTime, 5 * 60 * 1000);
      } else {
        // Exponential backoff với jitter: 2^retryCount giây, max 60 giây
        // Với lỗi 5xx, chờ lâu hơn một chút vì server có thể đang gặp sự cố
        const baseMultiplier = response.status >= 500 ? 1.5 : 1;
        const baseWait = Math.min(1000 * Math.pow(2, retryCount) * baseMultiplier, 60000);
        // Thêm jitter ngẫu nhiên ±20% để tránh thundering herd
        const jitter = baseWait * 0.2 * (Math.random() * 2 - 1);
        waitTime = Math.max(baseWait + jitter, 1000);
      }
      
      const errorType = response.status === 429 
        ? 'Rate limit (429)' 
        : `Server error (${response.status})`;
      console.log(`[InvitePost][Moderation] ⏳ ${errorType}. Đợi ${Math.round(waitTime/1000)}s trước khi retry (lần ${retryCount + 1}/${maxRetries})...`);
      await sleep(waitTime);
      
      return callOpenAIModerationAPI(apiKey, content, retryCount + 1, maxRetries);
    }
    
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

/**
 * Kiểm tra nội dung bằng Google Perspective API.
 * Vẫn sử dụng chiến lược "fail-closed" (chặn nếu có lỗi).
 */
async function moderateContentWithAI(content) {
  console.log("[Moderation-Perspective] Bắt đầu kiểm duyệt nội dung:", content?.substring(0, 100));
  
  const apiKey = process.env.PERSPECTIVE_API_KEY;

  // 1. Kiểm tra API Key
  if (!apiKey || apiKey.trim() === "") {
    console.error("[Moderation-Perspective] ❌ PERSPECTIVE_API_KEY không được cấu hình. Chặn bài đăng.");
    return { 
      isSensitive: true, 
      reason: "Lỗi hệ thống: Dịch vụ kiểm duyệt (P-API) chưa được cấu hình." 
    };
  }

  // 2. Kiểm tra nội dung rỗng
  if (!content || typeof content !== "string" || content.trim().length === 0) {
    return { isSensitive: false, reason: "" };
  }

  // 3. Kiểm tra cache
  const contentHash = content.trim().toLowerCase();
  const cacheKey = `perspective_${contentHash}`;
  const cached = moderationCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) { // Cache 5 phút
    console.log("[Moderation-Perspective] 💾 Sử dụng kết quả từ cache");
    return cached.result;
  }

  // Định nghĩa ngưỡng chặn
  const TOXICITY_THRESHOLD = 0.7; // <-- Bạn có thể điều chỉnh ngưỡng này

  try {
    const apiUrl = `https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze?key=${apiKey}`;
    
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        comment: {
          text: content.trim(),
        },
        languages: ["vi"], // <-- Rất quan trọng, chỉ định tiếng Việt
        requestedAttributes: {
          TOXICITY: {}, // Yêu cầu kiểm tra "tính độc hại"
          INSULT: {},   // Yêu cầu kiểm tra "sự xúc phạm"
          THREAT: {},   // Yêu cầu kiểm tra "sự đe dọa"
        },
        doNotStore: true, // Yêu cầu Google không lưu trữ nội dung (tốt cho quyền riêng tư)
      }),
    });

    // 4. Xử lý lỗi API (bao gồm cả rate limit 429)
    if (!response.ok) {
      const errorText = await response.text();
      console.error("[Moderation-Perspective] ❌ Lỗi API:", {
        status: response.status,
        error: errorText
      });
      
      let reason = "Lỗi hệ thống: Dịch vụ kiểm duyệt (P-API) không phản hồi.";
      if (response.status === 400) {
        reason = "Lỗi hệ thống: Yêu cầu kiểm duyệt không hợp lệ (P-API 400).";
      } else if (response.status === 403) {
        reason = "Lỗi hệ thống: API key không hợp lệ hoặc chưa được kích hoạt (P-API 403).";
      } else if (response.status === 429) {
        reason = "Lỗi hệ thống: Quá nhiều yêu cầu, vui lòng thử lại sau (P-API 429).";
      }
      
      return { isSensitive: true, reason };
    }

    const data = await response.json();

    // 5. Phân tích kết quả
    const scores = data.attributeScores;
    
    if (!scores) {
       console.warn("[Moderation-Perspective] ⚠️ Không nhận được điểm số.");
       return { isSensitive: true, reason: "Lỗi hệ thống: Không nhận được kết quả (P-API)." };
    }
    
    const toxicityScore = scores.TOXICITY?.summaryScore?.value || 0;
    const insultScore = scores.INSULT?.summaryScore?.value || 0;
    const threatScore = scores.THREAT?.summaryScore?.value || 0;

    console.log("[Moderation-Perspective] 📊 Điểm số:", {
      toxicity: toxicityScore,
      insult: insultScore,
      threat: threatScore
    });

    // 6. Quyết định chặn
    let isSensitive = false;
    let reasons = [];

    if (toxicityScore > TOXICITY_THRESHOLD) {
      isSensitive = true;
      reasons.push(`độc hại (điểm ${Math.round(toxicityScore * 100)}%)`);
    }
    if (insultScore > TOXICITY_THRESHOLD + 0.1) { // Có thể dùng ngưỡng cao hơn cho xúc phạm
      isSensitive = true;
      reasons.push(`xúc phạm (điểm ${Math.round(insultScore * 100)}%)`);
    }
    if (threatScore > TOXICITY_THRESHOLD + 0.1) {
      isSensitive = true;
      reasons.push(`đe dọa (điểm ${Math.round(threatScore * 100)}%)`);
    }

    const finalReason = isSensitive ? `Nội dung bị gắn cờ vì: ${reasons.join(', ')}` : "";

    const result = {
      isSensitive,
      reason: finalReason,
    };

    // Lưu vào cache
    moderationCache.set(cacheKey, {
      result,
      timestamp: Date.now()
    });

    return result;

  } catch (error) {
    // 7. Xử lý lỗi mạng/timeout
    console.error("[Moderation-Perspective] ❌ Lỗi fetch:", error.message);
    return { 
      isSensitive: true, 
      reason: "Lỗi hệ thống: Không thể kết nối tới dịch vụ kiểm duyệt." 
    };
  }
}

// Create invite post for a group
export async function createInvitePost(req, res) {
  try {
    const { groupId, content } = req.body;
    const userId = req.user.id;

    if (!groupId || !content?.trim()) {
      return res.status(400).json({ message: "groupId và nội dung bài viết là bắt buộc" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    if (!group.isMember(userId)) {
      return res.status(403).json({ message: "Bạn phải là thành viên nhóm để đăng lời mời" });
    }

    // Chọn phương thức kiểm duyệt dựa trên biến môi trường
    const moderationType = process.env.MODERATION_TYPE || "groq"; // "simple", "perspective", "groq"
    let moderation;

    console.log(`[InvitePost] Sử dụng ${moderationType} moderation`);

    if (moderationType === "groq") {
      // Sử dụng Groq AI (nhanh, mạnh, miễn phí - KHUYẾN NGHỊ)
      moderation = await moderateContentWithGroq(content);
    } else if (moderationType === "perspective") {
      // Sử dụng Google Perspective API (AI mạnh, miễn phí)
      moderation = await moderateContentWithAI(content);
    } else if (moderationType === "simple") {
      // Sử dụng simple moderation (check từ khóa)
      moderation = moderateContentSimple(content);
    } else {
      // Mặc định dùng Groq
      console.warn("[InvitePost] MODERATION_TYPE không hợp lệ, dùng Groq moderation");
      moderation = await moderateContentWithGroq(content);
    }
    
    console.log("[InvitePost][Moderation] Kết quả:", moderation);
    
    // Nếu AI đánh dấu nội dung nhạy cảm/tiêu cực thì chặn không cho đăng
    if (moderation.isSensitive) {
      return res.status(400).json({ 
        message: "Bài viết của bạn chứa nội dung không phù hợp nên không được phép đăng.",
        moderation: {
          isSensitive: true,
          reason: moderation.reason,
        },
      });
    }

    // Extract và upload base64 images từ HTML content
    let processedContent = content.trim();
    const uploadedImages = [];
    
    // Tìm tất cả base64 images trong HTML
    // React Quill có thể tạo HTML với format: <img src="data:image/...">
    // Cần match cả single quotes, double quotes, và base64 có thể rất dài
    const base64ImageRegex = /<img\s+([^>]*?)\ssrc\s*=\s*["'](data:image\/[^;]+;base64,[^"']+)["']([^>]*?)>/gi;
    let match;
    const matches = [];
    
    // Reset regex lastIndex để đảm bảo match từ đầu
    base64ImageRegex.lastIndex = 0;
    
    // Collect all matches
    while ((match = base64ImageRegex.exec(processedContent)) !== null) {
      matches.push({
        fullMatch: match[0],
        beforeSrc: match[1] || '',
        base64Data: match[2],
        afterSrc: match[3] || '',
        index: match.index
      });
    }
    
    // Nếu không tìm thấy với regex trên, thử regex đơn giản hơn
    if (matches.length === 0) {
      const simpleRegex = /<img[^>]+src\s*=\s*["'](data:image\/[^;]+;base64,[^"']+)["'][^>]*>/gi;
      simpleRegex.lastIndex = 0;
      while ((match = simpleRegex.exec(processedContent)) !== null) {
        matches.push({
          fullMatch: match[0],
          beforeSrc: '',
          base64Data: match[1],
          afterSrc: '',
          index: match.index
        });
      }
    }
    
    console.log(`[InvitePost] Tìm thấy ${matches.length} ảnh base64 trong content`);
    console.log(`[InvitePost] Content length: ${processedContent.length} chars`);
    
    // Upload từng ảnh và thay thế trong HTML (từ cuối lên đầu để giữ nguyên index)
    // Tạo map để track các base64 đã được replace (tránh replace nhiều lần cùng một ảnh)
    const base64ToUrlMap = new Map();
    
    // Process từ cuối lên đầu để giữ nguyên index khi replace
    for (let i = matches.length - 1; i >= 0; i--) {
      const match = matches[i];
      const base64Data = match.base64Data;
      
      // Nếu base64 này đã được upload rồi, dùng lại URL
      if (base64ToUrlMap.has(base64Data)) {
        const imageUrl = base64ToUrlMap.get(base64Data);
        const newImgTag = `<img${match.beforeSrc}src="${imageUrl}"${match.afterSrc}>`;
        processedContent = processedContent.substring(0, match.index) + 
                          newImgTag + 
                          processedContent.substring(match.index + match.fullMatch.length);
        continue;
      }
      
      try {
        // Upload ảnh
        const imagePath = await saveBase64Image(base64Data, `invite-post-${Date.now()}-${i}`);
        uploadedImages.push(imagePath);
        
        // Tạo URL đầy đủ (sẽ được serve qua static file)
        // Frontend gọi trực tiếp backend (port 5001), nên dùng localhost:5001
        const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5001';
        const imageUrl = `${BACKEND_URL}${imagePath}`;
        
        // Lưu vào map để tái sử dụng nếu có ảnh trùng
        base64ToUrlMap.set(base64Data, imageUrl);
        
        // Thay thế base64 bằng URL trong HTML
        // Giữ nguyên các attributes khác nếu có, đảm bảo có space giữa các attributes
        let newImgTag;
        if (match.beforeSrc.trim() || match.afterSrc.trim()) {
          // Có attributes khác, giữ nguyên format nhưng đảm bảo có space
          const before = match.beforeSrc.trim() ? match.beforeSrc.trim() + ' ' : '';
          const after = match.afterSrc.trim() ? ' ' + match.afterSrc.trim() : '';
          newImgTag = `<img ${before}src="${imageUrl}"${after}>`;
        } else {
          // Không có attributes khác, tạo tag đơn giản
          newImgTag = `<img src="${imageUrl}">`;
        }
        
        processedContent = processedContent.substring(0, match.index) + 
                          newImgTag + 
                          processedContent.substring(match.index + match.fullMatch.length);
        
        console.log(`[InvitePost] Đã upload ảnh ${i + 1}/${matches.length}: ${imagePath}`);
        console.log(`[InvitePost] Image URL: ${imageUrl}`);
        console.log(`[InvitePost] Old tag: ${match.fullMatch.substring(0, 100)}...`);
        console.log(`[InvitePost] New tag: ${newImgTag}`);
      } catch (error) {
        console.error(`[InvitePost] Lỗi khi upload ảnh ${i + 1}:`, error);
        console.error(`[InvitePost] Error stack:`, error.stack);
        // Tiếp tục với ảnh tiếp theo, không block toàn bộ request
      }
    }
    
    console.log(`[InvitePost] Processed content length: ${processedContent.length} chars`);
    console.log(`[InvitePost] Uploaded ${uploadedImages.length} images`);
    
    // Debug: Kiểm tra xem có còn base64 trong content không
    const remainingBase64 = processedContent.match(/data:image\/[^;]+;base64,/g);
    if (remainingBase64 && remainingBase64.length > 0) {
      console.warn(`[InvitePost] ⚠️ Vẫn còn ${remainingBase64.length} base64 images chưa được replace!`);
      console.warn(`[InvitePost] Sample: ${remainingBase64[0].substring(0, 50)}...`);
    } else {
      console.log(`[InvitePost] ✅ Tất cả base64 images đã được replace thành công`);
    }
    
    // Debug: Kiểm tra URL images trong content
    const imageUrls = processedContent.match(/http:\/\/[^"'\s]+\.(jpg|jpeg|png|gif|webp)/gi);
    if (imageUrls && imageUrls.length > 0) {
      console.log(`[InvitePost] ✅ Tìm thấy ${imageUrls.length} image URLs trong content`);
      console.log(`[InvitePost] Sample URL: ${imageUrls[0]}`);
    }

    const invitePost = await InvitePost.create({
      group: groupId,
      author: userId,
      content: processedContent,
      images: uploadedImages,
      isFlagged: false,
      moderationReason: "",
    });
    
    console.log(`[InvitePost] ✅ Đã lưu bài đăng với ${uploadedImages.length} images`);

    const populatedPost = await InvitePost.findById(invitePost._id)
      .populate("group", "name description")
      .populate("author", "fullName profilePic");

    return res.status(201).json({
      post: populatedPost,
      moderation: {
        isSensitive: false,
        reason: "",
      },
    });
  } catch (error) {
    console.error("Error in createInvitePost controller:", error);
    console.error("Error stack:", error.stack);
    console.error("Request body size:", JSON.stringify(req.body).length, "bytes");
    
    // Trả về thông báo lỗi chi tiết hơn trong development
    if (process.env.NODE_ENV === "development") {
      return res.status(500).json({ 
        message: "Lỗi máy chủ nội bộ",
        error: error.message,
        stack: error.stack
      });
    }
    
    return res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get all invite posts (optionally filter by group)
export async function getInvitePosts(req, res) {
  try {
    const { groupId } = req.query;

    const filter = {};
    if (groupId) {
      filter.group = groupId;
    }

    const posts = await InvitePost.find(filter)
      .populate("group", "name description")
      .populate("author", "fullName profilePic")
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json(posts);
  } catch (error) {
    console.error("Error in getInvitePosts controller:", error);
    return res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Delete invite post (chỉ tác giả mới được xóa)
export async function deleteInvitePost(req, res) {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const post = await InvitePost.findById(postId);
    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    // Kiểm tra xem user có phải là tác giả không
    if (post.author.toString() !== userId) {
      return res.status(403).json({ 
        message: "Bạn không có quyền xóa bài viết này. Chỉ tác giả mới được phép xóa." 
      });
    }

    await InvitePost.findByIdAndDelete(postId);

    return res.status(200).json({ message: "Đã xóa bài viết thành công" });
  } catch (error) {
    console.error("Error in deleteInvitePost controller:", error);
    return res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Request to join group from post
export async function requestJoinGroup(req, res) {
  try {
    const { postId } = req.params;
    const userId = req.user.id;
    const { message } = req.body;

    const post = await InvitePost.findById(postId).populate("group");
    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    const group = post.group;
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    // Kiểm tra user đã là member chưa
    if (group.isMember(userId)) {
      return res.status(400).json({ message: "Bạn đã là thành viên của nhóm này" });
    }

    // Kiểm tra đã gửi request chưa
    const existingRequest = await GroupJoinRequest.findOne({
      post: postId,
      user: userId,
      status: "pending"
    });

    if (existingRequest) {
      return res.status(400).json({ message: "Bạn đã gửi yêu cầu tham gia nhóm này rồi" });
    }

    // Tạo request
    const joinRequest = await GroupJoinRequest.create({
      group: group._id,
      user: userId,
      post: postId,
      message: message || "",
    });

    const populatedRequest = await GroupJoinRequest.findById(joinRequest._id)
      .populate("user", "fullName profilePic")
      .populate("group", "name");

    return res.status(201).json({
      message: "Đã gửi yêu cầu tham gia nhóm thành công",
      request: populatedRequest,
    });
  } catch (error) {
    console.error("Error in requestJoinGroup controller:", error);
    if (error.code === 11000) {
      return res.status(400).json({ message: "Bạn đã gửi yêu cầu tham gia nhóm này rồi" });
    }
    return res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get join requests for a post (chỉ tác giả mới xem được)
export async function getJoinRequests(req, res) {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const post = await InvitePost.findById(postId);
    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    // Chỉ tác giả mới xem được requests
    if (post.author.toString() !== userId) {
      return res.status(403).json({ 
        message: "Bạn không có quyền xem yêu cầu tham gia. Chỉ tác giả mới được phép xem." 
      });
    }

    const requests = await GroupJoinRequest.find({ post: postId })
      .populate("user", "fullName profilePic email")
      .populate("group", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json(requests);
  } catch (error) {
    console.error("Error in getJoinRequests controller:", error);
    return res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Approve join request (chỉ tác giả mới duyệt được)
export async function approveJoinRequest(req, res) {
  try {
    const { postId, requestId } = req.params;
    const userId = req.user.id;

    const post = await InvitePost.findById(postId);
    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    // Chỉ tác giả mới duyệt được
    if (post.author.toString() !== userId) {
      return res.status(403).json({ 
        message: "Bạn không có quyền duyệt yêu cầu. Chỉ tác giả mới được phép duyệt." 
      });
    }

    const joinRequest = await GroupJoinRequest.findById(requestId)
      .populate("group");
    
    if (!joinRequest) {
      return res.status(404).json({ message: "Không tìm thấy yêu cầu" });
    }

    if (joinRequest.post.toString() !== postId) {
      return res.status(400).json({ message: "Yêu cầu không thuộc bài viết này" });
    }

    if (joinRequest.status !== "pending") {
      return res.status(400).json({ message: "Yêu cầu đã được xử lý rồi" });
    }

    const group = joinRequest.group;
    const requestUserId = joinRequest.user;

    // Kiểm tra user đã là member chưa
    if (group.isMember(requestUserId)) {
      // Cập nhật status thành approved
      joinRequest.status = "approved";
      await joinRequest.save();
      return res.status(200).json({ message: "Người dùng đã là thành viên của nhóm" });
    }

    // Thêm user vào nhóm
    group.members.push({
      user: requestUserId,
      role: "member",
    });
    await group.save();

    // Cập nhật status
    joinRequest.status = "approved";
    await joinRequest.save();

    const populatedRequest = await GroupJoinRequest.findById(requestId)
      .populate("user", "fullName profilePic")
      .populate("group", "name");

    return res.status(200).json({
      message: "Đã duyệt yêu cầu tham gia nhóm thành công",
      request: populatedRequest,
    });
  } catch (error) {
    console.error("Error in approveJoinRequest controller:", error);
    return res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Check content realtime (không lưu vào DB, chỉ kiểm tra)
export async function checkContentRealtime(req, res) {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(200).json({ 
        isSensitive: false, 
        reason: "" 
      });
    }

    // Chọn phương thức kiểm duyệt
    const moderationType = process.env.MODERATION_TYPE || "groq";
    let moderation;

    if (moderationType === "groq") {
      moderation = await moderateContentWithGroq(content);
    } else if (moderationType === "perspective") {
      moderation = await moderateContentWithAI(content);
    } else if (moderationType === "simple") {
      moderation = moderateContentSimple(content);
    } else {
      moderation = await moderateContentWithGroq(content);
    }

    return res.status(200).json({
      isSensitive: moderation.isSensitive,
      reason: moderation.reason,
      confidence: moderation.confidence || null,
    });
  } catch (error) {
    console.error("Error in checkContentRealtime controller:", error);
    // Không trả lỗi 500, trả về safe để không block user
    return res.status(200).json({ 
      isSensitive: false, 
      reason: "",
      warning: "Không thể kiểm tra, vui lòng tự kiểm tra nội dung"
    });
  }
}

// Reject join request (chỉ tác giả mới từ chối được)
export async function rejectJoinRequest(req, res) {
  try {
    const { postId, requestId } = req.params;
    const userId = req.user.id;

    const post = await InvitePost.findById(postId);
    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    // Chỉ tác giả mới từ chối được
    if (post.author.toString() !== userId) {
      return res.status(403).json({ 
        message: "Bạn không có quyền từ chối yêu cầu. Chỉ tác giả mới được phép từ chối." 
      });
    }

    const joinRequest = await GroupJoinRequest.findById(requestId);
    
    if (!joinRequest) {
      return res.status(404).json({ message: "Không tìm thấy yêu cầu" });
    }

    if (joinRequest.post.toString() !== postId) {
      return res.status(400).json({ message: "Yêu cầu không thuộc bài viết này" });
    }

    if (joinRequest.status !== "pending") {
      return res.status(400).json({ message: "Yêu cầu đã được xử lý rồi" });
    }

    // Cập nhật status
    joinRequest.status = "rejected";
    await joinRequest.save();

    const populatedRequest = await GroupJoinRequest.findById(requestId)
      .populate("user", "fullName profilePic")
      .populate("group", "name");

    return res.status(200).json({
      message: "Đã từ chối yêu cầu tham gia nhóm",
      request: populatedRequest,
    });
  } catch (error) {
    console.error("Error in rejectJoinRequest controller:", error);
    return res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}


