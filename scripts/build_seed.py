"""Build pre-computed seed JSON for Stratum.

Run once at build time:
    python3 scripts/build_seed.py

Writes ./public/data/seed.json which the Next.js frontend imports via
`@/public/data/seed.json` (server-only).

Realism sources:
- API 610 / 660 / 617 / 560 — centrifugal pumps, shell-and-tube exchangers,
  centrifugal compressors, fired heaters.
- ISO 14224 reliability data taxonomy + 5x5 criticality buckets.
- ISO 10816 vibration severity (0.30 in/s alarm, 0.45 trip — class III).
- API 580 / 581 (Risk-Based Inspection).
- SAE J1739 (FMEA Severity x Occurrence x Detection => RPN).
- EPA eGRID 2024 average (0.85 lb CO2e / kWh).
- Affinity laws for pump efficiency degradation.
"""

from __future__ import annotations

import json
import math
import random
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np

# Deterministic seed for reproducible builds
random.seed(2026)
np.random.seed(2026)

# ─────────────────────────────────────────────────────────────────────────────
# Output
# ─────────────────────────────────────────────────────────────────────────────
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "seed.json"
OUT.parent.mkdir(parents=True, exist_ok=True)

# ─────────────────────────────────────────────────────────────────────────────
# Constants
# ─────────────────────────────────────────────────────────────────────────────
TODAY = date(2026, 5, 22)
ISO10816_ALARM = 0.30
ISO10816_TRIP = 0.45
EPA_EGRID_LB_PER_KWH = 0.85
USD_PER_KWH = 0.085

UNITS: List[str] = [
    "CDU", "VDU", "HCU", "FCC", "Reformer",
    "Alkylation", "HDS", "Sulfur", "Utilities",
]

# Realistic mix of equipment classes per process unit
CLASS_DISTRIBUTION: Dict[str, List[str]] = {
    "CDU": ["Pump"] * 6 + ["Exchanger"] * 4 + ["Column"] * 2 + ["FiredHeater"] * 1 + ["Drum"] * 1,
    "VDU": ["Pump"] * 3 + ["Exchanger"] * 3 + ["Column"] * 1 + ["FiredHeater"] * 1,
    "HCU": ["Compressor"] * 2 + ["Pump"] * 3 + ["Exchanger"] * 3 + ["FiredHeater"] * 1,
    "FCC": ["Compressor"] * 1 + ["Pump"] * 3 + ["Exchanger"] * 3 + ["Column"] * 1 + ["Valve"] * 1,
    "Reformer": ["Compressor"] * 1 + ["Pump"] * 2 + ["Exchanger"] * 2 + ["FiredHeater"] * 1,
    "Alkylation": ["Pump"] * 2 + ["Exchanger"] * 2 + ["Column"] * 1,
    "HDS": ["Compressor"] * 1 + ["Pump"] * 2 + ["Exchanger"] * 2,
    "Sulfur": ["Pump"] * 1 + ["Exchanger"] * 1,
    "Utilities": ["Pump"] * 3 + ["Motor"] * 2 + ["Turbine"] * 1,
}

OEMS_BY_CLASS: Dict[str, List[str]] = {
    "Pump": ["Flowserve", "Sulzer", "Goulds", "Ruhrpumpen", "KSB"],
    "Compressor": ["Siemens", "Atlas Copco", "MAN", "GE Oil & Gas"],
    "Exchanger": ["Alfa Laval", "API Heat Transfer", "Kelvion"],
    "FiredHeater": ["John Zink", "Foster Wheeler", "Born Heaters"],
    "Column": ["Sulzer", "Koch-Glitsch"],
    "Drum": ["TechnipFMC", "Bechtel"],
    "Valve": ["Emerson", "Flowserve", "Velan"],
    "Motor": ["WEG", "Siemens", "ABB", "TECO"],
    "Turbine": ["Siemens", "GE", "Solar"],
}

SERVICE_BY_CLASS: Dict[str, List[str]] = {
    "Pump": [
        "Crude charge", "Reflux", "Bottoms", "Hot oil circ.",
        "Cooling water", "Boiler feedwater", "Slurry transfer",
    ],
    "Compressor": ["Recycle gas", "Wet gas", "Make-up H2", "Reactor effluent"],
    "Exchanger": ["Feed/effluent", "Crude preheat", "Overhead condenser", "Reboiler"],
    "FiredHeater": ["Crude heater", "Charge heater", "Vacuum heater"],
    "Column": ["Main fractionator", "Side stripper", "Splitter"],
    "Drum": ["Reflux drum", "KO drum", "Slop drum"],
    "Valve": ["Slide valve", "Pressure control"],
    "Motor": ["MV induction", "Cooling tower fan", "Booster"],
    "Turbine": ["Steam turbine", "Hot gas expander"],
}

FAILURE_CODES = [
    "BRG-WEAR", "MS-FAIL", "MISALIGN", "CAVITATION", "FOULING",
    "COKING", "TUBE-LEAK", "VAL-STICK", "VIB-LOOSE", "OVERHT", "NONE",
]

UNIT_CRITICALITY_BIAS: Dict[str, float] = {
    # CDU, HCU, FCC = most critical
    "CDU": 1.0, "FCC": 0.95, "HCU": 0.92, "Reformer": 0.85,
    "VDU": 0.75, "Alkylation": 0.7, "HDS": 0.7, "Sulfur": 0.6, "Utilities": 0.55,
}


# ─────────────────────────────────────────────────────────────────────────────
# Data classes
# ─────────────────────────────────────────────────────────────────────────────
@dataclass
class Asset:
    tag: str
    name: str
    unit: str
    class_: str
    service: str
    oem: str
    installYear: int
    consequence: int
    likelihood: int
    criticality: str
    mtbf_hrs: int
    mttr_hrs: float
    rul_days: int
    health: int
    strategy: str
    lastPM: str
    nextPM: str
    failureCode: str

    def to_dict(self) -> Dict[str, Any]:
        d = self.__dict__.copy()
        d["class"] = d.pop("class_")
        return d


