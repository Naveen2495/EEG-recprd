"use client";
import React from "react";
import { Heart } from "lucide-react";
import { useNeuro } from "@/lib/neuroContext";
import { MeditationSession } from "@/components/MeditationSession";
import MeditationWaveform from "@/components/MeditationWaveform";

export default function SessionsView() {
  const neuro = useNeuro();

  return (
    <div className="h-full w-full overflow-y-auto p-3 sm:p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Header */}
        <div className="glass-card rounded-2xl p-4 flex items-center gap-3">
          <div className="p-3 rounded-xl bg-pink-500/10 border border-pink-500/20">
            <Heart className="w-6 h-6 text-pink-400" style={{ filter: "drop-shadow(0 0 6px currentColor)" }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100 mb-1">Meditation Sessions</h1>
            <p className="text-sm text-slate-400">Start a guided session and review your meditation insights</p>
          </div>
        </div>

        {/* Session manager */}
        <div className="glass-card rounded-2xl p-4 sm:p-6">
          <div className="w-full flex justify-center mb-4">
            <h3 className="text-lg font-semibold neon-violet">Meditation Mode</h3>
          </div>
          <MeditationSession
            connected={neuro.connected}
            onStartSession={neuro.startSession}
            onEndSession={neuro.endSession}
            sessionData={neuro.sessionData}
            darkMode={true}
            sessionResults={neuro.sessionResults}
            setSessionResults={neuro.setSessionResults}
            setShowResults={neuro.setShowResults}
            renderSessionResults={(results) => (
              <>
                <div className="flex justify-center items-center h-full">
                  <button
                    onClick={() => neuro.setSessionResults(null)}
                    className="neon-btn min-w-[120px] max-w-[160px] w-auto px-6 py-2.5 text-xs sm:text-sm rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    Start New Session
                  </button>
                </div>

                {neuro.showResults && (
                  <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50">
                    <div className="w-full max-w-4xl mx-4 sm:mx-6 my-6 bg-[#0B0F19] border border-cyan-500/20 rounded-2xl max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl" style={{ boxShadow: "0 0 40px rgba(0,240,255,0.1)" }}>
                      <div className="relative flex items-center justify-center top-0 z-10 mb-4 h-14 border-b border-cyan-500/15">
                        <h4 className="absolute left-1/2 -translate-x-1/2 text-lg font-bold neon-cyan">
                          Session Complete: Meditation Insights
                        </h4>
                        <button
                          onClick={() => neuro.setShowResults(false)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-xl text-slate-400 hover:text-pink-400 p-2 hover:bg-pink-500/10 rounded-xl transition-colors cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                      <div className="flex flex-col lg:flex-row p-6 flex-1">
                        <div className="flex-1 min-w-0 m-2.5">
                          <MeditationWaveform
                            data={neuro.sessionData}
                            sessionDuration={
                              neuro.sessionData.length > 1
                                ? Math.floor((neuro.sessionData.at(-1)!.timestamp! - neuro.sessionData[0].timestamp!) / 60000)
                                : 0
                            }
                            darkMode={true}
                          />
                        </div>
                        <div className="flex-1 min-w-0 lg:pl-6 m-2.5">
                          <div className="flex flex-col gap-2">
                            <div className="text-center py-4 px-6 rounded-xl bg-gradient-to-r from-cyan-500/10 to-violet-500/10 border border-cyan-500/20">
                              <div className="text-lg font-bold text-cyan-400 mb-2">
                                {results.mostFrequent === "alpha" ? "Deep Relaxation" :
                                  results.mostFrequent === "theta" ? "Profound Meditation" :
                                    results.mostFrequent === "beta" ? "Active Focus" :
                                      results.mostFrequent === "delta" ? "Restful State" : "Balanced State"}
                              </div>
                              <div className="text-sm text-slate-400">Primary mental state during session</div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20 text-center">
                                <div className="text-xs font-semibold text-violet-400 uppercase mb-2">Dominant State</div>
                                <div className="text-sm font-bold capitalize text-slate-100">{results.mostFrequent}</div>
                              </div>
                              <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-center">
                                <div className="text-xs font-semibold text-cyan-400 uppercase mb-2">Duration</div>
                                <div className="text-sm font-bold text-slate-100">{results.duration}</div>
                              </div>
                              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                                <div className="text-xs font-semibold text-emerald-400 uppercase mb-2">Symmetry</div>
                                <div className="text-sm font-bold text-slate-100">
                                  {Math.abs(Number(results.avgSymmetry)) < 0.1 ? "Balanced" : Number(results.avgSymmetry) > 0 ? "Left" : "Right"}
                                </div>
                              </div>
                            </div>
                            <div className="space-y-3">
                              <h4 className="text-base font-bold neon-cyan pb-2 border-b border-cyan-500/15">Brainwave Analysis</h4>
                              <div className="grid grid-cols-2 gap-2">
                                {Object.entries(results.statePercentages).map(([state, pct]) => (
                                  <div key={state} className="flex justify-between items-center px-3 py-3 rounded-xl bg-white/5 border border-cyan-500/10">
                                    <span className="text-sm font-medium text-slate-300">{state}</span>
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
                            <div className="p-4 text-center rounded-xl bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                              <div className="text-base font-bold mb-2">
                                {Number(results.goodMeditationPct) >= 75 ? "Excellent Session!" :
                                  Number(results.goodMeditationPct) >= 50 ? "Great Progress!" : "Keep Practicing!"}
                              </div>
                              <div className="text-sm">
                                {Number(results.goodMeditationPct) >= 75 ? `You spent ${Math.round(Number(results.goodMeditationPct))}% in a strong meditative state.` :
                                  Number(results.goodMeditationPct) >= 50 ? `You spent ${Math.round(Number(results.goodMeditationPct))}% in a good meditation state.` :
                                    "You're building your meditation foundation. Keep going!"}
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
    </div>
  );
}
