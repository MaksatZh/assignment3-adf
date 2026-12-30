import { useState, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import type { Services } from '@/shared/api';
import { routerFuture, routes } from './router';
import { createServices, ServicesContext } from './services';
import { createStore, type AppStore } from './store';

export function AppProviders({ services, store, children }: { services: Services; store: AppStore; children: ReactNode }) {
  return (
    <ServicesContext.Provider value={services}>
      <Provider store={store}>{children}</Provider>
    </ServicesContext.Provider>
  );
}

export function App() {
  const [{ services, store, router }] = useState(() => {
    const services = createServices();
    return { services, store: createStore(services), router: createBrowserRouter(routes, { future: routerFuture }) };
  });
  return (
    <AppProviders services={services} store={store}>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
    </AppProviders>
  );
}
