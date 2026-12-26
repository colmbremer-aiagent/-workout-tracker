import React, { useEffect, useRef } from "react";
import { GROUP_COLORS } from "./lib/data.js";

export const color = (g) => GROUP_COLORS[g] || "#C8C8C8";
export const num = (n) => Math.round(n).toLocaleString("en-US");
export const uid = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);

export function describe(ex) {
  const w = parseFloat(ex.weight) || 0;
  const reps = String(ex.reps).includes("/") ? String(ex.reps).split("/").join(", ") + " reps" : ex.sets + " × " + ex.reps;
  return reps + (w ? " at " + w + " lb" + (ex.weightMode === "pair" ? " each" : "") : "");
}
export function describeCardio(c) {
  return [c.distance > 0 && c.distance + " mi", c.duration > 0 && c.duration + " min", c.pace && c.pace + " / mi", c.style, c.temp && c.temp + "°F"].filter(Boolean).join(", ") || "No details";
}

export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; if (d.open) d.close(); };
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="sheet-in">
        <header className="row"><h2>{title}</h2><button className="quiet" onClick={onClose}>Close</button></header>
        {children}
      </div>
    </dialog>
  );
}
export function Seg({ value, options, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => <button key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}
export function Field({ label, children, wide }) {
  return <label className={"field" + (wide ? " wide" : "")}><span>{label}</span>{children}</label>;
}
export function Num({ value, onChange, step, ...rest }) {
  const bump = (d) => onChange(String(Math.max(0, Math.round(((parseFloat(value) || 0) + d) * 100) / 100)));
  if (!step) return <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))} {...rest} />;
  return (
    <span className="stepper">
      <button type="button" aria-label="Less" onClick={() => bump(-step)}>−</button>
      <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d./]/g, ""))} {...rest} />
      <button type="button" aria-label="More" onClick={() => bump(step)}>+</button>
    </span>
  );
}

export function Chart({ points, tint = "var(--lime)", unit = "" }) {
  if (points.length < 2) return <p className="dim">Log it on two different days and a chart shows up here.</p>;
  const W = 340, H = 150, L = 34, R = 10, T = 12, B = 22;
  const ys = points.map((p) => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (lo === hi) { lo -= Math.max(1, lo * 0.1); hi += Math.max(1, hi * 0.1); }
  const pad = (hi - lo) * 0.12;
  lo = Math.max(0, lo - pad); hi += pad;
  const x = (i) => L + (i / (points.length - 1)) * (W - L - R);
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const line = points.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.y).toFixed(1)).join("");
  const last = points.length - 1;
  const f = (v) => (hi - lo < 5 ? v.toFixed(1) : num(v));
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`From ${f(ys[0])} to ${f(ys[last])} ${unit} over ${points.length} days`}>
      {[0.1, 0.5, 0.9].map((k) => { const v = lo + (hi - lo) * k; return <g key={k}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text x={L - 6} y={y(v) + 4} textAnchor="end">{f(v)}</text></g>; })}
      <path d={line} style={{ stroke: tint }} />
      {points.map((p, i) => (points.length < 25 || i === last) && <circle key={i} cx={x(i)} cy={y(p.y)} r={i === last ? 4.5 : 2.5} style={{ fill: tint }} />)}
      <text x={L} y={H - 4}>{points[0].label}</text>
      <text x={W - R} y={H - 4} textAnchor="end">{points[last].label}</text>
    </svg>
  );
}
