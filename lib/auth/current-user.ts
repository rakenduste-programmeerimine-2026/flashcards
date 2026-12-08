import { createClient } from "@/lib/supabase/server";

/** Who is signed in, trimmed to what the interface actually shows. */
export type CurrentUser = {
  id: string;
  email: string | null;
};

/**
 * The session for server components, read from the request cookies.
 *
 * The header needs this on every page, so it is read once in the root layout and
 * passed down rather than fetched from the browser on each navigation (#82). Any
 * failure - no session, Supabase unreachable, no configuration - is null: the header
 * then offers sign-in, and the page itself is the right place to report a real error.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user ? { id: user.id, email: user.email ?? null } : null;
}
