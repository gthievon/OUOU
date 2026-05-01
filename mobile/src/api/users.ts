import { api } from './client';
import {
  DiscoveryUser,
  MatchSummary,
  MyProfile,
} from './types';

export async function getMe(): Promise<MyProfile> {
  const { data } = await api.get<MyProfile>('/users/me');
  return data;
}

export async function updateMe(patch: Partial<MyProfile>): Promise<MyProfile> {
  const { data } = await api.patch<MyProfile>('/users/me', patch);
  return data;
}

export async function discover(limit = 20): Promise<DiscoveryUser[]> {
  const { data } = await api.get<{ items: DiscoveryUser[] }>('/users/discover', {
    params: { limit },
  });
  return data.items;
}

export async function interactWith(
  userId: string,
  type: 'LIKE' | 'PASS',
): Promise<{ matched: boolean; matchId?: string; conversationId?: string }> {
  const { data } = await api.post(`/users/${userId}/interact`, { type });
  return data;
}

export async function listMatches(): Promise<MatchSummary[]> {
  const { data } = await api.get<{ items: MatchSummary[] }>('/users/matches');
  return data.items;
}

export async function getUser(userId: string): Promise<DiscoveryUser> {
  const { data } = await api.get<DiscoveryUser>(`/users/${userId}`);
  return data;
}
