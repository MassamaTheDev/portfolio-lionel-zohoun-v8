# Portfolio de Lionel Zohoun

Un bureau macOS en React, une version simple sur une page, un back-office et un formulaire de contact. Le tout tourne sur ton VPS, dans un seul conteneur.

| Adresse | Ce que c'est |
|---|---|
| `/` | Le bureau |
| `/simple/` | La version simple, écrite en HTML complet pour Google et les lecteurs d'écran |
| `/admin/` | Le back-office |
| `/admin/compte/` | Connexion au back-office, changement et oubli du mot de passe |
| `/api/contact` | Le service du formulaire |

## Travailler sur ton ordinateur

Il faut Node.js 22 ou plus récent.

```bash
npm install
npm --prefix server install
npm run dev      # le site, sur http://localhost:5173
npm start        # dans un second terminal : le service du formulaire
npm test         # les contenus se répondent (flags, dossiers, visuels), et le formulaire
npm run build    # le site final, dans dist/
```

## Mettre en ligne sur le VPS

### 1. Envoyer le code sur GitHub

Crée un dépôt vide nommé `portfolio-lionel-zohoun-v8` sur ton compte MassamaTheDev, puis dans ce dossier :

```bash
git init -b main
git add .
git commit -m "Portfolio, première version"
git remote add origin https://github.com/MassamaTheDev/portfolio-lionel-zohoun-v8.git
git push -u origin main
```

Un autre nom de dépôt ? Change aussi la ligne `backend` dans `admin/main.ts`.

### 2. Créer l'application dans Coolify

