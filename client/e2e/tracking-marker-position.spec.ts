import { test, expect } from "@playwright/test";

test("tracking camera keeps the rider anchored toward the bottom", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 48.8566, longitude: 2.3522 });

  await page.route("**/api/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, data: {} }),
    }),
  );

  await page.goto("/trip", { waitUntil: "load" });

  await page.getByText("Démarrer").click();
  await expect(page.getByText("Interrompre")).toBeVisible({ timeout: 5000 });

  const map = page.locator('[data-testid="tracking-map"]');
  await expect(map).toBeVisible({ timeout: 5000 });

  // 45 % of the map's own height, so the rider sits as low in a short map (bike
  // dashboard, sideways phone) as in a tall one (critique F27).
  await expect(async () => {
    const height = (await map.boundingBox())!.height;
    const top = Number(await map.getAttribute("data-camera-padding-top"));
    expect(Math.abs(top - height * 0.45)).toBeLessThanOrEqual(2);
  }).toPass({ timeout: 5000 });
  await expect(map).toHaveAttribute("data-camera-padding-bottom", "0");
});
