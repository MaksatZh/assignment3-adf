import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/App';
import { routerFuture, routes } from '@/app/router';
import { createStore } from '@/app/store';
import { login } from '@/features/auth/authSlice';
import { createMockServer, type MockConfig } from '@/server/mockServer';
import type { Role } from '@/shared/access/permissions';
import { createApiClient, RequestLog, type ApiRequest, type Transport } from '@/shared/api';
import { tokenStorage } from '@/shared/lib/tokenStorage';

/** Приложение с собственным сервером в памяти. Каждый тест получает новую базу. */
export function createTestApp(config: Partial<MockConfig> = {}) {
  const server = createMockServer({ latencyMs: 0, ...config });
  const log = new RequestLog();
  const services = { api: createApiClient(server.transport, tokenStorage.get, log), log, mock: server.control };
  return { services, server, log, store: createStore(services) };
}

export type TestApp = ReturnType<typeof createTestApp>;

export const loginAs = (app: TestApp, role: Role) => app.store.dispatch(login({ email: `${role}@abai.demo`, password: 'demo' }));

export function renderApp(app: TestApp, url: string) {
  const router = createMemoryRouter(routes, { initialEntries: [url], future: routerFuture });
  render(
    <AppProviders services={app.services} store={app.store}>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
    </AppProviders>,
  );
  return router;
}

/** Транспорт, в котором тест сам решает, когда и в каком порядке придут ответы. AbortSignal он не учитывает. */
export function createManualTransport() {
  const requests: Array<{ request: ApiRequest; resolve: (data: unknown) => void; reject: (error: unknown) => void }> = [];
  const transport: Transport = (request) =>
    new Promise((resolve, reject) => {
      requests.push({ request, resolve, reject });
    });
  return { requests, transport };
}
