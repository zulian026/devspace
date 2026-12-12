import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { vi } from 'vitest';
import type {
  Workspace,
  WorkspaceInput,
} from '../workspaces/workspace-service';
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

export const sampleWorkspace = {
  id: 'a1000000-0000-4000-8000-000000000001',
  name: 'Your developer workspace',
  description: 'Everything developers need, in one workspace.',
  preferred_task_view: 'list',
} satisfies Workspace;

export function testClient(session: Session | null = null) {
  const listeners = new Set<
    (event: AuthChangeEvent, session: Session | null) => void
  >();
  function emit(event: AuthChangeEvent, next: Session | null) {
    session = next;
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
  const workspaces = new Map<string, Workspace[]>([
    ['user-a', [sampleWorkspace]],
  ]);
  let sequence = 10;
  type ListResult = {
    data: Workspace[] | null;
    error: { code: string } | null;
    status: number;
  };
  type WriteResult = {
    data: Workspace | { id: string } | null;
    error: { code: string } | null;
    status: number;
  };
  const listWorkspaces = vi.fn(
    async (owner: string, signal: AbortSignal): Promise<ListResult> => {
      signal.throwIfAborted();
      return { data: workspaces.get(owner) ?? [], error: null, status: 200 };
    },
  );
  const writeWorkspace = vi.fn(
    async (
      operation: string,
      owner: string,
      id: string | undefined,
      values?: WorkspaceInput,
    ): Promise<WriteResult> => {
      const rows = workspaces.get(owner) ?? [];
      if (operation === 'insert' && values) {
        const created: Workspace = {
          ...values,
          id: 'a1000000-0000-4000-8000-' + String(++sequence).padStart(12, '0'),
          preferred_task_view: values.preferred_task_view ?? 'list',
        };
        workspaces.set(owner, [...rows, created]);
        return { data: created, error: null, status: 201 };
      }
      const current = rows.find((workspace) => workspace.id === id);
      if (!current) return { data: null, error: null, status: 200 };
      if (operation === 'delete') {
        workspaces.set(
          owner,
          rows.filter((workspace) => workspace.id !== id),
        );
        return { data: { id: current.id }, error: null, status: 200 };
      }
      const changed = values
        ? {
            ...current,
            name: values.name,
            description: values.description,
            preferred_task_view:
              values.preferred_task_view ?? current.preferred_task_view,
          }
        : current;
      workspaces.set(
        owner,
        rows.map((workspace) => (workspace.id === id ? changed : workspace)),
      );
      return { data: changed, error: null, status: 200 };
    },
  );

  function workspaceWrite(operation: string, values?: WorkspaceInput) {
    let id: string | undefined;
    let owner: string | undefined;
    const builder = {
      eq(field: string, value: string) {
        if (field === 'owner_id') owner = value;
        else id = value;
        return builder;
      },
      select: () => builder,
      single: () => builder,
      maybeSingle: () => builder,
      setHeader: (header: string, value: string) => {
        if (header !== 'Authorization' || value !== 'Bearer test-access-token')
          throw new Error('Missing session header');
        return writeWorkspace(
          operation,
          owner ?? session?.user.id ?? '',
          id,
          values,
        );
      },
    };
    return builder;
  }

  const emptyProjects = {
    eq: () => emptyProjects,
    order: () => emptyProjects,
    limit: () => emptyProjects,
    abortSignal: () => Promise.resolve({ data: [], status: 200, error: null }),
  };
  const from = vi.fn((table: string) => {
    if (table === 'projects') return { select: () => emptyProjects };
    return table === 'workspaces'
      ? {
          select: () => ({
            eq: (_field: string, owner: string) => ({
              order: () => ({
                order: () => ({
                  abortSignal: (signal: AbortSignal) =>
                    listWorkspaces(owner, signal),
                }),
              }),
            }),
          }),
          insert: (values: WorkspaceInput) => workspaceWrite('insert', values),
          update: (values: WorkspaceInput) => workspaceWrite('update', values),
          delete: () => workspaceWrite('delete'),
        }
      : {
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
        };
  });
  return {
    client: { auth, from } as unknown as BrowserClient,
    auth,
    emit,
    loadProfile,
    saveProfile,
    workspaces,
    listWorkspaces,
    writeWorkspace,
  };
}
