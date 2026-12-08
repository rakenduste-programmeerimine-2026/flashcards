/**
 * Light, dark, or whatever the operating system says.
 *
 * "system" is a real third option rather than the absence of a choice: once a
 * reader has picked light or dark, following the system again has to stay
 * reachable. It is stored as a cookie for the same reason the language is - the
 * server has to know before the first paint, or the page flashes the wrong theme.
 */
export const THEMES = ["system", "light", "dark"] as const;

export type ThemeChoice = (typeof THEMES)[number];

/** Nothing is chosen until the reader chooses, so the system wins by default. */
export const DEFAULT_THEME: ThemeChoice = "system";

export const THEME_COOKIE = "flashcards_theme";

export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return (
    typeof value === "string" && (THEMES as readonly string[]).includes(value)
  );
}

/**
 * What goes in `<html data-theme>`, or null for "system".
 *
 * Null rather than "system" on purpose: with no attribute the
 * `prefers-color-scheme` block in tokens.css applies, which is what makes a change
 * to the operating system setting take effect with no reload and no listener.
 */
export function themeAttribute(choice: ThemeChoice): "light" | "dark" | null {
  return choice === "system" ? null : choice;
}
