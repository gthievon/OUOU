import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Resolve API base URL.
 * - In dev on a real phone via Expo Go, localhost won't work — Expo exposes the host machine
 *   IP via Constants.expoConfig.hostUri. We use it.
 * - In production, hardcode your prod URL via app.json -> extra.apiUrl or via EAS env.
 */
function resolveApiUrl(): string {
  const explicit =
    (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ??
    (Constants.manifest2 as { extra?: { apiUrl?: string } } | undefined)?.extra?.apiUrl;

  if (explicit && explicit !== 'http://localhost:4000') return explicit;

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants.manifest2 as { extra?: { expoGo?: { debuggerHost?: string } } } | undefined)
      ?.extra?.expoGo?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:4000`;
  }

  if (Platform.OS === 'android') return 'http://10.0.2.2:4000';
  return 'http://localhost:4000';
}

export const API_URL = resolveApiUrl();
export const WS_URL = API_URL;
