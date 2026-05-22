import { seed } from "@/app/lib/data";
import type { FmeaRow, FishboneBranch, FiveWhyCase, RcaCase } from "@/app/lib/types";
import { statusTone } from "@/app/lib/format";
import {
  SectionHeader,
  Subsection,
  Card,
  MetricTile,
  Chip,
  Eyebrow,
  DataTable,
  KVList,
} from "@/app/components/ui";
import type { TableCol } from "@/app/components/ui";
import { VBarChart } from "@/app/components/charts";

export const metadata = {
  title: "FMEA · RCFA Workbench — Stratum",
};

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────
function truncate(s: string, n: number): string {
  if (!s) return "";
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

function rpnColor(rpn: number): string {
  if (rpn > 200) return "var(--signal-red)";
  if (rpn > 120) return "#8b5a16";
  return "var(--ink-700)";
}

export default function FmeaPage() {
  const { rows, fishbone, fiveWhy, cases, rpnHistogram } = seed.fmea;

  // KPI computations
  const totalRows = rows.length;
  const openCritical = rows.filter((r) => r.rpn > 200).length;
  const closedYtd = rows.filter((r) => r.status === "Closed").length;
  const avgRpn = Math.round(rows.reduce((s, r) => s + r.rpn, 0) / rows.length);

  // Top 5 highest-RPN rows (for KVList beside histogram)
  const topRpn = [...rows].sort((a, b) => b.rpn - a.rpn).slice(0, 5);
  const topRpnItems = topRpn.map((r) => ({
    k: `${r.tag} · ${truncate(r.component, 20)}`,
    v: (
      <span className="mono" style={{ color: rpnColor(r.rpn), fontWeight: 500 }}>
        RPN {r.rpn}
      </span>
    ),
  }));

  // FMEA worksheet — first 14 rows
  const sheetRows = rows.slice(0, 14);

  const sheetCols: TableCol<FmeaRow>[] = [
    { key: "tag", label: "Tag", mono: true },
    { key: "component", label: "Component" },
    { key: "failureMode", label: "Failure mode" },
    {
      key: "severity",
      label: "S",
      align: "right",
      mono: true,
      render: (r) => r.severity,
    },
    {
      key: "occurrence",
      label: "O",
      align: "right",
      mono: true,
      render: (r) => r.occurrence,
    },
    {
      key: "detection",
      label: "D",
      align: "right",
      mono: true,
      render: (r) => r.detection,
    },
    {
      key: "rpn",
      label: "RPN",
      align: "right",
      mono: true,
      render: (r) => (
        <span style={{ color: rpnColor(r.rpn), fontFamily: "var(--font-mono)", fontWeight: 600 }}>
          {r.rpn}
        </span>
      ),
    },
    {
      key: "current_controls",
      label: "Controls",
      render: (r) => truncate(r.current_controls, 60),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <Chip tone={statusTone(r.status)}>{r.status}</Chip>,
    },
  ];

  // Cases table columns
  const caseCols: TableCol<RcaCase>[] = [
    { key: "id", label: "ID", mono: true },
    { key: "asset", label: "Asset", mono: true },
    {
      key: "unit",
      label: "Unit",
      render: (r) => <Chip>{r.unit}</Chip>,
    },
    { key: "date", label: "Date", mono: true },
    {
      key: "method",
      label: "Method",
      render: (r) => <Chip>{r.method}</Chip>,
    },
    {
      key: "mttd_hrs",
      label: "MTTD",
      align: "right",
      mono: true,
      render: (r) => `${r.mttd_hrs}h`,
    },
    {
      key: "mttr_hrs",
      label: "MTTR",
      align: "right",
      mono: true,
      render: (r) => `${r.mttr_hrs}h`,
    },
    {
      key: "cost_kusd",
      label: "Cost $K",
      align: "right",
      mono: true,
      render: (r) => r.cost_kusd.toFixed(1),
    },
    {
      key: "recurrencePrevented",
      label: "Recurrence prevented",
      render: (r) => (
        <Chip tone={r.recurrencePrevented ? "green" : "red"}>
          {r.recurrencePrevented ? "Yes" : "No"}
        </Chip>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <Chip tone={statusTone(r.status)}>{r.status}</Chip>,
    },
  ];

  return (
    <div className="flex flex-col gap-12">
      <SectionHeader
        eyebrow="STRATUM · FMEA · RCFA WORKBENCH"
        title="Failure modes, scored. Root causes, traced."
        sub="Per SAE J1739 scoring (S × O × D), the workbench surfaces the top failure modes and shows the audit trail for closed-out RCAs."
      />

      {/* KPI strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Total FMEA rows"
          value={String(totalRows)}
          caption="Live worksheet entries"
        />
        <MetricTile
          label="Open critical (RPN > 200)"
          value={String(openCritical)}
          caption="Above J1739 action threshold"
          tone="ink"
        />
        <MetricTile
          label="Closed YTD"
          value={String(closedYtd)}
          caption={`${((closedYtd / totalRows) * 100).toFixed(0)}% of worksheet`}
          tone="sage"
        />
        <MetricTile
          label="Average RPN"
          value={String(avgRpn)}
          caption="S × O × D · weighted mean"
        />
      </div>

      {/* RPN Distribution */}
      <Subsection
        eyebrow="SAE J1739"
        title="Risk Priority Number (RPN) distribution"
        caption="Histogram of RPN scores across the worksheet, alongside the five highest-scoring rows currently in scope."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card tone="paper" padding="p-6">
            <div className="flex flex-col gap-3">
              <Eyebrow>RPN bins · count</Eyebrow>
              <VBarChart
                data={rpnHistogram as unknown as Array<Record<string, number | string>>}
                xKey="bin"
                dataKey="count"
                format="integer"
                barColor="var(--sage-500)"
                height={300}
              />
            </div>
          </Card>
          <Card tone="paper" padding="p-6">
            <div className="flex flex-col gap-4">
              <Eyebrow>Top 5 RPN · current backlog</Eyebrow>
              <KVList items={topRpnItems} />
            </div>
          </Card>
        </div>
      </Subsection>

      {/* FMEA Worksheet */}
      <Subsection
        eyebrow="WORKSHEET"
        title="FMEA Worksheet"
        caption="Every failure mode scored on a 1–10 scale for severity, occurrence and detection. Cells flagged red exceed the RPN > 200 action threshold."
      >
        <DataTable<FmeaRow> rows={sheetRows} cols={sheetCols} />
      </Subsection>

      {/* Fishbone */}
      <Subsection
        eyebrow="6M ANALYSIS"
        title="Ishikawa Fishbone — Loss of Availability"
        caption="Causes mapped across the six classical categories: Man, Machine, Method, Material, Measurement, Environment."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {fishbone.map((b: FishboneBranch) => (
            <Card key={b.category} tone="paper-2" padding="p-6">
              <div className="flex flex-col gap-3">
                <Eyebrow>{b.category}</Eyebrow>
                <ul style={{ display: "flex", flexDirection: "column", gap: 6, margin: 0, paddingLeft: 18 }}>
                  {b.causes.map((c, i) => (
                    <li key={i} className="body-sm" style={{ listStyleType: "disc" }}>
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          ))}
        </div>
      </Subsection>

      {/* 5-Why traces */}
      <Subsection
        eyebrow="5-WHY"
        title="5-Why traces"
        caption="Audit trail from event back to procedural root cause, with preventive action committed to CMMS."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {fiveWhy.map((w: FiveWhyCase) => (
            <Card key={w.id} tone="paper" padding="p-6">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Eyebrow>{w.id}</Eyebrow>
                  <h3 className="t-4" style={{ color: "var(--ink-900)" }}>
                    {w.event}
                  </h3>
                </div>

                <KVList
                  dense
                  items={[
                    { k: "Asset", v: <span className="mono">{w.asset}</span> },
                    { k: "Date", v: <span className="mono">{w.date}</span> },
                  ]}
                />

                <ol style={{ display: "flex", flexDirection: "column", gap: 8, margin: 0, padding: 0 }}>
                  {w.whys.map((why, i) => (
                    <li
                      key={i}
                      style={{
                        display: "flex",
                        gap: 12,
                        alignItems: "baseline",
                        listStyle: "none",
                        paddingBottom: 6,
                        borderBottom: i < w.whys.length - 1 ? "1px dashed var(--ink-200)" : "none",
                      }}
                    >
                      <span
                        className="mono"
                        style={{
                          color: "var(--sage-600)",
                          fontWeight: 500,
                          fontSize: 13,
                          flex: "0 0 auto",
                          minWidth: 22,
                        }}
                      >
                        {i + 1}.
                      </span>
                      <span className="body-sm" style={{ color: "var(--ink-800)" }}>
                        {why}
                      </span>
                    </li>
                  ))}
                </ol>

                <div
                  className="surface-sage"
                  style={{
                    padding: 16,
                    borderRadius: "var(--r-md)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div className="flex flex-col gap-1">
                    <Eyebrow>Root cause</Eyebrow>
                    <p className="body-sm" style={{ color: "var(--ink-900)" }}>
                      {w.rootCause}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Eyebrow>Preventive action</Eyebrow>
                    <p className="body-sm" style={{ color: "var(--ink-900)" }}>
                      {w.preventiveAction}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </Subsection>

      {/* RCA Case Log */}
      <Subsection
        eyebrow="CASE LOG"
        title="RCA Case Log (last 12 months)"
        caption="Every formal investigation closed in the past year, with MTTD, MTTR, direct cost impact, and recurrence-prevention status."
      >
        <DataTable<RcaCase> rows={cases} cols={caseCols} />
      </Subsection>
    </div>
  );
}
