import type { Metadata } from "next";
import { Source_Sans_3, IBM_Plex_Mono } from "next/font/google";
import { AppShell } from "@/components/shell/app-shell";
import { getCurrentUser } from "@/lib/auth/current-user";
import { themeAttribute } from "@/lib/theme";
import { getTheme } from "@/lib/theme/server";
import { I18nProvider } from "@/lib/i18n";
import { translateOnServer } from "@/lib/i18n/metadata";
import { getLocale } from "@/lib/i18n/server";
import "./globals.css";

/* Body: humanist sans, holds up at 15px for a definition read quickly. */
const sourceSans = Source_Sans_3({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-source-sans",
});

/* The voice of a card: terms, headings, counters and the prompt block the student
   copies. A catalogue card is typed, so this product's display face is a typewriter
   rather than a grotesque. 600 is here for the one place a term has to shout. */
const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-plex-mono",
});

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: {
      default: "Flashcards",
      template: "%s · Flashcards",
    },
    description: await translateOnServer("meta.description"),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // One round trip for all three: the header needs every one of them on every page.
  const [locale, theme, user] = await Promise.all([
    getLocale(),
    getTheme(),
    getCurrentUser(),
  ]);

  return (
    <html
      lang={locale}
      /* Written here rather than by a script on load, so the first paint is
         already the chosen theme. Absent for "system", which is what lets the
         prefers-color-scheme block in tokens.css decide. */
      data-theme={themeAttribute(theme) ?? undefined}
      className={`${sourceSans.variable} ${plexMono.variable}`}
    >
      <body>
        <I18nProvider initialLocale={locale}>
          <AppShell user={user} theme={theme}>
            {children}
          </AppShell>
        </I18nProvider>
      </body>
    </html>
  );
}