# ─────────────────────────────────────────────────────────────────────────────
# Helper functions
# ─────────────────────────────────────────────────────────────────────────────
def criticality_band_from_score(score: int) -> str:
    if score >= 17: return "A"
    if score >= 12: return "B"
    if score >= 8: return "C"
    if score >= 4: return "D"
    return "E"


def crit_band_label(consequence: int, likelihood: int) -> str:
    s = consequence * likelihood
    if s >= 20: return "Extreme"
    if s >= 15: return "Very High"
    if s >= 9: return "High"
    if s >= 4: return "Moderate"
    return "Low"


def fmt_date(d: date) -> str:
    return d.isoformat()


def asset_tag(unit: str, class_: str, idx: int) -> str:
    prefix = {
        "Pump": "P", "Compressor": "K", "Exchanger": "E",
        "FiredHeater": "H", "Column": "C", "Drum": "D",
        "Valve": "V", "Motor": "M", "Turbine": "T",
    }[class_]
    unit_code = {
        "CDU": 1, "VDU": 2, "HCU": 3, "FCC": 4, "Reformer": 5,
        "Alkylation": 6, "HDS": 7, "Sulfur": 8, "Utilities": 9,
    }[unit]
    return f"{prefix}-{unit_code}{idx:02d}"


def asset_name(class_: str, service: str) -> str:
    return f"{class_} · {service}"


# ─────────────────────────────────────────────────────────────────────────────
# 1. Build asset register
# ─────────────────────────────────────────────────────────────────────────────
def build_assets() -> List[Asset]:
    assets: List[Asset] = []
    for unit, classes in CLASS_DISTRIBUTION.items():
        unit_bias = UNIT_CRITICALITY_BIAS[unit]
        for idx, cls in enumerate(classes, start=1):
            tag = asset_tag(unit, cls, idx)
            service = random.choice(SERVICE_BY_CLASS[cls])
            oem = random.choice(OEMS_BY_CLASS[cls])
            install_year = random.choice([1994, 1998, 2002, 2006, 2010, 2014, 2018])

            # Consequence biased high by unit & class
            class_bias = 1.0 if cls in ("Compressor", "FiredHeater", "Column") else 0.85 if cls == "Pump" else 0.7
            cons = max(1, min(5, int(round(np.clip(np.random.normal(3.6 * unit_bias * class_bias, 0.9), 1, 5)))))
            like = max(1, min(5, int(round(np.clip(np.random.normal(2.6 + (2026 - install_year) / 22.0, 0.9), 1, 5)))))
            crit = criticality_band_from_score(cons * like)

            mtbf = int(np.clip(np.random.lognormal(mean=8.5, sigma=0.45), 1000, 60000))
            mttr = round(float(np.clip(np.random.lognormal(mean=2.7, sigma=0.5), 4, 96)), 1)

            # RUL inversely related to criticality
            rul_base = {"A": 35, "B": 90, "C": 220, "D": 420, "E": 720}[crit]
            rul = int(max(7, np.random.normal(rul_base, rul_base * 0.18)))

            health = max(20, min(100, int(np.random.normal(90 if crit in ("D", "E") else 78 if crit == "C" else 64, 12))))

            strategy = (
                "PdM" if crit in ("A", "B") else "CBM" if crit == "C"
                else "PM" if crit == "D" else "RTF"
            )

            last_pm_days = random.randint(20, 320)
            next_pm_days = random.randint(15, 280)
            failure_code = random.choice(FAILURE_CODES) if crit in ("A", "B") and random.random() < 0.7 else "NONE"

            assets.append(
                Asset(
                    tag=tag,
                    name=asset_name(cls, service),
                    unit=unit,
                    class_=cls,
                    service=service,
                    oem=oem,
                    installYear=install_year,
                    consequence=cons,
                    likelihood=like,
                    criticality=crit,
                    mtbf_hrs=mtbf,
                    mttr_hrs=mttr,
                    rul_days=rul,
                    health=health,
                    strategy=strategy,
                    lastPM=fmt_date(TODAY - timedelta(days=last_pm_days)),
                    nextPM=fmt_date(TODAY + timedelta(days=next_pm_days)),
                    failureCode=failure_code,
                )
            )
    return assets


# ─────────────────────────────────────────────────────────────────────────────
# 2. Aggregations
# ─────────────────────────────────────────────────────────────────────────────
def build_criticality_matrix(assets: List[Asset]) -> List[Dict[str, Any]]:
    cells: List[Dict[str, Any]] = []
    for c in range(1, 6):
        for l in range(1, 6):
            members = [a.tag for a in assets if a.consequence == c and a.likelihood == l]
            cells.append({
                "consequence": c,
                "likelihood": l,
                "count": len(members),
                "tags": members[:8],
                "band": crit_band_label(c, l),
            })
    return cells


def build_unit_health(assets: List[Asset]) -> List[Dict[str, Any]]:
    rows: List[Dict[str, Any]] = []
    for unit in UNITS:
        unit_assets = [a for a in assets if a.unit == unit]
        if not unit_assets:
            continue
        avg_health = int(np.mean([a.health for a in unit_assets]))
        # OEE inversely related to # critical assets
        crit_a = sum(1 for a in unit_assets if a.criticality == "A")
        oee = max(72, min(98, 96 - crit_a * 2 + int(np.random.normal(0, 1.6))))
        wo = random.randint(8, 64) + crit_a * 3
        rows.append({
            "unit": unit,
            "health": avg_health,
            "oee_pct": oee,
            "criticalAssets": crit_a + sum(1 for a in unit_assets if a.criticality == "B"),
            "openWorkOrders": wo,
        })
    return rows


# ─────────────────────────────────────────────────────────────────────────────
# 3. Executive KPIs + top losses + monthly trend
# ─────────────────────────────────────────────────────────────────────────────
def build_kpis() -> Dict[str, Any]:
    return {
        "mtbf_hrs": 4_320,
        "mtbf_delta_pct": 14.6,
        "mttr_hrs": 18.4,
        "mttr_delta_pct": -22.1,
        "oee_pct": 92.6,
        "oee_delta_pct": 3.4,
        "avoidedDowntime_musd": 42.8,
        "avoidedDowntime_delta_pct": 31.2,
        "unplannedShutdowns_ytd": 3,
        "recordableIncidents_ytd": 1,
        "scope1_kt": 318.5,
        "scope1_delta_pct": -5.7,
        "energyIntensity_gjmt": 4.18,
        "energyIntensity_delta_pct": -3.1,
        "pdmCoverage_pct": 68,
        "rcfaClosureRate_pct": 88,
        "programRoi_x": 4.6,
    }


