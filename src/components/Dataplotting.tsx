// app/SignalVisualizer.tsx
"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import { useMotionValue } from "framer-motion";
import {
    ResponsiveContainer,
    RadarChart,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    Radar,
} from 'recharts';
import { Activity, Brain, Heart, Box, Moon, Sun, Zap } from 'lucide-react';
import { useBleStream } from '../components/Bledata';
import WebglPlotCanvas from '../components/WebglPlotCanvas';
import Contributors from './Contributors';
import { WebglPlotCanvasHandle } from "../components/WebglPlotCanvas";
import HRVPlotCanvas, { HRVPlotCanvasHandle } from '@/components/Hrvwebglplot'
import { StateIndicator, State } from "@/components/StateIndicator";
import MeditationWaveform from "../components/MeditationWaveform";
import { predictState } from "@/lib/stateClassifier";
import { MeditationSession } from '../components/MeditationSession';
import QuoteCard from './QuoteCard';
import Link from "next/link";

const CHANNEL_COLORS: Record<string, string> = {
    ch0: "#00F0FF", // EEG channel 0 - neon cyan
    ch1: "#A78BFA", // EEG channel 1 - warm violet
    ch2: "#FF6B9D", // ECG channel - neon pink
};

export default function SignalVisualizer() {
    const [darkMode, setDarkMode] = useState(true);
    const canvaseeg1Ref = useRef<WebglPlotCanvasHandle>(null);
    const canvaseeg2Ref = useRef<WebglPlotCanvasHandle>(null);
    const canvasecgRef = useRef<WebglPlotCanvasHandle>(null);
    const buf0Ref = useRef<number[]>([]);
    const buf1Ref = useRef<number[]>([]);
    const radarDataCh0Ref = useRef<{ subject: string; value: number }[]>([]);
    const radarDataCh1Ref = useRef<{ subject: string; value: number }[]>([]);
    const workerRef = useRef<Worker | null>(null);
    const dataProcessorWorkerRef = useRef<Worker | null>(null);
    const [isBeating, setIsBeating] = useState(false);
    const [displayState, setDisplayState] = useState<State>("no_data");
    const stateWindowRef = useRef<{ state: State; timestamp: number }[]>([]);
    const lastStateUpdateRef = useRef<number>(0);
    const connectionStartRef = useRef<number | null>(null);
    const [sessionResults, setSessionResults] = useState<{
        duration: number;
        averages: {
            alpha: number;
            beta: number;
            theta: number;
            delta: number;
            symmetry: number;
        };
        mentalState: string;
        stateDescription: string;
        focusScore: string;
        symmetry: string;
        data: typeof sessionDataRef.current;
        dominantBands: Record<string, number>;
        mostFrequent: string;
        convert: (ticks: number) => string;
        avgSymmetry: string;
        formattedDuration: string;
        statePercentages: Record<string, string>;
        goodMeditationPct: string;
        weightedEEGScore: number;
        averageHRV: number;
        averageBPM: number;
    } | null>(null);
    const currentRef = useRef<HTMLDivElement>(null);
    const highRef = useRef<HTMLDivElement>(null);
    const lowRef = useRef<HTMLDivElement>(null);
    const avgRef = useRef<HTMLDivElement>(null);
    const bpmWorkerRef = useRef<Worker | null>(null);
    const hrvRef = useRef<HTMLSpanElement>(null);
    const hrvHighRef = useRef<HTMLSpanElement>(null);
    const hrvLowRef = useRef<HTMLSpanElement>(null);
    const hrvAvgRef = useRef<HTMLSpanElement>(null);
    const hrvplotRef = useRef<HRVPlotCanvasHandle>(null);
    const leftMV = useMotionValue(0);
    const rightMV = useMotionValue(0);
    const ecgBufRef = useRef<number[]>([]);
    const [viewMode, setViewMode] = useState<"radar" | "meditation">("radar");
    const [selectedGoal, setSelectedGoal] = useState<"anxiety" | "meditation" | "sleep">("anxiety");
    const [showResults, setShowResults] = useState(false);
    const lastBPMRef = useRef<number | null>(null);
    const lastHRVRef = useRef<number | null>(null);

    const selectedGoalRef = useRef(selectedGoal);

    useEffect(() => {
        selectedGoalRef.current = selectedGoal;
    }, [selectedGoal]);

    const [calmScore, setCalmScore] = useState<number | null>(null);
    const sessionDataRef = useRef<{ timestamp: number; alpha: number; beta: number; theta: number; delta: number, symmetry: number }[]>([]);
    const isMeditatingRef = useRef(false);
    const SAMPLE_RATE = 500;
    const FFT_SIZE = 256;

    const sampleCounterRef = useRef(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setIsBeating(true);
            setTimeout(() => setIsBeating(false), 200);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const datastream = useCallback((data: number[]) => {
        dataProcessorWorkerRef.current?.postMessage({
            command: "process",
            rawData: {
                counter: data[0],
                raw0: data[1],
                raw1: data[2],
                raw2: data[3],
            },
        });
    }, []);

    const { connected, connect, disconnect } = useBleStream(datastream);

    const bandData = [
        { subject: "Delta", value: 0 },
        { subject: "Theta", value: 0 },
        { subject: "Alpha", value: 0 },
        { subject: "Beta", value: 0 },
        { subject: "Gamma", value: 0 },
    ];

    useEffect(() => {
        const worker = new Worker(
            new URL("../webworker/dataProcessor.worker.ts", import.meta.url),
            { type: "module" }
        );
        worker.onmessage = (e) => {
            if (e.data.type === "processedData") {
                const { counter, eeg0, eeg1, ecg } = e.data.data;
                canvaseeg1Ref.current?.updateData([counter, eeg0, 1]);
                canvaseeg2Ref.current?.updateData([counter, eeg1, 2]);
                canvasecgRef.current?.updateData([counter, ecg, 3]);
                onNewSample(eeg0, eeg1);
            }
        };
        dataProcessorWorkerRef.current = worker;
        return () => worker.terminate();
    }, []);

    useEffect(() => {
        const w = new Worker(
            new URL("../webworker/bandPower.worker.ts", import.meta.url),
            { type: "module" }
        );

        w.onmessage = (
            e: MessageEvent<{
                smooth0: Record<string, number>;
                smooth1: Record<string, number>;
            }>
        ) => {
            const { smooth0, smooth1 } = e.data;

            leftMV.set(smooth0.beta);
            rightMV.set(smooth1.beta);

            function capitalize(subject: string): string {
                return subject.charAt(0).toUpperCase() + subject.slice(1);
            }

            radarDataCh0Ref.current = Object.entries(smooth0).map(
                ([subject, value]) => ({ subject: capitalize(subject), value })
            );

            radarDataCh1Ref.current = Object.entries(smooth1).map(
                ([subject, value]) => ({ subject: capitalize(subject), value })
            );

            let score = 0;
            const goal = selectedGoalRef.current;

            if (goal === "anxiety") {
                score = (Number(smooth0.alpha) + Number(smooth1.alpha)) / (Number(smooth0.beta) + Number(smooth1.beta) + 0.001);
            } else if (goal === "meditation") {
                score = (smooth0.theta + smooth1.theta) / 2;
            } else if (goal === "sleep") {
                score = (smooth0.delta + smooth1.delta) / 2;
            }

            const currentData = {
                timestamp: Date.now(),
                alpha: (smooth0.alpha + smooth1.alpha) / 2,
                beta: (smooth0.beta + smooth1.beta) / 2,
                theta: (smooth0.theta + smooth1.theta) / 2,
                delta: (smooth0.delta + smooth1.delta) / 2,
                symmetry: Math.abs(smooth0.alpha - smooth1.alpha),
                bpm: lastBPMRef.current ?? null,
                hrv: lastHRVRef.current ?? null,
            };

            if (isMeditatingRef.current) {
                sessionDataRef.current.push(currentData);
            }

            setCalmScore(score);
        };

        workerRef.current = w;
        return () => { w.terminate(); };
    }, []);


    const onNewSample = useCallback((eeg0: number, eeg1: number) => {
        buf0Ref.current.push(eeg0);
        buf1Ref.current.push(eeg1);
        sampleCounterRef.current++;

        if (buf0Ref.current.length > FFT_SIZE) {
            buf0Ref.current.shift();
            buf1Ref.current.shift();
        }

        if (sampleCounterRef.current % 10 === 0 && buf0Ref.current.length === FFT_SIZE) {
            workerRef.current?.postMessage({
                eeg0: [...buf0Ref.current],
                eeg1: [...buf1Ref.current],
                sampleRate: SAMPLE_RATE,
                fftSize: FFT_SIZE,
            });
        }
    }, []);

    const onNewECG = useCallback((ecg: number) => {
        ecgBufRef.current.push(ecg);
        if (ecgBufRef.current.length > 2500) {
            ecgBufRef.current.shift();
        }
        if (ecgBufRef.current.length % 500 === 0) {
            bpmWorkerRef.current?.postMessage({
                ecgBuffer: [...ecgBufRef.current],
                sampleRate: 500,
            });
        }
    }, []);

    useEffect(() => {
        const worker = new Worker(
            new URL("../webworker/bpm.worker.ts", import.meta.url),
            { type: "module" }
        );

        const bpmWindow: number[] = [];
        const windowSize = 5;
        let displayedBPM: number | null = null;
        const maxChange = 2;

        worker.onmessage = (
            e: MessageEvent<{
                bpm: number | null;
                high: number | null;
                low: number | null;
                avg: number | null;
                peaks: number[];
                hrv: number | null;
                hrvHigh: number | null;
                hrvLow: number | null;
                hrvAvg: number | null;
                sdnn: number;
                rmssd: number;
                pnn50: number;
            }>
        ) => {
            const { bpm, high, low, avg, hrv, hrvHigh, hrvLow, hrvAvg, sdnn, rmssd, pnn50 } = e.data;

            if (hrv !== null && !isNaN(hrv)) {
                hrvplotRef.current?.updateHRV(hrv);
            }

            if (bpm !== null) {
                bpmWindow.push(bpm);
                if (bpmWindow.length > windowSize) bpmWindow.shift();
                const avgBPM = bpmWindow.reduce((a, b) => a + b, 0) / bpmWindow.length;
                if (displayedBPM === null) displayedBPM = avgBPM;
                else {
                    const diff = avgBPM - displayedBPM;
                    displayedBPM += Math.sign(diff) * Math.min(Math.abs(diff), maxChange);
                }
                if (currentRef.current) currentRef.current.textContent = `${Math.round(displayedBPM)}`;
            } else {
                bpmWindow.length = 0;
                displayedBPM = null;
                if (currentRef.current) currentRef.current.textContent = "--";
            }

            if (highRef.current) highRef.current.textContent = high !== null ? `${high}` : "--";
            if (lowRef.current) lowRef.current.textContent = low !== null ? `${low}` : "--";
            if (avgRef.current) avgRef.current.textContent = avg !== null ? `${avg}` : "--";

            if (hrvRef.current) hrvRef.current.textContent = hrv !== null ? `${hrv}` : "--";
            if (hrvHighRef.current) hrvHighRef.current.textContent = hrvHigh !== null ? `${hrvHigh}` : "--";
            if (hrvLowRef.current) hrvLowRef.current.textContent = hrvLow !== null ? `${hrvLow}` : "--";
            if (hrvAvgRef.current) hrvAvgRef.current.textContent = hrvAvg !== null ? `${hrvAvg}` : "--";

            const currentState = predictState({ sdnn, rmssd, pnn50 });

            const now = Date.now();

            if (connectionStartRef.current === null) {
                connectionStartRef.current = now;
                lastStateUpdateRef.current = now;
            }

            if (bpm !== null) lastBPMRef.current = bpm;
            if (hrv !== null) lastHRVRef.current = hrv;

            stateWindowRef.current.push({
                state: currentState,
                timestamp: now
            });

            const STATE_UPDATE_INTERVAL = 5000;
            const fiveSecondsAgo = now - STATE_UPDATE_INTERVAL;
            stateWindowRef.current = stateWindowRef.current.filter(
                item => item.timestamp >= fiveSecondsAgo
            );

            const timeSinceLastUpdate = now - lastStateUpdateRef.current;
            const timeSinceConnection = now - connectionStartRef.current;

            if (timeSinceConnection < STATE_UPDATE_INTERVAL) {
                setDisplayState("no_data");
            } else if (timeSinceLastUpdate >= STATE_UPDATE_INTERVAL) {
                if (stateWindowRef.current.length > 0) {
                    const stateCounts: Record<string, number> = {};
                    stateWindowRef.current.forEach(item => {
                        stateCounts[item.state] = (stateCounts[item.state] || 0) + 1;
                    });

                    const dominantState = Object.entries(stateCounts).reduce((a, b) =>
                        a[1] > b[1] ? a : b
                    )[0] as State;

                    setDisplayState(dominantState);
                    lastStateUpdateRef.current = now;
                }
            }
        };

        bpmWorkerRef.current = worker;
        return () => { worker.terminate(); };
    }, []);

    useEffect(() => {
        isMeditatingRef.current = viewMode === "meditation";
    }, [viewMode]);

    useEffect(() => {
        if (connected) {
            connectionStartRef.current = Date.now();
            lastStateUpdateRef.current = Date.now();
            stateWindowRef.current = [];
            setDisplayState("no_data");
        } else {
            connectionStartRef.current = null;
            lastStateUpdateRef.current = 0;
            stateWindowRef.current = [];
            setDisplayState("no_data");
        }
    }, [connected]);

    useEffect(() => {
        const dp = dataProcessorWorkerRef.current!;
        const handler = (e: MessageEvent) => {
            if (e.data.type === "processedData") {
                const { eeg0, eeg1, ecg } = e.data.data;
                onNewSample(eeg0, eeg1);
                onNewECG(ecg);
            }
        };
        dp.addEventListener("message", handler);
        return () => { dp.removeEventListener("message", handler); };
    }, [onNewSample, onNewECG]);

    // Theme tokens — always dark navy aesthetic
    const textPrimary = "text-slate-100";
    const textSecondary = "text-slate-400";
    const labelText = "text-slate-500";
    const cyanGlow = "text-cyan-400";
    const violetGlow = "text-violet-400";
    const pinkGlow = "text-pink-400";
    const statCardBg = "bg-white/5 border border-cyan-500/10";

    return (
        <div className="flex flex-col h-screen w-full overflow-hidden bg-[#0B0F19] grid-bg text-sm sm:text-base md:text-lg lg:text-xl transition-colors duration-300">
            {/* Header */}
            <header className="h-10 sm:h-11 md:h-12 bg-[#0B0F19]/80 backdrop-blur-xl border-b border-cyan-500/15 transition-colors duration-300 z-10 flex-shrink-0">
                <div className="w-full h-full flex justify-between items-center px-4 sm:px-6">
                    <div className="flex items-center space-x-3">
                        <div className="relative">
                            <Activity className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-cyan-400" strokeWidth={1.5} style={{ filter: 'drop-shadow(0 0 6px rgba(0,240,255,0.6))' }} />
                        </div>
                        <h1 className="text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl font-light tracking-tight">
                            <span className={`font-bold ${textPrimary}`}>Cort</span>
                            <span className="text-cyan-400 font-bold ml-1" style={{ textShadow: '0 0 10px rgba(0,240,255,0.5)' }}>EX</span>
                        </h1>
                    </div>
                    <div className="flex items-center gap-4 sm:gap-6">
                        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20">
                            <Zap className="w-3 h-3 text-cyan-400" />
                            <span className="text-xs text-cyan-300 font-medium">Neurofeedback</span>
                        </div>
                        <button
                            onClick={() => setDarkMode(!darkMode)}
                            className="p-2 rounded-xl text-slate-300 hover:text-cyan-400 hover:bg-cyan-500/10 transition-all duration-300 flex items-center justify-center cursor-pointer"
                        >
                            {darkMode ?
                                <Sun className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2} /> :
                                <Moon className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2} />
                            }
                        </button>
                        <div className="flex items-center cursor-pointer">
                            <Contributors darkMode={darkMode} />
                        </div>
                    </div>
                </div>
            </header>

            {/* Main content */}
            <main className="flex-1 w-full overflow-hidden flex flex-col">
                <div className="grid grid-cols-3 lg:grid-cols-5 gap-2 h-full min-h-0 overflow-hidden w-full">
                    {/* First Column - Device Info */}
                    <div className="lg:col-span-1 flex flex-col gap-2 h-full min-h-0 overflow-hidden p-2 sm:p-3 md:p-4">

                        {/* Device connection card */}
                        <div className="glass-card rounded-2xl p-3 sm:p-4 md:p-6 flex flex-col items-center transition-all duration-300 h-1/3 min-h-0 overflow-hidden">
                            <div className="flex-1 flex flex-col items-center justify-center w-full min-h-0">
                                <div className="p-3 sm:p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 aura-pulse">
                                    <Box className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-cyan-400" strokeWidth={1.5} style={{ filter: 'drop-shadow(0 0 6px rgba(0,240,255,0.5))' }} />
                                </div>
                                <div className="mt-3 text-center">
                                    <p className={`text-xs sm:text-sm font-medium ${textSecondary}`}>
                                        {connected ? "Device Connected" : "No Device"}
                                    </p>
                                    <div className={`mt-1 flex items-center justify-center gap-1.5 text-xs ${connected ? "text-cyan-400" : "text-slate-500"}`}>
                                        <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-cyan-400" : "bg-slate-600"} ${connected ? "animate-pulse" : ""}`} style={connected ? { boxShadow: '0 0 6px rgba(0,240,255,0.8)' } : {}} />
                                        <span>{connected ? "Streaming" : "Idle"}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="w-full flex justify-center px-2 sm:px-3 md:px-4 pb-3">
                                <button
                                    onClick={connected ? disconnect : connect}
                                    className="neon-btn min-w-[120px] max-w-[160px] w-auto px-6 py-2.5 text-xs sm:text-sm rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                                >
                                    <span className="font-bold">
                                        {connected ? "Disconnect" : "Connect"}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Meditation card */}
                        <div className="glass-card rounded-2xl p-3 sm:p-4 md:p-6 flex flex-col transition-all duration-300 min-h-0 h-1/3 overflow-hidden w-full">
                            <div className="w-full flex justify-center mb-2 sm:mb-3 md:mb-4">
                                <h3 className="text-sm sm:text-md md:text-lg lg:text-xl font-semibold neon-violet">Meditation</h3>
                            </div>

                            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
                                <MeditationSession
                                    connected={connected}
                                    onStartSession={() => {
                                        sessionDataRef.current = [];
                                        isMeditatingRef.current = true;
                                    }}
                                    onEndSession={() => {
                                        isMeditatingRef.current = false;
                                    }}
                                    sessionData={sessionDataRef.current}
                                    darkMode={darkMode}
                                    sessionResults={sessionResults}
                                    setSessionResults={setSessionResults}
                                    setShowResults={setShowResults}
                                    renderSessionResults={(results) => (
                                        <>
                                            <div className="flex justify-center items-center h-full">
                                                <button
                                                    onClick={() => setSessionResults(null)}
                                                    className="neon-btn min-w-[120px] max-w-[160px] w-auto px-6 py-2.5 text-xs sm:text-sm rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                                                >
                                                    Start New Session
                                                </button>
                                            </div>

                                            {showResults && (
                                                <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50">
                                                    <div className="w-full max-w-4xl mx-4 sm:mx-6 my-6 bg-[#0B0F19] border border-cyan-500/20 rounded-2xl max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl" style={{ boxShadow: '0 0 40px rgba(0,240,255,0.1)' }}>
                                                        <div className="relative flex items-center justify-center top-0 z-10 mb-4 h-10 sm:h-14 border-b border-cyan-500/15">
                                                            <h4 className="absolute left-1/2 -translate-x-1/2 text-sm sm:text-base md:text-lg lg:text-xl font-bold neon-cyan">
                                                                Session Complete: Meditation Insights
                                                            </h4>
                                                            <button
                                                                onClick={() => setShowResults(false)}
                                                                className="absolute right-2 top-1/2 -translate-y-1/2 text-lg sm:text-xl text-slate-400 hover:text-pink-400 p-2 hover:bg-pink-500/10 rounded-xl transition-colors cursor-pointer"
                                                            >
                                                                Close
                                                            </button>
                                                        </div>
                                                        <div className="flex flex-col lg:flex-row p-4 sm:p-6 flex-1">
                                                            <div className="flex-1 min-w-0 m-2.5">
                                                                <MeditationWaveform
                                                                    data={sessionDataRef.current}
                                                                    sessionDuration={
                                                                        sessionDataRef.current.length > 1
                                                                            ? Math.floor((sessionDataRef.current.at(-1)!.timestamp! - sessionDataRef.current[0].timestamp!) / 60000)
                                                                            : 0
                                                                    }
                                                                    darkMode={darkMode}
                                                                />
                                                            </div>

                                                            <div className="flex-1 min-w-0 lg:pl-6 m-2.5">
                                                                <div className="flex flex-col gap-2">
                                                                    <div className="text-center py-3 px-4 sm:py-4 sm:px-6 rounded-xl bg-gradient-to-r from-cyan-500/10 to-violet-500/10 border border-cyan-500/20" style={{ padding: '6px' }}>
                                                                        <div className="text-sm sm:text-base md:text-lg font-bold text-cyan-400 mb-2">
                                                                            {results.mostFrequent === 'alpha' ? '🧘 Deep Relaxation' :
                                                                                results.mostFrequent === 'theta' ? '🛌 Profound Meditation' :
                                                                                    results.mostFrequent === 'beta' ? '🎯 Active Focus' :
                                                                                        results.mostFrequent === 'delta' ? '💤 Restful State' : '⚪ Balanced State'}
                                                                        </div>
                                                                        <div className="text-xs sm:text-sm text-slate-400">
                                                                            Primary mental state during session
                                                                        </div>
                                                                    </div>

                                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                                        <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20 text-center" style={{ padding: '6px' }}>
                                                                            <div className="text-xs font-semibold text-violet-400 uppercase mb-2">Dominant State</div>
                                                                            <div className="text-sm font-bold capitalize text-slate-100">{results.mostFrequent}</div>
                                                                        </div>
                                                                        <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-center" style={{ padding: '6px' }}>
                                                                            <div className="text-xs font-semibold text-cyan-400 uppercase mb-2">Session Duration</div>
                                                                            <div className="text-sm font-bold text-slate-100">{results.duration}</div>
                                                                        </div>
                                                                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center" style={{ padding: '6px' }}>
                                                                            <div className="text-xs font-semibold text-emerald-400 uppercase mb-2">Brain Symmetry</div>
                                                                            <div className="text-sm font-bold text-slate-100">
                                                                                {Math.abs(Number(results.avgSymmetry)) < 0.1 ? 'Balanced' : Number(results.avgSymmetry) > 0 ? 'Left Dominant' : 'Right Dominant'}
                                                                            </div>
                                                                        </div>
                                                                    </div>

                                                                    <div className="space-y-4">
                                                                        <h4 className="text-sm sm:text-base md:text-lg font-bold neon-cyan pb-2 border-b border-cyan-500/15">
                                                                            🧘 Brainwave Analysis
                                                                        </h4>
                                                                        <div className="grid grid-cols-2 gap-2">
                                                                            {Object.entries(results.statePercentages).map(([state, pct]) => (
                                                                                <div
                                                                                    key={state}
                                                                                    className="flex justify-between items-center px-3 py-5 sm:px-4 sm:py-3 rounded-xl bg-white/5 border border-cyan-500/10"
                                                                                    style={{ padding: '6px' }}
                                                                                >
                                                                                    <span className="text-xs sm:text-sm font-medium text-slate-300">{state}</span>
                                                                                    <span className="text-sm font-bold text-cyan-400">{pct}%</span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                    <div className="grid grid-cols-2 gap-2">
                                                                        <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20 text-center">
                                                                            <div className="text-xs font-semibold text-violet-400 uppercase mb-2">Average HRV</div>
                                                                            <div className="text-sm font-bold text-slate-100">{results.averageHRV ?? "--"} ms</div>
                                                                        </div>
                                                                        <div className="p-3 rounded-xl bg-pink-500/10 border border-pink-500/20 text-center">
                                                                            <div className="text-xs font-semibold text-pink-400 uppercase mb-2">Average BPM</div>
                                                                            <div className="text-sm font-bold text-slate-100">{results.averageBPM ?? "--"}</div>
                                                                        </div>
                                                                    </div>

                                                                    <div className="p-4 text-center rounded-xl bg-emerald-500/10 text-emerald-300 border border-emerald-500/20" style={{ padding: '6px' }}>
                                                                        <div className="text-sm sm:text-base md:text-lg font-bold mb-2">
                                                                            {Number(results.goodMeditationPct) >= 75 ? `🌟 Excellent Session!` :
                                                                                Number(results.goodMeditationPct) >= 50 ? `🌿 Great Progress!` : `⚠️ Keep Practicing!`}
                                                                        </div>
                                                                        <div className="text-xs sm:text-sm">
                                                                            {Number(results.goodMeditationPct) >= 75 ? `You spent ${Math.round(Number(results.goodMeditationPct))}% in a strong meditative state.` :
                                                                                Number(results.goodMeditationPct) >= 50 ? `You spent ${Math.round(Number(results.goodMeditationPct))}% in a good meditation state.` :
                                                                                    `You're building your meditation foundation. Keep going!`}
                                                                        </div>
                                                                    </div>

                                                                    <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/10" style={{ padding: '10px' }}>
                                                                        <h5 className="text-sm sm:text-base md:text-lg font-bold text-amber-300 mb-3">📊 Session Insights</h5>
                                                                        <div className="text-xs sm:text-sm text-amber-200/90 leading-relaxed space-y-3">
                                                                            {(() => {
                                                                                const alphaPct = results.statePercentages.Relaxed;
                                                                                const thetaPct = results.statePercentages["Meditation"];
                                                                                const betaPct = results.statePercentages.Focused;
                                                                                const dominantText =
                                                                                    results.mostFrequent === 'alpha' ? 'a calm, relaxed state' :
                                                                                        results.mostFrequent === 'theta' ? 'a deeply meditative state' :
                                                                                            results.mostFrequent === 'beta' ? 'an alert or focused state' : 'a restful, sleepy state';
                                                                                const symmetry =
                                                                                    Math.abs(Number(results.avgSymmetry)) < 0.05 ? 'showed balanced brain hemisphere activity' :
                                                                                        Number(results.avgSymmetry) > 0 ? `showed left hemisphere dominance (analytical thinking)` : `showed right hemisphere dominance (creative thinking)`;
                                                                                const feedback =
                                                                                    Number(betaPct) > 30 ? 'Consider focusing on breath awareness to reduce mental chatter in future sessions.' :
                                                                                        Number(thetaPct) > 40 ? "Excellent deep meditation achieved! You're developing strong mindfulness skills." :
                                                                                            "Good foundation building. Regular practice will deepen your meditative states.";
                                                                                return (
                                                                                    <>
                                                                                        <p><strong>State Analysis:</strong> You maintained {dominantText} for {results.duration}, with {alphaPct}% relaxation and {thetaPct}% deep meditation activity.</p>
                                                                                        <p><strong>Brain Balance:</strong> Your session {symmetry}.</p>
                                                                                        <p><strong>Recommendation:</strong> {feedback}</p>
                                                                                    </>
                                                                                );
                                                                            })()}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}
                                />
                            </div>
                        </div>

                        {/* Quote card */}
                        <div className="glass-card rounded-2xl flex flex-col transition-all duration-300 h-1/3 min-h-0 overflow-hidden">
                            <div className="flex-1 flex flex-col overflow-hidden">
                                <QuoteCard
                                    refreshInterval={9000}
                                    darkMode={darkMode}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Second Column - EEG */}
                    <div className="lg:col-span-2 flex flex-col gap-2 h-full min-h-0 overflow-hidden p-2 sm:p-3 md:p-4">

                        {/* EEG header */}
                        <div className="glass-card rounded-2xl py-2 sm:py-3 md:py-4 px-3 sm:px-4 md:px-6 flex items-center justify-center transition-all duration-300 flex-none" style={{ height: "70px" }}>
                            <div className="flex items-center w-full justify-center">
                                <div className="p-2 sm:p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20" style={{ marginRight: '1rem' }}>
                                    <Brain className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 text-cyan-400" style={{ filter: 'drop-shadow(0 0 6px rgba(0,240,255,0.5))' }} />
                                </div>
                                <div className="flex flex-col justify-center">
                                    <h2 className="text-sm sm:text-base md:text-lg lg:text-xl font-semibold text-slate-100 leading-tight">
                                        Brain Activity
                                    </h2>
                                    <p className="text-xs sm:text-sm md:text-base text-slate-400 leading-tight">
                                        Electroencephalogram (EEG)
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Radar charts */}
                        <div className="glass-card rounded-2xl p-2 sm:p-3 md:p-4 transition-all duration-300 h-2/5 min-h-0 overflow-hidden backdrop-blur-sm flex flex-col">
                            <div className="flex-1 min-h-0 overflow-hidden">
                                <div className="flex flex-row h-full gap-2 p-1 sm:p-2">

                                    {/* Left radar */}
                                    <div className="flex-1 flex flex-col h-full">
                                        <div className="rounded-xl p-2 sm:p-4 md:p-6 h-full">
                                            <div className="flex-1 min-h-0 overflow-hidden" style={{ height: 'calc(100% - 30px)' }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <RadarChart
                                                        data={radarDataCh0Ref.current.length ? radarDataCh0Ref.current : bandData}
                                                        cx="50%" cy="50%" outerRadius="65%"
                                                    >
                                                        <PolarGrid strokeDasharray="2 3" stroke="#1e3a5f" strokeOpacity={0.5} />
                                                        <PolarAngleAxis
                                                            dataKey="subject"
                                                            tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
                                                            className="text-xs sm:text-sm"
                                                        />
                                                        <PolarRadiusAxis domain={[0, "auto"]} tick={false} axisLine={false} tickLine={false} />
                                                        <Radar
                                                            name="Ch0"
                                                            dataKey="value"
                                                            stroke={CHANNEL_COLORS.ch0}
                                                            strokeWidth={1.5}
                                                            fill={CHANNEL_COLORS.ch0}
                                                            fillOpacity={0.25}
                                                            dot={{ fill: CHANNEL_COLORS.ch0, strokeWidth: 1, r: 2 }}
                                                        />
                                                    </RadarChart>
                                                </ResponsiveContainer>
                                            </div>
                                            <div className="text-center">
                                                <div className="text-xs sm:text-sm md:text-base font-semibold neon-cyan">Left Hemisphere</div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right radar */}
                                    <div className="flex-1 flex flex-col h-full">
                                        <div className="rounded-xl p-2 sm:p-4 md:p-6 h-full">
                                            <div className="flex-1 min-h-0 overflow-hidden" style={{ height: 'calc(100% - 30px)' }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <RadarChart
                                                        data={radarDataCh1Ref.current.length ? radarDataCh1Ref.current : bandData}
                                                        cx="50%" cy="50%" outerRadius="65%"
                                                    >
                                                        <PolarGrid strokeDasharray="2 3" stroke="#1e3a5f" strokeOpacity={0.5} />
                                                        <PolarAngleAxis
                                                            dataKey="subject"
                                                            tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
                                                            className="text-xs sm:text-sm"
                                                        />
                                                        <PolarRadiusAxis domain={[0, "auto"]} tick={false} axisLine={false} tickLine={false} />
                                                        <Radar
                                                            name="Ch1"
                                                            dataKey="value"
                                                            stroke={CHANNEL_COLORS.ch1}
                                                            strokeWidth={1.5}
                                                            fill={CHANNEL_COLORS.ch1}
                                                            fillOpacity={0.25}
                                                            dot={{ fill: CHANNEL_COLORS.ch1, strokeWidth: 1, r: 2 }}
                                                        />
                                                    </RadarChart>
                                                </ResponsiveContainer>
                                            </div>
                                            <div className="text-center">
                                                <div className="text-xs sm:text-sm md:text-base font-semibold neon-violet">Right Hemisphere</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* EEG waveforms */}
                        <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-hidden">
                            <div className="h-1/2 min-h-0 rounded-xl overflow-hidden p-2 transition-colors duration-300 glass-card">
                                <WebglPlotCanvas
                                    ref={canvaseeg1Ref}
                                    channels={[0]}
                                    colors={{ 0: CHANNEL_COLORS.ch0 }}
                                    gridnumber={50}
                                />
                            </div>
                            <div className="h-1/2 min-h-0 rounded-xl overflow-hidden p-2 transition-colors duration-300 glass-card">
                                <WebglPlotCanvas
                                    ref={canvaseeg2Ref}
                                    channels={[1]}
                                    colors={{ 1: CHANNEL_COLORS.ch1 }}
                                    gridnumber={50}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Third Column - ECG */}
                    <div className="lg:col-span-2 flex flex-col gap-2 h-full min-h-0 overflow-hidden p-2 sm:p-3 md:p-4">

                        {/* ECG header */}
                        <div className="glass-card rounded-2xl py-2 sm:py-3 md:py-4 px-3 sm:px-4 md:px-6 flex items-center justify-center transition-all duration-300 flex-none" style={{ height: "70px" }}>
                            <div className="flex items-center w-full justify-center">
                                {connected && (
                                    <div className={`p-2 sm:p-3 rounded-full bg-pink-500/10 border border-pink-500/20 transition-all duration-300 ${isBeating ? 'scale-110' : 'scale-100'}`} style={{ marginRight: '1rem' }}>
                                        <Heart
                                            className={`text-pink-400 ${isBeating ? 'scale-110' : 'scale-100'} transition-all duration-200 w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8`}
                                            strokeWidth={1.5}
                                            fill={isBeating ? "currentColor" : "none"}
                                            style={{ filter: 'drop-shadow(0 0 6px rgba(255,107,157,0.6))' }}
                                        />
                                    </div>
                                )}
                                <div className="flex flex-col justify-center">
                                    <h2 className="text-sm sm:text-base md:text-lg lg:text-xl font-semibold text-slate-100 leading-tight">Heart Activity</h2>
                                    <p className="text-xs sm:text-sm md:text-base text-slate-400 leading-tight">Electrocardiogram (ECG)</p>
                                </div>
                            </div>
                        </div>

                        {/* BPM + HRV stats */}
                        <div className="glass-card rounded-2xl transition-all duration-300 h-2/5 min-h-0 overflow-hidden flex flex-col" style={{ padding: '0.5rem' }}>
                            {/* BPM Stats */}
                            <div className="grid grid-cols-5 gap-2 flex-shrink-0 mb-3" style={{ padding: '2px' }}>
                                <div className="col-span-2 flex flex-col justify-center pr-1 sm:pr-2 md:pr-3">
                                    <div className="flex items-baseline gap-2">
                                        <span
                                            ref={currentRef}
                                            className="text-lg sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-bold text-pink-400 leading-none"
                                            style={{ textShadow: '0 0 10px rgba(255,107,157,0.4)' }}
                                        >
                                            --
                                        </span>
                                        <span className="text-sm sm:text-sm md:text-md lg:text-lg text-slate-500 leading-none">BPM</span>
                                    </div>
                                </div>

                                <div className="col-span-3 grid grid-cols-3 gap-1 sm:gap-2 md:gap-3">
                                    <div className="flex flex-col items-center justify-center p-1 sm:p-2">
                                        <span className="text-sm text-slate-500 mb-1 sm:mb-2 leading-none">LOW</span>
                                        <div className="flex items-baseline gap-1">
                                            <span ref={lowRef} className="text-xs sm:text-sm md:text-base lg:text-lg font-semibold text-slate-200 leading-none">--</span>
                                            <span className="text-sm sm:text-sm md:text-lg text-slate-500 leading-none">BPM</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-center justify-center p-1 sm:p-2">
                                        <span className="text-sm text-slate-500 mb-1 sm:mb-2 leading-none">AVG</span>
                                        <div className="flex items-baseline gap-1">
                                            <span ref={avgRef} className="text-xs sm:text-sm md:text-base lg:text-lg font-semibold text-slate-200 leading-none">--</span>
                                            <span className="text-sm sm:text-lg md:text-lg text-slate-500 leading-none">BPM</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-center justify-center p-1 sm:p-2">
                                        <span className="text-sm text-slate-500 mb-1 sm:mb-2 leading-none">HIGH</span>
                                        <div className="flex items-baseline gap-1">
                                            <span ref={highRef} className="text-lg sm:text-sm md:text-base lg:text-lg font-semibold text-slate-200 leading-none">--</span>
                                            <span className="text-lg sm:text-xs md:text-lg text-slate-500 leading-none">BPM</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* HRV Plot */}
                            <div className="flex-1 min-h-0 overflow-hidden w-full rounded-xl" style={{ padding: '0.2rem' }}>
                                <HRVPlotCanvas
                                    ref={hrvplotRef}
                                    numPoints={2000}
                                    color="#A78BFA"
                                    darkMode={true}
                                />
                            </div>

                            {/* HRV Stats */}
                            <div className="grid grid-cols-4 gap-1 sm:gap-2 flex-shrink-0 mb-3" style={{ marginBottom: "1px" }}>
                                <div className={`flex flex-col items-center ${statCardBg} rounded-xl`} style={{ padding: '0.3rem' }}>
                                    <span className="text-xs text-slate-500 mb-1">LOW HRV</span>
                                    <div className="flex items-baseline gap-1">
                                        <span ref={hrvLowRef} className="text-sm font-semibold text-slate-200">--</span>
                                        <span className="ml-1 text-slate-500">ms</span>
                                    </div>
                                </div>
                                <div className={`flex flex-col items-center ${statCardBg} rounded-lg`} style={{ padding: '0.3rem' }}>
                                    <span className="text-xs text-slate-500 mb-1">AVG HRV</span>
                                    <div className="flex items-baseline gap-1">
                                        <span ref={hrvAvgRef} className="text-sm font-semibold text-violet-400">--</span>
                                        <span className="ml-1 text-slate-500">ms</span>
                                    </div>
                                </div>
                                <div className={`flex flex-col items-center ${statCardBg} rounded-lg`} style={{ padding: '0.3rem' }}>
                                    <span className="text-xs text-slate-500 mb-1">HIGH HRV</span>
                                    <div className="flex items-baseline gap-1">
                                        <span ref={hrvHighRef} className="text-lg font-semibold text-slate-200">--</span>
                                        <span className="ml-1 text-slate-500">ms</span>
                                    </div>
                                </div>
                                <div className="flex flex-col items-center bg-violet-500/10 border border-violet-500/20 rounded-lg" style={{ padding: '0.3rem' }}>
                                    <span className="text-xs text-violet-400 mb-1">State</span>
                                    <div className="flex items-center" style={{ transform: 'scale(0.8)' }}>
                                        <StateIndicator state={displayState} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ECG waveform */}
                        <div className="flex-1 min-h-0 rounded-xl overflow-hidden p-1 sm:p-2 md:p-3 transition-colors duration-300 glass-card">
                            <WebglPlotCanvas
                                ref={canvasecgRef}
                                channels={[2]}
                                colors={{ 2: CHANNEL_COLORS.ch2 }}
                                gridnumber={100}
                            />
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="h-8 sm:h-9 py-1 bg-[#0B0F19]/80 backdrop-blur-xl border-t border-cyan-500/15 transition-colors duration-300 z-10 flex-shrink-0" style={{ paddingLeft: '0.5rem', paddingRight: '0.5rem' }}>
                <div className="w-full h-full flex flex-col sm:flex-row justify-between items-center px-4 sm:px-6">
                    <div className="text-slate-500 text-xs sm:text-sm md:text-base mb-1 sm:mb-0">
                        <span className="font-medium text-slate-400">CortEX</span> | &copy; {new Date().getFullYear()}{" "}
                        <Link href="https://upsidedownlabs.tech/" target="_blank" className="hover:text-cyan-400 transition-colors">
                            Upside Down Labs
                        </Link>
                    </div>
                    <nav className="sm:ml-auto flex gap-4 sm:gap-6 text-slate-500">
                        <Link className="text-sm hover:text-cyan-400 transition-colors underline-offset-4" target="_blank" href="https://docs.upsidedownlabs.tech/guides/index.html">Guides</Link>
                        <Link className="text-sm hover:text-cyan-400 transition-colors underline-offset-4" href="https://linktr.ee/Upside_Down_Labs_Stores" target="_blank">Stores</Link>
                    </nav>
                </div>
            </footer>
        </div>
    );
}
