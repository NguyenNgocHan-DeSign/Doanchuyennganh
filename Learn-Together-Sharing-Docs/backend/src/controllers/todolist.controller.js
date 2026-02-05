import TodoList from "../models/TodoList.js";
import Task from "../models/Task.js";
import Group from "../models/Group.js";

// Create a todolist for a group
export async function createTodoList(req, res) {
  try {
    const { groupId } = req.params;
    const { title, description } = req.body;
    const userId = req.user.id;

    // Check if group exists and user is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    if (!group.isMember(userId)) {
      return res.status(403).json({ message: "You are not a member of this group" });
    }

    // Only group owner (trưởng nhóm) can create todolist
    if (!group.isOwner(userId)) {
      return res.status(403).json({ message: "Chỉ trưởng nhóm mới được tạo danh sách nhiệm vụ" });
    }

    // Check if todolist already exists for this group
    const existingTodoList = await TodoList.findOne({ group: groupId });
    if (existingTodoList) {
      return res.status(400).json({ message: "TodoList already exists for this group" });
    }

    // Create new todolist
    const todoList = await TodoList.create({
      group: groupId,
      createdBy: userId,
      title: title || "Group Tasks",
      description: description || "",
    });

    // Populate the created todolist
    const populatedTodoList = await TodoList.findById(todoList._id)
      .populate("group", "name description")
      .populate("createdBy", "fullName profilePic");

    res.status(201).json(populatedTodoList);
  } catch (error) {
    console.error("Error in createTodoList controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get todolist for a group
export async function getTodoList(req, res) {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    // Check if group exists and user is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    if (!group.isMember(userId)) {
      return res.status(403).json({ message: "You are not a member of this group" });
    }

    // Find todolist for this group
    const todoList = await TodoList.findOne({ group: groupId })
      .populate("group", "name description")
      .populate("createdBy", "fullName profilePic");

    if (!todoList) {
      return res.status(404).json({ message: "TodoList not found for this group" });
    }

    // Get all tasks for this todolist
    const tasks = await Task.find({ 
      todoList: todoList._id, 
      isArchived: false 
    })
      .populate("assignedTo", "fullName profilePic")
      .populate("createdBy", "fullName profilePic")
      .populate("parentTask", "title")
      .sort({ createdAt: -1 });

    res.status(200).json({
      todoList,
      tasks,
    });
  } catch (error) {
    console.error("Error in getTodoList controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Update todolist
export async function updateTodoList(req, res) {
  try {
    const { groupId } = req.params;
    const { title, description } = req.body;
    const userId = req.user.id;

    // Check if group exists and user is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    if (!group.isMember(userId)) {
      return res.status(403).json({ message: "You are not a member of this group" });
    }

    // Find todolist for this group
    const todoList = await TodoList.findOne({ group: groupId });
    if (!todoList) {
      return res.status(404).json({ message: "TodoList not found for this group" });
    }

    // Only group owner (trưởng nhóm) can delete todolist
    if (!group.isOwner(userId)) {
      return res.status(403).json({ message: "Chỉ trưởng nhóm mới được xóa danh sách nhiệm vụ" });
    }

    // Only group owner (trưởng nhóm) can update todolist
    if (!group.isOwner(userId)) {
      return res.status(403).json({ message: "Chỉ trưởng nhóm mới được sửa danh sách nhiệm vụ" });
    }

    // Update todolist
    const updatedTodoList = await TodoList.findByIdAndUpdate(
      todoList._id,
      {
        title: title || todoList.title,
        description: description !== undefined ? description : todoList.description,
      },
      { new: true, runValidators: true }
    )
      .populate("group", "name description")
      .populate("createdBy", "fullName profilePic");

    res.status(200).json(updatedTodoList);
  } catch (error) {
    console.error("Error in updateTodoList controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Delete todolist
export async function deleteTodoList(req, res) {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    // Check if group exists and user is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    if (!group.isMember(userId)) {
      return res.status(403).json({ message: "You are not a member of this group" });
    }

    // Find todolist for this group
    const todoList = await TodoList.findOne({ group: groupId });
    if (!todoList) {
      return res.status(404).json({ message: "TodoList not found for this group" });
    }

    // Delete all tasks associated with this todolist
    await Task.deleteMany({ todoList: todoList._id });

    // Delete the todolist
    await TodoList.findByIdAndDelete(todoList._id);

    res.status(200).json({ message: "TodoList and all associated tasks deleted successfully" });
  } catch (error) {
    console.error("Error in deleteTodoList controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get all todolists for a user (groups they're member of)
export async function getUserTodoLists(req, res) {
  try {
    const userId = req.user.id;

    // Find all groups where user is a member
    const groups = await Group.find({
      $or: [
        { owner: userId },
        { "members.user": userId }
      ]
    });

    const groupIds = groups.map(group => group._id);

    // Find all todolists for these groups
    const todoLists = await TodoList.find({ group: { $in: groupIds } })
      .populate("group", "name description")
      .populate("createdBy", "fullName profilePic");

    res.status(200).json(todoLists);
  } catch (error) {
    console.error("Error in getUserTodoLists controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}
