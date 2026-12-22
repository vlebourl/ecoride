import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Link } from "react-router";
import { AlertTriangle, BluetoothOff, LocateFixed } from "lucide-react";
import type { MapRef } from "react-map-gl/maplibre";
import { useCreateTrip, useProfile, useTripPresets } from "@/hooks/queries";
import { CO2_KG_PER_LITER } from "@ecoride/shared/types";
import {
  clearTrackingBackup,
  getTrackingSession,
  limitGpsPoints,
  useAppGpsTracking,
} from "@/hooks/useGpsTracking";
import type { TrackingSession } from "@/hooks/useGpsTracking";
import { queueTrip } from "@/lib/offline-queue";
import { ApiError } from "@/lib/api";
import { clearStoppedSession, setStoppedSession } from "@/lib/stopped-session";
import { isWebGLSupported } from "@/lib/webgl";
import { formatTime } from "@/lib/format-utils";
import { buildTraceGeoJSON } from "@/lib/speedGeoJSON";
import { GpsStatusBadge } from "@/components/trip/GpsStatusBadge";
import { TripRecoveryBanner } from "@/components/trip/TripRecoveryBanner";
import { TrackingDashboard } from "@/components/trip/TrackingDashboard";
import { LandscapeCockpit } from "@/components/trip/LandscapeCockpit";
import { assistLimitKmh } from "@/lib/cockpit-gauge";
import { recordRideSpeed } from "@/lib/ride-max-speed";
import { useLandscapePhone } from "@/hooks/useLandscapePhone";
import { StoppedSummary } from "@/components/trip/StoppedSummary";
import { ManualEntryForm } from "@/components/trip/ManualEntryForm";
import { InterruptMenu } from "@/components/trip/InterruptMenu";
import { TrackingControls } from "@/components/trip/TrackingControls";
import { TripIdleActions } from "@/components/trip/TripIdleActions";
import { TripMapCanvas } from "@/components/trip/TripMapCanvas";
import { TripOutcomeCard, type TripOutcome } from "@/components/trip/TripOutcomeCard";
import { BikeStatusCard } from "@/components/BikeStatusCard";
import { useElementHeight } from "@/hooks/useElementHeight";
import { useSessionRecovery } from "@/hooks/useSessionRecovery";
import { useManualTrip } from "@/hooks/useManualTrip";
import { useMapCamera } from "@/hooks/useMapCamera";
import { useMapOrientation } from "@/hooks/useMapOrientation";
import { MapOrientationButton } from "@/components/trip/MapOrientationButton";
import { PageHeader } from "@/components/layout/PageHeader";
import { useT } from "@/i18n/provider";
import { useNavigation } from "@/hooks/useNavigation";
import { DestinationSearch } from "@/components/trip/DestinationSearch";
import { NavigationBanner } from "@/components/trip/NavigationBanner";
import { RangeAlert } from "@/components/trip/RangeAlert";
import { useSuper73 } from "@/hooks/useSuper73";
import { modeIndex } from "@/lib/super73-ble";
import { correctedTripDistance } from "@/lib/trip-odometer";
import { BatteryIndicator } from "@/components/trip/BatteryIndicator";
import { useLearnedRange } from "@/hooks/useBatteryUsage";
import { isRangeShort, learnedRemainingKm } from "@/lib/battery-usage";
import { HeadlightIndicator } from "@/components/trip/HeadlightIndicator";
import { MODE_FILL_CLASS, MODE_LABELS } from "@/lib/super73-labels";
import { useRideBikeReading } from "@/hooks/useRideBikeReading";
import { useAutoTripHandlers } from "@/hooks/useAutoTrip";
import { endSessionAtLastMovement, isAutoTripWorthSaving, type AutoTripEnd } from "@/lib/auto-trip";
import { canSaveTrip } from "@/lib/trip-thresholds";
import { tripLayout } from "@/lib/trip-layout";

type TripState = "idle" | "tracking" | "stopped" | "manual";

const DEFAULT_CENTER: [number, number] = [48.8566, 2.3522]; // Paris
const MAP_STYLE = "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json";
// The rider sits low in the tracking map so more of the road ahead shows. As a
// share of the map's height, not a fixed 200 px: the map is much shorter with
// the bike dashboard or a sideways phone (critique F27).
const TRACKING_CAMERA_TOP_SHARE = 0.45;
const TRACKING_CAMERA_FALLBACK_TOP = 200;

