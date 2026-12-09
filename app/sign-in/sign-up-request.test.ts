import { describe, expect, it } from "vitest";
import { authHref } from "./sign-up-request";

describe("authHref", () => {
  it("crosses to sign-up and back, keeping next", () => {
    expect(authHref("sign-up", "/paste")).toBe(
      "/sign-in?mode=sign-up&next=%2Fpaste",
    );
    expect(authHref("sign-in", "/decks?x=1")).toBe(
      "/sign-in?next=%2Fdecks%3Fx%3D1",
    );
  });
});
