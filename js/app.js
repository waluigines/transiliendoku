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
  const b = document.createElement("button"); b.className = "head"; b.textContent = c.label;
  b.onclick = () => open(`<h2>${esc(c.label)}</h2><p>${esc(c.help)}</p>`); return b;
}

function render() {
  const over = status(st) !== "playing";
  $("#info").textContent = `Grille n°${dayNumber(date)} · ${fmt(date)}`;
  $("#lives").textContent = "❤️".repeat(MAX_ERR - st.err) + "🖤".repeat(st.err);
  $("#b-end").hidden = !over;
  const g = $("#grid"); g.replaceChildren(document.createElement("div"), ...grid.cols.map(head));
  grid.rows.forEach((r, ri) => {
    g.append(head(r));
    for (let ci = 0; ci < 3; ci++) {
      const i = ri * 3 + ci, b = document.createElement("button");
      b.className = "cell" + (st.cells[i] ? " ok" : over ? " miss" : ""); b.textContent = st.cells[i] || (over ? "?" : "+");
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
  else { st.err++; st.rej[i].push(name); $("#msg").textContent = `❌ ${name} ne correspond pas (${MAX_ERR - st.err} erreur(s) restante(s))`; }
  save(date, st); render();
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
  }).join("")}</ul>`);
}

$("#b-rules").onclick = () => open(`<h2>Règles</h2><ul><li>Remplissez les 9 cases avec des gares du réseau Transilien qui respectent à la fois le critère de la ligne et celui de la colonne.</li><li>Vous avez droit à ${MAX_ERR} erreurs. Une gare refusée n'est plus proposée pour cette case.</li><li>Une gare placée ne peut plus être modifiée ni réutilisée.</li><li>Touchez un critère pour lire son explication.</li><li>Une nouvelle grille est publiée chaque jour : retrouvez les précédentes dans les archives.</li></ul>`);
$("#b-arch").onclick = archives;
$("#b-end").onclick = end;
$("#x").onclick = () => dlg.close();
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener("click", e => { if (e.target.closest(".arch a")) dlg.close(); });
addEventListener("hashchange", route);
route();
