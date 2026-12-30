import { useOutlet, useSearchParams } from 'react-router-dom';
import { RelationFilters } from '@/features/relations/RelationFilters';
import { RelationList } from '@/features/relations/RelationList';
import { toApiSearch } from '@/features/relations/filters';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** Очередь эксперта: только связи, которые ждут проверки. */
export default function ReviewPage() {
  useDocumentTitle('Проверка');
  const [params] = useSearchParams();
  const card = useOutlet();
  return (
    <>
      <header className="page-header"><h1>Очередь на проверку</h1></header>
      <RelationFilters show={['q', 'section', 'type']} />
      <div className={card ? 'with-card' : ''}>
        <RelationList view="review" search={toApiSearch(params, { status: 'pending' })} basePath="/review" keepSearch emptyText="Связей, ожидающих проверки, нет." />
        {card}
      </div>
    </>
  );
}
