import type { User, UserRole } from '@/types/library';
import { apiFetch } from '@/lib/apiClient';

const SESSION_USER_KEY = 'pustakaflow_session_user';
const SESSION_USER_ID_KEY = 'pustakaflow_session_user_id';

function mapUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role) as UserRole,
    memberCode: String(row.member_code),
    createdAt: row.created_at ? String(row.created_at) : undefined,
    isActive: row.is_active !== false,
  };
}

export const authService = {
  async getCurrentUser(): Promise<User | null> {
    const raw = sessionStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      sessionStorage.removeItem(SESSION_USER_KEY);
      sessionStorage.removeItem(SESSION_USER_ID_KEY);
      return null;
    }
  },

  async login(email: string, password: string): Promise<User> {
    const data = await apiFetch<Record<string, unknown>>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const found = mapUser(data);
    if (typeof data.token === 'string' && data.token) {
      sessionStorage.setItem('pustakaflow_auth_token', data.token);
    }
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(found));
    sessionStorage.setItem(SESSION_USER_ID_KEY, found.id);
    return found;
  },

  async register(input: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
  }): Promise<User> {
    const data = await apiFetch<Record<string, unknown>>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: input.name,
        email: input.email,
        password: input.password,
      }),
    });
    const created = mapUser(data);
    if (typeof data.token === 'string' && data.token) {
      sessionStorage.setItem('pustakaflow_auth_token', data.token);
    }
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(created));
    sessionStorage.setItem(SESSION_USER_ID_KEY, created.id);
    return created;
  },

  async switchPreviewRole(role: UserRole): Promise<User> {
    const email = role === 'ADMIN' ? 'admin@pustakaflow.id' : 'anggota@pustakaflow.id';
    const password = role === 'ADMIN' ? 'Admin123!' : 'Anggota123!';
    return this.login(email, password);
  },

  async logout(): Promise<void> {
    sessionStorage.removeItem('pustakaflow_auth_token');
    sessionStorage.removeItem(SESSION_USER_KEY);
    sessionStorage.removeItem(SESSION_USER_ID_KEY);
  },

  async listUsers(): Promise<User[]> {
    const data = await apiFetch<Record<string, unknown>[]>('/api/users');
    return Array.isArray(data) ? data.map(mapUser) : [];
  },

  async getAllUsers(): Promise<User[]> {
    return this.listUsers();
  },

  async updateUser(
    userId: string,
    patch: Partial<{
      name: string;
      email: string;
      memberCode: string;
      role: UserRole;
      isActive: boolean;
      password: string;
      newPassword: string;
    }>,
    _actor?: User
  ): Promise<User[]> {
    await apiFetch(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: patch.name ?? null,
        email: patch.email ?? null,
        role: patch.role ?? null,
        is_active: patch.isActive ?? null,
        password: patch.newPassword ?? patch.password ?? null,
      }),
    });
    return this.listUsers();
  },

  async toggleUserRole(_userId: string, _actor?: User): Promise<User[]> {
    return this.listUsers();
  },

  async toggleUserActive(_userId: string, _actor?: User): Promise<User[]> {
    return this.listUsers();
  },

  async deleteUser(userId: string): Promise<User[]> {
    await apiFetch(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });
    return this.listUsers();
  },
};
