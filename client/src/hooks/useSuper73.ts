import {
  createContext,
  createElement,
  useState,
  useRef,
  useCallback,
  useEffect,
  useContext,
  type ReactNode,
} from "react";
import {
  authenticate,
  isBleSupported,
  isBleDebugEnabled,
  scanAndConnect,
  reconnectPairedDevice,
  readState,
  writeState,
  startStateNotifications,
  readRide,
  readSpeed,
  readOdometer,
  type Super73State,
  type Super73Mode,
} from "@/lib/super73-ble";
import { bleLog, describeError } from "@/lib/ble-log";
import { trackAssistChange, type AssistStep } from "@/lib/assist-sequence";
import { nextCycleSelection } from "@/lib/super73-mode-cycle";

// When the rider sets assist level to ASSIST_EPAC_TRIGGER from the bike's
// physical buttons, the app automatically resets the mode to EPAC (eco).
// This lets the rider switch back to legal-speed mode from the bike itself
// while the phone is in their pocket.
export const ASSIST_EPAC_TRIGGER = 3;

// Every connection ends with the assist at this level (#349). The bike can boot
// at 0 and still report something else, so — exactly like the light (#348) — a
// conditional write is not enough: the register value has to actually change for
// the hardware to follow. The sequence writes the floor first, then the target,
// so the move *into* the target is a real transition whatever the bike claimed.
//
// The floor's only job is to be a value other than the target, which is why it
// is 2 rather than 0. Every connection path runs this sequence, auto-reconnect
// included, so it can fire mid-ride with the phone in a pocket: a floor of 0
// would cut the assist out from under a pedalling rider for the length of a BLE
// round trip. 2 gives the same guaranteed transition without that.
//
// Neither step is ASSIST_EPAC_TRIGGER. Reaching 3 is the rider's signal to force
// the bike into EPAC, so stepping onto it would hand back a mode change nobody
// asked for. Assist is written as an absolute value, not as "one level up", so
// the intermediate levels buy nothing anyway: the steps skip the trigger rather
// than pass through it. (The light frames still carry whatever assist the bike
// reported, 3 included — they change only the light bit.)
export const CONNECT_ASSIST_TARGET = 4;
export const CONNECT_ASSIST_FLOOR = 2;

export function shouldTriggerEpac(state: Super73State): boolean {
  return state.assist === ASSIST_EPAC_TRIGGER && state.mode !== "eco";
}

export type BleStatus = "disconnected" | "connecting" | "connected" | "unsupported" | "error";

const STATE_KEY = "ecoride-super73-state";
// A bike that drops out of range (rider walks away, BLE hiccup mid-ride) comes
// back on its own: keep trying, backing off from RECONNECT_DELAY up to
// MAX_RECONNECT_DELAY, until it answers or the rider disconnects manually.
// One single attempt used to be the limit, so a drop of more than a few seconds
// lost the bike for the rest of the ride.
const RECONNECT_DELAY = 2_000;
const MAX_RECONNECT_DELAY = 30_000;

export function reconnectDelay(attempt: number): number {
  return Math.min(RECONNECT_DELAY * 2 ** attempt, MAX_RECONNECT_DELAY);
}
// TODO: EPAC poll disabled for observation — the BLE notifier appears reliable on all
// tested firmware versions. If no regression is reported, remove poll entirely.
// If a firmware where the notifier silently fails is found, re-enable and consider
// a smarter trigger (one-shot after action rather than fixed interval).
// const EPAC_TRIGGER_POLL_INTERVAL_MS = 5_000;
// Battery/range change slowly; a low-frequency poll guarantees telemetry even if
// the notifier never pushes RIDE frames on a given firmware.
const RIDE_POLL_INTERVAL_MS = 20_000;
// Wheel speed read from the bike while connected: the trip screen shows it
// instead of GPS speed, so it must stay fresh even when no notification comes.
const SPEED_POLL_INTERVAL_MS = 1_000;
// Mode/assist/light read back from the bike: the notifier does not push every
// change on every firmware (a class changed on the bike could stay stale on the
// trip screen until the next app write), so this bounds how late it shows.
const STATE_POLL_INTERVAL_MS = 3_000;
// The odometer steps every 100 m (about 15 s of riding). The notifier pushes each
// step; this poll bounds how late a step is seen on firmware where it does not.
const ODOMETER_POLL_INTERVAL_MS = 5_000;
const DEFAULT_AUTO_MODE_LOW_SPEED_KMH = 10;
const DEFAULT_AUTO_MODE_HIGH_SPEED_KMH = 17;

type AutoModeZone = "low" | "high" | null;

export type Super73TripModeSelection = "eco" | "race" | "auto";

export function deriveTripModeSelection(
  state: Super73State | null,
  preferences: Super73Preferences,
  tracking: Super73TrackingInput,
  currentSelection: Super73TripModeSelection | null = null,
): Super73TripModeSelection {
  // Assist 3 = EPAC enforcement — auto mode doesn't apply. The icon must stay
  // honest: show off-road only while the bike actually reports race (e.g. the EPAC
  // write is still pending or failed). Once enforcement lands (mode === eco) it
  // shows EPAC. Don't blindly assume eco, or a failed write would claim EPAC while
  // the bike is still in off-road for as long as assist stays at 3. See #326.
  if (state?.assist === 3) return state.mode === "race" ? "race" : "eco";
  if (currentSelection === "auto")
    return tracking.isTracking ? "auto" : state?.mode === "race" ? "race" : "eco";
  if (currentSelection === "eco" || currentSelection === "race") return currentSelection;
  if (preferences.autoModeEnabled && tracking.isTracking) return "auto";
  return state?.mode === "race" ? "race" : "eco";
}

