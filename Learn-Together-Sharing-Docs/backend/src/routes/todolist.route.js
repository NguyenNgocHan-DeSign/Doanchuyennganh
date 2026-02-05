import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  createTodoList,
  getTodoList,
  updateTodoList,
  deleteTodoList,
  getUserTodoLists,
} from "../controllers/todolist.controller.js";

const router = express.Router();

// Apply auth middleware to all routes
router.use(protectRoute);

// Get all todolists for the authenticated user
router.get("/", getUserTodoLists);

// Create todolist for a group
router.post("/group/:groupId", createTodoList);

// Get todolist for a specific group
router.get("/group/:groupId", getTodoList);

// Update todolist for a specific group
router.put("/group/:groupId", updateTodoList);

// Delete todolist for a specific group
router.delete("/group/:groupId", deleteTodoList);

export default router;
