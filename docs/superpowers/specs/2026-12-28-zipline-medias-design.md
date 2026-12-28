# Les médias du portfolio sur Zipline

Description à valider avant de coder. Rédigée le 28 décembre 2026.

Repères : **[Lionel]** = décidé par Lionel. **[Proposé]** = choix proposé dans la discussion ou en écrivant ce document, à corriger s'il ne convient pas.

## Pourquoi

Lionel veut gérer ses images et ses vidéos depuis son back-office, librement, sans passer par GitHub ni ouvrir Zipline. Zipline devient la médiathèque, et se range tout seul.

## Ce qui est décidé

- **[Lionel]** Les images et les vidéos vont sur Zipline. Les textes restent au back-office.
- **[Lionel]** On ajoute et on supprime des médias directement dans `/admin/`, et Zipline suit aussitôt.
- **[Lionel]** Un média supprimé va dans une corbeille et peut être récupéré.
- **[Lionel]** Tout vit dans le dossier existant `nekketsu-portfolio`. Le back-office y crée des sous-dossiers d'après les flags.
- **[Lionel]** Un projet garde plusieurs flags. Le premier choisi décide du sous-dossier. Les flags actuels des projets ne changent pas.
- **[Lionel]** Flags et tags se choisissent dans une liste déroulante (déjà fait).

## Ce que Lionel voit

### Dans une fiche projet

Les champs « Image ou vidéo » (visuels et croquis) proposent :

- **Envoyer un fichier** : il part tout de suite dans Zipline, avec une progression visible.
- **Choisir dans la médiathèque** : reprendre un fichier déjà sur Zipline. Ceux de la corbeille n'y figurent pas.
- **Retirer** : le visuel quitte la fiche. Le fichier reste dans Zipline.

L'aperçu s'affiche dans le champ. Le même champ équipe l'application Photos.

### La page « Médias »

Une page du back-office, dans la barre d'outils :

- les fichiers de `nekketsu-portfolio`, avec un filtre par sous-dossier ;
- envoyer un ou plusieurs fichiers, en choisissant un flag dans une liste ou « Sans flag » (directement dans `nekketsu-portfolio`) ;
- copier le lien ;
- mettre un fichier à la corbeille ;
- ouvrir la corbeille, pour restaurer ou supprimer définitivement.

Elle lit Zipline à l'ouverture, au retour sur l'onglet et avec un bouton « Actualiser ». Elle ne garde aucune copie de la liste. **[Proposé]**

### Le rangement

| Situation | Où va le fichier |
|---|---|
| Projet avec au moins un flag | `nekketsu-portfolio/<nom français du premier flag>` |
| Projet encore sans flag | `nekketsu-portfolio`, puis le bon sous-dossier à l'enregistrement |
| Le premier flag change | Déplacé à l'enregistrement de la fiche |
| Application Photos | `nekketsu-portfolio` |
| Média supprimé | `nekketsu-portfolio/Corbeille` |

- Un sous-dossier est créé au premier fichier qui en a besoin, jamais d'avance.
- Déplacer un fichier ne change pas son lien.
- L'enregistrement d'un projet ne déplace que les fichiers de ce projet, et jamais ceux de la corbeille. Une photo de l'application Photos reste où elle est.
- Un fichier partagé par deux projets suit le dernier projet enregistré. **[Proposé]**
- Renommer un flag ne renomme pas le dossier Zipline : un nouveau est créé, et les fichiers y vont quand on réenregistre leur projet. **[Proposé]**

### La corbeille

Le détail ci-dessous est **[Proposé]**.

**Supprimer** déplace le fichier dans `nekketsu-portfolio/Corbeille`, créé à la première suppression. Le fichier garde son lien. Une confirmation n'apparaît que si un projet ou une photo l'utilise encore, en disant où, ou si la vérification a échoué.

