import type { PkHalfLifeModel, PkHalfLifeScenario } from "./types";

/**
 * Structured candidate elimination half-lives keyed by the mechanism-page slug.
 *
 * These replace free-text inference in the ICU timeline chart (audit AC-005):
 * Values transcribed from legacy prose still require source review. Only models
 * with an independently checked source URL are drawn. Every value is in hours;
 * the default scenario is the first entry, and any
 * impairment state that changes the half-life by an order of magnitude is a
 * separate labelled scenario rather than being folded into one string.
 *
 * `drawCurve: false` withholds the exponential teaching curve where the source
 * text cannot support one (multi-component products, non-linear kinetics, or
 * values that are not first-order elimination). No graph is drawn from prose.
 */

const SMPC = "UK product SmPC (section 5.2)";
const REF = "Standard adult pharmacokinetic references cited on this topic";

const model = (
  scenarios: PkHalfLifeScenario[],
  source: string,
  extra: Partial<Pick<PkHalfLifeModel, "drawCurve" | "withholdReason" | "sourceUrl">> = {},
): PkHalfLifeModel => ({
  scenarios,
  source,
  drawCurve: extra.drawCurve ?? true,
  withholdReason: extra.withholdReason,
  sourceUrl: extra.sourceUrl,
});

const withheld = (reason: string, source = SMPC): PkHalfLifeModel =>
  model([], source, { drawCurve: false, withholdReason: reason });

