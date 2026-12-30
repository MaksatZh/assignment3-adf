import { can, ROLES, type Permission } from '@/shared/access/permissions';
import { ApiError, type ApiRequest, type Transport } from '@/shared/api/apiClient';
import {
  RELATION_TYPES,
  type AuthResponse,
  type LoginCredentials,
  type NewRelation,
  type Ontology,
  type Relation,
  type RelationPage,
  type ReviewDecision,
  type User,
  type UserPatch,
} from '@/shared/api/contracts';
import { TYPE_LABELS } from '@/shared/lib/labels';
import { normalize } from '@/shared/lib/normalize';
import { createSeed, type Database, type RelationRow } from './seed';

/**
 * Мок REST-сервера. Он не доверяет клиенту: сам проверяет сессию (401), права (403),
 * данные (422) и конфликты (409). Скрытая кнопка в интерфейсе защитой не считается.
 */
export interface MockConfig {
  latencyMs: number;
  /** Случайная прибавка к задержке, 0..jitterMs. Из-за неё ответы приходят не по порядку. */
  jitterMs: number;
  /** Все запросы, кроме входа и проверки сессии, отвечают ошибкой 503. */
  failing: boolean;
}

export interface MockControl {
  config: MockConfig;
  /** Завершает все сессии на сервере, следующий запрос получит 401. */
  expireSessions(): void;
  /** Возвращает исходные данные. Сессии сохраняются. */
  resetData(): void;
}

interface Context {
  db: Database;
  params: string[];
  query: URLSearchParams;
  body: unknown;
  user: User;
}

interface Route {
  method: ApiRequest['method'];
  pattern: RegExp;
  /** null: маршрут доступен любому вошедшему пользователю. */
  permission: Permission | null;
  handle: (context: Context) => unknown;
}

export const PAGE_SIZE = 10;
const STORAGE_KEY = 'abai.db.v1';

const publicUser = ({ id, name, email, role, active }: User): User => ({ id, name, email, role, active });

function toRelation(db: Database, row: RelationRow): Relation {
  const concept = (id: string) => ({ id, name: db.concepts.find((item) => item.id === id)?.name ?? id });
  const userName = (id: string) => db.users.find((item) => item.id === id)?.name ?? id;
  return {
    id: row.id,
    subject: concept(row.subjectId),
    type: row.type,
    object: concept(row.objectId),
    status: row.status,
    author: { id: row.authorId, name: userName(row.authorId) },
    rationale: row.rationale,
    createdAt: row.createdAt,
    review: row.review && { reviewer: userName(row.review.reviewerId), comment: row.review.comment, at: row.review.at },
    version: row.version,
  };
}

function findRelation(db: Database, id: string): RelationRow {
  const row = db.relations.find((item) => item.id === id);
  if (!row) throw new ApiError(`Связь ${id} не найдена`, 404);
  return row;
}

function listRelations({ db, query, user }: Context): RelationPage {
  const [q, status, section, type, concept] = ['q', 'status', 'section', 'type', 'concept'].map((key) => query.get(key) ?? '');
  const sectionOf = new Map(db.concepts.map((item) => [item.id, item.sectionId]));
  const words = normalize(q).split(/\s+/).filter(Boolean);

  const found = db.relations
    .filter(
      (row) =>
        (!status || row.status === status) &&
        (!type || row.type === type) &&
        (!section || sectionOf.get(row.subjectId) === section || sectionOf.get(row.objectId) === section) &&
        (!concept || row.subjectId === concept || row.objectId === concept) &&
        (query.get('author') !== 'me' || row.authorId === user.id),
    )
    .map((row) => toRelation(db, row))
    .filter((relation) => {
      const text = normalize(`${relation.id} ${relation.subject.name} ${TYPE_LABELS[relation.type]} ${relation.object.name}`);
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));

  const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(pageCount, Math.max(1, Number(query.get('page')) || 1));
  return { items: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: found.length, page, pageCount };
}

function proposeRelation({ db, body, user }: Context): Relation {
  const { subjectId, type, objectId, rationale } = body as NewRelation;
  const known = (id: string) => db.concepts.some((concept) => concept.id === id);
  if (!known(subjectId) || !known(objectId) || !RELATION_TYPES.includes(type)) throw new ApiError('Выберите оба понятия и отношение', 422);
  if (subjectId === objectId) throw new ApiError('Понятие нельзя связать с самим собой', 422);
  if (!rationale.trim()) throw new ApiError('Добавьте обоснование: без него эксперт не сможет принять решение', 422);

  const duplicate = db.relations.find((row) => row.subjectId === subjectId && row.type === type && row.objectId === objectId);
  if (duplicate) throw new ApiError(`Такая связь уже есть: ${duplicate.id}`, 409);

  const lastNumber = Math.max(0, ...db.relations.map((row) => Number(row.id.slice(4))));
  const row: RelationRow = {
    id: `REL-${String(lastNumber + 1).padStart(3, '0')}`,
    subjectId,
    type,
    objectId,
    status: 'pending',
    authorId: user.id,
    rationale: rationale.trim(),
    createdAt: new Date().toISOString(),
    review: null,
    version: 1,
  };
  db.relations.push(row);
  return toRelation(db, row);
}

function reviewRelation({ db, params, body, user }: Context): Relation {
  const row = findRelation(db, params[0]);
  const { decision, comment, version } = body as ReviewDecision;
  if (row.authorId === user.id) throw new ApiError('Нельзя проверять собственную связь', 403);
  // Оптимистичная блокировка: пока эксперт думал, связь мог проверить другой эксперт.
  if (row.status !== 'pending' || row.version !== version) throw new ApiError('Эту связь уже проверил другой эксперт', 409);
  if (decision !== 'approved' && decision !== 'rejected') throw new ApiError('Неизвестное решение', 422);
  if (decision === 'rejected' && !comment.trim()) throw new ApiError('Укажите причину отклонения', 422);

  row.status = decision;
  row.review = { reviewerId: user.id, comment: comment.trim(), at: new Date().toISOString() };
  row.version += 1;
  return toRelation(db, row);
}

