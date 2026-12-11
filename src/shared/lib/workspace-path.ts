import { z } from 'zod';

const uuid = z.uuid();

export function isWorkspaceId(value: unknown): value is string {
  return uuid.safeParse(value).success;
}

export function workspacePath(id: string) {
  return '/w/' + id;
}
