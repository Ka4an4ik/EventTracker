import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const backend = process.env.EVENTTRACKER_API_TARGET ?? 'http://127.0.0.1:8081';
const proxy = {
  '/api': backend,
  '/actuator/health': backend,
};

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
});
