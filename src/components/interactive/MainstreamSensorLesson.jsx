import React, { useId, useState } from "react";
const states = {
  assembled:
    "The clip sits over the airway adapter. Respiratory gas flows through the adapter along the circuit.",
  optical:
    "With the clip fitted, infrared light crosses the gas between two windows. The detector measures the transmitted light.",
  removed:
    "The lifted clip carries the emitter and detector. The clear airway adapter stays in the circuit. The optical path is interrupted.",
};

function SamplingDiagram({ mode, part }) {
  const removed = mode === "removed";
  const offset = removed ? -24 : 0;

  return (
    <svg
      viewBox="0 0 350 155"
      className="mx-auto block h-44 w-full"
      role="img"
      aria-label={states[mode]}
    >
      <g fill="none" stroke="#0891b2" strokeWidth="3">
        <rect x="143" y="68" width="64" height="52" rx="8" fill="#cffafe" />
        <circle cx="175" cy="94" r="18" fill="white" />
        <circle cx="175" cy="94" r="3" fill="#0891b2" />
      </g>
      <g transform={`translate(0 ${offset})`}>
        <path
          d="M138 109V55Q138 44 148 44H202Q212 44 212 55V109"
          fill="none"
          stroke="#475569"
          strokeWidth="12"
        />
        <rect
          x="137"
          y="85"
          width="9"
          height="17"
          fill="#f59e0b"
          stroke={part === "emitter" ? "#0f172a" : "none"}
          strokeWidth="3"
        />
        <rect
          x="204"
          y="85"
          width="9"
          height="17"
          fill="#7c3aed"
          stroke={part === "detector" ? "#0f172a" : "none"}
          strokeWidth="3"
        />
        <path d="M180 44L196 29H230" stroke="#475569" strokeWidth="3" fill="none" />
      </g>
      {mode === "optical" && (
        <path d="M146 94H204" stroke="#be185d" strokeWidth="4" strokeDasharray="4 3" />
      )}
      <text x="175" y="140" textAnchor="middle" fill="currentColor" fontSize="12">
        End-on view · gas travels through the central bore
      </text>
      <path d="M145 116L106 122H62" fill="none" stroke="#0891b2" strokeWidth="1.5" />
      <text x="31" y="119" fill="currentColor" fontSize="11">
        Adapter
      </text>
      <text x="235" y={33 + offset} fill="currentColor" fontSize="12">
        Sensor clip
      </text>
    </svg>
  );
}

export default function MainstreamSensorLesson() {
  const [mode, setMode] = useState("assembled");
  const [part, setPart] = useState(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [SensorScene, setScene] = useState(null);
  const [view, setView] = useState(0);
  const titleId = useId();

  const show3D = open && !failed;
  async function toggleModel() {
    if (show3D) {
      setOpen(false);
      return;
    }
    setFailed(false);
    setOpen(true);
    if (!SensorScene) {
      try {
        const module = await import("./MainstreamSensorScene");
        setScene(() => module.default);
      } catch {
        setFailed(true);
      }
    }
  }

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-lg border border-border bg-card p-4 shadow-elev-1"
    >
      <h3 id={titleId} className="text-sm font-semibold text-foreground">
        Inside a mainstream capnography sensor
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Locate the airway adapter, then reveal the path that the infrared light takes.
      </p>
      <div className="my-3 flex flex-wrap gap-2" role="group" aria-label="Sensor view">
        {Object.entries({
          assembled: "Assembled",
          optical: "Optical path",
          removed: "Lift sensor",
        }).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            onClick={() => {
              setMode(key);
              setPart(null);
            }}
            className={`min-h-11 rounded-md border px-3 text-sm ${mode === key ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {show3D && !SensorScene && (
        <p role="status" className="py-12 text-center text-sm">
          Loading 3D view…
        </p>
      )}
      {show3D && SensorScene && (
        <SensorScene
          mode={mode}
          view={view}
          part={part}
          onSelect={setPart}
          onError={() => setFailed(true)}
        />
      )}
      {!show3D && <SamplingDiagram mode={mode} part={part} />}
      <p aria-live="polite" className="mt-2 text-sm">
        {states[mode]}
      </p>
      {mode === "optical" && (
        <div className="mt-3 text-sm">
          <div role="group" aria-label="Optical components" className="flex flex-wrap gap-2">
            {[
              ["emitter", "Amber · infrared emitter"],
              ["detector", "Violet · detector"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={part === key}
                onClick={() => setPart(key)}
                className={`min-h-11 rounded-md border px-3 ${part === key ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mt-2">
            {part === "emitter" &&
              "The emitter sends infrared light through the two adapter windows and the intervening gas."}
            {part === "detector" &&
              "The detector receives the transmitted light. Carbon dioxide absorbs some of the infrared light along this path."}
          </p>
        </div>
      )}
      {failed && (
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          The 3D view is unavailable. The labelled diagram shows the same components.
        </p>
      )}
      <div className="my-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={toggleModel}
          className="min-h-11 rounded-md border border-border px-3 text-sm"
        >
          {show3D ? "Show diagram" : "Inspect in 3D"}
        </button>
        {show3D && (
          <button
            type="button"
            onClick={() => setView((value) => value + 1)}
            className="min-h-11 rounded-md border border-border px-3 text-sm"
          >
            Turn 90°
          </button>
        )}
      </div>
      <p className="border-t border-border pt-3 text-sm text-muted-foreground">
        With sidestream sampling, a narrow tube carries gas from the airway to a separate analyser.
        In the mainstream assembly shown here, the measurement takes place at the airway.
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        <a
          className="underline"
          href="https://www.documents.philips.com/assets/20210707/8464234d9c19450c9b86ad5e00d4b791.pdf"
        >
          Philips capnography technical guide
        </a>
      </p>
    </section>
  );
}
