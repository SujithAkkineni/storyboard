import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('konva') || id.includes('react-konva')) {
            return 'konva';
          }
          if (id.includes('jspdf')) {
            return 'pdf';
          }
          return undefined;
        },
      },
    },
  },
});