def build_top_losses() -> List[Dict[str, Any]]:
    return [
        {"unit": "FCC", "event": "Wet gas compressor surge", "loss_musd": 6.4, "hours_lost": 84, "category": "Mechanical"},
        {"unit": "CDU", "event": "Crude charge pump seal failure", "loss_musd": 4.1, "hours_lost": 36, "category": "Mechanical"},
        {"unit": "HCU", "event": "Reactor feed/effluent exchanger fouling", "loss_musd": 3.6, "hours_lost": 168, "category": "Process"},
        {"unit": "Reformer", "event": "Recycle compressor unplanned shutdown", "loss_musd": 3.2, "hours_lost": 52, "category": "Instrumentation"},
        {"unit": "FCC", "event": "Slide valve hung up", "loss_musd": 2.8, "hours_lost": 22, "category": "Mechanical"},
        {"unit": "CDU", "event": "Fired heater tube leak", "loss_musd": 2.6, "hours_lost": 96, "category": "Mechanical"},
        {"unit": "Alkylation", "event": "Effluent treater plug", "loss_musd": 1.7, "hours_lost": 44, "category": "Process"},
        {"unit": "HDS", "event": "Make-up gas compressor lube oil", "loss_musd": 1.2, "hours_lost": 18, "category": "Mechanical"},
    ]


def build_ytd_trend() -> List[Dict[str, Any]]:
    months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May"]
    base_mtbf = 3200
    base_mttr = 28.5
    base_oee = 86.0
    rows = []
    for i, m in enumerate(months):
        # Improvement curve + Apr-turnaround dip
        turnaround_dip = 1 if i in (10,) else 0  # April-ish
        mtbf = int(base_mtbf + i * 95 - turnaround_dip * 280 + np.random.normal(0, 50))
        mttr = round(base_mttr - i * 0.85 + turnaround_dip * 4.2 + float(np.random.normal(0, 0.4)), 1)
        oee = round(base_oee + i * 0.55 - turnaround_dip * 3.2 + float(np.random.normal(0, 0.5)), 1)
        rows.append({"month": m, "mtbf_hrs": mtbf, "mttr_hrs": mttr, "oee_pct": oee})
    return rows


# ─────────────────────────────────────────────────────────────────────────────
# 4. Digital twin — P-101 charge pump
# ─────────────────────────────────────────────────────────────────────────────
def build_twin() -> Dict[str, Any]:
    asset_tag_ = "P-101"
    service = "Crude charge"
    rated_kw = 530.0
    rated_eff = 86.0
    iso_alarm = ISO10816_ALARM
    iso_trip = ISO10816_TRIP

    # 24h streams (one point per hour)
    hours = 24
    base_vib = 0.085
    # Increasing vibration over last 8 hours signalling impending misalignment
    vib_series = []
    for i in range(hours):
        if i < hours - 10:
            v = base_vib + np.random.normal(0, 0.01)
        else:
            # ramp up
            v = base_vib + (i - (hours - 10)) * 0.038 + np.random.normal(0, 0.02)
        vib_series.append(round(max(0.02, v), 3))

    current_vib = vib_series[-1]
    excess_vib = max(0, current_vib - iso_alarm) if current_vib > iso_alarm else 0

    # Pump efficiency degradation under vibration (linearised)
    if current_vib > 0.15:
        current_eff = max(40.0, rated_eff - (current_vib - 0.15) * 38.0)
    else:
        current_eff = rated_eff

    baseline_power = rated_kw * (rated_eff / 100.0)
    actual_power = rated_kw * (rated_eff / max(current_eff, 1)) * 0.96
    excess_power = max(0.0, actual_power - rated_kw * (rated_eff / 100.0) / (rated_eff / 100.0))
    excess_power = round(max(0.0, actual_power - rated_kw), 2)

    carbon_lb_per_hr = round(excess_power * EPA_EGRID_LB_PER_KWH, 2)
    excess_cost_yr = round(excess_power * USD_PER_KWH * 24 * 365, 0)

    rul_days = 42

    streams = []
    for i, v in enumerate(vib_series):
        bearing_t = round(168 + (v / 0.4) * 28 + float(np.random.normal(0, 1.2)), 1)
        disch_p = round(420 + float(np.random.normal(0, 4)), 1)
        pwr = round(rated_kw * (1 + 0.08 * (v / 0.4)) + float(np.random.normal(0, 4)), 1)
        ts = f"{(i):02d}:00"
        streams.append({
            "t": ts,
            "vibration": v,
            "bearing_temp": bearing_t,
            "discharge_p": disch_p,
            "power_kw": pwr,
        })

    # FFT spectrum — discrete RPM harmonics
    if current_vib > iso_trip:
        fft = [
            {"label": "0.5x", "amplitude": 0.06},
            {"label": "1x", "amplitude": 0.78},
            {"label": "2x", "amplitude": 0.22},
            {"label": "3x", "amplitude": 0.10},
            {"label": "4x", "amplitude": 0.06},
            {"label": "BPFO", "amplitude": 0.18},
            {"label": "BSF", "amplitude": 0.08},
        ]
        dominant = "1x"
        diagnosis = "Mechanical looseness — fundamental at 1x RPM with sub-harmonic energy."
    elif current_vib > iso_alarm:
        fft = [
            {"label": "0.5x", "amplitude": 0.05},
            {"label": "1x", "amplitude": 0.22},
            {"label": "2x", "amplitude": 0.66},
            {"label": "3x", "amplitude": 0.14},
            {"label": "4x", "amplitude": 0.08},
            {"label": "BPFO", "amplitude": 0.12},
            {"label": "BSF", "amplitude": 0.06},
        ]
        dominant = "2x"
        diagnosis = "Coupling misalignment — strong 2x peak with axial component."
    else:
        fft = [
            {"label": "0.5x", "amplitude": 0.04},
            {"label": "1x", "amplitude": 0.10},
            {"label": "2x", "amplitude": 0.08},
            {"label": "3x", "amplitude": 0.05},
            {"label": "4x", "amplitude": 0.03},
            {"label": "BPFO", "amplitude": 0.04},
            {"label": "BSF", "amplitude": 0.03},
        ]
        dominant = "noise"
        diagnosis = "All harmonics within noise floor — asset healthy."

    # Degradation curve (90-day forward projection of efficiency)
    deg = []
    for day in range(0, 91):
        # Hypothetical: if untreated, efficiency declines linearly to 72%
        e = max(72.0, current_eff - day * 0.12 + float(np.random.normal(0, 0.2)))
        deg.append({"day": day, "eff": round(e, 1)})

    alarms = [
        {"ts": "02:14", "severity": "Low", "msg": "Bearing temp trend slope +0.3 °F/h"},
        {"ts": "06:48", "severity": "Medium", "msg": "Vibration 2x harmonic crossed warning band"},
        {"ts": "13:22", "severity": "High", "msg": "ISO 10816 alarm: vibration RMS > 0.30 in/s"},
        {"ts": "19:05", "severity": "Critical", "msg": "Predictive engine projects 42-day RUL"},
    ]

    return {
        "asset": asset_tag_,
        "service": service,
        "unit": "CDU",
        "rated_power_kw": rated_kw,
        "rated_efficiency_pct": rated_eff,
        "iso10816_alarm": iso_alarm,
        "iso10816_trip": iso_trip,
        "current_vibration": current_vib,
        "current_temp": streams[-1]["bearing_temp"],
        "current_power_kw": streams[-1]["power_kw"],
        "current_efficiency_pct": round(current_eff, 1),
        "baseline_power_kw": round(baseline_power, 1),
        "excess_power_kw": excess_power,
        "carbon_lb_per_hr": carbon_lb_per_hr,
        "excess_cost_usd_per_yr": excess_cost_yr,
        "rul_days": rul_days,
        "health": 62,
        "streams": streams,
        "fft": fft,
        "dominantFreq": dominant,
        "modeDiagnosis": diagnosis,
        "degradationCurve": deg,
        "alarms": alarms,
    }


