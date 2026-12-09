# Physique

Mes fiches de révision de physique de première année de prépa (ISEN Toulon), sous forme de sites web interactifs : cours, formulaires, exercices corrigés, QCM.

🌐 **Voir le site : https://alexislechauve.github.io/Physique/mecanique/**

## Cours

| Cours | Contenu | Lien |
|---|---|---|
| Mécanique | Cinématique, dynamique, approche énergétique : cours, formulaire, fiches, table énoncé → méthode, exercices corrigés, QCM et labo | [Ouvrir](https://alexislechauve.github.io/Physique/mecanique/) |

## Organisation du code

Chaque cours a son dossier, publié avec GitHub Pages :

```
mecanique/
├── index.html   contenu du cours (HTML), formules en LaTeX entre \( ... \) et \[ ... \]
├── style.css    apparence du site
├── qcm.js       questions du QCM (une par ligne)
└── script.js    interactivité : navigation, parcours, QCM, labo
```

Les formules sont affichées dans le navigateur par [KaTeX](https://katex.org), chargé depuis un CDN. Pour tester en local, ouvrir `mecanique/index.html` dans un navigateur (une connexion Internet est nécessaire pour les formules).

## Sources et droits

Ces fiches sont un travail personnel de révision, rédigé d'après le cours de mécanique de **V. Gadenne et C. Roy** (ISEN Toulon). Ce n'est pas un support officiel de l'ISEN : en cas de doute, le cours des enseignants fait foi. Si vous êtes l'un des auteurs du cours et souhaitez une modification ou un retrait, ouvrez une [issue](https://github.com/AlexisLeChauve/Physique/issues).

Les pages ont été réalisées avec l'aide d'outils d'IA (Claude).
