import { describe, it, expect, beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";

const createLocalStorageMock = () => {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  } as Storage;
};

import { LoginPage } from "../LoginPage";
import { I18nProvider } from "@/i18n/provider";

const auth = vi.hoisted(() => ({
  signInEmail: vi.fn(),
  signUpEmail: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  signIn: { email: auth.signInEmail, social: vi.fn() },
  signUp: { email: auth.signUpEmail },
}));

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorageMock());
});

describe("LoginPage i18n", () => {
  it("renders French copy by default", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    render(
      <I18nProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(screen.getByText("Suivez vos trajets vélo et vos économies CO₂")).toBeTruthy();
    expect(screen.getByLabelText("Mot de passe")).toBeTruthy();
    expect(screen.getByLabelText("E-mail")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Se connecter avec Google" })).toBeTruthy();
  });

  it("renders English copy when the persisted locale is 'en'", () => {
    localStorage.setItem("ecoride-locale", "en");
    render(
      <I18nProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(screen.getByText("Track your bike trips and your CO₂ savings")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeTruthy();
    // Submit button defaults to sign-in mode.
    expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
  });

  it("shows a translated message, never Better Auth's raw English text (F34)", async () => {
    localStorage.setItem("ecoride-locale", "fr");
    auth.signUpEmail.mockResolvedValue({
      error: { code: "USER_ALREADY_EXISTS", status: 422, message: "User already exists" },
    });
    render(
      <I18nProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Créer un compte" }));
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Ana" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "ana@example.com" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "longpassword" } });
    fireEvent.submit(screen.getByLabelText("Mot de passe").closest("form")!);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Un compte existe déjà avec cet e-mail. Connectez-vous.");
    expect(screen.queryByText("User already exists")).toBeNull();
  });

  it("has no dead password-reset link: Better Auth reset is not wired server-side", () => {
    localStorage.setItem("ecoride-locale", "fr");
    render(
      <I18nProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(screen.queryByText(/oublié/i)).toBeNull();
  });
});
