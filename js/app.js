import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import {
  getOccurrences, FAST_DEFS, FAST_LEVELS, formatTime, formatDay, todayInTz, addDays,
} from "./astro.js";

// ---------- Locations ----------
const PRESETS = [
  { id: "toronto", name: "Toronto, Canada", lat: 43.6532, lon: -79.3832, tz: "America/Toronto" },
  { id: "vancouver", name: "Vancouver, Canada", lat: 49.2827, lon: -123.1207, tz: "America/Vancouver" },
  { id: "new-york", name: "New York, USA", lat: 40.7128, lon: -74.006, tz: "America/New_York" },
  { id: "chicago", name: "Chicago, USA", lat: 41.8781, lon: -87.6298, tz: "America/Chicago" },
  { id: "london", name: "London, UK", lat: 51.5072, lon: -0.1276, tz: "Europe/London" },
  { id: "mumbai", name: "Mumbai, India", lat: 19.076, lon: 72.8777, tz: "Asia/Kolkata" },
  { id: "delhi", name: "Delhi, India", lat: 28.6139, lon: 77.209, tz: "Asia/Kolkata" },
  { id: "vrindavan", name: "Vrindavan, India", lat: 27.58, lon: 77.7, tz: "Asia/Kolkata" },
  { id: "dubai", name: "Dubai, UAE", lat: 25.2048, lon: 55.2708, tz: "Asia/Dubai" },
  { id: "singapore", name: "Singapore", lat: 1.3521, lon: 103.8198, tz: "Asia/Singapore" },
  { id: "sydney", name: "Sydney, Australia", lat: -33.8688, lon: 151.2093, tz: "Australia/Sydney" },
  { id: "custom", name: "Custom (enter coordinates)", custom: true },
];
const DEFAULT_LOCATION = "toronto";

// ---------- State ----------
let db, auth, user = null;
let userData = { locationId: DEFAULT_LOCATION, custom: null, disabledTypes: [], customFasts: [] };
let logs = [];
let occurrences = [];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- Boot ----------
const configured = !firebaseConfig.apiKey.startsWith("YOUR_");
if (!configured) {
  $("setupNotice").classList.remove("hidden");
} else {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  renderLevels();
  onAuthStateChanged(auth, async (u) => {
    user = u;
    if (u) await loadEverything();
    renderAuth();
  });
}

