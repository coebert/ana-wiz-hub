import { describe, expect, it } from "vitest";
import { icuDrugSafetyGroups } from "./icuDrugSafety";

const card = (slug: string) => {
  for (const group of icuDrugSafetyGroups) {
    const found = group.drugs.find((d) => d.slug === slug);
    if (found) return found;
  }
  throw new Error(`No safety card for ${slug}`);
};

const joined = (slug: string) => {
  const c = card(slug);
  return [...c.interactions, ...c.contraindications, ...c.monitoring, c.alert ?? ""].join(" \n ");
};

describe("AC-016 propofol allergy wording", () => {
  it("separates the product soya/peanut contraindication from food allergy", () => {
    const text = joined("propofol");
    expect(text).toContain("hypersensitive to peanut or soya");
    expect(text).toContain("Egg allergy alone does not contraindicate every propofol formulation");
    expect(text).toContain("section 4.3");
  });

  it("no longer groups egg/soya/peanut as one relative contraindication", () => {
    expect(joined("propofol")).not.toContain("Known egg, soya or peanut anaphylaxis");
  });
});

describe("AC-010/AC-011 paracetamol card", () => {
  it("states the IV contraindication for severe hepatocellular insufficiency", () => {
    expect(joined("paracetamol")).toContain("the IV product is contraindicated (SmPC 4.3)");
  });

  it("does not claim a standard regimen is inevitably hepatotoxic", () => {
    const text = joined("paracetamol");
    expect(text).not.toContain("IS a hepatotoxic dose");
    expect(text).toContain("raises the risk of liver injury");
  });

  it("includes every IV weight band and absolute cap", () => {
    const text = joined("paracetamol");
    expect(text).toContain("≤10 kg 7.5 mg/kg");
    expect(text).toContain("not exceeding 2 g/day");
    expect(text).toContain("not exceeding 3 g/day");
    expect(text).toContain("4 g/day");
  });

  it("includes interval, route and all-preparation total", () => {
    const text = joined("paracetamol");
    expect(text).toContain("at least 4 h between IV doses");
    expect(text).toContain("at least 6 h in severe renal impairment");
    expect(text).toContain("infused over 15 min");
    expect(text).toContain("across ALL paracetamol-containing products");
  });
});

describe("AC-012 flucloxacillin / pyroglutamic acidosis", () => {
  it("adds the reciprocal interaction without diagnosing from it alone", () => {
    const text = joined("paracetamol");
    expect(text).toContain("Flucloxacillin");
    expect(text).toContain("pyroglutamic");
    expect(text).toContain("do not diagnose pyroglutamic acidosis from the interaction alone");
  });
});

describe("AC-013 dexmedetomidine UK age warning", () => {
  it("adds a qualified benefit-risk warning, not an absolute contraindication", () => {
    const text = joined("dexmedetomidine");
    expect(text).toContain("65 years or younger");
    expect(text).toContain("SPICE III");
    expect(text).toContain("16 June 2022");
    expect(text).toContain("not an absolute contraindication");
  });
});

describe("AC-014 ketamine mechanism", () => {
  it("corrects the catecholamine-depletion statement", () => {
    const text = joined("ketamine");
    expect(text).not.toContain("unmasked as catecholamine depletion");
    expect(text).toContain("sympathomimetic support may be attenuated");
    expect(text).toContain("direct myocardial depression may become apparent");
    expect(text).toContain("Gelissen et al., Anesthesiology 1996");
  });
});

describe("AC-015 methadone withdrawal tool", () => {
  it("names an opioid-specific tool and separates the alcohol and paediatric tools", () => {
    const text = joined("methadone");
    expect(text).not.toContain("CIWA-style");
    expect(text).toContain("COWS");
    expect(text).toContain("CIWA-Ar, which is alcohol-specific");
    expect(text).toContain("WAT-1 and SOS are for the appropriate paediatric population only");
  });
});
