import { useState } from "react";
import { Users2, Check, X } from "lucide-react";
import { StreamChat } from "stream-chat";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getStreamToken, getGroupByStreamChannelId } from "../lib/api";
import useAuthUser from "../hooks/useAuthUser";
import toast from "react-hot-toast";

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

const GroupInviteNotification = ({ message, onAccept, onDecline }) => {
  const { authUser } = useAuthUser();
  const [processing, setProcessing] = useState(false);
  const queryClient = useQueryClient();
  
  const { data: tokenData } = useQuery({
    queryKey: ["streamToken"],
    queryFn: getStreamToken,
    enabled: !!authUser,
  });

  const handleAccept = async () => {
    if (!tokenData?.token || processing) return;
    
    setProcessing(true);
    // Remove from UI immediately for better UX
    onAccept && onAccept(message);
    
    try {
      // Step 1: Add user to group in database using streamChannelId
      // This will automatically add user to group if they're not already a member
      const streamChannelId = message.custom.group_id;
      await getGroupByStreamChannelId(streamChannelId);

      // Step 2: Connect to Stream Chat and join channel
      const client = StreamChat.getInstance(STREAM_API_KEY);
      
      // Check if user is already connected
      if (!client.user || client.user.id !== authUser._id) {
        // Disconnect if different user is connected
        if (client.user && client.user.id !== authUser._id) {
          await client.disconnectUser();
        }
        // Connect user only if not already connected
        if (!client.user) {
          await client.connectUser(
            {
              id: authUser._id,
              name: authUser.fullName,
              image: authUser.profilePic,
            },
            tokenData.token
          );
        }
      }

      // Step 3: Get the group channel and watch it
      // User is already added to group in database, so they can watch the channel
      const groupChannel = client.channel("team", streamChannelId);
      await groupChannel.watch();
      
      // Step 4: Send acceptance message to the group
      // Note: User can send message after watching, no need to addMembers
      await groupChannel.sendMessage({
        text: `${authUser.fullName} đã tham gia nhóm! 🎉`
      });

      // Step 5: Delete the invitation message from Stream Chat
      // Message is in a DM channel between inviter and invitee
      try {
        // Get channel ID from message.cid or reconstruct from invited_by_id
        let channelId = message.cid?.split(":")[1];
        if (!channelId && message.custom?.invited_by_id) {
          // Reconstruct DM channel ID: sorted user IDs joined by "-"
          const userIds = [authUser._id, message.custom.invited_by_id].sort();
          channelId = userIds.join("-");
        }
        
        if (channelId && message.id) {
          const dmChannel = client.channel("messaging", channelId);
          await dmChannel.watch(); // Ensure channel is watched
          await dmChannel.deleteMessage(message.id);
          console.log("Đã xóa invitation message khỏi Stream Chat");
        }
      } catch (deleteError) {
        console.error("Lỗi khi xóa message invitation:", deleteError);
        // Don't fail if delete fails - invitation will be removed from UI anyway
      }

      // Step 6: Refresh queries
      queryClient.invalidateQueries({ queryKey: ["userGroups"] });
      queryClient.invalidateQueries({ queryKey: ["groups"] });
      
      toast.success(`Đã tham gia nhóm "${message.custom.group_name}"!`);
    } catch (error) {
      console.error("Lỗi khi tham gia nhóm:", error);
      toast.error(error.response?.data?.message || "Không thể tham gia nhóm. Vui lòng thử lại.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDecline = async () => {
    if (processing) return;
    
    setProcessing(true);
    // Remove from UI immediately for better UX
    onDecline && onDecline(message);
    
    try {
      // Delete the invitation message from Stream Chat
      const client = StreamChat.getInstance(STREAM_API_KEY);
      
      // Check if user is already connected
      if (!client.user || client.user.id !== authUser._id) {
        if (client.user && client.user.id !== authUser._id) {
          await client.disconnectUser();
        }
        if (!client.user && tokenData?.token) {
          await client.connectUser(
            {
              id: authUser._id,
              name: authUser.fullName,
              image: authUser.profilePic,
            },
            tokenData.token
          );
        }
      }

      // Delete the invitation message from Stream Chat
      if (client.user) {
        try {
          // Get channel ID from message.cid or reconstruct from invited_by_id
          let channelId = message.cid?.split(":")[1];
          if (!channelId && message.custom?.invited_by_id) {
            // Reconstruct DM channel ID: sorted user IDs joined by "-"
            const userIds = [authUser._id, message.custom.invited_by_id].sort();
            channelId = userIds.join("-");
          }
          
          if (channelId && message.id) {
            const dmChannel = client.channel("messaging", channelId);
            await dmChannel.watch(); // Ensure channel is watched
            await dmChannel.deleteMessage(message.id);
            console.log("Đã xóa invitation message khỏi Stream Chat");
          }
        } catch (deleteError) {
          console.error("Lỗi khi xóa message invitation:", deleteError);
          // Don't fail if delete fails - invitation will be removed from UI anyway
        }
      }

      toast.success("Đã từ chối lời mời nhóm");
    } catch (error) {
      console.error("Lỗi khi từ chối lời mời:", error);
      toast.error("Không thể từ chối lời mời. Vui lòng thử lại.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="card bg-base-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="card-body p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="avatar placeholder">
              <div className="bg-primary text-primary-content rounded-full w-12">
                <Users2 className="size-6" />
              </div>
            </div>
            <div>
              <h3 className="font-semibold">Lời mời tham gia nhóm</h3>
              <p className="text-sm text-base-content/70">
                <span className="font-medium">{message.custom.invited_by}</span> đã mời bạn tham gia nhóm{" "}
                <span className="font-medium">"{message.custom.group_name}"</span>
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              className="btn btn-success btn-sm"
              onClick={handleAccept}
              disabled={processing}
            >
              {processing ? (
                <span className="loading loading-spinner loading-xs"></span>
              ) : (
                <Check className="size-4" />
              )}
              Tham gia
            </button>
            <button
              className="btn btn-error btn-sm"
              onClick={handleDecline}
              disabled={processing}
            >
              <X className="size-4" />
              Từ chối
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroupInviteNotification;
