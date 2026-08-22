"use client";
import React from "react";
 
const icons = {
  stressed: "😰",
  relaxed: "😌",
  happy: "😄",
  focused: "🧠",
  neutral: "😐",
  mild_stress: "😟",
  no_data: "⏳"
};

const colors: Record<string, string> = {
  stressed: "text-pink-400",
  relaxed: "text-cyan-400",
  happy: "text-emerald-400",
  focused: "text-violet-400",
  neutral: "text-slate-300",
  mild_stress: "text-amber-400",
  no_data: "text-slate-500 animate-pulse"
};

export type State = keyof typeof icons;

export function StateIndicator({ state }: { state: State }) {
  const displayText = state === "no_data" ? "Analyzing..." : state.replace("_", " ");
  
  return (
    <div className={`px-2 rounded-lg flex items-center space-x-2 ${colors[state] ?? "text-slate-300"}`}>
      <span>{icons[state]}</span>
      <span className="font-semibold capitalize text-[0.5em] sm:text-[0.6em] md:text-[0.8em]">
        {displayText}
      </span>
    </div>
  );
}
