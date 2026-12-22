import { test, expect, type Page } from "@playwright/test";

// Vincent: « un thème violet, activable dans les settings ». The choice lives
// in Profil > Paramètres, applies at once and survives a reload.

const PIXEL_9_PORTRAIT = { width: 412, height: 915 };

const user = {
  id: "u",
  name: "Test",
  email: "t@t.com",
  image: null,
  vehicleModel: null,
  fuelType: "sp95",
  consumptionL100: 6,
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
  super73AutoModeLowSpeedKmh: null,
  super73AutoModeHighSpeedKmh: null,
  createdAt: new Date().toISOString(),
};

async function stubApi(page: Page) {
  await page.route("**/api/**", (route) => {
    const url = route.request().url();
    const json = (body: unknown) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

    if (url.includes("/api/auth/")) {
      return json({
        session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 86400000).toISOString() },
        user: {
          id: "u",
          name: "Test",
          email: "t@t.com",
          emailVerified: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      });
    }
    if (url.includes("/user/profile")) {
      return json({
        ok: true,
        data: {
          user,
          stats: {
            totalDistanceKm: 120,
            totalCo2SavedKg: 18,
            totalMoneySavedEur: 24,
            totalFuelSavedL: 9,
            tripCount: 14,
          },
        },
      });
    }
    if (url.includes("/trip-presets")) return json({ ok: true, data: { tripPresets: [] } });
    if (url.includes("/fuel-price")) {
      return json({ ok: true, data: { priceEur: 1.75, fuelType: "sp95" } });
    }
    return json({ ok: true, data: { achievements: [] } });
  });
}

test.use({ serviceWorkers: "block", viewport: PIXEL_9_PORTRAIT, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await stubApi(page);
});

const bg = (page: Page) =>
  page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--color-bg").trim(),
  );

test("the violet theme repaints the app and is remembered", async ({ page }) => {
  await page.goto("/profile", { waitUntil: "load" });
  const violet = page.getByRole("radio", { name: "Violet" });
  await expect(violet).toBeVisible({ timeout: 5000 });
  expect(await bg(page)).toBe("#1e272e");

  await violet.click();
  await expect(violet).toHaveAttribute("aria-checked", "true");
  expect(await bg(page)).toBe("#1c1a26");
  if (process.env.SHOT_DIR) {
    await page.screenshot({ path: `${process.env.SHOT_DIR}/violet-profile.png` });
  }

  await page.goto("/", { waitUntil: "load" });
  expect(await bg(page)).toBe("#1c1a26");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1c1a26");
  if (process.env.SHOT_DIR) {
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${process.env.SHOT_DIR}/violet-home.png` });
  }

  await page.goto("/profile", { waitUntil: "load" });
  await page.getByRole("radio", { name: "Vert" }).click();
  expect(await bg(page)).toBe("#1e272e");
});
