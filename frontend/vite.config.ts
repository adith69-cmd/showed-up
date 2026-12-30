import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev server: http://localhost:5173
// Phone testing on the same Wi-Fi: npm run dev -- --host
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
