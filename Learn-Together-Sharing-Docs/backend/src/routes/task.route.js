import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  createTask,
  getTasks,
  getTask,
  updateTask,
  deleteTask,
  toggleTaskArchive,
  getMemberRankings,
} from "../controllers/task.controller.js";

const router = express.Router();

// Apply auth middleware to all routes
router.use(protectRoute);

// Create task for a group's todolist
router.post("/group/:groupId", createTask);

// Get all tasks for a group's todolist
router.get("/group/:groupId", getTasks);

// Get a specific task
router.get("/:taskId", getTask);

// Update a task
router.put("/:taskId", updateTask);

// Delete a task
router.delete("/:taskId", deleteTask);

// Archive/Unarchive a task
router.patch("/:taskId/archive", toggleTaskArchive);

// Get member rankings for a group
router.get("/group/:groupId/rankings", getMemberRankings);

export default router;
