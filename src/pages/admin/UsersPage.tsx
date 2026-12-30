import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { fetchUsers, updateUser } from '@/features/users/usersSlice';
import { ROLE_LABELS, ROLES, type Role } from '@/shared/access/permissions';
import type { RequestError, UserPatch } from '@/shared/api';
import { ErrorState, Spinner } from '@/shared/ui';

export default function UsersPage() {
  const dispatch = useAppDispatch();
  const { items, request } = useAppSelector((state) => state.users);
  const currentId = useAppSelector((state) => state.auth.user?.id);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<RequestError | null>(null);

  useEffect(() => {
    const users = dispatch(fetchUsers());
    return () => users.abort();
  }, [dispatch]);

  const update = async (id: string, patch: UserPatch) => {
    setSavingId(id);
    const result = await dispatch(updateUser({ id, patch }));
    setSavingId(null);
    setError(updateUser.rejected.match(result) ? (result.payload ?? null) : null);
  };

  if (request.status === 'failed') return <ErrorState error={request.error} onRetry={() => dispatch(fetchUsers())} />;
  if (items.length === 0) return <Spinner label="Загружаем пользователей…" />;
  return (
    <section className="panel">
      {error && <ErrorState error={error} />}
      <table>
        <thead><tr><th>Имя</th><th>Email</th><th>Роль</th><th>Доступ</th></tr></thead>
        <tbody>
          {items.map((user) => {
            // Собственную роль менять нельзя: иначе система может остаться без администратора.
            const locked = user.id === currentId || savingId !== null;
            return (
              <tr key={user.id}>
                <td>{user.name}{user.id === currentId && ' (вы)'}</td>
                <td>{user.email}</td>
                <td>
                  <select aria-label={`Роль: ${user.name}`} value={user.role} disabled={locked} onChange={(e) => update(user.id, { role: e.target.value as Role })}>
                    {ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                  </select>
                </td>
                <td>
                  <label className="check">
                    <input type="checkbox" checked={user.active} disabled={locked} aria-label={`Доступ: ${user.name}`} onChange={(e) => update(user.id, { active: e.target.checked })} />
                    {user.active ? 'Включён' : 'Отключён'}
                  </label>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
