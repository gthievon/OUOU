import { Router } from 'express';
import * as ctrl from '../controllers/auth.controller';
import { asyncHandler } from '../utils/asyncHandler';
import { authLimiter } from '../middleware/rateLimiter';

export const authRouter = Router();

authRouter.post('/register', authLimiter, asyncHandler(ctrl.register));
authRouter.post('/login', authLimiter, asyncHandler(ctrl.login));
authRouter.post('/refresh', asyncHandler(ctrl.refresh));
authRouter.post('/logout', asyncHandler(ctrl.logout));
