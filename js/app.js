import { STATIONS, MAX_ERR, oldest, purgeOld, getGrid, norm, today, dayNumber, load, save, status, streak, recordStreak } from "./game.js";


const $ = s => document.querySelector(s), dlg = $("#dlg"), body = $("#body");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let resultImageUrl = null;
const open = html => {
  if (resultImageUrl) URL.revokeObjectURL(resultImageUrl);
  resultImageUrl = null;
  body.innerHTML = html;
  if (!dlg.open) dlg.showModal();
};
const fmt = d => new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const streakBadge = count => `<span class="streak-badge"><img src="public/assets/burn.png" alt="">${count}</span>`;
let date, grid, st, routeId = 0;


async function route() {
  const id = ++routeId, h = location.hash.slice(1);
  const d = /^\d{4}-\d\d-\d\d$/.test(h) && h >= oldest() && h <= today() ? h : today();
  const g = await getGrid(d);
  if (id !== routeId) return;
  date = d; grid = g; st = load(d);
  $("#msg").textContent = "";
  render();
  if (status(st) !== "playing") end();
}


function head(c) {
  const b = document.createElement("button"); b.className = "head";
  const sfx = c.id.slice(1);
  const iconFile = c.type === "line"
    ? `Train-${esc(sfx)}.svg`
    : c.type === "rer"
      ? /^[A-E]$/.test(sfx) ? `RER-${sfx}.svg` : "RER.svg"
      : c.type === "metro"
        ? /^[\d]+(?:bis)?$/i.test(sfx) ? `Métro-${sfx.toLowerCase()}.svg` : "Métro.svg"
        : "";
  const icon = iconFile ? `<img class="criterion-icon" src="public/assets/icons/${iconFile}" alt="" width="32" height="32">` : "";
  b.innerHTML = `${icon}<span>${esc(c.label)}</span>`;
  b.insertAdjacentHTML("beforeend", `<span class="explain-category">?</span>`);
  b.onclick = () => open(`<h2>${esc(c.label)}</h2><p>${esc(c.help)}</p>`); return b;
}


function render() {
  const over = status(st) !== "playing", used = new Set(st.cells.filter(Boolean));
  const series = streak();
  $("#header-streak").innerHTML = series ? streakBadge(series) : "";
  $("#info").textContent = `Grille n°${dayNumber(date)} · ${fmt(date)}`;
  $("#lives").innerHTML = Array.from({ length: MAX_ERR }, (_, i) => `<span class="life ${i < MAX_ERR - st.err ? "life-active" : "life-used"}" aria-hidden="true"></span>`).join("") + `<span class="sr-only">${MAX_ERR - st.err} vie(s) restante(s)</span>`;
  $("#b-end").hidden = !over;
  $("#b-giveup").hidden = over;
  const g = $("#grid"); g.replaceChildren(document.createElement("div"), ...grid.cols.map(head));
  grid.rows.forEach((r, ri) => {
    g.append(head(r));
    for (let ci = 0; ci < 3; ci++) {
      const i = ri * 3 + ci, b = document.createElement("button");
      b.className = "cell" + (st.cells[i] ? " ok has-station" : over ? " miss" : "");
      b.innerHTML = st.cells[i] ? stationDisplay(st.cells[i]) : "";
      b.dataset.cell = String(i);
      b.disabled = !over && !!st.cells[i];
      b.onclick = () => over ? answers(i) : search(i);
      g.append(b);
    }
  });
}


