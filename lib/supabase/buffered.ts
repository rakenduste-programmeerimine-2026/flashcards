import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./env";

type CookieWrite = {
  name: string;
  value: string;
  options: Parameters<Awaited<ReturnType<typeof cookies>>["set"]>[2];
};

export type BufferedClient = {
  supabase: Pick<SupabaseClient, "auth">;
  /**
   * Writes the buffered cookies to the response. With `asSent`, only the ones written
   * before the first request left for Supabase: the cookies the reply had no say in.
   */
  commit(options?: { asSent?: boolean }): void;
};

/**
 * A server client whose cookie writes wait for `commit()`, for a route whose answer must
 * not depend on what Supabase replied. auth-js writes the PKCE verifier before the
 * request and, when the request fails, removes it again afterwards; those removals
 * would show in Set-Cookie even when the body has been made the same.
 */
export async function createBufferedClient(): Promise<BufferedClient | null> {
  const env = getSupabaseEnv();
  if (!env) {
    console.error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local",
    );
    return null;
  }

  const cookieStore = await cookies();
  const writes: CookieWrite[] = [];
  let writtenBeforeRequest: number | null = null;

  const supabase = createServerClient(env.url, env.anonKey, {
    global: {
      fetch: (input, init) => {
        writtenBeforeRequest ??= writes.length;
        return fetch(input, init);
      },
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        writes.push(...cookiesToSet);
      },
    },
  });

  return {
    supabase,
    commit({ asSent = false } = {}) {
      const end = asSent
        ? (writtenBeforeRequest ?? writes.length)
        : writes.length;
      for (const { name, value, options } of writes.slice(0, end)) {
        cookieStore.set(name, value, options);
      }
    },
  };
}
