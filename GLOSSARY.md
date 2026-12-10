# Suivi GEO

Mesure la fréquence à laquelle une marque suivie et ses concurrents apparaissent dans les réponses que des assistants IA donnent à un ensemble fixe de questions, semaine après semaine.

Les termes du code (en anglais) sont indiqués entre parenthèses.

## Collecte

**Réponse** (`response`) :
Ce qu'un assistant a renvoyé pour une question pendant une semaine calendaire : un texte de réponse et une liste de sources.
_À éviter_ : résultat, collecte, enregistrement

**Réponse valide** (`valid response`) :
Réponse qui contient un vrai texte. Les collectes en échec (timeout, réponse vide) et les réponses absentes du jeu de données ne sont pas des réponses valides.
_À éviter_ : réponse réussie

**Doublon** (`duplicate`) :
Deux enregistrements d'une même réponse (même assistant, même question, même semaine calendaire) au contenu identique. Un seul compte ; le doublon est signalé.

**Conflit** (`conflict`) :
Deux enregistrements d'une même réponse (même assistant, même question, même semaine calendaire) au contenu différent. Un enregistrement valide l'emporte sur un échec (nouvelle tentative réussie), puis le plus ancien ; le conflit est signalé.

**Semaine calendaire** (`calendar week`) :
Du lundi au dimanche, heure de Paris. Une réponse appartient à la semaine de sa collecte, heure de Paris.
_À éviter_ : semaine UTC, semaine glissante

## Détection

**Alias** (`alias`) :
Nom propre à une marque (gamme ou technologie qu'elle seule commercialise) qui vaut le nom de la marque. Une technologie partagée par plusieurs marques n'est jamais un alias.
_À éviter_ : synonyme, variante

**Mention** (`mention`) :
La marque, ou l'un de ses alias, est nommée dans le texte d'une réponse.
_À éviter_ : citation, référence

**Citation** (`citation`) :
L'une des sources d'une réponse appartient au site de la marque.
_À éviter_ : mention, lien

**Présence** (`presence`) :
La marque a une mention ou une citation (ou les deux) dans une réponse. La présence ne dit rien de la recommandation de la marque par l'assistant.
_À éviter_ : visibilité, recommandation

## Indicateurs

**Taux de présence** (`presence rate`) :
Pour un assistant et une semaine calendaire, part des réponses valides dans lesquelles la marque a une présence. Une marque compte au plus une fois par réponse.
_À éviter_ : visibilité, score, part de voix

**Taux combiné** (`combined rate`) :
Taux calculé sur tous les assistants ensemble pour une semaine calendaire : total des réponses avec présence (ou mention, ou citation) ÷ total des réponses valides. Ce n'est pas la moyenne des taux par assistant.
_À éviter_ : moyenne, score global

**Question sans réponse valide** (`gap`) :
Pour un assistant et une semaine calendaire, question suivie qui n'a pas de réponse valide, avec sa cause : absente du fichier, collecte en échec ou réponse vide. Chaque assistant reste calculé sur toutes ses réponses valides ; les questions sans réponse valide sont signalées, jamais comptées comme une absence de la marque.
_À éviter_ : semaine incomplète, donnée manquante

**Taux de mention** (`mention rate`) :
Même calcul que le taux de présence, en ne retenant que les mentions.

**Taux de citation** (`citation rate`) :
Même calcul que le taux de présence, en ne retenant que les citations.
