import { Link, useOutletContext, useParams } from 'react-router-dom';
import { Can } from '@/features/auth/guards';
import { useOntology } from '@/features/ontology/useOntology';

export default function ConceptOverviewPage() {
  const { conceptId } = useParams();
  const search = useOutletContext<string>();
  const { concepts, sections } = useOntology();
  const concept = concepts.find((item) => item.id === conceptId)!;
  const neighbours = concepts.filter((item) => item.sectionId === concept.sectionId && item !== concept);
  return (
    <>
      <dl>
        <dt>Перевод</dt>
        <dd>{concept.translation}</dd>
        <dt>Раздел</dt>
        <dd>{sections.find((section) => section.id === concept.sectionId)?.title}</dd>
        <dt>Другие понятия раздела</dt>
        <dd className="chips">
          {neighbours.map((item) => <Link key={item.id} to={{ pathname: `/concepts/${item.id}`, search }}>{item.name}</Link>)}
        </dd>
      </dl>
      <Can permission="relation:propose">
        <Link className="button primary" to={`/relations/new?subject=${concept.id}`}>Предложить связь</Link>
      </Can>
    </>
  );
}
