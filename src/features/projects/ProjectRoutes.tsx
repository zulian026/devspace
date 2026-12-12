import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from 'react-router';
import { ArrowUpRight, FolderKanban, Plus } from 'lucide-react';
import { Button } from '../../shared/ui/Button';
import { Input, Label, Textarea } from '../../shared/ui/Fields';
import { EmptyState, ErrorState } from '../../shared/ui/States';
import { isWorkspaceId, workspacePath } from '../../shared/lib/workspace-path';
import type { Workspace } from '../workspaces/workspace-service';
import {
  projectFilter,
  projectInput,
  projectSort,
  projectStatus,
  statuses,
  visibleProjects,
  type Project,
  type ProjectStatus,
} from './project-model';
import {
  useProject,
  useProjectDeletion,
  useProjectMutation,
  useProjects,
} from './project-queries';
import { projectErrorMessage } from './project-service';

const link =
  'inline-flex min-h-9 items-center gap-1.5 rounded-control font-medium text-accent-text underline underline-offset-4';
const primaryLink =
  'inline-flex min-h-9 items-center gap-2 rounded-control bg-accent px-3 text-ui font-medium text-accent-foreground hover:opacity-90';
const selectStyle =
  'min-h-9 w-full rounded-control border border-strong-border bg-canvas px-3 py-2 text-foreground';
const base = (workspace: Workspace) =>
  workspacePath(workspace.id) + '/projects';
type Context = { workspace: Workspace; project: Project };

function Page({
  workspace,
  title,
  project,
  action,
  children,
}: {
  workspace: Workspace;
  title: string;
  project?: Project;
  action?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    document.title =
      (project && title !== project.name
        ? title + ' · ' + project.name
        : title) + ' | DevSpace';
  }, [project, title]);

  return (
    <section className="max-w-4xl min-w-0">
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-x-2 text-ui text-secondary"
      >
        <Link
          className="min-w-0 wrap-anywhere hover:underline"
          to={workspacePath(workspace.id)}
        >
          {workspace.name}
        </Link>
        <span aria-hidden="true">/</span>
        {title === 'Projects' ? (
          <span aria-current="page">Projects</span>
        ) : (
          <Link className="hover:underline" to={base(workspace)}>
            Projects
          </Link>
        )}
        {project && title !== project.name && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              className="min-w-0 wrap-anywhere hover:underline"
              to={base(workspace) + '/' + project.id}
            >
              {project.name}
            </Link>
          </>
        )}
        {title !== 'Projects' && (
          <>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="min-w-0 wrap-anywhere">
              {title}
            </span>
          </>
        )}
      </nav>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <h1 className="ds-page-heading min-w-0 wrap-anywhere">{title}</h1>
        {action}
      </header>
      {children}
    </section>
  );
}

export function ProjectLoading() {
  return (
    <p role="status" className="text-secondary">
      Loading projects…
    </p>
  );
}

function Status({ status }: { status: ProjectStatus }) {
  const meta = statuses[status];
  return (
    <span
      title={meta.description}
      className={`inline-flex w-fit rounded-control px-2 py-1 text-meta font-medium ${meta.tone}`}
    >
      {meta.label}
    </span>
  );
}

