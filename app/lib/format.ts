// Serializable, server-safe formatters. Never pass functions across the
// server→client boundary — pass an enum string instead.

export type FmtSpec =
  | "raw"
  | "usd"
  | "usd0"
  | "usdShort"
  | "musd"
  | "kusd"
  | "integer"
  | "pct0"
  | "pct1"
  | "compactNum"
  | "weeks"
  | "days"
  | "hours";

const usdFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});
const usd0Fmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const intFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const compactFmt = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const usdShortFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const usd = (n: number) => usdFmt.format(n ?? 0);
export const usd0 = (n: number) => usd0Fmt.format(n ?? 0);
export const usdShort = (n: number) => usdShortFmt.format(n ?? 0);
export const musd = (n: number) => `$${(n ?? 0).toFixed(1)}M`;
export const kusd = (n: number) => `$${intFmt.format(Math.round(n ?? 0))}K`;
export const integer = (n: number) => intFmt.format(n ?? 0);
export const compact = (n: number) => compactFmt.format(n ?? 0);
export const pct = (n: number, digits = 0) => `${(n ?? 0).toFixed(digits)}%`;
export const signed = (n: number) => `${n > 0 ? "+" : ""}${(n ?? 0).toFixed(1)}`;
export const signedPct = (n: number, digits = 1) =>
  `${n > 0 ? "+" : ""}${(n ?? 0).toFixed(digits)}%`;

export function applyFmt(n: number, spec: FmtSpec): string {
  switch (spec) {
    case "usd":
      return usd(n);
    case "usd0":
      return usd0(n);
    case "usdShort":
      return usdShort(n);
    case "musd":
      return musd(n);
    case "kusd":
      return kusd(n);
    case "integer":
      return integer(n);
    case "pct0":
      return pct(n, 0);
    case "pct1":
      return pct(n, 1);
    case "compactNum":
      return compact(n);
    case "weeks":
      return `${(n ?? 0).toFixed(1)} wk`;
    case "days":
      return `${integer(n)} d`;
    case "hours":
      return `${integer(n)} h`;
    case "raw":
    default:
      return String(n);
  }
}

export function deltaSign(n: number): "up" | "down" | "flat" {
  if (n > 0.05) return "up";
  if (n < -0.05) return "down";
  return "flat";
}

// Status color helper
export function statusTone(status: string): "green" | "amber" | "red" | "blue" {
  const s = status.toLowerCase();
  if (s.includes("on track") || s.includes("done") || s.includes("closed") || s.includes("mitigated") || s.includes("connected"))
    return "green";
  if (s.includes("risk") || s.includes("scheduled") || s.includes("inprogress") || s.includes("in progress") || s.includes("pending") || s.includes("at risk"))
    return "amber";
  if (s.includes("critical") || s.includes("open") || s.includes("backlog")) return "red";
  return "blue";
}

export function critTone(crit: string): "green" | "amber" | "red" | "blue" {
  if (crit === "A") return "red";
  if (crit === "B") return "amber";
  if (crit === "C") return "blue";
  return "green";
}

export function healthTone(h: number): "green" | "amber" | "red" {
  if (h >= 80) return "green";
  if (h >= 60) return "amber";
  return "red";
}
