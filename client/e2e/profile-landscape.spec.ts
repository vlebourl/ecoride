import { test, expect, type Page } from "@playwright/test";

// Profil held sideways (Pixel 9: 915×412). Critique F29: the page used to be one
// stretched column, seven screens long. In landscape the identity, badges and
// presets sit on the left and the settings and account actions on the right.

const PIXEL_9_LANDSCAPE = { width: 915, height: 412 };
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

test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await stubApi(page);
});

test.describe("phone held sideways", () => {
  test.use({ viewport: PIXEL_9_LANDSCAPE, hasTouch: true, isMobile: true });

  test("Profil puts settings in a column beside the summary", async ({ page }) => {
    await page.goto("/profile", { waitUntil: "load" });
    const presets = page.getByRole("heading", { name: "Trajets pré-enregistrés" });
    const settings = page.getByRole("heading", { name: "Paramètres" });
    await expect(settings).toBeVisible({ timeout: 5000 });

    const presetsBox = (await presets.boundingBox())!;
    const settingsBox = (await settings.boundingBox())!;
    expect(settingsBox.x).toBeGreaterThan(presetsBox.x + presetsBox.width / 2);
    // Settings start at the top of their column, not after the whole summary.
    expect(settingsBox.y).toBeLessThan(PIXEL_9_LANDSCAPE.height);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});

test.describe("phone held upright", () => {
  test.use({ viewport: PIXEL_9_PORTRAIT, hasTouch: true, isMobile: true });

  test("Profil keeps one column", async ({ page }) => {
    await page.goto("/profile", { waitUntil: "load" });
    const presets = page.getByRole("heading", { name: "Trajets pré-enregistrés" });
    const settings = page.getByRole("heading", { name: "Paramètres" });
    await expect(settings).toBeAttached({ timeout: 5000 });

    const presetsBox = (await presets.boundingBox())!;
    const settingsBox = (await settings.boundingBox())!;
    expect(settingsBox.x).toBe(presetsBox.x);
    expect(settingsBox.y).toBeGreaterThan(presetsBox.y);
  });
});
