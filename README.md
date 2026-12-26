# Weather BP

A no-nonsense weather dashboard built with Next.js 16, React 19, and TypeScript. Hits the free Open-Meteo APIs for forecast data and geocoding. Runs as a full PWA: installable, offline-first, and production-ready with typed data flows, clear component boundaries, and a UI that handles light/dark without fighting Tailwind.

**Live:** [weather.stackbp.es](https://weather.stackbp.es)

## Quick start

```bash
pnpm install    # deps
pnpm dev        # local at localhost:3000
pnpm build      # production build (--webpack for Serwist)
pnpm lint       # catch issues
pnpm typecheck  # tsc --noEmit (lint does NOT typecheck)
pnpm test:run   # vitest, CI mode
pnpm format     # prettier
```

No configuration is required: every weather API used here is free and keyless.

## Environment variables

All optional — the app runs fine without them. Copy `.env.example` to
`.env.local` if you want any.

| Variable            | What it does                                                                         |
| ------------------- | ------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_GA_ID` | Google Analytics measurement ID (`G-XXXXXXXXXX`). Unset ⇒ the GA scripts are skipped |

`NEXT_PUBLIC_GA_ID` is not a secret — it ships to the browser in the HTML. It
lives in an env var so a fork or a local build does not report into someone
else's property.

> **Deploying:** `NEXT_PUBLIC_*` variables are inlined at build time, so this
> one must be set in the hosting provider **before** building. If it is
> missing, analytics stops silently — the app itself is unaffected.

## What it does

- **Real weather data** from Open-Meteo, validated with Zod. Missing readings stay missing: they show as a dash, never as 0.
- **Location model**: on first visit it geolocates via browser geolocation + reverse geocoding (Nominatim). The last located city is kept in localStorage, shown at once on the next visit and refreshed in the background. A **manually chosen** city wins on reload and never triggers the location permission. Forecast requests carry coordinates rounded to ~1 km.
- **City search** via Open-Meteo's geocoding endpoint with debounce and continent filtering.
- **Client data fetching** via SWR: refreshes every 15 minutes, on focus and on reconnect. If a refresh fails the last forecast stays on screen with its age and a retry button.
- **Unit toggles**: Celsius/Fahrenheit, 7-day/16-day forecasts.
- **Weather alerts** for rain and heat thresholds.
- **Hourly carousel** showing 24h forecast with temps and precipitation.
- **Clickable hourly/daily forecasts** - detailed modals with wind gusts, cloud cover, humidity, precipitation probability, sunshine hours, daylight duration, UV index, and more.
- **WMO code mapping** for every weather condition (drizzle through thunderstorms) with color coding.
- **Favourite cities**: star a city to switch to it in one tap and see its current temperature. Stored on the device only.
- **Charts** of temperature, rain and wind for 24 hours or 7 days, with keyboard support and a table view.
- **Theme toggle**: follows the system until you choose, and is applied before the first paint.
- **Accessible**: keyboard and screen reader support, main text with AA contrast on every weather background.
- **Installable** on iOS, Android, and desktop as a native app.

## PWA features (the real deal)

Serwist powers this with Workbox under the hood:

- **Offline-first**: Works without network after first visit.
- **Install prompts**: Floating button on Android/desktop; iOS gets a step-by-step modal for "Add to Home Screen."
- **Auto-updates**: SW checks hourly for new versions. Toast notification appears bottom-right with "Actualizar" button for smooth reload.
- **Cache strategies**:
  - Weather and air quality APIs: NetworkFirst (5 s timeout, 24 h cache) — fresh data when online, the last forecast when not.
  - HTML: NetworkFirst — try fresh, fall back to cache if offline.
  - Images/Icons: CacheFirst (30 days, 100 entries max).
  - CSS/JS: CacheFirst (1 year, hashed assets).
  - Google Fonts: CacheFirst (1 year).

Service worker lives in `app/sw.ts`, bundled at build time to `public/sw.js`. Disabled in dev mode to avoid cache headaches.

Three client components handle the PWA lifecycle:

- `ServiceWorkerRegister`: Registers SW, polls for updates.
- `UpdateNotification`: Toast when new version is ready.
- `InstallPrompt`: Platform-aware install button + iOS instructions.

All imported in `app/layout.tsx` alongside Analytics/SpeedInsights.

## Architecture

```
app/
├── page.tsx                # Re-exports the weather page as the root route
└── weather/
    ├── page.tsx            # Thin entry: renders <WeatherClient/>
    └── services/
        ├── weather-service.ts  # Zod schema, typed fetcher, URL builder
        ├── air-quality.ts      # Air quality + pollen fetcher, AQI/pollen bands
        ├── city-utils.ts       # Geolocation (Nominatim), popular cities, continent mapping
        └── weather-utils.tsx   # WMO code → icon/text mapping (28+ conditions)
```

Service contracts (error behavior, null filling, local timestamps) live in
[`app/weather/services/README.md`](app/weather/services/README.md).

```
hooks/
├── useWeatherLocation.ts  # Selected city: stored-manual vs. geolocation, persistence
├── useCitySearch.ts       # Debounced geocoding search + continent filter
└── useTempUnit.ts         # Celsius/Fahrenheit preference, value conversion + formatting
```

```
components/weather/
├── WeatherClient.tsx       # State orchestrator: city, search, units, SWR
└── sections/
    ├── HeaderBar.tsx       # Theme toggle, live badge
    ├── CitySelector.tsx    # Current city, geolocation button
    ├── CityModal.tsx       # City picker with search + continent filter
    ├── CurrentWeather.tsx  # Hero: temp toggle, condition, icon
    ├── WeatherDetails.tsx  # Humidity, wind, precip, pressure, UV, sunrise/sunset, clouds
    ├── HourlyForecast.tsx  # 24h carousel with temps + precip %
    ├── HourlyDetailModal.tsx  # Clickable hourly detail modal
    ├── WeatherAlerts.tsx   # Rain/heat warning banners
    ├── Forecast.tsx        # 7/16 day cards with detailed WMO descriptions
    ├── DailyDetailModal.tsx    # Clickable daily detail modal
    └── FooterInfo.tsx      # Attribution, tech stack
```

```
app/components/         # PWA glue
├── InstallPrompt.tsx
├── ServiceWorkerRegister.tsx
└── UpdateNotification.tsx
```

Components stay small, focused, and testable. Services handle the messy stuff (fetching, validation, geolocation).

## Data flow

1. **Entry**: `app/weather/page.tsx` just renders the client component `WeatherClient.tsx`. There is no server-side weather fetch.
2. **Location resolution** (`useWeatherLocation`): on mount, if a manually-chosen city is in localStorage it is used as-is. Otherwise it calls `navigator.geolocation.getCurrentPosition()` (10s timeout, 5min cache) and reverse-geocodes via Nominatim. GPS results are applied to state but **not** persisted. While resolving, an initial skeleton is shown.
3. **Weather fetch**: once a city is set, `WeatherClient` runs `useSWR(["weather", cityId, days])`. The fetcher calls `fetchWeather()` which:
   - Builds URL with lat/lon, current/hourly/daily blocks
   - Validates response against Zod schema
   - Normalizes nulls/numbers
   - Returns typed `WeatherData`
4. **Revalidation**: focus revalidation is disabled; reconnect revalidation uses SWR defaults. Failed requests retry up to twice (5s apart), except on timeout/abort. Add a `refreshInterval` if you want periodic polling.

Everything stays free-tier friendly—no API keys, no paid limits.

## Stack

- Next.js 16 (App Router, React 19)
- TypeScript (strict mode)
- Tailwind CSS 3.4.18 with semantic tokens
- SWR 2.3.7 for data fetching
- Zod 3.25.76 for runtime validation
- Serwist 9.5.0 (service worker)
- Lucide React 0.469.0 for icons
- Vercel Analytics + Speed Insights

## Developer notes

- **Theming**: `darkMode: "class"` with CSS variables in `app/globals.css`. Use semantic classes like `bg-layer-1`, `text-text-secondary`—no hardcoded hex.
- **Imports order**: React/Next → third-party → `@/` aliases → relative. No unused imports.
- **Secrets**: Keep them server-side. No `.env` needed for Open-Meteo (it's free). The only variable is `NEXT_PUBLIC_GA_ID` — see [Environment variables](#environment-variables).
- **Accessibility**: Semantic HTML, `aria-label` on icon buttons, focus-visible states.
- **Build quirk**: `pnpm build --webpack` because Serwist doesn't support Turbopack yet. Handled in `package.json` scripts.

## Extending it

- **Change default city**: Edit `app/weather/page.tsx`, pick another from `getPopularCities()`.
- **Add metrics**: Expand the Zod schema in `weather-service.ts`, reuse `WeatherDetails` tiles.
- **Tweak caching**: Edit `app/sw.ts`—change `maxAgeSeconds`, `maxEntries`, or swap strategies.
- **Adjust geolocation**: Edit `city-utils.ts`—timeout, accuracy, cache duration.
- **More WMO codes**: Extend `weather-utils.tsx` with new mappings.
- **Route-level revalidate**: Add `revalidate` const if traffic increases.
- **Charts**: Lazy-load, keep initial bundle lean.

## Testing PWA features

Deploy to Vercel (HTTPS required for Service Workers):

1. **Install**: Visit on mobile/desktop, tap "Instalar App."
2. **Offline**: Install, disconnect network, open app—still works from cache.
3. **Updates**: Deploy new version, open installed app. Within an hour, toast appears. Click "Actualizar" to reload.
4. **Geolocation**: First load (or location button click) triggers browser prompt. Grant to auto-detect city.

Service Workers only run in production (HTTPS or localhost). Disabled in dev mode.

## The evolution

```
v1: Single page.tsx, useEffect + fetch          (learning API calls)
v2: Split components, SWR, Zod validation       (production data layer)
v3: PWA + service worker + manifest             (installable, offline)
v4: Geolocation + reverse geocoding + curated   (smart defaults)
v5: Multiple cache strategies + auto-updates    (bulletproof)
v6: Current - production PWA + monitoring       (shipping)
```

Started as a blog example for understanding API calls. Became a production app because why not.

Built to be read, tweaked, and enjoyed.

## License

[MIT](LICENSE) © 2026 [bpstack](https://stackbp.es)
