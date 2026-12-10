# Spec — Suivi de présence GEO, v1

Status: ready-for-agent

## Problème

Un consultant de l'agence doit dire à un client (une marque) à quel point sa marque apparaît dans les réponses des assistants IA (ChatGPT, Perplexity, Gemini), semaine après semaine, et comment elle se situe face à ses concurrents. Aujourd'hui, il ne dispose que d'un export JSON brut de réponses collectées : il ne peut ni savoir si la marque est nommée dans le texte ou seulement citée en source, ni calculer des taux fiables, ni repérer les défauts de collecte (doublons, échecs, semaines incomplètes) qui faussent la lecture.

## Solution

Une application web, sans serveur, qui importe le fichier de réponses, détecte pour chaque réponse la mention et la citation de la marque suivie et de chaque concurrent, puis affiche le taux de présence (et ses deux composantes, taux de mention et taux de citation) par assistant et par semaine calendaire, comparé aux concurrents. Elle rend visibles les défauts de collecte au lieu de les corriger en silence, et laisse le consultant ajuster les alias des marques avec un recalcul immédiat.

## User stories

### Import et qualité des données

1. En tant que consultant, je veux importer un fichier de réponses depuis mon poste, afin d'analyser une nouvelle collecte sans intervention technique.
2. En tant que consultant, je veux charger les données d'exemple en un clic, afin de découvrir l'outil ou de faire une démonstration sans chercher de fichier.
3. En tant que consultant, je veux un message d'erreur explicite si le fichier n'est pas un JSON valide ou s'il manque un champ obligatoire, afin de comprendre ce qui ne va pas au lieu de voir un écran blanc.
4. En tant que consultant, je veux voir combien d'enregistrements ont été lus, afin de vérifier que l'import est complet.
5. En tant que consultant, je veux que les doublons ne soient comptés qu'une fois et qu'ils soient listés avec leurs identifiants, afin que les taux ne soient pas gonflés et que je puisse le signaler à l'équipe de collecte.
6. En tant que consultant, je veux qu'un conflit (deux enregistrements d'une même réponse au contenu différent) soit signalé et que seul le plus ancien compte, afin qu'aucun choix ne soit fait en silence.
7. En tant que consultant, je veux que les collectes en échec (timeout) et les réponses vides soient exclues des calculs et listées, afin qu'une panne ne soit pas lue comme une absence de la marque.
8. En tant que consultant, je veux voir les réponses manquantes (combinaison assistant × question × semaine absente du fichier), afin de connaître les trous de collecte.
9. En tant que consultant, je veux qu'un enregistrement visant un assistant ou une question inconnus de la configuration soit signalé et exclu, afin de ne pas mélanger des données hors périmètre.
10. En tant que consultant, je veux un panneau « Qualité des données » qui regroupe tous ces signalements, afin d'en rendre compte au client en une lecture.

### Détection

11. En tant que consultant, je veux que la marque soit détectée quand elle est nommée dans le texte, quelle que soit la casse (« SAMSUNG », « Samsung »), afin de ne rater aucune mention.
12. En tant que consultant, je veux que « Samsung Electronics » ou « LG Electronics » comptent comme mention de la marque, afin que les raisons sociales soient reconnues.
13. En tant que consultant, je veux que la détection porte sur des mots entiers, afin qu'un mot comme « algorithme » ne compte pas comme une mention de LG.
14. En tant que consultant, je veux que les alias d'une marque (gamme ou technologie qu'elle seule commercialise, comme « Bravia » pour Sony) comptent comme une mention, afin de refléter ce qu'un lecteur humain comprend.
15. En tant que consultant, je veux qu'une technologie partagée (OLED, QLED, QD-OLED, Mini LED) ne compte jamais comme une mention, afin de ne pas attribuer à une marque ce qui appartient à plusieurs.
16. En tant que consultant, je veux qu'une source dont le site appartient à la marque compte comme citation, même si son titre ne nomme pas la marque (« Site officiel »), afin de mesurer les citations de façon fiable.
17. En tant que consultant, je veux qu'une source tierce (site de test, revendeur) ne compte pas comme citation de la marque, afin que la citation désigne bien le site de la marque.
18. En tant que consultant, je veux que mention et citation restent distinctes partout, afin de savoir si l'assistant parle de la marque ou s'appuie sur son site.
19. En tant que consultant, je veux qu'une marque nommée plusieurs fois dans une réponse ne compte qu'une fois, afin que le taux mesure la présence et non la répétition.

### Indicateurs

