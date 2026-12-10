# Coding standards

The foundation uses single quotes, semicolons, trailing commas where supported, two-space indentation, LF line endings, and final newlines. Prettier formats source and build configuration. Markdown keeps its existing author-controlled layout. ESLint owns behavioral and maintainability rules. Run the same `pnpm check` gate used by CI.

TypeScript checks the app, co-located tests and `vite.config.ts` with bundler module resolution, isolated modules, unused-symbol checks, exact optional properties, safe indexed access and strict mode. `skipLibCheck` applies to declaration files from dependencies. Source, tests and configuration still undergo full checking. Vite transpiles source and does not replace `pnpm typecheck`.

- Use strict TypeScript. Represent expected error and loading states explicitly. Narrow unknown values and validate runtime input at trust boundaries. Prefer inference and generated database types over unchecked assertions.
- Use PascalCase for components and exported types, camelCase for values and functions, and snake_case for SQL identifiers. Give names the vocabulary of the owning feature.
- Keep components focused on composing and rendering UI. Use hooks for React lifecycle concerns and pure functions for validation or transformations when needed. Use semantic controls and preserve normal browser behavior where possible.
- Keep feature data access out of view components. Scope queries explicitly, select required columns, page collections, and centralize error translation where shared. Keep mutation retries safe and deliberate.
- Keep schema, grants, policies and constraints reproducible from migrations. Test upgrades and destructive changes against representative local data before rollout. Preserve client compatibility across deployments.
- Review the dependency and bundle impact of new features. Lazy-load editors and large route-specific modules. Add comments where they explain an invariant or trade-off.
- Keep changes scoped and preserve existing data and caller behavior outside the stated requirement. Include checks and any verification gaps in the change summary. Update relevant docs and project status with evidence. See [testing strategy](TESTING_STRATEGY.md) and [repository instructions](../AGENTS.md).

Use semantic Tailwind classes mapped to the [design system](DESIGN_SYSTEM.md). Keep feature markup free of hard-coded palette values. Use named icon imports and accessible labels on icon-only controls. Check keyboard focus and both themes for newly introduced interaction states.
