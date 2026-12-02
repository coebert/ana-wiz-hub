import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isNativeApp } from "@/lib/native-platform";
import { LUNG_SIM_PRO_APP_STORE_URL } from "@/lib/store-listings";

export function LungSimProCallout() {
  if (isNativeApp()) return null;

  return (
    <aside
      aria-label="Lung Sim Pro practice"
      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4"
    >
      <div className="max-w-lg space-y-1">
        <p className="font-semibold text-foreground">Practise with Lung Sim Pro</p>
        <p className="text-sm text-muted-foreground">
          Change a ventilator setting on a simulated patient and see how the pressure, flow and
          volume waveforms respond. For education only.
        </p>
      </div>
      <Button asChild variant="outline" className="min-h-11 max-w-full">
        <a
          href={LUNG_SIM_PRO_APP_STORE_URL}
          target="_blank"
          rel="noopener"
          referrerPolicy="strict-origin-when-cross-origin"
          aria-label="View Lung Sim Pro on the App Store (opens in a new tab)"
        >
          View on the App Store <ExternalLink aria-hidden="true" />
        </a>
      </Button>
    </aside>
  );
}
