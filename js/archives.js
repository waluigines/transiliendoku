import { today, dayNumber, allDates, load, status, purgeOld, streak } from "./game.js";
import { formatDate } from "./shared.js";
import { $, renderLayout, streakBadge } from "./ui.js";

renderLayout("archives");
const CHIP = { won: "Gagnée", lost: "Perdue", started: "En cours", new: "À jouer" };

function draw() {
  const series = streak();
  $("#header-streak").innerHTML = series ? streakBadge(series) : "";
  const dates = allDates(); let won = 0;
  $("#list").innerHTML = dates.map(d => {
    const s = load(d), n = s.cells.filter(Boolean).length, x = status(s);
    const k = x === "playing" ? (n || s.err ? "started" : "new") : x;
    if (k === "won") won++;
    const detail = k === "new" ? "Pas encore jouée" : `${n}/9 cases · ${s.err} erreur${s.err > 1 ? "s" : ""}${s.gaveUp ? " · abandonnée" : ""}`;
    return `<li><a class="arch-item ${k}" href="index.html#${d}"><span class="arch-no">n°${dayNumber(d)}</span><span class="arch-main"><strong>${formatDate(d, { weekday: "long", day: "numeric", month: "long" })}${d === today() ? ' <em>Aujourd\'hui</em>' : ""}</strong><small>${detail}</small></span><span class="chip ${k}">${CHIP[k]}</span></a></li>`;
  }).join("");
  $("#sum").textContent = `${dates.length} grille${dates.length > 1 ? "s" : ""} disponible${dates.length > 1 ? "s" : ""} · ${won} gagnée${won > 1 ? "s" : ""}`;
}

purgeOld();
draw();
