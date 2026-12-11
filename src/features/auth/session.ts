import { createContext, useContext } from 'react';
import type { BrowserClient } from '../../shared/lib/supabase/client';

export type Identity = { id: string; email: string };
export type AuthState =
  | { status: 'initializing' | 'unavailable' | 'error' }
  | { status: 'signed-out'; reason: 'no-session' | 'session-ended' }
  | { status: 'authenticated' | 'recovery'; user: Identity };

export const AuthContext = createContext<{
  state: AuthState;
  client: BrowserClient | null;
} | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is required.');
  return value;
}

const recoveryKey = 'devspace.auth.recovery-user';

export function recoveryUser() {
  try {
    return localStorage.getItem(recoveryKey);
  } catch {
    return null;
  }
}

export function rememberRecovery(id: string | null) {
  try {
    if (id) localStorage.setItem(recoveryKey, id);
    else localStorage.removeItem(recoveryKey);
  } catch {
    // The active recovery flow remains in React state if browser storage is unavailable.
  }
}