export interface Super73Preferences {
  autoModeEnabled: boolean;
  defaultMode: Super73Mode | null;
  autoModeLowSpeedKmh?: number | null;
  autoModeHighSpeedKmh?: number | null;
}

export interface Super73TrackingInput {
  isTracking: boolean;
  speedKmh: number | null;
}

// Headlight flash (#401): 3 blinks at ~2.8/s. Each step is paced from the start
// of its write, so BLE latency eats into the wait instead of slowing the blink.
const FLASH_TOGGLES = 6;
const FLASH_HALF_PERIOD_MS = 180;
// The long flash fired by the assist-button sequence (lib/assist-sequence.ts):
// « 2s d'appel de phare », 5 blinks over 2 s.
const LONG_FLASH_TOGGLES = 10;
const LONG_FLASH_HALF_PERIOD_MS = 200;

export type FlashKind = "tap" | "long";

const DEFAULT_PREFERENCES: Super73Preferences = {
  autoModeEnabled: false,
  defaultMode: null,
  autoModeLowSpeedKmh: DEFAULT_AUTO_MODE_LOW_SPEED_KMH,
  autoModeHighSpeedKmh: DEFAULT_AUTO_MODE_HIGH_SPEED_KMH,
};

const DEFAULT_TRACKING_INPUT: Super73TrackingInput = {
  isTracking: false,
  speedKmh: null,
};

export function loadCachedState(): Super73State | null {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    return raw ? (JSON.parse(raw) as Super73State) : null;
  } catch {
    return null;
  }
}

function cacheState(state: Super73State) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // localStorage full — ignore
  }
}

/**
 * Re-reads the state the bike actually holds after a write, so the UI follows the
 * bike rather than the value it was asked for. If only the read-back fails the
 * write itself still landed, so the written state is kept: reporting a connection
 * error there would hide the controls over a change that did apply.
 */
async function readBackState(
  server: BluetoothRemoteGATTServer,
  written: Super73State,
): Promise<Super73State> {
  try {
    return await readState(server);
  } catch {
    return written;
  }
}

export function buildStateFromPreferences(
  state: Super73State,
  preferences: Super73Preferences,
): Super73State | null {
  const next: Super73State = { ...state, mode: preferences.defaultMode ?? state.mode };

  // Light and assist are deliberately absent: connecting forces the light on
  // (#348) and drives the assist to CONNECT_ASSIST_TARGET (#349), so a stored
  // preference for either would have no say anyway.
  return next.mode === state.mode ? null : next;
}

export function resolveAutoModeZone(
  speedKmh: number | null,
  lowSpeedThresholdKmh = DEFAULT_AUTO_MODE_LOW_SPEED_KMH,
  highSpeedThresholdKmh = DEFAULT_AUTO_MODE_HIGH_SPEED_KMH,
): AutoModeZone {
  if (speedKmh == null || !Number.isFinite(speedKmh)) return null;
  if (speedKmh <= lowSpeedThresholdKmh) return "low";
  if (speedKmh >= highSpeedThresholdKmh) return "high";
  return null;
}

export function resolveAutoSuper73Mode(zone: AutoModeZone): Super73Mode | null {
  if (zone === "low") return "race";
  if (zone === "high") return "eco";
  return null;
}

export interface UseSuper73Result {
  status: BleStatus;
  bikeState: Super73State | null;
  /** Speed in km/h from the S73 wheel sensor (02 01 BLE packet). Null when not connected. */
  bikeSpeedKmh: number | null;
  /** Estimated battery percentage (0–100) from the bike's RIDE telemetry. Null until first read. */
  batteryPercent: number | null;
  /** Estimated remaining range in km from the bike's RIDE telemetry. Null until first read. */
  rangeKm: number | null;
  /** Bike odometer in km, 100 m steps (v1 record 0202). Null when not connected or on v2. */
  odometerKm: number | null;
  error: string | null;
  tripModeSelection: Super73TripModeSelection;
  connect: () => Promise<void>;
  disconnect: () => void;
  /** Reconnect to the saved bike without a scan. No-op when already attached. */
  reconnect: () => Promise<void>;
  setMode: (mode: Super73Mode) => Promise<void>;
  setAssist: (level: number) => Promise<void>;
  setLight: (on: boolean) => Promise<void>;
  /**
   * Headlight flash ("appel de phares", #401): toggles the light quickly, then
   * restores it. "tap" (the button) lasts about 1 s, "long" (the assist-button
   * sequence) 2 s.
   */
  flashLight: (kind?: FlashKind) => Promise<void>;
  toggleMode: () => Promise<void>;
  /** Pins the trip selection to eco (auto-mode stops overriding it) and writes eco (#422). */
  selectEco: () => Promise<void>;
  cycleTripModeSelection: () => Promise<void>;
  /** Sets the trip selection directly (used to undo a mis-tap on the cycle button). */
  selectTripModeSelection: (selection: Super73TripModeSelection) => Promise<void>;
  /** True when the 5 s poll (not the BLE notifier) caught an EPAC trigger. */
  epacPollFallbackWarning: boolean;
  dismissEpacPollFallback: () => void;
}

