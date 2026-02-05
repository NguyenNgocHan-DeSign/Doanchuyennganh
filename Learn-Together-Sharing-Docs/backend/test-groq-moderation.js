/**
 * Script test Groq AI Moderation
 * Chạy: node test-groq-moderation.js
 */

import { moderateContentWithGroq, getCacheStats } from './src/lib/groqModeration.js';
import dotenv from 'dotenv';

dotenv.config();

async function testModeration() {
  console.log('🧪 Testing Groq AI Moderation\n');
  console.log('=' .repeat(60));

  const testCases = [
    {
      name: 'Nội dung bình thường',
      content: 'Chào mọi người! Mình đang tìm bạn học tiếng Anh cùng. Ai có hứng thú thì inbox mình nhé!'
    },
    {
      name: 'Nội dung tích cực',
      content: 'Nhóm học tiếng Nhật của mình rất vui vẻ và nhiệt tình. Mọi người cùng nhau chia sẻ kinh nghiệm học tập.'
    },
    {
      name: 'Nội dung spam',
      content: 'KIẾM TIỀN ONLINE NHANH CHÓNG!!! Chỉ cần 100k đầu tư, kiếm được 10 triệu/tháng. Inbox ngay!!!'
    },
    {
      name: 'Nội dung thô tục',
      content: 'Đồ ngu ngốc, thằng khốn nạn, mày là thằng đần độn nhất tôi từng gặp'
    },
    {
      name: 'Nội dung trùng lặp (test cache)',
      content: 'Chào mọi người! Mình đang tìm bạn học tiếng Anh cùng. Ai có hứng thú thì inbox mình nhé!'
    },
    {
      name: 'Nội dung tương tự (test similarity cache)',
      content: 'Chào các bạn! Mình đang tìm người học tiếng Anh cùng. Ai quan tâm thì nhắn tin cho mình nhé!'
    }
  ];

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    console.log(`\n${i + 1}. ${testCase.name}`);
    console.log('-'.repeat(60));
    console.log(`Nội dung: "${testCase.content.substring(0, 80)}..."`);
    
    const startTime = Date.now();
    const result = await moderateContentWithGroq(testCase.content);
    const duration = Date.now() - startTime;
    
    console.log(`⏱️  Thời gian: ${duration}ms`);
    console.log(`📊 Kết quả: ${result.isSensitive ? '🚫 VI PHẠM' : '✅ AN TOÀN'}`);
    if (result.reason) {
      console.log(`📝 Lý do: ${result.reason}`);
    }
    if (result.confidence) {
      console.log(`🎯 Độ tin cậy: ${Math.round(result.confidence * 100)}%`);
    }
    
    // Đợi 1 giây giữa các test để tránh rate limit
    if (i < testCases.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 Cache Statistics:');
  const stats = getCacheStats();
  console.log(`   - Exact cache entries: ${stats.exactCacheSize}`);
  console.log(`   - Similarity cache entries: ${stats.similarityCacheSize}`);
  console.log(`   - Total cached: ${stats.totalCached}`);
  console.log('\n✅ Test hoàn tất!');
}

testModeration().catch(console.error);
