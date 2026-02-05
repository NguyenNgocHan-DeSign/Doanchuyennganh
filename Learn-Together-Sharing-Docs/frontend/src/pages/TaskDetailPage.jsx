import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { 
  CheckCircle, 
  Circle, 
  Clock, 
  User, 
  Calendar, 
  Flag, 
  Tag,
  AlertCircle,
  ArrowLeft,
  Share2,
  Archive,
  Trash2,
  Plus,
  Minus
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getTaskByShareUrl, updateTask, deleteTask, toggleTaskArchive, createTask, getGroupMembers } from "../lib/api";
import useAuthUser from "../hooks/useAuthUser";
import toast from "react-hot-toast";
import AssignmentDropdown from "../components/AssignmentDropdown";

const TaskDetailPage = () => {
  const { shareToken } = useParams();
  const navigate = useNavigate();
  const { authUser } = useAuthUser();
  const [editingField, setEditingField] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [showSubtasks, setShowSubtasks] = useState(true);
  const [showAddSubtask, setShowAddSubtask] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [groupMembers, setGroupMembers] = useState([]);

  const queryClient = useQueryClient();

  // Fetch task by share URL
  const { data: task, isLoading, error } = useQuery({
    queryKey: ["sharedTask", shareToken],
    queryFn: () => getTaskByShareUrl(shareToken),
    enabled: !!shareToken,
  });

  // Update task mutation
  const updateTaskMutation = useMutation({
    mutationFn: ({ taskId, taskData }) => updateTask(taskId, taskData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sharedTask", shareToken] });
      toast.success("Cập nhật nhiệm vụ thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể cập nhật nhiệm vụ");
    },
  });

  // Delete task mutation
  const deleteTaskMutation = useMutation({
    mutationFn: (taskId) => deleteTask(taskId),
    onSuccess: () => {
      toast.success("Xóa nhiệm vụ thành công!");
      navigate("/groups");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể xóa nhiệm vụ");
    },
  });

  // Archive task mutation
  const archiveTaskMutation = useMutation({
    mutationFn: (taskId) => toggleTaskArchive(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sharedTask", shareToken] });
      toast.success("Cập nhật trạng thái lưu trữ nhiệm vụ thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể cập nhật nhiệm vụ");
    },
  });

  // Create subtask mutation
  const createSubtaskMutation = useMutation({
    mutationFn: (subtaskData) => createTask(task.todoList.group._id, subtaskData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sharedTask", shareToken] });
      setNewSubtaskTitle("");
      setShowAddSubtask(false);
      toast.success("Tạo nhiệm vụ con thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể tạo nhiệm vụ con");
    },
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="size-6 text-success" />;
      case "in_progress":
        return <Clock className="size-6 text-info" />;
      case "cancelled":
        return <AlertCircle className="size-6 text-error" />;
      default:
        return <Circle className="size-6 text-base-content/50" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "completed":
        return "text-success";
      case "in_progress":
        return "text-info";
      case "cancelled":
        return "text-error";
      default:
        return "text-warning";
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "urgent":
        return "text-error";
      case "high":
        return "text-warning";
      case "medium":
        return "text-info";
      case "low":
        return "text-success";
      default:
        return "text-base-content/50";
    }
  };

  const getPriorityIcon = (priority) => {
    return <Flag className={`size-5 ${getPriorityColor(priority)}`} />;
  };

  const handleStatusChange = (newStatus) => {
    updateTaskMutation.mutate({ taskId: task._id, taskData: { status: newStatus } });
  };

  const handlePriorityChange = (newPriority) => {
    updateTaskMutation.mutate({ taskId: task._id, taskData: { priority: newPriority } });
  };

  const handleProgressChange = (newProgress) => {
    updateTaskMutation.mutate({ taskId: task._id, taskData: { progress: newProgress } });
  };

  const handleArchive = () => {
    archiveTaskMutation.mutate(task._id);
  };

  const handleDelete = () => {
    if (window.confirm("Bạn có chắc chắn muốn xóa nhiệm vụ này?")) {
      deleteTaskMutation.mutate(task._id);
    }
  };

  const copyShareUrl = () => {
    const shareUrl = window.location.href;
    navigator.clipboard.writeText(shareUrl);
    toast.success("Đã sao chép liên kết chia sẻ vào clipboard!");
  };

  const startEditing = (field, currentValue) => {
    setEditingField(field);
    setEditValue(currentValue || "");
  };

  const cancelEditing = () => {
    setEditingField(null);
    setEditValue("");
  };

  const saveEdit = () => {
    if (!editValue.trim() && editingField !== 'description') return;
    
    const taskData = { [editingField]: editValue.trim() };
    updateTaskMutation.mutate({ taskId: task._id, taskData });
    setEditingField(null);
    setEditValue("");
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEditing();
    }
  };

  const handleCreateSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    
    const subtaskData = {
      title: newSubtaskTitle.trim(),
      parentTask: task._id,
      priority: "medium"
    };
    
    createSubtaskMutation.mutate(subtaskData);
  };

  const handleAssignmentChange = (assignedTo) => {
    updateTaskMutation.mutate({ taskId: task._id, taskData: { assignedTo } });
  };

  const calculateProgress = () => {
    if (!task.subtasks || task.subtasks.length === 0) return 0;
    const completedCount = task.subtasks.filter(subtask => subtask.status === "completed").length;
    return Math.round((completedCount / task.subtasks.length) * 100);
  };

  // Fetch group members when task is loaded
  useEffect(() => {
    const fetchGroupMembers = async () => {
      // Debug logging
      console.log("TaskDetailPage - Group ID:", task?.todoList?.group?._id);
      if (task?.todoList?.group?._id) {
        try {
          const members = await getGroupMembers(task.todoList.group._id);
          console.log("TaskDetailPage - Fetched group members:", members);
          console.log("TaskDetailPage - Group members count:", members?.length);
          console.log("TaskDetailPage - Group members details:", members?.map(m => ({ id: m._id, name: m.fullName })));
          
          // Remove duplicates based on _id
          const uniqueMembers = members?.filter((member, index, self) => 
            index === self.findIndex(m => m._id === member._id)
          ) || [];
          
          console.log("TaskDetailPage - Unique members after deduplication:", uniqueMembers);
          setGroupMembers(uniqueMembers);
        } catch (error) {
          console.error("Error fetching group members:", error);
          // Fallback to basic members if API fails
          const fallbackMembers = [
            {
              _id: task.createdBy._id,
              fullName: task.createdBy.fullName,
              profilePic: task.createdBy.profilePic
            }
          ];
          
          if (task.assignedTo && task.assignedTo._id !== task.createdBy._id) {
            fallbackMembers.push({
              _id: task.assignedTo._id,
              fullName: task.assignedTo.fullName,
              profilePic: task.assignedTo.profilePic
            });
          }
          
          setGroupMembers(fallbackMembers);
        }
      }
    };

    fetchGroupMembers();
  }, [task]);

  const isOverdue = task?.dueDate && new Date(task.dueDate) < new Date() && task.status !== "completed";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="loading loading-spinner loading-lg"></div>
      </div>
    );
  }

  if (error) {
    const isPermissionError = error.response?.status === 403;
    const isNotFoundError = error.response?.status === 404;
    
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-error mb-4">
            {isPermissionError ? "Truy cập bị từ chối" : "Không tìm thấy nhiệm vụ"}
          </h2>
          <p className="text-base-content/70 mb-4">
            {isPermissionError 
              ? "Bạn không có quyền xem nhiệm vụ này. Chỉ thành viên nhóm mới có thể truy cập nhiệm vụ này."
              : isNotFoundError
              ? "Nhiệm vụ bạn đang tìm kiếm không tồn tại."
              : "Nhiệm vụ bạn đang tìm kiếm không tồn tại hoặc bạn không có quyền truy cập."
            }
          </p>
          <div className="flex gap-3 justify-center">
            <button 
              onClick={() => navigate("/groups")}
              className="btn btn-primary"
            >
              Đi đến Nhóm
            </button>
            {isPermissionError && (
              <button 
                onClick={() => navigate("/")}
                className="btn btn-outline"
              >
                Về Trang Chủ
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Không tìm thấy nhiệm vụ</h2>
          <p className="text-base-content/70 mb-4">
            Nhiệm vụ bạn đang tìm kiếm không tồn tại.
          </p>
          <button 
            onClick={() => navigate("/groups")}
            className="btn btn-primary"
          >
            Đi đến Nhóm
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate("/groups")}
            className="btn btn-ghost btn-circle"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">Chi Tiết Nhiệm Vụ</h1>
            <p className="text-base-content/70">Nhiệm vụ được chia sẻ từ nhóm</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={copyShareUrl}
              className="btn btn-outline gap-2"
            >
              <Share2 className="size-4" />
              Chia sẻ
            </button>
          </div>
        </div>

        {/* Task Card */}
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            {/* Task Header */}
            <div className="flex items-start gap-4 mb-6">
              <button
                onClick={() => handleStatusChange(task.status === "completed" ? "pending" : "completed")}
                className="flex-shrink-0 mt-1"
              >
                {getStatusIcon(task.status)}
              </button>
              <div className="flex-1">
                {editingField === 'title' ? (
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={saveEdit}
                    onKeyDown={handleKeyDown}
                    className="input input-bordered text-2xl font-bold w-full mb-2"
                    autoFocus
                  />
                ) : (
                  <h2 
                    className={`text-2xl font-bold mb-2 cursor-pointer hover:bg-base-200 p-2 rounded ${task.status === "completed" ? "line-through text-base-content/50" : ""}`}
                    onClick={() => startEditing('title', task.title)}
                  >
                    {task.title}
                  </h2>
                )}
                
                {editingField === 'description' ? (
                  <textarea
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={saveEdit}
                    onKeyDown={handleKeyDown}
                    className="textarea textarea-bordered text-base-content/70 text-lg leading-relaxed w-full"
                    rows="3"
                    autoFocus
                  />
                ) : (
                  <div 
                    className="text-base-content/70 text-lg leading-relaxed cursor-pointer hover:bg-base-200 p-2 rounded min-h-[3rem]"
                    onClick={() => startEditing('description', task.description)}
                  >
                    {task.description || "Nhấp để thêm mô tả..."}
                  </div>
                )}
              </div>
            </div>

            {/* Task Meta */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="space-y-4">
                {/* Status */}
                <div className="flex items-center gap-3">
                  <span className="font-medium">Trạng thái:</span>
                  <select
                    className="select select-bordered select-sm"
                    value={task.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                  >
                    <option value="pending">Chờ xử lý</option>
                    <option value="in_progress">Đang thực hiện</option>
                    <option value="completed">Hoàn thành</option>
                    <option value="cancelled">Đã hủy</option>
                  </select>
                </div>

                {/* Priority */}
                <div className="flex items-center gap-3">
                  <span className="font-medium">Độ ưu tiên:</span>
                  <div className="flex items-center gap-2">
                    {getPriorityIcon(task.priority)}
                    <select
                      className="select select-bordered select-sm"
                      value={task.priority}
                      onChange={(e) => handlePriorityChange(e.target.value)}
                    >
                      <option value="low">Thấp</option>
                      <option value="medium">Trung bình</option>
                      <option value="high">Cao</option>
                      <option value="urgent">Khẩn cấp</option>
                    </select>
                  </div>
                </div>

                {/* Assigned User */}
                <div className="flex items-center gap-3">
                  <span className="font-medium">Giao cho:</span>
                  <AssignmentDropdown
                    groupMembers={groupMembers}
                    assignedTo={task.assignedTo}
                    onAssignmentChange={handleAssignmentChange}
                  />
                </div>

                {/* Created By */}
                <div className="flex items-center gap-3">
                  <span className="font-medium">Tạo bởi:</span>
                  <div className="flex items-center gap-2">
                    <div className="avatar">
                      <div className="w-8 rounded-full">
                        <img 
                          src={task.createdBy.profilePic || '/default-avatar.png'} 
                          alt={task.createdBy.fullName}
                        />
                      </div>
                    </div>
                    <span>{task.createdBy.fullName}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {/* Due Date */}
                <div className={`flex items-center gap-3 ${isOverdue ? "text-error" : ""}`}>
                  <span className="font-medium">Ngày hết hạn:</span>
                  {editingField === 'dueDate' ? (
                    <input
                      type="datetime-local"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={saveEdit}
                      onKeyDown={handleKeyDown}
                      className="input input-bordered input-sm"
                      autoFocus
                    />
                  ) : (
                    <div 
                      className="flex items-center gap-2 cursor-pointer hover:bg-base-200 p-2 rounded"
                      onClick={() => startEditing('dueDate', task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : '')}
                    >
                      <Calendar className="size-5" />
                      <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "Nhấp để đặt ngày hết hạn"}</span>
                      {isOverdue && <span className="text-xs">(Quá hạn)</span>}
                    </div>
                  )}
                </div>

                {/* Progress */}
                <div className="flex items-center gap-3">
                  <span className="font-medium">Tiến độ:</span>
                  <div className="flex items-center gap-2 flex-1">
                    <div className="flex-1 bg-base-200 rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{ width: `${calculateProgress()}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium w-12">{calculateProgress()}%</span>
                  </div>
                </div>

                {/* Created Date */}
                <div className="flex items-center gap-3">
                  <span className="font-medium">Tạo lúc:</span>
                  <span className="text-base-content/70">
                    {new Date(task.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {/* Last Updated */}
                <div className="flex items-center gap-3">
                  <span className="font-medium">Cập nhật:</span>
                  <span className="text-base-content/70">
                    {new Date(task.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Tags */}
            <div className="mb-6">
              <span className="font-medium mb-2 block">Thẻ:</span>
              {editingField === 'tags' ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Thêm thẻ..."
                      className="input input-bordered input-sm flex-1"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const newTags = [...(task.tags || []), editValue.trim()];
                          if (editValue.trim() && !task.tags?.includes(editValue.trim())) {
                            updateTaskMutation.mutate({ 
                              taskId: task._id, 
                              taskData: { tags: newTags } 
                            });
                            setEditValue("");
                          }
                        } else if (e.key === 'Escape') {
                          cancelEditing();
                        }
                      }}
                      autoFocus
                    />
                    <button
                      onClick={() => {
                        const newTags = [...(task.tags || []), editValue.trim()];
                        if (editValue.trim() && !task.tags?.includes(editValue.trim())) {
                          updateTaskMutation.mutate({ 
                            taskId: task._id, 
                            taskData: { tags: newTags } 
                          });
                          setEditValue("");
                        }
                      }}
                      className="btn btn-sm btn-outline"
                    >
                      Thêm
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(task.tags || []).map(tag => (
                      <span key={tag} className="badge badge-primary gap-2">
                        <Tag className="size-3" />
                        {tag}
                        <button
                          onClick={() => {
                            const newTags = (task.tags || []).filter(t => t !== tag);
                            updateTaskMutation.mutate({ 
                              taskId: task._id, 
                              taskData: { tags: newTags } 
                            });
                          }}
                          className="btn btn-ghost btn-xs"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div 
                  className="cursor-pointer hover:bg-base-200 p-2 rounded"
                  onClick={() => startEditing('tags', '')}
                >
                  <div className="flex flex-wrap gap-2">
                    {(task.tags || []).map(tag => (
                      <span key={tag} className="badge badge-primary gap-2">
                        <Tag className="size-3" />
                        {tag}
                      </span>
                    ))}
                    <span className="text-base-content/50 text-sm">
                      {task.tags?.length === 0 ? "Nhấp để thêm thẻ" : "Nhấp để chỉnh sửa thẻ"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-4 border-t border-base-300">
              <button
                onClick={handleArchive}
                className="btn btn-outline btn-sm gap-2"
              >
                <Archive className="size-4" />
                {task.isArchived ? "Bỏ lưu trữ" : "Lưu trữ"}
              </button>
              <button
                onClick={handleDelete}
                className="btn btn-error btn-sm gap-2"
              >
                <Trash2 className="size-4" />
                Xóa
              </button>
            </div>
          </div>
        </div>

        {/* Subtasks Section */}
        <div className="mt-6">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => setShowSubtasks(!showSubtasks)}
              className="btn btn-ghost btn-sm gap-2"
            >
              {showSubtasks ? <Minus className="size-4" /> : <Plus className="size-4" />}
              Nhiệm vụ con ({task.subtasks?.length || 0})
            </button>
            <button
              onClick={() => setShowAddSubtask(!showAddSubtask)}
              className="btn btn-primary btn-sm gap-2"
            >
              <Plus className="size-4" />
              Thêm Nhiệm Vụ Con
            </button>
          </div>

          {/* Add Subtask Input */}
          {showAddSubtask && (
            <div className="mb-4 p-4 bg-base-100 border border-base-300 rounded-lg">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nhập tiêu đề nhiệm vụ con..."
                  className="input input-bordered flex-1"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreateSubtask();
                    } else if (e.key === 'Escape') {
                      setShowAddSubtask(false);
                      setNewSubtaskTitle("");
                    }
                  }}
                  autoFocus
                />
                <button
                  onClick={handleCreateSubtask}
                  disabled={!newSubtaskTitle.trim() || createSubtaskMutation.isPending}
                  className="btn btn-primary"
                >
                  {createSubtaskMutation.isPending ? "Đang thêm..." : "Thêm"}
                </button>
                <button
                  onClick={() => {
                    setShowAddSubtask(false);
                    setNewSubtaskTitle("");
                  }}
                  className="btn btn-ghost"
                >
                  Hủy
                </button>
              </div>
            </div>
          )}
            
          {showSubtasks && (
            <div className="space-y-3">
              {task.subtasks && task.subtasks.length > 0 ? (
                task.subtasks.map((subtask) => (
                  <div key={subtask._id} className="card bg-base-100 border border-base-300">
                    <div className="card-body py-4">
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => handleStatusChange(subtask.status === "completed" ? "pending" : "completed")}
                          className="flex-shrink-0 mt-1"
                        >
                          {getStatusIcon(subtask.status)}
                        </button>
                        <div className="flex-1">
                          <h3 className={`font-medium ${subtask.status === "completed" ? "line-through text-base-content/50" : ""}`}>
                            {subtask.title}
                          </h3>
                          {subtask.description && (
                            <p className="text-sm text-base-content/70 mt-1">
                              {subtask.description}
                            </p>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-xs text-base-content/50">
                            <span>Độ ưu tiên: {subtask.priority}</span>
                            {subtask.dueDate && (
                              <span>Hết hạn: {new Date(subtask.dueDate).toLocaleDateString()}</span>
                            )}
                            <span>Tiến độ: {subtask.progress}%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-base-content/50">
                  <p>Chưa có nhiệm vụ con nào. Nhấp "Thêm Nhiệm Vụ Con" để tạo một nhiệm vụ.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


export default TaskDetailPage;