function extractApiErrorMessage(error: ApiError): string | null {
  const body = error.body.trim();
  if (!body) return null;

  try {
    const parsed = JSON.parse(body) as {
      error?: { message?: unknown };
      message?: unknown;
    };
    const message = parsed.error?.message ?? parsed.message;
    return typeof message === "string" && message.trim() ? message : null;
  } catch {
    return body.startsWith("{") ? null : body;
  }
}

// Swipe is ignored under data-no-swipe; data-ride-lock stops it app-wide.
const RIDE_LOCK_ATTRS = { "data-no-swipe": "", "data-ride-lock": "" };

export function TripPage() {
  const t = useT();
  const [saveError, setSaveError] = useState("");
  const [initialPos, setInitialPos] = useState<[number, number]>(DEFAULT_CENTER);
  const [gpsStatus, setGpsStatus] = useState<"waiting" | "active" | "denied" | "unavailable">(() =>
    typeof navigator === "undefined" || !navigator.geolocation ? "unavailable" : "waiting",
  );
  const [idleAccuracy, setIdleAccuracy] = useState<number | null>(null);
  const [interruptMenuOpen, setInterruptMenuOpen] = useState(false);
  const [outcome, setOutcome] = useState<TripOutcome | null>(null);
  const shortSessionRef = useRef<TrackingSession | null>(null);
  const [trackingMapBox, setTrackingMapBox] = useState<HTMLDivElement | null>(null);
  const trackingMapHeight = useElementHeight(trackingMapBox);
  const cameraPaddingTop =
    trackingMapHeight != null
      ? Math.round(trackingMapHeight * TRACKING_CAMERA_TOP_SHARE)
      : TRACKING_CAMERA_FALLBACK_TOP;
  const trackingCameraPadding = useMemo(
    () => ({ top: cameraPaddingTop, bottom: 0, left: 0, right: 0 }),
    [cameraPaddingTop],
  );
  const trackingMapRef = useRef<MapRef>(null);
  const idleMapRef = useRef<MapRef>(null);
  const createTrip = useCreateTrip();
  const { data: profileData } = useProfile();
  const { data: tripPresetsData } = useTripPresets();
  const gps = useAppGpsTracking();
  const ble = useSuper73();
  // Past trips rescale the bike's range estimate; null until enough of them.
  const learnedRangeKm = learnedRemainingKm(ble.rangeKm, useLearnedRange());
  const rangeKmForAlert = learnedRangeKm ?? ble.rangeKm;
  const currentGpsPoint = gps.state.gpsPoints.at(-1) ?? null;
  const navigation = useNavigation({
    currentPoint: currentGpsPoint,
    lastAccuracy: gps.state.lastAccuracy,
  });
  const [showDestinationSearch, setShowDestinationSearch] = useState(false);
  const [isTrackingMapFollowing, setIsTrackingMapFollowing] = useState(true);
  const { orientation, toggle: toggleOrientation } = useMapOrientation();
  const isPov = orientation === "pov";

  const tripPresets = tripPresetsData ?? [];
  const effectiveSpeedKmh = ble.bikeSpeedKmh ?? gps.state.speedKmh;
  const s73Connected = ble.status === "connected";
  const landscapePhone = useLandscapePhone();
  const maxSpeedKmh = recordRideSpeed(getTrackingSession(), effectiveSpeedKmh, gps.state);
  const assistLevel = s73Connected ? (ble.bikeState?.assist ?? null) : null;
  const classeLevel = s73Connected && ble.bikeState ? modeIndex(ble.bikeState.mode) + 1 : null;

  // --- Custom hooks ---
  const recovery = useSessionRecovery({ gps });
  const [uiState, setUiState] = useState<TripState>(() => recovery.initialUiState ?? "idle");
  const manual = useManualTrip(tripPresets);
  const bikeMode = s73Connected ? ble.bikeState?.mode : undefined;
  const modeLook = bikeMode
    ? { label: MODE_LABELS[bikeMode], fill: MODE_FILL_CLASS[bikeMode] }
    : null;
  const rideBike = useRideBikeReading({
    tracking: uiState === "tracking",
    connected: s73Connected,
    batteryPercent: ble.batteryPercent,
    rangeKm: learnedRangeKm ?? ble.rangeKm,
    rangeLearned: learnedRangeKm !== null,
  });
  // Bike in play on this trip (live or just lost): say where the speed comes from,
  // since losing the link silently swaps bike speed for GPS speed.
  const speedSource =
    uiState === "tracking" && (s73Connected || rideBike.lost)
      ? ble.bikeSpeedKmh != null
        ? "bike"
        : "gps"
      : null;

  // Fix 1.7: Navigation guard — beforeunload for browser close/refresh
  useEffect(() => {
    if (uiState !== "tracking" && uiState !== "stopped") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [uiState]);

  // Get user's real position on page load + keep watching for idle GPS status
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setInitialPos([pos.coords.latitude, pos.coords.longitude]);
        setIdleAccuracy(pos.coords.accuracy);
        setGpsStatus("active");
      },
      (err) => {
        if (err.code === 1) setGpsStatus("denied");
        else setGpsStatus("unavailable");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // --- Performance: memoize derived data ---
  const positions = useMemo<[number, number][]>(
    () => gps.state.gpsPoints.map((p) => [p.lat, p.lng]),
    [gps.state.gpsPoints],
  );
  const lastPos = positions.length > 0 ? positions[positions.length - 1] : undefined;
  const currentPos = useMemo<[number, number]>(() => lastPos ?? initialPos, [lastPos, initialPos]);

  // --- Map cameras (extracted hook) ---
  const trackingCamera = useMapCamera(trackingMapRef, currentPos, {
    bearing: isPov ? gps.state.heading : 0,
    pitch: isPov ? 45 : 0,
    padding: trackingCameraPadding,
    enabled: uiState === "tracking" && isTrackingMapFollowing,
  });
  const idleCamera = useMapCamera(idleMapRef, currentPos, {
    enabled: uiState !== "tracking",
  });

  const traceGeoJSON = useMemo(() => buildTraceGeoJSON(gps.state.gpsPoints), [gps.state.gpsPoints]);

  // Full route for idle map (user hasn't started yet)
  const fullRouteGeoJSON = useMemo(() => {
    if (!navigation.route) return null;
    return {
      type: "Feature" as const,
      geometry: { type: "LineString" as const, coordinates: navigation.route.coordinates },
      properties: {},
    };
  }, [navigation.route]);

  // Remaining route for tracking map (shrinks as steps advance)
  const remainingRouteGeoJSON = useMemo(() => {
    if (navigation.remainingCoordinates.length < 2) return null;
    return {
      type: "Feature" as const,
      geometry: { type: "LineString" as const, coordinates: navigation.remainingCoordinates },
      properties: {},
    };
  }, [navigation.remainingCoordinates]);
  const hasSpeedData = traceGeoJSON.type === "FeatureCollection";

  const webGLSupported = useMemo(() => isWebGLSupported(), []);
  const [webglLost, setWebglLost] = useState(false);
  const mapStyleReadyRef = useRef(false);
  const [mapLoadError, setMapLoadError] = useState(false);

  const stoppedSession = recovery.sessionRef.current;
  const distance =
    uiState === "stopped" && stoppedSession ? stoppedSession.distanceKm : gps.state.distanceKm;
  const elapsed =
    uiState === "stopped" && stoppedSession ? stoppedSession.durationSec : gps.state.durationSec;

  const consumptionL100 = profileData?.user?.consumptionL100 ?? 7;
  const co2Saved = distance * (consumptionL100 / 100) * CO2_KG_PER_LITER;

  // --- Helper to reset map-related state ---
  const resetMapState = useCallback(() => {
    mapStyleReadyRef.current = false;
    setWebglLost(false);
    setMapLoadError(false);
  }, []);

  const handleTrackingMapLoad = useCallback(
    (event: { target: { on: (name: string, listener: () => void) => void } }) => {
      mapStyleReadyRef.current = true;
      setMapLoadError(false);
      trackingCamera.setMapLoadSeq((seq) => seq + 1);
      setWebglLost(false);
      const map = event.target;
      map.on("webglcontextlost", () => setWebglLost(true));
      map.on("webglcontextrestored", () => setWebglLost(false));
    },
    [trackingCamera],
  );

  const handleIdleMapLoad = useCallback(
    (event: { target: { on: (name: string, listener: () => void) => void } }) => {
      mapStyleReadyRef.current = true;
      setMapLoadError(false);
      idleCamera.setMapLoadSeq((seq) => seq + 1);
      setWebglLost(false);
      const map = event.target;
      map.on("webglcontextlost", () => setWebglLost(true));
      map.on("webglcontextrestored", () => setWebglLost(false));
    },
    [idleCamera],
  );

  const handleMapLoadError = useCallback(() => {
    if (!mapStyleReadyRef.current) setMapLoadError(true);
  }, []);

  // --- Performance: memoize key handlers ---
  const handleSaveTrip = useCallback(
    (
      km: number,
      durationSec: number,
      session?: TrackingSession | null,
      manualStartedAtIso?: string | null,
    ) => {
      setSaveError("");
      let startedAt: string;
      let endedAt: string;
      if (session) {
        endedAt = session.endedAt;
        startedAt = session.startedAt;
      } else if (manualStartedAtIso) {
        startedAt = manualStartedAtIso;
        endedAt = new Date(new Date(startedAt).getTime() + durationSec * 1000).toISOString();
      } else {
        endedAt = new Date().toISOString();
        startedAt = new Date(new Date(endedAt).getTime() - durationSec * 1000).toISOString();
      }
      const tripData = {
        distanceKm: Math.round(km * 100) / 100,
        durationSec,
        startedAt,
        endedAt,
        gpsPoints: session?.gpsPoints?.length ? limitGpsPoints(session.gpsPoints) : null,
        idempotencyKey: session?.idempotencyKey ?? crypto.randomUUID(),
      };
      if (session && !session.idempotencyKey) {
        session.idempotencyKey = tripData.idempotencyKey;
        recovery.setSession(session);
        recovery.setSessionPersistFailed(!setStoppedSession(session));
      }
      createTrip.mutate(tripData, {
        onSuccess: (result) => {
          setSaveError("");
          setOutcome({ kind: "saved", trip: result.trip, newBadges: result.newBadges });
          clearStoppedSession();
          recovery.setPendingBackup(null);
          setUiState("idle");
          manual.resetManualForm();
          recovery.clearSession();
          gps.reset();
        },
        onError: (error) => {
          if (error instanceof ApiError && error.status < 500) {
            setSaveError(extractApiErrorMessage(error) ?? t("trip.errors.saveRejected"));
            return;
          }

          try {
            queueTrip(tripData);
            setSaveError(t("trip.offline.savedLocally"));
            recovery.setPendingBackup(null);
            setUiState("idle");
            clearStoppedSession();
            manual.resetManualForm();
            recovery.clearSession();
            gps.reset();
          } catch {
            setSaveError(t("trip.errors.queueFailed"));
          }
        },
      });
    },
    [createTrip, gps, recovery, manual, t],
  );

  const startTracking = useCallback(() => {
    setSaveError("");
    resetMapState();
    setIsTrackingMapFollowing(true);
    recovery.setSessionPersistFailed(false);
    setInterruptMenuOpen(false);
    setOutcome(null);
    recovery.setPendingBackup(null);
    recovery.clearSession();
    gps.start();
    setUiState("tracking");
  }, [gps, recovery, resetMapState]);

  const handleInterrupt = useCallback(() => {
    if (!gps.state.isPaused) gps.pause();
    setInterruptMenuOpen(true);
  }, [gps]);

  const handleResumeFromInterrupt = useCallback(() => {
    gps.resume();
    setInterruptMenuOpen(false);
  }, [gps]);

  const finishTrip = useCallback(
    (stopped: TrackingSession) => {
      // Fixed here, once: the stopped session is what every retry and the offline
      // queue resend, so the distance cannot change between two attempts.
      const session = {
        ...stopped,
        distanceKm: correctedTripDistance(stopped.startedAt, stopped.distanceKm),
        idempotencyKey: crypto.randomUUID(),
      };
      recovery.setSession(session);
      const persisted = setStoppedSession(session);
      recovery.setSessionPersistFailed(!persisted);
      if (persisted) clearTrackingBackup();
      resetMapState();
      setIsTrackingMapFollowing(true);
      setInterruptMenuOpen(false);
      if (persisted) recovery.setPendingBackup(null);
      setUiState("stopped");
      navigation.clearRoute();
      handleSaveTrip(session.distanceKm, session.durationSec, session);
    },
    [recovery, resetMapState, handleSaveTrip, navigation],
  );

  const handleStopFromInterrupt = useCallback(() => finishTrip(gps.stop()), [finishTrip, gps]);

  const discardTrip = useCallback(() => {
    recovery.setPendingBackup(null);
    clearStoppedSession();
    setInterruptMenuOpen(false);
    setIsTrackingMapFollowing(true);
    setUiState("idle");
    recovery.clearSession();
    gps.reset();
    navigation.clearRoute();
  }, [gps, recovery, navigation]);

  // Auto start/stop from the bike's Bluetooth link (see lib/auto-trip.ts).
  const handleAutoStart = useCallback(() => {
    if (uiState === "idle" && !createTrip.isPending) startTracking();
  }, [uiState, createTrip.isPending, startTracking]);

  const handleAutoStop = useCallback(
    (end: AutoTripEnd) => {
      if (uiState !== "tracking") return;
      const session = endSessionAtLastMovement(gps.stop(), end);
      if (isAutoTripWorthSaving(session, end)) {
        finishTrip(session);
        return;
      }
      discardTrip();
      // Say so instead of dropping the trip silently (critique F12).
      shortSessionRef.current = session;
      setOutcome({
        kind: "tooShort",
        distanceKm: session.distanceKm,
        canSaveAnyway: canSaveTrip(session.distanceKm),
      });
    },
    [uiState, gps, finishTrip, discardTrip],
  );
  useAutoTripHandlers(handleAutoStart, handleAutoStop);

  const dismissOutcome = useCallback(() => setOutcome(null), []);
  const saveShortTripAnyway = useCallback(() => {
    const session = shortSessionRef.current;
    shortSessionRef.current = null;
    setOutcome(null);
    if (session) finishTrip(session);
  }, [finishTrip]);

  const handleRestore = useCallback(() => {
    recovery.handleRestore(() => {
      resetMapState();
      setIsTrackingMapFollowing(true);
      setInterruptMenuOpen(false);
    });
    setUiState("tracking");
  }, [recovery, resetMapState]);

  const handleTrackingMapInteraction = useCallback(
    (evt?: { originalEvent?: unknown }) => {
      if (uiState !== "tracking") return;
      if (!evt?.originalEvent) return;
      setIsTrackingMapFollowing(false);
    },
    [uiState],
  );

  const handleTrackingMapRecenter = useCallback(() => {
    setIsTrackingMapFollowing(true);
  }, []);

  const layout = tripLayout(
    uiState,
    gps.state.isTracking,
    profileData?.user?.super73Enabled,
    s73Connected,
    landscapePhone,
  );

  return (
    <div
      // A ride in progress (running or paused): a sideways swipe must not leave
      // the trip screen; useSwipeNavigation ignores touches under data-no-swipe
      // (critique F38).
      {...(layout.lockSwipe && RIDE_LOCK_ATTRS)}
      className="relative flex h-[calc(100dvh_-_4rem_-_env(safe-area-inset-top,0px)_-_env(safe-area-inset-bottom,0px))] flex-col overflow-hidden land:h-[calc(100dvh_-_env(safe-area-inset-top,0px)_-_env(safe-area-inset-bottom,0px))]"
      data-testid="trip-page-root"
    >
      {/* Sideways with the cockpit: its clock and GPS figure replace the header. */}
      <div className={`contents${layout.cockpitHideClass}`}>
        <PageHeader
          title={t("trip.header.title")}
          titleHidden
          center={
            s73Connected && uiState !== "tracking" ? (
              <div className="flex items-center gap-2">
                {/* While riding, battery and range live in the dashboard's big tile.
                  The lights moved out of the header: before a ride they sit with
                  the actions, labelled (F39); while riding, big buttons by the map. */}
                <Link
                  to="/vehicle"
                  aria-label={t("bikeCard.openVehicleAria")}
                  data-testid="header-battery-link"
                  className={layout.headerBatteryClass}
                >
                  <BatteryIndicator
                    percent={ble.batteryPercent}
                    rangeKm={learnedRangeKm ?? ble.rangeKm}
                    learned={learnedRangeKm !== null}
                  />
                </Link>
              </div>
            ) : undefined
          }
          right={
            <GpsStatusBadge
              uiState={uiState}
              gpsAccuracy={gps.state.lastAccuracy}
              idleAccuracy={idleAccuracy}
              isTracking={gps.state.isTracking}
              gpsStatus={gpsStatus}
            />
          }
        />
      </div>

      {/* Fix 1.3: Recovery banner for interrupted trip */}
      {recovery.pendingBackup && uiState === "idle" && (
        <TripRecoveryBanner
          backup={recovery.pendingBackup}
          formatTime={formatTime}
          onRestore={handleRestore}
          onDismiss={recovery.handleDismissBackup}
        />
      )}

      {/* GPS Error banner */}
      {gps.state.error && (
        <div className="z-50 flex items-center gap-3 bg-danger/20 px-6 py-3">
          <AlertTriangle size={16} className="shrink-0 text-danger" />
          <span className="text-sm font-medium text-danger">{gps.state.error}</span>
        </div>
      )}

      {rideBike.lost && (
        <div
          role="alert"
          data-testid="bike-lost-banner"
          className="z-40 flex items-center gap-3 bg-warning/20 px-6 py-3"
        >
          <BluetoothOff size={18} className="shrink-0 text-warning" aria-hidden />
          <span className="text-sm font-bold text-warning">
            {ble.status === "connecting" ? t("trip.bike.lostReconnecting") : t("trip.bike.lost")}
          </span>
        </div>
      )}

      {uiState === "idle" && saveError && (
        <div role="status" className="bg-primary/10 px-6 py-3 text-sm text-primary-light">
          {saveError}
        </div>
      )}

      {/* Portrait: one column — dashboard, map, then actions. The two panel
          wrappers are `display: contents` there, so their children stay direct
          flex items of this column.
          Sideways phone (`land:`): the map fills the left column at full height
          and both panels stack in a right column, dashboard on top and actions
          at the bottom, so a handlebar-mounted phone keeps a usable map. */}
      <div className={layout.gridClass}>
        <div className={layout.topPanelClass} data-testid="trip-panel-top">
          {/* Sideways phone before a ride: the bike's state fills the empty
              space above the actions (critique F19). */}
          {layout.bikeCardShown && <BikeStatusCard className="mx-6 mt-3 hidden land:block" />}

          {/* === TRACKING MODE: dashboard first, map below === */}
          {uiState === "tracking" && (
            <>
              <TrackingDashboard
                isPaused={gps.state.isPaused}
                speedKmh={effectiveSpeedKmh}
                distance={distance}
                co2Saved={co2Saved}
                elapsed={elapsed}
                formatTime={formatTime}
                assistLevel={assistLevel}
                classeLevel={classeLevel}
                modeLabel={modeLook?.label}
                modeFillClass={modeLook?.fill}
                bike={rideBike.reading}
                speedSource={speedSource}
              />

              {navigation.destination && (
                <NavigationBanner
                  nextInstruction={navigation.nextInstruction}
                  distanceToNextStep={navigation.distanceToNextStep}
                  isRecalculating={navigation.isLoading}
                  isArrived={navigation.isArrived}
                  maneuverType={navigation.currentStepType}
                />
              )}

              {s73Connected &&
                rangeKmForAlert !== null &&
                isRangeShort(rangeKmForAlert, navigation.totalRemaining) && (
                  <RangeAlert
                    rangeKm={rangeKmForAlert}
                    remainingKm={(navigation.totalRemaining ?? 0) / 1000}
                    canSwitchToEco={
                      ble.bikeState?.mode !== "eco" || ble.tripModeSelection !== "eco"
                    }
                    onSwitchToEco={() => void ble.selectEco()}
                  />
                )}
            </>
          )}
        </div>

        {/* Ride with the bike connected: headlight and flash as big buttons, sized
            for winter gloves. Portrait: a row between the dashboard and the map
            (the map gives up the height). Sideways: a tall column between map
            and dashboard. */}
        {uiState === "tracking" && s73Connected && (
          <div
            className={`flex h-24 shrink-0 gap-3 px-6 pb-3 land:col-start-2 land:row-span-2 land:row-start-1 land:h-auto land:w-24 land:flex-col land:px-0 land:pt-3 land:pb-3 land:pl-3${layout.cockpitHideClass}`}
            data-testid="ride-light-column"
          >
            <HeadlightIndicator variant="tall" />
          </div>
        )}

        {uiState === "tracking" && (
          <div
            ref={setTrackingMapBox}
            className={layout.trackingMapClass}
            data-testid="tracking-map"
            data-heading={gps.state.heading ?? 0}
            data-map-orientation={orientation}
            data-camera-padding-top={trackingCameraPadding.top}
            data-camera-padding-bottom={trackingCameraPadding.bottom}
          >
            <TripMapCanvas
              mapRef={trackingMapRef}
              initialViewState={{
                longitude: currentPos[1],
                latitude: currentPos[0],
                zoom: 15,
                bearing: isPov ? (gps.state.heading ?? 0) : 0,
                pitch: isPov && gps.state.heading != null ? 45 : 0,
              }}
              mapStyle={MAP_STYLE}
              webGLSupported={webGLSupported}
              webglLost={webglLost}
              mapLoadError={mapLoadError}
              currentPos={currentPos}
              currentHeading={gps.state.heading ?? null}
              showHeadingMarker={gps.state.heading != null}
              rotateHeadingMarker={!isPov}
              routeGeoJSON={remainingRouteGeoJSON}
              routeSourceId="nav-route-tracking"
              routeLayerId="nav-route-tracking-line"
              traceGeoJSON={traceGeoJSON}
              hasSpeedData={hasSpeedData}
              showTrace={positions.length > 1}
              traceSourceId="trace-tracking"
              destination={navigation.destination}
              onLoad={handleTrackingMapLoad}
              onError={handleMapLoadError}
              onMoveStart={handleTrackingMapInteraction}
            />
            <div className="pointer-events-none absolute right-3 top-3 z-10 flex flex-col gap-3">
              {!isTrackingMapFollowing && (
                <button
                  type="button"
                  onClick={handleTrackingMapRecenter}
                  aria-label={t("trip.map.recenter")}
                  className="pointer-events-auto flex h-12 min-w-12 items-center justify-center gap-2 self-end rounded-full border border-surface-highest bg-surface-container/90 px-4 text-sm font-bold text-text backdrop-blur active:scale-95"
                >
                  <LocateFixed size={18} className="shrink-0 text-primary" />
                  <span>{t("trip.map.recenter")}</span>
                </button>
              )}
              <div className="pointer-events-auto self-end">
                <MapOrientationButton orientation={orientation} onToggle={toggleOrientation} />
              </div>
            </div>
          </div>
        )}

        {layout.cockpit && (
          <LandscapeCockpit
            className={layout.cockpitClass}
            isPaused={gps.state.isPaused}
            speedKmh={effectiveSpeedKmh}
            speedSource={speedSource}
            distance={distance}
            elapsed={elapsed}
            co2Saved={co2Saved}
            formatTime={formatTime}
            assistLevel={assistLevel}
            classeLevel={classeLevel}
            modeLabel={modeLook?.label ?? null}
            modeFillClass={modeLook?.fill ?? null}
            limitKmh={assistLimitKmh(ble.bikeState?.region)}
            bike={rideBike.reading}
            odometerKm={ble.odometerKm}
            gpsAccuracy={gps.state.lastAccuracy}
            bikeConnected={s73Connected}
            maxSpeedKmh={maxSpeedKmh}
            onInterrupt={handleInterrupt}
          />
        )}

        {/* === IDLE / STOPPED / MANUAL: full map === */}
        {uiState !== "tracking" && (
          <div className={layout.idleMapClass} data-testid="idle-map">
            <TripMapCanvas
              mapRef={idleMapRef}
              initialViewState={{
                longitude: currentPos[1],
                latitude: currentPos[0],
                zoom: 15,
                bearing: 0,
                pitch: 0,
              }}
              mapStyle={MAP_STYLE}
              webGLSupported={webGLSupported}
              webglLost={webglLost}
              mapLoadError={mapLoadError}
              currentPos={currentPos}
              currentHeading={null}
              showHeadingMarker={false}
              rotateHeadingMarker={false}
              routeGeoJSON={fullRouteGeoJSON}
              routeSourceId="nav-route-idle"
              routeLayerId="nav-route-idle-line"
              traceGeoJSON={traceGeoJSON}
              hasSpeedData={hasSpeedData}
              showTrace={positions.length > 1}
              traceSourceId="trace-idle"
              destination={navigation.destination}
              onLoad={handleIdleMapLoad}
              onError={handleMapLoadError}
            />
          </div>
        )}

        <div className={layout.bottomPanelClass} data-testid="trip-panel-bottom">
          {/* Stopped summary */}
          {uiState === "stopped" && (
            <StoppedSummary
              distance={distance}
              co2Saved={co2Saved}
              elapsed={elapsed}
              formatTime={formatTime}
              onAbandon={() => {
                recovery.setPendingBackup(null);
                clearStoppedSession();
                setUiState("idle");
                recovery.clearSession();
                gps.reset();
              }}
              onSave={() => handleSaveTrip(distance, elapsed, recovery.sessionRef.current)}
              isSaving={createTrip.isPending}
              sessionPersistFailed={recovery.sessionPersistFailed}
              saveError={saveError}
            />
          )}

          {/* Manual entry */}
          {uiState === "manual" && (
            <ManualEntryForm
              manualKm={manual.manualKm}
              setManualKm={manual.setManualKm}
              manualMinutes={manual.manualMinutes}
              setManualMinutes={manual.setManualMinutes}
              manualPresetId={manual.manualPresetId}
              setManualPresetId={manual.setManualPresetId}
              manualStartedAt={manual.manualStartedAt}
              setManualStartedAt={manual.setManualStartedAt}
              onPresetChange={manual.handleManualPresetChange}
              tripPresets={tripPresets}
              onSubmit={(km, durationSec, startedAtIso) =>
                handleSaveTrip(km, durationSec, null, startedAtIso)
              }
              onCancel={() => {
                manual.resetManualForm();
                setUiState("idle");
              }}
              isSaving={createTrip.isPending}
              saveError={saveError}
            />
          )}

          {uiState === "idle" && outcome && (
            <TripOutcomeCard
              outcome={outcome}
              onDismiss={dismissOutcome}
              onSaveAnyway={saveShortTripAnyway}
            />
          )}

          {/* Action buttons */}
          {uiState === "idle" && (
            <TripIdleActions
              isSaving={createTrip.isPending}
              destination={navigation.destination}
              destinationLoading={navigation.isLoading}
              onStart={startTracking}
              super73Enabled={profileData?.user?.super73Enabled}
              showLights={s73Connected}
              onOpenDestinationSearch={() => setShowDestinationSearch(true)}
              onClearDestination={() => navigation.clearRoute()}
              onOpenManual={() => {
                manual.resetManualForm();
                setUiState("manual");
              }}
            />
          )}

          {uiState === "tracking" && (
            <>
              <div className={`contents${layout.cockpitHideClass}`}>
                <TrackingControls
                  isPaused={gps.state.isPaused}
                  onInterrupt={handleInterrupt}
                  super73Enabled={profileData?.user?.super73Enabled}
                />
              </div>

              {interruptMenuOpen && (
                <InterruptMenu
                  onResume={handleResumeFromInterrupt}
                  onStop={handleStopFromInterrupt}
                  onAbandon={discardTrip}
                  onClose={handleResumeFromInterrupt}
                  canStop={canSaveTrip(distance)}
                  distanceKm={distance}
                />
              )}
            </>
          )}
        </div>
      </div>

      <DestinationSearch
        open={showDestinationSearch}
        onClose={() => setShowDestinationSearch(false)}
        onSelect={(dest) => {
          // Use tracking GPS point if available; fall back to idle geolocation
          const startPoint =
            currentGpsPoint ??
            (initialPos ? { lat: initialPos[0], lng: initialPos[1], ts: Date.now() } : null);
          navigation.setDestination(dest, startPoint);
          setShowDestinationSearch(false);
        }}
      />
    </div>
  );
}
