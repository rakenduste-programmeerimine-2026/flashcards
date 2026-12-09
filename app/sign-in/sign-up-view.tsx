"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { apiErrorText } from "@/lib/api/errors";
import { useT, type Translate } from "@/lib/i18n";
import styles from "./sign-in.module.css";
import { authHref, signUp } from "./sign-up-request";

/**
 * Codes only sign-up sends, or that mean something else here: the shared table in
 * lib/api/errors.ts words invalid_input for decks and cards.
 */
function errorText(t: Translate, error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === "weak_password") return t("auth.weakPassword");
    if (error.code === "invalid_input") return t("auth.badEmail");
  }
  return apiErrorText(t, error);
}

/**
 * The same answer comes back whether the address is new or taken, so this screen never
 * says which. The pasted draft stays in this tab's sessionStorage: signing in here
 * after confirming brings it back on `next`.
 */
export function SignUpView({ next }: { next: string }) {
  const t = useT();
  const emailId = useId();
  const passwordId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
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
      await signUp({ email: email.trim(), password, next });
      setSent(true);
    } catch (caught) {
      setError(errorText(t, caught));
      setPassword("");
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div className={styles.page}>
        <header className={styles.head}>
          <h1>{t("auth.checkEmail")}</h1>
        </header>
        <p className={styles.switch} role="status">
          <Link href={authHref("sign-in", next)}>{t("auth.confirmed")}</Link>
        </p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>{t("auth.signUpTitle")}</h1>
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
            autoComplete="new-password"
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
            {pending ? t("auth.signingUp") : t("auth.signUpSubmit")}
          </Button>
        </div>
      </form>

      <p className={styles.switch}>
        <Link href={authHref("sign-in", next)}>{t("auth.toSignIn")}</Link>
      </p>
    </div>
  );
}
