import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { 
  createInvitePost, 
  getInvitePosts, 
  deleteInvitePost,
  requestJoinGroup,
  getJoinRequests,
  approveJoinRequest,
  rejectJoinRequest,
  checkContentRealtime
} from "../controllers/invitePost.controller.js";

const router = express.Router();

router.use(protectRoute);

router.post("/", createInvitePost);
router.get("/", getInvitePosts);
router.delete("/:postId", deleteInvitePost);

// Realtime content check
router.post("/check-content", checkContentRealtime);

// Join request routes
router.post("/:postId/request-join", requestJoinGroup);
router.get("/:postId/requests", getJoinRequests);
router.post("/:postId/requests/:requestId/approve", approveJoinRequest);
router.post("/:postId/requests/:requestId/reject", rejectJoinRequest);

export default router;


