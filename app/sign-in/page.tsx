import { safeNext } from "@/lib/auth/safe-next";
import { titleMetadata } from "@/lib/i18n/metadata";
import { SignInView } from "./sign-in-view";
import { SignUpView } from "./sign-up-view";

type SearchParams = Promise<{
  next?: string | string[];
  mode?: string | string[];
}>;

const first = (value?: string | string[]) =>
  Array.isArray(value) ? value[0] : value;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { mode } = await searchParams;
  return titleMetadata(
    first(mode) === "sign-up" ? "meta.signUp" : "meta.signIn",
  );
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { next, mode } = await searchParams;
  // Checked here as well as in the API, so the page never even links somewhere odd.
  const target = safeNext(first(next));
  const back = target === "/" ? "/decks" : target;

  return first(mode) === "sign-up" ? (
    <SignUpView next={back} />
  ) : (
    <SignInView next={back} />
  );
}
