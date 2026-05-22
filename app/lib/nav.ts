// Shared navigation array. Must live in a plain server module — never inside a
// 'use client' file, as the bundler corrupts inter-component imports.

export interface NavItem {
  href: string;
  label: string;
  eyebrow: string;
  group: "Strategic" | "Reliability" | "Technical" | "Operations" | "Methodology";
}

export const NAV: NavItem[] = [
  { href: "/", label: "Executive Cockpit", eyebrow: "01", group: "Strategic" },
  { href: "/roadmap", label: "Transformation Roadmap", eyebrow: "02", group: "Strategic" },
  { href: "/assets", label: "Asset Register & Criticality", eyebrow: "03", group: "Reliability" },
  { href: "/fmea", label: "FMEA · RCFA Workbench", eyebrow: "04", group: "Reliability" },
  { href: "/twin", label: "Digital Twin · CDU-1", eyebrow: "05", group: "Technical" },
  { href: "/predictive", label: "APM · Predictive Engine", eyebrow: "06", group: "Technical" },
  { href: "/strategy", label: "Maintenance Strategy", eyebrow: "07", group: "Operations" },
  { href: "/about", label: "Methodology & Stack", eyebrow: "08", group: "Methodology" },
];

export const NAV_GROUPS: NavItem["group"][] = [
  "Strategic",
  "Reliability",
  "Technical",
  "Operations",
  "Methodology",
];
