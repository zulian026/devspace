# DevSpace design system

DevSpace uses an edge-to-edge workspace with a floating, theme-aware navigation rail and a neutral content canvas. The overview uses individual preview cards on a neutral workspace surface. Projects and Workspace settings have dedicated shortcut panels below the directory. Appearance remains available under global Settings. Expanding the rail reveals navigation labels and the local preview context.

## Semantic tokens

`src/shared/styles/tokens.css` is the source of truth. Edit role values there and map used roles into Tailwind with `@theme inline` in `src/index.css`. Use semantic colors in utilities such as `bg-canvas`, `text-secondary`, and `border-strong-border`. Each color uses `light-dark()` and inherits the document color scheme.

| Color roles | Use |
| --- | --- |
| Canvas, sidebar, surface, elevated | Workspace canvas, disclosure background, control backing, and the module directory cells |
| Overview canvas, panel, panel hover, feature, feature hover | Dashboard background, module cards, and the highlighted Projects shortcut |
| Rail, rail foreground, rail hover, rail icon, rail active, rail active foreground, rail focus | Desktop navigation, with separate active and focus colors |
| Hover, active | Interactive row feedback and route selection |
| Foreground, secondary, muted | Main content, explanatory content and metadata |
| Border, strong border | Structural separation and discernible control boundaries |
| Accent, accent text, accent foreground | Filled actions, links or selected text, and text on the accent |
| Focus | A visible outline around keyboard-focused controls |
| Success, warning, destructive, destructive foreground | Semantic state colors and foreground on destructive actions |

Representative light/dark values are canvas `#ffffff` / `#101216`, sidebar `#f7f8fa` / `#15181e`, foreground `#181b21` / `#f4f6fa`, and accent `#1d4ed8` / `#93bbff`. Structural separators can be subtle. Use strong border when the boundary identifies a control.

System UI fonts render interface text. The code stack is system monospace. The scale uses 12 px metadata, 13 px secondary controls and descriptions, 14 px body and navigation labels, 16 px emphasis, 18 px sections, and 24 px page headings at default zoom. The overview title scales from 28 to 40 px. Keep body copy left-aligned and to a readable line length. The spacing unit is 4 px, and control and surface radii are 6 px and 8 px. Icons generally occupy 16 px and never replace the accessible name of an interactive control.

## Primitives

Components live in `src/shared/ui/`. Import the owning file directly.

| Component | Usage |
| --- | --- |
| `Button` | Use for actions. Supports `primary`, `secondary`, `ghost`, and `destructive`. Defaults to `type="button"`. Use native disabled semantics. |
| `IconButton` | Use for compact shell actions and supply `label`. The icon itself is decorative. |
| `Input`, `Textarea`, `Label` | Native fields. Match label `htmlFor` to the field ID, supply appropriate input attributes, and associate field errors through `aria-describedby`. |
| `Separator`, `Badge`, `LocalUserIndicator` | Semantic separator, neutral inline status marker, and a local identity indicator with accessible compact text. |
| `Spinner`, `Skeleton` | Announce loading through the spinner's status text. Pair a decorative skeleton with a meaningful loading announcement in the parent when needed. |
| `EmptyState`, `ErrorState` | Explain an absent or failed resource and expose a real next action when available. Error recovery accepts a retry callback. |
| `ThemeControl` | App-level labeled native select shared across the topbar and Settings. A decorative leading icon sits within the control surface, and the browser provides the dropdown indicator. |

```tsx
<Label htmlFor="name">Name</Label>
<Input id="name" name="name" required />
<Button type="submit" variant="primary">Save changes</Button>
```

```tsx
<EmptyState title="No notes yet" description="Saved notes will appear here." />
<ErrorState title="Unable to load notes" description="Check your connection." onRetry={reload} />
```

Custom dialogs, menus, tooltips, toast, and a generic custom select are deferred. The mobile navigation uses a non-modal disclosure with real links. Use native navigation and form elements where suitable.

## Theme and layout

System is the default and follows live OS changes through CSS `color-scheme`. Explicit light or dark sets a root data attribute and persists `light` or `dark` under `devspace.theme`. System removes that key. Both controls share one React context. Restricted storage falls back to session state. A small inline head script reads the saved choice before paint. A future CSP should authorize the emitted script with its exact hash or an appropriate response nonce. Avoid `unsafe-inline`.

At a 56 rem breakpoint the workspace uses a desktop grid with a header spanning both columns. Navigation defaults to a 4 rem icon rail and expands to 12 rem. Rounded navigation and session surfaces sit 0.75 rem away from the left edge. Compact entries keep accessible names and tooltips. At narrower widths the header opens the existing in-flow navigation disclosure. The module directory uses two columns on small screens and four from 68 rem. The shortcut panels stack below 48 rem. Shell controls have 44 CSS px touch targets on mobile. The shell takes up at least the viewport height and expands with content. The footer follows document flow on short screens.

Circular navigation icon backgrounds distinguish entry points. The active route uses a high-contrast pill, higher text weight, and `aria-current`. Rail focus colors are separate from the canvas focus color. The skip link targets a focusable `main`. Route changes focus `main`, and opening the mobile disclosure focuses its first link. Escape closes the disclosure and restores focus.

Reduced-motion preference disables optional transitions and spinner rotation. Normal interaction transitions last 120 ms and are limited to background and foreground color. Avoid layout animation, decorative motion and implicit loading states in new features.

## Authentication and account

Auth screens use the workspace brand, shared native controls and a single fluid column capped at 400 px. Field labels, autocomplete, form-level errors and status messages provide the interaction contract. Links and buttons retain tokenized focus indicators. The profile surface pairs an editable display name with the read-only identity email. Compact navigation uses named profile and sign-out controls. Expanded navigation and mobile disclosure expose the same actions.

## Workspace management patterns

The floating rail uses a native disclosure for workspace links and displays the active workspace with a compact initial mark. The disclosure has a bounded scrollable list, explicit actions, and keyboard dismissal. Mobile places it within the existing navigation disclosure. Management uses a list with separators. Settings uses labeled native controls and inline validation. Permanent deletion uses a dedicated confirmation route with the exact workspace name and a destructive action. Theme tokens and existing focus indicators are shared with the rest of the shell.

## Project management patterns

Projects use a flat, divided list with compact status labels and native search, filter and sort controls. Name and description wrap without changing their accessible text. The toolbar and rows reflow on narrow viewports. Breadcrumbs carry workspace context and project-child routes retain the Projects navigation state. Archive uses a distinct status action. Permanent deletion uses the workspace confirmation pattern with the exact project name and a clear parent-workspace reference.
