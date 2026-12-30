import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '@/app/hooks';
import { useOntology } from '@/features/ontology/useOntology';
import { proposeRelation } from '@/features/relations/relationsSlice';
import { RELATION_TYPES, type RelationType, type RequestError } from '@/shared/api';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { TYPE_LABELS } from '@/shared/lib/labels';
import { ErrorState, Spinner } from '@/shared/ui';

export default function ProposePage() {
  useDocumentTitle('Новая связь');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const ontology = useOntology();
  const [form, setForm] = useState({
    subjectId: params.get('subject') ?? '',
    type: 'influences' as RelationType,
    objectId: '',
    rationale: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<RequestError | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const result = await dispatch(proposeRelation(form));
    setSaving(false);
    // Поля не очищаются при ошибке, чтобы не вводить всё заново.
    if (proposeRelation.fulfilled.match(result)) navigate(`/relations/${result.payload.id}?author=me`);
    else setError(result.payload ?? null);
  };

  if (ontology.request.status === 'failed') return <ErrorState error={ontology.request.error} onRetry={ontology.retry} />;
  if (ontology.request.status !== 'succeeded') return <Spinner label="Загружаем понятия…" />;

  const conceptSelect = (label: string, key: 'subjectId' | 'objectId') => (
    <label>
      {label}
      <select required value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}>
        <option value="">Выберите понятие</option>
        {ontology.sections.map((section) => (
          <optgroup key={section.id} label={section.title}>
            {ontology.concepts.filter((concept) => concept.sectionId === section.id).map((concept) => (
              <option key={concept.id} value={concept.id}>{concept.name} ({concept.translation})</option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );

  return (
    <form className="form panel narrow" onSubmit={submit}>
      <h1>Новая связь</h1>
      <p>Связь получит статус «Ждёт проверки» и попадёт в очередь эксперта.</p>
      {conceptSelect('Первое понятие', 'subjectId')}
      <label>
        Отношение
        <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as RelationType })}>
          {RELATION_TYPES.map((type) => <option key={type} value={type}>{TYPE_LABELS[type]}</option>)}
        </select>
      </label>
      {conceptSelect('Второе понятие', 'objectId')}
      <label>
        Обоснование
        <textarea rows={4} required value={form.rationale} onChange={(event) => setForm({ ...form, rationale: event.target.value })} />
      </label>
      {error && <ErrorState error={error} />}
      <div className="form-actions">
        <button className="button primary" disabled={saving}>{saving ? 'Отправляем…' : 'Отправить на проверку'}</button>
        <Link className="button" to="/relations">Отмена</Link>
      </div>
    </form>
  );
}
