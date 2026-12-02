import { describe, expect, it } from "vitest";
import {
  HALF_LIFE_MILESTONES,
  buildPkTimeline,
  formatDuration,
  fractionRemaining,
  parseHalfLifeHours,
} from "./pkTimeline";
import { icuDrugPharmacokinetics } from "@/data/pk";
import { pkHalfLifeModels } from "@/data/pk/halfLifeModels";

describe("parseHalfLifeHours (AC-005 regression)", () => {
  it("does not prefer the anuric days range over normal-renal hours", () => {
    // Vancomycin quotes both populations in one string; guessing either is unsafe.
    expect(
      parseHalfLifeHours(
        "~4–6 hours in normal renal function; prolonged to 6–10 days in anuric renal failure.",
      ),
    ).toBeUndefined();
  });

  it("reads a single-unit hours range", () => {
    expect(parseHalfLifeHours("~4–6 hours in normal renal function")).toEqual({
      low: 4,
      high: 6,
      mid: 5,
    });
  });

  it("reads a single-unit days range in hours", () => {
    expect(parseHalfLifeHours("Extremely long terminal half-life of 40–55 days")).toEqual({
      low: 960,
      high: 1320,
      mid: 1140,
    });
  });

  it("reads minutes as fractional hours", () => {
    const r = parseHalfLifeHours("Elimination half-life 90–110 min");
    expect(r?.low).toBeCloseTo(1.5);
    expect(r?.high).toBeCloseTo(110 / 60);
  });
});

describe("buildPkTimeline structured half-life (AC-005/AC-006)", () => {
  const vancomycin = icuDrugPharmacokinetics.vancomycin;

  it("defaults vancomycin to the normal-renal scenario, not the anuric days range", () => {
    const model = buildPkTimeline(vancomycin, "vancomycin");
    expect(model).toBeDefined();
    expect(model?.scenarioLabel).toBe("Normal renal function");
    expect(model?.halfLifeHours).toEqual({ low: 4, high: 6, mid: 5 });
    // The drawn curve is 5 h, not the ~8-day anuric mid-point.
    expect(model?.halfLifeHours.mid).toBeLessThan(24);
  });

  it("labels the anuric scenario explicitly and does not draw it", () => {
    const model = buildPkTimeline(vancomycin, "vancomycin");
    const anuric = model?.scenarios.find((s) => s.label.includes("Anuric"));
    expect(anuric).toBeDefined();
    expect(anuric?.drawn).toBe(false);
    expect(anuric?.halfLifeHours).toEqual({ low: 180, high: 180, mid: 180 });
  });

  it("cites the vancomycin SmPC", () => {
    const model = buildPkTimeline(vancomycin, "vancomycin");
    expect(model?.source).toMatch(/SmPC/i);
    expect(model?.sourceUrl).toContain("medicines.org.uk");
  });

  it("withholds graphs for multi-component or non-first-order drugs", () => {
    expect(buildPkTimeline(icuDrugPharmacokinetics["co-trimoxazole"], "co-trimoxazole")).toBeUndefined();
    expect(buildPkTimeline(icuDrugPharmacokinetics.phenytoin, "phenytoin")).toBeUndefined();
    expect(buildPkTimeline(icuDrugPharmacokinetics["unfractionated-heparin"], "unfractionated-heparin")).toBeUndefined();
  });

  it("withholds candidate curves without independently checked source provenance", () => {
    expect(buildPkTimeline(icuDrugPharmacokinetics.propofol, "propofol")).toBeUndefined();
  });

  it("returns undefined without a slug or with an unknown slug", () => {
    expect(buildPkTimeline(vancomycin, undefined)).toBeUndefined();
    expect(buildPkTimeline(vancomycin, "not-a-drug")).toBeUndefined();
  });

  it("only draws models with a positive, ordered range", () => {
    for (const [slug, model] of Object.entries(pkHalfLifeModels)) {
      if (!model.drawCurve) continue;
      expect(model.scenarios.length, slug).toBeGreaterThan(0);
      for (const scenario of model.scenarios) {
        expect(scenario.lowHours, slug).toBeGreaterThan(0);
        expect(scenario.highHours, slug).toBeGreaterThanOrEqual(scenario.lowHours);
      }
    }
  });
});

describe("fractionRemaining / formatDuration boundaries", () => {
  it("returns 1 at time zero and 0.5 after one half-life", () => {
    expect(fractionRemaining(0, 5)).toBe(1);
    expect(fractionRemaining(5, 5)).toBe(0.5);
  });

  it("returns ~3% after five half-lives", () => {
    expect(fractionRemaining(25, 5)).toBeCloseTo(0.03125);
    expect(HALF_LIFE_MILESTONES.at(-1)?.remaining).toBeCloseTo(0.03125);
  });

  it("formats sub-hour, hour and day durations", () => {
    expect(formatDuration(0.5)).toBe("30 min");
    expect(formatDuration(8)).toBe("8 h");
    expect(formatDuration(48)).toBe("2 days");
    expect(formatDuration(192)).toBe("8 days");
  });
});
