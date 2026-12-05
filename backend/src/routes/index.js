import { Router } from 'express';
import { sendSuccess } from '../utils/responseHelper.js';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import subjectRoutes from './subjectRoutes.js';

const router = Router();

// Health check: confirms the API is running.
router.get('/health', (req, res) => {
  return sendSuccess(res, {
    message: 'API is running',
    data: { status: 'ok', timestamp: new Date().toISOString() },
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/subjects', subjectRoutes);

export default router;