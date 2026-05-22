import type { Metadata } from "next";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";

import { Sidebar } from "@/app/components/Sidebar";
import { Topbar } from "@/app/components/Topbar";
import { seed } from "@/app/lib/data";

const display = Inter_Tight({
  variable: "--font-display-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono-sans",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Stratum — Reliability Operating System for Process Plants",
  description:
    "Stratum is a digital reliability & maintenance platform for refining and chemicals — uniting executive KPIs, asset criticality, digital twins, APM/Weibull forecasting, FMEA/RCFA workflow, and EAM (SAP PM / IBM Maximo) into a single operating layer.",
  metadataBase: new URL("https://stratum-reliability.vercel.app"),
  openGraph: {
    title: "Stratum — Reliability Operating System",
    description: "From asset pulse to plant performance. Digital reliability & maintenance for refining and chemicals.",
    url: "https://stratum-reliability.vercel.app",
    siteName: "Stratum",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <div className="flex min-h-screen">
          <Sidebar />
          <div className="flex flex-col flex-1 min-w-0">
            <Topbar lastUpdated={seed.meta.lastUpdated} site={seed.meta.siteName} />
            <main
              className="flex-1"
              style={{ padding: "36px 28px 64px", maxWidth: 1320, margin: "0 auto", width: "100%" }}
            >
              {children}
            </main>
            <footer
              style={{
                padding: "20px 28px 32px",
                borderTop: "1px solid var(--ink-200)",
                maxWidth: 1320,
                margin: "0 auto",
                width: "100%",
              }}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <span className="mono-sm" style={{ color: "var(--ink-500)" }}>
                STRATUM · R-OS · v0.1 · BUILT BY RAHUL VASHISHT
              </span>
              <span className="mono-sm" style={{ color: "var(--ink-500)" }}>
                NOT AFFILIATED WITH ANY OEM · DEMO DATA ONLY
              </span>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
