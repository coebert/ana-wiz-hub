import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const source = (name: string) =>
  readFileSync(resolve(process.cwd(), "src", "pages", "topics", name), "utf8");

describe("AC-017 SI units / thermodynamics regression", () => {
  const text = source("SIUnitsThermodynamicsTopic.tsx");

  it("keeps the current kelvin definition", () => {
    expect(text).toContain("fixing the Boltzmann constant");
    expect(text).toContain("1.380649");
  });

  it("keeps the triple point as a calibration reference, not the definition", () => {
    expect(text).toContain("273.16 K");
    expect(text).toContain("not the current SI definition");
    expect(text).not.toMatch(/triple point[^.]{0,80}defines the kelvin/i);
  });

  it("keeps NICE CG65 as the active hypothermia source with NG180 cross-referenced", () => {
    expect(text).toContain("NICE CG65");
    expect(text).toContain("NICE NG180");
    expect(text).toContain("remains active, not superseded by NG180");
  });
});

describe("AC-007/AC-008/AC-009 defibrillation regression", () => {
  const text = source("DefibrillationPacingTopic.tsx");

  it("uses 2025 adult VF/pVT energies and the unknown-device rule", () => {
    expect(text).toContain("at least 150 J");
    expect(text).toContain("130–150 J");
    expect(text).toContain("highest available setting");
    expect(text).not.toContain("VF / pulseless VT</strong></td>\n                      <td className=\"py-2 pr-3\">120–150 J");
  });

  it("treats an AF maximum-output shock as a reasonable strategy, not a mandatory rule", () => {
    expect(text).toContain("reasonable strategy, not a mandatory rule");
    expect(text).toContain("Do not apply VF/pVT arrest energies to AF");
  });

  it("does not delay emergency cardioversion for TOE or anticoagulation", () => {
    expect(text).toContain("without delaying for TOE or to achieve anticoagulation");
    expect(text).toContain("NICE NG196");
  });

  it("uses the 2025 paediatric fifth-shock escalation and separate cardioversion pathway", () => {
    expect(text).toContain("from the fifth shock escalate stepwise to 8 J/kg (maximum 360 J)");
    expect(text).toContain("double the energy with each attempt to a maximum of 4 J/kg");
    expect(text).toContain("RCUK Paediatric ALS Feb 2026 V6");
    expect(text).not.toContain("Synchronised cardioversion may be escalated to 2 J/kg");
  });
});
