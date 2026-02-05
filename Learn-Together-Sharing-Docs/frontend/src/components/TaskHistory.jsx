import { useState, useEffect } from "react";
import { 
  History, 
  User, 
  Clock, 
  CheckCircle, 
  Edit3, 
  Trash2, 
  UserPlus, 
  UserMinus,
  Flag,
  Calendar,
  TrendingUp,
  Tag,
  Archive,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getGroupTaskHistory } from "../lib/api";

const TaskHistory = ({ groupId, onClose }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    action: "",
    search: "",
  });
  const [showFilters, setShowFilters] = useState(false);

  const { data: historyData, isLoading, error } = useQuery({
    queryKey: ["taskHistory", groupId, currentPage, filters],
    queryFn: () => getGroupTaskHistory(groupId, {
      page: currentPage,
      limit: 20,
      ...filters
    }),
    enabled: !!groupId,
  });

  const history = historyData?.history || [];
  const pagination = historyData?.pagination;

  const getActionIcon = (action) => {
    switch (action) {
      case "created":
        return <CheckCircle className="size-4 text-success" />;
      case "updated":
        return <Edit3 className="size-4 text-info" />;
      case "deleted":
        return <Trash2 className="size-4 text-error" />;
      case "assigned":
        return <UserPlus className="size-4 text-primary" />;
      case "unassigned":
        return <UserMinus className="size-4 text-warning" />;
      case "status_changed":
        return <TrendingUp className="size-4 text-info" />;
      case "priority_changed":
        return <Flag className="size-4 text-warning" />;
      case "due_date_changed":
        return <Calendar className="size-4 text-info" />;
      case "progress_updated":
        return <TrendingUp className="size-4 text-success" />;
      case "subtask_added":
        return <CheckCircle className="size-4 text-primary" />;
      case "subtask_removed":
        return <Trash2 className="size-4 text-error" />;
      case "tag_added":
        return <Tag className="size-4 text-info" />;
      case "tag_removed":
        return <Tag className="size-4 text-warning" />;
      case "archived":
        return <Archive className="size-4 text-base-content/50" />;
      case "unarchived":
        return <Archive className="size-4 text-success" />;
      default:
        return <History className="size-4 text-base-content/50" />;
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case "created":
        return "text-success";
      case "updated":
        return "text-info";
      case "deleted":
        return "text-error";
      case "assigned":
        return "text-primary";
      case "unassigned":
        return "text-warning";
      case "status_changed":
        return "text-info";
      case "priority_changed":
        return "text-warning";
      case "due_date_changed":
        return "text-info";
      case "progress_updated":
        return "text-success";
      case "subtask_added":
        return "text-primary";
      case "subtask_removed":
        return "text-error";
      case "tag_added":
        return "text-info";
      case "tag_removed":
        return "text-warning";
      case "archived":
        return "text-base-content/50";
      case "unarchived":
        return "text-success";
      default:
        return "text-base-content/50";
    }
  };

  const formatActionText = (action) => {
    return action.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - date) / (1000 * 60));
      return `${diffInMinutes} phút trước`;
    } else if (diffInHours < 24) {
      const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
      return `${diffInHours} giờ trước`;
    } else if (diffInHours < 168) { // 7 days
      const diffInDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
      return `${diffInDays} ngày trước`;
    } else {
      return date.toLocaleDateString() + " lúc " + date.toLocaleTimeString();
    }
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    setCurrentPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setFilters({ action: "", search: "" });
    setCurrentPage(1);
  };

  if (isLoading) {
    return (
      <div className="modal modal-open">
        <div className="modal-box max-w-4xl">
          <div className="flex items-center justify-center h-64">
            <div className="loading loading-spinner loading-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="modal modal-open">
        <div className="modal-box max-w-4xl">
          <div className="text-center py-8">
            <p className="text-error">Không thể tải lịch sử nhiệm vụ</p>
            <button className="btn btn-primary mt-4" onClick={onClose}>
              Đóng
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <History className="size-8 text-primary" />
            <div>
              <h3 className="font-bold text-xl">Lịch sử</h3>
              <p className="text-base-content/70">Tất cả hoạt động và thay đổi nhiệm vụ</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost btn-sm btn-circle"
          >
            ×
          </button>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn btn-outline btn-sm gap-2"
            >
              <Filter className="size-4" />
              Bộ lọc
            </button>
            {(filters.action || filters.search) && (
              <button
                onClick={clearFilters}
                className="btn btn-ghost btn-sm"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          {showFilters && (
            <div className="bg-base-200 p-4 rounded-lg space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Loại hành động</span>
                  </label>
                  <select
                    className="select select-bordered select-sm"
                    value={filters.action}
                    onChange={(e) => handleFilterChange({ ...filters, action: e.target.value })}
                  >
                    <option value="">Tất cả hành động</option>
                    <option value="created">Đã tạo</option>
                    <option value="updated">Đã cập nhật</option>
                    <option value="deleted">Đã xóa</option>
                    <option value="assigned">Đã giao</option>
                    <option value="unassigned">Đã bỏ giao</option>
                    <option value="status_changed">Đã thay đổi trạng thái</option>
                    <option value="priority_changed">Đã thay đổi độ ưu tiên</option>
                    <option value="due_date_changed">Đã thay đổi ngày hết hạn</option>
                    <option value="progress_updated">Đã cập nhật tiến độ</option>
                    <option value="subtask_added">Đã thêm nhiệm vụ con</option>
                    <option value="subtask_removed">Đã xóa nhiệm vụ con</option>
                    <option value="tag_added">Đã thêm thẻ</option>
                    <option value="tag_removed">Đã xóa thẻ</option>
                    <option value="archived">Đã lưu trữ</option>
                    <option value="unarchived">Đã bỏ lưu trữ</option>
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Tìm kiếm</span>
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 size-4 text-base-content/50" />
                    <input
                      type="text"
                      placeholder="Tìm kiếm theo tên nhiệm vụ hoặc mô tả..."
                      className="input input-bordered input-sm w-full pl-10"
                      value={filters.search}
                      onChange={(e) => handleFilterChange({ ...filters, search: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* History List */}
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {history.length === 0 ? (
            <div className="text-center py-8">
              <History className="size-16 mx-auto text-base-content/30 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Không có lịch sử thay đổi nào!</h3>
              <p className="text-base-content/70">
                {filters.action || filters.search
                  ? "Không có hoạt động nào phù hợp với bộ lọc hiện tại"
                  : "Chưa có hoạt động nhiệm vụ nào được ghi lại"
                }
              </p>
            </div>
          ) : (
            history.map((entry) => {
              // Debug logging for assignment entries
              if (entry.action === 'assigned' || entry.action === 'unassigned') {
                console.log('Assignment entry:', {
                  action: entry.action,
                  oldValue: entry.oldValue,
                  newValue: entry.newValue
                });
              }
              
              return (
              <div
                key={entry._id}
                className="flex items-start gap-3 p-3 bg-base-100 border border-base-300 rounded-lg hover:bg-base-200 transition-colors"
              >
                {/* Action Icon */}
                <div className="flex-shrink-0 mt-1">
                  {getActionIcon(entry.action)}
                </div>

                {/* Entry Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">
                        {entry.description}
                      </p>
                      {entry.task && (
                        <p className="text-xs text-base-content/70 mt-1">
                          Nhiệm vụ: {entry.task.title}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-base-content/50">
                      <Clock className="size-3" />
                      <span>{formatTimestamp(entry.createdAt)}</span>
                    </div>
                  </div>

                  {/* Performed By */}
                  <div className="flex items-center gap-2 mt-2">
                    <div className="avatar">
                      <div className="w-6 rounded-full">
                        <img 
                          src={entry.performedBy.profilePic || '/default-avatar.png'} 
                          alt={entry.performedBy.fullName}
                        />
                      </div>
                    </div>
                    <span className="text-xs text-base-content/70">
                      bởi {entry.performedBy.fullName}
                    </span>
                  </div>

                  {/* Change Details */}
                  {((entry.oldValue !== null && entry.oldValue !== undefined) || (entry.newValue !== null && entry.newValue !== undefined)) && (
                    <div className="mt-2 p-2 bg-base-200 rounded text-xs">
                      {(entry.oldValue !== null && entry.oldValue !== undefined) && (
                        <div className="flex items-center gap-2">
                          <span className="text-error">Từ:</span>
                          {entry.action === 'assigned' || entry.action === 'unassigned' ? (
                            <div className="flex items-center gap-2">
                              <div className="avatar">
                                <div className="w-4 h-4 rounded-full">
                                  <img 
                                    src={entry.oldValue?.profilePic || 'https://avatar.iran.liara.run/public/1.png'} 
                                    alt={entry.oldValue?.fullName || 'Unknown User'}
                                    onError={(e) => {
                                      console.log('Avatar load error for oldValue:', entry.oldValue);
                                      e.target.src = 'https://avatar.iran.liara.run/public/1.png';
                                    }}
                                  />
                                </div>
                              </div>
                              <span>{entry.oldValue?.fullName || 'Unknown User'}</span>
                            </div>
                          ) : (
                            <span>{typeof entry.oldValue === 'object' ? JSON.stringify(entry.oldValue) : entry.oldValue}</span>
                          )}
                        </div>
                      )}
                      {(entry.newValue !== null && entry.newValue !== undefined) && (
                        <div className="flex items-center gap-2">
                          <span className="text-success">Đến:</span>
                          {entry.action === 'assigned' || entry.action === 'unassigned' ? (
                            <div className="flex items-center gap-2">
                              <div className="avatar">
                                <div className="w-4 h-4 rounded-full">
                                  <img 
                                    src={entry.newValue?.profilePic || 'https://avatar.iran.liara.run/public/1.png'} 
                                    alt={entry.newValue?.fullName || 'Unknown User'}
                                    onError={(e) => {
                                      console.log('Avatar load error for newValue:', entry.newValue);
                                      e.target.src = 'https://avatar.iran.liara.run/public/1.png';
                                    }}
                                  />
                                </div>
                              </div>
                              <span>{entry.newValue?.fullName || 'Unknown User'}</span>
                            </div>
                          ) : (
                            <span>{typeof entry.newValue === 'object' ? JSON.stringify(entry.newValue) : entry.newValue}</span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-base-300">
            <div className="text-sm text-base-content/70">
              Hiển thị {((pagination.currentPage - 1) * 20) + 1} đến {Math.min(pagination.currentPage * 20, pagination.totalCount)} trong {pagination.totalCount} mục
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(pagination.currentPage - 1)}
                disabled={!pagination.hasPrev}
                className="btn btn-sm btn-outline"
              >
                <ChevronLeft className="size-4" />
                Trước
              </button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  const pageNum = i + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`btn btn-sm ${pageNum === pagination.currentPage ? 'btn-primary' : 'btn-outline'}`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => handlePageChange(pagination.currentPage + 1)}
                disabled={!pagination.hasNext}
                className="btn btn-sm btn-outline"
              >
                Tiếp
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}

        <div className="modal-action">
          <button className="btn btn-primary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskHistory;
