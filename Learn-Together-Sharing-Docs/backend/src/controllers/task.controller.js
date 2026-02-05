import Task from "../models/Task.js";
import TodoList from "../models/TodoList.js";
import TaskHistory from "../models/TaskHistory.js";
import Group from "../models/Group.js";
import User from "../models/User.js";

// Create a new task
export async function createTask(req, res) {
  try {
    const { groupId } = req.params;
    const { 
      title, 
      description, 
      priority, 
      dueDate, 
      assignedTo, 
      parentTask, 
      tags 
    } = req.body;
    const userId = req.user.id;

    // Check if group exists and user is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    if (!group.isMember(userId)) {
      return res.status(403).json({ message: "Bạn không phải là thành viên của nhóm này" });
    }

    // Chỉ trưởng nhóm mới được phép tạo nhiệm vụ
    if (!group.isOwner(userId)) {
      return res.status(403).json({ message: "Chỉ trưởng nhóm mới được phép tạo nhiệm vụ trong nhóm này" });
    }

    // Tìm hoặc tạo TodoList cho nhóm này
    let todoList = await TodoList.findOne({ group: groupId });
    if (!todoList) {
      todoList = await TodoList.create({
        group: groupId,
        createdBy: userId,
        title: "Group Tasks",
        description: "",
      });
    }

    // If assignedTo is provided, verify the user exists
    if (assignedTo) {
      const assignedUser = await User.findById(assignedTo);
      if (!assignedUser) {
        return res.status(400).json({ message: "Không tìm thấy người dùng được giao" });
      }
      
      // For now, we'll trust that the frontend only sends valid group members
      // since the group members are fetched from Stream Chat which is the source of truth
    }

    // If parentTask is provided, verify it exists and belongs to the same todolist
    if (parentTask) {
      const parentTaskDoc = await Task.findById(parentTask);
      if (!parentTaskDoc || parentTaskDoc.todoList.toString() !== todoList._id.toString()) {
        return res.status(400).json({ message: "Nhiệm vụ cha không hợp lệ" });
      }
    }

    // Create new task
    const task = await Task.create({
      todoList: todoList._id,
      title,
      description: description || "",
      priority: priority || "medium",
      dueDate: dueDate || null,
      assignedTo: assignedTo || null,
      createdBy: userId,
      parentTask: parentTask || null,
      tags: tags || [],
    });

    // Create history entry
    await TaskHistory.createHistoryEntry(
      task._id,
      "created",
      userId,
      null,
      null,
      `Task "${title}" created`
    );

    // If task is assigned, create assignment history entry
    if (assignedTo) {
      const assignedUser = await User.findById(assignedTo).select("fullName profilePic");
      await TaskHistory.createHistoryEntry(
        task._id,
        "assigned",
        userId,
        null,
        assignedUser,
        `Task assigned to ${assignedUser.fullName}`
      );
    }

    // If this is a subtask, add it to parent task's subtasks array
    if (parentTask) {
      await Task.findByIdAndUpdate(parentTask, {
        $addToSet: { subtasks: task._id }
      });
    }

    // Populate the created task
    const populatedTask = await Task.findById(task._id)
      .populate("assignedTo", "fullName profilePic")
      .populate("createdBy", "fullName profilePic")
      .populate("parentTask", "title");

    res.status(201).json(populatedTask);
  } catch (error) {
    console.error("Error in createTask controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get all tasks for a group's todolist
export async function getTasks(req, res) {
  try {
    const { groupId } = req.params;
    const { status, assignedTo, parentTask, includeArchived } = req.query;
    const userId = req.user.id;

    // Check if group exists and user is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    if (!group.isMember(userId)) {
      return res.status(403).json({ message: "Bạn không phải là thành viên của nhóm này" });
    }

    // Tìm TodoList cho nhóm; nếu chưa có thì trả về mảng rỗng để member vẫn xem được giao diện
    const todoList = await TodoList.findOne({ group: groupId });
    if (!todoList) {
      return res.status(200).json([]);
    }

    // Build query
    const query = { todoList: todoList._id };
    
    if (status) {
      query.status = status;
    }
    
    if (assignedTo) {
      query.assignedTo = assignedTo;
    }
    
    if (parentTask !== undefined) {
      if (parentTask === "null" || parentTask === "") {
        query.parentTask = null; // Main tasks only
      } else {
        query.parentTask = parentTask; // Subtasks of specific parent
      }
    }
    
    if (includeArchived !== "true") {
      query.isArchived = false;
    }

    // Get tasks
    const tasks = await Task.find(query)
      .populate("assignedTo", "fullName profilePic")
      .populate("createdBy", "fullName profilePic")
      .populate("parentTask", "title")
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (error) {
    console.error("Error in getTasks controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get a specific task
export async function getTask(req, res) {
  try {
    const { taskId } = req.params;
    const userId = req.user.id;

    const task = await Task.findById(taskId)
      .populate("assignedTo", "fullName profilePic")
      .populate("createdBy", "fullName profilePic")
      .populate("parentTask", "title")
      .populate("subtasks");

    if (!task) {
      return res.status(404).json({ message: "Không tìm thấy nhiệm vụ" });
    }

    // Check if user has access to this task
    const hasAccess = await task.hasAccess(userId);
    if (!hasAccess) {
      return res.status(403).json({ message: "Bạn không có quyền truy cập nhiệm vụ này" });
    }

    res.status(200).json(task);
  } catch (error) {
    console.error("Error in getTask controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Update a task
export async function updateTask(req, res) {
  try {
    const { taskId } = req.params;
    const { 
      title, 
      description, 
      status, 
      priority, 
      dueDate, 
      assignedTo, 
      progress, 
      tags 
    } = req.body;
    const userId = req.user.id;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: "Không tìm thấy nhiệm vụ" });
    }

    // Check if user has access to this task
    const hasAccess = await task.hasAccess(userId);
    if (!hasAccess) {
      return res.status(403).json({ message: "Bạn không có quyền truy cập nhiệm vụ này" });
    }

    // Lấy group để kiểm tra quyền
    const todoList = await TodoList.findById(task.todoList).populate("group");
    const group = todoList.group;
    const isOwner = group.isOwner(userId);

    // Nếu không phải trưởng nhóm, chỉ cho phép:
    // - thành viên trong nhóm cập nhật status / progress (không được sửa các field khác)
    if (!isOwner) {
      // Không cho phép member thay đổi các field khác ngoài status và progress
      const forbiddenFieldProvided =
        title !== undefined ||
        description !== undefined ||
        priority !== undefined ||
        dueDate !== undefined ||
        assignedTo !== undefined ||
        tags !== undefined;

      if (forbiddenFieldProvided) {
        return res.status(403).json({
          message: "Thành viên chỉ được phép cập nhật trạng thái và tiến độ nhiệm vụ",
        });
      }
    }

    // If assignedTo is being changed, verify the user is a group member
    if (assignedTo !== undefined && assignedTo !== task.assignedTo?.toString()) {
      if (assignedTo) {
        // Check if the user exists in the database
        const assignedUser = await User.findById(assignedTo);
        if (!assignedUser) {
          return res.status(400).json({ message: "Không tìm thấy người dùng được giao" });
        }
        
        // For now, we'll trust that the frontend only sends valid group members
        // since the group members are fetched from Stream Chat which is the source of truth
        // TODO: In the future, we could sync Stream Chat members with database group members
      }
    }

    // Store old values for history
    const oldValues = {
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      assignedTo: task.assignedTo,
      progress: task.progress,
      tags: task.tags,
    };

    // Chuẩn bị dữ liệu update tùy theo quyền
    const updateData = {
      // Trưởng nhóm: được phép cập nhật tất cả các field
      // Member (assignee): chỉ được phép cập nhật status, progress
      title: isOwner && title !== undefined ? title : task.title,
      description: isOwner && description !== undefined ? description : task.description,
      status: status !== undefined ? status : task.status,
      priority: isOwner && priority !== undefined ? priority : task.priority,
      dueDate: isOwner && dueDate !== undefined ? dueDate : task.dueDate,
      assignedTo: isOwner && assignedTo !== undefined ? assignedTo : task.assignedTo,
      progress: progress !== undefined ? progress : task.progress,
      tags: isOwner && tags !== undefined ? tags : task.tags,
    };

    // Update task
    const updatedTask = await Task.findByIdAndUpdate(taskId, updateData, {
      new: true,
      runValidators: true,
    })
      .populate("assignedTo", "fullName profilePic")
      .populate("createdBy", "fullName profilePic")
      .populate("parentTask", "title");

    // Create history entries for changes
    const changes = [];
    if (title !== undefined && title !== oldValues.title) {
      changes.push({ action: "updated", description: `Title changed from "${oldValues.title}" to "${title}"` });
    }
    if (status !== undefined && status !== oldValues.status) {
      changes.push({ action: "status_changed", oldValue: oldValues.status, newValue: status });
    }
    if (priority !== undefined && priority !== oldValues.priority) {
      changes.push({ action: "priority_changed", oldValue: oldValues.priority, newValue: priority });
    }
    if (dueDate !== undefined && dueDate !== oldValues.dueDate) {
      changes.push({ action: "due_date_changed", oldValue: oldValues.dueDate, newValue: dueDate });
    }
    if (assignedTo !== undefined && assignedTo !== oldValues.assignedTo?.toString()) {
      const action = assignedTo ? "assigned" : "unassigned";
      const oldValue = oldValues.assignedTo ? await User.findById(oldValues.assignedTo).select("fullName profilePic") : null;
      const newValue = assignedTo ? await User.findById(assignedTo).select("fullName profilePic") : null;
      changes.push({ action, oldValue, newValue });
    }
    if (progress !== undefined && progress !== oldValues.progress) {
      changes.push({ action: "progress_updated", oldValue: oldValues.progress, newValue: progress });
    }

    // Create history entries
    for (const change of changes) {
      await TaskHistory.createHistoryEntry(
        taskId,
        change.action,
        userId,
        change.oldValue,
        change.newValue,
        change.description
      );
    }

    res.status(200).json(updatedTask);
  } catch (error) {
    console.error("Error in updateTask controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Delete a task
export async function deleteTask(req, res) {
  try {
    const { taskId } = req.params;
    const userId = req.user.id;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: "Không tìm thấy nhiệm vụ" });
    }

    // Check if user has access to this task
    const hasAccess = await task.hasAccess(userId);
    if (!hasAccess) {
      return res.status(403).json({ message: "Bạn không có quyền truy cập nhiệm vụ này" });
    }

    // Chỉ trưởng nhóm mới được xóa nhiệm vụ
    const todoList = await TodoList.findById(task.todoList).populate("group");
    const group = todoList.group;
    if (!group.isOwner(userId)) {
      return res.status(403).json({ message: "Chỉ trưởng nhóm mới được phép xóa nhiệm vụ của nhóm này" });
    }

    // If this is a subtask, remove it from parent task's subtasks array
    if (task.parentTask) {
      await Task.findByIdAndUpdate(task.parentTask, {
        $pull: { subtasks: taskId }
      });
    }

    // Delete all subtasks
    await Task.deleteMany({ parentTask: taskId });

    // Create history entry
    await TaskHistory.createHistoryEntry(
      taskId,
      "deleted",
      userId,
      null,
      null,
      `Task "${task.title}" deleted`
    );

    // Delete the task
    await Task.findByIdAndDelete(taskId);

    res.status(200).json({ message: "Xóa nhiệm vụ thành công" });
  } catch (error) {
    console.error("Error in deleteTask controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Archive/Unarchive a task
export async function toggleTaskArchive(req, res) {
  try {
    const { taskId } = req.params;
    const userId = req.user.id;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: "Không tìm thấy nhiệm vụ" });
    }

    // Check if user has access to this task
    const hasAccess = await task.hasAccess(userId);
    if (!hasAccess) {
      return res.status(403).json({ message: "Bạn không có quyền truy cập nhiệm vụ này" });
    }

    // Chỉ trưởng nhóm mới được lưu trữ / khôi phục nhiệm vụ
    const todoList = await TodoList.findById(task.todoList).populate("group");
    const group = todoList.group;
    if (!group.isOwner(userId)) {
      return res.status(403).json({ message: "Chỉ trưởng nhóm mới được phép thay đổi trạng thái lưu trữ nhiệm vụ của nhóm này" });
    }

    // Toggle archive status
    const updatedTask = await Task.findByIdAndUpdate(
      taskId,
      { isArchived: !task.isArchived },
      { new: true }
    )
      .populate("assignedTo", "fullName profilePic")
      .populate("createdBy", "fullName profilePic")
      .populate("parentTask", "title");

    // Create history entry
    const action = updatedTask.isArchived ? "archived" : "unarchived";
    await TaskHistory.createHistoryEntry(
      taskId,
      action,
      userId,
      null,
      null,
      `Task "${task.title}" ${action}`
    );

    res.status(200).json(updatedTask);
  } catch (error) {
    console.error("Error in toggleTaskArchive controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get member rankings for a group based on completed tasks
export async function getMemberRankings(req, res) {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    // Check if group exists and user is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    if (!group.isMember(userId)) {
      return res.status(403).json({ message: "Bạn không phải là thành viên của nhóm này" });
    }

    // Find todolist for this group
    const todoList = await TodoList.findOne({ group: groupId });
    if (!todoList) {
      return res.status(404).json({ message: "Không tìm thấy danh sách công việc cho nhóm này" });
    }

    // Get all completed tasks for this group
    const completedTasks = await Task.find({
      todoList: todoList._id,
      status: "completed",
      isArchived: false
    }).populate("assignedTo", "fullName profilePic");

    // Calculate points for each member
    const memberPoints = {};
    const priorityPoints = {
      low: 1,
      medium: 2,
      high: 3,
      urgent: 4
    };

    // Initialize points for all group members
    group.members.forEach(member => {
      memberPoints[member.user.toString()] = {
        userId: member.user,
        points: 0,
        completedTasks: 0,
        taskBreakdown: {
          low: 0,
          medium: 0,
          high: 0,
          urgent: 0
        }
      };
    });

    // Calculate points from completed tasks
    completedTasks.forEach(task => {
      if (task.assignedTo) {
        const userId = task.assignedTo._id.toString();
        if (memberPoints[userId]) {
          const points = priorityPoints[task.priority] || 0;
          memberPoints[userId].points += points;
          memberPoints[userId].completedTasks += 1;
          memberPoints[userId].taskBreakdown[task.priority] += 1;
        }
      }
    });

    // Get user details for all members
    const userIds = Object.keys(memberPoints);
    const users = await User.find({ _id: { $in: userIds } }).select("fullName profilePic");

    // Create user lookup
    const userLookup = {};
    users.forEach(user => {
      userLookup[user._id.toString()] = user;
    });

    // Format rankings with user details
    const rankings = Object.values(memberPoints)
      .map(member => ({
        ...member,
        user: userLookup[member.userId.toString()] || {
          fullName: "Unknown User",
          profilePic: "/default-avatar.png"
        }
      }))
      .sort((a, b) => b.points - a.points) // Sort by points descending
      .map((member, index) => ({
        ...member,
        rank: index + 1,
        isTopThree: index < 3
      }));

    res.status(200).json({
      rankings,
      totalMembers: rankings.length,
      totalCompletedTasks: completedTasks.length
    });
  } catch (error) {
    console.error("Error in getMemberRankings controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}