import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getStreamToken, checkMessageContent } from "../controllers/chat.controller.js";

const router = express.Router();

router.get("/token", protectRoute, getStreamToken);
// Không cần auth cho check-message vì chỉ là kiểm tra nội dung
router.post("/check-message", checkMessageContent);

export default router;
