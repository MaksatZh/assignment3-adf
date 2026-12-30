import { NavLink, useSearchParams } from 'react-router-dom';
import { formatDate, TYPE_LABELS } from '@/shared/lib/labels';
import { ErrorState, Spinner, StatusBadge } from '@/shared/ui';
import { withFilter } from './filters';
import type { ListView } from './relationsSlice';
import { useRelationList } from './useRelations';

interface Props {
  view: ListView;
  /** Запрос к API, собранный из адреса страницы. */
  search: string;
  /** Раздел, в котором открывается карточка связи. */
  basePath: '/relations' | '/review';
  /** Передавать ли фильтры в ссылку на карточку, чтобы список рядом не изменился. */
  keepSearch?: boolean;
  emptyText: string;
}

export function RelationList({ view, search, basePath, keepSearch = false, emptyText }: Props) {
  const [params] = useSearchParams();
  const { request, data, reload } = useRelationList(view, search);

  if (request.status === 'failed') return <ErrorState error={request.error} onRetry={reload} />;
  if (!data) return <Spinner label="Загружаем связи…" />;

  const loading = request.status === 'loading';
  return (
    <section aria-label="Список связей" aria-busy={loading}>
      <div className="list-status">
        <span>Найдено: {data.total}</span>
        {loading ? <Spinner label="Обновляем…" /> : <button className="button quiet" onClick={reload}>Обновить</button>}
      </div>
      {data.items.length === 0 ? (
        <p className="empty">{emptyText}</p>
      ) : (
        <ul className={`relation-list ${loading ? 'stale' : ''}`}>
          {data.items.map((relation) => (
            <li key={relation.id}>
              <NavLink to={{ pathname: `${basePath}/${relation.id}`, search: keepSearch ? params.toString() : '' }}>
                <span className="triple">
                  <b>{relation.subject.name}</b> <i>{TYPE_LABELS[relation.type]}</i> <b>{relation.object.name}</b>
                </span>
                <StatusBadge status={relation.status} />
                <small>{relation.id} · {relation.author.name} · {formatDate(relation.createdAt)}</small>
              </NavLink>
            </li>
          ))}
        </ul>
      )}
      {data.pageCount > 1 && <Pagination page={data.page} pageCount={data.pageCount} />}
    </section>
  );
}

function Pagination({ page, pageCount }: { page: number; pageCount: number }) {
  const [params, setParams] = useSearchParams();
  const go = (next: number) => setParams(withFilter(params, 'page', next > 1 ? String(next) : ''));
  return (
    <nav className="pagination" aria-label="Страницы">
      <button className="button" disabled={page <= 1} onClick={() => go(page - 1)}>Назад</button>
      <span>{page} из {pageCount}</span>
      <button className="button" disabled={page >= pageCount} onClick={() => go(page + 1)}>Вперёд</button>
    </nav>
  );
}
