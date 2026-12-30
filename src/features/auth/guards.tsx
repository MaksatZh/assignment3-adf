import { useEffect, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { ForbiddenPage } from '@/pages/SystemPages';
import { can, type Permission } from '@/shared/access/permissions';
import { ErrorState, Spinner } from '@/shared/ui';
import { refreshSession } from './authSlice';

export const useCan = (permission: Permission): boolean =>
  useAppSelector(({ auth }) => auth.user !== null && can(auth.user.role, permission));

/** Показывает часть интерфейса только тем, у кого есть право. */
export function Can({ permission, children }: { permission: Permission; children: ReactNode }) {
  return useCan(permission) ? <>{children}</> : null;
}

/** Первая проверка: кто вошёл. Без сессии отправляет на вход и запоминает полный адрес вместе с фильтрами. */
export function RequireAuth() {
  const dispatch = useAppDispatch();
  const { user, session, endedBy } = useAppSelector((state) => state.auth);
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (session.status === 'idle') void dispatch(refreshSession());
  }, [dispatch, session.status]);

  if (user) return <Outlet />;
  if (session.status === 'failed') {
    return <div className="center-screen"><ErrorState error={session.error} onRetry={() => dispatch(refreshSession())} /></div>;
  }
  if (session.status !== 'succeeded') return <div className="center-screen"><Spinner label="Проверяем сессию…" /></div>;
  return <Navigate to="/login" replace state={endedBy === 'logout' ? null : { from: pathname + search }} />;
}

/** Вторая проверка: есть ли право. Адрес не меняется, вместо раздела показывается страница 403. */
export function RequirePermission({ permission }: { permission: Permission }) {
  return useCan(permission) ? <Outlet /> : <ForbiddenPage permission={permission} />;
}

/** Главная страница зависит от роли: каждый попадает туда, где работает чаще всего. */
export function HomeRedirect() {
  const canReview = useCan('relation:review');
  const canManage = useCan('user:manage');
  return <Navigate to={canManage ? '/admin/users' : canReview ? '/review' : '/concepts'} replace />;
}
