import { useState, useEffect } from "react";
import { 
  CheckCircle, 
  Circle, 
  Clock, 
  User, 
  Calendar, 
  Flag, 
  Tag,
  AlertCircle,
  ExternalLink
} from "lucide-react";
import { getTaskByShareUrl } from "../lib/api";

const TaskPreview = ({ shareUrl, message }) => {
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTask = async () => {
      if (!shareUrl) return;
      
      setLoading(true);
      setError(null);
      
      try {
        // Handle URLs without protocol
        let urlToCheck = shareUrl;
        if (shareUrl.startsWith('localhost:') || /^\d+\.\d+\.\d+\.\d+:\d+/.test(shareUrl)) {
          urlToCheck = 'http://' + shareUrl;
        }
        
        // Extract share token from URL
        const url = new URL(urlToCheck);
        const pathParts = url.pathname.split('/').filter(part => part.length > 0);
        
        // Check if URL follows the pattern /task/{shareToken}
        if (pathParts.length !== 2 || pathParts[0] !== 'task') {
          throw new Error('Invalid task URL format');
        }
        
        const shareToken = pathParts[1];
        const taskData = await getTaskByShareUrl(shareToken);
        setTask(taskData);
      } catch (err) {
        console.error("Error fetching task preview:", err);
        const isPermissionError = err.response?.status === 403;
        const isNotFoundError = err.response?.status === 404;
        
        if (isPermissionError) {
          setError("Bạn không có quyền xem nhiệm vụ này");
        } else if (isNotFoundError) {
          setError("Không tìm thấy nhiệm vụ");
        } else {
          setError("Không thể tải xem trước nhiệm vụ");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchTask();
  }, [shareUrl]);

  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="size-4 text-success" />;
      case "in_progress":
        return <Clock className="size-4 text-info" />;
      case "cancelled":
        return <AlertCircle className="size-4 text-error" />;
      default:
        return <Circle className="size-4 text-base-content/50" />;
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
    return <Flag className={`size-3 ${getPriorityColor(priority)}`} />;
  };

  const isOverdue = task?.dueDate && new Date(task.dueDate) < new Date() && task.status !== "completed";

  // Format timestamp
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  };

  if (loading) {
    return (
      <div className="mt-2 p-3 bg-base-100 border border-base-300 rounded-lg">
        <div className="flex items-center gap-2">
          <div className="loading loading-spinner loading-sm"></div>
          <span className="text-sm text-base-content/70">Đang tải xem trước nhiệm vụ...</span>
        </div>
      </div>
    );
  }

  if (error) {
    const isPermissionError = error.includes("permission");
    return (
      <div className="mt-2 p-3 bg-base-100 border border-base-300 rounded-lg">
        <div className="flex items-center gap-2 text-error">
          <AlertCircle className="size-4" />
          <div className="flex-1">
            <span className="text-sm">{error}</span>
            {isPermissionError && (
              <p className="text-xs text-base-content/70 mt-1">
                Only group members can view this task
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!task) {
    return null;
  }

  return (
    <div className="max-w-xs">
      {/* Clickable Task Card */}
      <a
        href={shareUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block mt-2 p-3 bg-base-100 border border-base-300 rounded-lg hover:bg-base-200 transition-colors cursor-pointer no-underline"
        title="Click to open task"
      >
        <div className="flex items-start gap-3">
          {/* Status Icon */}
          <div className="flex-shrink-0 mt-1">
            {getStatusIcon(task.status)}
          </div>

          {/* Task Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h4 className={`font-medium text-sm text-base-content ${task.status === "completed" ? "line-through text-base-content/50" : ""}`}>
                  {task.title}
                </h4>
                {task.description && (
                  <p className="text-xs text-base-content/70 mt-1 line-clamp-2">
                    {task.description}
                  </p>
                )}
              </div>
              
              {/* External Link Icon */}
              <div className="flex-shrink-0 p-1 text-primary">
                <ExternalLink className="size-3" />
              </div>
            </div>

            {/* Task Meta - Compact Layout */}
            <div className="flex items-center gap-2 mt-2 text-xs text-base-content/70 flex-wrap">
              {/* Priority */}
              <div className="flex items-center gap-1">
                {getPriorityIcon(task.priority)}
                <span className="capitalize">{task.priority}</span>
              </div>

              {/* Assigned User */}
              {task.assignedTo && (
                <div className="flex items-center gap-1">
                  <User className="size-3" />
                  <span className="truncate max-w-16">{task.assignedTo.fullName}</span>
                </div>
              )}

              {/* Due Date */}
              {task.dueDate && (
                <div className={`flex items-center gap-1 ${isOverdue ? "text-error" : ""}`}>
                  <Calendar className="size-3" />
                  <span className="text-xs">{new Date(task.dueDate).toLocaleDateString()}</span>
                </div>
              )}

              {/* Progress */}
              {task.progress > 0 && (
                <div className="flex items-center gap-1">
                  <div className="w-5 bg-base-300 rounded-full h-1">
                    <div 
                      className="bg-primary h-1 rounded-full transition-all"
                      style={{ width: `${task.progress}%` }}
                    ></div>
                  </div>
                  <span className="text-xs">{task.progress}%</span>
                </div>
              )}

              {/* Tags - Only show first tag */}
              {task.tags && task.tags.length > 0 && (
                <div className="flex items-center gap-1">
                  <Tag className="size-3" />
                  <span className="badge badge-outline badge-xs">
                    {task.tags[0]}
                    {task.tags.length > 1 && ` +${task.tags.length - 1}`}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </a>
      
      {/* Timestamp below the card - Hidden for task URLs */}
      {false && message?.created_at && (
        <div className="text-xs text-base-content/50 mt-1 text-right">
          {formatTimestamp(message.created_at)}
        </div>
      )}
    </div>
  );
};

export default TaskPreview;
