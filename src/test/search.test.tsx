import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DEBOUNCE_MS } from '@/shared/hooks/useDebouncedParam';
import { createTestApp, loginAs, renderApp } from './utils';

const pause = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));
const listRequests = (app: ReturnType<typeof createTestApp>) =>
  app.log.getSnapshot().filter(({ path }) => path.startsWith('/relations?')).map(({ path }) => decodeURIComponent(path)).reverse();

async function openRelations(url = '/relations') {
  const app = createTestApp();
  await loginAs(app, 'user');
  const router = renderApp(app, url);
  await screen.findByText(/Найдено/);
  return { app, router, input: screen.getByRole('searchbox') };
}

describe('поиск связей', () => {
  it('быстрый набор даёт один запрос, а адрес получает итоговый текст', async () => {
    const { app, router, input } = await openRelations('/relations?status=approved&page=2');
    for (const value of ['а', 'ак', 'акы', 'акыл']) {
      fireEvent.change(input, { target: { value } });
      await pause(50);
    }
    await pause(DEBOUNCE_MS + 100);
    expect(listRequests(app)).toEqual(['/relations?status=approved&page=2', '/relations?q=акыл&status=approved']);
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('акыл');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('кнопка «Назад» возвращает фильтр и список', async () => {
    const { router } = await openRelations();
    fireEvent.change(screen.getByLabelText('Статус'), { target: { value: 'pending' } });
    await waitFor(() => expect(router.state.location.search).toBe('?status=pending'));
    await act(() => router.navigate(-1));
    expect(screen.getByLabelText('Статус')).toHaveValue('');
  });

  it('открытие карточки сохраняет фильтры и не перезагружает список', async () => {
    const { app, router } = await openRelations('/relations?status=pending');
    const before = listRequests(app).length;
    fireEvent.click(screen.getAllByRole('link', { name: /REL-/ })[0]);
    await screen.findByText('Обоснование');
    expect(router.state.location.search).toBe('?status=pending');
    expect(listRequests(app)).toHaveLength(before);
  });

  it('показывает ошибку сервера и загружает данные после «Повторить»', async () => {
    const app = createTestApp({ failing: true });
    await loginAs(app, 'user');
    renderApp(app, '/relations');
    expect(await screen.findByText('Сервер временно недоступен')).toBeInTheDocument();
    app.server.control.config.failing = false;
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByText(/Найдено: 240/)).toBeInTheDocument();
  });
});
