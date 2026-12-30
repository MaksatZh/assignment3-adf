import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export const DEBOUNCE_MS = 350;

/**
 * Поле ввода, связанное с параметром адреса. Символ виден сразу, а в адрес (и в запрос)
 * текст попадает, когда пользователь остановился на DEBOUNCE_MS. Кнопка «Назад» обновляет поле.
 */
export function useDebouncedParam(key: string) {
  const [params, setParams] = useSearchParams();
  const urlValue = params.get(key) ?? '';
  const [text, setText] = useState(urlValue);
  /** Последнее значение адреса, о котором поле уже знает. */
  const synced = useRef(urlValue);

  useEffect(() => {
    if (urlValue === synced.current) return;
    synced.current = urlValue;
    setText(urlValue);
  }, [urlValue]);

  useEffect(() => {
    const value = text.trim();
    if (value === synced.current) return;
    const timer = setTimeout(() => {
      synced.current = value;
      const next = new URLSearchParams(params);
      if (value) next.set(key, value);
      else next.delete(key);
      next.delete('page');
      // replace: каждая пауза при наборе не должна становиться отдельным шагом истории.
      setParams(next, { replace: true });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, key, params, setParams]);

  return [text, setText] as const;
}
