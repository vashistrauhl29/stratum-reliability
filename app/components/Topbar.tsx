"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/app/lib/nav";

export function Topbar({ lastUpdated, site }: { lastUpdated: string; site: string }) {
  const pathname = usePathname() || "/";
  const current = NAV.find((n) =>
    n.href === "/" ? pathname === "/" : pathname === n.href || pathname.startsWith(n.href + "/"),
  );

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        background: "rgba(246,246,242,0.86)",
        backdropFilter: "saturate(180%) blur(12px)",
        WebkitBackdropFilter: "saturate(180%) blur(12px)",
        borderBottom: "1px solid var(--ink-200)",
      }}
    >
      <div
        className="flex items-center justify-between gap-4"
        style={{ padding: "12px 28px", maxWidth: 1320, margin: "0 auto" }}
      >
        <div className="flex items-center gap-3">
          <Link href="/" className="lg:hidden" style={{ textDecoration: "none", color: "inherit" }}>
            <span style={{ fontSize: 18, fontWeight: 500 }}>Stratum</span>
          </Link>
          <span className="mono-sm" style={{ color: "var(--ink-500)" }}>
            {current?.eyebrow ?? "00"}
          </span>
          <span className="body-sm" style={{ color: "var(--ink-800)" }}>
            {current?.label ?? "Stratum"}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 mono-sm" style={{ color: "var(--ink-500)" }}>
            <span className="chip-dot" style={{ background: "var(--sage-500)" }} />
            <span>SITE · {site}</span>
            <span>·</span>
            <span>UPDATED {lastUpdated}</span>
          </div>
          <a
            href="https://github.com/vashistrauhl29/stratum-reliability"
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost btn-sm"
          >
            View source
          </a>
        </div>
      </div>
    </header>
  );
}
