import { defineConfig, devices } from '@playwright/test';

/** Set E2E_BASE_URL to test a running app, such as http://localhost:8080 from Docker. */
const runningApp = process.env['E2E_BASE_URL'];

export default defineConfig({
  testDir: 'e2e',
  // The tests share one database, so they run one after another.
  workers: 1,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: runningApp ?? 'http://localhost:4300',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], locale: 'en-GB', channel: 'chrome' } },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], locale: 'en-GB' },
      testMatch: 'dispute.spec.ts',
    },
    // The engine behind Safari.
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], locale: 'en-GB' },
      testMatch: 'dispute.spec.ts',
    },
  ],
  webServer: runningApp
    ? undefined
    : [
        {
          command: 'rm -f e2e.db* && .venv/bin/uvicorn app.main:app --port 8300',
          cwd: '../backend',
          url: 'http://localhost:8300/api/health',
          env: {
            RESOLVE_DATABASE_URL: 'sqlite:///./e2e.db',
            // Never use a real AI model in tests, even when a key is set.
            RESOLVE_AI_API_KEY: '',
            RESOLVE_DEMO_STEP_SECONDS: '0.3',
          },
        },
        {
          // The optimized build, so the tests and the size limits see what people get.
          command: 'npx ng build && npx vite preview --config e2e/vite.config.ts',
          url: 'http://localhost:4300',
        },
        {
          command: 'npx ng run ui:storybook --port 6300 --ci',
          url: 'http://localhost:6300',
        },
      ],
});
