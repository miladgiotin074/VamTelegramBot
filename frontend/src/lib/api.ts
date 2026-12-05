const listeners = new Set<(pending: number) => void>();
let pending = 0;

function setPending(next: number) {
  pending = next;
  listeners.forEach((listener) => listener(pending));
}

export function subscribePending(listener: (pending: number) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

export function createApi(getAuthorization: () => string | null) {
  return async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const headers = new Headers({ Accept: 'application/json' });
    if (options.body !== undefined) headers.set('Content-Type', 'application/json');
    if (options.auth !== false) {
      const authorization = getAuthorization();
      if (authorization) headers.set('Authorization', authorization);
    }

    const base = import.meta.env.VITE_API_URL ?? '';
    setPending(pending + 1);
    try {
      const response = await fetch(`${base}${path}`, {
        method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
      if (response.status === 204) return undefined as T;
      const payload = await response.json().catch(() => ({})) as {
        error?: { message?: string; fields?: Record<string, string> };
      };
      if (!response.ok) {
        throw new ApiError(
          response.status,
          payload.error?.message ?? 'ارتباط با سرور برقرار نشد.',
          payload.error?.fields,
        );
      }
      return payload as T;
    } finally {
      setPending(pending - 1);
    }
  };
}