function ProjectList({ workspace }: { workspace: Workspace }) {
  const query = useProjects(workspace.id);
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const filter =
    projectFilter.safeParse(params.get('status')).data ?? 'current';
  const sort = projectSort.safeParse(params.get('sort')).data ?? 'updated';
  const shown = visibleProjects(query.data ?? [], search, filter, sort);

  function preference(key: string, value: string, defaultValue: string) {
    const changed = new URLSearchParams(params);
    if (value === defaultValue) changed.delete(key);
    else changed.set(key, value);
    setParams(changed);
  }

  return (
    <Page
      workspace={workspace}
      title="Projects"
      action={
        <Link to={base(workspace) + '/new'} className={primaryLink}>
          <Plus size={16} aria-hidden="true" /> New project
        </Link>
      }
    >
      <p className="mb-5 text-secondary">
        Manage projects in this workspace. Use the Archived filter to view
        archived projects.
      </p>
      <div className="mb-4 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_11rem]">
        <div className="grid min-w-0 gap-1">
          <Label htmlFor="project-search">Search projects</Label>
          <Input
            id="project-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="grid min-w-0 gap-1">
          <Label htmlFor="project-filter">Status filter</Label>
          <select
            id="project-filter"
            className={selectStyle}
            value={filter}
            onChange={(event) =>
              preference('status', event.target.value, 'current')
            }
          >
            <option value="current">All non-archived</option>
            {projectStatus.options.map((status) => (
              <option key={status} value={status}>
                {statuses[status].label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid min-w-0 gap-1">
          <Label htmlFor="project-sort">Sort by</Label>
          <select
            id="project-sort"
            className={selectStyle}
            value={sort}
            onChange={(event) =>
              preference('sort', event.target.value, 'updated')
            }
          >
            <option value="updated">Recently updated</option>
            <option value="name">Name</option>
            <option value="created">Recently created</option>
          </select>
        </div>
      </div>
      {query.isPending && <ProjectLoading />}
      {query.isError && (
        <ErrorState
          title="Projects could not be loaded"
          description={projectErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isSuccess &&
        (shown.length ? (
          <ul
            aria-label="Projects"
            className="divide-y divide-border border-y border-border"
          >
            {shown.map((project) => (
              <li
                key={project.id}
                className="grid min-w-0 gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start"
              >
                <div className="min-w-0">
                  <Link
                    className="inline-flex max-w-full items-baseline gap-1.5 rounded-control font-semibold hover:underline"
                    to={base(workspace) + '/' + project.id}
                  >
                    <span className="min-w-0 wrap-anywhere">
                      {project.name}
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                  {project.description && (
                    <p className="mt-1 line-clamp-2 wrap-anywhere text-ui text-secondary">
                      {project.description}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Status status={project.status} />
                  <time
                    dateTime={project.updated_at}
                    className="text-meta text-secondary"
                  >
                    {date(project.updated_at)}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={
              search.trim()
                ? 'No matching projects'
                : filter === 'archived'
                  ? 'No archived projects'
                  : query.data.length === 0
                    ? 'No projects yet'
                    : 'No projects in this view'
            }
            description={
              search.trim()
                ? 'Try another search or status filter.'
                : filter === 'archived'
                  ? 'Projects you archive appear here.'
                  : query.data.length === 0
                    ? 'Create your first project in this workspace.'
                    : 'Choose another status filter to see more projects.'
            }
            icon={<FolderKanban size={20} aria-hidden="true" />}
          />
        ))}
    </Page>
  );
}

const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const date = (value: string) => formatDate.format(new Date(value));

function ProjectForm({
  workspace,
  project,
}: {
  workspace: Workspace;
  project?: Project;
}) {
  const id = useId();
  const mutation = useProjectMutation(workspace.id);
  const navigate = useNavigate();
  const pending = useRef(false);
  const [name, setName] = useState(project?.name ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [statusOverride, setStatus] = useState<ProjectStatus | null>(null);
  const status = statusOverride ?? project?.status ?? 'planned';
  const [checked, setChecked] = useState(false);
  const parsed = projectInput.safeParse({ name, description, status });
  const issue = (key: string) =>
    checked && !parsed.success
      ? parsed.error.issues.find((entry) => entry.path[0] === key)?.message
      : undefined;
  const nameError = issue('name');
  const descriptionError = issue('description');
  const unchanged = !!(
    project &&
    parsed.success &&
    parsed.data.name === project.name &&
    parsed.data.description === project.description &&
    parsed.data.status === project.status
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChecked(true);
    if (pending.current || unchanged) return;
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.path[0];
      if (typeof first === 'string') {
        const control = event.currentTarget.elements.namedItem(first);
        if (control instanceof HTMLElement) control.focus();
      }
      return;
    }
    pending.current = true;
    mutation.mutate(
      project
        ? { kind: 'edit', id: project.id, input: parsed.data }
        : { kind: 'create', input: parsed.data },
      {
        onSettled: () => {
          pending.current = false;
        },
        onSuccess: (saved) => {
          if (project) setStatus(null);
          if (!project && typeof saved !== 'string')
            void navigate(base(workspace) + '/' + saved.id, { replace: true });
        },
      },
    );
  }

  return (
    <form className="grid max-w-xl gap-4" onSubmit={submit} noValidate>
      <div className="grid gap-1">
        <Label htmlFor={id + '-name'}>Project name</Label>
        <Input
          id={id + '-name'}
          name="name"
          required
          value={name}
          disabled={mutation.isPending}
          aria-invalid={!!nameError}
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
          id={id + '-description'}
          name="description"
          rows={4}
          value={description}
          disabled={mutation.isPending}
          aria-invalid={!!descriptionError}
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
      <div className="grid gap-1">
        <Label htmlFor={id + '-status'}>Status</Label>
        <select
          id={id + '-status'}
          name="status"
          className={selectStyle + ' max-w-xs'}
          value={status}
          disabled={mutation.isPending}
          aria-describedby={id + '-status-note'}
          onChange={(event) => {
            setStatus(projectStatus.parse(event.target.value));
            mutation.reset();
          }}
        >
          {projectStatus.options.map((value) => (
            <option key={value} value={value}>
              {statuses[value].label}
            </option>
          ))}
        </select>
        <p id={id + '-status-note'} className="text-ui text-secondary">
          {statuses[status].description}
        </p>
      </div>
      {mutation.isError && (
        <p role="alert" className="text-destructive">
          {projectErrorMessage(mutation.error)}
        </p>
      )}
      {project && mutation.isSuccess && (
        <p role="status">Project settings saved.</p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          variant="primary"
          disabled={mutation.isPending || unchanged}
        >
          {mutation.isPending
            ? project
              ? 'Saving…'
              : 'Creating…'
            : project
              ? 'Save settings'
              : 'Create project'}
        </Button>
        {!project && (
          <Link to={base(workspace)} className={link}>
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}

function ProjectBoundary({ workspace }: { workspace: Workspace }) {
  const { projectId = '' } = useParams();
  const valid = isWorkspaceId(projectId);
  const deletion = useProjectDeletion(workspace.id, projectId);
  const query = useProject(
    workspace.id,
    projectId,
    deletion !== 'pending' && deletion !== 'success',
  );
  if (deletion === 'success') return <Navigate to={base(workspace)} replace />;
  if (!valid || (query.isSuccess && !query.data && deletion !== 'pending')) {
    return (
      <Page workspace={workspace} title="Project unavailable">
        <p className="mb-3 text-secondary">
          Choose a project you can access in this workspace.
        </p>
        <Link to={base(workspace)} className={link}>
          Back to Projects
        </Link>
      </Page>
    );
  }
  if (query.isPending || (deletion === 'pending' && !query.data))
    return <ProjectLoading />;
  if (query.isError)
    return (
      <Page workspace={workspace} title="Project">
        <ErrorState
          title="Project could not be loaded"
          description={projectErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      </Page>
    );
  return <Outlet context={{ workspace, project: query.data }} />;
}

function ProjectDetail() {
  const { workspace, project } = useOutletContext<Context>();
  return (
    <Page
      workspace={workspace}
      title={project.name}
      project={project}
      action={
        <Link
          to={base(workspace) + '/' + project.id + '/settings'}
          className={link}
        >
          Project settings
        </Link>
      }
    >
      <Status status={project.status} />
      {project.description && (
        <p className="mt-4 max-w-prose whitespace-pre-wrap wrap-anywhere text-secondary">
          {project.description}
        </p>
      )}
      <dl className="mt-5 grid gap-3 border-t border-border py-4 text-ui sm:grid-cols-2">
        <div>
          <dt className="text-secondary">Created</dt>
          <dd>
            <time dateTime={project.created_at}>
              {date(project.created_at)}
            </time>
          </dd>
        </div>
        <div>
          <dt className="text-secondary">Updated</dt>
          <dd>
            <time dateTime={project.updated_at}>
              {date(project.updated_at)}
            </time>
          </dd>
        </div>
      </dl>
    </Page>
  );
}

function ArchiveControls({ workspace, project }: Context) {
  const mutation = useProjectMutation(workspace.id);
  const id = useId();
  const pending = useRef(false);
  const [restore, setRestore] = useState<ProjectStatus>('planned');
  const archived = project.status === 'archived';
  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    mutation.mutate(
      {
        kind: 'status',
        id: project.id,
        status: archived ? restore : 'archived',
      },
      {
        onSettled: () => {
          pending.current = false;
        },
      },
    );
  }
  return (
    <form
      className="grid justify-items-start gap-2 border-t border-border pt-4"
      onSubmit={submit}
    >
      <h2 className="ds-section-heading">Archive and restore</h2>
      {archived ? (
        <>
          <Label htmlFor={id}>Restore to status</Label>
          <select
            id={id}
            className={selectStyle + ' max-w-xs'}
            value={restore}
            disabled={mutation.isPending}
            onChange={(event) =>
              setRestore(projectStatus.parse(event.target.value))
            }
          >
            {projectStatus.options
              .filter((status) => status !== 'archived')
              .map((status) => (
                <option key={status} value={status}>
                  {statuses[status].label}
                </option>
              ))}
          </select>
        </>
      ) : (
        <p className="text-secondary">
          Archived projects remain available in the Archived view.
        </p>
      )}
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending
          ? 'Updating status…'
          : archived
            ? 'Restore project'
            : 'Archive project'}
      </Button>
      {mutation.isError && (
        <p role="alert" className="text-destructive">
          {projectErrorMessage(mutation.error)}
        </p>
      )}
      {mutation.isSuccess && (
        <p role="status">
          {archived ? 'Project archived.' : 'Project restored.'}
        </p>
      )}
    </form>
  );
}

function ProjectSettings() {
  const { workspace, project } = useOutletContext<Context>();
  return (
    <Page workspace={workspace} title="Project settings" project={project}>
      <div className="grid max-w-xl gap-6">
        <ProjectForm key={project.id} workspace={workspace} project={project} />
        <ArchiveControls
          key={'archive-' + project.id}
          workspace={workspace}
          project={project}
        />
        <section className="border-t border-border pt-4">
          <h2 className="ds-section-heading">Delete project</h2>
          <p className="mt-2 text-secondary">
            Permanently remove this project and its task data.
          </p>
          <Link
            to={base(workspace) + '/' + project.id + '/settings/delete'}
            className={link}
          >
            Review deletion
          </Link>
        </section>
      </div>
    </Page>
  );
}

function DeleteForm({ workspace, project }: Context) {
  const id = useId();
  const [name, setName] = useState('');
  const pending = useRef(false);
  const mutation = useProjectMutation(workspace.id, project.id);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current || name !== project.name) return;
    pending.current = true;
    mutation.mutate(
      { kind: 'delete', id: project.id },
      {
        onSettled: () => {
          pending.current = false;
        },
      },
    );
  }
  return (
    <Page workspace={workspace} title="Delete project" project={project}>
      <p className="mb-4 max-w-prose wrap-anywhere text-secondary">
        This permanently deletes <strong>{project.name}</strong> from{' '}
        <strong>{workspace.name}</strong>, including its tasks, milestones, task
        labels, and task-label associations.
      </p>
      <form className="grid max-w-xl gap-4" onSubmit={submit}>
        <div className="grid gap-1">
          <Label htmlFor={id}>Type the project name to confirm</Label>
          <Input
            id={id}
            autoComplete="off"
            value={name}
            disabled={mutation.isPending}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        {mutation.isError && (
          <p role="alert" className="text-destructive">
            {projectErrorMessage(mutation.error)}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="destructive"
            type="submit"
            disabled={name !== project.name || mutation.isPending}
          >
            {mutation.isPending ? 'Deleting…' : 'Delete project'}
          </Button>
          {!mutation.isPending && (
            <Link
              className={link}
              to={base(workspace) + '/' + project.id + '/settings'}
            >
              Cancel
            </Link>
          )}
        </div>
      </form>
    </Page>
  );
}

function ProjectDelete() {
  const context = useOutletContext<Context>();
  return <DeleteForm key={context.project.id} {...context} />;
}

export default function ProjectRoutes() {
  const workspace = useOutletContext<Workspace>();
  return (
    <Routes key={workspace.id}>
      <Route index element={<ProjectList workspace={workspace} />} />
      <Route
        path="new"
        caseSensitive
        element={
          <Page title="New project" workspace={workspace}>
            <ProjectForm workspace={workspace} />
          </Page>
        }
      />
      <Route
        path=":projectId"
        element={<ProjectBoundary workspace={workspace} />}
      >
        <Route index element={<ProjectDetail />} />
        <Route path="settings" caseSensitive element={<ProjectSettings />} />
        <Route
          path="settings/delete"
          caseSensitive
          element={<ProjectDelete />}
        />
      </Route>
      <Route
        path="*"
        element={
          <Page workspace={workspace} title="Page not found">
            <Link to={base(workspace)} className={link}>
              Back to Projects
            </Link>
          </Page>
        }
      />
    </Routes>
  );
}
