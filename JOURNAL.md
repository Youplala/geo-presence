# Journal : cinq interventions sur l'agent

Outils : Claude Code (modèle Opus), avec des sous-agents Sonnet pour la recherche et la rédaction, et des sous-agents Opus pour les prototypes d'interface.
J'ai relu ces entrées et choisi les cinq interventions qui m'ont paru les plus instructives.

## 1. Détection : un test qui passait trop tôt

- **L'agent a produit** : le test « algorithme ne compte pas pour LG », puis une première détection naïve.
- **Ce qui n'allait pas** : le test passait dès le départ, parce que la version naïve était sensible à la casse. Le piège n'est apparu qu'en rendant la détection insensible à la casse pour « SAMSUNG ».
- **Ce que j'ai fait** : correspondance en mot entier avec des bornes Unicode. J'exige de voir chaque test échouer avant d'écrire le code.

## 2. Semaine incomplète

- **L'agent a produit** : une règle qui hachurait toute semaine sous 20/20, puis une « base commune » entre assistants.
- **Ce qui n'allait pas** : un seul timeout donne 19/20, donc presque tout était hachuré. La base commune jetait des données valides.
- **Ce que j'ai fait** : j'ai refusé les deux. Chaque assistant est calculé sur toutes ses réponses valides, et les trous sont affichés avec leur cause.

## 3. Avertissement « pas les mêmes questions »

- **L'agent a produit** : dans l'interface, une comparaison du nombre de réponses valides entre assistants.
- **Ce qui n'allait pas** : S47 a 19/20 partout, mais pas sur les mêmes questions. L'avertissement ne s'affichait pas.
- **Ce que j'ai fait** : la règle est déplacée dans le domaine et testée question par question.

## 4. Conflit entre enregistrements

- **L'agent a produit** : la règle « garder le plus ancien ».
- **Ce qui n'allait pas** : elle aurait gardé un timeout plutôt qu'une nouvelle tentative réussie.
- **Ce que j'ai fait** : règle corrigée en « un enregistrement valide l'emporte, puis le plus ancien », avec un test et un fichier d'exemple (`2-cas-limites.json`).

## 5. Interface

- **L'agent a produit** : trois prototypes très différents, générés en parallèle (branche `prototype/ui-variants`), puis une interface recomposée à partir d'eux.
- **Ce qui n'allait pas** : à la réécriture, l'agent a perdu le relief des tuiles de la matrice et laissé un défilement horizontal.
- **Ce que j'ai fait** : tests d'interaction dans un navigateur. Ils ont aussi montré que les alias d'un nouveau concurrent étaient perdus au rechargement. C'est corrigé et testé.
