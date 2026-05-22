# Stratum — Reliability Operating System for Process Plants

> _From asset pulse to plant performance._

Stratum is a digital reliability & maintenance platform for refining and chemicals. It unites the layers that a Reliability & Maintenance Architect cares about — executive KPIs, asset criticality, digital twins, predictive models, FMEA / RCFA workflow, and EAM integration — into one operating layer.

**Live demo:** [stratum-reliability.vercel.app](https://stratum-reliability.vercel.app)

## What it does

| Module | Purpose | Backed by |
|---|---|---|
| Executive Cockpit | Boardroom KPIs (MTBF, MTTR, OEE, avoided downtime, Scope 1) | Roll-ups across all process units |
| Asset Register & Criticality | 5×5 consequence × likelihood matrix across 64 critical assets | ISO 14224 · API 580/581 |
| Digital Twin · CDU-1 | Vibration FFT, thermography, degradation curve and RUL for the crude charge pump | ISO 10816 · API 610 · affinity laws |
| APM · Predictive Engine | Weibull life curves, p10/p50/p90 RUL forecasts, interval optimisation | β/η fits per asset · risk-cost optimisation |
| FMEA · RCFA Workbench | RPN scoring, Ishikawa fishbone, 5-Why traces, RCA case log | SAE J1739 |
| Maintenance Strategy | RCM-driven strategy upgrades, work-order ledger, EAM connectors | SAE JA1011/JA1012 · SAP PM · IBM Maximo · AVEVA APM |
| Transformation Roadmap | Five-pillar Hoshin policy deployment, X-matrix, value waterfall | Hoshin Kanri · Prosci ADKAR |
| Methodology & Stack | The twenty industry standards behind every score and alarm | API 580/581 · ISO 14224 · ISO 10816 · API 691 · API 610/660/617/560 · SAE J1739 · SAE JA1011 · EPA eGRID |

## How it's built

- **Framework**: Next.js 16 (App Router) + TypeScript + Tailwind v4
- **Charts**: Recharts 3
- **Design**: Editorial palette (Inter Tight + JetBrains Mono) with sage primary accent, paper background, ink + mist surface tones
- **Data**: Pure Python pipeline (`scripts/build_seed.py`) generates a single `public/data/seed.json` at build time — every page is server-rendered statically from this seed
- **Deployment**: Vercel (static prerender + CDN)

### File map

```
app/
  globals.css            ← design tokens + class definitions
  layout.tsx             ← font wiring + Sidebar/Topbar shell
  page.tsx               ← Executive Cockpit
  assets/page.tsx
  twin/page.tsx
  predictive/page.tsx
  fmea/page.tsx
  strategy/page.tsx
  roadmap/page.tsx
  about/page.tsx
  lib/{types,format,nav,data}.ts
  components/{ui,charts,Sidebar,Topbar}.tsx
scripts/
  build_seed.py          ← Python data engine
public/data/
  seed.json              ← generated, committed
```

## Local development

```bash
# 1. Install JS deps
npm install

# 2. Generate the seed (re-run any time scripts/build_seed.py changes)
python3 scripts/build_seed.py

# 3. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production build

```bash
npm run build
npm start
```

## Disclaimer

Stratum is a portfolio project authored by Rahul Vashisht. It is **not** affiliated with any OEM, EAM vendor, or APM platform mentioned. All data is synthetic; physics models and reliability scoring follow citable standards but the asset register, KPIs and case log are illustrative.

## Author

Rahul Vashisht · [LinkedIn](https://www.linkedin.com/in/rahulvashisht/) · [GitHub](https://github.com/vashistrauhl29)
