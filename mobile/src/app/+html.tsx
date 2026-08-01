import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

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
        <meta name="theme-color" content="#FBF1E8" />

        {/* iOS ignores the manifest for home-screen installs and reads these instead. */}
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Loop" />

        {/* Keeps body scroll from fighting the RN ScrollViews (expo-router default). */}
        <ScrollViewStyleReset />

        <script dangerouslySetInnerHTML={{ __html: REGISTER_SW }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
