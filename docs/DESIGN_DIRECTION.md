# Design direction

Build a compact work surface around documents, lists, boards and editors. Linear, Raycast, GitHub, and Vercel Dashboard inform density, keyboard navigation, readable technical content, and restrained surfaces. DevSpace will have original layouts and visual identity.

## Layout and visual system

- Use a workspace switcher and grouped primary navigation in a persistent desktop sidebar. Place the route title and primary action in the content header. Give lists and editors the available content area. A first-use screen guides the user to create a workspace.
- At narrower widths, offer an accessible collapsible navigation and stack secondary panels. Support a task list when a board is too wide. Contain horizontal scrolling within code editors or boards where needed.
- Use semantic tokens for canvas, surface, border, text, muted text, focus, accent and statuses. Use a neutral palette and one accent with subtle borders and modest corner radii. Avoid decorative gradients, glass effects, oversized headings, and ornamental cards or shadows.
- Prefer a system sans-serif stack and a system monospace stack for code and technical values. Start with a 4 px spacing increment and refine row density with real content. Keep controls large enough to operate comfortably. Use text and recognizable icons alongside status color.
- Provide system, light, and dark modes using the same semantic roles. Ensure text contrast, focus treatment and surfaces stay distinct in both themes.

## Interaction and accessibility

- Keep primary actions predictable. Use explicit labels, field-level validation, and destructive confirmations that name the affected resource. Preserve user input across recoverable failures.
- Support tab navigation, visible focus, semantic landmarks and headings, focus return from dialogs, and concise announcements for changes such as copy and autosave. Respect reduced-motion preferences and keep transitions functional.
- Make board status changes available by keyboard and menu. Provide a usable plain-text editing path where rich editors are unsuitable. For global shortcuts in M10, avoid capturing editable fields and document conflicts with browser or assistive technology shortcuts.
- Validate against WCAG 2.2 AA where applicable, including contrast, zoom, reflow, target size, and keyboard operation. Evaluate behavior using realistic long content, both themes, an assistive technology smoke pass, and keyboard-only end-to-end flows. Automated checks supplement manual review. [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

The design system will be specified and built in M2. Performance, content density, and usability details will be refined from implementation evidence.

## Milestone 2 application

The implemented shell fills the viewport with a floating rail that follows the current theme and a workspace header. Overview organizes its four preview routes into a grid of individual cards on a neutral surface and places the Projects and Appearance panels beneath it. Module pages identify development status and Settings exposes theme preferences. See the [design system](DESIGN_SYSTEM.md) for the actual token inventory and component conventions and [project status](PROJECT_STATUS.md) for visual validation limits.
