import { useOutletContext } from 'react-router-dom';
import { OntologyGraph } from '@/features/ontology/OntologyGraph';
import { useOntology } from '@/features/ontology/useOntology';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function OntologyMapPage() {
  useDocumentTitle('Понятия');
  const { sections, concepts } = useOntology();
  return (
    <section className="panel">
      <h1>Карта онтологии</h1>
      <p>Выберите понятие на графе или в списке. Деление на разделы рабочее.</p>
      <OntologyGraph ontology={{ sections, concepts }} search={useOutletContext<string>()} />
    </section>
  );
}
