import { defineConfig } from 'vitest/config';
import path from 'node:path';

const root = import.meta.dirname;

export default defineConfig({
  root,
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@': path.resolve(root, 'client', 'src'),
      '@shared': path.resolve(root, 'shared'),
    },
  },
  test: {
    environment: 'node',
    include: ['client/src/lib/community-state.test.ts'],
  },
});