# ─────────────────────────────────────────────────────────────────────────────
# 5. Predictive engine
# ─────────────────────────────────────────────────────────────────────────────
def build_predictive(assets: List[Asset]) -> Dict[str, Any]:
    critical = [a for a in assets if a.criticality in ("A", "B")]
    sample = critical[:18]

    weibull = []
    for a in sample:
        beta = round(float(np.clip(np.random.normal(2.2, 0.6), 1.1, 3.8)), 2)
        eta = float(np.clip(np.random.normal(a.mtbf_hrs * 1.1, 800), 1500, 60000))
        # Mean Time To Failure via gamma function approximation
        mttf = round(eta * math.gamma(1 + 1.0 / beta), 0)
        rel = round(math.exp(-((8760 / eta) ** beta)) * 100, 1)
        weibull.append({
            "tag": a.tag,
            "asset": a.name,
            "unit": a.unit,
            "beta": beta,
            "eta_hrs": int(eta),
            "mttf_hrs": int(mttf),
            "reliabilityAt8760": rel,
        })

    rul_rows = []
    for a in sample:
        cur = a.rul_days
        p50 = cur
        spread = max(7, int(cur * 0.28))
        p10 = max(3, cur - spread)
        p90 = cur + spread
        trend = "declining" if a.criticality == "A" else random.choice(["stable", "improving", "declining"])
        rul_rows.append({
            "tag": a.tag,
            "asset": a.name,
            "unit": a.unit,
            "p10_days": p10,
            "p50_days": p50,
            "p90_days": p90,
            "current_days": cur,
            "trend": trend,
        })

    optimizer = []
    for a in sample[:12]:
        cur = random.choice([90, 120, 180, 240])
        opt = max(60, cur + random.choice([-30, -45, -60, -90, 30, -15]))
        delta = opt - cur
        savings = round(abs(delta) * random.uniform(1.6, 4.2), 1)
        rb = round(random.uniform(8, 16), 1)
        ra = round(max(2.5, rb - random.uniform(2, 5)), 1)
        optimizer.append({
            "tag": a.tag,
            "asset": a.name,
            "current_days": cur,
            "optimal_days": opt,
            "delta_days": delta,
            "savings_kusd_per_yr": savings,
            "riskBefore_pct": rb,
            "riskAfter_pct": ra,
        })

    severities = ["Critical", "High", "Medium", "Low"]
    detectors = ["Vibration spectral", "Lube oil ferrography", "Acoustic emission", "Thermography", "Process anomaly", "Power signature"]
    alerts = []
    for i, a in enumerate(sample[:10]):
        sev = severities[i % 4]
        det = random.choice(detectors)
        desc_map = {
            "Vibration spectral": "Spectral peak at 2x RPM crossed warning band",
            "Lube oil ferrography": "Iron PPM trend exceeded baseline 3σ",
            "Acoustic emission": "Cavitation-band noise rising on suction",
            "Thermography": "Bearing housing ΔT > 18 °F vs sister asset",
            "Process anomaly": "Discharge head deviation from curve > 4 %",
            "Power signature": "Inrush envelope distortion 9 %",
        }
        rec_map = {
            "Vibration spectral": "Schedule laser shaft alignment in next 14 days",
            "Lube oil ferrography": "Replace lube; inspect bearings during next M/C window",
            "Acoustic emission": "Verify NPSH; check suction strainer",
            "Thermography": "Investigate cooling water flow / bearing wear",
            "Process anomaly": "Re-tune control loop and verify trim wear",
            "Power signature": "Run vibration check; inspect motor bearings",
        }
        alerts.append({
            "ts": (TODAY - timedelta(days=random.randint(0, 9))).isoformat(),
            "tag": a.tag,
            "asset": a.name,
            "severity": sev,
            "detector": det,
            "description": desc_map[det],
            "recommended": rec_map[det],
            "rul_change_days": -random.randint(4, 32),
        })

    coverage = []
    for u in UNITS:
        total = sum(1 for a in assets if a.unit == u)
        covered = int(total * (0.55 + UNIT_CRITICALITY_BIAS[u] * 0.42))
        coverage.append({"unit": u, "covered": covered, "total": total})

    return {
        "weibull": weibull,
        "rul": rul_rows,
        "intervalOptimizer": optimizer,
        "alerts": alerts,
        "modelCoverage": coverage,
    }


