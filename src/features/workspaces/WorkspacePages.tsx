import { Plus } from 'lucide-react';
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useOutletContext } from 'react-router';
import { workspacePath } from '../../shared/lib/workspace-path';
import { Button } from '../../shared/ui/Button';
import { Input, Label, Textarea } from '../../shared/ui/Fields';
import { useWorkspaceMutation, useWorkspaceSelection } from './workspace-state';
import { WorkspaceLoadError, WorkspaceLoading } from './WorkspaceRoutes';
import {
  workspaceErrorMessage,
  workspaceInput,
  type Workspace,
} from './workspace-service';

const linkStyle =
  'inline-flex min-h-9 items-center font-medium text-accent-text underline underline-offset-4';

function WorkspaceHeading({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 min-w-0">
      <h1 className="ds-page-heading wrap-anywhere">{title}</h1>
      {children && (
        <p className="mt-2 max-w-prose wrap-anywhere text-secondary">
          {children}
        </p>
      )}
    </div>
  );
}

export function WorkspaceManagementPage() {
  const { list, active } = useWorkspaceSelection();
  return (
    <section className="max-w-3xl">
      <div className="flex flex-wrap items-start justify-between gap-x-5">
        <WorkspaceHeading title="Workspaces">
          Create, open, or manage your personal workspaces.
        </WorkspaceHeading>
        <Link className={linkStyle + ' gap-1.5'} to="/workspaces/new">
          <Plus size={16} aria-hidden="true" /> Create workspace
        </Link>
      </div>
      {list.isPending && <WorkspaceLoading />}
      {list.isError && (
        <WorkspaceLoadError
          error={list.error}
          retry={() => void list.refetch()}
        />
      )}
      {list.isSuccess &&
        (list.data.length ? (
          <ul className="divide-y divide-border border-y border-border">
            {list.data.map((workspace) => (
              <li
                key={workspace.id}
                className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1 py-3"
              >
                <div className="min-w-0 flex-1 basis-56">
                  <Link
                    to={workspacePath(workspace.id)}
                    className="block w-fit max-w-full wrap-anywhere font-semibold hover:underline"
                  >
                    {workspace.name}
                  </Link>
                  {workspace.description && (
                    <p className="mt-1 line-clamp-2 wrap-anywhere text-ui text-secondary">
                      {workspace.description}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-x-4">
                  {active?.id === workspace.id && (
                    <span className="text-meta text-secondary">
                      Current workspace
                    </span>
                  )}
                  <Link
                    className={linkStyle}
                    to={workspacePath(workspace.id) + '/settings'}
                    aria-label={'Settings for ' + workspace.name}
                  >
                    Settings
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-y border-border py-5 text-secondary">
            You have no workspaces yet.
          </p>
        ))}
    </section>
  );
}

function WorkspaceForm({
  workspace,
  first = false,
}: {
  workspace?: Workspace;
  first?: boolean;
}) {
  const navigate = useNavigate();
  const id = useId();
  const mutation = useWorkspaceMutation();
  const submission = useRef(false);
  const nameField = useRef<HTMLInputElement>(null);
  const descriptionField = useRef<HTMLTextAreaElement>(null);
  const [name, setName] = useState(workspace?.name ?? '');
  const [description, setDescription] = useState(workspace?.description ?? '');
  const [view, setView] = useState<'list' | 'board'>(
    workspace?.preferred_task_view ?? 'list',
  );
  const [checked, setChecked] = useState(false);
  const parsed = workspaceInput.safeParse({
    name,
    description,
    ...(workspace ? { preferred_task_view: view } : {}),
  });
  const nameError =
    checked && !parsed.success
      ? parsed.error.issues.find((issue) => issue.path[0] === 'name')?.message
      : undefined;
  const descriptionError =
    checked && !parsed.success
      ? parsed.error.issues.find((issue) => issue.path[0] === 'description')
          ?.message
      : undefined;
  const unchanged =
    workspace &&
    parsed.success &&
    parsed.data.name === workspace.name &&
    parsed.data.description === workspace.description &&
    parsed.data.preferred_task_view === workspace.preferred_task_view;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChecked(true);
    if (submission.current || unchanged) return;
    if (!parsed.success) {
      const firstInvalid = parsed.error.issues[0]?.path[0];
      if (firstInvalid === 'name') nameField.current?.focus();
      else if (firstInvalid === 'description')
        descriptionField.current?.focus();
      return;
    }
    submission.current = true;
    mutation.mutate(
      workspace
        ? { operation: 'update', id: workspace.id, input: parsed.data }
        : { operation: 'create', input: parsed.data },
      {
        onSettled: () => {
          submission.current = false;
        },
        onSuccess: (saved) => {
          if (!workspace && typeof saved !== 'string') {
            void navigate(workspacePath(saved.id), { replace: first });
          }
        },
      },
    );
  }

  return (
    <form className="grid max-w-xl gap-4" onSubmit={submit} noValidate>
      <div className="grid gap-1">
        <Label htmlFor={id + '-name'}>Workspace name</Label>
        <Input
          ref={nameField}
          id={id + '-name'}
          value={name}
          required
          disabled={mutation.isPending}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? id + '-name-error' : undefined}
          onChange={(event) => {
            setName(event.target.value);
            mutation.reset();
          }}
        />
        {nameError && (
          <p
            id={id + '-name-error'}
            role="alert"
            className="text-ui text-destructive"
          >
            {nameError}
          </p>
        )}
      </div>
      <div className="grid gap-1">
        <Label htmlFor={id + '-description'}>Description (optional)</Label>
        <Textarea
          ref={descriptionField}
          id={id + '-description'}
          value={description}
          rows={4}
          disabled={mutation.isPending}
          aria-invalid={descriptionError ? true : undefined}
          aria-describedby={
            descriptionError ? id + '-description-error' : undefined
          }
          onChange={(event) => {
            setDescription(event.target.value);
            mutation.reset();
          }}
        />
        {descriptionError && (
          <p
            id={id + '-description-error'}
            role="alert"
            className="text-ui text-destructive"
          >
            {descriptionError}
          </p>
        )}
      </div>
      {workspace && (
        <div className="grid gap-1">
          <Label htmlFor={id + '-view'}>Preferred task view</Label>
          <select
            id={id + '-view'}
            value={view}
            disabled={mutation.isPending}
            aria-describedby={id + '-view-note'}
            onChange={(event) => {
              setView(event.target.value === 'board' ? 'board' : 'list');
              mutation.reset();
            }}
            className="min-h-9 w-fit rounded-control border border-strong-border bg-canvas px-3 py-2"
          >
            <option value="list">List</option>
            <option value="board">Board</option>
          </select>
          <p id={id + '-view-note'} className="text-ui text-secondary">
            Used when task views become available.
          </p>
        </div>
      )}
      {mutation.isError && (
        <p role="alert" className="text-ui text-destructive">
          {workspaceErrorMessage(mutation.error)}
        </p>
      )}
      {workspace && mutation.isSuccess && (
        <p role="status" className="text-ui text-secondary">
          Workspace settings saved.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button
          type="submit"
          variant="primary"
          disabled={mutation.isPending || Boolean(unchanged)}
        >
          {mutation.isPending
            ? workspace
              ? 'Saving…'
              : 'Creating…'
            : workspace
              ? 'Save settings'
              : 'Create workspace'}
        </Button>
        {!workspace && !first && (
          <Link className={linkStyle} to="/workspaces">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}

export function WorkspaceCreatePage({ first = false }: { first?: boolean }) {
  const { list, fallback } = useWorkspaceSelection();
  if (list.isPending) return <WorkspaceLoading />;
  if (list.isError)
    return (
      <WorkspaceLoadError
        error={list.error}
        retry={() => void list.refetch()}
      />
    );
  if (first && fallback)
    return <Navigate to={workspacePath(fallback.id)} replace />;
  return (
    <section className="max-w-xl">
      <WorkspaceHeading
        title={first ? 'Create your first workspace' : 'Create workspace'}
      >
        Give your projects, snippets, and notes a place to live.
      </WorkspaceHeading>
      <WorkspaceForm first={first} />
    </section>
  );
}

export function WorkspaceSettingsPage() {
  const workspace = useOutletContext<Workspace>();
  return (
    <section className="max-w-xl">
      <WorkspaceHeading title="Workspace settings">
        {workspace.name}
      </WorkspaceHeading>
      <WorkspaceForm key={workspace.id} workspace={workspace} />
      <section className="mt-8 border-t border-border pt-4">
        <h2 className="ds-section-heading">Delete workspace</h2>
        <p className="mt-2 text-secondary">
          Permanently delete this workspace and its contents.
        </p>
        <Link
          to={workspacePath(workspace.id) + '/settings/delete'}
          className={linkStyle + ' text-destructive'}
        >
          Review deletion
        </Link>
      </section>
    </section>
  );
}

function ConfirmDeletion({ workspace }: { workspace: Workspace }) {
  const id = useId();
  const [confirmation, setConfirmation] = useState('');
  const submitLock = useRef(false);
  const mutation = useWorkspaceMutation(workspace.id);
  const settings = workspacePath(workspace.id) + '/settings';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current || confirmation !== workspace.name) return;
    submitLock.current = true;
    mutation.mutate(
      { operation: 'remove', id: workspace.id },
      {
        onSettled: () => {
          submitLock.current = false;
        },
      },
    );
  }

  return (
    <section className="max-w-xl">
      <WorkspaceHeading title="Delete workspace">
        This permanently deletes {workspace.name} and its projects, tasks,
        milestones, labels, and task-label associations.
      </WorkspaceHeading>
      <form className="grid gap-4" onSubmit={submit}>
        <div className="grid gap-1">
          <Label htmlFor={id}>Type the workspace name to confirm</Label>
          <Input
            id={id}
            value={confirmation}
            disabled={mutation.isPending}
            autoComplete="off"
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </div>
        {mutation.isError && (
          <p role="alert" className="text-ui text-destructive">
            {workspaceErrorMessage(mutation.error)}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <Button
            type="submit"
            variant="destructive"
            disabled={confirmation !== workspace.name || mutation.isPending}
          >
            {mutation.isPending ? 'Deleting…' : 'Delete workspace'}
          </Button>
          {!mutation.isPending && (
            <Link to={settings} className={linkStyle}>
              Cancel
            </Link>
          )}
        </div>
      </form>
    </section>
  );
}

export function WorkspaceDeletePage() {
  const workspace = useOutletContext<Workspace>();
  return <ConfirmDeletion key={workspace.id} workspace={workspace} />;
}
