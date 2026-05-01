import { prisma } from '../config/db';
import { redis } from '../config/redis';

const CACHE_TTL_SECONDS = 60 * 60; // 1h
const MIN_COMMON_ANSWERS = 3;

interface CompatibilityBreakdown {
  score: number;          // 0..100
  commonAnswers: number;
  matchingAnswers: number;
  perCategory: Record<string, { common: number; matching: number; score: number }>;
}

function cacheKey(userA: string, userB: string): string {
  const [a, b] = [userA, userB].sort();
  return `compat:${a}:${b}`;
}

/**
 * Compute compatibility score between two users.
 * Score = weighted % of identical answers on overlapping questions, normalized to 0..100.
 *
 * Algorithm:
 *  1. Fetch all answers from both users joined with question (weight + category).
 *  2. For each question both have answered, add `weight` to commonWeight, and `weight` to
 *     matchingWeight if same choice.
 *  3. Score = matchingWeight / commonWeight * 100.
 *  4. Cache in Redis (1h TTL). Invalidated whenever a user submits/updates an answer.
 */
export async function computeCompatibility(
  userAId: string,
  userBId: string,
  options: { useCache?: boolean } = {},
): Promise<CompatibilityBreakdown> {
  if (userAId === userBId) {
    return { score: 100, commonAnswers: 0, matchingAnswers: 0, perCategory: {} };
  }

  const useCache = options.useCache ?? true;
  const key = cacheKey(userAId, userBId);

  if (useCache) {
    const cached = await redis.get(key);
    if (cached) {
      try {
        return JSON.parse(cached) as CompatibilityBreakdown;
      } catch {
        /* ignore corrupted cache */
      }
    }
  }

  const rows = await prisma.$queryRaw<
    Array<{
      questionId: string;
      category: string;
      weight: number;
      choiceA: 'A' | 'B';
      choiceB: 'A' | 'B';
    }>
  >`
    SELECT
      a1."questionId" AS "questionId",
      q."category" AS "category",
      q."weight" AS "weight",
      a1."choice" AS "choiceA",
      a2."choice" AS "choiceB"
    FROM "Answer" a1
    INNER JOIN "Answer" a2
      ON a1."questionId" = a2."questionId"
      AND a2."userId" = ${userBId}
    INNER JOIN "Question" q ON q."id" = a1."questionId"
    INNER JOIN "Questionnaire" qs ON qs."id" = q."questionnaireId"
    WHERE a1."userId" = ${userAId}
  `;

  if (rows.length < MIN_COMMON_ANSWERS) {
    const result: CompatibilityBreakdown = {
      score: 0,
      commonAnswers: rows.length,
      matchingAnswers: 0,
      perCategory: {},
    };
    if (useCache) {
      await redis.set(key, JSON.stringify(result), 'EX', CACHE_TTL_SECONDS);
    }
    return result;
  }

  let totalWeight = 0;
  let matchingWeight = 0;
  let matchingCount = 0;
  const perCategory: Record<string, { common: number; matching: number; score: number }> = {};

  for (const r of rows) {
    const w = r.weight ?? 1;
    totalWeight += w;
    const cat = r.category;
    if (!perCategory[cat]) perCategory[cat] = { common: 0, matching: 0, score: 0 };
    perCategory[cat].common += 1;
    if (r.choiceA === r.choiceB) {
      matchingWeight += w;
      matchingCount += 1;
      perCategory[cat].matching += 1;
    }
  }

  for (const cat of Object.keys(perCategory)) {
    const c = perCategory[cat]!;
    c.score = c.common > 0 ? Math.round((c.matching / c.common) * 100) : 0;
  }

  const score = totalWeight > 0 ? Math.round((matchingWeight / totalWeight) * 100) : 0;

  const result: CompatibilityBreakdown = {
    score,
    commonAnswers: rows.length,
    matchingAnswers: matchingCount,
    perCategory,
  };

  if (useCache) {
    await redis.set(key, JSON.stringify(result), 'EX', CACHE_TTL_SECONDS);
  }

  return result;
}

export async function invalidateCompatibilityCache(userId: string): Promise<void> {
  const stream = redis.scanStream({ match: `compat:*${userId}*`, count: 100 });
  const pipeline = redis.pipeline();
  let count = 0;
  for await (const keys of stream) {
    for (const k of keys as string[]) {
      pipeline.del(k);
      count += 1;
    }
  }
  if (count > 0) await pipeline.exec();
}
