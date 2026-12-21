import { describe, expect, it } from "vitest";
import { activeNavRoute } from "../nav-active";

describe("activeNavRoute (F30)", () => {
  it("matches each tab's own route", () => {
    expect(activeNavRoute("/")).toBe("/");
    expect(activeNavRoute("/trip")).toBe("/trip");
    expect(activeNavRoute("/stats")).toBe("/stats");
    expect(activeNavRoute("/leaderboard")).toBe("/leaderboard");
    expect(activeNavRoute("/profile")).toBe("/profile");
  });

  it("keeps Profil active on its sub-pages", () => {
    expect(activeNavRoute("/vehicle")).toBe("/profile");
    expect(activeNavRoute("/admin")).toBe("/profile");
    expect(activeNavRoute("/profile/settings")).toBe("/profile");
  });

  it("does not light Accueil for every route, nor match look-alike prefixes", () => {
    expect(activeNavRoute("/nope")).toBeNull();
    expect(activeNavRoute("/tripx")).toBeNull();
    expect(activeNavRoute("/administrator")).toBeNull();
  });
});
