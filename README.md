# TokenMargin

Client-side AI SaaS pricing and gross margin stress-tester. Model LLM token costs, heavy power-user usage cliffs, free-tier subsidies, and Stripe fees in real time — no login or backend required.

**Live Demo:** https://tm.tokenmargin.workers.dev

![TokenMargin Preview](./public/og-image.png)

## What It Calculates

- **Per-Request Token Cost**: Preset pricing for Anthropic, OpenAI, Google Gemini, and DeepSeek models, or custom `$/1M` input/output token rates.
- **Loaded COGS & Blended Gross Margin**: Combines typical paid usage, heavy power-user multipliers (`2x`–`15x`), free-tier cross-subsidy (`(100 / conversion%) - 1` free users per paid seat), and Stripe fees (`2.9% + $0.30`).
- **Power-User Margin Cliff**: Visualizes per-seat gross profit from `1x` to `12x` typical usage and highlights the exact break-even request cap.
- **Actionable Pricing Guards**: Live calculations for a 70% margin request cap, a 75% blended margin target price, and free-tier low-cost model routing savings.

> *Scope note: Models direct variable unit costs only (tokens + payment processing). Excludes hosting, vector databases, prompt caching hit rates, and fixed OpEx.*

## Quick Start

Requires Node.js 18+ (22+ recommended). No environment variables are required to run locally.

```bash
git clone https://github.com/ren1279/tokenmargin.git
cd tokenmargin
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

## Optional Configuration

Copy `.env.example` to `.env` if you want to connect your own analytics, waitlist email delivery, or production domain for Open Graph tags:

```bash
cp .env.example .env
```

| Variable | Description |
| :--- | :--- |
| `VITE_SITE_URL` | Deployed site origin (e.g. `https://tm.tokenmargin.workers.dev`) used to generate absolute `og:image` and `canonical` URLs. |
| `VITE_POSTHOG_KEY` | Optional PostHog project API key (`phc_...`). Events log to the browser console if omitted. |
| `VITE_POSTHOG_HOST` | PostHog ingestion host (defaults to `https://us.i.posthog.com`). |
| `VITE_WEB3FORMS_KEY` | Optional Web3Forms access key for waitlist email delivery. |
| `VITE_FORMSPREE_URL` | Optional Formspree endpoint fallback when `VITE_WEB3FORMS_KEY` is unset. |

## Build & Deploy

```bash
# Typecheck
npm run typecheck

# Production build (outputs to dist/)
npm run build

# Deploy static assets to Cloudflare Workers (requires wrangler login)
npm run deploy
```

## Tech Stack

- React 18 + TypeScript + Vite 6
- Tailwind CSS v4 + Lucide Icons
- Recharts
- Cloudflare Workers Static Assets (`wrangler.jsonc`)
