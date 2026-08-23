"use client";
import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { useMotionValue } from "framer-motion";
import { useBleStream } from "../components/Bledata";
import { predictState } from "@/lib/stateClassifier";
import type { State } from "@/components/StateIndicator";
import type { WebglPlotCanvasHandle } from "@/components/WebglPlotCanvas";
import type { HRVPlotCanvasHandle } from "@/components/Hrvwebglplot";

export const CHANNEL_COLORS: Record<string, string> = {
  ch0: "#00F0FF",
  ch1: "#A78BFA",
  ch2: "#FF6B9D",
};

export interface BandData {
  subject: string;
  value: number;
}

export interface SessionDataPoint {
  timestamp: number;
  alpha: number;
  beta: number;
  theta: number;
  delta: number;
  symmetry: number;
  bpm?: number;
  hrv?: number;
}

export interface SessionResults {
  duration: number;
  averages: { alpha: number; beta: number; theta: number; delta: number; symmetry: number };
  mentalState: string;
  stateDescription: string;
  focusScore: string;
  symmetry: string;
  data: SessionDataPoint[];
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
}

interface NeuroContextValue {
  connected: boolean;
  connect: () => void;
  disconnect: () => void;
  displayState: State;
  bpm: number | null;
  hrv: number | null;
  bpmHigh: number | null;
  bpmLow: number | null;
  bpmAvg: number | null;
  hrvHigh: number | null;
  hrvLow: number | null;
  hrvAvg: number | null;
  calmScore: number | null;
  radarDataCh0: BandData[];
  radarDataCh1: BandData[];
  leftMV: ReturnType<typeof useMotionValue<number>>;
  rightMV: ReturnType<typeof useMotionValue<number>>;
  sessionData: SessionDataPoint[];
  sessionResults: SessionResults | null;
  setSessionResults: React.Dispatch<React.SetStateAction<SessionResults | null>>;
  isMeditating: boolean;
  setIsMeditating: (v: boolean) => void;
  startSession: () => void;
  endSession: () => void;
  showResults: boolean;
  setShowResults: React.Dispatch<React.SetStateAction<boolean>>;
  registerEeg1Canvas: (ref: React.RefObject<WebglPlotCanvasHandle | null>) => void;
  registerEeg2Canvas: (ref: React.RefObject<WebglPlotCanvasHandle | null>) => void;
  registerEcgCanvas: (ref: React.RefObject<WebglPlotCanvasHandle | null>) => void;
  registerHrvCanvas: (ref: React.RefObject<HRVPlotCanvasHandle | null>) => void;
}

const NeuroContext = createContext<NeuroContextValue | null>(null);

const SAMPLE_RATE = 500;
const FFT_SIZE = 256;

