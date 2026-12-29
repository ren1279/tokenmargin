import React from 'react';
import {
  Cpu,
  CreditCard,
  ExternalLink,
  Flame,
  Gift,
  Wallet,
} from 'lucide-react';
import {
  MODEL_PRESETS,
  MODEL_PROVIDERS,
  PROVIDER_PRICING_DOCS,
} from '../data/presets';
import type { CalculatorInputs, ModelId } from '../types';
import { formatCurrency, formatInteger } from '../utils/calculations';
import { SliderControl } from './SliderControl';

interface CalculatorControlsProps {
  inputs: CalculatorInputs;
  costPerReq: number;
  freeUsersPerPaid: number;
  freeTierSubsidyPerPaid: number;
  stripeFee: number;
  onModelChange: (modelId: ModelId) => void;
  onUpdateField: <K extends keyof CalculatorInputs>(
    field: K,
    value: CalculatorInputs[K],
    actionType?: 'slider_change' | 'model_change'
  ) => void;
}

interface ToggleSwitchProps {
  checked: boolean;
  label: string;
  onToggle: () => void;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, label, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#3679FE]/30 focus:ring-offset-1 ${
      checked ? 'bg-[#3679FE]' : 'bg-slate-200'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-150 ${
        checked ? 'translate-x-4.5' : 'translate-x-0.5'
      }`}
    />
  </button>
);

export const CalculatorControls: React.FC<CalculatorControlsProps> = ({
  inputs,
  costPerReq,
  freeUsersPerPaid,
  freeTierSubsidyPerPaid,
  stripeFee,
  onModelChange,
  onUpdateField,
}) => {
  const activeModel = MODEL_PRESETS.find((m) => m.id === inputs.modelId);
  const docLink = activeModel ? PROVIDER_PRICING_DOCS[activeModel.provider] : undefined;

  const powerUserReqsPerMonth = inputs.paidReqsPerMonth * inputs.powerUserMultiplier;
  const formattedFreeUsers = Number.isInteger(freeUsersPerPaid)
    ? String(freeUsersPerPaid)
    : freeUsersPerPaid.toFixed(1);

  const handlePriceInput = (field: 'inputPricePer1M' | 'outputPricePer1M', raw: string) => {
    const parsed = Math.max(0, Number(raw) || 0);
    onUpdateField(field, parsed, 'model_change');
    if (inputs.modelId !== 'custom') {
      onUpdateField('modelId', 'custom', 'model_change');
    }
  };

  return (
    <div className="space-y-4">
      {/* Card 1: AI Cost per Request (Model + Token Rates + Tokens/Req) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3679FE]/10 text-[#3679FE]">
              <Cpu className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-slate-900">AI Cost per Request</h2>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            <span className="font-semibold text-slate-800">{formatCurrency(costPerReq, 4)}</span> / req
          </span>
        </div>

        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="model-select"
                className="block text-[13px] font-medium text-slate-700"
              >
                Model
              </label>
              {docLink && (
                <a
                  href={docLink.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#3679FE] hover:underline"
                >
                  <span>{docLink.label}</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              )}
            </div>
            <select
              id="model-select"
              value={inputs.modelId}
              onChange={(e) => onModelChange(e.target.value as ModelId)}
              className="w-full rounded-md border border-slate-200/90 bg-slate-50/90 py-2 px-3 text-sm font-medium text-slate-900 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] transition hover:border-slate-300 focus:border-[#3679FE] focus:bg-white focus:shadow-none focus:outline-none focus:ring-2 focus:ring-[#3679FE]/20"
            >
              {MODEL_PROVIDERS.map((provider) => {
                const groupModels = MODEL_PRESETS.filter((m) => m.provider === provider);
                return (
                  <optgroup key={provider} label={provider}>
                    {groupModels.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.label} (
                        {model.id === 'custom'
                          ? 'Custom $/1M'
                          : `$${model.inputPricePer1M.toFixed(2)} / $${model.outputPricePer1M.toFixed(2)}`}
                        )
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="input-price"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Input $/1M tokens
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                  $
                </span>
                <input
                  id="input-price"
                  type="number"
                  min={0}
                  max={500}
                  step={0.05}
                  value={inputs.inputPricePer1M}
                  onChange={(e) => handlePriceInput('inputPricePer1M', e.target.value)}
                  className="w-full rounded-md border border-slate-200/90 bg-slate-50/90 py-1.5 pl-6 pr-2.5 text-sm font-semibold text-slate-900 tabular-nums shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] transition hover:border-slate-300 focus:border-[#3679FE] focus:bg-white focus:shadow-none focus:outline-none focus:ring-2 focus:ring-[#3679FE]/20"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="output-price"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Output $/1M tokens
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                  $
                </span>
                <input
                  id="output-price"
                  type="number"
                  min={0}
                  max={500}
                  step={0.05}
                  value={inputs.outputPricePer1M}
                  onChange={(e) => handlePriceInput('outputPricePer1M', e.target.value)}
                  className="w-full rounded-md border border-slate-200/90 bg-slate-50/90 py-1.5 pl-6 pr-2.5 text-sm font-semibold text-slate-900 tabular-nums shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] transition hover:border-slate-300 focus:border-[#3679FE] focus:bg-white focus:shadow-none focus:outline-none focus:ring-2 focus:ring-[#3679FE]/20"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-3.5">
            <SliderControl
              id="avg-input-tokens"
              label="Input Tokens / Request"
              value={inputs.avgInputTokens}
              min={500}
              max={50000}
              step={500}
              onChange={(v) => onUpdateField('avgInputTokens', v)}
            />

            <SliderControl
              id="avg-output-tokens"
              label="Output Tokens / Request"
              value={inputs.avgOutputTokens}
              min={100}
              max={10000}
              step={100}
              onChange={(v) => onUpdateField('avgOutputTokens', v)}
            />
          </div>
        </div>
      </section>

      {/* Card 2: Paid Plan & Usage (Price + Stripe Fee + Typical Paid Usage) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Wallet className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-semibold text-slate-900">Paid Plan</h2>
        </div>

        <div className="space-y-4">
          <SliderControl
            id="monthly-price"
            label="Subscription Price / Month"
            value={inputs.monthlyPrice}
            min={5}
            max={299}
            step={1}
            prefix="$"
            onChange={(v) => onUpdateField('monthlyPrice', v)}
          />

          <SliderControl
            id="paid-reqs"
            label="Typical Paid Requests / Month"
            value={inputs.paidReqsPerMonth}
            min={10}
            max={2000}
            step={10}
            onChange={(v) => onUpdateField('paidReqsPerMonth', v)}
          />

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-slate-400" />
              <span className="text-[13px] font-medium text-slate-700">
                Stripe Fee (2.9% + $0.30)
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                {inputs.includeStripe ? formatCurrency(stripeFee) : '$0.00'}
              </span>
            </div>

            <ToggleSwitch
              checked={inputs.includeStripe}
              label="Include Stripe Fees"
              onToggle={() => onUpdateField('includeStripe', !inputs.includeStripe)}
            />
          </div>
        </div>
      </section>

      {/* Card 3: Power Users (ON/OFF Toggle) */}
      <section
        className={`rounded-xl border p-5 shadow-2xs transition-colors ${
          inputs.includePowerUsers
            ? 'border-amber-200/80 bg-amber-50/40'
            : 'border-[#E2E8F0] bg-white'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                inputs.includePowerUsers
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Power Users</h2>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {inputs.includePowerUsers
                  ? `${inputs.powerUserSharePct}% of paid · ${formatInteger(powerUserReqsPerMonth)} reqs/mo`
                  : 'Off — uniform paid usage'}
              </p>
            </div>
          </div>

          <ToggleSwitch
            checked={inputs.includePowerUsers}
            label="Enable Power-User Stress Test"
            onToggle={() => onUpdateField('includePowerUsers', !inputs.includePowerUsers)}
          />
        </div>

        {inputs.includePowerUsers && (
          <div className="mt-4 space-y-4 border-t border-amber-200/60 pt-4">
            <SliderControl
              id="power-user-share"
              label="% of Paid Users"
              value={inputs.powerUserSharePct}
              min={1}
              max={30}
              step={1}
              suffix="%"
              onChange={(v) => onUpdateField('powerUserSharePct', v)}
            />

            <SliderControl
              id="power-user-multiplier"
              label="Usage vs. Typical Paid"
              value={inputs.powerUserMultiplier}
              min={2}
              max={15}
              step={1}
              suffix="x"
              onChange={(v) => onUpdateField('powerUserMultiplier', v)}
            />
          </div>
        )}
      </section>

      {/* Card 4: Free Tier (ON/OFF Toggle) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                inputs.includeFreeTier
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              <Gift className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Free Tier</h2>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {inputs.includeFreeTier
                  ? `${formattedFreeUsers} free / paid · ${formatCurrency(freeTierSubsidyPerPaid)}/mo`
                  : 'Off — paid-only plan'}
              </p>
            </div>
          </div>

          <ToggleSwitch
            checked={inputs.includeFreeTier}
            label="Include Free Tier"
            onToggle={() => onUpdateField('includeFreeTier', !inputs.includeFreeTier)}
          />
        </div>

        {inputs.includeFreeTier && (
          <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
            <SliderControl
              id="conversion-rate"
              label="Free-to-Paid Conversion"
              value={inputs.conversionRatePct}
              min={1}
              max={30}
              step={1}
              suffix="%"
              onChange={(v) => onUpdateField('conversionRatePct', v)}
            />

            <SliderControl
              id="free-user-reqs"
              label="Free User Requests / Month"
              value={inputs.freeUserReqsPerMonth}
              min={1}
              max={100}
              step={1}
              onChange={(v) => onUpdateField('freeUserReqsPerMonth', v)}
            />
          </div>
        )}
      </section>
    </div>
  );
};
