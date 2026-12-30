import { describe, expect, it } from 'vitest';
import { toApiSearch, withFilter } from './filters';

const search = (value: string, fixed?: Record<string, string>) => decodeURIComponent(toApiSearch(new URLSearchParams(value), fixed));

describe('фильтры в адресе', () => {
  it('отбрасывает неизвестные параметры и недопустимые значения', () => {
    expect(search('status=hacked&author=u5&page=-1&debug=1&q=ой')).toBe('q=ой');
  });
  it('не зависит от порядка параметров', () => {
    expect(search('status=pending&q=a')).toBe(search('q=a&status=pending'));
  });
  it('не даёт адресу изменить условие очереди', () => {
    expect(search('status=approved', { status: 'pending' })).toBe('status=pending');
  });
  it('новый фильтр сохраняет остальные и возвращает на первую страницу', () => {
    expect(withFilter(new URLSearchParams('q=a&page=3'), 'status', 'pending').toString()).toBe('q=a&status=pending');
    expect(withFilter(new URLSearchParams('q=a'), 'page', '2').toString()).toBe('q=a&page=2');
  });
});
