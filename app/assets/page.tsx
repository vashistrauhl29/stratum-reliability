import { seed } from "@/app/lib/data";
import type { Asset, Criticality, CriticalityCell } from "@/app/lib/types";
import { integer, critTone, healthTone, applyFmt } from "@/app/lib/format";
import {
  SectionHeader,
  Subsection,
  Card,
  MetricTile,
  Chip,
  Eyebrow,
  DataTable,
  Bar,
} from "@/app/components/ui";
import type { TableCol } from "@/app/components/ui";
import { Donut, HBarChart, CHART_COLORS } from "@/app/components/charts";

export const metadata = {
  title: "Asset Register & Criticality — Stratum",
};

// ────────────────────────────────────────────────────────────
// Date helper: turn "YYYY-MM-DD" into "MMM DD"
// ────────────────────────────────────────────────────────────
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function shortDate(d: string): string {
  if (!d) return "—";
  const [, m, day] = d.split("-");
  const mi = parseInt(m, 10) - 1;
  const mLabel = MONTHS[mi] ?? "";
  return `${mLabel} ${day}`;
}

// ────────────────────────────────────────────────────────────
// Criticality cell helper
// ────────────────────────────────────────────────────────────
const BAND_CLASS: Record<CriticalityCell["band"], string> = {
  Low: "crit-low",
  Moderate: "crit-mod",
  High: "crit-high",
  "Very High": "crit-very-high",
  Extreme: "crit-extreme",
};

function findCell(cons: number, like: number): CriticalityCell | undefined {
  return seed.criticalityMatrix.find(
    (c) => c.consequence === cons && c.likelihood === like,
  );
}

