"use client";
import React from "react";
import { LayoutDashboard, Activity, Brain, Heart } from "lucide-react";
import Contributors from "../components/Contributors";

export type ViewKey = "dashboard" | "monitor" | "brain" | "sessions";

interface SidebarProps {
  activeView: ViewKey;
  onViewChange: (v: ViewKey) => void;
  connected: boolean;
  themeBg: string;
}

const navItems: { key: ViewKey; label: string; icon: React.ElementType; color: string }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, color: "text-cyan-400" },
  { key: "monitor", label: "Live Monitor", icon: Activity, color: "text-cyan-400" },
  { key: "brain", label: "Brain Analysis", icon: Brain, color: "text-violet-400" },
  { key: "sessions", label: "Sessions", icon: Heart, color: "text-pink-400" },
];

export default function Sidebar({ activeView, onViewChange, connected, themeBg }: SidebarProps) {
  return (
    <aside className="w-16 sm:w-20 md:w-24 lg:w-56 flex-shrink-0 h-full backdrop-blur-xl border-r border-cyan-500/15 flex flex-col z-20" style={{ background: `${themeBg}E6` }}>
      <div className="h-12 sm:h-13 md:h-14 flex items-center justify-center border-b border-cyan-500/10 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-400" strokeWidth={1.5} style={{ filter: "drop-shadow(0 0 6px rgba(0,240,255,0.6))" }} />
          <span className="hidden lg:inline text-base font-light tracking-tight">
            <span className="font-bold text-slate-100">Cort</span>
            <span className="text-cyan-400 font-bold" style={{ textShadow: "0 0 10px rgba(0,240,255,0.5)" }}>EX</span>
          </span>
        </div>
      </div>

      <nav className="flex-1 flex flex-col gap-1 p-2 sm:p-3 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onViewChange(item.key)}
              className={`flex items-center gap-3 px-2 sm:px-3 py-2.5 rounded-xl transition-all duration-300 cursor-pointer
                ${isActive ? "bg-cyan-500/10 border border-cyan-500/20" : "border border-transparent hover:bg-white/5 hover:border-cyan-500/10"}`}
              style={isActive ? { boxShadow: "0 0 12px rgba(0,240,255,0.1)" } : {}}
            >
              <Icon
                className={`w-5 h-5 flex-shrink-0 ${isActive ? item.color : "text-slate-500"}`}
                strokeWidth={1.5}
                style={isActive ? { filter: "drop-shadow(0 0 4px currentColor)" } : {}}
              />
              <span className={`hidden lg:inline text-sm font-medium ${isActive ? "text-slate-100" : "text-slate-400"}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="px-2 sm:px-3 py-2 border-t border-cyan-500/10 flex-shrink-0">
        <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/5">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${connected ? "bg-cyan-400 animate-pulse" : "bg-slate-600"}`} style={connected ? { boxShadow: "0 0 6px rgba(0,240,255,0.8)" } : {}} />
          <span className={`hidden lg:inline text-xs ${connected ? "text-cyan-400" : "text-slate-500"}`}>
            {connected ? "Streaming" : "Idle"}
          </span>
        </div>
      </div>

      <div className="p-2 sm:p-3 border-t border-cyan-500/10 flex-shrink-0 flex items-center gap-2">
        <Contributors darkMode={true} />
      </div>
    </aside>
  );
}
