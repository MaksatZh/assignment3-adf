import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore } from '@/app/store';
import { loggedOut } from '@/features/auth/authSlice';
import { ApiError, createApiClient, RequestLog, type RelationPage } from '@/shared/api';
import { createManualTransport } from '@/test/utils';
import { fetchRelations, FRESH_MS, invalidateRelations, reviewRelation } from './relationsSlice';

const page = (total: number): RelationPage => ({ items: [], total, page: 1, pageCount: 1 });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup() {
  const { requests, transport } = createManualTransport();
  const log = new RequestLog();
  const store = createStore({ api: createApiClient(transport, () => 'token', log), log, mock: null });
  const load = (search: string) => store.dispatch(fetchRelations({ view: 'catalog', search }));
  return { requests, store, log, load, list: () => store.getState().relations.lists.catalog };
}

describe('fetchRelations', () => {
  let app: ReturnType<typeof setup>;
  beforeEach(() => (app = setup()));

  it('проходит состояния loading, succeeded и failed', async () => {
    app.load('q=a');
    expect(app.list().request.status).toBe('loading');
    await settle();
    app.requests[0].resolve(page(3));
    await settle();
    expect(app.list()).toMatchObject({ request: { status: 'succeeded' }, data: { total: 3 } });

    app.load('q=b');
    await settle();
    app.requests[1].reject(new ApiError('Сервер временно недоступен', 503));
    await settle();
    expect(app.list().request).toMatchObject({ status: 'failed', error: { status: 503 } });
  });

  it('гонка: поздний ответ на старый запрос не заменяет новый', async () => {
    app.load('q=ак');
    app.load('q=акыл');
    await settle();
    app.requests[1].resolve(page(5));
    await settle();
    app.requests[0].resolve(page(99));
    await settle();
    expect(app.list()).toMatchObject({ search: 'q=акыл', data: { total: 5 } });
  });

  it('отмена не показывается пользователю как ошибка', async () => {
    const request = app.load('q=a');
    await settle();
    request.abort();
    await settle();
    expect(app.list().request).toMatchObject({ status: 'idle', error: null });
  });

  it('запрос, отменённый сразу, не уходит в сеть', async () => {
    app.load('q=a').abort();
    await settle();
    expect(app.requests).toHaveLength(0);
  });

  it('свежий список не запрашивается повторно, устаревший запрашивается', async () => {
    app.load('q=a');
    await settle();
    app.requests[0].resolve(page(1));
    await settle();
    app.load('q=a');
    await settle();
    expect(app.requests).toHaveLength(1);

    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now + FRESH_MS + 1);
    app.load('q=a');
    await settle();
    expect(app.requests).toHaveLength(2);
    vi.restoreAllMocks();
  });

  it('после изменения данных свежесть сбрасывается', async () => {
    app.load('q=a');
    await settle();
    app.requests[0].resolve(page(1));
    await settle();
    app.store.dispatch(invalidateRelations());
    app.load('q=a');
    await settle();
    expect(app.requests).toHaveLength(2);
  });

  it('ответ, пришедший после выхода, не попадает в store', async () => {
    app.load('q=a');
    await settle();
    app.store.dispatch(loggedOut());
    app.requests[0].resolve(page(7));
    await settle();
    expect(app.list().data).toBeNull();
  });

  it('двойное нажатие отправляет одно решение', async () => {
    const decision = { id: 'REL-001', decision: 'approved', comment: '', version: 1 } as const;
    app.store.dispatch(reviewRelation(decision));
    app.store.dispatch(reviewRelation(decision));
    await settle();
    expect(app.requests).toHaveLength(1);
  });
});
