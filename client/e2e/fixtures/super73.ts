import type { Page } from "@playwright/test";

/**
 * A Super73 connected over Web Bluetooth, plus a stubbed API whose profile has
 * the Super73 enabled. Same fake as headlight-touch-target.spec.ts: select a
 * register by writing its id, then read 10 bytes back.
 */
const METRICS_SERVICE = "00001554-1212-efde-1523-785feabcd123";
const REGISTER_ID_CHAR = "00001564-1212-efde-1523-785feabcd123";

export async function stubConnectedSuper73(page: Page) {
  await page.addInitScript(
    ({ service, registerIdChar }) => {
      // Register 0x03 -> state frame: assist = [2], light = [4], mode = [5].
      // 7 = race in the EU offset. Register 0x02 0x03 -> RIDE frame, [8] = range.
      // Records as a real v1 bike returns them (ID 0300 / 0203, 10 bytes).
      const stateFrame = new Uint8Array([0x03, 0x00, 4, 0, 1, 7, 0, 0, 0, 0]);
      const rideFrame = new Uint8Array([0x02, 0x03, 0, 0, 0, 0, 0, 0, 45, 0]);
      let selected: "state" | "ride" = "state";

      const registerIdCharacteristic = {
        writeValue: async (value: Uint8Array) => {
          selected = value[0] === 0x02 ? "ride" : "state";
        },
      };
      const registerCharacteristic = {
        writeValue: async () => {},
        readValue: async () => {
          const frame = selected === "ride" ? rideFrame : stateFrame;
          return new DataView(frame.buffer.slice(0));
        },
        startNotifications: async () => registerCharacteristic,
        addEventListener: () => {},
        removeEventListener: () => {},
      };

      const gattService = {
        getCharacteristic: async (uuid: string) =>
          uuid === registerIdChar ? registerIdCharacteristic : registerCharacteristic,
      };
      const gatt = {
        connected: true,
        connect: async () => gatt,
        disconnect: () => {},
        getPrimaryService: async (uuid: string) => {
          if (uuid !== service) throw new Error("unknown service");
          return gattService;
        },
      };
      const device = {
        id: "fake-super73",
        name: "SUPER73-E2E",
        gatt,
        addEventListener: () => {},
        removeEventListener: () => {},
      };

      Object.defineProperty(navigator, "bluetooth", {
        configurable: true,
        value: {
          getDevices: async () => [device],
          requestDevice: async () => device,
        },
      });
    },
    { service: METRICS_SERVICE, registerIdChar: REGISTER_ID_CHAR },
  );

  // Playwright resolves the most recently registered route first, so the
  // catch-all goes in before the profile stub it must not swallow.
  await page.route("**/api/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, data: {} }),
    }),
  );
  await page.route("**/api/user/profile", (route) =>
    route.fulfill({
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
            super73Enabled: true,
            super73AutoModeEnabled: false,
            super73DefaultMode: null,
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
    }),
  );
}
