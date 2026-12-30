import { useSearchParams } from 'react-router-dom';
import { Can } from '@/features/auth/guards';
import { useOntology } from '@/features/ontology/useOntology';
import { RELATION_STATUSES, RELATION_TYPES } from '@/shared/api';
import { STATUS_LABELS, TYPE_LABELS } from '@/shared/lib/labels';
import { FilterSelect, SearchField } from '@/shared/ui';
import { withFilter, type FilterKey } from './filters';

/** Фильтры не хранят своё состояние: значение всегда читается из адреса и записывается в него. */
export function RelationFilters({ show }: { show: readonly FilterKey[] }) {
  const [params, setParams] = useSearchParams();
  const { sections } = useOntology();
  const set = (key: FilterKey) => (value: string) => setParams(withFilter(params, key, value));
  const hasFilters = show.some((key) => params.has(key));

  const reset = () => {
    const next = new URLSearchParams(params);
    [...show, 'page'].forEach((key) => next.delete(key));
    setParams(next);
  };

  return (
    <div className="filters" role="search">
      {show.includes('q') && <SearchField label="Поиск связей" placeholder="Понятие, отношение или номер" />}
      {show.includes('status') && (
        <FilterSelect label="Статус" value={params.get('status') ?? ''} onChange={set('status')}
          options={RELATION_STATUSES.map((value) => [value, STATUS_LABELS[value]])} />
      )}
      {show.includes('section') && (
        <FilterSelect label="Раздел" value={params.get('section') ?? ''} onChange={set('section')}
          options={sections.map(({ id, title }) => [id, title])} />
      )}
      {show.includes('type') && (
        <FilterSelect label="Отношение" value={params.get('type') ?? ''} onChange={set('type')}
          options={RELATION_TYPES.map((value) => [value, TYPE_LABELS[value]])} />
      )}
      {show.includes('author') && (
        <Can permission="relation:propose">
          <label className="check">
            <input type="checkbox" checked={params.get('author') === 'me'} onChange={(event) => set('author')(event.target.checked ? 'me' : '')} />
            Только мои
          </label>
        </Can>
      )}
      {hasFilters && <button className="button quiet" onClick={reset}>Сбросить</button>}
    </div>
  );
}
