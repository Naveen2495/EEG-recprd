"use client";
import React, { useRef, useEffect } from "react";
import { Brain, Heart, Box, Zap, TrendingUp } from "lucide-react";
import { useNeuro, CHANNEL_COLORS } from "@/lib/neuroContext";
import WebglPlotCanvas, { type WebglPlotCanvasHandle } from "@/components/WebglPlotCanvas";
import HRVPlotCanvas, { type HRVPlotCanvasHandle } from "@/components/Hrvwebglplot";
import { StateIndicator } from "@/components/StateIndicator";
import QuoteCard from "@/components/QuoteCard";

export default function DashboardView() {
  const neuro = useNeuro();
  const eeg1Ref = useRef<WebglPlotCanvasHandle>(null);
  const eeg2Ref = useRef<WebglPlotCanvasHandle>(null);
  const ecgRef = useRef<WebglPlotCanvasHandle>(null);
  const hrvRef = useRef<HRVPlotCanvasHandle>(null);

  useEffect(() => {
    neuro.registerEeg1Canvas(eeg1Ref);
    neuro.registerEeg2Canvas(eeg2Ref);
    neuro.registerEcgCanvas(ecgRef);
    neuro.registerHrvCanvas(hrvRef);
  });

  const metricCard = "glass-card rounded-2xl p-4 flex flex-col items-center justify-center transition-all duration-300";
  const metricLabel = "text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1";
  const metricValue = "text-2xl sm:text-3xl font-bold leading-none";

  return (
    <div className="h-full w-full overflow-y-auto p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Hero */}
        <div className="glass-card rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-100 mb-1">Neurofeedback Dashboard</h1>
            <p className="text-sm text-slate-400">
              {neuro.connected ? "Live brain and heart signals streaming in real time." : "Connect your NPG Lite device to begin monitoring."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className={`px-4 py-2 rounded-xl flex items-center gap-2 ${neuro.connected ? "bg-cyan-500/10 border border-cyan-500/20" : "bg-white/5 border border-slate-600/30"}`}>
              <Box className="w-4 h-4 text-cyan-400" />
              <span className={`text-sm font-medium ${neuro.connected ? "text-cyan-400" : "text-slate-500"}`}>
                {neuro.connected ? "Connected" : "Disconnected"}
              </span>
            </div>
            <button
              onClick={neuro.connected ? neuro.disconnect : neuro.connect}
              className="neon-btn px-5 py-2 text-sm rounded-lg font-semibold cursor-pointer"
            >
              {neuro.connected ? "Disconnect" : "Connect"}
            </button>
          </div>
        </div>

        {/* Key metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className={metricCard}>
            <Zap className="w-5 h-5 text-cyan-400 mb-2" style={{ filter: "drop-shadow(0 0 4px currentColor)" }} />
            <div className={metricLabel}>Calm Index</div>
            <div className={`${metricValue} text-cyan-400`} style={{ textShadow: "0 0 10px rgba(0,240,255,0.3)" }}>
              {neuro.calmScore !== null ? neuro.calmScore.toFixed(2) : "--"}
            </div>
          </div>
          <div className={metricCard}>
            <Heart className="w-5 h-5 text-pink-400 mb-2" style={{ filter: "drop-shadow(0 0 4px currentColor)" }} />
            <div className={metricLabel}>Heart Rate</div>
            <div className={`${metricValue} text-pink-400`} style={{ textShadow: "0 0 10px rgba(255,107,157,0.3)" }}>
              {neuro.bpm ?? "--"}
              <span className="text-sm text-slate-500 ml-1">BPM</span>
            </div>
          </div>
          <div className={metricCard}>
            <TrendingUp className="w-5 h-5 text-violet-400 mb-2" style={{ filter: "drop-shadow(0 0 4px currentColor)" }} />
            <div className={metricLabel}>HRV</div>
            <div className={`${metricValue} text-violet-400`} style={{ textShadow: "0 0 10px rgba(167,139,250,0.3)" }}>
              {neuro.hrv ?? "--"}
              <span className="text-sm text-slate-500 ml-1">ms</span>
            </div>
          </div>
          <div className={metricCard}>
            <Brain className="w-5 h-5 text-cyan-400 mb-2" style={{ filter: "drop-shadow(0 0 4px currentColor)" }} />
            <div className={metricLabel}>Mental State</div>
            <div className="mt-1">
              <StateIndicator state={neuro.displayState} />
            </div>
          </div>
        </div>

        {/* Mini waveforms */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
          <div className="glass-card rounded-2xl p-3 flex flex-col" style={{ height: "180px" }}>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full" style={{ background: CHANNEL_COLORS.ch0, boxShadow: `0 0 6px ${CHANNEL_COLORS.ch0}` }} />
              <span className="text-xs text-slate-400 font-medium">EEG Left Hemisphere</span>
            </div>
            <div className="flex-1 min-h-0">
              <WebglPlotCanvas ref={eeg1Ref} channels={[0]} colors={{ 0: CHANNEL_COLORS.ch0 }} gridnumber={30} />
            </div>
          </div>
          <div className="glass-card rounded-2xl p-3 flex flex-col" style={{ height: "180px" }}>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full" style={{ background: CHANNEL_COLORS.ch1, boxShadow: `0 0 6px ${CHANNEL_COLORS.ch1}` }} />
              <span className="text-xs text-slate-400 font-medium">EEG Right Hemisphere</span>
            </div>
            <div className="flex-1 min-h-0">
              <WebglPlotCanvas ref={eeg2Ref} channels={[1]} colors={{ 1: CHANNEL_COLORS.ch1 }} gridnumber={30} />
            </div>
          </div>
          <div className="glass-card rounded-2xl p-3 flex flex-col" style={{ height: "180px" }}>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full" style={{ background: CHANNEL_COLORS.ch2, boxShadow: `0 0 6px ${CHANNEL_COLORS.ch2}` }} />
              <span className="text-xs text-slate-400 font-medium">ECG Heart Signal</span>
            </div>
            <div className="flex-1 min-h-0">
              <WebglPlotCanvas ref={ecgRef} channels={[2]} colors={{ 2: CHANNEL_COLORS.ch2 }} gridnumber={30} />
            </div>
          </div>
        </div>

        {/* HRV + Quote */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
          <div className="glass-card rounded-2xl p-3 flex flex-col lg:col-span-2" style={{ height: "200px" }}>
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-violet-400" />
              <span className="text-xs text-slate-400 font-medium">Heart Rate Variability</span>
            </div>
            <div className="flex-1 min-h-0">
              <HRVPlotCanvas ref={hrvRef} numPoints={2000} color="#A78BFA" darkMode={true} />
            </div>
          </div>
          <div className="glass-card rounded-2xl flex flex-col" style={{ height: "200px" }}>
            <QuoteCard refreshInterval={9000} darkMode={true} />
          </div>
        </div>
      </div>
    </div>
  );
}
