import React, { useEffect, useState } from 'react';
import { Activity, Check, Sparkles } from 'lucide-react';
import { SCENARIO_PRESETS } from '../data/presets';
import type { ScenarioPreset } from '../types';

interface HeaderProps {
  activePresetId: string | null;
  onSelectPreset: (preset: ScenarioPreset) => void;
}

const AUTO_ROTATE_MS = 2500;

export const Header: React.FC<HeaderProps> = ({ activePresetId, onSelectPreset }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % SCENARIO_PRESETS.length);
    }, AUTO_ROTATE_MS);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  const currentPreset = SCENARIO_PRESETS[currentIndex];
  const isApplied = activePresetId === currentPreset.id;

  const toneDotClass =
    currentPreset.tone === 'healthy'
      ? 'bg-emerald-500'
      : currentPreset.tone === 'warning'
        ? 'bg-amber-500'
        : 'bg-rose-500';

  return (
    <header className="border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
          {/* Brand Lockup */}
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3679FE] text-white shadow-xs">
                <Activity className="h-4.5 w-4.5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                Token<span className="text-[#3679FE]">Margin</span>
              </span>
              <span className="hidden border-l border-slate-200 pl-2.5 text-xs font-medium text-slate-400 sm:inline-block">
                AI SaaS Margin Stress-Tester
              </span>
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 lg:whitespace-nowrap">
              Stress-test your AI SaaS pricing before power users and free tiers destroy your
              margins.
            </p>
          </div>

          {/* Minimalist Rotating Sample (hover to pause, click to apply) */}
          <div className="flex shrink-0 items-center gap-2 self-start lg:self-auto">
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-[#3679FE]" />
              <span>Try Sample:</span>
            </span>

            <button
              type="button"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onFocus={() => setIsPaused(true)}
              onBlur={() => setIsPaused(false)}
              onClick={() => onSelectPreset(currentPreset)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-xs transition active:scale-[0.99] ${
                isApplied
                  ? 'bg-[#3679FE] text-white shadow-xs'
                  : 'bg-[#3679FE]/[0.08] text-slate-800 hover:bg-[#3679FE]/[0.14]'
              }`}
            >
              <span
                key={currentPreset.id}
                className="tm-slide-in inline-flex min-w-[152px] items-center gap-1.5 font-semibold tabular-nums"
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    isApplied ? 'bg-white' : toneDotClass
                  }`}
                />
                <span className="truncate">{currentPreset.pillLabel}</span>
              </span>

              {isApplied && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