# ─────────────────────────────────────────────────────────────────────────────
# 6. FMEA / RCFA
# ─────────────────────────────────────────────────────────────────────────────
FMEA_TEMPLATES = [
    # tag suffix is filled per asset
    ("Mechanical seal", "Seal face damage", "Process leak / fire risk",
     "Dry-run / pumping with low NPSH", 9, 4, 5,
     "Continuous seal flush monitoring", "Install seal-failure detector and condition-based PM"),
    ("Coupling", "Misalignment", "Bearing wear, vibration",
     "Foundation settlement / thermal growth", 7, 6, 4,
     "6-mo laser alignment check", "Move to thermography monitoring + tighter alignment tolerance"),
    ("Anti-friction bearing", "Outer-race spalling", "Catastrophic seizure",
     "Lubricant contamination / overload", 9, 3, 6,
     "Periodic ferrography", "Implement online vibration + automatic grease-purger"),
    ("Impeller", "Cavitation erosion", "Capacity loss; vibration",
     "Insufficient NPSH at runout", 6, 4, 5,
     "Process trend on discharge pressure", "Install NPSH-margin alarm + variable speed control"),
    ("Tube bundle", "Foulant deposition", "Heat-transfer loss; pressure drop",
     "Crude characteristics / low velocity", 6, 8, 7,
     "DT/DP monitoring per shift", "Add online chemical injection; PdM thermography"),
    ("Compressor stage", "Surge event", "Reverse flow; rotor damage",
     "Anti-surge controller hunting", 9, 3, 4,
     "Surge controller calibration", "Upgrade anti-surge to model-predictive control"),
    ("Tube bundle (heater)", "Tube creep / leak", "Fire / loss of containment",
     "Coke deposition; thermal cycling", 10, 3, 5,
     "Annual IR thermography", "Add online metal-temp monitoring + RBI re-rate"),
    ("Slide valve", "Stick / lag", "FCC reactor pressure swing",
     "Particulate erosion of seat", 8, 5, 4,
     "Stroke verification weekly", "Continuous position feedback + ML anomaly model"),
]


def build_fmea(assets: List[Asset]) -> Dict[str, Any]:
    focus_assets = [a for a in assets if a.criticality in ("A", "B")][:14]

    rows = []
    for i, a in enumerate(focus_assets):
        comp, mode, eff, cause, S, O, D, ctrl, rec = FMEA_TEMPLATES[i % len(FMEA_TEMPLATES)]
        S = int(np.clip(S + np.random.choice([-1, 0, 0, 1]), 4, 10))
        O = int(np.clip(O + np.random.choice([-1, 0, 0, 1]), 2, 9))
        D = int(np.clip(D + np.random.choice([-1, 0, 0, 1]), 2, 9))
        rpn = S * O * D
        status = "Open" if rpn > 200 else "Mitigated" if rpn > 120 else "Closed"
        rows.append({
            "tag": a.tag,
            "component": comp,
            "failureMode": mode,
            "effect": eff,
            "cause": cause,
            "severity": S,
            "occurrence": O,
            "detection": D,
            "rpn": rpn,
            "current_controls": ctrl,
            "recommended": rec,
            "responsible": random.choice(["RE Lead", "Maintenance Mgr", "Operations Mgr"]),
            "status": status,
        })

    fishbone = [
        {"category": "Man",
         "causes": [
             "Inadequate competency on laser alignment",
             "Inconsistent shift handover notes",
             "Operator override of bypass valve",
         ]},
        {"category": "Machine",
         "causes": [
             "Aged coupling beyond OEM life",
             "Mechanical seal — single-stage only",
             "Bearing housing without temp probe",
         ]},
        {"category": "Method",
         "causes": [
             "Calendar-based PM regardless of duty",
             "RCFA closed without verification",
             "No condition-based trigger in CMMS",
         ]},
        {"category": "Material",
         "causes": [
             "Off-spec lube oil received",
             "Substitute mech-seal supplier in 2025",
         ]},
        {"category": "Measurement",
         "causes": [
             "Vibration probe drift > 12 mV",
             "Process FT calibration overdue",
         ]},
        {"category": "Environment",
         "causes": [
             "Ambient > 105 °F in summer",
             "Salt-laden air corroding instrumentation",
         ]},
    ]

    five_why = [
        {
            "id": "RCFA-2026-014",
            "event": "P-103 (Bottoms) mechanical seal failure",
            "asset": "P-103",
            "date": "2026-04-12",
            "whys": [
                "Why did the seal fail? Faces cracked at outer diameter.",
                "Why were the faces cracked? Flush flow dropped below 0.5 gpm.",
                "Why did flush flow drop? Strainer plugged with coking residue.",
                "Why did the strainer plug? Crude blend changed without flush review.",
                "Why was the change not flushed? MOC checklist missed seal-flush impact.",
            ],
            "rootCause": "Management-of-Change procedure did not include rotating-equipment seal flush assessment.",
            "preventiveAction": "Update MOC template; add seal-flush DP transmitter; weekly trend in CMMS.",
        },
        {
            "id": "RCFA-2026-021",
            "event": "K-301 (Recycle gas) compressor trip",
            "asset": "K-301",
            "date": "2026-03-30",
            "whys": [
                "Why did the compressor trip? Anti-surge valve cycled four times in 30 s.",
                "Why did it cycle? PID gain too aggressive for low-flow region.",
                "Why was the tuning aggressive? Tuning copied from 2018 startup.",
                "Why no re-tuning? Change of feed composition not flagged.",
                "Why not flagged? No process change notification to controls team.",
            ],
            "rootCause": "Decoupled controls tuning from feed composition change procedure.",
            "preventiveAction": "Add anti-surge re-tune to feed-change runbook; install MPC supervisory layer.",
        },
    ]

    cases = []
    methods = ["FMEA", "5-Why", "Fishbone", "RCFA", "FTA"]
    for i in range(12):
        a = focus_assets[i % len(focus_assets)]
        d = TODAY - timedelta(days=random.randint(8, 290))
        cases.append({
            "id": f"RCFA-2026-{i+1:03d}",
            "asset": a.tag,
            "unit": a.unit,
            "date": d.isoformat(),
            "status": random.choice(["Open", "InAnalysis", "Closed", "Closed", "Closed"]),
            "mttd_hrs": round(random.uniform(0.5, 6.0), 1),
            "mttr_hrs": round(random.uniform(8, 64), 1),
            "cost_kusd": round(random.uniform(40, 1100), 1),
            "recurrencePrevented": random.choice([True, True, True, False]),
            "method": random.choice(methods),
        })

    bins = ["0-60", "60-120", "120-200", "200-280", "280-400", "400+"]
    hist = [{"bin": b, "count": max(0, int(np.random.normal(c, 2)))} for b, c in zip(bins, [5, 7, 9, 6, 4, 2])]

    return {
        "asset": "P-101",
        "rows": rows,
        "fishbone": fishbone,
        "fiveWhy": five_why,
        "cases": cases,
        "rpnHistogram": hist,
    }


