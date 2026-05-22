import type { Metadata } from "next";
import { seed } from "@/app/lib/data";
import type { Severity } from "@/app/lib/types";
import { usd0 } from "@/app/lib/format";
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
import { FFTChart, GaugeArc, LineSeries } from "@/app/components/charts";

export const metadata: Metadata = {
  title: "Digital Twin · CDU-1 · P-101 — Stratum",
  description:
    "High-fidelity digital twin of the CDU-1 crude charge pump (API 610). Live vibration, thermography, power and process signatures with spectral diagnosis and energy impact.",
};

type SeverityTone = "red" | "amber" | "blue";
function severityTone(sev: Severity): SeverityTone {
  if (sev === "Critical" || sev === "High") return "red";
  if (sev === "Medium") return "amber";
  return "blue";
}

export default function TwinPage() {
  const t = seed.twin;
  const alarmActive = t.current_vibration >= t.iso10816_alarm;
  const showMisalign = t.dominantFreq === "2x";

  const healthColor =
    t.health >= 80
      ? "var(--sage-500)"
      : t.health >= 60
      ? "var(--signal-amber)"
      : "var(--signal-red)";

  const fftHighlight =
    t.dominantFreq === "2x" ? "2x" : t.dominantFreq === "1x" ? "1x" : undefined;

  const alarmCols: TableCol<(typeof t.alarms)[number]>[] = [
    { key: "ts", label: "Time", mono: true, width: "110px" },
    {
      key: "severity",
      label: "Severity",
      width: "140px",
      render: (a) => (
        <Chip tone={severityTone(a.severity)} dot>
          {a.severity.toUpperCase()}
        </Chip>
      ),
    },
    { key: "msg", label: "Description" },
  ];

  return (
    <div className="flex flex-col gap-12">
      <SectionHeader
        eyebrow="STRATUM · DIGITAL TWIN · CDU-1"
        title={`${t.asset} · ${t.service}`}
        sub="Live OT/IT bridge: vibration, thermography, power and process signatures from a high-fidelity model of the API 610 charge pump on Crude Distillation Unit 1."
        right={
          <div className="flex items-center gap-2 flex-wrap">
            {alarmActive ? (
              <Chip tone="amber" dot>
                ISO 10816 · ALARM
              </Chip>
            ) : null}
            {showMisalign ? (
              <Chip tone="red" dot>
                2x MISALIGN SIGNATURE
              </Chip>
            ) : null}
          </div>
        }
      />

      {/* Hero KPI strip */}
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        <MetricTile
          label="VIBRATION · ISO 10816"
          value={`${t.current_vibration.toFixed(2)} in/s`}
          caption={`Alarm ${t.iso10816_alarm} · Trip ${t.iso10816_trip}`}
          tone="ink"
          big
        />
        <MetricTile
          label="BEARING TEMP"
          value={`${Math.round(t.current_temp)} °F`}
          caption="Drive-end RTD · 24h trend"
          tone="paper"
          big
        />
        <MetricTile
          label="CURRENT EFFICIENCY"
          value={`${t.current_efficiency_pct.toFixed(1)} %`}
          caption={`Rated ${t.rated_efficiency_pct.toFixed(0)} %`}
          tone="paper"
          big
        />
        <MetricTile
          label="REMAINING USEFUL LIFE"
          value={`${t.rul_days} d`}
          caption="P50 estimate · ML ensemble"
          tone="paper"
          big
        />
      </div>

      {/* Twin signature streams */}
      <Subsection
        eyebrow="LIVE SIGNATURES"
        title="Twin signature streams (24h)"
        caption="Time-aligned tags streamed from the OSIsoft PI archive into the offline twin."
      >
        <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          <Card tone="paper">
            <div className="flex flex-col gap-3">
              <Eyebrow>VIBRATION · IN/S RMS</Eyebrow>
              <LineSeries
                data={t.streams as unknown as Record<string, number | string>[]}
                xKey="t"
                format="raw"
                series={[
                  { key: "vibration", label: "Vibration (in/s)", color: "#d44a38" },
                ]}
                referenceY={{ y: t.iso10816_alarm, label: "ISO ALARM", color: "#d44a38" }}
              />
            </div>
          </Card>
          <Card tone="paper">
            <div className="flex flex-col gap-3">
              <Eyebrow>BEARING TEMP · POWER</Eyebrow>
              <LineSeries
                data={t.streams as unknown as Record<string, number | string>[]}
                xKey="t"
                format="integer"
                series={[
                  { key: "bearing_temp", label: "Bearing °F", color: "#e9a23b" },
                  { key: "power_kw", label: "Power kW", color: "#3e7541" },
                ]}
              />
            </div>
          </Card>
        </div>
      </Subsection>

      {/* FFT */}
      <Subsection
        eyebrow="SPECTRAL ANALYSIS"
        title="Vibration spectrum (FFT)"
        caption="Velocity spectrum at the inboard bearing housing, sampled at 2.56 kHz."
      >
        <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          <Card tone="paper">
            <div className="flex flex-col gap-3">
              <Eyebrow>FFT · DRIVE-END BEARING</Eyebrow>
              <FFTChart data={t.fft} highlight={fftHighlight} />
            </div>
          </Card>
          <Card tone="sage">
            <div className="flex flex-col gap-4">
              <Eyebrow>SPECTRAL DIAGNOSIS</Eyebrow>
              <h3 className="t-3" style={{ color: "var(--ink-900)", margin: 0 }}>
                {t.dominantFreq.toUpperCase()} DOMINANT
              </h3>
              <p className="body-lg" style={{ margin: 0 }}>
                {t.modeDiagnosis}
              </p>
              <KVList
                items={[
                  { k: "Mode", v: "Coupling misalignment" },
                  { k: "Confidence", v: "82 %" },
                  {
                    k: "Severity",
                    v: (
                      <Chip tone="amber" dot>
                        HIGH
                      </Chip>
                    ),
                  },
                  { k: "Recommended action", v: "Laser shaft alignment in 14 days" },
                ]}
              />
            </div>
          </Card>
        </div>
      </Subsection>

      {/* Health & RUL */}
      <Subsection
        eyebrow="ASSET HEALTH & DEGRADATION"
        title="Asset health & projected RUL"
        caption="Composite health index, projected efficiency drift, and the energy + carbon penalty if the asset runs to the intervention floor."
      >
        <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
          <Card tone="paper">
            <div className="flex flex-col gap-3">
              <Eyebrow>COMPOSITE INDEX · 0–100</Eyebrow>
              <GaugeArc value={t.health} label="ASSET HEALTH" color={healthColor} />
            </div>
          </Card>
          <Card tone="paper">
            <div className="flex flex-col gap-3">
              <Eyebrow>EFFICIENCY DEGRADATION · 90 D</Eyebrow>
              <LineSeries
                data={t.degradationCurve}
                xKey="day"
                format="pct1"
                series={[{ key: "eff", label: "Efficiency (%)", color: "#3e7541" }]}
                referenceY={{
                  y: 72,
                  label: "INTERVENTION FLOOR",
                  color: "#d44a38",
                }}
              />
            </div>
          </Card>
          <Card tone="ink">
            <div className="flex flex-col gap-4">
              <Eyebrow>ENERGY & CARBON IMPACT</Eyebrow>
              <KVList
                items={[
                  { k: "Excess power", v: `${t.excess_power_kw} kW` },
                  { k: "Carbon waste", v: `${t.carbon_lb_per_hr} lb CO₂e/hr` },
                  { k: "Annual cost", v: usd0(t.excess_cost_usd_per_yr) },
                ]}
              />
            </div>
          </Card>
        </div>
      </Subsection>

      {/* Alarm log */}
      <Subsection
        eyebrow="OBSERVABILITY"
        title="Alarm log (24h)"
        caption="Inbound from the historian — Critical and High events trigger SAP PM work-order proposals."
      >
        <DataTable rows={t.alarms} cols={alarmCols} />
      </Subsection>

      {/* Closing */}
      <Card tone="mist">
        <p className="body-lg" style={{ margin: 0 }}>
          This twin model runs offline on pre-computed signals. In production it ingests OSIsoft PI
          tags via MQTT and writes back to SAP PM as condition-based work-order triggers.
        </p>
      </Card>
    </div>
  );
}
