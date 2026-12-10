import { STATIONS, MAX_ERR, START, makeGrid, norm, today, dayNumber, allDates, load, save, status } from "./game.js";

const $ = s => document.querySelector(s), dlg = $("#dlg"), body = $("#body");
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const open = html => { body.innerHTML = html; if (!dlg.open) dlg.showModal(); };
const fmt = d => new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
let date, grid, st;

function route() {
  const h = location.hash.slice(1);
  date = /^\d{4}-\d\d-\d\d$/.test(h) && h >= START && h <= today() ? h : today();
  grid = makeGrid(date); st = load(date); $("#msg").textContent = ""; render();
}

function head(c) {
  const b = document.createElement("button"); b.className = "head";
  const icon = c.type === "line"
    ? `<span class="criterion-icon line-${esc(c.id.slice(1))}" aria-hidden="true">${esc(c.id.slice(1))}</span>`
    : c.type === "rer"
      ? `<span class="criterion-icon rer" aria-hidden="true">RER ${esc(c.id === "rx" ? "" : c.id.slice(1))}</span>`
      : c.type === "metro"
        ? `<span class="criterion-icon metro" aria-hidden="true">M${esc(c.id === "mx" ? "" : c.id.slice(1))}</span>`
        : "";
  b.innerHTML = `${icon}<span>${esc(c.label)}</span>`;
  b.onclick = () => open(`<h2>${esc(c.label)}</h2><p>${esc(c.help)}</p>`); return b;
}

function render() {
  const over = status(st) !== "playing";
  $("#info").textContent = `Grille n°${dayNumber(date)} · ${fmt(date)}`;
  $("#lives").innerHTML = Array.from({ length: MAX_ERR }, (_, i) =>
    `<span class="life ${i < MAX_ERR - st.err ? "life-active" : "life-used"}" aria-hidden="true"></span>`
  ).join("") + `<span class="sr-only">${MAX_ERR - st.err} vie(s) restante(s)</span>`;
  $("#b-end").hidden = !over;
  const g = $("#grid"); g.replaceChildren(document.createElement("div"), ...grid.cols.map(head));
  grid.rows.forEach((r, ri) => {
    g.append(head(r));
    for (let ci = 0; ci < 3; ci++) {
      const i = ri * 3 + ci, b = document.createElement("button");
      b.className = "cell" + (st.cells[i] ? " ok" : over ? " miss" : ""); b.textContent = st.cells[i] || (over ? "?" : "+");
      b.dataset.cell = String(i);
      if (!st.cells[i] && !over) {
        const used = new Set(st.cells.filter(Boolean));
        const remaining = grid.ans[i].filter(name => !used.has(name) && !st.rej[i].includes(name)).length;
        b.innerHTML = `<span class="cell-plus">+</span><span class="candidate-count" title="${remaining} réponse(s) possible(s)">${remaining}</span>`;
      }
      b.disabled = !over && !!st.cells[i];
      b.onclick = () => over ? answers(i) : search(i);
      g.append(b);
    }
  });
}

function search(i) {
  const [r, c] = [grid.rows[Math.floor(i / 3)], grid.cols[i % 3]];
  open(`<h2>${esc(r.label)} × ${esc(c.label)}</h2><input id="q" type="search" placeholder="Nom de la gare…" autocomplete="off"><ul id="res"></ul>`);
  const used = new Set(st.cells.filter(Boolean)), q = $("#q"), ul = $("#res");
  const pool = STATIONS.filter(s => !used.has(s.name) && !st.rej[i].includes(s.name));
  const list = () => {
    const k = norm(q.value); ul.replaceChildren();
    if (k) pool.filter(s => s.key.includes(k)).slice(0, 30).forEach(s => { const li = document.createElement("li"); li.textContent = s.name; li.onclick = () => pick(i, s.name); ul.append(li); });
  };
  q.oninput = list; q.onkeydown = e => { if (e.key === "Enter" && ul.firstElementChild) ul.firstElementChild.click(); };
  q.focus();
}

function pick(i, name) {
  dlg.close();
  if (grid.ans[i].includes(name)) { st.cells[i] = name; $("#msg").textContent = `✅ ${name}`; }
  else {
    st.err++; st.rej[i].push(name); $("#msg").textContent = `❌ ${name} ne correspond pas (${MAX_ERR - st.err} erreur(s) restante(s))`;
  }
  save(date, st); render();
  if (!grid.ans[i].includes(name)) {
    const cell = [...$("#grid").querySelectorAll(".cell")].find(b => b.dataset.cell === String(i));
    if (cell) { cell.classList.add("wrong"); setTimeout(() => cell.classList.remove("wrong"), 650); }
  }
  if (status(st) !== "playing") end();
}

