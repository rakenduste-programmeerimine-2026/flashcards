"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/api/auth";
import { apiErrorText } from "@/lib/api/errors";
import { useT } from "@/lib/i18n";
import styles from "./sign-in.module.css";
import { authHref } from "./sign-up-request";

/** Email and password only. New students cross to the sign-up form, keeping `next`. */
export function SignInView({ next }: { next: string }) {
  const t = useT();
  const router = useRouter();
  const emailId = useId();
  const passwordId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (email.trim() === "" || password === "") {
      setError(t("auth.missing"));
      return;
    }

    setPending(true);
    setError(null);

    try {
      const result = await signIn({ email: email.trim(), password, next });
      // refresh() first, so the server components on the next page see the new cookie.
      router.refresh();
      router.replace(result.next);
    } catch (caught) {
      setError(apiErrorText(t, caught));
      setPassword("");
      setPending(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>{t("auth.title")}</h1>
      </header>

      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.field}>
          <label htmlFor={emailId} className="field-label">
            {t("auth.email")}
          </label>
          <input
            id={emailId}
            className={styles.input}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={pending}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor={passwordId} className="field-label">
            {t("auth.password")}
          </label>
          <input
            id={passwordId}
            className={styles.input}
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={pending}
          />
        </div>

        <div aria-live="polite">
          {error ? (
            <p className={styles.problem} role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className={styles.actions}>
          <Button variant="primary" type="submit" disabled={pending}>
            {pending ? t("auth.signingIn") : t("auth.submit")}
          </Button>
        </div>
      </form>

      <p className={styles.switch}>
        <Link href={authHref("sign-up", next)}>{t("auth.toSignUp")}</Link>
      </p>
    </div>
  );
}
