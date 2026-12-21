import { useState, useMemo, useRef, useCallback } from "react";
import { Link } from "react-router";
import {
  Bike,
  Leaf,
  MapPin,
  Megaphone,
  ChevronRight,
  Car,
  X,
  CloudOff,
  Euro,
  Route,
  Bell,
  AlertTriangle,
} from "lucide-react";
import {
  useAchievements,
  useDashboardSummary,
  useProfile,
  useActiveAnnouncement,
} from "@/hooks/queries";
import { ChallengeCard } from "@/components/badges/ChallengeCard";
import { NextBadgesStrip } from "@/components/badges/NextBadgesStrip";
import { StatTile } from "@/components/stats/StatTile";
import { BikeStatusCard } from "@/components/BikeStatusCard";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { getPendingTrips, getRejectedTrips } from "@/lib/offline-queue";
import { PageHeader } from "@/components/layout/PageHeader";
import { useT } from "@/i18n/provider";
import { fmt, fmtMoney } from "@/lib/format-number";
import {
  CO2_MILESTONES,
  KM_MILESTONES,
  MONEY_MILESTONES,
  getNextMilestone,
  milestoneValueLabel,
} from "@/lib/milestones";
const appLogo = "/favicon.svg";

export function DashboardPage() {
  const t = useT();
  const { data: today, isPending: todayPending } = useDashboardSummary("day");
  const { data: allTime, isPending: allTimePending } = useDashboardSummary("all");
  const { data: profileData } = useProfile();
  const { data: achievements } = useAchievements();
  const [vehiclePromptDismissed, setVehiclePromptDismissed] = useState(false);
  const [notifPromptDismissed, setNotifPromptDismissed] = useState(
    () => localStorage.getItem("ecoride:notification-prompt-dismissed") === "true",
  );
  const push = usePushNotifications();
  const { data: announcement } = useActiveAnnouncement();
  const [dismissedAnnouncementId, setDismissedAnnouncementId] = useState<string | null>(() =>
    localStorage.getItem("ecoride:ann-dismissed"),
  );
  const [dismissedRejectedSyncSignature, setDismissedRejectedSyncSignature] = useState<
    string | null
  >(() => localStorage.getItem("ecoride:rejected-sync-dismissed"));
  const annSwipeRef = useRef<{ startX: number; currentX: number }>({ startX: 0, currentX: 0 });
  const annRef = useRef<HTMLDivElement>(null);

  const dismissAnn = useCallback(() => {
    if (!announcement) return;
    localStorage.setItem("ecoride:ann-dismissed", announcement.id);
    setDismissedAnnouncementId(announcement.id);
  }, [announcement]);

  const showAnn = !!announcement && dismissedAnnouncementId !== announcement.id;

  const pendingTrips = getPendingTrips();
  const rejectedTrips = getRejectedTrips();
  const rejectedSyncSignature =
    rejectedTrips.length > 0 ? `${rejectedTrips[0]!.rejectedAt}:${rejectedTrips.length}` : null;
  const dismissRejectedSync = useCallback(() => {
    if (!rejectedSyncSignature) return;
    localStorage.setItem("ecoride:rejected-sync-dismissed", rejectedSyncSignature);
    setDismissedRejectedSyncSignature(rejectedSyncSignature);
  }, [rejectedSyncSignature]);
  const showRejectedSync =
    rejectedSyncSignature !== null && dismissedRejectedSyncSignature !== rejectedSyncSignature;

  const isPending = todayPending || allTimePending;

  // MUST be before any early return to respect Rules of Hooks
  const milestones = useMemo(() => {
    if (!allTime) return [];
    const rows = [
      {
        key: "eur",
        icon: <Euro size={16} className="text-primary-light" aria-hidden="true" />,
        current: allTime.totalMoneySavedEur,
        kind: "money" as const,
        list: MONEY_MILESTONES,
      },
      {
        key: "km",
        icon: <Route size={16} className="text-primary-light" aria-hidden="true" />,
        current: allTime.totalDistanceKm,
        kind: "km" as const,
        list: KM_MILESTONES,
      },
      {
        key: "co2",
        icon: <Leaf size={16} className="text-primary-light" aria-hidden="true" />,
        current: allTime.totalCo2SavedKg,
        kind: "kg" as const,
        list: CO2_MILESTONES,
      },
    ];
    return rows.map(({ key, icon, current, kind, list }) => {
      const next = getNextMilestone(current, list);
      return { key, icon, ...next, valueLabel: milestoneValueLabel(current, next, kind) };
    });
  }, [allTime]);

  if (isPending || !today || !allTime) {
    return (
      <div
        className="flex flex-1 items-center justify-center"
        role="status"
        aria-label={t("dashboard.loadingAria")}
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const isNewUser = allTime.tripCount === 0;

  return (
    <>
      <PageHeader title={t("dashboard.header.title")} titleHidden />

      {/* Admin announcement banner (swipable) */}
      {showAnn && (
        <div
          ref={annRef}
          data-testid="announcement-banner"
          className="mx-6 rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 transition-all"
          onTouchStart={(e) => {
            annSwipeRef.current.startX = e.touches[0]!.clientX;
            annSwipeRef.current.currentX = e.touches[0]!.clientX;
          }}
          onTouchMove={(e) => {
            annSwipeRef.current.currentX = e.touches[0]!.clientX;
            const dx = annSwipeRef.current.currentX - annSwipeRef.current.startX;
            if (annRef.current) {
              annRef.current.style.transform = `translateX(${dx}px)`;
              annRef.current.style.opacity = String(1 - Math.abs(dx) / 200);
            }
          }}
          onTouchEnd={() => {
            const dx = annSwipeRef.current.currentX - annSwipeRef.current.startX;
            if (Math.abs(dx) > 100) {
              dismissAnn();
            } else if (annRef.current) {
              annRef.current.style.transform = "";
              annRef.current.style.opacity = "";
            }
          }}
        >
          <div className="flex items-start gap-3">
            <Megaphone size={18} className="mt-0.5 shrink-0 text-primary-light" />
            <div className="flex-1">
              <p className="text-sm font-bold text-text">{announcement.title}</p>
              <p className="text-xs text-text-muted">{announcement.body}</p>
            </div>
            <button
              onClick={dismissAnn}
              aria-label={t("dashboard.announcement.dismissAria")}
              className="shrink-0 rounded p-1 text-text-muted hover:text-text"
            >
              <X size={14} />
            </button>
          </div>
          {announcement.url && (
            <Link
              to={announcement.url}
              className="mt-2 inline-block text-xs font-bold text-primary-light underline"
            >
              {t("dashboard.announcement.more")}
            </Link>
          )}
        </div>
      )}

      {/* Offline sync banners */}
      {pendingTrips.length > 0 && (
        <div className="mx-6 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 px-4 py-3">
          <CloudOff size={18} className="shrink-0 text-primary-light" />
          <span className="flex-1 text-xs font-medium text-text">
            {t(
              pendingTrips.length > 1 ? "dashboard.sync.pendingMany" : "dashboard.sync.pendingOne",
              { count: pendingTrips.length },
            )}
          </span>
        </div>
      )}
      {showRejectedSync && (
        <div className="mx-6 flex items-center gap-3 rounded-xl border border-warning/20 bg-warning/10 px-4 py-3">
          <AlertTriangle size={18} className="shrink-0 text-warning" />
          <span className="flex-1 text-xs font-medium text-text">
            {t(
              rejectedTrips.length > 1
                ? "dashboard.sync.rejectedMany"
                : "dashboard.sync.rejectedOne",
              { count: rejectedTrips.length },
            )}
          </span>
          <button
            onClick={dismissRejectedSync}
            aria-label={t("dashboard.sync.dismissRejectedAria")}
            className="shrink-0 rounded p-2 text-text-muted hover:text-text"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {isNewUser ? (
        /* ---- Empty state: first-time user ---- */
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
          <img src={appLogo} alt="ecoRide" className="h-20 w-20 rounded-2xl" />
          <div className="flex flex-col items-center gap-2 text-center">
            <h2 className="text-2xl font-bold">
              {t("dashboard.welcome.titleLead")} <span className="text-text">eco</span>
              <span className="text-primary-light">Ride</span> !
            </h2>
            <p className="max-w-xs text-sm text-text-muted">{t("dashboard.welcome.body")}</p>
          </div>
          <Link
            to="/trip"
            className="mt-2 flex items-center gap-3 rounded-xl bg-primary px-8 py-4 text-sm font-bold text-bg transition-colors hover:bg-primary-light active:scale-95"
          >
            <Bike size={20} />
            {t("dashboard.cta.start")}
          </Link>
        </div>
      ) : (
        /* ---- Main dashboard ---- */
        /* Landscape: ride column on the left, progression on the right (critique F28). */
        <div className="flex flex-col gap-6 px-6 pb-6 land:grid land:grid-cols-2 land:items-start land:gap-6">
          <div className="flex min-w-0 flex-col gap-6">
            {/* Quick Action CTA */}
            <Link
              to="/trip"
              className="group flex items-center justify-between rounded-2xl bg-primary p-6 shadow-[0_8px_32px_rgba(46,204,113,0.25)] transition-all hover:bg-primary-light active:scale-[0.98]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-bg/20">
                  <Bike size={28} className="text-bg" />
                </div>
                <div>
                  <span className="block text-lg font-black text-bg">
                    {t("dashboard.cta.start")}
                  </span>
                  <span className="block text-sm font-medium text-bg/70">
                    {t("dashboard.cta.subtitle")}
                  </span>
                </div>
              </div>
              <ChevronRight
                size={24}
                className="text-bg/60 transition-transform group-hover:translate-x-1"
              />
            </Link>

            {/* The bike at a glance, for riders who use a Super73 (critique F24). */}
            {profileData?.user.super73Enabled && <BikeStatusCard />}

            {/* Vehicle onboarding prompt */}
            {!vehiclePromptDismissed &&
              profileData?.user.consumptionL100 == null &&
              allTime.tripCount > 0 && (
                <div className="flex items-center gap-3 rounded-xl border border-warning/20 bg-warning/10 px-4 py-3">
                  <Car size={18} className="shrink-0 text-warning" />
                  <Link to="/profile" className="flex-1 text-xs font-medium text-text">
                    {t("dashboard.vehiclePrompt.body")}
                  </Link>
                  <button
                    onClick={() => setVehiclePromptDismissed(true)}
                    aria-label={t("dashboard.vehiclePrompt.dismissAria")}
                    className="shrink-0 rounded p-2 text-text-muted hover:text-text"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

            {/* Notification prompt */}
            {!notifPromptDismissed && push.status === "unsubscribed" && allTime.tripCount > 0 && (
              <div
                data-testid="notification-prompt"
                className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 px-4 py-3"
              >
                <Bell size={18} className="shrink-0 text-primary-light" />
                <span className="flex-1 text-xs font-medium text-text">
                  {t("dashboard.notifPrompt.body")}
                </span>
                <button
                  onClick={() => push.toggle()}
                  disabled={push.busy}
                  className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-bg"
                >
                  {t("dashboard.notifPrompt.enable")}
                </button>
                <button
                  onClick={() => {
                    localStorage.setItem("ecoride:notification-prompt-dismissed", "true");
                    setNotifPromptDismissed(true);
                  }}
                  aria-label={t("dashboard.notifPrompt.dismissAria")}
                  className="shrink-0 rounded p-1 text-text-muted hover:text-text"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Today's Summary — the same StatTile as Stats (critique F26). */}
            <section aria-labelledby="dashboard-today-title" className="space-y-3">
              <h2
                id="dashboard-today-title"
                className="text-xs font-bold uppercase tracking-widest text-text-muted"
              >
                {t("dashboard.today.title")}
              </h2>
              {today.tripCount > 0 ? (
                <div className="grid grid-cols-2 gap-3" data-testid="dashboard-today">
                  <StatTile
                    size="compact"
                    label={t("dashboard.today.trips")}
                    value={fmt(today.tripCount, 0)}
                    icon={
                      <MapPin
                        size={14}
                        className="shrink-0 text-primary-light"
                        aria-hidden="true"
                      />
                    }
                  />
                  <StatTile
                    size="compact"
                    label={t("dashboard.today.distance")}
                    value={fmt(today.totalDistanceKm, 1)}
                    unit={t("dashboard.today.kmUnit")}
                    icon={
                      <Bike size={14} className="shrink-0 text-primary-light" aria-hidden="true" />
                    }
                  />
                  <StatTile
                    size="compact"
                    label={t("dashboard.today.co2")}
                    value={fmt(today.totalCo2SavedKg, 1)}
                    unit="kg"
                    icon={
                      <Leaf size={14} className="shrink-0 text-primary-light" aria-hidden="true" />
                    }
                  />
                  <StatTile
                    size="compact"
                    label={t("dashboard.today.money")}
                    value={fmtMoney(today.totalMoneySavedEur)}
                    icon={
                      <Euro size={14} className="shrink-0 text-primary-light" aria-hidden="true" />
                    }
                  />
                </div>
              ) : (
                <p className="rounded-xl bg-surface-low p-5 text-center text-sm text-text-muted">
                  {t("dashboard.today.empty")}
                </p>
              )}
            </section>
          </div>

          {/* One « Progression » area for the challenge, the streak, the milestones
              and the badges, each with its own name (critique F45). */}
          <section aria-labelledby="dashboard-progress-title" className="flex flex-col gap-4">
            <h2
              id="dashboard-progress-title"
              className="text-lg font-bold tracking-tight text-text"
            >
              {t("dashboard.progress.title")}
            </h2>

            {today.challenges && (
              <ChallengeCard period="week" progress={today.challenges.week} compact />
            )}

            <section
              aria-labelledby="dashboard-streak-title"
              className="flex items-center gap-3 rounded-xl bg-surface-low px-4 py-3"
              data-testid="dashboard-streak"
            >
              <span className="text-xl" aria-hidden="true">
                {allTime.currentStreak > 0 ? "\uD83D\uDD25" : "\uD83D\uDEF4"}
              </span>
              <div className="min-w-0 flex-1">
                <h3
                  id="dashboard-streak-title"
                  className="text-xs font-bold uppercase tracking-[0.15em] text-on-surface-variant"
                >
                  {t("dashboard.streak.title")}
                </h3>
                <p className="text-sm font-bold text-text">
                  {allTime.currentStreak > 0
                    ? t(
                        allTime.currentStreak > 1
                          ? "dashboard.streak.activeMany"
                          : "dashboard.streak.activeOne",
                        { count: allTime.currentStreak },
                      )
                    : t("dashboard.streak.start")}
                </p>
              </div>
              {allTime.longestStreak > allTime.currentStreak && (
                <span className="shrink-0 text-xs font-medium text-text-muted">
                  {t(
                    allTime.longestStreak > 1
                      ? "dashboard.streak.recordMany"
                      : "dashboard.streak.recordOne",
                    { count: allTime.longestStreak },
                  )}
                </span>
              )}
            </section>

            {/* Milestones: the bar is current ÷ target, the same ratio as its label (critique F1). */}
            <section
              aria-labelledby="dashboard-milestones-title"
              className="space-y-3 rounded-xl bg-surface-low p-4"
            >
              <h3
                id="dashboard-milestones-title"
                className="text-xs font-bold uppercase tracking-[0.15em] text-on-surface-variant"
              >
                {t("dashboard.milestones.title")}
              </h3>
              <div className="space-y-4" data-testid="milestones">
                {milestones.map((m) => (
                  <div key={m.key}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        {m.icon}
                        <span className="truncate text-sm font-bold text-text">
                          {t(m.labelKey)}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-primary-light">
                        {m.valueLabel}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={t(m.labelKey)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(m.progress * 100)}
                      aria-valuetext={m.valueLabel}
                      className="h-2 overflow-hidden rounded-full bg-surface-highest"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${Math.max(m.progress * 100, 2)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <NextBadgesStrip achievements={achievements ?? []} stats={allTime} />
          </section>
        </div>
      )}
    </>
  );
}
