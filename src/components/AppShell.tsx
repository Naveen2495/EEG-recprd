"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { NeuroProvider, useNeuro } from "@/lib/neuroContext";
import Sidebar, { type ViewKey } from "@/components/Sidebar";
import DashboardView from "@/components/views/DashboardView";
import MonitorView from "@/components/views/MonitorView";
import BrainView from "@/components/views/BrainView";
import SessionsView from "@/components/views/SessionsView";
import ThemePicker, { THEMES } from "@/components/ThemePicker";

function AppShell() {
  const [activeView, setActiveView] = useState<ViewKey>("dashboard");
  const [themeKey, setThemeKey] = useState<string>("midnight");
  const neuro = useNeuro();

  const theme = THEMES.find((t) => t.key === themeKey) ?? THEMES[0];

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--bg-deep", theme.bg);
    root.style.setProperty("--bg-panel", theme.panel);
    root.style.setProperty("--bg-card", theme.card);
    root.style.setProperty("--border-glow", theme.borderGlow);
    root.style.setProperty("--neon-cyan", theme.accent);
    root.style.setProperty("--neon-cyan-rgb", hexToRgb(theme.accent));
  }, [theme]);

  return (
    <div className="flex h-screen w-full overflow-hidden grid-bg" style={{ background: theme.bg }}>
      <Sidebar activeView={activeView} onViewChange={setActiveView} connected={neuro.connected} themeBg={theme.panel} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-12 backdrop-blur-xl border-b flex-shrink-0 flex items-center justify-between px-4 sm:px-6" style={{ background: `${theme.bg}CC`, borderColor: `${theme.accent}26` }}>
          <div className="flex items-center gap-2">
            <div className={`px-3 py-1 rounded-full text-xs font-medium border ${neuro.connected ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" : "bg-white/5 text-slate-500 border-slate-600/30"}`}>
              {neuro.connected ? "Streaming" : "Idle"}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 hidden sm:inline">
              {neuro.bpm !== null ? `${neuro.bpm} BPM` : ""} {neuro.hrv !== null ? `· ${neuro.hrv}ms HRV` : ""}
            </span>
            <ThemePicker currentTheme={themeKey} onThemeChange={setThemeKey} />
          </div>
        </header>

        {/* View content */}
        <main className="flex-1 min-h-0 overflow-hidden">
          {activeView === "dashboard" && <DashboardView />}
          {activeView === "monitor" && <MonitorView />}
          {activeView === "brain" && <BrainView />}
          {activeView === "sessions" && <SessionsView />}
        </main>

        {/* Footer */}
        <footer className="h-8 backdrop-blur-xl border-t flex-shrink-0 flex items-center justify-between px-4 sm:px-6" style={{ background: `${theme.bg}CC`, borderColor: `${theme.accent}26` }}>
          <div className="text-xs text-slate-500">
            <span className="font-medium text-slate-400">CortEX</span> | &copy; {new Date().getFullYear()}{" "}
            <Link href="https://upsidedownlabs.tech/" target="_blank" className="hover:text-cyan-400 transition-colors">
              Upside Down Labs
            </Link>
          </div>
          <nav className="flex gap-4 text-xs text-slate-500">
            <Link className="hover:text-cyan-400 transition-colors" target="_blank" href="https://docs.upsidedownlabs.tech/guides/index.html">Guides</Link>
            <Link className="hover:text-cyan-400 transition-colors" href="https://linktr.ee/Upside_Down_Labs_Stores" target="_blank">Stores</Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}

function hexToRgb(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r}, ${g}, ${b}`;
}

export default function App() {
  return (
    <NeuroProvider>
      <AppShell />
    </NeuroProvider>
  );
}
