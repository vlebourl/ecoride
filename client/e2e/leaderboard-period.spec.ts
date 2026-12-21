import { test, expect } from "@playwright/test";

/**
 * Regression test for the leaderboard period filter and category switcher.
 *
 * Verifies that:
 * 1. The leaderboard page loads without crashing
 * 2. The period switcher buttons (Semaine, Mois, Tout) are visible
 * 3. Clicking a period button updates the active state
 * 4. The category switcher text buttons (CO₂, Série, Trajets, Vitesse, Économies, Distance) are visible
 * 5. Clicking a category button updates the active state
 */

test.describe("Leaderboard period filter", () => {
  test.beforeEach(async ({ page }) => {
    // Unregister any existing service workers so they don't intercept API stubs
    await page.goto("/login");
    await page.evaluate(async () => {
      const regs = await navigator.serviceWorker?.getRegistrations();
      if (regs) await Promise.all(regs.map((r) => r.unregister()));
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    });

    // Prevent re-registration of the service worker
    await page.route("**/registerSW.js", (route) =>
      route.fulfill({ status: 200, contentType: "application/javascript", body: "// noop" }),
    );

    // Stub all API calls
    await page.route("**/api/**", (route) => {
      const url = route.request().url();

      // Return a proper session for auth endpoints
      if (url.includes("/api/auth/")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            session: {
              id: "test-session",
              userId: "test-user",
              expiresAt: new Date(Date.now() + 86400000).toISOString(),
            },
            user: {
              id: "test-user",
              name: "Test User",
              email: "test@example.com",
              emailVerified: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          }),
        });
      }

      // Stub community timeline so CommunityChart doesn't crash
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

      // Stub community stats so CommunityImpactBanner doesn't crash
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

      // Return empty leaderboard for all other API calls
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, data: { entries: [], userRank: null } }),
      });
    });
  });

  test("shows period switcher buttons", async ({ page }) => {
    await page.goto("/leaderboard", { waitUntil: "networkidle" });

    // Page should NOT show the error boundary
    const errorBoundary = page.getByText("Une erreur est survenue");
    await expect(errorBoundary).not.toBeVisible({ timeout: 3000 });

    // Period switcher should be visible with all 3 buttons
    const switcher = page.getByTestId("period-switcher");
    await expect(switcher).toBeVisible();

    await expect(switcher.getByText("Semaine")).toBeVisible();
    await expect(switcher.getByText("Mois")).toBeVisible();
    await expect(switcher.getByText("Tout")).toBeVisible();
  });

  test("clicking a period button updates active state", async ({ page }) => {
    await page.goto("/leaderboard", { waitUntil: "networkidle" });

    const switcher = page.getByTestId("period-switcher");
    await expect(switcher).toBeVisible();

    // "Tout" should be active by default (has primary color class)
    const toutBtn = switcher.getByText("Tout");
    await expect(toutBtn).toHaveClass(/bg-primary/);

    // Click "Semaine" and verify it becomes active
    const semaineBtn = switcher.getByText("Semaine");
    await semaineBtn.click();
    await expect(semaineBtn).toHaveClass(/bg-primary/);

    // "Tout" should no longer have the active style
    await expect(toutBtn).toHaveClass(/bg-surface-high/);
  });

  test("shows category switcher buttons", async ({ page }) => {
    await page.goto("/leaderboard", { waitUntil: "networkidle" });

    // Page should NOT show the error boundary
    const errorBoundary = page.getByText("Une erreur est survenue");
    await expect(errorBoundary).not.toBeVisible({ timeout: 3000 });

    // Category switcher: six text buttons (F21)
    const catSwitcher = page.getByTestId("category-switcher");
    await expect(catSwitcher).toBeVisible();

    for (const name of ["CO₂", "Série", "Trajets", "Vitesse", "Économies", "Distance"]) {
      await expect(catSwitcher.getByRole("button", { name })).toBeVisible();
    }
  });

  test("clicking a category button updates active state", async ({ page }) => {
    await page.goto("/leaderboard", { waitUntil: "networkidle" });

    const catSwitcher = page.getByTestId("category-switcher");
    await expect(catSwitcher).toBeVisible();

    // "CO₂" should be active by default
    const co2Btn = catSwitcher.getByRole("button", { name: "CO₂" });
    await expect(co2Btn).toHaveAttribute("aria-pressed", "true");
    await expect(co2Btn).toHaveClass(/bg-primary/);

    // Click "Série" and verify it becomes active
    const serieBtn = catSwitcher.getByRole("button", { name: "Série" });
    await serieBtn.click();
    await expect(serieBtn).toHaveAttribute("aria-pressed", "true");
    await expect(serieBtn).toHaveClass(/bg-primary/);

    // "CO₂" should no longer be active
    await expect(co2Btn).toHaveAttribute("aria-pressed", "false");
  });

  test("empty ranking offers a way to start a ride", async ({ page }) => {
    await page.goto("/leaderboard", { waitUntil: "networkidle" });

    const empty = page.getByTestId("leaderboard-empty");
    await expect(empty).toContainText("Personne n'a encore roulé");
    await page.getByTestId("period-switcher").getByText("Semaine").click();
    await expect(empty).toContainText("Personne n'a roulé cette semaine");
    await expect(empty.getByRole("link", { name: /Démarrer un trajet/ })).toHaveAttribute(
      "href",
      "/trip",
    );
  });
});
