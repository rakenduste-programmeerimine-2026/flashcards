import type { AuthError } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/server-errors";
import type { RateLimiter } from "@/lib/rate-limit";
import type { BufferedClient } from "@/lib/supabase/buffered";
import { parseCredentials } from "./credentials";
import { authError, isAuthUnavailable } from "./errors";
import { safeNext } from "./safe-next";

export type SignUpDeps = {
  createClient: () => Promise<BufferedClient | null>;
  limiter: RateLimiter;
};

/** The one answer for every address, new or already registered. */
function checkEmail() {
  return NextResponse.json({ status: "check_email" });
}

/**
 * Who the rate limit counts against. There is no user yet, so it is the address the
 * request came from, prefixed so it can never collide with a user id in the shared
 * write limiter. On Vercel the first x-forwarded-for entry is set by the platform.
 */
export function signUpRateKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0];
  const ip = forwarded?.trim() || request.headers.get("x-real-ip") || "unknown";
  return `sign-up:${ip}`;
}

/** Where the confirmation link lands: the callback route, which then goes on to `next`. */
export function confirmationRedirect(request: Request, next: string): string {
  const url = new URL("/api/auth/callback", new URL(request.url).origin);
  url.searchParams.set("next", next);
  return url.toString();
}

type Outcome = {
  response: NextResponse;
  /** The error only happens for some addresses, so it is answered like success. */
  masked?: boolean;
};

function fromError(error: AuthError): Outcome {
  switch (error.code) {
    // Checked before Supabase looks the address up, so they say nothing about it.
    case "weak_password":
      return { response: authError("weak_password") };
    case "email_address_invalid":
    case "validation_failed":
      return { response: authError("invalid_input") };
    // Only reached when confirmations are off: answer as if they were on.
    case "user_already_exists":
    case "email_exists":
      console.error(
        "sign-up: Supabase reported an existing address; email confirmation is off",
      );
      return { response: checkEmail(), masked: true };
    // Only an address that was just sent a mail, or a new one, triggers this.
    case "over_email_send_rate_limit":
      console.error("sign-up: Supabase would not send the email yet");
      return { response: checkEmail(), masked: true };
  }
  if (error.status === 429) {
    return { response: authError("rate_limited") };
  }
  if (!isAuthUnavailable(error)) {
    console.error(
      `sign-up: unexpected Supabase error ${error.code ?? error.status}`,
    );
  }
  return { response: authError("auth_unavailable") };
}

/**
 * POST /api/auth/sign-up. Needs email confirmation switched on in Supabase (see
 * docs/AUTH.md): then an address that is already registered gets the same "fake user"
 * back as a new one, and this route answers both with the same 200 and the same body.
 * Nothing in the answer - status, body or cookies - depends on whether the address
 * exists.
 */
export async function signUpHandler(request: Request, deps: SignUpDeps) {
  const verdict = deps.limiter.check(signUpRateKey(request));
  if (!verdict.allowed) {
    return apiError("rate_limited", {
      "Retry-After": String(verdict.retryAfterSeconds),
    });
  }

  const body: unknown = await request.json().catch(() => null);
  const credentials = parseCredentials(body);
  if (!credentials) {
    return authError("invalid_input");
  }
  const next = safeNext((body as Record<string, unknown>).next);

  const client = await deps.createClient();
  if (!client) {
    return authError("auth_unavailable");
  }

  const { data, error } = await client.supabase.auth.signUp({
    ...credentials,
    options: { emailRedirectTo: confirmationRedirect(request, next) },
  });

  let outcome: Outcome;
  if (error) {
    outcome = fromError(error);
  } else {
    // A session means confirmations are off. Do not hand it out: the answer has to
    // be the same as for an existing address, which never signs anyone in.
    if (data.session) {
      console.error(
        "sign-up: Supabase returned a session; email confirmation is off",
      );
    }
    outcome = { response: checkEmail(), masked: Boolean(data.session) };
  }

  // A masked answer gets only the cookies written before Supabase replied, which are
  // the same whatever the address: the verifier a successful sign-up leaves behind.
  client.commit({ asSent: outcome.masked === true });
  return outcome.response;
}
