import { useState } from "react";
import { 
  CheckCircle, 
  Circle, 
  Clock, 
  User, 
  Calendar, 
  Flag, 
  MoreVertical,
  Edit3,
  Trash2,
  Archive,
  Share2,
  ChevronDown,
  ChevronRight,
  Tag,
  AlertCircle,
  Plus
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateTask, deleteTask, toggleTaskArchive } from "../lib/api";
import toast from "react-hot-toast";
import AssignmentDropdown from "./AssignmentDropdown";

const Task = ({ 
  task, 
  onUpdate, 
  onDelete, 
  onArchive, 
  onToggleExpansion,
  isExpanded = false,
  showExpandButton = false,
  isSubtask = false,
  groupMembers = [],
  onCreateSubtask,
  subtasks = []
}) => {
  const [showEditModal, setShowEditModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [showSubtaskForm, setShowSubtaskForm] = useState(false);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [isCollapsed, setIsCollapsed] = useState(true);

  const queryClient = useQueryClient();


  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="size-5 text-success" />;
      case "in_progress":
        return <Clock className="size-5 text-info" />;
      case "cancelled":
        return <AlertCircle className="size-5 text-error" />;
      default:
        return <Circle className="size-5 text-base-content/50" />;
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
    return <Flag className={`size-4 ${getPriorityColor(priority)}`} />;
  };

  const handleStatusChange = (newStatus) => {
    onUpdate(task._id, { status: newStatus });
  };

  const handlePriorityChange = (newPriority) => {
    onUpdate(task._id, { priority: newPriority });
  };

  const handleProgressChange = (newProgress) => {
    onUpdate(task._id, { progress: newProgress });
  };

  const handleArchive = () => {
    onArchive(task._id);
    setShowDropdown(false);
  };

  const handleDelete = () => {
    onDelete(task._id);
    setShowDropdown(false);
  };

  const copyShareUrl = () => {
    navigator.clipboard.writeText(task.shareUrl);
    toast.success("Đã sao chép liên kết chia sẻ vào clipboard!");
    setShowShareModal(false);
  };

  const startEditing = (field, currentValue) => {
    setEditingField(field);
    setEditValue(currentValue || "");
  };

  const saveEdit = () => {
    if (editingField && editValue !== task[editingField]) {
      let updateData = { [editingField]: editValue };
      
      // Handle special cases
      if (editingField === 'tags') {
        // Convert comma-separated string to array
        updateData.tags = editValue ? editValue.split(',').map(tag => tag.trim()).filter(tag => tag) : [];
      } else if (editingField === 'dueDate') {
        // Convert datetime-local to ISO string
        updateData.dueDate = editValue ? new Date(editValue).toISOString() : null;
      }
      
      onUpdate(task._id, updateData);
    }
    setEditingField(null);
    setEditValue("");
  };

  const cancelEdit = () => {
    setEditingField(null);
    setEditValue("");
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  };

  const handleCreateSubtask = () => {
    if (subtaskTitle.trim() && onCreateSubtask) {
      onCreateSubtask(task._id, subtaskTitle.trim());
      setSubtaskTitle("");
      setShowSubtaskForm(false);
    }
  };

  const handleAssignmentChange = (assignedTo) => {
    onUpdate(task._id, { assignedTo });
  };

  const getAssignedMember = () => {
    if (!task.assignedTo) return null;
    return groupMembers.find(member => 
      member._id === task.assignedTo._id || 
      member._id === task.assignedTo ||
      member._id === task.assignedTo?.id
    );
  };

  const toggleCollapsed = () => {
    setIsCollapsed(!isCollapsed);
  };

  // Calculate progress based on subtasks
  const calculateProgress = () => {
    if (isSubtask || subtasks.length === 0) {
      return task.progress || 0;
    }
    
    const completedSubtasks = subtasks.filter(subtask => subtask.status === "completed").length;
    const totalSubtasks = subtasks.length;
    
    if (totalSubtasks === 0) {
      return task.progress || 0;
    }
    
    return Math.round((completedSubtasks / totalSubtasks) * 100);
  };

  const currentProgress = calculateProgress();
  const hasSubtasks = !isSubtask && subtasks.length > 0;
  const assignedMember = getAssignedMember();

  // Debug logging
  console.log("Task component - groupMembers:", groupMembers);
  console.log("Task component - groupMembers length:", groupMembers?.length);
  console.log("Task component - isSubtask:", isSubtask);
  console.log("Task component - task.assignedTo:", task.assignedTo);
  console.log("Task component - assignedMember:", assignedMember);

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "completed";


  // Collapsed view component
  const CollapsedView = () => (
    <div 
      className={`p-3 ${isSubtask ? 'bg-base-50' : 'bg-base-100'} hover:bg-base-200 transition-colors border-l-4 ${getPriorityColor(task.priority).replace('text-', 'border-')} ${isSubtask ? 'ml-4' : ''} cursor-pointer`}
      onClick={toggleCollapsed}
    >
      <div className="flex items-center gap-3">
        {/* Status Icon */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleStatusChange(task.status === "completed" ? "pending" : "completed");
          }}
          className="flex-shrink-0"
        >
          {getStatusIcon(task.status)}
        </button>

        {/* Task Title and Assignment */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className={`font-medium truncate ${task.status === "completed" ? "line-through text-base-content/50" : ""}`}>
              {task.title}
            </h3>
            {!isSubtask && (
              <AssignmentDropdown
                groupMembers={groupMembers}
                assignedTo={task.assignedTo}
                onAssignmentChange={handleAssignmentChange}
              />
            )}
          </div>
        </div>

        {/* Essential Info */}
        <div className="flex items-center gap-3 text-sm text-base-content/70">
          {/* Priority */}
          <div className="flex items-center gap-1">
            {getPriorityIcon(task.priority)}
            <span className="capitalize text-xs">{task.priority}</span>
          </div>

          {/* Due Date */}
          {task.dueDate && (
            <div className={`flex items-center gap-1 ${isOverdue ? "text-error" : ""}`}>
              <Calendar className="size-3" />
              <span className="text-xs">{new Date(task.dueDate).toLocaleDateString()}</span>
            </div>
          )}

          {/* Progress */}
          {(currentProgress > 0 || hasSubtasks) && (
            <div className="flex items-center gap-1">
              <div className="w-12 bg-base-300 rounded-full h-1.5">
                <div 
                  className="bg-primary h-1.5 rounded-full transition-all"
                  style={{ width: `${currentProgress}%` }}
                ></div>
              </div>
              <span className="text-xs">{currentProgress}%</span>
              {hasSubtasks && (
                <span className="text-xs text-base-content/60">
                  ({subtasks.filter(s => s.status === "completed").length}/{subtasks.length})
                </span>
              )}
            </div>
          )}

          {/* Subtask count */}
          {hasSubtasks && (
            <div className="flex items-center gap-1">
              <span className="text-xs text-base-content/60">
                {subtasks.length} subtask{subtasks.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}

          {/* Expand/Collapse Icon */}
          <ChevronRight className="size-4 transition-transform duration-200" />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {isCollapsed ? (
        <CollapsedView />
      ) : (
        <div className={`p-4 ${isSubtask ? 'bg-base-50' : 'bg-base-100'} hover:bg-base-200 transition-colors border-l-4 ${getPriorityColor(task.priority).replace('text-', 'border-')} ${isSubtask ? 'ml-4' : ''}`}>
        <div className="flex items-start gap-3">
          {/* Status Icon */}
          <button
            onClick={() => handleStatusChange(task.status === "completed" ? "pending" : "completed")}
            className="flex-shrink-0 mt-1"
          >
            {getStatusIcon(task.status)}
          </button>

          {/* Task Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {editingField === 'title' ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={saveEdit}
                      onKeyDown={handleKeyDown}
                      className="input input-sm w-full font-medium"
                      autoFocus
                    />
                  ) : (
                    <h3 
                      className={`font-medium cursor-pointer hover:bg-base-200 px-2 py-1 rounded transition-colors ${task.status === "completed" ? "line-through text-base-content/50" : ""}`}
                      onClick={() => startEditing('title', task.title)}
                      title="Nhấp để chỉnh sửa tiêu đề"
                    >
                      {task.title}
                    </h3>
                  )}
                  {!isSubtask && (
                    <AssignmentDropdown
                      groupMembers={groupMembers}
                      assignedTo={task.assignedTo}
                      onAssignmentChange={handleAssignmentChange}
                    />
                  )}
                </div>
                {editingField === 'description' ? (
                  <textarea
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={saveEdit}
                    onKeyDown={handleKeyDown}
                    className="textarea textarea-sm w-full mt-1"
                    rows="2"
                    autoFocus
                  />
                ) : (
                  <p 
                    className={`text-sm text-base-content/70 mt-1 line-clamp-2 cursor-pointer hover:bg-base-200 px-2 py-1 rounded transition-colors ${!task.description ? 'text-base-content/40 italic' : ''}`}
                    onClick={() => startEditing('description', task.description)}
                    title="Nhấp để chỉnh sửa mô tả"
                  >
                    {task.description || "Nhấp để thêm mô tả..."}
                  </p>
                )}
              </div>

              {/* Expand Button for Main Tasks */}
              {showExpandButton && (
                <button
                  onClick={onToggleExpansion}
                  className="flex-shrink-0 p-1 hover:bg-base-300 rounded flex items-center gap-1"
                  title={isExpanded ? "Ẩn nhiệm vụ con" : "Hiện nhiệm vụ con"}
                >
                  {isExpanded ? (
                    <ChevronDown className="size-4" />
                  ) : (
                    <ChevronRight className="size-4" />
                  )}
                  {task.subtasks && task.subtasks.length > 0 && (
                    <span className="text-xs text-base-content/60">
                      ({task.subtasks.length})
                    </span>
                  )}
                </button>
              )}

              {/* Collapse Button */}
              <button
                onClick={toggleCollapsed}
                className="flex-shrink-0 p-1 hover:bg-base-300 rounded flex items-center gap-1"
                title="Thu gọn nhiệm vụ"
              >
                <ChevronDown className="size-4" />
              </button>
            </div>

            {/* Task Meta */}
            <div className="flex items-center gap-4 mt-3 text-sm text-base-content/70">
              {editingField && (
                <div className="text-xs text-primary font-medium">
                  ✏️ Đang chỉnh sửa {editingField}
                </div>
              )}
              {/* Priority */}
              {editingField === 'priority' ? (
                <div className="flex items-center gap-1">
                  <Flag className="size-4" />
                  <select
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={saveEdit}
                    className="select select-xs"
                    autoFocus
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              ) : (
                <div 
                  className="flex items-center gap-1 cursor-pointer hover:bg-base-200 px-2 py-1 rounded transition-colors"
                  onClick={() => startEditing('priority', task.priority)}
                  title="Nhấp để chỉnh sửa độ ưu tiên"
                >
                  {getPriorityIcon(task.priority)}
                  <span className="capitalize">{task.priority}</span>
                </div>
              )}

              {/* Assigned User */}
              {task.assignedTo && (
                <div className="flex items-center gap-1">
                  <User className="size-4" />
                  <span>{task.assignedTo.fullName}</span>
                </div>
              )}

              {/* Due Date */}
              {editingField === 'dueDate' ? (
                <div className="flex items-center gap-1">
                  <Calendar className="size-4" />
                  <input
                    type="datetime-local"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={saveEdit}
                    onKeyDown={handleKeyDown}
                    className="input input-xs"
                    autoFocus
                  />
                </div>
              ) : (
                <div 
                  className={`flex items-center gap-1 cursor-pointer hover:bg-base-200 px-2 py-1 rounded transition-colors ${isOverdue ? "text-error" : ""} ${!task.dueDate ? 'text-base-content/40' : ''}`}
                  onClick={() => startEditing('dueDate', task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : "")}
                  title="Nhấp để chỉnh sửa ngày hết hạn"
                >
                  <Calendar className="size-4" />
                  <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "Đặt ngày hết hạn"}</span>
                  {isOverdue && <span className="text-xs">(Quá hạn)</span>}
                </div>
              )}

              {/* Progress */}
              {(currentProgress > 0 || hasSubtasks) && (
                <div className="flex items-center gap-1">
                  <div className="w-16 bg-base-300 rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all"
                      style={{ width: `${currentProgress}%` }}
                    ></div>
                  </div>
                  <span>{currentProgress}%</span>
                  {hasSubtasks && (
                    <span className="text-xs text-base-content/60">
                      ({subtasks.filter(s => s.status === "completed").length}/{subtasks.length})
                    </span>
                  )}
                </div>
              )}

              {/* Tags */}
              {editingField === 'tags' ? (
                <div className="flex items-center gap-1">
                  <Tag className="size-4" />
                  <div className="flex flex-col gap-1">
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const newTag = editValue.trim();
                          if (newTag && !task.tags?.includes(newTag)) {
                            const updatedTags = [...(task.tags || []), newTag];
                            onUpdate(task._id, { tags: updatedTags });
                            setEditValue("");
                          }
                        } else if (e.key === 'Escape') {
                          cancelEdit();
                        }
                      }}
                      placeholder="Nhập thẻ và nhấn Enter"
                      className="input input-xs"
                      autoFocus
                    />
                    <div className="flex flex-wrap gap-1">
                      {task.tags?.map(tag => (
                        <span key={tag} className="badge badge-primary badge-sm gap-1">
                          {tag}
                          <button
                            type="button"
                            onClick={() => {
                              const updatedTags = task.tags.filter(t => t !== tag);
                              onUpdate(task._id, { tags: updatedTags });
                            }}
                            className="btn btn-ghost btn-xs p-0 h-auto min-h-0"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="btn btn-xs btn-ghost self-start"
                    >
                      Xong
                    </button>
                  </div>
                </div>
              ) : (
                <div 
                  className="flex items-center gap-1 cursor-pointer hover:bg-base-200 px-2 py-1 rounded transition-colors"
                  onClick={() => startEditing('tags', "")}
                  title="Nhấp để thêm/chỉnh sửa thẻ"
                >
                  <Tag className="size-4" />
                  <div className="flex gap-1">
                    {task.tags && task.tags.length > 0 ? (
                      <>
                        {task.tags.slice(0, 3).map(tag => (
                          <span key={tag} className="badge badge-outline badge-sm">
                            {tag}
                          </span>
                        ))}
                        {task.tags.length > 3 && (
                          <span className="badge badge-outline badge-sm">
                            +{task.tags.length - 3}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-base-content/40 italic text-xs">Thêm thẻ</span>
                    )}
                  </div>
                </div>
              )}
            </div>


            {/* Subtask Creation */}
            {!isSubtask && (
              <div className="mt-2">
                {showSubtaskForm ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Nhập tiêu đề nhiệm vụ con..."
                      value={subtaskTitle}
                      onChange={(e) => setSubtaskTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleCreateSubtask();
                        } else if (e.key === 'Escape') {
                          setShowSubtaskForm(false);
                          setSubtaskTitle("");
                        }
                      }}
                      className="input input-xs flex-1"
                      autoFocus
                    />
                    <button
                      onClick={handleCreateSubtask}
                      disabled={!subtaskTitle.trim()}
                      className="btn btn-xs btn-primary"
                    >
                      Thêm
                    </button>
                    <button
                      onClick={() => {
                        setShowSubtaskForm(false);
                        setSubtaskTitle("");
                      }}
                      className="btn btn-xs btn-ghost"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowSubtaskForm(true)}
                    className="btn btn-xs btn-outline gap-1"
                  >
                    <Plus className="size-3" />
                    Thêm Nhiệm Vụ Con
                  </button>
                )}
              </div>
            )}

            {/* Quick Actions */}
            <div className="flex items-center gap-2 mt-3">
              {/* Status Selector */}
              <select
                className="select select-bordered select-xs"
                value={task.status}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                <option value="pending">Chờ xử lý</option>
                <option value="in_progress">Đang thực hiện</option>
                <option value="completed">Hoàn thành</option>
                <option value="cancelled">Đã hủy</option>
              </select>

              {/* Priority Selector */}
              <select
                className="select select-bordered select-xs"
                value={task.priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
              >
                <option value="low">Thấp</option>
                <option value="medium">Trung bình</option>
                <option value="high">Cao</option>
                <option value="urgent">Khẩn cấp</option>
              </select>

              {/* Progress Slider - Only show for tasks without subtasks */}
              {!hasSubtasks && (
                <div className="flex items-center gap-2">
                  <span className="text-xs">Tiến độ:</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={currentProgress}
                    onChange={(e) => handleProgressChange(parseInt(e.target.value))}
                    className="range range-xs w-20"
                  />
                  <span className="text-xs w-8">{currentProgress}%</span>
                </div>
              )}
              
              {/* Progress Info for tasks with subtasks */}
              {hasSubtasks && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-base-content/60">
                    Tiến độ: {currentProgress}% (tự động tính từ nhiệm vụ con)
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Actions Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="p-1 hover:bg-base-300 rounded"
            >
              <MoreVertical className="size-4" />
            </button>

            {showDropdown && (
              <div className="absolute right-0 top-8 z-10 bg-base-100 border border-base-300 rounded-lg shadow-lg min-w-48">
                <div className="py-1">
                  <button
                    onClick={() => {
                      onToggleExpansion();
                      setShowDropdown(false);
                    }}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-base-200"
                  >
                    <ChevronDown className="size-4" />
                    Xem Tất Cả Nhiệm Vụ Con
                    {task.subtasks && task.subtasks.length > 0 && (
                      <span className="badge badge-sm badge-primary">
                        {task.subtasks.length}
                      </span>
                    )}
                  </button>
                  
                  <button
                    onClick={() => {
                      setShowShareModal(true);
                      setShowDropdown(false);
                    }}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-base-200"
                  >
                    <Share2 className="size-4" />
                    Chia Sẻ Nhiệm Vụ
                  </button>
                  
                  <button
                    onClick={handleArchive}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-base-200"
                  >
                    <Archive className="size-4" />
                    {task.isArchived ? "Bỏ lưu trữ" : "Lưu trữ"}
                  </button>
                  
                  <button
                    onClick={handleDelete}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm text-error hover:bg-base-200"
                  >
                    <Trash2 className="size-4" />
                    Xóa Nhiệm Vụ
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Edit Task Modal */}
      {showEditModal && (
        <EditTaskModal
          task={task}
          onUpdate={onUpdate}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {/* Share Task Modal */}
      {showShareModal && (
        <ShareTaskModal
          task={task}
          onClose={() => setShowShareModal(false)}
          onCopyUrl={copyShareUrl}
        />
      )}
    </>
  );
};

// Edit Task Modal Component
const EditTaskModal = ({ task, onUpdate, onClose }) => {
  const [formData, setFormData] = useState({
    title: task.title,
    description: task.description,
    priority: task.priority,
    dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : "",
    assignedTo: task.assignedTo?._id || "",
    tags: task.tags || [],
  });
  const [newTag, setNewTag] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    const taskData = {
      ...formData,
      dueDate: formData.dueDate || null,
      assignedTo: formData.assignedTo || null,
    };

    onUpdate(task._id, taskData);
    onClose();
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-2xl">
        <h3 className="font-bold text-lg mb-4">Chỉnh Sửa Nhiệm Vụ</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Tiêu đề *</span>
            </label>
            <input
              type="text"
              placeholder="Nhập tiêu đề nhiệm vụ..."
              className="input input-bordered"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              required
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Mô tả</span>
            </label>
            <textarea
              placeholder="Nhập mô tả nhiệm vụ..."
              className="textarea textarea-bordered h-24"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text">Độ ưu tiên</span>
              </label>
              <select
                className="select select-bordered"
                value={formData.priority}
                onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}
              >
                <option value="low">Thấp</option>
                <option value="medium">Trung bình</option>
                <option value="high">Cao</option>
                <option value="urgent">Khẩn cấp</option>
              </select>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Ngày hết hạn</span>
              </label>
              <input
                type="datetime-local"
                className="input input-bordered"
                value={formData.dueDate}
                onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Thẻ</span>
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                placeholder="Thêm thẻ..."
                className="input input-bordered flex-1"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
              />
              <button
                type="button"
                onClick={addTag}
                className="btn btn-outline"
              >
                Thêm
              </button>
            </div>
            {formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.tags.map(tag => (
                  <div key={tag} className="badge badge-primary gap-2">
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="btn btn-ghost btn-xs"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="modal-action">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Cập Nhật Nhiệm Vụ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Share Task Modal Component
const ShareTaskModal = ({ task, onClose, onCopyUrl }) => {
  const shareUrl = task.shareUrl;

  return (
    <div className="modal modal-open">
      <div className="modal-box">
        <h3 className="font-bold text-lg mb-4">Chia Sẻ Nhiệm Vụ</h3>
        
        <div className="space-y-4">
          <div>
            <label className="label">
              <span className="label-text">Tiêu đề nhiệm vụ</span>
            </label>
            <p className="font-medium">{task.title}</p>
          </div>

          <div>
            <label className="label">
              <span className="label-text">URL chia sẻ</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                className="input input-bordered flex-1"
                value={shareUrl}
                readOnly
              />
              <button
                onClick={onCopyUrl}
                className="btn btn-primary"
              >
                Sao chép
              </button>
            </div>
          </div>

          <div className="alert alert-info">
            <Share2 className="size-4" />
            <span className="text-sm">
              Bất kỳ ai có liên kết này đều có thể xem chi tiết nhiệm vụ. Chỉ thành viên nhóm mới có thể chỉnh sửa nhiệm vụ.
            </span>
          </div>
        </div>

        <div className="modal-action">
          <button className="btn btn-ghost" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

export default Task;
