import { useState, useRef, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Megaphone, Users2, Send, Trash2, UserPlus, Check, X, Users, AlertTriangle, CheckCircle, Lightbulb, ShieldAlert } from "lucide-react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { 
  getInvitePosts, 
  createInvitePost, 
  getUserGroups, 
  deleteInvitePost,
  requestJoinGroup,
  getJoinRequests,
  approveJoinRequest,
  rejectJoinRequest
} from "../lib/api";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";
import useAuthUser from "../hooks/useAuthUser";
import { getAvatarUrl } from "../lib/utils";

// Component để hiển thị từng bài post
const PostCard = ({ post, authUser, groups }) => {
  const queryClient = useQueryClient();
  const [showRequests, setShowRequests] = useState(false);
  const contentRef = useRef(null);
  
  // Xử lý lỗi load ảnh sau khi render
  useEffect(() => {
    if (contentRef.current) {
      const imgs = contentRef.current.querySelectorAll('img');
      console.log(`[PostCard] Tìm thấy ${imgs.length} ảnh trong bài đăng ${post._id}`);
      
      imgs.forEach((img, index) => {
        console.log(`[PostCard] Image ${index + 1} src:`, img.src);
        
        // Kiểm tra nếu vẫn còn base64 (chưa được replace)
        if (img.src.startsWith('data:image')) {
          console.error(`[PostCard] ⚠️ Ảnh ${index + 1} vẫn là base64! URL: ${img.src.substring(0, 50)}...`);
        }
        
        img.onerror = function() {
          console.error(`[PostCard] ❌ Failed to load image ${index + 1}:`, img.src);
          console.error(`[PostCard] Image naturalWidth:`, img.naturalWidth, 'naturalHeight:', img.naturalHeight);
          
          // Nếu là base64, không retry vì đã lỗi từ đầu
          if (img.src.startsWith('data:image')) {
            console.error(`[PostCard] ⚠️ Ảnh vẫn là base64, không thể load!`);
            img.style.display = 'none';
            return;
          }
          
          // Chỉ retry một lần cho URL
          if (!img.dataset.retried) {
            img.dataset.retried = 'true';
            const originalSrc = img.src.split('?')[0]; // Remove existing query params
            img.src = originalSrc + '?retry=' + Date.now();
          } else {
            // Đã retry rồi mà vẫn lỗi, ẩn ảnh
            img.style.display = 'none';
          }
        };
        
        img.onload = function() {
          console.log(`[PostCard] ✅ Image ${index + 1} loaded successfully:`, img.src);
        };
      });
    }
  }, [post.content, post._id]);
  const isAuthor = authUser?._id === post.author?._id;
  
  // Kiểm tra user đã là member của nhóm chưa
  const userGroup = groups.find(g => g._id === post.group?._id);
  const isMember = userGroup?.members?.some(m => {
    const memberUserId = typeof m.user === 'object' ? m.user?._id : m.user;
    return memberUserId === authUser?._id;
  }) || false;

  // Query để lấy join requests (chỉ tác giả mới thấy)
  const { data: joinRequests = [], refetch: refetchRequests } = useQuery({
    queryKey: ["joinRequests", post._id],
    queryFn: () => getJoinRequests(post._id),
    enabled: isAuthor && showRequests,
  });

  // Mutation để gửi request tham gia
  const requestJoinMutation = useMutation({
    mutationFn: () => requestJoinGroup(post._id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitePosts"] });
      queryClient.invalidateQueries({ queryKey: ["userGroups"] });
      toast.success("Đã gửi yêu cầu tham gia nhóm thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể gửi yêu cầu tham gia");
    },
  });

  // Mutation để duyệt request
  const approveMutation = useMutation({
    mutationFn: (requestId) => approveJoinRequest(post._id, requestId),
    onSuccess: () => {
      refetchRequests();
      queryClient.invalidateQueries({ queryKey: ["invitePosts"] });
      queryClient.invalidateQueries({ queryKey: ["userGroups"] });
      toast.success("Đã duyệt yêu cầu tham gia nhóm!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể duyệt yêu cầu");
    },
  });

  // Mutation để từ chối request
  const rejectMutation = useMutation({
    mutationFn: (requestId) => rejectJoinRequest(post._id, requestId),
    onSuccess: () => {
      refetchRequests();
      toast.success("Đã từ chối yêu cầu tham gia nhóm");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể từ chối yêu cầu");
    },
  });

  // Mutation để xóa bài
  const deletePostMutation = useMutation({
    mutationFn: (postId) => deleteInvitePost(postId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitePosts"] });
      toast.success("Đã xóa bài viết thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể xóa bài viết");
    },
  });

  const pendingRequests = joinRequests.filter(r => r.status === "pending");

  return (
    <div className="card bg-base-100 shadow">
      <div className="card-body p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3 flex-1">
            <div className="avatar">
              <div className="w-12 rounded-full">
                <img src={getAvatarUrl(post.author?.profilePic)} alt={post.author?.fullName} />
              </div>
            </div>
            <div>
              <p className="font-semibold">{post.author?.fullName}</p>
              <p className="text-xs opacity-70">
                Nhóm: <span className="font-medium">{post.group?.name}</span> • {new Date(post.createdAt).toLocaleDateString("vi-VN")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAuthor && (
              <>
                <button
                  onClick={() => setShowRequests(!showRequests)}
                  className="btn btn-ghost btn-sm gap-2"
                  title="Xem yêu cầu tham gia"
                >
                  <Users className="size-4" />
                  {pendingRequests.length > 0 && (
                    <span className="badge badge-error badge-sm">{pendingRequests.length}</span>
                  )}
                </button>
                <button
                  onClick={() => {
                    if (window.confirm("Bạn có chắc chắn muốn xóa bài viết này?")) {
                      deletePostMutation.mutate(post._id);
                    }
                  }}
                  className="btn btn-ghost btn-sm btn-circle text-error hover:bg-error/10"
                  disabled={deletePostMutation.isPending}
                  title="Xóa bài viết"
                >
                  {deletePostMutation.isPending ? (
                    <span className="loading loading-spinner loading-xs" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                </button>
              </>
            )}
            {!isAuthor && !isMember && (
              <button
                onClick={() => requestJoinMutation.mutate()}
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
            {!isAuthor && isMember && (
              <span className="badge badge-success gap-2">
                <Check className="size-3" />
                Đã tham gia
              </span>
            )}
          </div>
        </div>
        
        {/* Render HTML content với dangerouslySetInnerHTML để hiển thị ảnh */}
        <div 
          ref={contentRef}
          className="text-base mb-3 prose prose-sm max-w-none 
            [&_img]:max-w-full [&_img]:max-h-[600px] [&_img]:w-auto [&_img]:h-auto 
            [&_img]:rounded-lg [&_img]:my-2 [&_img]:object-contain 
            [&_img]:mx-auto [&_img]:block [&_p]:mb-2"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />
        
        {post.isFlagged && post.moderationReason && (
          <div className="alert alert-warning text-sm">
            <div>
              <p className="font-semibold">⚠️ Cảnh báo nội dung</p>
              <p>Nội dung này được AI đánh giá là nhạy cảm: {post.moderationReason}</p>
            </div>
          </div>
        )}

        {/* Danh sách requests (chỉ tác giả mới thấy) */}
        {isAuthor && showRequests && (
          <div className="mt-4 border-t pt-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Users className="size-4" />
              Yêu cầu tham gia nhóm ({pendingRequests.length})
            </h3>
            {joinRequests.length === 0 ? (
              <p className="text-sm text-base-content/70">Chưa có yêu cầu nào</p>
            ) : (
              <div className="space-y-2">
                {joinRequests.map((request) => (
                  <div
                    key={request._id}
                    className="flex items-center justify-between p-3 bg-base-100 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="avatar">
                        <div className="w-8 rounded-full">
                          <img
                            src={getAvatarUrl(request.user?.profilePic)}
                            alt={request.user?.fullName}
                          />
                        </div>
                      </div>
                      <div>
                        <p className="font-medium text-sm">{request.user?.fullName}</p>
                        <p className="text-xs text-base-content/60">
                          {new Date(request.createdAt).toLocaleString("vi-VN")}
                        </p>
                        {request.message && (
                          <p className="text-xs text-base-content/70 mt-1">
                            {request.message}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {request.status === "pending" && (
                        <>
                          <button
                            onClick={() => approveMutation.mutate(request._id)}
                            className="btn btn-success btn-xs gap-1"
                            disabled={approveMutation.isPending}
                          >
                            <Check className="size-3" />
                            Duyệt
                          </button>
                          <button
                            onClick={() => rejectMutation.mutate(request._id)}
                            className="btn btn-error btn-xs gap-1"
                            disabled={rejectMutation.isPending}
                          >
                            <X className="size-3" />
                            Từ chối
                          </button>
                        </>
                      )}
                      {request.status === "approved" && (
                        <span className="badge badge-success">Đã duyệt</span>
                      )}
                      {request.status === "rejected" && (
                        <span className="badge badge-error">Đã từ chối</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const InvitePostsPage = () => {
  const queryClient = useQueryClient();
  const { authUser } = useAuthUser();
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [realtimeCheck, setRealtimeCheck] = useState(null); // { isSensitive, reason, isChecking }
  const checkTimeoutRef = useRef(null);

  // React Quill Editor State
  const [editorContent, setEditorContent] = useState("");

  // React Quill Modules Configuration
  const quillModules = useMemo(() => ({
    toolbar: [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'align': [] }],
      ['link', 'image', 'blockquote', 'code-block'],
      ['clean']
    ],
  }), []);

  const quillFormats = [
    'header',
    'bold', 'italic', 'underline', 'strike',
    'list',
    'align',
    'link', 'image', 'blockquote', 'code-block'
  ];

  // Ref for editor container
  const editorRef = useRef(null);

  // Handle editor change
  const handleEditorChange = (content, delta, source, editor) => {
    setEditorContent(content);
    
    // Get plain text for moderation
    const text = editor.getText();
    
    // Auto-resize editor based on content
    if (editorRef.current) {
      const editorElement = editorRef.current.querySelector('.ql-editor');
      if (editorElement) {
        // Reset height to auto to get the correct scrollHeight
        editorElement.style.height = 'auto';
        // Set height based on scrollHeight, with minimum height
        const newHeight = Math.max(300, editorElement.scrollHeight);
        editorElement.style.height = `${newHeight}px`;
        
        // Also update container height
        const containerElement = editorRef.current.querySelector('.ql-container');
        if (containerElement) {
          containerElement.style.height = 'auto';
          containerElement.style.height = `${newHeight + 2}px`; // +2 for border
        }
      }
    }
    
    // Clear timeout cũ
    if (checkTimeoutRef.current) {
      clearTimeout(checkTimeoutRef.current);
    }

    // Set timeout mới để check moderation
    checkTimeoutRef.current = setTimeout(() => {
      checkContentRealtime(text);
    }, 1500);
  };

  // Lấy nội dung text thuần từ React Quill (cho moderation)
  const getEditorContent = () => {
    // Create a temporary div to extract text from HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = editorContent;
    return tempDiv.textContent || tempDiv.innerText || "";
  };

  // Lấy nội dung HTML từ React Quill (để lưu)
  const getEditorHtml = () => {
    return editorContent || "";
  };

  // Set nội dung cho React Quill
  const setEditorContentValue = (html) => {
    setEditorContent(html || "");
  };

  // Kiểm duyệt realtime (debounced)
  const checkContentRealtime = async (text) => {
    if (!text || text.trim().length < 10) {
      setRealtimeCheck(null);
      return;
    }

    setRealtimeCheck({ isChecking: true });

    try {
      const response = await axiosInstance.post('/invite-posts/check-content', {
        content: text.trim()
      });
      
      setRealtimeCheck({
        isChecking: false,
        isSensitive: response.data.isSensitive,
        reason: response.data.reason,
        confidence: response.data.confidence,
      });
    } catch (error) {
      console.error('Lỗi kiểm duyệt realtime:', error);
      setRealtimeCheck({ isChecking: false });
    }
  };


  const { data: groups = [], isLoading: groupsLoading } = useQuery({
    queryKey: ["userGroups"],
    queryFn: getUserGroups,
  });

  const {
    data: posts = [],
    isLoading: postsLoading,
  } = useQuery({
    queryKey: ["invitePosts"],
    queryFn: () => getInvitePosts(),
  });

  const createPostMutation = useMutation({
    mutationFn: (payload) => createInvitePost(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["invitePosts"] });
      setEditorContentValue("");
      toast.success("Đăng bài mời nhóm thành công!");
    },
    onError: (error) => {
      const moderation = error.response?.data?.moderation;
      if (moderation?.isSensitive) {
        toast.error(
          moderation.reason ||
            error.response?.data?.message ||
            "Bài viết của bạn chứa nội dung không phù hợp và đã bị chặn."
        );
        return;
      }
      toast.error(error.response?.data?.message || "Không thể đăng bài mời nhóm");
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: (postId) => deleteInvitePost(postId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitePosts"] });
      toast.success("Đã xóa bài viết thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể xóa bài viết");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedGroupId) {
      toast.error("Vui lòng chọn nhóm cần mời");
      return;
    }
    const editorText = getEditorContent();
    if (!editorText.trim()) {
      toast.error("Vui lòng nhập nội dung bài viết");
      return;
    }
    // Lấy HTML để lưu (giữ nguyên formatting)
    const editorHtml = getEditorHtml();
    createPostMutation.mutate({
      groupId: selectedGroupId,
      content: editorHtml.trim(),
    });
  };

  return (
    <div className="flex gap-2 sm:gap-4 p-2 sm:p-4">
      {/* Main Content */}
      <div className="flex-1 max-w-4xl mx-auto space-y-3 sm:space-y-4">
        {/* Header */}
        <div className="card bg-base-100 shadow">
          <div className="card-body p-4">
            <div className="flex items-center gap-3">
              <Megaphone className="size-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Đăng bài mời vào nhóm</h1>
                <p className="text-sm opacity-70">
                  Viết một bài giới thiệu nhóm của bạn để mời mọi người cùng tham gia học tập.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Form tạo bài */}
        <div className="card bg-base-100 shadow">
          <div className="card-body p-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold flex items-center gap-2">
                    <Users2 className="size-4" />
                    Chọn nhóm để mời
                  </span>
                </label>
                <select
                  className="select select-bordered w-full"
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  disabled={groupsLoading}
                >
                  <option value="">-- Chọn nhóm --</option>
                  {groups.map((group) => (
                    <option key={group._id} value={group._id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Nội dung bài mời</span>
                </label>
                
                {/* React Quill Editor */}
                <div className="border border-base-300 rounded-lg overflow-hidden bg-base-100" ref={editorRef}>
                  <ReactQuill
                    theme="snow"
                    value={editorContent}
                    onChange={handleEditorChange}
                    modules={quillModules}
                    formats={quillFormats}
                    placeholder="Giới thiệu nhóm, mục tiêu học tập, thời gian hoạt động, v.v..."
                    style={{
                      minHeight: '350px',
                    }}
                    className="quill-editor-auto-resize"
                  />
                </div>
                
                {/* Realtime moderation feedback */}
                {realtimeCheck && (
                  <div className="mt-2">
                    {realtimeCheck.isChecking ? (
                      <div className="flex items-center gap-2 text-sm opacity-70">
                        <span className="loading loading-spinner loading-xs"></span>
                        <span>Đang kiểm tra nội dung...</span>
                      </div>
                    ) : realtimeCheck.isSensitive ? (
                      <div className="alert alert-error text-sm py-2">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="size-4 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold">Cảnh báo: Nội dung có vấn đề</p>
                            <p className="text-xs">{realtimeCheck.reason}</p>
                            {realtimeCheck.confidence && (
                              <p className="text-xs opacity-70">
                                Độ tin cậy: {Math.round(realtimeCheck.confidence * 100)}%
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-success">
                        <CheckCircle className="size-4" />
                        <span>Nội dung an toàn</span>
                      </div>
                    )}
                  </div>
                )}
                
                <label className="label">
                  <span className="label-text-alt opacity-70">
                    Sử dụng thanh công cụ ở trên để format text. AI sẽ tự động kiểm tra nội dung khi bạn gõ.
                  </span>
                </label>
              </div>

              {/* Thông báo về AI moderation */}
              {realtimeCheck?.isSensitive ? (
                <div className="bg-error/10 border border-error/20 p-3 rounded-lg">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="size-5 text-error flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-error mb-1">
                        Không thể đăng bài
                      </p>
                      <p className="text-sm opacity-80">
                        Vui lòng chỉnh sửa nội dung để loại bỏ phần vi phạm. Bạn có thể thử lại sau khi sửa.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-info/10 p-3 rounded-lg">
                  <div className="flex items-start gap-2">
                    <Lightbulb className="size-5 text-info flex-shrink-0 mt-0.5" />
                    <p className="text-sm opacity-80">
                      <strong>Gợi ý:</strong> AI sẽ tự động kiểm tra nội dung khi bạn gõ. 
                      Nếu có vấn đề, bạn sẽ được thông báo ngay để chỉnh sửa.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setEditorContent("");
                    setSelectedGroupId("");
                    setRealtimeCheck(null);
                  }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-primary gap-2"
                  disabled={
                    createPostMutation.isPending || 
                    realtimeCheck?.isChecking || 
                    realtimeCheck?.isSensitive
                  }
                  title={
                    realtimeCheck?.isSensitive 
                      ? "Không thể đăng bài vì nội dung vi phạm" 
                      : realtimeCheck?.isChecking 
                      ? "Đang kiểm tra nội dung..." 
                      : ""
                  }
                >
                  {createPostMutation.isPending ? (
                    <span className="loading loading-spinner loading-sm" />
                  ) : realtimeCheck?.isChecking ? (
                    <>
                      <span className="loading loading-spinner loading-sm" />
                      Đang kiểm tra...
                    </>
                  ) : realtimeCheck?.isSensitive ? (
                    <>
                      <X className="size-4" />
                      Không thể đăng
                    </>
                  ) : (
                    <>
                      <Send className="size-4" />
                      Đăng bài
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Danh sách bài mời */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold px-2">Các bài mời mới nhất</h2>
          {postsLoading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg" />
            </div>
          ) : posts.length === 0 ? (
            <div className="card bg-base-100 shadow p-8 text-center">
              <p className="opacity-70">Chưa có bài mời nào.</p>
            </div>
          ) : (
            posts.map((post) => (
              <PostCard 
                key={post._id} 
                post={post} 
                authUser={authUser} 
                groups={groups}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default InvitePostsPage;