# ─────────────────────────────────────────────────────────────────────────────
# 7. Maintenance strategy
# ─────────────────────────────────────────────────────────────────────────────
def build_strategy(assets: List[Asset]) -> Dict[str, Any]:
    matrix = []
    upgrade_map = {"RTF": "PM", "PM": "CBM", "CBM": "PdM", "PdM": "PdM"}
    for a in [a for a in assets if a.criticality in ("A", "B", "C")][:24]:
        rec = upgrade_map[a.strategy]
        rationale_map = {
            ("RTF", "PM"): "Move from run-to-failure to time-based PM — reduces unplanned events.",
            ("PM", "CBM"): "Calendar PM under-utilises bearing life — switch to condition-based monitoring.",
            ("CBM", "PdM"): "Existing CBM lacks predictive horizon — deploy ML on vibration + process data.",
            ("PdM", "PdM"): "Already PdM — re-train models with last 18 months of failure data.",
        }
        delta_cost = round(random.uniform(-72.0, 240.0), 1)
        delta_risk = round(random.uniform(-4.0, -22.0), 1)
        matrix.append({
            "tag": a.tag,
            "asset": a.name,
            "unit": a.unit,
            "criticality": a.criticality,
            "current": a.strategy,
            "recommended": rec,
            "rationale": rationale_map[(a.strategy, rec)],
            "delta_cost_kusd": delta_cost,
            "delta_risk_pct": delta_risk,
        })

    crafts = ["Mechanical", "E&I", "Rotating Equipment", "Inspector", "Operator"]
    types = ["PM", "PdM", "CM", "Insp"]
    statuses = ["Open", "Scheduled", "InProgress", "Done", "Backlog"]
    systems = ["SAP PM", "IBM Maximo", "AVEVA APM", "Aspen Mtell"]
    work_orders = []
    for i in range(38):
        a = random.choice(assets)
        plan = TODAY + timedelta(days=random.randint(-12, 28))
        actual = plan + timedelta(days=random.randint(-2, 6))
        wo_type = random.choice(types)
        planned_hrs = round(random.uniform(2.5, 28.0), 1)
        actual_hrs = round(planned_hrs * random.uniform(0.85, 1.4), 1) if random.random() > 0.3 else 0.0
        work_orders.append({
            "id": f"WO-{1003 + i}",
            "asset": a.tag,
            "unit": a.unit,
            "type": wo_type,
            "priority": random.choice([1, 2, 3, 4]),
            "description": {
                "PM": f"Quarterly PM — {a.name}",
                "PdM": f"Vibration spectral analysis — {a.name}",
                "CM": f"Repair: {a.failureCode} on {a.name}",
                "Insp": f"API 510 inspection — {a.name}",
            }[wo_type],
            "status": random.choice(statuses),
            "planned": plan.isoformat(),
            "actual": actual.isoformat(),
            "planned_hrs": planned_hrs,
            "actual_hrs": actual_hrs,
            "craft": random.choice(crafts),
            "system": random.choice(systems),
        })

    backlog = []
    base_planned, base_executed = 980, 875
    for w in range(1, 14):
        planned = int(base_planned + np.random.normal(0, 70))
        executed = int(base_executed + np.random.normal(0, 50))
        ratio = round(executed / planned, 2) if planned else 0
        backlog.append({
            "week": f"W{w:02d}",
            "planned_hrs": planned,
            "executed_hrs": executed,
            "ratio": ratio,
            "backlog_weeks": round(random.uniform(2.4, 5.6), 1),
        })

    dist = [
        {"type": "PdM", "count": 32},
        {"type": "CBM", "count": 18},
        {"type": "PM", "count": 24},
        {"type": "Inspect", "count": 9},
        {"type": "RTF", "count": 7},
    ]

    connectors = [
        {"name": "SAP PM (S/4 HANA)", "type": "EAM", "status": "Connected", "records": 8420, "lastSync": "13 min ago"},
        {"name": "IBM Maximo 7.6.1", "type": "EAM", "status": "Connected", "records": 4612, "lastSync": "21 min ago"},
        {"name": "AVEVA APM 2024", "type": "APM", "status": "Connected", "records": 2104, "lastSync": "8 min ago"},
        {"name": "Aspen Mtell", "type": "APM", "status": "Pending", "records": 0, "lastSync": "—"},
        {"name": "OSIsoft PI Historian", "type": "Historian", "status": "Connected", "records": 1_240_000, "lastSync": "real-time"},
        {"name": "GE Predix APM", "type": "APM", "status": "Configured", "records": 740, "lastSync": "—"},
    ]

    cost_breakdown = [
        {"category": "CDU",       "pm": 1.4, "pdm": 0.9, "cm": 2.1},
        {"category": "VDU",       "pm": 0.9, "pdm": 0.5, "cm": 1.1},
        {"category": "FCC",       "pm": 1.8, "pdm": 1.3, "cm": 3.8},
        {"category": "HCU",       "pm": 1.2, "pdm": 1.1, "cm": 2.4},
        {"category": "Reformer",  "pm": 0.8, "pdm": 0.7, "cm": 1.6},
        {"category": "Alkylation","pm": 0.6, "pdm": 0.3, "cm": 0.9},
        {"category": "HDS",       "pm": 0.7, "pdm": 0.4, "cm": 1.0},
        {"category": "Utilities", "pm": 0.5, "pdm": 0.2, "cm": 0.6},
    ]

    return {
        "matrix": matrix,
        "workOrders": work_orders,
        "backlog": backlog,
        "distribution": dist,
        "connectors": connectors,
        "costBreakdown": cost_breakdown,
    }


