import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    todoList: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TodoList",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      maxlength: 1000,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed", "cancelled"],
      default: "pending",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    dueDate: {
      type: Date,
      default: null,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    parentTask: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null, // null for main tasks, ObjectId for subtasks
    },
    subtasks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Task",
      },
    ],
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    tags: [
      {
        type: String,
        trim: true,
        maxlength: 20,
      },
    ],
    isArchived: {
      type: Boolean,
      default: false,
    },
    shareUrl: {
      type: String,
      unique: true,
      sparse: true, // allows multiple null values
    },
  },
  {
    timestamps: true,
  }
);

// Index for better performance
taskSchema.index({ todoList: 1 });
taskSchema.index({ assignedTo: 1 });
taskSchema.index({ createdBy: 1 });
taskSchema.index({ parentTask: 1 });
taskSchema.index({ status: 1 });
taskSchema.index({ shareUrl: 1 });

// Virtual for subtask count
taskSchema.virtual("subtaskCount").get(function () {
  return this.subtasks.length;
});

// Virtual for completed subtask count
taskSchema.virtual("completedSubtaskCount").get(function () {
  return this.subtasks.filter(subtask => subtask.status === "completed").length;
});

// Method to generate share URL
taskSchema.methods.generateShareUrl = function () {
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const taskId = this._id.toString();
  const shareToken = Buffer.from(taskId).toString("base64");
  return `${baseUrl}/task/${shareToken}`;
};

// Method to check if user has access to this task
taskSchema.methods.hasAccess = async function (userId) {
  const TodoList = mongoose.model("TodoList");
  const todoList = await TodoList.findById(this.todoList).populate("group");
  return todoList && todoList.group && todoList.group.isMember(userId);
};

// Pre-save middleware to generate share URL
taskSchema.pre("save", function (next) {
  if (this.isNew && !this.shareUrl) {
    this.shareUrl = this.generateShareUrl();
  }
  next();
});

// Method to update progress based on subtasks
taskSchema.methods.updateProgressFromSubtasks = async function () {
  if (this.subtasks.length === 0) return;
  
  const Task = mongoose.model("Task");
  const subtasks = await Task.find({ _id: { $in: this.subtasks } });
  const completedCount = subtasks.filter(subtask => subtask.status === "completed").length;
  this.progress = Math.round((completedCount / this.subtasks.length) * 100);
  
  // Auto-complete parent task if all subtasks are completed
  if (this.progress === 100 && this.status !== "completed") {
    this.status = "completed";
  }
  
  await this.save();
};

const Task = mongoose.model("Task", taskSchema);

export default Task;
