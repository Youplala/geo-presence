# Note : suivi de présence GEO

Livré : import du fichier, détection mention / citation, vue du taux de présence par assistant et par semaine face aux concurrents, tests de la détection.

## Découpage

J'ai découpé le problème en quatre étapes, des risques vers l'affichage :

1. **Fixer les règles métier avant le code** : qu'est-ce qu'une mention, une citation, une réponse valide, une semaine ? Les réponses sont dans `GLOSSARY.md` et la spec.
2. **Coder ces règles dans un domaine pur** (`src/domain/`), sans interface, en écrivant chaque test avant le code. C'est là que sont les pièges : casse, alias, fuseau horaire, données manquantes.
3. **Construire l'affichage** (`src/ui/`) à partir de trois prototypes très différents, puis garder le meilleur de chacun. L'interface ne calcule rien : elle affiche le rapport du domaine.
4. **Vérifier dans un navigateur** avec les données fournies et des fichiers d'exemple (`data/samples/`).

Ce découpage permet de changer l'interface sans toucher aux calculs, et de tester les calculs sans l'interface.

## Choix

- **Mention** : la marque ou un alias (Bravia → Sony), en mot entier, sans tenir compte de la casse.
- **Citation** : une source sur le site de la marque.
- **Présence** : mention ou citation. Ce n'est pas une recommandation.
- **Taux** : calculé sur les réponses valides de chaque assistant. Une réponse manquante ou en échec n'est jamais comptée comme une absence de la marque ; elle est affichée (« 14/20 »).
- **Semaine** : du lundi au dimanche, heure de Paris.
- **Stack** : TypeScript, React, Recharts, sans serveur.

## Ce que j'ai vérifié

- 48 tests, écrits avant le code, dont la détection testée seule.
- Fichier fourni : 242 enregistrements, 8 doublons, 4 échecs, 1 réponse vide, 6 manquantes, soit 229 réponses valides sur 240.
- Cinq fichiers d'exemple et un parcours complet dans un navigateur.

## Ce que j'ai écarté

Serveur et base de données, sentiment, position dans la réponse, analyse des sources.

## Hors périmètre du code

- **Plusieurs clients** : authentification, identifiant client lu côté serveur, chaque requête filtrée par client (row-level security). Le navigateur ne reçoit jamais les données d'un autre client.
- **Création de projet** : un écran qui écrit la configuration (marque, concurrents, assistants, questions). Aujourd'hui : `data/config.json`.
- **Détail par question** : au clic sur une colonne, afficher les réponses avec les mentions surlignées.

## Ce que je ferais ensuite

- Plusieurs collectes par semaine : à 20 réponses par cellule, un écart de 10 points peut n'être que du bruit.
- Import tolérant : écarter une ligne mal formée au lieu de refuser tout le fichier.
- Analyse des sites cités.

## Agents utilisés

Claude Code (Opus), avec des sous-agents Sonnet et Opus. Détail dans `JOURNAL.md`.
