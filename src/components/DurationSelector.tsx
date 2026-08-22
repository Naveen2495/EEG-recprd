import React from 'react';

interface DurationSelectorProps {
  selectedDuration: number;
  onDurationChange: (duration: number) => void;
  disabled: boolean;
  darkMode: boolean;
}

export const DurationSelector: React.FC<DurationSelectorProps> = ({
  selectedDuration,
  onDurationChange,
  disabled,
}) => {
  const durations = [5, 10, 15, 30, 45, 60];

  return (
    <div className="space-y-4 w-full max-w-md flex flex-col items-center">
      <h3 className="text-center text-sm font-medium text-slate-400">
        Select Meditation Duration
      </h3>

      <div className="grid grid-cols-3 gap-3 w-[calc(100%-1rem)]">
        {durations.map((duration) => (
          <button
            key={duration}
            onClick={() => onDurationChange(duration)}
            disabled={disabled}
            className={`
              relative group flex flex-col items-center justify-center p-3 sm:p-4
              rounded-xl border transition-all duration-200
              ${selectedDuration === duration
                ? 'bg-cyan-500/15 border-cyan-400/40 shadow-md transform scale-105'
                : 'bg-white/5 border-cyan-500/10 hover:border-cyan-500/25'
              }
              ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
            `}
            style={selectedDuration === duration ? { boxShadow: '0 0 16px rgba(0,240,255,0.15)' } : {}}
          >
            <span className={`text-xl font-semibold mb-1 ${selectedDuration === duration ? 'text-cyan-400' : 'text-slate-200'}`}>
              {duration}
            </span>
            <span className={`text-xs ${selectedDuration === duration ? 'text-cyan-300/80' : 'text-slate-500'}`}>
              min
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
