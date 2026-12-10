// Génère data/stations.js depuis l'API Explore d'Île-de-France Mobilités (jeu « arrets-lignes », licence ODbL).
// Usage : node tools/build-stations.mjs            (Node 18+)
//         node tools/build-stations.mjs --inspect  (affiche modes et exemples pour déboguer les noms de champs)
import { writeFile, readFile } from "node:fs/promises";

const BASE = "https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/arrets-lignes";
const TRANSILIEN = ["H", "J", "K", "L", "N", "P", "R", "U", "V"], RER = ["A", "B", "C", "D", "E"];
const METRO_RADIUS = 250, RER_RADIUS = 400, SAME_NAME_RADIUS = 300; // en mètres

const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-'’]/g, " ").trim();
const get = (r, ...keys) => { for (const k of keys) if (r[k] != null && r[k] !== "") return r[k]; };
const coords = r => { const g = r.pointgeo ?? r.geo_point_2d; return g ? [g.lat ?? g[1], g.lon ?? g[0]] : [+r.stop_lat, +r.stop_lon]; };
const dist = (a, b) => {
  const R = 6371000, rad = Math.PI / 180, dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h));
};

async function api(path, params = {}) {
  const url = `${BASE}/${path}?${new URLSearchParams(params)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url}\n${await res.text()}`);
  return res.json();
}

const modes = (await api("records", { group_by: "mode", limit: 100 })).results.map(r => r.mode);
const railMode = modes.find(m => /rail|train|ferr/i.test(m)), metroMode = modes.find(m => /m[ée]tro/i.test(m));
console.log("Modes trouvés :", modes.join(", "), "→ rail =", railMode, "| métro =", metroMode);
if (!railMode || !metroMode) console.warn("⚠ Mode ferré ou métro non reconnu : ajustez les expressions railMode/metroMode.");

const modeClause = [railMode, metroMode].filter(Boolean).map(m => `mode="${m}"`).join(" or ");
let rows;
try { rows = await api("exports/json", { where: modeClause }); }
catch (e) { console.warn("Filtre serveur refusé, téléchargement complet…\n", e.message); rows = await api("exports/json"); }
if (process.argv.includes("--inspect")) {
  console.log("Exemple (rail) :", rows.find(r => get(r, "shortname") === "H"));
  console.log("Exemple (métro) :", rows.find(r => get(r, "mode") === metroMode));
  process.exit(0);
}

const R = rows.map(r => ({
  line: String(get(r, "shortname", "route_short_name") ?? "").trim().toUpperCase(), mode: get(r, "mode"),
  id: get(r, "stop_id"), name: get(r, "stop_name"), pos: coords(r), insee: String(get(r, "code_insee") ?? "")
})).filter(r => r.id && r.name && !r.pos.some(Number.isNaN));
const rail = R.filter(r => r.mode === railMode), metro = R.filter(r => r.mode === metroMode);
const tr = rail.filter(r => TRANSILIEN.includes(r.line)), rer = rail.filter(r => RER.includes(r.line));

// 1 gare = 1 identifiant d'arrêt ; on fusionne les doublons de même nom très proches
const byId = new Map();
for (const r of tr) {
  const s = byId.get(r.id) ?? { id: r.id, name: r.name, pos: r.pos, lines: new Set(), dept: r.insee.slice(0, 2) };
  s.lines.add(r.line); byId.set(r.id, s);
}
const stations = [];
for (const s of byId.values()) {
  const twin = stations.find(t => norm(t.name) === norm(s.name) && dist(t.pos, s.pos) < SAME_NAME_RADIUS);
  if (twin) { s.lines.forEach(l => twin.lines.add(l)); twin.ids.add(s.id); } else stations.push({ ...s, ids: new Set([s.id]) });
}

const overrides = JSON.parse(await readFile(new URL("./overrides.json", import.meta.url), "utf8").catch(() => "{}"));
const out = [];
for (const s of stations) {
  if ((overrides.exclude ?? []).includes(s.name)) continue;
  const rerLines = new Set(rer.filter(r => s.ids.has(r.id) || (norm(r.name) === norm(s.name) && dist(r.pos, s.pos) < RER_RADIUS)).map(r => r.line));
  const metroLines = new Set(metro.filter(r => dist(r.pos, s.pos) < METRO_RADIUS).map(r => r.line));
  const o = overrides[s.name] ?? {};
  out.push([s.name, [...s.lines].sort().join(""), o.rer ?? [...rerLines].sort().join(""), o.metro ?? [...metroLines].sort((a, b) => a.localeCompare(b, "fr", { numeric: true })).join(" "), s.dept]);
}
out.sort((a, b) => a[0].localeCompare(b[0], "fr"));

console.log("\nGares par ligne :");
for (const l of TRANSILIEN) console.log(`  ${l} : ${out.filter(s => s[1].includes(l)).length}`);
console.log(`Total : ${out.length} gares, dont ${out.filter(s => s[3]).length} avec correspondance métro (à relire) et ${out.filter(s => s[2]).length} avec RER.`);
console.log("Gares avec correspondance métro :", out.filter(s => s[3]).map(s => `${s[0]} [${s[3]}]`).join(" ; "));
if (out.some(s => !/^\d\d$/.test(s[4]))) console.warn("⚠ Département manquant pour certaines gares : vérifiez le champ code_insee (--inspect).");

const header = `// Généré le ${new Date().toISOString().slice(0, 10)} par tools/build-stations.mjs — NE PAS ÉDITER À LA MAIN (utiliser tools/overrides.json).\n// Source : Île-de-France Mobilités, « Arrêts et lignes associées », licence ODbL.\n// Ligne = [nom, lignes Transilien, correspondances RER, correspondances métro (séparées par des espaces), département]\n`;
await writeFile(new URL("../data/stations.js", import.meta.url), header + "export default [\n" + out.map(r => JSON.stringify(r)).join(",\n") + "\n];\n");
