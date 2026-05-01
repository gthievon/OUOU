import { prisma } from '../config/db';
import { NotFoundError } from '../utils/errors';
import { computeCompatibility } from './compatibility.service';
import type { Gender, InterestedIn } from '@prisma/client';

export type PublicUser = {
  id: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  city: string | null;
  age: number;
  gender: Gender;
};

function toAge(birthDate: Date): number {
  const ms = Date.now() - birthDate.getTime();
  return Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000));
}

export async function getMyProfile(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u) throw new NotFoundError('User not found');
  const answersCount = await prisma.answer.count({ where: { userId } });
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    birthDate: u.birthDate,
    age: toAge(u.birthDate),
    gender: u.gender,
    interestedIn: u.interestedIn,
    bio: u.bio,
    avatarUrl: u.avatarUrl,
    city: u.city,
    answersCount,
    createdAt: u.createdAt,
  };
}

export async function updateProfile(
  userId: string,
  patch: {
    displayName?: string;
    bio?: string | null;
    avatarUrl?: string | null;
    city?: string | null;
    interestedIn?: InterestedIn;
  },
) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: patch,
  });
  return getMyProfile(updated.id);
}

export async function getPublicUser(userId: string, viewerId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u || !u.isActive) throw new NotFoundError('User not found');
  const compat = await computeCompatibility(viewerId, userId);
  return {
    id: u.id,
    displayName: u.displayName,
    age: toAge(u.birthDate),
    gender: u.gender,
    bio: u.bio,
    avatarUrl: u.avatarUrl,
    city: u.city,
    compatibility: compat,
  };
}

/**
 * Discovery feed: candidates the viewer has not interacted with yet,
 * filtered by gender preferences, ranked by compatibility (descending).
 *
 * For massive scale, this should be moved to a vector DB or precomputed feed.
 * Here we score the top N candidates inline (works fine for thousands).
 */
export async function discover(viewerId: string, limit = 20) {
  const viewer = await prisma.user.findUnique({ where: { id: viewerId } });
  if (!viewer) throw new NotFoundError('User not found');

  const interactedIds = await prisma.interaction.findMany({
    where: { fromUserId: viewerId },
    select: { toUserId: true },
  });
  const excludeIds = new Set<string>([viewerId, ...interactedIds.map((i) => i.toUserId)]);

  const genderFilter: Gender[] | undefined =
    viewer.interestedIn === 'MEN' ? ['MALE']
    : viewer.interestedIn === 'WOMEN' ? ['FEMALE']
    : undefined;

  const reverseGenderFilter: InterestedIn[] =
    viewer.gender === 'MALE' ? ['MEN', 'EVERYONE']
    : viewer.gender === 'FEMALE' ? ['WOMEN', 'EVERYONE']
    : ['EVERYONE', 'MEN', 'WOMEN'];

  const candidates = await prisma.user.findMany({
    where: {
      id: { notIn: Array.from(excludeIds) },
      isActive: true,
      ...(genderFilter ? { gender: { in: genderFilter } } : {}),
      interestedIn: { in: reverseGenderFilter },
    },
    take: 200,
    orderBy: { lastSeenAt: 'desc' },
    select: {
      id: true,
      displayName: true,
      birthDate: true,
      gender: true,
      bio: true,
      avatarUrl: true,
      city: true,
    },
  });

  const scored = await Promise.all(
    candidates.map(async (c) => {
      const compat = await computeCompatibility(viewerId, c.id);
      return {
        id: c.id,
        displayName: c.displayName,
        age: toAge(c.birthDate),
        gender: c.gender,
        bio: c.bio,
        avatarUrl: c.avatarUrl,
        city: c.city,
        compatibility: compat,
      };
    }),
  );

  scored.sort((a, b) => b.compatibility.score - a.compatibility.score);
  return scored.slice(0, limit);
}
