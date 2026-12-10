import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { readSupabaseConfig } from './src/shared/lib/supabase/config.ts';

export default defineConfig(({ mode }) => {
  const config = readSupabaseConfig(loadEnv(mode, process.cwd()));

  return {
    // Only validated, public configuration crosses the build boundary.
    envPrefix: [],
    define: {
      'import.meta.env.VITE_SUPABASE_URL': config.success
        ? JSON.stringify(config.data.url)
        : 'undefined',
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': config.success
        ? JSON.stringify(config.data.key)
        : 'undefined',
    },
    plugins: [react(), tailwind()],
    test: {
      environment: 'node',
    },
  };
});
