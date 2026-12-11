import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { safeDestination } from './validation';
import { ProfileProvider } from './ProfileProvider';
import { useAuth } from './session';

export function AuthUnavailable() {
  const { state } = useAuth();
  const unavailable = state.status === 'unavailable';
  const title = unavailable
    ? 'Authentication setup required'
    : 'Authentication unavailable';
  useEffect(() => {
    document.title = `${title} | DevSpace`;
  }, [title]);
  return (
    <div className="mx-auto max-w-lg px-5 py-12">
      <h1 className="ds-page-heading">{title}</h1>
      <p role="alert" className="mt-2 text-secondary">
        {unavailable
          ? 'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to valid development project values, then restart DevSpace.'
          : 'The session could not be restored. Reload the page to try again.'}
      </p>
    </div>
  );
}

export function RequireAuth() {
  const { state, client } = useAuth();
  const { pathname } = useLocation();
  if (state.status === 'initializing')
    return (
      <p role="status" className="p-5">
        Restoring your session…
      </p>
    );
  if (state.status === 'authenticated' && client)
    return (
      <ProfileProvider key={state.user.id} client={client} id={state.user.id}>
        <Outlet />
      </ProfileProvider>
    );
  if (state.status === 'recovery')
    return <Navigate to="/reset-password" replace />;
  if (state.status === 'signed-out')
    return (
      <Navigate
        to="/login"
        replace
        state={
          state.reason === 'no-session'
            ? { from: safeDestination(pathname) }
            : null
        }
      />
    );
  return <AuthUnavailable />;
}

export function GuestOnly() {
  const { state } = useAuth();
  const location = useLocation();
  if (state.status === 'initializing')
    return <p role="status">Restoring your session…</p>;
  if (state.status === 'authenticated')
    return <Navigate to={safeDestination(location.state?.from)} replace />;
  if (state.status === 'recovery')
    return <Navigate to="/reset-password" replace />;
  if (state.status === 'signed-out') return <Outlet />;
  return <AuthUnavailable />;
}
