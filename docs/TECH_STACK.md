# Technology stack

The product brief establishes this baseline. Adoption timing and fallback choices are proposals. Verify maintained versions, compatibility, licenses, and appropriate deployment limits when adopting dependencies. Milestone 1 selects exact direct dependency versions. The existing pnpm lockfile resolves all declared versions. Milestone 1.1 verified the install and quality gate in the actual project root using a populated offline pnpm store.

## Foundation versions

| Tool or package | Selected version | Purpose |
| --- | --- | --- |
| Node.js | 26.13.0 | LTS development and CI pin. Project engine range is 26.13.0 through the end of Node.js 26. |
| pnpm | 12.16.1 | Exact package manager version in package metadata |
| React and React DOM | 19.3.1 | The only direct runtime dependencies (MIT) |
| Vite and its React plugin | 8.4.1 and 6.3.1 | Build and Fast Refresh (MIT). The plugin accepts Vite 8. Both accept Node 26. |
| TypeScript | 5.9.3 | Explicit strict typecheck (Apache-2.0). Chosen within the supported typescript-eslint parser range. |
| Node, React and React DOM types | 26.6.11, 19.3.3 and 19.3.0 | Node and React declarations (MIT) |
| ESLint and @eslint/js | 9.39.5 each | Flat config and JavaScript rules (MIT) |
| typescript-eslint | 8.74.0 | TypeScript syntax and rules (MIT) |
| React Hooks and Fast Refresh ESLint plugins | 7.1.1 and 0.5.8 | Hooks correctness and valid Fast Refresh exports (MIT) |
| Prettier | 3.9.10 | Development formatting (MIT) |
| Vitest | 5.1.2 | Node-based render smoke test (MIT). Supports Vite 8 and Node 26. |

Inspection used CachyOS Linux x86_64, Node.js 26.13.0, pnpm 12.16.1 and Git 2.56.1. Milestone 1.1 verified 15 direct packages and 10 installed direct peer relationships against package metadata. The lockfile installed 189 packages for the local platform, including optional platform bindings. The production dependency tree contains React, React DOM, and the transitive scheduler package. Registry access remains unavailable in the validation sandbox. See [project status](PROJECT_STATUS.md) for the complete validation record.

