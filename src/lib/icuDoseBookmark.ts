/** URL aliases only; not a dosing or age-classification algorithm. */
export type IcuDoseAgeMode = "adult" | "paediatric" | "neonatal";
export function parseIcuDoseAge(value: string | null): IcuDoseAgeMode | undefined {
  switch (value?.trim().toLowerCase()) {
    case "adult": return "adult";
    case "child":
    case "paediatric":
    case "pediatric": return "paediatric";
    case "neonate":
    case "neonatal": return "neonatal";
    default: return undefined;
  }
}
