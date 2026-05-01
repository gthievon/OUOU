import { Request, Response } from 'express';
import { z } from 'zod';
import * as users from '../services/users.service';
import * as interactions from '../services/interactions.service';

const updateSchema = z.object({
  displayName: z.string().min(1).max(64).optional(),
  bio: z.string().max(500).nullable().optional(),
  avatarUrl: z.string().url().max(500).nullable().optional(),
  city: z.string().max(120).nullable().optional(),
  interestedIn: z.enum(['MEN', 'WOMEN', 'EVERYONE']).optional(),
});

const interactSchema = z.object({
  type: z.enum(['LIKE', 'PASS']),
});

export async function getMe(req: Request, res: Response): Promise<void> {
  const profile = await users.getMyProfile(req.userId!);
  res.json(profile);
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const data = updateSchema.parse(req.body);
  const profile = await users.updateProfile(req.userId!, data);
  res.json(profile);
}

export async function getUser(req: Request, res: Response): Promise<void> {
  const id = z.string().min(1).parse(req.params.id);
  const profile = await users.getPublicUser(id, req.userId!);
  res.json(profile);
}

export async function discover(req: Request, res: Response): Promise<void> {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const feed = await users.discover(req.userId!, limit);
  res.json({ items: feed });
}

export async function interact(req: Request, res: Response): Promise<void> {
  const id = z.string().min(1).parse(req.params.id);
  const { type } = interactSchema.parse(req.body);
  const result = await interactions.interact(req.userId!, id, type);
  res.json(result);
}

export async function listMatches(req: Request, res: Response): Promise<void> {
  const matches = await interactions.listMatches(req.userId!);
  res.json({ items: matches });
}