20. En tant que consultant, je veux le taux de présence de chaque marque par assistant et par semaine calendaire, afin de suivre l'évolution sur chaque assistant.
21. En tant que consultant, je veux choisir l'indicateur affiché (présence, mention, citation), afin d'analyser chaque composante séparément.
22. En tant que consultant, je veux que chaque taux soit calculé sur les seules réponses valides, et que le nombre de réponses valides sur le nombre attendu soit toujours affiché (« 14/20 »), afin de juger la fiabilité de chaque chiffre.
23. En tant que consultant, je veux voir, pour chaque assistant et chaque semaine, les questions sans réponse valide et leur cause (absente, échec, vide), afin de savoir sur quelles questions chaque taux est calculé.
24. En tant que consultant, je veux un taux combiné sur tous les assistants par semaine, calculé sur le total des réponses valides, afin d'avoir une vue d'ensemble qui ne soit pas faussée par un assistant incomplet.
25. En tant que consultant, je veux que les semaines soient découpées du lundi au dimanche en heure de Paris, afin qu'une réponse collectée dimanche à minuit passé, heure de Paris, tombe dans la bonne semaine.
26. En tant que consultant, je veux qu'une cellule sans aucune réponse valide affiche « — » et non 0 %, afin de ne pas confondre absence de données et absence de la marque.

### Affichage

27. En tant que consultant, je veux une vue globale pleine largeur en barres, une barre par marque pour chaque semaine, afin de comparer d'un coup d'œil la marque suivie et ses concurrents dans le temps.
28. En tant que consultant, je veux voir dans l'infobulle d'une barre le détail par assistant (taux et effectif), afin de savoir quel assistant explique le chiffre combiné.
29. En tant que consultant, je veux trois cartes, une par assistant, avec le même type de graphique, le même axe de 0 à 100 % et le même ordre de marques, afin que les hauteurs soient directement comparables d'un assistant à l'autre.
30. En tant que consultant, je veux les valeurs exactes dans un tableau repliable sous chaque carte, afin de recopier ou vérifier un chiffre.
31. En tant que consultant, je veux que la marque suivie ait toujours la même couleur d'accent et apparaisse toujours en premier, afin de la repérer immédiatement.
32. En tant que consultant, je veux que chaque marque garde la même couleur dans tous les graphiques, légendes et tableaux, afin de ne jamais devoir relire une légende.
33. En tant que consultant, je veux que les libellés de l'interface soient en français et reprennent le vocabulaire du glossaire, afin que l'outil parle la même langue que les rapports client.
34. En tant que consultant, je veux que l'interface parle de « présence » et jamais de « recommandation » ou de « visibilité », afin de ne pas laisser croire qu'un assistant recommande une marque parce qu'il la nomme.

### Configuration et alias

35. En tant que consultant, je veux voir la configuration en lecture seule (marque suivie, concurrents, assistants, nombre de questions), afin de savoir sur quel périmètre portent les chiffres.
36. En tant que consultant, je veux modifier les alias de chaque marque et voir les taux se recalculer immédiatement, afin de corriger une détection sans attendre un développeur.
37. En tant que consultant, je veux retrouver mes alias après un rechargement de la page, et pouvoir revenir aux alias par défaut, afin de ne pas tout ressaisir et de pouvoir annuler mes essais.
38. En tant que consultant, je veux qu'une valeur d'alias enregistrée corrompue ramène aux alias par défaut sans casser l'application, afin que l'outil reste utilisable.
39. En tant que développeur, je veux qu'ajouter un concurrent ne demande qu'une ligne dans la configuration, sans aucun nom de marque codé en dur, afin de faire évoluer le périmètre rapidement.

### Développement

40. En tant que développeur, je veux lancer l'application et les tests en moins de cinq minutes avec les instructions du README, afin que le jury puisse vérifier le travail.
41. En tant que développeur, je veux que le lint, le formatage, le typage et les tests s'exécutent avant chaque commit, et que les messages de commit suivent Conventional Commits, afin que l'historique reste propre et vérifié.

## Décisions d'implémentation

**Stack et architecture**
- TypeScript, Vite, React, Recharts, Vitest. Gestionnaire de paquets : npm.
- Aucun serveur ni base de données : tout le calcul se fait dans le navigateur. Un seul client en v1.
- Trois couches séparées : le domaine (lecture, détection, calculs) est pur, sans React ; la présentation (couleurs, ordre, formats, libellés) est un module unique ; les composants d'interface ne font qu'afficher.
- Aucun appel à un LLM ni à une API externe.

