import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../auth/session';
import { isWorkspaceId } from '../../shared/lib/workspace-path';
import {
  retryWorkspaceQuery,
  WorkspaceError,
  workspaceService,
  type Workspace,
  type WorkspaceInput,
} from './workspace-service';

const listKey = (owner: string | null) => ['workspaces', owner] as const;
const storageKey = (owner: string) => 'devspace.workspace.' + owner;
const deletionKey = (locationKey: string, workspaceId: string) =>
  ['workspace-deletion', locationKey, workspaceId] as const;

function savedSelection(owner: string) {
  try {
    return localStorage.getItem(storageKey(owner));
  } catch {
    return null;
  }
}

function saveSelection(owner: string, id: string | null) {
  try {
    if (id) localStorage.setItem(storageKey(owner), id);
    else localStorage.removeItem(storageKey(owner));
  } catch {
    // Direct links and deterministic fallback remain available.
  }
}

export function useWorkspaceSelection() {
  const { state, client } = useAuth();
  const owner = state.status === 'authenticated' ? state.user.id : null;
  const { pathname } = useLocation();
  const list = useQuery({
    queryKey: listKey(owner),
    enabled: Boolean(client && owner),
    queryFn: ({ signal }) => {
      if (!client || !owner) throw new WorkspaceError('auth');
      return workspaceService.list(client, owner, signal);
    },
    retry: retryWorkspaceQuery,
  });
  const requestedId = /^\/w\/([^/]+)/.exec(pathname)?.[1];
  const saved = owner ? savedSelection(owner) : null;
  const fallback =
    list.data?.find((workspace) => workspace.id === saved) ?? list.data?.[0];
  const active =
    requestedId === undefined
      ? fallback
      : list.data?.find(
          (workspace) =>
            isWorkspaceId(requestedId) && workspace.id === requestedId,
        );
  const activeId = active?.id;
  const success = list.isSuccess;

  useEffect(() => {
    if (!owner || !success) return;
    if (requestedId && activeId) saveSelection(owner, activeId);
    else if (saved && fallback?.id !== saved) saveSelection(owner, null);
  }, [activeId, fallback?.id, owner, requestedId, saved, success]);

  return { list, active, fallback };
}

type Change =
  | { operation: 'create'; input: WorkspaceInput }
  | { operation: 'update'; id: string; input: WorkspaceInput }
  | { operation: 'remove'; id: string };

export function useWorkspaceDeletionSucceeded(workspaceId: string) {
  const location = useLocation();
  return (
    useMutationState({
      filters: {
        mutationKey: deletionKey(location.key, workspaceId),
        exact: true,
        status: 'success',
      },
      select: () => true,
    }).length > 0
  );
}

export function useWorkspaceMutation(deletingWorkspaceId?: string) {
  const { state, client } = useAuth();
  const location = useLocation();
  const owner = state.status === 'authenticated' ? state.user.id : null;
  const cache = useQueryClient();
  const key = listKey(owner);

  return useMutation({
    ...(deletingWorkspaceId && {
      mutationKey: deletionKey(location.key, deletingWorkspaceId),
    }),
    mutationFn: async (change: Change) => {
      if (!client || !owner) throw new WorkspaceError('auth');
      switch (change.operation) {
        case 'create':
          return workspaceService.create(client, owner, change.input);
        case 'update':
          return workspaceService.update(
            client,
            owner,
            change.id,
            change.input,
          );
        case 'remove':
          return workspaceService.remove(client, owner, change.id);
      }
    },
    onSuccess: async (result, change) => {
      await cache.cancelQueries({ queryKey: key, exact: true });
      // A cleared account cache must stay empty when an old request completes.
      if (!owner || !cache.getQueryState(key)) return;
      if (typeof result === 'string') {
        if (savedSelection(owner) === result) saveSelection(owner, null);
        cache.setQueryData<Workspace[]>(key, (list) =>
          list?.filter(({ id }) => id !== result),
        );
      } else {
        if (change.operation === 'create') saveSelection(owner, result.id);
        cache.setQueryData<Workspace[]>(key, (list = []) =>
          list.some(({ id }) => id === result.id)
            ? list.map((workspace) =>
                workspace.id === result.id ? result : workspace,
              )
            : [...list, result],
        );
      }
      void cache.invalidateQueries({ queryKey: key, exact: true });
    },
  });
}
