import type { Metadata } from "next";
import { seed } from "@/app/lib/data";
import type {
  IntervalOptimizerRow,
  PdmAlert,
  RulPoint,
  Severity,
  WeibullParam,
} from "@/app/lib/types";
import { integer, pct } from "@/app/lib/format";
import {
  Bar,
  Card,
  Chip,
  DataTable,
  Eyebrow,
  KVList,
  MetricTile,
  SectionHeader,
  Subsection,
  type TableCol,
} from "@/app/components/ui";
import { HorizonRange, StackedBar } from "@/app/components/charts";

export const metadata: Metadata = {
  title: "APM · Predictive Engine — Stratum",
  description:
    "Weibull-fitted life distributions, ML anomaly detectors, and risk-cost-aware interval optimisation across the critical-asset fleet.",
};

type SeverityTone = "red" | "amber" | "blue";
function severityTone(sev: Severity): SeverityTone {
  if (sev === "Critical" || sev === "High") return "red";
  if (sev === "Medium") return "amber";
  return "blue";
}

type TrendTone = "green" | "amber" | "blue" | "red";
function trendTone(trend: RulPoint["trend"]): TrendTone {
  if (trend === "improving") return "green";
  if (trend === "declining") return "red";
  return "blue";
}

function truncate(s: string, n: number): string {
  return s.length <= n ? s : `${s.slice(0, n - 1)}…`;
}

