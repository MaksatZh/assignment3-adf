import { Link, useOutlet, useSearchParams } from 'react-router-dom';
import { Can } from '@/features/auth/guards';
import { RelationFilters } from '@/features/relations/RelationFilters';
import { RelationList } from '@/features/relations/RelationList';
import { toApiSearch } from '@/features/relations/filters';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** Каталог связей. Карточка открывается вложенным маршрутом рядом, поэтому список не перезагружается. */
export default function RelationsPage() {
  useDocumentTitle('Связи');
  const [params] = useSearchParams();
  const card = useOutlet();
  return (
    <>
      <header className="page-header">
        <h1>Связи между понятиями</h1>
        <Can permission="relation:propose"><Link className="button primary" to="/relations/new">Предложить связь</Link></Can>
      </header>
      <RelationFilters show={['q', 'status', 'section', 'type', 'author']} />
      <div className={card ? 'with-card' : ''}>
        <RelationList view="catalog" search={toApiSearch(params)} basePath="/relations" keepSearch
          emptyText="Ничего не найдено. Измените запрос или сбросьте фильтры." />
        {card}
      </div>
    </>
  );
}
