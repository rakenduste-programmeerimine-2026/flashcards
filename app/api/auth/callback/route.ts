import { callbackHandler } from "@/lib/auth/callback";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  return callbackHandler(request, { createClient });
}
