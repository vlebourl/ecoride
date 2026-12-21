import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { useT } from "@/i18n/provider";

interface PageHeaderProps {
  /** Page title — always rendered as the unique <h1> of the page */
  title: string;
  /** Optional subtitle shown under the title */
  subtitle?: ReactNode;
  /**
   * If true, the title is visually hidden but still present for screen readers.
   * Use for pages where the visual title would be redundant (e.g. the home
   * dashboard where the logo already identifies the app).
   */
  titleHidden?: boolean;
  /** Back button. If provided, an ArrowLeft link is rendered in the header bar. */
  back?: { to: string; label?: string };
  /** Slot rendered on the right side of the sticky header bar. */
  right?: ReactNode;
  /** Slot rendered in the center of the sticky header bar. */
  center?: ReactNode;
}

export function PageHeader({ title, subtitle, titleHidden, back, center, right }: PageHeaderProps) {
  const t = useT();
  return (
    <>
      <header
        role="banner"
        // Opaque, not bg-bg/80 + blur: scrolled content must not show through (F46).
        className={`sticky top-0 z-40 flex items-center justify-between gap-3 bg-bg py-4 land:py-2 ${center ? "px-4" : "px-6"}`}
      >
        {/* min-w-0 makes this the row's pressure valve: with the Super73 connected
            the centre slot and the GPS badge are what the rider needs, so the
            brand truncates instead of pushing them out of an overflow-hidden
            header on a narrow phone (#357). */}
        <div className="flex min-w-0 items-center gap-3">
          {back && (
            <Link
              to={back.to}
              aria-label={back.label ?? t("shared.pageHeader.back")}
              className="rounded-lg p-1 text-text-muted transition-colors hover:text-text active:scale-95"
            >
              <ArrowLeft size={20} />
            </Link>
          )}
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-xl font-bold tracking-tighter">
              <span className="text-text">eco</span>
              <span className="text-primary-light">Ride</span>
            </span>
            {/* A centre slot (the Super73 cluster) leaves no room on a phone: the
                version gives way so the brand is not cut to "ec…". */}
            <span
              className={`shrink-0 text-xs text-text-dim ${center ? "hidden sm:inline land:inline" : ""}`}
            >
              v{__APP_VERSION__}
            </span>
          </div>
        </div>
        {center ? <div className="flex items-center">{center}</div> : null}
        {right ? <div className="flex items-center gap-2">{right}</div> : null}
      </header>

      {titleHidden ? (
        <h1 className="sr-only">{title}</h1>
      ) : (
        <div className="px-6 pb-2 pt-4 land:pt-1">
          <h1 className="text-4xl font-extrabold tracking-tighter text-text land:text-3xl">
            {title}
          </h1>
          {subtitle ? <p className="mt-1 text-sm font-medium text-text-dim">{subtitle}</p> : null}
        </div>
      )}
    </>
  );
}
