import type { RelationStatus, RequestError } from '../api';
import { STATUS_LABELS } from '../lib/labels';

export { SearchField } from './SearchField';

export function Spinner({ label }: { label: string }) {
  return <span className="spinner" role="status">{label}</span>;
}

export function ErrorState({ error, onRetry }: { error: RequestError | null; onRetry?: () => void }) {
  return (
    <div className="error-state" role="alert">
      <span>{error?.message ?? 'Неизвестная ошибка'}</span>
      {onRetry && <button className="button" onClick={onRetry}>Повторить</button>}
    </div>
  );
}

export function StatusBadge({ status }: { status: RelationStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>;
}

export function FilterSelect({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: ReadonlyArray<readonly [value: string, label: string]>;
  onChange: (value: string) => void;
}) {
  const known = options.some(([option]) => option === value);
  return (
    <label className="field">
      {label}
      <select value={known ? value : ''} onChange={(event) => onChange(event.target.value)}>
        <option value="">Все</option>
        {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
      </select>
    </label>
  );
}
