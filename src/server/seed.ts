import { RELATION_TYPES, type Concept, type RelationStatus, type RelationType, type Section, type User } from '@/shared/api/contracts';

/** Связь в базе хранит только идентификаторы. Имена подставляются при ответе. */
export interface RelationRow {
  id: string;
  subjectId: string;
  type: RelationType;
  objectId: string;
  status: RelationStatus;
  authorId: string;
  rationale: string;
  createdAt: string;
  review: { reviewerId: string; comment: string; at: string } | null;
  version: number;
}

export interface Database {
  users: Array<User & { password: string }>;
  sessions: Record<string, string>;
  sections: Section[];
  concepts: Concept[];
  relations: RelationRow[];
}

/**
 * Понятия взяты из произведений Абая и работ о нём.
 * Деление на пять разделов рабочее, оно сделано для учебных приложений.
 */
const SECTIONS: Array<Section & { concepts: Array<[id: string, name: string, translation: string]> }> = [
  { id: 'ideal', title: 'Идеал человека', concepts: [
    ['tolyq-adam', 'Толық адам', 'целостный человек'],
    ['zharym-adam', 'Жарым адам', 'половинчатый человек'],
  ] },
  { id: 'foundations', title: 'Три основы', concepts: [
    ['aqyl', 'Ақыл', 'разум'],
    ['qairat', 'Қайрат', 'воля, энергия'],
    ['zhurek', 'Жүрек', 'сердце'],
  ] },
  { id: 'virtues', title: 'Бес асыл іс', concepts: [
    ['talap', 'Талап', 'стремление'],
    ['enbek', 'Еңбек', 'труд'],
    ['teren-oi', 'Терең ой', 'глубокая мысль'],
    ['qanagat', 'Қанағат', 'умеренность'],
    ['raqym', 'Рақым', 'милосердие'],
  ] },
  { id: 'enemies', title: 'Бес дұшпан', concepts: [
    ['osek', 'Өсек', 'сплетни'],
    ['otirik', 'Өтірік', 'ложь'],
    ['maqtanshaq', 'Мақтаншақ', 'хвастовство'],
    ['erinshek', 'Еріншек', 'лень'],
    ['beker-mal', 'Бекер мал шашпақ', 'расточительство'],
  ] },
  { id: 'knowledge', title: 'Познание и мораль', concepts: [
    ['gylym', 'Ғылым', 'наука, знание'],
    ['adilet', 'Әділет', 'справедливость'],
    ['mahabbat', 'Махаббат', 'любовь'],
    ['iman', 'Иман', 'вера'],
    ['ar', 'Ар', 'честь, совесть'],
    ['uyat', 'Ұят', 'стыд'],
  ] },
];

const USERS: Database['users'] = [
  { id: 'u1', name: 'Демо-исследователь', email: 'user@abai.demo', password: 'demo', role: 'user', active: true },
  { id: 'u2', name: 'Демо-эксперт', email: 'manager@abai.demo', password: 'demo', role: 'manager', active: true },
  { id: 'u3', name: 'Демо-администратор', email: 'admin@abai.demo', password: 'demo', role: 'admin', active: true },
  { id: 'u4', name: 'Второй исследователь', email: 'user2@abai.demo', password: 'demo', role: 'user', active: true },
  { id: 'u5', name: 'Второй эксперт', email: 'manager2@abai.demo', password: 'demo', role: 'manager', active: true },
];

export const RELATION_COUNT = 240;

/** Генератор mulberry32: одинаковое начальное число даёт одинаковые данные. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Синтетические связи: пары, отношения, авторы и решения выбраны случайно. Это не утверждения Абая. */
function createRelations(concepts: Concept[]): RelationRow[] {
  const random = createRandom(42);
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const used = new Set<string>();
  const rows: RelationRow[] = [];
  const start = Date.UTC(2026, 8, 1);

  while (rows.length < RELATION_COUNT) {
    const [subject, object, type] = [pick(concepts), pick(concepts), pick(RELATION_TYPES)];
    const key = `${subject.id}|${type}|${object.id}`;
    if (subject === object || used.has(key)) continue;
    used.add(key);

    const index = rows.length + 1;
    const createdAt = new Date(start + index * 11 * 3_600_000).toISOString();
    const status = pick(['pending', 'approved', 'approved', 'rejected'] as const);
    rows.push({
      id: `REL-${String(index).padStart(3, '0')}`,
      subjectId: subject.id,
      type,
      objectId: object.id,
      status,
      authorId: pick(['u1', 'u4', 'u4', 'u5']),
      rationale: 'Демонстрационная запись: связь сгенерирована случайно.',
      createdAt,
      review: status === 'pending' ? null : { reviewerId: 'u2', comment: 'Демонстрационное решение.', at: createdAt },
      version: status === 'pending' ? 1 : 2,
    });
  }
  return rows;
}

export function createSeed(): Database {
  const concepts = SECTIONS.flatMap((section) =>
    section.concepts.map(([id, name, translation]) => ({ id, sectionId: section.id, name, translation })),
  );
  return {
    users: USERS.map((user) => ({ ...user })),
    sessions: {},
    sections: SECTIONS.map(({ id, title }) => ({ id, title })),
    concepts,
    relations: createRelations(concepts),
  };
}
