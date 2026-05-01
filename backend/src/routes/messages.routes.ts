import { Router } from 'express';
import * as ctrl from '../controllers/messages.controller';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

export const messagesRouter = Router();

messagesRouter.use(requireAuth);

messagesRouter.get('/', asyncHandler(ctrl.listConversations));
messagesRouter.get('/:id/messages', asyncHandler(ctrl.listMessages));
messagesRouter.post('/:id/messages', asyncHandler(ctrl.sendMessage));
messagesRouter.post('/:id/read', asyncHandler(ctrl.markRead));
