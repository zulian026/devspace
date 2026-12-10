import { z } from 'zod';

function isPublicKey(key: string) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
  const parts = key.split('.');
  const payload = parts[1];
  if (
    parts.length !== 3 ||
    !payload ||
    !parts.every((part) => /^[\w-]+$/.test(part))
  )
    return false;
  try {
    const claims: unknown = JSON.parse(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/')),
    );
    return z.object({ role: z.literal('anon') }).safeParse(claims).success;
  } catch {
    return false;
  }
}

const schema = z.object({
  url: z.url().refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return (
      (url.protocol === 'https:' || (local && url.protocol === 'http:')) &&
      !url.username &&
      !url.password &&
      url.pathname === '/' &&
      !url.search &&
      !url.hash
    );
  }),
  key: z.string().refine(isPublicKey),
});

export function readSupabaseConfig(env: Record<string, unknown>) {
  return schema.safeParse({
    url: env['VITE_SUPABASE_URL'],
    key: env['VITE_SUPABASE_PUBLISHABLE_KEY'],
  });
}
