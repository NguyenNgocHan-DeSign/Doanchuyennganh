import { useState, useEffect } from "react";
import { MessageSimple, useMessageContext, useChatContext } from "stream-chat-react";
import TaskPreview from "./TaskPreview";

const CustomMessage = (props) => {
  const [taskShareUrls, setTaskShareUrls] = useState([]);
  const [isVideoCallMessage, setIsVideoCallMessage] = useState(false);
  
  // Try to get message data from context
  let messageContext;
  try {
    messageContext = useMessageContext();
  } catch (error) {
    // No message context available
  }
  
  // Get chat context to access current user
  let chatContext;
  try {
    chatContext = useChatContext();
  } catch (error) {
    // No chat context available
  }
  
  // Stream Chat React passes message data in different ways
  // Let's check all possible locations for the message text
  const message = props.message || messageContext?.message || props;
  
  // Try different ways to extract the message text
  const messageText = message?.text || 
                     message?.data?.text || 
                     message?.html || 
                     message?.data?.html ||
                     props.text ||
                     props.html ||
                     (message?.attachments && message.attachments.length > 0 ? 
                       message.attachments[0].text : "") ||
                     (props.attachments && props.attachments.length > 0 ? 
                       props.attachments[0].text : "") ||
                     "";
  
  useEffect(() => {
    if (messageText) {
      // Check if message is a video call invitation
      const isVideoCall = messageText.includes("cuộc gọi video") && messageText.includes("/call/");
      setIsVideoCallMessage(isVideoCall);
      
      // Check if message contains a task share URL
      // Match various URL patterns including localhost, IP addresses, and domain names
      const taskUrlRegex = /(https?:\/\/[^\s]*\/task\/[^\s]+|localhost:\d+\/task\/[^\s]+|\d+\.\d+\.\d+\.\d+:\d+\/task\/[^\s]+)/g;
      const urls = messageText.match(taskUrlRegex) || [];
      
      // Check if any URL is a task share URL
      const validTaskUrls = urls.filter(url => {
        try {
          // Handle URLs without protocol
          let urlToCheck = url;
          if (url.startsWith('localhost:') || /^\d+\.\d+\.\d+\.\d+:\d+/.test(url)) {
            urlToCheck = 'http://' + url;
          }
          
          const urlObj = new URL(urlToCheck);
          // Check if the URL path matches the pattern /task/{shareToken}
          const pathParts = urlObj.pathname.split('/').filter(part => part.length > 0);
          return pathParts.length === 2 && pathParts[0] === 'task' && pathParts[1].length > 0;
        } catch (error) {
          return false;
        }
      });
      
      setTaskShareUrls(validTaskUrls);
    }
  }, [messageText]);

  const hasTaskShareUrl = taskShareUrls.length > 0;

  // Check if message is from current user
  const currentUserId = chatContext?.client?.user?.id;
  const messageUserId = message?.user?.id || message?.user_id;
  const isFromCurrentUser = currentUserId && messageUserId && currentUserId === messageUserId;

  // Create a modified message object to hide the link text
  const messageForDisplay = { ...props.message, ...message };
  if (hasTaskShareUrl) {
    // Remove task URLs from the displayed text
    let displayText = messageText;
    taskShareUrls.forEach(url => {
      displayText = displayText.replace(url, '').trim();
    });
    messageForDisplay.text = displayText;
    messageForDisplay.html = displayText;
  }

  return (
    <div className="transition-all duration-200">
      {/* Add custom styling for video call messages */}
      <style>
        {isVideoCallMessage && `
          .str-chat__message-simple-text-inner a {
            color: #fbbf24 !important;
            font-weight: 600 !important;
            text-decoration: underline !important;
            background-color: rgba(251, 191, 36, 0.1) !important;
            padding: 2px 6px !important;
            border-radius: 4px !important;
          }
          .str-chat__message-simple-text-inner a:hover {
            color: #f59e0b !important;
            background-color: rgba(251, 191, 36, 0.2) !important;
          }
        `}
      </style>
      <MessageSimple {...props} message={messageForDisplay} />
      {hasTaskShareUrl && (
        <div className={`flex mt-3 ${isFromCurrentUser ? 'justify-end' : 'justify-start'}`}>
          <div className="space-y-2 max-w-sm">
            {taskShareUrls.map((url, index) => (
              <div key={`${url}-${index}`} className="hover:scale-105 transition-transform duration-200">
                <TaskPreview shareUrl={url} message={message} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomMessage;
