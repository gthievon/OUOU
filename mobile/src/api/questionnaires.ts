import { api } from './client';
import { Choice, QuestionnaireDetail, QuestionnaireSummary } from './types';

export async function listQuestionnaires(): Promise<QuestionnaireSummary[]> {
  const { data } = await api.get<{ items: QuestionnaireSummary[] }>('/questionnaires');
  return data.items;
}

export async function getQuestionnaire(idOrSlug: string): Promise<QuestionnaireDetail> {
  const { data } = await api.get<QuestionnaireDetail>(`/questionnaires/${idOrSlug}`);
  return data;
}

export async function submitAnswers(
  answers: Array<{ questionId: string; choice: Choice }>,
): Promise<{ saved: number }> {
  const { data } = await api.post<{ saved: number }>('/questionnaires/answers', { answers });
  return data;
}
