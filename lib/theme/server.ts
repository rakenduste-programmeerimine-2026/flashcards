import { cookies } from "next/headers";
import {
  DEFAULT_THEME,
  isThemeChoice,
  THEME_COOKIE,
  type ThemeChoice,
} from "./theme";

/**
 * The theme for the first render, taken from the cookie the switch writes.
 *
 * Reading it on the server is what removes the flash: `<html data-theme>` is
 * already correct in the markup, so there is no inline script correcting it and
 * nothing for hydration to disagree about. The app is already dynamic because the
 * language is read the same way, so this costs nothing extra.
 */
export async function getTheme(): Promise<ThemeChoice> {
  const value = (await cookies()).get(THEME_COOKIE)?.value;
  return isThemeChoice(value) ? value : DEFAULT_THEME;
}
