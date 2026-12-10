# Note : suivi de présence GEO

Agents utilisés : Claude Code (modèle Opus), avec des sous-agents Sonnet et Opus (détail dans JOURNAL.md).

## Découpage

Trois couches. Le domaine (`src/domain`) est pur et testé : lecture, détection, semaines, calculs, via deux points d'entrée, `detect` et `analyze`. L'interface (`src/ui`) ne fait qu'afficher. Les données et la configuration sont dans `data/`.

## Choix

- Mention : nom de la marque ou alias, en mot entier, sans tenir compte de la casse (« algorithme » ne compte pas pour LG).
- Citation : une source dont le domaine est celui de la marque. Le titre est ignoré.
- Présence : mention ou citation, comptée une fois par réponse.
- Dénominateur : les réponses valides de chaque assistant. Les trous sont affichés avec leur cause, jamais comptés comme une absence.
- Doublon : compté une fois. Conflit : un enregistrement valide l'emporte, puis le plus ancien. Les deux sont signalés.
- Semaine : du lundi au dimanche, heure de Paris. Taux combiné : somme des présences ÷ somme des réponses valides.
- Stack : TypeScript, React, Recharts, sans backend.

## Ce que j'ai vérifié

- Tests écrits avant le code pour les règles métier (46 tests au total).
- Test d'intégration sur le vrai fichier : 242 enregistrements, 8 doublons, 4 timeouts, 1 réponse vide, 6 réponses manquantes.
- Cinq fichiers d'exemple dans `data/samples/`, avec résultats attendus testés.
- Tests manuels dans un navigateur.

## Ce que j'ai écarté

Backend et Postgres ; sentiment et position ; détail par question ; logos de marques ; base commune entre assistants (elle jetait des données valides) ; analyse des sources.

## Hors périmètre

- Plusieurs clients : authentification ; identifiant client tiré de la session côté serveur, jamais du navigateur ; filtrage systématique par client ; row-level security dans Postgres ; aucune donnée d'un autre client envoyée au navigateur. Le localStorage ne stocke qu'une préférence d'affichage.
- Création de projet : un écran qui écrit la configuration (marque, concurrents, assistants, questions), validée côté serveur.
- Détail par question : afficher les réponses de la colonne cliquée, avec les mentions surlignées. `detect` renverrait les positions.

## Limites

- Un seul passage par question et par semaine : au plus 20 réponses par cellule. Un écart de 10 à 20 points peut être de la variance.
- Vocabulaire du marché : le taux de mention ressemble à la « Visibility » de Peec, le taux de citation à la « Citation Coverage » de Profound. Les dénominateurs diffèrent selon les outils : les scores ne sont pas comparables.

## Ensuite

Analyse des sources par domaine (avec l'avertissement : co-occurrence n'est pas contenu), plusieurs passages par semaine, domaines de citation éditables, persistance côté serveur, sentiment.
