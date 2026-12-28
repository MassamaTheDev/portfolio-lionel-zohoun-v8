# Étape 1 : fabriquer le site.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# L'adresse du site, par exemple https://mon-domaine.fr : à renseigner dans Coolify, « Build Variable » cochée.
ARG SITE_URL
# L'adresse de Zipline, elle aussi en « Build Variable ». Le token, lui, n'a rien à faire ici.
ARG ZIPLINE_URL
RUN npm run build

# Étape 2 : ne garder que le site fini et son petit serveur.
FROM node:22-alpine
ENV NODE_ENV=production PORT=3000 MESSAGES_FILE=/data/messages.jsonl
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY server/index.mjs server/admin.mjs server/medias.mjs ./
COPY --from=build /app/dist ../dist
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/api/sante || exit 1
CMD ["node", "index.mjs"]