**Un média à la corbeille reste visible sur le site tant qu'une fiche l'utilise.** Pour l'enlever du site, on le retire de la fiche. Ainsi, une suppression par erreur ne casse rien. Dans la fiche, le champ signale « Dans la corbeille » et propose de le restaurer.

**Restaurer** remet le fichier dans le sous-dossier d'un flag, ou « Sans flag ». Le choix est rempli d'avance avec le premier flag du projet qui l'utilise, sinon « Sans flag ». Zipline ne retient pas le dossier d'origine, et le back-office non plus.

**Supprimer définitivement** n'est possible que depuis la corbeille, pour un fichier, ou pour tous avec « Vider la corbeille ». C'est sans retour. La confirmation affiche les fichiers et les projets ou photos qui les utilisent encore. « Vider » ne supprime que les fichiers affichés à ce moment-là.

Ensuite, un média encore cité par une fiche disparaît du site à la reconstruction suivante, sans rien casser d'autre. Une vidéo cesse de se lire tout de suite.

À savoir :

- La corbeille ne se vide jamais toute seule. Ses fichiers occupent toujours de la place sur Zipline.
- Un fichier à la corbeille reste accessible à qui possède son lien. Pour le rendre inaccessible, il faut le supprimer définitivement.
- Une suppression faite directement dans Zipline est définitive : elle ne passe pas par cette corbeille.
- Si la recherche des usages échoue, la confirmation le dit au lieu d'affirmer que le fichier est libre.

### Pour les visiteurs

Rien ne change dans l'apparence. Un nouveau média apparaît une fois la fiche enregistrée et le site reconstruit.

## Comment ça marche

```mermaid
flowchart LR
  A["/admin/"] -->|session| S[Serveur Node]
  S -->|token Zipline| Z[Zipline]
  A -->|la fiche garde le lien| G[GitHub]
  G -->|commit| C[Reconstruction]
  Z -->|copie des images| C
  Z -->|lecture des vidéos| V[Visiteur]
  C --> V
```

### Réglages

| Variable Coolify | Contenu | Quand |
|---|---|---|
| `ZIPLINE_URL` | adresse de Zipline, en `https://` | runtime et build |
| `ZIPLINE_TOKEN` | le token | runtime seulement |

Zipline 4.4.2 minimum (premiers sous-dossiers). L'API a été lue dans le code de la 4.8.5 : vérifier la version installée avant de commencer. Le `Dockerfile` et `docs/deploiement.md` doivent connaître les deux variables, et `.env.example` aussi.

### Le serveur

De nouvelles routes sous `/api/admin/medias`, réservées à une session valable, avec le contrôle d'origine des routes existantes :

- **lister** les sous-dossiers et leurs fichiers ;
- **envoyer** un fichier, avec un flag facultatif ;
- **ranger** les fichiers d'un projet selon son premier flag ;
- **chercher les usages** d'un fichier ;
- **mettre à la corbeille** un fichier ;
- **restaurer** un fichier, avec un flag facultatif ;
- **supprimer définitivement** un ou plusieurs fichiers de la corbeille.

Règles :

- Le token ne sort jamais du serveur, ni dans une réponse, ni dans le journal.
- **Le token ouvre tout le compte Zipline.** Avant de supprimer ou de déplacer, le serveur vérifie donc que le fichier est bien dans `nekketsu-portfolio` ou l'un de ses sous-dossiers. Sinon, il refuse.
- La suppression définitive exige en plus que le fichier soit dans `Corbeille` à ce moment-là. C'est le serveur qui le vérifie, pas seulement l'écran.
- « Corbeille » est un nom réservé : un flag qui porterait ce nom est refusé au rangement, avec un message clair.
- Le navigateur envoie l'identifiant d'un flag, jamais un nom ou un numéro de dossier libre. Le serveur lit le nom dans `classement.json` sur GitHub, à jour même avant la reconstruction.
- `nekketsu-portfolio` est cherché à la racine du compte. S'il manque, une erreur claire : il n'est pas recréé en silence.
- Les créations de dossier passent l'une après l'autre. Zipline n'en accepte qu'une toutes les deux secondes et autorise deux dossiers du même nom : deux envois simultanés ne doivent pas créer de doublon.
- Les fichiers traversent le serveur en flux, sans être gardés en mémoire. La limite de 20 Ko des formulaires ne s'applique pas à cette route.

