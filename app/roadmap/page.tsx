import { seed } from "@/app/lib/data";
import {
  Bar,
  Card,
  Chip,
  DataTable,
  Eyebrow,
  KVList,
  SectionHeader,
  Subsection,
  type TableCol,
} from "@/app/components/ui";
import { VBarChart, CHART_COLORS } from "@/app/components/charts";
import { musd, pct, statusTone } from "@/app/lib/format";
import type {
  RoadmapInitiative,
  RoadmapMilestone,
  RoadmapPillar,
} from "@/app/lib/types";

export default function Page() {
  const { roadmap } = seed;
  const { pillars, initiatives, milestones, xmatrix, valueWaterfall } = roadmap;

  // Pillar id → friendly name (for the initiatives table chip)
  const pillarName: Record<string, string> = Object.fromEntries(
    pillars.map((p) => [p.id, p.name]),
  );

  // Initiatives table columns
  const initiativeCols: TableCol<RoadmapInitiative>[] = [
    { key: "id", label: "ID", mono: true, width: "72px" },
    { key: "name", label: "Initiative" },
    {
      key: "pillar",
      label: "Pillar",
      width: "210px",
      render: (r) => <Chip tone="blue">{pillarName[r.pillar] ?? r.pillar}</Chip>,
    },
    { key: "owner", label: "Owner", width: "160px" },
    {
      key: "startQuarter",
      label: "Start → Finish",
      width: "180px",
      render: (r) => (
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-800)", fontSize: 12 }}>
          {r.startQuarter} → {r.finishQuarter}
        </span>
      ),
    },
    {
      key: "value_musd",
      label: "Value $M",
      align: "right",
      width: "110px",
      render: (r) => (
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-900)", fontWeight: 600 }}>
          {musd(r.value_musd)}
        </span>
      ),
    },
    {
      key: "progress_pct",
      label: "Progress",
      width: "140px",
      render: (r) => {
        const tone: "sage" | "amber" | "ink" =
          r.progress_pct >= 80 ? "sage" : r.progress_pct >= 30 ? "sage" : "ink";
        return (
          <div className="flex items-center gap-3">
            <div style={{ flex: 1, minWidth: 70 }}>
              <Bar value={r.progress_pct} tone={tone} height={6} />
            </div>
            <span
              className="mono-sm"
              style={{ color: "var(--ink-700)", width: 36, textAlign: "right" }}
            >
              {pct(r.progress_pct)}
            </span>
          </div>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      width: "130px",
      render: (r) => <Chip tone={statusTone(r.status)}>{r.status}</Chip>,
    },
  ];

  // Value waterfall colors — alternate sage/mist-deep, final = sage-600
  const waterfall = valueWaterfall.map((d, i) => ({
    stage: d.stage,
    value_musd: d.value_musd,
    __color:
      i === valueWaterfall.length - 1
        ? "#2c5a30"
        : i % 2 === 0
        ? "#3e7541"
        : "#2c403c",
  }));

  // Milestone-status → chip tone
  const msTone = (s: RoadmapMilestone["status"]): "green" | "amber" | "blue" => {
    if (s === "Done") return "green";
    if (s === "AtRisk") return "amber";
    return "blue";
  };
  const msLabel = (s: RoadmapMilestone["status"]) =>
    s === "OnTrack" ? "On Track" : s === "AtRisk" ? "At Risk" : "Done";

  return (
    <div className="flex flex-col gap-14">
      {/* ─── HEADER ─── */}
      <SectionHeader
        eyebrow="STRATUM · TRANSFORMATION ROADMAP"
        title="From asset pulse to plant performance."
        sub="A 24-month digital reliability programme, owned at VP level, governed by Hoshin policy deployment."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="green" dot>
              GOVERNED MONTHLY
            </Chip>
            <Chip tone="green">$54.8M · 4.6×</Chip>
            <Chip tone="ink">FY26 → FY27</Chip>
          </div>
        }
      />

      {/* ─── PILLAR CARDS ─── */}
      <Subsection
        eyebrow="01 · POLICY"
        title="Five strategic pillars"
        caption="Each pillar carries an L1 goal, a single metric of truth, a VP owner, and a quarterly steering review. Status is auto-rolled from the underlying initiatives."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {pillars.map((p: RoadmapPillar) => {
            const tone: "paper" | "paper-2" =
              p.status === "On Track" ? "paper" : "paper-2";
            return (
              <Card key={p.id} tone={tone} padding="p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Eyebrow>
                    {p.id} · {p.name}
                  </Eyebrow>
                  <Chip tone={statusTone(p.status)}>{p.status}</Chip>
                </div>
                <p
                  className="body-sm"
                  style={{
                    fontStyle: "italic",
                    color: "var(--ink-700)",
                    marginBottom: 12,
                    minHeight: 60,
                  }}
                >
                  {p.l1Goal}
                </p>
                <KVList
                  dense
                  items={[
                    { k: "Metric", v: p.metric },
                    { k: "Target", v: p.target },
                    { k: "Current", v: p.current },
                    { k: "Owner", v: p.owner },
                  ]}
                />
              </Card>
            );
          })}
        </div>
      </Subsection>

      {/* ─── INITIATIVES LEDGER ─── */}
      <Subsection
        eyebrow="02 · EXECUTION"
        title="Initiatives ledger"
        caption="Eight projects deliver the five pillars. Each is funded, owned, and tracked weekly. Progress is the gated %, status is the steering call."
        right={
          <div className="flex flex-wrap items-center gap-2 mono-sm" style={{ color: "var(--ink-600)" }}>
            <span>
              <span style={{ color: "var(--ink-900)", fontWeight: 600 }}>{initiatives.length}</span>{" "}
              ACTIVE
            </span>
            <span>·</span>
            <span>
              <span style={{ color: "var(--ink-900)", fontWeight: 600 }}>
                ${initiatives.reduce((a, b) => a + b.value_musd, 0).toFixed(1)}M
              </span>{" "}
              VALUE
            </span>
            <span>·</span>
            <span>
              <span style={{ color: "var(--ink-900)", fontWeight: 600 }}>
                ${initiatives.reduce((a, b) => a + b.spend_musd, 0).toFixed(1)}M
              </span>{" "}
              SPEND
            </span>
          </div>
        }
      >
        <DataTable<RoadmapInitiative> rows={initiatives} cols={initiativeCols} />
      </Subsection>

      {/* ─── X-MATRIX ─── */}
      <Subsection
        eyebrow="03 · ALIGNMENT"
        title="X-Matrix (Hoshin policy deployment)"
        caption="Strategic intent (rows) is verified against tactical initiatives (columns) — strong correlations should appear for every L1 goal, otherwise the plan has a hole."
      >
        <Card tone="paper">
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "separate",
                borderSpacing: 2,
                fontSize: 12,
              }}
            >
              <thead>
                <tr>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "8px 10px",
                      color: "var(--ink-600)",
                      fontWeight: 500,
                      fontSize: 11,
                      fontFamily: "var(--font-mono)",
                      textTransform: "uppercase",
                      letterSpacing: "0.1em",
                    }}
                  >
                    STRATEGIC ↓ / TACTICAL →
                  </th>
                  {xmatrix.tactical.map((t) => (
                    <th
                      key={t}
                      style={{
                        verticalAlign: "bottom",
                        padding: "8px 6px",
                        minWidth: 64,
                        fontWeight: 500,
                        fontSize: 11,
                        color: "var(--ink-700)",
                        textAlign: "center",
                      }}
                    >
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {xmatrix.strategic.map((s, i) => (
                  <tr key={s}>
                    <td
                      style={{
                        padding: "10px 12px",
                        background: "var(--paper-2)",
                        borderRadius: 8,
                        fontWeight: 500,
                        color: "var(--ink-900)",
                        fontSize: 13,
                      }}
                    >
                      {s}
                    </td>
                    {xmatrix.tactical.map((t, j) => {
                      const c = xmatrix.correlation[i][j];
                      const ch = c === 3 ? "●" : c === 2 ? "◐" : c === 1 ? "○" : "";
                      const color =
                        c === 3
                          ? "var(--sage-500)"
                          : c === 2
                          ? "var(--ink-600)"
                          : "var(--ink-300)";
                      return (
                        <td
                          key={t}
                          style={{
                            textAlign: "center",
                            padding: "10px 6px",
                            background: "var(--paper)",
                            borderRadius: 8,
                            color,
                            fontSize: 20,
                            fontFamily: "var(--font-mono)",
                          }}
                        >
                          {ch}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            className="flex flex-wrap items-center gap-6 mt-5"
            style={{ paddingTop: 16, borderTop: "1px solid var(--ink-200)" }}
          >
            <span className="mono-sm" style={{ color: "var(--ink-700)", display: "inline-flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: "var(--ink-300)", fontSize: 18, fontFamily: "var(--font-mono)" }}>○</span>
              Weak correlation
            </span>
            <span className="mono-sm" style={{ color: "var(--ink-700)", display: "inline-flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: "var(--ink-600)", fontSize: 18, fontFamily: "var(--font-mono)" }}>◐</span>
              Medium correlation
            </span>
            <span className="mono-sm" style={{ color: "var(--ink-700)", display: "inline-flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: "var(--sage-500)", fontSize: 18, fontFamily: "var(--font-mono)" }}>●</span>
              Strong correlation
            </span>
          </div>
        </Card>
      </Subsection>

      {/* ─── VALUE WATERFALL ─── */}
      <Subsection
        eyebrow="04 · VALUE"
        title="Value waterfall"
        caption="Cumulative business value created over the 24-month programme. The final bar is the total — equal to ~4.6× projected spend."
      >
        <Card tone="paper">
          <VBarChart
            data={waterfall}
            xKey="stage"
            dataKey="value_musd"
            format="musd"
            height={320}
          />
        </Card>
      </Subsection>

      {/* ─── MILESTONES ─── */}
      <Subsection
        eyebrow="05 · CADENCE"
        title="Milestones"
        caption="Seven gated milestones, sequenced quarterly. Each is a steering-committee decision point — go / no-go for the dependent initiative."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {milestones.map((m) => (
            <Card key={m.id} tone="paper-2" padding="p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <Eyebrow>{m.id}</Eyebrow>
                <Chip tone={msTone(m.status)}>{msLabel(m.status)}</Chip>
              </div>
              <h3
                className="t-4"
                style={{ marginBottom: 10, color: "var(--ink-900)", fontSize: 16 }}
              >
                {m.label}
              </h3>
              <KVList
                dense
                items={[
                  { k: "Date", v: m.date },
                  { k: "Pillar", v: pillarName[m.pillar] ?? m.pillar },
                ]}
              />
            </Card>
          ))}
        </div>
      </Subsection>

      {/* ─── CLOSING BANNER ─── */}
      <Card tone="ink" padding="p-8">
        <div className="flex flex-col gap-4 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <Eyebrow>PROGRAMME SUMMARY</Eyebrow>
            <Chip tone="ink">FY26 · FY27</Chip>
            <Chip tone="green" dot>
              ALL PILLARS ARMED
            </Chip>
          </div>
          <h2 className="t-2" style={{ color: "var(--paper)" }}>
            Programme value $54.8M over 24 months · 4.6× ROI.
          </h2>
          <p className="body-lg" style={{ color: "var(--ink-200)" }}>
            Owned by the Reliability Architect, governed by VP Operations, reviewed monthly at the
            Reliability Steering Committee. Eight initiatives advance the five pillars. The X-matrix
            audit confirms every L1 goal has at least one strong tactical correlation — no orphan
            ambitions.
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            <Chip tone="ink">VP OPERATIONS · CHAIR</Chip>
            <Chip tone="ink">CIO · DIGITAL</Chip>
            <Chip tone="ink">VP HSE · SAFETY GATE</Chip>
            <Chip tone="ink">VP SUSTAINABILITY · CARBON</Chip>
          </div>
        </div>
      </Card>
    </div>
  );
}
