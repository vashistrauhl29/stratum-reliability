import type { ReactNode } from "react";
import { applyFmt, FmtSpec } from "@/app/lib/format";

// All components here are server-safe (no useState / useEffect / event handlers).
// Charts and stateful pieces live in components/charts.tsx (client) and the sidebar/topbar.

// ────────────────────────────────────────────────────────────
// Eyebrow
// ────────────────────────────────────────────────────────────
export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="eyebrow">{children}</span>;
}

// ────────────────────────────────────────────────────────────
// Chip
// ────────────────────────────────────────────────────────────
type ChipTone = "default" | "green" | "amber" | "red" | "blue" | "ink";

export function Chip({
  children,
  tone = "default",
  dot = false,
  className = "",
}: {
  children: ReactNode;
  tone?: ChipTone;
  dot?: boolean;
  className?: string;
}) {
  const toneClass: Record<ChipTone, string> = {
    default: "",
    green: "chip-green",
    amber: "chip-amber",
    red: "chip-red",
    blue: "chip-blue",
    ink: "chip-ink",
  };
  return (
    <span className={`chip ${toneClass[tone]} ${className}`.trim()}>
      {dot ? <span className="chip-dot" /> : null}
      {children}
    </span>
  );
}

// ────────────────────────────────────────────────────────────
// Card
// ────────────────────────────────────────────────────────────
type CardTone = "paper" | "paper-2" | "ink" | "mist" | "sage" | "sage-deep";

export function Card({
  children,
  tone = "paper",
  className = "",
  padding = "p-6",
}: {
  children: ReactNode;
  tone?: CardTone;
  className?: string;
  padding?: string;
}) {
  const surface: Record<CardTone, string> = {
    paper: "surface-paper",
    "paper-2": "surface-paper-2",
    ink: "surface-ink",
    mist: "surface-mist",
    sage: "surface-sage",
    "sage-deep": "surface-sage-deep",
  };
  return (
    <div className={`card ${surface[tone]} ${padding} ${className}`.trim()}>{children}</div>
  );
}