[Node.js releases](https://nodejs.org/en/about/previous-releases) · [Vite guide](https://vite.dev/guide/) · [Vitest guide](https://vitest.dev/guide/) · [typescript-eslint compatibility](https://typescript-eslint.io/users/dependency-versions/).

## Adoption by milestone

| Technology | First use | Evaluation |
| --- | --- | --- |
| React | M1 | Required for the SPA. Use native controls and component state first. |
| Vite | M1 | Required for development and static builds. SSR adds no MVP requirement. |
| TypeScript, strict | M1 | Required for contract safety. Add a separate typecheck to CI. |
| pnpm | M1 | Required package manager. Pin the toolchain and commit its lockfile with scaffolding. |
| Vitest | M1 | Use for pure logic and a foundation smoke check. |
| React Router | M2 | Use for nested layouts, deep links, and route splitting. A single foundation entry can precede it. |
| Tailwind CSS v4 | M2 | Use semantic CSS variables and utilities with the supported Vite integration. Verify the target browser matrix. |
| Lucide React | M2 | Use named icons when they improve navigation or actions. Keep text labels or accessible names. |
| React Testing Library | M2 | Use for meaningful component and keyboard interactions. |
| Supabase and Supabase Auth | M3 | Use one client SDK for managed identity and typed API access. Avoid an extra custom auth service. |
| PostgreSQL | M3 | Required relational store. Use Supabase migrations and generated client types. |
| Zod | M3 | Add for runtime validation at form and configuration boundaries. Database constraints remain authoritative. |
| Playwright | M3 planned | Evaluated for live identity flows. Guest rendering was verified in the in-app browser. Live authenticated automation remains open. The milestone includes an isolated-environment browser procedure and Vitest/jsdom coverage. |
| TanStack Query | M4 | Add when remote workspace and resource collections need cache, invalidation, and pagination. Simple auth/session lifecycle stays in the auth adapter. |
| React Hook Form | M4 conditional | Use for sufficiently complex forms with reusable validation, field errors, and dirty states. Keep simple forms native or local. |
| Zustand | M2 or later, conditional | Adopt for an observed shared client-only state need across routes. URL, context, or local state may cover the MVP. |
| Monaco Editor | M5 conditional | Preferred for snippets. Evaluate worker loading, accessibility, CSP, bundle cost, and the plain-text fallback before integrating. |
| CodeMirror | M6 conditional | Preferred Markdown editor. Use only needed extensions. Compare against a textarea if editor cost exceeds the workflow benefit. Preview safety is a separate responsibility. |
| Vercel | M12, or earlier approved preview | Target static hosting. Verify deployment headers, SPA fallback, and environment separation when hosting is introduced. |

Use Web APIs for utilities where available. Add narrowly scoped parsing, hashing, or diff packages only for demonstrated needs and use a worker for measured main-thread bottlenecks. Evaluate Markdown parsing and sanitization at M6. Keep editor and tool-specific code in lazy route chunks. Add any editor adapter only for concrete lifecycle or integration needs.

Do not use Next.js, shadcn/ui or heavy animation libraries without explicit owner approval. Avoid an ORM, generic service framework, or monorepo tooling while the single SPA and migration directory suffice. Record dependency changes and exceptions in the relevant milestone evidence.

[Official Tailwind Vite integration](https://tailwindcss.com/docs/installation/using-vite).

## Milestone 2 additions

| Package | Version | Responsibility |
| --- | --- | --- |
| Tailwind CSS and official Vite plugin | 4.3.5 | CSS-first theme utilities and generated stylesheet. Both are build-only dependencies (MIT). |
| Lucide React | 1.87.0 | Named shell and navigation icons (ISC). One added direct runtime dependency. |
| React Testing Library | 16.3.3 | Behavior and accessible-role queries (MIT). |
| DOM Testing Library | 10.4.2 | Peer dependency of React Testing Library (MIT). |
| jsdom | 26.1.0 | Emulated DOM for selected Vitest files (MIT). |

Node 26.13.0, pnpm 12.16.1, React 19.3.1, Vite 8.4.1, and Vitest 5.1.2 remain in use. Milestone 2.1 verified and adopted the already-installed React Router 8.5.3 (MIT) as a direct runtime dependency for declarative SPA routing. Its declared Node.js minimum is 22.22.0 and its React and React DOM peer minimum is 19.2.7. It replaces the temporary History API adapter. See [Decision log](DECISION_LOG.md).

## Milestone 3 additions

| Package | Version | Responsibility |
| --- | --- | --- |
| `@supabase/supabase-js` | 2.120.0 | Supported SDK for Supabase Auth, PKCE and typed PostgreSQL Data API access (MIT). The managed session lifecycle avoids custom protocol code. |
| Zod | 4.6.7 | Runtime configuration and input validation (MIT). Native constraints alone do not cover typed configuration, UTF-8 byte limits and password confirmation. |

The existing direct pins and toolchain remain unchanged. Native forms and feature-local state cover current needs, so no form framework, server cache or global store is required. See [project status](PROJECT_STATUS.md) for measured bundle output.

The current lockfile also pins Supabase CLI 3.5.0 as a development dependency. Use `pnpm exec supabase` for linked migrations and type generation with the required authorization. The CLI is not a browser dependency. The generated TypeScript schema is imported as a type by the Supabase SDK adapter.

## Milestone 4.1 addition

`@tanstack/react-query` 5.108.7 (MIT) adds account-scoped collection caching, mutation lifecycle and request cancellation. Registry metadata declares React 18 or 19 support and pins `@tanstack/query-core` 5.108.7. Local state would require owning cache invalidation and cancellation in each consumer. No devtools, form framework or persistent cache was added. The protected branch loads Query with the workspace shell. [Measured build](PROJECT_STATUS.md#milestone-41-workspace-management)

## Milestone 4.2 reuse

Project routes reuse React Router 8.5.3, the existing generated Supabase types and Supabase JS 2.120.0, Zod 4.6.7 and TanStack Query 5.108.7. The manifest and lockfile are unchanged. The project branch loads on demand under the authenticated workspace. See [production measurements](PROJECT_STATUS.md#milestone-42-project-management).
