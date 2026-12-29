import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { CalculationResult, CalculatorInputs } from '../types';
import { formatCurrency, formatInteger, formatPercent } from '../utils/calculations';

interface MarginAlertBannerProps {
  inputs: CalculatorInputs;
  result: CalculationResult;
}

export const MarginAlertBanner: React.FC<MarginAlertBannerProps> = ({ inputs, result }) => {
  const {
    healthStatus,
    blendedGrossMarginPct,
    powerUserProfit,
    safeCreditCap70Margin,
    recommendedPriceFor75Margin,
  } = result;

  if (healthStatus === 'healthy') {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 shadow-2xs transition-colors">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Healthy SaaS Margin
              </span>
              <span className="text-emerald-300" aria-hidden="true">&middot;</span>
              <span className="text-xs font-semibold text-emerald-800 tabular-nums">
                {formatPercent(blendedGrossMarginPct)} Blended Margin
              </span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-emerald-950 leading-relaxed">
              {inputs.includePowerUsers
                ? 'Healthy unit economics. Even your top power users remain profitable.'
                : 'Healthy unit economics. Your pricing comfortably clears the 70% SaaS gross margin benchmark.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (healthStatus === 'warning') {
    const isWhaleBleed = inputs.includePowerUsers && powerUserProfit <= 0;
    const whaleLoss = Math.abs(powerUserProfit);

    return (
      <div className="rounded-xl border border-amber-300/90 bg-amber-50/90 p-4 shadow-2xs transition-colors">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <AlertTriangle className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                {isWhaleBleed ? 'Power-User Loss' : 'Margin Squeeze'}
              </span>
              <span className="text-amber-300" aria-hidden="true">&middot;</span>
              <span className="text-xs font-semibold text-amber-900 tabular-nums">
                {formatPercent(blendedGrossMarginPct)} Blended Margin
              </span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-amber-950 leading-relaxed">
              {isWhaleBleed ? (
                <>
                  Power-User Loss Detected: Your blended margin is still positive, but every power
                  user loses you <strong className="tabular-nums">{formatCurrency(whaleLoss)}/mo</strong>.
                  Add a hard credit cap of{' '}
                  <strong className="tabular-nums">
                    {formatInteger(safeCreditCap70Margin)} requests/mo
                  </strong>
                  .
                </>
              ) : (
                <>
                  Margin Squeeze: Blended gross margin is below the 70% SaaS benchmark. Raise price
                  toward{' '}
                  <strong className="tabular-nums">
                    {formatCurrency(Math.ceil(recommendedPriceFor75Margin), 0)}/mo
                  </strong>{' '}
                  or cap included usage at{' '}
                  <strong className="tabular-nums">
                    {formatInteger(safeCreditCap70Margin)} requests/mo
                  </strong>
                  .
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Danger: blendedGrossMarginPct < 50 (distinguish truly underwater <0% vs sub-50% erosion)
  const targetPriceDisplay = formatCurrency(Math.ceil(recommendedPriceFor75Margin), 0);
  const isUnderwater = blendedGrossMarginPct < 0;

  return (
    <div className="rounded-xl border border-rose-300/90 bg-rose-50/90 p-4 shadow-2xs transition-colors">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
          <ShieldAlert className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
              {isUnderwater ? 'Danger: Underwater Pricing' : 'Critical: Sub-50% Gross Margin'}
            </span>
            <span className="text-rose-300" aria-hidden="true">&middot;</span>
            <span className="text-xs font-semibold text-rose-900 tabular-nums">
              {formatPercent(blendedGrossMarginPct)} Blended Margin
            </span>
          </div>
          <p className="mt-1.5 text-sm font-medium text-rose-950 leading-relaxed">
            {isUnderwater
              ? 'Underwater Pricing: Direct unit costs exceed subscription revenue — scaling growth will burn cash directly.'
              : 'Severe Margin Erosion: Sub-50% gross margin leaves little room to cover hosting, R&D, and acquisition costs.'}{' '}
            Raise price to at least <strong className="tabular-nums">{targetPriceDisplay}/mo</strong>
            {inputs.includeFreeTier
              ? ', route free users to a low-cost model, or switch to hybrid credit billing.'
              : ', cap monthly usage, or switch to hybrid credit billing.'}
          </p>
        </div>
      </div>
    </div>
  );
};
