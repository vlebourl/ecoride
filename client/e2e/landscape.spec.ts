import { test, expect, type Page } from "@playwright/test";
import { stubConnectedSuper73 } from "./fixtures/super73";

// Landscape mode for a phone held sideways (Pixel 9: 915×412 CSS px).
// The `land:` variant (app.css) applies when the viewport is landscape AND at
// most 500px tall, so tablets and desktops keep the portrait layout.

const PIXEL_9_LANDSCAPE = { width: 915, height: 412 };
const PIXEL_9_PORTRAIT = { width: 412, height: 915 };

async function stubApi(page: Page) {
  await page.route("**/api/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, data: {} }),
    }),
  );
}

test.beforeEach(async ({ context, page }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 48.8566, longitude: 2.3522 });
  await stubApi(page);
});

test("the manifest no longer locks the PWA to portrait", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const manifest = (await res.json()) as { orientation?: string };
  expect(manifest.orientation).not.toBe("portrait");
});

test.describe("phone held sideways", () => {
  test.use({ viewport: PIXEL_9_LANDSCAPE, hasTouch: true, isMobile: true });

  test("navigation becomes a full-height rail on the left edge", async ({ page }) => {
    await page.goto("/trip", { waitUntil: "load" });
    const nav = page.getByRole("navigation", { name: "Navigation principale" });
    await expect(nav).toBeVisible();
    const box = (await nav.boundingBox())!;

    expect(box.x).toBe(0);
    expect(box.y).toBe(0);
    expect(box.height).toBe(PIXEL_9_LANDSCAPE.height);
    expect(box.width).toBeLessThan(120);

    // Every tab stays reachable and keeps a 44px touch target.
    const links = nav.getByRole("link");
    await expect(links).toHaveCount(5);
    for (const link of await links.all()) {
      const linkBox = (await link.boundingBox())!;
      expect(linkBox.height).toBeGreaterThanOrEqual(44);
      expect(linkBox.y + linkBox.height).toBeLessThanOrEqual(PIXEL_9_LANDSCAPE.height);
    }
  });

  test("idle trip page: map on the left, actions in a right column", async ({ page }) => {
    await page.goto("/trip", { waitUntil: "load" });
    const start = page.getByRole("button", { name: /démarrer/i });
    await expect(start).toBeVisible({ timeout: 5000 });

    const map = (await page.getByTestId("idle-map").boundingBox())!;
    const startBox = (await start.boundingBox())!;

    // Before landscape support the map was squeezed into a ~40px strip.
    expect(map.height).toBeGreaterThan(PIXEL_9_LANDSCAPE.height * 0.7);
    expect(startBox.x).toBeGreaterThanOrEqual(map.x + map.width);
    // Primary action stays fully on screen, no page scroll.
    expect(startBox.y + startBox.height).toBeLessThanOrEqual(PIXEL_9_LANDSCAPE.height);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  // Vincent's pick « B · carte en colonne »: without the bike, the map keeps a
  // full-height column and the same speedometer sits beside it.
  test("tracking without the bike: map column, speedometer and figures beside it", async ({
    page,
  }) => {
    await page.goto("/trip", { waitUntil: "load" });
    await page.getByRole("button", { name: /démarrer/i }).click();

    const cockpit = page.getByTestId("landscape-cockpit");
    await expect(cockpit).toBeVisible({ timeout: 5000 });
    await expect(cockpit).toHaveAttribute("data-variant", "minimal");
    await expect(page.getByTestId("tracking-hero")).toBeHidden();

    const mapBox = (await page.getByTestId("tracking-map").boundingBox())!;
    const dial = (await page.getByTestId("cockpit-speedometer").boundingBox())!;
    const interrupt = (await cockpit.getByRole("button", { name: /interrompre/i }).boundingBox())!;

    expect(mapBox.height).toBeGreaterThan(PIXEL_9_LANDSCAPE.height * 0.85);
    expect(mapBox.width).toBeGreaterThan(180);
    expect(dial.x).toBeGreaterThanOrEqual(mapBox.x + mapBox.width);
    expect(dial.height).toBeGreaterThan(PIXEL_9_LANDSCAPE.height * 0.85);
    expect(interrupt.x).toBeGreaterThanOrEqual(dial.x + dial.width);
    // Vincent: smaller than the first version, still a glove-size target.
    expect(interrupt.height).toBeGreaterThanOrEqual(88);
    expect(interrupt.height).toBeLessThan(120);
    // The figures take the room it gave up.
    const figure = (await page.getByTestId("cockpit-figure-time").boundingBox())!;
    expect(figure.height).toBeGreaterThan(55);
    expect(interrupt.y + interrupt.height).toBeLessThanOrEqual(PIXEL_9_LANDSCAPE.height);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});

test.describe("phone held sideways, Super73 connected", () => {
  test.use({ viewport: PIXEL_9_LANDSCAPE, hasTouch: true, isMobile: true });

  // Vincent's pick: riding sideways with the bike, the map gives way to the
  // « Compteur moto » cockpit (needle speedometer in the centre).
  test("tracking replaces the map with the full-screen cockpit", async ({ page }) => {
    await page.unrouteAll();
    await stubConnectedSuper73(page);
    await page.goto("/trip", { waitUntil: "load" });
    await expect(page.getByTestId("headlight-indicator")).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: /démarrer/i }).click();

    const cockpit = page.getByTestId("landscape-cockpit");
    await expect(cockpit).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId("tracking-map")).toBeHidden();
    await expect(page.getByTestId("tracking-hero")).toBeHidden();
    await expect(page.getByTestId("ride-light-column")).toBeHidden();

    const box = (await cockpit.boundingBox())!;
    const dial = (await page.getByTestId("cockpit-speedometer").boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(PIXEL_9_LANDSCAPE.height);
    expect(box.x + box.width).toBeLessThanOrEqual(PIXEL_9_LANDSCAPE.width);
    // The speedometer takes almost the whole height.
    expect(dial.height).toBeGreaterThan(PIXEL_9_LANDSCAPE.height * 0.85);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  // Regression kept from the map layout: Interrompre and the mode button were
  // once pushed 13px below the screen. In the cockpit they must stay on it.
  // Vincent: the headlight is set once per ride (small button); the flash and
  // the mode switch are hit with winter gloves (big buttons).
  test("cockpit controls: small headlight, glove-size flash and mode, all on screen", async ({
    page,
  }) => {
    await page.unrouteAll();
    await stubConnectedSuper73(page);
    await page.goto("/trip", { waitUntil: "load" });
    await expect(page.getByTestId("headlight-indicator")).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: /démarrer/i }).click();

    const controls = page.getByTestId("cockpit-controls");
    await expect(controls).toBeVisible({ timeout: 5000 });
    const light = controls.getByTestId("ride-headlight");
    const flash = controls.getByTestId("ride-flash");
    const mode = controls.getByRole("button", { name: /^mode /i });
    const interrupt = controls.getByRole("button", { name: /interrompre/i });

    const lightBox = (await light.boundingBox())!;
    const flashBox = (await flash.boundingBox())!;
    const modeBox = (await mode.boundingBox())!;
    for (const b of [lightBox, flashBox, modeBox, (await interrupt.boundingBox())!]) {
      expect(b.y + b.height).toBeLessThanOrEqual(PIXEL_9_LANDSCAPE.height);
      expect(b.x + b.width).toBeLessThanOrEqual(PIXEL_9_LANDSCAPE.width);
    }
    expect(lightBox.height).toBeLessThan(64);
    for (const b of [flashBox, modeBox]) {
      expect(b.height).toBeGreaterThan(lightBox.height * 1.6);
      expect(b.width).toBeGreaterThanOrEqual(120);
    }

    await light.click();
    await expect(light).toHaveAttribute("aria-pressed", /true|false/);
  });
});

test.describe("same phone upright", () => {
  test.use({ viewport: PIXEL_9_PORTRAIT, hasTouch: true, isMobile: true });

  test("keeps the bottom nav and the stacked trip page", async ({ page }) => {
    await page.goto("/trip", { waitUntil: "load" });
    const nav = (await page
      .getByRole("navigation", { name: "Navigation principale" })
      .boundingBox())!;
    expect(nav.y + nav.height).toBe(PIXEL_9_PORTRAIT.height);
    expect(nav.width).toBe(PIXEL_9_PORTRAIT.width);

    const start = page.getByRole("button", { name: /démarrer/i });
    await expect(start).toBeVisible({ timeout: 5000 });
    const map = (await page.getByTestId("idle-map").boundingBox())!;
    const startBox = (await start.boundingBox())!;
    expect(startBox.y).toBeGreaterThanOrEqual(map.y + map.height);
  });

  // Winter gloves: the lights move out of the header into two big buttons in a
  // row right above the map, which gives up the height.
  test("riding with the bike puts big light buttons in a row just above the map", async ({
    page,
  }) => {
    await page.unrouteAll();
    await stubConnectedSuper73(page);
    await page.goto("/trip", { waitUntil: "load" });
    await expect(page.getByTestId("headlight-indicator")).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: /démarrer/i }).click();

    const light = page.getByTestId("ride-headlight");
    const flash = page.getByTestId("ride-flash");
    await expect(light).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId("headlight-indicator")).toBeHidden();

    const tiles = (await page.getByTestId("tracking-tiles").boundingBox())!;
    const map = (await page.getByTestId("tracking-map").boundingBox())!;
    const lightBox = (await light.boundingBox())!;
    const flashBox = (await flash.boundingBox())!;

    for (const b of [lightBox, flashBox]) {
      expect(b.y).toBeGreaterThanOrEqual(tiles.y + tiles.height - 1);
      expect(b.y + b.height).toBeLessThanOrEqual(map.y + 1);
      expect(b.height).toBeGreaterThanOrEqual(80);
      expect(b.width).toBeGreaterThanOrEqual(150);
    }
    expect(Math.abs(lightBox.y - flashBox.y)).toBeLessThan(1);
    expect(flashBox.x).toBeGreaterThan(lightBox.x + lightBox.width - 1);
  });
});
