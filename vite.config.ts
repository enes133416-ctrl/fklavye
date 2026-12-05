import { defineConfig } from 'vitest/config';

// GitHub Pages depo adı altında yayınlanır: https://<kullanıcı>.github.io/fklavye/
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/fklavye/' : '/',
  build: { target: 'es2022', sourcemap: false },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
}));
