import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  getOutgoingFriendReqs,
  getRecommendedUsers,
  getUserFriends,
  sendFriendRequest,
  getInvitePosts,
  getUserGroups,
  getFriendRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  requestJoinGroup,
} from "../lib/api";
import { Link } from "react-router";
import { CheckCircleIcon, MapPinIcon, UserPlusIcon, UsersIcon, ImageIcon, XIcon, Check, UserPlus, FileText, Smile } from "lucide-react";
import toast from "react-hot-toast";

import { capitialize, getAvatarUrl } from "../lib/utils";

import { getLanguageFlag } from "../components/FriendCard";
import useAuthUser from "../hooks/useAuthUser";

const HomePage = () => {
  const queryClient = useQueryClient();
  const [outgoingRequestsIds, setOutgoingRequestsIds] = useState(new Set());
  const [incomingRequestsMap, setIncomingRequestsMap] = useState(new Map());
  const { authUser } = useAuthUser();

  const { data: friends = [], isLoading: loadingFriends } = useQuery({
    queryKey: ["friends"],
    queryFn: getUserFriends,
  });

  const { data: recommendedUsers = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["users"],
    queryFn: getRecommendedUsers,
  });

  const { data: outgoingFriendReqs } = useQuery({
    queryKey: ["outgoingFriendReqs"],
    queryFn: getOutgoingFriendReqs,
  });

  const { data: friendRequests } = useQuery({
    queryKey: ["friendRequests"],
    queryFn: getFriendRequests,
  });

  const { data: invitePosts = [], isLoading: loadingPosts } = useQuery({
    queryKey: ["invitePosts"],
    queryFn: getInvitePosts,
  });

  const { data: groups = [], isLoading: loadingGroups } = useQuery({
    queryKey: ["groups"],
    queryFn: getUserGroups,
    refetchOnWindowFocus: false,
    staleTime: 30000, // Cache 30 giây
  });

  // Filter posts from friends only
  const friendIds = new Set(friends.map(friend => friend._id));
  const postsFromFriends = invitePosts.filter(post => 
    post.author?._id && friendIds.has(post.author._id)
  );

  // Mutation để tham gia nhóm
  const requestJoinMutation = useMutation({
    mutationFn: (postId) => requestJoinGroup(postId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitePosts"] });
      queryClient.invalidateQueries({ queryKey: ["userGroups"] });
      toast.success("Đã gửi yêu cầu tham gia nhóm thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể gửi yêu cầu tham gia");
    },
  });

  const { mutate: sendRequestMutation, isPending: isSendingRequest } = useMutation({
    mutationFn: sendFriendRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outgoingFriendReqs"] });
      queryClient.invalidateQueries({ queryKey: ["friendRequests"] });
    },
  });

  const { mutate: acceptRequestMutation, isPending: isAcceptingRequest } = useMutation({
    mutationFn: acceptFriendRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["friendRequests"] });
      queryClient.invalidateQueries({ queryKey: ["friends"] });
      queryClient.invalidateQueries({ queryKey: ["outgoingFriendReqs"] });
    },
  });

  const { mutate: rejectRequestMutation, isPending: isRejectingRequest } = useMutation({
    mutationFn: rejectFriendRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["friendRequests"] });
      queryClient.invalidateQueries({ queryKey: ["outgoingFriendReqs"] });
    },
  });

  useEffect(() => {
    const outgoingIds = new Set();
    if (outgoingFriendReqs && outgoingFriendReqs.length > 0) {
      outgoingFriendReqs.forEach((req) => {
        outgoingIds.add(req.recipient._id);
      });
      setOutgoingRequestsIds(outgoingIds);
    }
  }, [outgoingFriendReqs]);

  useEffect(() => {
    const incomingMap = new Map();
    if (friendRequests?.incomingReqs && friendRequests.incomingReqs.length > 0) {
      friendRequests.incomingReqs.forEach((req) => {
        incomingMap.set(req.sender._id, req);
      });
      setIncomingRequestsMap(incomingMap);
    }
  }, [friendRequests]);

  return (
    <div className="flex gap-2 sm:gap-4 lg:gap-6 p-2 sm:p-2 lg:p-3 w-full">
      {/* Main Feed */}
      <div className="flex-1 min-w-0 space-y-3 sm:space-y-4">
        {/* Create Post */}
        <div className="card bg-base-100 shadow">
          <div className="card-body p-4">
            <div className="flex items-center gap-3">
              <div className="avatar">
                <div className="w-10 rounded-full">
                  <img src={getAvatarUrl(authUser?.profilePic)} alt={authUser?.fullName} />
                </div>
              </div>
              <Link
                to="/invite-posts"
                className="flex-1 bg-base-200 hover:bg-base-300 rounded-full px-4 py-2 text-left opacity-70 cursor-pointer transition"
              >
                Hân ơi, bạn đang nghĩ gì thế?
              </Link>
              <div className="flex items-center gap-2">
                <Link to="/invite-posts" className="btn btn-circle btn-ghost btn-sm">
                  <FileText className="size-5 text-primary" />
                </Link>
                <Link to="/invite-posts" className="btn btn-circle btn-ghost btn-sm">
                  <ImageIcon className="size-5 text-success" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Posts Feed */}
        <div className="space-y-3">
          
          {loadingPosts ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg" />
            </div>
          ) : postsFromFriends.length === 0 ? (
            <div className="card bg-base-100 shadow p-8 text-center">
              <p className="opacity-70">
                {invitePosts.length === 0 
                  ? "Chưa có bài đăng nào. Hãy tạo bài đăng đầu tiên!" 
                  : "Bạn bè của bạn chưa đăng bài nào."}
              </p>
            </div>
          ) : (
            postsFromFriends.map((post) => {
              // Kiểm tra user đã là member của nhóm chưa
              const userGroup = groups.find(g => g._id === post.group?._id);
              const isMember = userGroup?.members?.some(m => {
                const memberUserId = typeof m.user === 'object' ? m.user?._id : m.user;
                return memberUserId === authUser?._id;
              }) || false;
              const isAuthor = authUser?._id === post.author?._id;
              
              // Đếm số thành viên của nhóm
              const groupForMemberCount = userGroup || post.group;
              const uniqueMemberIds = new Set();
              if (groupForMemberCount?.members && Array.isArray(groupForMemberCount.members)) {
                groupForMemberCount.members.forEach((member) => {
                  const memberId = typeof member.user === 'object' ? member.user?._id?.toString() : member.user?.toString();
                  if (memberId) {
                    uniqueMemberIds.add(memberId);
                  }
                });
              }
              const memberCount = uniqueMemberIds.size || 0;

              return (
                <div key={post._id} className="card bg-base-100 shadow">
                  <div className="card-body p-4">
                    {/* Post Header */}
                    <div className="flex items-start justify-between mb-0">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="avatar">
                          <div className="w-10 rounded-full">
                            <img src={getAvatarUrl(post.author?.profilePic)} alt={post.author?.fullName} />
                          </div>
                        </div>
                        <div>
                          <Link to={`/profile/${post.author?._id}`} className="font-semibold hover:underline">
                            {post.author?.fullName}
                          </Link>
                          <p className="text-xs opacity-70">
                            Nhóm: <span className="font-medium">{post.group?.name}</span> • {new Date(post.createdAt).toLocaleDateString("vi-VN")}
                          </p>
                        </div>
                      </div>
                      {!isAuthor && (
                        <div className="flex items-center gap-2">
                          {isMember ? (
                            <span className="badge badge-success gap-2">
                              <Check className="size-3" />
                              Đã tham gia
                            </span>
                          ) : (
                            <button
                              onClick={() => requestJoinMutation.mutate(post._id)}
                              className="btn btn-primary btn-sm gap-2"
                              disabled={requestJoinMutation.isPending}
                            >
                              {requestJoinMutation.isPending ? (
                                <span className="loading loading-spinner loading-xs" />
                              ) : (
                                <>
                                  <UserPlus className="size-4" />
                                  Tham gia nhóm
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Post Content - Render HTML */}
                    <div 
                      className="prose prose-sm max-w-none mb-2 break-words"
                      dangerouslySetInnerHTML={{ __html: post.content }}
                    />

                    {/* Post Details */}
                    <div className="flex flex-wrap gap-2 mb-2">
                      {post.targetLanguage && (
                        <span className="badge badge-primary badge-sm">
                          {getLanguageFlag(post.targetLanguage)} {capitialize(post.targetLanguage)}
                        </span>
                      )}
                      {post.maxMembers && (
                        <span className="badge badge-outline badge-sm">
                          <UsersIcon className="size-3 mr-1" />
                          {post.maxMembers} thành viên
                        </span>
                      )}
                      {post.location && (
                        <span className="badge badge-outline badge-sm">
                          <MapPinIcon className="size-3 mr-1" />
                          {post.location}
                        </span>
                      )}
                    </div>

                    {/* Moderation Warning */}
                    {post.isFlagged && post.moderationReason && (
                      <div className="alert alert-warning text-sm mb-2">
                        <div>
                          <p className="font-semibold">⚠️ Cảnh báo nội dung</p>
                          <p>Nội dung này được AI đánh giá là nhạy cảm: {post.moderationReason}</p>
                        </div>
                      </div>
                    )}

                    {/* Group Info - Below Join Button */}
                    {!isAuthor && post.group && (
                      <div className="mt-0 pt-0 border-t border-base-300">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <UsersIcon className="size-4 text-primary" />
                            <div>
                              <p className="font-semibold text-sm">{post.group.name}</p>
                              <p className="text-xs opacity-70">{memberCount} thành viên</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="hidden xl:block w-72 flex-shrink-0 space-y-3 sm:space-y-4 sticky top-4 h-fit max-h-[calc(100vh-5rem)] overflow-y-auto">
        {/* Recommended Users */}
        <div className="card bg-base-100 shadow">
          <div className="card-body p-3">
            <h3 className="font-bold text-base mb-2">Gặp gỡ người học mới</h3>
            <p className="text-xs opacity-70 mb-3">
              Tìm đối tác trao đổi ngôn ngữ phù hợp dựa trên hồ sơ của bạn
            </p>

            {loadingUsers ? (
              <div className="flex justify-center py-8">
                <span className="loading loading-spinner loading-md" />
              </div>
            ) : recommendedUsers.length === 0 ? (
              <div className="text-center py-8 opacity-70">
                <p className="text-sm">Chưa có gợi ý nào</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recommendedUsers.slice(0, 3).map((user) => {
                  const hasRequestBeenSent = outgoingRequestsIds.has(user._id);
                  const incomingRequest = incomingRequestsMap.get(user._id);
                  const hasIncomingRequest = !!incomingRequest;
                  const isPending = isSendingRequest || isAcceptingRequest || isRejectingRequest;

                  return (
                    <div key={user._id} className="p-2 rounded-lg bg-base-200 hover:bg-base-300 transition">
                      <div className="flex items-start gap-2 mb-2">
                        <div className="avatar flex-shrink-0">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-base-300">
                            <img 
                              src={getAvatarUrl(user.profilePic, 'xs')} 
                              alt={user.fullName}
                              className="w-full h-full object-cover"
                              loading="lazy"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = getAvatarUrl("");
                              }}
                            />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm truncate">{user.fullName}</h4>
                          {user.location && (
                            <div className="flex items-center text-xs opacity-70 mt-0.5">
                              <MapPinIcon className="size-3 mr-1" />
                              {user.location}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1 mb-2">
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-primary/10 text-primary border border-primary/30">
                          {getLanguageFlag(user.nativeLanguage)}
                          <span className="font-semibold">Tiếng mẹ đẻ:</span>
                          <span className="opacity-90">{capitialize(user.nativeLanguage)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-accent/10 text-accent border border-accent/30">
                          {getLanguageFlag(user.learningLanguage)}
                          <span className="font-semibold">Đang học:</span>
                          <span className="opacity-90">{capitialize(user.learningLanguage)}</span>
                        </span>
                      </div>

                      {user.bio && <p className="text-xs opacity-70 mb-2 line-clamp-2">{user.bio}</p>}

                      {/* Buttons based on request status */}
                      {hasIncomingRequest ? (
                        // Show Accept/Reject buttons if user sent request to us
                        <div className="flex gap-2">
                          <button
                            className="btn btn-sm btn-success flex-1"
                            onClick={() => acceptRequestMutation(incomingRequest._id)}
                            disabled={isPending}
                          >
                            <CheckCircleIcon className="size-3" />
                            Chấp nhận
                          </button>
                          <button
                            className="btn btn-sm btn-error flex-1"
                            onClick={() => rejectRequestMutation(incomingRequest._id)}
                            disabled={isPending}
                          >
                            <XIcon className="size-3" />
                            Từ chối
                          </button>
                        </div>
                      ) : hasRequestBeenSent ? (
                        // Show "Đã gửi" if we sent request to user
                        <button
                          className="btn btn-sm btn-disabled w-full"
                          disabled
                        >
                          <CheckCircleIcon className="size-3" />
                          Đã gửi
                        </button>
                      ) : (
                        // Show "Gửi lời mời" if no request exists
                        <button
                          className="btn btn-sm btn-primary w-full"
                          onClick={() => sendRequestMutation(user._id)}
                          disabled={isPending}
                        >
                          <UserPlusIcon className="size-3" />
                          Gửi lời mời
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Recommended Groups */}
        <div className="card bg-base-100 shadow">
          <div className="card-body p-3">
            <h3 className="font-bold text-base mb-2">Nhóm học của bạn</h3>
            <p className="text-sm opacity-70 mb-3">
              Các nhóm có học chung ngôn ngữ
            </p>

            {loadingGroups ? (
              <div className="flex justify-center py-8">
                <span className="loading loading-spinner loading-md" />
              </div>
            ) : groups.length === 0 ? (
              <div className="text-center py-8 opacity-70">
                <p className="text-sm">Bạn chưa có nhóm nào</p>
                <Link to="/groups" className="btn btn-sm btn-primary mt-3">
                  Tạo nhóm mới
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {groups.slice(0, 5).map((group) => {
                  // Đếm số thành viên unique, loại bỏ duplicate
                  const uniqueMemberIds = new Set();
                  if (group.members && Array.isArray(group.members)) {
                    group.members.forEach((member) => {
                      const memberId = typeof member.user === 'object' ? member.user?._id?.toString() : member.user?.toString();
                      if (memberId) {
                        uniqueMemberIds.add(memberId);
                      }
                    });
                  }
                  const memberCount = uniqueMemberIds.size || 0;

                  return (
                    <Link
                      key={group._id}
                      to={`/groups/${group._id}`}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-base-200 transition"
                    >
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 rounded-full bg-primary text-primary-content flex items-center justify-center">
                          <UsersIcon className="w-5 h-5 flex-shrink-0" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{group.name}</p>
                        <p className="text-xs opacity-70">{memberCount} thành viên</p>
                      </div>
                    </Link>
                  );
                })}
                {groups.length > 5 && (
                  <Link to="/groups" className="btn btn-sm btn-ghost w-full">
                    Xem tất cả
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
