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
import { HBarChart, LineSeries, GaugeArc, CHART_COLORS } from "@/app/components/charts";
import {
  deltaSign,
  healthTone,
  integer,
  musd,
  pct,
  signedPct,
  statusTone,
} from "@/app/lib/format";
import type { TopLoss } from "@/app/lib/types";

export default function Page() {
  const { meta, kpis, topLosses, ytdTrend, unitHealth } = seed;

  // Truncate a unit · event label for the horizontal bar chart.
  const cap = (s: string, n = 36) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

  const lossBars = topLosses.map((l) => ({
    name: cap(`${l.unit} · ${l.event}`),
    value: l.loss_musd,
  }));

  const trendData = ytdTrend.map((d) => ({
    month: d.month,
    "MTBF (hrs)": d.mtbf_hrs,
    "OEE × 100": Math.round(d.oee_pct * 50), // scale OEE so it shares axis with MTBF nicely
  }));

  const lossCols: TableCol<TopLoss>[] = [
    { key: "unit", label: "Unit", mono: true, width: "84px" },
    { key: "event", label: "Event" },
    {
      key: "loss_musd",
      label: "$M Loss",
      align: "right",
      width: "100px",
      render: (r) => (
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-900)", fontWeight: 600 }}>
          {musd(r.loss_musd)}
        </span>
      ),
    },
    {
      key: "hours_lost",
      label: "Hours",
      align: "right",
      width: "80px",
      render: (r) => (
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--ink-700)" }}>
          {integer(r.hours_lost)}
        </span>
      ),
    },
    {
      key: "category",
      label: "Category",
      width: "150px",
      render: (r) => {
        const tone: "amber" | "red" | "blue" | "green" =
          r.category === "Mechanical"
            ? "red"
            : r.category === "Process"
            ? "amber"
            : r.category === "Instrumentation"
            ? "blue"
            : "green";
        return <Chip tone={tone}>{r.category}</Chip>;
      },
    },
  ];

  return (
    <div className="flex flex-col gap-14">
      {/* ─── HERO ─── */}
      <SectionHeader
        eyebrow="STRATUM · EXECUTIVE COCKPIT"
        title="Reliability that pays for itself."
        sub={`${meta.siteName} · ${meta.refineryCapacity_kbpd} kbpd · ${meta.assetCount} assets monitored across ${meta.unitCount} process units.`}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="green" dot>
              PROGRAM ON TRACK
            </Chip>
            <Chip tone="green">FY27 PLAN APPROVED</Chip>
            <Chip tone="ink">AS OF {meta.lastUpdated.toUpperCase()}</Chip>
          </div>
        }
      />

      {/* ─── HERO KPI STRIP ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <MetricTile
          label="Avoided Downtime · YTD"
          value={`$${kpis.avoidedDowntime_musd.toFixed(1)}M`}
          caption="vs. baseline FY25"
          tone="ink"
          big
          delta={{
            value: signedPct(kpis.avoidedDowntime_delta_pct),
            direction: deltaSign(kpis.avoidedDowntime_delta_pct),
            good: "up",
          }}
        />
        <MetricTile
          label="MTBF · rotating fleet"
          value={`${integer(kpis.mtbf_hrs)} h`}
          caption="mean time between failure"
          tone="paper"
          big
          delta={{
            value: signedPct(kpis.mtbf_delta_pct),
            direction: deltaSign(kpis.mtbf_delta_pct),
            good: "up",
          }}
        />
        <MetricTile
          label="MTTR · craft response"
          value={`${kpis.mttr_hrs.toFixed(1)} h`}
          caption="mean time to repair"
          tone="paper"
          big
          delta={{
            value: signedPct(kpis.mttr_delta_pct),
            direction: deltaSign(kpis.mttr_delta_pct),
            good: "down",
          }}
        />
        <MetricTile
          label="Overall Equipment Effectiveness"
          value={pct(kpis.oee_pct, 1)}
          caption="weighted across 9 units"
          tone="sage"
          big
          delta={{
            value: signedPct(kpis.oee_delta_pct),
            direction: deltaSign(kpis.oee_delta_pct),
            good: "up",
          }}
        />
      </div>

      {/* ─── RELIABILITY IMPACT ─── */}
      <Subsection
        eyebrow="01 · IMPACT"
        title="Reliability impact at a glance"
        caption="The four leading indicators we track at the steering committee — coverage, learning, leverage, and carbon."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          <MetricTile
            label="PdM Coverage"
            value={pct(kpis.pdmCoverage_pct)}
            caption="of A & B-criticality assets on PdM"
            tone="paper"
            delta={{
              value: "+12 pts YoY",
              direction: "up",
              good: "up",
            }}
          />
          <MetricTile
            label="RCFA Closure Rate"
            value={pct(kpis.rcfaClosureRate_pct)}
            caption="within 60 days of event"
            tone="paper"
            delta={{
              value: "+9 pts YoY",
              direction: "up",
              good: "up",
            }}
          />
          <MetricTile
            label="Program ROI"
            value={`${kpis.programRoi_x.toFixed(1)}×`}
            caption="value : spend through FY27"
            tone="paper"
            delta={{
              value: "vs 3.2× plan",
              direction: "up",
              good: "up",
            }}
          />
          <MetricTile
            label="Scope 1 · CO₂e"
            value={`${kpis.scope1_kt.toFixed(1)} kt`}
            caption="energy-intensity driven"
            tone="paper"
            delta={{
              value: signedPct(kpis.scope1_delta_pct),
              direction: deltaSign(kpis.scope1_delta_pct),
              good: "down",
            }}
          />
        </div>

        <Card tone="paper" className="mt-2">
          <div className="flex items-end justify-between gap-4 flex-wrap mb-4">
            <div>
              <Eyebrow>12-MONTH TREND</Eyebrow>
              <h3 className="t-4" style={{ marginTop: 6 }}>
                MTBF rising, OEE compounding
              </h3>
              <p className="body-sm" style={{ marginTop: 4, maxWidth: 540 }}>
                The reliability flywheel is real: as MTBF lengthens, OEE follows. Both series shown on
                a shared axis — OEE is scaled ×50 for visual parity with MTBF hours.
              </p>
            </div>
            <div className="flex items-center gap-4 mono-sm" style={{ color: "var(--ink-600)" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    width: 14,
                    height: 2,
                    background: CHART_COLORS[0],
                    borderRadius: 999,
                  }}
                />
                MTBF (hrs)
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    width: 14,
                    height: 2,
                    background: CHART_COLORS[4],
                    borderRadius: 999,
                  }}
                />
                OEE (scaled)
              </span>
            </div>
          </div>
          <LineSeries
            data={trendData}
            xKey="month"
            height={260}
            format="integer"
            series={[
              { key: "MTBF (hrs)", label: "MTBF (hrs)", color: CHART_COLORS[0] },
              { key: "OEE × 100", label: "OEE (scaled)", color: CHART_COLORS[4] },
            ]}
          />
        </Card>
      </Subsection>

      {/* ─── TOP PRODUCTION LOSSES ─── */}
      <Subsection
        eyebrow="02 · LOSS LEDGER"
        title="Top production losses YTD"
        caption="The eight largest unplanned production losses since Jun-2025 — ranked by margin impact. Mechanical failures still dominate; predictive coverage is closing the gap."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="red" dot>
              {kpis.unplannedShutdowns_ytd} UNPLANNED SHUTDOWNS YTD
            </Chip>
            <Chip tone="amber">{kpis.recordableIncidents_ytd} RECORDABLE INCIDENT</Chip>
          </div>
        }
      >
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
          <Card tone="paper" className="xl:col-span-2">
            <Eyebrow>$M LOSS BY EVENT</Eyebrow>
            <h3 className="t-4" style={{ marginTop: 6, marginBottom: 16 }}>
              Pareto of margin loss
            </h3>
            <HBarChart
              data={lossBars}
              height={340}
              format="musd"
              barColor={CHART_COLORS[0]}
            />
          </Card>
          <div className="xl:col-span-3">
            <DataTable<TopLoss> rows={topLosses} cols={lossCols} />
          </div>
        </div>
      </Subsection>

      {/* ─── UNIT-BY-UNIT HEALTH ─── */}
      <Subsection
        eyebrow="03 · ASSET HEALTH"
        title="Unit-by-unit health"
        caption="Composite health score combines availability, recent alarms, RUL forecasts, and outstanding work-order load. HCU and FCC are the focus units this quarter."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {unitHealth.map((u) => {
            const tone = healthTone(u.health);
            const gaugeColor =
              tone === "green"
                ? "var(--sage-500)"
                : tone === "amber"
                ? "var(--signal-amber)"
                : "var(--signal-red)";
            return (
              <Card key={u.unit} tone="paper" padding="p-5">
                <div className="flex items-start justify-between gap-2">
                  <Eyebrow>{u.unit}</Eyebrow>
                  <Chip tone={tone}>
                    {tone === "green" ? "Healthy" : tone === "amber" ? "Watch" : "At Risk"}
                  </Chip>
                </div>
                <div style={{ marginTop: 4, marginBottom: 8 }}>
                  <GaugeArc value={u.health} size={140} color={gaugeColor} label="HEALTH" />
                </div>
                <KVList
                  dense
                  items={[
                    { k: "OEE", v: pct(u.oee_pct) },
                    { k: "Critical Assets", v: integer(u.criticalAssets) },
                    { k: "Open WOs", v: integer(u.openWorkOrders) },
                  ]}
                />
              </Card>
            );
          })}
        </div>
      </Subsection>

      {/* ─── TODAY'S READOUT ─── */}
      <Card tone="ink" padding="p-8">
        <div className="flex flex-col gap-4 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <Eyebrow>TODAY&apos;S READOUT</Eyebrow>
            <Chip tone="green" dot>
              GUARD-BAND HOLDING
            </Chip>
            <span className="mono-sm">{meta.lastUpdated.toUpperCase()} · 07:00 CT</span>
          </div>
          <h2 className="t-2" style={{ color: "var(--paper)" }}>
            Three unplanned shutdowns YTD remain inside guard-band.
          </h2>
          <p className="body-lg" style={{ color: "var(--ink-200)" }}>
            P-101 vibration alert on the CDU is mitigated via the predictive workflow — no production
            impact expected. {statusTone(seed.roadmap.pillars[0].status) === "green" ? "Reliability pillar is on track." : "Reliability pillar requires review."} Next milestone: PdM coverage above 65 % by 30-Jun-2026; current run-rate puts us at 71 %.
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            <Chip tone="ink">CDU · P-101 · MITIGATED</Chip>
            <Chip tone="ink">FCC · WGC · MONITORED</Chip>
            <Chip tone="ink">HCU · E-301 · PdM PLAN</Chip>
          </div>
        </div>
      </Card>
    </div>
  );
}
