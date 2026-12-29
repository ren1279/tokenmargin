import posthog from 'posthog-js';
import type { PaywallTriggerLocation, WaitlistFeatureOption } from '../types';

const UTM_STORAGE_KEY = 'tokenmargin_utm_params';
const AHA_FIRED_STORAGE_KEY = 'tokenmargin_aha_completed';

interface UtmParams {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
}

let isInitialized = false;
let isLivePostHog = false;

function getDeviceType(): 'mobile' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
}

function readAndPersistUtmParams(): UtmParams {
  const defaults: UtmParams = {
    utm_source: 'direct',
    utm_medium: 'none',
    utm_campaign: 'none',
  };

  if (typeof window === 'undefined') return defaults;

  const searchParams = new URLSearchParams(window.location.search);
  const urlSource = searchParams.get('utm_source');
  const urlMedium = searchParams.get('utm_medium');
  const urlCampaign = searchParams.get('utm_campaign');

  if (urlSource || urlMedium || urlCampaign) {
    const parsed: UtmParams = {
      utm_source: urlSource || 'direct',
      utm_medium: urlMedium || 'none',
      utm_campaign: urlCampaign || 'none',
    };
    try {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(parsed));
    } catch {
      // Ignore storage errors in private browsing modes
    }
    return parsed;
  }

  try {
    const stored = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<UtmParams>;
      return {
        utm_source: parsed.utm_source || 'direct',
        utm_medium: parsed.utm_medium || 'none',
        utm_campaign: parsed.utm_campaign || 'none',
      };
    }
  } catch {
    // Ignore storage errors
  }

  try {
    window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(defaults));
  } catch {
    // Ignore
  }

  return defaults;
}

export function initAnalytics(): void {
  if (isInitialized) return;
  isInitialized = true;

  readAndPersistUtmParams();

  const key = import.meta.env.VITE_POSTHOG_KEY?.trim();
  const host = import.meta.env.VITE_POSTHOG_HOST?.trim() || 'https://us.i.posthog.com';

  if (key) {
    try {
      posthog.init(key, {
        api_host: host,
        person_profiles: 'identified_only',
        autocapture: false,
        capture_pageview: false,
        disable_session_recording: true,
      });
      isLivePostHog = true;
    } catch (error) {
      console.warn('[Analytics] Failed to initialize PostHog, falling back to debug log.', error);
      isLivePostHog = false;
    }
  }
}

export function isPostHogLive(): boolean {
  return isLivePostHog;
}

function captureEvent(eventName: string, properties: Record<string, unknown>): void {
  const utm = readAndPersistUtmParams();
  const payload = {
    ...properties,
    utm_source: utm.utm_source,
    device: getDeviceType(),
  };

  if (isLivePostHog) {
    try {
      posthog.capture(eventName, payload);
    } catch {
      console.log('[Analytics Debug]', eventName, payload);
    }
  } else {
    console.log('[Analytics Debug]', eventName, payload);
  }
}

export function trackPageView(): void {
  const utm = readAndPersistUtmParams();
  captureEvent('page_view', {
    utm_source: utm.utm_source,
    utm_medium: utm.utm_medium,
    device: getDeviceType(),
  });
}

export function trackAhaCompleted(params: {
  tool_action: 'preset_click' | 'slider_change' | 'model_change';
  preset_name?: string;
  blended_margin_pct: number;
}): void {
  if (typeof window !== 'undefined') {
    try {
      if (window.sessionStorage.getItem(AHA_FIRED_STORAGE_KEY) === 'true') {
        return;
      }
      window.sessionStorage.setItem(AHA_FIRED_STORAGE_KEY, 'true');
    } catch {
      // Fall through if sessionStorage unavailable
    }
  }

  const props: Record<string, unknown> = {
    tool_action: params.tool_action,
    blended_margin_pct: Number(params.blended_margin_pct.toFixed(1)),
  };
  if (params.preset_name) {
    props.preset_name = params.preset_name;
  }
  captureEvent('aha_completed', props);
}

export function trackPaywallOpened(params: {
  trigger_location: PaywallTriggerLocation;
  blended_margin_pct: number;
}): void {
  captureEvent('paywall_opened', {
    trigger_location: params.trigger_location,
    blended_margin_pct: Number(params.blended_margin_pct.toFixed(1)),
  });
}

export function trackPlanClicked(params: {
  trigger_location: PaywallTriggerLocation;
}): void {
  captureEvent('plan_clicked', {
    plan_type: 'pro_onetime',
    price_shown: 19,
    trigger_location: params.trigger_location,
  });
}

export interface WaitlistSnapshot {
  modelId: string;
  monthlyPrice: number;
  blendedGrossMarginPct: number;
  totalCOGSPerPaid: number;
  powerUserProfit: number;
  conversionRatePct: number;
}

export function trackWaitlistSubmitted(params: {
  email: string;
  selected_feature: WaitlistFeatureOption;
  trigger_location: PaywallTriggerLocation;
  snapshot: WaitlistSnapshot;
  delivery_channel: 'web3forms' | 'formspree' | 'posthog_only' | 'demo';
}): void {
  const utm = readAndPersistUtmParams();

  if (isLivePostHog) {
    try {
      posthog.identify(params.email, {
        email: params.email,
        waitlist_feature: params.selected_feature,
        waitlist_trigger: params.trigger_location,
        utm_source: utm.utm_source,
        utm_medium: utm.utm_medium,
        utm_campaign: utm.utm_campaign,
        last_model_id: params.snapshot.modelId,
        last_monthly_price: params.snapshot.monthlyPrice,
        last_blended_margin_pct: params.snapshot.blendedGrossMarginPct,
      });
    } catch {
      // Ignore identify failure; event capture below will still attempt
    }
  }

  captureEvent('waitlist_submitted', {
    email: params.email,
    selected_feature: params.selected_feature,
    trigger_location: params.trigger_location,
    delivery_channel: params.delivery_channel,
    model_id: params.snapshot.modelId,
    monthly_price: params.snapshot.monthlyPrice,
    blended_margin_pct: params.snapshot.blendedGrossMarginPct,
    loaded_cogs: params.snapshot.totalCOGSPerPaid,
    power_user_profit: params.snapshot.powerUserProfit,
    conversion_rate_pct: params.snapshot.conversionRatePct,
  });
}
