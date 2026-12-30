import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { ROLE_LABELS } from '@/shared/access/permissions';
import { loggedOut } from './authSlice';

export function UserMenu() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  if (!user) return null;
  return (
    <div className="user-menu">
      <span>{user.name}</span>
      <span className={`role role-${user.role}`}>{ROLE_LABELS[user.role]}</span>
      <button className="button quiet" onClick={() => dispatch(loggedOut())}>Выйти</button>
    </div>
  );
}
