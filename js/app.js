import { STATIONS, MAX_ERR, oldest, purgeOld, getGrid, norm, today, dayNumber, load, save, status } from "./game.js";

const $ = s => document.querySelector(s), dlg = $("#dlg"), body = $("#body");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const open = html => { body.innerHTML = html; if (!dlg.open) dlg.showModal(); };
const fmt = d => new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
let date, grid, st, routeId = 0;

async function route() {
  const id = ++routeId, h = location.hash.slice(1);
  const d = /^\d{4}-\d\d-\d\d$/.test(h) && h >= oldest() && h <= today() ? h : today();
  const g = await getGrid(d);
  if (id !== routeId) return;           // une navigation plus récente a pris le relais
  date = d; grid = g; st = load(d);
  $("#msg").textContent = "";
  render();
}

// Icônes : lettre de la ligne Transilien, « RER A », « M 14 »… (critères génériques sans lettre)
function head(c) {
  const b = document.createElement("button"); b.className = "head";
  const sfx = c.id.slice(1);
  const icon = c.type === "line"
    ? `<span class="criterion-icon line-${esc(sfx)}" aria-hidden="true">${esc(sfx)}</span>`
    : c.type === "rer"
      ? `<span class="criterion-icon rer" aria-hidden="true">RER${/^[A-E]$/.test(sfx) ? " " + sfx : ""}</span>`
      : c.type === "metro"
        ? `<span class="criterion-icon metro" aria-hidden="true">M${/^\d+B?$/.test(sfx) ? " " + sfx : ""}</span>`
        : "";
  b.innerHTML = `${icon}<span>${esc(c.label)}</span>`;
  b.onclick = () => open(`<h2>${esc(c.label)}</h2><p>${esc(c.help)}</p>`); return b;
}

function render() {
  const over = status(st) !== "playing", used = new Set(st.cells.filter(Boolean));
  $("#info").textContent = `Grille n°${dayNumber(date)} · ${fmt(date)}`;
  $("#lives").innerHTML = Array.from({ length: MAX_ERR }, (_, i) => `<span class="life ${i < MAX_ERR - st.err ? "life-active" : "life-used"}" aria-hidden="true"></span>`).join("") + `<span class="sr-only">${MAX_ERR - st.err} vie(s) restante(s)</span>`;
  $("#b-end").hidden = !over;
  $("#b-giveup").hidden = over;
  const g = $("#grid"); g.replaceChildren(document.createElement("div"), ...grid.cols.map(head));
  grid.rows.forEach((r, ri) => {
    g.append(head(r));
    for (let ci = 0; ci < 3; ci++) {
      const i = ri * 3 + ci, b = document.createElement("button");
      b.className = "cell" + (st.cells[i] ? " ok" : over ? " miss" : "");
      b.textContent = st.cells[i];
      if (!st.cells[i]) {   // nombre de réponses encore possibles dans la case
        const n = over ? grid.ans[i].length : grid.ans[i].filter(a => !used.has(a)).length;
        //b.insertAdjacentHTML("beforeend", `<span class="candidate-count" title="Réponses possibles">${n}</span>`);
      }
      b.dataset.cell = String(i);
      b.disabled = !over && !!st.cells[i];
      b.onclick = () => over ? answers(i) : search(i);
      g.append(b);
    }
  });
}

// Classement des suggestions : nom exact, puis début du nom, puis début d'un mot, puis le reste
const rank = (s, k) => s.key === k ? 0 : s.key.startsWith(k) ? 1 : s.key.split(" ").some(w => w.startsWith(k)) ? 2 : 3;

function search(i) {
  open(`<h2 id="h"></h2><input id="q" type="search" placeholder="Nom de la gare…" autocomplete="off"><ul id="res"></ul>`);
  const used = new Set(st.cells.filter(Boolean)), q = $("#q"), ul = $("#res"), h = $("#h");
  const pool = STATIONS.filter(s => !used.has(s.name) && !st.rej[i].includes(s.name));
  let matches = [], sel = 0;
  const mark = () => [...ul.children].forEach((li, j) => li.classList.toggle("sel", j === sel));
  q.oninput = () => {
    const k = norm(q.value); ul.replaceChildren(); matches = []; sel = 0;
    if (!k) return;
    matches = pool.filter(s => s.key.includes(k)).sort((a, b) => rank(a, k) - rank(b, k) || a.name.localeCompare(b.name, "fr")).slice(0, 30);
    matches.forEach(s => { const li = document.createElement("li"); li.textContent = s.name; li.onclick = () => pick(i, s.name); ul.append(li); });
    mark();
  };
  q.onkeydown = e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!matches.length) return;
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length; mark(); ul.children[sel].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && matches[sel]) pick(i, matches[sel].name);
  };
  const remaining = grid.ans[i].filter(name => !used.has(name) && !st.rej[i].includes(name)).length;
  h.textContent = `${remaining} station${remaining > 1 ? "s" : ""} restante${remaining > 1 ? "s" : ""}`;
  q.focus();
}

