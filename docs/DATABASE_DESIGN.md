# Conceptual MVP database design

This proposal is for Milestones 3–6. Versioned migrations, generated types and RLS tests will be created during implementation. Supabase manages `auth.users`.

## Entities and invariants

Use UUID surrogate keys, UTC `timestamptz` audit fields where relevant, and a SQL `date` for calendar due dates. Use bounded text, explicit status checks, and required columns by default. Track DB-managed `created_at` and `updated_at` on workspaces, projects, tasks, snippets and notes. Fields marked optional are nullable. Workspace resources have required workspace coordinates. Composite references maintain scope even when a client submits independently valid IDs.

| Table | Key and foreign keys | Proposed fields and invariants |
| --- | --- | --- |
| `auth.users` | Managed PK `id` | Auth identity |
| `user_preferences` | PK and FK `user_id → auth.users.id` | `theme` system/light/dark. Default system if the row is absent. |
| `workspaces` | PK `id`, FK `owner_id → auth.users.id` | `name`, optional `description`, `preferred_task_view` list/board. Owner is immutable. |
| `projects` | PK `id`, FK `workspace_id → workspaces.id`, unique `(workspace_id, id)` | `name`, optional `description`, `status` planned/active/completed/archived |
| `project_milestones` | PK `id`, FK `(workspace_id, project_id) → projects(workspace_id, id)`, unique `(workspace_id, project_id, id)` | `name`, optional `due_date`. Progress is derived from task status. An empty milestone has no progress percentage. |
| `tasks` | PK `id`, scoped FK to project, optional FK `(workspace_id, project_id, milestone_id) → project_milestones(workspace_id, project_id, id)`, unique `(workspace_id, project_id, id)` | `title`, optional `description` and `due_date`, `status` todo/in_progress/done, `priority` low/normal/high. Stable order by creation time and ID. |
| `task_labels` | PK `id`, scoped FK to project, unique `(workspace_id, project_id, id)` | `name` unique per project by normalized value |
| `task_label_links` | PK `(workspace_id, project_id, task_id, label_id)`, scoped composite FKs to tasks and task_labels | A label can be associated once per task within its project. |
| `snippet_folders` | PK `id`, FK to workspace, unique `(workspace_id, id)` | `name` unique per workspace by normalized value. Single level. |
| `snippets` | PK `id`, FK to workspace, optional FK `(workspace_id, folder_id) → snippet_folders(workspace_id, id)`, unique `(workspace_id, id)` | `title`, optional `description`, `language`, `code`, `is_favorite`. Plain text is a language option. |
| `snippet_tags` | PK `id`, FK to workspace, unique `(workspace_id, id)` | `name` unique per workspace by normalized value |
| `snippet_tag_links` | PK `(workspace_id, snippet_id, tag_id)`, scoped composite FKs to snippets and snippet_tags | A tag can be associated once per snippet within its workspace. |
| `note_folders` | PK `id`, FK to workspace, unique `(workspace_id, id)` | `name` unique per workspace by normalized value. Single level. |
| `notes` | PK `id`, FK to workspace, optional FK `(workspace_id, folder_id) → note_folders(workspace_id, id)` | `title`, `body_markdown`, positive integer `revision` starting at 1. Writes use a revision precondition with an atomic revision increment. |

For scoped FKs to a project, `(workspace_id, project_id)` references `projects(workspace_id, id)`. Junctions reference the corresponding scoped unique tuples in both parents. Define name normalization consistently before writing migrations. Scope coordinates and identifiers are immutable for existing resources. Optional folder and milestone associations may change within their scope.

```mermaid
erDiagram
    AUTH_USERS ||--o| USER_PREFERENCES : has
    AUTH_USERS ||--o{ WORKSPACES : owns
    WORKSPACES ||--o{ PROJECTS : contains
    PROJECTS ||--o{ PROJECT_MILESTONES : tracks
    PROJECTS ||--o{ TASKS : contains
    PROJECT_MILESTONES |o--o{ TASKS : groups
    PROJECTS ||--o{ TASK_LABELS : defines
    TASKS ||--o{ TASK_LABEL_LINKS : has
    TASK_LABELS ||--o{ TASK_LABEL_LINKS : classifies
    WORKSPACES ||--o{ SNIPPET_FOLDERS : contains
    WORKSPACES ||--o{ SNIPPETS : contains
    SNIPPET_FOLDERS |o--o{ SNIPPETS : groups
    WORKSPACES ||--o{ SNIPPET_TAGS : defines
    SNIPPETS ||--o{ SNIPPET_TAG_LINKS : has
    SNIPPET_TAGS ||--o{ SNIPPET_TAG_LINKS : classifies
    WORKSPACES ||--o{ NOTE_FOLDERS : contains
    WORKSPACES ||--o{ NOTES : contains
    NOTE_FOLDERS |o--o{ NOTES : groups
```

