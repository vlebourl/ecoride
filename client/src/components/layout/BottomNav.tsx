import { Link, useLocation } from "react-router";
import { LayoutDashboard, Bike, BarChart3, Trophy, User } from "lucide-react";
import { NAV_ROUTES } from "@/lib/navTabs";
import { activeNavRoute } from "@/lib/nav-active";
import { useT } from "@/i18n/provider";
import type { TranslationKey } from "@/i18n/locales/fr";

const icons = {
  "/": { icon: LayoutDashboard, labelKey: "shared.nav.home" },
  "/trip": { icon: Bike, labelKey: "shared.nav.trip" },
  "/stats": { icon: BarChart3, labelKey: "shared.nav.stats" },
  "/leaderboard": { icon: Trophy, labelKey: "shared.nav.leaderboard" },
  "/profile": { icon: User, labelKey: "shared.nav.profile" },
} as const satisfies Record<string, { icon: typeof LayoutDashboard; labelKey: TranslationKey }>;

const tabs = NAV_ROUTES.map((to) => ({ to, ...icons[to] }));

export function BottomNav() {
  const t = useT();
  const { pathname } = useLocation();
  const activeRoute = activeNavRoute(pathname);
  return (
    <nav
      aria-label={t("shared.nav.ariaLabel")}
      className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-outline-variant/10 bg-surface/90 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0.5rem))] backdrop-blur-2xl sm:px-4 land:top-0 land:right-auto land:w-[calc(5rem+env(safe-area-inset-left,0px))] land:flex-col land:justify-evenly land:border-t-0 land:border-r land:pt-[env(safe-area-inset-top,0px)] land:pr-0 land:pb-[env(safe-area-inset-bottom,0px)] land:pl-[env(safe-area-inset-left,0px)]"
    >
      {tabs.map(({ to, icon: Icon, labelKey }) => {
        const isActive = to === activeRoute;
        return (
          <Link
            key={to}
            to={to}
            aria-current={isActive ? "page" : undefined}
            className={`flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1 transition-all land:w-full land:flex-none duration-150 active:scale-90 ${
              isActive
                ? "rounded-xl bg-primary/10 px-2 py-1 text-primary-light land:px-1"
                : "text-text-muted hover:text-text"
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center sm:h-6 sm:w-6">
              <Icon
                size={18}
                className="h-[18px] w-[18px] sm:h-5 sm:w-5"
                strokeWidth={isActive ? 2.2 : 1.8}
                aria-hidden="true"
              />
            </span>
            {/* Sentence case, no tracking: « Communauté » fits at 11 px beside
                the four other tabs on a 412 px phone and in the 80 px landscape rail (F19). */}
            <span className="max-w-full truncate text-center text-[11px] font-bold sm:max-w-none sm:text-xs land:max-w-[72px] land:text-[11px]">
              {t(labelKey)}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
