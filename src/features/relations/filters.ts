import { RELATION_STATUSES, RELATION_TYPES } from '@/shared/api';

/** Параметры адреса, которые понимает список связей. */
export const FILTER_KEYS = ['q', 'status', 'section', 'type', 'author', 'page'] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

const ALLOWED: Partial<Record<FilterKey, readonly string[]>> = {
  status: RELATION_STATUSES,
  type: RELATION_TYPES,
  author: ['me'],
};

/**
 * Превращает адрес страницы в строку запроса к API. Адрес может ввести кто угодно,
 * поэтому лишние параметры и недопустимые значения отбрасываются. Порядок параметров
 * постоянный, так что результат служит ключом: одинаковые фильтры дают одинаковую строку.
 */
export function toApiSearch(params: URLSearchParams, fixed: Record<string, string> = {}): string {
  const result = new URLSearchParams(fixed);
  for (const key of FILTER_KEYS) {
    const value = params.get(key)?.trim();
    if (!value || key in fixed) continue;
    if (ALLOWED[key] && !ALLOWED[key].includes(value)) continue;
    if (key === 'page' && !(Number.isInteger(Number(value)) && Number(value) > 1)) continue;
    result.set(key, value);
  }
  return result.toString();
}

/** Меняет один фильтр и сохраняет остальные. Новый фильтр всегда открывает первую страницу. */
export function withFilter(params: URLSearchParams, key: string, value: string): URLSearchParams {
  const next = new URLSearchParams(params);
  if (value) next.set(key, value);
  else next.delete(key);
  if (key !== 'page') next.delete('page');
  return next;
}
