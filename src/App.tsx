import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BarChart3, Lock } from 'lucide-react';
import { ActionableFixes } from './components/ActionableFixes';
import { CalculatorControls } from './components/CalculatorControls';
import { Header } from './components/Header';
import { KpiCards } from './components/KpiCards';
import { MarginAlertBanner } from './components/MarginAlertBanner';
import { MarginCharts } from './components/MarginCharts';
import { ProModal } from './components/ProModal';
import { DEFAULT_INPUTS, MODEL_PRESETS } from './data/presets';
import type {
  CalculatorInputs,
  ModelId,
  PaywallTriggerLocation,
  ScenarioPreset,
} from './types';
import {
  initAnalytics,
  trackAhaCompleted,
  trackPageView,
  trackPaywallOpened,
} from './utils/analytics';
import { calculateTokenMargin } from './utils/calculations';

export const App: React.FC = () => {
  const [inputs, setInputs] = useState<CalculatorInputs>(DEFAULT_INPUTS);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTrigger, setModalTrigger] =
    useState<PaywallTriggerLocation>('export_pdf_btn');

  const result = useMemo(() => calculateTokenMargin(inputs), [inputs]);

  useEffect(() => {
    initAnalytics();
    trackPageView();
  }, []);

  const handleSelectPreset = (preset: ScenarioPreset) => {
    setInputs(preset.inputs);
    setActivePresetId(preset.id);
    const nextResult = calculateTokenMargin(preset.inputs);
    trackAhaCompleted({
      tool_action: 'preset_click',
      preset_name: preset.name,
      blended_margin_pct: nextResult.blendedGrossMarginPct,
    });
  };

  const handleModelChange = (modelId: ModelId) => {
    const preset = MODEL_PRESETS.find((m) => m.id === modelId);
    const nextInputs: CalculatorInputs = {
      ...inputs,
      modelId,
      inputPricePer1M:
        modelId === 'custom' || !preset ? inputs.inputPricePer1M : preset.inputPricePer1M,
      outputPricePer1M:
        modelId === 'custom' || !preset ? inputs.outputPricePer1M : preset.outputPricePer1M,
    };
    setInputs(nextInputs);
    setActivePresetId(null);

    const nextResult = calculateTokenMargin(nextInputs);
    trackAhaCompleted({
      tool_action: 'model_change',
      blended_margin_pct: nextResult.blendedGrossMarginPct,
    });
  };

  const handleUpdateField = <K extends keyof CalculatorInputs>(
    field: K,
    value: CalculatorInputs[K],
    actionType: 'slider_change' | 'model_change' = 'slider_change'
  ) => {
    setInputs((prev) => {
      const next = { ...prev, [field]: value };
      const nextResult = calculateTokenMargin(next);
      trackAhaCompleted({
        tool_action: actionType,
        blended_margin_pct: nextResult.blendedGrossMarginPct,
      });
      return next;
    });
    setActivePresetId(null);
  };

  const openPaywall = (triggerLocation: PaywallTriggerLocation) => {
    setModalTrigger(triggerLocation);
    setModalOpen(true);
    trackPaywallOpened({
      trigger_location: triggerLocation,
      blended_margin_pct: result.blendedGrossMarginPct,
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900 lg:h-screen lg:overflow-hidden">
      <div className="shrink-0">
        <Header activePresetId={activePresetId} onSelectPreset={handleSelectPreset} />
      </div>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:min-h-0 lg:overflow-hidden lg:px-8">
        <div className="grid flex-1 grid-cols-1 gap-6 py-6 lg:min-h-0 lg:grid-cols-12 lg:py-0">
          {/* Left Column (40% width -> 5 of 12 cols on desktop, independently scrollable) */}
          <aside className="tm-scrollbar lg:col-span-5 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:py-6 lg:pr-2">
            <CalculatorControls
              inputs={inputs}
              costPerReq={result.costPerReq}
              freeUsersPerPaid={result.freeUsersPerPaid}
              freeTierSubsidyPerPaid={result.freeTierSubsidyPerPaid}
              stripeFee={result.stripeFee}
              onModelChange={handleModelChange}
              onUpdateField={handleUpdateField}
            />
          </aside>

          {/* Right Column (60% width -> 7 of 12 cols on desktop, independently scrollable) */}
          <div className="tm-scrollbar space-y-4 lg:col-span-7 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:py-6 lg:pr-1">
            {/* Results Header + Trigger 1 (Export Investor PDF Report) */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="text-base font-semibold text-slate-900">
                  Unit Economics &amp; Margin Analysis
                </h1>
                <p className="text-xs text-slate-500">
                  Unit economics across your paid plan, power users, and free-tier subsidy
                </p>
              </div>

              <button
                type="button"
                onClick={() => openPaywall('export_pdf_btn')}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start whitespace-nowrap rounded-lg bg-[#3679FE]/10 px-3 py-2 text-xs font-semibold text-[#1D4ED8] transition hover:bg-[#3679FE]/18 active:scale-[0.98] sm:self-center"
              >
                <Lock className="h-3.5 w-3.5 text-[#3679FE]" />
                <span>Export Investor PDF Report</span>
                <span className="rounded bg-[#3679FE] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
                  PRO
                </span>
              </button>
            </div>

            {/* Dynamic Margin Health Alert Banner */}
            <MarginAlertBanner inputs={inputs} result={result} />

            {/* 4 KPI Summary Cards */}
            <KpiCards inputs={inputs} result={result} />

            {/* 2 Recharts Visualizations */}
            <MarginCharts inputs={inputs} result={result} />

            {/* Automated Actionable Fixes Box */}
            <ActionableFixes
              inputs={inputs}
              result={result}
              onApplyPrice={(price) => handleUpdateField('monthlyPrice', price)}
            />

            {/* Trigger 2: Benchmarks & Multi-Model Router Pro Card */}
            <section className="rounded-xl border border-[#3679FE]/25 bg-gradient-to-r from-white via-[#F8FAFF] to-[#EFF5FF] p-5 shadow-2xs">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3679FE] text-white shadow-xs">
                    <BarChart3 className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Unlock 50+ AI SaaS Pricing &amp; Margin Benchmarks + Multi-Model Routing Simulator
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Compare your gross margin against real AI writing, coding, and agent startups
                      — plus simulate Opus/Haiku &amp; GPT-6 Astra/Luna split routing.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openPaywall('benchmarks_card')}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#3679FE] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2563EB]"
                >
                  <span>Unlock Pro</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>

            {/* Minimal Footer */}
            <footer className="mt-2 border-t border-[#E2E8F0] pt-4 text-center text-xs text-slate-500 sm:text-left">
              <p>
                100% client-side calculation. No login required. Models direct unit costs only —
                excludes hosting, vector DBs, and fixed OpEx.
              </p>
            </footer>
          </div>
        </div>
      </main>

      <ProModal
        isOpen={modalOpen}
        triggerLocation={modalTrigger}
        inputs={inputs}
        result={result}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};

export default App;
