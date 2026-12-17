# TransilienDoku

Transiliendoku est un jeu quotidien inspiré de Metrodoku et Rerdoku. Chaque journée propose une grille 3 × 3 reliant les lignes du réseau Transilien à leurs correspondances, départements et caractéristiques.

## Remerciements

Merci Nadim le GOAT d'avoir donné l'idée et merci à mon cours de management d'être assez chiant pour me motiver à taffer sur ce projet.
Aussi gg Claude et Copilot pour le taff bien vu

## Jouer

Chaque ligne et chaque colonne de la grille représentent un critère. Une gare est correcte lorsqu'elle vérifie simultanément les deux critères de sa case.

- Cliquez sur une case puis recherchez une gare.
- Le chiffre dans une case indique le nombre de gares encore possibles.
- Une gare ne peut être utilisée qu'une seule fois.
- Vous disposez de trois erreurs.
- Une gare incorrecte reste exclue de la case concernée.
- Touchez un critère pour lire sa définition.
- Une nouvelle grille est disponible chaque jour dans la zone Île-de-France.

Les parties sont enregistrées dans le navigateur avec `localStorage`. Dans les archives, elles peuvent être exportées puis restaurées avec le bouton d'import.

## Développement local

```sh
cd transiliendoku
python3 -m http.server 8000
```

Puis ouvrez `http://localhost:8000`.

## Structure

- `js/game.js` : critères, génération déterministe, grille du jour et sauvegarde.
- `js/app.js` : interface de la grille, recherche de gares et états de partie.
- `js/archives.js` : interface des archives.
- `js/shared.js` : fonctions partagées de normalisation, dates et formatage.
- `js/ui.js` : composants HTML partagés (en-tête, pied de page) et helpers DOM.
- `css/style.css` : mise en page claire et responsive.
- `data/stations.js` : données locales des gares.
- `data/frozen.js` : grilles quotidiennes figées pour préserver les archives.
- `tools/build-stations.mjs` : actualise les gares depuis la source Île-de-France Mobilités.
- `tools/freeze-grids.mjs` : fige les grilles utilisées jusqu'à aujourd'hui.
- `tools/overrides.json` : corrections manuelles des correspondances.  

exemple d'utilisation : 
```json 
{
  "Massy - Palaiseau": {
    "metro": "18"
  }
}
```   


Pour mettre à jour les données :

```sh
node tools/build-stations.mjs
node tools/freeze-grids.mjs
```

## Hébergement GitHub Pages

Le dépôt peut être publié via GitHub Pages :

1. Ouvrez **Settings → Pages**.
2. Dans **Build and deployment**, choisissez **GitHub Actions**.
3. Poussez sur la branche `main` ou lancez le workflow **Mise à jour quotidienne**.

L'URL sera généralement `https://<utilisateur>.github.io/<dépôt>/`. Pour publier sur un sous-domaine comme `jeu.example.fr`, ajoutez un enregistrement DNS `CNAME` vers `<utilisateur>.github.io`, puis renseignez ce domaine dans **Settings → Pages → Custom domain**. Activez HTTPS après vérification du DNS. La propriété du domaine est nécessaire.

## Données

Projet non officiel. Les données proviennent du jeu **Arrêts et lignes associées** d'Île-de-France Mobilités, sous licence ODbL. Les mises à jour automatiques peuvent nécessiter une revue des correspondances détectées.
