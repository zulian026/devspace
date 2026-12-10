import { expect, test } from 'vitest';
import { readSupabaseConfig } from './config';

function config(url: unknown, key: unknown) {
  return readSupabaseConfig({
    VITE_SUPABASE_URL: url,
    VITE_SUPABASE_PUBLISHABLE_KEY: key,
  });
}

test('accepts public project origins including local Supabase', () => {
  const key = 'sb_publishable_test-only';
  expect(config('https://example.supabase.co', key).success).toBe(true);
  expect(config('http://127.0.0.1:54321', key).success).toBe(true);
});

test('rejects missing settings, invalid origins, and privileged keys', () => {
  const jwt = (role: string) =>
    `header.${btoa(JSON.stringify({ role })).replace(/=+$/, '')}.signature`;
  const origin = 'https://example.supabase.co';
  expect(config(origin, jwt('anon')).success).toBe(true);
  expect(config(origin, jwt('service_role')).success).toBe(false);
  expect(config(origin, 'sb_secret_test-only').success).toBe(false);
  expect(config('invalid', 'sb_publishable_test').success).toBe(false);
  expect(config(origin, undefined).success).toBe(false);
  expect(config('http://example.test', 'sb_publishable_test').success).toBe(
    false,
  );
  expect(
    config('https://user:password@example.test', 'sb_publishable_test').success,
  ).toBe(false);
  expect(
    config('https://example.test/path', 'sb_publishable_test').success,
  ).toBe(false);
});
