import { useState, useEffect } from "react";
import { 
  CheckSquare, 
  Plus, 
  Filter, 
  Search, 
  Calendar, 
  User, 
  Clock,
  Archive,
  History,
  Share2,
  MoreVertical,
  ChevronDown,
  ChevronRight,
  Trophy
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getTodoList, 
  createTodoList,
  createTask,
  getTasks,
  updateTask, 
  deleteTask, 
  toggleTaskArchive,
  getGroupTaskHistory
} from "../lib/api";
import Task from "./Task";
import TaskHistory from "./TaskHistory";
import MemberRanking from "./MemberRanking";
import CreateTaskModal from "./CreateTaskModal";
import toast from "react-hot-toast";

const TodoList = ({ groupId, groupName, groupMembers = [] }) => {
  const [showTaskHistory, setShowTaskHistory] = useState(false);
  const [showRankings, setShowRankings] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [filters, setFilters] = useState({
    status: "",
    assignedTo: "",
    parentTask: "",
    search: "",
    includeArchived: false,
  });
  const [expandedTasks, setExpandedTasks] = useState(new Set());
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [isTopSectionCollapsed, setIsTopSectionCollapsed] = useState(true);

  const queryClient = useQueryClient();

  // Fetch todolist and tasks
  const { data: todoListData, isLoading, error } = useQuery({
    queryKey: ["todoList", groupId],
    queryFn: async () => {
      const response = await getTasks(groupId);
      const tasks = Array.isArray(response) ? response : response.tasks || [];

      return {
        todoList: { group: groupId, title: "Group Tasks" },
        tasks,
      };
    },
    enabled: !!groupId,
    retry: false,
  });

  console.log("TodoList - groupId:", groupId);
  console.log("TodoList - groupMembers:", groupMembers);
  console.log("TodoList - groupMembers count:", groupMembers?.length);

  // Create task mutation
  const createTaskMutation = useMutation({
    mutationFn: (taskData) => createTask(groupId, taskData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todoList", groupId] });
      setIsCreatingTask(false);
      toast.success("Tạo nhiệm vụ thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể tạo nhiệm vụ");
    },
  });

  // Update task mutation
  const updateTaskMutation = useMutation({
    mutationFn: ({ taskId, taskData }) => updateTask(taskId, taskData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todoList", groupId] });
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
      queryClient.invalidateQueries({ queryKey: ["todoList", groupId] });
      toast.success("Xóa nhiệm vụ thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể xóa nhiệm vụ");
    },
  });

  // Archive task mutation
  const archiveTaskMutation = useMutation({
    mutationFn: (taskId) => toggleTaskArchive(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todoList", groupId] });
      toast.success("Cập nhật trạng thái lưu trữ nhiệm vụ thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể cập nhật nhiệm vụ");
    },
  });

  const todoList = todoListData?.todoList;
  const allTasks = todoListData?.tasks || [];

  console.log('📊 TodoList Data:', todoListData);
  console.log('📋 All Tasks:', allTasks);
  console.log('📋 All Tasks type:', typeof allTasks, 'isArray:', Array.isArray(allTasks));

  // Filter tasks
  const filteredTasks = Array.isArray(allTasks) ? allTasks.filter(task => {
    if (!filters.includeArchived && task.isArchived) return false;
    if (filters.status && task.status !== filters.status) return false;
    if (filters.assignedTo && task.assignedTo?._id !== filters.assignedTo) return false;
    if (filters.parentTask === "main" && task.parentTask) return false;
    if (filters.parentTask === "subtask" && !task.parentTask) return false;
    if (filters.search && !task.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
    return true;
  }) : [];

  // Separate main tasks and subtasks
  const mainTasks = filteredTasks.filter(task => !task.parentTask);
  const subtasks = filteredTasks.filter(task => task.parentTask);

  // Group subtasks by parent
  const subtasksByParent = subtasks.reduce((acc, subtask) => {
    const parentId = subtask.parentTask._id;
    if (!acc[parentId]) acc[parentId] = [];
    acc[parentId].push(subtask);
    return acc;
  }, {});

  const handleCreateTask = (taskData) => {
    createTaskMutation.mutate(taskData);
  };

  const handleQuickCreateTask = (title) => {
    if (!title.trim()) return;
    const taskData = {
      title: title.trim(),
      description: "",
      priority: "medium",
      dueDate: null,
      assignedTo: null,
      tags: [],
    };
    createTaskMutation.mutate(taskData);
  };

  const handleCreateSubtask = (parentTaskId, title) => {
    if (!title.trim()) return;
    const taskData = {
      title: title.trim(),
      description: "",
      priority: "medium",
      dueDate: null,
      assignedTo: null,
      parentTask: parentTaskId,
      tags: [],
    };
    createTaskMutation.mutate(taskData);
  };

  const handleUpdateTask = (taskId, taskData) => {
    updateTaskMutation.mutate({ taskId, taskData });
  };

  const handleDeleteTask = (taskId) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa nhiệm vụ này?")) {
      deleteTaskMutation.mutate(taskId);
    }
  };

  const handleArchiveTask = (taskId) => {
    archiveTaskMutation.mutate(taskId);
  };

  const toggleTaskExpansion = (taskId) => {
    setExpandedTasks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      return newSet;
    });
  };

  const getStatusCounts = () => {
    const counts = { pending: 0, in_progress: 0, completed: 0, cancelled: 0 };
    allTasks.forEach(task => {
      if (!task.isArchived && counts.hasOwnProperty(task.status)) {
        counts[task.status]++;
      }
    });
    return counts;
  };

  const statusCounts = getStatusCounts();

  const toggleTopSectionCollapse = () => {
    setIsTopSectionCollapsed(!isTopSectionCollapsed);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading loading-spinner loading-lg"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-error">Không thể tải danh sách nhiệm vụ</p>
        <button 
          className="btn btn-primary mt-4"
          onClick={() => queryClient.invalidateQueries({ queryKey: ["todoList", groupId] })}
        >
          Thử lại
        </button>
      </div>
    );
  }

  if (!todoList) {
    return (
      <div className="text-center py-8">
        <div className="loading loading-spinner loading-lg"></div>
        <p className="mt-4 text-base-content/70">Đang thiết lập danh sách nhiệm vụ...</p>
      </div>
    );
  }

  // Collapsed top section view
  const CollapsedTopSection = () => (
    <div className="p-3 border-b border-base-300 bg-base-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CheckSquare className="size-6 text-primary" />
          <div>
            <h1 className="text-lg font-bold">{todoList.title}</h1>
            <div className="flex items-center gap-4 text-sm text-base-content/70">
              <span>Nhóm: {groupName}</span>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-warning"></div>
                  <span className="text-xs">{statusCounts.pending}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-info"></div>
                  <span className="text-xs">{statusCounts.in_progress}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-success"></div>
                  <span className="text-xs">{statusCounts.completed}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-error"></div>
                  <span className="text-xs">{statusCounts.cancelled}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRankings(true)}
            className="btn btn-outline btn-sm gap-1"
          >
            <Trophy className="size-3" />
            Xếp hạng
          </button>
          <button
            onClick={() => setShowTaskHistory(true)}
            className="btn btn-outline btn-sm gap-1"
          >
            <History className="size-3" />
            Lịch sử
          </button>
          <button
            onClick={() => setIsCreatingTask(true)}
            className="btn btn-primary btn-sm gap-1"
          >
            <Plus className="size-3" />
            Thêm nhiệm vụ
          </button>
          <button
            onClick={toggleTopSectionCollapse}
            className="btn btn-ghost btn-sm"
            title="Mở rộng tiêu đề"
          >
            <ChevronDown className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {isTopSectionCollapsed ? (
        <CollapsedTopSection />
      ) : (
        <>
          {/* Header */}
          <div className="p-6 border-b border-base-300 bg-base-100">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <CheckSquare className="size-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">{todoList.title}</h1>
              <p className="text-base-content/70">Nhóm: {groupName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowRankings(true)}
              className="btn btn-outline gap-2"
            >
              <Trophy className="size-4" />
              Xếp hạng
            </button>
            <button
              onClick={() => setShowTaskHistory(true)}
              className="btn btn-outline gap-2"
            >
              <History className="size-4" />
              Lịch sử giao dịch
            </button>
            <button
              onClick={() => setIsCreatingTask(true)}
              className="btn btn-primary gap-2"
            >
              <Plus className="size-4" />
              Thêm nhiệm vụ
            </button>
            <button
              onClick={toggleTopSectionCollapse}
              className="btn btn-ghost gap-2"
              title="Thu gọn tiêu đề"
            >
              <ChevronDown className="size-4" />
            </button>
          </div>
        </div>

        {/* Status Summary */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-warning"></div>
            <span>Chờ xử lý: {statusCounts.pending}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-info"></div>
            <span>Đang thực hiện: {statusCounts.in_progress}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-success"></div>
            <span>Hoàn thành: {statusCounts.completed}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-error"></div>
            <span>Đã hủy: {statusCounts.cancelled}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 border-b border-base-300 bg-base-50">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Search className="size-4 text-base-content/50" />
            <input
              type="text"
              placeholder="Tìm kiếm nhiệm vụ..."
              className="input input-bordered input-sm w-64"
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            />
          </div>
          
          <select
            className="select select-bordered select-sm w-32"
            value={filters.status}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="pending">Chờ xử lý</option>
            <option value="in_progress">Đang thực hiện</option>
            <option value="completed">Hoàn thành</option>
            <option value="cancelled">Đã hủy</option>
          </select>

          <select
            className="select select-bordered select-sm w-32"
            value={filters.parentTask}
            onChange={(e) => setFilters(prev => ({ ...prev, parentTask: e.target.value }))}
          >
            <option value="">Tất cả nhiệm vụ</option>
            <option value="main">Nhiệm vụ chính</option>
            <option value="subtask">Nhiệm vụ con</option>
          </select>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              checked={filters.includeArchived}
              onChange={(e) => setFilters(prev => ({ ...prev, includeArchived: e.target.checked }))}
            />
            <span className="text-sm">Bao gồm đã lưu trữ</span>
          </label>
        </div>
      </div>
        </>
      )}

      {/* Inline Task Creation Form */}
      {isCreatingTask && (
        <div className="p-6 border-b border-base-300 bg-gradient-to-r from-primary/5 to-secondary/5">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Plus className="size-5 text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Thêm Nhiệm Vụ Mới</h3>
                <p className="text-sm text-base-content/70">Nhập tiêu đề nhiệm vụ, sau đó chỉnh sửa chi tiết trực tiếp trên thẻ nhiệm vụ</p>
              </div>
            </div>
            <QuickTaskForm
              onSubmit={handleQuickCreateTask}
              onCancel={() => setIsCreatingTask(false)}
              isLoading={createTaskMutation.isPending}
            />
          </div>
        </div>
      )}

      {/* Tasks List */}
      <div className="flex-1 overflow-y-auto p-6">
        {mainTasks.length === 0 ? (
          <div className="text-center py-12">
            <CheckSquare className="size-16 mx-auto text-base-content/30 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Không tìm thấy nhiệm vụ nào</h3>
            <p className="text-base-content/70 mb-4">
              {filters.search || filters.status || filters.parentTask || filters.assignedTo
                ? "Không có nhiệm vụ nào phù hợp với bộ lọc hiện tại"
                : "Tạo nhiệm vụ đầu tiên để bắt đầu"
              }
            </p>
            {!filters.search && !filters.status && !filters.parentTask && !filters.assignedTo && (
              <button
                onClick={() => setIsCreatingTask(true)}
                className="btn btn-primary gap-2"
              >
                <Plus className="size-4" />
                Thêm Nhiệm Vụ Đầu Tiên
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {mainTasks.map((task) => (
              <div key={task._id} className="border border-base-300 rounded-lg">
                <Task
                  task={task}
                  onUpdate={handleUpdateTask}
                  onDelete={handleDeleteTask}
                  onArchive={handleArchiveTask}
                  onToggleExpansion={() => toggleTaskExpansion(task._id)}
                  isExpanded={expandedTasks.has(task._id)}
                  showExpandButton={subtasksByParent[task._id]?.length > 0}
                  groupMembers={groupMembers}
                  onCreateSubtask={handleCreateSubtask}
                  subtasks={subtasksByParent[task._id] || []}
                />
                
                {/* Subtasks */}
                {expandedTasks.has(task._id) && subtasksByParent[task._id] && (
                  <div className="ml-8 border-l-2 border-base-300 pl-4 space-y-2">
                    {subtasksByParent[task._id].map((subtask) => (
                      <Task
                        key={subtask._id}
                        task={subtask}
                        onUpdate={handleUpdateTask}
                        onDelete={handleDeleteTask}
                        onArchive={handleArchiveTask}
                        isSubtask={true}
                        groupMembers={groupMembers}
                        onCreateSubtask={handleCreateSubtask}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Task History Modal */}
      {showTaskHistory && (
        <TaskHistory
          groupId={groupId}
          onClose={() => setShowTaskHistory(false)}
        />
      )}

      {/* Member Rankings Modal */}
      {showRankings && (
        <MemberRanking
          groupId={groupId}
          onClose={() => setShowRankings(false)}
        />
      )}

      {/* Create Task Modal with @mention */}
      <CreateTaskModal
        isOpen={isCreatingTask}
        onClose={() => setIsCreatingTask(false)}
        groupMembers={groupMembers}
        onCreateTask={(taskData) => createTaskMutation.mutate(taskData)}
        groupId={groupId}
      />

      {/* Floating Quick Add Button */}
      {mainTasks.length > 0 && !isCreatingTask && (
        <div className="fixed bottom-6 right-6 z-10">
          <button
            onClick={() => setIsCreatingTask(true)}
            className="btn btn-primary btn-circle shadow-lg hover:shadow-xl transition-all duration-200"
            title="Thêm nhanh nhiệm vụ"
          >
            <Plus className="size-6" />
          </button>
        </div>
      )}
    </div>
  );
};

// Quick Task Form Component
const QuickTaskForm = ({ onSubmit, onCancel, isLoading }) => {
  const [title, setTitle] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (title.trim()) {
      onSubmit(title);
      setTitle("");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <div className="bg-base-100 border border-base-300 rounded-lg p-4 shadow-sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Cần làm gì?"
            className="input input-bordered flex-1 focus:input-primary"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            disabled={isLoading}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!title.trim() || isLoading}
          >
            {isLoading ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : (
              "Thêm nhiệm vụ"
            )}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="btn btn-ghost"
            disabled={isLoading}
          >
            Hủy
          </button>
        </div>
        <div className="flex items-center justify-between text-xs text-base-content/60">
          <span>Nhấn Enter để thêm, Escape để hủy</span>
          <span className="text-primary">💡 Nhấp vào chi tiết nhiệm vụ để chỉnh sửa</span>
        </div>
      </form>
    </div>
  );
};


export default TodoList;
