import { AuthApiError, AuthWeakPasswordError } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { createMemoryRateLimiter } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/validation/limits";
import {
  confirmationRedirect,
  signUpHandler,
  signUpRateKey,
  type SignUpDeps,
} from "./sign-up";

type SignUpResult = { data: unknown; error: unknown };

const newUser = {
  data: { user: { id: "u1", identities: [{ id: "i1" }] }, session: null },
  error: null,
};
// What Supabase answers for an address that is already registered, confirmations on.
const existingUser = {
  data: { user: { id: "u2", identities: [] }, session: null },
  error: null,
};

function deps(
  result: SignUpResult = newUser,
  limiter = createMemoryRateLimiter({
    limit: RATE_LIMITS.writesPerWindow,
    windowMs: RATE_LIMITS.windowMs,
  }),
) {
  const signUp = vi.fn(async () => result);
  const commit = vi.fn();
  const value = {
    limiter,
    createClient: async () =>
      ({ supabase: { auth: { signUp } }, commit }) as unknown as Awaited<
        ReturnType<SignUpDeps["createClient"]>
      >,
  } satisfies SignUpDeps;
  return { deps: value, signUp, commit };
}

function request(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost:3000/api/auth/sign-up", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const valid = { email: " new@example.com ", password: "long-password" };

async function answer(response: Response) {
  return { status: response.status, body: await response.json() };
}

describe("POST /api/auth/sign-up", () => {
  it("answers a new and an existing address exactly the same", async () => {
    const fresh = await answer(
      await signUpHandler(request(valid), deps(newUser).deps),
    );
    const taken = await answer(
      await signUpHandler(request(valid), deps(existingUser).deps),
    );

    expect(fresh).toEqual({ status: 200, body: { status: "check_email" } });
    expect(taken).toEqual(fresh);
  });

  it("writes every cookie a successful sign-up leaves", async () => {
    const { deps: d, commit } = deps(existingUser);

    await signUpHandler(request(valid), d);

    expect(commit).toHaveBeenCalledWith({ asSent: false });
  });

  it("passes the trimmed email and the confirmation link to Supabase", async () => {
    const { deps: d, signUp } = deps();

    await signUpHandler(request({ ...valid, next: "/paste" }), d);

    expect(signUp).toHaveBeenCalledWith({
      email: "new@example.com",
      password: "long-password",
      options: {
        emailRedirectTo:
          "http://localhost:3000/api/auth/callback?next=%2Fpaste",
      },
    });
  });

  it("sends the link to / when next leaves the site", async () => {
    const { deps: d, signUp } = deps();

    await signUpHandler(request({ ...valid, next: "//evil.example" }), d);

    expect(signUp.mock.calls[0]).toMatchObject([
      {
        options: {
          emailRedirectTo: "http://localhost:3000/api/auth/callback?next=%2F",
        },
      },
    ]);
  });

  it.each([
    {},
    { email: "a@example.com" },
    { email: "", password: "x" },
    "not json",
  ])(
    "rejects %j with the sign-in check, before asking Supabase",
    async (body) => {
      const { deps: d, signUp } = deps();

      const response = await signUpHandler(request(body), d);

      expect(await answer(response)).toEqual({
        status: 400,
        body: { error: "invalid_input" },
      });
      expect(signUp).not.toHaveBeenCalled();
    },
  );

  it("answers a weak password with its own code", async () => {
    const { deps: d } = deps({
      data: { user: null, session: null },
      error: new AuthWeakPasswordError(
        "Password should be at least 6 characters.",
        422,
        ["length"],
      ),
    });

    expect(await answer(await signUpHandler(request(valid), d))).toEqual({
      status: 400,
      body: { error: "weak_password" },
    });
  });

  it.each(["email_address_invalid", "validation_failed"])(
    "answers %s as invalid_input",
    async (code) => {
      const { deps: d, commit } = deps({
        data: { user: null, session: null },
        error: new AuthApiError("raw", 400, code),
      });

      expect((await signUpHandler(request(valid), d)).status).toBe(400);
      expect(commit).toHaveBeenCalledWith({ asSent: false });
    },
  );

  it("never passes Supabase's own message on", async () => {
    const { deps: d } = deps({
      data: { user: null, session: null },
      error: new AuthApiError(
        "Unable to validate email address",
        400,
        "email_address_invalid",
      ),
    });

    const text = await (await signUpHandler(request(valid), d)).text();

    expect(JSON.parse(text)).toEqual({ error: "invalid_input" });
    expect(text).not.toMatch(/validate/);
  });

  it.each([
    "user_already_exists",
    "email_exists",
    "over_email_send_rate_limit",
  ])("answers %s like a new address, so it confirms nothing", async (code) => {
    const error = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const { deps: d, commit } = deps({
      data: { user: null, session: null },
      error: new AuthApiError(
        "raw text",
        code.startsWith("over") ? 429 : 422,
        code,
      ),
    });

    expect(await answer(await signUpHandler(request(valid), d))).toEqual({
      status: 200,
      body: { status: "check_email" },
    });
    // Only the cookies from before Supabase replied, as on success.
    expect(commit).toHaveBeenCalledWith({ asSent: true });
    error.mockRestore();
  });

  it("drops a session Supabase hands out when confirmations are off", async () => {
    const error = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const { deps: d, commit } = deps({
      data: {
        user: { id: "u1", identities: [{}] },
        session: { access_token: "t" },
      },
      error: null,
    });

    const response = await signUpHandler(request(valid), d);

    expect(await answer(response)).toEqual({
      status: 200,
      body: { status: "check_email" },
    });
    // The session cookies are written after the reply, so they never leave.
    expect(commit).toHaveBeenCalledWith({ asSent: true });
    error.mockRestore();
  });

  it("passes Supabase's request limit on as rate_limited", async () => {
    const { deps: d } = deps({
      data: { user: null, session: null },
      error: new AuthApiError("raw", 429, "over_request_rate_limit"),
    });

    expect((await signUpHandler(request(valid), d)).status).toBe(429);
  });

  it("is 503 when Supabase is not configured or down", async () => {
    const { deps: d } = deps({
      data: { user: null, session: null },
      error: new AuthApiError("raw", 500, "unexpected_failure"),
    });
    expect(await answer(await signUpHandler(request(valid), d))).toEqual({
      status: 503,
      body: { error: "auth_unavailable" },
    });

    const unconfigured = { ...d, createClient: async () => null };
    expect((await signUpHandler(request(valid), unconfigured)).status).toBe(
      503,
    );
  });

  it("uses the write limiter, counted per address, with Retry-After", async () => {
    const limiter = createMemoryRateLimiter({ limit: 2, windowMs: 60_000 });
    const { deps: d, signUp } = deps(newUser, limiter);
    const from = (ip: string) =>
      request(valid, { "x-forwarded-for": `${ip}, 10.0.0.1` });

    await signUpHandler(from("1.1.1.1"), d);
    await signUpHandler(from("1.1.1.1"), d);
    const third = await signUpHandler(from("1.1.1.1"), d);

    expect(third.status).toBe(429);
    expect(await third.json()).toEqual({ error: "rate_limited" });
    expect(Number(third.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await signUpHandler(from("2.2.2.2"), d)).status).toBe(200);
    expect(signUp).toHaveBeenCalledTimes(3);
  });
});

describe("sign-up helpers", () => {
  it("keys the limit by the first forwarded address, apart from user ids", () => {
    expect(
      signUpRateKey(request(valid, { "x-forwarded-for": "1.2.3.4, 5.6.7.8" })),
    ).toBe("sign-up:1.2.3.4");
    expect(signUpRateKey(request(valid))).toBe("sign-up:unknown");
  });

  it("builds the confirmation link on the request's own origin", () => {
    expect(confirmationRedirect(request(valid), "/decks?x=1")).toBe(
      "http://localhost:3000/api/auth/callback?next=%2Fdecks%3Fx%3D1",
    );
  });
});
