/**
 * Groq AI Content Moderation
 * Sử dụng Groq API (nhanh, miễn phí) để kiểm duyệt nội dung
 * Với cache thông minh để tiết kiệm request
 */

import crypto from 'crypto';

// Cache lưu kết quả kiểm duyệt (lưu lâu hơn vì AI ổn định)
const moderationCache = new Map();
const CACHE_DURATION = 30 * 60 * 1000; // 30 phút

// Cache cho nội dung tương tự (fuzzy matching)
const similarityCache = new Map();

// Helper: Tạo hash cho content
function hashContent(content) {
  return crypto.createHash('md5').update(content.toLowerCase().trim()).digest('hex');
}

// Helper: Tính độ tương đồng giữa 2 string (Levenshtein distance đơn giản)
function similarity(s1, s2) {
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  
  if (longer.length === 0) return 1.0;
  
  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

function levenshteinDistance(s1, s2) {
  const costs = [];
  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j++) {
      if (i === 0) {
        costs[j] = j;
      } else if (j > 0) {
        let newValue = costs[j - 1];
        if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
        }
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }
  return costs[s2.length];
}

// Helper: Tìm nội dung tương tự trong cache
function findSimilarInCache(content) {
  const normalized = content.toLowerCase().trim();
  
  // Nếu content quá ngắn (< 20 ký tự), không dùng similarity cache
  if (normalized.length < 20) return null;
  
  for (const [cachedContent, result] of similarityCache.entries()) {
    // Kiểm tra cache còn hiệu lực không
    if (Date.now() - result.timestamp > CACHE_DURATION) {
      similarityCache.delete(cachedContent);
      continue;
    }
    
    // Tính độ tương đồng
    const sim = similarity(normalized, cachedContent);
    
    // Nếu độ tương đồng > 85%, coi như giống nhau
    if (sim > 0.85) {
      console.log(`[Groq-Moderation] 🎯 Tìm thấy nội dung tương tự (${Math.round(sim * 100)}% giống)`);
      return result.moderation;
    }
  }
  
  return null;
}

// Helper: Cleanup cache cũ
function cleanupCache() {
  const now = Date.now();
  
  // Cleanup moderationCache
  for (const [key, value] of moderationCache.entries()) {
    if (now - value.timestamp > CACHE_DURATION) {
      moderationCache.delete(key);
    }
  }
  
  // Cleanup similarityCache
  for (const [key, value] of similarityCache.entries()) {
    if (now - value.timestamp > CACHE_DURATION) {
      similarityCache.delete(key);
    }
  }
  
  // Giới hạn kích thước cache
  if (moderationCache.size > 500) {
    const entries = Array.from(moderationCache.entries());
    entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
    const toDelete = entries.slice(0, 100);
    toDelete.forEach(([key]) => moderationCache.delete(key));
  }
  
  if (similarityCache.size > 200) {
    const entries = Array.from(similarityCache.entries());
    entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
    const toDelete = entries.slice(0, 50);
    toDelete.forEach(([key]) => similarityCache.delete(key));
  }
}

