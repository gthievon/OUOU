import { Router } from 'express';
import * as ctrl from '../controllers/questionnaires.controller';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

export const questionnairesRouter = Router();

questionnairesRouter.use(requireAuth);

questionnairesRouter.get('/', asyncHandler(ctrl.list));
questionnairesRouter.get('/:idOrSlug', asyncHandler(ctrl.get));
questionnairesRouter.post('/answers', asyncHandler(ctrl.submit));
