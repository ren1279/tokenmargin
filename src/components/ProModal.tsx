import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CalculationResult,
  CalculatorInputs,
  PaywallTriggerLocation,
  WaitlistFeatureOption,
} from '../types';
import {
  isPostHogLive,
  trackPlanClicked,
  trackWaitlistSubmitted,
} from '../utils/analytics';

const WEB3FORMS_KEY = (import.meta.env.VITE_WEB3FORMS_KEY || '').trim();
const FORMSPREE_ENDPOINT = (import.meta.env.VITE_FORMSPREE_URL || '').trim();

const FEATURE_OPTIONS: WaitlistFeatureOption[] = [
  'Investor-ready PDF export',
  '50+ AI SaaS pricing & margin benchmarks',
  'Multi-model routing simulator',
  'Shareable scenario links',
];

const FREE_FEATURES = [
  'Interactive AI SaaS margin calculator',
  'Power-user usage stress testing',
  'Free-tier subsidy & Stripe fee modeling',
  'Automated pricing & cap recommendations',
];

const PRO_FEATURES: WaitlistFeatureOption[] = [...FEATURE_OPTIONS];

interface ProModalProps {
  isOpen: boolean;
  triggerLocation: PaywallTriggerLocation;
  inputs: CalculatorInputs;
  result: CalculationResult;
  onClose: () => void;
}

