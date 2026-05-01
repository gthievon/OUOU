import { Request, Response } from 'express';
import { z } from 'zod';
import * as service from '../services/questionnaires.service';

const submitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        choice: z.enum(['A', 'B']),
      }),
    )
    .min(1)
    .max(200),
});

export async function list(req: Request, res: Response): Promise<void> {
  const items = await service.listQuestionnaires(req.userId!);
  res.json({ items });
}

export async function get(req: Request, res: Response): Promise<void> {
  const idOrSlug = z.string().min(1).parse(req.params.idOrSlug);
  const data = await service.getQuestionnaire(idOrSlug, req.userId!);
  res.json(data);
}

export async function submit(req: Request, res: Response): Promise<void> {
  const { answers } = submitSchema.parse(req.body);
  const result = await service.submitAnswers(req.userId!, answers);
  res.json(result);
}
