// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from './App';
import {
  sampleWorkspace,
  sessionFor,
  testClient,
} from '../features/auth/test-client';

const scoped = '/w/' + sampleWorkspace.id;

async function traverseHistory(direction: 'back' | 'forward') {
  await act(async () => {
    const navigated = new Promise<void>((resolve) => {
      window.addEventListener('popstate', () => resolve(), { once: true });
    });
    window.history[direction]();
    await navigated;
  });
}

async function renderWorkspace(legacyHeading?: string) {
  const view = render(<App client={testClient(sessionFor()).client} />);
  await screen.findByRole('main');
  if (legacyHeading)
    await screen.findByRole('heading', { name: legacyHeading, level: 1 });
  if (window.location.pathname === '/') {
    await screen.findByRole('heading', {
      name: sampleWorkspace.name,
      level: 1,
    });
  }
  return view;
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test('renders the developer workspace, main landmark, and real navigation links', async () => {
  await renderWorkspace();

  expect(screen.getByRole('main')).toBeTruthy();
  expect(
    screen.getByRole('heading', { level: 1, name: 'Your developer workspace' }),
  ).toBeTruthy();
  expect(
    screen.getByText('Everything developers need, in one workspace.'),
  ).toBeTruthy();
  expect(
    screen.getByRole('link', { name: 'Skip to content' }).getAttribute('href'),
  ).toBe('#main-content');
  const main = within(screen.getByRole('main'));
  expect(
    main
      .getByRole('link', { name: /Start with Projects/ })
      .getAttribute('href'),
  ).toBe(scoped + '/projects');
  expect(
    main.getByRole('link', { name: /Workspace settings/ }).getAttribute('href'),
  ).toBe(scoped + '/settings');

  const navigation = screen.getByRole('navigation', {
    name: 'Primary navigation',
  });
  expect(within(navigation).getAllByRole('link')).toHaveLength(6);
  expect(
    within(navigation)
      .getByRole('link', { name: 'Overview' })
      .getAttribute('aria-current'),
  ).toBe('page');
});

test('opens a module, updates URL and active state, and moves focus to its main content', async () => {
  await renderWorkspace();
  const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
  const projects = within(nav).getByRole('link', { name: 'Projects' });
  fireEvent.click(projects);
  await screen.findByRole('heading', { level: 1, name: 'Projects' });

  expect(window.location.pathname).toBe(scoped + '/projects');
  expect(document.title).toBe('Projects | DevSpace');
  expect(projects.getAttribute('aria-current')).toBe('page');
  expect(
    within(nav)
      .getByRole('link', { name: 'Overview' })
      .hasAttribute('aria-current'),
  ).toBe(false);
  expect(
    screen.getByRole('heading', { level: 1, name: 'Projects' }),
  ).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('main'));

  const notes = within(nav).getByRole('link', { name: 'Notes' });
  fireEvent.click(notes);
  expect(screen.getByRole('heading', { level: 1, name: 'Notes' })).toBeTruthy();
  expect(document.title).toBe('Notes | DevSpace');

  await traverseHistory('back');
  await waitFor(() => expect(document.title).toBe('Projects | DevSpace'));
  expect(window.location.pathname).toBe(scoped + '/projects');
  expect(projects.getAttribute('aria-current')).toBe('page');
  expect(document.activeElement).toBe(screen.getByRole('main'));

  await traverseHistory('forward');
  await waitFor(() => expect(document.title).toBe('Notes | DevSpace'));
  expect(window.location.pathname).toBe(scoped + '/notes');
  expect(notes.getAttribute('aria-current')).toBe('page');
  expect(document.activeElement).toBe(screen.getByRole('main'));
});

test('starts with a compact rail, expands, and collapses while keeping link names', async () => {
  const { getByRole } = await renderWorkspace();
  const expand = getByRole('button', { name: 'Expand sidebar' });
  expect(expand.getAttribute('aria-expanded')).toBe('false');
  const snippets = within(
    getByRole('navigation', { name: 'Primary navigation' }),
  ).getByRole('link', { name: 'Snippets' });
  expect(snippets.getAttribute('title')).toBe('Snippets');

  fireEvent.click(expand);
  const collapse = getByRole('button', { name: 'Collapse sidebar' });
  expect(collapse.getAttribute('aria-expanded')).toBe('true');
  expect(snippets.hasAttribute('title')).toBe(false);
  fireEvent.click(collapse);
  expect(expand.getAttribute('aria-expanded')).toBe('false');
  expect(snippets.getAttribute('title')).toBe('Snippets');
});

test('mobile disclosure focuses navigation, restores focus with Escape, and closes on navigation', async () => {
  await renderWorkspace();
  const toggle = screen.getByRole('button', { name: 'Open navigation' });
  fireEvent.click(toggle);
  let nav = screen.getByRole('navigation', { name: 'Mobile navigation' });
  const overview = within(nav).getByRole('link', { name: 'Overview' });
  expect(document.activeElement).toBe(overview);
  fireEvent.keyDown(overview, { key: 'Escape' });
  expect(
    screen.queryByRole('navigation', { name: 'Mobile navigation' }),
  ).toBeNull();
  expect(document.activeElement).toBe(toggle);

  fireEvent.click(toggle);
  nav = screen.getByRole('navigation', { name: 'Mobile navigation' });
  fireEvent.click(within(nav).getByRole('link', { name: 'Utilities' }));
  expect(
    screen.queryByRole('navigation', { name: 'Mobile navigation' }),
  ).toBeNull();
  expect(
    screen.getByRole('heading', { name: 'Utilities', level: 1 }),
  ).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('main'));
});

