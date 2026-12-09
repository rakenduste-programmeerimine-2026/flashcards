export type Credentials = { email: string; password: string };

/**
 * The email and password check shared by sign-in and sign-up, so the two cannot drift.
 * Only presence is checked here: Supabase decides whether an address is well formed and
 * whether a new password is strong enough. The email comes back trimmed; the password
 * is passed on exactly as typed.
 */
export function parseCredentials(body: unknown): Credentials | null {
  const { email, password } = (body ?? {}) as Record<string, unknown>;

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return null;
  }

  return { email: email.trim(), password };
}
