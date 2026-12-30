import { createAsyncThunk } from '@reduxjs/toolkit';
import type { MockControl } from '@/server/mockServer';
import { ApiError, type ApiClient } from './apiClient';
import type { RequestLog } from './requestLog';

/** Зависимости, которые store передаёт во все thunk'и через extraArgument. */
export interface Services {
  api: ApiClient;
  log: RequestLog;
  /** Управление мок-сервером. null, если подключён настоящий API. */
  mock: MockControl | null;
}

/** Ошибка в сериализуемом виде: только такие данные можно хранить в Redux. */
export interface RequestError {
  message: string;
  status: number;
}

export const toRequestError = (error: unknown): RequestError =>
  error instanceof ApiError
    ? { message: error.message, status: error.status }
    : { message: 'Нет связи с сервером. Проверьте подключение и повторите.', status: 0 };

const createTypedThunk = createAsyncThunk.withTypes<{ extra: Services; rejectValue: RequestError; state: unknown }>();

/**
 * createAsyncThunk с общей обработкой ошибок: любая ошибка запроса превращается
 * в RequestError и попадает в payload действия rejected.
 */
export function createApiThunk<Result, Arg = void>(
  type: string,
  request: (api: ApiClient, arg: Arg, signal: AbortSignal) => Promise<Result>,
  condition?: (arg: Arg, state: unknown) => boolean,
) {
  return createTypedThunk<Result, Arg>(
    type,
    async (arg, { extra, signal, rejectWithValue }) => {
      try {
        return await request(extra.api, arg, signal);
      } catch (error) {
        return rejectWithValue(toRequestError(error));
      }
    },
    { condition: (arg, { getState }) => condition?.(arg, getState()) ?? true },
  );
}

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/** Состояние одного запроса. requestId нужен, чтобы принять ответ только на последний запрос. */
export interface AsyncState {
  status: RequestStatus;
  error: RequestError | null;
  requestId: string | null;
}

export const idle: AsyncState = { status: 'idle', error: null, requestId: null };

interface SettledMeta {
  requestId: string;
  aborted?: boolean;
}

export function startRequest(state: AsyncState, requestId: string) {
  state.status = 'loading';
  state.error = null;
  state.requestId = requestId;
}

/** Возвращает false, если пришёл ответ на устаревший запрос. Такой ответ нужно игнорировать. */
export function finishRequest(state: AsyncState, meta: SettledMeta): boolean {
  if (state.requestId !== meta.requestId) return false;
  state.status = 'succeeded';
  state.requestId = null;
  return true;
}

export function failRequest(state: AsyncState, meta: SettledMeta, error: RequestError | undefined) {
  if (state.requestId !== meta.requestId) return;
  state.requestId = null;
  // Отмена не ошибка: пользователь ушёл со страницы, показывать нечего.
  state.status = meta.aborted ? 'idle' : 'failed';
  state.error = meta.aborted ? null : (error ?? { message: 'Неизвестная ошибка', status: 0 });
}
