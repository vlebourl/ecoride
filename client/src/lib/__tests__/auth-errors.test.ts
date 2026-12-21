import { describe, expect, it } from "vitest";
import { authErrorKey } from "../auth-errors";

describe("authErrorKey (F34)", () => {
  it("maps Better Auth codes to translated keys", () => {
    expect(authErrorKey({ code: "INVALID_EMAIL_OR_PASSWORD" }, "signin")).toBe(
      "login.errors.signin",
    );
    expect(authErrorKey({ code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" }, "signup")).toBe(
      "login.errors.userExists",
    );
    expect(authErrorKey({ code: "PASSWORD_TOO_SHORT" }, "signup")).toBe(
      "login.errors.passwordTooShort",
    );
    expect(authErrorKey({ code: "INVALID_EMAIL" }, "signup")).toBe("login.errors.invalidEmail");
  });

  it("maps rate limiting by status", () => {
    expect(authErrorKey({ status: 429, message: "Too many requests" }, "signin")).toBe(
      "login.errors.tooMany",
    );
  });

  it("falls back to the mode's generic message for unknown errors", () => {
    expect(authErrorKey({ code: "SOMETHING_NEW", message: "raw" }, "signin")).toBe(
      "login.errors.signin",
    );
    expect(authErrorKey({ message: "raw" }, "signup")).toBe("login.errors.signup");
    expect(authErrorKey(null, "signup")).toBe("login.errors.signup");
  });
});
