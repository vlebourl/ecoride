import { Link } from "react-router";
import { useT } from "@/i18n/provider";
import { AppMark } from "@/components/brand/AppMark";

export function NotFoundPage() {
  const t = useT();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6 text-center">
      {/* Same monoline mark as the login screen (F33). */}
      <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/15 text-primary-light land:h-14 land:w-14">
        <AppMark size={44} />
      </span>

      <p className="mt-8 text-8xl font-black tracking-tighter text-text-muted land:mt-3 land:text-6xl">
        404
      </p>

      <h1 className="mt-4 text-2xl land:mt-2 font-bold text-text">{t("notFound.title")}</h1>

      <p className="mt-2 text-sm text-pretty text-text-muted">{t("notFound.body")}</p>

      <Link
        to="/"
        className="mt-8 rounded-xl bg-primary px-8 py-3 font-bold text-bg active:scale-95 land:mt-4"
      >
        {t("notFound.back")} ecoRide
      </Link>
    </div>
  );
}
