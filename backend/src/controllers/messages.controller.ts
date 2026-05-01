import { Request, Response } from 'express';
import { z } from 'zod';
import * as svc from '../services/messages.service';

const sendSchema = z.object({
  content: z.string().min(1).max(2000),
});

export async function listConversations(req: Request, res: Response): Promise<void> {
  const items = await svc.listConversations(req.userId!);
  res.json({ items });
}

export async function listMessages(req: Request, res: Response): Promise<void> {
  const conversationId = z.string().min(1).parse(req.params.id);
  const before = typeof req.query.before === 'string' ? req.query.before : undefined;
  const limit = Number(req.query.limit) || 50;
  const items = await svc.listMessages(conversationId, req.userId!, { before, limit });
  res.json({ items });
}

export async function sendMessage(req: Request, res: Response): Promise<void> {
  const conversationId = z.string().min(1).parse(req.params.id);
  const { content } = sendSchema.parse(req.body);
  const result = await svc.sendMessage(conversationId, req.userId!, content);
  res.status(201).json(result.message);
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const conversationId = z.string().min(1).parse(req.params.id);
  const result = await svc.markRead(conversationId, req.userId!);
  res.json(result);
}
