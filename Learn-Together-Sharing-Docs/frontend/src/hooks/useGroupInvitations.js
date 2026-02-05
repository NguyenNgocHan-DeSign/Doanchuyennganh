import { useState, useEffect } from "react";
import { StreamChat } from "stream-chat";
import { useQuery } from "@tanstack/react-query";
import { getStreamToken, getUserGroups } from "../lib/api";
import useAuthUser from "./useAuthUser";

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

const useGroupInvitations = () => {
  const { authUser } = useAuthUser();
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);

  const { data: tokenData } = useQuery({
    queryKey: ["streamToken"],
    queryFn: getStreamToken,
    enabled: !!authUser,
  });

  // Get user groups to filter out invitations for groups user is already a member of
  const { data: userGroups = [] } = useQuery({
    queryKey: ["userGroups"],
    queryFn: getUserGroups,
    enabled: !!authUser,
  });

  useEffect(() => {
    const loadInvitations = async () => {
      if (!tokenData?.token || !authUser) return;

      try {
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

        // Get all messaging channels where user is a member
        const filter = {
          type: 'messaging',
          members: { $in: [authUser._id] }
        };
        
        const sort = { last_message_at: -1 };
        const channels = await client.queryChannels(filter, sort);
        
        const groupInvites = [];
        
        // Check each channel for group invitation messages
        for (const channel of channels) {
          const messages = await channel.query({
            messages: { limit: 50 }
          });
          
          const inviteMessages = messages.messages.filter(msg => {
            // Check if message is a group invitation
            if (msg.custom?.type !== 'group_invitation') return false;
            // Not sent by current user
            if (msg.user?.id === authUser._id) return false;
            // Not deleted
            if (msg.deleted_at) return false;
            
            // Check if user is already a member of this group
            const groupId = msg.custom?.group_id;
            if (groupId) {
              // Check if user is already a member in any of their groups
              const isAlreadyMember = userGroups.some(group => {
                const groupStreamId = group.streamChannelId || group.id;
                if (groupStreamId === groupId) {
                  // Check if user is a member
                  return group.members?.some(m => {
                    const memberId = typeof m.user === 'object' ? m.user?._id : m.user;
                    return memberId === authUser._id;
                  });
                }
                return false;
              });
              
              // Don't show invitation if user is already a member
              if (isAlreadyMember) return false;
            }
            
            return true;
          });
          
          groupInvites.push(...inviteMessages);
        }
        
        setInvitations(groupInvites);
      } catch (error) {
        console.error("Lỗi khi tải lời mời nhóm:", error);
      } finally {
        setLoading(false);
      }
    };

    loadInvitations();
  }, [tokenData, authUser, userGroups]);

  const removeInvitation = (messageId) => {
    setInvitations(prev => prev.filter(inv => inv.id !== messageId));
  };

  return {
    invitations,
    loading,
    removeInvitation
  };
};

export default useGroupInvitations;
