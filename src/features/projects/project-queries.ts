import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useLocation } from 'react-router';
import { useAuth } from '../auth/session';
import { isWorkspaceId } from '../../shared/lib/workspace-path';
import type { Project, ProjectInput, ProjectStatus } from './project-model';
import {
  ProjectError,
  projectService,
  retryProjectQuery,
} from './project-service';

const scope = (owner: string | null, workspace: string) =>
  ['projects', owner, workspace] as const;
export const projectKeys = {
  scope,
  list: (owner: string | null, workspace: string) =>
    [...scope(owner, workspace), 'list'] as const,
  detail: (owner: string | null, workspace: string, id: string) =>
    [...scope(owner, workspace), 'detail', id] as const,
};

function useAccount() {
  const { client, state } = useAuth();
  return {
    client,
    owner: state.status === 'authenticated' ? state.user.id : null,
  };
}

export function useProjects(workspace: string) {
  const { client, owner } = useAccount();
  return useQuery({
    queryKey: projectKeys.list(owner, workspace),
    enabled: Boolean(client && owner && isWorkspaceId(workspace)),
    queryFn: ({ signal }) => {
      if (!client || !owner) throw new ProjectError('session');
      return projectService.list(client, workspace, signal);
    },
    retry: retryProjectQuery,
  });
}

export function useProject(workspace: string, id: string, enabled: boolean) {
  const { client, owner } = useAccount();
  return useQuery({
    queryKey: projectKeys.detail(owner, workspace, id),
    enabled:
      enabled &&
      Boolean(client && owner && isWorkspaceId(workspace) && isWorkspaceId(id)),
    queryFn: ({ signal }) => {
      if (!client || !owner) throw new ProjectError('session');
      return projectService.detail(client, workspace, id, signal);
    },
    retry: retryProjectQuery,
  });
}

const deletionKey = (
  owner: string | null,
  workspace: string,
  id: string,
  location: string,
) => [...scope(owner, workspace), 'delete', id, location] as const;

export function useProjectDeletion(workspace: string, id: string) {
  const { owner } = useAccount();
  const { key } = useLocation();
  return useMutationState({
    filters: {
      mutationKey: deletionKey(owner, workspace, id, key),
      exact: true,
    },
    select: ({ state }) => state.status,
  }).at(-1);
}

type Change =
  | { kind: 'create'; input: ProjectInput }
  | { kind: 'edit'; id: string; input: ProjectInput }
  | { kind: 'status'; id: string; status: ProjectStatus }
  | { kind: 'delete'; id: string };

export function useProjectMutation(workspace: string, deletingId?: string) {
  const { owner, client } = useAccount();
  const cache = useQueryClient();
  const { key } = useLocation();
  const list = projectKeys.list(owner, workspace);
  return useMutation({
    ...(deletingId && {
      mutationKey: deletionKey(owner, workspace, deletingId, key),
    }),
    mutationFn: async (change: Change) => {
      if (!client || !owner || !isWorkspaceId(workspace))
        throw new ProjectError('session');
      if (change.kind === 'create')
        return projectService.create(client, owner, workspace, change.input);
      if (!isWorkspaceId(change.id)) throw new ProjectError('unavailable');
      if (change.kind === 'delete')
        return projectService.remove(client, owner, workspace, change.id);
      return projectService.update(
        client,
        owner,
        workspace,
        change.id,
        change.kind === 'status' ? { status: change.status } : change.input,
      );
    },
    onSuccess: async (saved) => {
      const id = typeof saved === 'string' ? saved : saved.id;
      const detail = projectKeys.detail(owner, workspace, id);
      await Promise.all([
        cache.cancelQueries({ queryKey: list, exact: true }),
        cache.cancelQueries({ queryKey: detail, exact: true }),
      ]);
      if (!cache.getQueryState(list) && !cache.getQueryState(detail)) return;
      cache.setQueryData<Project[]>(list, (rows) => {
        if (!rows) return undefined;
        if (typeof saved === 'string')
          return rows.filter((row) => row.id !== id);
        return rows.some((row) => row.id === id)
          ? rows.map((row) => (row.id === id ? saved : row))
          : [...rows, saved];
      });
      if (typeof saved === 'string')
        cache.removeQueries({ queryKey: detail, exact: true });
      else cache.setQueryData(detail, saved);
      void cache.invalidateQueries({ queryKey: list, exact: true });
    },
  });
}