function updateUser({ db, params, body, user }: Context): User {
  const target = db.users.find((item) => item.id === params[0]);
  if (!target) throw new ApiError('Пользователь не найден', 404);
  if (target.id === user.id) throw new ApiError('Нельзя менять собственные права', 403);
  const { role, active } = body as UserPatch;
  if (role !== undefined && !ROLES.includes(role)) throw new ApiError('Неизвестная роль', 422);
  if (role !== undefined) target.role = role;
  if (active !== undefined) target.active = active;
  return publicUser(target);
}

function readTitle(db: Database, body: unknown, ownId?: string): string {
  const title = (body as { title: string }).title.trim();
  if (!title) throw new ApiError('Введите название раздела', 422);
  if (db.sections.some((section) => section.id !== ownId && normalize(section.title) === normalize(title))) {
    throw new ApiError('Раздел с таким названием уже есть', 409);
  }
  return title;
}

const route = (method: Route['method'], path: string, permission: Route['permission'], handle: Route['handle']): Route => ({
  method,
  pattern: new RegExp(`^${path.replaceAll(':id', '([^/]+)')}$`),
  permission,
  handle,
});

const ROUTES: Route[] = [
  route('GET', '/auth/me', null, ({ user }) => user),
  route('GET', '/ontology', 'ontology:read', ({ db }): Ontology => ({ sections: db.sections, concepts: db.concepts })),
  route('GET', '/relations', 'ontology:read', listRelations),
  route('GET', '/relations/:id', 'ontology:read', ({ db, params }) => toRelation(db, findRelation(db, params[0]))),
  route('POST', '/relations', 'relation:propose', proposeRelation),
  route('POST', '/relations/:id/review', 'relation:review', reviewRelation),
  route('GET', '/users', 'user:manage', ({ db }) => db.users.map(publicUser)),
  route('PATCH', '/users/:id', 'user:manage', updateUser),
  route('POST', '/sections', 'section:manage', ({ db, body }) => {
    const section = { id: `s-${crypto.randomUUID().slice(0, 8)}`, title: readTitle(db, body) };
    db.sections.push(section);
    return section;
  }),
  route('PATCH', '/sections/:id', 'section:manage', ({ db, params, body }) => {
    const section = db.sections.find((item) => item.id === params[0]);
    if (!section) throw new ApiError('Раздел не найден', 404);
    section.title = readTitle(db, body, section.id);
    return section;
  }),
  route('DELETE', '/sections/:id', 'section:manage', ({ db, params }) => {
    if (db.concepts.some((concept) => concept.sectionId === params[0])) throw new ApiError('В разделе есть понятия, удалить его нельзя', 409);
    db.sections = db.sections.filter((section) => section.id !== params[0]);
    return { id: params[0] };
  }),
];

function login(db: Database, body: unknown): AuthResponse {
  const { email, password } = body as LoginCredentials;
  const user = db.users.find((item) => item.email === email.trim().toLowerCase() && item.password === password);
  if (!user) throw new ApiError('Неверный email или пароль', 401);
  if (!user.active) throw new ApiError('Учётная запись отключена администратором', 403);
  const token = crypto.randomUUID();
  db.sessions[token] = user.id;
  return { token, user: publicUser(user) };
}

/** Порядок проверок: сессия (401), существование маршрута (404), право (403), затем сам обработчик. */
function dispatch(db: Database, request: ApiRequest): unknown {
  const url = new URL(request.path, 'http://mock');
  if (request.method === 'POST' && url.pathname === '/auth/login') return login(db, request.body);

  const user = db.users.find((item) => item.id === db.sessions[request.token ?? '']);
  if (!user?.active) throw new ApiError('Сессия завершена, войдите снова', 401);

  for (const { method, pattern, permission, handle } of ROUTES) {
    const match = method === request.method && pattern.exec(url.pathname);
    if (!match) continue;
    if (permission && !can(user.role, permission)) throw new ApiError('Недостаточно прав для этого действия', 403);
    return handle({ db, params: match.slice(1).map(decodeURIComponent), query: url.searchParams, body: request.body, user: publicUser(user) });
  }
  throw new ApiError('Маршрут API не найден', 404);
}

/** Задержка сети, которую можно прервать через AbortSignal, как обычный fetch. */
function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal!.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function createMockServer(options: Partial<MockConfig> & { persist?: boolean } = {}): { transport: Transport; control: MockControl } {
  const { persist = false, ...overrides } = options;
  const config: MockConfig = { latencyMs: 500, jitterMs: 0, failing: false, ...overrides };
  let memory = createSeed();

  // База перечитывается при каждом запросе, поэтому вкладки видят изменения друг друга.
  const load = (): Database => {
    if (!persist) return memory;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Database) : createSeed();
    } catch {
      return createSeed();
    }
  };
  const save = (db: Database) => {
    memory = db;
    if (persist) localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  };

  const transport: Transport = async (request) => {
    await wait(config.latencyMs + Math.random() * config.jitterMs, request.signal);
    if (config.failing && !request.path.startsWith('/auth/')) throw new ApiError('Сервер временно недоступен', 503);
    const db = load();
    const result = structuredClone(dispatch(db, request));
    if (request.method !== 'GET') save(db);
    return result;
  };

  return {
    transport,
    control: {
      config,
      expireSessions: () => save({ ...load(), sessions: {} }),
      resetData: () => save({ ...createSeed(), sessions: load().sessions }),
    },
  };
}