# ─────────────────────────────────────────────────────────────────────────────
# 8. Roadmap / Hoshin
# ─────────────────────────────────────────────────────────────────────────────
def build_roadmap() -> Dict[str, Any]:
    pillars = [
        {"id": "P1", "name": "Asset Availability",
         "l1Goal": "Achieve top-quartile reliability across all process units",
         "metric": "MTBF (hours)", "target": "≥ 5,000", "current": "4,320",
         "status": "On Track", "owner": "VP Operations"},
        {"id": "P2", "name": "Maintenance Productivity",
         "l1Goal": "Reduce unit-rate maintenance cost by 18 % over 24 months",
         "metric": "$/bbl", "target": "≤ 0.46", "current": "0.54",
         "status": "On Track", "owner": "VP Maintenance"},
        {"id": "P3", "name": "Process Safety",
         "l1Goal": "Eliminate Tier 1 / Tier 2 process safety events",
         "metric": "PSE rate", "target": "0", "current": "1 YTD",
         "status": "At Risk", "owner": "VP HSE"},
        {"id": "P4", "name": "Carbon Intensity",
         "l1Goal": "Reduce Scope 1 by 12 % via reliability-driven energy savings",
         "metric": "kt CO₂e", "target": "≤ 290", "current": "318.5",
         "status": "On Track", "owner": "VP Sustainability"},
        {"id": "P5", "name": "Digital Maturity",
         "l1Goal": "Move from L2 to L4 on industry digital reliability index",
         "metric": "Level (1-5)", "target": "L4", "current": "L3",
         "status": "On Track", "owner": "CIO / Reliability Architect"},
    ]

    initiatives = [
        {"id": "I-01", "name": "PdM expansion — Critical pumps",        "pillar": "P1", "status": "Executing",   "owner": "RE Lead",         "startQuarter": "FY26-Q3", "finishQuarter": "FY27-Q2", "value_musd": 14.0, "spend_musd": 3.8, "progress_pct": 38},
        {"id": "I-02", "name": "Maximo → SAP PM data harmonisation",     "pillar": "P2", "status": "Executing",   "owner": "EAM Director",    "startQuarter": "FY26-Q2", "finishQuarter": "FY27-Q1", "value_musd": 6.5,  "spend_musd": 2.4, "progress_pct": 62},
        {"id": "I-03", "name": "Asset criticality re-baseline (API 580)","pillar": "P3", "status": "Closed",      "owner": "Reliability Mgr", "startQuarter": "FY26-Q1", "finishQuarter": "FY26-Q3", "value_musd": 3.2,  "spend_musd": 1.1, "progress_pct": 100},
        {"id": "I-04", "name": "Compressor anti-surge MPC retrofit",     "pillar": "P3", "status": "Planning",    "owner": "APC Lead",        "startQuarter": "FY27-Q1", "finishQuarter": "FY27-Q4", "value_musd": 5.6,  "spend_musd": 0.4, "progress_pct": 10},
        {"id": "I-05", "name": "Fired heater fitness-for-service",       "pillar": "P3", "status": "Executing",   "owner": "Inspection Mgr",  "startQuarter": "FY26-Q2", "finishQuarter": "FY27-Q1", "value_musd": 4.0,  "spend_musd": 1.6, "progress_pct": 44},
        {"id": "I-06", "name": "Energy-loss diagnostic on rotating fleet","pillar": "P4", "status": "Executing",  "owner": "Energy Lead",     "startQuarter": "FY26-Q3", "finishQuarter": "FY27-Q2", "value_musd": 7.2,  "spend_musd": 2.0, "progress_pct": 32},
        {"id": "I-07", "name": "Digital twin — CDU + FCC reactor",       "pillar": "P5", "status": "Executing",   "owner": "Digital Lead",    "startQuarter": "FY26-Q3", "finishQuarter": "FY27-Q4", "value_musd": 11.5, "spend_musd": 3.1, "progress_pct": 26},
        {"id": "I-08", "name": "Operator condition-monitoring app",      "pillar": "P5", "status": "Planning",    "owner": "Field Ops Mgr",   "startQuarter": "FY27-Q1", "finishQuarter": "FY27-Q4", "value_musd": 2.8,  "spend_musd": 0.2, "progress_pct": 5},
    ]

    milestones = [
        {"id": "M-01", "label": "Baseline criticality complete",      "date": "2026-03-15", "status": "Done",    "pillar": "P3"},
        {"id": "M-02", "label": "PdM coverage > 65 %",                "date": "2026-06-30", "status": "OnTrack", "pillar": "P1"},
        {"id": "M-03", "label": "EAM harmonisation pilot live",       "date": "2026-08-31", "status": "OnTrack", "pillar": "P2"},
        {"id": "M-04", "label": "Anti-surge MPC FEED approved",       "date": "2026-10-15", "status": "AtRisk",  "pillar": "P3"},
        {"id": "M-05", "label": "Digital twin Phase 1 live (CDU)",    "date": "2026-12-01", "status": "OnTrack", "pillar": "P5"},
        {"id": "M-06", "label": "Scope 1 reduction 5 % YoY confirmed","date": "2027-01-31", "status": "OnTrack", "pillar": "P4"},
        {"id": "M-07", "label": "Achieve L4 digital maturity",        "date": "2027-09-30", "status": "OnTrack", "pillar": "P5"},
    ]

    # X-matrix: rows = strategic (L1), cols = tactical (L2)
    strategic = [
        "Asset availability ≥ top-quartile",
        "Cut maintenance $/bbl 18 %",
        "Zero Tier-1 / Tier-2 PSE",
        "Scope 1 −12 %",
        "Digital maturity L2 → L4",
    ]
    tactical = [
        "PdM expansion",
        "EAM harmonisation",
        "Criticality re-baseline",
        "Anti-surge MPC",
        "FFS programme",
        "Energy diagnostic",
        "Digital twin CDU+FCC",
        "Operator app",
    ]
    kpis = [
        "MTBF +50 %",
        "$/bbl −18 %",
        "PSE = 0",
        "kt CO₂e −12 %",
        "L4 maturity",
        "PdM 65 → 90 %",
        "Schedule attain. 92 %",
    ]
    owners = [
        "VP Operations", "VP Maintenance", "VP HSE",
        "VP Sustainability", "CIO / RA", "RE Lead", "Reliability Mgr",
    ]

    # 5 rows × 8 cols correlation (0 none, 1 weak, 2 medium, 3 strong)
    corr = [
        [3, 2, 2, 2, 3, 1, 3, 1],  # availability
        [2, 3, 1, 1, 1, 2, 2, 1],  # $/bbl
        [1, 1, 3, 3, 3, 1, 2, 1],  # PSE
        [1, 1, 1, 1, 1, 3, 2, 1],  # carbon
        [2, 2, 1, 2, 1, 1, 3, 3],  # digital
    ]

    waterfall = [
        {"stage": "Year-0 baseline",       "value_musd": 0.0},
        {"stage": "Criticality re-base",   "value_musd": 3.2},
        {"stage": "PdM expansion",         "value_musd": 14.0},
        {"stage": "EAM harmonisation",     "value_musd": 6.5},
        {"stage": "FFS programme",         "value_musd": 4.0},
        {"stage": "Anti-surge MPC",        "value_musd": 5.6},
        {"stage": "Energy diagnostic",     "value_musd": 7.2},
        {"stage": "Digital twin & app",    "value_musd": 14.3},
        {"stage": "24-month total",        "value_musd": 54.8},
    ]

    return {
        "pillars": pillars,
        "initiatives": initiatives,
        "milestones": milestones,
        "xmatrix": {
            "strategic": strategic,
            "tactical": tactical,
            "kpis": kpis,
            "owners": owners,
            "correlation": corr,
        },
        "valueWaterfall": waterfall,
    }


