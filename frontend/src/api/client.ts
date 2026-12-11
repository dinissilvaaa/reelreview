import axios from 'axios';

const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
export const TOKEN_STORAGE_KEY = 'reelreview_token';
export const UNAUTHORIZED_EVENT = 'reelreview:unauthorized';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}
export function storeToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}
export function clearToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Runs AFTER every response: detect expired/invalid sessions
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const sentToken = axios.isAxiosError(error) && Boolean(error.config?.headers?.Authorization);
    if (axios.isAxiosError(error) && error.response?.status === 401 && sentToken) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

/**
 * Turns any error (Axios, network, JS) into a short message for the UI.
 */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: string[] } | undefined;
    if (data?.errors?.length) return data.errors.join(' • ');
    if (data?.message) return data.message;
    if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    if (!error.response) return 'Cannot reach the server. Is the backend running?';
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

/**
 * Builds a full URL for files served by the backend ("/uploads/x.jpg").
 * External URLs (https://...) and blob: previews are returned unchanged.
 */
export function resolveAssetUrl(path: string | undefined | null): string {
  if (!path) return '';
  return path.startsWith('/') ? `${API_ORIGIN}${path}` : path;
}
