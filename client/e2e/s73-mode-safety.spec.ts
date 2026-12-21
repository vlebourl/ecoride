import { test, expect, type Page } from "@playwright/test";
import { stubConnectedSuper73 } from "./fixtures/super73";

// Mode and safety on the ride screen with a connected Super73 (Pixel 9 size).
const PORTRAIT = { width: 412, height: 915 };

async function startConnectedTrip(page: Page) {
  await stubConnectedSuper73(page);
  await page.goto("/trip", { waitUntil: "load" });
  await expect(page.getByTestId("headlight-indicator")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: /démarrer/i }).click();
  await expect(page.getByTestId("tracking-hero")).toBeVisible({ timeout: 5000 });
}

function overlapsVertically(
  a: { y: number; height: number },
  b: { y: number; height: number },
): boolean {
  return a.y < b.y + b.height && b.y < a.y + a.height;
}

test.describe("portrait", () => {
  test.use({ viewport: PORTRAIT, hasTouch: true, isMobile: true });

  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 48.8566, longitude: 2.3522 });
  });

  // A bump right after Interrompre lands where the finger already is: that has
  // to be Reprendre, not Abandonner.
  test("the interrupt sheet puts Reprendre under the finger, Abandonner away from it", async ({
    page,
  }) => {
    await startConnectedTrip(page);
    const interrupt = page.getByRole("button", { name: /interrompre le trajet/i });
    const interruptBox = (await interrupt.boundingBox())!;
    await interrupt.click();

    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    const resume = (await sheet.getByRole("button", { name: "Reprendre" }).boundingBox())!;
    const abandon = (await sheet.getByRole("button", { name: "Abandonner" }).boundingBox())!;

    expect(overlapsVertically(abandon, interruptBox)).toBe(false);
    expect(resume.y).toBeGreaterThan(abandon.y);
  });
});

test.describe("before and around the ride", () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 48.8566, longitude: 2.3522 });
  });

  test.describe("landscape", () => {
    test.use({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true });

    test("the idle right column shows the bike's state above the actions", async ({ page }) => {
      await stubConnectedSuper73(page);
      await page.goto("/trip", { waitUntil: "load" });
      const card = page.getByTestId("bike-status-card");
      await expect(card).toBeVisible({ timeout: 10_000 });
      await expect(card).toContainText("Off-Road");

      const cardBox = (await card.boundingBox())!;
      const start = (await page.getByRole("button", { name: /démarrer/i }).boundingBox())!;
      const map = (await page.getByTestId("idle-map").boundingBox())!;
      expect(cardBox.x).toBeGreaterThanOrEqual(map.x + map.width - 1);
      expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(start.y);
    });
  });

  test.describe("portrait", () => {
    test.use({ viewport: PORTRAIT, hasTouch: true, isMobile: true });

    test("the header battery is not repeated as a card in portrait", async ({ page }) => {
      await stubConnectedSuper73(page);
      await page.goto("/trip", { waitUntil: "load" });
      await expect(page.getByTestId("battery-indicator")).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId("bike-status-card")).toBeHidden();
    });

    test("another tab says a ride is running and leads back to it", async ({ page }) => {
      await startConnectedTrip(page);
      await page.getByRole("link", { name: /stats/i }).click();
      const pill = page.getByTestId("ride-in-progress");
      await expect(pill).toBeVisible();
      await pill.click();
      await expect(page.getByTestId("tracking-hero")).toBeVisible();
    });
  });
});
