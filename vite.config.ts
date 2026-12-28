import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

/**
 * Vite 正式建置與開發伺服器設定
 * 支援 GitHub Pages 子路徑（/board-game-collection/）與依賴分包快取
 */
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/board-game-collection/' : '/',
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/vue') || id.includes('node_modules/vue-router')) {
            return 'vendor-vue';
          }
          if (id.includes('node_modules/gsap')) {
            return 'vendor-gsap';
          }
          if (id.includes('src/data/games.json')) {
            return 'data-games';
          }
          return undefined;
        },
      },
    },
  },
}));
