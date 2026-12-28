# Le back-office

[Retour au README](../README.md)

Il se trouve sur `/admin/`. Tout le contenu du site s'y modifie, sans toucher au code.

Un seul mot de passe ouvre le back-office. Le serveur garde le jeton GitHub : il n'arrive jamais dans le navigateur.

## Première mise en route

1. Sur GitHub : Settings, Developer settings, Personal access tokens, Fine-grained tokens. Crée un jeton limité au dépôt `portfolio-lionel-zohoun-v8`, avec « Contents » en lecture et écriture. Note sa date d'expiration : il faudra le renouveler.
2. Dans Coolify, colle-le dans `GITHUB_TOKEN`, puis redéploie.
3. Ouvre `/admin/`, clique sur « Mot de passe oublié ? » : le lien reçu par mail sert à choisir ton premier mot de passe (12 caractères au moins).

## Le mot de passe

- Changer de mot de passe : déconnecte-toi, ou ouvre `/admin/compte/`, puis « Changer de mot de passe ». Tous les appareils sont déconnectés.
- Mot de passe oublié : un lien valable 30 minutes, qui ne sert qu'une fois, part vers `CONTACT_TO`, ou vers `ADMIN_EMAIL` si tu remplis cette variable.
- Une session dure sept jours. Cinq essais de connexion par visiteur toutes les dix minutes.

## Modifier le contenu

Modifie, enregistre. Chaque enregistrement est un commit GitHub, donc tu peux revenir en arrière. Le site se met à jour tout seul après le build.

### Projets

Une fiche par projet : nouveau, supprimer, réorganiser, dupliquer. Dans la fiche :

- « Visible sur le site » : décoché, le projet reste dans le back-office et disparaît du site.
- « Dossier du client » : pour un client qui a plusieurs projets. Vide, le projet est un fichier seul dans Documents.
- « Visuels » : des images (JPG, PNG, WebP) ou des vidéos (MP4 en H.264 ou WebM), 95 Mo au plus. « Envoyer un fichier » les range sur Zipline, dans le dossier du premier flag. En première position, préfère une image : elle sert de couverture. Dans le diaporama, une vidéo va jusqu'à sa fin avant de passer au visuel suivant.
- « Flags » : ce qu'est le projet (Logo design, Web design...). Le premier choisi s'affiche en jaune, tous apparaissent dans « More info ». Ils rangent aussi le projet dans les sous-dossiers de Documents.
- « Tags » : les filtres du Finder. Ils ne s'écrivent pas sur le projet. Freelance : seul. Na collabo : avec quelqu'un. Skill exploration : école et fictif.

### Médias

Les images et vidéos des projets, et celles de l'application Photos, vivent sur Zipline, dans `nekketsu-portfolio`. Pour le brancher, voir [Mettre en ligne](deploiement.md).

- Le premier flag du projet décide du sous-dossier. Si tu le changes, les fichiers suivent à l'enregistrement. Un fichier partagé par deux projets va dans le dossier du dernier enregistré.
- La page « Médias », en haut à gauche, liste tout : envoyer, copier un lien, mettre à la corbeille, restaurer.
- La corbeille est le sous-dossier « Corbeille » de Zipline. Un fichier y garde son lien, donc il reste visible sur le site tant qu'une fiche l'utilise. « Supprimer définitivement » est sans retour.
- « Images du dépôt », dans une fiche, donne accès aux anciennes images, rangées sur GitHub.

### Dossiers clients

Un dossier apparaît dès que deux projets visibles le choisissent. Avec un seul, le projet prend sa place. Si tu renommes un dossier, choisis de nouveau son nom dans ses projets.

### Contenus

Tout le reste, une page par sujet :

| Page | Ce que tu y changes |
|---|---|
| Notes | Behind the visual, services, parcours, expériences, soft skills. Tu peux en ajouter, en masquer, les réordonner |
| À propos et read me.txt | Titre, rôles, post-it, photo, chiffres, read me |
| Bureau | Portrait, métier, mots qui tombent, Open to work, notifications |
| Flags, tags et sous-dossiers | La liste des flags, celle des tags, et les flags que réunit chaque sous-dossier de Documents |
| Application Photos, Applications, Lecteur Spotify, Corbeille | Leur contenu |
| Contact et liens | E-mail affiché, téléphone, CV, portfolio, réseaux |
| Google, partage | Titres, descriptions et image de partage |

L'anglais laissé vide reprend le français. Les JPG et PNG sont convertis en WebP à l'envoi. Restent dans le code : les libellés de l'interface (menus, boutons) et la mise en page.

## En local, sans GitHub

1. Lance `git init` dans le dossier, si ce n'est pas déjà un dépôt.
2. Lance `npm run dev`, puis ouvre http://localhost:5173/admin/ dans Chrome.
3. Clique sur « Travailler avec un dépôt local » et choisis le dossier. Aucun mot de passe n'est demandé.
