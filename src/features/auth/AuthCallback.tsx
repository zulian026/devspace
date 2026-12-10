import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import type { BrowserClient } from '../../shared/lib/supabase/client';
import { AuthUnavailable } from './access';
import { useAuth } from './session';

type Result = 'exchanged' | 'invalid';

async function exchange(
  client: BrowserClient,
  params: URLSearchParams,
): Promise<Result> {
  const code = params.get('code');
  const flowId = params.get('sb_flow_id');
  if (!code || params.has('error') || params.has('error_code'))
    return 'invalid';
  try {
    const { data, error } = await client.auth.exchangeCodeForSession(
      code,
      flowId === null ? undefined : { flowId },
    );
    if (error || !data.session) return 'invalid';
    return 'exchanged';
  } catch {
    return 'invalid';
  }
}

export function AuthCallback() {
  const { client, state } = useAuth();
  const callbackParams = useRef<URLSearchParams | null>(null);
  const request = useRef<Promise<Result> | null>(null);
  const [result, setResult] = useState<Result>();
  const ready =
    state.status !== 'initializing' &&
    state.status !== 'error' &&
    state.status !== 'unavailable';
  useEffect(() => {
    document.title = 'Authentication callback | DevSpace';
    callbackParams.current ??= new URL(window.location.href).searchParams;
    window.history.replaceState(window.history.state, '', '/auth/callback');
  }, []);

  useEffect(() => {
    if (!client || !ready || !callbackParams.current) return;
    let active = true;
    request.current ??= exchange(client, callbackParams.current);
    void request.current.then((value) => {
      if (active) setResult(value);
    });
    return () => {
      active = false;
    };
  }, [client, ready]);

  if (!client || state.status === 'error') return <AuthUnavailable />;
  if (result === 'exchanged' && state.status === 'recovery')
    return <Navigate to="/reset-password" replace />;
  if (result === 'exchanged' && state.status === 'authenticated')
    return <Navigate to="/" replace />;
  if (
    result === 'invalid' ||
    (result === 'exchanged' && state.status === 'signed-out')
  )
    return (
      <>
        <h1 className="ds-page-heading">This link could not be verified</h1>
        <p role="alert" className="mt-2">
          It may be expired, already used, or opened in a different browser.
          Request a new link here.
        </p>
        <div className="mt-4 flex flex-wrap gap-4">
          <Link className="text-accent-text underline" to="/verify-email">
            Verify email
          </Link>
          <Link className="text-accent-text underline" to="/forgot-password">
            Reset password
          </Link>
        </div>
      </>
    );
  return <p role="status">Verifying your link…</p>;
}
