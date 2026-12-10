begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(108);

-- Fixed, transaction-local hierarchy. A owns two workspaces and three projects.
insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'workspace-a@example.test'),
  ('b0000000-0000-4000-8000-000000000001', 'workspace-b@example.test');

insert into public.workspaces (id, owner_id, name, created_at, updated_at) values
  ('a1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'A first', '2000-01-01Z', '2000-01-01Z'),
  ('a1000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'A second', now(), now()),
  ('b1000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'B first', now(), now());

insert into public.projects (id, workspace_id, name) values
  ('a2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'A project'),
  ('a2000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'A sibling'),
  ('a2000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000002', 'A other workspace'),
  ('b2000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 'B project');

insert into public.project_milestones (id, workspace_id, project_id, name) values
  ('a3000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'A release'),
  ('a3000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000002', 'A sibling release'),
  ('b3000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000001', 'B release');

insert into public.tasks (id, workspace_id, project_id, milestone_id, title) values
  ('a4000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001', 'A task'),
  ('a4000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000002', null, 'A sibling task'),
  ('b4000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000001', 'b3000000-0000-4000-8000-000000000001', 'B task');

insert into public.task_labels (id, workspace_id, project_id, name) values
  ('a5000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'Backend'),
  ('a5000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000002', 'Backend'),
  ('b5000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000001', 'Backend');

insert into public.task_label_links (workspace_id, project_id, task_id, label_id) values
  ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000001'),
  ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000002', 'a5000000-0000-4000-8000-000000000002'),
  ('b1000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001', 'b5000000-0000-4000-8000-000000000001');

select ok(coalesce((
  select relrowsecurity from pg_catalog.pg_class where oid = to_regclass('public.' || name)
), false), name || ' exists and enforces RLS')
from (values ('workspaces'), ('projects'), ('project_milestones'), ('tasks'), ('task_labels'), ('task_label_links')) as relations(name);

set local role anon;

select throws_ok(format('select * from public.%I', name), '42501', null, 'Anon cannot select ' || name)
from (values ('workspaces'), ('projects'), ('project_milestones'), ('tasks'), ('task_labels'), ('task_label_links')) as relations(name);

select throws_ok(format('insert into public.%I default values', name), '42501', null, 'Anon cannot insert ' || name)
from (values ('workspaces'), ('projects'), ('project_milestones'), ('tasks'), ('task_labels'), ('task_label_links')) as relations(name);

select throws_ok(format('update public.%I set %I = default', name, field), '42501', null, 'Anon cannot update ' || name)
from (values ('workspaces','name'), ('projects','name'), ('project_milestones','name'), ('tasks','title'), ('task_labels','name'), ('task_label_links','label_id')) as relations(name, field);

select throws_ok(format('delete from public.%I', name), '42501', null, 'Anon cannot delete ' || name)
from (values ('workspaces'), ('projects'), ('project_milestones'), ('tasks'), ('task_labels'), ('task_label_links')) as relations(name);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}';

select is((select count(*) from public.workspaces), 2::bigint, 'A sees two owned workspaces');
select is((select count(*) from public.projects), 3::bigint, 'A sees three owned projects');
select is((select count(*) from public.project_milestones), 2::bigint, 'A sees own milestones');
select is((select count(*) from public.tasks), 2::bigint, 'A sees own tasks');
select is((select count(*) from public.task_labels), 2::bigint, 'A sees own labels');
select is((select count(*) from public.task_label_links), 2::bigint, 'A sees own associations');

with inserted as (
  insert into public.workspaces (name) values ('New A workspace')
  returning id, owner_id, preferred_task_view, created_at, updated_at
)
select ok(id is not null and owner_id = auth.uid() and preferred_task_view = 'list'
  and created_at = now() and updated_at = created_at, 'Workspace database defaults support RETURNING')
from inserted;

with changed as (
  update public.workspaces set name = 'Renamed A'
  where id = 'a1000000-0000-4000-8000-000000000001'
  returning created_at, updated_at
)
select ok(created_at = '2000-01-01Z'::timestamptz and updated_at = now()
  and updated_at > created_at, 'Owner rename preserves created_at and refreshes updated_at')
from changed;

with inserted as (
  insert into public.projects (workspace_id, name)
  values ('a1000000-0000-4000-8000-000000000001', 'New A project') returning status
)
select is(status, 'planned', 'New projects default to planned') from inserted;

with inserted as (
  insert into public.tasks (workspace_id, project_id, title)
  values ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'New A task')
  returning status, priority, position, due_date, milestone_id
)
select ok(status = 'todo' and priority = 'normal' and position = 0
  and due_date is null and milestone_id is null, 'Task defaults and unset optional columns')
from inserted;

select lives_ok($$insert into public.project_milestones (workspace_id, project_id, name)
  values ('a1000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','Next release')$$,
  'A can create milestones');
select lives_ok($$insert into public.task_labels (workspace_id, project_id, name)
  values ('a1000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','Frontend')$$,
  'A can create labels');
select lives_ok($$insert into public.task_label_links (workspace_id, project_id, task_id, label_id)
  select l.workspace_id, l.project_id, 'a4000000-0000-4000-8000-000000000001', l.id
  from public.task_labels l where l.name = 'Frontend' returning label_id$$, 'A can add an owned association');

select throws_ok($$insert into public.workspaces (name) values ('  ')$$, '23514', null, 'Blank workspace name is rejected');
select throws_ok($$insert into public.workspaces (name) values (U&'\00A0\2009')$$,
  '23514', null, 'Whitespace-only Unicode workspace name is rejected');
select throws_ok($$insert into public.workspaces (name) values (repeat('A', 101))$$, '23514', null, 'Workspace name is bounded');
select throws_ok($$insert into public.workspaces default values$$, '23502', null, 'Workspace name is required');
select throws_ok($$update public.projects set name = ''$$, '23514', null, 'Blank project name is rejected');
select throws_ok($$update public.project_milestones set name = ''$$, '23514', null, 'Blank milestone name is rejected');
select throws_ok($$update public.tasks set title = ''$$, '23514', null, 'Blank task title is rejected');
select throws_ok($$update public.task_labels set name = ''$$, '23514', null, 'Blank label name is rejected');
select throws_ok($$update public.projects set status = 'done'$$, '23514', null, 'Unknown project status is rejected');
select throws_ok($$update public.tasks set status = 'active'$$, '23514', null, 'Unknown task status is rejected');
select throws_ok($$update public.tasks set priority = 'urgent'$$, '23514', null, 'Unknown priority is rejected');
select throws_ok($$update public.tasks set position = -1$$, '23514', null, 'Negative task position is rejected');
select throws_ok($$update public.workspaces set preferred_task_view = 'grid'$$, '23514', null, 'Unknown view preference is rejected');

select throws_ok($$update public.workspaces set owner_id = 'b0000000-0000-4000-8000-000000000001'$$,
  '42501', null, 'A cannot reassign ownership');
select throws_ok($$insert into public.workspaces (name,owner_id) values ('Forged owner','b0000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'A cannot supply a forged owner');
select throws_ok($$update public.workspaces set id = gen_random_uuid()$$, '42501', null, 'Workspace ID is immutable');
select throws_ok($$update public.projects set workspace_id = 'a1000000-0000-4000-8000-000000000002'$$,
  '42501', null, 'Projects cannot be moved between owned workspaces');
select throws_ok($$update public.projects set workspace_id = 'b1000000-0000-4000-8000-000000000001'$$,
  '42501', null, 'Projects cannot be moved to another owner');
select throws_ok(format('update public.%I set project_id = %L', name, 'a2000000-0000-4000-8000-000000000002'),
  '42501', null, name || ' project scope is immutable')
from (values ('tasks'),('project_milestones'),('task_labels'),('task_label_links')) as relations(name);
select throws_ok(format('update public.%I set workspace_id = %L', name, 'a1000000-0000-4000-8000-000000000002'),
  '42501', null, name || ' workspace scope is immutable')
from (values ('tasks'),('project_milestones'),('task_labels'),('task_label_links')) as relations(name);
select throws_ok($$update public.workspaces set created_at = now()$$, '42501', null, 'Client cannot set created_at');
select throws_ok($$update public.tasks set updated_at = now()$$, '42501', null, 'Client cannot set updated_at');
select throws_ok($$insert into public.projects (workspace_id,name,created_at)
  values ('a1000000-0000-4000-8000-000000000001','Injected timestamp',now())$$,
  '42501', null, 'Client cannot insert a managed timestamp');

select throws_ok($$insert into public.projects (workspace_id,name)
  values ('b1000000-0000-4000-8000-000000000001','Other owner')$$, '42501', null, 'A cannot create in B workspace');

select throws_ok(format('insert into public.%I(workspace_id, project_id, %I) values (%L,%L,%L)',
  name, field, 'b1000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000001', 'Other owner'),
  '42501', null, 'A cannot insert into B project: ' || name)
from (values ('tasks','title'),('project_milestones','name'),('task_labels','name')) as relations(name, field);

select throws_ok($$insert into public.task_label_links values
  ('b1000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000001',
   'b4000000-0000-4000-8000-000000000001', 'b5000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'A cannot create a link in B scope');

select throws_ok($$insert into public.tasks (workspace_id, project_id, title)
  values ('a1000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000001','Wrong workspace')$$,
  '23503', null, 'Project/workspace pair must exist even if both belong to A');
select throws_ok($$insert into public.tasks (workspace_id, project_id, title)
  values ('a1000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000099','Missing project')$$,
  '23503', null, 'Nonexistent project is rejected');
select throws_ok($$update public.tasks set milestone_id = 'a3000000-0000-4000-8000-000000000002'
  where id = 'a4000000-0000-4000-8000-000000000001'$$,
  '23503', null, 'A cannot assign a milestone from a sibling project');
select throws_ok($$insert into public.task_label_links values
  ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001',
   'a4000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000002')$$,
  '23503', null, 'A cannot associate a sibling project label');
select throws_ok($$insert into public.task_label_links values
  ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001',
   'a4000000-0000-4000-8000-000000000001', 'b5000000-0000-4000-8000-000000000001')$$,
  '23503', null, 'Foreign-user labels do not match the scoped FK');
select throws_ok($$insert into public.task_label_links values
  ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001',
   'a4000000-0000-4000-8000-000000000099', 'a5000000-0000-4000-8000-000000000001')$$,
  '23503', null, 'Links require an existing task');
select throws_ok($$insert into public.task_label_links values
  ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001',
   'a4000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000001')$$,
  '23505', null, 'Duplicate task-label link is rejected');
select throws_ok($$insert into public.task_labels (workspace_id, project_id, name) values
  ('a1000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','BACKEND')$$,
  '23505', null, 'Project label names are case-insensitively unique');

with changed as (
  update public.tasks set status = 'done', priority = 'high', position = 20, due_date = '2030-01-01'
  where id = 'a4000000-0000-4000-8000-000000000001' returning status, priority, position, due_date
)
select ok(status = 'done' and priority = 'high' and position = 20 and due_date = '2030-01-01'::date,
  'A can move and order a task and set a calendar due date') from changed;

with changed as (
  update public.tasks set title = 'Forbidden' where id = 'b4000000-0000-4000-8000-000000000001' returning id
)
select is((select count(*) from changed), 0::bigint, 'A update of B task affects zero rows');
with removed as (
  delete from public.workspaces where id = 'b1000000-0000-4000-8000-000000000001' returning id
)
select is((select count(*) from removed), 0::bigint, 'A delete of B workspace affects zero rows');

with changed as (
  update public.project_milestones set due_date = '2030-02-01'
  where name = 'Next release' returning due_date
)
select is(due_date, '2030-02-01'::date, 'A can edit the milestone due date') from changed;
with changed as (
  update public.task_labels set name = 'Interface' where name = 'Frontend' returning name
)
select is(name, 'Interface', 'A can rename a label') from changed;

with removed as (
  delete from public.task_label_links where project_id = 'a2000000-0000-4000-8000-000000000001'
    and label_id in (select id from public.task_labels where name = 'Interface') returning label_id
)
select is((select count(*) from removed), 1::bigint, 'A can directly remove a task-label link');

insert into public.task_label_links (workspace_id, project_id, task_id, label_id)
select t.workspace_id, t.project_id, t.id, l.id
from public.tasks t join public.task_labels l using (workspace_id, project_id)
where t.title = 'New A task' and l.name = 'Interface';

delete from public.project_milestones where id = 'a3000000-0000-4000-8000-000000000001';
select ok(coalesce((
  select milestone_id is null
    and workspace_id = 'a1000000-0000-4000-8000-000000000001'
    and project_id = 'a2000000-0000-4000-8000-000000000001'
  from public.tasks where id = 'a4000000-0000-4000-8000-000000000001'
), false), 'Milestone deletion clears only the milestone reference');

delete from public.task_labels where id = 'a5000000-0000-4000-8000-000000000001';
select is((select count(*) from public.task_label_links
  where label_id = 'a5000000-0000-4000-8000-000000000001'), 0::bigint, 'Label deletion cascades to links');

delete from public.tasks where id = 'a4000000-0000-4000-8000-000000000001';
select is((select count(*) from public.task_label_links
  where task_id = 'a4000000-0000-4000-8000-000000000001'), 0::bigint, 'Task deletion cascades to links');

delete from public.projects where id = 'a2000000-0000-4000-8000-000000000001';
select ok(
  not exists (select 1 from public.tasks where project_id = 'a2000000-0000-4000-8000-000000000001')
  and not exists (select 1 from public.project_milestones where project_id = 'a2000000-0000-4000-8000-000000000001')
  and not exists (select 1 from public.task_labels where project_id = 'a2000000-0000-4000-8000-000000000001')
  and not exists (select 1 from public.task_label_links where project_id = 'a2000000-0000-4000-8000-000000000001')
  and exists (select 1 from public.task_label_links where project_id = 'a2000000-0000-4000-8000-000000000002'),
  'Project deletion removes descendants and preserves the sibling project and its links');

delete from public.workspaces where id = 'a1000000-0000-4000-8000-000000000001';
select ok(
  not exists (select 1 from public.projects where workspace_id = 'a1000000-0000-4000-8000-000000000001')
  and not exists (select 1 from public.task_label_links where workspace_id = 'a1000000-0000-4000-8000-000000000001')
  and exists (select 1 from public.projects where id = 'a2000000-0000-4000-8000-000000000003'),
  'Workspace deletion cascades and leaves the other A workspace intact');

set local request.jwt.claims = '{"sub":"b0000000-0000-4000-8000-000000000001","role":"authenticated"}';
select is((select count(*) from public.workspaces), 1::bigint, 'B sees only their own surviving workspace');
select is((select count(*) from public.projects), 1::bigint, 'B sees only their own surviving project');
select is((select count(*) from public.project_milestones), 1::bigint, 'B sees only their own milestone');
select is((select count(*) from public.task_labels), 1::bigint, 'B sees only their own label');
select is((select title from public.tasks), 'B task', 'B task survives attempted update and A cascades');
select is((select count(*) from public.task_label_links), 1::bigint, 'B links survive A cascades');
with changed as (
  update public.projects set name = 'Forbidden' where id = 'a2000000-0000-4000-8000-000000000003' returning id
)
select is((select count(*) from changed), 0::bigint, 'B update of A project affects zero rows');
with removed as (
  delete from public.workspaces where id = 'a1000000-0000-4000-8000-000000000002' returning id
)
select is((select count(*) from removed), 0::bigint, 'B delete of A workspace affects zero rows');
with changed as (
  update public.projects set status = 'active' where id = 'b2000000-0000-4000-8000-000000000001' returning status
)
select is(status, 'active', 'B can update their own project') from changed;

with inserted as (
  insert into public.workspaces (name) values ('New B workspace') returning owner_id
)
select ok(owner_id = auth.uid(), 'B can create a workspace with their own default owner') from inserted;

reset role;
select is((select name from public.projects where id = 'a2000000-0000-4000-8000-000000000003'),
  'A other workspace', 'A project survives B mutations');
delete from auth.users where id = 'b0000000-0000-4000-8000-000000000001';
select ok(
  not exists (select 1 from public.workspaces where owner_id = 'b0000000-0000-4000-8000-000000000001')
  and not exists (select 1 from public.tasks where project_id = 'b2000000-0000-4000-8000-000000000001'),
  'Deleting an identity cascades to its workspace and descendants');

select * from finish();
rollback;
