import { useParams, useSearchParams } from 'react-router-dom';
import { RelationFilters } from '@/features/relations/RelationFilters';
import { RelationList } from '@/features/relations/RelationList';
import { toApiSearch } from '@/features/relations/filters';

/** Связи одного понятия. Параметры q и section здесь относятся к списку понятий слева, поэтому не передаются. */
export default function ConceptRelationsPage() {
  const { conceptId = '' } = useParams();
  const [params] = useSearchParams();
  const own = new URLSearchParams([...params].filter(([key]) => ['status', 'type', 'page'].includes(key)));
  return (
    <>
      <RelationFilters show={['status', 'type']} />
      <RelationList view="concept" search={toApiSearch(own, { concept: conceptId })} basePath="/relations" emptyText="Связей с такими условиями нет." />
    </>
  );
}
