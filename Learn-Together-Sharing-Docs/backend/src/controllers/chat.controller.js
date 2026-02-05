import { generateStreamToken } from "../lib/stream.js";
import { moderateContentWithGroq } from "../lib/groqModeration.js";
import { moderateContentSimple } from "../lib/simpleModeration.js";

export async function getStreamToken(req, res) {
  try {
    const token = generateStreamToken(req.user.id);

    res.status(200).json({ token });
  } catch (error) {
    console.log("Error in getStreamToken controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Check message content realtime (không lưu vào DB, chỉ kiểm tra)
export async function checkMessageContent(req, res) {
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
    console.error("Error in checkMessageContent controller:", error);
    // Không trả lỗi 500, trả về safe để không block user
    return res.status(200).json({ 
      isSensitive: false, 
      reason: "",
      warning: "Không thể kiểm tra, vui lòng tự kiểm tra nội dung"
    });
  }
}
