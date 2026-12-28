import type { ActivityCategory, ActivityLog, UserRole } from '@/types/library';
import { apiFetch } from '@/lib/apiClient';

function mapLog(row: Record<string, unknown>): ActivityLog {
  return {
    id: String(row.id),
    timestamp: String(row.timestamp),
    actorName: String(row.actor_name),
    actorEmail: String(row.actor_email),
    actorRole: String(row.actor_role) as UserRole | 'SYSTEM',
    category: String(row.category) as ActivityCategory,
    action: String(row.action),
    target: String(row.target),
    details: String(row.details),
  };
}

export const activityLogService = {
  async getLogs(): Promise<ActivityLog[]> {
    if (typeof window === 'undefined') return [];
    const token = window.sessionStorage.getItem('pustakaflow_auth_token');
    const rawUser = window.sessionStorage.getItem('pustakaflow_session_user');
    if (!token || !rawUser) return [];
    try {
      const parsed = JSON.parse(rawUser) as { role?: string };
      if (parsed.role !== 'ADMIN') return [];
      const data = await apiFetch<Record<string, unknown>[]>('/api/activity-logs');
      return Array.isArray(data) ? data.map(mapLog) : [];
    } catch {
      return [];
    }
  },

  async appendLog(_input: {
    actorName: string;
    actorEmail: string;
    actorRole: UserRole | 'SYSTEM';
    category: ActivityCategory;
    action: string;
    target: string;
    details: string;
  }): Promise<ActivityLog[]> {
    return this.getLogs();
  },
};
