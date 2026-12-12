import { isWorkspaceId } from '../../shared/lib/workspace-path';
import { z } from 'zod';

export const emailField = z
  .string()
  .trim()
  .max(254)
  .pipe(z.email('Enter a valid email address.'));
export const nameField = z
  .string()
  .trim()
  .min(1, 'Enter your display name.')
  .refine(
    (value) =>
      Array.from(value).length <= 80 &&
      !Array.from(value).some((character) => {
        const code = character.charCodeAt(0);
        return code < 32 || (code >= 127 && code <= 159);
      }),
    'Use up to 80 characters without control characters.',
  );
const newPassword = z
  .string()
  .min(12, 'Use at least 12 characters.')
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    'Use a password no longer than 72 UTF-8 bytes.',
  );

function matches({
  password,
  confirmation,
}: {
  password: string;
  confirmation: string;
}) {
  return password === confirmation;
}

export const emailSchema = z.object({ email: emailField });
export const loginSchema = emailSchema.extend({
  password: z.string().min(1, 'Enter your password.'),
});
export const resetSchema = z
  .object({ password: newPassword, confirmation: z.string() })
  .refine(matches, {
    path: ['confirmation'],
    message: 'Passwords must match.',
  });
export const registerSchema = z
  .object({
    email: emailField,
    displayName: nameField,
    password: newPassword,
    confirmation: z.string(),
  })
  .refine(matches, {
    path: ['confirmation'],
    message: 'Passwords must match.',
  });

export function safeDestination(candidate: unknown) {
  if (
    typeof candidate !== 'string' ||
    !/^\/(?!\/)/.test(candidate) ||
    candidate.includes('\\')
  )
    return '/';
  const path = candidate.replace(/\/+$/, '') || '/';
  const destinations = [
    '/',
    '/projects',
    '/snippets',
    '/notes',
    '/utilities',
    '/settings',
    '/settings/profile',
    '/onboarding',
    '/workspaces',
    '/workspaces/new',
  ];
  const scoped =
    /^\/w\/([^/]+)(?:\/(projects|snippets|notes|settings(?:\/delete)?))?$/.exec(
      path,
    );
  const project =
    /^\/w\/([^/]+)\/projects\/(new|[^/]+)(\/settings(?:\/delete)?)?$/.exec(
      path,
    );
  const allowedProject =
    isWorkspaceId(project?.[1]) &&
    (isWorkspaceId(project?.[2]) || (project?.[2] === 'new' && !project[3]));
  return destinations.includes(path) ||
    isWorkspaceId(scoped?.[1]) ||
    allowedProject
    ? path
    : '/';
}