function stationDisplay(name) {
  const station = STATIONS.find(s => s.name === name);
  if (!station) return esc(name);
  const networks = [
    { name: "Transilien", icon: "Train.svg", lines: station.lines.map(line => `Train-${line}.svg`), labels: station.lines.map(line => `ligne ${line}`) },
    { name: "RER", icon: "RER.svg", lines: station.rer.map(line => `RER-${line}.svg`), labels: station.rer.map(line => `RER ${line}`) },
    { name: "Métro", icon: "Métro.svg", lines: station.metro.map(line => `Métro-${line}.svg`), labels: station.metro.map(line => `métro ${line}`) }
  ];
  const connections = networks.filter(network => network.lines.length).map(network =>
    `<span class="station-network" role="img" aria-label="${network.name} : ${esc(network.labels.join(", "))}"><img src="public/assets/icons/${encodeURIComponent(network.icon)}" alt=""><span>${network.lines.map((file, i) => file === "Métro-18.svg" ? `<span class="station-line-number" role="img" aria-label="${esc(network.labels[i])}">18</span>` : `<img src="public/assets/icons/${encodeURIComponent(file)}" alt="">`).join("")}</span></span>`
  ).join("");
  return `<span class="station-name">${esc(name)}</span>${connections ? `<span class="station-connections">${connections}</span>` : ""}`;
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
  const good = grid.ans[i].includes(name);
  if (good) st.cells[i] = name;
  else { st.err++; st.rej[i].push(name); }
  const finished = status(st) !== "playing";
  if (!finished) dlg.close();
  save(date, st);
  if (finished) recordStreak(date);
  render();
  if (!good) {
    const cell = [...$("#grid").querySelectorAll(".cell")].find(b => b.dataset.cell === String(i));
    if (cell) { cell.classList.add("wrong"); setTimeout(() => cell.classList.remove("wrong"), 650); }
  }
  if (finished) end();
}


function answers(i) {
  const [r, c] = [grid.rows[Math.floor(i / 3)], grid.cols[i % 3]];
  open(`<h2>Réponses possibles</h2>
    <p class="dialog-context">${esc(r.label)} <span aria-hidden="true">×</span> ${esc(c.label)}</p>
    <p class="dialog-summary">${grid.ans[i].length} réponse${grid.ans[i].length > 1 ? "s" : ""} possible${grid.ans[i].length > 1 ? "s" : ""}</p>
    <ul class="answer-list">${grid.ans[i].map(n => `<li${n === st.cells[i] ? ' class="mine"' : ""}><span>${esc(n)}</span>${n === st.cells[i] ? '<small>Votre réponse</small>' : ""}</li>`).join("")}</ul>`);
}


function wrapCanvasText(ctx, text, maxWidth, maxLines) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

function drawCanvasText(ctx, text, x, y, maxWidth, font, maxLines, lineHeight, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = wrapCanvasText(ctx, text, maxWidth, maxLines);
  const firstY = y - (lines.length - 1) * lineHeight / 2;
  lines.forEach((line, i) => ctx.fillText(line, x, firstY + i * lineHeight));
}

function makeResultImage(number, won) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1500;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Impossible de créer l’image de la grille.");

  ctx.fillStyle = "#f3f4f8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawCanvasText(ctx, "Transiliendoku", 600, 78, 1050, "700 56px system-ui, sans-serif", 1, 64, "#202838");
  drawCanvasText(ctx, `Grille n°${number} · ${fmt(date)}`, 600, 142, 1050, "500 28px system-ui, sans-serif", 1, 36, "#737d8e");

  const x = 48, y = 210, size = 276;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (c === 0 && r === 0) { continue; }
      const px = x + c * size, py = y + r * size;
      const isHeader = r === 0 || c === 0;
      const index = (r - 1) * 3 + c - 1;
      ctx.fillStyle = isHeader ? "#e9edf5" : st.cells[index] ? "#dce8f7" : "#f3e3e3";
      ctx.fillRect(px + 4, py + 4, size - 8, size - 8);
      ctx.strokeStyle = "#d6dbe5";
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 4, size - 8, size - 8);

      const label = r === 0 ? grid.cols[c - 1].label
        : c === 0 ? grid.rows[r - 1].label
          : st.cells[index] || "";
      drawCanvasText(ctx, label, px + size / 2, py + size / 2, size - 36,
        isHeader ? "700 25px system-ui, sans-serif" : "600 27px system-ui, sans-serif",
        isHeader ? 5 : 4, 34, "#202838");
    }
  }

  const filled = st.cells.filter(Boolean).length;
  drawCanvasText(ctx, `${won ? "Grille complétée" : st.gaveUp ? "Partie abandonnée" : "Plus de vies"} · ${filled}/9 cases · ${st.err} erreur(s)`,
    600, 1380, 1100, "600 28px system-ui, sans-serif", 1, 36, "#202838");
  drawCanvasText(ctx, location.href.split("#")[0], 600, 1440, 1100, "400 20px system-ui, sans-serif", 1, 28, "#737d8e");

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("La création de l’image a échoué.")), "image/png");
  });
}

