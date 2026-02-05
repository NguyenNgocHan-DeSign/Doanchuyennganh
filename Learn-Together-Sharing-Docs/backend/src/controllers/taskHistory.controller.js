import TaskHistory from "../models/TaskHistory.js";
import Task from "../models/Task.js";
import TodoList from "../models/TodoList.js";

// Get task history
export async function getTaskHistory(req, res) {
  try {
    const { taskId } = req.params;
    const userId = req.user.id;

    // Check if task exists and user has access
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const hasAccess = await task.hasAccess(userId);
    if (!hasAccess) {
      return res.status(403).json({ message: "You don't have access to this task" });
    }

    // Get task history
    const history = await TaskHistory.find({ task: taskId })
      .populate("performedBy", "fullName profilePic")
      .sort({ createdAt: -1 });

    // Format history entries
    const formattedHistory = history.map(entry => ({
      _id: entry._id,
      action: entry.action,
      performedBy: entry.performedBy,
      description: entry.getFormattedDescription(),
      oldValue: entry.oldValue,
      newValue: entry.newValue,
      createdAt: entry.createdAt,
      metadata: entry.metadata,
    }));

    res.status(200).json(formattedHistory);
  } catch (error) {
    console.error("Error in getTaskHistory controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get task by share URL
export async function getTaskByShareUrl(req, res) {
  try {
    const { shareToken } = req.params;
    const userId = req.user.id;

    // Decode the share token to get task ID
    const taskId = Buffer.from(shareToken, "base64").toString("utf8");

    const task = await Task.findById(taskId)
      .populate("assignedTo", "fullName profilePic")
      .populate("createdBy", "fullName profilePic")
      .populate("parentTask", "title")
      .populate("subtasks")
      .populate({
        path: "todoList",
        populate: {
          path: "group",
          select: "_id name"
        }
      });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Check if user has access to this task
    const hasAccess = await task.hasAccess(userId);
    if (!hasAccess) {
      return res.status(403).json({ message: "You don't have access to this task" });
    }

    res.status(200).json(task);
  } catch (error) {
    console.error("Error in getTaskByShareUrl controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get all task history for a group's todolist
export async function getGroupTaskHistory(req, res) {
  try {
    const { groupId } = req.params;
    const { limit = 50, page = 1 } = req.query;
    const userId = req.user.id;

    // Check if group exists and user is a member
    const todoList = await TodoList.findOne({ group: groupId });
    if (!todoList) {
      return res.status(404).json({ message: "TodoList not found for this group" });
    }

    const hasAccess = await todoList.hasAccess(userId);
    if (!hasAccess) {
      return res.status(403).json({ message: "You don't have access to this todolist" });
    }

    // Get all tasks for this todolist
    const tasks = await Task.find({ todoList: todoList._id }).select("_id");
    const taskIds = tasks.map(task => task._id);

    // Get task history with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const history = await TaskHistory.find({ task: { $in: taskIds } })
      .populate("performedBy", "fullName profilePic")
      .populate("task", "title")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const totalCount = await TaskHistory.countDocuments({ task: { $in: taskIds } });

    // Format history entries
    const formattedHistory = history.map(entry => ({
      _id: entry._id,
      action: entry.action,
      performedBy: entry.performedBy,
      task: entry.task,
      description: entry.getFormattedDescription(),
      oldValue: entry.oldValue,
      newValue: entry.newValue,
      createdAt: entry.createdAt,
      metadata: entry.metadata,
    }));

    res.status(200).json({
      history: formattedHistory,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalCount,
        hasNext: skip + parseInt(limit) < totalCount,
        hasPrev: parseInt(page) > 1,
      },
    });
  } catch (error) {
    console.error("Error in getGroupTaskHistory controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}
