import { NavLink, Outlet, useSearchParams } from 'react-router-dom';
import { useOntology } from '@/features/ontology/useOntology';
import { normalize } from '@/shared/lib/normalize';
import { ErrorState, FilterSelect, SearchField, Spinner } from '@/shared/ui';

/** Общий каркас понятий: список слева остаётся на месте, справа меняется вложенный маршрут. */
export default function ConceptsPage() {
  const [params, setParams] = useSearchParams();
  const { sections, concepts, request, retry } = useOntology();
  const query = normalize(params.get('q') ?? '');
  const sectionId = params.get('section') ?? '';

  // Все 21 понятие уже в store, поэтому поиск по ним не требует запросов к серверу.
  const visible = concepts.filter(
    (concept) => (!sectionId || concept.sectionId === sectionId) && normalize(`${concept.name} ${concept.translation}`).includes(query),
  );
  // У списка понятий и вкладок понятия разные параметры: в ссылки идут только параметры списка.
  const listSearch = new URLSearchParams([...params].filter(([key]) => key === 'q' || key === 'section')).toString();

  const setSection = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set('section', value);
    else next.delete('section');
    setParams(next);
  };

  if (request.status === 'failed') return <ErrorState error={request.error} onRetry={retry} />;
  if (request.status !== 'succeeded') return <Spinner label="Загружаем онтологию…" />;
  return (
    <div className="with-sidebar">
      <aside className="panel" aria-label="Список понятий">
        <div className="filters column">
          <SearchField label="Поиск понятий" placeholder="Например, акыл или труд" />
          <FilterSelect label="Раздел" value={sectionId} onChange={setSection} options={sections.map(({ id, title }) => [id, title])} />
        </div>
        {visible.length === 0 && <p className="empty">Ничего не найдено</p>}
        {sections.map((section) => {
          const items = visible.filter((concept) => concept.sectionId === section.id);
          return items.length > 0 && (
            <section key={section.id} className="concept-group">
              <h3>{section.title}</h3>
              {items.map((concept) => (
                <NavLink key={concept.id} to={{ pathname: concept.id, search: listSearch }}>
                  {concept.name} <small>{concept.translation}</small>
                </NavLink>
              ))}
            </section>
          );
        })}
      </aside>
      <div><Outlet context={listSearch} /></div>
    </div>
  );
}
