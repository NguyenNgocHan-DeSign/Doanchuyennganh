import { Link, useLocation } from "react-router";
import useAuthUser from "../hooks/useAuthUser";
import { BellIcon, LogOutIcon, BackpackIcon, HomeIcon, UsersIcon, Users2Icon, BotIcon } from "lucide-react";
import ThemeSelector from "./ThemeSelector";
import useLogout from "../hooks/useLogout";
import { getAvatarUrl } from "../lib/utils";
import { useQuery } from "@tanstack/react-query";
import { getFriendRequests } from "../lib/api";
import useGroupInvitations from "../hooks/useGroupInvitations";

const Navbar = () => {
  const { authUser } = useAuthUser();
  const location = useLocation();
  const isChatPage = location.pathname?.startsWith("/chat");
  const currentPath = location.pathname;

  // const queryClient = useQueryClient();
  // const { mutate: logoutMutation } = useMutation({
  //   mutationFn: logout,
  //   onSuccess: () => queryClient.invalidateQueries({ queryKey: ["authUser"] }),
  // });

  const { logoutMutation } = useLogout();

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
    <nav className="bg-base-200 border-b border-base-300 sticky top-0 z-30 h-16 flex items-center flex-shrink-0">
      <div className="w-full px-2 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between w-full">
          {/* LEFT - Logo (only on chat page) */}
          {isChatPage && (
            <div className="hidden lg:flex items-center gap-2.5 lg:w-48">
              <Link to="/" className="flex items-center gap-2.5">
                <BackpackIcon className="size-8 text-primary" />
                <span className="text-lg font-bold font-mono bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary tracking-wider">
                  HỌC CÙNG NHAU
                </span>
              </Link>
            </div>
          )}

          {/* LEFT - Empty spacer (on home page) */}
          {!isChatPage && (
            <div className="hidden lg:block lg:w-48"></div>
          )}

          {/* CENTER NAVIGATION - Only on home page */}
          {!isChatPage && (
            <div className="hidden lg:flex items-center gap-3 justify-center mx-auto">
            <Link
              to="/"
              className={`btn btn-ghost btn-square ${
                currentPath === "/" ? "bg-base-300" : ""
              }`}
            >
              <HomeIcon className="size-6" />
            </Link>

            <Link
              to="/friends"
              className={`btn btn-ghost btn-square ${
                currentPath === "/friends" ? "bg-base-300" : ""
              }`}
            >
              <UsersIcon className="size-6" />
            </Link>

            <Link
              to="/notifications"
              className={`btn btn-ghost btn-square relative ${
                currentPath === "/notifications" ? "bg-base-300" : ""
              }`}
            >
              <BellIcon className="size-6" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 bg-error text-error-content text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1.5">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/groups"
              className={`btn btn-ghost btn-square ${
                currentPath === "/groups" || currentPath.startsWith("/groups/") ? "bg-base-300" : ""
              }`}
            >
              <Users2Icon className="size-6" />
            </Link>

            <Link
              to="/chat-ai"
              className={`btn btn-ghost btn-square ${
                currentPath === "/chat-ai" ? "bg-base-300" : ""
              }`}
            >
              <BotIcon className="size-6" />
            </Link>
          </div>
          )}

          {/* RIGHT SIDE */}
          <div className="flex items-center gap-3 sm:gap-4 lg:flex-1 lg:justify-end ml-auto">
            <Link to={"/invite-posts"} className="hidden sm:block">
              <button className="btn btn-ghost btn-sm">
                Mời vào nhóm
              </button>
            </Link>
            <Link to={"/notifications"} className="lg:hidden">
              <button className="btn btn-ghost btn-circle relative">
                <BellIcon className="h-6 w-6 text-base-content opacity-70" />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 bg-error text-error-content text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1.5 border-2 border-base-200 shadow-sm">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            </Link>

            <ThemeSelector />

            <Link to="/profile">
              <div className="avatar cursor-pointer">
                <div className="w-9 rounded-full">
                  <img src={getAvatarUrl(authUser?.profilePic)} alt="Ảnh đại diện" rel="noreferrer" />
                </div>
              </div>
            </Link>

            <button className="btn btn-ghost btn-circle" onClick={logoutMutation}>
              <LogOutIcon className="h-6 w-6 text-base-content opacity-70" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};
export default Navbar;
