import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    // Editors leave hidden scratch directories next to a file when an atomic
    // write is interrupted. They are not source and may be unreadable.
    exclude: [...configDefaults.exclude, '**/*.tmpdir/**'],
  },
});
