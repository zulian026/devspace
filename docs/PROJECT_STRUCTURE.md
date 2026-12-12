# Project structure

## Milestone 1 layout

```text
DevSpace/
  .github/workflows/ci.yml   Hosted quality gate definition
  docs/                     Product, architecture and delivery documentation
  index.html                Vite HTML entry and public page metadata
  src/
    main.tsx                Browser entry and React root
    index.css               Minimal readable defaults
    app/
      App.tsx               Foundation confirmation screen
      App.test.tsx          Node-based render smoke test
```

Tooling configuration lives at the root. Create directories when an approved milestone gives them a responsibility. The foundation screens sit in `src/app/` and use relative imports.

## Planned feature layout

```text
DevSpace/
  AGENTS.md
  README.md
  docs/
  src/
    app/                 Application entry, route composition, providers, shell
    features/
      auth/              Session adapter, screens, account preferences
      workspaces/        Workspace selection, management and settings
      projects/          Project, task, milestone and label workflows
      snippets/          Snippets, folders, tags and favorites
      notes/             Notes, folders, autosave and preview
      utilities/         Local transforms and tools
    shared/
      ui/                Domain-neutral primitives
      lib/               Platform adapters and domain-neutral helpers
      styles/            Theme tokens and global styles
  supabase/
    migrations/          Versioned schema and policy changes
    tests/               Database and policy checks
  e2e/                   Browser flows and isolated fixtures
```

The app composes screens from documented feature entries. A feature owns its views, queries, mutations, schemas and tests. Start flat and group files when their number warrants it. Keep generated database types alongside the shared Supabase adapter. A feature may consume another feature's public interface where needed. Keep shared code independent of features, and resolve circular dependencies through app-level composition. Co-locate unit and component tests with their subject. Keep reusable integration fixtures near their suite.

## Milestone 2 layout

`src/app/` now owns declarative React Router definitions and page composition. `src/app/layout/` contains the shell and its layout styles. `src/app/theme/` owns theme preference and controls. `src/shared/ui/` contains domain-neutral primitives. `src/shared/styles/tokens.css` defines semantic CSS properties and `src/index.css` maps them into Tailwind. Tests remain co-located. Product feature directories will be introduced when their implementation begins.

## Milestone 3 additions

- `src/features/auth/` owns the auth provider, guards, screens, current profile adapter and tests.
- `src/shared/lib/supabase/` owns validated configuration, singleton client and provisional schema types.
- `supabase/migrations/` owns the PostgreSQL schema changes and authorization policies.
- `supabase/tests/database/` owns isolated database policy and trigger tests.

The app layer composes auth and protected shell routes. Shared UI stays independent of authentication.

## Milestone 4.0 additions

The workspace migration is in `supabase/migrations/`. Its pgTAP suite sits beside the unchanged profile suite in `supabase/tests/database/`. Workspace table types extend the database type artifact with provisional entries in `src/shared/lib/supabase/database.types.ts`. The frontend remains on the existing previews. See [workspace data model](WORKSPACE_PROJECT_DATA_MODEL.md).

## Milestone 4.1 additions

`src/app/WorkspaceApp.tsx` is the lazy authenticated route branch. `src/app/providers/AccountQueries.tsx` owns the private QueryClient. `src/features/workspaces/` contains the workspace service and state, route guards, form pages, switcher and integration-style component tests. `src/shared/lib/workspace-path.ts` defines shared route identity validation. [Workspace management](WORKSPACE_MANAGEMENT.md)

## Milestone 4.2 additions

`src/features/projects/` contains the feature domain and validation (`project-model.ts`), typed data access (`project-service.ts`), cache and mutation hooks (`project-queries.ts`), lazy route composition and screens (`ProjectRoutes.tsx`), and behavioral tests (`Project.test.tsx`) and SDK request tests (`project-service.test.ts`). `src/app/WorkspaceApp.tsx` composes the project branch inside the existing workspace guard.
