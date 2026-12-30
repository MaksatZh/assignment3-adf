import { Link, useRouteError } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { PERMISSION_LABELS, ROLE_LABELS, type Permission } from '@/shared/access/permissions';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export function ForbiddenPage({ permission }: { permission: Permission }) {
  useDocumentTitle('Нет доступа');
  const role = useAppSelector((state) => state.auth.user?.role);
  return (
    <section className="system-page">
      <p className="code">403</p>
      <h1>Нет доступа к этому разделу</h1>
      <p>Нужно право «{PERMISSION_LABELS[permission]}». У роли «{role && ROLE_LABELS[role]}» его нет.</p>
      <Link className="button primary" to="/">На главную</Link>
    </section>
  );
}

export function NotFoundPage() {
  useDocumentTitle('Страница не найдена');
  return (
    <section className="system-page">
      <p className="code">404</p>
      <h1>Страница не найдена</h1>
      <p>Проверьте адрес или вернитесь на главную.</p>
      <Link className="button primary" to="/">На главную</Link>
    </section>
  );
}

/** Сюда попадают ошибки отрисовки и сбой загрузки файла страницы. */
export function RouteErrorPage() {
  const error = useRouteError();
  console.error(error);
  return (
    <section className="system-page" role="alert">
      <h1>Раздел не открылся</h1>
      <p>Возможно, прервалась связь при загрузке. Обновите страницу.</p>
      <button className="button primary" onClick={() => window.location.reload()}>Обновить</button>
    </section>
  );
}
