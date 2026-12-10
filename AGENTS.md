# Instructions pour les assistants de code

Ce fichier suit la convention [AGENTS.md](https://agents.md) : il est lu par les assistants de code (Codex, Cursor, Copilot, Claude Code, etc.) avant de travailler dans ce dépôt.

## Installer et lancer

- Prérequis : Node.js ≥ 20.19 et npm.
- `npm install`, puis `npm run dev` : l'application tourne sur http://localhost:5173 avec rechargement à chaud.
- Données : bouton « Charger les données d'exemple » (`data/responses.json`), ou import d'un fichier de `data/samples/`.

## Vérifier avant de rendre la main

- `npm test` : tous les tests passent.
- `npm run typecheck` : aucune erreur.
- `npm run lint` : Biome sans erreur (`npm run format` corrige le formatage).
- Le hook pre-commit lance ces trois vérifications ; ne le contournez pas (`--no-verify` interdit).

## Règles du dépôt

- Lire `GLOSSARY.md` d'abord et en reprendre le vocabulaire (présence, mention, citation, réponse valide…). Ne jamais parler de « visibilité » ni de « recommandation ».
- Trois couches : `src/domain/` est pur (sans React) et testé ; `src/ui/` ne fait qu'afficher ; `data/` contient la configuration et les données.
- Une règle métier change d'abord dans un test de `src/domain/` (`detect` ou `analyze`), qu'on voit échouer, puis dans le code.
- Ne jamais modifier `data/responses.json` ni `data/config.json` pour faire passer un test : ce sont les données fournies.
- Aucune marque ni aucun assistant codé en dur : tout vient de `data/config.json`.
- Toute présentation (couleurs, formats, libellés) passe par `src/ui/theme.ts`.
- Code et identifiants en anglais ; interface et documentation en français.
- Commits au format Conventional Commits (vérifiés par commitlint). Pas de push sans accord explicite.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
