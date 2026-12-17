import RAW from "../data/stations.js";

export const START = "2026-12-01";   // date de la grille n°1
export const MAX_ERR = 3;
export const KEEP_DAYS = 31;   // seules les 31 dernières grilles (aujourd'hui inclus) sont conservées

export function norm(s) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-'’]/g, " ").trim();
}

// [nom, lignes Transilien, correspondances RER, correspondances métro, département, zone, latitude, longitude]
export const STATIONS = RAW.map(([name, l, r, m, dept, zone = "", lat = null, lon = null]) => ({
  name, key: norm(name), dept, lines: [...l], rer: [...r], metro: m ? m.split(" ") : [], zone: zone ? +zone : null, lat, lon
}));

// ---------- Critères ----------
const LINES = {
  H: "Paris-Nord → Pontoise, Persan-Beaumont, Luzarches", J: "Paris-Saint-Lazare → Pontoise, Mantes-la-Jolie, Ermont-Eaubonne",
  K: "Paris-Nord → Crépy-en-Valois", L: "Paris-Saint-Lazare → Versailles-Rive-Droite, Saint-Nom-la-Bretèche",
  N: "Paris-Montparnasse → Rambouillet, Mantes-la-Jolie", P: "Paris-Est → Meaux, Coulommiers, Provins",
  R: "Paris-Gare-de-Lyon → Melun, Montereau", U: "La Défense → La Verrière", V: "Versailles-Chantiers ↔ Massy-Palaiseau"
};
const DEPTS = { 75: "Paris", 77: "Seine-et-Marne", 78: "Yvelines", 91: "Essonne", 92: "Hauts-de-Seine", 93: "Seine-Saint-Denis", 94: "Val-de-Marne", 95: "Val-d'Oise" };

export const CRITERIA = [];
// Un critère n'est ajouté que s'il concerne au moins 3 gares (sinon il rendrait les grilles injouables)
const add = (type, id, label, help, test) => { if (STATIONS.filter(test).length >= 3) CRITERIA.push({ type, id, label, help, test }); };
for (const [k, v] of Object.entries(LINES)) add("line", "l" + k, `Ligne ${k}`, `Gares desservies par la ligne ${k} du Transilien (${v}).`, s => s.lines.includes(k));
for (const k of "ABCDE") add("rer", "r" + k, `Correspondance RER ${k}`, `Gares où l'on peut prendre le RER ${k} (correspondance avec une ligne Transilien).`, s => s.rer.includes(k));
add("rer", "rx", "Correspondance RER", "Gares en correspondance avec au moins une ligne de RER.", s => s.rer.length > 0);
add("metro", "mx", "Correspondance métro", "Gares en correspondance avec au moins une ligne du métro.", s => s.metro.length > 0);
const metroCount = {};
STATIONS.forEach(s => s.metro.forEach(l => metroCount[l] = (metroCount[l] || 0) + 1));
for (const [l, n] of Object.entries(metroCount)) if (n >= 3) add("metro", "m" + l, `Correspondance métro ${l}`, `Gares en correspondance avec la ligne ${l} du métro.`, s => s.metro.includes(l));
add("misc", "x", "2 lignes Transilien ou plus", "Gares desservies par au moins deux lignes Transilien (H, J, K, L, N, P, R, U, V).", s => s.lines.length > 1);
add("misc", "n", "Aucune correspondance RER ni métro", "Gares sans correspondance avec le RER ni avec le métro.", s => !s.rer.length && !s.metro.length);
add("misc", "x1", "Desservie par une seule ligne", "Gares desservies par une seule ligne Transilien.", s => s.lines.length === 1);
add("rer", "rc2", "Correspondance avec 2 RER ou +", "Gares en correspondance avec au moins deux lignes de RER.", s => s.rer.length >= 2);
add("metro", "mc2", "Correspondance avec 2 lignes de métro ou +", "Gares en correspondance avec au moins deux lignes de métro.", s => s.metro.length >= 2);
for (let z = 1; z <= 5; z++) add("zone", "z" + z, `En zone ${z}`, `Gares situées en zone tarifaire ${z}.`, s => s.zone === z);
add("zone", "z4p", "En zone 4 ou +", "Gares situées en zone tarifaire 4 ou 5.", s => s.zone >= 4);
// Points cardinaux : par rapport aux limites de Paris intra-muros
add("geo", "gw", "À l'ouest de Paris", "Gares situées plus à l'ouest que Paris (longitude inférieure à 2,22° E).", s => s.lon != null && s.lon < 2.22);
add("geo", "ge", "À l'est de Paris", "Gares situées plus à l'est que Paris (longitude supérieure à 2,47° E).", s => s.lon != null && s.lon > 2.47);
add("geo", "gn", "Au nord de Paris", "Gares situées plus au nord que Paris (latitude supérieure à 48,90° N).", s => s.lat != null && s.lat > 48.90);
add("geo", "gs", "Au sud de Paris", "Gares situées plus au sud que Paris (latitude inférieure à 48,815° N).", s => s.lat != null && s.lat < 48.815);
for (const [k, v] of Object.entries(DEPTS)) add("dept", "d" + k, `${v} (${k})`, `Gares situées dans le département ${v} (${k}).`, s => s.dept === k);
add("name", "s", "Nom : « Saint… »", "Le nom de la gare commence par « Saint ».", s => s.key.startsWith("saint "));
add("name", "sur", "Nom : « …-sur-… »", "Le nom de la gare contient « -sur- ».", s => s.key.includes(" sur "));
const letters = {};
STATIONS.forEach(s => letters[s.key[0]] = (letters[s.key[0]] || 0) + 1);
for (const [l, n] of Object.entries(letters)) if (n >= 8 && l !== "s") {
  const L = l.toUpperCase();
  add("name", "a" + l, `Nom commençant par ${L}`, `Le nom de la gare commence par la lettre ${L} (accents ignorés).`, s => s.key[0] === l);
}