export const ProModal: React.FC<ProModalProps> = ({
  isOpen,
  triggerLocation,
  inputs,
  result,
  onClose,
}) => {
  const [step, setStep] = useState<'pricing' | 'waitlist' | 'success'>('pricing');
  const [selectedFeature, setSelectedFeature] = useState<WaitlistFeatureOption | null>(null);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDemoSubmission, setIsDemoSubmission] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep('pricing');
      setErrorMessage(null);
      setSubmitting(false);
      setIsDemoSubmission(false);
      setSelectedFeature(
        triggerLocation === 'export_pdf_btn'
          ? 'Investor-ready PDF export'
          : '50+ AI SaaS pricing & margin benchmarks'
      );
    }
  }, [isOpen, triggerLocation]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleContinueToPro = () => {
    trackPlanClicked({ trigger_location: triggerLocation });
    setStep('waitlist');
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!selectedFeature) {
      setErrorMessage('Please select which Pro feature made you click.');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid work or founder email address.');
      return;
    }

    setSubmitting(true);

    const snapshot = {
      modelId: inputs.modelId,
      monthlyPrice: inputs.monthlyPrice,
      blendedGrossMarginPct: Number(result.blendedGrossMarginPct.toFixed(1)),
      totalCOGSPerPaid: Number(result.totalCOGSPerPaid.toFixed(2)),
      powerUserProfit: Number(result.powerUserProfit.toFixed(2)),
      conversionRatePct: inputs.conversionRatePct,
    };

    const hasWeb3Forms = Boolean(WEB3FORMS_KEY);
    const hasFormspree =
      Boolean(FORMSPREE_ENDPOINT) && !FORMSPREE_ENDPOINT.includes('YOUR_FORM_ID');
    const postHogReady = isPostHogLive();

    let deliveryChannel: 'web3forms' | 'formspree' | 'posthog_only' | 'demo' = 'demo';

    try {
      if (hasWeb3Forms) {
        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            access_key: WEB3FORMS_KEY,
            subject: `TokenMargin Pro Waitlist — ${selectedFeature}`,
            from_name: 'TokenMargin Waitlist',
            email: trimmedEmail,
            selected_feature: selectedFeature,
            trigger_location: triggerLocation,
            model_id: snapshot.modelId,
            monthly_price: `$${snapshot.monthlyPrice}/mo`,
            blended_gross_margin: `${snapshot.blendedGrossMarginPct}%`,
            loaded_cogs_per_paid: `$${snapshot.totalCOGSPerPaid}`,
            power_user_profit: `$${snapshot.powerUserProfit}/mo`,
            conversion_rate: `${snapshot.conversionRatePct}%`,
          }),
        });

        const data = (await response.json().catch(() => null)) as { success?: boolean } | null;
        if (!response.ok || (data && data.success === false)) {
          throw new Error(`Web3Forms returned ${response.status}`);
        }
        deliveryChannel = 'web3forms';
      } else if (hasFormspree) {
        const response = await fetch(FORMSPREE_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            email: trimmedEmail,
            selected_feature: selectedFeature,
            trigger_location: triggerLocation,
            snapshot,
          }),
        });

        if (!response.ok) {
          throw new Error(`Formspree returned ${response.status}`);
        }
        deliveryChannel = 'formspree';
      } else if (postHogReady) {
        deliveryChannel = 'posthog_only';
      } else {
        // Local demo mode when neither email delivery nor PostHog is configured
        await new Promise((resolve) => setTimeout(resolve, 450));
        console.log('[Waitlist Demo Payload]', {
          email: trimmedEmail,
          selected_feature: selectedFeature,
          trigger_location: triggerLocation,
          snapshot,
        });
        setIsDemoSubmission(true);
        deliveryChannel = 'demo';
      }

      // Dual-backup: always archive lead & feature vote in PostHog as well
      trackWaitlistSubmitted({
        email: trimmedEmail,
        selected_feature: selectedFeature,
        trigger_location: triggerLocation,
        snapshot,
        delivery_channel: deliveryChannel,
      });
      setStep('success');
    } catch (err) {
      if (postHogReady) {
        // Fallback: if email delivery hiccups or hits free quota, still capture lead in PostHog
        console.warn('[Waitlist] Email delivery failed; archived via PostHog fallback.', err);
        trackWaitlistSubmitted({
          email: trimmedEmail,
          selected_feature: selectedFeature,
          trigger_location: triggerLocation,
          snapshot,
          delivery_channel: 'posthog_only',
        });
        setStep('success');
      } else {
        setErrorMessage('Could not submit right now. Please try again in a moment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {/* STEP 1: Pricing Preview */}
        {step === 'pricing' && (
          <div className="p-6 sm:p-7">
            <div className="mb-5 pr-8">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3679FE]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>TokenMargin Pro</span>
              </div>
              <h2
                id="pro-modal-title"
                className="mt-2 text-xl font-bold tracking-tight text-slate-900"
              >
                Ship investor-ready AI pricing with confidence
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                One-time founder pack. No recurring subscription.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Free Plan */}
              <div className="flex flex-col rounded-xl border border-[#E2E8F0] bg-slate-50/70 p-5">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Free</h3>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Current
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-slate-900 tabular-nums">$0</span>
                  <span className="text-xs text-slate-500">forever</span>
                </div>
                <ul className="mt-4 space-y-2.5 text-xs text-slate-600">
                  {FREE_FEATURES.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pro Founder Pack */}
              <div className="flex flex-col rounded-xl border-2 border-[#3679FE] bg-white p-5 shadow-sm ring-4 ring-[#3679FE]/8">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Pro Founder Pack</h3>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#3679FE]">
                    One-Time
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-slate-900 tabular-nums">$19</span>
                  <span className="text-xs text-slate-500">one-time payment</span>
                </div>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Everything in Free, plus:
                </p>
                <ul className="mt-2.5 flex-1 space-y-2.5 text-xs text-slate-700">
                  {PRO_FEATURES.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3679FE]" />
                      <span className="font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse items-center justify-between gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline"
              >
                Continue using Free calculator
              </button>
              <button
                type="button"
                onClick={handleContinueToPro}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3679FE] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#3679FE]/40 sm:w-auto"
              >
                Continue to Pro — $19 One-Time
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Honest Early-Access Waitlist */}
        {step === 'waitlist' && (
          <form onSubmit={handleWaitlistSubmit} className="p-6 sm:p-7">
            <div className="mb-5 pr-8">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                <Lock className="h-3.5 w-3.5" />
                <span>50%+ Early-Bird Discount ($9 One-Time)</span>
              </div>
              <h2
                id="pro-modal-title"
                className="mt-2.5 text-xl font-bold tracking-tight text-slate-900"
              >
                You caught us early!
              </h2>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                TokenMargin Pro is launching soon. Leave your email to lock in 50%+ early-bird
                pricing ($9 one-time) + free beta benchmarks.
              </p>
            </div>

            <div className="space-y-4">
              {/* Required 1-click single-choice selector */}
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700">
                  Which Pro feature made you click? <span className="text-rose-500">*</span>
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {FEATURE_OPTIONS.map((option) => {
                    const isSelected = selectedFeature === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSelectedFeature(option)}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition ${
                          isSelected
                            ? 'border-[#3679FE] bg-[#3679FE]/8 text-[#1D4ED8] ring-1 ring-[#3679FE]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? 'border-[#3679FE] bg-[#3679FE] text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="h-2.5 w-2.5" />}
                        </span>
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Email input */}
              <div>
                <label
                  htmlFor="waitlist-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Your Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  id="waitlist-email"
                  type="email"
                  required
                  placeholder="founder@youraisaas.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-slate-200/90 bg-slate-50/90 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] transition hover:border-slate-300 focus:border-[#3679FE] focus:bg-white focus:shadow-none focus:outline-none focus:ring-2 focus:ring-[#3679FE]/20"
                />
              </div>

              {errorMessage && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 border border-rose-200">
                  {errorMessage}
                </p>
              )}

              <div className="flex flex-col-reverse items-center justify-between gap-3 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setStep('pricing')}
                  className="cursor-pointer text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline"
                >
                  &larr; Back to plan comparison
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3679FE] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Reserving spot...
                    </>
                  ) : (
                    <>Lock In $9 Early-Bird Access</>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* STEP 3: Confirmation */}
        {step === 'success' && (
          <div className="p-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2
              id="pro-modal-title"
              className="mt-4 text-xl font-bold text-slate-900"
            >
              You&apos;re on the early-bird list!
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 leading-relaxed">
              We reserved your <strong>50%+ off ($9 one-time)</strong> Founder Pack and free beta
              benchmarks for <span className="font-semibold text-slate-900">{email}</span>.
            </p>
            {selectedFeature && (
              <p className="mt-2 text-xs text-slate-500">
                Top requested feature noted: <strong className="text-slate-700">{selectedFeature}</strong>
              </p>
            )}
            {import.meta.env.DEV && isDemoSubmission && (
              <p className="mx-auto mt-3 max-w-md rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                Demo mode: configure <code className="font-mono">VITE_WEB3FORMS_KEY</code> or{' '}
                <code className="font-mono">VITE_POSTHOG_KEY</code> in{' '}
                <code className="font-mono">.env</code> to receive live waitlist signups.
              </p>
            )}
            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex cursor-pointer items-center justify-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Back to Calculator
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
