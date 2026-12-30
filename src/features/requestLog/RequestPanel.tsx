import { useState, useSyncExternalStore } from 'react';
import { useServices } from '@/app/services';
import type { LogEntry } from '@/shared/api';

const STATUS: Record<LogEntry['status'], string> = { pending: 'ждём', ok: 'готово', aborted: 'отменён', error: 'ошибка' };

/** Панель для защиты: журнал запросов и управление условиями сети. В работе приложения не участвует. */
export function RequestPanel() {
  const { log, mock } = useServices();
  const entries = useSyncExternalStore(log.subscribe, log.getSnapshot);
  const [open, setOpen] = useState(false);
  const [, rerender] = useState(0);
  const change = (patch: Partial<NonNullable<typeof mock>['config']>) => {
    Object.assign(mock!.config, patch);
    rerender((n) => n + 1);
  };

  if (!open) return <button className="button request-toggle" onClick={() => setOpen(true)}>Журнал запросов</button>;
  return (
    <aside className="request-panel" aria-label="Журнал запросов">
      <header>
        <b>Журнал запросов</b>
        <span>
          <button className="button quiet" onClick={log.clear}>Очистить</button>
          <button className="button quiet" onClick={() => setOpen(false)}>Свернуть</button>
        </span>
      </header>
      {mock && (
        <div className="request-controls">
          <label>
            Задержка: {mock.config.latencyMs} мс
            <input type="range" min={0} max={3000} step={100} value={mock.config.latencyMs} onChange={(e) => change({ latencyMs: Number(e.target.value) })} />
          </label>
          <label className="check">
            <input type="checkbox" checked={mock.config.jitterMs > 0} onChange={(e) => change({ jitterMs: e.target.checked ? 2000 : 0 })} />
            Ответы приходят не по порядку
          </label>
          <label className="check">
            <input type="checkbox" checked={mock.config.failing} onChange={(e) => change({ failing: e.target.checked })} />
            Сервер отвечает ошибкой 503
          </label>
          <div>
            <button className="button" onClick={mock.expireSessions}>Завершить сессии</button>{' '}
            <button className="button" onClick={() => { mock.resetData(); window.location.reload(); }}>Сбросить данные</button>
          </div>
        </div>
      )}
      <ol>
        {entries.map(({ id, method, path, status, code, ms }) => (
          <li key={id} className={`log-${status}`}>
            <code>{method} {decodeURIComponent(path.replaceAll('+', ' '))}</code>
            <span>{STATUS[status]}{status === 'error' && code ? ` ${code}` : ''}{ms !== undefined && ` · ${ms} мс`}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}
