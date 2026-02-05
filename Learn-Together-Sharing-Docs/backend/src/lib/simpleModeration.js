/**
 * Simple Content Moderation - Kiểm tra từ phản cảm/thô tục
 * Đơn giản, nhanh, không cần ML model
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load bad words từ file JSON
const badWordsData = JSON.parse(
  readFileSync(join(__dirname, 'badWords.json'), 'utf-8')
);

// Danh sách từ phản cảm/thô tục
const BAD_WORDS = [
  ...badWordsData.badWords,
  ...badWordsData.spamPatterns
];

// Cache để tránh check lại cùng nội dung
const moderationCache = new Map();

/**
 * Kiểm tra nội dung có chứa từ phản cảm không
 */
export function moderateContentSimple(content) {
  if (!content || typeof content !== "string" || content.trim().length === 0) {
    return { isSensitive: false, reason: "" };
  }

  // Kiểm tra cache
  const contentHash = content.trim().toLowerCase();
  const cacheKey = `simple_moderation_${contentHash}`;
  const cached = moderationCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) {
    return cached.result;
  }

  // Chuẩn hóa text (lowercase, loại bỏ dấu câu)
  const normalizedText = content
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Loại bỏ dấu
    .replace(/[^\w\s]/g, " "); // Loại bỏ dấu câu

  // Kiểm tra từng từ phản cảm
  const foundWords = [];
  for (const badWord of BAD_WORDS) {
    const normalizedBadWord = badWord
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\w\s]/g, " ");
    
    if (normalizedText.includes(normalizedBadWord)) {
      foundWords.push(badWord);
    }
  }

  const result = {
    isSensitive: foundWords.length > 0,
    reason: foundWords.length > 0 
      ? `Nội dung chứa từ ngữ không phù hợp: ${foundWords.join(",")}`
      : "" 
  };

  // Lưu vào cache
  moderationCache.set(cacheKey, {
    result,
    timestamp: Date.now()
  });

  // Cleanup cache cũ
  if (moderationCache.size > 1000) {
    const now = Date.now();
    for (const [key, value] of moderationCache.entries()) {
      if (now - value.timestamp > 10 * 60 * 1000) {
        moderationCache.delete(key);
      }
    }
  }

  return result;
}

/**
 * Thêm từ vào danh sách (để mở rộng)
 */
export function addBadWord(word) {
  if (!BAD_WORDS.includes(word.toLowerCase())) {
    BAD_WORDS.push(word.toLowerCase());
  }
}

/**
 * Xóa từ khỏi danh sách
 */
export function removeBadWord(word) {
  const index = BAD_WORDS.indexOf(word.toLowerCase());
  if (index > -1) {
    BAD_WORDS.splice(index, 1);
  }
}