const NOOP_RESULT: UseSuper73Result = {
  status: "unsupported",
  bikeState: null,
  bikeSpeedKmh: null,
  batteryPercent: null,
  rangeKm: null,
  odometerKm: null,
  error: null,
  tripModeSelection: "eco",
  connect: async () => {},
  disconnect: () => {},
  reconnect: async () => {},
  setMode: async () => {},
  setAssist: async () => {},
  setLight: async () => {},
  flashLight: async () => {},
  toggleMode: async () => {},
  selectEco: async () => {},
  cycleTripModeSelection: async () => {},
  selectTripModeSelection: async () => {},
  epacPollFallbackWarning: false,
  dismissEpacPollFallback: () => {},
};

const Super73Context = createContext<UseSuper73Result>(NOOP_RESULT);

function useSuper73Controller(
  enabled: boolean,
  preferences: Super73Preferences,
  tracking: Super73TrackingInput,
): UseSuper73Result {
  const [status, setStatus] = useState<BleStatus>(() =>
    !enabled ? "disconnected" : isBleSupported() ? "disconnected" : "unsupported",
  );
  const [bikeState, setBikeState] = useState<Super73State | null>(loadCachedState);
  const [bikeSpeedKmh, setBikeSpeedKmh] = useState<number | null>(null);
  const [batteryPercent, setBatteryPercent] = useState<number | null>(null);
  const [rangeKm, setRangeKm] = useState<number | null>(null);
  const [odometerKm, setOdometerKm] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tripModeSelectionIntent, setTripModeSelectionIntent] =
    useState<Super73TripModeSelection | null>(null);
  const [epacPollFallbackWarning, setEpacPollFallbackWarning] = useState(false);

  const deviceRef = useRef<BluetoothDevice | null>(null);
  const serverRef = useRef<BluetoothRemoteGATTServer | null>(null);
  // Serialises state updates end to end. applyPatch swallows its own errors, so
  // a failed update never wedges the queue for the ones behind it.
  const updateQueueRef = useRef<Promise<void>>(Promise.resolve());
  // Bumped on every attach. A queued update carries the session it was issued
  // for, so one waiting its turn is dropped rather than replayed onto a later
  // connection — reconnecting reuses the same `device.gatt`, so comparing the
  // server object would not catch it.
  const bleSessionRef = useRef(0);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manualDisconnectRef = useRef(false);
  const lastAutoModeZoneRef = useRef<AutoModeZone>(null);
  // Prevents re-entrant polling if a poll round takes longer than the interval.
  const isPollActiveRef = useRef(false);
  // Cleanup function returned by startStateNotifications; null = notifier unavailable.
  const notifierCleanupRef = useRef<(() => void) | null>(null);

  // Notifier handler — only receives state packets (byte[0]=0x03), telemetry
  // filtered out in startStateNotifications. Safe to update app state here.
  // When ecoride-ble-debug=1: also fires an immediate poll for side-by-side comparison.
  const notifierHandlerBodyRef = useRef<((state: Super73State) => void) | null>(null);
  // Assist-button sequence → long flash (lib/assist-sequence.ts). Fed by every
  // state the bike reports, its own button presses included.
  const lastReportedAssistRef = useRef<number | null>(null);
  const assistStepsRef = useRef<AssistStep[]>([]);
  const flashLightRef = useRef<((kind?: FlashKind) => Promise<void>) | null>(null);
  const notifierHandlerBody = useCallback((state: Super73State) => {
    const sequence = trackAssistChange(
      assistStepsRef.current,
      lastReportedAssistRef.current,
      state.assist,
      Date.now(),
    );
    assistStepsRef.current = sequence.steps;
    lastReportedAssistRef.current = state.assist;
    if (sequence.triggered) {
      bleLog("assist_sequence", "long flash");
      void flashLightRef.current?.("long");
    }
    // Same reference when nothing changed: the 3 s state poll must not re-render
    // every consumer (and re-run bikeState-keyed effects) for nothing.
    setBikeState((prev) =>
      prev &&
      prev.mode === state.mode &&
      prev.assist === state.assist &&
      prev.light === state.light &&
      prev.region === state.region
        ? prev
        : state,
    );
    cacheState(state);
    if (shouldTriggerEpac(state) && serverRef.current?.connected) {
      const epacState: Super73State = { ...state, mode: "eco" };
      // Queued like any other write, and issued from the notifier — the path most
      // likely to fire just as the link drops — so it carries the session too.
      const session = bleSessionRef.current;
      void writeState(serverRef.current, epacState, () => session === bleSessionRef.current)
        .then(() => {
          if (session !== bleSessionRef.current) return;
          setBikeState(epacState);
          cacheState(epacState);
          // Reset the stale trip-mode intent (e.g. "race") ONLY after the bike has
          // confirmed eco. The assist===3 branch in deriveTripModeSelection masks the
          // stale intent while assist stays at the trigger level; without this reset
          // it would resurface as the off-road icon once assist returns to 4 even
          // though the mode legitimately stays eco. Gating on write success is what
          // keeps the icon honest: a *failed* write must leave the icon on the bike's
          // real (still off-road) mode rather than claiming EPAC. See #326.
          setTripModeSelectionIntent("eco");
        })
        .catch(() => {
          // Write failed: leave bikeState and the trip-mode intent untouched so the
          // icon keeps reflecting the bike's real mode. The bike is still at the
          // trigger assist level with a non-eco mode, so the next notifier packet
          // re-triggers EPAC enforcement.
        });
    }
    if (isBleDebugEnabled() && !isPollActiveRef.current && serverRef.current?.connected) {
      isPollActiveRef.current = true;
      void readState(serverRef.current, "poll").finally(() => {
        isPollActiveRef.current = false;
      });
    }
  }, []);

  useEffect(() => {
    notifierHandlerBodyRef.current = notifierHandlerBody;
  }, [notifierHandlerBody]);

  const stableNotifierHandler = useCallback(
    (state: Super73State) => notifierHandlerBodyRef.current?.(state),
    [],
  );

  /**
   * Post-connect init: apply the mode preference, force the front light on with
   * an off→on cycle, then drive the assist to CONNECT_ASSIST_TARGET with a
   * floor→target cycle.
   *
   * Both cycles are unconditional. Writing a value the bike already claims to
   * hold does nothing, and the reported state is not always the truth — the bike
   * can boot dark and at assist 0 while reporting otherwise. Only a real change
   * of the register value guarantees the hardware follows. Every frame carries
   * mode, assist and light together, since they share one 10-byte register.
   */
  const runConnectInitSequence = useCallback(
    async (
      server: BluetoothRemoteGATTServer,
      state: Super73State,
      session: number,
    ): Promise<Super73State> => {
      // buildStateFromPreferences returns null when nothing differs from the
      // bike; the cycles run either way, so fall back to the state we read.
      const base = buildStateFromPreferences(state, preferences) ?? state;
      const isCurrentSession = () => session === bleSessionRef.current;

      // Second frame of a cycle: the first one has already landed, so giving up
      // here leaves the bike dark, or stuck at the assist floor — not what the
      // rider asked for, and nothing retries a connection that ended in "error".
      // Give a transient GATT timeout one more chance first.
      const writeWithRetry = async (frame: Super73State) => {
        try {
          await writeState(server, frame, isCurrentSession);
        } catch {
          if (!isCurrentSession()) return;
          await writeState(server, frame, isCurrentSession);
        }
      };

      await writeState(server, { ...base, light: false }, isCurrentSession);
      // The link can drop while a write waits in the queue. If it did, nothing
      // reached the bike, so report the state we actually read. Nothing is
      // published either way — attachDevice drops the whole result once the
      // session has moved on — and the next connection runs the sequence again.
      if (!isCurrentSession()) return state;

      const litState: Super73State = { ...base, light: true };
      await writeWithRetry(litState);
      if (!isCurrentSession()) return state;

      await writeState(server, { ...litState, assist: CONNECT_ASSIST_FLOOR }, isCurrentSession);
      if (!isCurrentSession()) return state;

      const finalState: Super73State = { ...litState, assist: CONNECT_ASSIST_TARGET };
      try {
        await writeWithRetry(finalState);
      } catch (e) {
        // The floor frame has already landed, so giving up here would strand the
        // bike at a level this app picked rather than the one the rider had. Put
        // it back, with the same one retry as every other write here whose
        // failure leaves the bike worse off. Written unconditionally even when
        // the read said the floor — a reported level that disagrees with the
        // hardware is the whole premise of this sequence.
        //
        // This narrows the window rather than closing it: a link that has already
        // refused three writes can refuse two more, and then the bike really is
        // left at the floor. Nothing this code can do alone fixes a dead link, so
        // the original error stands either way — swallowing it would report a
        // healthy connection to a bike stuck mid-sequence.
        if (isCurrentSession()) {
          await writeWithRetry({ ...litState, assist: state.assist }).catch(() => {});
        }
        throw e;
      }
      if (!isCurrentSession()) return state;
      return finalState;
    },
    [preferences],
  );

  // Attach device listeners and read initial state
  const attachDevice = useCallback(
    async (device: BluetoothDevice) => {
      deviceRef.current = device;
      serverRef.current = device.gatt!;
      bleSessionRef.current += 1;
      const session = bleSessionRef.current;
      reconnectAttemptsRef.current = 0;
      manualDisconnectRef.current = false;
      lastAutoModeZoneRef.current = null;

      // Connecting takes several awaits, and the bike can drop during any of
      // them. Finishing the sequence for a session that already ended would
      // report a connected bike the app is not talking to. A drop also *rejects*
      // whatever operation was in flight, so the whole sequence is wrapped: by
      // then onDisconnected has set the right status, and letting the rejection
      // reach connect()'s catch would overwrite it with "error".
      bleLog("attach_start", `session ${session} ${device.name ?? "?"}`);
      try {
        await authenticate(device.gatt!);
        if (session !== bleSessionRef.current) return;
        const currentState = await readState(device.gatt!, "connect");
        if (session !== bleSessionRef.current) return;
        const finalState = await runConnectInitSequence(device.gatt!, currentState, session);
        if (session !== bleSessionRef.current) return;
        setBikeState(finalState);
        cacheState(finalState);
        // Try to subscribe to push notifications. Returns null if unsupported.
        const notifierCleanup = await startStateNotifications(
          device.gatt!,
          stableNotifierHandler,
          setBikeSpeedKmh,
          (ride) => {
            setBatteryPercent(ride.batteryPercent);
            setRangeKm(ride.rangeKm);
          },
          setOdometerKm,
        );
        if (session !== bleSessionRef.current) {
          // Tear down the subscription we just made rather than storing it: the
          // teardown for this session has already run, so nothing else would.
          notifierCleanup?.();
          return;
        }
        notifierCleanupRef.current = notifierCleanup;
        setStatus("connected");
        bleLog("connected", `session ${session} notifier=${notifierCleanup ? "on" : "off"}`);
      } catch (e) {
        bleLog(
          "attach_error",
          `session ${session}/${bleSessionRef.current} gatt=${device.gatt?.connected}: ${describeError(e)}`,
        );
        if (session !== bleSessionRef.current) return;
        // `gattserverdisconnected` is delivered asynchronously, so a real drop
        // rejects the in-flight operation *before* onDisconnected runs and moves
        // the session. Ask the link itself rather than trusting the counter.
        if (!device.gatt?.connected) {
          // Only downgrade our own "connecting": if onDisconnected has already
          // scheduled a reconnect, that attempt owns the status from here.
          setStatus((prev) => (prev === "connecting" ? "disconnected" : prev));
          return;
        }
        // The link is up but an operation failed (typically a timeout). Chrome
        // keeps that operation pending on the link, so every later attempt on it
        // fails with "GATT operation already in progress". Only dropping the link
        // clears it; the next connect then starts from a fresh one.
        device.gatt?.disconnect();
        throw e;
      }
    },
    [runConnectInitSequence, stableNotifierHandler],
  );

  // Auto-reconnect on unexpected disconnect
  const tryReconnect = useCallback(async () => {
    reconnectTimerRef.current = null;
    if (manualDisconnectRef.current) {
      setStatus("disconnected");
      return;
    }
    // The rider reconnected by hand while this attempt was waiting.
    if (serverRef.current?.connected) return;
    const attempt = reconnectAttemptsRef.current;
    reconnectAttemptsRef.current += 1;
    bleLog("reconnect_attempt", `#${attempt + 1}`);
    setStatus("connecting");
    try {
      const device = await reconnectPairedDevice();
      if (device && !manualDisconnectRef.current) {
        await attachDevice(device);
        return;
      }
    } catch (e) {
      bleLog("reconnect_error", describeError(e));
    }
    // A failed gatt.connect() fires no `gattserverdisconnected`, so nothing else
    // would schedule the next attempt.
    if (manualDisconnectRef.current || serverRef.current?.connected) return;
    setStatus("disconnected");
    reconnectTimerRef.current = setTimeout(tryReconnectRef.current, reconnectDelay(attempt + 1));
  }, [attachDevice]);
  const tryReconnectRef = useRef(tryReconnect);
  useEffect(() => {
    tryReconnectRef.current = tryReconnect;
  }, [tryReconnect]);

  const onDisconnected = useCallback(() => {
    bleLog("gatt_disconnected", manualDisconnectRef.current ? "manual" : "unexpected");
    notifierCleanupRef.current?.();
    notifierCleanupRef.current = null;
    serverRef.current = null;
    // Losing the bike ends the session on its own, reconnection or not: an
    // update still in flight must not publish state it read over this link.
    bleSessionRef.current += 1;
    lastAutoModeZoneRef.current = null;
    setBikeSpeedKmh(null);
    setBatteryPercent(null);
    setRangeKm(null);
    // A reading from a lost link must not survive it: the trip recorder would
    // take it for the bike's current position after a pause.
    setOdometerKm(null);
    if (manualDisconnectRef.current) {
      setStatus("disconnected");
      return;
    }
    reconnectAttemptsRef.current = 0;
    reconnectTimerRef.current = setTimeout(tryReconnect, reconnectDelay(0));
  }, [tryReconnect]);

  useEffect(() => {
    const device = deviceRef.current;
    if (!device) return;
    device.addEventListener("gattserverdisconnected", onDisconnected);
    return () => {
      device.removeEventListener("gattserverdisconnected", onDisconnected);
    };
  }, [status, onDisconnected]);

  useEffect(() => {
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    };
  }, []);

  const reconnectSaved = useCallback(
    async (isCancelled: () => boolean) => {
      bleLog("auto_reconnect_start");
      const device = await reconnectPairedDevice().catch((e: unknown) => {
        bleLog("auto_reconnect_error", describeError(e));
        return null;
      });
      if (isCancelled() || !device) return;
      setStatus("connecting");
      try {
        await attachDevice(device);
      } catch (e) {
        bleLog("auto_reconnect_error", describeError(e));
        setStatus("disconnected");
      }
    },
    [attachDevice],
  );

  // Bike never connected in this session (or the rider never hung up): keep
  // looking for the saved bike while the app is visible, so switching the bike on
  // after opening the app connects it without a tap. Once a link has existed,
  // tryReconnect owns the retries; after a manual disconnect nothing retries.
  // Hidden = the native background sync may own the link, so skip until visible.
  useEffect(() => {
    if (!enabled || !isBleSupported() || status !== "disconnected") return;
    let cancelled = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const run = async () => {
      timer = null;
      if (cancelled || deviceRef.current || manualDisconnectRef.current) return;
      if (document.visibilityState === "visible") await reconnectSaved(() => cancelled);
      if (cancelled) return;
      timer = setTimeout(run, reconnectDelay(attempt++));
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible" || !timer) return;
      clearTimeout(timer);
      void run();
    };
    document.addEventListener("visibilitychange", onVisible);
    void run();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, status, reconnectSaved]);

  // Explicit reconnect to the saved bike, e.g. after the background sync
  // association (which needs the bike disconnected so it advertises).
  const reconnect = useCallback(async () => {
    if (!enabled || !isBleSupported() || deviceRef.current) return;
    await reconnectSaved(() => false);
  }, [enabled, reconnectSaved]);

  const connect = useCallback(async () => {
    if (!enabled || !isBleSupported()) return;
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = null;
    setStatus("connecting");
    setError(null);
    bleLog("connect_tap");
    try {
      const device = await scanAndConnect();
      await attachDevice(device);
    } catch (e) {
      bleLog("connect_error", describeError(e));
      const msg = e instanceof Error ? e.message : "Connexion échouée";
      if (msg.includes("cancelled") || msg.includes("NotFoundError")) {
        setStatus("disconnected");
      } else {
        setError(msg);
        setStatus("error");
      }
    }
  }, [enabled, attachDevice]);

  const disconnect = useCallback(() => {
    manualDisconnectRef.current = true;
    lastAutoModeZoneRef.current = null;
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    if (deviceRef.current) {
      deviceRef.current.gatt?.disconnect();
      deviceRef.current = null;
      serverRef.current = null;
    }
    // Same as onDisconnected: end the session so in-flight and queued updates
    // stop, whether or not `gattserverdisconnected` fires for a manual hang-up.
    bleSessionRef.current += 1;
    setStatus("disconnected");
  }, []);

  const applyPatch = useCallback(async (patch: Partial<Super73State>, session: number) => {
    const server = serverRef.current;
    // Re-checked here, not just at enqueue time: while this update waited its
    // turn the bike may have dropped, or dropped and come back — in which case
    // it belongs to a session the rider has left and must not be replayed.
    if (!server?.connected || session !== bleSessionRef.current) return;
    try {
      const current = await readState(server);
      // The session can end at any await, so re-check before touching the bike:
      // this write carries a pre-disconnect read, and since reconnecting reuses
      // the same `device.gatt` it would otherwise land on the next session.
      if (session !== bleSessionRef.current) return;
      const next: Super73State = { ...current, ...patch };
      // The check above guards the call; this one guards the write itself, which
      // runs a turn later from inside the GATT queue.
      await writeState(server, next, () => session === bleSessionRef.current);
      // Commit what the bike reports back, not what we asked for: a write the
      // bike refuses would otherwise leave the UI on an optimistic value until
      // the next notifier packet — and the notifier is absent on some firmware
      // (startStateNotifications returns null), so there may never be one.
      const confirmed = await readBackState(server, next);
      // The session can end mid-sequence too: don't publish state read from a
      // connection the rider has already left.
      if (session !== bleSessionRef.current) return;
      setBikeState(confirmed);
      cacheState(confirmed);
    } catch (e) {
      bleLog("write_error", `${JSON.stringify(patch)}: ${describeError(e)}`);
      setError(e instanceof Error ? e.message : "Erreur d'écriture BLE");
      setStatus("error");
    }
  }, []);

  const updateState = useCallback(
    (patch: Partial<Super73State>) => {
      if (!serverRef.current?.connected || !bikeState) return Promise.resolve();
      // Queue the whole read-modify-write-confirm sequence. serializeGatt only
      // orders individual GATT operations, so two updates in flight would each
      // read the same state and the second write would drop the first one's
      // patch — e.g. auto-mode writing a mode while the rider taps the headlight.
      const session = bleSessionRef.current;
      const run = updateQueueRef.current.then(() => applyPatch(patch, session));
      updateQueueRef.current = run;
      return run;
    },
    [bikeState, applyPatch],
  );

  const setMode = useCallback((mode: Super73Mode) => updateState({ mode }), [updateState]);

  const setAssist = useCallback(
    (level: number) => updateState({ assist: Math.min(Math.max(level, 0), 4) }),
    [updateState],
  );

  const setLight = useCallback((on: boolean) => updateState({ light: on }), [updateState]);

  const flashLight = useCallback(
    (kind: FlashKind = "tap") => {
      if (!serverRef.current?.connected || !bikeState) return Promise.resolve();
      const toggles = kind === "long" ? LONG_FLASH_TOGGLES : FLASH_TOGGLES;
      const halfPeriod = kind === "long" ? LONG_FLASH_HALF_PERIOD_MS : FLASH_HALF_PERIOD_MS;
      const session = bleSessionRef.current;
      const isCurrent = () => session === bleSessionRef.current;
      // Queued like updateState so a concurrent write cannot interleave with the
      // flash. One read, then raw writes without read-back: the full
      // read-modify-write-confirm cycle per toggle is too slow for 2-3 flashes/s.
      const run = updateQueueRef.current.then(async () => {
        const server = serverRef.current;
        if (!server?.connected || !isCurrent()) return;
        try {
          const base = await readState(server);
          for (let i = 0; i < toggles; i++) {
            if (!isCurrent()) return;
            const started = Date.now();
            // Odd toggles invert the light, even ones restore it, so the flash
            // always ends on the state the rider had.
            await writeState(
              server,
              { ...base, light: i % 2 === 0 ? !base.light : base.light },
              isCurrent,
            );
            const wait = halfPeriod - (Date.now() - started);
            if (wait > 0) await new Promise((r) => setTimeout(r, wait));
          }
          const confirmed = await readBackState(server, base);
          if (!isCurrent()) return;
          setBikeState(confirmed);
          cacheState(confirmed);
        } catch (e) {
          bleLog("write_error", `flash: ${describeError(e)}`);
          setError(e instanceof Error ? e.message : "Erreur d'écriture BLE");
          setStatus("error");
        }
      });
      updateQueueRef.current = run;
      return run;
    },
    [bikeState],
  );

  useEffect(() => {
    flashLightRef.current = flashLight;
  }, [flashLight]);

  const tripModeSelection = deriveTripModeSelection(
    bikeState,
    preferences,
    tracking,
    tripModeSelectionIntent,
  );

  const toggleMode = useCallback(async () => {
    if (!bikeState) return;
    const nextMode: Super73Mode = bikeState.mode === "race" ? "eco" : "race";
    setTripModeSelectionIntent(nextMode === "race" ? "race" : "eco");
    await setMode(nextMode);
  }, [bikeState, setMode]);

  const selectEco = useCallback(async () => {
    setTripModeSelectionIntent("eco");
    lastAutoModeZoneRef.current = null;
    if (bikeState?.mode !== "eco") await setMode("eco");
  }, [bikeState, setMode]);

  const selectTripModeSelection = useCallback(
    async (nextSelection: Super73TripModeSelection) => {
      setTripModeSelectionIntent(nextSelection);
      lastAutoModeZoneRef.current = null;

      if (nextSelection === "auto") {
        if (!tracking.isTracking) return;
        const lowSpeedThresholdKmh =
          preferences.autoModeLowSpeedKmh ?? DEFAULT_AUTO_MODE_LOW_SPEED_KMH;
        const highSpeedThresholdKmh =
          preferences.autoModeHighSpeedKmh ?? DEFAULT_AUTO_MODE_HIGH_SPEED_KMH;
        const zone = resolveAutoModeZone(
          bikeSpeedKmh ?? tracking.speedKmh,
          lowSpeedThresholdKmh,
          highSpeedThresholdKmh,
        );
        const targetMode = resolveAutoSuper73Mode(zone);
        if (targetMode && targetMode !== bikeState?.mode) {
          await setMode(targetMode);
        }
        return;
      }

      const targetMode: Super73Mode = nextSelection === "race" ? "race" : "eco";
      if (targetMode !== bikeState?.mode) {
        await setMode(targetMode);
      }
    },
    [
      bikeSpeedKmh,
      bikeState?.mode,
      preferences.autoModeHighSpeedKmh,
      preferences.autoModeLowSpeedKmh,
      setMode,
      tracking.isTracking,
      tracking.speedKmh,
    ],
  );

  const cycleTripModeSelection = useCallback(async () => {
    await selectTripModeSelection(nextCycleSelection(tripModeSelection, bikeState?.assist));
  }, [bikeState?.assist, selectTripModeSelection, tripModeSelection]);

  useEffect(() => {
    if (tripModeSelection !== "auto") {
      lastAutoModeZoneRef.current = null;
      return;
    }
    if (!tracking.isTracking || !bikeState || status !== "connected") return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;

    const lowSpeedThresholdKmh = preferences.autoModeLowSpeedKmh ?? DEFAULT_AUTO_MODE_LOW_SPEED_KMH;
    const highSpeedThresholdKmh =
      preferences.autoModeHighSpeedKmh ?? DEFAULT_AUTO_MODE_HIGH_SPEED_KMH;
    // Prefer bike wheel speed (more accurate at low speed, no GPS noise).
    // Fall back to GPS speed when BLE speed is unavailable.
    const effectiveSpeedKmh = bikeSpeedKmh ?? tracking.speedKmh;
    const zone = resolveAutoModeZone(
      effectiveSpeedKmh,
      lowSpeedThresholdKmh,
      highSpeedThresholdKmh,
    );
    if (zone === null) return;
    if (zone === lastAutoModeZoneRef.current) return;

    const targetMode = resolveAutoSuper73Mode(zone);
    if (!targetMode || targetMode === bikeState.mode) {
      lastAutoModeZoneRef.current = zone;
      return;
    }

    lastAutoModeZoneRef.current = zone;
    void setMode(targetMode);
  }, [
    tripModeSelection,
    tracking.isTracking,
    bikeSpeedKmh,
    tracking.speedKmh,
    bikeState,
    status,
    setMode,
    preferences.autoModeLowSpeedKmh,
    preferences.autoModeHighSpeedKmh,
  ]);

  // Low-frequency RIDE telemetry poll (battery % + range). Seeds immediately on
  // connect, then refreshes every RIDE_POLL_INTERVAL_MS. Best-effort: errors are
  // swallowed and the indicator simply stays on its last value (or hidden).
  useEffect(() => {
    if (status !== "connected") return;
    const server = serverRef.current;
    if (!server) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const ride = await readRide(server);
        if (!cancelled && ride) {
          setBatteryPercent(ride.batteryPercent);
          setRangeKm(ride.rangeKm);
        }
      } catch {
        // best-effort telemetry — ignore transient BLE errors
      }
    };
    void poll();
    const id = setInterval(poll, RIDE_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [status]);

  // Wheel speed poll. Skips a tick while the previous read is still queued, so
  // a slow link never piles reads up in the GATT queue.
  useEffect(() => {
    if (status !== "connected") return;
    const server = serverRef.current;
    if (!server) return;
    let cancelled = false;
    let inFlight = false;
    const poll = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const speed = await readSpeed(server);
        if (!cancelled && speed !== null) setBikeSpeedKmh(speed);
      } catch {
        // best-effort — the next tick retries
      } finally {
        inFlight = false;
      }
    };
    void poll();
    const id = setInterval(poll, SPEED_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [status]);

  // State poll, same shape as the speed poll above. Goes through the notifier
  // handler so a polled state gets the same EPAC enforcement as a pushed one.
  useEffect(() => {
    if (status !== "connected") return;
    const server = serverRef.current;
    if (!server) return;
    const session = bleSessionRef.current;
    let cancelled = false;
    let inFlight = false;
    const poll = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const state = await readState(server, "poll");
        if (!cancelled && session === bleSessionRef.current) stableNotifierHandler(state);
      } catch {
        // best-effort — the next tick retries
      } finally {
        inFlight = false;
      }
    };
    const id = setInterval(poll, STATE_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [status, stableNotifierHandler]);

  // Odometer poll, same shape as the speed poll above. Always on while
  // connected: the landscape cockpit shows the total on its rolling counter
  // (Vincent, 22 December 2026: « Toujours lire »). Whether it corrects the
  // trip distance stays behind the odometer-distance switch (lib/trip-odometer.ts).
  useEffect(() => {
    if (status !== "connected") return;
    const server = serverRef.current;
    if (!server) return;
    let cancelled = false;
    let inFlight = false;
    let logged = false;
    const poll = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const km = await readOdometer(server);
        if (cancelled || km === null) return;
        setOdometerKm(km);
        // Once per connection: lets the decoding be checked against the bike's display.
        if (!logged) bleLog("odometer", `${km} km`);
        logged = true;
      } catch {
        // best-effort — the next tick retries
      } finally {
        inFlight = false;
      }
    };
    void poll();
    const id = setInterval(poll, ODOMETER_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [status]);

  // TODO: poll disabled — see EPAC_TRIGGER_POLL_INTERVAL_MS comment above.
  // useEffect(() => {
  //   if (status !== "connected") return;
  //
  //   const pollId = setInterval(async () => {
  //     if (isPollActiveRef.current || !serverRef.current?.connected) return;
  //     isPollActiveRef.current = true;
  //     try {
  //       const polledState = await readState(serverRef.current);
  //       setBikeState(polledState);
  //       cacheState(polledState);
  //       if (shouldTriggerEpac(polledState)) {
  //         // Notifier didn't catch it (otherwise mode would already be eco).
  //         // Show a warning so the user knows the notifier isn't firing.
  //         setEpacPollFallbackWarning(true);
  //         const epacState: Super73State = { ...polledState, mode: "eco" };
  //         await writeState(serverRef.current, epacState);
  //         setBikeState(epacState);
  //         cacheState(epacState);
  //       }
  //     } catch {
  //       // Poll silently skipped — will retry on next interval.
  //     } finally {
  //       isPollActiveRef.current = false;
  //     }
  //   }, EPAC_TRIGGER_POLL_INTERVAL_MS);
  //
  //   return () => clearInterval(pollId);
  // }, [status]);

  const dismissEpacPollFallback = useCallback(() => setEpacPollFallbackWarning(false), []);

  if (!enabled) return NOOP_RESULT;
  if (!isBleSupported()) return NOOP_RESULT;

  return {
    status,
    bikeState,
    bikeSpeedKmh,
    batteryPercent,
    rangeKm,
    odometerKm,
    error,
    tripModeSelection,
    connect,
    disconnect,
    reconnect,
    setMode,
    setAssist,
    setLight,
    flashLight,
    toggleMode,
    selectEco,
    cycleTripModeSelection,
    selectTripModeSelection,
    epacPollFallbackWarning,
    dismissEpacPollFallback,
  };
}

export function Super73Provider({
  enabled,
  preferences = DEFAULT_PREFERENCES,
  tracking = DEFAULT_TRACKING_INPUT,
  children,
}: {
  enabled: boolean;
  preferences?: Super73Preferences;
  tracking?: Super73TrackingInput;
  children: ReactNode;
}) {
  const ble = useSuper73Controller(enabled, preferences, tracking);
  return createElement(Super73Context.Provider, { value: ble }, children);
}

export function useSuper73(): UseSuper73Result {
  return useContext(Super73Context);
}
