import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { useAuth } from '../../features/auth/session';

function AccountCache() {
  const [cache] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, gcTime: 5 * 60_000, retry: false },
          mutations: { retry: false, networkMode: 'always' },
        },
      }),
  );

  useEffect(() => () => cache.clear(), [cache]);

  return (
    <QueryClientProvider client={cache}>
      <Outlet />
    </QueryClientProvider>
  );
}

export function AccountQueries() {
  const { state } = useAuth();
  return state.status === 'authenticated' ? (
    <AccountCache key={state.user.id} />
  ) : null;
}
