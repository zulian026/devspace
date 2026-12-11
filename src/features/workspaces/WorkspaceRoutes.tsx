import { Link, Navigate, Outlet, useParams } from 'react-router';
import { workspacePath } from '../../shared/lib/workspace-path';
import { ErrorState } from '../../shared/ui/States';
import {
  useWorkspaceDeletionSucceeded,
  useWorkspaceSelection,
} from './workspace-state';
import { workspaceErrorMessage } from './workspace-service';

export function WorkspaceLoading() {
  return (
    <p role="status" className="text-secondary">
      Loading workspaces…
    </p>
  );
}

export function WorkspaceLoadError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <ErrorState
      title="Workspaces could not be loaded"
      description={workspaceErrorMessage(error)}
      onRetry={retry}
    />
  );
}

export function WorkspaceEntry({ section = '' }: { section?: string }) {
  const { list, fallback } = useWorkspaceSelection();
  if (list.isPending) return <WorkspaceLoading />;
  if (list.isError)
    return (
      <WorkspaceLoadError
        error={list.error}
        retry={() => void list.refetch()}
      />
    );
  return (
    <Navigate
      replace
      to={fallback ? workspacePath(fallback.id) + section : '/onboarding'}
    />
  );
}

export function WorkspaceRoute() {
  const { workspaceId } = useParams();
  const { list, active } = useWorkspaceSelection();
  const deleted = useWorkspaceDeletionSucceeded(workspaceId ?? '');
  // Removing the cached row can unmount the confirmation form before the mutation settles.
  if (deleted) return <Navigate replace to="/" />;
  if (list.isPending) return <WorkspaceLoading />;
  if (list.isError)
    return (
      <WorkspaceLoadError
        error={list.error}
        retry={() => void list.refetch()}
      />
    );
  if (!active || active.id !== workspaceId) {
    return (
      <section className="max-w-xl">
        <h1 className="ds-page-heading">Workspace unavailable</h1>
        <p className="mt-2 text-secondary">
          Choose a workspace you can access.
        </p>
        <Link
          className="mt-4 inline-block text-accent-text underline"
          to="/workspaces"
        >
          Manage workspaces
        </Link>
      </section>
    );
  }
  return <Outlet context={active} />;
}
