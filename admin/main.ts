import CMS, { type EntryCollection, type Field, type FileCollection } from '@sveltia/cms'
import logo from '@/assets/icons/about.webp'
import { registerMedias } from './medias'

type Extra = { required?: boolean; hint?: string }
type Kind = 'string' | 'text'
/** Un texte dans les deux langues. L'anglais laissé vide reprend le français. */
const both = (name: string, label: string, widget: Kind = 'string', { required = false, hint }: Extra = {}): Field => ({
  name, label, hint, required, widget: 'object', summary: '{{fr}}', collapsed: 'auto', fields: languages(widget, required),
})
const languages = (widget: Kind = 'string', required = true): Field[] => [
  { name: 'fr', label: 'Français', widget, required },
  { name: 'en', label: 'Anglais', widget, required: false, hint: 'Vide : le texte français est repris.' },
]
/** Une liste de textes dans les deux langues. */
const texts = (name: string, label: string, one: string, widget: Kind = 'string', hint?: string): Field => ({ name, label, label_singular: one, hint, widget: 'list', required: false, summary: '{{fr}}', collapsed: true, fields: languages(widget) })
const needed = { required: true }

const visible: Field = { name: 'visible', label: 'Visible sur le site', widget: 'boolean', required: false, default: true, hint: "Décoché : l'élément reste ici, mais disparaît du site." }
const details: Field[] = [
  both('alt', 'Description', 'string', { required: true, hint: "Ce que montre l'image, pour les lecteurs d'écran et Google." }),
  { name: 'focus', label: 'Point à garder visible', widget: 'string', required: false, pattern: ['^\\d{1,3}% \\d{1,3}%$', 'Deux pourcentages, par exemple 42% 50%'], hint: "Quand l'image est recadrée : gauche-droite puis haut-bas. Par exemple 42% 50%. Vide : le centre." },
]
const visual: Field[] = [{ name: 'image', label: 'Image', widget: 'image', choose_url: false }, ...details]
/** Pour les projets : une image ou une vidéo. */
const media = [{ name: 'image', label: 'Image ou vidéo', widget: 'zipline', hint: "Rangé sur Zipline, dans le dossier du premier flag. Images JPG, PNG ou WebP ; vidéos MP4 (H.264) ou WebM, sans son, dix à vingt secondes. 95 Mo au plus. En première position, préfère une image : elle sert de couverture." }, ...details] as Field[]
/** Pour l'application Photos : une image, elle aussi sur Zipline. */
const photo = [{ name: 'image', label: 'Image', widget: 'zipline', only_images: true }, ...details] as Field[]
const onDesk: Field = { name: 'desk', label: 'Posé sur le bureau', widget: 'boolean', required: false, default: false, hint: 'Sept places sur le bureau : les suivants restent dans le Finder.' }
const year: Field = { name: 'year', label: 'Année', widget: 'string', required: false, hint: 'Par exemple 2025 ou 2025-2026.' }
const https: [string, string] = ['^https?://', 'Une adresse qui commence par https://']
/** Une liste déroulante à choix multiples, tirée de la page « Flags, tags et sous-dossiers ». */
const sorting = (name: 'flags' | 'tags', label: string, hint: string): Field => ({ name, label, hint, widget: 'relation', collection: 'contenus', file: 'classement', value_field: `${name}.*.id`, display_fields: [`${name}.*.label.fr`], search_fields: [`${name}.*.label.fr`], multiple: true, required: false, dropdown_threshold: 0 })

const id: Field = { name: 'id', label: 'Identifiant', widget: 'string', pattern: ['^[a-z0-9-]+$', 'Minuscules, chiffres et tirets'], hint: "Sans espace ni accent. Ne le change plus ensuite : les projets s'en servent." }

