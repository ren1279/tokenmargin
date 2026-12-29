export type ModelProvider = 'Anthropic' | 'OpenAI' | 'Google Gemini' | 'DeepSeek' | 'Custom';

export type ModelId =
  | 'claude-fable-5-2'
  | 'claude-opus-5-6'
  | 'claude-sonnet-5-6'
  | 'claude-haiku-5-5'
  | 'gpt-6-3-astra'
  | 'gpt-6-2-sol'
  | 'gpt-6-1-terra'
  | 'gpt-6-luna'
  | 'gemini-carbon'
  | 'gemini-neon'
  | 'gemini-hydrogen'
  | 'gemini-3-8-flash'
  | 'deepseek-v4-pro'
  | 'deepseek-v4-1-flash'
  | 'custom';

export interface ModelPreset {
  id: ModelId;
  provider: ModelProvider;
  label: string;
  inputPricePer1M: number;
  outputPricePer1M: number;
  tagline: string;
}

export interface CalculatorInputs {
  modelId: ModelId;
  inputPricePer1M: number;
  outputPricePer1M: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  paidReqsPerMonth: number;
  monthlyPrice: number;
  includePowerUsers: boolean;
  powerUserSharePct: number;
  powerUserMultiplier: number;
  includeFreeTier: boolean;
  conversionRatePct: number;
  freeUserReqsPerMonth: number;
  includeStripe: boolean;
}

export interface ScenarioPreset {
  id: string;
  pillLabel: string;
  title: string;
  priceTag: string;
  summary: string;
  tone: 'healthy' | 'warning' | 'danger';
  name: string;
  inputs: CalculatorInputs;
}

export type MarginHealthStatus = 'healthy' | 'warning' | 'danger';

export interface MarginCliffPoint {
  multiplier: number;
  label: string;
  userProfit: number;
  userCost: number;
  isCurrentMultiplier: boolean;
}

export interface CalculationResult {
  costPerReq: number;
  basePaidAICost: number;
  powerUserAICost: number;
  blendedPaidAICost: number;
  freeUsersPerPaid: number;
  freeTierSubsidyPerPaid: number;
  stripeFee: number;
  totalCOGSPerPaid: number;
  grossProfitPerPaid: number;
  blendedGrossMarginPct: number;
  powerUserProfit: number;
  powerUserMarginPct: number;
  breakEvenReqsPerUser: number;
  safeCreditCap70Margin: number;
  recommendedPriceFor75Margin: number;
  healthStatus: MarginHealthStatus;
  isWhaleBleed: boolean;
  freeTierMiniSavingsPerPaid: number;
  marginWithMiniFreeTierPct: number;
  cliffSeries: MarginCliffPoint[];
}

export type PaywallTriggerLocation = 'export_pdf_btn' | 'benchmarks_card';

export type WaitlistFeatureOption =
  | 'Investor-ready PDF export'
  | '50+ AI SaaS pricing & margin benchmarks'
  | 'Multi-model routing simulator'
  | 'Shareable scenario links';
