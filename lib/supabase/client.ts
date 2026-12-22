import { createBrowserClient } from "@supabase/ssr";

/**
 * Validates that the Supabase URL is a valid HTTP(S) URL.
 */
function assertValidSupabaseUrl(url: string): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      "Invalid environment variable: NEXT_PUBLIC_SUPABASE_URL must be a valid URL (e.g. https://<project-ref>.supabase.co)."
    );
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(
      "Invalid environment variable: NEXT_PUBLIC_SUPABASE_URL must use http:// or https://."
    );
  }
}

/**
 * Creates a reusable Supabase client for browser (Client Component) usage.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl) {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_SUPABASE_URL. Define it in .env.local and restart the dev server."
    );
  }

  if (!supabasePublishableKey) {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY). Define it in .env.local and restart the dev server."
    );
  }

  assertValidSupabaseUrl(supabaseUrl);

  return createBrowserClient(supabaseUrl, supabasePublishableKey);
}
