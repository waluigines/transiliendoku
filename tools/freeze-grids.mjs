// Fige les grilles des 31 derniers jours dans data/frozen/AAAA-MM.json (un fichier par mois) et supprime les plus anciennes.
// À lancer AVANT build-stations.mjs : les archives ne changent plus quand les gares sont mises à jour.
import { readFile, writeFile, mkdir, readdir, unlink } from "node:fs/promises";
import { generateGrid, allDates, oldest } from "../js/game.js";

const dir = new URL("../data/frozen/", import.meta.url);
await mkdir(dir, { recursive: true });
const lo = oldest(), window = allDates();
const months = new Set((await readdir(dir)).filter(f => /^\d{4}-\d\d\.json$/.test(f)).map(f => f.slice(0, 7)));
window.forEach(d => months.add(d.slice(0, 7)));
const pick = ({ type, id, label, help }) => ({ type, id, label, help });
for (const m of [...months].sort()) {
  const file = new URL(`${m}.json`, dir), data = JSON.parse(await readFile(file, "utf8").catch(() => "{}"));
  let added = 0, purged = 0;
  for (const d of Object.keys(data)) if (d < lo) { delete data[d]; purged++; }                       // purge
  for (const d of window) if (d.startsWith(m) && !data[d]) { const g = generateGrid(d); data[d] = { rows: g.rows.map(pick), cols: g.cols.map(pick), ans: g.ans }; added++; }
  if (!Object.keys(data).length) { await unlink(file).catch(() => { }); console.log(m, "supprimé (hors fenêtre)"); continue; }
  if (added || purged) await writeFile(file, JSON.stringify(Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)))));
  console.log(m, `+${added} / -${purged}`);
}