### L'API de Zipline

| Besoin | Appel |
|---|---|
| Se connecter | en-tête `Authorization: <token>`, sans « Bearer » |
| Lister les dossiers | `GET /api/user/folders` |
| Créer un sous-dossier | `POST /api/user/folders` avec `name` et `parentId` |
| Envoyer | `POST /api/upload`, en-tête `x-zipline-folder: <id>` |
| Lister les fichiers d'un dossier | `GET /api/user/files?folder=<id>&page=1&perpage=100`, page par page |
| Déplacer, mettre à la corbeille, restaurer | `PATCH /api/user/files/transaction` avec `files` et `folder` |
| Supprimer définitivement | `DELETE /api/user/files/<id>`, un fichier après l'autre |

- Pour supprimer définitivement, ne pas utiliser la suppression groupée : sans son option `delete_datasourceFiles`, elle laisse le fichier sur le disque.
- Les fiches gardent l'adresse `/raw/<nom>`. L'adresse `/u/` peut afficher une page au lieu du fichier, selon les réglages du compte.
- À l'envoi, garder le nom d'origine (`x-zipline-original-name`) et envoyer `x-zipline-deletes-at: never`, au cas où le Zipline de Lionel aurait une expiration par défaut. Si Zipline refuse « never » (une durée maximale est réglée), l'envoi échoue avec un message clair : un média du site ne doit pas expirer. Ni mot de passe, ni nombre de vues.

### Les fichiers acceptés **[Proposé]**

- Images JPG, PNG et WebP, converties en WebP qualité 85 par Zipline (`x-zipline-image-compression-type` et `-percent`).
- Vidéos MP4 (H.264) et WebM, sans conversion.
- 95 Mo au plus. Zipline est réglé par défaut sur 100 Mo ; au-delà, il faudrait un envoi en morceaux.
- Plusieurs fichiers partent l'un après l'autre, pour respecter la limite de débit de Zipline.
- Le serveur Node coupe par défaut une requête après cinq minutes : prévoir plus pour les vidéos sur une connexion lente.

### Le back-office

Sveltia CMS (5.22) permet un champ sur mesure (`registerFieldType`), une page (`registerCustomPage`) et une action après enregistrement (`postSave`). Les composants utilisent le React fourni par le CMS, pas celui du site.

- La valeur du champ reste un texte : un chemin `/src/assets/photos/...` ou une adresse Zipline. Le format des fiches ne change pas.
- Le champ lit le premier flag dans la fiche ouverte.
- Après l'enregistrement d'un projet, `postSave` demande au serveur de ranger ses fichiers Zipline. Si ça échoue, la fiche est quand même enregistrée, et un message le dit.
- L'aperçu des visuels dans la liste des projets et dans la liste « Visuels » dépend de Sveltia : vérifier qu'il accepte un champ sur mesure. Sinon, il se limite au champ lui-même.
- En local (`npm run dev`), il n'y a pas de session : le champ montre les médias existants et explique que l'envoi se fait en ligne.

### La reconstruction du site

Avant le build, un script lit les fiches et copie leurs **images** Zipline dans un dossier ignoré par Git. Elles suivent ensuite le même chemin que les photos actuelles : empreinte dans le nom, miniature de 640 px, et grande image limitée à 2000 px de large.

| Zipline répond | Résultat |
|---|---|
| Le fichier | Il est copié |
| 404 | Avertissement dans le journal ; ce visuel est ignoré, le build continue |
| Autre erreur, ou aucune réponse | Le build s'arrête après quelques essais ; la version en ligne reste en place |

