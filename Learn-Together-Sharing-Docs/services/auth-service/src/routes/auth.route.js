import express from 'express';
import { signup, login, logout, verifyToken, getAuthUser } from '../controllers/auth.controller.js';

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.post('/logout', logout);
router.post('/verify-token', verifyToken);
router.get('/me', getAuthUser);

export default router;
