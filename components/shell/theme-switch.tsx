"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n";
import {
  THEME_COOKIE,
  THEME_COOKIE_MAX_AGE,
  THEMES,
  themeAttribute,
  type ThemeChoice,
} from "@/lib/theme";
import styles from "./shell.module.css";

/**
 * Three buttons, the same segmented device as the language switch: there are
 * exactly three options and all three fit, so the current one is visible rather
 * than hidden behind a menu.
 *
 * `initial` comes from the cookie read on the server, so the button that is
 * pressed is right on the first paint and hydration has nothing to correct.
 */
export function ThemeSwitch({ initial }: { initial: ThemeChoice }) {
  const t = useT();
  const [choice, setChoice] = useState<ThemeChoice>(initial);

  function pick(next: ThemeChoice) {
    setChoice(next);

    const attribute = themeAttribute(next);
    if (attribute) {
      document.documentElement.dataset.theme = attribute;
    } else {
      // Removing it, rather than setting "system", is what hands the decision
      // back to prefers-color-scheme in tokens.css.
      delete document.documentElement.dataset.theme;
    }

    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
  }

  return (
    <div className={styles.themes} role="group" aria-label={t("theme.label")}>
      {THEMES.map((option) => (
        <button
          key={option}
          type="button"
          className={styles.themeOption}
          aria-pressed={option === choice}
          onClick={() => pick(option)}
        >
          <ThemeIcon choice={option} />
          <span className="sr-only">{t(`theme.${option}`)}</span>
        </button>
      ))}
    </div>
  );
}

/** One stroke weight, one size, drawn in currentColor so the pressed state works. */
function ThemeIcon({ choice }: { choice: ThemeChoice }) {
  const common = {
    className: styles.themeIcon,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  if (choice === "light") {
    return (
      <svg {...common}>
        <circle cx="8" cy="8" r="3" />
        <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M12.95 3.05l-1.06 1.06M4.11 11.89l-1.06 1.06" />
      </svg>
    );
  }

  if (choice === "dark") {
    return (
      <svg {...common}>
        <path d="M13.5 9.6A6 6 0 0 1 6.4 2.5a6 6 0 1 0 7.1 7.1Z" />
      </svg>
    );
  }

  // System: a disc half filled, which is the convention for "whichever it is".
  return (
    <svg {...common}>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 2.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
