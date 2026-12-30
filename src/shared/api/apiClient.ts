import type { RequestLog } from './requestLog';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface ApiRequest {
  method: HttpMethod;
  path: string;
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
}

export type Transport = (request: ApiRequest) => Promise<unknown>;

/** Клиент, от которого зависят thunk'и. Чем он выполняет запрос, моком или fetch, им неизвестно. */
export interface ApiClient {
  get<T>(path: string, signal?: AbortSignal): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  patch<T>(path: string, body: unknown): Promise<T>;
  delete<T>(path: string): Promise<T>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function createApiClient(transport: Transport, getToken: () => string | null, log?: RequestLog): ApiClient {
  async function request<T>(req: ApiRequest): Promise<T> {
    // Если запрос отменили сразу после создания (например, двойной эффект StrictMode), он не уходит в сеть.
    await Promise.resolve();
    req.signal?.throwIfAborted();

    const token = getToken();
    const finish = log?.start(req.method, req.path);
    try {
      const data = await transport({ ...req, token });
      finish?.('ok', 200);
      return data as T;
    } catch (error) {
      if (req.signal?.aborted) finish?.('aborted');
      else finish?.('error', error instanceof ApiError ? error.status : 0);
      // Опоздавший ответ 401 на запрос прошлой сессии не должен завершать новую.
      if (error instanceof ApiError && error.status === 401 && token !== getToken()) throw new ApiError(error.message, 0);
      throw error;
    }
  }
  return {
    get: (path, signal) => request({ method: 'GET', path, signal }),
    post: (path, body) => request({ method: 'POST', path, body }),
    patch: (path, body) => request({ method: 'PATCH', path, body }),
    delete: (path) => request({ method: 'DELETE', path }),
  };
}

/** Транспорт для настоящего REST API с теми же маршрутами. Включается переменной VITE_API_URL. */
export function createFetchTransport(baseUrl: string): Transport {
  return async ({ method, path, body, token, signal }) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      throw new ApiError((data as { message?: string } | null)?.message ?? response.statusText, response.status);
    }
    return data;
  };
}
