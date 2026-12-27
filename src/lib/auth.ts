import type { AuthUser } from "@/types/curriculum";

/**
 * Auth adapter boundary for BisayaBuddy.
 *
 * Currently running in Guest / Local mode (no backend credentials required).
 * To wire real Gmail (Google) sign-in later:
 *   1. Install `@supabase/supabase-js` or `next-auth`
 *   2. Implement `signInWithGoogle()` and `signOut()` against your provider
 *   3. Set `AUTH_MODE = "google"` when env vars are present
 */
export const AUTH_CONFIG = {
  providerConfigured: Boolean(
    typeof process !== "undefined" &&
      (process.env.NEXT_PUBLIC_SUPABASE_URL ||
        process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID)
  ),
};

export function createGuestUser(name = "Bisaya Learner"): AuthUser {
  return {
    id: "guest-local",
    name,
    email: null,
    avatarUrl: null,
    provider: "guest",
  };
}
