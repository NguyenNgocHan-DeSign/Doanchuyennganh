import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  createGroup,
  getGroupByStreamChannelId,
  getUserGroups,
  addGroupMember,
  removeGroupMember,
  updateGroup,
  deleteGroup,
  getGroupMembers,
} from "../controllers/group.controller.js";

const router = express.Router();

// Apply auth middleware to all routes
router.use(protectRoute);

// Get all groups for the authenticated user
router.get("/", getUserGroups);

// Create a new group
router.post("/", createGroup);

// Get group by stream channel ID
router.get("/stream/:streamChannelId", getGroupByStreamChannelId);

// Get group members
router.get("/:groupId/members", getGroupMembers);

// Add member to group
router.post("/:groupId/members", addGroupMember);

// Remove member from group
router.delete("/:groupId/members", removeGroupMember);

// Update group
router.put("/:groupId", updateGroup);

// Delete group
router.delete("/:groupId", deleteGroup);

export default router;
