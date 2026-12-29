import React from 'react';
import { Gauge, Layers, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import type { CalculationResult, CalculatorInputs } from '../types';
import {
  formatCurrency,
  formatInteger,
  formatPercent,
  formatSignedCurrency,
} from '../utils/calculations';

interface KpiCardsProps {
  inputs: CalculatorInputs;
  result: CalculationResult;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ inputs, result }) => {
  const {
    blendedGrossMarginPct,
    grossProfitPerPaid,
    totalCOGSPerPaid,
    blendedPaidAICost,
    freeTierSubsidyPerPaid,
    stripeFee,
    powerUserProfit,
    powerUserMarginPct,
    breakEvenReqsPerUser,
    healthStatus,
  } = result;

  const marginColorClass =
    healthStatus === 'healthy'
      ? 'text-emerald-600'
      : healthStatus === 'warning'
        ? 'text-amber-600'
        : 'text-rose-600';

  const isPowerUserNegative = powerUserProfit <= 0;

  const cogsParts = [`Paid AI ${formatCurrency(blendedPaidAICost)}`];
  if (inputs.includeFreeTier) {
    cogsParts.push(`Free ${formatCurrency(freeTierSubsidyPerPaid)}`);
  }
  if (inputs.includeStripe) {
    cogsParts.push(`Stripe fee ${formatCurrency(stripeFee)}`);
  }
  const freeTierNote = inputs.includeFreeTier ? ' · excl. free tier' : '';

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      {/* KPI 1: Blended Gross Margin */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Blended Gross Margin</span>
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              healthStatus === 'healthy'
                ? 'bg-emerald-50 text-emerald-600'
                : healthStatus === 'warning'
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-rose-50 text-rose-600'
            }`}
          >
            {blendedGrossMarginPct >= 50 ? (
              <TrendingUp className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
          </span>
        </div>
        <div className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${marginColorClass}`}>
          {formatPercent(blendedGrossMarginPct)}
        </div>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          <span
            className={
              grossProfitPerPaid >= 0
                ? 'font-semibold text-slate-700'
                : 'font-semibold text-rose-600'
            }
          >
            {formatSignedCurrency(grossProfitPerPaid)}
          </span>{' '}
          / paid user
        </p>
      </div>

      {/* KPI 2: Loaded COGS / Paid User */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Loaded COGS / Paid User</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Layers className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {formatCurrency(totalCOGSPerPaid)}
        </div>
        <p className="mt-1 text-[11px] text-slate-500 tabular-nums leading-snug">
          {cogsParts.join(' · ')}
        </p>
      </div>

      {/* KPI 3: Power User Gross Profit (or Paid Seat Gross Profit when Power Users toggle is OFF) */}
      <div
        className={`rounded-xl border p-4 shadow-2xs ${
          isPowerUserNegative
            ? 'border-rose-200 bg-rose-50/40'
            : 'border-[#E2E8F0] bg-white'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            {inputs.includePowerUsers
              ? 'Power User Gross Profit'
              : 'Paid Seat Gross Profit'}
          </span>
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              isPowerUserNegative
                ? 'bg-rose-100 text-rose-600'
                : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            <Zap className="h-4 w-4" />
          </span>
        </div>
        <div
          className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${
            isPowerUserNegative ? 'text-rose-600' : 'text-emerald-600'
          }`}
        >
          {formatSignedCurrency(powerUserProfit)}
        </div>
        <p
          className={`mt-1 text-xs font-medium tabular-nums ${
            isPowerUserNegative ? 'text-rose-600' : 'text-slate-500'
          }`}
        >
          {inputs.includePowerUsers
            ? isPowerUserNegative
              ? `Losing money (${formatPercent(powerUserMarginPct)})${freeTierNote}`
              : `${formatPercent(powerUserMarginPct)} seat margin${freeTierNote}`
            : isPowerUserNegative
              ? `Negative seat margin (${formatPercent(powerUserMarginPct)})${freeTierNote}`
              : `${formatPercent(powerUserMarginPct)} seat margin${freeTierNote}`}
        </p>
      </div>

      {/* KPI 4: Break-Even Usage Cap */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Break-Even Usage Cap</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3679FE]/10 text-[#3679FE]">
            <Gauge className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {breakEvenReqsPerUser >= 999999
            ? 'Unlimited'
            : `${formatInteger(breakEvenReqsPerUser)}`}
          {breakEvenReqsPerUser < 999999 && (
            <span className="ml-1 text-sm font-medium text-slate-500">reqs/mo</span>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {inputs.includeFreeTier
            ? 'Per paid seat break-even (excl. free tier)'
            : 'Exact point where 1 paid seat breaks even'}
        </p>
      </div>
    </div>
  );
};
