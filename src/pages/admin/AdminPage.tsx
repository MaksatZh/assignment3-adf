import { NavLink, Outlet } from 'react-router-dom';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function AdminPage() {
  useDocumentTitle('Администрирование');
  return (
    <>
      <header className="page-header"><h1>Администрирование</h1></header>
      <nav className="tabs" aria-label="Разделы администрирования">
        <NavLink to="users">Пользователи</NavLink>
        <NavLink to="sections">Разделы онтологии</NavLink>
      </nav>
      <Outlet />
    </>
  );
}
