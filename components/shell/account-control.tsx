"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signInHref, signOut } from "@/lib/api/auth";
import type { CurrentUser } from "@/lib/auth/current-user";
import { useT } from "@/lib/i18n";
import styles from "./shell.module.css";

/**
 * Sign in or sign out, in the header on every page.
 *
 * The user arrives from the server with the page (#82), so this component only
 * renders it: no request of its own, and nothing to wait for before the header is
 * right. The email goes in `title` rather than on screen - which account is signed
 * in is worth being able to check, not worth a line of text in the bar.
 */
export function AccountControl({ user }: { user: CurrentUser | null }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, setPending] = useState(false);

  async function leave() {
    setPending(true);
    try {
      await signOut();
      router.push("/");
      // The header is rendered on the server, so it only changes once the page
      // has been asked for again with the session cookie gone.
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  // The sign-in page needs neither a link to itself nor a way out of a session
  // the reader is in the middle of starting.
  if (pathname === "/sign-in") {
    return null;
  }

  if (!user) {
    return (
      <Link href={signInHref(pathname)} className={styles.account}>
        {t("auth.signIn")}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={styles.account}
      onClick={leave}
      disabled={pending}
      title={user.email ?? undefined}
    >
      {t("auth.signOut")}
    </button>
  );
}