function downloadResultImage(blob, number) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `transiliendoku-${number}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}


function end() {
  const won = status(st) === "won", n = dayNumber(date);
  const result = won ? "Gagné 🎉" : "Perdu 😞";
  const details = st.gaveUp ? "Partie abandonnée." : won ? "Grille complétée !" : "Plus de vies.";
  const comment = st.err === 0 ? "sans erreur" : `${st.err} erreur${st.err > 1 ? "s" : ""}`;
  const gridText = Array.from({ length: 3 }, (_, r) =>
    Array.from({ length: 3 }, (_, c) => st.cells[r * 3 + c] ? "🟦" : "⬜").join("")
  ).join("\n");
  const filled = st.cells.filter(Boolean).length;
  const baseUrl = location.href.split("#")[0];
  const gridUrl = `${baseUrl}#${date}`;
  const shareText = `🎯 transiliendoku ${date}\n${won ? "Gagné" : "Perdu"} (${comment})\n\n${gridText}\n\n${gridUrl}`;
  const series = streak();
  open(`<h2>${result}</h2>
    <p>${details} ${filled}/9 cases.</p>
    ${series ? `<p class="streak-summary">Série actuelle : ${streakBadge(series)}</p>` : ""}
    <img id="result-image" class="result-preview" alt="Image de la grille n°${n}">
    <p>Cliquez sur une case pour voir toutes ses réponses possibles.</p>
    <div class="archive-actions share-actions"><button id="copy-result">Copier le résultat</button><button id="share-x">Partager sur X</button><button id="download-image" disabled>Télécharger l’image</button></div>
    <p id="share-status" class="muted" role="status">Préparation de l’image…</p>`);

  const shareStatus = $("#share-status");
  const preview = $("#result-image");
  const downloadButton = $("#download-image");
  makeResultImage(n, won).then(blob => {
    if (!preview.isConnected) return;
    resultImageUrl = URL.createObjectURL(blob);
    preview.src = resultImageUrl;
    downloadButton.disabled = false;
    downloadButton.onclick = () => downloadResultImage(blob, n);
    shareStatus.textContent = "Image prête.";
  }).catch(error => {
    console.error(error);
    shareStatus.textContent = "Impossible de générer l’image. Réessayez.";
  });

  $("#copy-result").onclick = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(shareText);
      else {
        const textarea = document.createElement("textarea");
        textarea.value = shareText;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.append(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
      }
      shareStatus.textContent = "Résultat copié.";
    } catch {
      shareStatus.textContent = "Impossible de copier automatiquement. Sélectionnez le texte ci-dessus.";
    }
  };
  $("#share-x").onclick = () => {
    window.open(`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`, "_blank", "noopener");
    shareStatus.textContent = "Publication X ouverte.";
  };
}


$("#b-giveup").onclick = () => {
  open(`<h2>Abandonner la partie ?</h2>
    <p>La grille sera terminée et toutes les réponses possibles seront affichées.</p>
    <div class="archive-actions"><button id="yes" class="danger-button">Abandonner</button><button id="no">Continuer</button></div>`);
  $("#no").onclick = () => dlg.close();
  $("#yes").onclick = () => { st.gaveUp = true; save(date, st); recordStreak(date); render(); end(); };
};
$("#b-rules").onclick = () => open(`<h2>Règles du jeu</h2>
  <ul class="rules">
    <li>Le but du jeu est de remplir les 9 cases avec des gares des transiliens du réseau IDFM qui correspondent à la fois au critère de la ligne et à celui de la colonne.</li>
    <li>Vous n'avez droit qu'à ${MAX_ERR} erreurs dans une partie.</li>
    <li>Une gare placée dans la grille ne peut être utilisée qu'une seule fois, ni modifiée ni réutilisée ailleurs.</li>
    <li>Vous disposez de ${MAX_ERR} erreurs. Une gare refusée devient rouge pendant un instant et reste exclue uniquement de cette case.</li>
    <li>Appuyez sur une catégorie si elle n'est pas claire pour lire son explication.</li>
    <li>À la fin de la partie, vous pouvez cliquer sur les cases pour consulter les réponses possibles.</li>
    <li>Une nouvelle grille paraît chaque jour, les jours précédents restent accessibles dans les archives (seules les archives des 31 derniers jours sont disponibles).</li>
  </ul>`);
$("#b-end").onclick = end;
$("#x").onclick = () => dlg.close();
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
addEventListener("hashchange", route);
purgeOld();
route();
