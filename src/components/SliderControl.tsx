import React from 'react';

interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  helperText?: string;
  onChange: (value: number) => void;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  prefix,
  suffix,
  helperText,
  onChange,
}) => {
  const clampedPct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange(min);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(max, Math.max(min, parsed));
      onChange(clamped);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-[13px] font-medium text-slate-700 leading-snug"
        >
          {label}
        </label>
        <div className="relative flex items-center">
          {prefix && (
            <span className="pointer-events-none absolute left-2.5 text-xs font-medium text-slate-400">
              {prefix}
            </span>
          )}
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={handleNumberChange}
            className={`w-[92px] rounded-md border border-slate-200/90 bg-slate-50/90 py-1 text-right text-xs font-semibold text-slate-900 tabular-nums shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] transition hover:border-slate-300 focus:border-[#3679FE] focus:bg-white focus:shadow-none focus:outline-none focus:ring-2 focus:ring-[#3679FE]/20 ${
              prefix ? 'pl-5' : 'pl-2'
            } ${suffix ? 'pr-7' : 'pr-2.5'}`}
          />
          {suffix && (
            <span className="pointer-events-none absolute right-2 text-[11px] font-medium text-slate-400">
              {suffix}
            </span>
          )}
        </div>
      </div>

      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: `linear-gradient(to right, #3679FE 0%, #3679FE ${clampedPct}%, #E2E8F0 ${clampedPct}%, #E2E8F0 100%)`,
        }}
        className="tm-slider"
      />

      {helperText && (
        <p className="text-[11px] text-slate-500 leading-tight">{helperText}</p>
      )}
    </div>
  );
};