const projets: EntryCollection = {
  name: 'projets',
  label: 'Projets',
  label_singular: 'Projet',
  description: 'Un projet par fiche. « Réorganiser » change leur ordre à la souris.',
  folder: 'src/data/projets',
  extension: 'json',
  format: 'json',
  create: true,
  reorder: true,
  identifier_field: 'title',
  summary: '{{title}}',
  thumbnail: 'previews.*.image',
  view_filters: [
    { label: 'Masqués du site', field: 'visible', pattern: false },
    { label: 'Posés sur le bureau', field: 'desk', pattern: true },
    { label: 'Tag : freelance', field: 'tags', pattern: 'freelance' },
    { label: 'Tag : skill exploration', field: 'tags', pattern: 'exploration' },
    { label: 'Tag : na collabo', field: 'tags', pattern: 'collab' },
  ],
  view_groups: [{ label: 'Dossier client', field: 'folder' }, { label: 'Année', field: 'year' }],
  fields: [
    { name: 'title', label: 'Nom du projet', widget: 'string' },
    visible,
    { name: 'previews', label: 'Visuels', label_singular: 'visuel', widget: 'list', min: 1, summary: '{{alt.fr}}', collapsed: true, fields: media, hint: 'Images ou vidéos. Le premier sert de couverture. Ils défilent dans la fenêtre du projet.' },
    { name: 'folder', label: 'Dossier du client', widget: 'relation', collection: 'dossiers', value_field: 'title', display_fields: ['title'], search_fields: ['title'], required: false, hint: "Pour un client qui a plusieurs projets. Vide : le projet est un fichier seul dans Documents." },
    sorting('flags', 'Flags du projet', "Ce qu'est le projet. Le premier choisi s'affiche en jaune, tous apparaissent dans « More info », et ils rangent le projet dans les sous-dossiers de Documents."),
    sorting('tags', 'Tags', "Les filtres « Tags » du Finder. Ils ne s'écrivent pas sur le projet. Freelance : seul. Na collabo : avec quelqu'un. Skill exploration : école et fictif."),
    { ...onDesk, hint: 'Pour un projet sans dossier. Sinon, règle-le sur la fiche du dossier.' } as Field,
    { name: 'link', label: 'Lien « Voir le projet »', widget: 'string', required: false, pattern: https, hint: 'Vide : le lien par défaut de la page « Contact et liens ».' },
    both('sentence', 'Overview', 'string', { hint: 'Le projet en une phrase.' }),
    both('client', 'Client'),
    both('role', 'Rôle'),
    year,
    { name: 'stack', label: 'Outils', label_singular: 'outil', widget: 'list', required: false, field: { name: 'tool', label: 'Outil', widget: 'string' }, hint: "Écris le nom comme dans Apps (Figma, Photoshop) pour afficher l'icône." },
    both('challenge', 'Le défi', 'text'),
    both('message', "L'approche : phrase forte"),
    both('solution', "L'approche : texte", 'text'),
    { name: 'draft', label: "L'approche : croquis ou wireframe", widget: 'object', required: false, collapsed: 'auto', fields: media, hint: "Se replie avec le texte. Sans image, rien ne s'affiche." },
    both('outcome', 'Le résultat', 'text'),
    { name: 'figures', label: 'Chiffres', label_singular: 'chiffre', widget: 'list', required: false, summary: '{{figure}} {{label.fr}}', collapsed: true, fields: [{ name: 'figure', label: 'Chiffre', widget: 'string' }, both('label', 'Légende', 'string', needed)] },
    both('credits', 'Crédits'),
  ],
}

const dossiers: EntryCollection = {
  name: 'dossiers',
  label: 'Dossiers clients',
  label_singular: 'Dossier client',
  description: 'Un dossier apparaît dès que deux projets visibles le choisissent. Avec un seul, le projet prend sa place.',
  folder: 'src/data/dossiers',
  extension: 'json',
  format: 'json',
  create: true,
  reorder: true,
  identifier_field: 'title',
  fields: [
    { name: 'title', label: 'Nom du client', widget: 'string', hint: 'Si tu le renommes, choisis de nouveau le dossier dans ses projets.' },
    { ...visible, hint: 'Décoché : le dossier et ses projets disparaissent du site.' } as Field,
    onDesk,
    year,
  ],
}

