begin;

-- Extend the POSIX whitespace class with explicit Unicode separators across collations.
create table public.workspaces (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null constraint workspaces_name_valid check (
    char_length(name) between 1 and 100 and name ~ U&'[^[:space:]\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]'
    and name = btrim(name) and name !~ '[[:cntrl:]]'
  ),
  description text check (char_length(description) <= 4000),
  preferred_task_view text not null default 'list' check (preferred_task_view in ('list', 'board')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null constraint projects_name_valid check (
    char_length(name) between 1 and 100 and name ~ U&'[^[:space:]\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]'
    and name = btrim(name) and name !~ '[[:cntrl:]]'
  ),
  description text check (char_length(description) <= 4000),
  status text not null default 'planned' check (status in ('planned', 'active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);

create table public.project_milestones (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  workspace_id uuid not null,
  project_id uuid not null,
  name text not null constraint project_milestones_name_valid check (
    char_length(name) between 1 and 100 and name ~ U&'[^[:space:]\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]'
    and name = btrim(name) and name !~ '[[:cntrl:]]'
  ),
  description text check (char_length(description) <= 4000),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, project_id, id),
  constraint project_milestones_project_fkey foreign key (workspace_id, project_id)
    references public.projects(workspace_id, id) on delete cascade
);

create table public.tasks (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  workspace_id uuid not null,
  project_id uuid not null,
  milestone_id uuid,
  title text not null constraint tasks_title_valid check (
    char_length(title) between 1 and 200 and title ~ U&'[^[:space:]\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]'
    and title = btrim(title) and title !~ '[[:cntrl:]]'
  ),
  description text check (char_length(description) <= 4000),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date date,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, project_id, id),
  constraint tasks_project_fkey foreign key (workspace_id, project_id)
    references public.projects(workspace_id, id) on delete cascade,
  constraint tasks_milestone_fkey foreign key (workspace_id, project_id, milestone_id)
    references public.project_milestones(workspace_id, project_id, id)
    on delete set null (milestone_id)
);

create table public.task_labels (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  workspace_id uuid not null,
  project_id uuid not null,
  name text not null constraint task_labels_name_valid check (
    char_length(name) between 1 and 60 and name ~ U&'[^[:space:]\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]'
    and name = btrim(name) and name !~ '[[:cntrl:]]'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, project_id, id),
  constraint task_labels_project_fkey foreign key (workspace_id, project_id)
    references public.projects(workspace_id, id) on delete cascade
);

create table public.task_label_links (
  workspace_id uuid not null,
  project_id uuid not null,
  task_id uuid not null,
  label_id uuid not null,
  primary key (workspace_id, project_id, task_id, label_id),
  constraint task_label_links_task_fkey foreign key (workspace_id, project_id, task_id)
    references public.tasks(workspace_id, project_id, id) on delete cascade,
  constraint task_label_links_label_fkey foreign key (workspace_id, project_id, label_id)
    references public.task_labels(workspace_id, project_id, id) on delete cascade
);

create index workspaces_owner_id_id_idx on public.workspaces (owner_id, id);
create index projects_workspace_updated_idx on public.projects (workspace_id, updated_at desc, id desc);
create index projects_workspace_status_updated_idx on public.projects (workspace_id, status, updated_at desc, id desc);
create index project_milestones_scope_due_date_idx on public.project_milestones (workspace_id, project_id, due_date, id);
create index tasks_scope_created_idx on public.tasks (workspace_id, project_id, created_at, id);
create index tasks_scope_status_position_idx on public.tasks (workspace_id, project_id, status, position, created_at, id);
create index tasks_scope_milestone_idx on public.tasks (workspace_id, project_id, milestone_id)
  where milestone_id is not null;
create unique index task_labels_scope_normalized_name_idx
  on public.task_labels (workspace_id, project_id, lower(name));
create index task_label_links_scope_label_idx on public.task_label_links (workspace_id, project_id, label_id, task_id);

-- This existing invoker trigger only assigns NEW.updated_at.
create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_profile_updated_at();
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_profile_updated_at();
create trigger project_milestones_updated_at before update on public.project_milestones
  for each row execute function public.set_profile_updated_at();
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_profile_updated_at();
create trigger task_labels_updated_at before update on public.task_labels
  for each row execute function public.set_profile_updated_at();

alter table public.workspaces enable row level security;
alter table public.projects enable row level security;
alter table public.project_milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.task_labels enable row level security;
alter table public.task_label_links enable row level security;

revoke all on table
  public.workspaces, public.projects, public.project_milestones,
  public.tasks, public.task_labels, public.task_label_links
from public, anon, authenticated;

grant select, delete on table
  public.workspaces, public.projects, public.project_milestones,
  public.tasks, public.task_labels, public.task_label_links
to authenticated;

grant insert (name, description, preferred_task_view),
      update (name, description, preferred_task_view)
  on public.workspaces to authenticated;
grant insert (workspace_id, name, description, status),
      update (name, description, status)
  on public.projects to authenticated;
grant insert (workspace_id, project_id, name, description, due_date),
      update (name, description, due_date)
  on public.project_milestones to authenticated;
grant insert (workspace_id, project_id, milestone_id, title, description, status, priority, due_date, position),
      update (milestone_id, title, description, status, priority, due_date, position)
  on public.tasks to authenticated;
grant insert (workspace_id, project_id, name), update (name)
  on public.task_labels to authenticated;
grant insert (workspace_id, project_id, task_id, label_id)
  on public.task_label_links to authenticated;

-- ALL policies apply the same ownership predicate to each permitted operation.
-- Column grants independently limit inserts and updates.
create policy workspaces_owner_access on public.workspaces
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy projects_owner_access on public.projects
  for all to authenticated
  using (exists (select 1 from public.workspaces w
    where w.id = projects.workspace_id and w.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.workspaces w
    where w.id = projects.workspace_id and w.owner_id = (select auth.uid())));

-- The scoped project FK proves the workspace/project pair; RLS checks ownership.
create policy project_milestones_owner_access on public.project_milestones
  for all to authenticated
  using (exists (select 1 from public.workspaces w
    where w.id = project_milestones.workspace_id and w.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.workspaces w
    where w.id = project_milestones.workspace_id and w.owner_id = (select auth.uid())));

create policy tasks_owner_access on public.tasks
  for all to authenticated
  using (exists (select 1 from public.workspaces w
    where w.id = tasks.workspace_id and w.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.workspaces w
    where w.id = tasks.workspace_id and w.owner_id = (select auth.uid())));

create policy task_labels_owner_access on public.task_labels
  for all to authenticated
  using (exists (select 1 from public.workspaces w
    where w.id = task_labels.workspace_id and w.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.workspaces w
    where w.id = task_labels.workspace_id and w.owner_id = (select auth.uid())));

create policy task_label_links_owner_read on public.task_label_links
  for select to authenticated
  using (exists (select 1 from public.workspaces w
    where w.id = task_label_links.workspace_id and w.owner_id = (select auth.uid())));

create policy task_label_links_owner_insert on public.task_label_links
  for insert to authenticated
  with check (exists (select 1 from public.workspaces w
    where w.id = task_label_links.workspace_id and w.owner_id = (select auth.uid())));

create policy task_label_links_owner_delete on public.task_label_links
  for delete to authenticated
  using (exists (select 1 from public.workspaces w
    where w.id = task_label_links.workspace_id and w.owner_id = (select auth.uid())));

commit;
