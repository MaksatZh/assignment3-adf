import { combineReducers, configureStore, createListenerMiddleware, isRejectedWithValue, type UnknownAction } from '@reduxjs/toolkit';
import { authReducer, loggedOut, login, refreshSession, sessionExpired } from '@/features/auth/authSlice';
import { ontologyReducer } from '@/features/ontology/ontologySlice';
import { relationsReducer } from '@/features/relations/relationsSlice';
import { usersReducer } from '@/features/users/usersSlice';
import type { RequestError, Services } from '@/shared/api';
import { tokenStorage } from '@/shared/lib/tokenStorage';

const appReducer = combineReducers({
  auth: authReducer,
  ontology: ontologyReducer,
  relations: relationsReducer,
  users: usersReducer,
});

export type RootState = ReturnType<typeof appReducer>;

/** При выходе данные прошлого пользователя стираются целиком, чтобы их не увидел следующий. */
function rootReducer(state: RootState | undefined, action: UnknownAction): RootState {
  const sessionEnded = loggedOut.match(action) || sessionExpired.match(action);
  return appReducer(sessionEnded ? undefined : state, action);
}

export function createStore(services: Services) {
  const listener = createListenerMiddleware();
  const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefault) => getDefault({ thunk: { extraArgument: services } }).prepend(listener.middleware),
  });

  // Общая реакция на отказ в доступе, чтобы не повторять её в каждой фиче.
  listener.startListening({
    matcher: isRejectedWithValue,
    effect: (action) => {
      const { status } = action.payload as RequestError;
      if (login.rejected.match(action)) return;
      // 401: сессии больше нет. RequireAuth отправит на страницу входа и запомнит адрес.
      if (status === 401) store.dispatch(sessionExpired());
      // 403: возможно, администратор только что сменил роль. Запрашиваем актуальные права.
      if (status === 403) void store.dispatch(refreshSession());
    },
  });
  listener.startListening({ actionCreator: loggedOut, effect: () => tokenStorage.clear() });
  listener.startListening({ actionCreator: sessionExpired, effect: () => tokenStorage.clear() });
  return store;
}

export type AppStore = ReturnType<typeof createStore>;
export type AppDispatch = AppStore['dispatch'];
