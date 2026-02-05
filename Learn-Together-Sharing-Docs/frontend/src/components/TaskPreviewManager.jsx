import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import TaskPreview from "./TaskPreview";

const TaskPreviewManager = () => {
  const observerRef = useRef(null);
  const processedMessages = useRef(new Set());

  useEffect(() => {
    const addTaskPreviews = () => {
      // Find all message elements
      const messageElements = document.querySelectorAll('[data-testid="message"]');
      
      messageElements.forEach((messageElement) => {
        // Get a unique identifier for this message
        const messageId = messageElement.getAttribute('data-id') || 
                         messageElement.getAttribute('id') || 
                         messageElement.textContent?.slice(0, 50);
        
        if (!messageId || processedMessages.current.has(messageId)) {
          return;
        }
        
        // Mark as processed
        processedMessages.current.add(messageId);
        
        // Find the message text element
        const textElement = messageElement.querySelector('[data-testid="message-text"]') || 
                           messageElement.querySelector('.str-chat__message-text') ||
                           messageElement.querySelector('[class*="message-text"]');
        
        if (!textElement) {
          console.log("TaskPreviewManager - no text element found for message:", messageId);
          return;
        }
        
        const messageText = textElement.textContent || "";
        console.log("TaskPreviewManager - processing message:", messageId, messageText);
        
        // Check if message contains a task share URL
        const taskUrlRegex = /(https?:\/\/[^\s]*\/task\/[^\s]+|localhost:\d+\/task\/[^\s]+)/g;
        const urls = messageText.match(taskUrlRegex) || [];
        
        if (urls.length === 0) {
          return;
        }
        
        console.log("TaskPreviewManager - found URLs:", urls);
        
        // Check if any URL is a task share URL
        const taskShareUrls = urls.filter(url => {
          try {
            let urlToCheck = url;
            if (url.startsWith('localhost:')) {
              urlToCheck = 'http://' + url;
            }
            const urlObj = new URL(urlToCheck);
            const pathParts = urlObj.pathname.split('/').filter(part => part.length > 0);
            return pathParts.length === 2 && pathParts[0] === 'task' && pathParts[1].length > 0;
          } catch {
            return false;
          }
        });
        
        if (taskShareUrls.length === 0) {
          return;
        }
        
        console.log("TaskPreviewManager - valid task URLs:", taskShareUrls);
        
        // Create a container for task previews
        const previewContainer = document.createElement('div');
        previewContainer.className = 'task-preview-container';
        previewContainer.style.marginTop = '8px';
        
        // Insert after the message
        messageElement.appendChild(previewContainer);
        
        // Render task previews
        const root = createRoot(previewContainer);
        root.render(
          <div>
            {taskShareUrls.map((url, index) => (
              <TaskPreview key={index} shareUrl={url} />
            ))}
          </div>
        );
      });
    };

    // Set up mutation observer to watch for new messages
    const observer = new MutationObserver((mutations) => {
      let shouldCheck = false;
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // Check if any added nodes are message elements
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.matches('[data-testid="message"]') || 
                  node.querySelector('[data-testid="message"]') ||
                  node.matches('[class*="message"]') ||
                  node.querySelector('[class*="message"]')) {
                shouldCheck = true;
              }
            }
          });
        }
      });
      
      if (shouldCheck) {
        setTimeout(addTaskPreviews, 100); // Small delay to ensure DOM is ready
      }
    });

    // Start observing
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    observerRef.current = observer;

    // Initial check
    setTimeout(addTaskPreviews, 1000);

    // Cleanup
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  return null; // This component doesn't render anything
};

export default TaskPreviewManager;
