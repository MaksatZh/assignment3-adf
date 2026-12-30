import { useState, type FormEvent } from 'react';
import { useAppDispatch } from '@/app/hooks';
import { createSection, deleteSection, renameSection } from '@/features/ontology/ontologySlice';
import { useOntology } from '@/features/ontology/useOntology';
import type { RequestError, Section } from '@/shared/api';
import { ErrorState, Spinner } from '@/shared/ui';

export default function SectionsPage() {
  const dispatch = useAppDispatch();
  const { sections, concepts, request, retry } = useOntology();
  const [title, setTitle] = useState('');
  const [error, setError] = useState<RequestError | null>(null);
  const [saving, setSaving] = useState(false);

  /** Выполняет изменение и показывает ошибку сервера. Возвращает true при успехе. */
  const run = async (action: ReturnType<typeof createSection | typeof renameSection | typeof deleteSection>) => {
    setSaving(true);
    const result = await dispatch(action as ReturnType<typeof createSection>);
    setSaving(false);
    const failed = createSection.rejected.match(result) || renameSection.rejected.match(result) || deleteSection.rejected.match(result);
    setError(failed ? (result.payload as RequestError) : null);
    return !failed;
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(createSection(title))) setTitle('');
  };

  if (request.status === 'failed') return <ErrorState error={request.error} onRetry={retry} />;
  if (request.status !== 'succeeded') return <Spinner label="Загружаем разделы…" />;
  return (
    <section className="panel">
      {error && <ErrorState error={error} />}
      <table>
        <thead><tr><th>Название</th><th>Понятий</th><th /></tr></thead>
        <tbody>
          {sections.map((section) => (
            <SectionRow
              key={section.id}
              section={section}
              count={concepts.filter((concept) => concept.sectionId === section.id).length}
              disabled={saving}
              onRename={(newTitle) => run(renameSection({ id: section.id, title: newTitle }))}
              onDelete={() => run(deleteSection(section.id))}
            />
          ))}
        </tbody>
      </table>
      <form className="filters" onSubmit={add}>
        <label className="field grow">Новый раздел<input value={title} required onChange={(event) => setTitle(event.target.value)} /></label>
        <button className="button primary" disabled={saving}>Добавить</button>
      </form>
    </section>
  );
}

function SectionRow({ section, count, disabled, onRename, onDelete }: {
  section: Section;
  count: number;
  disabled: boolean;
  onRename: (title: string) => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(section.title);
  return (
    <tr>
      <td><input aria-label={`Название: ${section.title}`} value={title} onChange={(event) => setTitle(event.target.value)} /></td>
      <td>{count}</td>
      <td className="row-actions">
        <button className="button" disabled={disabled || title.trim() === section.title} onClick={() => onRename(title)}>Сохранить</button>
        <button className="button danger" disabled={disabled || count > 0} title={count > 0 ? 'В разделе есть понятия' : undefined} onClick={onDelete}>Удалить</button>
      </td>
    </tr>
  );
}
