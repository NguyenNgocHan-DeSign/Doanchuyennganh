import { Link, useLocation } from "react-router";
import useAuthUser from "../hooks/useAuthUser";
import { useQuery } from "@tanstack/react-query";
import { BellIcon, HomeIcon, BackpackIcon, UsersIcon, Users2Icon, BotIcon, Bookmark, Clock, Video, ListTodo, Settings, LogOut } from "lucide-react";
import { getAvatarUrl } from "../lib/utils";
import { getUserFriends, getFriendRequests } from "../lib/api";
import useGroupInvitations from "../hooks/useGroupInvitations";
import Avatar from "./Avatar";

const Sidebar = () => {
  const { authUser } = useAuthUser();
  const location = useLocation();
  const currentPath = location.pathname;
  const isChatAIPage = location.pathname === "/chat-ai";

  const { data: friends = [], isLoading: loadingFriends, error: friendsError } = useQuery({
    queryKey: ["friends"],
    queryFn: getUserFriends,
    retry: 1,
    staleTime: 30000,
  });

  // Get notifications count
  const { data: friendRequests } = useQuery({
    queryKey: ["friendRequests"],
    queryFn: getFriendRequests,
  });

  const { invitations: groupInvitations } = useGroupInvitations();

  // Calculate unread notifications count
  const incomingRequests = friendRequests?.incomingReqs || [];
  const unreadCount = incomingRequests.length + groupInvitations.length;

  return (
    <aside className="fixed left-0 top-0 w-64 bg-base-200 border-r border-base-300 hidden lg:flex flex-col h-screen z-20 overflow-y-auto">
      {!isChatAIPage && (
        <div className="p-5 border-b border-base-300 flex-shrink-0">
          <Link to="/" className="flex items-center gap-2.5">
            <BackpackIcon className="size-9 text-primary" />
            <span className="text-xl font-bold font-mono bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary  tracking-wider">
            HỌC CÙNG NHAU
            </span>
          </Link>
        </div>
      )}

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {/* User Profile */}
        <Link
          to="/profile"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-base-300 transition-colors ${
            currentPath === "/profile" ? "bg-base-300" : ""
          }`}
        >
          <Avatar 
            src={authUser?.profilePic}
            alt={authUser?.fullName}
            size="md"
          />
          <span className="font-semibold">{authUser?.fullName}</span>
        </Link>

        <Link
          to="/friends"
          className={`btn btn-ghost justify-start w-full gap-3 px-3 normal-case ${
            currentPath === "/friends" ? "btn-active" : ""
          }`}
        >
          <UsersIcon className="size-6 text-primary" />
          <span>Bạn bè</span>
        </Link>

        <Link
          to="/groups"
          className={`btn btn-ghost justify-start w-full gap-3 px-3 normal-case ${
            currentPath === "/groups" || currentPath.startsWith("/groups/") ? "btn-active" : ""
          }`}
        >
          <Users2Icon className="size-6 text-primary" />
          <span>Nhóm</span>
        </Link>

        <Link
          to="/invite-posts"
          className={`btn btn-ghost justify-start w-full gap-3 px-3 normal-case ${
            currentPath === "/invite-posts" ? "btn-active" : ""
          }`}
        >
          <Bookmark className="size-6 text-primary" />
          <span>Bài đăng của bạn</span>
        </Link>

        {/* FRIENDS SECTION */}
        <div className="border-t border-base-300 mt-4 pt-4">
          <div className="px-3 pb-2">
            <h3 className="text-xs font-semibold text-base-content/70 uppercase tracking-wider mb-2">
              Bạn bè
            </h3>
          </div>
          <div className="px-3 pb-2 max-h-64 overflow-y-auto scrollbar-hide">
            {loadingFriends ? (
              <div className="flex justify-center py-4">
                <span className="loading loading-spinner loading-sm" />
              </div>
            ) : friendsError ? (
              <div className="text-center py-4">
                <p className="text-xs text-error">Lỗi khi tải danh sách bạn bè</p>
                <p className="text-xs text-base-content/50 mt-1">Vui lòng thử lại sau</p>
              </div>
            ) : friends.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-xs text-base-content/50">Chưa có bạn bè</p>
              </div>
            ) : (
              <div className="space-y-1">
                {friends.slice(0, 10).map((friend) => (
                  <Link
                    key={friend._id}
                    to={`/chat/${friend._id}`}
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-base-300 transition-colors group"
                  >
                    <Avatar 
                      src={friend.profilePic}
                      alt={friend.fullName || 'Friend'}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                        {friend.fullName || 'Unknown'}
                      </p>
                    </div>
                  </Link>
                ))}
                {friends.length > 10 && (
                  <Link
                    to="/friends"
                    className="flex items-center justify-center p-2 rounded-lg hover:bg-base-300 transition-colors text-xs text-primary font-medium"
                  >
                    Xem tất cả ({friends.length})
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>
    </aside>
  );
};
export default Sidebar;
