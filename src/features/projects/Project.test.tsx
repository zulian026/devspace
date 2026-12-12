// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '../../app/App';
import { sampleWorkspace, sessionFor, testClient } from '../auth/test-client';
import { projectInput, type Project } from './project-model';
import { ProjectError, projectService } from './project-service';

const workspace = sampleWorkspace.id;
const other = 'a1000000-0000-4000-8000-000000000082';
const listPath = '/w/' + workspace + '/projects';
const row = (
  name: string,
  suffix: number,
  overrides: Partial<Project> = {},
): Project => ({
  name,
  id: 'a1000000-0000-4000-8001-' + String(suffix).padStart(12, '0'),
  workspace_id: workspace,
  description: null,
  status: 'planned',
  created_at: '2026-12-12T00:00:00Z',
  updated_at: '2026-12-12T01:00:00Z',
  ...overrides,
});
const alpha = row('Alpha', 1, { description: 'Parser library' });
const beta = row('Beta', 2, { status: 'active' });
const archived = row('Retired', 3, { status: 'archived' });
const secondary = row('Secondary workspace project', 4, {
  workspace_id: other,
});
const detailPath = listPath + '/' + alpha.id;
const main = () => within(screen.getByRole('main'));
const heading = (name: string) =>
  screen.findByRole('heading', { name, level: 1 });
const field = (name: string, value: string) =>
  fireEvent.change(main().getByLabelText(name), { target: { value } });
const action = (name: string) => main().getByRole('button', { name });
const follow = (name: string) =>
  fireEvent.click(main().getByRole('link', { name }));
function deferred<T>() {
  let resolve!: (result: T) => void;
  const promise = new Promise<T>((next) => {
    resolve = next;
  });
  return { promise, resolve };
}

function setup(path: string, initial: Project[] = [alpha, beta, archived]) {
  let rows = initial;
  const sdk = testClient(sessionFor());
  const list = vi
    .spyOn(projectService, 'list')
    .mockImplementation(async (_, workspaceId) =>
      rows.filter((p) => p.workspace_id === workspaceId),
    );
  const detail = vi
    .spyOn(projectService, 'detail')
    .mockImplementation(
      async (_, workspaceId, id) =>
        rows.find((p) => p.workspace_id === workspaceId && p.id === id) ?? null,
    );
  const create = vi
    .spyOn(projectService, 'create')
    .mockImplementation(async (_, _owner, workspaceId, input) => {
      const created = row(input.name, 20, {
        ...input,
        workspace_id: workspaceId,
      });
      rows = [...rows, created];
      return created;
    });
  const edit = vi
    .spyOn(projectService, 'update')
    .mockImplementation(async (_, _owner, workspaceId, id, input) => {
      const project = rows.find(
        (p) => p.workspace_id === workspaceId && p.id === id,
      );
      if (!project) throw new ProjectError('unavailable');
      const saved = { ...project, ...input };
      rows = rows.map((p) => (p.id === id ? saved : p));
      return saved;
    });
  const remove = vi
    .spyOn(projectService, 'remove')
    .mockImplementation(async (_, _owner, workspaceId, id) => {
      rows = rows.filter((p) => p.workspace_id !== workspaceId || p.id !== id);
      return id;
    });
  function mount() {
    window.history.replaceState(null, '', path);
    render(
      <StrictMode>
        <App client={sdk.client} />
      </StrictMode>,
    );
  }
  return { sdk, list, detail, create, edit, remove, mount };
}