- Le script ne télécharge que depuis `ZIPLINE_URL`. Sans adresse Zipline dans les fiches, il ne fait rien et la variable n'est pas exigée.
- `npm run dev` et `npm run build:apercu` lancent aussi le script.
- Les **vidéos** ne sont pas copiées : le site les lit sur Zipline, qui gère la lecture par morceaux.
- L'ouverture en grand dessine la vidéo en WebGL : les balises `<video>` venant de Zipline doivent porter `crossOrigin="anonymous"`. Zipline autorise les lectures depuis un autre site.

### Si Zipline tombe

| Où | Ce qui se passe |
|---|---|
| Images du site | Toujours visibles |
| Vidéos du site | Le diaporama passe au visuel suivant. Si aucun visuel ne se charge, il s'arrête au lieu de tourner en boucle |
| Page « Médias » et envois | Un message clair ; les textes restent modifiables |

**[Proposé]** L'image fixe à la place d'une vidéo, évoquée plus tôt, est abandonnée : elle demanderait un second fichier par vidéo. Le back-office conseille plutôt une image en première position, car elle sert de couverture.

## Ce qui ne change pas

- Les 90 images actuelles restent dans le projet et continuent de fonctionner.
- Les icônes, le portrait, la photo « À propos » et l'image de partage gardent leur fonctionnement.
- La connexion au back-office, et les flags des projets.

## Hors du chantier

- Déplacer les anciennes images vers Zipline.
- Envoyer des fichiers de plus de 95 Mo.
- Recadrer ou retoucher dans le back-office.
- Vider la corbeille automatiquement après un délai.
- Supprimer automatiquement les fichiers inutilisés ou les dossiers vides.

## Ce qui serait un échec

- Le token visible dans le navigateur, le code ou un journal.
- Un fichier supprimé hors de `nekketsu-portfolio`.
- Un fichier supprimé définitivement sans être passé par la corbeille.
- Un site bloqué ou cassé parce qu'un média a disparu.
- Des dossiers en double dans Zipline.

## Ce que Lionel doit faire

1. Vérifier que Zipline est en 4.4.2 ou plus récent.
2. Mettre `ZIPLINE_URL` et `ZIPLINE_TOKEN` dans Coolify. Ne jamais envoyer le token dans une conversation.
3. Prévoir une sauvegarde de Zipline : ces fichiers ne sont plus dans l'historique GitHub.

## Vérifications

Tests automatiques, avec un faux Zipline comme le faux GitHub de `server/admin.test.mjs` :

- sans session, toutes les routes refusent ;
- le token n'apparaît dans aucune réponse ;
- un fichier hors de `nekketsu-portfolio` ne peut être ni supprimé ni déplacé ;
- supprimer déplace dans `Corbeille` sans changer le lien, et restaurer l'en sort ;
- un fichier hors de la corbeille ne peut pas être supprimé définitivement ;
- enregistrer un projet ne sort pas ses fichiers de la corbeille ;
- deux envois simultanés pour un même flag ne créent qu'un dossier ;
- sans flag, le fichier va dans `nekketsu-portfolio` ;
- le premier flag change : le fichier est déplacé ;
- le script de build copie une image, ignore une 404 et s'arrête sur une panne ;
- `src/data/data.test.mjs` accepte les adresses Zipline et vérifie toujours les chemins locaux.

À la main, sur le vrai Zipline : envoyer une image et une vidéo, les voir sur le site, changer le premier flag, mettre à la corbeille, restaurer, supprimer définitivement, et lire la vidéo sur iPhone.

## Ordre de construction **[Proposé]**

1. Le serveur et ses tests.
2. L'affichage sur le site : copie des images, lecture des vidéos.
3. Le champ dans les fiches et le rangement à l'enregistrement.
4. La page « Médias » et la corbeille.
5. Les guides `docs/deploiement.md` et `docs/back-office.md`.
