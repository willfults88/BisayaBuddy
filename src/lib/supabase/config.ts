export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    "";

  const isPlaceholder =
    url.includes("YOUR_PROJECT_REF") ||
    anonKey.includes("YOUR_SUPABASE_ANON");

  return {
    url,
    anonKey,
    configured: Boolean(url && anonKey && !isPlaceholder),
  };
}

export const isSupabaseConfigured = getSupabaseEnv().configured;
