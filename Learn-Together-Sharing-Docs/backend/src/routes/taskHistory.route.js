import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  getTaskHistory,
  getTaskByShareUrl,
  getGroupTaskHistory,
} from "../controllers/taskHistory.controller.js";

const router = express.Router();

// Apply auth middleware to all routes
router.use(protectRoute);

// Get task history for a specific task
router.get("/task/:taskId", getTaskHistory);

// Get task by share URL
router.get("/share/:shareToken", getTaskByShareUrl);

// Get all task history for a group's todolist
router.get("/group/:groupId", getGroupTaskHistory);

export default router;
