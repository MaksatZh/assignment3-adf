import { useEffect, useState } from 'react';
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { Can } from '@/features/auth/guards';
import { UserMenu } from '@/features/auth/UserMenu';
import { RequestPanel } from '@/features/requestLog/RequestPanel';
import type { Permission } from '@/shared/access/permissions';

const NAVIGATION: ReadonlyArray<{ module: string; label: string; permission: Permission }> = [
  { module: 'concepts', label: 'Понятия', permission: 'ontology:read' },
  { module: 'relations', label: 'Связи', permission: 'ontology:read' },
  { module: 'review', label: 'Проверка', permission: 'relation:review' },
  { module: 'admin', label: 'Администрирование', permission: 'user:manage' },
];

const moduleOf = (pathname: string) => pathname.split('/')[1];

/** Запоминает фильтры каждого раздела, чтобы вернуться из другого раздела к тому же списку. */
function useModuleSearch(): Record<string, string> {
  const { pathname, search } = useLocation();
  const [saved, setSaved] = useState<Record<string, string>>({});
  const module = moduleOf(pathname);
  useEffect(() => {
    setSaved((previous) => (previous[module] === search ? previous : { ...previous, [module]: search }));
  }, [module, search]);
  return saved;
}

export function AppLayout() {
  const savedSearch = useModuleSearch();
  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">Толық адам</span>
        <nav aria-label="Основное меню">
          {NAVIGATION.map(({ module, label, permission }) => (
            <Can key={module} permission={permission}>
              <NavLink to={{ pathname: `/${module}`, search: savedSearch[module] ?? '' }}>{label}</NavLink>
            </Can>
          ))}
        </nav>
        <UserMenu />
      </header>
      <p className="data-note">Учебные данные: связи сгенерированы случайно и не являются утверждениями Абая.</p>
      <main>
        <Outlet />
      </main>
      <RequestPanel />
      {/* Прокрутка хранится для раздела: открытие карточки рядом со списком не сдвигает страницу. */}
      <ScrollRestoration getKey={({ pathname }) => moduleOf(pathname)} />
    </div>
  );
}
