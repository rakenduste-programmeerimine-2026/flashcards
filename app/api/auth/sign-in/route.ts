import { NextResponse } from "next/server";
import { parseCredentials } from "@/lib/auth/credentials";
import { authError, isAuthUnavailable } from "@/lib/auth/errors";
import { safeNext } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const credentials = parseCredentials(body);
  if (!credentials) {
    return authError("invalid_input");
  }
  const { next } = body as Record<string, unknown>;

  const supabase = await createClient();
  if (!supabase) {
    return authError("auth_unavailable");
  }

  const { data, error } = await supabase.auth.signInWithPassword(credentials);

  if (error) {
    if (error.status === 429) {
      return authError("rate_limited");
    }
    return authError(
      isAuthUnavailable(error) ? "auth_unavailable" : "invalid_credentials",
    );
  }

  return NextResponse.json({
    user: { id: data.user.id, email: data.user.email },
    next: safeNext(next),
  });
}