## Required initial indexes

Primary keys and scoped unique constraints provide identity and FK target indexes. Add these supporting indexes during the owning milestone, consolidating equivalent prefixes after query-plan review.

| Access pattern | Indexes |
| --- | --- |
| Owned workspaces | `workspaces(owner_id, id)` |
| Project list and status | `projects(workspace_id, updated_at DESC, id DESC)`, `projects(workspace_id, status, updated_at DESC, id DESC)` |
| Project milestones and task lists | `project_milestones(workspace_id, project_id, due_date, id)`, `tasks(workspace_id, project_id, status, created_at, id)`, `tasks(workspace_id, project_id, milestone_id)` |
| Tag and label reverse lookups | `snippet_tag_links(workspace_id, tag_id, snippet_id)`, `task_label_links(workspace_id, project_id, label_id, task_id)` |
| Scoped snippet and note lists | On each table, `(workspace_id, updated_at DESC, id DESC)` and `(workspace_id, folder_id, updated_at DESC, id DESC)` |
| Scoped folders, labels and tags | Normalized unique-name indexes beginning with the workspace and, for task labels, project coordinates |

Search is a bounded, paginated, parameterized case-insensitive literal substring match across the required fields, combined with workspace and module filters. Define escaping of wildcard characters. Review realistic query plans before selecting additional indexes such as trigrams. Keep global search schema out of the MVP. Utility inputs and outputs have no tables.

## Authorization

Grant only necessary Data API operations to authenticated users. Enable RLS for every exposed table. Grant no business data access to anonymous sessions. Preferences compare the authenticated identity with `user_id`. Workspaces compare it with `owner_id`. Child and junction policies require the existence of the matching workspace owned by that user. Use `USING` for visible or writable existing rows and `WITH CHECK` for proposed insert and update rows. Restrict mutation of identifiers and scope fields with column grants or database checks against old values as appropriate. Use composite FKs to enforce ancestry independently of RLS. Test direct API and any RPC calls as two users and an anonymous client. [Supabase RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Deletion

- Workspace deletion cascades through owned projects, milestones, tasks, folders, snippets, notes, labels, tags, and junctions. Project deletion cascades through its tasks, milestones, labels, and links. Require explicit confirmation before either action.
- Deleting a folder removes the folder assignment and retains its notes or snippets. Deleting a milestone clears task milestone assignments. Use column-specific FK nulling or an equivalent atomic operation that preserves required scope columns. Verify column-specific nulling support on the selected PostgreSQL version and test concurrent deletion and cascade behavior. [PostgreSQL foreign-key constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).
- Deleting a task, snippet, label or tag removes its junction rows. Deleting an auth user cascades to preferences and workspaces. A self-service account deletion flow and retention policy remain open. Active rows are physically deleted after confirmation, while backup copies follow the eventual retention policy.

## Milestone 3 implemented schema

The Milestone 3 migration introduces only `public.profiles`. `id` is the primary key and cascading foreign key to `auth.users.id`. `display_name` is constrained to a trimmed name of 1–80 characters without control characters. `created_at` and `updated_at` are server-managed. The primary key supports ownership lookups. An Auth insert trigger validates metadata before creating the row and an idempotent backfill handles existing users. An authenticated role can read its own row and update only `display_name`. Anonymous and client insert/delete permissions are excluded. The workspace and project schema is covered in Milestone 4.0 below. `user_preferences` remains planned. See the [migration](../supabase/migrations/20261210000000_create_profiles.sql) and [policy tests](../supabase/tests/database/profiles.test.sql).

### Final Milestone 3 evidence

The project owner confirmed applying the migration, enabling RLS and exercising isolation across accounts. The closure audit inspected the migration and the 15-assertion pgTAP suite. It did not run the suite or independently query hosted database metadata. SQL history remains unchanged. The generated public-schema types contain all four profile columns. Generated Insert and Update shapes do not represent PostgREST column grants or RLS, and DevSpace only reads the current profile and writes its display name.

## Milestone 4.0 implemented schema

The versioned migration adds `workspaces`, `projects`, `project_milestones`, `tasks`, `task_labels` and `task_label_links` with the approved composite ancestry. `tasks.position` supplements the chronological order with persistent lane ordering. Milestones and labels have managed timestamps, and milestones have optional descriptions. Timeline fields remain `date`. No progress value is stored. See the [implemented schema and ER diagram](WORKSPACE_PROJECT_DATA_MODEL.md).

### Hosted schema evidence

The read-only linked catalog returned PostgreSQL 17.12, both versioned migrations, RLS on all seven application tables, the enabled profile signup trigger, and the scoped foreign keys with the expected delete actions. A fresh Supabase CLI generation matched the repository type artifact byte for byte after formatting. The authorized hosted mutation matrix passed at M4.0 closure and again during M4.1 remediation. [Project status](PROJECT_STATUS.md)
