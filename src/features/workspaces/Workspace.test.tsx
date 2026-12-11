// @vitest-environment jsdom

import { MutationObserver } from '@tanstack/react-query';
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
import { workspaceInput, workspaceService } from './workspace-service';

const other = {
  ...sampleWorkspace,
  id: 'a1000000-0000-4000-8000-000000000002',
  name: 'Second workspace',
};
const accountB = {
  ...sampleWorkspace,
  id: 'b1000000-0000-4000-8000-000000000001',
  name: 'Account B workspace',
};
const root = '/w/' + sampleWorkspace.id;

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
});
afterEach(cleanup);

function visit(path: string, sdk = testClient(sessionFor())) {
  window.history.replaceState(null, '', path);
  render(
    <StrictMode>
      <App client={sdk.client} />
    </StrictMode>,
  );
  return sdk;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const heading = (name: string) =>
  screen.findByRole('heading', { level: 1, name });
const main = () => within(screen.getByRole('main'));
const input = (label: string, value: string) =>
  fireEvent.change(main().getByLabelText(label), { target: { value } });

test('queries after authentication and shows a retryable error before empty onboarding', async () => {
  const sdk = testClient(sessionFor());
  sdk.workspaces.set('user-a', []);
  const auth = deferred<Awaited<ReturnType<typeof sdk.auth.getSession>>>();
  sdk.auth.getSession.mockReturnValue(auth.promise);
  const list = deferred<Awaited<ReturnType<typeof sdk.listWorkspaces>>>();
  sdk.listWorkspaces.mockImplementation(() => list.promise);
  visit('/', sdk);
  expect(screen.getByRole('status').textContent).toMatch(/restoring/i);
  expect(sdk.listWorkspaces).not.toHaveBeenCalled();
  await act(async () =>
    auth.resolve({ data: { session: sessionFor() }, error: null }),
  );
  await waitFor(() => expect(sdk.listWorkspaces).toHaveBeenCalled());
  expect(main().getByRole('status').textContent).toMatch(/loading workspaces/i);
  expect(
    screen.queryByRole('heading', { name: 'Create your first workspace' }),
  ).toBeNull();
  await act(async () =>
    list.resolve({ data: null, error: { code: '42501' }, status: 403 }),
  );
  expect((await screen.findByRole('alert')).textContent).toMatch(/permission/i);
  sdk.listWorkspaces.mockResolvedValue({ data: [], error: null, status: 200 });
  fireEvent.click(main().getByRole('button', { name: 'Try again' }));
  expect(await heading('Create your first workspace')).toBeTruthy();
});

test('creates the first workspace once, normalizes input, and navigates after confirmation', async () => {
  const sdk = testClient(sessionFor());
  sdk.workspaces.set('user-a', []);
  const write = deferred<Awaited<ReturnType<typeof sdk.writeWorkspace>>>();
  sdk.writeWorkspace.mockReturnValue(write.promise);
  visit('/', sdk);
  await heading('Create your first workspace');
  input('Workspace name', '\u00a0\u2009');
  const submit = main().getByRole('button', { name: 'Create workspace' });
  fireEvent.click(submit);
  expect(main().getByRole('alert').textContent).toMatch(/1 to 100/i);
  expect(sdk.writeWorkspace).not.toHaveBeenCalled();
  input('Workspace name', '  First workspace  ');
  input('Description (optional)', '  A real description ');
  fireEvent.click(submit);
  const form = submit.closest('form');
  if (!form) throw new Error('Expected workspace form');
  fireEvent.submit(form);
  await waitFor(() =>
    expect(sdk.writeWorkspace).toHaveBeenCalledExactlyOnceWith(
      'insert',
      'user-a',
      undefined,
      { name: 'First workspace', description: 'A real description' },
    ),
  );
  expect(window.location.pathname).toBe('/onboarding');
  const created = {
    ...sampleWorkspace,
    name: 'First workspace',
    description: 'A real description',
  };
  sdk.workspaces.set('user-a', [created]);
  await act(async () =>
    write.resolve({ data: created, error: null, status: 201 }),
  );
  expect(await heading('First workspace')).toBeTruthy();
  expect(window.location.pathname).toBe(root);
});

test('switches using the visible disclosure, restores focus on Escape, and remembers selection', async () => {
  const sdk = testClient(sessionFor());
  sdk.workspaces.set('user-a', [sampleWorkspace, other]);
  visit(root + '/notes', sdk);
  await heading('Notes');
  const aside = within(
    screen.getByRole('complementary', { name: 'Workspace sidebar' }),
  );
  const summary = aside.getByLabelText(
    'Switch workspace, current: ' + sampleWorkspace.name,
  );
  fireEvent.click(summary);
  const details = summary.closest('details');
  expect(details?.open).toBe(true);
  fireEvent.keyDown(summary, { key: 'Escape' });
  expect(details?.open).toBe(false);
  expect(document.activeElement).toBe(summary);
  fireEvent.click(summary);
  fireEvent.click(aside.getByRole('link', { name: other.name }));
  await heading(other.name);
  expect(window.location.pathname).toBe('/w/' + other.id);
  expect(localStorage.getItem('devspace.workspace.user-a')).toBe(other.id);
  cleanup();
  visit('/', sdk);
  expect(await heading(other.name)).toBeTruthy();
});

test('handles inaccessible deep links uniformly and recovers through the management list', async () => {
  visit('/w/' + accountB.id + '/settings');
  await heading('Workspace unavailable');
  expect(screen.queryByLabelText('Workspace name')).toBeNull();
  fireEvent.click(main().getByRole('link', { name: 'Manage workspaces' }));
  await heading('Workspaces');
  expect(main().getByRole('link', { name: sampleWorkspace.name })).toBeTruthy();
  expect(screen.queryByText(accountB.name)).toBeNull();
  fireEvent.click(main().getByRole('link', { name: 'Create workspace' }));
  await heading('Create workspace');
  input('Workspace name', 'Additional workspace');
  fireEvent.click(main().getByRole('button', { name: 'Create workspace' }));
  await heading('Additional workspace');
});

test('saves settings, refreshes the switcher, and resets the form between workspaces', async () => {
  const sdk = testClient(sessionFor());
  sdk.workspaces.set('user-a', [sampleWorkspace, other]);
  visit(root + '/settings', sdk);
  await heading('Workspace settings');
  expect(
    (main().getByRole('button', { name: 'Save settings' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  input('Workspace name', 'Renamed space');
  input('Preferred task view', 'board');
  fireEvent.click(main().getByRole('button', { name: 'Save settings' }));
  await screen.findByText('Workspace settings saved.');
  expect(sdk.writeWorkspace).toHaveBeenCalledWith(
    'update',
    'user-a',
    sampleWorkspace.id,
    {
      name: 'Renamed space',
      description: sampleWorkspace.description,
      preferred_task_view: 'board',
    },
  );
  expect(
    within(screen.getByRole('complementary')).getByLabelText(
      'Switch workspace, current: Renamed space',
    ),
  ).toBeTruthy();
  expect(sdk.listWorkspaces.mock.calls.length).toBeGreaterThan(1);
  act(() => {
    window.history.pushState(null, '', '/w/' + other.id + '/settings');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await waitFor(() =>
    expect(
      main().getByLabelText<HTMLInputElement>('Workspace name').value,
    ).toBe(other.name),
  );
  expect(
    main().getByLabelText<HTMLSelectElement>('Preferred task view').value,
  ).toBe('list');
});

test('cancels confirmation, reports a zero-row delete, and returns to onboarding after the last deletion', async () => {
  const sdk = visit(root + '/settings');
  await heading('Workspace settings');
  fireEvent.click(main().getByRole('link', { name: 'Review deletion' }));
  await heading('Delete workspace');
  const remove = main().getByRole<HTMLButtonElement>('button', {
    name: 'Delete workspace',
  });
  expect(remove.disabled).toBe(true);
  fireEvent.click(main().getByRole('link', { name: 'Cancel' }));
  await heading('Workspace settings');
  expect(sdk.writeWorkspace).not.toHaveBeenCalled();
  fireEvent.click(main().getByRole('link', { name: 'Review deletion' }));
  await heading('Delete workspace');
  input('Type the workspace name to confirm', sampleWorkspace.name);
  sdk.writeWorkspace.mockResolvedValueOnce({
    data: null,
    error: null,
    status: 200,
  });
  fireEvent.click(main().getByRole('button', { name: 'Delete workspace' }));
  await screen.findByText(
    'This workspace is unavailable. Choose another workspace.',
  );
  expect(window.location.pathname).toBe(root + '/settings/delete');
  fireEvent.click(main().getByRole('button', { name: 'Delete workspace' }));
  expect(await heading('Create your first workspace')).toBeTruthy();
  expect(localStorage.getItem('devspace.workspace.user-a')).toBeNull();
});

test.each([
  { remaining: [other], destination: '/w/' + other.id, title: other.name },
  {
    remaining: [],
    destination: '/onboarding',
    title: 'Create your first workspace',
  },
])(
  'navigates to $destination when the deletion observer unmounts before its success callback',
  async ({ remaining, destination, title }) => {
    const sdk = testClient(sessionFor());
    sdk.workspaces.set('user-a', [sampleWorkspace, ...remaining]);
    visit(root + '/settings/delete', sdk);
    await heading('Delete workspace');
    const notify = MutationObserver.prototype.onMutationUpdate;
    const delayedSuccess = deferred<() => boolean>();
    const observer = vi.spyOn(MutationObserver.prototype, 'onMutationUpdate');
    observer.mockImplementation(function (this: MutationObserver, action) {
      if (action.type === 'success') {
        // Leave cache notifications active while holding the form observer's callback.
        delayedSuccess.resolve(() => {
          const mounted = this.hasListeners();
          notify.call(this, action);
          return mounted;
        });
      } else {
        notify.call(this, action);
      }
    });

    try {
      input('Type the workspace name to confirm', sampleWorkspace.name);
      fireEvent.click(main().getByRole('button', { name: 'Delete workspace' }));
      const deliverSuccess = await delayedSuccess.promise;
      await heading(title);
      expect(window.location.pathname).toBe(destination);
      expect(deliverSuccess()).toBe(false);
    } finally {
      observer.mockRestore();
    }
  },
);

test.each([
  { fromUser: 'user-a', toUser: 'user-b', from: sampleWorkspace, to: accountB },
  { fromUser: 'user-b', toUser: 'user-a', from: accountB, to: sampleWorkspace },
])(
  'starts $toUser in their own workspace after $fromUser signs out',
  async ({ fromUser, toUser, from, to }) => {
    const sdk = testClient(sessionFor(fromUser));
    sdk.workspaces.set('user-b', [accountB]);
    sdk.auth.signInWithPassword.mockImplementationOnce(async () => {
      sdk.emit('SIGNED_IN', sessionFor(toUser));
      return { error: null };
    });
    visit('/w/' + from.id, sdk);
    await heading(from.name);
    fireEvent.click(
      within(screen.getByRole('complementary')).getByRole('button', {
        name: 'Sign out',
      }),
    );
    await heading('Sign in');
    expect(window.history.state?.usr ?? null).toBeNull();
    expect(screen.queryByText(from.name)).toBeNull();
    fireEvent.change(screen.getByLabelText('Email', { exact: true }), {
      target: { value: `${toUser}@example.test` },
    });
    fireEvent.change(screen.getByLabelText('Password', { exact: true }), {
      target: { value: 'example passphrase' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await heading(to.name);
    expect(window.location.pathname).toBe('/w/' + to.id);
    expect(screen.queryByText(from.name)).toBeNull();
  },
);

test('clears old identity data and aborts its in-flight query on account switch', async () => {
  const sdk = testClient(sessionFor());
  sdk.workspaces.set('user-b', [accountB]);
  const stale = deferred<Awaited<ReturnType<typeof sdk.listWorkspaces>>>();
  const actual = sdk.listWorkspaces.getMockImplementation();
  const observed: AbortSignal[] = [];
  sdk.listWorkspaces.mockImplementation((owner, signal) => {
    if (owner === 'user-a') {
      observed.push(signal);
      return stale.promise;
    }
    if (!actual) throw new Error('Expected default list response');
    return actual(owner, signal);
  });
  visit('/', sdk);
  await waitFor(() => expect(observed.length).toBeGreaterThan(0));
  act(() => sdk.emit('SIGNED_IN', sessionFor('user-b')));
  await heading(accountB.name);
  expect(observed.every((signal) => signal.aborted)).toBe(true);
  await act(async () =>
    stale.resolve({ data: [sampleWorkspace], error: null, status: 200 }),
  );
  expect(window.location.pathname).toBe('/w/' + accountB.id);
  expect(screen.queryByText(sampleWorkspace.name)).toBeNull();
  fireEvent.click(
    within(screen.getByRole('complementary')).getByRole('button', {
      name: 'Sign out',
    }),
  );
  await heading('Sign in');
  expect(screen.queryByText(accountB.name)).toBeNull();
});

test('ignores stale mutation navigation after identity change and rejects a mismatched write session', async () => {
  const sdk = testClient(sessionFor());
  sdk.workspaces.set('user-b', [accountB]);
  const stale = deferred<Awaited<ReturnType<typeof sdk.writeWorkspace>>>();
  sdk.writeWorkspace.mockReturnValue(stale.promise);
  visit('/workspaces/new', sdk);
  await heading('Create workspace');
  input('Workspace name', 'Private old result');
  fireEvent.click(main().getByRole('button', { name: 'Create workspace' }));
  await waitFor(() => expect(sdk.writeWorkspace).toHaveBeenCalledTimes(1));
  act(() => sdk.emit('SIGNED_IN', sessionFor('user-b')));
  await waitFor(() =>
    expect(sdk.listWorkspaces).toHaveBeenCalledWith(
      'user-b',
      expect.any(AbortSignal),
    ),
  );
  await act(async () =>
    stale.resolve({
      data: { ...sampleWorkspace, name: 'Private old result' },
      error: null,
      status: 201,
    }),
  );
  expect(window.location.pathname).toBe('/workspaces/new');
  expect(main().getByLabelText<HTMLInputElement>('Workspace name').value).toBe(
    '',
  );
  expect(screen.queryByText('Private old result')).toBeNull();
  await expect(
    workspaceService.create(sdk.client, 'user-a', {
      name: 'Wrong owner',
      description: null,
    }),
  ).rejects.toMatchObject({ kind: 'auth' });
  expect(sdk.writeWorkspace).toHaveBeenCalledTimes(1);
});

test('validates workspace text using PostgreSQL character limits', () => {
  expect(
    workspaceInput.safeParse({ name: 'a\u0009b', description: '' }).success,
  ).toBe(false);
  expect(workspaceInput.safeParse({ name: ' ', description: '' }).success).toBe(
    false,
  );
  expect(
    workspaceInput.safeParse({
      name: '🧑'.repeat(100),
      description: 'd'.repeat(4000),
    }).success,
  ).toBe(true);
  expect(
    workspaceInput.safeParse({ name: '🧑'.repeat(101), description: '' })
      .success,
  ).toBe(false);
  expect(
    workspaceInput.safeParse({ name: 'ok', description: 'd'.repeat(4001) })
      .success,
  ).toBe(false);
});
