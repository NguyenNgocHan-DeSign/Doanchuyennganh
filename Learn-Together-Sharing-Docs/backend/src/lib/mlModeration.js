/**
 * ML Content Moderation Client
 * Gọi API của ML moderation service để kiểm duyệt nội dung
 */

// Simple in-memory cache để tránh gọi API nhiều lần cho cùng nội dung
const moderationCache = new Map();

// Helper function để sleep
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Gọi ML Moderation API với retry logic
 */
async function callMLModerationAPI(content, retryCount = 0, maxRetries = 3) {
  const apiUrl = process.env.ML_MODERATION_API_URL || 'http://localhost:5001/moderate';
  const timeout = 5000; // 5 giây timeout
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: content.trim(),
        threshold: parseFloat(process.env.ML_MODERATION_THRESHOLD || '0.5')
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    // Retry cho lỗi 5xx và 429
    if ((response.status >= 500 || response.status === 429) && retryCount < maxRetries) {
      const waitTime = Math.min(1000 * Math.pow(2, retryCount), 5000);
      console.log(`[ML-Moderation] ⏳ Lỗi ${response.status}. Đợi ${waitTime/1000}s trước khi retry (lần ${retryCount + 1}/${maxRetries})...`);
      await sleep(waitTime);
      return callMLModerationAPI(content, retryCount + 1, maxRetries);
    }
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    throw error;
  }
}

/**
 * Kiểm duyệt nội dung bằng ML model
 * Sử dụng "fail-closed" strategy: chặn bài đăng khi có lỗi
 */
export async function moderateContentWithML(content) {
  console.log("[ML-Moderation] Bắt đầu kiểm duyệt nội dung:", content?.substring(0, 100));
  
  // 1. Kiểm tra nội dung rỗng
  if (!content || typeof content !== "string" || content.trim().length === 0) {
    return { isSensitive: false, reason: "" };
  }

  // 2. Kiểm tra cache
  const contentHash = content.trim().toLowerCase();
  const cacheKey = `ml_moderation_${contentHash}`;
  const cached = moderationCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) { // Cache 5 phút
    console.log("[ML-Moderation] 💾 Sử dụng kết quả từ cache");
    return cached.result;
  }

  try {
    console.log("[ML-Moderation] 🔍 Đang gọi ML Moderation API...");
    
    // Gọi API với retry logic
    const result = await callMLModerationAPI(content);
    
    // 3. Xử lý kết quả
    const moderationResult = {
      isSensitive: result.isSensitive || false,
      reason: result.reason || ""
    };
    
    // Lưu vào cache
    moderationCache.set(cacheKey, {
      result: moderationResult,
      timestamp: Date.now()
    });
    
    // Cleanup cache cũ (xóa các entry cũ hơn 10 phút)
    if (moderationCache.size > 1000) {
      const now = Date.now();
      for (const [key, value] of moderationCache.entries()) {
        if (now - value.timestamp > 10 * 60 * 1000) {
          moderationCache.delete(key);
        }
      }
    }
    
    if (moderationResult.isSensitive) {
      console.log("[ML-Moderation] 🚫 Bài đăng bị chặn:", moderationResult.reason);
    } else {
      console.log("[ML-Moderation] ✅ Bài đăng được phép đăng");
    }
    
    return moderationResult;
    
  } catch (error) {
    // 4. Xử lý lỗi - fail-closed strategy
    console.error("[ML-Moderation] ❌ Lỗi khi gọi ML API:", {
      name: error.name,
      message: error.message
    });
    
    let errorReason = "Lỗi hệ thống: Không thể kết nối tới dịch vụ kiểm duyệt.";
    if (error.message?.includes('timeout')) {
      errorReason = "Lỗi hệ thống: Dịch vụ kiểm duyệt phản hồi quá chậm.";
    } else if (error.message?.includes('API error')) {
      errorReason = "Lỗi hệ thống: Dịch vụ kiểm duyệt đang gặp sự cố.";
    }
    
    return {
      isSensitive: true,
      reason: errorReason
    };
  }
}


