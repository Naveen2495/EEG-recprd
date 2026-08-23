"use client";
import React from "react";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";
import { Brain } from "lucide-react";
import { useNeuro, CHANNEL_COLORS, type BandData } from "@/lib/neuroContext";

const emptyBandData: BandData[] = [
  { subject: "Delta", value: 0 },
  { subject: "Theta", value: 0 },
  { subject: "Alpha", value: 0 },
  { subject: "Beta", value: 0 },
  { subject: "Gamma", value: 0 },
];

const bandDescriptions = [
  { name: "Delta", range: "0.5–4 Hz", desc: "Deep sleep, unconscious states", color: "#60A5FA" },
  { name: "Theta", range: "4–8 Hz", desc: "Deep meditation, creativity", color: "#A78BFA" },
  { name: "Alpha", range: "8–12 Hz", desc: "Relaxed awareness, calm", color: "#00F0FF" },
  { name: "Beta", range: "12–30 Hz", desc: "Active thinking, focus", color: "#FBBF24" },
  { name: "Gamma", range: "30–45 Hz", desc: "High-level cognition", color: "#FF6B9D" },
];

export default function BrainView() {
  const neuro = useNeuro();
  const ch0Data = neuro.radarDataCh0.length ? neuro.radarDataCh0 : emptyBandData;
  const ch1Data = neuro.radarDataCh1.length ? neuro.radarDataCh1 : emptyBandData;

  return (
    <div className="h-full w-full overflow-y-auto p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Header */}
        <div className="glass-card rounded-2xl p-4 flex items-center gap-3">
          <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20">
            <Brain className="w-6 h-6 text-violet-400" style={{ filter: "drop-shadow(0 0 6px currentColor)" }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100 mb-1">Brain Activity Analysis</h1>
            <p className="text-sm text-slate-400">EEG band power decomposition — Left vs Right hemisphere</p>
          </div>
        </div>

        {/* Radar charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="glass-card rounded-2xl p-4 flex flex-col" style={{ height: "400px" }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: CHANNEL_COLORS.ch0, boxShadow: `0 0 8px ${CHANNEL_COLORS.ch0}` }} />
              <h2 className="text-sm font-semibold neon-cyan">Left Hemisphere</h2>
            </div>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={ch0Data} cx="50%" cy="50%" outerRadius="70%">
                  <PolarGrid strokeDasharray="2 3" stroke="#1e3a5f" strokeOpacity={0.5} />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: "#64748b", fontSize: 13, fontWeight: 500 }} />
                  <PolarRadiusAxis domain={[0, "auto"]} tick={false} axisLine={false} tickLine={false} />
                  <Radar name="Ch0" dataKey="value" stroke={CHANNEL_COLORS.ch0} strokeWidth={2} fill={CHANNEL_COLORS.ch0} fillOpacity={0.3} dot={{ fill: CHANNEL_COLORS.ch0, strokeWidth: 1, r: 3 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 flex flex-col" style={{ height: "400px" }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: CHANNEL_COLORS.ch1, boxShadow: `0 0 8px ${CHANNEL_COLORS.ch1}` }} />
              <h2 className="text-sm font-semibold neon-violet">Right Hemisphere</h2>
            </div>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={ch1Data} cx="50%" cy="50%" outerRadius="70%">
                  <PolarGrid strokeDasharray="2 3" stroke="#1e3a5f" strokeOpacity={0.5} />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: "#64748b", fontSize: 13, fontWeight: 500 }} />
                  <PolarRadiusAxis domain={[0, "auto"]} tick={false} axisLine={false} tickLine={false} />
                  <Radar name="Ch1" dataKey="value" stroke={CHANNEL_COLORS.ch1} strokeWidth={2} fill={CHANNEL_COLORS.ch1} fillOpacity={0.3} dot={{ fill: CHANNEL_COLORS.ch1, strokeWidth: 1, r: 3 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Band power legend */}
        <div className="glass-card rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">Frequency Band Reference</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {bandDescriptions.map((band) => (
              <div key={band.name} className="p-3 rounded-xl bg-white/5 border border-cyan-500/10">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-full" style={{ background: band.color, boxShadow: `0 0 6px ${band.color}` }} />
                  <span className="text-sm font-semibold text-slate-200">{band.name}</span>
                </div>
                <div className="text-xs text-slate-500 mb-1">{band.range}</div>
                <div className="text-xs text-slate-400">{band.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Calm index */}
        <div className="glass-card rounded-2xl p-6 text-center">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-2">Calm Index</h3>
          <div className="text-4xl sm:text-5xl font-bold text-cyan-400" style={{ textShadow: "0 0 20px rgba(0,240,255,0.3)" }}>
            {neuro.calmScore !== null ? neuro.calmScore.toFixed(3) : "--"}
          </div>
          <p className="text-xs text-slate-500 mt-2">Alpha/Beta ratio — higher values indicate deeper relaxation</p>
        </div>
      </div>
    </div>
  );
}
