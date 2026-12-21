import { test, expect, type Page } from "@playwright/test";
import { stubConnectedSuper73 } from "./fixtures/super73";

// Ride screen UI pass (critique 2026-12-21: F5, F7, F39, F40, F42, F44).
// The stubbed bike is in Off-Road (class 4), assist 4, reporting 45 km.
const LANDSCAPE = { width: 915, height: 412 };
const PORTRAIT = { width: 412, height: 915 };

async function openConnectedTrip(page: Page) {
  await stubConnectedSuper73(page);
  await page.goto("/trip", { waitUntil: "load" });
  await expect(page.getByTestId("headlight-indicator")).toBeVisible({ timeout: 10_000 });
}

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 48.8566, longitude: 2.3522 });
});

test.describe("portrait", () => {
  test.use({ viewport: PORTRAIT, hasTouch: true, isMobile: true });

  // F39: the idle lights were bare icons in the header, out of thumb reach.
  test("idle lights are labelled buttons under Démarrer, not header icons", async ({ page }) => {
    await openConnectedTrip(page);
    const header = page.getByRole("banner");
    await expect(header.getByTestId("headlight-indicator")).toHaveCount(0);

    const row = page.getByTestId("idle-light-row");
    await expect(row).toContainText("Phare");
    await expect(row).toContainText("Appel");
    const start = (await page.getByRole("button", { name: /démarrer/i }).boundingBox())!;
    const rowBox = (await row.boundingBox())!;
    expect(rowBox.y).toBeGreaterThanOrEqual(start.y + start.height);
  });

  // F7: the % is range ÷ 60 km, so the range leads.
  test("the header chip leads with the range and marks the % as estimated", async ({ page }) => {
    await openConnectedTrip(page);
    const chip = page.getByTestId("battery-indicator");
    await expect(chip).toBeVisible();
    await expect(chip).toHaveText(/^45 km\s*75\s*% estimé$/);
  });

  // F5: the right gauge was a second bare "4".
  test("the ride dashboard names the mode and shows the class small", async ({ page }) => {
    await openConnectedTrip(page);
    await page.getByRole("button", { name: /démarrer/i }).click();
    const gauge = page.getByTestId("mode-gauge");
    await expect(gauge).toBeVisible({ timeout: 5000 });
    await expect(gauge).toHaveText("Off-RoadClasse 4");
    await expect(page.getByTestId("battery-tile")).toHaveText(/^45\s*km\s*75\s*% estimé$/i);
  });

  // F42: the sheet gives the threshold.
  test("a ride too short to save says how far is left", async ({ page }) => {
    await openConnectedTrip(page);
    await page.getByRole("button", { name: /démarrer/i }).click();
    await page.getByRole("button", { name: /interrompre le trajet/i }).click();
    await expect(page.getByRole("dialog")).toContainText(
      "Encore 10 m (min. 10 m) pour enregistrer",
    );
  });
});

test.describe("landscape", () => {
  test.use({ viewport: LANDSCAPE, hasTouch: true, isMobile: true });

  // F40: the bike card and the header chip both showed the battery.
  test("idle with the bike card: no header battery chip, everything on screen", async ({
    page,
  }) => {
    await openConnectedTrip(page);
    await expect(page.getByTestId("bike-status-card")).toBeVisible();
    await expect(page.getByTestId("battery-indicator")).toBeHidden();

    const map = (await page.getByTestId("idle-map").boundingBox())!;
    const lights = (await page.getByTestId("idle-light-row").boundingBox())!;
    const manual = (await page.getByRole("button", { name: /saisie manuelle/i }).boundingBox())!;
    expect(lights.x).toBeGreaterThanOrEqual(map.x + map.width - 1);
    expect(manual.y + manual.height).toBeLessThanOrEqual(LANDSCAPE.height);
  });

  // F44: the form was squeezed into the right column beside a useless map.
  test("manual entry hides the map and lays the fields in two columns", async ({ page }) => {
    await openConnectedTrip(page);
    await page.getByRole("button", { name: /saisie manuelle/i }).click();
    const form = page.getByTestId("manual-entry-form");
    await expect(form).toBeVisible();
    await expect(page.getByTestId("idle-map")).toBeHidden();

    const formBox = (await form.boundingBox())!;
    expect(formBox.width).toBeGreaterThan(LANDSCAPE.width * 0.6);
    const preset = (await page.getByLabel("Trajet pré-enregistré").boundingBox())!;
    const distance = (await page.getByLabel("Distance (km)").boundingBox())!;
    expect(Math.abs(preset.y - distance.y)).toBeLessThan(2);
    expect(distance.x).toBeGreaterThan(preset.x + preset.width);
  });
});
