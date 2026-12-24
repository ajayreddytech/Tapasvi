"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { collection, doc, getDoc, getDocs, query, setDoc, where } from "firebase/firestore";
import { auth, db, googleProvider } from "./firebase";
import { FAST_LEVELS, creditsLabel, getOccurrences, todayInTz } from "./astro";
import { deviceTz, detectGeo, readGeo, resolveLocation, type Geo } from "./location";
import type { FastLog, Level, Location, Occurrence, UserData } from "./types";

const LOOKAHEAD_DAYS = 400;
const LEVEL_KEY = "tapasvi.level"; // legacy, read once to move into the account
const SINCE_KEY = "tapasvi.since"; // legacy, read once to move into the account

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface Toast {
  id: number;
  message: string;
  tone: "ok" | "error";
}

export interface Stats {
  total: number;
  points: number;
  streak: number;
  festivalStreak: number;
}

export type AuthStatus = "loading" | "signed-out" | "signed-in";

interface StoreValue {
  user: User | null;
  status: AuthStatus;
  location: Location;
  today: string;
  next: Occurrence | null;
  occurrences: Occurrence[];
  logs: FastLog[];
  stats: Stats;
  level: Level | null;
  levels: Level[];
  setLevelId: (id: string) => void;
  locating: boolean;
  userData: UserData;
  hasGeo: boolean;
  signIn: () => Promise<void>;
  signOutNow: () => Promise<void>;
  logFast: (status: "fasted" | "not_fasted") => Promise<boolean>;
  useAutoLocation: () => Promise<void>;
  refreshGeo: () => Promise<void>;
  saveCity: (id: string) => Promise<void>;
  saveCustom: (lat: number, lon: number, tz: string) => Promise<void>;
  toast: Toast | null;
  showToast: (message: string, tone?: "ok" | "error") => void;
  installEvent: BeforeInstallPromptEvent | null;
  installApp: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [userData, setUserData] = useState<UserData>({ locationId: "auto", custom: null });
  const [logs, setLogs] = useState<FastLog[]>([]);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [locating, setLocating] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = useCallback((message: string, tone: "ok" | "error" = "ok") => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, tone });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshGeo = useCallback(async () => {
    setLocating(true);
    try {
      setGeo(await detectGeo());
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setLocating(false);
    }
  }, [showToast]);

  // One-time boot: saved geo, saved level, and the result of a redirect sign-in.
  useEffect(() => {
    setGeo(readGeo());
    getRedirectResult(auth).catch((e: Error) => showToast(`Sign-in failed: ${e.message}`, "error"));
  }, [showToast]);

  // Auth state drives everything else: load the user's saved data, then find their location.
  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setStatus("signed-out");
        setLogs([]);
        setUserData({ locationId: "auto", custom: null });
        return;
      }
      try {
        const [uSnap, lSnap] = await Promise.all([
          getDoc(doc(db, "users", u.uid)),
          getDocs(query(collection(db, "fastLogs"), where("uid", "==", u.uid))),
        ]);
        let data: UserData = uSnap.exists()
          ? { locationId: "auto", custom: null, ...(uSnap.data() as UserData) }
          : { locationId: "auto", custom: null };
        // One-time move of older device-only settings into the account, so every device agrees.
        const legacyLevel = window.localStorage.getItem(LEVEL_KEY);
        const legacySince = window.localStorage.getItem(SINCE_KEY);
        const patch: UserData = {};
        if (!data.levelId && legacyLevel) patch.levelId = legacyLevel;
        if (!data.since) patch.since = legacySince || todayInTz(deviceTz());
        if (Object.keys(patch).length) {
          await setDoc(doc(db, "users", u.uid), patch, { merge: true });
          data = { ...data, ...patch };
        }
        window.localStorage.removeItem(LEVEL_KEY);
        window.localStorage.removeItem(SINCE_KEY);
        setUserData(data);
        setLogs(lSnap.docs.map((d) => ({ docId: d.id, ...(d.data() as Omit<FastLog, "docId">) })));
        if (!data.locationId || data.locationId === "auto") refreshGeo();
      } catch (e) {
        showToast(`Could not load your data: ${(e as Error).message}`, "error");
      }
      setStatus("signed-in");
    });
  }, [refreshGeo, showToast]);

  // Install prompt (Android and desktop Chromium).
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      showToast("Installed. Open Tapasvi from your home screen.");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [showToast]);

  // ---------- Derived ----------
  const location = useMemo(() => resolveLocation(userData, geo), [userData, geo]);
  const today = todayInTz(location.tz);
  const occurrences = useMemo(
    () => getOccurrences(location, today, LOOKAHEAD_DAYS) as Occurrence[],
    // Recompute only when the coordinates, time zone or day change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location.lat, location.lon, location.tz, today],
  );
  const next = useMemo(() => occurrences.find((o) => o.date >= today) ?? null, [occurrences, today]);
  const level = FAST_LEVELS.find((l: Level) => l.id === userData.levelId) ?? null;

  const stats = useMemo<Stats>(() => {
    const fasted = logs.filter((l) => l.status === "fasted");
    const ek = logs
      .filter((l) => l.typeId === "ekadashi")
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    let streak = 0;
    for (const l of ek) {
      if (l.status === "fasted") streak++;
      else break;
    }
    const fest = logs
      .filter((l) => l.typeId !== "ekadashi")
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    let festivalStreak = 0;
    for (const l of fest) {
      if (l.status === "fasted") festivalStreak++;
      else break;
    }
    return { total: fasted.length, points: fasted.reduce((s, l) => s + (l.points || 0), 0), streak, festivalStreak };
  }, [logs]);

  // ---------- Actions ----------
  const signIn = useCallback(async () => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    try {
      // Installed apps and phones: redirect stays inside the app window; popups often do not.
      if (standalone || mobile) await signInWithRedirect(auth, googleProvider);
      else await signInWithPopup(auth, googleProvider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "auth/popup-blocked") return signInWithRedirect(auth, googleProvider);
      if (code !== "auth/popup-closed-by-user") showToast(`Sign-in failed: ${(e as Error).message}`, "error");
    }
  }, [showToast]);

  const signOutNow = useCallback(async () => {
    await signOut(auth);
    showToast("Signed out. See you soon.");
  }, [showToast]);

  // Settings change at once on screen; the save to Firestore runs behind it and is undone if it fails.
  const persist = useCallback(
    async (patch: UserData, message: string) => {
      if (!user) return;
      const previous = userData;
      const merged = { ...userData, ...patch };
      setUserData(merged);
      if (message) showToast(message);
      try {
        await setDoc(doc(db, "users", user.uid), merged, { merge: true });
      } catch (e) {
        setUserData(previous);
        showToast(`Could not save: ${(e as Error).message}`, "error");
      }
    },
    [user, userData, showToast],
  );

  const useAutoLocation = useCallback(async () => {
    // Start GPS straight away; do not wait for the save.
    void persist({ locationId: "auto" }, "Using your current location");
    await refreshGeo();
  }, [persist, refreshGeo]);

  const setLevelId = useCallback((id: string) => persist({ levelId: id }, ""), [persist]);

  const saveCity = useCallback((id: string) => persist({ locationId: id }, "Location saved"), [persist]);

  const saveCustom = useCallback(
    (lat: number, lon: number, tz: string) =>
      persist({ locationId: "custom", custom: { lat, lon, tz } }, "Coordinates saved"),
    [persist],
  );

  const logFast = useCallback(
    async (status: "fasted" | "not_fasted") => {
      if (!user || !next) return false;
      const fasted = status === "fasted";
      const docId = `${user.uid}__${next.id}`;
      const entry: Omit<FastLog, "docId"> = {
        uid: user.uid,
        fastId: next.id,
        typeId: next.typeId,
        name: next.name,
        date: next.date,
        status,
        levelId: fasted && level ? level.id : null,
        levelName: fasted && level ? level.name : null,
        points: fasted && level ? level.points : 0,
        loggedAt: new Date().toISOString(),
      };
      // Show the log at once; undo it if the save fails.
      const before = logs.find((l) => l.docId === docId);
      setLogs((prev) => [...prev.filter((l) => l.docId !== docId), { docId, ...entry }]);
      showToast(
        fasted
          ? `Logged: ${next.name} (${level?.name}). ${creditsLabel(level?.points ?? 0)}.`
          : "Logged as not fasted. Tomorrow is a new chance.",
      );
      try {
        await setDoc(doc(db, "fastLogs", docId), entry);
      } catch (e) {
        setLogs((prev) => [...prev.filter((l) => l.docId !== docId), ...(before ? [before] : [])]);
        showToast(`Could not save: ${(e as Error).message}`, "error");
        return false;
      }
      return true;
    },
    [user, next, level, logs, showToast],
  );

  const installApp = useCallback(async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }, [installEvent]);

  const value: StoreValue = {
    user,
    status,
    location,
    today,
    next,
    occurrences,
    logs,
    stats,
    level,
    levels: FAST_LEVELS as Level[],
    setLevelId,
    locating,
    userData,
    hasGeo: !!geo,
    signIn,
    signOutNow,
    logFast,
    useAutoLocation,
    refreshGeo,
    saveCity,
    saveCustom,
    toast,
    showToast,
    installEvent,
    installApp,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export { deviceTz };
