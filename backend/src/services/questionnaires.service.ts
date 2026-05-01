import { prisma } from '../config/db';
import { NotFoundError } from '../utils/errors';
import { invalidateCompatibilityCache } from './compatibility.service';
import type { Choice } from '@prisma/client';

export async function listQuestionnaires(userId: string) {
  const items = await prisma.questionnaire.findMany({
    where: { isPublished: true },
    orderBy: [{ category: 'asc' }, { order: 'asc' }],
    include: {
      _count: { select: { questions: true } },
    },
  });

  // Compute progress per questionnaire for the user
  const userAnswers = await prisma.answer.findMany({
    where: { userId },
    select: { question: { select: { questionnaireId: true } } },
  });
  const answeredByQuestionnaire = new Map<string, number>();
  for (const a of userAnswers) {
    const qid = a.question.questionnaireId;
    answeredByQuestionnaire.set(qid, (answeredByQuestionnaire.get(qid) ?? 0) + 1);
  }

  return items.map((q) => ({
    id: q.id,
    slug: q.slug,
    title: q.title,
    category: q.category,
    description: q.description,
    emoji: q.emoji,
    questionsCount: q._count.questions,
    answeredCount: answeredByQuestionnaire.get(q.id) ?? 0,
  }));
}

export async function getQuestionnaire(idOrSlug: string, userId: string) {
  const q = await prisma.questionnaire.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }], isPublished: true },
    include: {
      questions: { orderBy: { order: 'asc' } },
    },
  });
  if (!q) throw new NotFoundError('Questionnaire not found');

  const userAnswers = await prisma.answer.findMany({
    where: { userId, question: { questionnaireId: q.id } },
    select: { questionId: true, choice: true },
  });
  const answersMap = new Map<string, Choice>();
  userAnswers.forEach((a) => answersMap.set(a.questionId, a.choice));

  return {
    id: q.id,
    slug: q.slug,
    title: q.title,
    category: q.category,
    description: q.description,
    emoji: q.emoji,
    questions: q.questions.map((qu) => ({
      id: qu.id,
      order: qu.order,
      prompt: qu.prompt,
      optionA: { text: qu.optionAText, emoji: qu.optionAEmoji, image: qu.optionAImage },
      optionB: { text: qu.optionBText, emoji: qu.optionBEmoji, image: qu.optionBImage },
      myChoice: answersMap.get(qu.id) ?? null,
    })),
  };
}

export interface AnswerInput {
  questionId: string;
  choice: Choice;
}

export async function submitAnswers(userId: string, answers: AnswerInput[]) {
  if (answers.length === 0) return { saved: 0 };

  const questionIds = answers.map((a) => a.questionId);
  const existingQuestions = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: { id: true },
  });
  const validIds = new Set(existingQuestions.map((q) => q.id));

  const ops = answers
    .filter((a) => validIds.has(a.questionId))
    .map((a) =>
      prisma.answer.upsert({
        where: { userId_questionId: { userId, questionId: a.questionId } },
        create: { userId, questionId: a.questionId, choice: a.choice },
        update: { choice: a.choice },
      }),
    );

  const result = await prisma.$transaction(ops);

  await invalidateCompatibilityCache(userId);

  return { saved: result.length };
}
