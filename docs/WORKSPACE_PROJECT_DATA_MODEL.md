# Workspace and project data model

Milestone 4.0 implements six tables in the public schema. The existing identity and profile schema remains in place. The [versioned migration](../supabase/migrations/20261210010000_create_workspace_project_model.sql) is the schema source of truth. This document describes that migration and identifies planned behavior separately.

## Entities and columns

Single-entity identifiers are database-generated UUIDs. `created_at` and `updated_at` are non-null `timestamptz` fields defaulted by PostgreSQL. An existing invoker trigger function updates `updated_at` using the transaction timestamp. Browser grants exclude both timestamps. The link table uses a composite key and carries no timestamps or independent identifier.

| Table | Keys and relationships | Other columns |
| --- | --- | --- |
| `profiles` (existing) | `id` PK and FK to `auth.users.id` | Display name and managed timestamps (M3) |
| `workspaces` | `id` PK, `owner_id` FK to `auth.users.id` | `name`, nullable `description`, `preferred_task_view`, timestamps |
| `projects` | `id` PK, `workspace_id` FK; unique `(workspace_id, id)` | `name`, nullable `description`, `status`, timestamps |
| `project_milestones` | `id` PK, composite project FK `(workspace_id, project_id)`; unique `(workspace_id, project_id, id)` | `name`, nullable `description` and `due_date`, timestamps |
| `tasks` | `id` PK, composite project FK and nullable scoped milestone FK `(workspace_id, project_id, milestone_id)`; unique `(workspace_id, project_id, id)` | `title`, nullable `description` and `due_date`, `status`, `priority`, `position`, timestamps |
| `task_labels` | `id` PK, composite project FK; unique `(workspace_id, project_id, id)` | `name` and timestamps |
| `task_label_links` | PK `(workspace_id, project_id, task_id, label_id)`; composite FK to each scoped endpoint | The shared scope ensures both endpoints belong to the same project and workspace |

`workspace_id` and `project_id` are mandatory wherever present. Composite project FKs target `projects(workspace_id,id)`. The milestone and association FKs target `(workspace_id,project_id,id)` on their respective tables. Date fields use the PostgreSQL calendar `date` type.