**Configuration**
- Le fichier de configuration fourni est intégré à l'application, en lecture seule. La marque suivie, puis les concurrents dans l'ordre du fichier, définissent l'ordre d'affichage. Les assistants et les questions de la configuration définissent le périmètre et le nombre de réponses attendues (une par question, par assistant et par semaine).
- Alias par défaut : Samsung → « Neo QLED », « The Frame » ; LG → « QNED » ; Sony → « Bravia » ; TCL → aucun. Une technologie partagée n'est jamais un alias.

**Point d'entrée du domaine : `analyze(config, données brutes, alias) → rapport`**
- Le rapport contient : le rapport de qualité (doublons, conflits, collectes en échec, réponses vides, réponses manquantes, enregistrements hors configuration, chacun avec ses identifiants) ; pour chaque assistant × semaine calendaire, le nombre de réponses valides, le nombre attendu, et pour chaque marque les taux de présence, de mention et de citation ; pour chaque semaine, les taux combinés par marque avec le détail par assistant.
- Lecture : un enregistrement sans les champs obligatoires rend l'import invalide avec un message explicite.
- Réponse valide : texte de réponse non vide et pas de champ d'erreur.
- Semaine calendaire : la date de collecte est convertie en heure de Paris, puis rattachée au lundi de sa semaine. Libellé : numéro de semaine ISO et date du lundi (« S47 · 16/11 »).
- Clé d'une réponse : assistant, question, semaine calendaire. Contenu identique → doublon, compté une fois. Contenu différent → conflit, seul le plus ancien (date de collecte) compte.
- Taux = réponses valides avec l'événement ÷ réponses valides de la cellule. Aucune réponse valide → taux absent (affiché « — »). Taux combiné = somme des réponses avec l'événement sur les assistants ÷ somme des réponses valides, jamais la moyenne des taux.

**Point d'entrée de la détection : `detect(réponse, marques) → par marque { mention, citation }`**
- Mention : le nom de la marque ou l'un de ses alias apparaît comme mot entier dans le texte, sans tenir compte de la casse, avec des bornes de mot compatibles avec les lettres accentuées.
- Citation : un segment du nom d'hôte de l'URL d'une source est égal au nom de la marque en minuscules. Le titre de la source est ignoré.
- Présence : mention ou citation. Comptage binaire par réponse.
- Une réponse sans texte ni sources ne provoque pas d'erreur : aucune mention, aucune citation.

**Alias éditables**
- Un champ par marque, alias séparés par des virgules, recalcul immédiat, bouton de réinitialisation.
- Persistés dans le stockage local du navigateur ; la valeur lue est validée et, si elle est invalide, remplacée par les alias par défaut. Ce stockage ne contient que des préférences d'affichage et n'est pas une frontière de sécurité.

**Interface**
- Libellés en français, vocabulaire du glossaire. Pas de logos : noms et pastilles de couleur.
- Sélecteur unique Présence / Mention / Citation, qui pilote toutes les vues.
- Vue globale pleine largeur : barres groupées, une par marque et par semaine, hauteur = taux combiné ; infobulle avec le détail par assistant (taux et effectif).
- Trois cartes, une par assistant : même graphique, axe fixe 0–100 %, même ordre et mêmes couleurs ; tableau des valeurs exactes repliable.
- Semaine incomplète : style hachuré et effectif « n/20 », identiques dans toutes les vues.
- Panneau « Qualité des données » et affichage en lecture seule de la configuration.
- Import : sélecteur de fichier et bouton « Charger les données d'exemple ».
- Avant l'interface finale, trois prototypes d'interface radicalement différents, consommant le même rapport, sont comparés ; le meilleur de chacun est retenu et les prototypes sont supprimés.

