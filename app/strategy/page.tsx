import { seed } from "@/app/lib/data";
import {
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
import {
  Donut,
  LineSeries,
  StackedBar,
  VBarChart,
} from "@/app/components/charts";
import { critTone, integer, kusd, pct, statusTone } from "@/app/lib/format";
import type {
  StrategyDistribution,
  StrategyMatrixRow,
  StrategyType,
  WorkOrder,
} from "@/app/lib/types";

// Truncate a string at n characters with an ellipsis tail.
function trunc(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

// Strategy chips get a consistent tone per StrategyType.
function strategyTone(t: StrategyType): "green" | "amber" | "red" | "blue" | "default" {
  switch (t) {
    case "PdM":
      return "green";
    case "CBM":
      return "blue";
    case "PM":
      return "amber";
    case "RTF":
      return "red";
    case "Inspect":
      return "default";
  }
}

// Work-order type chips.
function woTypeTone(t: WorkOrder["type"]): "green" | "amber" | "red" | "blue" {
  switch (t) {
    case "PdM":
      return "green";
    case "PM":
      return "blue";
    case "CM":
      return "red";
    case "Insp":
      return "amber";
  }
}

export default function Page() {
  const { strategy } = seed;
  const { matrix, workOrders, backlog, distribution, connectors, costBreakdown } = strategy;

  // ── KPI strip --------------------------------------------------------------
  const totalWorkOrders = workOrders.length;
  const distributionTotal = distribution.reduce(
    (acc: number, d: StrategyDistribution) => acc + d.count,
    0,
  );
  const pdmEntry = distribution.find((d) => d.type === "PdM");
  const pdmShare = pdmEntry && distributionTotal > 0 ? (pdmEntry.count / distributionTotal) * 100 : 0;
  const meanAttainment =
    backlog.length > 0
      ? backlog.reduce((acc, b) => acc + b.ratio, 0) / backlog.length
      : 0;
  const scheduleAttainmentPct = meanAttainment * 100;
  const latestBacklogWeeks = backlog.length > 0 ? backlog[backlog.length - 1].backlog_weeks : 0;

  // ── Strategy mix donut & KV ------------------------------------------------
  const donutData = distribution.map((d) => ({ name: d.type, value: d.count }));
  const byType = (t: StrategyType) =>
    distribution.find((d) => d.type === t)?.count ?? 0;
  const mixItems = [
    { k: "Total assets", v: integer(distributionTotal) },
    { k: "PdM", v: integer(byType("PdM")) },
    { k: "CBM", v: integer(byType("CBM")) },
    { k: "PM", v: integer(byType("PM")) },
    { k: "Inspect", v: integer(byType("Inspect")) },
    { k: "RTF", v: integer(byType("RTF")) },
  ];

  // ── Strategy matrix table --------------------------------------------------
  const matrixCols: TableCol<StrategyMatrixRow>[] = [
    {
      key: "tag",
      label: "Tag",
      mono: true,
      width: "92px",
      render: (r) => (
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-900)", fontWeight: 600 }}>
          {r.tag}
        </span>
      ),
    },
    { key: "asset", label: "Asset" },
    {
      key: "unit",
      label: "Unit",
      width: "92px",
      render: (r) => <Chip tone="ink">{r.unit}</Chip>,
    },
    {
      key: "criticality",
      label: "Crit",
      width: "60px",
      render: (r) => <Chip tone={critTone(r.criticality)}>{r.criticality}</Chip>,
    },
    {
      key: "current",
      label: "Current",
      width: "100px",
      render: (r) => <Chip tone={strategyTone(r.current)}>{r.current}</Chip>,
    },
    {
      key: "arrow",
      label: "→",
      width: "32px",
      align: "center",
      render: () => (
        <span className="mono-sm" style={{ color: "var(--ink-500)" }}>
          →
        </span>
      ),
    },
    {
      key: "recommended",
      label: "Recommended",
      width: "120px",
      render: (r) => <Chip tone="green">{r.recommended}</Chip>,
    },
    {
      key: "rationale",
      label: "Rationale",
      render: (r) => (
        <span className="body-sm" style={{ color: "var(--ink-700)" }}>
          {trunc(r.rationale, 80)}
        </span>
      ),
    },
    {
      key: "delta_cost_kusd",
      label: "Δ Cost $K",
      align: "right",
      width: "104px",
      render: (r) => {
        const negative = r.delta_cost_kusd < 0;
        const color = negative ? "var(--sage-600)" : "var(--ink-800)";
        const sign = r.delta_cost_kusd > 0 ? "+" : "";
        return (
          <span style={{ fontFamily: "var(--font-mono)", color, fontWeight: 600 }}>
            {`${sign}${kusd(r.delta_cost_kusd)}`}
          </span>
        );
      },
    },
    {
      key: "delta_risk_pct",
      label: "Δ Risk %",
      align: "right",
      width: "92px",
      render: (r) => (
        <span style={{ color: "var(--sage-600)", fontFamily: "var(--font-mono)", fontWeight: 600 }}>
          {r.delta_risk_pct.toFixed(1)}%
        </span>
      ),
    },
  ];

  // ── Work order ledger -----------------------------------------------------
  const woRows = workOrders.slice(0, 20);
  const woCols: TableCol<WorkOrder>[] = [
    {
      key: "id",
      label: "ID",
      mono: true,
      width: "84px",
      render: (r) => (
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-900)", fontWeight: 600 }}>
          {r.id}
        </span>
      ),
    },
    { key: "asset", label: "Asset", mono: true, width: "84px" },
    {
      key: "unit",
      label: "Unit",
      width: "88px",
      render: (r) => <Chip tone="ink">{r.unit}</Chip>,
    },
    {
      key: "type",
      label: "Type",
      width: "78px",
      render: (r) => <Chip tone={woTypeTone(r.type)}>{r.type}</Chip>,
    },
    {
      key: "description",
      label: "Description",
      render: (r) => (
        <span className="body-sm" style={{ color: "var(--ink-700)" }}>
          {trunc(r.description, 60)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      width: "108px",
      render: (r) => <Chip tone={statusTone(r.status)}>{r.status}</Chip>,
    },
    {
      key: "planned",
      label: "Planned",
      mono: true,
      width: "104px",
      render: (r) => (
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-700)" }}>{r.planned}</span>
      ),
    },
    {
      key: "hrs",
      label: "Hrs Plan/Act",
      align: "right",
      width: "104px",
      render: (r) => (
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-700)" }}>
          {`${r.planned_hrs.toFixed(1)}/${r.actual_hrs ? r.actual_hrs.toFixed(1) : "—"}`}
        </span>
      ),
    },
    {
      key: "system",
      label: "System",
      width: "128px",
      render: (r) => <Chip tone="default">{r.system}</Chip>,
    },
  ];

  return (
    <div className="flex flex-col gap-14">
      {/* ─── HERO ─── */}
      <SectionHeader
        eyebrow="STRATUM · MAINTENANCE STRATEGY"
        title="From calendar-PM to condition-based — by design, not by accident."
        sub="RCM-driven decisions per asset, executed through SAP PM and IBM Maximo, fed by AVEVA APM signals and the Stratum predictive engine."
      />

      {/* ─── KPI STRIP ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <MetricTile
          label="Total Work Orders"
          value={integer(totalWorkOrders)}
          caption="active ledger (rolling 90 days)"
          tone="paper"
          big
        />
        <MetricTile
          label="PdM Share"
          value={pct(pdmShare, 0)}
          caption="of monitored assets on PdM"
          tone="sage"
          big
        />
        <MetricTile
          label="Schedule Attainment"
          value={pct(scheduleAttainmentPct, 0)}
          caption="mean executed-to-planned, 13-wk"
          tone="paper"
          big
        />
        <MetricTile
          label="Backlog"
          value={`${latestBacklogWeeks.toFixed(1)} wk`}
          caption="target ≤ 4 weeks"
          tone="ink"
          big
        />
      </div>

      {/* ─── STRATEGY MIX TODAY ─── */}
      <Subsection
        eyebrow="01 · MIX"
        title="Strategy mix today"
        caption="How the 90 monitored assets are split across maintenance strategies right now. PdM dominates rotating equipment; PM still anchors fixed equipment routines."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card tone="paper">
            <Eyebrow>STRATEGY DISTRIBUTION</Eyebrow>
            <h3 className="t-4" style={{ marginTop: 6, marginBottom: 12 }}>
              Five strategies, one register
            </h3>
            <Donut data={donutData} size={300} format="integer" />
          </Card>
          <Card tone="paper-2">
            <Eyebrow>HEADCOUNT BY STRATEGY</Eyebrow>
            <h3 className="t-4" style={{ marginTop: 6, marginBottom: 18 }}>
              Coverage at a glance
            </h3>
            <KVList items={mixItems} />
          </Card>
        </div>
      </Subsection>

      {/* ─── STRATEGY UPGRADES MATRIX ─── */}
      <Subsection
        eyebrow="02 · UPGRADES"
        title="Strategy upgrades (recommended)"
        caption="Per-asset RCM verdicts. Cost deltas are annualised; risk deltas are residual probability of failure after the strategy change."
      >
        <DataTable<StrategyMatrixRow> rows={matrix} cols={matrixCols} />
      </Subsection>

      {/* ─── EAM & APM INTEGRATION ─── */}
      <Subsection
        eyebrow="03 · INTEGRATION"
        title="EAM & APM integration"
        caption="Stratum is a thin layer above proven systems of record. Every recommendation lands as a work order in SAP PM or Maximo; every alarm originates inside AVEVA APM or the historian."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {connectors.map((c) => {
            const tone = c.status === "Pending" ? "paper-2" : "paper";
            return (
              <Card key={c.name} tone={tone}>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <Eyebrow>{c.type}</Eyebrow>
                  <Chip tone={statusTone(c.status)} dot>
                    {c.status}
                  </Chip>
                </div>
                <h3
                  className="t-4"
                  style={{ marginTop: 8, marginBottom: 14, color: "var(--ink-900)" }}
                >
                  {c.name}
                </h3>
                <KVList
                  items={[
                    {
                      k: "Records",
                      v: (
                        <span style={{ fontFamily: "var(--font-mono)" }}>
                          {integer(c.records)}
                        </span>
                      ),
                    },
                    {
                      k: "Last sync",
                      v: (
                        <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-700)" }}>
                          {c.lastSync}
                        </span>
                      ),
                    },
                  ]}
                />
              </Card>
            );
          })}
        </div>
      </Subsection>

      {/* ─── COST BREAKDOWN ─── */}
      <Subsection
        eyebrow="04 · ECONOMICS"
        title="Cost breakdown by unit ($M/yr)"
        caption="Stacked bars show planned PM (light sage), predictive PdM (deep sage), and corrective CM (red). Goal of the programme: shrink the red, grow the deep sage."
      >
        <Card tone="paper">
          <StackedBar
            data={costBreakdown}
            xKey="category"
            keys={["pm", "pdm", "cm"]}
            colorMap={{ pm: "#8db28a", pdm: "#3e7541", cm: "#d44a38" }}
            format="musd"
            height={320}
          />
        </Card>
      </Subsection>

      {/* ─── SCHEDULE ATTAINMENT & BACKLOG ─── */}
      <Subsection
        eyebrow="05 · EXECUTION"
        title="Schedule attainment & backlog"
        caption="Schedule attainment target ≥ 90 %; backlog target ≤ 4 weeks."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card tone="paper">
            <Eyebrow>PLANNED vs EXECUTED · HOURS</Eyebrow>
            <h3 className="t-4" style={{ marginTop: 6, marginBottom: 12 }}>
              Planned vs executed hours
            </h3>
            <LineSeries
              data={backlog as unknown as Record<string, number | string>[]}
              xKey="week"
              format="integer"
              height={280}
              series={[
                { key: "planned_hrs", label: "Planned", color: "#6b7975" },
                { key: "executed_hrs", label: "Executed", color: "#3e7541" },
              ]}
            />
          </Card>
          <Card tone="paper">
            <Eyebrow>BACKLOG · WEEKS OF WORK</Eyebrow>
            <h3 className="t-4" style={{ marginTop: 6, marginBottom: 12 }}>
              Backlog burndown
            </h3>
            <VBarChart
              data={backlog as unknown as Array<Record<string, number | string>>}
              xKey="week"
              dataKey="backlog_weeks"
              format="weeks"
              barColor="var(--mist-deep)"
              height={280}
            />
          </Card>
        </div>
      </Subsection>

      {/* ─── WORK ORDER LEDGER ─── */}
      <Subsection
        eyebrow="06 · LEDGER"
        title="Work order ledger"
        caption="First twenty work orders from the live ledger — ordered by ID. PdM-triggered work appears alongside calendar-PM and break-fix lines, all routed back to their system of record."
      >
        <DataTable<WorkOrder> rows={woRows} cols={woCols} />
      </Subsection>
    </div>
  );
}
