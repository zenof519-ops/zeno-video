import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const root = 'dist';
const required = ['index.html','sitemap.xml','admin.html','watch.html','announcement-admin.html','announcement-admin.js','announcement.html','announcement-viewer.js','style.css','library.js','videos.js','admin.js','watch.js','posthog.js','posthog-config.js','library-menu.js','zeno-enhancements.js','downloads.html','downloads.js'];
const missing = required.filter((file) => !existsSync(join(root, file)));
if (missing.length) {
  const files = existsSync(root) ? readdirSync(root, { recursive: true }).map(String) : [];
  console.error('Fichiers manquants dans le site généré :', missing.join(', '));
  console.error('Contenu réel de dist :', files.join(', ') || '(dossier dist absent ou vide)');
  process.exit(1);
}
const read = (file) => readFileSync(join(root, file), 'utf8');
const home = read('index.html');
const rootHome = readFileSync('index.html', 'utf8');
const astroConfig = readFileSync('astro.config.mjs', 'utf8');
const hostingUsageFunction = readFileSync('supabase/functions/hosting-usage/index.ts', 'utf8');
const muxWebhookFunction = readFileSync('supabase/functions/mux-webhook/index.ts', 'utf8');
const muxCreateUploadFunction = readFileSync('supabase/functions/mux-create-upload/index.ts', 'utf8');
const videoCounterFunction = readFileSync('supabase/functions/video-counter/index.ts', 'utf8');
const videoCounterMigration = readFileSync('supabase/migrations/20261114201000_rate_limit_public_video_counters.sql', 'utf8');
const r2Worker = readFileSync('cloudflare/worker.js', 'utf8');
const admin = read('admin.html');
const watch = read('watch.html');
const contact = read('contact/index.html');
const announcementAdmin = read('announcement-admin.html');
const announcementViewer = read('announcement.html');
const sitemapSource = readFileSync('public/sitemap.xml', 'utf8');
const generatedSitemap = read('sitemap.xml');
const sitemapGenerator = readFileSync('scripts/generate-sitemap.mjs', 'utf8');
const browserScripts = ['videos.js', 'library-menu.js', 'library.js', 'admin.js', 'watch.js', 'announcement-admin.js', 'announcement-viewer.js', 'posthog.js', 'zeno-enhancements.js', 'downloads.js'];
const checks = [
  ['Configuration : préfixe GitHub Pages conservé', astroConfig.includes("base: '/zeno-video'")],
  ['Accueil : contenu Zeno Video généré', home.includes('ZENO VIDEO') && home.includes('Bienvenue dans')],
  ['Accueil : zone de galerie générée', home.includes('video-grid') && home.includes('video-count')],
  ['Recherche globale : barre d’accueil, résultats et index public', home.includes('zeno-global-search') && home.includes('zeno-search-results') && read('zeno-enhancements.js').includes('zeno:search-index-ready') && read('library.js').includes('ZenoSearchData')],
  ['Téléchargements : espace local sans compte et avertissement sur les limites du navigateur', existsSync(join(root,'downloads.html')) && existsSync(join(root,'downloads.js')) && read('downloads.js').includes('zeno_download_history_v1') && read('downloads.html').includes('ne peut pas lire la liste réelle')],
  ['FAQ et pied de page : liens de navigation, réseaux et copyright dynamique', home.includes('id="faq"') && home.includes('footer-socials') && home.includes('zeno-copyright-year')],
  ['Noël : petite tête de Père Noël avec corps et bras tendus sort puis se replie derrière le logo, dans les deux accueils', home.includes('zeno-santa-peek') && home.includes('zeno-santa-arm-left') && home.includes('zeno-santa-arm-right') && rootHome.includes('zeno-santa-peek') && readFileSync('src/pages/index.astro', 'utf8').includes('viewBox="0 0 100 116"') && read('style.css').includes('@keyframes zeno-santa-storyboard-peek') && read('style.css').includes('zeno-santa-storyboard-arm-left') && read('style.css').includes('zeno-santa-storyboard-arm-right') && read('style.css').includes('width: 30px;') && read('style.css').includes('z-index: 2;') && read('style.css').includes('prefers-reduced-motion: reduce')],
  ['Habillage Noël : activation limitée au mois de décembre dans les builds Astro et la page racine', read('zeno-enhancements.js').includes('now.getMonth() === 11') && read('style.css').includes('.zeno-christmas') && rootHome.includes('zeno-enhancements.js?v=3') && readFileSync('zeno-enhancements.js', 'utf8').includes('now.getMonth() === 11')],
  ['Menu public : bibliothèque dépliable avec recherche et liste dynamique des catégories', home.includes('library-menu-toggle') && home.includes('library-menu-search') && home.includes('library-menu-categories') && home.includes('library-menu.js?v=3')],
  ['Menu public : les catégories ouvrent directement leur dossier par identifiant URL', read('library.js').includes('new URLSearchParams(location.search).get("category")') && read('library-menu.js').includes('searchParams.set("category", category.id)')],
  ['Menu public : les catégories visibles sont transmises depuis la galerie avec leurs ancêtres', read('library.js').includes('/rpc/get_public_video_categories') && read('library.js').includes('window.ZenoLibraryMenu?.setCategories(publicCategories)') && read('library-menu.js').includes('/rpc/get_public_video_categories') && read('library-menu.js').includes('categories.filter(category => !category.parent_id)')],
  ['Pages publiques : index.html racine contient les conteneurs des dossiers et des vidéos', rootHome.includes('id="category-filters"') && rootHome.includes('id="video-grid"') && rootHome.includes('id="empty-message"')],
  ['Pages publiques : index.html racine charge la version actuelle du script de bibliothèque', /<script src="library\.js\?v=\d+" defer><\/script>/.test(rootHome)],
  ['Pages publiques : index.html racine charge le script de Noël disponible à la racine', rootHome.includes('zeno-enhancements.js?v=3') && existsSync('zeno-enhancements.js') && readFileSync('zeno-enhancements.js', 'utf8') === readFileSync('public/zeno-enhancements.js', 'utf8')],
  ['Contact : page publique générée et reliée depuis l’accueil', (existsSync(join(root, 'contact/index.html')) || existsSync(join(root, 'contact.html'))) && rootHome.includes('href="contact/"')],
  ['Contact : menu des catégories et recherche chargés', readFileSync('src/pages/contact.astro', 'utf8').includes('library-menu-search') && readFileSync('src/pages/contact.astro', 'utf8').includes('library-menu.js?v=3')],
  ['Contact : les sept réseaux sociaux et WhatsApp utilisent les liens fournis', ['tiktok.com/@zeno.force87','x.com/ZenoForc7','instagram.com/zeno.force','facebook.com/profile.php?id=61596919143045','wa.me/22947835320','discord.gg/MRXcGsd4','reddit.com/u/AquilasUrbain'].every(link => readFileSync('src/pages/contact.astro', 'utf8').includes(link))],
  ['SEO vidéo : sitemap présent dans le build Astro et identique à la source publique', generatedSitemap === sitemapSource],
  ['SEO vidéo : sitemap XML contient une racine urlset, des URL publiques et le générateur référence les pages vidéo publiées', generatedSitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') && generatedSitemap.includes('</urlset>') && generatedSitemap.includes('<loc>https://zenof519-ops.github.io/zeno-video/</loc>') && generatedSitemap.includes('contact/') && sitemapGenerator.includes('watch.html?id=')],
  ['SEO vidéo : métadonnées sociales, URL canonique et VideoObject générés au chargement', read('watch.js').includes('application/ld+json') && read('watch.js').includes('rel = "canonical"') && read('watch.js').includes('og:description')],
  ['Catégories publiques : les vidéos publiées individuellement conservent leur dossier visible', read('library.js').includes('/rpc/get_public_video_categories') && readFileSync('supabase/migrations/20261202230721_fix_visible_category_ancestor_lookup.sql', 'utf8').includes('v.is_published = true') && readFileSync('supabase/migrations/20261202230721_fix_visible_category_ancestor_lookup.sql', 'utf8').includes('child.parent_id = parent.id')],
  ['Accueil : CSS relié au bon chemin GitHub Pages', /href="\/zeno-video\/style\.css\?v=\d+"/.test(home)],
  ['Accueil : scripts reliés au bon chemin GitHub Pages', /src="\/zeno-video\/library\.js\?v=\d+"/.test(home) && home.includes('src="/zeno-video/videos.js"')],
  ['Ressources : feuille de style copiée', existsSync(join(root, 'style.css'))],
  ['Ressources : scripts de galerie copiés', existsSync(join(root, 'videos.js')) && existsSync(join(root, 'library.js'))],
  ['Administration : script conservé', /<script src="admin\.js\?v=\d+" defer><\/script>/.test(admin)],
  ['Maintenance : rappel hebdomadaire présent dans le tableau administrateur', admin.includes('weekly-maintenance-panel') && admin.includes('complete-weekly-maintenance')],
  ['Maintenance : logique de rappel du samedi présente', read('admin.js').includes('function updateWeeklyMaintenanceReminder') && read('admin.js').includes('mostRecentSaturdayKey')],
  ['Administration : suivi des quotas hébergeurs présent', admin.includes('hosting-usage-panel') && admin.includes('refresh-hosting-usage')],
  ['Suivi hébergeurs : compteurs de lecture et téléchargement rattachés au bon service', hostingUsageFunction.includes('metrics: { ...metrics, zeno }') && hostingUsageFunction.includes('metrics: { zeno }')],
  ['Mux : webhook MP4 utilise l’identifiant de l’asset parent, pas celui de la rendition', muxWebhookFunction.includes('data.asset_id ||') && muxWebhookFunction.includes('(event.object?.type === "asset" ? event.object.id : "")') && muxWebhookFunction.includes('Parent asset ID missing from static rendition webhook.')],
  ['Administration : script de suivi des hébergeurs présent', read('admin.js').includes('function loadHostingUsage')],
  ['Administration : valeurs nulles affichées comme indisponibles', read('admin.js').includes('value === null || value === undefined')],
  ['Administration : fichiers de stockage non mesurés signalés', read('admin.js').includes('Fichiers dont la taille est inconnue')],
  ['Administration : stockage DeepStorage estimé depuis les liens', read('admin.js').includes('Stockage Zeno mesuré') && read('admin.js').includes('Fichiers Zeno mesurés')],
  ['Administration : choix ImageKit pour les miniatures', admin.includes('id="cover-provider"') && admin.includes('value="imagekit"')],
  ['Administration : annonces avec couvertures Cloudinary et ImageKit', admin.includes('id="announcement-form"') && admin.includes('id="announcement-cover-provider"') && admin.includes('value="cloudinary"') && admin.includes('value="imagekit"')],
  ['Administration : association et publication manuelle des annonces', read('admin.js').includes('async function loadAdminAnnouncements') && read('admin.js').includes('announcement_id: selectedAnnouncementId') && read('admin.js').includes('is_published: !selectedAnnouncementId')],
  ['Accueil : annonces à venir et cartes liées', read('library.js').includes('/rest/v1/video_announcements') && read('library.js').includes('announcement_id') && read('library.js').includes('À VENIR')],
  ['Lecteur : URL d’annonce conservée après publication', read('watch.js').includes('const announcementId') && read('watch.js').includes('announcement_id=eq.') && read('watch.js').includes('is_published=eq.true')],
  ['Lecteur : titre et description de l’annonce conservés, couverture personnalisée prioritaire', read('watch.js').includes('linkedAnnouncement.title') && read('watch.js').includes('video.thumbnail_provider') && read('watch.js').includes('linkedAnnouncement.cover_url || video.thumbnail_url')],
  ['Mux : upload lié à une annonce, catégorie conservée et publication toujours manuelle', muxCreateUploadFunction.includes('announcement_id: announcementId') && muxCreateUploadFunction.includes('category_id: categoryId') && muxCreateUploadFunction.includes('is_published: false') && muxWebhookFunction.includes('publishQuery') && muxWebhookFunction.includes('.is("announcement_id", null)')],

  ['Mux : l’aperçu vidéo reste visible sans publier la fiche teaser et le remplacement conserve son URL', muxWebhookFunction.includes('startsWith("mux-pending:")') && !muxWebhookFunction.includes('is_published: announcement.is_visible === true') && muxWebhookFunction.includes('Announcement-linked videos stay unpublished')],
  ['Annonces : page de gestion générée', announcementAdmin.includes('id="announcement-form"') && announcementAdmin.includes('id="media-type"')],
  ['Annonces : photo et vidéo ont des sélecteurs de fichiers distincts', announcementAdmin.includes('id="cover-file" type="file" accept="image/jpeg,image/png,image/webp"') && announcementAdmin.includes('id="cloudinary-file" type="file" accept="video/mp4,video/quicktime,video/webm"')],
  ['Annonces : choix Cloudinary ou ImageKit pour les photos et couvertures', announcementAdmin.includes('id="cover-provider"') && announcementAdmin.includes('value="cloudinary"') && announcementAdmin.includes('value="imagekit"') && read('announcement-admin.js').includes('uploadToImageKit(file)') && read('announcement-admin.js').includes('imagekit-upload-auth') && read('announcement-admin.js').includes('coverProviderSelect.value')],
  ['Annonces : limite gratuite ImageKit de 25 Mo contrôlée', read('announcement-admin.js').includes('coverFile.size>25*1024*1024')],
  ['Annonces Mux : fournisseur de couverture transmis à Mux', read('announcement-admin.js').includes('thumbnail_provider:coverProvider') && read('announcement-admin.js').includes('thumbnail_imagekit_file_id:coverProvider==="imagekit"')],
  ['Annonces : sept hébergeurs proposés avec leurs panneaux dédiés', ['cloudinary','mux','vioo','dropbox','onedrive','deepstorage','bunny'].every(provider => announcementAdmin.includes('id="' + provider + '-fields"'))],
  ['Annonces : téléversements Cloudinary, Mux et DeepStorage réutilisés', read('announcement-admin.js').includes('uploadToCloudinary') && read('announcement-admin.js').includes('uploadToMux') && read('announcement-admin.js').includes('uploadToDeepStorage')],
  ['Annonces : suppression définitive via Edge Function, même si une vidéo est associée', read('admin.js').includes('body: { announcementId: item.id }') && read('announcement-admin.js').includes('announcementId:item.id') && !read('admin.js').includes('remove.disabled = Boolean(linked)') && !read('announcement-admin.js').includes('remove.disabled=linkedIds.has(item.id)')],
  ['Suppression des annonces : vidéos dissociées sans changer leur publication', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('.update({ announcement_id: null })') && !readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('.update({ announcement_id: null, is_published: false })')],
  ['Suppression des annonces : couverture partagée protégée entre vidéos, annonces et catégories', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('otherVideos') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('otherAnnouncements') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('coverResult = "couverture conservée car elle est encore utilisée')],
  ['Suppression des annonces : fichiers Cloudinary, ImageKit et R2 traités côté serveur', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('cloudinaryVideoPublicId') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('deleteImageKitFile(fileId, coverUrl') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('deleteR2Object(key, authorization, publishableKey)')],
  ['Suppression annonce vidéo : un asset Mux est résolu depuis son Playback ID avant suppression', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('function muxPlaybackIdFromUrl') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('/video/v1/playback-ids/') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('mux_asset_id'),],
  ['Suppression annonce vidéo : asset Mux conservé si un épisode le référence', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('fichier Mux conservé car son asset est encore utilisé par un épisode') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('eq("mux_asset_id", asset.id)')],
  ['Suppression annonce vidéo : échec hébergeur documenté sans bloquer la suppression de la fiche Supabase', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('après refus de suppression') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('.from("video_announcements")') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('.delete().eq("id", announcementId)')],
  ['Annonces : couverture proposée par défaut mais librement remplaçable dans le formulaire', read('admin.js').includes('Couverture proposée par l\'annonce — tu peux la remplacer') && read('admin.js').includes('coverFileInput.value = "";') && read('admin.js').includes('if (selectedCover) {') && !read('admin.js').includes('if (selectedAnnouncement) currentThumbnailUrl = selectedAnnouncement.cover_url || currentThumbnailUrl;') && read('admin.html').includes('La couverture de l\'annonce est proposée automatiquement')],
  ['Publication : annonce vidéo masquée et conservée, annonce image supprimée après publication', read('admin.js').includes('if (linkedAnnouncement.media_type === "video")') && read('admin.js').includes('.update({ is_visible: false, updated_at: new Date().toISOString() })') && read('admin.js').includes('body: { announcementId: linkedAnnouncement.id }') && read('admin.js').includes('Publication annulée : l’annonce image n’a pas pu être supprimée')],
  ['Association annonce + catégorie : catégorie conservée pour les uploads classiques et Mux', read('admin.js').includes('category_id: categorySelect.value || null') && read('admin.js').includes('const destinationCategoryId = categorySelect.value || null') && read('admin.js').includes('sort_order: getNextVideoSortOrder(categorySelect.value || null)') && muxCreateUploadFunction.includes('category_id: categoryId') && read('library.js').includes('const categoryVideos = regularVideos')],
  ['Annonces : outils OneDrive, Dropbox et Vioo conservés', read('announcement-admin.js').includes('normalizeOneDriveEmbedUrl') && read('announcement-admin.js').includes('normalizeDropboxUrl') && read('announcement-admin.js').includes('normalizeViooEmbedUrl')],
  ['Bunny : statistiques et paramètres d’hébergement intégrés', read('admin.js').includes('snapshot.provider === "bunny"') && read('admin.html').includes('id="bunny-hosting-settings"') && readFileSync('supabase/functions/hosting-usage/index.ts', 'utf8').includes('async function bunnyMetrics')],
  ['DeepStorage : paramètres d’hébergement et état API affichés', read('admin.js').includes('function updateDeepStorageHostingSettings') && read('admin.html').includes('id="deepstorage-hosting-settings"') && readFileSync('supabase/functions/hosting-usage/index.ts', 'utf8').includes('(provider === "deepstorage" && !metrics.apiAvailable)')],
  ['Annonces Bunny : lecteur et téléchargement facultatif', read('announcement-admin.js').includes('video_download_url') && read('announcement-viewer.js').includes('provider === "bunny"') && read('announcement-viewer.js').includes('Télécharger la vidéo')],
  ['Annonces Mux : création d’un envoi associé à l’annonce', read('announcement-admin.js').includes('mux-create-upload') && read('announcement-admin.js').includes('announcement_id:created.id') && read('announcement-admin.js').includes('mux-pending:')],
  ['Annonces Mux : webhook synchronise le lecteur et la publication publique', muxWebhookFunction.includes('syncAnnouncementMuxState') && muxWebhookFunction.includes('video_url: videoUrl') && muxWebhookFunction.includes('is_published: true')],
  ['Annonce publique : état de traitement Mux affiché', read('announcement-viewer.js').includes('mux-pending:') && read('announcement-viewer.js').includes('mux-error')],
  ['Annonce publique : lecteur mis à jour dans le build', announcementViewer.includes('announcement-viewer.js?v=4')],
  ['PostHog : configuration publique présente dans le build', existsSync(join(root, 'posthog-config.js'))],
  ['PostHog : SDK chargé depuis le domaine CDN officiel', read('posthog.js').includes('replace(".i.posthog.com", "-assets.i.posthog.com")')],
  ['PostHog : SDK chargé sur la page d’accueil', home.includes('posthog-config.js') && home.includes('posthog.js?v=3')],
  ['PostHog : SDK chargé sur le lecteur vidéo', watch.includes('posthog-config.js') && watch.includes('posthog.js?v=3')],
  ['PostHog : SDK chargé sur la page Contact', contact.includes('posthog-config.js') && contact.includes('posthog.js?v=3')],
  ['PostHog : SDK chargé sur les annonces publiques', announcementViewer.includes('posthog-config.js') && announcementViewer.includes('posthog.js?v=3')],
  ['PostHog : source UTM ou référent conservée pour les événements de la session', read('posthog.js').includes('register_for_session') && read('posthog.js').includes('traffic_source') && read('posthog.js').includes('sessionStorage')],
  ['PostHog : administration privée exclue du suivi', !admin.includes('posthog.js')],
  ['PostHog : événements vidéo personnalisés présents', read('watch.js').includes('video_launch_requested') && read('watch.js').includes('video_download_requested')],
  ['PostHog : clic de téléchargement capturé sans bloquer le lien natif', read('watch.js').includes('captureAnalytics("video_download_requested"') && read('watch.js').includes('transport: "sendBeacon"') && read('watch.js').includes('downloadButton.addEventListener("click", () => {') && !read('watch.js').includes('downloadButton.addEventListener("click", event => { event.preventDefault()') && !read('watch.js').includes('window.open(destination')],
  ['Lecteur : script conservé et cache actualisé', /watch\.js\?v=\d+/.test(watch)],
  ['Lecteur : lecture par identifiant URL', read('watch.js').includes('location.search')],
  ['Bibliothèque : les vidéos liées à une annonce ouvrent directement leur identifiant', read('library.js').includes('const url = "watch.html?v=10&id=" + encodeURIComponent(video.id)') && !read('library.js').includes('watch.html?v=10&a=')],
  ['Compteurs : lecteur et galerie utilisent la fonction Edge sécurisée', read('watch.js').includes('/functions/v1/video-counter') && read('library.js').includes('/functions/v1/video-counter')],
  ['Compteurs : anciennes RPC publiques retirées du JavaScript', !read('watch.js').includes('/rest/v1/rpc/register_video_') && !read('library.js').includes('/rest/v1/rpc/register_video_')],
  ['Sécurité : limitation par IP hachée côté serveur', videoCounterFunction.includes('HMAC') && videoCounterFunction.includes('SUPABASE_SERVICE_ROLE_KEY') && videoCounterMigration.includes('THEN 120 ELSE 30 END')],
  ['Lecteur : miniature récupérée depuis Supabase', read('watch.js').includes('thumbnail_url,thumbnail_provider,playback_url')],
  ['Lecteur : couverture affichée avant lancement', read('watch.js').includes('function showCoverPreview')],
  ['Lecteur : aperçu préalable Cloudinary', read('watch.js').includes('function showCloudinaryPlayer')],
  ['Bunny Stream : identifiant et URL MP4 facultative configurables dans l’administration', read('admin.html').includes('id="bunny-video-id"') && read('admin.html').includes('id="bunny-download-url"') && read('admin.js').includes('downloadUrl = bunnyDownloadUrlInput.value.trim() || null')],
  ['Bunny Stream : bouton Télécharger activé uniquement avec une URL directe enregistrée', read('watch.js').includes('function showBunnyPlayer') && read('watch.js').includes('downloadButton.href = video.download_url') && read('watch.js').includes('downloadButton.hidden = false')],
  ['Bunny Stream : bouton Télécharger présent sur les cartes de la galerie', read('library.js').includes('provider === "bunny" && video.download_url') && read('library.js').includes('download.href = new URL(video.download_url).toString()')],
  ['R2 : le Worker force le téléchargement uniquement sur download=1', r2Worker.includes('url.searchParams.get("download") === "1"') && r2Worker.includes('Content-Disposition') && r2Worker.includes('attachment; filename=')],
  ['R2 : le Worker expose les quatre routes multipart avec authentification administrateur', r2Worker.includes('"/multipart/create"') && r2Worker.includes('"/multipart/part"') && r2Worker.includes('"/multipart/complete"') && r2Worker.includes('"/multipart/abort"') && r2Worker.includes('adminError(request, env)')],
  ['R2 : les téléversements multipart sont plafonnés à 500 Mio et découpés en parties de 8 Mio', r2Worker.includes('MAX_MULTIPART_UPLOAD_BYTES = 500 * 1024 * 1024') && r2Worker.includes('MULTIPART_PART_SIZE = 8 * 1024 * 1024')],
  ['R2 : l’administration sauvegarde les ETags et reprend les envois interrompus sans annuler les parties reçues', read('admin.js').includes('R2_MULTIPART_CONCURRENCY = 1') && read('admin.js').includes('attempt <= 5') && read('admin.js').includes('attempt < 5') && read('admin.js').includes('indexedDB.open("zeno-video-r2-resume"') && read('admin.js').includes('await saveResume(state)') && read('admin.js').includes('uploadedParts.filter(Boolean)') && read('admin.js').includes('Ne jamais annuler le multipart')],
  ['R2 : l’administration retrouve les sessions locales inachevées et ne redémarre pas silencieusement', read('admin.js').includes('store.getAll()') && read('admin.js').includes('matchingUploads') && read('admin.js').includes('window.confirm(prompt)') && read('admin.js').includes('Ancienne session R2 conservée')],
  ['Administration : le script administrateur est versionné et actualisé', admin.includes('admin.js?v=82')],
  ['R2 : la limite de l’administration est de 500 Mio et son aide explique le multipart', read('admin.js').includes('R2_MAX_UPLOAD_BYTES = 500 * 1024 * 1024') && admin.includes('jusqu’à 500 Mio par fichier') && admin.includes('parties de 8 Mio') && admin.includes('reprise après interruption')],
  ['R2 : l’administration accepte les fichiers MKV et envoie le type MIME Matroska', admin.includes('video/x-matroska,.mkv') && read('admin.js').includes('selectedExtension === "mkv"') && read('admin.js').includes('getR2ContentType(file)')],
  ['R2 : le Worker déclare et stocke les MKV en video/x-matroska', r2Worker.includes('"video/x-matroska"') && r2Worker.includes('extension === ".mkv"') && r2Worker.includes('httpMetadata: { contentType, cacheControl:')],
  ['Lecteur R2 : avertissement de compatibilité affiché pour les MKV', read('watch.js').includes('video.format || "").toLowerCase() === "mkv"') && read('watch.js').includes('La lecture directe du MKV dépend du navigateur')],

  ['R2 : le Worker conserve la lecture par plages HTTP', r2Worker.includes('env.ZENOVIDEO.get(key, { range: request.headers })') && r2Worker.includes('Accept-Ranges') && r2Worker.includes('Content-Range')],
  ['R2 : le bouton de la galerie demande un téléchargement direct et conserve le compteur', read('library.js').includes('downloadUrl.searchParams.set("download", "1")') && read('library.js').includes('void registerDownload(video.id)')],
  ['R2 : le bouton du lecteur demande un téléchargement direct et conserve le compteur', read('watch.js').includes('downloadUrl.searchParams.set("download", "1")') && read('watch.js').includes('downloadButton.target = "_self"') && read('watch.js').includes('event: "download"')],
  ['Administration : suppression de couverture sécurisée', read('admin.js').includes('deleteVideoAsset: false') && read('admin.js').includes('thumbnail_imagekit_file_id')],
  ['Administration : bouton de suppression définitive proposé pour Cloudinary, Mux et R2', read('admin.js').includes('["cloudinary", "mux", "r2"].includes(video.provider || "cloudinary")') && read('admin.js').includes('video.mux_asset_id') && read('admin.js').includes('video.playback_url')],

  ['R2 : la suppression distante passe par une route Worker authentifiée et vérifie la disparition de l’objet', r2Worker.includes('url.pathname === "/admin/delete"') && r2Worker.includes('env.ZENOVIDEO.delete(key)') && r2Worker.includes('env.ZENOVIDEO.head(key)') && r2Worker.includes('adminError(request, env)')],
  ['Suppression : la fonction Supabase prend en charge les vidéos et couvertures Cloudflare R2', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('deleteR2Object') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('videoProvider === "r2"') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('coverProvider === "r2"')],
  ['Administration : le bouton de suppression définitive est proposé pour R2', read('admin.js').includes('["cloudinary", "mux", "r2"]') && read('admin.js').includes('deletionConfig.r2 && video.playback_url')],
  ['Suppression Mux : l’API Mux supprime l’asset côté serveur', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('https://api.mux.com/video/v1/assets/') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('MUX_TOKEN_SECRET')],
  ['Suppression : couverture partagée protégée', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('from("video_announcements").select("id").eq("cover_url", thumbnailUrl)') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('coverIsShared')],
  ['Lecteur : miniature native pour les vidéos directes', read('watch.js').includes('media.poster = video.thumbnail_url')],
  ['Catégories : dossiers publics avec couvertures personnalisées', read('library.js').includes('function renderHome()') && read('library.js').includes('cover_url') && home.includes('category-folder-grid')],
  ['Dossiers publics : tête de Zeno superposée uniquement quand aucune couverture n’est définie, sans remplacer le dossier', read('library.js').includes('category-folder-zeno-head') && read('library.js').includes('if (!category.cover_url)') && read('style.css').includes('.category-folder-zeno-head') && read('style.css').includes('.category-folder-art::after { z-index:2; }')],
  ['Accueil : les vidéos classées sont retirées de la page racine et les sous-dossiers sont navigables', read('library.js').includes('const uncategorizedVideos = categoryVideos.filter(video => !video.category_id)') && read('library.js').includes('function renderCategory(category, access = null)') && read('library.js').includes('getCategoryChildren(category.id') && read('library.js').includes('← Retour à la bibliothèque')],
  ['Migration : état de dépublication manuelle des catégories versionné', readFileSync('supabase/migrations/20261119220000_add_category_manual_unpublish.sql', 'utf8').includes('add column if not exists is_hidden boolean not null default false')],

  ['Catégories publiques : seules les vidéos publiées sont chargées dans les dossiers', read('library.js').includes('&is_published=eq.true')],
  ['Administration : le bouton reflète la publication effective du dossier, y compris si une vidéo a été publiée individuellement', read('admin.js').includes('categoriesCache.some(item => categoryTreeIds.has(item.id) && item.is_published)') && read('admin.js').includes('videosInCategoryTree.some(video => video.is_published)') && read('admin.js').includes('isCategoryEffectivelyPublished ? "Dépublier le dossier" : "Publier le dossier"') && read('admin.js').includes('const nextPublishedState = !isCategoryEffectivelyPublished') && read('admin.js').includes('const categoryTreeIds = new Set([category.id, ...getCategoryDescendantIds(category.id)])') && read('admin.js').includes('.in("category_id", Array.from(categoryTreeIds))') && read('admin.js').includes('.in("id", Array.from(categoryTreeIds))') && read('admin.js').includes('.is("announcement_id", null)') && read('admin.js').includes('await loadAdminVideos()')],
  ['Bibliothèque publique : accès rapide aux sous-dossiers et épisodes avec classement numérique naturel', read('library.js').includes('function makeQuickJump(label, items)') && read('library.js').includes('makeQuickJump("Sous-dossiers"') && read('library.js').includes('makeQuickJump("Épisodes"') && read('library.js').includes('numeric: true') && read('library.js').includes('window.location.href = "watch.html?v=10&id="') && read('style.css').includes('.category-quick-jump-menu') && read('style.css').includes('max-height:min(55vh,360px)')],
  ['Accueil : les annonces restent affichées à la racine, hors des catégories', read('library.js').includes('for (const announcement of announcements)') && read('library.js').includes('const categoryVideos = regularVideos')],
  ['Administration : la liste racine masque les vidéos classées et les dossiers permettent de les ouvrir', read('admin.js').includes('activeAdminCategoryId = category.id') && read('admin.js').includes('const visibleVideos = currentCategory') && read('admin.js').includes('Retour aux dossiers')],
  ['Administration : retour d’un dossier vers les cartes des dossiers', read('admin.js').includes('categoryList?.scrollIntoView({ behavior: "smooth", block: "start" })') && read('admin.js').includes('await loadAdminVideos()')],
  ['Ordre manuel : migration ajoute et indexe sort_order sur les vidéos', readFileSync('supabase/migrations/20261120054122_add_video_manual_sort_order.sql', 'utf8').includes('add column if not exists sort_order integer not null default 1000000') && readFileSync('supabase/migrations/20261120054122_add_video_manual_sort_order.sql', 'utf8').includes('videos_category_sort_order_idx')],
  ['Ordre manuel : administration propose Monter et Descendre et enregistre les positions', read('admin.js').includes('function saveVideoOrder') && read('admin.js').includes('video-order-controls') && read('admin.js').includes('sort_order: (index + 1) * 10')],
  ['Ordre manuel : un dossier ouvert permet de renverser toutes ses vidéos après confirmation, sans toucher aux autres dossiers', read('admin.js').includes('category-reverse-order') && read('admin.js').includes('await saveVideoOrder([...visibleVideos].reverse())') && read('admin.js').includes('window.confirm(') && read('admin.js').includes('Les autres dossiers ne seront pas modifiés.') && read('admin.html').includes('admin.js?v=82')],
  ['Fiches anime : genres facultatifs, description et année éditables et visibles sur les dossiers publics', read('admin.js').includes('category-metadata-admin') && read('admin.js').includes('release_year: year ? Number(year) : null') && read('library.js').includes('category-anime-intro') && read('library.js').includes('category.name + (category.genre ? " (" + category.genre + ")" : "")') && readFileSync('supabase/functions/category-access/index.ts', 'utf8').includes('genre,description,release_year') && read('style.css').includes('.category-anime-intro')],
  ['Ordre manuel : bibliothèque publique respecte sort_order avant la date', read('library.js').includes('&order=sort_order.asc,created_at.desc')],
  ['Ordre manuel : les envois Mux conservent la position initiale choisie', read('admin.js').includes('sort_order: getNextVideoSortOrder(categorySelect.value || null)') && readFileSync('supabase/functions/mux-create-upload/index.ts', 'utf8').includes('category_id: categoryId') && readFileSync('supabase/functions/mux-create-upload/index.ts', 'utf8').includes('sort_order: sortOrder')],
  ['Couverture : téléversée avant la vidéo et conservée même avec une annonce liée', read('admin.js').includes('Envoi de la miniature vers ImageKit avant la vidéo') && read('admin.js').includes('coverAlreadyUploaded = true;') && read('admin.js').includes('if (selectedCover && !coverAlreadyUploaded)')],
  ['Ordre des catégories : toute nouvelle vidéo reçoit une position avant les vidéos existantes', read('admin.js').includes('Math.min(...currentOrders) - 10') && read('library.js').includes('&order=sort_order.asc,created_at.desc')],
  ['Catégories : création, renommage et couverture dans l’administration', read('admin.html').includes('category-cover-file') && read('admin.js').includes('async function uploadCategoryCover') && read('admin.js').includes('Enregistrer le nom')],
  ['Couvertures : recadrage 16:9 avec déplacement et zoom pour vidéos, dossiers et annonces', read('admin.html').includes('cover-crop-modal') && read('admin.html').includes('recrop-current-cover') && read('admin.html').includes('announcement-recrop-cover') && read('admin.js').includes('openCoverCropper(source') && read('admin.js').includes('getCroppedCoverFile(coverFileInput)') && read('admin.js').includes('getCroppedCoverFile(announcementCoverInput)') && read('admin.js').includes('Recadrer la couverture actuelle')],
  ['Couverture des annonces : le formulaire autonome propose aussi le recadrage des images nouvelles et existantes', read('announcement-admin.html').includes('cover-crop-modal') && read('announcement-admin.html').includes('recrop-cover-current') && read('announcement-admin.js').includes('selectedCoverFile()') && read('announcement-admin.js').includes('openCrop(source')],
  ['Catégories : suppression simple et suppression définitive distinctes', read('admin.js').includes('Supprimer la catégorie') && read('admin.js').includes('Supprimer la catégorie et ses vidéos') && read('admin.js').includes('permanentlyDeleteCategory')],
  ['Catégories : Edge Function sécurisée pour supprimer le contenu du dossier', readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('if (body.categoryId)') && readFileSync('supabase/functions/delete-video-permanently/index.ts', 'utf8').includes('deleteVideoAsset')],
  ['PIN dossiers : indicateur de verrouillage et modal à pavé numérique sur la page publique', read('library.js').includes('category-lock-mark') && read('library.js').includes('zeno-pin-keypad') && read('style.css').includes('.zeno-pin-overlay')],
  ['PIN dossiers : accès conservé uniquement dans la session du navigateur', read('library.js').includes('sessionStorage.setItem("zeno_protected_category_"') && read('watch.js').includes('zeno_protected_video_')],
  ['PIN dossiers : ancien cache de session invalidé avant le nouveau format arborescent', read('library.js').includes('Array.isArray(cachedAccess.categories)') && read('library.js').includes('Array.isArray(cachedAccess.videos)')],
  ['PIN dossiers : les liens directs de catégorie exigent le PIN du plus haut parent protégé', read('library.js').includes('const protectedRoot = getProtectedAncestor(requestedCategory)') && read('library.js').includes('if (protectedRoot) openProtectedCategory(protectedRoot, requestedCategory)')],
  ['PIN dossiers : administration permet activer, modifier et retirer le code', read('admin.js').includes('Activer la protection') && read('admin.js').includes('Changer le PIN') && read('admin.js').includes('Retirer le PIN')],
  ['PIN dossiers : vérification serveur et hachage PBKDF2', readFileSync('supabase/functions/category-access/index.ts', 'utf8').includes('PBKDF2') && readFileSync('supabase/functions/category-access/index.ts', 'utf8').includes('310000')],
  ['PIN dossiers : les identifiants sont stockés dans une table privée', readFileSync('supabase/migrations/20261201090000_add_category_pin_protection.sql', 'utf8').includes('category_pin_credentials') && readFileSync('supabase/migrations/20261201090000_add_category_pin_protection.sql', 'utf8').toLowerCase().includes('revoke all')],
  ['PIN dossiers : la politique RLS masque les vidéos protégées aux visiteurs anonymes', readFileSync('supabase/migrations/20261201090000_add_category_pin_protection.sql', 'utf8').includes('is_video_category_pin_protected(category_id)') && readFileSync('supabase/migrations/20261201090000_add_category_pin_protection.sql', 'utf8').includes('Lecture publique des vidéos')],

  ['Catégories imbriquées : migration parent_id présente', readFileSync('supabase/migrations/20261202225913_add_nested_video_categories.sql', 'utf8').includes('parent_id uuid') && readFileSync('supabase/migrations/20261202225913_add_nested_video_categories.sql', 'utf8').includes('on delete set null')],
  ['Catégories imbriquées : les noms identiques sont autorisés sous des parents différents', readFileSync('supabase/migrations/20261202231454_allow_same_category_name_under_different_parents.sql', 'utf8').includes('coalesce(parent_id') && readFileSync('supabase/migrations/20261202231454_allow_same_category_name_under_different_parents.sql', 'utf8').includes('lower(btrim(name))')],
  ['Administration : création de sous-catégories et choix du parent', read('admin.html').includes('id="category-parent-id"') && read('admin.js').includes('insert({ name, parent_id: parentId, sort_order: nextCategorySortOrder, genre: categoryGenreInput?.value.trim() || null')],
  ['Administration : sélection des catégories affiche le chemin complet pour distinguer les noms identiques', read('admin.js').includes('return names.join(" › ")') && read('admin.js').includes('option.textContent = getCategoryPath(category);') && read('admin.js').includes('videoCategory ? getCategoryPath(videoCategory)')],
  ['Administration : déplacement sécurisé et classement des sous-catégories', read('admin.js').includes('saveCategoryParent') && read('admin.js').includes('getCategoryDescendantIds') && read('admin.js').includes('saveCategoryOrder')],
  ['PIN dossiers : déverrouillage de toute l’arborescence en une seule saisie', readFileSync('supabase/functions/category-access/index.ts', 'utf8').includes('allowedCategories') && readFileSync('supabase/functions/category-access/index.ts', 'utf8').includes('categoryIds')],
  ['PIN dossiers : les sous-dossiers affichent leurs vidéos après déverrouillage du parent', read('library.js').includes('access?.videos || categoryVideos') && read('library.js').includes('Boolean(access), access)')],
  ['Visibilité publique : RPC sécurisé conserve les dossiers contenant des vidéos publiées', readFileSync('supabase/migrations/20261202230721_fix_visible_category_ancestor_lookup.sql', 'utf8').includes('security definer') && readFileSync('supabase/migrations/20261202230721_fix_visible_category_ancestor_lookup.sql', 'utf8').includes('grant execute on function public.get_public_video_categories() to anon, authenticated')],
  ['Sécurité PIN : une protection parentale couvre aussi tous les descendants dans RLS', readFileSync('supabase/migrations/20261202230516_inherit_category_pin_protection.sql', 'utf8').includes('with recursive category_ancestors') && readFileSync('supabase/migrations/20261202230516_inherit_category_pin_protection.sql', 'utf8').includes('bool_or(is_pin_protected)')],
  ['Commentaires : espace public intégré sous le lecteur', watch.includes('comments-section') && watch.includes('comment-form') && watch.includes('comments-list')],
  ['Commentaires : identité anonyme locale et jeton de modification', read('watch.js').includes('VISITOR_STORAGE_KEY') && read('watch.js').includes('COMMENT_TOKENS_KEY') && read('watch.js').includes('action: "edit"')],
  ['Commentaires : opérations publiques via Edge Function, sans accès direct à la table', read('watch.js').includes('/functions/v1/video-comments') && !read('watch.js').includes('/rest/v1/video_comments')],
  ['Commentaires : administration avec réponses, masquage et suppression', admin.includes('id="comment-management"') && read('admin.js').includes('admin_reply') && read('admin.js').includes('admin_hide') && read('admin.js').includes('admin_delete')],
  ['Commentaires : Edge Function vérifie l’administrateur, hache les jetons et limite le débit', readFileSync('supabase/functions/video-comments/index.ts', 'utf8').includes('ADMIN_ID') && readFileSync('supabase/functions/video-comments/index.ts', 'utf8').includes('sha256(editToken)') && readFileSync('supabase/functions/video-comments/index.ts', 'utf8').includes('consume_video_comment_rate_limit')],
  ['Commentaires : migration RLS et accès directs anon/authenticated révoqués', readFileSync('supabase/migrations/20261121100801_add_anonymous_video_comments.sql', 'utf8').includes('ENABLE ROW LEVEL SECURITY') && readFileSync('supabase/migrations/20261121100801_add_anonymous_video_comments.sql', 'utf8').includes('REVOKE ALL PRIVILEGES ON TABLE public.video_comments FROM PUBLIC, anon, authenticated')],
  ['Commentaires : index de la clé étrangère visiteur présent', readFileSync('supabase/migrations/20261121100855_index_video_comment_visitors.sql', 'utf8').includes('video_comments_visitor_id_idx')],
]; 

// Le build Astro copie les fichiers JavaScript publics sans les compiler.
// On les analyse donc explicitement pour détecter les erreurs de syntaxe avant déploiement.
for (const file of browserScripts) {
  const result = spawnSync(process.execPath, ['--check', join(root, file)], { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error('Erreur de syntaxe JavaScript dans ' + file + ':');
    console.error(result.stderr || result.stdout || 'node --check a échoué.');
  }
  checks.push(['JavaScript : syntaxe valide pour ' + file, result.status === 0]);
}

// Les fichiers racine et public sont des copies miroir maintenues ensemble.
const mirroredFiles = ['admin.html', 'admin.js', 'watch.html', 'watch.js', 'library.js', 'library-menu.js', 'style.css', 'videos.js', 'announcement-admin.html', 'announcement-admin.js', 'announcement.html', 'announcement-viewer.js', 'zeno-enhancements.js', 'downloads.html', 'downloads.js'];
const mirrorsMatch = mirroredFiles.every((file) =>
  readFileSync(file, 'utf8') === readFileSync(join('public', file), 'utf8')
);
checks.push(['Dépôt : copies racine et public synchronisées', mirrorsMatch]);

// Les clés publiques Supabase sont attendues côté navigateur ; les secrets serveur ne le sont jamais.
const publicBundle = browserScripts.map(read).join('\n');
const forbiddenSecrets = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'CLOUDINARY_API_SECRET',
  'MUX_TOKEN_SECRET',
  'DROPBOX_APP_SECRET',
  'IMAGEKIT_PRIVATE_KEY'
];
const leakedSecretNames = forbiddenSecrets.filter((name) => publicBundle.includes(name));
if (leakedSecretNames.length) {
  console.error('Identifiants réservés au serveur détectés dans les scripts publics :', leakedSecretNames.join(', '));
}
checks.push(['Sécurité : aucun nom de secret serveur dans les scripts publics', leakedSecretNames.length === 0]);

checks.push(['Noël : petit Père Noël tient dans le Z caché, surgit en diagonale rapidement, salue puis rentre doucement derrière le logo immobile', read('style.css').includes('width: 30px;') && read('style.css').includes('height: 35px;') && read('style.css').includes('left: 4px;') && read('style.css').includes('z-index: 2;') && read('style.css').includes('translate(17px, -8px)') && read('style.css').includes('animation-timing-function: cubic-bezier(.35, 0, .2, 1)') && read('style.css').includes('prefers-reduced-motion: reduce') && (read('style.css').match(/@keyframes zeno-santa-storyboard-peek/g) || []).length === 1]);
let failed = false;
for (const [label, passed] of checks) {
  console.log((passed ? '✓ ' : '✗ ') + label);
  if (!passed) failed = true;
}
if (failed) process.exit(1);
console.log('Vérification des routes, ressources, scripts et garde-fous Zeno Video réussie.');
