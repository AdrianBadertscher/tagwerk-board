# Tagwerk

![Capture d'écran de Tagwerk](Tagwerk-Board.png)

[🇬🇧 English](README.md) | [🇩🇪 Deutsch](README.de.md) | [🇫🇷 Français](README.fr.md) | [🇮🇹 Italiano](README.it.md) | [🇵🇱 Polski](README.pl.md) | [🇪🇸 Español](README.es.md) | [🇳🇱 Nederlands](README.nl.md) | [🇨🇿 Čeština](README.cs.md)

---

Essaie-le en direct : [https://adrianbadertscher.github.io/tagwerk-board/](https://adrianbadertscher.github.io/tagwerk-board/)

Ton tableau Kanban personnel. Tes données restent sur ton appareil. Point final.

Tagwerk est un tableau Kanban privé et local-first, entièrement construit en HTML, JavaScript et CSS — pas de serveur, pas de comptes, pas de cloud, pas d'étape de build. Ouvre les fichiers, et ça marche. Tes tâches ne quittent jamais ta machine — c'est précisément pourquoi Tagwerk n'est pas conçu pour les équipes. C'est ton tableau, pour ton travail.

## Remerciements

- Tagwerk utilise la police **[JetBrains Mono](https://www.jetbrains.com/lp/mono/)** de JetBrains (licence SIL Open Font License).
- Ce projet est un fork de [Lewis-P-T/kanban-board](https://github.com/Lewis-P-T/kanban-board) — merci beaucoup pour cette excellente base !

## Pourquoi Tagwerk ?

La plupart des outils Kanban veulent tes données. Ils les synchronisent, les analysent, les hébergent et en tirent profit. Tagwerk prend la position opposée : il n'y a rien à intercepter et rien à fuiter, car tout s'exécute et se stocke localement dans ton navigateur. Privé par conception, pas par politique.

Si tu travailles seul — développeur, auteur, chercheur, planificateur — tu n'as pas besoin d'une plateforme collaborative. Tu as besoin d'un tableau rapide et élégant qui respecte ta vie privée. C'est Tagwerk.

## Fonctionnalités

- **Plusieurs tableaux** — crée, renomme et supprime des tableaux ; organise par projet ou garde un tableau d'archives
- **Cartes riches** — titre, description en Markdown avec aperçu en direct, date d'échéance avec jour de la semaine (saisie au format JJ.MM.AAAA, ou via le calendrier intégré à semaine commençant le dimanche, dimanches en rouge et jours ouvrés en gras), tags et champ « Concerne » avec suggestions automatiques issues des entrées existantes (valeurs personnalisées toujours autorisées). Le modèle Markdown prolonge automatiquement les cases à cocher et les puces lors de l'appui sur Entrée (une ligne de liste vide termine la liste), et les captures d'écran peuvent être collées via Ctrl+V comme images incorporées — mises à l'échelle automatiquement à 800px max, stockées localement dans localStorage et incluses dans l'export JSON. Un champ de recherche dans la barre d'outils permet de trouver une autre carte par ID ou titre et de l'insérer comme lien profond (`[Titre](index.html?detail-id=c42)`). Le bouton 📅 insère un marqueur de date (`---- JJ.MM.AAAA HH:MM ----...`) avec le curseur sur la ligne suivante
- **Priorités avec code couleur** — chaque carte porte une priorité haute / moyenne / basse, affichée en bande colorée à l'intérieur de la carte sur le bord gauche (vert pour basse, ambre pour moyenne, rouge pour haute) — toujours visible, indépendamment de l'état de la date. Balaye une colonne du regard et vois immédiatement ce qui mérite ton attention en premier — et reprends exactement là où tu t'étais arrêté des semaines plus tard
- **Historique traçable par carte** — chaque carte tient son propre journal des changements : quoi a changé, quand, et de quoi vers quoi — modifications de titre, changements de priorité, déplacements de date, mises à jour de tags et transitions de colonnes (« Déplacé : Planning → Done »). Le journal se trouve dans la vue détaillée de la carte, du plus récent au plus ancien, limité aux 30 dernières entrées
- **Sélection multiple** — coche les cases de plusieurs cartes, puis envoie tout le lot vers un autre tableau avec « Déplacer vers un tableau » (par ex. ton archive ou un tableau dédié à un projet). Des identifiants frais à l'arrivée évitent les collisions ; le glisser-déposer continue de fonctionner même quand des filtres masquent des cartes
- **Connexions visibles** — les cartes liées sont reliées par des fils animés (« amarres ») tracés à travers le tableau ; survoler une carte fait briller ses amarres tandis que les autres s'estompent
- **Workflow à quatre colonnes** — To Do (boîte d'entrée sans date), Planning (daté, groupé par date), En attente (voie de stationnement datée) et Terminé
- **Groupement par date** — les cartes dans Planning et En attente sont groupées sous des en-têtes de date. Les en-têtes de groupe Planning affichent `nombre/limite` et deviennent rouges quand la limite WIP par groupe est dépassée ; le groupe du jour est orange dans les deux colonnes
- **Limite WIP par groupe pour Planning** — configurable dans la vue statistiques ; s'applique à chaque groupe de date dans la colonne Planning
- **Règles de date intelligentes** — les cartes To Do sont toujours sans date ; saisir une date sur une carte To Do la déplace automatiquement vers Planning. Déplacer une carte vers En attente exige une date (sinon le déplacement est refusé). Déposer une carte sans date dans Planning lui attribue la date du groupe de dépôt, ou la date du jour en fallback. Déplacer vers To Do efface la date
- **Promotion automatique des cartes inactives** — au chargement du tableau, les cartes To Do datées passent en Planning, et toute carte dont la date d'échéance est atteinte migre vers Planning avec sa date remise à aujourd'hui (journalisée dans l'historique)
- **Filtrage et recherche puissants** — filtre par tag, concerne, priorité et date d'échéance (en retard, dû aujourd'hui, 7 prochains jours, sans date, plus une case « aujourd'hui ou avant ») ; tout filtre de date actif masque aussi la colonne Terminé. Recherche instantanée sur titres et descriptions avec correspondances surlignées. Les cartes en retard reçoivent un épais contour rouge, celles dues aujourd'hui un contour orange
- **Liens bidirectionnels** — relie des cartes entre elles ; les deux extrémités restent synchronisées automatiquement
- **Annuler / rétablir** — Ctrl+Z / Ctrl+Y (ou Ctrl+Shift+Z), par tableau et par session
- **Limites WIP** — configurables par colonne et par groupe de date dans Planning, avec avertissements visuels en cas de dépassement
- **Vue statistiques** — totaux, en retard, dus aujourd'hui, pourcentage d'accomplissement, répartition par priorité, diagramme en barres des cartes par colonne et configuration des limites WIP. Deux sous-vues : **Vue d'ensemble** (défaut) et **Objets** (carte interactive : cartes rectangulaires avec `[ID] – Titre`, `#tags` et `@concernés`, connexions en lignes, glisser pour repositionner, clic ouvre la carte. Champ de filtre et mode de couleur (Durée / Tag / Concerne) en haut)
- **Raccourcis clavier partout** — / pour chercher, n pour une nouvelle tâche, s pour les stats, ? pour l'aide, Ctrl+S pour exporter
- **Liens profonds** — partage un fragment d'URL comme index.html?detail-id=c42 pour ouvrir directement une carte précise
- **Glisser-déposer** — déplacement fluide des cartes entre et dans les colonnes, avec indicateur de dépôt ; les boutons fléchés sont une alternative tactile
- **Tri des colonnes par date** — les cartes avec échéance se placent en haut de chaque colonne, les plus anciennes d'abord ; les cartes sans date suivent dans leur ordre manuel, et celles partageant la même date gardent leur ordre de glisser-déposer
- **Thème clair et sombre** — suit automatiquement la préférence de ton système et se bascule à tout moment via le bouton de la barre d'outils (choix conservé) ; les cartes dans On Hold et Done sont grisées pour rester en retrait — gris clair en mode clair, plus sombres en mode sombre
- **Design anguleux** — volontairement aucun coin arrondi : colonnes, cartes, champs et boutons sont tous à angles vifs

## Export et import

- **Ctrl+S** ou le bouton Exporter sauvegarde tous les tableaux en une fois dans un unique fichier JSON horodaté — des exports successifs ne s'écrasent jamais
- L'import accepte soit un lot complet, soit un export classique d'un seul tableau ; les imports arrivent toujours comme nouveaux tableaux, si bien que rien d'existant n'est jamais écrasé et qu'une seule entrée corrompue ne fait jamais couler le reste de la sauvegarde
- L'historique des changements de chaque carte voyage avec chaque carte exportée ou déplacée — ta piste d'audit survit au voyage
- Un lien profond mène à tout moment vers les cartes archivées — caché ne veut pas disparu

## 8 langues

Allemand, anglais, français, italien, polonais, espagnol, néerlandais et tchèque — détectés automatiquement depuis ton navigateur, changeables à tout moment, conservés localement. Même les abréviations des jours suivent la langue active.

## Protection de la vie privée par conception

- Pas de serveur, pas de télémétrie, pas d'analytics — Tagwerk n'envoie rien nulle part
- Stockage local uniquement — tes tableaux vivent dans le localStorage de ton navigateur, sur ton appareil
- Imports validés — les données importées sont nettoyées et vérifiées par schéma, pas aveuglément crues
- Zéro dépendance — quatre fichiers, du HTML/CSS/JS pur ; tu peux lire chaque ligne

## Pour commencer

Aucune installation. Aucune inscription. Aucun build.

- Télécharge ou clone ce dépôt
- Ouvre `index.html` dans un navigateur moderne
- Crée ta première carte

C'est tout. Tes données sont sur ton appareil — et nulle part ailleurs.

### Pile technique

| Couche | Technologie |
| --- | --- |
| Structure | HTML sémantique avec fenêtres modales `<dialog>` |
| Logique | JavaScript natif (ES6+) |
| Styles | CSS écrit à la main, propriétés personnalisées, `prefers-color-scheme` |
| Stockage | localStorage (par tableau, plus métadonnées des tableaux) |
| Dépendances | Aucune |

Fonctionne hors ligne, depuis un dossier local ou hébergé sur n'importe quel serveur de fichiers statiques (ex. GitHub Pages).

## Pas pour les équipes — et fier de l'être

Tagwerk est volontairement mono-utilisateur. Pas d'avatars, pas de mentions, pas de flux d'activité, pas de notifications en lutte pour ton attention. Si tu dois collaborer, utilise un outil d'équipe avec ton équipe. Quand il ne s'agit que de toi et de ton travail, Tagwerk te donne de la concentration — sans donner tes données.

> Livré avec JetBrains Mono, © The JetBrains Mono Project Authors, SIL Open Font License 1.1 — voir `fonts/OFL.txt`

Simple, local et à toi seul. Essaie Tagwerk dès aujourd'hui.
