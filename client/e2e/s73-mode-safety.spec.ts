import { test, expect, type Page } from "@playwright/test";
import { stubConnectedSuper73 } from "./fixtures/super73";

// Mode and safety on the ride screen with a connected Super73 (Pixel 9 size).
const PORTRAIT = { width: 412, height: 915 };
const LANDSCAPE = { width: 915, height: 412 };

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

  test("changing mode shows a large banner with an undo, and undo restores EPAC", async ({
    page,
  }) => {
    await startConnectedTrip(page);
    // The fake bike reports Off-Road; tap twice to land on EPAC, then on Off-Road.
    const mode = page.getByRole("button", { name: /^mode /i });
    await mode.click(); // Off-Road → Auto
    await mode.click(); // Auto → EPAC
    await mode.click(); // EPAC → Off-Road

    const toast = page.getByTestId("mode-change-toast");
    await expect(toast).toBeVisible();
    await expect(toast).toHaveAttribute("data-mode", "race");
    await expect(toast).toContainText("Non autorisé sur route ouverte");

    const undo = toast.getByRole("button", { name: "Revenir au mode EPAC" });
    const undoBox = (await undo.boundingBox())!;
    expect(undoBox.height).toBeGreaterThanOrEqual(44);
    const toastBox = (await toast.boundingBox())!;
    expect(toastBox.x).toBeGreaterThanOrEqual(0);
    expect(toastBox.x + toastBox.width).toBeLessThanOrEqual(PORTRAIT.width);

    await undo.click();
    await expect(toast).toBeHidden();
    await expect(page.getByRole("button", { name: "Mode EPAC" })).toBeVisible();
  });
});

test.describe("landscape", () => {
  test.use({ viewport: LANDSCAPE, hasTouch: true, isMobile: true });

  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 48.8566, longitude: 2.3522 });
  });

  test("the mode banner stays clear of the nav rail and inside the screen", async ({ page }) => {
    await startConnectedTrip(page);
    await page.getByRole("button", { name: /^mode /i }).click();

    const toast = (await page.getByTestId("mode-change-toast").boundingBox())!;
    const rail = (await page
      .getByRole("navigation", { name: "Navigation principale" })
      .boundingBox())!;
    expect(toast.x).toBeGreaterThanOrEqual(rail.x + rail.width);
    expect(toast.x + toast.width).toBeLessThanOrEqual(LANDSCAPE.width);
    expect(toast.y + toast.height).toBeLessThanOrEqual(LANDSCAPE.height);
  });
});
