# Fichiers d'exemple pour tester l'import

À importer avec le sélecteur de fichier de l'application. Les résultats attendus sont vérifiés par `src/domain/samples.test.ts`.

| Fichier | Contenu | Résultat attendu |
|---|---|---|
| `1-une-semaine.json` | Les vraies réponses de la seule semaine S45 (61 enregistrements, dont 1 doublon). | Une seule semaine affichée (S45 · 02/11), 20/20 réponses valides pour chaque assistant, 1 doublon signalé. |
| `2-cas-limites.json` | 9 enregistrements fictifs qui couvrent les règles de qualité et de détection. | 2 semaines (S49 · 30/11 et S50 · 07/12, car `ex-09` est collecté le dimanche 6/12 à 23 h 30 UTC, soit lundi 00 h 30 à Paris) ; 1 doublon (`ex-02`) ; 1 conflit où la nouvelle tentative valide `ex-04` est gardée plutôt que le timeout `ex-03` ; 1 réponse vide (`ex-05`) ; 3 enregistrements écartés (assistant `claude`, question `q99`, date illisible) ; Sony mentionnée via l'alias « Bravia » ; « algorithme » ne compte pas pour LG ; TCL mentionnée et citée. |
| `3-json-invalide.json` | Un JSON tronqué. | Message : le fichier n'est pas un JSON valide. |
| `4-champ-manquant.json` | Une réponse sans `collected_at`. | Message : « Réponse r-0001 : champ « collected_at » manquant ou invalide. » |
| `5-pas-une-liste.json` | Un objet au lieu d'une liste. | Message : le fichier doit contenir une liste de réponses. |
