import { describe, expect, it } from 'vitest';
import { ROLE_PERMISSIONS, ROLES, type Permission, type Role } from '@/shared/access/permissions';
import type { ApiRequest, AuthResponse, Relation, RelationPage } from '@/shared/api';
import { createMockServer } from './mockServer';

async function connect(role: Role, server = createMockServer({ latencyMs: 0 }), email = `${role}@abai.demo`) {
  const { token } = (await server.transport({ method: 'POST', path: '/auth/login', body: { email, password: 'demo' } })) as AuthResponse;
  const send = <T,>(method: ApiRequest['method'], path: string, body?: unknown) => server.transport({ method, path, body, token }) as Promise<T>;
  return { server, send };
}

const OPERATIONS: Array<[Permission, ApiRequest['method'], string, unknown]> = [
  ['ontology:read', 'GET', '/ontology', undefined],
  ['ontology:read', 'GET', '/relations', undefined],
  ['relation:propose', 'POST', '/relations', { subjectId: 'aqyl', type: 'related', objectId: 'aqyl', rationale: '' }],
  ['relation:review', 'POST', '/relations/REL-001/review', { decision: 'approved', comment: '', version: -1 }],
  ['user:manage', 'GET', '/users', undefined],
  ['user:manage', 'PATCH', '/users/u1', {}],
  ['section:manage', 'POST', '/sections', { title: '' }],
];

describe('права на сервере', () => {
  for (const role of ROLES) {
    for (const [permission, method, path, body] of OPERATIONS) {
      const allowed = ROLE_PERMISSIONS[role].includes(permission);
      it(`${role}: ${method} ${path} ${allowed ? 'разрешён' : 'запрещён'}`, async () => {
        const { send } = await connect(role);
        // Разрешённый запрос может не пройти проверку данных, но не должен получить 403.
        const status = await send(method, path, body).then(() => 200, (error) => error.status);
        if (allowed) expect(status).not.toBe(403);
        else expect(status).toBe(403);
      });
    }
  }

  it('без токена отвечает 401', async () => {
    const { transport } = createMockServer({ latencyMs: 0 });
    await expect(transport({ method: 'GET', path: '/relations' })).rejects.toMatchObject({ status: 401 });
  });

  it('отключённый пользователь теряет доступ сразу', async () => {
    const { server, send } = await connect('user');
    const admin = await connect('admin', server);
    await admin.send('PATCH', '/users/u1', { active: false });
    await expect(send('GET', '/relations')).rejects.toMatchObject({ status: 401 });
  });

  it('администратор не может изменить собственную роль', async () => {
    const { send } = await connect('admin');
    await expect(send('PATCH', '/users/u3', { role: 'user' })).rejects.toMatchObject({ status: 403 });
  });
});

describe('связи', () => {
  it('ищет без казахской раскладки и сочетает фильтры', async () => {
    const { send } = await connect('user');
    const page = await send<RelationPage>('GET', '/relations?q=акыл&status=approved');
    expect(page.total).toBeGreaterThan(0);
    for (const relation of page.items) {
      expect(relation.status).toBe('approved');
      expect([relation.subject.name, relation.object.name]).toContain('Ақыл');
    }
  });

  it('из двух решений по одной связи принимает только первое', async () => {
    const first = await connect('manager');
    const second = await connect('manager', first.server, 'manager2@abai.demo');
    const { items } = await first.send<RelationPage>('GET', '/relations?status=pending');
    const relation = items.find((item) => item.author.id !== 'u5')!;
    const path = `/relations/${relation.id}/review`;

    const saved = await first.send<Relation>('POST', path, { decision: 'approved', comment: '', version: relation.version });
    expect(saved.status).toBe('approved');
    await expect(second.send('POST', path, { decision: 'rejected', comment: 'нет', version: relation.version })).rejects.toMatchObject({ status: 409 });
  });

  it('эксперт не проверяет собственную связь', async () => {
    const { send } = await connect('manager');
    const own = await send<Relation>('POST', '/relations', { subjectId: 'uyat', type: 'influences', objectId: 'ar', rationale: 'Проверка' })
      .catch(() => send<Relation>('POST', '/relations', { subjectId: 'uyat', type: 'related', objectId: 'ar', rationale: 'Проверка' }));
    await expect(send('POST', `/relations/${own.id}/review`, { decision: 'approved', comment: '', version: 1 })).rejects.toMatchObject({ status: 403 });
  });

  it('не принимает дубликат и связь понятия с самим собой', async () => {
    const { send } = await connect('user');
    const { items: [existing] } = await send<RelationPage>('GET', '/relations');
    const body = { subjectId: existing.subject.id, type: existing.type, objectId: existing.object.id, rationale: 'Проверка' };
    await expect(send('POST', '/relations', body)).rejects.toMatchObject({ status: 409 });
    await expect(send('POST', '/relations', { ...body, objectId: body.subjectId })).rejects.toMatchObject({ status: 422 });
  });
});
