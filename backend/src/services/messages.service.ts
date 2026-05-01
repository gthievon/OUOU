import { prisma } from '../config/db';
import { ForbiddenError, NotFoundError } from '../utils/errors';

export async function listConversations(userId: string) {
  const convs = await prisma.conversation.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    orderBy: { lastMessageAt: 'desc' },
    include: {
      userA: { select: { id: true, displayName: true, avatarUrl: true } },
      userB: { select: { id: true, displayName: true, avatarUrl: true } },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          senderId: true,
          content: true,
          createdAt: true,
          readAt: true,
        },
      },
    },
  });

  return convs.map((c) => {
    const other = c.userAId === userId ? c.userB : c.userA;
    const lastMessage = c.messages[0] ?? null;
    return {
      id: c.id,
      matchId: c.matchId,
      otherUser: other,
      lastMessageAt: c.lastMessageAt,
      lastMessage,
    };
  });
}

async function ensureMember(conversationId: string, userId: string) {
  const conv = await prisma.conversation.findUnique({ where: { id: conversationId } });
  if (!conv) throw new NotFoundError('Conversation not found');
  if (conv.userAId !== userId && conv.userBId !== userId) {
    throw new ForbiddenError('Not a member of this conversation');
  }
  return conv;
}

export async function listMessages(
  conversationId: string,
  userId: string,
  options: { before?: string; limit?: number } = {},
) {
  await ensureMember(conversationId, userId);
  const limit = Math.min(100, Math.max(1, options.limit ?? 50));

  const messages = await prisma.message.findMany({
    where: {
      conversationId,
      ...(options.before ? { createdAt: { lt: new Date(options.before) } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return messages.reverse();
}

export async function sendMessage(conversationId: string, senderId: string, content: string) {
  const conv = await ensureMember(conversationId, senderId);
  const trimmed = content.trim();
  if (!trimmed) throw new NotFoundError('Empty message');

  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: { conversationId, senderId, content: trimmed },
    }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    }),
  ]);

  const recipientId = conv.userAId === senderId ? conv.userBId : conv.userAId;
  return { message, recipientId };
}

export async function markRead(conversationId: string, userId: string) {
  await ensureMember(conversationId, userId);
  const result = await prisma.message.updateMany({
    where: {
      conversationId,
      senderId: { not: userId },
      readAt: null,
    },
    data: { readAt: new Date() },
  });
  return { marked: result.count };
}
