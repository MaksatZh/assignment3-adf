import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { login } from '@/features/auth/authSlice';
import { PERMISSION_LABELS, ROLE_LABELS, ROLE_PERMISSIONS, ROLES } from '@/shared/access/permissions';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { ErrorState } from '@/shared/ui';

export function LoginPage() {
  useDocumentTitle('Вход');
  const dispatch = useAppDispatch();
  const { user, login: request, endedBy } = useAppSelector((state) => state.auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';

  if (user) return <Navigate to={from} replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void dispatch(login({ email, password }));
  };
  const loading = request.status === 'loading';

  return (
    <div className="login">
      <h1>Онтология «Толық адам»</h1>
      <p>Исследователи предлагают связи между понятиями, эксперты их проверяют.</p>
      {endedBy === 'expired' && <p className="notice" role="status">Сессия завершена. Войдите снова, и вы вернётесь на ту же страницу.</p>}
      <form className="form panel" onSubmit={submit}>
        <label>Email<input type="email" value={email} autoComplete="username" required onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Пароль<input type="password" value={password} autoComplete="current-password" required onChange={(e) => setPassword(e.target.value)} /></label>
        {request.status === 'failed' && <ErrorState error={request.error} />}
        <button className="button primary" disabled={loading}>{loading ? 'Входим…' : 'Войти'}</button>
      </form>
      <h2>Демонстрационный вход</h2>
      <div className="demo-roles">
        {ROLES.map((role) => (
          <button key={role} className="demo-role" disabled={loading} onClick={() => dispatch(login({ email: `${role}@abai.demo`, password: 'demo' }))}>
            <b>{ROLE_LABELS[role]}</b>
            <small>{ROLE_PERMISSIONS[role].map((permission) => PERMISSION_LABELS[permission]).join(', ')}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
