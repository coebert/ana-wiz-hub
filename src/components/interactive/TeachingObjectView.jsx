import React, { useEffect, useRef, useState } from "react";

function saveStudyCard(title, summary, notes, svg) {
  const page = document.implementation.createHTMLDocument(title);
  page.documentElement.lang = "en";
  const viewport = page.createElement("meta");
  viewport.name = "viewport";
  viewport.content = "width=device-width,initial-scale=1";
  const charset = page.createElement("meta");
  charset.setAttribute("charset", "utf-8");
  page.head.prepend(charset, viewport);
  const style = page.createElement("style");
  style.textContent =
    "body{font:1rem/1.55 system-ui,sans-serif;max-width:44rem;margin:2rem auto;padding:0 1rem;color:#17323d}svg{max-width:100%;height:auto}";
  page.head.append(style);
  const heading = page.createElement("h1");
  heading.textContent = title;
  page.body.append(heading);
  if (svg) {
    const figure = page.importNode(svg, true);
    figure.removeAttribute("aria-hidden");
    figure.setAttribute("role", "img");
    figure.setAttribute("aria-label", summary);
    page.body.append(figure);
  }
  for (const value of [summary, ...notes]) {
    const paragraph = page.createElement("p");
    paragraph.textContent = value;
    page.body.append(paragraph);
  }
  const html = "<!doctype html>" + page.documentElement.outerHTML;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "AnaesthesiaCore-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".html";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export default function TeachingObjectView({ kind, state, summary, title, notes }) {
  const target = useRef(null);
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState(false);
  useEffect(() => {
    if (!open) return;
    let current = true;
    import("@/components/interactive/teaching-scene")
      .then(({ drawTeachingScene }) => {
        if (current && target.current) drawTeachingScene(target.current, kind, state);
      })
      .catch(() => {
        if (current) setFailure(true);
      });
    return () => {
      current = false;
    };
  }, [open, kind, state]);
  return (
    <div className="my-3">
      <button
        type="button"
        aria-expanded={open}
        className="min-h-11 rounded border border-border px-3 text-sm font-medium text-primary"
        onClick={() => {
          setFailure(false);
          setOpen(!open);
        }}
      >
        {open ? "Hide 3D view" : "Inspect in 3D"}
      </button>
      <button
        type="button"
        className="ml-2 min-h-11 rounded border border-border px-3 text-sm text-primary"
        onClick={() => saveStudyCard(title, summary, notes, target.current?.querySelector("svg"))}
      >
        Save offline study card
      </button>
      {open && (
        <div className="mt-2 rounded border border-border bg-white">
          {failure ? (
            <p className="p-3 text-sm text-slate-700" role="status">
              The 3D view could not load. The controls and description are still available.
            </p>
          ) : (
            <div ref={target} className="mx-auto w-full max-w-xl" role="img" aria-label={summary} />
          )}
        </div>
      )}
    </div>
  );
}
