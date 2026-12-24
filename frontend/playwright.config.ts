import { defineConfig } from '@playwright/test';

const backend = 'http://127.0.0.1:8181';
const frontend = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  expect: { timeout: 10000 },
  workers: 1,
  reporter: [
    ['list'],
    ['junit', { outputFile: 'reports/browser-junit.xml' }],
    ['html', { outputFolder: 'reports/browser-html', open: 'never' }],
  ],
  outputDir: 'reports/browser-results',
  use: {
    baseURL: frontend,
    channel: process.env.EVENTTRACKER_BROWSER_CHANNEL,
    timezoneId: 'Europe/Samara',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'java -jar target/eventtracker-backend-0.1.0-SNAPSHOT.jar --server.address=127.0.0.1 --server.port=8181 --spring.flyway.default-schema=eventtracker_browser --spring.jpa.properties.hibernate.default_schema=eventtracker_browser',
      cwd: '../backend',
      url: `${backend}/actuator/health`,
      timeout: 60000,
    },
    {
      command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort',
      env: { EVENTTRACKER_API_TARGET: backend },
      url: frontend,
      timeout: 30000,
    },
  ],
});