export default function PredictivePage() {
  const p = seed.predictive;

  // KPI computations
  const totalCovered = p.modelCoverage.reduce((acc, r) => acc + r.covered, 0);
  const totalAssets = p.modelCoverage.reduce((acc, r) => acc + r.total, 0);
  const coverageRatio = totalAssets ? (totalCovered / totalAssets) * 100 : 0;
  const activeAlerts = p.alerts.filter((a) => a.severity !== "Low").length;
  const avgBeta =
    p.weibull.length > 0
      ? p.weibull.reduce((acc, w) => acc + w.beta, 0) / p.weibull.length
      : 0;
  const optimisableAssets = p.intervalOptimizer.filter((r) => r.delta_days !== 0).length;

  // PdM coverage transform
  const coverageStack = p.modelCoverage.map((r) => ({
    unit: r.unit,
    covered: r.covered,
    gap: Math.max(0, r.total - r.covered),
  }));

  // Weibull cols (sort by reliabilityAt8760 asc)
  const weibullRows = [...p.weibull].sort(
    (a, b) => a.reliabilityAt8760 - b.reliabilityAt8760,
  );
  const weibullCols: TableCol<WeibullParam>[] = [
    { key: "tag", label: "Tag", mono: true, width: "90px" },
    { key: "asset", label: "Asset" },
    {
      key: "unit",
      label: "Unit",
      width: "110px",
      render: (r) => <Chip tone="blue">{r.unit}</Chip>,
    },
    {
      key: "beta",
      label: "β",
      align: "right",
      mono: true,
      width: "80px",
      render: (r) => r.beta.toFixed(2),
    },
    {
      key: "eta_hrs",
      label: "η (hrs)",
      align: "right",
      width: "110px",
      render: (r) => integer(r.eta_hrs),
    },
    {
      key: "mttf_hrs",
      label: "MTTF (hrs)",
      align: "right",
      width: "120px",
      render: (r) => integer(r.mttf_hrs),
    },
    {
      key: "reliabilityAt8760",
      label: "R(8760h)",
      align: "right",
      width: "120px",
      render: (r) => `${r.reliabilityAt8760.toFixed(1)}%`,
    },
  ];

  // Horizon range transform
  const horizonData = p.rul.map((r) => ({
    name: `${r.tag} ${truncate(r.asset, 18)}`,
    p10: r.p10_days,
    p50: r.p50_days,
    p90: r.p90_days,
    current: r.current_days,
  }));

  // RUL table cols
  const rulCols: TableCol<RulPoint>[] = [
    { key: "tag", label: "Tag", mono: true, width: "90px" },
    { key: "asset", label: "Asset" },
    {
      key: "p10_days",
      label: "p10 (d)",
      align: "right",
      mono: true,
      width: "90px",
      render: (r) => `${r.p10_days}d`,
    },
    {
      key: "p50_days",
      label: "p50",
      align: "right",
      mono: true,
      width: "80px",
      render: (r) => `${r.p50_days}d`,
    },
    {
      key: "p90_days",
      label: "p90",
      align: "right",
      mono: true,
      width: "80px",
      render: (r) => `${r.p90_days}d`,
    },
    {
      key: "current_days",
      label: "Current",
      align: "right",
      mono: true,
      width: "100px",
      render: (r) => `${r.current_days}d`,
    },
    {
      key: "trend",
      label: "Trend",
      width: "130px",
      render: (r) => <Chip tone={trendTone(r.trend)}>{r.trend.toUpperCase()}</Chip>,
    },
  ];

  // Interval optimizer
  const maxSavings = Math.max(1, ...p.intervalOptimizer.map((r) => r.savings_kusd_per_yr));
  const intervalCols: TableCol<IntervalOptimizerRow>[] = [
    { key: "tag", label: "Tag", mono: true, width: "90px" },
    { key: "asset", label: "Asset" },
    {
      key: "current_days",
      label: "Current",
      mono: true,
      width: "90px",
      render: (r) => `${r.current_days}d`,
    },
    {
      key: "optimal_days",
      label: "Optimal",
      mono: true,
      width: "90px",
      render: (r) => `${r.optimal_days}d`,
    },
    {
      key: "delta_days",
      label: "Δ days",
      align: "right",
      width: "100px",
      render: (r) => (
        <span
          className="mono-sm"
          style={{
            color: r.delta_days < 0 ? "var(--sage-600)" : "var(--ink-700)",
            fontWeight: 500,
          }}
        >
          {r.delta_days > 0 ? "+" : ""}
          {r.delta_days}d
        </span>
      ),
    },
    {
      key: "savings_kusd_per_yr",
      label: "Savings $K/yr",
      align: "right",
      width: "180px",
      render: (r) => (
        <div className="flex flex-col gap-1" style={{ alignItems: "flex-end" }}>
          <span className="mono-sm" style={{ color: "var(--ink-900)", fontWeight: 500 }}>
            ${integer(r.savings_kusd_per_yr)}
          </span>
          <div style={{ width: 100 }}>
            <Bar value={r.savings_kusd_per_yr} max={maxSavings} tone="sage" height={4} />
          </div>
        </div>
      ),
    },
    {
      key: "riskBefore_pct",
      label: "Risk before %",
      align: "right",
      width: "150px",
      render: (r) => (
        <div className="flex flex-col gap-1" style={{ alignItems: "flex-end" }}>
          <span className="mono-sm" style={{ color: "var(--ink-900)" }}>
            {r.riskBefore_pct.toFixed(1)}%
          </span>
          <div style={{ width: 80 }}>
            <Bar value={r.riskBefore_pct} max={20} tone="red" height={4} />
          </div>
        </div>
      ),
    },
    {
      key: "riskAfter_pct",
      label: "Risk after %",
      align: "right",
      width: "150px",
      render: (r) => (
        <div className="flex flex-col gap-1" style={{ alignItems: "flex-end" }}>
          <span className="mono-sm" style={{ color: "var(--ink-900)" }}>
            {r.riskAfter_pct.toFixed(1)}%
          </span>
          <div style={{ width: 80 }}>
            <Bar value={r.riskAfter_pct} max={20} tone="sage" height={4} />
          </div>
        </div>
      ),
    },
  ];

  // PdM alert queue cols
  const alertCols: TableCol<PdmAlert>[] = [
    { key: "ts", label: "When", mono: true, width: "120px" },
    { key: "tag", label: "Tag", mono: true, width: "90px" },
    { key: "asset", label: "Asset" },
    {
      key: "severity",
      label: "Severity",
      width: "120px",
      render: (a) => (
        <Chip tone={severityTone(a.severity)} dot>
          {a.severity.toUpperCase()}
        </Chip>
      ),
    },
    {
      key: "detector",
      label: "Detector",
      width: "160px",
      render: (a) => <Chip tone="blue">{a.detector}</Chip>,
    },
    { key: "description", label: "Description" },
    {
      key: "recommended",
      label: "Recommended",
      render: (a) => truncate(a.recommended, 60),
    },
  ];

  return (
    <div className="flex flex-col gap-12">
      <SectionHeader
        eyebrow="STRATUM · APM · PREDICTIVE ENGINE"
        title="Catch the failure 42 days before the failure."
        sub="Weibull-fitted life distributions, ML-anomaly detectors and risk-cost-aware interval optimisation across the critical-asset fleet."
      />

      {/* KPI strip */}
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        <MetricTile
          label="ASSETS UNDER PDM COVERAGE"
          value={`${totalCovered} / ${totalAssets}`}
          caption={`${pct(coverageRatio, 0)} of critical fleet`}
          tone="paper"
          big
        />
        <MetricTile
          label="ACTIVE ALERTS"
          value={`${activeAlerts}`}
          caption="Excludes Low severity"
          tone="ink"
          big
        />
        <MetricTile
          label="AVG WEIBULL β"
          value={avgBeta.toFixed(2)}
          caption="Shape parameter · fleet average"
          tone="paper"
          big
        />
        <MetricTile
          label="OPTIMISABLE ASSETS"
          value={`${optimisableAssets}`}
          caption="Interval shift recommended"
          tone="paper"
          big
        />
      </div>

      {/* PdM coverage */}
      <Subsection
        eyebrow="MODEL FOOTPRINT"
        title="PdM coverage by unit"
        caption="Critical assets with a live anomaly model versus the gap to be onboarded."
      >
        <div className="grid gap-5" style={{ gridTemplateColumns: "2fr 1fr" }}>
          <Card tone="paper">
            <div className="flex flex-col gap-3">
              <Eyebrow>COVERED VS GAP · UNIT</Eyebrow>
              <StackedBar
                data={coverageStack}
                keys={["covered", "gap"]}
                colorMap={{ covered: "#3e7541", gap: "#dce2df" }}
                format="integer"
                xKey="unit"
              />
            </div>
          </Card>
          <Card tone="paper">
            <div className="flex flex-col gap-3">
              <Eyebrow>FLEET ROLL-UP</Eyebrow>
              <KVList
                items={[
                  { k: "Covered assets", v: `${totalCovered}` },
                  { k: "Total critical", v: `${totalAssets}` },
                  { k: "Coverage", v: pct(coverageRatio, 1) },
                  { k: "Units in scope", v: `${p.modelCoverage.length}` },
                ]}
              />
            </div>
          </Card>
        </div>
      </Subsection>

      {/* Weibull */}
      <Subsection
        eyebrow="RELIABILITY PARAMETRICS"
        title="Weibull life parameters (critical assets)"
        caption="β shape (>1 = wear-out), η scale (hrs), MTTF and 1-year reliability. Sorted by lowest R(8760h)."
      >
        <DataTable rows={weibullRows} cols={weibullCols} />
      </Subsection>

      {/* RUL Horizon */}
      <Subsection
        eyebrow="LIFE FORECASTING"
        title="Remaining Useful Life — p10 · p50 · p90 horizon"
        caption="Posterior intervals from a Bayesian Weibull-degradation ensemble; bars span p10 → p90."
      >
        <div className="flex flex-col gap-5">
          <Card tone="paper">
            <div className="flex flex-col gap-3">
              <Eyebrow>RUL HORIZON · DAYS</Eyebrow>
              <HorizonRange data={horizonData} height={Math.max(280, horizonData.length * 22)} />
            </div>
          </Card>
          <DataTable rows={p.rul} cols={rulCols} />
        </div>
      </Subsection>

      {/* Interval optimisation */}
      <Subsection
        eyebrow="INTERVAL OPTIMISATION"
        title="Maintenance interval optimisation"
        caption="Cost-risk solver: shift PM intervals to minimise (failure-risk × consequence) + (maintenance cost)."
      >
        <DataTable rows={p.intervalOptimizer} cols={intervalCols} />
      </Subsection>

      {/* Alerts */}
      <Subsection
        eyebrow="LIVE ANOMALY QUEUE"
        title="PdM alert queue (latest)"
        caption="ML detector emissions — process anomaly, vibration anomaly, thermal drift. Routed to SAP PM as condition-based notifications."
      >
        <DataTable rows={p.alerts} cols={alertCols} />
      </Subsection>
    </div>
  );
}
