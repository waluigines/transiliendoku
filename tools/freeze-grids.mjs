// Fige les grilles de toutes les dates jusqu'à aujourd'hui (data/frozen.js), pour que les archives
// ne changent plus quand data/stations.js est mis à jour. À lancer AVANT build-stations.mjs.
import { writeFile } from "node:fs/promises";
import FROZEN from "../data/frozen.js";
import { generateGrid, allDates } from "../js/game.js";

const out = { ...FROZEN };
for (const d of allDates()) if (!out[d]) {
  const g = generateGrid(d), pick = ({ type, id, label, help }) => ({ type, id, label, help });
  out[d] = { rows: g.rows.map(pick), cols: g.cols.map(pick), ans: g.ans };
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(new URL("../data/frozen.js", import.meta.url), "// Grilles figées par tools/freeze-grids.mjs\nexport default " + JSON.stringify(sorted) + ";\n");
console.log(Object.keys(sorted).length, "grilles figées");
