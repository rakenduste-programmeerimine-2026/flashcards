import type { MessageKey, MessageVars, Translate } from "@/lib/i18n";
import { LIMITS } from "@/lib/validation/limits";
import { ApiError } from "./client";

/**
 * Error codes the API can send, mapped to the sentence a user reads. A code we have
 * not seen falls back to the general message rather than appearing raw on screen.
 */
const MESSAGES: Record<string, MessageKey> = {
  offline: "apiError.offline",
  unauthorized: "apiError.unauthorized",
  invalid_credentials: "apiError.invalidCredentials",
  not_found: "apiError.notFound",
  invalid_input: "apiError.invalidInput",
  too_large: "apiError.tooLarge",
  deck_limit_reached: "apiError.deckLimit",
  card_limit_reached: "apiError.cardLimit",
  rate_limited: "apiError.rateLimited",
  server_error: "apiError.server",
  bad_response: "apiError.server",
  auth_unavailable: "apiError.server",
};

/**
 * Numbers a message needs filling in. They come from `LIMITS`, so the ceiling the
 * reader is told about is the one the server actually enforces.
 */
const VARS: Record<string, MessageVars> = {
  deck_limit_reached: { max: LIMITS.decksPerUserMax },
  card_limit_reached: { max: LIMITS.cardsPerDeckMax },
};

export function apiErrorKey(error: unknown): MessageKey {
  if (error instanceof ApiError && error.code in MESSAGES) {
    return MESSAGES[error.code];
  }
  return "apiError.unknown";
}

/** The sentence to put on screen for a failed request. */
export function apiErrorText(t: Translate, error: unknown): string {
  const code = error instanceof ApiError ? error.code : "";
  return t(apiErrorKey(error), VARS[code]);
}
