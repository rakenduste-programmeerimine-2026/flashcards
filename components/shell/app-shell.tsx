"use client";

import type { ReactNode } from "react";
import type { CurrentUser } from "@/lib/auth/current-user";
import { useT } from "@/lib/i18n";
import { SiteHeader } from "./site-header";
import styles from "./shell.module.css";

/**
 * Header, the one content column and the skip link, around every page.
 * `children` stays a server component: it is only passed through.
 */
export function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user: CurrentUser | null;
}) {
  const t = useT();

  return (
    <div className={styles.frame}>
      <a href="#content" className={styles.skip}>
        {t("nav.skip")}
      </a>
      <SiteHeader user={user} />
      <main id="content" className={styles.main}>
        {children}
      </main>
    </div>
  );
}
