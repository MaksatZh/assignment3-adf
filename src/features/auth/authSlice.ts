import { createAction, createSlice } from '@reduxjs/toolkit';
import {
  createApiThunk, failRequest, finishRequest, idle, startRequest,
  type AsyncState, type AuthResponse, type LoginCredentials, type User,
} from '@/shared/api';
import { tokenStorage } from '@/shared/lib/tokenStorage';

export interface AuthState {
  user: User | null;
  /** Проверка сохранённого токена. Пока она не закончена, решать о доступе рано. */
  session: AsyncState;
  login: AsyncState;
  /** Почему закончилась сессия. От этого зависит, возвращать ли пользователя на прежний адрес. */
  endedBy: 'logout' | 'expired' | null;
}

const initialState: AuthState = { user: null, session: idle, login: idle, endedBy: null };

export const loggedOut = createAction('auth/loggedOut');
export const sessionExpired = createAction('auth/sessionExpired');

export const login = createApiThunk('auth/login', async (api, credentials: LoginCredentials) => {
  const { token, user } = await api.post<AuthResponse>('/auth/login', credentials);
  tokenStorage.set(token);
  return user;
});

/** Узнаёт у сервера, кто вошёл и какая у него роль сейчас. */
export const refreshSession = createApiThunk(
  'auth/refresh',
  async (api) => (tokenStorage.get() ? api.get<User>('/auth/me') : null),
  (_: void, state) => (state as { auth: AuthState }).auth.session.status !== 'loading',
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    const ended = (endedBy: AuthState['endedBy']) => (): AuthState => ({
      ...initialState,
      session: { ...idle, status: 'succeeded' },
      endedBy,
    });
    builder
      .addCase(loggedOut, ended('logout'))
      .addCase(sessionExpired, ended('expired'))
      .addCase(login.pending, (state, { meta }) => startRequest(state.login, meta.requestId))
      .addCase(login.fulfilled, (state, { meta, payload }) => {
        if (!finishRequest(state.login, meta)) return;
        state.user = payload;
        state.session = { ...idle, status: 'succeeded' };
        state.endedBy = null;
      })
      .addCase(login.rejected, (state, { meta, payload }) => failRequest(state.login, meta, payload))
      .addCase(refreshSession.pending, (state, { meta }) => startRequest(state.session, meta.requestId))
      .addCase(refreshSession.fulfilled, (state, { meta, payload }) => {
        if (finishRequest(state.session, meta)) state.user = payload;
      })
      .addCase(refreshSession.rejected, (state, { meta, payload }) => failRequest(state.session, meta, payload));
  },
});

export const authReducer = authSlice.reducer;
