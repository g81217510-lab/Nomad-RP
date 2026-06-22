import { describe, expect, it } from "vitest";
import { seedRanks, seedStaff } from "@/data/seed";
import { buildRankSections, getStatsForRange, warningLabel } from "@/utils/staff";

describe("staff utils", () => {
  it("returns the correct stats range", () => {
    expect(getStatsForRange(seedStaff[0], "weekly").points).toBe(seedStaff[0].weekly.points);
    expect(getStatsForRange(seedStaff[0], "monthly").tickets).toBe(seedStaff[0].monthly.tickets);
    expect(getStatsForRange(seedStaff[0], "total").hours).toBe(seedStaff[0].total.hours);
  });

  it("groups members by rank order", () => {
    const sections = buildRankSections(seedRanks, seedStaff);
    expect(sections[0].rank.id).toBe("support");
    expect(sections[0].members.length).toBeGreaterThan(0);
    expect(sections[sections.length - 1].rank.id).toBe("operator");
  });

  it("maps warning levels to translation keys", () => {
    expect(warningLabel(0)).toBe("warning0");
    expect(warningLabel(1)).toBe("warning1");
    expect(warningLabel(2)).toBe("warning2");
    expect(warningLabel(3)).toBe("warning3");
  });
});
