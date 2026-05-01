import { api } from './client';
import { AuthUser } from './types';

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  interestedIn?: 'MEN' | 'WOMEN' | 'EVERYONE';
  city?: string;
}

interface AuthResponse {
  user: AuthUser;
  tokens: { accessToken: string; refreshToken: string };
}

export async function registerApi(payload: RegisterPayload): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register', payload);
  return data;
}

export async function loginApi(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
  return data;
}

export async function logoutApi(refreshToken: string): Promise<void> {
  await api.post('/auth/logout', { refreshToken });
}
