import { test, expect } from "@playwright/test";

/**
 * Smoke tests — verify every page loads without crashing.
 *
 * These run against `vite preview` (static build, no API).
 * API calls will fail (no server), but that's fine — we're testing
 * that React renders without throwing (no hooks-order violations,
 * missing imports, or layout crashes).
 *
 * The ErrorBoundary renders "Une erreur est survenue" on crash,
 * so we check that this text is NOT visible.
 */

const PAGES = [
  { path: "/login", name: "Login" },
  { path: "/trip", name: "Trip" },
  { path: "/stats", name: "Stats" },
  { path: "/leaderboard", name: "Leaderboard" },
  { path: "/profile", name: "Profile" },
  { path: "/admin", name: "Admin" },
  { path: "/privacy", name: "Privacy" },
  { path: "/vehicle", name: "Vehicle" },
  { path: "/nonexistent", name: "404" },
];

for (const { path, name } of PAGES) {
  test(`${name} (${path}) loads without crash`, async ({ page }) => {
    // Stub API calls to prevent network errors from crashing React
    await page.route("**/api/**", (route) => {
      const url = route.request().url();

      if (url.includes("/api/user/profile")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            data: {
              user: {
                id: "u",
                name: "Test",
                email: "test@example.com",
                image: null,
                vehicleModel: null,
                fuelType: null,
                consumptionL100: null,
                mileage: null,
                timezone: "Europe/Paris",
                leaderboardOptOut: false,
                reminderEnabled: false,
                reminderTime: null,
                reminderDays: null,
                isAdmin: false,
                super73Enabled: false,
                super73AutoModeEnabled: false,
                super73DefaultMode: null,
                super73DefaultAssist: null,
                super73DefaultLight: null,
                super73AutoModeLowSpeedKmh: null,
                super73AutoModeHighSpeedKmh: null,
                createdAt: new Date().toISOString(),
              },
              stats: {
                totalDistanceKm: 0,
                totalCo2SavedKg: 0,
                totalMoneySavedEur: 0,
                totalFuelSavedL: 0,
                tripCount: 0,
              },
            },
          }),
        });
      }

      if (url.includes("/api/fuel-price")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            data: {
              priceEur: 2.02,
              fuelType: "sp95",
              stationName: "6 Route des Vallées, Annemasse",
              updatedAt: new Date().toISOString(),
            },
          }),
        });
      }

      if (url.includes("/api/stats/community/timeline")) {
        const searchParams = new URL(url).searchParams;
        const period = searchParams.get("period") ?? "all";
        const category = searchParams.get("category") ?? "co2";
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            data: { period, category, points: [] },
          }),
        });
      }

      if (url.includes("/api/stats/community")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            data: {
              period: "all",
              totalCo2SavedKg: 0,
              totalFuelSavedL: 0,
              totalMoneySavedEur: 0,
              totalDistanceKm: 0,
              activeUsers: 0,
              tripCount: 0,
              generatedAt: new Date().toISOString(),
            },
          }),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, data: {} }),
      });
    });

    // MapLibre's worker request remains active in Playwright after load.
    // Check rendered UI below instead of waiting for networkidle.
    await page.goto(path, { waitUntil: "load" });

    // Page should NOT show the error boundary
    const errorBoundary = page.getByText("Une erreur est survenue");
    await expect(errorBoundary).not.toBeVisible({ timeout: 3000 });

    // Page should have rendered something (not blank)
    const body = page.locator("body");
    await expect(body).not.toBeEmpty();
  });
}

test.describe("admin dashboard", () => {
  // Block service workers so route stubs can intercept fetch requests
  test.use({ serviceWorkers: "block" });

  test("Admin (/admin) renders dashboard when user is admin", async ({ page }) => {
    const adminUser = {
      id: "admin-1",
      name: "Admin",
      email: "admin@test.com",
      isAdmin: true,
      image: null,
      vehicleModel: null,
      fuelType: null,
      consumptionL100: null,
      mileage: null,
      leaderboardOptOut: false,
      reminderEnabled: false,
      reminderTime: null,
      reminderDays: null,
      super73Enabled: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      emailVerified: true,
    };

    // Single route handler that dispatches based on URL
    await page.route(/\/api\//, (route) => {
      const url = route.request().url();

      if (url.includes("/api/auth/")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            user: adminUser,
            session: {
              id: "session-1",
              token: "test-token",
              expiresAt: new Date(Date.now() + 86400000).toISOString(),
            },
          }),
        });
      }

      if (url.includes("/api/user/profile")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            data: {
              user: adminUser,
              stats: {
                totalDistanceKm: 0,
                totalCo2SavedKg: 0,
                totalMoneySavedEur: 0,
                totalFuelSavedL: 0,
                tripCount: 0,
              },
            },
          }),
        });
      }

      if (url.includes("/api/admin/health")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            data: {
              version: "1.0.0",
              uptime: 3600,
              userCount: 5,
              tripCount: 42,
              tripsToday: 3,
              tripsThisWeek: 12,
              dbConnected: true,
              dbSizeMb: 42.3,
            },
          }),
        });
      }

      if (url.includes("/api/admin/audit-logs")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            data: { auditLogs: [] },
          }),
        });
      }

      if (url.includes("/api/admin/stats")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            data: {
              users: [],
              recentTrips: [],
              dailyTripCounts: [],
            },
          }),
        });
      }

      // Default stub for any other API calls
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, data: {} }),
      });
    });

    await page.goto("/admin", { waitUntil: "networkidle" });

    // Should not crash
    const errorBoundary = page.getByText("Une erreur est survenue");
    await expect(errorBoundary).not.toBeVisible({ timeout: 3000 });

    // Should show the admin page title as the unique <h1>
    const adminHeading = page.getByRole("heading", { level: 1, name: "Administration" });
    await expect(adminHeading).toBeVisible({ timeout: 5000 });
  });
});
