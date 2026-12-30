import type { ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import type { Relation } from '@/shared/api';
import { formatDate, TYPE_LABELS } from '@/shared/lib/labels';
import { ErrorState, Spinner, StatusBadge } from '@/shared/ui';
import { useRelation } from './useRelations';

/** Карточка связи из адреса (:relationId). Действия внизу зависят от раздела, в котором она открыта. */
export function RelationCard({ closeTo, actions }: { closeTo: string; actions: (relation: Relation, reload: () => void) => ReactNode }) {
  const { relationId = '' } = useParams();
  const { search } = useLocation();
  const { request, item, reload } = useRelation(relationId);

  return (
    <article className="panel relation-card" aria-label={`Связь ${relationId}`}>
      <header className="panel-header">
        <h2>{relationId}</h2>
        <Link className="button quiet" to={{ pathname: closeTo, search }}>Закрыть</Link>
      </header>
      {request.status === 'failed' && <ErrorState error={request.error} onRetry={reload} />}
      {!item && request.status !== 'failed' && <Spinner label="Загружаем связь…" />}
      {item && (
        <>
          <p className="triple large">
            <Link to={`/concepts/${item.subject.id}`}>{item.subject.name}</Link> <i>{TYPE_LABELS[item.type]}</i>{' '}
            <Link to={`/concepts/${item.object.id}`}>{item.object.name}</Link>
          </p>
          <StatusBadge status={item.status} />
          <dl>
            <dt>Автор</dt>
            <dd>{item.author.name}, {formatDate(item.createdAt)}</dd>
            <dt>Обоснование</dt>
            <dd>{item.rationale}</dd>
            {item.review && (
              <>
                <dt>Решение</dt>
                <dd>{item.review.reviewer}, {formatDate(item.review.at)}</dd>
                {item.review.comment && <dd>{item.review.comment}</dd>}
              </>
            )}
          </dl>
          {actions(item, reload)}
        </>
      )}
    </article>
  );
}