Names are required, trimmed of outer spaces, and cannot be blank or include control characters. Workspace, project and milestone names allow 1–100 characters, task titles allow 1–200, and label names allow 1–60. Descriptions allow up to 4,000 characters. Label uniqueness uses `lower(name)` within a project under the database collation. Separate projects may use the same name. Custom label colors, assignment, recurring tasks, subtasks, comments, attachments and tracking are outside this migration.

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : has
    AUTH_USERS ||--o{ WORKSPACES : owns
    WORKSPACES ||--o{ PROJECTS : contains
    PROJECTS ||--o{ PROJECT_MILESTONES : scopes
    PROJECTS ||--o{ TASKS : scopes
    PROJECTS ||--o{ TASK_LABELS : scopes
    PROJECT_MILESTONES |o--o{ TASKS : groups
    TASKS ||--o{ TASK_LABEL_LINKS : has
    TASK_LABELS ||--o{ TASK_LABEL_LINKS : classifies
    WORKSPACES {
      uuid id PK
      uuid owner_id FK
    }
    PROJECTS {
      uuid id PK
      uuid workspace_id FK
    }
    PROJECT_MILESTONES {
      uuid id PK
      uuid workspace_id FK
      uuid project_id FK
    }
    TASKS {
      uuid id PK
      uuid workspace_id FK
      uuid project_id FK
      uuid milestone_id FK
      integer position
    }
    TASK_LABELS {
      uuid id PK
      uuid workspace_id FK
      uuid project_id FK
    }
    TASK_LABEL_LINKS {
      uuid workspace_id PK,FK
      uuid project_id PK,FK
      uuid task_id PK,FK
      uuid label_id PK,FK
    }
```

## Fixed values, ordering and progress

| Field | Accepted values | Default |
| --- | --- | --- |
| `workspaces.preferred_task_view` | `list`, `board` | `list` |
| `projects.status` | `planned`, `active`, `completed`, `archived` | `planned` |
| `tasks.status` | `todo`, `in_progress`, `done` | `todo` |
| `tasks.priority` | `low`, `normal`, `high` | `normal` |

Text with `CHECK` constraints keeps schema evolution explicit without enum lifecycle coupling. To add a value, update the constraint in a later migration and coordinate client validation and translations before writing the new value. UI labels may be localized while database literals remain stable.

`tasks.position` is a nonnegative 32-bit integer with default zero. Within a status lane, sort by `position, created_at, id`. Tasks inserted without a position share the zero bucket and order deterministically within it. The default list view can retain `created_at, id`; a manually ordered list can group by lane and use the lane order. There is no unique position constraint. Status and position can change in one row update. For M4.4, evaluate sparse increments and transactional lane rebalancing only when needed. A future multi-row reorder should use one database transaction, stable lock order for affected rows, and refresh or retry on stale writes. M4.0 does not serialize multi-tab reorder attempts. Ties are valid and reads remain deterministic.

Calculate project or milestone progress as the count of scoped tasks with `status = 'done'` divided by the scoped task count. Zero tasks shows an empty state without a percentage. Progress remains derived.

## Ownership, RLS and effective grants

The owner coordinate is stored only on `workspaces`, defaulted to the authenticated identity. Projects and descendants derive ownership through that workspace. The copied descendant coordinates support scope FKs and indexed authorization lookups. Policies never use profile metadata. Five entity tables share a per-table owner predicate for SELECT, INSERT, UPDATE and DELETE, applied via `USING` and `WITH CHECK`. Associations have separate SELECT, INSERT and DELETE policies. All six tables revoke browser-role default grants before adding explicit capabilities.

| Table | SELECT / DELETE | INSERT columns | UPDATE columns |
| --- | --- | --- | --- |
| `workspaces` | Own rows | `name`, `description`, `preferred_task_view` | Same |
| `projects` | Owned workspace | `workspace_id`, `name`, `description`, `status` | `name`, `description`, `status` |
| `project_milestones` | Owned workspace with matching project | `workspace_id`, `project_id`, `name`, `description`, `due_date` | `name`, `description`, `due_date` |
| `tasks` | Owned workspace with matching project | `workspace_id`, `project_id`, `milestone_id`, `title`, `description`, `status`, `priority`, `due_date`, `position` | Same except `workspace_id` and `project_id` |
| `task_labels` | Owned workspace with matching project | `workspace_id`, `project_id`, `name` | `name` |
| `task_label_links` | Owned workspace with both endpoints in scope | `workspace_id`, `project_id`, `task_id`, `label_id` | None |

The matrix describes the `authenticated` role. `anon` and `PUBLIC` have no table grants. Rows invisible to RLS can produce zero affected rows for UPDATE and DELETE. Successful owned mutations can return rows because SELECT is granted on visible rows. Clients should send only permitted fields. Type generation describes schema shape and does not encode grants. No new helper crosses the authorization boundary. The FK from each descendant to a scoped project proves the pair, allowing policies to check the indexed workspace directly without recursive project-policy expansion.

## Indexes

| Index or key | Purpose |
| --- | --- |
| `workspaces(owner_id,id)` and workspace PK | List by owner, support account cascade, and resolve workspace ownership by PK. |
| `projects(workspace_id,updated_at DESC,id DESC)` | Ordered workspace projects and FK support. |
| `projects(workspace_id,status,updated_at DESC,id DESC)` | Workspace/status filters with stable order. |
| `project_milestones(workspace_id,project_id,due_date,id)` | Date order within a project. |
| `tasks(workspace_id,project_id,created_at,id)` | Stable chronological project task list. |
| `tasks(workspace_id,project_id,status,position,created_at,id)` | Status filters, lane order, and stable ties. |
| Partial `tasks(workspace_id,project_id,milestone_id)` | Assigned-task lookup and selective detachment without indexing unassigned tasks. |
| Unique `task_labels(workspace_id,project_id,lower(name))` | Project label lookup and duplicate-name rejection. |
| Link PK and reverse `(workspace_id,project_id,label_id,task_id)` | Lookup and cascade support in both directions. |
| Scoped unique keys | Composite FK targets and scope-prefix coverage. |

Recheck plans with realistic data before tuning.

## Deletion and onboarding

Workspace deletion cascades to its projects and their resources. Project deletion cascades to milestones, tasks, labels, and links. Deleting a task or label removes its links. Deleting a milestone preserves tasks and clears only `milestone_id` using column-specific `ON DELETE SET NULL`. The migration needs PostgreSQL 15 or later for that syntax. Removing an identity cascades to its workspace hierarchy and its existing profile. Project and workspace deletion are physical. M4.1 and M4.2 must require explicit user confirmation and communicate the affected descendants.

M4.1 onboarding should render an empty workspace state with an explicit create action. Signup creates only the profile. The database supplies the owner when the user creates the first workspace.

## Migration, types and verification

Follow the [apply and type regeneration instructions](SUPABASE_SETUP.md#milestone-40-workspace-migration). A fresh isolated database must apply the profile migration first, then the workspace migration. The seven table definitions in the repository match fresh type output generated from the linked Supabase public schema after formatting. The database catalog reports PostgreSQL 17.12 and both migrations in its migration history.

| Context | Verification |
| --- | --- |
| Migration/catalog | Both migrations apply; six exposed tables have RLS; required fields, defaults, constraints and timestamps are exercised. |
| Anonymous | SELECT, INSERT, UPDATE and DELETE fail on all six tables. |
| Authenticated A and B | Own reads and mutations work; cross-user reads are filtered, unauthorized updates and deletes affect zero rows, and foreign-scope inserts are denied. |
| Same owner, distinct scopes | Invalid project/workspace pairs, milestone assignments and labels fail through composite FKs even when RLS permits workspace access. |
| Deletion | Milestone detachment, link deletion, project/workspace cascade and auth-user cascade preserve unrelated data. |
| Supabase Data API | Independent runner exit 0. Both verified accounts managed their own fixtures. Anonymous access and cross-account mutations were denied, cross-project and protected-field checks passed, and cascades and fixture cleanup were verified. |

The [pgTAP suites](../supabase/tests/database) roll back fixture data. The agent executed them in isolated PostgreSQL with simulated claims. The hosted catalog confirms the schema, policies, effective grants and FK actions. The independent two-account PostgREST run verifies the mutation and deletion behavior on the linked hosted schema. [PostgreSQL FK syntax](https://www.postgresql.org/docs/15/ddl-constraints.html).
