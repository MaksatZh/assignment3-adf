import { Link, NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom';
import { useOntology } from '@/features/ontology/useOntology';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** Каркас одного понятия: заголовок и вкладки. Содержимое вкладки выбирает вложенный маршрут. */
export default function ConceptPage() {
  const { conceptId } = useParams();
  const listSearch = useOutletContext<string>();
  const { concepts, sections } = useOntology();
  const concept = concepts.find((item) => item.id === conceptId);
  useDocumentTitle(concept?.name ?? 'Понятие не найдено');

  if (!concept) {
    return (
      <section className="panel">
        <h1>Понятие не найдено</h1>
        <p>В онтологии нет понятия с адресом «{conceptId}».</p>
        <Link to={{ pathname: '/concepts', search: listSearch }}>К карте онтологии</Link>
      </section>
    );
  }
  const tab = (pathname: string) => ({ pathname, search: listSearch });
  return (
    <section className="panel">
      <p className="breadcrumbs">
        <Link to={tab('/concepts')}>Понятия</Link> / {sections.find((section) => section.id === concept.sectionId)?.title}
      </p>
      <h1>{concept.name} <small>{concept.translation}</small></h1>
      <nav className="tabs" aria-label="Вкладки понятия">
        <NavLink end to={tab(`/concepts/${concept.id}`)}>Обзор</NavLink>
        <NavLink to={tab(`/concepts/${concept.id}/relations`)}>Связи</NavLink>
      </nav>
      <Outlet context={listSearch} />
    </section>
  );
}
