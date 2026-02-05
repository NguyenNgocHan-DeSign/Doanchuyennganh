import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import useAuthUser from "../hooks/useAuthUser";
import { useQuery } from "@tanstack/react-query";
import { getStreamToken } from "../lib/api";
import { getAvatarUrl } from "../lib/utils";

import {
  Channel,
  ChannelHeader,
  Chat,
  MessageInput,
  MessageList,
  Thread,
  Window,
} from "stream-chat-react";
import { StreamChat } from "stream-chat";
import { Streami18n } from "stream-chat-react";
import toast from "react-hot-toast";

import ChatLoader from "../components/ChatLoader";
import CallButton from "../components/CallButton";
import CustomMessage from "../components/CustomMessage";
import TaskPreview from "../components/TaskPreview";
import ModeratedMessageInput from "../components/ModeratedMessageInput";
import ChatSidebar from "../components/ChatSidebar";
import Navbar from "../components/Navbar";

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

// Custom Vietnamese translations
const viTranslations = {
  "This message was deleted...": "Tin nhắn đã bị xóa...",
  "Message deleted": "Tin nhắn đã xóa",
  "Only visible to you": "Chỉ bạn nhìn thấy",
  "Type your message": "Nhập tin nhắn của bạn",
  "No chats here yet…": "Chưa có cuộc trò chuyện nào...",
  "No chats here yet...": "Chưa có cuộc trò chuyện nào...",
};

const i18nInstance = new Streami18n({
  language: "vi",
  translationsForLanguage: viTranslations,
});

const ChatPage = () => {
  const { id: channelId } = useParams();
  const navigate = useNavigate();

  const [chatClient, setChatClient] = useState(null);
  const [channel, setChannel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isGroupChat, setIsGroupChat] = useState(false);

  const { authUser } = useAuthUser();

  const { data: tokenData } = useQuery({
    queryKey: ["streamToken"],
    queryFn: getStreamToken,
    enabled: !!authUser,
  });

  useEffect(() => {
    let isMounted = true;
    
    const initChat = async () => {
      if (!tokenData?.token || !authUser || !channelId) return;

      try {
        console.log("Initializing stream chat client...");

        const client = StreamChat.getInstance(STREAM_API_KEY);

        // Check connection state and handle appropriately
        if (client.user && client.user.id !== authUser._id) {
          console.log("Disconnecting different user...");
          await client.disconnectUser();
        }
        
        // Only connect if not already connected as the same user
        if (!client.user) {
          console.log("Connecting user to StreamChat...");
          await client.connectUser(
            {
              id: authUser._id,
              name: authUser.fullName,
              image: getAvatarUrl(authUser.profilePic),
            },
            tokenData.token
          );
        }

        let currChannel;
        
        // Check if this is a group channel (starts with "group-") or individual chat
        if (channelId.startsWith("group-")) {
          // This is a group chat
          setIsGroupChat(true);
          currChannel = client.channel("team", channelId);
        } else {
          // This is an individual chat - channelId is the target user ID
          setIsGroupChat(false);
          const targetUserId = channelId;
          const individualChannelId = [authUser._id, targetUserId].sort().join("-");
          
          currChannel = client.channel("messaging", individualChannelId, {
            members: [authUser._id, targetUserId],
          });
        }

        await currChannel.watch();

        if (isMounted) {
          setChatClient(client);
          setChannel(currChannel);
        }
      } catch (error) {
        console.error("Error initializing chat:", error);
        if (isMounted) {
          toast.error("Không thể kết nối đến chat. Vui lòng thử lại.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initChat();
    
    return () => {
      isMounted = false;
    };
  }, [tokenData, authUser, channelId]);

  const handleVideoCall = () => {
    if (channel) {
      const callUrl = `${window.location.origin}/call/${channel.id}`;
      
      const message = isGroupChat 
        ? `Tôi đã bắt đầu cuộc gọi video nhóm. Tham gia tại đây: ${callUrl}`
        : `Tôi đã bắt đầu cuộc gọi video. Tham gia tại đây: ${callUrl}`;

      channel.sendMessage({
        text: message,
      });

      toast.success(isGroupChat ? "Đã gửi liên kết gọi video nhóm!" : "Đã gửi liên kết gọi video!");
    }
  };

  if (loading || !chatClient || !channel) return <ChatLoader />;

  return (
    <div className="w-screen h-screen bg-base-100 overflow-hidden flex flex-col">
      {/* Navbar phía trên */}
      <Navbar />

      {/* Main content với sidebar và chat */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar cố định - Danh sách bạn bè */}
        <ChatSidebar />

        {/* Chat Container */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <Chat client={chatClient} i18nInstance={i18nInstance}>
            <Channel channel={channel}>
              <div className="w-full h-full relative flex flex-col">
                <CallButton handleVideoCall={handleVideoCall} />
                <Window>
                  <div className="flex flex-col h-full">
                    {/* Channel Header */}
                    <div className="flex-shrink-0">
                      <ChannelHeader />
                    </div>

                    {/* Messages Area - Scrollable */}
                    <div className="flex-1 overflow-hidden">
                      <MessageList Message={CustomMessage} />
                    </div>

                    {/* Input Area with AI Moderation */}
                    <div className="flex-shrink-0">
                      <ModeratedMessageInput focus />
                    </div>
                  </div>
                </Window>
              </div>
              <Thread />
            </Channel>
          </Chat>
        </div>
      </div>
    </div>
  );
};
export default ChatPage;
