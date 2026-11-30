import React, { useId, useState } from "react";
import TeachingObjectView from "@/components/interactive/TeachingObjectView";

const layers = [
  [
    "Acoustic lens",
    "Focuses the beam in the elevational plane. This is the patient-facing surface.",
  ],
  [
    "Matching layer",
    "Reduces the acoustic impedance mismatch between the active element and tissue.",
  ],
  [
    "Piezoelectric array",
    "Converts electrical pulses into sound and returning echoes into electrical signals.",
  ],
  ["Backing", "Damps vibration and shortens the pulse after excitation."],
];

export default function ProbeOrientationLesson() {
  const id = useId();
  const [angle, setAngle] = useState(0);
  const [exploded, setExploded] = useState(false);
  const [layer, setLayer] = useState(0);
  const orientation = angle === 0 ? "transverse" : angle === 90 ? "longitudinal" : "oblique";
  const direction =
    angle === 0
      ? "the patient’s right"
      : angle === 90
        ? "the head"
        : "between the patient’s right and head";
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h3 className="text-base font-semibold">Linear probe and imaging plane</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Start across the patient with the marker on the patient’s right. Rotate the probe to see how
        the marked end and imaging plane move together.
      </p>
      <TeachingObjectView
        title="Linear probe orientation"
        notes={layers.map(([name, detail]) => name + ". " + detail)}
        kind="ultrasound"
        state={{ angle, exploded, layer }}
        summary={
          "Linear probe at " +
          angle +
          " degrees. The imaging plane is " +
          orientation +
          " and the marker points towards " +
          direction +
          ". Selected layer " +
          layers[layer][0] +
          "."
        }
      />
      <label htmlFor={id + "-rotation"} className="block text-sm font-medium">
        Probe rotation · {angle}°
        <input
          id={id + "-rotation"}
          type="range"
          className="block h-11 w-full accent-primary"
          min="0"
          max="90"
          step="15"
          value={angle}
          onChange={(e) => setAngle(Number(e.target.value))}
        />
      </label>
      <p className="mb-3 text-sm" aria-live="polite">
        The imaging plane is {orientation}. The marker points towards {direction}.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-pressed={exploded}
          className="min-h-11 rounded border border-border px-3 text-sm"
          onClick={() => setExploded(!exploded)}
        >
          {exploded ? "Close cutaway" : "Explode layers"}
        </button>
        <label htmlFor={id + "-layer"} className="text-sm font-medium">
          Probe layer
        </label>
        <select
          className="min-h-11 rounded border border-border bg-card px-2 text-sm"
          value={layer}
          id={id + "-layer"}
          onChange={(e) => {
            setLayer(Number(e.target.value));
            setExploded(true);
          }}
        >
          {layers.map(([name], i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-3 rounded bg-muted p-3 text-sm" aria-live="polite">
        <strong>{layers[layer][0]}. </strong>
        {layers[layer][1]}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        Layer thickness and separation are exaggerated for inspection. From the patient towards the
        cable, the order is lens, matching layer, array and backing.
      </p>
    </section>
  );
}
