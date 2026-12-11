import { getPublicEnv } from './env';

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly errors?: Array<{ field: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { NEXT_PUBLIC_API_URL } = getPublicEnv();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${NEXT_PUBLIC_API_URL}${normalizedPath}`;

  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);

  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (!isFormData && init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const csrfToken = readCookie('gather_csrf');
    if (csrfToken) {
      headers.set('x-csrf-token', csrfToken);
    }
  }

  const response = await fetch(url, {
    ...init,
    method,
    headers,
    credentials: 'include',
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const errBody = (data ?? {}) as {
      message?: string;
      errors?: Array<{ field: string; message: string }>;
    };
    throw new ApiError(
      response.status,
      errBody.message ?? `Request failed with status ${response.status}`,
      errBody.errors,
    );
  }

  return data as T;
}