function answers(i) {
  const [r, c] = [grid.rows[Math.floor(i / 3)], grid.cols[i % 3]];
  open(`<h2>${esc(r.label)} × ${esc(c.label)}</h2><p>${grid.ans[i].length} réponse(s) possible(s)</p><ul class="plain">${grid.ans[i].map(n => `<li${n === st.cells[i] ? ' class="mine"' : ""}>${esc(n)}</li>`).join("")}</ul>`);
}

function end() {
  const won = status(st) === "won", n = dayNumber(date);
  const squares = [0, 1, 2].map(r => [0, 1, 2].map(c => st.cells[r * 3 + c] ? "🟩" : "⬛").join("")).join("\n");
  const text = `Transiliendoku #${n}\n${squares}\n${"❤️".repeat(MAX_ERR - st.err)}${"🖤".repeat(st.err)}\n${location.href.split("#")[0]}`;
  open(`<h2>${won ? "Grille complétée 🎉" : "Plus de vies 😞"}</h2><p>${st.cells.filter(Boolean).length}/9 cases, ${st.err} erreur(s).</p><p>Cliquez sur les cases de la grille pour voir les réponses possibles.</p><button id="share">Copier le résultat</button>`);
  $("#share").onclick = async e => { try { await navigator.clipboard.writeText(text); e.target.textContent = "Copié !"; } catch { e.target.textContent = "Copie impossible"; } };
}

function archives() {
  open(`<h2>Archives</h2><ul class="plain arch">${allDates().map(d => {
    const s = load(d), x = status(s), ic = x === "won" ? "✅" : x === "lost" ? "❌" : (s.err || s.cells.some(Boolean)) ? "⏳" : "";
    return `<li><a href="#${d}">n°${dayNumber(d)} · ${fmt(d)}</a> ${ic}</li>`;
  }).join("")}</ul><div class="archive-actions"><button id="export-save">Exporter mes parties</button><button id="import-save">Importer une sauvegarde</button><input id="import-file" type="file" accept="application/json" hidden></div>`);
  $("#export-save").onclick = exportSave;
  $("#import-save").onclick = () => $("#import-file").click();
  $("#import-file").onchange = importSave;
}

function exportSave() {
  const games = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith("transiliendoku:")) {
      games[k] = localStorage.getItem(k);
    }
  }
  const backup = { app: "Transiliendoku", version: 1, exportedAt: new Date().toISOString(), games };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = `transiliendoku-save-${today()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importSave(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    if (backup.app !== "Transiliendoku" || !backup.games || typeof backup.games !== "object") throw new Error("Format invalide");
    let count = 0;
    for (const [k, value] of Object.entries(backup.games)) {
      if (!k.startsWith("transiliendoku:") || typeof value !== "string") continue;
      const state = JSON.parse(value);
      if (!Array.isArray(state.cells) || state.cells.length !== 9 || !Array.isArray(state.rej)) continue;
      localStorage.setItem(k, value); count++;
    }
    open(`<h2>Sauvegarde importée</h2><p>${count} partie(s) restaurée(s).</p>`);
  } catch {
    open(`<h2>Import impossible</h2><p>Le fichier sélectionné n'est pas une sauvegarde Transiliendoku valide.</p>`);
  }
}

$("#b-rules").onclick = () => open(`<h2>Règles du jeu</h2><ol class="rules"><li>Chaque ligne et chaque colonne indiquent un critère. Une gare est correcte si elle vérifie les deux critères de sa case.</li><li>Cliquez sur une case, cherchez une gare puis validez-la. Le petit chiffre indique le nombre de réponses encore disponibles dans cette case.</li><li>Une gare ne peut être utilisée qu'une seule fois dans la grille.</li><li>Vous disposez de ${MAX_ERR} erreurs. Une gare refusée devient rouge pendant un instant et reste exclue uniquement de cette case.</li><li>Une gare placée est définitive. Appuyez sur un critère pour lire son explication.</li><li>Trouvez les 9 gares pour gagner. Une nouvelle grille paraît chaque jour ; les jours précédents restent accessibles dans les archives.</li></ol>`);
$("#b-arch").onclick = archives;
$("#b-end").onclick = end;
$("#x").onclick = () => dlg.close();
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener("click", e => { if (e.target.closest(".arch a")) dlg.close(); });
addEventListener("hashchange", route);
route();