1. Nouvelle ressource, depuis ton dépôt GitHub, branche `main`.
2. Type de build : **Railpack** (réglé par `railpack.json`, laisse vides les commandes d'installation, de build et de démarrage). « Site statique » décoché. Port exposé : **3000**.
3. Domaine : ton adresse, avec `https://`.
4. Stockage persistant : un volume monté sur **`/data`**, indispensable. Il garde les messages et le mot de passe du back-office. Sans lui, le mot de passe ne peut pas être enregistré.
5. Variables d'environnement :

| Variable | Valeur | À savoir |
|---|---|---|
| `SITE_URL` | `https://ton-domaine.fr` | Disponible **au build et au runtime**. Sert au plan du site, à l'image de partage et au lien de récupération du mot de passe. |
| `SMTP_PASS` | ton mot de passe d'application Google | **Runtime seulement**, pas au build. Voir « Recevoir les messages dans Gmail ». Uniquement dans Coolify, jamais dans le code. |
| `GITHUB_TOKEN` | un jeton GitHub | **Runtime seulement**, pas au build. Voir « Le back-office ». |

6. Healthcheck : type HTTP, port `3000`, chemin `/api/sante`. L'ancienne version reste en ligne jusqu'à ce que la nouvelle réponde.
7. Déploie, puis active le déploiement automatique : chaque envoi sur GitHub met le site à jour.

### 3. Vérifier

- Ouvre le site, envoie-toi un message depuis Contact.
- Ouvre `/simple/` et `/sitemap.xml`.
- Dans la Google Search Console, ajoute le domaine et donne l'adresse du sitemap.

## Recevoir les messages dans Gmail

Le service est déjà réglé pour lioneldzohoun@gmail.com. Il manque un seul réglage, à faire une fois :

1. Active la validation en deux étapes sur ton compte Google (myaccount.google.com, Sécurité). Sans elle, l'étape 2 n'existe pas.
2. Ouvre https://myaccount.google.com/apppasswords et crée un mot de passe d'application nommé « Portfolio ». Google affiche 16 lettres, une seule fois.
3. Dans Coolify, colle-les dans la variable `SMTP_PASS`, puis redéploie.
4. Dans le journal de Coolify, tu dois lire « E-mails prêts : les messages arrivent sur lioneldzohoun@gmail.com ». Si tu lis « Connexion à la boîte mail refusée », le mot de passe est faux ou révoqué.

Les e-mails arrivent de ta propre adresse, avec pour objet « Portfolio : message de ... ». « Répondre » écrit directement au visiteur.

À savoir : changer le mot de passe de ton compte Google révoque les mots de passe d'application. Il faut alors en recréer un.

Pour une autre boîte, ajoute `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` et `CONTACT_TO` (voir `.env.example`).

## Le formulaire

Chaque message est d'abord enregistré dans `/data/messages.jsonl`, puis envoyé par e-mail. Si l'envoi échoue, le message n'est donc pas perdu. Pour les lire, dans le terminal de Coolify :

```bash
cat /data/messages.jsonl
```

Sans `SMTP_PASS`, le site marche et enregistre, mais n'envoie pas d'e-mail. Protections : champs vérifiés côté serveur, champ piège contre les robots, cinq messages par visiteur toutes les dix minutes.

Ce fichier contient des noms et des e-mails : supprime les anciens messages quand ils ne servent plus.

## Le back-office

Un seul mot de passe ouvre le back-office. Le serveur garde le jeton GitHub : il n'arrive jamais dans le navigateur.

**Première mise en route**

1. Sur GitHub : Settings, Developer settings, Personal access tokens, Fine-grained tokens. Crée un jeton limité au dépôt `portfolio-lionel-zohoun-v8`, avec « Contents » en lecture et écriture. Note sa date d'expiration : il faudra le renouveler.
2. Dans Coolify, colle-le dans `GITHUB_TOKEN`, puis redéploie.
3. Ouvre `/admin/`, clique sur « Mot de passe oublié ? » : le lien reçu par mail sert à choisir ton premier mot de passe (12 caractères au moins).

**Ensuite**

- Changer de mot de passe : déconnecte-toi, ou ouvre `/admin/compte/`, puis « Changer de mot de passe ». Tous les appareils sont déconnectés.
- Mot de passe oublié : un lien valable 30 minutes, qui ne sert qu'une fois, part vers `CONTACT_TO`, ou vers `ADMIN_EMAIL` si tu remplis cette variable.
- Une session dure sept jours. Cinq essais de connexion par visiteur toutes les dix minutes.

Modifie, enregistre. Chaque enregistrement est un commit GitHub, donc tu peux revenir en arrière. Le site se met à jour tout seul après le build.

**Projets.** Une fiche par projet : nouveau, supprimer, réorganiser, dupliquer. Dans la fiche :

- « Visible sur le site » : décoché, le projet reste dans le back-office et disparaît du site.
- « Dossier du client » : pour un client qui a plusieurs projets. Vide, le projet est un fichier seul dans Documents.
- « Visuels » : des images ou des vidéos (MP4 en H.264 ou WebM, 20 Mo au plus). Dans le diaporama, une vidéo va jusqu'à sa fin avant de passer au visuel suivant.
- « Flags » : ce qu'est le projet (Logo design, Web design...). Le premier coché s'affiche en jaune, tous apparaissent dans « More info ». Ils rangent aussi le projet dans les sous-dossiers de Documents.
- « Tags » : les filtres du Finder. Ils ne s'écrivent pas sur le projet. Freelance : seul. Na collabo : avec quelqu'un. Skill exploration : école et fictif.

**Dossiers clients.** Un dossier apparaît dès que deux projets visibles le choisissent. Avec un seul, le projet prend sa place. Si tu renommes un dossier, choisis de nouveau son nom dans ses projets.

**Contenus.** Tout le reste, une page par sujet :

| Page | Ce que tu y changes |
|---|---|
| Notes | Behind the visual, services, parcours, expériences, soft skills. Tu peux en ajouter, en masquer, les réordonner |
| À propos et read me.txt | Titre, rôles, post-it, photo, chiffres, read me |
| Bureau | Portrait, métier, mots qui tombent, Open to work, notifications |
| Flags, tags et sous-dossiers | La liste des flags, celle des tags, et les flags que réunit chaque sous-dossier de Documents |
| Application Photos, Applications, Lecteur Spotify, Corbeille | Leur contenu |
| Contact et liens | E-mail affiché, téléphone, CV, portfolio, réseaux |
| Google, partage | Titres, descriptions et image de partage |

L'anglais laissé vide reprend le français. Les images sont converties en WebP à l'envoi. Restent dans le code : les libellés de l'interface (menus, boutons) et la mise en page.

En local, sans GitHub : `npm run dev`, ouvre `/admin/` dans Chrome, « Travailler avec un dépôt local », choisis ce dossier (après `git init`).

## Où modifier quoi

```
src/
  assets/       icons, photos (celles du back-office), images
  components/   les morceaux réutilisables, rangés par famille
    Buttons/    interrupteur clair / sombre
    Desktop/    barre de menus, dock, portrait, dossiers, notifications, Spotify, Open to work
    Form/       formulaire de contact
    Icons/      icônes au trait
    Media/      image ou vidéo, ouverture en grand
    Notes/      corps d'une note
    Project/    icône d'un projet, blocs repliables, vidéo du diaporama
    Simple/     cartes de la version simple
    Trash/      le fauteuil
    Window/     cadre des fenêtres, objets déplaçables
  pages/        un fichier par écran ou application : Finder, Project, Notes, Photos, About, Simple...
  layouts/      le cadre qui accueille chaque application
  hooks/        comportements réutilisables : carrousel, batterie, heure, écran étroit
  context/      ce que tout le site partage : langue, thème, fenêtres ouvertes
  services/     ce qui parle à l'extérieur : envoi du formulaire, Spotify
  utils/        petites fonctions
  data/         tous les textes et réglages (JSON écrits par le back-office), et content.ts qui les met en forme
  styles/       index.css : couleurs des deux thèmes, verre, animations
  App.tsx, main.tsx
```

Dans un import, `@/` veut dire « depuis src/ ». Pas de fichier CSS par composant : les styles sont des classes Tailwind, écrites dans le composant.

Ailleurs : `admin/main.ts` contient les champs du back-office, `admin/compte/` la page de connexion, `server/index.mjs` le serveur et le formulaire, `server/admin.mjs` le mot de passe.

`npm run build:apercu` fabrique le bureau dans un seul fichier HTML, pratique pour montrer une version avant de la mettre en ligne. Le formulaire y est simulé.
