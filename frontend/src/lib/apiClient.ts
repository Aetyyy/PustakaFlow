import { formatFriendlyError } from '@/lib/errorMessages';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.trim() || 'http://localhost:4000';

const inFlight = new Map<string, Promise<unknown>>();
const cache = new Map<string, { data: unknown; ts: number }>();
const GET_CACHE_TTL_MS = 10_000;

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const isGet = method === 'GET';
  const url = `${API_BASE}${path}`;

  if (isGet) {
    const cached = cache.get(url);
    if (cached && Date.now() - cached.ts < GET_CACHE_TTL_MS) {
      return cached.data as T;
    }
    const existing = inFlight.get(url);
    if (existing) {
      return existing as Promise<T>;
    }
  } else {
    cache.clear();
  }

  const token =
    typeof window !== 'undefined' ? window.sessionStorage.getItem('pustakaflow_auth_token') : null;

  const req = fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  }).then(async (res) => {
    if (!res.ok) {
      if (res.status === 401 && typeof window !== 'undefined' && !path.startsWith('/api/auth/login')) {
        window.sessionStorage.removeItem('pustakaflow_auth_token');
      }
      const text = await res.text().catch(() => '');
      throw new Error(formatFriendlyError(text, res.status));
    }
    if (res.status === 204) {
      return undefined as T;
    }
    const text = await res.text();
    const data = text ? JSON.parse(text) : (undefined as T);
    if (isGet) {
      cache.set(url, { data, ts: Date.now() });
    }
    return data as T;
  });

  if (isGet) {
    inFlight.set(url, req);
    req.finally(() => inFlight.delete(url));
  }

  return req as Promise<T>;
}

export function getApiBase(): string {
  return API_BASE;
}

export function clearApiCache(): void {
  cache.clear();
  inFlight.clear();
}

export async function getFinePerDay(): Promise<number> {
  const res = await apiFetch<{ fine_per_day: number }>('/api/settings/fine');
  return res.fine_per_day;
}

export async function updateFinePerDay(finePerDay: number): Promise<number> {
  const res = await apiFetch<{ fine_per_day: number }>('/api/settings/fine', {
    method: 'PATCH',
    body: JSON.stringify({ fine_per_day: Math.max(0, Math.round(finePerDay)) }),
  });
  return res.fine_per_day;
}

export async function fetchBooksPage<T>(params: {
  q?: string;
  category?: string;
  limit: number;
  offset: number;
}): Promise<T[]> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.category && params.category !== 'ALL') qs.set('category', params.category);
  qs.set('limit', String(params.limit));
  qs.set('offset', String(params.offset));
  return apiFetch<T[]>(`/api/books?${qs.toString()}`);
}
