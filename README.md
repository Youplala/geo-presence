# Suivi de présence GEO

L'outil lit un fichier de réponses d'assistants IA (ChatGPT, Perplexity, Gemini) à un ensemble fixe de questions.
Il détecte dans chaque réponse la mention et la citation d'une marque et de ses concurrents.
Il affiche le taux de présence par assistant et par semaine, et signale les défauts de collecte (doublons, échecs, trous).

Tout se calcule dans le navigateur. Il n'y a ni serveur ni base de données.

## Prérequis

- Node.js 20.19 ou plus récent
- npm

## Lancement en moins de 5 minutes

```
npm install
npm run dev
```

Ouvrir http://localhost:5173, puis cliquer sur « Charger les données d'exemple ».
On peut aussi importer son propre fichier avec le bouton « Importer un fichier », dans la colonne de gauche.

### Avec un assistant de code

Copiez cette consigne dans votre assistant (Claude Code, Codex, Cursor, Copilot…), à la racine du dépôt :

```text
Lis AGENTS.md et README.md. Installe les dépendances avec npm, lance les tests,
le typage et le lint, puis démarre l'application en mode dev et donne-moi l'URL.
Ne modifie aucun fichier. Si une étape échoue, arrête-toi et montre-moi l'erreur.
```

Les règles à suivre pour modifier le code (tests d'abord, vocabulaire, commits) sont dans `AGENTS.md`.

## Vérifications

```
npm test          # tests unitaires et d'intégration (Vitest)
npm run typecheck # typage TypeScript
npm run lint      # Biome
```

## Fichiers d'exemple

Le dossier `data/samples/` contient cinq fichiers à importer pour tester l'outil :

- `1-une-semaine.json` : les vraies réponses d'une seule semaine ;
- `2-cas-limites.json` : neuf enregistrements fictifs (doublon, conflit, timeout, réponse vide, enregistrements écartés, alias, changement de semaine) ;
- `3-json-invalide.json` : JSON tronqué, l'import affiche une erreur ;
- `4-champ-manquant.json` : champ obligatoire absent, l'import affiche une erreur ;
- `5-pas-une-liste.json` : un objet au lieu d'une liste, l'import affiche une erreur.

Les résultats attendus sont décrits dans `data/samples/README.md` et vérifiés par `src/domain/samples.test.ts`.

## Structure du code

- `src/domain/` : le domaine. Lecture, détection, semaines, calculs. Code pur, sans React, couvert par les tests. Point d'entrée : `analyze` et `detect`.
- `src/ui/` : l'affichage. Composants React, graphiques Recharts, et un module unique de présentation (`theme.ts` : couleurs, libellés, formats).
- `data/` : la configuration (`config.json`), les réponses fournies (`responses.json`), les alias par défaut (`aliases.json`) et les fichiers d'exemple.

Le vocabulaire métier est défini dans `GLOSSARY.md`.

## Ajouter un concurrent

Ajouter une ligne dans `competitors` de `data/config.json` :

```json
{ "name": "Philips" }
```

Aucun nom de marque n'est codé en dur. La marque apparaît à la suite des autres, avec sa couleur. Ses alias se règlent dans l'interface (bouton « Configuration ») ou par défaut dans `data/aliases.json`.

## Ajouter un assistant

1. Ajouter son identifiant dans `assistants` de `data/config.json` (par exemple `"mistral"`). Il doit être le même que celui du champ `assistant` des réponses.
2. Facultatif : ajouter son nom affiché dans `src/ui/theme.ts` et son logo dans `src/ui/assistantLogos.ts`.

Sans ces deux ajouts, l'outil fonctionne : il affiche l'identifiant avec son initiale à la place du logo.

## Qualité du code

Avant chaque commit (husky) : Biome sur les fichiers indexés, typage, tests. Les messages de commit suivent Conventional Commits, vérifiés par commitlint.