function renderAuth() {
  const area = $("authArea");
  if (!user) {
    area.innerHTML = "";
    $("loginView").classList.remove("hidden");
    $("dashboard").classList.add("hidden");
    return;
  }
  area.innerHTML = `
    <div class="user-chip">
      ${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer" />` : ""}
      <span>${esc(user.displayName || user.email)}</span>
      <button id="logoutBtn" class="btn small">Sign out</button>
    </div>`;
  $("logoutBtn").onclick = () => signOut(auth);
  $("loginView").classList.add("hidden");
  $("dashboard").classList.remove("hidden");
}

$("loginBtn")?.addEventListener("click", async () => {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e) {
    alert("Sign-in failed: " + e.message);
  }
});

// ---------- Data ----------
function currentLocation() {
  if (userData.locationId === "custom" && userData.custom) {
    return { id: "custom", name: "Custom", ...userData.custom };
  }
  return PRESETS.find((p) => p.id === userData.locationId) || PRESETS[0];
}

async function loadEverything() {
  const uSnap = await getDoc(doc(db, "users", user.uid));
  if (uSnap.exists()) userData = { ...userData, ...uSnap.data() };
  const lSnap = await getDocs(query(collection(db, "fastLogs"), where("uid", "==", user.uid)));
  logs = lSnap.docs.map((d) => ({ docId: d.id, ...d.data() }));
  renderLocationOptions();
  renderAll();
}

async function saveUser(patch) {
  userData = { ...userData, ...patch };
  await setDoc(doc(db, "users", user.uid), userData, { merge: true });
}

// ---------- Derived data ----------
function computeOccurrences() {
  const loc = currentLocation();
  const today = todayInTz(loc.tz);
  const fastOcc = getOccurrences(loc, addDays(today, -14), 420);
  const customOcc = userData.customFasts.map((c) => ({
    id: `custom-${c.id}`, typeId: "custom", category: "Custom", name: c.name,
    date: c.date, customId: c.id, isCustom: true,
  }));
  occurrences = [...fastOcc, ...customOcc].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return { loc, today };
}

function isTracked(o) {
  return !userData.disabledTypes.includes(o.typeId);
}

function renderLocationOptions() {
  const sel = $("locationSelect");
  sel.innerHTML = PRESETS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
  sel.value = userData.locationId;
  const isCustom = userData.locationId === "custom";
  $("customLoc").classList.toggle("hidden", !isCustom);
  if (userData.custom) {
    $("latInput").value = userData.custom.lat;
    $("lonInput").value = userData.custom.lon;
    $("tzInput").value = userData.custom.tz;
  }
}

$("locationSelect").addEventListener("change", async (e) => {
  await saveUser({ locationId: e.target.value });
  renderLocationOptions();
  renderAll();
});

$("saveCustomLoc").addEventListener("click", async () => {
  const lat = parseFloat($("latInput").value);
  const lon = parseFloat($("lonInput").value);
  const tz = $("tzInput").value.trim();
  if (Number.isNaN(lat) || Number.isNaN(lon) || !tz) return alert("Enter latitude, longitude and a time zone.");
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz });
  } catch {
    return alert("Unknown time zone. Use the IANA name, e.g. America/Toronto.");
  }
  await saveUser({ locationId: "custom", custom: { lat, lon, tz } });
  renderAll();
});

// ---------- Rendering ----------
function renderAll() {
  if (!user) return;
  const { loc, today } = computeOccurrences();
  renderStats();
  renderLocationSummary(loc);
  renderFastSelect(loc, today);
  renderLevelSelect();
  renderUpcoming(loc, today);
  renderTypeToggles();
  renderCustom();
  renderHistory(loc);
  $("tzLabel").textContent = `${loc.name} · ${loc.tz}`;
}

function renderLocationSummary(loc) {
  $("locSummary").textContent = `Lat ${loc.lat.toFixed(4)}, Lon ${loc.lon.toFixed(4)} · ${loc.tz}`;
}

function renderStats() {
  const fasted = logs.filter((l) => l.status === "fasted");
  const year = String(new Date().getFullYear());
  const points = fasted.reduce((s, l) => s + (l.points || 0), 0);
  const ekLogs = logs.filter((l) => l.typeId === "ekadashi").sort((a, b) => (a.date < b.date ? 1 : -1));
  let streak = 0;
  for (const l of ekLogs) {
    if (l.status === "fasted") streak++;
    else break;
  }
  $("statTotal").textContent = fasted.length;
  $("statYear").textContent = fasted.filter((l) => l.date.startsWith(year)).length;
  $("statStreak").textContent = streak;
  $("statPoints").textContent = points;
}

function renderFastSelect(loc, today) {
  const sel = $("fastSelect");
  const from = addDays(today, -14);
  const to = addDays(today, 60);
  const opts = occurrences.filter((o) => (o.isCustom || isTracked(o)) && o.date >= from && o.date <= to);
  if (!opts.length) {
    sel.innerHTML = `<option value="">No fasts in this window. Check your list below.</option>`;
    return;
  }
  sel.innerHTML = opts
    .map((o) => `<option value="${esc(o.id)}">${esc(formatDay(o.date))} · ${esc(o.name)}</option>`)
    .join("");
  // default to the next upcoming fast
  const next = opts.find((o) => o.date >= today) || opts[opts.length - 1];
  sel.value = next.id;
}

function renderLevelSelect() {
  const sel = $("levelSelect");
  if (!sel.options.length) {
    sel.innerHTML = FAST_LEVELS.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join("");
    sel.value = "phalahar";
    sel.addEventListener("change", showLevelDesc);
  }
  showLevelDesc();
}

function showLevelDesc() {
  const lvl = FAST_LEVELS.find((l) => l.id === $("levelSelect").value);
  $("levelDesc").textContent = lvl ? lvl.desc : "";
}

function renderLevels() {
  $("levelsInfo").innerHTML = FAST_LEVELS.map(
    (l) => `<div class="level"><b>${esc(l.name)}</b> <span class="pill">${l.points} pts</span><p>${esc(l.desc)}</p></div>`
  ).join("");
}

function renderUpcoming(loc, today) {
  const list = $("upcomingList");
  const upcoming = occurrences
    .filter((o) => (o.isCustom || isTracked(o)) && o.date >= today)
    .slice(0, 40);
  if (!upcoming.length) {
    list.innerHTML = `<p class="muted">No upcoming fasts in your list.</p>`;
    return;
  }
  list.innerHTML = upcoming.map((o) => itemHtml(o, loc)).join("");
}

function itemHtml(o, loc) {
  const cls = o.isCustom ? "custom" : o.isEkadashi ? "ekadashi" : "festival";
  const logged = logs.find((l) => l.fastId === o.id);
  const badge = logged
    ? `<span class="badge ${logged.status === "fasted" ? "ok" : "no"}">${logged.status === "fasted" ? `Fasted · ${esc(logged.levelName)}` : "Not fasted"}</span>`
    : "";
  let times = "";
  if (o.fastFrom) {
    times = `<div class="times">
      <b>Fast from</b> sunrise ${formatTime(o.fastFrom, loc.tz)}
      ${o.tithiStart ? ` · Tithi: ${formatTime(o.tithiStart, loc.tz)} → ${formatTime(o.tithiEnd, loc.tz)}` : ""}
      <br/><b>Break fast (parana)</b> ${o.paranaFrom ? `from ${formatTime(o.paranaFrom, loc.tz)}` : ""}
      ${o.paranaBy ? ` until Dwadashi ends ${formatTime(o.paranaBy, loc.tz)}` : ""}
    </div>`;
  }
  const meta = o.isCustom ? "Custom fast" : `${esc(o.category)} · ${esc(o.paksha || "")} ${o.month ? "· " + esc(o.month) : ""}`;
  const removeBtn = o.isCustom
    ? `<button class="btn small danger" data-del-custom="${esc(o.customId)}">Delete</button>`
    : "";
  return `<div class="item ${cls}">
    <div>
      <div class="title">${esc(o.name)}${badge}</div>
      <div class="meta">${esc(formatDay(o.date))} · ${meta}</div>
      ${times}
    </div>
    <div class="actions">${removeBtn}</div>
  </div>`;
}

function renderTypeToggles() {
  const wrap = $("typeToggles");
  const groups = FAST_DEFS.map((d) => ({ id: d.id, name: d.name, desc: d.category }));
  wrap.innerHTML = groups
    .map((g) => `<label class="toggle">
      <input type="checkbox" data-type="${g.id}" ${isTracked({ typeId: g.id }) ? "checked" : ""} />
      <div>${esc(g.name)}<small>${esc(g.desc)}</small></div>
    </label>`)
    .join("");
  wrap.querySelectorAll("input[data-type]").forEach((cb) =>
    cb.addEventListener("change", async () => {
      const id = cb.dataset.type;
      const disabled = new Set(userData.disabledTypes);
      cb.checked ? disabled.delete(id) : disabled.add(id);
      await saveUser({ disabledTypes: [...disabled] });
      renderAll();
    })
  );
}

function renderCustom() {
  const list = $("customList");
  if (!userData.customFasts.length) {
    list.innerHTML = `<p class="muted small">No custom fasts yet.</p>`;
    return;
  }
  list.innerHTML = userData.customFasts
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((c) => `<div class="item custom">
      <div><div class="title">${esc(c.name)}</div><div class="meta">${esc(formatDay(c.date))}</div></div>
      <div class="actions"><button class="btn small danger" data-del-custom="${esc(c.id)}">Delete</button></div>
    </div>`)
    .join("");
}

function renderHistory(loc) {
  const list = $("historyList");
  const sorted = logs.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  if (!sorted.length) {
    list.innerHTML = `<p class="muted">Your logged fasts will appear here. Keep going!</p>`;
    return;
  }
  list.innerHTML = sorted
    .map((l) => `<div class="item ${l.status === "fasted" ? "ekadashi" : ""}">
      <div>
        <div class="title">${esc(l.name)}
          <span class="badge ${l.status === "fasted" ? "ok" : "no"}">${l.status === "fasted" ? "Fasted · " + esc(l.levelName) + " · " + l.points + " pts" : "Not fasted"}</span>
        </div>
        <div class="meta">${esc(formatDay(l.date))}</div>
      </div>
      <div class="actions"><button class="btn small danger" data-del-log="${esc(l.docId)}">Remove</button></div>
    </div>`)
    .join("");
}

// ---------- Actions ----------
async function submitLog(status) {
  const fastId = $("fastSelect").value;
  const occ = occurrences.find((o) => o.id === fastId);
  const msg = $("logMsg");
  if (!occ) {
    msg.className = "msg error";
    msg.textContent = "Please choose a fast first.";
    return;
  }
  const lvl = FAST_LEVELS.find((l) => l.id === $("levelSelect").value) || FAST_LEVELS[0];
  const entry = {
    uid: user.uid,
    fastId: occ.id,
    typeId: occ.typeId,
    name: occ.name,
    date: occ.date,
    status,
    levelId: status === "fasted" ? lvl.id : null,
    levelName: status === "fasted" ? lvl.name : null,
    points: status === "fasted" ? lvl.points : 0,
    loggedAt: new Date().toISOString(),
  };
  // One entry per fast: re-submitting overwrites the earlier choice.
  const docId = `${user.uid}__${occ.id}`;
  await setDoc(doc(db, "fastLogs", docId), entry);
  logs = logs.filter((l) => l.docId !== docId);
  logs.push({ docId, ...entry });
  msg.className = "msg";
  msg.textContent = status === "fasted"
    ? `Logged: ${occ.name} (${lvl.name}). +${lvl.points} merit points. Well done!`
    : `Logged: ${occ.name} as not fasted. Tomorrow is a new chance.`;
  renderAll();
}

$("submitFast").addEventListener("click", () => submitLog("fasted"));
$("submitNoFast").addEventListener("click", () => submitLog("not_fasted"));

$("addCustom").addEventListener("click", async () => {
  const name = $("customName").value.trim();
  const date = $("customDate").value;
  if (!name || !date) return alert("Enter a name and a date.");
  const entry = { id: String(Date.now()), name, date };
  await saveUser({ customFasts: [...userData.customFasts, entry] });
  $("customName").value = "";
  $("customDate").value = "";
  renderAll();
});

document.addEventListener("click", async (e) => {
  const delCustom = e.target.closest("[data-del-custom]");
  if (delCustom) {
    const id = delCustom.dataset.delCustom;
    await saveUser({ customFasts: userData.customFasts.filter((c) => c.id !== id) });
    return renderAll();
  }
  const delLog = e.target.closest("[data-del-log]");
  if (delLog) {
    await deleteDoc(doc(db, "fastLogs", delLog.dataset.delLog));
    logs = logs.filter((l) => l.docId !== delLog.dataset.delLog);
    renderAll();
  }
});
