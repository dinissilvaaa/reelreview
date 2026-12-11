import { api } from './client';
import type { AuthResponse, User } from '../types';

/** POST /api/auth/login -> { token, user } */
export async function loginRequest(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
  return data;
}

/** POST /api/auth/register -> { token, user } */
export async function registerRequest(username: string, email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register', { username, email, password });
  return data;
}

/** GET /api/auth/me -> { user } (requires a token) */
export async function fetchCurrentUser(): Promise<User> {
  const { data } = await api.get<{ user: User }>('/auth/me');
  return data.user;
}
