import { create } from 'zustand';
import { AuthUser } from '../api/types';
import { setItem, getItem, removeItem, KEYS } from '../storage/secure';
import { loginApi, logoutApi, registerApi, RegisterPayload } from '../api/auth';
import { setAuthFailureHandler } from '../api/client';

interface AuthState {
  user: AuthUser | null;
  hydrated: boolean;
  loading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

async function persist(user: AuthUser, accessToken: string, refreshToken: string) {
  await setItem(KEYS.ACCESS_TOKEN, accessToken);
  await setItem(KEYS.REFRESH_TOKEN, refreshToken);
  await setItem(KEYS.USER, JSON.stringify(user));
}

async function clearPersisted() {
  await removeItem(KEYS.ACCESS_TOKEN);
  await removeItem(KEYS.REFRESH_TOKEN);
  await removeItem(KEYS.USER);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  hydrated: false,
  loading: false,
  error: null,

  hydrate: async () => {
    try {
      const [token, userJson] = await Promise.all([
        getItem(KEYS.ACCESS_TOKEN),
        getItem(KEYS.USER),
      ]);
      if (token && userJson) {
        set({ user: JSON.parse(userJson) as AuthUser });
      }
    } finally {
      set({ hydrated: true });
    }
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { user, tokens } = await loginApi(email, password);
      await persist(user, tokens.accessToken, tokens.refreshToken);
      set({ user, loading: false });
    } catch (e) {
      const msg =
        (e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message ?? (e as Error).message;
      set({ loading: false, error: msg });
      throw e;
    }
  },

  register: async (payload) => {
    set({ loading: true, error: null });
    try {
      const { user, tokens } = await registerApi(payload);
      await persist(user, tokens.accessToken, tokens.refreshToken);
      set({ user, loading: false });
    } catch (e) {
      const msg =
        (e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message ?? (e as Error).message;
      set({ loading: false, error: msg });
      throw e;
    }
  },

  logout: async () => {
    const refresh = await getItem(KEYS.REFRESH_TOKEN);
    if (refresh) {
      try {
        await logoutApi(refresh);
      } catch {
        /* ignore */
      }
    }
    await clearPersisted();
    set({ user: null });
  },

  clearError: () => set({ error: null }),
}));

setAuthFailureHandler(() => {
  void clearPersisted();
  useAuthStore.setState({ user: null });
});
