"use client";
import React, { useState } from "react";
import Link from "next/link";
import { NeuroProvider, useNeuro } from "@/lib/neuroContext";
import Sidebar, { type ViewKey } from "@/components/Sidebar";
import DashboardView from "@/components/views/DashboardView";
import MonitorView from "@/components/views/MonitorView";
import BrainView from "@/components/views/BrainView";
import SessionsView from "@/components/views/SessionsView";

function AppShell() {
  const [activeView, setActiveView] = useState<ViewKey>("dashboard");
  const neuro = useNeuro();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0B0F19] grid-bg">
      <Sidebar activeView={activeView} onViewChange={setActiveView} connected={neuro.connected} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-12 bg-[#0B0F19]/80 backdrop-blur-xl border-b border-cyan-500/15 flex-shrink-0 flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className={`px-3 py-1 rounded-full text-xs font-medium ${neuro.connected ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20" : "bg-white/5 text-slate-500 border border-slate-600/30"}`}>
              {neuro.connected ? "Streaming" : "Idle"}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 hidden sm:inline">
              {neuro.bpm !== null ? `${neuro.bpm} BPM` : ""} {neuro.hrv !== null ? `· ${neuro.hrv}ms HRV` : ""}
            </span>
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
        <footer className="h-8 bg-[#0B0F19]/80 backdrop-blur-xl border-t border-cyan-500/15 flex-shrink-0 flex items-center justify-between px-4 sm:px-6">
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

export default function App() {
  return (
    <NeuroProvider>
      <AppShell />
    </NeuroProvider>
  );
}
