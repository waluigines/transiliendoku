UI 
- améliorer les popup : règles, fin de partie (gagné ou perdu), ect...
- modifier l'ui des streaks (remplacer tous les emoji fire par l'image burn.png et écrire en orange foncé/rouge et faire un span ovale autour)
- modifier l'ui de la photo générée par la suite


Technique
- divers
    - modifier les streaks pour que ce ne soit pas calculé en fonction du nombre de grilles jouée en mais fonction du nombre de jour consécutifs joués réellement : par exemple une fois une grille complétée on ajoute dans le localstorage une clé streak et la date du dernier streak joué et on compte à partir de cela, mais si jamais la date du dernier streak joué n'est pas la veille on reprend les streaks depuis le début (ou alors on implémente autrement s'il y a une meilleure manière)


- documentation
    - commenter le code en bien + compléter/réécrire le readme
    - revoir le code vérifier que tout est propre (structure, pour css voir qu'on a bien des variables et tout ça et que tout est regroupé, factoriser tout ce qui est réutilisable ect)


- "déploiement" 
    - check si lors du deploiement le purgeur de grilles pour chaque jour fonctionne (l egénérateur c'est ok)
    - gérer le déploiement sur github
    - regarder pour le sous-nom de domaine (gratuit, le .fr j'ai pas espoir mais si je peux gratter au moins un .dev ça reste mieux que github)
    - regarder si ya besoin d'un mail de contact ou de mentions légales ou autre dans le footer