test('synchronizes both theme controls, retains explicit preferences, and returns system control to CSS', async () => {
  window.history.replaceState(null, '', '/settings');
  const app = await renderWorkspace();
  const settings = within(
    screen.getByRole('main'),
  ).getByRole<HTMLSelectElement>('combobox', { name: 'Theme' });
  expect(settings.value).toBe('system');
  expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

  fireEvent.change(settings, { target: { value: 'dark' } });
  expect(
    within(screen.getByRole('banner')).getByRole<HTMLSelectElement>(
      'combobox',
      { name: 'Theme' },
    ).value,
  ).toBe('dark');
  expect(localStorage.getItem('devspace.theme')).toBe('dark');
  expect(document.documentElement.dataset.theme).toBe('dark');
  app.unmount();
  await renderWorkspace();
  expect(document.documentElement.dataset.theme).toBe('dark');

  const control = within(screen.getByRole('main')).getByRole('combobox', {
    name: 'Theme',
  });
  fireEvent.change(control, { target: { value: 'light' } });
  expect(document.documentElement.dataset.theme).toBe('light');
  fireEvent.change(control, { target: { value: 'system' } });
  expect(localStorage.getItem('devspace.theme')).toBeNull();
  expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
});

test('applies a theme for the session when browser storage is unavailable', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException();
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException();
  });
  await renderWorkspace();
  fireEvent.change(screen.getByRole('combobox', { name: 'Theme' }), {
    target: { value: 'dark' },
  });
  expect(document.documentElement.dataset.theme).toBe('dark');
});

test('loads the not-found route directly and offers working recovery navigation', async () => {
  window.history.replaceState(null, '', '/missing');
  await renderWorkspace();
  expect(document.title).toBe('Page not found | DevSpace');
  expect(
    screen.getByRole('heading', { name: 'Page not found', level: 1 }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole('link', { name: 'Back to overview' }));
  expect(
    await screen.findByRole('heading', {
      name: 'Your developer workspace',
      level: 1,
    }),
  ).toBeTruthy();
  expect(window.location.pathname).toBe(scoped);
});

test('preserves initial skip-link focus order on root and restored routes under StrictMode while focusing main on transitions', async () => {
  const firstRender = render(
    <StrictMode>
      <App client={testClient(sessionFor()).client} />
    </StrictMode>,
  );
  await screen.findByRole('heading', {
    name: sampleWorkspace.name,
    level: 1,
  });
  expect(window.location.pathname).toBe(scoped);
  expect(document.activeElement).toBe(document.body);
  expect(
    document.querySelector('a, button, input, select, textarea, [tabindex]'),
  ).toBe(screen.getByRole('link', { name: 'Skip to content' }));

  const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
  fireEvent.click(within(nav).getByRole('link', { name: 'Projects' }));
  await screen.findByRole('heading', { level: 1, name: 'Projects' });
  expect(
    screen.getByRole('heading', { level: 1, name: 'Projects' }),
  ).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('main'));

  firstRender.unmount();
  window.history.replaceState(null, '', scoped + '/projects');
  render(
    <StrictMode>
      <App client={testClient(sessionFor()).client} />
    </StrictMode>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Projects' });
  expect(document.activeElement).toBe(document.body);

  fireEvent.click(
    within(
      screen.getByRole('navigation', { name: 'Primary navigation' }),
    ).getByRole('link', { name: 'Notes' }),
  );
  expect(screen.getByRole('heading', { level: 1, name: 'Notes' })).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('main'));

  await traverseHistory('back');
  await waitFor(() =>
    expect(
      screen.getByRole('heading', { level: 1, name: 'Projects' }),
    ).toBeTruthy(),
  );
  expect(document.activeElement).toBe(screen.getByRole('main'));
});

test('wraps long unbroken workspace names in workspace settings and deletion headings', async () => {
  const longName = 'WorkspaceUnbroken' + 'X'.repeat(83);
  const sdk = testClient(sessionFor());
  sdk.workspaces.set('user-a', [{ ...sampleWorkspace, name: longName }]);
  window.history.replaceState(null, '', scoped + '/settings');
  render(
    <StrictMode>
      <App client={sdk.client} />
    </StrictMode>,
  );
  await screen.findByRole(
    'heading',
    { level: 1, name: 'Workspace settings' },
    { timeout: 4000 },
  );
  expect(
    within(screen.getByRole('main')).getByText(longName).className,
  ).toContain('wrap-anywhere');

  fireEvent.click(
    within(screen.getByRole('main')).getByRole('link', {
      name: 'Review deletion',
    }),
  );
  await screen.findByRole('heading', { level: 1, name: 'Delete workspace' });
  const warning = within(screen.getByRole('main')).getByText(
    (_, node) =>
      node?.tagName === 'P' && Boolean(node.textContent?.includes(longName)),
  );
  expect(warning.className).toContain('wrap-anywhere');
});

test.each([
  ['/projects/', 'Projects', 'Projects | DevSpace', 'Projects'],
  ['/Projects', 'Page not found', 'Page not found | DevSpace', null],
  ['/projects/unknown', 'Page not found', 'Page not found | DevSpace', null],
])(
  'keeps the content, title and active navigation in sync for %s',
  async (path, heading, title, activeLink) => {
    window.history.replaceState(null, '', path);
    await renderWorkspace(heading);

    expect(
      screen.getByRole('heading', { level: 1, name: heading }),
    ).toBeTruthy();
    expect(document.title).toBe(title);
    const navigation = screen.getByRole('navigation', {
      name: 'Primary navigation',
    });
    const activeLinks = within(navigation).queryAllByRole('link', {
      current: 'page',
    });
    expect(activeLinks.map((link) => link.textContent)).toEqual(
      activeLink ? [activeLink] : [],
    );
  },
);
