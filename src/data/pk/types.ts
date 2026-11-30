/**
 * A population- or clinical-state-specific elimination half-life. Values are
 * stored in hours so mixed-unit source text ("4–6 hours", "6–10 days") can
 * never be re-inferred incorrectly by the timeline chart.
 */
export interface PkHalfLifeScenario {
  /** Clinical state, e.g. "Normal renal function". */
  label: string;
  /** Elimination half-life range in hours. */
  lowHours: number;
  highHours: number;
  /** Short caveat shown beside the scenario. */
  note?: string;
}

export interface PkHalfLifeModel {
  /** The default scenario is the first entry and is the one drawn. */
  scenarios: PkHalfLifeScenario[];
  /** False when the source text cannot support a defensible first-order curve. */
  drawCurve: boolean;
  /** Why the curve is withheld, when it is. */
  withholdReason?: string;
  /** Citation label for the structured values. */
  source: string;
  /** Public source URL, when one exists. */
  sourceUrl?: string;
}

/**
 * Structured pharmacokinetics for the adult ICU formulary.
 * Keys are the `slug` values used in src/data/icuDrugMechanisms.ts.
 */
export interface DrugPharmacokinetics {
  /** Time to clinical effect after the usual ICU route. */
  onset: string;
  /** Duration of a single dose / offset behaviour. */
  duration: string;
  /** Elimination half-life (and context-sensitive half-time where relevant). */
  halfLife: string;
  /** Volume of distribution with lipophilicity comment. */
  volumeOfDistribution: string;
  /** Plasma protein binding and the binding protein. */
  proteinBinding: string;
  /** Total plasma clearance with units, and renal vs hepatic contribution. */
  clearance: string;
  /** Enzymes / pathways responsible for biotransformation. */
  metabolicPathway: string;
  /** Active metabolites and their clinical significance. */
  activeMetabolites: string;
  /** Route and proportion of elimination. */
  elimination: string;
  /** Dose handling in hepatic failure, renal failure and on RRT. */
  organImpairment: string;
  /** Behaviour during prolonged infusion, accumulation and monitoring. */
  infusionBehaviour?: string;
  /** Audited, structured half-life used to draw the timeline chart. */
  halfLifeModel?: PkHalfLifeModel;
}

export type DrugPharmacokineticsMap = Record<string, DrugPharmacokinetics>;
