// Stratum — domain types mirror the shape of public/data/seed.json
// Updated when scripts/build_seed.py changes.

export type AssetClass =
  | "Pump"
  | "Compressor"
  | "Exchanger"
  | "FiredHeater"
  | "Column"
  | "Drum"
  | "Valve"
  | "Motor"
  | "Turbine";

export type ProcessUnit =
  | "CDU"
  | "VDU"
  | "HCU"
  | "FCC"
  | "Reformer"
  | "Alkylation"
  | "HDS"
  | "Sulfur"
  | "Utilities";

export type Criticality = "A" | "B" | "C" | "D" | "E";
export type StrategyType = "PdM" | "PM" | "CBM" | "RTF" | "Inspect";
export type WorkOrderStatus = "Open" | "Scheduled" | "InProgress" | "Done" | "Backlog";
export type Severity = "Critical" | "High" | "Medium" | "Low";

export interface Meta {
  siteName: string;
  refineryCapacity_kbpd: number;
  unitCount: number;
  assetCount: number;
  lastUpdated: string;
  domain: string;
  region: string;
}

export interface Kpis {
  mtbf_hrs: number;
  mtbf_delta_pct: number;
  mttr_hrs: number;
  mttr_delta_pct: number;
  oee_pct: number;
  oee_delta_pct: number;
  avoidedDowntime_musd: number;
  avoidedDowntime_delta_pct: number;
  unplannedShutdowns_ytd: number;
  recordableIncidents_ytd: number;
  scope1_kt: number;
  scope1_delta_pct: number;
  energyIntensity_gjmt: number;
  energyIntensity_delta_pct: number;
  pdmCoverage_pct: number;
  rcfaClosureRate_pct: number;
  programRoi_x: number;
}

export interface TopLoss {
  unit: ProcessUnit;
  event: string;
  loss_musd: number;
  hours_lost: number;
  category: "Mechanical" | "Process" | "Electrical" | "Instrumentation" | "Operator" | "External";
}

export interface YtdTrend {
  month: string;
  mtbf_hrs: number;
  mttr_hrs: number;
  oee_pct: number;
}

export interface UnitHealth {
  unit: ProcessUnit;
  health: number; // 0-100
  oee_pct: number;
  criticalAssets: number;
  openWorkOrders: number;
}

export interface Asset {
  tag: string;
  name: string;
  unit: ProcessUnit;
  class: AssetClass;
  service: string;
  oem: string;
  installYear: number;
  consequence: 1 | 2 | 3 | 4 | 5;
  likelihood: 1 | 2 | 3 | 4 | 5;
  criticality: Criticality;
  mtbf_hrs: number;
  mttr_hrs: number;
  rul_days: number;
  health: number;
  strategy: StrategyType;
  lastPM: string;
  nextPM: string;
  failureCode: string;
}

export interface CriticalityCell {
  consequence: number;
  likelihood: number;
  count: number;
  tags: string[];
  band: "Low" | "Moderate" | "High" | "Very High" | "Extreme";
}

// Digital twin
export interface TwinStreamPoint {
  t: string;
  vibration: number; // in/s RMS
  bearing_temp: number; // °F
  discharge_p: number; // psig
  power_kw: number;
}

export interface FftBucket {
  label: string; // "0.5x", "1x", "2x", ...
  amplitude: number; // 0-1
}

export interface Twin {
  asset: string;
  service: string;
  unit: ProcessUnit;
  rated_power_kw: number;
  rated_efficiency_pct: number;
  iso10816_alarm: number;
  iso10816_trip: number;
  current_vibration: number;
  current_temp: number;
  current_power_kw: number;
  current_efficiency_pct: number;
  baseline_power_kw: number;
  excess_power_kw: number;
  carbon_lb_per_hr: number;
  excess_cost_usd_per_yr: number;
  rul_days: number;
  health: number;
  streams: TwinStreamPoint[];
  fft: FftBucket[];
  dominantFreq: string;
  modeDiagnosis: string;
  degradationCurve: { day: number; eff: number }[];
  alarms: { ts: string; severity: Severity; msg: string }[];
}

// Predictive engine
export interface WeibullParam {
  tag: string;
  asset: string;
  unit: ProcessUnit;
  beta: number;
  eta_hrs: number;
  mttf_hrs: number;
  reliabilityAt8760: number;
}

export interface RulPoint {
  tag: string;
  asset: string;
  unit: ProcessUnit;
  p10_days: number;
  p50_days: number;
  p90_days: number;
  current_days: number;
  trend: "improving" | "stable" | "declining";
}

export interface IntervalOptimizerRow {
  tag: string;
  asset: string;
  current_days: number;
  optimal_days: number;
  delta_days: number;
  savings_kusd_per_yr: number;
  riskBefore_pct: number;
  riskAfter_pct: number;
}

export interface PdmAlert {
  ts: string;
  tag: string;
  asset: string;
  severity: Severity;
  detector: string;
  description: string;
  recommended: string;
  rul_change_days: number;
}

