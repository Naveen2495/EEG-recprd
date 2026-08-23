"use client";
import React, { useState, useRef, useEffect } from "react";
import { Palette, Check } from "lucide-react";

export interface ThemeOption {
  key: string;
  name: string;
  bg: string;
  panel: string;
  card: string;
  gridLine: string;
  borderGlow: string;
  accent: string;
}

export const THEMES: ThemeOption[] = [
  {
    key: "midnight",
    name: "Midnight",
    bg: "#0B0F19",
    panel: "#111827",
    card: "rgba(17, 24, 39, 0.55)",
    gridLine: "rgba(0, 240, 255, 0.03)",
    borderGlow: "rgba(0, 240, 255, 0.12)",
    accent: "#00F0FF",
  },
  {
    key: "abyss",
    name: "Abyss",
    bg: "#060B14",
    panel: "#0A1422",
    card: "rgba(10, 20, 34, 0.55)",
    gridLine: "rgba(0, 180, 255, 0.03)",
    borderGlow: "rgba(0, 180, 255, 0.12)",
    accent: "#00B4FF",
  },
  {
    key: "forest",
    name: "Forest",
    bg: "#0A1410",
    panel: "#0F1F17",
    card: "rgba(15, 31, 23, 0.55)",
    gridLine: "rgba(0, 255, 136, 0.03)",
    borderGlow: "rgba(0, 255, 136, 0.12)",
    accent: "#00FF88",
  },
  {
    key: "ember",
    name: "Ember",
    bg: "#140A0A",
    panel: "#1F1410",
    card: "rgba(31, 20, 16, 0.55)",
    gridLine: "rgba(255, 107, 53, 0.03)",
    borderGlow: "rgba(255, 107, 53, 0.12)",
    accent: "#FF6B35",
  },
  {
    key: "rose",
    name: "Rose",
    bg: "#140A12",
    panel: "#1F1018",
    card: "rgba(31, 16, 24, 0.55)",
    gridLine: "rgba(255, 107, 157, 0.03)",
    borderGlow: "rgba(255, 107, 157, 0.12)",
    accent: "#FF6B9D",
  },
  {
    key: "slate",
    name: "Slate",
    bg: "#0D0D0F",
    panel: "#161618",
    card: "rgba(22, 22, 24, 0.55)",
    gridLine: "rgba(148, 163, 184, 0.03)",
    borderGlow: "rgba(148, 163, 184, 0.12)",
    accent: "#94A3B8",
  },
];

interface ThemePickerProps {
  currentTheme: string;
  onThemeChange: (key: string) => void;
}

export default function ThemePicker({ currentTheme, onThemeChange }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const active = THEMES.find((t) => t.key === currentTheme) ?? THEMES[0];

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-slate-600/30 hover:border-cyan-500/30 transition-all duration-200 cursor-pointer"
        title="Change background theme"
      >
        <Palette className="w-4 h-4 text-slate-400" />
        <span className="text-xs text-slate-400 hidden sm:inline">{active.name}</span>
        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: active.accent, boxShadow: `0 0 6px ${active.accent}` }} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-44 bg-[#0B0F19] border border-cyan-500/20 rounded-xl shadow-2xl z-50 overflow-hidden" style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.6)" }}>
          <div className="px-3 py-2 text-xs text-slate-500 uppercase tracking-wide font-semibold border-b border-cyan-500/10">
            Background Theme
          </div>
          {THEMES.map((theme) => (
            <button
              key={theme.key}
              onClick={() => {
                onThemeChange(theme.key);
                setOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 transition-colors cursor-pointer text-left
                ${theme.key === currentTheme ? "bg-white/5" : "hover:bg-white/5"}`}
            >
              <div className="w-5 h-5 rounded-lg flex-shrink-0 border border-white/10" style={{ background: theme.bg }}>
                <div className="w-full h-full rounded-lg flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full" style={{ background: theme.accent, boxShadow: `0 0 4px ${theme.accent}` }} />
                </div>
              </div>
              <span className={`text-sm flex-1 ${theme.key === currentTheme ? "text-slate-100 font-medium" : "text-slate-400"}`}>
                {theme.name}
              </span>
              {theme.key === currentTheme && <Check className="w-4 h-4 text-cyan-400" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
