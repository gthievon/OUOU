import { prisma } from '../config/db';
import { hashPassword, comparePassword, sha256, randomId } from '../utils/hash';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt';
import { BadRequestError, ConflictError, UnauthorizedError } from '../utils/errors';
import type { Gender, InterestedIn } from '@prisma/client';

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  birthDate: string;
  gender: Gender;
  interestedIn?: InterestedIn;
  city?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

const REFRESH_TOKEN_TTL_DAYS = 30;

function buildTokens(userId: string) {
  const jti = randomId(16);
  const accessToken = signAccessToken(userId);
  const refreshToken = signRefreshToken(userId, jti);
  return { accessToken, refreshToken, jti };
}

async function persistRefresh(userId: string, jti: string): Promise<void> {
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({
    data: { id: jti, userId, tokenHash: sha256(jti), expiresAt },
  });
}

export async function register(input: RegisterInput): Promise<{ user: { id: string; email: string; displayName: string }; tokens: AuthTokens }> {
  const email = input.email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ConflictError('Email already registered', 'EMAIL_TAKEN');

  const birthDate = new Date(input.birthDate);
  if (isNaN(birthDate.getTime())) throw new BadRequestError('Invalid birth date');
  const age = (Date.now() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  if (age < 18) throw new BadRequestError('You must be at least 18 years old', 'AGE_RESTRICTED');

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      displayName: input.displayName.trim(),
      birthDate,
      gender: input.gender,
      interestedIn: input.interestedIn ?? 'EVERYONE',
      city: input.city?.trim() || null,
    },
    select: { id: true, email: true, displayName: true },
  });

  const { accessToken, refreshToken, jti } = buildTokens(user.id);
  await persistRefresh(user.id, jti);

  return { user, tokens: { accessToken, refreshToken } };
}

export async function login(email: string, password: string): Promise<{ user: { id: string; email: string; displayName: string }; tokens: AuthTokens }> {
  const normalized = email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email: normalized } });
  if (!user) throw new UnauthorizedError('Invalid credentials', 'INVALID_CREDENTIALS');

  const ok = await comparePassword(password, user.passwordHash);
  if (!ok) throw new UnauthorizedError('Invalid credentials', 'INVALID_CREDENTIALS');

  if (!user.isActive) throw new UnauthorizedError('Account disabled', 'ACCOUNT_DISABLED');

  const { accessToken, refreshToken, jti } = buildTokens(user.id);
  await persistRefresh(user.id, jti);
  await prisma.user.update({ where: { id: user.id }, data: { lastSeenAt: new Date() } });

  return {
    user: { id: user.id, email: user.email, displayName: user.displayName },
    tokens: { accessToken, refreshToken },
  };
}

export async function refresh(refreshToken: string): Promise<AuthTokens> {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new UnauthorizedError('Invalid refresh token', 'INVALID_REFRESH');
  }

  const stored = await prisma.refreshToken.findUnique({ where: { id: payload.jti } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token expired or revoked', 'INVALID_REFRESH');
  }
  if (stored.tokenHash !== sha256(payload.jti)) {
    throw new UnauthorizedError('Refresh token mismatch', 'INVALID_REFRESH');
  }

  // rotate
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  const { accessToken, refreshToken: newRefresh, jti } = buildTokens(payload.sub);
  await persistRefresh(payload.sub, jti);

  return { accessToken, refreshToken: newRefresh };
}

export async function logout(refreshToken: string): Promise<void> {
  try {
    const payload = verifyRefreshToken(refreshToken);
    await prisma.refreshToken.updateMany({
      where: { id: payload.jti, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  } catch {
    // silently ignore invalid tokens on logout
  }
}
