# SEO & Conversion Measurement

How organic performance and conversions are tracked for agrimanagerx.com, and how to
build the performance dashboard. No live figures are recorded here — all numbers come
from the tools below once traffic flows.

## 1. What is wired in the code

Analytics is injected at build time by `analyticsPlugin` in `vite.config.ts`, driven by env:

| Provider | Env var | Status |
|---|---|---|
| Plausible | `VITE_PLAUSIBLE_DOMAIN` | ✅ Active — set to `agrimanagerx.com` |
| Google Analytics 4 | `VITE_GA4_MEASUREMENT_ID` | ⚠️ **Dormant — set `G-XXXXXXXXXX` in Vercel env to activate** |

Both receive the same events through `sendEvent()` in `src/core/services/analytics.ts`.

### Events emitted

| Event | Where | Props | KPI it feeds |
|---|---|---|---|
| `CTA Click` | every hero / vertical / geo / calculator / article CTA | `button` (e.g. `hero-signup`, `seo-<slug>-hero-signup`, `geo-<slug>-bottom-demo`, `calc-<slug>-signup`, `article-<slug>-signup`) | CTA engagement by page |
| `sign_up` | successful registration (`SignUpPage`) | `plan` (`free`/`pro`/`x`) | **Registration conversions** |
| `demo_booked` | successful demo request submit (`DemoPage` → `ContactSection`) | `source` (`demo`) | **Qualified demo bookings** |
| `calculator_feature_link` | calculator → product feature link | `calc` (slug) | tool-to-product funnel |
| `landing_currency_detected` / `landing_currency_changed` | pricing currency logic | country/currency | geo targeting |

> Demo bookings: the `CTA Click` events with `button` ending in `-demo` count demo *intent*;
> `demo_booked` (fired on demo form submit success in `ContactSection`) counts completed
> bookings. Mark `demo_booked` as a key event (GA4) / goal (Plausible) to track the KPI.

## 2. Tools to set up (external — not in repo)

1. **Google Search Console** — property for `https://www.agrimanagerx.com`.
   - Submit `https://www.agrimanagerx.com/sitemap.xml` (auto-generated, 50+ URLs).
   - After deploy, request indexing for the new vertical/geo/calculator/blog URLs.
2. **Google Analytics 4** — create a property, copy the Measurement ID into `VITE_GA4_MEASUREMENT_ID`, redeploy.
   - Mark `sign_up` and `demo_booked` as **key events (conversions)** in GA4 Admin → Events.
3. **Plausible** — goals for `sign_up`, `CTA Click`, `demo_booked`.

## 3. The dashboard (how to build it)

The brief's "simple SEO performance dashboard" is assembled from the two sources above —
GSC owns search metrics, GA4/Plausible own behaviour + conversions.

**GSC (Search → Performance):** impressions, clicks, CTR, average position. Filter by
page group (e.g. `-software`, `/farm-management-software-`, `/blog/`) and by country for the
Africa markets.

**GA4 Exploration (free-form):**
- Dimension: Landing page + Session source/medium (filter `organic`).
- Metrics: Sessions, Key events (`sign_up`), Conversion rate.
- Breakdown by Country for Nigeria / Ghana / Kenya / Uganda / Tanzania / South Africa.

### KPIs to track (from the brief)

| KPI | Source |
|---|---|
| Impressions, Clicks, CTR, Avg position | GSC Performance |
| Organic sessions by landing page | GA4 / Plausible |
| Country-level organic performance | GSC + GA4 (country dimension) |
| Organic registrations | GA4 `sign_up` filtered to organic |
| Qualified demo bookings | `demo_booked` |
| Search queries | GSC Queries report |

## 4. Honesty note

No rankings, traffic, or conversion figures are pre-filled anywhere in the product or this
doc — they populate only from real GSC/GA4/Plausible data after launch. Do not hard-code
metrics or ratings into marketing pages. (See the unverified "4.6/5" hero badge flagged for
review in the Phase F summary.)
