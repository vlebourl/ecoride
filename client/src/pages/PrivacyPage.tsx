import { useLocation, useNavigate } from "react-router";
import { ArrowLeft, Shield } from "lucide-react";
import { useSession } from "@/lib/auth";
import { useT } from "@/i18n/provider";
import type { TranslationKey } from "@/i18n/locales/fr";

/** Each section: a title and its bullet points, in reading order. */
const SECTIONS: { title: TranslationKey; items: TranslationKey[] }[] = [
  {
    title: "privacy.sections.collected.title",
    items: [
      "privacy.sections.collected.item1",
      "privacy.sections.collected.item2",
      "privacy.sections.collected.item3",
      "privacy.sections.collected.item4",
    ],
  },
  {
    title: "privacy.sections.hosting.title",
    items: ["privacy.sections.hosting.item1", "privacy.sections.hosting.item2"],
  },
  {
    title: "privacy.sections.gps.title",
    items: ["privacy.sections.gps.item1", "privacy.sections.gps.item2"],
  },
  {
    title: "privacy.sections.bike.title",
    items: [
      "privacy.sections.bike.item1",
      "privacy.sections.bike.item2",
      "privacy.sections.bike.item3",
    ],
  },
  {
    title: "privacy.sections.thirdParties.title",
    items: [
      "privacy.sections.thirdParties.map",
      "privacy.sections.thirdParties.search",
      "privacy.sections.thirdParties.route",
      "privacy.sections.thirdParties.fuel",
      "privacy.sections.thirdParties.google",
      "privacy.sections.thirdParties.push",
      "privacy.sections.thirdParties.feedback",
      "privacy.sections.thirdParties.errors",
    ],
  },
  {
    title: "privacy.sections.rights.title",
    items: ["privacy.sections.rights.item1", "privacy.sections.rights.item2"],
  },
  {
    title: "privacy.sections.cookies.title",
    items: [
      "privacy.sections.cookies.item1",
      "privacy.sections.cookies.item2",
      "privacy.sections.cookies.item3",
    ],
  },
];

export function PrivacyPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: session } = useSession();

  // F31: go back to wherever the policy was opened from (login or Profil).
  // Opened directly (no in-app history), fall back to the right home.
  const handleBack = () => {
    if (location.key !== "default") {
      navigate(-1);
      return;
    }
    navigate(session ? "/" : "/login", { replace: true });
  };

  return (
    <div className="min-h-dvh bg-bg px-6 pb-12 pt-[calc(1.5rem+env(safe-area-inset-top,0px))] land:px-[max(2.5rem,env(safe-area-inset-left,0px))]">
      <div className="mx-auto max-w-lg">
        <button
          type="button"
          onClick={handleBack}
          className="-ml-2 mb-6 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-text-muted hover:text-text"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          {t("privacy.back")}
        </button>

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15">
            <Shield size={24} className="text-primary-light" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-balance text-text">{t("privacy.header.title")}</h1>
        </div>

        <p className="mb-6 text-sm text-text-muted">{t("privacy.updated")}</p>

        {SECTIONS.map(({ title, items }) => (
          <section key={title} className="mb-6">
            <h2 className="mb-2 text-lg font-semibold text-text">{t(title)}</h2>
            <ul className="list-outside list-disc space-y-2 pl-5 text-sm text-pretty text-text-muted">
              {items.map((item) => (
                <li key={item}>{t(item)}</li>
              ))}
            </ul>
          </section>
        ))}

        <section className="mb-8">
          <h2 className="mb-2 text-lg font-semibold text-text">
            {t("privacy.sections.contact.title")}
          </h2>
          <p className="text-sm text-pretty text-text-muted">
            {t("privacy.sections.contact.bodyBefore")}
            <a
              href="https://github.com/vlebourl/ecoride/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-light underline"
            >
              {t("privacy.sections.contact.linkLabel")}
            </a>
            {t("privacy.sections.contact.bodyAfter")}
          </p>
        </section>
      </div>
    </div>
  );
}
