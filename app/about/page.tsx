import { seed } from "@/app/lib/data";
import {
  Card,
  Eyebrow,
  KVList,
  SectionHeader,
  Subsection,
} from "@/app/components/ui";
import type { MethodNote } from "@/app/lib/types";

export default function Page() {
  const { methodology } = seed;

  // Architectural-philosophy cards — three layers, three audiences.
  const philosophy: Array<{
    tone: "sage" | "paper-2" | "ink";
    eyebrow: string;
    title: string;
    body: string;
  }> = [
    {
      tone: "sage",
      eyebrow: "L1 · STRATEGY",
      title: "Executives see business outcomes.",
      body: "Avoided downtime in dollars, OEE in points, carbon in kilotonnes. Stratum's cockpit hides the FFT and shows the bottom line. The Hoshin X-matrix links every plant decision back to one of five corporate pillars.",
    },
    {
      tone: "paper-2",
      eyebrow: "L2 · ASSET",
      title: "Reliability engineers see the failure mode.",
      body: "Asset criticality, FMEA, RCFA, Weibull life — the engineer can drill from a $-impact KPI down to the spectral signature on a single bearing. No tool-switching, one canonical asset record.",
    },
    {
      tone: "ink",
      eyebrow: "L3 · OPERATOR",
      title: "The technician sees the work order.",
      body: "Stratum writes condition-based triggers into SAP PM and IBM Maximo. The technician opens the work order, the recommended SOP is already attached. Nothing new to learn, no new screen to log into.",
    },
  ];

  // Stack rows are deliberately verbose so the right card breathes evenly.
  const observabilityRows: { k: string; v: string }[] = [
    { k: "Process historian", v: "OSIsoft PI / AVEVA PI Vision" },
    { k: "Vibration & temperature", v: "MQTT to edge gateway" },
    { k: "EAM of record", v: "SAP PM (S/4HANA) + IBM Maximo 7.6.1" },
    { k: "APM platforms", v: "AVEVA APM, Aspen Mtell, GE Predix APM" },
  ];

  const analyticsRows: { k: string; v: string }[] = [
    { k: "Asset criticality", v: "ISO 14224 + API 580" },
    {
      k: "Predictive models",
      v: "Weibull + Cox proportional-hazards + isolation-forest anomaly",
    },
    { k: "FMEA scoring", v: "SAE J1739" },
    { k: "RCFA tooling", v: "Ishikawa + 5-Why traces" },
    { k: "Carbon impact", v: "EPA eGRID 2024 + affinity-law efficiency model" },
  ];

  return (
    <div className="flex flex-col gap-14">
      {/* ─── HERO ─── */}
      <SectionHeader
        eyebrow="STRATUM · METHODOLOGY"
        title="Built on twenty industry standards."
        sub="Stratum is a thin layer above proven reliability engineering. Every score, alarm and recommendation traces back to a citable standard."
      />

      {/* ─── STANDARDS GRID ─── */}
      <Subsection
        eyebrow="01 · STANDARDS"
        title="The standards behind the platform"
        caption="Ten anchor standards govern how Stratum ingests data, scores risk, and writes work orders. Each card names the standard, its scope, and where it lives inside the product."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {methodology.map((m: MethodNote) => (
            <Card key={m.standard} tone="paper">
              <Eyebrow>{m.standard}</Eyebrow>
              <h3
                className="t-4"
                style={{ marginTop: 8, marginBottom: 10, color: "var(--ink-900)" }}
              >
                {m.scope}
              </h3>
              <p className="body" style={{ color: "var(--ink-700)" }}>
                {m.use}
              </p>
            </Card>
          ))}
        </div>
      </Subsection>

      {/* ─── ARCHITECTURAL PHILOSOPHY ─── */}
      <Subsection
        eyebrow="02 · PHILOSOPHY"
        title="Architectural philosophy"
        caption="One platform, three layers. The same canonical asset record carries an executive KPI on top, a reliability-engineering workbench in the middle, and a printable work order at the bottom."
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {philosophy.map((p) => (
            <Card key={p.eyebrow} tone={p.tone}>
              <Eyebrow>{p.eyebrow}</Eyebrow>
              <h3
                className="t-4"
                style={{
                  marginTop: 8,
                  marginBottom: 12,
                  color: p.tone === "ink" ? "var(--paper)" : "var(--ink-900)",
                }}
              >
                {p.title}
              </h3>
              <p
                className="body"
                style={{ color: p.tone === "ink" ? "var(--ink-200)" : "var(--ink-700)" }}
              >
                {p.body}
              </p>
            </Card>
          ))}
        </div>
      </Subsection>

      {/* ─── TECHNICAL STACK ─── */}
      <Subsection
        eyebrow="03 · STACK"
        title="Technical stack"
        caption="The systems Stratum talks to (left) and the analytical methods Stratum applies (right). Both columns are deliberately boring — proven, audit-friendly, and recoverable on a bad day."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card tone="paper-2">
            <Eyebrow>OBSERVABILITY LAYER</Eyebrow>
            <h3
              className="t-4"
              style={{ marginTop: 8, marginBottom: 18, color: "var(--ink-900)" }}
            >
              Systems of record
            </h3>
            <KVList items={observabilityRows} />
          </Card>
          <Card tone="paper-2">
            <Eyebrow>ANALYTICS LAYER</Eyebrow>
            <h3
              className="t-4"
              style={{ marginTop: 8, marginBottom: 18, color: "var(--ink-900)" }}
            >
              Methods of inference
            </h3>
            <KVList items={analyticsRows} />
          </Card>
        </div>
      </Subsection>

      {/* ─── WHY STRATUM, WHY NOW ─── */}
      <Subsection
        eyebrow="04 · CLOSING"
        title="Why Stratum, why now"
      >
        <Card tone="sage-deep" padding="p-8">
          <Eyebrow>CLOSING NOTE</Eyebrow>
          <h3
            className="t-3"
            style={{ marginTop: 10, marginBottom: 16, color: "var(--paper)" }}
          >
            Reliability is the most under-valued lever in a downstream P&amp;L.
          </h3>
          <p
            className="body-lg"
            style={{ color: "var(--ink-100)", maxWidth: 880 }}
          >
            A single unplanned shutdown on a 250 kbpd refinery destroys roughly $4-6 M of margin
            before any maintenance dollar is spent. Stratum&apos;s claim is simple: by uniting the data
            layers operators already trust, and codifying the methods reliability engineers already
            follow, the next failure is forecast far enough in advance that it never happens. The
            result is a refinery that pays for its own digital transformation in under twelve
            months — and a Reliability &amp; Maintenance organisation that finally has a single
            pane of glass for the decisions that matter.
          </p>
        </Card>
      </Subsection>
    </div>
  );
}
