import type {
  CalculationResult,
  CalculatorInputs,
  MarginCliffPoint,
  MarginHealthStatus,
} from '../types';

const MINI_INPUT_PRICE_PER_1M = 0.1;
const MINI_OUTPUT_PRICE_PER_1M = 0.5;

export function calculateTokenMargin(inputs: CalculatorInputs): CalculationResult {
  const {
    inputPricePer1M,
    outputPricePer1M,
    avgInputTokens,
    avgOutputTokens,
    paidReqsPerMonth,
    monthlyPrice,
    includePowerUsers,
    powerUserSharePct,
    powerUserMultiplier,
    includeFreeTier,
    conversionRatePct,
    freeUserReqsPerMonth,
    includeStripe,
  } = inputs;

  // Core per-request and user AI costs
  const costPerReq =
    (avgInputTokens / 1_000_000) * inputPricePer1M +
    (avgOutputTokens / 1_000_000) * outputPricePer1M;

  const effectivePowerShare = includePowerUsers ? powerUserSharePct : 0;
  const effectivePowerMultiplier = includePowerUsers ? powerUserMultiplier : 1;

  const basePaidAICost = paidReqsPerMonth * costPerReq;
  const powerUserAICost = basePaidAICost * effectivePowerMultiplier;
  const blendedPaidAICost =
    ((100 - effectivePowerShare) / 100) * basePaidAICost +
    (effectivePowerShare / 100) * powerUserAICost;

  // Free-tier subsidy per paid user
  const safeConversion = Math.max(0.1, conversionRatePct);
  const freeUsersPerPaid =
    !includeFreeTier || safeConversion >= 100 ? 0 : 100 / safeConversion - 1;
  const freeTierSubsidyPerPaid = includeFreeTier
    ? freeUsersPerPaid * freeUserReqsPerMonth * costPerReq
    : 0;

  // Payment processing fee
  const stripeFee = includeStripe ? monthlyPrice * 0.029 + 0.3 : 0;

  // Totals & blended margin
  const totalCOGSPerPaid = blendedPaidAICost + freeTierSubsidyPerPaid + stripeFee;
  const grossProfitPerPaid = monthlyPrice - totalCOGSPerPaid;
  const blendedGrossMarginPct =
    monthlyPrice > 0 ? (grossProfitPerPaid / monthlyPrice) * 100 : 0;

  // Individual power-user economics
  const powerUserProfit = monthlyPrice - powerUserAICost - stripeFee;
  const powerUserMarginPct =
    monthlyPrice > 0 ? (powerUserProfit / monthlyPrice) * 100 : 0;

  // Usage caps
  const breakEvenReqsPerUser =
    costPerReq > 0
      ? Math.max(0, Math.floor((monthlyPrice - stripeFee) / costPerReq))
      : 999999;

  // Max requests per user that still preserve a 70% gross margin floor (COGS <= 30% of price)
  const safeCreditCap70Margin =
    costPerReq > 0
      ? Math.max(0, Math.floor((monthlyPrice * 0.3 - stripeFee) / costPerReq))
      : 999999;

  // Recommended price for 75% blended gross margin
  const denominator = includeStripe ? 1 - 0.75 - 0.029 : 1 - 0.75;
  const recommendedPriceFor75Margin =
    (blendedPaidAICost + freeTierSubsidyPerPaid + (includeStripe ? 0.3 : 0)) / denominator;

  // Health classification
  let healthStatus: MarginHealthStatus;
  if (blendedGrossMarginPct >= 70 && powerUserProfit > 0) {
    healthStatus = 'healthy';
  } else if (blendedGrossMarginPct >= 50) {
    healthStatus = 'warning';
  } else {
    healthStatus = 'danger';
  }

  const isWhaleBleed = blendedGrossMarginPct >= 50 && powerUserProfit <= 0;

  // Actionable fix helper: routing free users to Haiku 5.5 / GPT-6 Luna ($0.10 / $0.50)
  const miniCostPerReq =
    (avgInputTokens / 1_000_000) * MINI_INPUT_PRICE_PER_1M +
    (avgOutputTokens / 1_000_000) * MINI_OUTPUT_PRICE_PER_1M;
  const miniFreeTierSubsidy = freeUsersPerPaid * freeUserReqsPerMonth * miniCostPerReq;
  const freeTierMiniSavingsPerPaid = Math.max(
    0,
    freeTierSubsidyPerPaid - miniFreeTierSubsidy
  );
  const newCOGSWithMiniFree = totalCOGSPerPaid - freeTierMiniSavingsPerPaid;
  const marginWithMiniFreeTierPct =
    monthlyPrice > 0
      ? ((monthlyPrice - newCOGSWithMiniFree) / monthlyPrice) * 100
      : 0;

  // Chart B: Power-User Margin Cliff from 1x to max(12, effectivePowerMultiplier)
  const maxMultiplier = Math.max(12, Math.round(effectivePowerMultiplier));
  const cliffSeries: MarginCliffPoint[] = [];
  for (let m = 1; m <= maxMultiplier; m += 1) {
    const userCost = basePaidAICost * m + stripeFee;
    const userProfit = monthlyPrice - userCost;
    cliffSeries.push({
      multiplier: m,
      label: `${m}x`,
      userProfit: Number(userProfit.toFixed(2)),
      userCost: Number(userCost.toFixed(2)),
      isCurrentMultiplier: m === Math.round(effectivePowerMultiplier),
    });
  }

  return {
    costPerReq,
    basePaidAICost,
    powerUserAICost,
    blendedPaidAICost,
    freeUsersPerPaid,
    freeTierSubsidyPerPaid,
    stripeFee,
    totalCOGSPerPaid,
    grossProfitPerPaid,
    blendedGrossMarginPct,
    powerUserProfit,
    powerUserMarginPct,
    breakEvenReqsPerUser,
    safeCreditCap70Margin,
    recommendedPriceFor75Margin,
    healthStatus,
    isWhaleBleed,
    freeTierMiniSavingsPerPaid,
    marginWithMiniFreeTierPct,
    cliffSeries,
  };
}

export function formatCurrency(value: number, decimals = 2): string {
  const isNegative = value < 0;
  const formatted = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${isNegative ? '-' : ''}$${formatted}`;
}

export function formatSignedCurrency(value: number, decimals = 2): string {
  if (Math.abs(value) < 0.005) return '$0.00';
  const sign = value > 0 ? '+' : '-';
  const formatted = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}$${formatted}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatInteger(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}