const contenus: FileCollection = {
  name: 'contenus',
  label: 'Contenus',
  description: 'Tous les autres textes et images du site.',
  files: [
    {
      name: 'notes', label: 'Notes : parcours, expériences, behind', file: 'src/data/notes.json',
      fields: [{
        name: 'notes', label: 'Notes', label_singular: 'note', widget: 'list', summary: '{{title.fr}}', collapsed: true,
        fields: [
          both('title', 'Titre', 'string', needed),
          both('excerpt', 'Sous-titre'),
          visible,
          { name: 'use', label: 'Carte de la version simple', widget: 'select', required: false, options: [{ value: 'services', label: 'Services' }, { value: 'studies', label: 'CV, ma formation' }, { value: 'jobs', label: 'Parcours' }, { value: 'skills', label: 'Compétences' }], hint: 'La version simple reprend cette note dans la carte choisie. Vide : la note reste seulement dans Notes.' },
          texts('body', 'Paragraphes', 'paragraphe', 'text'),
          {
            name: 'groups', label: 'Parties', label_singular: 'partie', widget: 'list', required: false, summary: '{{title.fr}}', collapsed: true, hint: 'Par exemple Formation, puis Certifications.',
            fields: [
              both('title', 'Titre de la partie'),
              {
                name: 'entries', label: 'Lignes', label_singular: 'ligne', widget: 'list', summary: '{{text.fr}}', collapsed: true,
                fields: [
                  both('text', 'Intitulé', 'string', needed),
                  both('detail', 'Détail', 'string', { hint: 'Lieu, dates, ou une phrase.' }),
                  { name: 'ongoing', label: 'En cours', widget: 'boolean', required: false, default: false, hint: 'Coché : un rond vide remplace la coche.' },
                  texts('items', 'Points', 'point', 'string', 'Les missions, une par ligne.'),
                ],
              },
            ],
          },
        ],
      }],
    },
    {
      name: 'apropos', label: 'À propos et read me.txt', file: 'src/data/apropos.json',
      fields: [
        both('title', 'Titre', 'string', needed),
        texts('roles', 'Rôles qui s\'écrivent', 'rôle'),
        both('postit', 'Texte du post-it', 'text', needed),
        { name: 'photo', label: 'Photo', widget: 'object', collapsed: true, fields: visual },
        { name: 'facts', label: 'Chiffres', label_singular: 'chiffre', widget: 'list', max: 3, summary: '{{figure}} {{label.fr}}', collapsed: true, fields: [{ name: 'figure', label: 'Chiffre', widget: 'string' }, both('label', 'Légende', 'string', needed)] },
        { name: 'now', label: 'Post-it « En ce moment »', label_singular: 'ligne', widget: 'list', max: 4, summary: '{{title.fr}}', collapsed: true, fields: [{ name: 'icon', label: 'Icône', widget: 'select', options: [{ value: 'work', label: 'Mallette' }, { value: 'spark', label: 'Étincelle' }, { value: 'pin', label: 'Lieu' }, { value: 'clock', label: 'Horloge' }, { value: 'globe', label: 'Globe' }, { value: 'mail', label: 'Enveloppe' }] }, both('title', 'Titre', 'string', needed), both('text', 'Texte', 'string', needed)] },
        { name: 'readme', label: 'read me.txt', widget: 'object', fields: [both('intro', 'Introduction', 'text', needed), texts('body', 'Paragraphes', 'paragraphe', 'text'), texts('chips', 'Ce que je fais', 'ligne')] },
      ],
    },
    {
      name: 'accueil', label: 'Bureau : portrait, métier, notifications', file: 'src/data/accueil.json',
      fields: [
        { name: 'portrait', label: 'Portrait du bureau', widget: 'object', collapsed: true, fields: visual, hint: 'Une image détourée, sur fond transparent.' },
        { name: 'avatar', label: 'Petit portrait rond', widget: 'image', choose_url: false },
        { name: 'job', label: 'Métier', widget: 'string', hint: "Sous ton nom, sur l'écran verrouillé et dans le widget." },
        texts('falling', "Mots qui tombent sur l'écran verrouillé", 'mot'),
        { name: 'status', label: 'Widget « Open to work »', widget: 'object', fields: [visible, { name: 'label', label: 'Étiquette', widget: 'string' }, both('text', 'Texte', 'string', needed), both('button', 'Bouton', 'string', needed)] },
        { name: 'notifications', label: 'Notifications', label_singular: 'notification', widget: 'list', max: 4, required: false, summary: '{{title.fr}}', collapsed: true, fields: [{ name: 'icon', label: 'Icône', widget: 'select', options: ['reminders', 'files', 'mail', 'notes', 'photos', 'safari'] }, both('title', 'Titre', 'string', needed), both('text', 'Texte', 'string', needed), both('action', 'Bouton', 'string', needed), { name: 'link', label: 'Au clic', widget: 'string', pattern: ['^(contact|cv|portfolio|https?://.+)$', 'contact, cv, portfolio, ou une adresse https://'], hint: 'Écris contact, cv, portfolio, ou une adresse complète.' }] },
      ],
    },
    {
      name: 'classement', label: 'Flags, tags et sous-dossiers', file: 'src/data/classement.json',
      fields: [
        { name: 'flags', label: 'Flags de projet', label_singular: 'flag', widget: 'list', summary: '{{label.fr}}', collapsed: true, fields: [both('label', 'Nom', 'string', needed), id], hint: "Ajoute un flag, enregistre, puis choisis-le dans un sous-dossier ci-dessous." },
        { name: 'types', label: 'Sous-dossiers de Documents', label_singular: 'sous-dossier', widget: 'list', summary: '{{label.fr}}', collapsed: true, fields: [both('label', 'Nom', 'string', needed), id, sorting('flags', 'Flags réunis ici', 'Le sous-dossier montre tous les projets qui portent un de ces flags.')] },
        { name: 'tags', label: 'Tags', label_singular: 'tag', widget: 'list', summary: '{{label.fr}}', collapsed: true, fields: [both('label', 'Nom', 'string', needed), id] },
      ],
    },
    { name: 'photos', label: 'Application Photos', file: 'src/data/photos.json', fields: [{ name: 'photos', label: 'Photos', label_singular: 'photo', widget: 'list', summary: '{{alt.fr}}', collapsed: true, fields: [...photo, { name: 'whole', label: "Montrer l'image entière dans la grille", widget: 'boolean', required: false, default: false }, visible] }] },
    {
      name: 'outils', label: 'Applications : mes outils', file: 'src/data/outils.json',
      fields: [{ name: 'tools', label: 'Outils', label_singular: 'outil', widget: 'list', summary: '{{name}}', thumbnail: 'image', collapsed: true, fields: [{ name: 'name', label: 'Nom', widget: 'string' }, { name: 'image', label: 'Icône', widget: 'image', choose_url: false, media_folder: '/src/assets/icons', public_folder: '/src/assets/icons', hint: 'Carrée, 132 pixels suffisent.' }, { name: 'kind', label: 'Filtre', widget: 'select', options: [{ value: 'creative', label: 'Creativity' }, { value: 'motion', label: 'Motion & Video' }, { value: 'ai', label: 'AI' }, { value: 'dev', label: 'Developer Tools' }, { value: 'nocode', label: 'No-Code' }, { value: 'work', label: 'Productivity' }, { value: 'social', label: 'Social' }] }, { name: 'main', label: 'Première rangée', widget: 'boolean', required: false, default: false }, { name: 'href', label: 'Lien', widget: 'string', required: false }] }],
    },
    {
      name: 'contact', label: 'Contact et liens', file: 'src/data/contact.json',
      fields: [
        { name: 'email', label: 'E-mail affiché', widget: 'string', hint: "L'adresse qui reçoit le formulaire se règle dans Coolify (CONTACT_TO)." },
        { name: 'phone', label: 'Téléphone', widget: 'string' },
        { name: 'city', label: 'Ville', widget: 'string' },
        { name: 'cv', label: 'Lien du CV', widget: 'string', pattern: https },
        { name: 'portfolio', label: 'Lien du portfolio PDF', widget: 'string', pattern: https },
        { name: 'drive', label: 'Lien du dossier Drive', widget: 'string', pattern: https },
        { name: 'projects', label: 'Lien des projets sans lien', widget: 'string', pattern: https },
        { name: 'links', label: 'Réseaux', label_singular: 'réseau', widget: 'list', required: false, summary: '{{name}}', thumbnail: 'image', collapsed: true, fields: [{ name: 'name', label: 'Nom', widget: 'string', hint: 'Instagram, LinkedIn, Behance, GitHub et Pinterest ont leur logo dans la barre de menus.' }, both('label', 'Texte du widget Liens'), { name: 'href', label: 'Adresse', widget: 'string', pattern: https }, { name: 'image', label: 'Logo en couleurs', widget: 'image', required: false, choose_url: false, media_folder: '/src/assets/icons', public_folder: '/src/assets/icons' }] },
      ],
    },
    { name: 'musique', label: 'Lecteur Spotify', file: 'src/data/musique.json', fields: [visible, { name: 'tracks', label: 'Titres', label_singular: 'titre', widget: 'list', max: 5, summary: '{{title}}, {{artist}}', collapsed: true, fields: [{ name: 'title', label: 'Titre', widget: 'string' }, { name: 'artist', label: 'Artiste', widget: 'string' }, { name: 'link', label: 'Lien Spotify', widget: 'string', pattern: ['^https://open\\.spotify\\.com/(intl-[a-z]+/)?track/[A-Za-z0-9]+', 'Un lien de titre Spotify'], hint: 'Dans Spotify : Partager, Copier le lien du titre.' }] }] },
    { name: 'corbeille', label: 'Corbeille : idées froissées', file: 'src/data/corbeille.json', fields: [{ name: 'ideas', label: 'Papiers', label_singular: 'papier', widget: 'list', summary: '{{name.fr}}', collapsed: true, fields: [both('name', 'Nom du papier', 'string', needed), both('reason', 'Ce qui est écrit dessus', 'string', needed)] }] },
    {
      name: 'site', label: 'Google, partage et « À propos de ce site »', file: 'src/data/site.json',
      fields: [
        { name: 'seo', label: 'Google et partage', widget: 'object', fields: [...(['desktop', 'simple'] as const).map((name): Field => ({ name, label: name === 'desktop' ? 'Bureau' : 'Version simple', widget: 'object', fields: [{ name: 'title', label: 'Titre', widget: 'string', hint: '60 caractères environ.' }, { name: 'description', label: 'Description', widget: 'text', hint: '155 caractères environ.' }] })), { name: 'image', label: 'Image de partage', widget: 'image', choose_url: false, media_folder: '/public', public_folder: '/', hint: '1200 x 630 pixels.' }] },
        both('text', 'Texte de « À propos de ce site »', 'text', needed),
        { name: 'rows', label: 'Fiche technique', label_singular: 'ligne', widget: 'list', required: false, summary: '{{label.fr}} : {{value}}', collapsed: true, fields: [both('label', 'Intitulé', 'string', needed), { name: 'value', label: 'Valeur', widget: 'string' }] },
      ],
    },
  ],
}

