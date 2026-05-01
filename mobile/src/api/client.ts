import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_URL } from '../config/env';
import { getItem, setItem, removeItem, KEYS } from '../storage/secure';

let onAuthFailure: (() => void) | null = null;

export function setAuthFailureHandler(fn: () => void): void {
  onAuthFailure = fn;
}

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const token = await getItem(KEYS.ACCESS_TOKEN);
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function tryRefresh(): Promise<string | null> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const refreshToken = await getItem(KEYS.REFRESH_TOKEN);
      if (!refreshToken) return null;
      const resp = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken });
      const { accessToken, refreshToken: newRefresh } = resp.data.tokens;
      await setItem(KEYS.ACCESS_TOKEN, accessToken);
      await setItem(KEYS.REFRESH_TOKEN, newRefresh);
      return accessToken;
    } catch {
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

api.interceptors.response.use(
  (resp) => resp,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { __retried?: boolean };
    const status = error.response?.status;

    if (status === 401 && original && !original.__retried && !original.url?.includes('/auth/')) {
      original.__retried = true;
      const newToken = await tryRefresh();
      if (newToken) {
        original.headers = original.headers ?? {};
        (original.headers as Record<string, string>).Authorization = `Bearer ${newToken}`;
        return api(original);
      }
      await removeItem(KEYS.ACCESS_TOKEN);
      await removeItem(KEYS.REFRESH_TOKEN);
      onAuthFailure?.();
    }

    return Promise.reject(error);
  },
);

export function extractApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: { message?: string } } | undefined;
    return data?.error?.message ?? err.message;
  }
  if (err instanceof Error) return err.message;
  return 'Unknown error';
}
