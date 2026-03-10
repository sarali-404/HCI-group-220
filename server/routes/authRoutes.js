import express from 'express';
import { loginUser, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', loginUser);

// GET  /api/auth/me  (protected)
router.get('/me', protect, getMe);

export default router;
