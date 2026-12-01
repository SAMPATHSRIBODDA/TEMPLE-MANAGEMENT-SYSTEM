import { Platform } from 'react-native';

const CURRENT_LAN_IP = '10.202.66.186';

const CANDIDATE_URLS = [
  process.env.EXPO_PUBLIC_API_URL,
  `http://${CURRENT_LAN_IP}:5000/api/v1`,
  'https://api.tirtha.live/api/v1',
  'http://10.0.2.2:5000/api/v1', // Android emulator fallback
].filter(Boolean) as string[];

let activeBaseUrl = CANDIDATE_URLS[0];

export const API_BASE_URL = activeBaseUrl;

export async function apiFetch(path: string, options: RequestInit = {}, token?: string | null) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // First try with the current active base URL
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(`${activeBaseUrl}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res.json();
  } catch (err: any) {
    // If network failed or timed out, attempt fallback candidate URLs
    for (const candidate of CANDIDATE_URLS) {
      if (candidate === activeBaseUrl) continue;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const res = await fetch(`${candidate}${path}`, {
          ...options,
          headers,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        activeBaseUrl = candidate; // Cache successful candidate URL for all future calls
        return res.json();
      } catch {
        // Try next candidate
      }
    }
    throw err;
  }
}
