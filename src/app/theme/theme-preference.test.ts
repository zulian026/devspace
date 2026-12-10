import { expect, test } from 'vitest';
import { readTheme } from './theme-preference';

test('uses the system preference when browser storage is absent in Node', () => {
  expect(readTheme()).toBe('system');
});
