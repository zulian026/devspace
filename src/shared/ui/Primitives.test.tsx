// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Button, IconButton } from './Button';
import { Input, Label, Textarea } from './Fields';
import {
  Badge,
  LocalUserIndicator,
  Separator,
  Skeleton,
  Spinner,
} from './Indicators';
import { EmptyState, ErrorState } from './States';

afterEach(cleanup);

test('buttons activate, stay inert when disabled, and provide icon names', () => {
  const activate = vi.fn();
  render(
    <>
      <Button onClick={activate}>Save</Button>
      <Button disabled onClick={activate}>
        Unavailable
      </Button>
      <IconButton label="Open menu">
        <span aria-hidden="true">+</span>
      </IconButton>
    </>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  fireEvent.click(screen.getByRole('button', { name: 'Unavailable' }));
  expect(activate).toHaveBeenCalledTimes(1);
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Save' }).type,
  ).toBe('button');
  expect(screen.getByRole('button', { name: 'Open menu' })).toBeTruthy();
});

test('fields expose labels, native interaction, and disabled state', () => {
  render(
    <>
      <Label htmlFor="title">Title</Label>
      <Input id="title" />
      <Label htmlFor="description">Description</Label>
      <Textarea id="description" disabled />
    </>,
  );
  const title = screen.getByRole<HTMLInputElement>('textbox', {
    name: 'Title',
  });
  fireEvent.change(title, { target: { value: 'Release notes' } });
  expect(title.value).toBe('Release notes');
  expect(
    screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Description' })
      .disabled,
  ).toBe(true);
});

test('loading, empty and error primitives communicate state and recovery', () => {
  const retry = vi.fn();
  render(
    <>
      <Spinner label="Loading preferences…" />
      <Skeleton />
      <Separator />
      <Badge>Draft</Badge>
      <LocalUserIndicator />
      <EmptyState title="No notes yet" description="Notes appear here." />
      <ErrorState
        title="Unable to load"
        description="Reconnect to continue."
        onRetry={retry}
      />
    </>,
  );
  expect(screen.getByRole('status').textContent).toContain(
    'Loading preferences…',
  );
  expect(screen.getByRole('separator')).toBeTruthy();
  expect(screen.getByText('Draft')).toBeTruthy();
  expect(screen.getByText('Local session')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'No notes yet' })).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toContain('Unable to load');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledOnce();
});