export function NeuroProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [displayState, setDisplayState] = useState<State>("no_data");
  const [bpm, setBpm] = useState<number | null>(null);
  const [hrv, setHrv] = useState<number | null>(null);
  const [bpmHigh, setBpmHigh] = useState<number | null>(null);
  const [bpmLow, setBpmLow] = useState<number | null>(null);
  const [bpmAvg, setBpmAvg] = useState<number | null>(null);
  const [hrvHigh, setHrvHigh] = useState<number | null>(null);
  const [hrvLow, setHrvLow] = useState<number | null>(null);
  const [hrvAvg, setHrvAvg] = useState<number | null>(null);
  const [calmScore, setCalmScore] = useState<number | null>(null);
  const [radarDataCh0, setRadarDataCh0] = useState<BandData[]>([]);
  const [radarDataCh1, setRadarDataCh1] = useState<BandData[]>([]);
  const [sessionResults, setSessionResults] = useState<SessionResults | null>(null);
  const [isMeditating, setIsMeditating] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const leftMV = useMotionValue(0);
  const rightMV = useMotionValue(0);

  const buf0Ref = useRef<number[]>([]);
  const buf1Ref = useRef<number[]>([]);
  const ecgBufRef = useRef<number[]>([]);
  const sampleCounterRef = useRef(0);
  const sessionDataRef = useRef<SessionDataPoint[]>([]);
  const isMeditatingRef = useRef(false);
  const lastBPMRef = useRef<number | null>(null);
  const lastHRVRef = useRef<number | null>(null);
  const stateWindowRef = useRef<{ state: State; timestamp: number }[]>([]);
  const lastStateUpdateRef = useRef<number>(0);
  const connectionStartRef = useRef<number | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const dataProcessorWorkerRef = useRef<Worker | null>(null);
  const bpmWorkerRef = useRef<Worker | null>(null);

  const eeg1CanvasRef = useRef<WebglPlotCanvasHandle | null>(null);
  const eeg2CanvasRef = useRef<WebglPlotCanvasHandle | null>(null);
  const ecgCanvasRef = useRef<WebglPlotCanvasHandle | null>(null);
  const hrvCanvasRef = useRef<HRVPlotCanvasHandle | null>(null);

  const registerEeg1Canvas = useCallback((ref: React.RefObject<WebglPlotCanvasHandle | null>) => {
    eeg1CanvasRef.current = ref.current;
  }, []);
  const registerEeg2Canvas = useCallback((ref: React.RefObject<WebglPlotCanvasHandle | null>) => {
    eeg2CanvasRef.current = ref.current;
  }, []);
  const registerEcgCanvas = useCallback((ref: React.RefObject<WebglPlotCanvasHandle | null>) => {
    ecgCanvasRef.current = ref.current;
  }, []);
  const registerHrvCanvas = useCallback((ref: React.RefObject<HRVPlotCanvasHandle | null>) => {
    hrvCanvasRef.current = ref.current;
  }, []);

  useEffect(() => {
    isMeditatingRef.current = isMeditating;
  }, [isMeditating]);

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
    if (ecgBufRef.current.length > 2500) ecgBufRef.current.shift();
    if (ecgBufRef.current.length % 500 === 0) {
      bpmWorkerRef.current?.postMessage({
        ecgBuffer: [...ecgBufRef.current],
        sampleRate: 500,
      });
    }
  }, []);

  const datastream = useCallback((data: number[]) => {
    dataProcessorWorkerRef.current?.postMessage({
      command: "process",
      rawData: { counter: data[0], raw0: data[1], raw1: data[2], raw2: data[3] },
    });
  }, []);

  const ble = useBleStream(datastream);

  // Data processor worker
  useEffect(() => {
    const worker = new Worker(
      new URL("../webworker/dataProcessor.worker.ts", import.meta.url),
      { type: "module" }
    );
    worker.onmessage = (e) => {
      if (e.data.type === "processedData") {
        const { counter, eeg0, eeg1, ecg } = e.data.data;
        eeg1CanvasRef.current?.updateData([counter, eeg0, 1]);
        eeg2CanvasRef.current?.updateData([counter, eeg1, 2]);
        ecgCanvasRef.current?.updateData([counter, ecg, 3]);
        onNewSample(eeg0, eeg1);
        onNewECG(ecg);
      }
    };
    dataProcessorWorkerRef.current = worker;
    return () => worker.terminate();
  }, [onNewSample, onNewECG]);

  // Band power worker
  useEffect(() => {
    const w = new Worker(
      new URL("../webworker/bandPower.worker.ts", import.meta.url),
      { type: "module" }
    );
    w.onmessage = (
      e: MessageEvent<{ smooth0: Record<string, number>; smooth1: Record<string, number> }>
    ) => {
      const { smooth0, smooth1 } = e.data;
      leftMV.set(smooth0.beta);
      rightMV.set(smooth1.beta);

      const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
      setRadarDataCh0(Object.entries(smooth0).map(([k, v]) => ({ subject: cap(k), value: v })));
      setRadarDataCh1(Object.entries(smooth1).map(([k, v]) => ({ subject: cap(k), value: v })));

      const score = (Number(smooth0.alpha) + Number(smooth1.alpha)) /
        (Number(smooth0.beta) + Number(smooth1.beta) + 0.001);

      const dataPoint: SessionDataPoint = {
        timestamp: Date.now(),
        alpha: (smooth0.alpha + smooth1.alpha) / 2,
        beta: (smooth0.beta + smooth1.beta) / 2,
        theta: (smooth0.theta + smooth1.theta) / 2,
        delta: (smooth0.delta + smooth1.delta) / 2,
        symmetry: Math.abs(smooth0.alpha - smooth1.alpha),
        bpm: lastBPMRef.current ?? undefined,
        hrv: lastHRVRef.current ?? undefined,
      };
      if (isMeditatingRef.current) {
        sessionDataRef.current.push(dataPoint);
      }
      setCalmScore(score);
    };
    workerRef.current = w;
    return () => w.terminate();
  }, [leftMV, rightMV]);

  // BPM worker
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
        bpm: number | null; high: number | null; low: number | null; avg: number | null;
        hrv: number | null; hrvHigh: number | null; hrvLow: number | null; hrvAvg: number | null;
        sdnn: number; rmssd: number; pnn50: number;
      }>
    ) => {
      const { bpm: b, high, low, avg, hrv: h, hrvHigh, hrvLow, hrvAvg, sdnn, rmssd, pnn50 } = e.data;

      if (h !== null && !isNaN(h)) hrvCanvasRef.current?.updateHRV(h);

      if (b !== null) {
        bpmWindow.push(b);
        if (bpmWindow.length > windowSize) bpmWindow.shift();
        const avgBPM = bpmWindow.reduce((a, c) => a + c, 0) / bpmWindow.length;
        if (displayedBPM === null) displayedBPM = avgBPM;
        else {
          const diff = avgBPM - displayedBPM;
          displayedBPM += Math.sign(diff) * Math.min(Math.abs(diff), maxChange);
        }
        setBpm(Math.round(displayedBPM));
      } else {
        bpmWindow.length = 0;
        displayedBPM = null;
        setBpm(null);
      }
      setBpmHigh(high);
      setBpmLow(low);
      setBpmAvg(avg);
      setHrv(h);
      setHrvHigh(hrvHigh);
      setHrvLow(hrvLow);
      setHrvAvg(hrvAvg);

      const currentState = predictState({ sdnn, rmssd, pnn50 });
      const now = Date.now();
      if (connectionStartRef.current === null) {
        connectionStartRef.current = now;
        lastStateUpdateRef.current = now;
      }
      if (b !== null) lastBPMRef.current = b;
      if (h !== null) lastHRVRef.current = h;

      stateWindowRef.current.push({ state: currentState, timestamp: now });
      const STATE_UPDATE_INTERVAL = 5000;
      const fiveSecondsAgo = now - STATE_UPDATE_INTERVAL;
      stateWindowRef.current = stateWindowRef.current.filter(i => i.timestamp >= fiveSecondsAgo);

      const timeSinceLast = now - lastStateUpdateRef.current;
      const timeSinceConn = now - connectionStartRef.current;
      if (timeSinceConn < STATE_UPDATE_INTERVAL) {
        setDisplayState("no_data");
      } else if (timeSinceLast >= STATE_UPDATE_INTERVAL && stateWindowRef.current.length > 0) {
        const counts: Record<string, number> = {};
        stateWindowRef.current.forEach(i => { counts[i.state] = (counts[i.state] || 0) + 1; });
        const dominant = Object.entries(counts).reduce((a, b) => a[1] > b[1] ? a : b)[0] as State;
        setDisplayState(dominant);
        lastStateUpdateRef.current = now;
      }
    };
    bpmWorkerRef.current = worker;
    return () => worker.terminate();
  }, []);

  useEffect(() => {
    if (ble.connected) {
      connectionStartRef.current = Date.now();
      lastStateUpdateRef.current = Date.now();
      stateWindowRef.current = [];
      setDisplayState("no_data");
    } else {
      connectionStartRef.current = null;
      lastStateUpdateRef.current = 0;
      stateWindowRef.current = [];
      setDisplayState("no_data");
      setBpm(null);
      setHrv(null);
    }
    setConnected(ble.connected);
  }, [ble.connected]);

  const startSession = useCallback(() => {
    sessionDataRef.current = [];
    setIsMeditating(true);
  }, []);

  const endSession = useCallback(() => {
    setIsMeditating(false);
  }, []);

  const value: NeuroContextValue = {
    connected,
    connect: ble.connect,
    disconnect: ble.disconnect,
    displayState,
    bpm,
    hrv,
    bpmHigh,
    bpmLow,
    bpmAvg,
    hrvHigh,
    hrvLow,
    hrvAvg,
    calmScore,
    radarDataCh0,
    radarDataCh1,
    leftMV,
    rightMV,
    sessionData: sessionDataRef.current,
    sessionResults,
    setSessionResults,
    isMeditating,
    setIsMeditating,
    startSession,
    endSession,
    showResults,
    setShowResults,
    registerEeg1Canvas,
    registerEeg2Canvas,
    registerEcgCanvas,
    registerHrvCanvas,
  };

  return <NeuroContext.Provider value={value}>{children}</NeuroContext.Provider>;
}

export function useNeuro() {
  const ctx = useContext(NeuroContext);
  if (!ctx) throw new Error("useNeuro must be used within NeuroProvider");
  return ctx;
}