// ────────────────────────────────────────────────────────────
// MetricTile
// ────────────────────────────────────────────────────────────
export function MetricTile({
  label,
  value,
  caption,
  delta,
  tone = "paper",
  big = false,
}: {
  label: string;
  value: string;
  caption?: string;
  delta?: { value: string; direction: "up" | "down" | "flat"; good?: "up" | "down" };
  tone?: "paper" | "ink" | "sage" | "mist";
  big?: boolean;
}) {
  const surface =
    tone === "ink"
      ? "surface-ink"
      : tone === "sage"
      ? "surface-sage"
      : tone === "mist"
      ? "surface-mist"
      : "surface-paper";
  const isDark = tone === "ink" || tone === "mist";
  let deltaColor = isDark ? "var(--ink-300)" : "var(--ink-600)";
  if (delta) {
    const goodDir = delta.good ?? "up";
    if (delta.direction === goodDir) deltaColor = isDark ? "var(--sage-300)" : "var(--sage-600)";
    else if (delta.direction !== "flat") deltaColor = isDark ? "#ef7e6e" : "var(--signal-red)";
  }
  return (
    <div className={`card ${surface} p-5 flex flex-col gap-2`}>
      <Eyebrow>{label}</Eyebrow>
      <div className={big ? "t-2" : "t-3"} style={{ fontWeight: 500 }}>
        {value}
      </div>
      <div className="flex items-center gap-3" style={{ flexWrap: "wrap" }}>
        {delta ? (
          <span className="mono-sm" style={{ color: deltaColor, fontWeight: 500 }}>
            {delta.direction === "up" ? "▲" : delta.direction === "down" ? "▼" : "■"} {delta.value}
          </span>
        ) : null}
        {caption ? <span className="body-sm" style={{ color: "inherit", opacity: 0.74 }}>{caption}</span> : null}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// SectionHeader
// ────────────────────────────────────────────────────────────
export function SectionHeader({
  eyebrow,
  title,
  sub,
  right,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-6 flex-wrap mb-6">
      <div className="flex flex-col gap-3 max-w-3xl">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <h1 className="t-1" style={{ color: "var(--ink-900)", marginTop: 0 }}>
          {title}
        </h1>
        {sub ? (
          <p className="body-lg" style={{ marginTop: 6 }}>
            {sub}
          </p>
        ) : null}
      </div>
      {right ? <div className="flex items-center gap-3">{right}</div> : null}
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// Subsection
// ────────────────────────────────────────────────────────────
export function Subsection({
  eyebrow,
  title,
  caption,
  right,
  children,
}: {
  eyebrow?: string;
  title: string;
  caption?: string;
  right?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-2 max-w-2xl">
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          <h2 className="t-3" style={{ color: "var(--ink-900)" }}>
            {title}
          </h2>
          {caption ? <p className="body-sm">{caption}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

// ────────────────────────────────────────────────────────────
// DataTable
// ────────────────────────────────────────────────────────────
export interface TableCol<T> {
  key: keyof T | string;
  label: string;
  align?: "left" | "right" | "center";
  width?: string;
  mono?: boolean;
  nowrap?: boolean;
  render?: (row: T) => ReactNode;
}

export function DataTable<T>({
  rows,
  cols,
  zebra = true,
  emptyText = "No rows.",
}: {
  rows: T[];
  cols: TableCol<T>[];
  zebra?: boolean;
  emptyText?: string;
}) {
  if (!rows || rows.length === 0) {
    return (
      <div className="card surface-paper p-6 body-sm" style={{ textAlign: "center" }}>
        {emptyText}
      </div>
    );
  }
  return (
    <div className="card surface-paper" style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--paper-2)" }}>
              {cols.map((c) => (
                <th
                  key={String(c.key)}
                  style={{
                    textAlign: c.align ?? "left",
                    padding: "12px 16px",
                    width: c.width,
                    fontWeight: 500,
                    color: "var(--ink-600)",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    fontSize: 11,
                    fontFamily: "var(--font-mono)",
                    borderBottom: "1px solid var(--ink-200)",
                  }}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={i}
                style={{
                  background: zebra && i % 2 === 1 ? "rgba(220, 226, 223, 0.22)" : "transparent",
                  borderBottom: "1px solid rgba(220, 226, 223, 0.7)",
                }}
              >
                {cols.map((c) => {
                  const val = c.render
                    ? c.render(row)
                    : ((row as unknown as Record<string, ReactNode>)[c.key as string] ?? "");
                  return (
                    <td
                      key={String(c.key)}
                      style={{
                        textAlign: c.align ?? "left",
                        padding: "12px 16px",
                        color: "var(--ink-800)",
                        fontFamily: c.mono ? "var(--font-mono)" : "var(--font-display)",
                        fontSize: c.mono ? 12 : 13,
                        whiteSpace: c.mono || c.nowrap ? "nowrap" : undefined,
                      }}
                    >
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// Bar  — inline progress / proportion
// ────────────────────────────────────────────────────────────
export function Bar({
  value,
  max = 100,
  tone = "sage",
  label,
  height = 6,
}: {
  value: number;
  max?: number;
  tone?: "sage" | "ink" | "red" | "amber" | "blue";
  label?: string;
  height?: number;
}) {
  const pctValue = Math.max(0, Math.min(100, (value / max) * 100));
  const toneColor: Record<string, string> = {
    sage: "var(--sage-400)",
    ink: "var(--ink-700)",
    red: "var(--signal-red)",
    amber: "var(--signal-amber)",
    blue: "var(--signal-blue)",
  };
  return (
    <div className="flex flex-col gap-1">
      {label ? <span className="mono-sm" style={{ color: "var(--ink-600)" }}>{label}</span> : null}
      <div
        style={{
          width: "100%",
          height,
          background: "var(--ink-100)",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pctValue}%`,
            background: toneColor[tone],
            transition: "width 240ms ease",
          }}
        />
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// KVList — label / value rows
// ────────────────────────────────────────────────────────────
export function KVList({
  items,
  dense = false,
}: {
  items: { k: string; v: ReactNode }[];
  dense?: boolean;
}) {
  return (
    <dl style={{ display: "flex", flexDirection: "column", gap: dense ? 6 : 12, margin: 0 }}>
      {items.map((it, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 12,
            paddingBottom: dense ? 0 : 6,
            borderBottom: dense ? "none" : "1px dashed var(--ink-200)",
          }}
        >
          <dt
            className="mono-sm"
            style={{
              color: "var(--ink-600)",
              flex: "0 0 auto",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            {it.k}
          </dt>
          <dd
            style={{
              margin: 0,
              fontSize: 14,
              color: "var(--ink-900)",
              textAlign: "right",
            }}
          >
            {it.v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// ────────────────────────────────────────────────────────────
// StatPill — tiny inline label + value (used in headers)
// ────────────────────────────────────────────────────────────
export function StatPill({ label, value, tone }: { label: string; value: string; tone?: ChipTone }) {
  return (
    <span
      className="inline-flex items-center gap-2"
      style={{ background: "var(--ink-100)", padding: "5px 11px", borderRadius: 999 }}
    >
      <span className="mono-sm" style={{ color: "var(--ink-500)" }}>
        {label}
      </span>
      <span className="mono-sm" style={{ color: "var(--ink-900)", fontWeight: 500 }}>
        {value}
      </span>
      {tone ? <Chip tone={tone}>{label}</Chip> : null}
    </span>
  );
}

// ────────────────────────────────────────────────────────────
// formatCell — convenience for tables
// ────────────────────────────────────────────────────────────
export function formatCell(value: number, spec: FmtSpec) {
  return applyFmt(value, spec);
}
