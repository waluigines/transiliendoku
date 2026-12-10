// Grilles figées par tools/freeze-grids.mjs
export default
    {
        "2026-12-10":
        {
            "rows":
                [
                    {
                        "type": "misc",
                        "id": "x", "label": "2 lignes Transilien ou plus",
                        "help": "Gares desservies par au moins deux lignes Transilien (H, J, K, L, N, P, R, U, V)."
                    },
                    {
                        "type": "misc",
                        "id": "n",
                        "label": "Aucune correspondance RER ni métro",
                        "help": "Gares sans correspondance avec le RER ni avec le métro."
                    },
                    {
                        "type": "line",
                        "id": "lU",
                        "label": "Ligne U",
                        "help": "Gares desservies par la ligne U du Transilien (La Défense → La Verrière)."
                    }
                ],
            "cols":
                [
                    {
                        "type": "dept",
                        "id": "d92",
                        "label": "Hauts-de-Seine (92)",
                        "help": "Gares situées dans le département Hauts-de-Seine (92)."
                    },
                    {
                        "type": "line",
                        "id": "lN",
                        "label": "Ligne N",
                        "help": "Gares desservies par la ligne N du Transilien (Paris-Montparnasse → Rambouillet, Mantes-la-Jolie)."
                    },
                    {
                        "type": "line",
                        "id": "lL",
                        "label": "Ligne L",
                        "help": "Gares desservies par la ligne L du Transilien (Paris-Saint-Lazare → Versailles-Rive-Droite, Saint-Nom-la-Bretèche)."
                    }
                ],
            "ans": [
                ["Asnières-sur-Seine", "Colombes", "La Défense", "Puteaux", "Saint-Cloud", "Suresnes-Mont-Valérien"],
                ["La Verrière", "Mantes-la-Jolie", "Saint-Cyr", "Versailles-Chantiers"],
                ["Asnières-sur-Seine", "Colombes", "La Défense", "Paris-Saint-Lazare", "Pont-Cardinet", "Puteaux", "Saint-Cloud", "Suresnes-Mont-Valérien"],
                ["Asnières-sur-Seine", "Bellevue", "Bécon-les-Bruyères", "Clamart", "Clichy-Levallois", "Colombes", "Garches-Marnes-la-Coquette", "La Garenne-Colombes", "Meudon", "Nanterre-Université", "Puteaux", "Rueil-Malmaison", "Saint-Cloud", "Suresnes-Mont-Valérien", "Vanves-Malakoff", "Vaucresson"],
                ["Bellevue", "Clamart", "Houdan", "La Verrière", "Mantes-la-Jolie", "Meudon", "Plaisir-Grignon", "Rambouillet", "Saint-Cyr", "Trappes", "Vanves-Malakoff"],
                ["Asnières-sur-Seine", "Bougival", "Bécon-les-Bruyères", "Clichy-Levallois", "Colombes", "Garches-Marnes-la-Coquette", "L'Étang-la-Ville", "La Celle-Saint-Cloud", "La Garenne-Colombes", "Louveciennes", "Marly-le-Roi", "Nanterre-Université", "Puteaux", "Rueil-Malmaison", "Saint-Cloud", "Saint-Nom-la-Bretèche-Forêt-de-Marly", "Suresnes-Mont-Valérien", "Vaucresson", "Versailles-Rive-Droite"],
                ["La Défense", "Puteaux", "Saint-Cloud", "Suresnes-Mont-Valérien"],
                ["La Verrière", "Saint-Cyr", "Versailles-Chantiers"],
                ["La Défense", "Puteaux", "Saint-Cloud", "Suresnes-Mont-Valérien"]
            ]
        }
    };
