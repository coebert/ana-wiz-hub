import React, { useId, useState } from "react";
import TeachingObjectView from "@/components/interactive/TeachingObjectView";
import { pressureModel } from "@/components/interactive/teaching-physics";

export default function TransducerLevelLesson() {
  const id = useId();
  const [tilt, setTilt] = useState(0);
  const [height, setHeight] = useState(0);
  const [air, setAir] = useState(false);
  const [zeroed, setZeroed] = useState(true);
  const [side, setSide] = useState(true);
  const p = pressureModel(tilt, height, air, zeroed);
  const location = Math.abs(p.offsetCm) < 0.05 ? "level with" : p.offsetCm > 0 ? "above" : "below";
  const distance = location === "level with" ? "" : Math.abs(p.offsetCm).toFixed(1) + " cm ";
  const position = distance + location + " the selected right atrial reference";
  const button = "min-h-11 rounded border border-border px-3 text-sm text-foreground";
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h3 className="text-base font-semibold">Transducer height at the bedside</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        The patient's mean pressure at the right atrium stays at 80 mmHg. Tilt the bed or move the
        transducer to see what the monitor would display.
      </p>
      <TeachingObjectView
        title="Bedside transducer height"
        notes={[
          "Patient reference pressure 80 mmHg. Current reading " +
            p.displayed.toFixed(1) +
            " mmHg. Bed angle " +
            tilt +
            " degrees. Electronic offset " +
            (zeroed ? "0" : "+3") +
            " mmHg. Circuit " +
            (air ? "open to atmosphere." : "connected to the patient."),
          "At the selected right atrial reference, a 10 cm height difference produces about 7.5 mmHg of pressure error. Raising the stopcock reduces the displayed pressure. Lowering it increases the displayed pressure.",
          "Electronic zeroing uses atmospheric pressure. Levelling aligns the stopcock with the reference. Moving the transducer after zeroing still changes the height error.",
          "Source. Saugel et al. How to measure blood pressure using an arterial catheter. Critical Care. 2020.",
        ]}
        kind="pressure"
        state={{ tilt, sensorY: p.sensorY, sideView: side }}
        summary={
          "ICU bed and transducer stand. The stopcock is " +
          position +
          ". The solid guide marks the reference height."
        }
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium" htmlFor={id + "-tilt"}>
          Bed angle · {tilt}°
          <input
            id={id + "-tilt"}
            type="range"
            className="block h-11 w-full accent-primary"
            min="0"
            max="45"
            step="5"
            value={tilt}
            onChange={(e) => setTilt(Number(e.target.value))}
          />
        </label>
        <label className="text-sm font-medium" htmlFor={id + "-height"}>
          Stand position from starting height · {height.toFixed(1)} cm
          <input
            id={id + "-height"}
            type="range"
            className="block h-11 w-full accent-primary"
            min="-20"
            max="35"
            step=".1"
            value={height}
            onChange={(e) => setHeight(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          className={button}
          type="button"
          onClick={() => setHeight(Math.round((p.heartY - p.flatHeartY) * 1000) / 10)}
        >
          Level with reference
        </button>
        <button className={button} type="button" aria-pressed={air} onClick={() => setAir(!air)}>
          {air ? "Reconnect patient" : "Open to atmosphere"}
        </button>
        <button
          className={button + " disabled:opacity-45"}
          type="button"
          disabled={!air || zeroed}
          onClick={() => setZeroed(true)}
        >
          Zero transducer
        </button>
        <button
          className={button}
          type="button"
          onClick={() => {
            setZeroed(false);
            setAir(false);
          }}
        >
          Introduce +3 mmHg zero offset
        </button>
        <button
          className={button}
          type="button"
          aria-pressed={!side}
          onClick={() => setSide(!side)}
        >
          {side ? "Show oblique view" : "Show side view"}
        </button>
      </div>
      <div className="mt-3 rounded bg-muted p-3 text-sm" aria-live="polite" aria-atomic="true">
        <strong>Monitor {p.displayed.toFixed(1)} mmHg</strong>
        <p>
          Stopcock {position}.{" "}
          {air
            ? "Open to atmosphere. Hydrostatic error is excluded from this reading."
            : "Connected to the patient. Height error " +
              (p.hydrostaticError > 0 ? "+" : "") +
              (Math.abs(p.hydrostaticError) < 0.05 ? "0.0" : p.hydrostaticError.toFixed(1)) +
              " mmHg."}{" "}
          Electronic zero offset {zeroed ? "0" : "+3"} mmHg.
        </p>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        This exercise uses a fluid-filled system without a separate zero line. The reference is the
        right atrium throughout. An open atmospheric reading allows electronic zeroing. A change in
        height still requires levelling.{" "}
        <a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7183114/">
          Study reference
        </a>
      </p>
    </section>
  );
}