// En ligne, le mot de passe se demande sur /admin/compte/, et GitHub passe par notre serveur, qui garde le jeton.
// En développement, rien de tout ça : on travaille sur le dossier local.
const online = !import.meta.env.DEV
if (online) {
  let token = ''
  try {
    token = JSON.parse(localStorage.getItem('sveltia-cms.user') ?? '{}').token ?? ''
  } catch { /* stockage illisible : on se reconnecte */ }
  const session = await fetch('/api/admin/session', { headers: { Authorization: `token ${token}` } })
  if (session.status === 401) {
    location.replace('/admin/compte/')
    await new Promise(() => {}) // la page s'en va : ne pas ouvrir le CMS entre-temps
  }
}

registerMedias()

CMS.init({
  config: {
    load_config_file: false,
    app_title: 'Back-office du portfolio',
    logo: { src: logo },
    // Un autre dépôt ? Changer cette ligne.
    backend: { name: 'github', repo: 'MassamaTheDev/portfolio-lionel-zohoun-v8', branch: 'main', auth_methods: ['token'], ...(online && { api_root: location.origin }) },
    ...(online && { logout_redirect_url: '/admin/compte/' }),
    media_folder: '/src/assets/photos',
    public_folder: '/src/assets/photos',
    media_libraries: {
      default: { config: { max_file_size: 20_000_000, slugify_filename: true, transformations: { raster_image: { format: 'webp', quality: 85, width: 2000, height: 4000 } } } },
      stock_assets: { providers: [] },
    },
    slug: { encoding: 'ascii', clean_accents: true },
    output: { omit_empty_optional_fields: true },
    editor: { preview: false },
    collections: [projets, dossiers, contenus],
  },
})
