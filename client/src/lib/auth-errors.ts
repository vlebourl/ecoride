import type { TranslationKey } from "@/i18n/locales/fr";

/** The error object Better Auth's client returns (`{ error }`), reduced to what we read. */
export interface AuthClientError {
  code?: string;
  status?: number;
  message?: string;
}

const CODE_KEYS: Record<string, TranslationKey> = {
  INVALID_EMAIL_OR_PASSWORD: "login.errors.signin",
  USER_NOT_FOUND: "login.errors.signin",
  INVALID_PASSWORD: "login.errors.signin",
  USER_ALREADY_EXISTS: "login.errors.userExists",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "login.errors.userExists",
  PASSWORD_TOO_SHORT: "login.errors.passwordTooShort",
  PASSWORD_TOO_LONG: "login.errors.passwordTooLong",
  INVALID_EMAIL: "login.errors.invalidEmail",
};

/**
 * Maps a Better Auth error to a translated message key (critique F34): the raw
 * `error.message` is English server text, so it is never shown to the rider.
 */
export function authErrorKey(
  error: AuthClientError | null | undefined,
  mode: "signin" | "signup",
): TranslationKey {
  const byCode = error?.code ? CODE_KEYS[error.code] : undefined;
  if (byCode) return byCode;
  if (error?.status === 429) return "login.errors.tooMany";
  return mode === "signup" ? "login.errors.signup" : "login.errors.signin";
}
