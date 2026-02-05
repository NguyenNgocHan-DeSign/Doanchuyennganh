import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  BotIcon,
  Loader2Icon,
  SendIcon,
  UserIcon,
  AlertTriangle,
  CheckCircle,
  ShieldAlert,
} from 'lucide-react';

import { axiosInstance } from '../lib/axios';
import toast from 'react-hot-toast';

const ChatAIPage = () => {
  const [messages, setMessages] = useState([
    {
      id: '1',
      content: "Xin chào! Tôi là trợ lý AI của Learn Together. Tôi có thể giúp bạn với bất kỳ chủ đề nào - từ kiến thức chung đến câu hỏi kỹ thuật, viết sáng tạo, giải quyết vấn đề và đặc biệt là hỗ trợ học ngôn ngữ. Bạn muốn trò chuyện về điều gì?",
      role: "assistant",
      timestamp: new Date(),
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  
  // AI Moderation states
  const [realtimeCheck, setRealtimeCheck] = useState(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const checkTimeoutRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateId = () => {
    return Math.random().toString(36).substr(2, 9);
  };

  const callCohereAI = async (message) => {
    try {
      console.log('Calling Cohere AI...');

      const response = await fetch('https://api.cohere.ai/v1/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer 9mQf0yARKgQ8Hxv3r3kB89siZkRRHRIcSJLcIu6d',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          model: 'command-r-plus-08-2024',
          message: message,
          preamble: 'Bạn là một AI assistant thông minh và hữu ích cho ứng dụng học ngôn ngữ Learn Together. Hãy trả lời các câu hỏi về học ngôn ngữ, giáo dục, và các chủ đề chung. Hãy thân thiện và hấp dẫn. Luôn trả lời bằng tiếng Việt trừ khi người dùng yêu cầu ngôn ngữ khác.',
          conversation_id: 'learn-together-chat',
          stream: false,
          citation_quality: 'accurate',
          connectors: [],
          documents: [],
          temperature: 0.7,
          max_tokens: 1000
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Cohere AI response received:', data);
        return data.text || 'Xin lỗi, tôi không thể tạo ra phản hồi.';
      } else {
        const errorData = await response.json();
        console.log(`Cohere AI failed with status: ${response.status}`, errorData);
        throw new Error(`Cohere AI error: ${errorData.message || 'Lỗi không xác định'}`);
      }
    } catch (error) {
      console.log('Cohere AI error:', error);
      throw error;
    }
  };

  // Kiểm duyệt realtime
  const checkMessageRealtime = async (text) => {
    console.log('[ChatAI] checkMessageRealtime called with:', text);
    
    if (!text || text.trim().length < 5) {
      console.log('[ChatAI] Text too short, skipping check');
      setRealtimeCheck(null);
      setIsBlocked(false);
      return;
    }

    console.log('[ChatAI] Setting isChecking to true');
    setRealtimeCheck({ isChecking: true });

    try {
      console.log('[ChatAI] Calling API...');
      const response = await axiosInstance.post('/chat/check-message', {
        content: text.trim()
      });
      
      console.log('[ChatAI] API response:', response.data);
      
      const result = {
        isChecking: false,
        isSensitive: response.data.isSensitive,
        reason: response.data.reason,
        confidence: response.data.confidence,
      };

      console.log('[ChatAI] Setting result:', result);
      setRealtimeCheck(result);
      setIsBlocked(result.isSensitive);
    } catch (error) {
      console.error('[ChatAI] Lỗi kiểm duyệt tin nhắn:', error);
      setRealtimeCheck({ isChecking: false });
      setIsBlocked(false);
    }
  };

  // Handle input change với debounce check
  const handleInputChange = (e) => {
    const text = e.target.value;
    console.log('[ChatAI] Input changed:', text);
    setInputMessage(text);
    
    // Clear timeout cũ
    if (checkTimeoutRef.current) {
      console.log('[ChatAI] Clearing old timeout');
      clearTimeout(checkTimeoutRef.current);
    }

    // Set timeout mới (1s)
    console.log('[ChatAI] Setting new timeout (1s)');
    checkTimeoutRef.current = setTimeout(() => {
      console.log('[ChatAI] Timeout triggered, calling checkMessageRealtime');
      checkMessageRealtime(text);
    }, 1000);
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading || isBlocked) return;

    // Final check trước khi gửi
    if (inputMessage.trim().length >= 5) {
      try {
        const response = await axiosInstance.post('/chat/check-message', {
          content: inputMessage.trim()
        });
        
        if (response.data.isSensitive) {
          // CHẶN
          setRealtimeCheck({
            isChecking: false,
            isSensitive: true,
            reason: response.data.reason,
            confidence: response.data.confidence,
          });
          setIsBlocked(true);
          
          toast.error(`🚫 ${response.data.reason}`, {
            duration: 4000,
          });
          
          return; // KHÔNG CHO GỬI
        }
      } catch (error) {
        console.error('Lỗi kiểm duyệt final:', error);
      }
    }

    const userMessage = {
      id: generateId(),
      content: inputMessage.trim(),
      role: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);
    setRealtimeCheck(null);
    setIsBlocked(false);

    try {
      // Call Cohere AI directly from frontend
      const aiResponse = await callCohereAI(userMessage.content);

      const assistantMessage = {
        id: generateId(),
        content: aiResponse,
        role: 'assistant',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);

      const errorMessage = {
        id: generateId(),
        content: `Xin lỗi, tôi gặp lỗi: ${error instanceof Error ? error.message : 'Lỗi không xác định'}. Vui lòng thử lại sau.`,
        role: 'assistant',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      // Restore focus to textarea after sending message
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 100);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="flex flex-col h-screen bg-base-100">
      {/* Header */}
      <div className="bg-base-200 border-b border-base-300 p-4">
        <div className="flex items-center gap-3">
          <div className="avatar">
            <div className="w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <BotIcon className="size-6 text-primary" />
            </div>
          </div>
          <div>
            <h1 className="text-lg font-semibold">Chat AI Assistant</h1>
            <p className="text-sm text-base-content/70">Trợ lý AI thông minh của bạn</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {message.role === "assistant" && (
              <div className="avatar">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <BotIcon className="text-primary flex items-center justify-center w-full h-full" />
                </div>
              </div>
            )}

            <div className={`max-w-xs lg:max-w-md ${message.role === "user" ? "order-1" : ""}`}>
              <div
                className={`px-4 py-2 rounded-2xl ${message.role === "user"
                  ? "bg-primary text-primary-content ml-auto"
                  : "bg-base-200 text-base-content"
                  }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              </div>
              <p className="text-xs text-base-content/50 mt-1 px-2">
                {formatTime(message.timestamp)}
              </p>
            </div>

            {message.role === "user" && (
              <div className="avatar">
                <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center flex-shrink-0">
                  <UserIcon className="text-secondary w-full h-full" />
                </div>
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className="avatar">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <BotIcon className="w-4 h-4 text-primary" />
              </div>
            </div>
            <div className="max-w-xs lg:max-w-md">
              <div className="px-4 py-2 rounded-2xl bg-base-200 text-base-content">
                <div className="flex items-center gap-2">
                  <Loader2Icon className="size-4 animate-spin" />
                  <span className="text-sm">AI đang suy nghĩ...</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-base-200 border-t border-base-300 p-4">
        {/* Realtime feedback */}
        {realtimeCheck && (
          <div className="mb-2">
            {realtimeCheck.isChecking ? (
              <div className="flex items-center gap-2 text-sm opacity-70 bg-base-300 p-2 rounded-lg">
                <span className="loading loading-spinner loading-xs"></span>
                <span>Đang kiểm tra tin nhắn...</span>
              </div>
            ) : realtimeCheck.isSensitive ? (
              <div className="alert alert-error text-sm py-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="size-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Không thể gửi tin nhắn</p>
                    <p className="text-xs">{realtimeCheck.reason}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-success bg-success/10 p-2 rounded-lg">
                <CheckCircle className="size-4" />
                <span>Tin nhắn an toàn</span>
              </div>
            )}
          </div>
        )}

        {/* Warning khi bị block */}
        {isBlocked && (
          <div className="mb-2 bg-error/10 border border-error/20 p-3 rounded-lg">
            <div className="flex items-start gap-2">
              <ShieldAlert className="size-5 text-error flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-error mb-1">
                  Tin nhắn bị chặn
                </p>
                <p className="text-sm opacity-80">
                  Vui lòng chỉnh sửa nội dung trước khi gửi.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className={`flex gap-2 ${isBlocked ? 'opacity-50 pointer-events-none' : ''}`}>
          <textarea
            ref={textareaRef}
            value={inputMessage}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            placeholder="Nhập tin nhắn của bạn..."
            className="textarea textarea-bordered flex-1 resize-none"
            rows={1}
            disabled={isLoading || isBlocked}
          />
          <button
            onClick={handleSendMessage}
            className="btn btn-primary"
            disabled={!inputMessage.trim() || isLoading || isBlocked}
            title={isBlocked ? "Tin nhắn bị chặn do vi phạm" : ""}
          >
            {isLoading ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : isBlocked ? (
              <ShieldAlert className="size-4" />
            ) : (
              <SendIcon className="size-4" />
            )}
          </button>
        </div>
        <p className="text-xs text-base-content/50 mt-2 text-center">
          AI có thể mắc lỗi. Hãy kiểm tra thông tin quan trọng.
        </p>
      </div>
    </div>
  );
};

export default ChatAIPage;
