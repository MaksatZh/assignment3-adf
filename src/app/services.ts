import { createContext, useContext } from 'react';
import { createMockServer } from '@/server/mockServer';
import { createApiClient, createFetchTransport, RequestLog, type Services } from '@/shared/api';
import { tokenStorage } from '@/shared/lib/tokenStorage';

/** Единственное место, где выбирается сервер: настоящий REST API или мок в браузере. */
export function createServices(apiUrl: string | undefined = import.meta.env.VITE_API_URL): Services {
  const log = new RequestLog();
  if (apiUrl) return { api: createApiClient(createFetchTransport(apiUrl), tokenStorage.get, log), log, mock: null };
  const { transport, control } = createMockServer({ persist: true });
  return { api: createApiClient(transport, tokenStorage.get, log), log, mock: control };
}

export const ServicesContext = createContext<Services | null>(null);

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices вызван вне <AppProviders>');
  return services;
}
