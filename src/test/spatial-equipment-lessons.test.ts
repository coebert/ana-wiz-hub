import { describe, expect, it } from "vitest";
import { pressureModel } from "@/components/interactive/teaching-physics";
import housing from "@/components/interactive/linear-probe-housing.json";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

describe("spatial equipment lessons", () => {
  it("preserves independent levelling and electronic zero at all teaching angles", () => {
    for (const degrees of [0, 15, 30, 45]) {
      const { heartY, flatHeartY } = pressureModel(degrees, 0, false, true);
      const level = (heartY - flatHeartY) * 100;
      for (const offset of [-10, 0, 10]) {
        for (const open of [false, true])
          for (const zeroed of [false, true]) {
            const m = pressureModel(degrees, level + offset, open, zeroed);
            expect(m.displayed).toBeCloseTo((open ? 0 : 80 - 0.75 * offset) + (zeroed ? 0 : 3), 8);
            expect(m.offsetCm).toBeCloseTo(offset, 8);
            expect(m.sensorY + 0.005).toBeCloseTo(heartY + offset / 100, 8);
          }
      }
    }
  });
  it("bundles the reviewed Meshy housing and decoded probe topology", () => {
    const glb = readFileSync("public/models/teaching/mainstream-capnography.glb");
    expect(glb.readUInt32LE(8)).toBe(glb.byteLength);
    expect(createHash("sha256").update(glb).digest("hex")).toBe(
      "c067c0f28e34b791c89deb1f77f3d216f5a0896fbfa4974104897c2ce1f48d49"
    );
    expect(housing.indices).toHaveLength(880 * 3);
    expect(housing.vertices).toHaveLength(464 * 3);
    expect(housing.colors.length).toBe(housing.vertices.length);
    expect(Math.max(...housing.indices)).toBeLessThan(464);
  });
});