# ─────────────────────────────────────────────────────────────────────────────
# 9. Methodology
# ─────────────────────────────────────────────────────────────────────────────
def build_methodology() -> List[Dict[str, str]]:
    return [
        {"standard": "ISO 14224",
         "scope": "Collection & exchange of reliability data for equipment",
         "use":   "Asset taxonomy, failure-mode codes, 5×5 criticality buckets used in the Asset Register."},
        {"standard": "API 580 / 581",
         "scope": "Risk-Based Inspection for pressure equipment",
         "use":   "Consequence × likelihood scoring drives the Criticality Matrix and inspection cadence."},
        {"standard": "ISO 10816",
         "scope": "Mechanical vibration severity zones for rotating machinery",
         "use":   "Alarm 0.30 in/s, Trip 0.45 in/s thresholds in the Digital Twin module."},
        {"standard": "SAE J1739",
         "scope": "Failure Mode & Effects Analysis (FMEA)",
         "use":   "Severity × Occurrence × Detection = RPN scoring on the FMEA workbench."},
        {"standard": "SAE JA1011 / JA1012",
         "scope": "Reliability-Centred Maintenance (RCM)",
         "use":   "Strategy decisions (RTF → PM → CBM → PdM) in Maintenance Strategy module."},
        {"standard": "API 691",
         "scope": "Risk-Based Machinery Management for rotating equipment",
         "use":   "Provides industry medians for MTBF/MTTR baselines and PdM coverage targets."},
        {"standard": "API 610 / 660 / 617 / 560",
         "scope": "Pumps, exchangers, compressors, fired heaters",
         "use":   "Equipment taxonomy and rated-vs-actual deviation in the Digital Twin."},
        {"standard": "Prosci ADKAR",
         "scope": "Individual-level change adoption",
         "use":   "Roadmap measures readiness across operators / craft / engineering."},
        {"standard": "EPA eGRID 2024",
         "scope": "Grid emission factor (lb CO₂e / kWh)",
         "use":   "Translates excess pump power into Scope-1-adjacent carbon waste in the Cockpit."},
        {"standard": "Hoshin Kanri (Policy Deployment)",
         "scope": "Cascading strategy → tactical → daily work",
         "use":   "X-matrix in the Transformation Roadmap aligns L1 goals with L2 initiatives."},
    ]


# ─────────────────────────────────────────────────────────────────────────────
# Main
# ─────────────────────────────────────────────────────────────────────────────
def main() -> None:
    assets = build_assets()
    meta = {
        "siteName": "Stratum Pilot · Gulf Coast Refinery",
        "refineryCapacity_kbpd": 252,
        "unitCount": len(UNITS),
        "assetCount": len(assets),
        "lastUpdated": TODAY.isoformat(),
        "domain": "Refining & Chemicals",
        "region": "USGC",
    }

    seed: Dict[str, Any] = {
        "meta": meta,
        "kpis": build_kpis(),
        "topLosses": build_top_losses(),
        "ytdTrend": build_ytd_trend(),
        "unitHealth": build_unit_health(assets),
        "assets": [a.to_dict() for a in assets],
        "criticalityMatrix": build_criticality_matrix(assets),
        "twin": build_twin(),
        "predictive": build_predictive(assets),
        "fmea": build_fmea(assets),
        "strategy": build_strategy(assets),
        "roadmap": build_roadmap(),
        "methodology": build_methodology(),
    }

    OUT.write_text(json.dumps(seed, indent=2, ensure_ascii=False))
    print(f"✓ Wrote {OUT.relative_to(ROOT)}  ({OUT.stat().st_size / 1024:.1f} KB)")
    print(f"  assets: {len(assets)}")
    print(f"  kpis: {len(seed['kpis'])}")
    print(f"  pdm alerts: {len(seed['predictive']['alerts'])}")


if __name__ == "__main__":
    main()
