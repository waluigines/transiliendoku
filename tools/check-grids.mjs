// Contrôle de faisabilité : node tools/check-grids.mjs [nombre de jours]
// Chaque grille est générée avec un appariement garanti (9 gares différentes possibles). 
// Ce script signale les jours où le générateur a dû accepter des cases à 1 seule réponse (min=1) ou le plan de secours (min=0).
import { generateGrid, STATIONS, CRITERIA } from "../js/game.js";
import { addDays } from "../js/shared.js";
const N = +process.argv[2] || 365, stats = {}, start = "2026-12-10";
for (let i = 0; i < N; i++) {
  const date = addDays(start, i), g = generateGrid(date);
  stats[g.min] = (stats[g.min] || 0) + 1;
  if (g.min < 2) console.log(date, "min =", g.min, "|", [...g.rows, ...g.cols].map(c => c.label).join(" / "));
}
console.log(`${STATIONS.length} gares, ${CRITERIA.length} critères. Grilles par minimum de réponses par case :`, stats);