// ---------- Génération déterministe d'une grille à partir de la date ----------
function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(arr, rand) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
const answersOf = (r, c) => STATIONS.filter(s => r.test(s) && c.test(s)).map(s => s.name);

// Le jeu porte surtout sur les lignes : au moins 2 critères « ligne » sur 6, et au plus 2 de chaque autre type
function balanced(p) {
  const c = {}; p.forEach(x => c[x.type] = (c[x.type] || 0) + 1);
  return (c.line || 0) >= 2 && Object.entries(c).every(([t, n]) => t === "line" || n <= 2);
}
// Vérifie qu'on peut remplir les 9 cases avec 9 gares toutes différentes
function solvable(a, i = 0, used = new Set()) {
  if (i === 9) return true;
  return a[i].some(n => !used.has(n) && (used.add(n), solvable(a, i + 1, used) || (used.delete(n), false)));
}

export function generateGrid(date) {
  const rand = rng(hash(date));
  for (const min of [4, 3, 2, 1]) for (let t = 0; t < 3000; t++) {
    const p = shuffle(CRITERIA, rand).slice(0, 6);
    if (!balanced(p)) continue;
    const rows = p.slice(0, 3), cols = p.slice(3);
    const ans = rows.flatMap(r => cols.map(c => answersOf(r, c)));
    if (ans.every(a => a.length >= min) && solvable(ans)) return { rows, cols, ans, min };
  }

  // Dernier recours garanti : on utilise les critères les plus larges et on
  // autorise des répétitions de critères plutôt que d'abandonner la journée.
  const fallbackLines = ["H", "J", "R"].map(k => CRITERIA.find(c => c.id === "l" + k)).filter(Boolean);
  const fallbackDepts = ["75", "77", "92"].map(k => CRITERIA.find(c => c.id === "d" + k)).filter(Boolean);
  if (fallbackLines.length === 3 && fallbackDepts.length === 3) {
    const rows = fallbackLines, cols = fallbackDepts;
    const ans = rows.flatMap(r => cols.map(c => answersOf(r, c)));
    if (solvable(ans)) return { rows, cols, ans, min: 0 };
  }

  const broad = CRITERIA.find(c => c.id === "rx") ?? CRITERIA[0];
  const rows = [broad, broad, broad], cols = [broad, broad, broad];
  const ans = rows.flatMap(r => cols.map(c => answersOf(r, c)));
  return { rows, cols, ans, min: 0 };
}
// Grilles figées : un fichier par mois (data/frozen/AAAA-MM.json), chargé à la demande.
// Une grille figée dont une réponse n'existe plus dans stations.js est ignorée (elle est regénérée).
const cache = {}, known = new Set(STATIONS.map(s => s.name));
const frozenMonth = m => cache[m] ??= fetch(`data/frozen/${m}.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}));
export async function getGrid(date) {
  const f = (await frozenMonth(date.slice(0, 7)))[date];
  return f && f.ans.flat().every(n => known.has(n)) ? f : generateGrid(date);
}

// ---------- Dates & sauvegarde ----------
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
export const dayNumber = d => Math.round((Date.parse(d) - Date.parse(START)) / 864e5) + 1;
// Plus ancienne date conservée : il y a KEEP_DAYS - 1 jours (ou START si le jeu est plus récent)
export function oldest() {
  const d = new Date(today() + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - (KEEP_DAYS - 1));
  const s = d.toISOString().slice(0, 10); return s > START ? s : START;
}
// Dates jouables, de la plus récente à la plus ancienne
export function allDates() {
  const out = [], lo = oldest();
  for (let d = new Date(today() + "T12:00:00Z"); d.toISOString().slice(0, 10) >= lo; d.setUTCDate(d.getUTCDate() - 1)) out.push(d.toISOString().slice(0, 10));
  return out;
}
// Supprime du navigateur les parties plus anciennes que la fenêtre
export function purgeOld() {
  try {
    const lo = oldest();
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const m = /^transiliendoku:(\d{4}-\d\d-\d\d)$/.exec(localStorage.key(i));
      if (m && m[1] < lo) localStorage.removeItem(localStorage.key(i));
    }
  } catch { }
}

const key = d => "transiliendoku:" + d;
const streakKey = "transiliendoku:streak";
const previousDate = d => {
  const previous = new Date(d + "T12:00:00Z");
  previous.setUTCDate(previous.getUTCDate() - 1);
  return previous.toISOString().slice(0, 10);
};

export function load(d) {
  try { const s = JSON.parse(localStorage.getItem(key(d))); if (s && s.cells) return s; } catch { }
  return { cells: Array(9).fill(null), rej: Array.from({ length: 9 }, () => []), err: 0 };
}
export function save(d, s) { try { localStorage.setItem(key(d), JSON.stringify(s)); } catch { } }
export const status = s => s.gaveUp || s.err >= MAX_ERR ? "lost" : s.cells.every(Boolean) ? "won" : "playing";

function validDate(d) {
  if (typeof d !== "string" || !/^\d{4}-\d\d-\d\d$/.test(d)) return false;
  const time = Date.parse(d + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === d;
}

function legacyStreak() {
  const limit = oldest();
  let date = today();
  if (status(load(date)) === "playing") date = previousDate(date);
  let count = 0, lastDate = null;
  while (date >= limit && status(load(date)) !== "playing") {
    count++;
    lastDate ??= date;
    date = previousDate(date);
  }
  return { count, lastDate };
}

function readStreak() {
  let raw;
  try { raw = localStorage.getItem(streakKey); } catch (error) {
    console.error("Impossible de lire la série enregistrée.", error);
    return { count: 0, lastDate: null };
  }
  if (raw !== null) {
    try {
      const saved = JSON.parse(raw);
      if (Number.isInteger(saved.count) && saved.count > 0 && validDate(saved.lastDate)) return saved;
      console.warn("La série enregistrée est invalide, tentative de récupération depuis les grilles.");
    } catch (error) {
      console.warn("La série enregistrée est illisible, tentative de récupération depuis les grilles.", error);
    }
  }

  const migrated = legacyStreak();
  if (migrated.count) {
    try { localStorage.setItem(streakKey, JSON.stringify(migrated)); } catch (error) {
      console.error("Impossible d’enregistrer la série récupérée.", error);
    }
  }
  return migrated;
}

// Record completion against the date of the grid, not the page currently open.
export function recordStreak(date) {
  if (!validDate(date)) throw new TypeError("La date de la grille est invalide.");
  const current = readStreak();
  if (current.lastDate && date <= current.lastDate) return;

  const next = {
    count: current.lastDate === previousDate(date) ? current.count + 1 : 1,
    lastDate: date
  };
  try { localStorage.setItem(streakKey, JSON.stringify(next)); } catch (error) {
    console.error("Impossible d’enregistrer la série.", error);
  }
}

// Keep yesterday's streak visible until today's grid is completed.
export function streak() {
  const saved = readStreak();
  const date = today();
  return saved.lastDate === date || saved.lastDate === previousDate(date) ? saved.count : 0;
}
