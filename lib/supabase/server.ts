import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

/**
 * Reads and validates the public Supabase environment variables required
 * for the SSR client (never exposes secret/service-role keys).
 */
function getSupabaseEnv(): SupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url) {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_SUPABASE_URL. Define it in .env.local and restart the dev server."
    );
  }

  if (!publishableKey) {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY). Define it in .env.local and restart the dev server."
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error(
      "Invalid environment variable: NEXT_PUBLIC_SUPABASE_URL must be a valid URL (e.g. https://<project-ref>.supabase.co)."
    );
  }

  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    throw new Error(
      "Invalid environment variable: NEXT_PUBLIC_SUPABASE_URL must use http:// or https://."
    );
  }

  return { url, publishableKey };
}

/**
 * Creates a fresh, request-scoped Supabase client for Server Components,
 * Server Actions, and Route Handlers.
 */
export async function createClient(): Promise<SupabaseClient> {
  // Read cookies before validating env so Next.js 16 Cache Components treats
  // callers inside <Suspense> as dynamic at build time instead of throwing
  // during static shell prerendering.
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabaseEnv();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options: CookieOptions;
        }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // `setAll` was called from a Server Component, where cookies are
          // read-only. This can be safely ignored when middleware/proxy
          // handles refreshing user sessions.
        }
      },
    },
  });
}
