/**
 * Pretendard registration (web) — deliberately a no-op.
 *
 * Metro picks this file over fonts.ts for the web bundle, which has two effects:
 *
 *   1. The ~7.8 MB of TTFs are never require()'d, so they drop out of the web build entirely.
 *      Web loads subset WOFF2 instead (~1.8 MB), declared as CSS @font-face in +html.tsx.
 *   2. Reporting "loaded" immediately stops the root layout from returning null while fonts
 *      download. Blocking the first paint on fonts is fine on native (the splash covers it) but
 *      on web it means a blank white page — including on every PWA cold start, since the
 *      manifest start_url is a fresh document load.
 *
 * The browser now paints text in a fallback right away and swaps to Pretendard when it lands
 * (font-display: swap). Preload hints in +html.tsx usually get it there before first paint.
 */
export function useAppFonts(): [boolean, Error | null] {
  return [true, null];
}
