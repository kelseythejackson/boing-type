// Browser tests. Run: npm run test:browser
import { defineConfig, devices } from "@playwright/test";

const url = "http://127.0.0.1:5203";
export default defineConfig({
  testDir: "test",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,      // a stray test.only would skip everything else
  timeout: 20_000,
  reporter: process.env.CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: url, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "webkit", use: devices["Desktop Safari"] }
  ],
  // The whole repository, so tests reach both dist/ and web/
  webServer: { command: "python3 -m http.server 5203 --bind 127.0.0.1", url: `${url}/test/blank.html`, reuseExistingServer: false, stdout: "ignore", stderr: "ignore" }
});
