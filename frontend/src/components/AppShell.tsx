import { Button } from 'antd';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import type { User } from '../models/eventTracker';

interface AppShellProps {
  user: User | null;
  signingOut: boolean;
  onSignOut: () => void;
  children: ReactNode;
}

export function AppShell({ user, signingOut, onSignOut, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="wordmark" to="/" aria-label="EventTracker. Главная">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <strong>EventTracker</strong>
        </Link>
        <nav className="primary-nav" aria-label="Разделы приложения">
          {user?.role === 'ORGANIZER' ? (
            <>
              <NavLink to="/organizer" end>Мои мероприятия</NavLink>
              <NavLink to="/organizer/reports">Отчёты</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/events">Мероприятия</NavLink>
              {user && <NavLink to="/tickets">Мои билеты</NavLink>}
            </>
          )}
        </nav>
      </aside>
      <div className="app-workspace">
        <header className="workspace-header">
          {user ? (
            <>
              <div className="account">
                <span className="account-initial" aria-hidden="true">{user.fullName.charAt(0).toUpperCase()}</span>
                <div>
                  <strong>{user.fullName}</strong>
                  <span>{user.role === 'ORGANIZER' ? 'Организатор' : 'Посетитель'}</span>
                </div>
              </div>
              <Button className="sign-out" onClick={onSignOut} loading={signingOut}>Выйти</Button>
            </>
          ) : (
            <Link className="ant-btn ant-btn-default" to="/login">Войти</Link>
          )}
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