export default function AssetsPage() {
  const assets = seed.assets;

  // KPI computations
  const totalAssets = assets.length;
  const classA = assets.filter((a) => a.criticality === "A").length;
  const avgMtbf = assets.reduce((s, a) => s + a.mtbf_hrs, 0) / assets.length;
  const avgRul = assets.reduce((s, a) => s + a.rul_days, 0) / assets.length;

  // Sort assets: criticality A→E, then health ascending (worst first within each band)
  const critRank: Record<Criticality, number> = { A: 0, B: 1, C: 2, D: 3, E: 4 };
  const sortedAssets: Asset[] = [...assets].sort((x, y) => {
    const cr = critRank[x.criticality] - critRank[y.criticality];
    if (cr !== 0) return cr;
    return x.health - y.health;
  });

  // Class distribution (donut)
  const classCounts: Record<string, number> = {};
  for (const a of assets) classCounts[a.class] = (classCounts[a.class] ?? 0) + 1;
  const classDonutData = Object.entries(classCounts)
    .map(([name, value], i) => ({
      name,
      value,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }))
    .sort((a, b) => b.value - a.value);

  // Average MTBF by unit (h-bar)
  const unitGroups: Record<string, number[]> = {};
  for (const a of assets) {
    if (!unitGroups[a.unit]) unitGroups[a.unit] = [];
    unitGroups[a.unit].push(a.mtbf_hrs);
  }
  const mtbfByUnit = Object.entries(unitGroups)
    .map(([unit, arr]) => ({
      name: unit,
      value: Math.round(arr.reduce((s, v) => s + v, 0) / arr.length),
    }))
    .sort((a, b) => b.value - a.value);

  // ────────────────────────────────────────────────────────────
  // Asset table columns
  // ────────────────────────────────────────────────────────────
  const cols: TableCol<Asset>[] = [
    { key: "tag", label: "Tag", mono: true },
    { key: "name", label: "Asset" },
    {
      key: "unit",
      label: "Unit",
      render: (r) => <Chip>{r.unit}</Chip>,
    },
    { key: "class", label: "Class", mono: true },
    {
      key: "criticality",
      label: "Crit",
      render: (r) => <Chip tone={critTone(r.criticality)}>{r.criticality}</Chip>,
    },
    {
      key: "health",
      label: "Health",
      render: (r) => {
        const h = healthTone(r.health);
        const barTone: "sage" | "amber" | "red" = h === "green" ? "sage" : h;
        return (
          <div style={{ minWidth: 120 }}>
            <Bar value={r.health} tone={barTone} label={`${r.health}%`} />
          </div>
        );
      },
    },
    {
      key: "mtbf_hrs",
      label: "MTBF",
      align: "right",
      mono: true,
      render: (r) => `${integer(r.mtbf_hrs)} h`,
    },
    {
      key: "rul_days",
      label: "RUL",
      align: "right",
      mono: true,
      render: (r) => applyFmt(r.rul_days, "days"),
    },
    {
      key: "strategy",
      label: "Strategy",
      render: (r) => <Chip>{r.strategy}</Chip>,
    },
    {
      key: "nextPM",
      label: "Next PM",
      mono: true,
      render: (r) => shortDate(r.nextPM),
    },
  ];

  return (
    <div className="flex flex-col gap-12">
      <SectionHeader
        eyebrow="STRATUM · ASSET REGISTER"
        title="Every asset, ranked by what it would cost the plant."
        sub="Sixty-four critical assets across nine process units, scored on ISO 14224 taxonomy and API 580 consequence × likelihood."
      />

      {/* KPI strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Total assets"
          value={integer(totalAssets)}
          caption="ISO 14224 taxonomy"
        />
        <MetricTile
          label="Class-A criticality"
          value={integer(classA)}
          caption={`${((classA / totalAssets) * 100).toFixed(0)}% of fleet`}
          tone="sage"
        />
        <MetricTile
          label="Average MTBF"
          value={`${integer(avgMtbf)} h`}
          caption="Mean time between failures"
        />
        <MetricTile
          label="Average RUL"
          value={`${integer(avgRul)} d`}
          caption="Remaining useful life — fleet median"
        />
      </div>

      {/* Criticality Matrix */}
      <Subsection
        eyebrow="API 580"
        title="Criticality Matrix (5×5)"
        caption="Consequence vs likelihood. Cell counts reflect the asset population in that risk band — API 580 / RBI methodology."
      >
        <Card tone="paper" padding="p-6">
          <div className="flex items-stretch gap-4">
            {/* Y-axis label */}
            <div
              style={{
                writingMode: "vertical-rl",
                transform: "rotate(180deg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "var(--font-mono)",
                fontSize: 11,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: "var(--ink-600)",
                paddingTop: 78,
              }}
            >
              CONSEQUENCE ↑
            </div>

            {/* Grid + bottom axis */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "72px repeat(5, 1fr)",
                  gridAutoRows: "78px",
                  gap: 6,
                }}
              >
                {/* Top-left empty corner */}
                <div />
                {/* Likelihood header 1..5 */}
                {[1, 2, 3, 4, 5].map((l) => (
                  <div
                    key={`hl-${l}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "var(--font-mono)",
                      fontSize: 12,
                      color: "var(--ink-600)",
                      letterSpacing: "0.1em",
                    }}
                  >
                    {l}
                  </div>
                ))}

                {/* Rows: consequence 5 → 1 */}
                {[5, 4, 3, 2, 1].map((cons) => (
                  <div key={`row-${cons}`} style={{ display: "contents" }}>
                    {/* Consequence label */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "var(--font-mono)",
                        fontSize: 12,
                        color: "var(--ink-600)",
                        letterSpacing: "0.1em",
                      }}
                    >
                      {cons}
                    </div>
                    {/* 5 cells */}
                    {[1, 2, 3, 4, 5].map((like) => {
                      const cell = findCell(cons, like);
                      const band = cell?.band ?? "Low";
                      const count = cell?.count ?? 0;
                      return (
                        <div
                          key={`c-${cons}-${like}`}
                          className={`crit-cell ${BAND_CLASS[band]}`}
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 4,
                          }}
                        >
                          <div style={{ fontSize: 22, fontWeight: 500 }}>{count}</div>
                          <div
                            className="mono-sm"
                            style={{
                              textTransform: "uppercase",
                              fontSize: 9,
                              letterSpacing: "0.1em",
                              color: "inherit",
                            }}
                          >
                            {band}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              {/* X-axis label */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: "var(--ink-600)",
                  paddingLeft: 72,
                }}
              >
                LIKELIHOOD →
              </div>

              {/* Band legend */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  paddingTop: 6,
                  paddingLeft: 72,
                }}
              >
                {(["Low", "Moderate", "High", "Very High", "Extreme"] as const).map((band) => (
                  <div
                    key={band}
                    className={`crit-cell ${BAND_CLASS[band]}`}
                    style={{
                      padding: "4px 10px",
                      fontSize: 10,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                    }}
                  >
                    {band}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </Subsection>

      {/* Asset Register */}
      <Subsection
        eyebrow="ISO 14224"
        title="Asset Register"
        caption="All 64 assets, sorted by criticality band and then by current health (worst-first within each band)."
      >
        <DataTable<Asset> rows={sortedAssets} cols={cols} />
      </Subsection>

      {/* Class distribution + Avg MTBF by unit */}
      <Subsection
        eyebrow="POPULATION"
        title="Class distribution"
        caption="Composition by asset class and reliability profile across the nine process units."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card tone="paper" padding="p-6">
            <div className="flex flex-col gap-3">
              <Eyebrow>By asset class · count</Eyebrow>
              <Donut data={classDonutData} format="integer" size={300} innerRadius={70} />
            </div>
          </Card>
          <Card tone="paper" padding="p-6">
            <div className="flex flex-col gap-3">
              <Eyebrow>Avg MTBF by process unit</Eyebrow>
              <HBarChart
                data={mtbfByUnit}
                format="hours"
                barColor="var(--sage-400)"
                height={320}
              />
            </div>
          </Card>
        </div>
      </Subsection>
    </div>
  );
}

