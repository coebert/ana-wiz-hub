/**
 * Builds the ICU pharmacokinetic timeline chart model.
 *
 * Half-lives are NOT inferred from prose: audit AC-005 found that free-text
 * parsing could prefer an anuric "6–10 days" value over a normal-renal
 * "4–6 hours" value in the same string. Clinical charts now use the audited,
 * structured models in src/data/pk/halfLifeModels.ts, and no curve is drawn
 * when a defensible structured value does not exist.
 */
import type { DrugPharmacokinetics } from "@/data/pk/types";
import { pkHalfLifeModels } from "@/data/pk/halfLifeModels";

export interface NumericRange {
  low: number;
  high: number;
  /** Representative (geometric-ish mid) value. */
  mid: number;
}

export interface PkTimelineScenario {
  label: string;
  halfLifeHours: NumericRange;
  note?: string;
  /** Only the default (first) scenario is drawn. */
  drawn: boolean;
}

export interface PkTimelineModel {
  /** Elimination half-life of the drawn (default) scenario, in hours. */
  halfLifeHours: NumericRange;
  /** Label of the drawn scenario, e.g. "Normal renal function". */
  scenarioLabel: string;
  /** All audited scenarios, including labelled impairment states. */
  scenarios: PkTimelineScenario[];
  source: string;
  sourceUrl?: string;
  /** Volume of distribution in L/kg, when quoted that way. */
  vdLPerKg?: NumericRange;
  /** Clearance in mL/kg/min, when quoted that way. */
  clearanceMlPerKgMin?: NumericRange;
}

const range = (low: number, high?: number): NumericRange => {
  const hi = high ?? low;
  return { low, high: hi, mid: (low + hi) / 2 };
};

const NUM = String.raw`(\d+(?:\.\d+)?)`;
const DASH = String.raw`\s*(?:[–—-]|\s+to\s+)\s*`;

function matchRange(text: string, unitPattern: string, from = 0): NumericRange | undefined {
  const re = new RegExp(`${NUM}(?:${DASH}${NUM})?\\s*(?:${unitPattern})`, "i");
  const m = re.exec(text.slice(from));
  if (!m) return undefined;
  const low = Number(m[1]);
  const high = m[2] === undefined ? undefined : Number(m[2]);
  if (!Number.isFinite(low) || low <= 0) return undefined;
  return range(low, high);
}

const HALF_LIFE_UNITS = [
  { pattern: String.raw`days?\b`, factor: 24 },
  { pattern: String.raw`h\b|hours?\b`, factor: 1 },
  { pattern: String.raw`min\b|minutes?\b`, factor: 1 / 60 },
];

/**
 * Best-effort numeric reading of a free-text half-life. Retained as a utility
 * and regression target for AC-005, but deliberately NOT used to draw clinical
 * graphs. It returns `undefined` when the text mixes units (for example a
 * normal-renal "4–6 hours" alongside an anuric "6–10 days"), because choosing
 * either value without population context would be unsafe.
 */
export function parseHalfLifeHours(text: string): NumericRange | undefined {
  const found: Array<NumericRange & { factor: number; index: number }> = [];
  for (const { pattern, factor } of HALF_LIFE_UNITS) {
    const re = new RegExp(`${NUM}(?:${DASH}${NUM})?\\s*(?:${pattern})`, "i");
    const m = re.exec(text);
    if (!m) continue;
    const low = Number(m[1]);
    const high = m[2] === undefined ? undefined : Number(m[2]);
    if (!Number.isFinite(low) || low <= 0) continue;
    const r = range(low * factor, (high ?? low) * factor);
    found.push({ ...r, factor, index: m.index });
  }
  if (found.length === 0) return undefined;
  // Mixed units mean the string quotes different populations; do not guess.
  if (new Set(found.map((f) => f.factor)).size > 1) return undefined;
  found.sort((a, b) => a.index - b.index);
  const first = found[0];
  return range(first.low, first.high);
}

export function buildPkTimeline(
  pk: DrugPharmacokinetics | undefined,
  slug: string | undefined,
): PkTimelineModel | undefined {
  if (!pk || !slug) return undefined;
  const model = pkHalfLifeModels[slug];
  // A generic reference label does not establish numeric provenance.
  // Keep unverified candidate curves withheld until a specific source is checked.
  if (!model || !model.sourceUrl || !model.drawCurve || model.scenarios.length === 0) return undefined;

  const scenarios: PkTimelineScenario[] = model.scenarios.map((scenario, index) => ({
    label: scenario.label,
    note: scenario.note,
    drawn: index === 0,
    halfLifeHours: range(scenario.lowHours, scenario.highHours),
  }));
  const drawn = scenarios[0];

  return {
    halfLifeHours: drawn.halfLifeHours,
    scenarioLabel: drawn.label,
    scenarios,
    source: model.source,
    sourceUrl: model.sourceUrl,
    vdLPerKg: matchRange(pk.volumeOfDistribution, String.raw`L\/kg`),
    clearanceMlPerKgMin: matchRange(pk.clearance, String.raw`mL\/kg\/min`),
  };
}

/** Fraction of drug remaining after `hours` for a given half-life. */
export const fractionRemaining = (hours: number, halfLifeHours: number) =>
  Math.pow(0.5, hours / halfLifeHours);

export function formatDuration(hours: number): string {
  if (hours < 1 / 60) return `${Math.round(hours * 3600)} s`;
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours < 10) return `${hours.toFixed(1).replace(/\.0$/, "")} h`;
  if (hours < 48) return `${Math.round(hours)} h`;
  return `${(hours / 24).toFixed(1).replace(/\.0$/, "")} days`;
}

/** Half-life milestones with residual drug fraction. */
export const HALF_LIFE_MILESTONES = [1, 2, 3, 4, 5].map((n) => ({
  halfLives: n,
  remaining: Math.pow(0.5, n),
}));
