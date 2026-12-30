export type LogStatus = 'pending' | 'ok' | 'aborted' | 'error';

export interface LogEntry {
  id: number;
  method: string;
  path: string;
  status: LogStatus;
  code?: number;
  ms?: number;
}

const LIMIT = 40;

/** Журнал запросов для демонстрации: показывает, что ушло в сеть, что отменено и что завершилось ошибкой. */
export class RequestLog {
  private entries: readonly LogEntry[] = [];
  private listeners = new Set<() => void>();
  private nextId = 1;

  start(method: string, path: string) {
    const id = this.nextId++;
    const startedAt = performance.now();
    this.set([{ id, method, path, status: 'pending' as const }, ...this.entries].slice(0, LIMIT));
    return (status: LogStatus, code?: number) => {
      const ms = Math.round(performance.now() - startedAt);
      this.set(this.entries.map((entry) => (entry.id === id ? { ...entry, status, code, ms } : entry)));
    };
  }

  clear = () => this.set([]);
  getSnapshot = () => this.entries;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  private set(entries: readonly LogEntry[]) {
    this.entries = entries;
    this.listeners.forEach((listener) => listener());
  }
}
