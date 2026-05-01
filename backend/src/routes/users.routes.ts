import { Router } from 'express';
import * as ctrl from '../controllers/users.controller';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get('/me', asyncHandler(ctrl.getMe));
usersRouter.patch('/me', asyncHandler(ctrl.updateMe));
usersRouter.get('/discover', asyncHandler(ctrl.discover));
usersRouter.get('/matches', asyncHandler(ctrl.listMatches));
usersRouter.post('/:id/interact', asyncHandler(ctrl.interact));
usersRouter.get('/:id', asyncHandler(ctrl.getUser));
