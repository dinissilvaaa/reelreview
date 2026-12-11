import { api } from './client';
import type { AdminUser, User, UserRole } from '../types';

/** GET /api/users (admin) */
export async function fetchUsers(): Promise<AdminUser[]> {
  const { data } = await api.get<{ users: AdminUser[] }>('/users');
  return data.users;
}

/** PATCH /api/users/:id/role (admin) */
export async function updateUserRole(userId: string, role: UserRole): Promise<User> {
  const { data } = await api.patch<{ user: User }>(`/users/${userId}/role`, { role });
  return data.user;
}

/** DELETE /api/users/:id (admin) */
export async function deleteUser(userId: string): Promise<void> {
  await api.delete(`/users/${userId}`);
}