function pick(i, name) {
  dlg.close();
  const good = grid.ans[i].includes(name);
  if (good) st.cells[i] = name;
  else { st.err++; st.rej[i].push(name); }
  save(date, st);
  render();
  if (!good) {
    const cell = [...$("#grid").querySelectorAll(".cell")].find(b => b.dataset.cell === String(i));
    if (cell) { cell.classList.add("wrong"); setTimeout(() => cell.classList.remove("wrong"), 650); }
  }
  if (status(st) !== "playing") end();
}

function answers(i) {
  const [r, c] = [grid.rows[Math.floor(i / 3)], grid.cols[i % 3]];
  open(`<h2>${esc(r.label)} et ${esc(c.label)}</h2><p>${grid.ans[i].length} réponse(s) possible(s)</p><ul class="plain">${grid.ans[i].map(n => `<li${n === st.cells[i] ? ' class="mine"' : ""}>${esc(n)}</li>`).join("")}</ul>`);
}

function end() {
  const won = status(st) === "won", n = dayNumber(date);
  const squares = [0, 1, 2].map(r => [0, 1, 2].map(c => st.cells[r * 3 + c] ? "🟩" : "⬛").join("")).join("\n");
  const text = `Transiliendoku #${n}\n${squares}\n${"❤️".repeat(Math.max(0, MAX_ERR - st.err))}${"🖤".repeat(Math.min(MAX_ERR, st.err))}\n${location.href.split("#")[0]}`;
  open(`<h2>${won ? "Grille complétée 🎉" : st.gaveUp ? "Partie abandonnée" : "Plus de vies 😞"}</h2><p>${st.cells.filter(Boolean).length}/9 cases, ${st.err} erreur(s).</p><p>Cliquez sur les cases de la grille pour voir les réponses possibles.</p><button id="share">Copier le résultat</button>`);
  $("#share").onclick = async e => {
    try { await navigator.clipboard.writeText(text); e.target.textContent = "Copié !"; }
    catch { e.target.textContent = "Copie impossible"; }
  };
}

$("#b-giveup").onclick = () => {
  open(`<h2>Abandonner la partie ?</h2><p>Les réponses possibles de chaque case seront affichées.</p><div class="archive-actions"><button id="yes">Abandonner</button><button id="no">Continuer</button></div>`);
  $("#no").onclick = () => dlg.close();
  $("#yes").onclick = () => { dlg.close(); st.gaveUp = true; save(date, st); render(); end(); };
};
$("#b-rules").onclick = () => open(`<h2>Règles du jeu</h2>
  <ul class="rules">
    <li>Le but du jeu est de remplir les 9 cases avec des gares des transiliens du réseau IDFM qui correspondent à la fois au critère de la ligne et à celui de la colonne.</li>
    <li>Vous n'avez droit qu'à ${MAX_ERR} erreurs dans une partie.</li>
    <li>Une gare placée dans la grillene peut être utilisée qu'une seule fois, elle ne peut être ni modifiée ni réutilisée ailleurs.</li>
    <li>Vous disposez de ${MAX_ERR} erreurs. Une gare refusée devient rouge pendant un instant et reste exclue uniquement de cette case.</li>
    <li>Appuyez sur une catégorie si elle n'est pas claire pour lire son explication.</li>
    <li>À la fin de la partie, vous pouvez cliquer sur les cases pour consulter les réponses possibles.</li>
    <li>Une nouvelle grille paraît chaque jour, les jours précédents restent accessibles dans les archives (seules les archives des 30 derniers jours sont disponibles).</li>
  </ul>`);
$("#b-end").onclick = end;
$("#x").onclick = () => dlg.close();
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
addEventListener("hashchange", route);
purgeOld();
route();
