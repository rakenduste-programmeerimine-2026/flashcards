import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n/translate";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { LIMITS } from "@/lib/validation/limits";
import { ApiError } from "./client";
import { apiErrorKey, apiErrorText } from "./errors";

/** The real dictionaries, so a message that is missing fails here. */
const t =
  (locale: "et" | "en") =>
  (key: string, vars?: Record<string, string | number>) =>
    translate(dictionaries[locale], key, vars);

describe("apiErrorKey", () => {
  it("maps the limit codes to their own messages", () => {
    expect(apiErrorKey(new ApiError("deck_limit_reached", 409))).toBe(
      "apiError.deckLimit",
    );
    expect(apiErrorKey(new ApiError("card_limit_reached", 409))).toBe(
      "apiError.cardLimit",
    );
  });

  it("falls back for a code we have never seen", () => {
    expect(apiErrorKey(new ApiError("teapot", 418))).toBe("apiError.unknown");
    expect(apiErrorKey(new Error("not ours"))).toBe("apiError.unknown");
  });
});

describe("apiErrorText", () => {
  it.each(["et", "en"] as const)(
    "fills the real ceiling into the %s message",
    (locale) => {
      const decks = apiErrorText(
        t(locale),
        new ApiError("deck_limit_reached", 409),
      );
      const cards = apiErrorText(
        t(locale),
        new ApiError("card_limit_reached", 409),
      );

      expect(decks).toContain(String(LIMITS.decksPerUserMax));
      expect(cards).toContain(String(LIMITS.cardsPerDeckMax));
      // A placeholder left on screen means the message and the vars disagree.
      expect(decks).not.toContain("{");
      expect(cards).not.toContain("{");
    },
  );

  it("needs no vars for an ordinary failure", () => {
    expect(apiErrorText(t("en"), new ApiError("offline", 0))).not.toContain(
      "{",
    );
  });
});
