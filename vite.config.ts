import { defineConfig } from 'vitest/config';

// GitHub Pages depo adı altında yayınlanır: https://<kullanıcı>.github.io/fklavye/
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/fklavye/' : '/',
  build: {
    target: 'es2022',
    sourcemap: false,
    // İki ayrı site: kök (ilk sürüm) ve /usta/ (ders ders ilerleyen yeni sürüm)
    rollupOptions: { input: ['index.html', 'usta/index.html'] },
  },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
}));
