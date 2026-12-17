export const $ = selector => document.querySelector(selector);

export const esc = value => String(value).replace(/[&<>"]/g, character => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
}[character]));

export const streakBadge = count => `<span class="streak-badge"><img src="public/assets/burn.png" alt="">${count}</span>`;

const pageLayouts = {
  game: {
    navigation: '<button id="b-rules">Règles</button><a id="b-arch" href="archives.html">Archives</a>',
    footer: "Projet non officiel. Données : © Île-de-France Mobilités, licence ODbL (jeu de données « Arrêts et lignes associées »). Faut vraiment que je me bouge et que je fasse un footer"
  },
  archives: {
    navigation: '<a href="index.html">Grille du jour</a>',
    footer: "Seules les grilles des 31 derniers jours sont conservées. Faudrait faire un meilleur footer j'ai un peu la flemme"
  }
};

export function renderLayout(page) {
  const layout = pageLayouts[page];
  if (!layout) throw new Error(`Layout inconnu : ${page}`);

  const header = $("#site-header"), footer = $("#site-footer");
  if (!header || !footer) throw new Error("Emplacements du layout introuvables.");

  const headerComponent = document.createElement("header");
  headerComponent.innerHTML = `
    <a class="brand" href="./index.html">
      <img src="public/assets/icons/Train.svg" width="10%">
      <span><strong>Transiliendoku</strong></span>
    </a>
    <nav>
      <span id="header-streak" class="header-streak" aria-label="Série actuelle"></span>
      ${layout.navigation}
    </nav>`;

  const footerComponent = document.createElement("footer");
  footerComponent.textContent = layout.footer;

  header.replaceWith(headerComponent);
  footer.replaceWith(footerComponent);
}
