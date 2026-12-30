import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { can, ROLES, type Permission } from '@/shared/access/permissions';
import { createTestApp, loginAs, renderApp } from './utils';

const PAGES: Array<[url: string, permission: Permission, heading: string]> = [
  ['/concepts', 'ontology:read', 'Карта онтологии'],
  ['/relations', 'ontology:read', 'Связи между понятиями'],
  ['/relations/new', 'relation:propose', 'Новая связь'],
  ['/review', 'relation:review', 'Очередь на проверку'],
  ['/admin/users', 'user:manage', 'Администрирование'],
  ['/admin/sections', 'section:manage', 'Администрирование'],
];

describe('доступ к страницам по прямой ссылке', () => {
  for (const role of ROLES) {
    for (const [url, permission, heading] of PAGES) {
      const allowed = can(role, permission);
      it(`${role}: ${url} ${allowed ? 'открывается' : 'показывает 403'}`, async () => {
        const app = createTestApp();
        await loginAs(app, role);
        renderApp(app, url);
        const expected = allowed ? heading : 'Нет доступа к этому разделу';
        expect(await screen.findByRole('heading', { level: 1, name: expected }, { timeout: 5000 })).toBeInTheDocument();
      });
    }
  }
});

describe('сессия', () => {
  it('без входа отправляет на /login, а после входа возвращает на полный адрес', async () => {
    const app = createTestApp();
    const router = renderApp(app, '/relations?status=pending&q=адам');
    fireEvent.click(await screen.findByRole('button', { name: /^Исследователь/ }));
    await screen.findByRole('heading', { name: 'Связи между понятиями' });
    expect(router.state.location.pathname + router.state.location.search).toBe('/relations?status=pending&q=адам');
  });

  it('после выхода следующий пользователь не попадает на чужую страницу', async () => {
    const app = createTestApp();
    await loginAs(app, 'admin');
    const router = renderApp(app, '/admin/users');
    fireEvent.click(await screen.findByRole('button', { name: 'Выйти' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Исследователь/ }));
    await screen.findByRole('heading', { name: 'Карта онтологии' });
    expect(router.state.location.pathname).toBe('/concepts');
    expect(app.store.getState().users.items).toEqual([]);
  });

  it('истёкшая сессия отправляет на вход', async () => {
    const app = createTestApp();
    await loginAs(app, 'user');
    renderApp(app, '/relations');
    fireEvent.click(await screen.findByRole('button', { name: 'Обновить' }));
    await screen.findByRole('button', { name: 'Обновить' });
    app.server.control.expireSessions();
    fireEvent.click(screen.getByRole('button', { name: 'Обновить' }));
    expect(await screen.findByText(/Сессия завершена/)).toBeInTheDocument();
  });

  it('роль сняли во время работы: сервер отвечает 403, раздел закрывается', async () => {
    const app = createTestApp();
    await loginAs(app, 'manager');
    renderApp(app, '/review');
    const link = (await within(await screen.findByRole('region', { name: 'Список связей' })).findAllByRole('link'))
      .find((item) => !item.textContent?.includes('Демо-эксперт'))!;
    fireEvent.click(link);
    const approve = await screen.findByRole('button', { name: 'Подтвердить' });

    const admin = await app.server.transport({ method: 'POST', path: '/auth/login', body: { email: 'admin@abai.demo', password: 'demo' } });
    await app.server.transport({ method: 'PATCH', path: '/users/u2', body: { role: 'user' }, token: (admin as { token: string }).token });
    await act(async () => void fireEvent.click(approve));

    expect(await screen.findByText('Нет доступа к этому разделу')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Проверка' })).not.toBeInTheDocument();
  });
});

describe('меню', () => {
  it.each([
    ['user', ['Понятия', 'Связи']],
    ['manager', ['Понятия', 'Связи', 'Проверка']],
    ['admin', ['Понятия', 'Связи', 'Администрирование']],
  ] as const)('%s видит только свои разделы', async (role, labels) => {
    const app = createTestApp();
    await loginAs(app, role);
    renderApp(app, '/concepts');
    const menu = await screen.findByRole('navigation', { name: 'Основное меню' });
    await waitFor(() => expect(within(menu).getAllByRole('link').map((link) => link.textContent)).toEqual(labels));
  });
});
