import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { signIn, signUp } from "@/lib/auth";
import { isNativeApp } from "@/lib/ble-native";
import { nativeGoogleSignIn } from "@/lib/native-google";
import { useT } from "@/i18n/provider";
import { AppMark } from "@/components/brand/AppMark";
import { authErrorKey } from "@/lib/auth-errors";

const inputClass =
  "w-full rounded-xl border border-surface-highest bg-surface px-4 py-3 text-text outline-none focus:border-primary land:py-2.5";
const labelTextClass = "text-sm font-medium text-text-muted";

export function LoginPage() {
  const t = useT();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    if (isNativeApp()) {
      setError("");
      setLoading(true);
      try {
        await nativeGoogleSignIn();
        navigate("/");
      } catch {
        setError(t("login.errors.generic"));
      } finally {
        setLoading(false);
      }
      return;
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator && (navigator as { standalone?: boolean }).standalone === true);

    if (isStandalone) {
      const { data } = await signIn.social({
        provider: "google",
        callbackURL: window.location.origin + "/",
        disableRedirect: true,
      });
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } else {
      signIn.social({
        provider: "google",
        callbackURL: window.location.origin + "/",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const mode = isRegister ? "signup" : "signin";

    try {
      const { error: err } = isRegister
        ? await signUp.email({ email, password, name })
        : await signIn.email({ email, password });
      if (err) {
        // Never the raw Better Auth message: it is English server text (F34).
        setError(t(authErrorKey(err, mode)));
        return;
      }
      navigate("/");
    } catch {
      setError(t("login.errors.generic"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6 py-10 land:flex-row land:gap-12 land:px-[max(2.5rem,env(safe-area-inset-left,0px))] land:py-4">
      {/* Brand: above the form in portrait, left column in landscape (F35). */}
      <div className="mb-10 flex flex-col items-center gap-4 land:mb-0 land:flex-1 land:items-start land:gap-3">
        <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/15 text-primary-light land:h-16 land:w-16">
          <AppMark size={44} />
        </span>
        <h1 className="text-4xl font-black tracking-tighter">
          <span className="text-text">eco</span>
          <span className="text-primary-light">Ride</span>
        </h1>
        <p className="text-center text-sm text-pretty text-text-muted land:max-w-xs land:text-left">
          {t("login.tagline")}
        </p>
      </div>

      <div className="w-full max-w-sm land:flex-1">
        {/* Google Sign In */}
        <button
          onClick={handleGoogleLogin}
          aria-label={t("login.google")}
          className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-6 py-4 text-sm font-bold text-gray-800 shadow-lg active:scale-95 land:py-3"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          {t("login.google")}
        </button>

        {/* Separator */}
        <div className="my-6 flex items-center gap-3 land:my-3">
          <div className="h-px flex-1 bg-surface-high" />
          <span className="text-sm text-text-muted">{t("login.or")}</span>
          <div className="h-px flex-1 bg-surface-high" />
        </div>

        {/* Email/Password Form: visible labels, not placeholder-only (F34). */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 land:gap-2">
          {isRegister && (
            <label className="flex flex-col gap-1">
              <span className={labelTextClass}>{t("login.name")}</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
                className={inputClass}
              />
            </label>
          )}
          <label className="flex flex-col gap-1">
            <span className={labelTextClass}>{t("login.email")}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              inputMode="email"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelTextClass}>{t("login.password")}</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete={isRegister ? "new-password" : "current-password"}
              aria-describedby={isRegister ? "login-password-hint" : undefined}
              className={inputClass}
            />
          </label>
          {isRegister && (
            <p id="login-password-hint" className="-mt-2 text-xs text-text-muted">
              {t("login.passwordHint")}
            </p>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 min-h-12 rounded-xl bg-primary py-3 font-bold text-bg active:scale-95 disabled:opacity-50 land:min-h-11 land:py-2.5"
          >
            {loading
              ? t("login.loading")
              : isRegister
                ? t("login.submit.signup")
                : t("login.submit.signin")}
          </button>
        </form>

        {/* Toggle login/register */}
        <p className="mt-4 text-center text-sm text-text-muted land:mt-3">
          {isRegister ? t("login.toggle.haveAccount") : t("login.toggle.noAccount")}{" "}
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
            }}
            className="min-h-11 font-semibold text-primary-light underline"
          >
            {isRegister ? t("login.submit.signin") : t("login.submit.signup")}
          </button>
        </p>

        {/* Privacy policy */}
        <p className="mt-4 text-center text-sm text-text-muted land:mt-1">
          <Link to="/privacy" className="underline hover:text-text">
            {t("login.privacy")}
          </Link>
        </p>
      </div>
    </div>
  );
}
