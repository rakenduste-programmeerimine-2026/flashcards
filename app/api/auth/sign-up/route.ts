import { signUpHandler } from "@/lib/auth/sign-up";
import { getWriteRateLimiter } from "@/lib/rate-limit";
import { createBufferedClient } from "@/lib/supabase/buffered";

export async function POST(request: Request) {
  return signUpHandler(request, {
    createClient: createBufferedClient,
    limiter: getWriteRateLimiter(),
  });
}
