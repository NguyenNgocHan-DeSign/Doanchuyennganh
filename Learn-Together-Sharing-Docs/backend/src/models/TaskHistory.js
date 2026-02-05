import mongoose from "mongoose";

const taskHistorySchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        "created",
        "updated",
        "deleted",
        "assigned",
        "unassigned",
        "status_changed",
        "priority_changed",
        "due_date_changed",
        "progress_updated",
        "subtask_added",
        "subtask_removed",
        "tag_added",
        "tag_removed",
        "archived",
        "unarchived",
      ],
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    oldValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    newValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    description: {
      type: String,
      maxlength: 500,
      default: "",
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Index for better performance
taskHistorySchema.index({ task: 1, createdAt: -1 });
taskHistorySchema.index({ performedBy: 1 });
taskHistorySchema.index({ action: 1 });

// Static method to create history entry
taskHistorySchema.statics.createHistoryEntry = async function (taskId, action, performedBy, oldValue = null, newValue = null, description = "", metadata = {}) {
  const historyEntry = new this({
    task: taskId,
    action,
    performedBy,
    oldValue,
    newValue,
    description,
    metadata,
  });
  
  return await historyEntry.save();
};

// Method to get formatted history description
taskHistorySchema.methods.getFormattedDescription = function () {
  const actionDescriptions = {
    created: "Nhiệm vụ đã được tạo",
    updated: "Nhiệm vụ đã được cập nhật",
    deleted: "Nhiệm vụ đã được xóa",
    assigned: `Nhiệm vụ đã được giao cho ${this.newValue?.fullName || "người dùng"}`,
    unassigned: "Nhiệm vụ đã bỏ giao",
    status_changed: `Trạng thái đã thay đổi từ ${this.oldValue} sang ${this.newValue}`,
    priority_changed: `Độ ưu tiên đã thay đổi từ ${this.oldValue} sang ${this.newValue}`,
    due_date_changed: `Ngày hết hạn đã thay đổi từ ${this.oldValue ? new Date(this.oldValue).toLocaleDateString() : "không có"} sang ${this.newValue ? new Date(this.newValue).toLocaleDateString() : "không có"}`,
    progress_updated: `Tiến độ đã cập nhật từ ${this.oldValue}% lên ${this.newValue}%`,
    subtask_added: "Nhiệm vụ con đã được thêm",
    subtask_removed: "Nhiệm vụ con đã được xóa",
    tag_added: `Thẻ "${this.newValue}" đã được thêm`,
    tag_removed: `Thẻ "${this.oldValue}" đã được xóa`,
    archived: "Nhiệm vụ đã được lưu trữ",
    unarchived: "Nhiệm vụ đã được khôi phục",
  };
  
  return this.description || actionDescriptions[this.action] || "Hành động đã được thực hiện";
};

const TaskHistory = mongoose.model("TaskHistory", taskHistorySchema);

export default TaskHistory;
