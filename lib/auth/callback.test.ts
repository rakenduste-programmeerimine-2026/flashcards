import { AuthApiError } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { callbackHandler, type CallbackDeps } from "./callback";

function deps(error: unknown = null) {
  const exchangeCodeForSession = vi.fn(async () => ({
    data: { user: null, session: null },
    error,
  }));
  const value: CallbackDeps = {
    createClient: async () =>
      ({ auth: { exchangeCodeForSession } }) as unknown as Awaited<
        ReturnType<CallbackDeps["createClient"]>
      >,
  };
  return { deps: value, exchangeCodeForSession };
}

const get = (query: string) =>
  new Request(`http://localhost:3000/api/auth/callback${query}`);

describe("GET /api/auth/callback", () => {
  it("swaps the code for a session and lands on next", async () => {
    const { deps: d, exchangeCodeForSession } = deps();

    const response = await callbackHandler(get("?next=%2Fpaste&code=abc"), d);

    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/paste",
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("never leaves the site, whatever next says", async () => {
    const { deps: d } = deps();

    const response = await callbackHandler(
      get("?next=%2F%2Fevil.example&code=abc"),
      d,
    );

    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });

  it("sends a link that cannot be swapped to sign-in, keeping next", async () => {
    const { deps: d } = deps(new AuthApiError("raw", 400, "bad_code_verifier"));

    const response = await callbackHandler(get("?next=%2Fpaste&code=abc"), d);

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/sign-in?next=%2Fpaste",
    );
  });

  it("sends a link without a code to sign-in, without asking Supabase", async () => {
    const { deps: d, exchangeCodeForSession } = deps();

    const response = await callbackHandler(
      get("?next=%2Fdecks&error=access_denied&error_code=otp_expired"),
      d,
    );

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/sign-in?next=%2Fdecks",
    );
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("sends the reader to sign-in when Supabase is not configured", async () => {
    const response = await callbackHandler(get("?code=abc"), {
      createClient: async () => null,
    });

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/sign-in?next=%2F",
    );
  });
});
