import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { AuthUser } from "@/types/curriculum";

export const AUTH_CONFIG = {
  providerConfigured: isSupabaseConfigured,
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

export function mapSupabaseUser(user: User): AuthUser {
  const meta = user.user_metadata ?? {};
  const displayName =
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta.name === "string" && meta.name.trim()) ||
    user.email?.split("@")[0] ||
    "Bisaya Learner";

  const avatarUrl =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    null;

  return {
    id: user.id,
    name: displayName,
    email: user.email ?? null,
    avatarUrl,
    provider: "google",
  };
}

export async function signInWithGoogle(
  nextPath = "/"
): Promise<{ error: string | null }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      error:
        "Supabase environment variables aren't configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable Gmail sign-in.",
    };
  }

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
  const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
    safeNext
  )}`;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        access_type: "offline",
        prompt: "select_account",
      },
    },
  });

  if (error) {
    return { error: error.message };
  }
  return { error: null };
}

export async function signOutFromGoogle(): Promise<{ error: string | null }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { error: null };
  const { error } = await supabase.auth.signOut();
  return { error: error ? error.message : null };
}