function go(path: string) {
  act(() => {
    window.history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test('separates loading, a retryable failure and a successful empty project collection', async () => {
  const test = setup(listPath, []);
  const pending = deferred<Project[]>();
  test.list.mockImplementation(() => pending.promise);
  test.mount();
  await heading('Projects');
  expect(main().getByRole('status').textContent).toMatch(/loading projects/i);
  await act(async () => pending.resolve([]));
  expect(await main().findByText('No projects yet')).toBeTruthy();
  cleanup();
  test.list.mockRejectedValue(new ProjectError('permission'));
  test.mount();
  expect((await screen.findByRole('alert')).textContent).toContain(
    'permission',
  );
  test.list.mockResolvedValue([]);
  fireEvent.click(action('Try again'));
  expect(await screen.findByText('No projects yet')).toBeTruthy();
});

test('filters and sorts the same project collection, including archived projects', async () => {
  const test = setup(listPath + '?status=bad&sort=bad');
  test.mount();
  await screen.findByRole('link', { name: 'Alpha' });
  expect(main().queryByRole('link', { name: 'Retired' })).toBeNull();
  const before = test.list.mock.calls.length;
  field('Search projects', 'pArSeR');
  expect(main().getByRole('link', { name: 'Alpha' })).toBeTruthy();
  expect(main().queryByRole('link', { name: 'Beta' })).toBeNull();
  expect(window.location.search).not.toContain('pArSeR');
  field('Search projects', '');
  field('Status filter', 'active');
  expect(main().getByRole('link', { name: 'Beta' })).toBeTruthy();
  expect(main().queryByRole('link', { name: 'Alpha' })).toBeNull();
  field('Status filter', 'archived');
  expect(main().getByRole('link', { name: 'Retired' })).toBeTruthy();
  field('Status filter', 'current');
  field('Sort by', 'name');
  const collection = main().getByRole('list', { name: 'Projects' });
  expect(
    within(collection)
      .getAllByRole('link')
      .map((entry) => entry.textContent),
  ).toEqual(['Alpha', 'Beta']);
  expect(test.list).toHaveBeenCalledTimes(before);
});

test('validates then submits one create and opens the confirmed detail route', async () => {
  const test = setup(listPath + '/new', []);
  const pending = deferred<Project>();
  test.create.mockReturnValue(pending.promise);
  test.mount();
  await heading('New project');
  const submit = action('Create project');
  field('Project name', '\u00a0\u2009');
  fireEvent.click(submit);
  expect(main().getByRole('alert').textContent).toMatch(/1 to 100/);
  expect(test.create).not.toHaveBeenCalled();
  field('Project name', '  New project fixture  ');
  fireEvent.click(submit);
  const form = submit.closest('form');
  if (!form) throw new Error('Expected form');
  fireEvent.submit(form);
  await waitFor(() =>
    expect(test.create).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      'user-a',
      workspace,
      { name: 'New project fixture', description: null, status: 'planned' },
    ),
  );
  const created = row('New project fixture', 20);
  test.detail.mockResolvedValue(created);
  await act(async () => pending.resolve(created));
  await heading(created.name);
  expect(window.location.pathname).toBe(listPath + '/' + created.id);
  expect(
    within(screen.getByRole('navigation', { name: 'Primary navigation' }))
      .getByRole('link', { name: 'Projects' })
      .getAttribute('aria-current'),
  ).toBe('page');
});

test('edits settings, archives explicitly and restores with the chosen status', async () => {
  const test = setup(detailPath + '/settings');
  test.mount();
  await heading('Project settings');
  field('Project name', 'Renamed');
  fireEvent.click(action('Save settings'));
  await screen.findByText('Project settings saved.');
  fireEvent.click(action('Archive project'));
  await screen.findByText('Project archived.');
  expect(main().getByLabelText<HTMLSelectElement>('Status').value).toBe(
    'archived',
  );
  field('Restore to status', 'completed');
  fireEvent.click(action('Restore project'));
  await screen.findByText('Project restored.');
  expect(main().getByLabelText<HTMLSelectElement>('Status').value).toBe(
    'completed',
  );
  const projectLink = within(
    screen.getByRole('navigation', { name: 'Breadcrumb' }),
  ).getByRole('link', { name: 'Renamed' });
  fireEvent.click(projectLink);
  await heading('Renamed');
  expect(screen.getByText('Completed')).toBeTruthy();
});

test('rejects failed deletion, supports cancellation, then returns to an empty list', async () => {
  const test = setup(detailPath + '/settings/delete', [alpha]);
  test.mount();
  await heading('Delete project');
  expect(action('Delete project').hasAttribute('disabled')).toBe(true);
  follow('Cancel');
  await heading('Project settings');
  expect(test.remove).not.toHaveBeenCalled();
  follow('Review deletion');
  await heading('Delete project');
  field('Type the project name to confirm', alpha.name);
  test.remove.mockRejectedValueOnce(new ProjectError('unavailable'));
  fireEvent.click(action('Delete project'));
  expect((await screen.findByRole('alert')).textContent).toMatch(/unavailable/);
  expect(window.location.pathname).toBe(detailPath + '/settings/delete');
  fireEvent.click(action('Delete project'));
  await heading('Projects');
  expect(await screen.findByText('No projects yet')).toBeTruthy();
  expect(window.location.pathname).toBe(listPath);
});

test('leaves invalid workspace and mismatched project routes unavailable', async () => {
  const test = setup(listPath + '/' + secondary.id, [secondary]);
  test.mount();
  await heading('Project unavailable');
  expect(test.detail).toHaveBeenCalledWith(
    expect.anything(),
    workspace,
    secondary.id,
    expect.any(AbortSignal),
  );
  go('/w/' + other + '/projects/' + secondary.id);
  await heading('Workspace unavailable');
  expect(test.detail.mock.calls.every((entry) => entry[1] === workspace)).toBe(
    true,
  );
  go(listPath + '/bad-id');
  await heading('Project unavailable');
  expect(
    test.detail.mock.calls.every((entry) => entry[2] === secondary.id),
  ).toBe(true);
});

test('late reads and writes cannot navigate or leak across workspace and account changes', async () => {
  const test = setup(listPath + '/new', [secondary]);
  const late = deferred<Project>();
  const oldList = deferred<Project[]>();
  test.create.mockReturnValue(late.promise);
  test.list.mockImplementation((_, scope) =>
    scope === workspace ? oldList.promise : Promise.resolve([secondary]),
  );
  test.sdk.workspaces.set('user-a', [
    sampleWorkspace,
    { ...sampleWorkspace, id: other, name: 'Other workspace' },
  ]);
  test.sdk.workspaces.set('user-b', []);
  test.mount();
  await heading('New project');
  field('Project name', 'Private late row');
  fireEvent.click(action('Create project'));
  await waitFor(() => expect(test.create).toHaveBeenCalledTimes(1));
  go(listPath);
  await waitFor(() => expect(test.list).toHaveBeenCalled());
  go('/w/' + other + '/projects');
  await screen.findByRole('link', { name: secondary.name });
  await act(async () => {
    late.resolve(row('Private late row', 20));
    oldList.resolve([alpha]);
  });
  expect(window.location.pathname).toBe('/w/' + other + '/projects');
  expect(main().queryByText('Private late row')).toBeNull();
  expect(main().queryByText('Alpha')).toBeNull();
  act(() => test.sdk.emit('SIGNED_IN', sessionFor('user-b')));
  await heading('Workspace unavailable');
  expect(screen.queryByText(secondary.name)).toBeNull();
});

test('project validation counts Unicode code points and restricts status', () => {
  expect(
    projectInput.safeParse({ name: ' ', description: '', status: 'active' })
      .success,
  ).toBe(false);
  expect(
    projectInput.safeParse({
      name: 'a\u0009b',
      description: '',
      status: 'active',
    }).success,
  ).toBe(false);
  expect(
    projectInput.safeParse({
      name: '🧑'.repeat(100),
      description: 'a'.repeat(4000),
      status: 'active',
    }).success,
  ).toBe(true);
  expect(
    projectInput.safeParse({
      name: '🧑'.repeat(101),
      description: '',
      status: 'active',
    }).success,
  ).toBe(false);
  expect(
    projectInput.safeParse({
      name: 'Fine',
      description: 'a'.repeat(4001),
      status: 'active',
    }).success,
  ).toBe(false);
  expect(
    projectInput.safeParse({ name: 'Fine', description: '', status: 'unknown' })
      .success,
  ).toBe(false);
});

test('a write from the previous account cannot replace the incoming account route', async () => {
  const test = setup(listPath + '/new', [secondary]);
  const late = deferred<Project>();
  test.create.mockReturnValue(late.promise);
  test.sdk.workspaces.set('user-b', [
    { ...sampleWorkspace, id: other, name: 'Incoming workspace' },
  ]);
  test.mount();
  await heading('New project');
  field('Project name', 'Previous account project');
  fireEvent.click(action('Create project'));
  await waitFor(() => expect(test.create).toHaveBeenCalledTimes(1));
  act(() => test.sdk.emit('SIGNED_IN', sessionFor('user-b')));
  await heading('Workspace unavailable');
  go('/w/' + other + '/projects');
  await screen.findByRole('link', { name: secondary.name });
  await act(async () => late.resolve(row('Previous account project', 20)));
  expect(window.location.pathname).toBe('/w/' + other + '/projects');
  expect(main().queryByText('Previous account project')).toBeNull();
});
