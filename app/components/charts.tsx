"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  AreaChart,
  Area,
  PieChart,
  Pie,
} from "recharts";

import { applyFmt, FmtSpec } from "@/app/lib/format";

// ──────────────────────────────────────────────────────────────────────────
// Palette — single source of truth for chart colors
// ──────────────────────────────────────────────────────────────────────────
export const CHART_COLORS = [
  "#3e7541", // sage-500
  "#2c403c", // mist-deep
  "#5e9460", // sage-400
  "#8db28a", // sage-300
  "#4f7db0", // signal-blue
  "#e9a23b", // signal-amber
  "#d44a38", // signal-red
  "#c8bedb", // lilac
  "#c9b8a6", // clay
  "#475450", // ink-600
  "#b8cdb7", // sage-200
  "#a6bdb6", // mist-300
];

const AXIS = "#5e6b67"; // ink-500
const GRID = "rgba(14,19,17,0.06)";
const TOOLTIP_BG = "#0e1311";
const TOOLTIP_FG = "#f6f6f2";

type AnyTooltipProps = {
  active?: boolean;
  label?: string | number;
  payload?: Array<{ name?: string; value?: number; color?: string; payload?: Record<string, unknown> }>;
};

const tooltipStyle = {
  background: TOOLTIP_BG,
  color: TOOLTIP_FG,
  border: "1px solid rgba(246,246,242,0.12)",
  borderRadius: 8,
  fontFamily: "var(--font-mono)",
  fontSize: 11,
  letterSpacing: "0.04em",
  padding: 10,
};
const tooltipLabel = { color: TOOLTIP_FG, fontWeight: 600 };
const tooltipItem = { color: TOOLTIP_FG };

function fmt(v: unknown, spec: FmtSpec): string {
  if (typeof v !== "number") return String(v ?? "");
  return applyFmt(v, spec);
}

// ──────────────────────────────────────────────────────────────────────────
// HBarChart  — horizontal bars (rank-style)
// ──────────────────────────────────────────────────────────────────────────
export interface HBarItem {
  name: string;
  value: number;
  color?: string;
}

export function HBarChart({
  data,
  height = 300,
  format = "integer",
  barColor,
}: {
  data: HBarItem[];
  height?: number;
  format?: FmtSpec;
  barColor?: string;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 8 }}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis
            type="number"
            stroke={AXIS}
            tickLine={false}
            axisLine={false}
            fontSize={11}
            tickFormatter={(v) => applyFmt(Number(v), format)}
          />
          <YAxis
            type="category"
            dataKey="name"
            stroke={AXIS}
            tickLine={false}
            axisLine={false}
            width={170}
            fontSize={11}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelStyle={tooltipLabel}
            itemStyle={tooltipItem}
            formatter={(v) => fmt(v, format)}
          />
          <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.color ?? barColor ?? CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// VBarChart  — vertical bars
