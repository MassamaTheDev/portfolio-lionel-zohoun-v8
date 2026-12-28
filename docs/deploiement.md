# Mettre en ligne

[Retour au README](../README.md)

Le site tourne sur un VPS, dans un seul conteneur géré par Coolify. Chaque envoi sur la branche `main` le met à jour.

Tu pars d'un autre dépôt ? Change la ligne `backend` dans `admin/main.ts` et le chemin `/MassamaTheDev/` dans `server/index.mjs`.

## Créer l'application dans Coolify

1. Nouvelle ressource, depuis ton dépôt GitHub, branche `main`.
2. Type de build : **Railpack** (réglé par `railpack.json`, laisse vides les commandes d'installation, de build et de démarrage). « Site statique » décoché. Port exposé : **3000**.
3. Domaine : ton adresse, avec `https://`.
4. Stockage persistant : un volume monté sur **`/data`**, indispensable. Il garde les messages et le mot de passe du back-office. Sans lui, le mot de passe ne peut pas être enregistré.
5. Variables d'environnement :

| Variable | Valeur | À savoir |
|---|---|---|
| `SITE_URL` | `https://lionelzohoun.ratelabs.cloud` | Disponible **au build et au runtime**. Sert au plan du site, à l'image de partage et au lien de récupération du mot de passe. |
| `SMTP_PASS` | ton mot de passe d'application Google | **Runtime seulement**, pas au build. Voir « Recevoir les messages dans Gmail ». Uniquement dans Coolify, jamais dans le code. |
| `GITHUB_TOKEN` | un jeton GitHub | **Runtime seulement**, pas au build. Voir [le back-office](back-office.md). |
| `ZIPLINE_URL` | l'adresse de ton Zipline, avec `https://` | Disponible **au build et au runtime**. Voir « Brancher Zipline ». |
| `ZIPLINE_TOKEN` | le token de ton compte Zipline | **Runtime seulement**, pas au build. Uniquement dans Coolify, jamais dans le code. |

6. Healthcheck : type HTTP, port `3000`, chemin `/api/sante`. L'ancienne version reste en ligne jusqu'à ce que la nouvelle réponde.
7. Déploie, puis active le déploiement automatique : chaque envoi sur `main` met le site à jour.

## Vérifier

- Ouvre le site, envoie-toi un message depuis Contact.
- Ouvre `/simple/` et `/sitemap.xml`.
- Dans la Google Search Console, ajoute le domaine et donne l'adresse du sitemap.

## Brancher Zipline

1. Zipline 4.4.2 ou plus récent : les sous-dossiers n'existent pas avant.
2. Le dossier `nekketsu-portfolio` doit être à la racine de Zipline. Les sous-dossiers se créent tout seuls.
3. Remplis `ZIPLINE_URL` et `ZIPLINE_TOKEN` dans Coolify, puis redéploie.
4. Ouvre « Médias » dans le back-office : la liste s'affiche, ou un message dit ce qui manque.

Sans ces variables, le site marche, et les images du dépôt aussi. Mais dès qu'une fiche utilise une image Zipline, `ZIPLINE_URL` devient obligatoire au build.

À chaque build, les images Zipline utilisées sont copiées dans le site : si Zipline tombe, elles restent visibles. Les vidéos se lisent directement sur Zipline. Si Zipline ne répond pas pendant un build, ce build s'arrête et la version en ligne ne change pas.

Pense à sauvegarder Zipline : GitHub ne garde que les adresses de ces fichiers. Si un gros envoi est coupé, regarde le délai de lecture du proxy de Coolify.

## Recevoir les messages dans Gmail

Le service est déjà réglé pour lioneldzohoun@gmail.com. Il manque un seul réglage, à faire une fois :

1. Active la validation en deux étapes sur ton compte Google (myaccount.google.com, Sécurité). Sans elle, l'étape 2 n'existe pas.
2. Ouvre https://myaccount.google.com/apppasswords et crée un mot de passe d'application nommé « Portfolio ». Google affiche 16 lettres, une seule fois.
3. Dans Coolify, colle-les dans la variable `SMTP_PASS`, puis redéploie.
4. Dans le journal de Coolify, tu dois lire « E-mails prêts : les messages arrivent sur lioneldzohoun@gmail.com ». Si tu lis « Connexion à la boîte mail refusée », le mot de passe est faux ou révoqué.

Les e-mails arrivent de ta propre adresse, avec pour objet « Portfolio : message de ... ». « Répondre » écrit directement au visiteur.

À savoir : changer le mot de passe de ton compte Google révoque les mots de passe d'application. Il faut alors en recréer un.

Pour une autre boîte, ajoute `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` et `CONTACT_TO` (voir [`.env.example`](../.env.example)).

## Le formulaire

Chaque message est d'abord enregistré dans `/data/messages.jsonl`, puis envoyé par e-mail. Si l'envoi échoue, le message n'est donc pas perdu. Pour les lire, dans le terminal de Coolify :

```bash
cat /data/messages.jsonl
```

Sans `SMTP_PASS`, le site marche et enregistre, mais n'envoie pas d'e-mail. Protections : champs vérifiés côté serveur, champ piège contre les robots, cinq messages par visiteur toutes les dix minutes.

Ce fichier contient des noms et des e-mails : supprime les anciens messages quand ils ne servent plus.
