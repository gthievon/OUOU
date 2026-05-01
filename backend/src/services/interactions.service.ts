import { prisma } from '../config/db';
import { BadRequestError } from '../utils/errors';
import { computeCompatibility } from './compatibility.service';
import type { InteractionType } from '@prisma/client';

interface InteractResult {
  matched: boolean;
  matchId?: string;
  conversationId?: string;
}

/**
 * Records a like/pass and creates a Match + Conversation if both users liked each other.
 */
export async function interact(
  fromUserId: string,
  toUserId: string,
  type: InteractionType,
): Promise<InteractResult> {
  if (fromUserId === toUserId) {
    throw new BadRequestError('Cannot interact with yourself');
  }

  const target = await prisma.user.findUnique({ where: { id: toUserId } });
  if (!target || !target.isActive) {
    throw new BadRequestError('Target user not available', 'USER_UNAVAILABLE');
  }

  await prisma.interaction.upsert({
    where: { fromUserId_toUserId: { fromUserId, toUserId } },
    create: { fromUserId, toUserId, type },
    update: { type, createdAt: new Date() },
  });

  if (type !== 'LIKE') {
    return { matched: false };
  }

  const reciprocal = await prisma.interaction.findUnique({
    where: { fromUserId_toUserId: { fromUserId: toUserId, toUserId: fromUserId } },
  });

  if (!reciprocal || reciprocal.type !== 'LIKE') {
    return { matched: false };
  }

  // Both liked: create match + conversation (idempotent)
  const [userAId, userBId] = [fromUserId, toUserId].sort();
  const compat = await computeCompatibility(userAId, userBId);

  const match = await prisma.match.upsert({
    where: { userAId_userBId: { userAId, userBId } },
    create: {
      userAId,
      userBId,
      compatibility: compat.score,
      status: 'MATCHED',
      matchedAt: new Date(),
      conversation: {
        create: { userAId, userBId },
      },
    },
    update: {
      status: 'MATCHED',
      matchedAt: new Date(),
      compatibility: compat.score,
    },
    include: { conversation: true },
  });

  return {
    matched: true,
    matchId: match.id,
    conversationId: match.conversation?.id,
  };
}

export async function listMatches(userId: string) {
  const matches = await prisma.match.findMany({
    where: {
      status: 'MATCHED',
      OR: [{ userAId: userId }, { userBId: userId }],
    },
    orderBy: { matchedAt: 'desc' },
    include: {
      userA: { select: { id: true, displayName: true, avatarUrl: true } },
      userB: { select: { id: true, displayName: true, avatarUrl: true } },
      conversation: { select: { id: true, lastMessageAt: true } },
    },
  });

  return matches.map((m) => {
    const other = m.userAId === userId ? m.userB : m.userA;
    return {
      matchId: m.id,
      conversationId: m.conversation?.id,
      compatibility: m.compatibility,
      matchedAt: m.matchedAt,
      lastMessageAt: m.conversation?.lastMessageAt,
      user: other,
    };
  });
}
