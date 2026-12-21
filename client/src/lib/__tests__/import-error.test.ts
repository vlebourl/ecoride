import { describe, expect, it } from "vitest";
import { importErrorKey } from "../import-error";
import { ApiError } from "../api";

describe("importErrorKey (critique F14: never a raw error.message)", () => {
  it("maps the client-side file checks to their own messages", () => {
    expect(importErrorKey(new Error("Fichier JSON invalide"))).toBe(
      "profile.import.errorInvalidJson",
    );
    expect(importErrorKey(new Error("Format d'export non reconnu"))).toBe(
      "profile.import.errorFormat",
    );
  });

  it("maps server statuses, and falls back to the generic message", () => {
    expect(importErrorKey(new ApiError(413, "too big"))).toBe("profile.import.errorTooLarge");
    expect(importErrorKey(new ApiError(400, '{"error":"x"}'))).toBe("profile.import.errorRejected");
    expect(importErrorKey(new ApiError(500, "boom"))).toBe("profile.import.error");
    expect(importErrorKey(new TypeError("Failed to fetch"))).toBe("profile.import.error");
    expect(importErrorKey("weird")).toBe("profile.import.error");
  });
});
