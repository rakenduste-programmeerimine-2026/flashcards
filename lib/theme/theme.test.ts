import { describe, expect, it } from "vitest";
import { isThemeChoice, THEMES, themeAttribute } from "./theme";

describe("isThemeChoice", () => {
  it("accepts the three choices and nothing else", () => {
    THEMES.forEach((choice) => expect(isThemeChoice(choice)).toBe(true));
    ["", "Dark", "blue", null, undefined, 1].forEach((value) =>
      expect(isThemeChoice(value)).toBe(false),
    );
  });
});

describe("themeAttribute", () => {
  it("writes the attribute only for an explicit choice", () => {
    expect(themeAttribute("light")).toBe("light");
    expect(themeAttribute("dark")).toBe("dark");
  });

  it("leaves it off for system, so prefers-color-scheme applies", () => {
    expect(themeAttribute("system")).toBeNull();
  });
});