// ──────────────────────────────────────────────────────────────────────────
export function VBarChart({
  data,
  height = 280,
  format = "integer",
  dataKey = "value",
  xKey = "name",
  barColor,
}: {
  data: Array<Record<string, number | string>>;
  height?: number;
  format?: FmtSpec;
  dataKey?: string;
  xKey?: string;
  barColor?: string;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey={xKey} stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} />
          <YAxis
            stroke={AXIS}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => applyFmt(Number(v), format)}
          />
          <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabel} itemStyle={tooltipItem} formatter={(v) => fmt(v, format)} />
          <Bar dataKey={dataKey} radius={[6, 6, 0, 0]} maxBarSize={32} fill={barColor ?? CHART_COLORS[0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={barColor ?? CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// StackedBar
// ──────────────────────────────────────────────────────────────────────────
export interface StackedBarConfig {
  data: Array<Record<string, string | number>>;
  keys: string[];
  height?: number;
  xKey?: string;
  format?: FmtSpec;
  colorMap?: Record<string, string>;
  vertical?: boolean;
}

export function StackedBar({
  data,
  keys,
  height = 300,
  xKey = "name",
  format = "integer",
  colorMap,
  vertical = false,
}: StackedBarConfig) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} layout={vertical ? "vertical" : "horizontal"} margin={{ top: 8, right: 24, bottom: 4, left: 8 }}>
          <CartesianGrid stroke={GRID} vertical={!vertical} horizontal={vertical} />
          {vertical ? (
            <>
              <XAxis type="number" stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => applyFmt(Number(v), format)} />
              <YAxis type="category" dataKey={xKey} stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} width={140} />
            </>
          ) : (
            <>
              <XAxis dataKey={xKey} stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => applyFmt(Number(v), format)} />
            </>
          )}
          <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabel} itemStyle={tooltipItem} formatter={(v) => fmt(v, format)} />
          <Legend wrapperStyle={{ fontFamily: "var(--font-mono)", fontSize: 11, color: AXIS }} iconType="square" />
          {keys.map((k, i) => (
            <Bar
              key={k}
              dataKey={k}
              stackId="s"
              fill={colorMap?.[k] ?? CHART_COLORS[i % CHART_COLORS.length]}
              radius={i === keys.length - 1 ? [4, 4, 0, 0] : 0}
              maxBarSize={32}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// LineSeries — multi-series line chart with optional reference line
// ──────────────────────────────────────────────────────────────────────────
export interface LineSeriesProps {
  data: Array<Record<string, number | string>>;
  series: { key: string; label?: string; color?: string }[];
  height?: number;
  xKey?: string;
  format?: FmtSpec;
  referenceY?: { y: number; label: string; color?: string };
}

export function LineSeries({
  data,
  series,
  height = 300,
  xKey = "t",
  format = "integer",
  referenceY,
}: LineSeriesProps) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={xKey} stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} />
          <YAxis stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => applyFmt(Number(v), format)} />
          <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabel} itemStyle={tooltipItem} formatter={(v) => fmt(v, format)} />
          {series.length > 1 ? (
            <Legend wrapperStyle={{ fontFamily: "var(--font-mono)", fontSize: 11, color: AXIS }} iconType="plainline" />
          ) : null}
          {referenceY ? (
            <ReferenceLine
              y={referenceY.y}
              stroke={referenceY.color ?? "var(--signal-red)"}
              strokeDasharray="4 4"
              label={{ value: referenceY.label, position: "right", fill: AXIS, fontSize: 11, fontFamily: "var(--font-mono)" }}
            />
          ) : null}
          {series.map((s, i) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label ?? s.key}
              stroke={s.color ?? CHART_COLORS[i % CHART_COLORS.length]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// AreaSeries
// ──────────────────────────────────────────────────────────────────────────
export function AreaSeries({
  data,
  series,
  height = 280,
  xKey = "t",
  format = "integer",
}: LineSeriesProps) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
          <defs>
            {series.map((s, i) => {
              const c = s.color ?? CHART_COLORS[i % CHART_COLORS.length];
              return (
                <linearGradient key={s.key} id={`grad-${s.key}-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={c} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={c} stopOpacity={0.02} />
                </linearGradient>
              );
            })}
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={xKey} stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} />
          <YAxis stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => applyFmt(Number(v), format)} />
          <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabel} itemStyle={tooltipItem} formatter={(v) => fmt(v, format)} />
          {series.map((s, i) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label ?? s.key}
              stroke={s.color ?? CHART_COLORS[i % CHART_COLORS.length]}
              fill={`url(#grad-${s.key}-${i})`}
              strokeWidth={2}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// Sparkline — tiny inline trend
// ──────────────────────────────────────────────────────────────────────────
export function Sparkline({
  data,
  height = 56,
  color = CHART_COLORS[0],
  dataKey = "y",
}: {
  data: Array<{ x?: string | number; y: number }>;
  height?: number;
  color?: string;
  dataKey?: string;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={`sp-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={color} stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey={dataKey} stroke={color} fill={`url(#sp-${color})`} strokeWidth={1.7} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// Donut
// ──────────────────────────────────────────────────────────────────────────
export interface DonutDatum {
  name: string;
  value: number;
  color?: string;
}

export function Donut({
  data,
  size = 240,
  format = "integer",
  innerRadius = 60,
}: {
  data: DonutDatum[];
  size?: number;
  format?: FmtSpec;
  innerRadius?: number;
}) {
  return (
    <div style={{ width: "100%", height: size }}>
      <ResponsiveContainer>
        <PieChart margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="34%"
            innerRadius={innerRadius}
            outerRadius={Math.floor(size / 2 - 18)}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((d, i) => (
              <Cell key={i} fill={d.color ?? CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabel} itemStyle={tooltipItem} formatter={(v) => fmt(v, format)} />
          <Legend
            layout="vertical"
            verticalAlign="middle"
            align="right"
            iconType="square"
            wrapperStyle={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              color: AXIS,
              paddingLeft: 12,
              lineHeight: 1.6,
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// GaugeArc — radial health indicator 0-100
// ──────────────────────────────────────────────────────────────────────────
export function GaugeArc({
  value,
  size = 220,
  label,
  color = "var(--sage-500)",
}: {
  value: number;
  size?: number;
  label?: string;
  color?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const data = [{ name: "v", value: v, fill: color }];
  return (
    <div style={{ position: "relative", width: "100%", height: size }}>
      <ResponsiveContainer>
        <RadialBarChart
          innerRadius="70%"
          outerRadius="100%"
          data={data}
          startAngle={210}
          endAngle={-30}
          barSize={18}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar background={{ fill: "var(--ink-100)" }} dataKey="value" cornerRadius={10} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <span style={{ fontSize: 36, fontWeight: 500, color: "var(--ink-900)" }}>{v.toFixed(0)}</span>
        {label ? <span className="mono-sm" style={{ color: "var(--ink-600)" }}>{label}</span> : null}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// FFTChart — vibration spectrum (specialized bar chart)
// ──────────────────────────────────────────────────────────────────────────
export function FFTChart({
  data,
  height = 240,
  highlight,
}: {
  data: { label: string; amplitude: number }[];
  height?: number;
  highlight?: string;
}) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} />
          <YAxis
            stroke={AXIS}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => Number(v).toFixed(2)}
            domain={[0, "dataMax"]}
          />
          <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabel} itemStyle={tooltipItem} />
          <Bar dataKey="amplitude" radius={[6, 6, 0, 0]} maxBarSize={28}>
            {data.map((d, i) => {
              const isHi = highlight && d.label === highlight;
              return <Cell key={i} fill={isHi ? "var(--signal-red)" : CHART_COLORS[i % CHART_COLORS.length]} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// HorizonRange — p10-p50-p90 RUL forecasting bar
// ──────────────────────────────────────────────────────────────────────────
type RangeRowDatum = Record<string, string | number> & {
  name: string;
  p10: number;
  p50: number;
  p90: number;
  current: number;
};
export function HorizonRange({
  data,
  height = 320,
}: {
  data: RangeRowDatum[];
  height?: number;
}) {
  // Compose: p10 (offset), span (p90-p10), then a dot for p50
  const composed = data.map((d) => ({
    ...d,
    leading: d.p10,
    span: d.p90 - d.p10,
    medianMarker: d.p50 - d.p10, // for offset
  }));
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={composed} layout="vertical" margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis
            type="number"
            stroke={AXIS}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}d`}
          />
          <YAxis type="category" dataKey="name" stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} width={160} />
          <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabel} itemStyle={tooltipItem} formatter={(v, name) => `${name}: ${v}d`} />
          <Bar dataKey="leading" stackId="r" fill="transparent" />
          <Bar dataKey="span" stackId="r" fill="var(--sage-200)" radius={[6, 6, 6, 6]} maxBarSize={16} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
