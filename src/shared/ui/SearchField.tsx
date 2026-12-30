import { useDebouncedParam } from '../hooks/useDebouncedParam';

export function SearchField({ label, placeholder }: { label: string; placeholder: string }) {
  const [text, setText] = useDebouncedParam('q');
  return (
    <label className="field grow">
      {label}
      <input type="search" value={text} placeholder={placeholder} onChange={(event) => setText(event.target.value)} />
    </label>
  );
}