export interface Predictive {
  weibull: WeibullParam[];
  rul: RulPoint[];
  intervalOptimizer: IntervalOptimizerRow[];
  alerts: PdmAlert[];
  modelCoverage: { unit: ProcessUnit; covered: number; total: number }[];
}

// FMEA / RCFA
export interface FmeaRow {
  tag: string;
  component: string;
  failureMode: string;
  effect: string;
  cause: string;
  severity: number; // 1-10
  occurrence: number; // 1-10
  detection: number; // 1-10
  rpn: number;
  current_controls: string;
  recommended: string;
  responsible: string;
  status: "Open" | "Mitigated" | "Closed";
}

export interface FishboneBranch {
  category: string; // 6M: Man / Machine / Method / Material / Measurement / Environment
  causes: string[];
}

export interface FiveWhyCase {
  id: string;
  event: string;
  asset: string;
  date: string;
  whys: string[];
  rootCause: string;
  preventiveAction: string;
}

export interface RcaCase {
  id: string;
  asset: string;
  unit: ProcessUnit;
  date: string;
  status: "Open" | "InAnalysis" | "Closed";
  mttd_hrs: number;
  mttr_hrs: number;
  cost_kusd: number;
  recurrencePrevented: boolean;
  method: "FMEA" | "5-Why" | "Fishbone" | "RCFA" | "FTA";
}

export interface Fmea {
  asset: string;
  rows: FmeaRow[];
  fishbone: FishboneBranch[];
  fiveWhy: FiveWhyCase[];
  cases: RcaCase[];
  rpnHistogram: { bin: string; count: number }[];
}

// Maintenance strategy / EAM workflow
export interface StrategyMatrixRow {
  tag: string;
  asset: string;
  unit: ProcessUnit;
  criticality: Criticality;
  current: StrategyType;
  recommended: StrategyType;
  rationale: string;
  delta_cost_kusd: number;
  delta_risk_pct: number;
}

export interface WorkOrder {
  id: string;
  asset: string;
  unit: ProcessUnit;
  type: "PM" | "PdM" | "CM" | "Insp";
  priority: 1 | 2 | 3 | 4;
  description: string;
  status: WorkOrderStatus;
  planned: string;
  actual: string;
  planned_hrs: number;
  actual_hrs: number;
  craft: string;
  system: "SAP PM" | "IBM Maximo" | "AVEVA APM" | "Aspen Mtell";
}

export interface BacklogPoint {
  week: string;
  planned_hrs: number;
  executed_hrs: number;
  ratio: number;
  backlog_weeks: number;
}

export interface StrategyDistribution {
  type: StrategyType;
  count: number;
}

export interface EamConnector {
  name: string;
  type: "EAM" | "APM" | "Historian" | "CMMS";
  status: "Connected" | "Pending" | "Configured";
  records: number;
  lastSync: string;
}

export interface Strategy {
  matrix: StrategyMatrixRow[];
  workOrders: WorkOrder[];
  backlog: BacklogPoint[];
  distribution: StrategyDistribution[];
  connectors: EamConnector[];
  costBreakdown: { category: string; pm: number; pdm: number; cm: number }[];
}

// Roadmap (Hoshin / transformation program)
export interface RoadmapPillar {
  id: string;
  name: string;
  l1Goal: string;
  metric: string;
  target: string;
  current: string;
  status: "On Track" | "At Risk" | "Critical";
  owner: string;
}

export interface RoadmapInitiative {
  id: string;
  name: string;
  pillar: string;
  status: "Planning" | "Executing" | "Stabilizing" | "Closed";
  owner: string;
  startQuarter: string;
  finishQuarter: string;
  value_musd: number;
  spend_musd: number;
  progress_pct: number;
}

export interface RoadmapMilestone {
  id: string;
  label: string;
  date: string;
  status: "Done" | "OnTrack" | "AtRisk";
  pillar: string;
}

export interface XMatrix {
  strategic: string[]; // L1
  tactical: string[]; // L2 projects
  kpis: string[]; // L2 KPIs
  owners: string[]; // L3
  correlation: number[][]; // matrix; 0/1/2/3 = none/weak/medium/strong
}

export interface Roadmap {
  pillars: RoadmapPillar[];
  initiatives: RoadmapInitiative[];
  milestones: RoadmapMilestone[];
  xmatrix: XMatrix;
  valueWaterfall: { stage: string; value_musd: number }[];
}

// ABOUT / methodology
export interface MethodNote {
  standard: string;
  scope: string;
  use: string;
}

// Root
export interface Seed {
  meta: Meta;
  kpis: Kpis;
  topLosses: TopLoss[];
  ytdTrend: YtdTrend[];
  unitHealth: UnitHealth[];
  assets: Asset[];
  criticalityMatrix: CriticalityCell[];
  twin: Twin;
  predictive: Predictive;
  fmea: Fmea;
  strategy: Strategy;
  roadmap: Roadmap;
  methodology: MethodNote[];
}
