import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { LoopColors } from '@loop/ui';

/**
 * Web-only HTML shell wrapped around every statically rendered route.
 *
 * This file never runs on native — it exists so the web build can carry the PWA metadata
 * (manifest, theme colour, iOS home-screen hints) and register the service worker that makes
 * Loop installable. See documents/web-deploy.md.
 */

// Registration is inlined rather than bundled so it runs before hydration and costs nothing
// on the native side. Failures are non-fatal: without a worker the app still works, it just
// can't be installed.
const REGISTER_SW = `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}`;

// Must be the exact colour the Stack paints via contentStyle, or the "fix" just swaps a white
// flash for a tinted one. Taken from the token rather than copied so the two can't drift.
const CANVAS = LoopColors.canvas;

const WEIGHTS = ['Medium', 'SemiBold', 'Bold'] as const;

/*
 * Two jobs.
 *
 * 1. Paint the canvas colour on html/body. Nothing above the screen level draws a background —
 *    the Stack's contentStyle is the first opaque layer — so without this the browser's white
 *    shows through every compositing gap during a route transition. Against a cream UI that
 *    reads as a flash, and in a standalone PWA it covers the whole screen.
 *
 * 2. Declare Pretendard as CSS @font-face over the subset WOFF2 in public/fonts (~1.8 MB total,
 *    down from ~7.8 MB of TTF). font-display: swap means text paints in a fallback immediately
 *    instead of the app rendering nothing while fonts download. Family names must match
 *    LoopFont in @loop/ui, since that is what react-native-web emits as font-family.
 */
const BASE_CSS = `
html, body, #root { background-color: ${CANVAS}; }
${WEIGHTS.map(
  (w) => `@font-face {
  font-family: 'Pretendard-${w}';
  src: url('/fonts/Pretendard-${w}.woff2') format('woff2');
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}`,
).join('\n')}
`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ko">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        {/* viewport-fit=cover so safe-area insets resolve inside an installed standalone window. */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />

        <link rel="manifest" href="/manifest.json" />
        {/* Matches theme_color in manifest.json — keep the two in sync. */}
        <meta name="theme-color" content={CANVAS} />

        {/* Fetch the faces alongside the bundle so the swap usually lands before first paint. */}
        {WEIGHTS.map((w) => (
          <link
            key={w}
            rel="preload"
            as="font"
            type="font/woff2"
            href={`/fonts/Pretendard-${w}.woff2`}
            crossOrigin=""
          />
        ))}

        {/* iOS ignores the manifest for home-screen installs and reads these instead. */}
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Loop" />

        {/* Keeps body scroll from fighting the RN ScrollViews (expo-router default). */}
        <ScrollViewStyleReset />

        <style dangerouslySetInnerHTML={{ __html: BASE_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: REGISTER_SW }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
