import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, type BrowserClient } from '../../shared/lib/supabase/client';
import {
  AuthContext,
  recoveryUser,
  rememberRecovery,
  type AuthState,
} from './session';

export function AuthProvider({
  children,
  client = supabase,
}: {
  children: ReactNode;
  client?: BrowserClient | null | undefined;
}) {
  const [state, setState] = useState<AuthState>({ status: 'initializing' });

  useEffect(() => {
    if (!client) return;
    let active = true;
    let changed = false;
    let recovery = recoveryUser();

    function publish(session: Session | null, sessionEnded = false) {
      if (!session) {
        recovery = null;
        rememberRecovery(null);
        setState({
          status: 'signed-out',
          reason: sessionEnded ? 'session-ended' : 'no-session',
        });
        return;
      }
      const user = { id: session.user.id, email: session.user.email ?? '' };
      const status = recovery === user.id ? 'recovery' : 'authenticated';
      setState((previous) => {
        if (
          previous.status === status &&
          previous.user.id === user.id &&
          previous.user.email === user.email
        )
          return previous;
        return { status, user };
      });
    }

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (!active || event === 'INITIAL_SESSION') return;
      changed = true;
      if (event === 'PASSWORD_RECOVERY' && session) {
        recovery = session.user.id;
        rememberRecovery(recovery);
      }
      publish(session, event === 'SIGNED_OUT');
    });

    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || changed) return;
        if (error) setState({ status: 'error' });
        else publish(data.session);
      })
      .catch(() => {
        if (active && !changed) setState({ status: 'error' });
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [client]);

  return (
    <AuthContext
      value={{ state: client ? state : { status: 'unavailable' }, client }}
    >
      {children}
    </AuthContext>
  );
}
