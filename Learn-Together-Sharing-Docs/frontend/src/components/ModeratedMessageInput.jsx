import { useState, useRef, useCallback } from "react";
import { MessageInput, useChannelActionContext } from "stream-chat-react";
import { AlertTriangle, CheckCircle, ShieldAlert } from "lucide-react";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";

const ModeratedMessageInput = (props) => {
  const [realtimeCheck, setRealtimeCheck] = useState(null);
  const checkTimeoutRef = useRef(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const { sendMessage } = useChannelActionContext();

  // Kiểm duyệt realtime
  const checkMessageRealtime = async (text) => {
    if (!text || text.trim().length < 5) {
      setRealtimeCheck(null);
      setIsBlocked(false);
      return;
    }

    setRealtimeCheck({ isChecking: true });

    try {
      const response = await axiosInstance.post('/chat/check-message', {
        content: text.trim()
      });
      
      const result = {
        isChecking: false,
        isSensitive: response.data.isSensitive,
        reason: response.data.reason,
        confidence: response.data.confidence,
      };

      setRealtimeCheck(result);
      setIsBlocked(result.isSensitive);
    } catch (error) {
      console.error('Lỗi kiểm duyệt tin nhắn:', error);
      setRealtimeCheck({ isChecking: false });
      setIsBlocked(false);
    }
  };

  // Custom submit handler với kiểm duyệt
  const handleSubmit = useCallback(async (message) => {
    const text = message.text || "";
    
    console.log('[ModeratedMessageInput] Attempting to send:', text);
    
    // Kiểm tra final trước khi gửi
    if (text.trim().length >= 5) {
      try {
        console.log('[ModeratedMessageInput] Checking message...');
        const response = await axiosInstance.post('/chat/check-message', {
          content: text.trim()
        });
        
        console.log('[ModeratedMessageInput] Check result:', response.data);
        
        if (response.data.isSensitive) {
          // CHẶN - Không cho gửi
          console.log('[ModeratedMessageInput] BLOCKED - Sensitive content detected');
          
          setRealtimeCheck({
            isChecking: false,
            isSensitive: true,
            reason: response.data.reason,
            confidence: response.data.confidence,
          });
          setIsBlocked(true);
          
          // Toast notification
          toast.error(`🚫 ${response.data.reason}`, {
            duration: 4000,
          });
          
          // Throw error để prevent gửi
          throw new Error('Message blocked by moderation');
        }
      } catch (error) {
        if (error.message === 'Message blocked by moderation') {
          throw error; // Re-throw để prevent gửi
        }
        console.error('[ModeratedMessageInput] Check error:', error);
        // Nếu lỗi API, vẫn cho gửi (fail-open)
      }
    }
    
    console.log('[ModeratedMessageInput] Sending message...');
    
    // Reset check sau khi gửi
    setRealtimeCheck(null);
    setIsBlocked(false);
    
    // Gửi tin nhắn
    return sendMessage(message);
  }, [sendMessage]);

  // Debounce check khi gõ
  const handleChange = (event) => {
    const text = event.target.value;
    
    // Clear timeout cũ
    if (checkTimeoutRef.current) {
      clearTimeout(checkTimeoutRef.current);
    }

    // Set timeout mới (1s cho chat)
    checkTimeoutRef.current = setTimeout(() => {
      checkMessageRealtime(text);
    }, 1000);
  };

  return (
    <div className="relative">
      {/* Feedback realtime */}
      {realtimeCheck && (
        <div className="absolute bottom-full left-0 right-0 mb-2 px-4 z-10">
          {realtimeCheck.isChecking ? (
            <div className="flex items-center gap-2 text-sm opacity-70 bg-base-200 p-3 rounded-lg shadow-lg">
              <span className="loading loading-spinner loading-xs"></span>
              <span>Đang kiểm tra tin nhắn...</span>
            </div>
          ) : realtimeCheck.isSensitive ? (
            <div className="bg-error text-error-content p-4 rounded-lg shadow-lg">
              <div className="flex items-start gap-3">
                <AlertTriangle className="size-5 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-base mb-2">Không thể gửi tin nhắn</p>
                  <p className="text-sm leading-relaxed mb-2">{realtimeCheck.reason}</p>
                  {realtimeCheck.confidence && (
                    <p className="text-xs opacity-80">
                      Độ tin cậy: {Math.round(realtimeCheck.confidence * 100)}%
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-success bg-success/10 p-3 rounded-lg shadow-lg">
              <CheckCircle className="size-4" />
              <span>Tin nhắn an toàn</span>
            </div>
          )}
        </div>
      )}

      {/* MessageInput với custom submit */}
      <div className={isBlocked ? "pointer-events-none opacity-50" : ""}>
        <MessageInput
          {...props}
          overrideSubmitHandler={handleSubmit}
          additionalTextareaProps={{
            ...props.additionalTextareaProps,
            onChange: (e) => {
              handleChange(e);
              if (props.additionalTextareaProps?.onChange) {
                props.additionalTextareaProps.onChange(e);
              }
            },
          }}
        />
      </div>
    </div>
  );
};

export default ModeratedMessageInput;
