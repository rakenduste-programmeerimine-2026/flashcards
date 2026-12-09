import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { safeNext } from "./safe-next";

export type CallbackDeps = {
  createClient: () => Promise<Pick<SupabaseClient, "auth"> | null>;
};

function redirect(request: Request, path: string) {
  const response = NextResponse.redirect(new URL(path, request.url));
  // The target depends on the session that was just made, so never cache it.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

/**
 * GET /api/auth/callback, where the confirmation email lands. Supabase has already
 * confirmed the address by the time it sends the reader here with a `code`; this
 * swaps the code for a session and goes on to `next`.
 *
 * The swap needs the PKCE verifier cookie that sign-up set, so it only works in the
 * browser the student signed up in. Anywhere else, and for an expired or reused link,
 * the reader goes to sign-in with the same `next`: the address is confirmed, so
 * signing in works.
 */
export async function callbackHandler(request: Request, deps: CallbackDeps) {
  const params = new URL(request.url).searchParams;
  const next = safeNext(params.get("next"));
  const code = params.get("code");

  if (code) {
    const supabase = await deps.createClient();
    const result = await supabase?.auth.exchangeCodeForSession(code);
    if (result && !result.error) {
      return redirect(request, next);
    }
  }

  return redirect(request, `/sign-in?next=${encodeURIComponent(next)}`);
}
