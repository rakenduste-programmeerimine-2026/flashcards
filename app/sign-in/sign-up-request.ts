import { request } from "@/lib/api/client";

/**
 * POST /api/auth/sign-up. It belongs next to `signIn` in `lib/api/auth.ts`; it lives
 * here only because #97 may not touch that file.
 */
export async function signUp(input: {
  email: string;
  password: string;
  next: string;
}): Promise<{ status: "check_email" }> {
  return request("/api/auth/sign-up", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** The sign-in page in either mode, keeping the page to come back to. */
export function authHref(mode: "sign-in" | "sign-up", next: string): string {
  const params = new URLSearchParams();
  if (mode === "sign-up") params.set("mode", "sign-up");
  params.set("next", next);
  return `/sign-in?${params}`;
}
