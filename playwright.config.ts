import { defineConfig } from "@playwright/test";

const sizes = { phone: [390, 844], small: [320, 640], tablet: [820, 1180], desktop: [1360, 900] } as const;
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:3100", timezoneId: "Asia/Kolkata" },
  projects: Object.entries(sizes).map(([name, [width, height]]) => ({ name, use: { viewport: { width, height } } })),
  webServer: { command: "npm run build && npm start -- -p 3100", url: "http://localhost:3100/en", reuseExistingServer: !process.env.CI, timeout: 180_000 },
});
