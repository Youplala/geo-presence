# Journal : cinq interventions sur l'agent

Agent utilisé : Claude Code (Opus), avec des sous-agents Sonnet et Opus. Pour chaque intervention : ce que l'agent a produit, ce qui n'allait pas, ce que j'ai fait.

## 1. La détection

- **Ce qu'il a produit** : un test « "algorithme" ne compte pas pour LG » et une première détection.
- **Ce qui n'allait pas** : le test passait d'emblée, car la détection naïve était sensible à la casse. Le piège n'est apparu qu'en gérant « SAMSUNG ».
- **Ce que j'ai fait** : détection en mot entier, insensible à la casse. Désormais, chaque test doit échouer avant d'écrire le code.

## 2. Le dénominateur

- **Ce qu'il a produit** : d'abord des hachures sur toute semaine sous 20/20, puis une « base commune » de questions entre assistants.
- **Ce qui n'allait pas** : un seul timeout hachurait presque tout ; la base commune jetait des réponses valides.
- **Ce que j'ai fait** : chaque assistant est calculé sur toutes ses réponses valides, et l'écran affiche simplement « 14/20 » quand il en manque.

## 3. La qualité des données

- **Ce qu'il a produit** : un panneau qui listait des identifiants (« r-0243 (doublon de r-0155) »).
- **Ce qui n'allait pas** : illisible pour un consultant, et rien ne disait ce que chaque problème change aux chiffres.
- **Ce que j'ai fait** : un parcours en trois chiffres (242 lus → 234 distincts → 229 valides sur 240), puis chaque problème avec son effet en une phrase et des lignes lisibles (« Perplexity · S48 · q12 : timeout »).

## 4. Les conflits

- **Ce qu'il a produit** : une règle pour le cas où le fichier contient deux réponses différentes pour le même assistant, la même question et la même semaine : « garder la plus ancienne ».
- **Ce qui n'allait pas** : si la collecte échoue (timeout) puis réussit à la seconde tentative, la plus ancienne est l'échec. La règle aurait jeté la vraie réponse et gardé le timeout.
- **Ce que j'ai fait** : une réponse valide l'emporte toujours sur un échec ; entre deux réponses valides, on garde la plus ancienne. Le cas est testé et figure dans `data/samples/2-cas-limites.json`.

## 5. L'interface

- **Ce qu'il a produit** : trois prototypes très différents en parallèle (branche `prototype/ui-variants`), puis une interface recomposée.
- **Ce qui n'allait pas** : relief des tuiles perdu, barre latérale retirée alors que je la voulais, textes trop longs, et un bug révélé en testant dans le navigateur : les alias d'un nouveau concurrent disparaissaient au rechargement.
- **Ce que j'ai fait** : relu chaque écran dans un navigateur, fait revenir une barre latérale simplifiée, réduit le texte au profit du visuel, et corrigé le bug avec un test.