**Outillage et dépôt**
- Biome (lint et formatage), husky et lint-staged ; avant chaque commit : vérification Biome des fichiers indexés, typage, tests. commitlint impose Conventional Commits.
- Un commit local par étape vérifiée, aucun push (fait par l'utilisateur). Aucune mention de l'agent IA dans l'historique Git ; les agents utilisés sont nommés dans la note et le journal.
- Code en anglais ; documentation (README, note, journal, glossaire) en français.

## Décisions de test

- Un bon test vérifie un comportement observable par un point d'entrée public, jamais un détail interne. Les modules internes (lecture, semaine, calculs) sont couverts à travers `analyze` et peuvent être remaniés librement.
- **`detect`** : « algorithme » n'est pas une mention de LG ; « SAMSUNG » et « Samsung Electronics » sont des mentions de Samsung ; « Bravia » est une mention de Sony ; un alias ajouté ou retiré change le résultat ; une source « Site officiel » sur le site de Samsung est une citation de Samsung ; une source de site de test n'est une citation d'aucune marque ; une réponse sans texte ne provoque pas d'erreur.
- **`analyze`**, sur de petits jeux de données écrits dans les tests : une réponse collectée le dimanche à 23 h UTC tombe dans la semaine suivante ; les formats de date « Z » et « +01:00 » sont acceptés ; un doublon compte une fois et est signalé ; un conflit garde le plus ancien et est signalé ; un timeout et une réponse vide sont exclus du dénominateur et signalés ; une réponse manquante est signalée ; deux mentions dans une réponse comptent pour une ; le taux combiné diffère de la moyenne des taux quand les effectifs diffèrent ; une cellule sans réponse valide n'a pas de taux.
- **`analyze`**, test d'intégration sur le vrai fichier de réponses : 242 enregistrements lus, 8 doublons, 4 collectes en échec, 1 réponse vide, 6 réponses manquantes (Gemini, semaine du 23/11, questions q15 à q20), Gemini à 14 réponses valides cette semaine-là, et les 22 enregistrements Gemini du dimanche 15/11 au soir (UTC) rattachés à la semaine du 16/11.
- **`loadAliases`** (si le temps le permet) : une valeur absente ou corrompue renvoie les alias par défaut.
- Pas de test automatisé de l'interface : vérification à la main dans le navigateur, en recoupant quelques chiffres avec ceux des tests.
- Pas d'antériorité : dépôt neuf.

## Hors périmètre

- Plusieurs clients et isolation de leurs données : traité dans la note (authentification, identifiant client tiré de la session, filtrage côté serveur, row-level security dans Postgres, aucune donnée d'un autre client envoyée au navigateur).
- Écran de création de projet et édition de la configuration (marque, concurrents, questions).
- Détail par question et accès au texte brut des réponses.
- Serveur et base de données.
- Sentiment, position dans la réponse, recommandation, part de voix.
- Domaines de citation éditables, logos, persistance des alias côté serveur.
- Plusieurs passages d'une même question par semaine et mesure de la variance.
- Déploiement et partage externe.

## Notes complémentaires

- Anomalies constatées dans les données fournies : deux formats de date, 8 doublons strictement identiques, 4 timeouts, 1 réponse vide sans champ d'erreur, 6 réponses manquantes, des enregistrements Gemini proches de minuit qui changent de semaine selon le fuseau, « algorithme » qui contient « lg », « SAMSUNG » en majuscules, « Bravia » sans « Sony », des sources « Site officiel » sans nom de marque.
- Limite de la collecte : un seul passage par question et par semaine, donc au plus 20 réponses par cellule ; un écart de 10 à 20 points d'une semaine à l'autre peut n'être que du bruit. À écrire dans la note.
- Correspondance avec le vocabulaire du marché, pour la note : taux de mention ≈ « Visibility » chez Peec ; taux de citation ≈ « Citation Coverage » chez Profound. Les outils du marché n'ont pas tous le même dénominateur : leurs scores ne sont pas comparables entre eux.
- Livrables à produire : README (lancement en moins de cinq minutes), note d'une page, journal de cinq interventions au plus sur l'agent, en français.

## Révisions après prototypes (décisions Q35 à Q40)

- **Calcul** : chaque assistant est calculé sur toutes ses réponses valides (ex. ChatGPT sur 20, Gemini sur 14 en S48). Pas de base commune, pas de seuil, pas de hachures : chaque cellule affiche n/20 et ses questions sans réponse valide avec leur cause. Une phrase signale les semaines où les assistants ne sont pas calculés sur les mêmes questions.
- **Conflit** : un enregistrement valide l'emporte sur un échec (nouvelle tentative), puis le plus ancien.
- **Interface finale** (composition validée) : structure de la variante « Matrice d'analyse » (en-tête, barre latérale gauche : import, indicateur, alias, configuration, qualité) ; matrice cliquable marques × (assistant × semaine) avec un groupe « Tous assistants » ; panneau de droite au clic (mention et citation par marque, tableau, questions sans réponse valide) ; section « Évolution » avec les courbes du taux combiné (variante « Rapport éditorial ») ; section « Par assistant » avec trois cartes en barres sur le même axe 0–100 % (variante « Tableau de bord »). Les prototypes sont archivés sur la branche `prototype/ui-variants`.
- **Affichage des réponses avec mentions surlignées** : hors périmètre (le brief range le détail par question dans la note) ; décrit dans la note comme évolution.
- **Fichiers d'exemple** pour tester l'import : `data/samples/`, résultats attendus vérifiés par des tests.
