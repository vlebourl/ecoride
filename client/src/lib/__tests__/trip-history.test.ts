import { describe, expect, it } from "vitest";
import type { Trip } from "@ecoride/shared/types";
import { groupTripsByMonth } from "../trip-history";

const trip = (id: string, startedAt: string) => ({ id, startedAt }) as Trip;

describe("groupTripsByMonth", () => {
  it("groups consecutive trips by month in the rider's timezone, keeping order", () => {
    const groups = groupTripsByMonth(
      [
        trip("a", "2026-12-20T08:00:00Z"),
        trip("b", "2026-12-01T08:00:00Z"),
        // 30 Nov 23:30 UTC is already December in Paris.
        trip("c", "2026-11-30T23:30:00Z"),
        trip("d", "2026-11-10T08:00:00Z"),
      ],
      "Europe/Paris",
    );
    expect(groups.map((g) => g.trips.map((t) => t.id))).toEqual([["a", "b", "c"], ["d"]]);
    expect(groups[0]!.label).toMatch(/décembre 2026|December 2026/);
  });
});
