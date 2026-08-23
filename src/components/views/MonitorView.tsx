"use client";
import React, { useRef, useEffect } from "react";
import { Brain, Heart } from "lucide-react";
import { useNeuro, CHANNEL_COLORS } from "@/lib/neuroContext";
import WebglPlotCanvas, { type WebglPlotCanvasHandle } from "@/components/WebglPlotCanvas";
import { StateIndicator } from "@/components/StateIndicator";

export default function MonitorView() {
  const neuro = useNeuro();
  const eeg1Ref = useRef<WebglPlotCanvasHandle>(null);
  const eeg2Ref = useRef<WebglPlotCanvasHandle>(null);
  const ecgRef = useRef<WebglPlotCanvasHandle>(null);

  useEffect(() => {
    neuro.registerEeg1Canvas(eeg1Ref);
    neuro.registerEeg2Canvas(eeg2Ref);
    neuro.registerEcgCanvas(ecgRef);
  });

  const headerIcon = "p-2 sm:p-3 rounded-xl flex-shrink-0";

  return (
    <div className="h-full w-full overflow-y-auto p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Header */}
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-100 mb-1">Live Signal Monitor</h1>
            <p className="text-sm text-slate-400">Real-time EEG and ECG waveform telemetry</p>
          </div>
          <button
            onClick={neuro.connected ? neuro.disconnect : neuro.connect}
            className="neon-btn px-5 py-2 text-sm rounded-lg font-semibold cursor-pointer"
          >
            {neuro.connected ? "Disconnect" : "Connect"}
          </button>
        </div>

        {/* EEG Left */}
        <div className="glass-card rounded-2xl p-4 flex flex-col" style={{ height: "260px" }}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`${headerIcon} bg-cyan-500/10 border border-cyan-500/20`}>
              <Brain className="w-5 h-5 text-cyan-400" style={{ filter: "drop-shadow(0 0 4px currentColor)" }} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-100">EEG — Left Hemisphere</h2>
              <p className="text-xs text-slate-500">Channel 0 · Cyan trace</p>
            </div>
          </div>
          <div className="flex-1 min-h-0 rounded-xl overflow-hidden">
            <WebglPlotCanvas ref={eeg1Ref} channels={[0]} colors={{ 0: CHANNEL_COLORS.ch0 }} gridnumber={50} />
          </div>
        </div>

        {/* EEG Right */}
        <div className="glass-card rounded-2xl p-4 flex flex-col" style={{ height: "260px" }}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`${headerIcon} bg-violet-500/10 border border-violet-500/20`}>
              <Brain className="w-5 h-5 text-violet-400" style={{ filter: "drop-shadow(0 0 4px currentColor)" }} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-100">EEG — Right Hemisphere</h2>
              <p className="text-xs text-slate-500">Channel 1 · Violet trace</p>
            </div>
          </div>
          <div className="flex-1 min-h-0 rounded-xl overflow-hidden">
            <WebglPlotCanvas ref={eeg2Ref} channels={[1]} colors={{ 1: CHANNEL_COLORS.ch1 }} gridnumber={50} />
          </div>
        </div>

        {/* ECG */}
        <div className="glass-card rounded-2xl p-4 flex flex-col" style={{ height: "260px" }}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`${headerIcon} bg-pink-500/10 border border-pink-500/20`}>
              <Heart className="w-5 h-5 text-pink-400" style={{ filter: "drop-shadow(0 0 4px currentColor)" }} />
            </div>
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-slate-100">ECG — Heart Signal</h2>
              <p className="text-xs text-slate-500">Channel 2 · Pink trace</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-xs text-slate-500 block">Current</span>
                <span className="text-lg font-bold text-pink-400" style={{ textShadow: "0 0 8px rgba(255,107,157,0.3)" }}>
                  {neuro.bpm ?? "--"} BPM
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 block">HRV</span>
                <span className="text-lg font-bold text-violet-400" style={{ textShadow: "0 0 8px rgba(167,139,250,0.3)" }}>
                  {neuro.hrv ?? "--"} ms
                </span>
              </div>
              <StateIndicator state={neuro.displayState} />
            </div>
          </div>
          <div className="flex-1 min-h-0 rounded-xl overflow-hidden">
            <WebglPlotCanvas ref={ecgRef} channels={[2]} colors={{ 2: CHANNEL_COLORS.ch2 }} gridnumber={100} />
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "BPM Low", value: neuro.bpmLow, unit: "BPM", color: "text-slate-200" },
            { label: "BPM Avg", value: neuro.bpmAvg, unit: "BPM", color: "text-slate-200" },
            { label: "BPM High", value: neuro.bpmHigh, unit: "BPM", color: "text-slate-200" },
            { label: "HRV Avg", value: neuro.hrvAvg, unit: "ms", color: "text-violet-400" },
          ].map((s) => (
            <div key={s.label} className="glass-card rounded-xl p-3 text-center">
              <div className="text-xs text-slate-500 uppercase mb-1">{s.label}</div>
              <div className={`text-lg font-bold ${s.color}`}>{s.value ?? "--"} <span className="text-xs text-slate-500">{s.unit}</span></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
