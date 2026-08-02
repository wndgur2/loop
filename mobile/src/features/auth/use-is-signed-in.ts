import { useAuth } from './auth-context';

/**
 * Whether a session exists for RLS-scoped queries. Every user-data query must gate on this.
 *
 * Supabase does not error when a query runs without a session — RLS simply matches no rows and
 * returns [], which TanStack caches as a perfectly valid empty result. The root layout renders
 * the Stack for one frame before its effect redirects an anonymous visitor to /sign-in, and that
 * frame is enough for a tab screen to mount and poison its cache with []. Signing in afterwards
 * doesn't help: the key already holds data, so nothing refetches and the list stays empty.
 *
 * This used to be self-healing only by accident — every tab tap was a full page load (see the
 * tab-bar href fix), which threw the bad cache away. Once navigation became client-side the
 * empty result stuck around.
 */
export function useIsSignedIn(): boolean {
  return !!useAuth().session;
}
