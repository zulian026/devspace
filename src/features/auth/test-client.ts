import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { vi } from 'vitest';
import type { BrowserClient } from '../../shared/lib/supabase/client';

export function sessionFor(id = 'user-a') {
  return {
    access_token: 'test-access-token',
    refresh_token: 'test-refresh-token',
    token_type: 'bearer',
    expires_in: 3600,
    user: {
      id,
      email: `${id}@example.test`,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: '2026-12-10',
    },
  } satisfies Session;
}

export function testClient(session: Session | null = null) {
  const listeners = new Set<
    (event: AuthChangeEvent, session: Session | null) => void
  >();
  function emit(event: AuthChangeEvent, next: Session | null) {
    for (const listener of listeners) listener(event, next);
  }
  const auth = {
    getSession: vi.fn(async () => ({ data: { session }, error: null })),
    onAuthStateChange: vi.fn(
      (listener: (event: AuthChangeEvent, session: Session | null) => void) => {
        listeners.add(listener);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                listeners.delete(listener);
              },
            },
          },
        };
      },
    ),
    signInWithPassword: vi.fn(async () => {
      emit('SIGNED_IN', sessionFor());
      return { error: null as { code: string } | null };
    }),
    signOut: vi.fn(async () => {
      emit('SIGNED_OUT', null);
      return { error: null };
    }),
    signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
    resend: vi.fn(async () => ({ error: null })),
    resetPasswordForEmail: vi.fn(async () => ({ error: null })),
    updateUser: vi.fn(async () => ({
      error: null,
    })),
    exchangeCodeForSession: vi.fn(async () => {
      const next = sessionFor();
      emit('SIGNED_IN', next);
      return {
        data: { session: next },
        error: null as { code: string } | null,
      };
    }),
  };
  const loadProfile = vi.fn<
    (
      id: string,
    ) => Promise<{ data: { display_name: string } | null; error: null }>
  >(async () => ({
    data: { display_name: 'Sample Developer' },
    error: null,
  }));
  const saveProfile = vi.fn<
    (
      name: string,
      id: string,
    ) => Promise<{ data: { display_name: string }; error: null }>
  >(async (name) => ({
    data: { display_name: name },
    error: null,
  }));
  const from = vi.fn(() => ({
    select: () => ({
      eq: (_field: string, id: string) => ({
        abortSignal: () => ({ maybeSingle: () => loadProfile(id) }),
      }),
    }),
    update: ({ display_name }: { display_name: string }) => ({
      eq: (_field: string, id: string) => ({
        select: () => ({
          abortSignal: () => ({
            maybeSingle: () => saveProfile(display_name, id),
          }),
        }),
      }),
    }),
  }));
  return {
    client: { auth, from } as unknown as BrowserClient,
    auth,
    emit,
    loadProfile,
    saveProfile,
  };
}
