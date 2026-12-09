import { describe, expect, it } from "vitest";
import { parseCredentials } from "./credentials";

describe("parseCredentials", () => {
  it("trims the email and keeps the password exactly as typed", () => {
    expect(
      parseCredentials({ email: "  a@example.com ", password: " secret " }),
    ).toEqual({ email: "a@example.com", password: " secret " });
  });

  it.each([
    null,
    undefined,
    "a string",
    {},
    { email: "a@example.com" },
    { password: "secret" },
    { email: "   ", password: "secret" },
    { email: "a@example.com", password: "" },
    { email: 1, password: "secret" },
    { email: "a@example.com", password: 123456 },
  ])("rejects %j", (body) => {
    expect(parseCredentials(body)).toBeNull();
  });
});