export const pkHalfLifeModels: Record<string, PkHalfLifeModel> = {
  // Sedation, analgesia and neuromuscular blockade
  propofol: model(
    [
      {
        label: "Healthy adult — terminal elimination",
        lowHours: 4,
        highHours: 7,
        note: "Distribution half-life is 2–4 min. Context-sensitive half-time is shorter than the terminal half-life and depends on infusion duration.",
      },
    ],
    SMPC,
  ),
  fentanyl: model(
    [
      {
        label: "Healthy adult — elimination",
        lowHours: 3,
        highHours: 4,
        note: "Context-sensitive half-time rises steeply with infusion duration as peripheral depots saturate.",
      },
    ],
    REF,
  ),
  morphine: model(
    [
      {
        label: "Healthy adult — parent drug",
        lowHours: 2,
        highHours: 3,
        note: "Morphine-6-glucuronide accumulates over days in renal impairment and prolongs clinical effect.",
      },
    ],
    REF,
  ),
  alfentanil: model(
    [{ label: "Healthy adult — elimination", lowHours: 1.5, highHours: 1.83 }],
    REF,
  ),
  midazolam: model(
    [
      {
        label: "Healthy adult",
        lowHours: 2,
        highHours: 4,
        note: "Severely prolonged (potentially >24 h) in critical illness, obesity, hepatic dysfunction, old age and with CYP3A4 inhibitors.",
      },
    ],
    REF,
  ),
  dexmedetomidine: model(
    [
      {
        label: "Healthy adult — elimination",
        lowHours: 2,
        highHours: 3,
        note: "Distribution half-life is ~6 min.",
      },
    ],
    SMPC,
  ),
  clonidine: model(
    [
      {
        label: "Elimination (typically 8–12 h)",
        lowHours: 6,
        highHours: 24,
        note: "Prolonged further in renal impairment.",
      },
    ],
    REF,
  ),
  ketamine: model([{ label: "Healthy adult — elimination", lowHours: 2, highHours: 3 }], REF),
  haloperidol: model(
    [
      {
        label: "Elimination (average 18–24 h)",
        lowHours: 12,
        highHours: 36,
      },
    ],
    REF,
  ),
  rocuronium: model(
    [
      {
        label: "Normal hepatic and renal function",
        lowHours: 1,
        highHours: 2,
        note: "Prolonged in hepatic impairment and, to a lesser extent, renal impairment.",
      },
    ],
    SMPC,
  ),
  "atracurium-cisatracurium": model(
    [
      {
        label: "Organ-independent elimination",
        lowHours: 0.33,
        highHours: 0.33,
        note: "Essentially unchanged in renal or hepatic failure.",
      },
    ],
    SMPC,
  ),
  suxamethonium: withheld(
    "Quoted only as 'a few minutes'; clinical duration is governed by hydrolysis rather than a first-order half-life.",
  ),

  // Cardiovascular
  noradrenaline: model([{ label: "Plasma half-life", lowHours: 0.033, highHours: 0.042 }], SMPC),
  adrenaline: model([{ label: "Plasma half-life", lowHours: 0.033, highHours: 0.05 }], SMPC),
  vasopressin: model([{ label: "Plasma half-life", lowHours: 0.17, highHours: 0.33 }], SMPC),
  dobutamine: model([{ label: "Plasma half-life", lowHours: 0.033, highHours: 0.033 }], SMPC),
  milrinone: model(
    [
      {
        label: "Normal renal function",
        lowHours: 2,
        highHours: 3,
      },
      {
        label: "Severe renal impairment",
        lowHours: 20,
        highHours: 30,
        note: "Prolonged to >20 h; reduce the dose and monitor.",
      },
    ],
    SMPC,
  ),
  metaraminol: withheld("Quoted only as 'tens of minutes'; no defensible numerical range in the source text."),
  hydrocortisone: model(
    [
      {
        label: "Plasma half-life",
        lowHours: 1.5,
        highHours: 2,
        note: "Biological half-life is 8–12 h.",
      },
    ],
    REF,
  ),
  amiodarone: model(
    [
      {
        label: "Terminal elimination",
        lowHours: 960,
        highHours: 1320,
        note: "Quoted range 25–110 days (600–2640 h); extensive tissue accumulation.",
      },
    ],
    SMPC,
  ),
  "magnesium-sulfate": model(
    [
      {
        label: "Normal renal function",
        lowHours: 4,
        highHours: 4,
        note: "Markedly prolonged in renal impairment — monitor levels and reflexes.",
      },
    ],
    REF,
  ),
  digoxin: model(
    [
      {
        label: "Normal renal function",
        lowHours: 36,
        highHours: 48,
        note: "Extends to several days in renal failure; dose and level monitoring required.",
      },
    ],
    SMPC,
  ),
  esmolol: model([{ label: "Elimination", lowHours: 0.15, highHours: 0.15 }], SMPC),
  "glyceryl-trinitrate": model([{ label: "Plasma half-life", lowHours: 0.017, highHours: 0.067 }], SMPC),
  labetalol: model(
    [
      {
        label: "Elimination",
        lowHours: 4,
        highHours: 6,
        note: "Longer with oral dosing and prolonged in hepatic impairment.",
      },
    ],
    SMPC,
  ),
  lorazepam: model([{ label: "Elimination", lowHours: 12, highHours: 15 }], SMPC),

  // Neuro / coagulation
  levetiracetam: model(
    [
      { label: "Normal renal function", lowHours: 6, highHours: 8 },
      {
        label: "End-stage renal failure / anuria",
        lowHours: 25,
        highHours: 35,
        note: "Prolonged to ≥25 h; dose-adjust to renal function.",
      },
    ],
    SMPC,
  ),
  phenytoin: withheld(
    "Dose-dependent Michaelis–Menten kinetics; a first-order exponential curve would mislead.",
  ),
  mannitol: model(
    [
      {
        label: "Normal renal function",
        lowHours: 1.5,
        highHours: 2,
        note: "Considerably prolonged in renal impairment.",
      },
    ],
    SMPC,
  ),
  nimodipine: model(
    [
      {
        label: "Elimination",
        lowHours: 1,
        highHours: 2,
        note: "A longer terminal component extends to ~9 h.",
      },
    ],
    SMPC,
  ),
  "tranexamic-acid": model([{ label: "Elimination", lowHours: 2, highHours: 2 }], SMPC),
  enoxaparin: model(
    [
      {
        label: "After subcutaneous injection",
        lowHours: 4,
        highHours: 7,
        note: "Prolonged further in renal impairment.",
      },
    ],
    SMPC,
  ),
  "unfractionated-heparin": withheld(
    "Dose-dependent, non-linear clearance; no single first-order half-life applies.",
  ),
  "prothrombin-complex-concentrate": withheld(
    "Individual clotting factors differ widely (factor VII 4–6 h to factor II 60–72 h).",
  ),
  "andexanet-idarucizumab": withheld(
    "Two different antidotes with different half-lives (~1 h and ~45 min); a single curve would mislead.",
  ),
  "regional-citrate-anticoagulation": withheld(
    "No single value: citrate metabolism depends on hepatic, muscle and renal function and on shock.",
  ),

  // Metabolic / infection
  insulin: model([{ label: "IV elimination", lowHours: 0.083, highHours: 0.17 }], SMPC),
  "calcium-gluconate": withheld(
    "Ionised calcium is homeostatically regulated, not eliminated by first-order kinetics.",
  ),
  "potassium-chloride": withheld(
    "Potassium is homeostatically regulated by cellular shifts and renal excretion, not first-order elimination.",
  ),
  "hypertonic-saline": withheld(
    "Sodium and chloride are normal extracellular ions, not a drug with a first-order half-life.",
  ),
  "proton-pump-inhibitors": model(
    [
      {
        label: "Plasma half-life",
        lowHours: 1,
        highHours: 1,
        note: "Covalent pump inhibition lasts much longer than the plasma half-life.",
      },
    ],
    SMPC,
  ),
  terlipressin: model(
    [
      {
        label: "Plasma half-life",
        lowHours: 0.67,
        highHours: 0.67,
        note: "Half-life of action is several hours as a slow-release prodrug.",
      },
    ],
    SMPC,
  ),
  "n-acetylcysteine": model(
    [
      {
        label: "Normal hepatic function",
        lowHours: 2,
        highHours: 2,
        note: "May be prolonged to 6 h or more in fulminant hepatic failure.",
      },
    ],
    SMPC,
  ),
  thiamine: model(
    [
      {
        label: "Free thiamine",
        lowHours: 1.5,
        highHours: 2,
        note: "Tissue thiamine pyrophosphate turnover is slower.",
      },
    ],
    SMPC,
  ),
  "piperacillin-tazobactam": model(
    [
      {
        label: "Normal renal function",
        lowHours: 1,
        highHours: 1,
        note: "Shortened to 30–60 min by augmented renal clearance and prolonged to several hours in renal failure.",
      },
    ],
    SMPC,
  ),
  meropenem: model(
    [
      {
        label: "Normal renal function",
        lowHours: 1,
        highHours: 1,
        note: "Shortened by augmented renal clearance and prolonged in renal impairment and on RRT.",
      },
    ],
    SMPC,
  ),
  vancomycin: model(
    [
      {
        label: "Normal renal function",
        lowHours: 4,
        highHours: 6,
      },
      {
        label: "Anuric renal failure (anephric)",
        lowHours: 180,
        highHours: 180,
        note: "Mean ~7.5 days in anephric patients. Do not apply the normal-clearance curve; dosing needs individualised AUC monitoring.",
      },
    ],
    "UK vancomycin SmPC section 5.2",
    { sourceUrl: "https://www.medicines.org.uk/emc/product/8760/smpc" },
  ),
  ceftriaxone: model([{ label: "Normal renal and hepatic function", lowHours: 6, highHours: 9 }], SMPC),
  "co-trimoxazole": withheld(
    "Two components with different half-lives (trimethoprim 8–10 h; sulfamethoxazole 10–12 h).",
  ),
  aciclovir: model(
    [
      { label: "Normal renal function", lowHours: 2, highHours: 3 },
      {
        label: "Anuric renal failure",
        lowHours: 20,
        highHours: 20,
        note: "Dose-interval adjustment required.",
      },
    ],
    SMPC,
  ),
};