// Gọi Groq API
async function callGroqAPI(apiKey, content) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile', // Model nhanh và mạnh
      messages: [
        {
          role: 'system',
          content: `Bạn là một AI kiểm duyệt nội dung tiếng Việt. Nhiệm vụ của bạn là phân tích nội dung và xác định xem nó có chứa:
- Ngôn từ thô tục, tục tĩu, xúc phạm
- Nội dung khiêu dâm, đồi trụy
- Kích động bạo lực, thù hận
- Phân biệt đối xử (chủng tộc, tôn giáo, giới tính...)
- Spam, lừa đảo
- Thông tin sai lệch nguy hiểm

Trả lời CHÍNH XÁC theo format JSON:
{
  "isSensitive": true/false,
  "reason": "Lý do cụ thể nếu vi phạm, để trống nếu an toàn",
  "confidence": 0.0-1.0
}

Chỉ trả về JSON, không thêm text nào khác.`
        },
        {
          role: 'user',
          content: `Kiểm duyệt nội dung sau:\n\n${content}`
        }
      ],
      temperature: 0.1, // Thấp để kết quả ổn định
      max_tokens: 150,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Groq API error: ${response.status} - ${error}`);
  }

  return await response.json();
}

/**
 * Kiểm duyệt nội dung bằng Groq AI
 * Với cache thông minh để tiết kiệm request
 */
export async function moderateContentWithGroq(content) {
  console.log("[Groq-Moderation] 🚀 Bắt đầu kiểm duyệt:", content?.substring(0, 100));
  
  const apiKey = process.env.GROQ_API_KEY;

  // 1. Kiểm tra API Key
  if (!apiKey || apiKey.trim() === "") {
    console.error("[Groq-Moderation] ❌ GROQ_API_KEY không được cấu hình");
    return { 
      isSensitive: true, 
      reason: "Lỗi hệ thống: Dịch vụ kiểm duyệt chưa được cấu hình." 
    };
  }

  // 2. Kiểm tra nội dung rỗng
  if (!content || typeof content !== "string" || content.trim().length === 0) {
    return { isSensitive: false, reason: "" };
  }

  // 3. Kiểm tra cache chính xác (exact match)
  const contentHash = hashContent(content);
  const cached = moderationCache.get(contentHash);
  
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log("[Groq-Moderation] 💾 Cache hit (exact match)");
    return cached.result;
  }

  // 4. Kiểm tra cache tương tự (similarity match)
  const similarResult = findSimilarInCache(content.toLowerCase().trim());
  if (similarResult) {
    console.log("[Groq-Moderation] 💾 Cache hit (similarity match)");
    // Lưu vào cache chính xác luôn
    moderationCache.set(contentHash, {
      result: similarResult,
      timestamp: Date.now()
    });
    return similarResult;
  }

  // 5. Gọi Groq API
  try {
    console.log("[Groq-Moderation] 🤖 Gọi Groq API...");
    
    const startTime = Date.now();
    const response = await callGroqAPI(apiKey, content);
    const duration = Date.now() - startTime;
    
    console.log(`[Groq-Moderation] ⚡ Groq phản hồi trong ${duration}ms`);

    // 6. Parse kết quả
    const aiResponse = response.choices[0]?.message?.content || "{}";
    let result;
    
    try {
      result = JSON.parse(aiResponse);
    } catch (parseError) {
      console.error("[Groq-Moderation] ❌ Lỗi parse JSON:", aiResponse);
      // Fallback: tìm kiếm pattern trong response
      const isSensitiveMatch = aiResponse.match(/"isSensitive":\s*(true|false)/i);
      const reasonMatch = aiResponse.match(/"reason":\s*"([^"]*)"/i);
      
      result = {
        isSensitive: isSensitiveMatch ? isSensitiveMatch[1] === 'true' : false,
        reason: reasonMatch ? reasonMatch[1] : "",
        confidence: 0.5
      };
    }

    const moderationResult = {
      isSensitive: result.isSensitive || false,
      reason: result.reason || "",
      confidence: result.confidence || 0.5
    };

    // 7. Lưu vào cache
    moderationCache.set(contentHash, {
      result: moderationResult,
      timestamp: Date.now()
    });
    
    // Lưu vào similarity cache (chỉ nếu content đủ dài)
    if (content.trim().length >= 20) {
      similarityCache.set(content.toLowerCase().trim(), {
        moderation: moderationResult,
        timestamp: Date.now()
      });
    }

    // 8. Cleanup cache định kỳ
    if (Math.random() < 0.1) { // 10% chance
      cleanupCache();
    }

    if (moderationResult.isSensitive) {
      console.log(`[Groq-Moderation] 🚫 Nội dung vi phạm (confidence: ${Math.round(moderationResult.confidence * 100)}%):`, moderationResult.reason);
    } else {
      console.log(`[Groq-Moderation] ✅ Nội dung an toàn (confidence: ${Math.round(moderationResult.confidence * 100)}%)`);
    }

    return moderationResult;

  } catch (error) {
    console.error("[Groq-Moderation] ❌ Lỗi:", error.message);
    
    // Fail-open strategy cho Groq (cho phép đăng nếu lỗi)
    // Vì Groq rất nhanh và ổn định, lỗi thường là do network
    return {
      isSensitive: false,
      reason: "",
      warning: "Không thể kiểm duyệt, vui lòng tự kiểm tra nội dung"
    };
  }
}

// Export thêm hàm để xem stats cache
export function getCacheStats() {
  return {
    exactCacheSize: moderationCache.size,
    similarityCacheSize: similarityCache.size,
    totalCached: moderationCache.size + similarityCache.size
  };
}
