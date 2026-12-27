# Portfolio de Lionel Zohoun

Mon portfolio de designer UI/produit et directeur artistique, sous la forme d'un bureau macOS : les projets sont des dossiers, les sections sont des applications, et tout se déplace.

**[Voir le site](https://lionelzohoun.ratelabs.cloud)** | [Version simple, sur une page](https://lionelzohoun.ratelabs.cloud/simple/)

[![Le bureau : portrait, nom, dossiers de projets, dock et lecteur Spotify](docs/images/bureau.jpg)](https://lionelzohoun.ratelabs.cloud)

## Aperçu

| | |
|---|---|
| ![Le Finder, filtré sur Brand design](docs/images/finder.jpg) | ![La fenêtre d'un projet, avec son diaporama et son étude de cas](docs/images/projet.jpg) |
| **Finder** : les projets par client, par discipline ou par tag | **Projet** : images ou vidéos, contexte, défi, approche |
| ![L'écran verrouillé, où des étiquettes tombent](docs/images/verrou.jpg) | ![La version simple, en cartes](docs/images/simple.jpg) |
| **Écran verrouillé** : des étiquettes à attraper et à lancer | **Version simple** : tout le contenu, sans fenêtres ni physique |

![Sur téléphone : le bureau, les notes en carrousel, les photos avec miniatures](docs/images/telephone.jpg)

## Ce qu'on y trouve

- **Un vrai bureau** : fenêtres qui s'ouvrent depuis leur icône, dock à effet de loupe, menus, notifications, corbeille.
- **Des applications** : Finder, Notes, Photos, Apps, Contact, Liens, À propos, read me.txt éditable, lecteur Spotify.
- **Deux langues, deux thèmes** : français et anglais, sombre et clair. Le choix est retenu.
- **Pensé pour tous** : version simple lisible sans JavaScript, clavier, animations réduites si l'appareil le demande.
- **Pensé pour le téléphone** : notes en carrousel, photos à glisser.
- **Un back-office** : textes, projets, images et vidéos se modifient sans toucher au code.

## Technique

| Rôle | Outils |
|---|---|
| Interface | React 19, TypeScript, Vite 8 |
| Styles | Tailwind CSS 4 |
| Mouvement | Motion, Matter.js (chute des étiquettes), OGL (ouverture des visuels en WebGL) |
| Contenu | Fichiers JSON, écrits par Sveltia CMS |
| Serveur | Node.js, sirv, Nodemailer |
| Hébergement | VPS, Coolify, Railpack |

```mermaid
flowchart LR
  V[Visiteur] --> S[Serveur Node]
  S --> P["Pages : / et /simple/"]
  S -->|formulaire| G[Gmail]
  L[Lionel] -->|mot de passe| A["/admin/"]
  A --> S
  S -->|jeton gardé côté serveur| H[Dépôt GitHub]
  H -->|chaque commit| C[Coolify]
  C -->|reconstruit| S
```

Trois choix qui comptent :

- **Pas de base de données.** Le contenu vit dans `src/data/`. Chaque modification du back-office est un commit : tout s'annule.
- **Le jeton GitHub ne quitte jamais le serveur.** Le navigateur ne reçoit qu'une session, ouverte par mot de passe.
- **Un message est enregistré avant d'être envoyé.** Si l'e-mail échoue, il reste sur le serveur.

## Lancer le projet

Il faut Node.js 22 ou plus récent.

```bash
git clone https://github.com/MassamaTheDev/portfolio-lionel-zohoun-v8.git
cd portfolio-lionel-zohoun-v8
npm install
npm --prefix server install
npm run dev
```

Le site s'ouvre sur http://localhost:5173.

| Commande | Ce qu'elle fait |
|---|---|
| `npm run dev` | Le site, avec mise à jour en direct |
| `npm start` | Le serveur du formulaire, dans un second terminal |
| `npm test` | Vérifie les contenus, le formulaire et le mot de passe |
| `npm run lint` | Relit le code |
| `npm run build` | Le site final, dans `dist/` |
| `npm run build:apercu` | Le bureau dans un seul fichier HTML, pour montrer une version. Le formulaire y est simulé |

## Organisation du code

<details>
<summary>Voir les dossiers</summary>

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

admin/          le back-office : ses champs, et la page de connexion (compte/)
server/         le serveur, le formulaire et le mot de passe, avec leurs tests
simple/         la page de la version simple
scripts/        l'écriture du HTML de la version simple, pour Google
docs/           les guides
```

</details>

Dans un import, `@/` veut dire « depuis `src/` ». Il n'y a pas de fichier CSS par composant : les styles sont des classes Tailwind.

## Guides

- [Mettre en ligne](docs/deploiement.md) : Coolify, variables, Gmail, messages reçus
- [Le back-office](docs/back-office.md) : première connexion, projets, flags, tags, contenus

## Auteur

**Lionel Zohoun**, designer UI/produit et directeur artistique à Paris.
[LinkedIn](https://www.linkedin.com/in/lionel-zohoun/) | [Behance](https://www.behance.net/lionelzohoun) | [Instagram](https://www.instagram.com/massam_art/) | [E-mail](mailto:lioneldzohoun@gmail.com)

Tous droits réservés. Le code se lit librement ; les visuels, les textes et les marques des clients ne sont pas réutilisables.
