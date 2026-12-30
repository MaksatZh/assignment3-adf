import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import { HomeRedirect, RequireAuth, RequirePermission } from '@/features/auth/guards';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage, RouteErrorPage } from '@/pages/SystemPages';
import { Spinner } from '@/shared/ui';
import { AppLayout } from './layout/AppLayout';

/**
 * Страница грузится отдельным файлом и только при отрисовке. Защита стоит выше по дереву,
 * поэтому код закрытого раздела пользователь без прав даже не скачивает.
 */
function lazyPage(load: () => Promise<{ default: ComponentType }>): ReactNode {
  const Page = lazy(load);
  return (
    <Suspense fallback={<Spinner label="Загружаем раздел…" />}>
      <Page />
    </Suspense>
  );
}

const relationDetail = lazyPage(() => import('@/pages/RelationPage'));

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: '/',
        element: <AppLayout />,
        children: [
          {
            // Ошибка внутри страницы не ломает общий каркас: меню остаётся на месте.
            errorElement: <RouteErrorPage />,
            children: [
              { index: true, element: <HomeRedirect /> },
              {
                path: 'concepts',
                element: lazyPage(() => import('@/pages/ConceptsPage')),
                children: [
                  { index: true, element: lazyPage(() => import('@/pages/OntologyMapPage')) },
                  {
                    path: ':conceptId',
                    element: lazyPage(() => import('@/pages/ConceptPage')),
                    children: [
                      { index: true, element: lazyPage(() => import('@/pages/ConceptOverviewPage')) },
                      { path: 'relations', element: lazyPage(() => import('@/pages/ConceptRelationsPage')) },
                    ],
                  },
                ],
              },
              {
                path: 'relations',
                element: lazyPage(() => import('@/pages/RelationsPage')),
                children: [{ path: ':relationId', element: relationDetail }],
              },
              {
                element: <RequirePermission permission="relation:propose" />,
                children: [{ path: 'relations/new', element: lazyPage(() => import('@/pages/ProposePage')) }],
              },
              {
                element: <RequirePermission permission="relation:review" />,
                children: [
                  {
                    path: 'review',
                    element: lazyPage(() => import('@/pages/ReviewPage')),
                    children: [{ path: ':relationId', element: lazyPage(() => import('@/pages/ReviewRelationPage')) }],
                  },
                ],
              },
              {
                path: 'admin',
                element: <RequirePermission permission="user:manage" />,
                children: [
                  {
                    element: lazyPage(() => import('@/pages/admin/AdminPage')),
                    children: [
                      { index: true, element: <Navigate to="users" replace /> },
                      { path: 'users', element: lazyPage(() => import('@/pages/admin/UsersPage')) },
                      {
                        element: <RequirePermission permission="section:manage" />,
                        children: [{ path: 'sections', element: lazyPage(() => import('@/pages/admin/SectionsPage')) }],
                      },
                    ],
                  },
                ],
              },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
];

export const routerFuture = {
  v7_relativeSplatPath: true,
  v7_fetcherPersist: true,
  v7_normalizeFormMethod: true,
  v7_partialHydration: true,
  v7_skipActionErrorRevalidation: true,
};
