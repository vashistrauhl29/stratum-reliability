"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, NAV_GROUPS, NavItem } from "@/app/lib/nav";

export function Sidebar() {
  const pathname = usePathname() || "/";

  const byGroup = NAV_GROUPS.map((g) => ({
    group: g,
    items: NAV.filter((n) => n.group === g),
  }));

  return (
    <aside
      style={{
        width: 280,
        flexShrink: 0,
        position: "sticky",
        top: 0,
        alignSelf: "flex-start",
        height: "100vh",
        overflowY: "auto",
        background: "var(--paper-shell)",
        borderRight: "1px solid var(--ink-200)",
        padding: "28px 22px 36px",
      }}
      className="hidden lg:flex flex-col gap-7"
    >
      <Link href="/" style={{ textDecoration: "none", color: "inherit" }}>
        <div className="flex items-baseline gap-2">
          <span
            className="t-2"
            style={{
              color: "var(--ink-900)",
              letterSpacing: "-0.02em",
              fontSize: 30,
              fontWeight: 500,
            }}
          >
            Stratum
          </span>
          <span className="mono-sm" style={{ color: "var(--ink-500)" }}>R-OS</span>
        </div>
        <p className="body-sm" style={{ marginTop: 4 }}>
          Reliability Operating System
        </p>
      </Link>

      <div className="flex flex-col gap-5">
        {byGroup.map((g) => (
          <div key={g.group} className="flex flex-col gap-1.5">
            <span
              className="eyebrow"
              style={{ paddingLeft: 4, color: "var(--ink-600)", fontSize: 10 }}
            >
              {g.group}
            </span>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 2 }}>
              {g.items.map((item: NavItem) => {
                const isActive = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "9px 12px",
                        borderRadius: 12,
                        textDecoration: "none",
                        background: isActive ? "var(--ink-900)" : "transparent",
                        color: isActive ? "var(--paper)" : "var(--ink-800)",
                        fontSize: 13.5,
                        fontWeight: isActive ? 500 : 400,
                        transition: "background 120ms ease",
                      }}
                    >
                      <span>{item.label}</span>
                      <span
                        className="mono-sm"
                        style={{
                          color: isActive ? "var(--sage-200)" : "var(--ink-600)",
                          fontSize: 10,
                          letterSpacing: "0.1em",
                        }}
                      >
                        {item.eyebrow}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "auto" }}>
        <div
          className="surface-ink"
          style={{
            background: "var(--ink-900)",
            color: "var(--paper)",
            padding: "16px 16px",
            borderRadius: 16,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <span className="eyebrow" style={{ color: "var(--sage-200)" }}>
            Live demo
          </span>
          <p className="body-sm" style={{ color: "var(--ink-200)", lineHeight: 1.45 }}>
            Pre-computed seed data. All physics, Weibull, FMEA scoring run offline at build time.
          </p>
        </div>
      </div>
    </aside>
  );
}
