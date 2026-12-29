import React from 'react';
import { Lightbulb, ShieldCheck, Sparkles, Tag } from 'lucide-react';
import type { CalculationResult, CalculatorInputs } from '../types';
import {
  formatCurrency,
  formatInteger,
  formatPercent,
} from '../utils/calculations';

interface ActionableFixesProps {
  inputs: CalculatorInputs;
  result: CalculationResult;
  onApplyPrice: (price: number) => void;
}

export const ActionableFixes: React.FC<ActionableFixesProps> = ({
  inputs,
  result,
  onApplyPrice,
}) => {
  const {
    safeCreditCap70Margin,
    recommendedPriceFor75Margin,
    freeTierMiniSavingsPerPaid,
    marginWithMiniFreeTierPct,
    blendedGrossMarginPct,
    powerUserProfit,
    powerUserMarginPct,
    freeUsersPerPaid,
  } = result;

  const currentPeakReqs = inputs.includePowerUsers
    ? inputs.paidReqsPerMonth * inputs.powerUserMultiplier
    : inputs.paidReqsPerMonth;
  const targetPrice = Math.ceil(recommendedPriceFor75Margin);
  const priceDelta = targetPrice - inputs.monthlyPrice;
  const canApplyTargetPrice = priceDelta > 0 && targetPrice <= 299;
  const marginLiftPts = marginWithMiniFreeTierPct - blendedGrossMarginPct;
  const showFreeTierFix = inputs.includeFreeTier && freeUsersPerPaid > 0 && inputs.freeUserReqsPerMonth > 0;

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
      <div className="mb-3.5 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3679FE]/10 text-[#3679FE]">
          <Lightbulb className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Automated Pricing &amp; Margin Fixes
          </h3>
          <p className="text-xs text-slate-500">
            Calculated live from your unit economics
          </p>
        </div>
      </div>

      <ul className="space-y-2.5">
        {/* Fix 1: Monthly Credit Cap for 70% Gross Margin Floor */}
        <li className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#3679FE]" />
          <div className="text-xs text-slate-700 leading-relaxed">
            <span className="font-semibold text-slate-900">70% margin credit cap: </span>
            {safeCreditCap70Margin >= 999999 ? (
              <>Token cost is $0.00/req, so no hard cap is needed.</>
            ) : (
              <>
                Cap included usage at{' '}
                <strong className="text-slate-900 tabular-nums">
                  {formatInteger(safeCreditCap70Margin)} reqs/mo
                </strong>{' '}
                per seat (bill overages above this).{' '}
                {inputs.includePowerUsers ? (
                  powerUserProfit <= 0 ? (
                    <>
                      Power users currently hit{' '}
                      <span className="font-semibold text-rose-600 tabular-nums">
                        {formatInteger(currentPeakReqs)} reqs/mo
                      </span>
                      , losing money per seat.
                    </>
                  ) : currentPeakReqs > safeCreditCap70Margin ? (
                    <>
                      Power users ({formatInteger(currentPeakReqs)} reqs/mo) stay cash-positive (
                      <span className="font-semibold text-amber-700 tabular-nums">
                        {formatPercent(powerUserMarginPct)} margin
                      </span>
                      ), but pull you below the 70% target.
                    </>
                  ) : (
                    <>
                      Power users ({formatInteger(currentPeakReqs)} reqs/mo) stay within the 70%
                      margin floor.
                    </>
                  )
                ) : currentPeakReqs > safeCreditCap70Margin ? (
                  <>
                    Typical usage ({formatInteger(currentPeakReqs)} reqs/mo) exceeds this 70% floor.
                  </>
                ) : (
                  <>
                    Typical usage ({formatInteger(currentPeakReqs)} reqs/mo) stays within the 70% floor.
                  </>
                )}
              </>
            )}
          </div>
        </li>

        {/* Fix 2: Target 75% SaaS Margin Price (+ 1-click Try button) */}
        <li className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-start gap-3">
            <Tag className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div className="text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">75% margin target price: </span>
              {priceDelta > 0 ? (
                <>
                  Price at least{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {formatCurrency(targetPrice, 0)}/mo
                  </strong>{' '}
                  (
                  <span className="font-semibold text-amber-700 tabular-nums">
                    +{formatCurrency(priceDelta, 0)}/mo
                  </span>{' '}
                  vs. current {formatCurrency(inputs.monthlyPrice, 0)}/mo).
                </>
              ) : (
                <>
                  Your {formatCurrency(inputs.monthlyPrice, 0)}/mo plan already clears the 75%
                  benchmark (floor:{' '}
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatCurrency(Math.max(1, targetPrice), 0)}/mo
                  </span>
                  ).
                </>
              )}
            </div>
          </div>

          {canApplyTargetPrice && (
            <button
              type="button"
              onClick={() => onApplyPrice(targetPrice)}
              className="shrink-0 cursor-pointer rounded-md bg-[#3679FE]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] tabular-nums transition hover:bg-[#3679FE]/18 active:scale-[0.98]"
            >
              Try {formatCurrency(targetPrice, 0)}/mo
            </button>
          )}
        </li>

        {/* Fix 3: Route Free Users to Low-Cost Model (only when Free Tier is active) */}
        {showFreeTierFix && (
          <li className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">
                Route free tier to Haiku 5.5 / GPT-6 Luna ($0.10/$0.50):{' '}
              </span>
              {freeTierMiniSavingsPerPaid > 0.01 ? (
                <>
                  Saves{' '}
                  <strong className="text-emerald-700 tabular-nums">
                    {formatCurrency(freeTierMiniSavingsPerPaid)}/mo
                  </strong>{' '}
                  per paid user, lifting blended margin by{' '}
                  <strong className="text-slate-900 tabular-nums">
                    +{marginLiftPts.toFixed(1)} pts
                  </strong>{' '}
                  to{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {formatPercent(marginWithMiniFreeTierPct)}
                  </strong>
                  .
                </>
              ) : (
                <>
                  Your model is already at or below $0.10/$0.50 — focus on improving conversion
                  above {inputs.conversionRatePct}% or tightening free limits.
                </>
              )}
            </div>
          </li>
        )}
      </ul>
    </section>
  );
};
