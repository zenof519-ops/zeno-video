const SUPABASE_URL = "https://pvzucwayxudnnmskkodk.supabase.co";
const SUPABASE_KEY = "sb_publishable_v8D1gyzp2peCtsYj7Zxh8w_PdSAiajV";
const R2_WORKER_URL = "https://zeno-video-media.zenof519.workers.dev";
const R2_MAX_UPLOAD_BYTES = 600 * 1024 * 1024;
const R2_MULTIPART_CONCURRENCY = 1;

const ADMIN_ID = "6683090f-57d1-4d9b-b358-6107e909c40f";
const CLOUD_NAME = "wnonuvx4";
const BUNNY_LIBRARY_ID = "811150";
const CLOUDINARY_VIDEO_UPLOAD_PRESET = "zeno_video_upload";
const CLOUDINARY_IMAGE_UPLOAD_PRESET = "zeno_cover_upload";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const loginSection = document.getElementById("login-section");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const videoForm = document.getElementById("video-form");
const videoMessage = document.getElementById("video-message");
const videoList = document.getElementById("admin-video-list");
const adminCount = document.getElementById("admin-count");
const announcementForm = document.getElementById("announcement-form");
const announcementMessage = document.getElementById("announcement-message");
const announcementList = document.getElementById("admin-announcement-list");
const announcementCount = document.getElementById("announcement-count");
const announcementCoverInput = document.getElementById("announcement-cover-file");
const announcementCoverProvider = document.getElementById("announcement-cover-provider");
const announcementCoverPreview = document.getElementById("announcement-cover-preview");
const announcementSelect = document.getElementById("video-announcement-id");
const categorySelect = document.getElementById("video-category-id");
const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");
const categoryGenreInput = document.getElementById("category-genre");
const categoryDescriptionInput = document.getElementById("category-description");
const categoryReleaseYearInput = document.getElementById("category-release-year");
const categoryList = document.getElementById("admin-category-list");
const categoryMessage = document.getElementById("category-message");
const categoryCoverFileInput = document.getElementById("category-cover-file");
const categoryCoverProviderSelect = document.getElementById("category-cover-provider");
let announcementsCache = [];
function getNewAnnouncementSortOrder(items) {
  const orders = (items || []).map(item => Number(item.sort_order)).filter(Number.isFinite);
  return orders.length ? Math.min(...orders) - 1000 : 0;
}
let categoriesCache = [];
let adminVideosCache = [];
let activeAdminCategoryId = null;
let activeAdminFolderId = null;
let adminCategorySort = "manual";
let adminCategoryFilter = "all";
let adminVideoSort = "manual";
let adminVideoFilter = "all";
let activeAdminFolderReturnId = null;
let editingAnnouncementId = null;
let currentAnnouncementCover = null;
const videoFileInput = document.getElementById("video-file");
const coverFileInput = document.getElementById("cover-file");
const coverProviderSelect = document.getElementById("cover-provider");
const coverUploadHelp = document.getElementById("cover-upload-help");
const coverPreview = document.getElementById("cover-preview");
const coverPreviewImage = document.getElementById("cover-preview-image");
const coverPreviewCaption = document.getElementById("cover-preview-caption");
const removeCoverButton = document.getElementById("remove-cover");
const cloudinaryIdInput = document.getElementById("cloudinary-id");
const providerSelect = document.getElementById("video-provider");
const cloudinaryFields = document.getElementById("cloudinary-fields");
const viooFields = document.getElementById("vioo-fields");
const viooIdInput = document.getElementById("vioo-id");
const viooThumbnailInput = document.getElementById("vioo-thumbnail-url");
const dropboxFields = document.getElementById("dropbox-fields");
const dropboxUrlInput = document.getElementById("dropbox-url");
const oneDriveFields = document.getElementById("onedrive-fields");
const oneDriveUrlInput = document.getElementById("onedrive-url");
const oneDriveDownloadUrlInput = document.getElementById("onedrive-download-url");
const oneDriveHelper = document.getElementById("onedrive-helper");
const oneDriveHelperMessage = document.getElementById("onedrive-helper-message");
const oneDriveChatGPTButton = document.getElementById("onedrive-chatgpt-button");
const deepStorageFields = document.getElementById("deepstorage-fields");
const deepStorageFileInput = document.getElementById("deepstorage-file");
const subtitleFileInput = document.getElementById("subtitle-file");
const subtitleDisplayModeSelect = document.getElementById("subtitle-display-mode");
const deepStorageStatusElement = document.getElementById("deepstorage-status");
const deepStorageRefreshButton = document.getElementById("deepstorage-refresh");
const deepStorageUpButton = document.getElementById("deepstorage-up");
const deepStorageCurrentPathElement = document.getElementById("deepstorage-current-path");
const deepStorageBrowserStatus = document.getElementById("deepstorage-browser-status");
const deepStorageFilesList = document.getElementById("deepstorage-files-list");
const deepStorageSelectedLabel = document.getElementById("deepstorage-selected");
const deepStorageBulkQueueElement = document.getElementById("deepstorage-bulk-queue");
const deepStorageBulkCountElement = document.getElementById("deepstorage-bulk-count");
const deepStorageBulkPublishButton = document.getElementById("deepstorage-bulk-publish");
const deepStorageBulkClearButton = document.getElementById("deepstorage-bulk-clear");
const deepStorageBulkStatusElement = document.getElementById("deepstorage-bulk-status");
const muxFields = document.getElementById("mux-fields");
const muxFileInput = document.getElementById("mux-file");
const muxStatusElement = document.getElementById("mux-status");
const bunnyFields = document.getElementById("bunny-fields");
const bunnyVideoIdInput = document.getElementById("bunny-video-id");
const bunnyDownloadUrlInput = document.getElementById("bunny-download-url");
const r2Fields = document.getElementById("r2-fields");
const r2FileInput = document.getElementById("r2-file");
const r2StatusElement = document.getElementById("r2-status");
const saveButton = document.getElementById("save-button");
const cancelEditButton = document.getElementById("cancel-edit");

let editingId = null;
let editingVideo = null;
let deepStorageStatus = { checked: false, available: false, message: "Vérification de l'accès API DeepStorage…" };
let deepStorageCurrentPath = "/";
let selectedDeepStorageFile = null;
let selectedDeepStorageFiles = new Map();
let deepStorageBulkPublishing = false;
let r2Status = { available: false, message: "Service R2 en attente de configuration." };
let videoFormat = "mp4";
let currentThumbnailUrl = null;
let previewObjectUrl = null;

const croppedCoverFiles = new WeakMap();
const coverCropModal = document.getElementById("cover-crop-modal");
const coverCropViewport = document.getElementById("cover-crop-viewport");
const coverCropImage = document.getElementById("cover-crop-image");
const coverCropZoom = document.getElementById("cover-crop-zoom");
const coverCropTitle = document.getElementById("cover-crop-title");
const coverCropCancel = document.getElementById("cover-crop-cancel");
const coverCropApply = document.getElementById("cover-crop-apply");
const recropCurrentCoverButton = document.getElementById("recrop-current-cover");
const announcementRecropButton = document.getElementById("announcement-recrop-cover");
let coverCropState = null;
let coverCropResolver = null;
function getCroppedCoverFile(input) { return input ? (croppedCoverFiles.get(input) || input.files?.[0] || null) : null; }
function clampCoverCropPosition() {
  if (!coverCropState) return;
  const s = coverCropState, width = s.image.naturalWidth * s.scale, height = s.image.naturalHeight * s.scale;
  s.left = width <= s.viewportWidth ? (s.viewportWidth - width) / 2 : Math.min(0, Math.max(s.viewportWidth - width, s.left));
  s.top = height <= s.viewportHeight ? (s.viewportHeight - height) / 2 : Math.min(0, Math.max(s.viewportHeight - height, s.top));
  coverCropImage.style.width = width + "px"; coverCropImage.style.height = height + "px";
  coverCropImage.style.left = s.left + "px"; coverCropImage.style.top = s.top + "px";
}
function openCoverCropper(source, filename = "zeno-cover") {
  return new Promise(resolve => {
    if (!coverCropModal || !coverCropViewport || !coverCropImage) { resolve(null); return; }
    if (coverCropResolver) coverCropResolver(null);
    coverCropResolver = resolve; coverCropTitle.textContent = "Recadrer : " + filename;
    coverCropModal.classList.remove("admin-hidden"); coverCropZoom.value = "1"; coverCropState = null;
    coverCropImage.onload = () => {
      const bounds = coverCropViewport.getBoundingClientRect(), vw = Math.max(1, bounds.width), vh = vw * 9 / 16;
      coverCropViewport.style.height = vh + "px";
      const scale = Math.max(vw / coverCropImage.naturalWidth, vh / coverCropImage.naturalHeight);
      coverCropState = { image: coverCropImage, viewportWidth:vw, viewportHeight:vh, baseScale:scale, scale,
        left:(vw-coverCropImage.naturalWidth*scale)/2, top:(vh-coverCropImage.naturalHeight*scale)/2,
        dragging:false, pointerX:0, pointerY:0 };
      clampCoverCropPosition();
    };
    coverCropImage.onerror = () => finishCoverCropper(null);
    if (/^https?:/i.test(source)) coverCropImage.crossOrigin = "anonymous"; else coverCropImage.removeAttribute("crossorigin");
    coverCropImage.src = source;
  });
}
function finishCoverCropper(result) {
  coverCropModal?.classList.add("admin-hidden");
  if (coverCropImage) { coverCropImage.onload=null; coverCropImage.onerror=null; coverCropImage.removeAttribute("src"); }
  coverCropState=null; const resolve=coverCropResolver; coverCropResolver=null; resolve?.(result);
}
function closeCoverCropper() { finishCoverCropper(null); }
coverCropZoom?.addEventListener("input", () => {
  if (!coverCropState) return;
  const s=coverCropState, next=s.baseScale*Number(coverCropZoom.value||1), ratio=next/s.scale;
  s.left=s.viewportWidth/2-(s.viewportWidth/2-s.left)*ratio;
  s.top=s.viewportHeight/2-(s.viewportHeight/2-s.top)*ratio; s.scale=next; clampCoverCropPosition();
});
coverCropViewport?.addEventListener("pointerdown", e => {
  if(!coverCropState)return; coverCropState.dragging=true; coverCropState.pointerX=e.clientX; coverCropState.pointerY=e.clientY;
  coverCropViewport.setPointerCapture(e.pointerId);
});
coverCropViewport?.addEventListener("pointermove", e => {
  if(!coverCropState?.dragging)return; const s=coverCropState;
  s.left+=e.clientX-s.pointerX; s.top+=e.clientY-s.pointerY; s.pointerX=e.clientX; s.pointerY=e.clientY; clampCoverCropPosition();
});
for(const name of ["pointerup","pointercancel","lostpointercapture"]) coverCropViewport?.addEventListener(name,()=>{if(coverCropState)coverCropState.dragging=false;});
coverCropCancel?.addEventListener("click",closeCoverCropper);
coverCropModal?.addEventListener("click",e=>{if(e.target===coverCropModal)closeCoverCropper();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&coverCropModal&&!coverCropModal.classList.contains("admin-hidden"))closeCoverCropper();});
coverCropApply?.addEventListener("click",()=>{
  if(!coverCropState)return; const s=coverCropState, canvas=document.createElement("canvas"); canvas.width=1600; canvas.height=900;
  const ctx=canvas.getContext("2d"); if(!ctx){showMessage(videoMessage,"Le recadrage n'est pas disponible sur ce navigateur.");closeCoverCropper();return;}
  const sx=Math.max(0,-s.left/s.scale), sy=Math.max(0,-s.top/s.scale);
  const sw=Math.min(s.image.naturalWidth-sx,s.viewportWidth/s.scale), sh=Math.min(s.image.naturalHeight-sy,s.viewportHeight/s.scale);
  try {
    ctx.drawImage(s.image,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
    canvas.toBlob(blob=>{if(!blob){showMessage(videoMessage,"Impossible de créer l'image recadrée.");closeCoverCropper();return;}
      finishCoverCropper(new File([blob],"zeno-cover.webp",{type:blob.type||"image/webp",lastModified:Date.now()}));
    },"image/webp",0.92);
  } catch(error) {
    showMessage(videoMessage,"Cette couverture ne peut pas être recadrée depuis son hébergeur. Téléverse à nouveau l'image originale.");
    console.warn("Zeno cover crop failed:",error);closeCoverCropper();
  }
});
async function cropSelectedCover(input,file,caption) {
  const localUrl=URL.createObjectURL(file);
  try {
    const cropped=await openCoverCropper(localUrl,file.name);
    if(!cropped){input.value="";croppedCoverFiles.delete(input);return;}
    croppedCoverFiles.set(input,cropped);
    if(input===coverFileInput){
      if(previewObjectUrl)URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl=URL.createObjectURL(cropped);coverPreviewImage.src=previewObjectUrl;
      coverPreviewCaption.textContent=caption;coverPreview.classList.remove("admin-hidden");
    } else if(input===announcementCoverInput){
      announcementCoverPreview.src=URL.createObjectURL(cropped);announcementCoverPreview.classList.remove("admin-hidden");
    } else if(input.classList.contains("deepstorage-bulk-cover-file")) {
      const row=input.closest(".deepstorage-bulk-row");
      const queuedFile=row ? selectedDeepStorageFiles.get(row.dataset.deepstorageFileId) : null;
      if(queuedFile){
        if(queuedFile.coverPreviewUrl)URL.revokeObjectURL(queuedFile.coverPreviewUrl);
        queuedFile.coverFile=cropped;
        queuedFile.uploadedCover=null;
        queuedFile.coverPreviewUrl=URL.createObjectURL(cropped);
        queuedFile.error="";
        showMessage(deepStorageBulkStatusElement,"Couverture recadrée pour « "+queuedFile.title+" ».");
        renderDeepStorageBulkQueue();
      }
    } else if(input===categoryCoverFileInput) showMessage(categoryMessage,"Couverture recadrée. Elle sera envoyée avec la création du dossier.");
    else showMessage(categoryMessage,"Couverture recadrée. Appuie sur « Enregistrer la couverture » pour l'appliquer.");
  } finally { URL.revokeObjectURL(localUrl); }
}
document.addEventListener("change",async event=>{
  const input=event.target;
  if(!(input instanceof HTMLInputElement)||input.type!=="file")return;
  const isCover=input===coverFileInput||input===categoryCoverFileInput||input===announcementCoverInput||input.classList.contains("category-cover-file")||input.classList.contains("deepstorage-bulk-cover-file");
  if(!isCover)return;
  event.preventDefault();event.stopImmediatePropagation();const file=input.files?.[0];if(!file)return;
  const message=input.classList.contains("deepstorage-bulk-cover-file")?deepStorageBulkStatusElement:input===announcementCoverInput?announcementMessage:(input===categoryCoverFileInput||input.classList.contains("category-cover-file"))?categoryMessage:videoMessage;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){input.value="";showMessage(message,"Format d'image non accepté. Choisis un fichier PNG, JPG ou WebP.");return;}
  const provider=input.classList.contains("deepstorage-bulk-cover-file")
    ? input.closest(".deepstorage-bulk-row")?.querySelector(".deepstorage-bulk-cover-provider")?.value||"imagekit"
    : input===coverFileInput?coverProviderSelect.value:input===announcementCoverInput?announcementCoverProvider.value:
    input===categoryCoverFileInput?categoryCoverProviderSelect.value:input.closest(".category-cover-controls")?.querySelector("select")?.value||"imagekit";
  if(provider==="imagekit"&&file.size>25*1024*1024){input.value="";showMessage(message,"ImageKit Free accepte les images jusqu'à 25 Mo. Choisis une image plus légère ou utilise Cloudinary.");return;}
  await cropSelectedCover(input,file,"Couverture recadrée — aperçu du rendu public");
},true);
recropCurrentCoverButton?.addEventListener("click",async()=>{
  if(!currentThumbnailUrl)return;const cropped=await openCoverCropper(currentThumbnailUrl,"couverture actuelle de la vidéo");if(!cropped)return;
  croppedCoverFiles.set(coverFileInput,cropped);if(previewObjectUrl)URL.revokeObjectURL(previewObjectUrl);
  previewObjectUrl=URL.createObjectURL(cropped);coverPreviewImage.src=previewObjectUrl;
  coverPreviewCaption.textContent="Couverture actuelle recadrée — le nouveau cadrage sera enregistré avec la vidéo";coverPreview.classList.remove("admin-hidden");
});
announcementRecropButton?.addEventListener("click",async()=>{
  if(!currentAnnouncementCover)return;const cropped=await openCoverCropper(currentAnnouncementCover,"couverture actuelle de l'annonce");if(!cropped)return;
  croppedCoverFiles.set(announcementCoverInput,cropped);announcementCoverPreview.src=URL.createObjectURL(cropped);announcementCoverPreview.classList.remove("admin-hidden");
});

const muxDownloadsPreparing = new Set();

function showMessage(element, message) {
  element.textContent = message;
}

const weeklyMaintenancePanel = document.getElementById("weekly-maintenance-panel");
const weeklyMaintenanceMessage = document.getElementById("weekly-maintenance-message");
const weeklyMaintenanceStorageKey = "zeno-video-maintenance-last-completed";

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function mostRecentSaturdayKey(date = new Date()) {
  const daysSinceSaturday = (date.getDay() + 1) % 7;
  const saturday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceSaturday);
  return localDateKey(saturday);
}

function updateWeeklyMaintenanceReminder() {
  if (!weeklyMaintenancePanel) return;
  let lastCompleted = null;
  try {
    lastCompleted = localStorage.getItem(weeklyMaintenanceStorageKey);
  } catch (error) {
    console.warn("Zeno Video: stockage local du rappel indisponible.", error);
  }
  const today = new Date();
  const dueSaturday = mostRecentSaturdayKey(today);
  const due = lastCompleted ? lastCompleted < dueSaturday : today.getDay() === 6;
  weeklyMaintenancePanel.classList.toggle("admin-hidden", !due);
  if (due && weeklyMaintenanceMessage) {
    weeklyMaintenanceMessage.textContent = "Vérification hebdomadaire à effectuer. Dernier contrôle : " +
      (lastCompleted || "aucun contrôle enregistré sur cet appareil") + ".";
  }
}

document.getElementById("run-weekly-maintenance-checks")?.addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  if (weeklyMaintenanceMessage) weeklyMaintenanceMessage.textContent = "Actualisation des contrôles en cours…";
  try {
    await Promise.allSettled([
      loadAdminVideos(),
      loadHostingUsage(true),
      checkPermanentDeleteConfig(),
      checkDeepStorageAvailability(true)
    ]);
    if (weeklyMaintenanceMessage) {
      weeklyMaintenanceMessage.textContent = "Actualisation terminée. Consulte les statuts des hébergeurs, de la suppression définitive et de DeepStorage avant de valider.";
    }
  } finally {
    button.disabled = false;
  }
});

document.getElementById("complete-weekly-maintenance")?.addEventListener("click", () => {
  try {
    localStorage.setItem(weeklyMaintenanceStorageKey, localDateKey());
    weeklyMaintenancePanel?.classList.add("admin-hidden");
    if (weeklyMaintenanceMessage) weeklyMaintenanceMessage.textContent = "Maintenance validée sur cet appareil. Le prochain rappel apparaîtra samedi prochain.";
  } catch (error) {
    if (weeklyMaintenanceMessage) weeklyMaintenanceMessage.textContent = "Impossible d’enregistrer la validation sur cet appareil. Vérifie les autorisations de stockage du navigateur.";
  }
});

const hostingUsageCards = document.getElementById("hosting-usage-cards");
const hostingUsageUpdated = document.getElementById("hosting-usage-updated");
const refreshHostingUsageButton = document.getElementById("refresh-hosting-usage");
const connectDropboxButton = document.getElementById("connect-dropbox");

const dropboxOAuthJustConnected = new URLSearchParams(window.location.search).get("dropbox") === "connected";

function setDropboxButtonConnected(connected) {
  if (!connectDropboxButton) return;
  connectDropboxButton.textContent = connected ? "Dropbox connecté" : "Connecter Dropbox";
  connectDropboxButton.disabled = Boolean(connected);
  connectDropboxButton.setAttribute("aria-label", connected ? "Dropbox connecté" : "Connecter Dropbox");
}

if (dropboxOAuthJustConnected) {
  setDropboxButtonConnected(true);
  const callbackUrl = new URL(window.location.href);
  callbackUrl.searchParams.delete("dropbox");
  window.history.replaceState(window.history.state, "", callbackUrl);
}

function formatUsageBytes(value) {
  if (value === null || value === undefined || value === "") return "Non disponible";
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return "Non disponible";
  if (bytes < 1024) return bytes.toLocaleString("fr-FR") + " o";
  const units = ["Ko", "Mo", "Go", "To"];
  let size = bytes / 1024;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }
  return size.toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " " + units[index];
}

function formatUsageNumber(value, digits = 1) {
  if (value === null || value === undefined || value === "") return "Non disponible";
  const number = Number(value);
  return Number.isFinite(number)
    ? number.toLocaleString("fr-FR", { maximumFractionDigits: digits })
    : "Non disponible";
}

function addHostingMetric(card, label, value) {
  const line = document.createElement("p");
  const strong = document.createElement("strong");
  strong.textContent = label + " : ";
  const span = document.createElement("span");
  span.textContent = String(value ?? "Non disponible");
  line.append(strong, span);
  card.appendChild(line);
}

function formatCloudinaryBucket(bucket) {
  if (!bucket || typeof bucket !== "object") return "Non disponible";
  const used = bucket.usage ?? bucket.used ?? bucket.used_bytes;
  const limit = bucket.limit ?? bucket.quota;
  const percent = bucket.used_percent ?? bucket.percent;
  const parts = [];
  if (used !== undefined) parts.push(String(used) + (bucket.unit ? " " + bucket.unit : ""));
  if (limit !== undefined) parts.push("limite " + String(limit));
  if (percent !== undefined) parts.push(String(percent) + "%");
  return parts.join(" / ") || "Données disponibles dans le compte, format non reconnu";
}

function updateBunnyHostingSettings(snapshot) {
  const element = document.getElementById("bunny-hosting-settings-status");
  if (!element) return;
  if (!snapshot) {
    element.textContent = "En attente de la première mesure Bunny. Les compteurs Zeno seront affichés après actualisation.";
    element.className = "admin-message status-pending";
    return;
  }
  const metrics = snapshot.metrics || {};
  element.textContent = metrics.apiAvailable
    ? "✓ API Bunny connectée · bibliothèque " + (metrics.libraryName || "Zeno Video") + " · dernière vérification : " + (snapshot.collected_at ? new Date(snapshot.collected_at).toLocaleString("fr-FR") : "date inconnue")
    : "Suivi Zeno actif · statistiques globales Bunny non connectées. La clé API doit rester dans les secrets Supabase, jamais dans cette page." + (metrics.apiError ? " Détail : " + metrics.apiError : "");
  element.className = "admin-message " + (metrics.apiAvailable ? "success" : "status-pending");
}


function updateDeepStorageHostingSettings(snapshot) {
  const element = document.getElementById("deepstorage-hosting-settings-status");
  if (!element) return;
  if (!snapshot) {
    element.textContent = "En attente de la première mesure DeepStorage. Actualise les statistiques des hébergeurs pour vérifier l'API.";
    element.className = "admin-message status-pending";
    return;
  }
  const metrics = snapshot.metrics || {};
  const connected = metrics.apiAvailable === true;
  const scopes = Array.isArray(metrics.scopes) ? metrics.scopes : [];
  const plan = metrics.plan ? " · offre " + metrics.plan : "";
  const permissions = scopes.length ? " · droits API : " + scopes.join(", ") : "";
  const checkedAt = snapshot.collected_at ? " · dernière vérification : " + new Date(snapshot.collected_at).toLocaleString("fr-FR") : "";
  element.textContent = connected
    ? "✓ API DeepStorage connectée" + plan + permissions + checkedAt
    : "API DeepStorage non disponible" + (metrics.apiError ? " · " + metrics.apiError : " · vérifie la clé DEEPSTORAGE_API_KEY et son accès API.");
  element.className = "admin-message " + (connected ? "success" : "status-pending");
}

function renderHostingUsage(snapshots) {
  hostingUsageCards.replaceChildren();
  updateBunnyHostingSettings(snapshots.find(item => item.provider === "bunny"));
  updateDeepStorageHostingSettings(snapshots.find(item => item.provider === "deepstorage"));
  const labels = {
    cloudinary: "Cloudinary",
    mux: "Mux",
    imagekit: "ImageKit (miniatures)",
    deepstorage: "DeepStorage",
    dropbox: "Dropbox",
    onedrive: "OneDrive",
    vioo: "Vioo",
    bunny: "Bunny Stream"
  };
  const statusLabels = {
    ok: "Mesure API disponible",
    partial: "Mesure partielle",
    needs_permission: "Autorisation API requise",
    error: "Mesure indisponible"
  };

  if (!snapshots.length) {
    const empty = document.createElement("p");
    empty.className = "admin-message status-pending";
    empty.textContent = "Aucune mesure enregistrée. Lance une première actualisation.";
    hostingUsageCards.appendChild(empty);
    return;
  }

  for (const snapshot of snapshots) {
    const metrics = snapshot.metrics || {};
    const zeno = metrics.zeno || {};
    const card = document.createElement("article");
    card.className = "hosting-usage-card";
    const heading = document.createElement("div");
    heading.className = "hosting-usage-heading";
    const title = document.createElement("h3");
    title.textContent = labels[snapshot.provider] || snapshot.provider;
    const status = document.createElement("span");
    const dropboxQuotaAvailable = snapshot.provider === "dropbox" && metrics.accountQuotaAvailable === true;
    if (snapshot.provider === "dropbox") {
      setDropboxButtonConnected(dropboxOAuthJustConnected || dropboxQuotaAvailable);
    }
    status.className = "hosting-usage-status " + (dropboxQuotaAvailable ? "ok" : (snapshot.status || "error"));
    status.textContent = dropboxQuotaAvailable
      ? "Connecté — quota disponible"
      : (statusLabels[snapshot.status] || "État inconnu");
    heading.append(title, status);
    card.appendChild(heading);

    if (snapshot.provider === "imagekit") {
      addHostingMetric(card, "Couvertures Zeno hébergées", formatUsageNumber(zeno.covers || 0, 0));
    } else {
      addHostingMetric(card, "Vidéos Zeno", formatUsageNumber(zeno.videos || 0, 0) + " (" + formatUsageNumber(zeno.published || 0, 0) + " publiées)");
      addHostingMetric(card, "Lectures lancées", formatUsageNumber(zeno.plays || 0, 0));
      addHostingMetric(card, "Téléchargements lancés", formatUsageNumber(zeno.downloads || 0, 0));
    }

    if (snapshot.provider === "cloudinary") {
      const credits = metrics.credits || {};
      addHostingMetric(card, "Crédits consommés", formatUsageNumber(credits.usage, 2) + " / " + formatUsageNumber(credits.limit, 0) + " (" + formatUsageNumber(credits.used_percent, 0) + "%)");
      addHostingMetric(card, "Crédits restants", formatUsageNumber(Math.max(0, Number(credits.limit || 0) - Number(credits.usage || 0)), 2));
      addHostingMetric(card, "Stockage utilisé", formatUsageBytes(metrics.storage?.usage));
      addHostingMetric(card, "Bande passante utilisée", formatUsageBytes(metrics.bandwidth?.usage));
      addHostingMetric(card, "Transformations", formatUsageNumber(metrics.transformations?.usage, 0));
    } else if (snapshot.provider === "mux") {
      addHostingMetric(card, "Assets stockés", formatUsageNumber(metrics.assets, 0) + " / " + formatUsageNumber(metrics.freeAssetLimit, 0));
      addHostingMetric(card, "Places restantes (offre gratuite)", formatUsageNumber(metrics.assetsRemainingOnFree, 0));
      addHostingMetric(card, "Durée vidéo stockée", formatUsageNumber(metrics.storedDurationMinutes, 1) + " min");
      addHostingMetric(card, "Livraison ce mois", formatUsageNumber(metrics.deliveredMinutesThisMonth, 1) + " / 100 000 min");
      addHostingMetric(card, "Minutes gratuites restantes", formatUsageNumber(metrics.freeDeliveryMinutesRemaining, 1));
    } else if (snapshot.provider === "imagekit") {
      addHostingMetric(card, "Stockage DAM", formatUsageBytes(metrics.mediaLibraryStorageBytes) + " / 3 Go (repère gratuit)");
      addHostingMetric(card, "Stockage restant estimé", formatUsageBytes(metrics.storageRemainingReferenceBytes));
      addHostingMetric(card, "Bande passante sur 30 jours", formatUsageBytes(metrics.bandwidthBytesLast30Days) + " / 20 Go (repère gratuit)");
      addHostingMetric(card, "Bande passante restante estimée", formatUsageBytes(metrics.bandwidthRemainingReferenceBytes));
    } else if (snapshot.provider === "deepstorage") {
      addHostingMetric(card, "Fichiers Zeno mesurés", formatUsageNumber(metrics.measuredFiles, 0) + " / " + formatUsageNumber(metrics.linkedVideos, 0));
      addHostingMetric(card, "Stockage Zeno mesuré", formatUsageBytes(metrics.zenoFilesSizeBytes));
      addHostingMetric(card, "Fichiers dont la taille est inconnue", formatUsageNumber(metrics.unknownFiles, 0));
      addHostingMetric(card, "Offre détectée", metrics.plan || "Non vérifiée");
      addHostingMetric(card, "Droit de lecture API", metrics.apiAvailable ? (metrics.readScopeAvailable ? "Disponible" : "À ajouter à la clé API") : "Non vérifiable");
      addHostingMetric(card, "Limites / quotas retournés", JSON.stringify(metrics.accountLimits || {}).slice(0, 320) || "Aucune donnée de quota reconnue");
    } else if (snapshot.provider === "dropbox") {
      addHostingMetric(card, "Espace Dropbox utilisé", formatUsageBytes(metrics.accountUsedBytes));
      addHostingMetric(card, "Quota Dropbox total", formatUsageBytes(metrics.accountAllocatedBytes));
      addHostingMetric(card, "Espace Dropbox restant", formatUsageBytes(metrics.accountRemainingBytes));
      addHostingMetric(card, "Fichiers Zeno mesurés", formatUsageNumber(metrics.measuredFiles || 0, 0) + " / " + formatUsageNumber(metrics.linkedVideos || 0, 0));
      addHostingMetric(card, "Espace occupé par les fichiers Zeno mesurés", formatUsageBytes(metrics.zenoFilesSizeBytes));
      addHostingMetric(card, "Fichiers dont la taille est inconnue", formatUsageNumber(metrics.unknownFiles, 0));
    } else if (snapshot.provider === "onedrive") {
      const linked = Number(metrics.linkedVideos || 0);
      const measured = Number(metrics.measuredFiles || 0);
      const unknown = Number(metrics.unknownFiles || 0);
      const measuredSizeLabel = linked === 0
        ? "Aucun fichier Zeno"
        : measured === 0
          ? "Taille inconnue — OneDrive ne l'expose pas sur le lien public"
          : formatUsageBytes(metrics.zenoFilesSizeBytes) + " (fichiers mesurés)";
      addHostingMetric(card, "Fichiers Zeno mesurés", formatUsageNumber(measured, 0) + " / " + formatUsageNumber(linked, 0));
      addHostingMetric(card, "Espace occupé par les fichiers Zeno mesurés", measuredSizeLabel);
      addHostingMetric(card, "Fichiers dont la taille est inconnue", formatUsageNumber(unknown, 0));
      if (metrics.trendAvailable && metrics.measuredFilesSizeDeltaBytes !== null) {
        const delta = Number(metrics.measuredFilesSizeDeltaBytes);
        const sign = delta > 0 ? "+" : delta < 0 ? "−" : "";
        const previousDate = metrics.previousMeasuredAt ? new Date(metrics.previousMeasuredAt).toLocaleString("fr-FR") : "";
        addHostingMetric(card, "Évolution depuis le relevé précédent", sign + formatUsageBytes(Math.abs(delta)) + (previousDate ? " (relevé du " + previousDate + ")" : ""));
      } else {
        addHostingMetric(card, "Évolution du stockage Zeno", measured > 0 ? "Première mesure exploitable — évolution disponible au prochain relevé" : "En attente d'une première taille vérifiable");
      }
      addHostingMetric(card, "Quota global du compte", "Non disponible sans autorisation Microsoft");
    } else if (snapshot.provider === "vioo") {
      addHostingMetric(card, "Quota et stockage fournisseur", "Non accessibles automatiquement pour le moment");
    } else if (snapshot.provider === "bunny") {
      addHostingMetric(card, "Bibliothèque", metrics.libraryName || "Zeno Video");
      addHostingMetric(card, "Identifiant bibliothèque", metrics.libraryId || "811150");
      addHostingMetric(card, "Vidéos dans Bunny", formatUsageNumber(metrics.videoCount, 0));
      addHostingMetric(card, "Stockage de la bibliothèque", formatUsageBytes(metrics.storageUsageBytes));
      addHostingMetric(card, "Trafic du mois", formatUsageBytes(metrics.trafficUsageBytes));
      addHostingMetric(card, "Connexion API", metrics.apiAvailable ? "Connectée" : "Non configurée ou indisponible");
    }

    if (metrics.note) addHostingMetric(card, "Note", metrics.note);
    if (snapshot.error) addHostingMetric(card, "Détail", snapshot.error);
    hostingUsageCards.appendChild(card);
  }
}

async function loadHostingUsage(refresh = false) {
  if (!hostingUsageCards) return;
  if (refreshHostingUsageButton) refreshHostingUsageButton.disabled = true;
  showMessage(hostingUsageUpdated, refresh ? "Actualisation des hébergeurs en cours…" : "Récupération de la dernière mesure…");

  try {
    let { data, error } = await db.functions.invoke("hosting-usage", {
      body: { action: refresh ? "refresh" : "latest" }
    });
    if (error) throw new Error(error.message || "Impossible de récupérer les statistiques des hébergeurs.");
    let snapshots = Array.isArray(data?.snapshots) ? data.snapshots : [];

    if (!refresh && (snapshots.length === 0 || !snapshots.some(item => item.provider === "bunny"))) {
      ({ data, error } = await db.functions.invoke("hosting-usage", { body: { action: "refresh" } }));
      if (error) throw new Error(error.message || "Impossible de lancer la première mesure.");
      snapshots = Array.isArray(data?.snapshots) ? data.snapshots : [];
    }

    renderHostingUsage(snapshots);
    await loadR2Usage();
    const timestamps = snapshots.map(item => item.collected_at).filter(Boolean).sort();
    const latest = timestamps.length ? new Date(timestamps[timestamps.length - 1]) : null;
    showMessage(hostingUsageUpdated, latest
      ? "Dernière mesure : " + latest.toLocaleString("fr-FR") + (refresh ? " · actualisation terminée." : "")
      : "Aucune mesure disponible pour le moment.");
  } catch (error) {
    showMessage(hostingUsageUpdated, "Erreur de suivi : " + (error.message || "connexion impossible."));
  } finally {
    if (refreshHostingUsageButton) refreshHostingUsageButton.disabled = false;
  }
}

refreshHostingUsageButton?.addEventListener("click", () => loadHostingUsage(true));

connectDropboxButton?.addEventListener("click", async () => {
  connectDropboxButton.disabled = true;
  showMessage(hostingUsageUpdated, "Préparation de la connexion Dropbox…");
  try {
    const { data, error } = await db.functions.invoke("dropbox-oauth", { body: {} });
    if (error) throw error;
    if (!data?.authorization_url) throw new Error(data?.error || "Lien d’autorisation Dropbox indisponible.");
    window.location.assign(data.authorization_url);
  } catch (error) {
    showMessage(hostingUsageUpdated, "Connexion Dropbox impossible : " + (error.message || "erreur inconnue."));
    connectDropboxButton.disabled = false;
  }
});


async function resetVideoStatistics(videoId, videoTitle) {
  const confirmed = confirm(
    "Réinitialiser les statistiques de « " + videoTitle + " » ?\n\nSes lectures et téléchargements passeront à zéro. Cette action ne peut pas être annulée."
  );
  if (!confirmed) return;

  const message = document.getElementById("stats-reset-message");
  const { error } = await db.from("videos")
    .update({ views: 0, downloads: 0 })
    .eq("id", videoId);

  if (error) {
    showMessage(message, "Erreur : " + error.message);
    return;
  }

  showMessage(message, "✓ Compteurs de « " + videoTitle + " » remis à zéro.");
  await loadAdminVideos();
}

async function resetAllVideoStatistics() {
  const confirmed = confirm(
    "Réinitialiser les statistiques de TOUTES les vidéos ?\n\nTous les compteurs de lectures et de téléchargements passeront à zéro. Cette action ne peut pas être annulée."
  );
  if (!confirmed) return;

  const button = document.getElementById("reset-all-stats");
  const message = document.getElementById("stats-reset-message");
  button.disabled = true;
  showMessage(message, "Réinitialisation des statistiques en cours…");

  try {
    const { error } = await db.from("videos")
      .update({ views: 0, downloads: 0 })
      .not("id", "is", null);

    if (error) throw error;

    showMessage(message, "✓ Les statistiques globales et celles de chaque vidéo ont été remises à zéro.");
    await loadAdminVideos();
  } catch (error) {
    showMessage(message, "Erreur : " + (error.message || "réinitialisation impossible."));
  } finally {
    button.disabled = false;
  }
}

document.getElementById("reset-all-stats").addEventListener("click", resetAllVideoStatistics);

function normalizeViooEmbedUrl(value) {
  const raw = String(value || "").trim();
  if (/^[A-Za-z0-9_-]+$/.test(raw)) {
    return "https://vioo.cc/embed/" + raw;
  }

  const iframeSource = raw.match(/src\s*=\s*["']([^"']+)["']/i);
  const candidate = iframeSource ? iframeSource[1] : raw;
  let url;

  try {
    url = new URL(candidate);
  } catch {
    throw new Error("Indique un identifiant Vioo ou une URL de lecteur Vioo valide.");
  }

  if (url.protocol !== "https:" || !["vioo.cc", "www.vioo.cc"].includes(url.hostname)) {
    throw new Error("Le lecteur doit provenir de https://vioo.cc.");
  }

  const match = url.pathname.match(/^\/embed\/([A-Za-z0-9_-]+)\/?$/);
  if (!match) {
    throw new Error("Utilise le lien du lecteur Vioo au format https://vioo.cc/embed/IDENTIFIANT.");
  }

  return "https://vioo.cc/embed/" + match[1];
}

function normalizeDropboxUrl(value) {
  const raw = String(value || "").trim();
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Colle un lien de partage Dropbox valide.");
  }

  if (url.protocol !== "https:" || !["dropbox.com", "www.dropbox.com"].includes(url.hostname)) {
    throw new Error("Le lien doit provenir de https://www.dropbox.com.");
  }
  if (!/^\/(scl\/fi|s)\//.test(url.pathname)) {
    throw new Error("Utilise un lien de partage Dropbox vers un fichier, pas un dossier.");
  }

  url.searchParams.delete("dl");
  url.searchParams.set("raw", "1");
  return url.toString();
}

function normalizeOneDriveEmbedUrl(value) {
  const raw = String(value || "").trim();
  const iframeSource = raw.match(/src\s*=\s*["\']([^"\']+)["\']/i);
  const candidate = iframeSource ? iframeSource[1] : raw;
  let url;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error("Colle un lien de lecteur OneDrive valide.");
  }
  const allowedHost = url.hostname === "1drv.ms" || url.hostname === "onedrive.live.com" || url.hostname === "www.onedrive.com";
  if (url.protocol !== "https:" || !allowedHost || !url.pathname.startsWith("/")) {
    throw new Error("Le lien doit provenir de OneDrive (https://1drv.ms ou onedrive.live.com).");
  }
  return url.toString();
}

function normalizeOneDriveDownloadUrl(value) {
  const raw = String(value || "").trim();
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Colle le lien de partage OneDrive classique destiné au téléchargement.");
  }
  const allowedHost = ["1drv.ms", "onedrive.live.com", "www.onedrive.com"].includes(url.hostname);
  const classicEmbed = ["onedrive.live.com", "www.onedrive.com"].includes(url.hostname) &&
    (url.pathname.toLowerCase().includes("/embed") || url.searchParams.has("embed"));
  if (url.protocol !== "https:" || !allowedHost || classicEmbed) {
    throw new Error("Le lien de téléchargement doit être un lien de partage OneDrive classique, pas le lien embed du lecteur.");
  }
  return url.toString();
}


function showDeepStorageStatus() {
  if (!deepStorageStatusElement) return;
  deepStorageStatusElement.textContent = deepStorageStatus.message;
  deepStorageStatusElement.className = "admin-message " +
    (deepStorageStatus.available ? "success" : deepStorageStatus.checked ? "error" : "status-pending");
}

async function invokeDeepStorage(payload) {
  const { data, error } = await db.functions.invoke("deepstorage-upload", { body: payload });
  if (error) {
    let details = error.message || "La fonction DeepStorage a échoué.";
    try {
      if (error.context && typeof error.context.json === "function") {
        const response = await error.context.json();
        details = response.error || response.message || details;
        if (response.code === "premium_required" || response.code === "invalid_api_key") {
          deepStorageStatus = { checked: true, available: false, message: details };
          showDeepStorageStatus();
        }
      }
    } catch {}
    throw new Error(details);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

async function checkDeepStorageAvailability(force = false) {
  if (!force && deepStorageStatus.checked) return deepStorageStatus.available;
  deepStorageStatus = { checked: false, available: false, message: "Vérification de l'accès API DeepStorage…" };
  showDeepStorageStatus();
  try {
    const data = await invokeDeepStorage({ action: "status" });
    if (!data?.available) {
      deepStorageStatus = {
        checked: true,
        available: false,
        message: data?.message || "DeepStorage API indisponible. Choisis un autre hébergeur."
      };
    } else {
      deepStorageStatus = {
        checked: true,
        available: true,
        message: "✓ DeepStorage API disponible (" + (data.plan || "offre payante") + "). Tu peux envoyer une vidéo."
      };
    }
  } catch (error) {
    deepStorageStatus = {
      checked: true,
      available: false,
      message: (error.message || "Vérification impossible.") + " Choisis un autre hébergeur si l'accès API n'est pas actif."
    };
  }
  showDeepStorageStatus();
  renderDeepStorageBulkQueue();
  if (providerSelect.value === "deepstorage") {
    deepStorageFileInput.disabled = !deepStorageStatus.available;
    deepStorageRefreshButton.disabled = !deepStorageStatus.available;
    deepStorageUpButton.disabled = !deepStorageStatus.available || deepStorageCurrentPath === "/";
    saveButton.disabled = !deepStorageStatus.available && !editingId;
  }
  return deepStorageStatus.available;
}


function deepStorageParentPath(path) {
  const parts = String(path || "/").split("/").filter(Boolean);
  parts.pop();
  return parts.length ? "/" + parts.join("/") + "/" : "/";
}
function isSupportedDeepStorageVideo(fileName) {
  return /\.(mp4|m4v|mov|webm|mkv)$/i.test(String(fileName || ""));
}
function formatDeepStorageSize(bytes) {
  const size = Number(bytes || 0);
  if (!Number.isFinite(size) || size < 0) return "Taille inconnue";
  if (size < 1024 * 1024) return Math.round(size / 1024) + " Ko";
  if (size < 1024 * 1024 * 1024) return (size / (1024 * 1024)).toFixed(1) + " Mo";
  return (size / (1024 * 1024 * 1024)).toFixed(2) + " Go";
}

function renderDeepStorageBulkQueue() {
  if (!deepStorageBulkQueueElement) return;
  deepStorageBulkQueueElement.replaceChildren();
  const files = Array.from(selectedDeepStorageFiles.values());
  if (deepStorageBulkCountElement) deepStorageBulkCountElement.textContent = files.length + " vidéo(s) sélectionnée(s)";
  if (deepStorageBulkPublishButton) deepStorageBulkPublishButton.disabled = !files.length || deepStorageBulkPublishing || !deepStorageStatus.available;
  if (deepStorageBulkClearButton) deepStorageBulkClearButton.disabled = !files.length || deepStorageBulkPublishing;
  if (!files.length) {
    const empty = document.createElement("p");
    empty.className = "cover-help";
    empty.textContent = "Aucune vidéo sélectionnée pour le moment.";
    deepStorageBulkQueueElement.append(empty);
    return;
  }
  for (const file of files) {
    const row = document.createElement("article");
    row.className = "deepstorage-bulk-row";
    row.dataset.deepstorageFileId = String(file.id);
    const meta = document.createElement("div");
    meta.className = "deepstorage-bulk-meta";
    const originalName = document.createElement("strong");
    originalName.textContent = file.name;
    const details = document.createElement("span");
    details.textContent = formatDeepStorageSize(file.size) + " · " + file.path;
    meta.append(originalName, details);
    const fields = document.createElement("div");
    fields.className = "deepstorage-bulk-fields";
    const titleLabel = document.createElement("label");
    titleLabel.textContent = "Nom de la vidéo";
    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.maxLength = 200;
    titleInput.required = true;
    titleInput.value = file.title || file.name.replace(/\.[^.]+$/, "");
    titleInput.addEventListener("input", () => { file.title = titleInput.value; file.error = ""; });
    titleLabel.append(titleInput);
    const categoryLabel = document.createElement("label");
    categoryLabel.textContent = "Dossier Zeno";
    const categoryInput = categorySelect.cloneNode(true);
    categoryInput.removeAttribute("id");
    categoryInput.removeAttribute("name");
    categoryInput.value = file.categoryId || "";
    categoryInput.addEventListener("change", () => { file.categoryId = categoryInput.value || null; });
    categoryLabel.append(categoryInput);
    fields.append(titleLabel, categoryLabel);

    const coverControls = document.createElement("div");
    coverControls.className = "deepstorage-bulk-cover-controls";
    const providerLabel = document.createElement("label");
    providerLabel.textContent = "Hébergeur de la couverture";
    const providerInput = document.createElement("select");
    providerInput.className = "deepstorage-bulk-cover-provider";
    for (const [value,label] of [["imagekit","ImageKit"],["cloudinary","Cloudinary"]]) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      providerInput.append(option);
    }
    providerInput.value = file.coverProvider || "imagekit";
    providerInput.disabled = deepStorageBulkPublishing;
    providerInput.addEventListener("change", () => {
      file.coverProvider = providerInput.value;
      file.uploadedCover = null;
      file.error = "";
    });
    providerLabel.append(providerInput);
    const coverLabel = document.createElement("label");
    coverLabel.textContent = file.coverFile ? "Remplacer la couverture" : "Choisir la couverture de cette vidéo";
    const coverInput = document.createElement("input");
    coverInput.type = "file";
    coverInput.accept = "image/jpeg,image/png,image/webp";
    coverInput.className = "deepstorage-bulk-cover-file";
    coverInput.disabled = deepStorageBulkPublishing;
    coverLabel.append(coverInput);
    coverControls.append(providerLabel, coverLabel);
    if (file.coverPreviewUrl) {
      const preview = document.createElement("div");
      preview.className = "deepstorage-bulk-cover-preview";
      const image = document.createElement("img");
      image.src = file.coverPreviewUrl;
      image.alt = "Aperçu de la couverture de " + file.title;
      const caption = document.createElement("span");
      caption.textContent = "Couverture propre à cette vidéo · recadrée";
      preview.append(image, caption);
      coverControls.append(preview);
    } else {
      const hint = document.createElement("p");
      hint.className = "cover-help";
      hint.textContent = "Une image différente est requise pour chaque vidéo. PNG, JPG ou WebP.";
      coverControls.append(hint);
    }
    fields.append(coverControls);
    row.append(meta, fields);
    if (file.error) {
      const error = document.createElement("p");
      error.className = "admin-message error";
      error.textContent = file.error;
      row.append(error);
    }
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "alt";
    removeButton.textContent = "Retirer";
    removeButton.disabled = deepStorageBulkPublishing;
    removeButton.addEventListener("click", () => {
      if(file.coverPreviewUrl)URL.revokeObjectURL(file.coverPreviewUrl);
      selectedDeepStorageFiles.delete(String(file.id));
      for (const checkbox of deepStorageFilesList.querySelectorAll("[data-deepstorage-file-id]")) {
        if (checkbox.dataset.deepstorageFileId === String(file.id)) checkbox.checked = false;
      }
      renderDeepStorageBulkQueue();
    });
    row.append(removeButton);
    deepStorageBulkQueueElement.append(row);
  }
}

async function publishSelectedDeepStorageFiles() {
  const queuedFiles = Array.from(selectedDeepStorageFiles.values());
  if (!queuedFiles.length || deepStorageBulkPublishing) return;
  if (queuedFiles.some((file) => !String(file.title || "").trim())) {
    showMessage(deepStorageBulkStatusElement, "Indique un nom pour chaque vidéo avant de publier.");
    return;
  }
  if (queuedFiles.some((file) => !file.coverFile)) {
    showMessage(deepStorageBulkStatusElement, "Choisis et recadre une couverture pour chaque vidéo avant de publier.");
    return;
  }
  if (!deepStorageStatus.available) {
    showMessage(deepStorageBulkStatusElement, "L'accès à DeepStorage n'est pas disponible.");
    return;
  }
  deepStorageBulkPublishing = true;
  renderDeepStorageBulkQueue();
  let insertedCount = 0;
  let skippedCount = 0;
  try {
    showMessage(deepStorageBulkStatusElement, "Préparation des vidéos dans DeepStorage… Les fichiers restent dans leurs dossiers d'origine.");
    const publication = await invokeDeepStorage({
      action: "publish-batch",
      files: queuedFiles.map((file) => ({ file_id: file.id, path: file.path, link: file.link }))
    });
    const results = Array.isArray(publication.results) ? publication.results : [];
    const resultsById = new Map(results.map((item) => [String(item.file_id), item]));
    const successfulFiles = [];
    for (const file of queuedFiles) {
      const result = resultsById.get(String(file.id));
      if (result?.published && result.link) {
        file.error = "";
        successfulFiles.push({ file, link: result.link });
      } else {
        file.error = result?.error || "La publication de cette vidéo n'a pas été confirmée.";
      }
    }
    if (!successfulFiles.length) {
      renderDeepStorageBulkQueue();
      showMessage(deepStorageBulkStatusElement, queuedFiles.find((file) => file.error)?.error || "Aucune vidéo n'a pu être publiée.");
      return;
    }
    const links = Array.from(new Set(successfulFiles.map((item) => item.link)));
    const existingQuery = await db.from("videos").select("playback_url").in("playback_url", links);
    if (existingQuery.error) throw new Error("Impossible de vérifier les vidéos déjà présentes dans la bibliothèque : " + existingQuery.error.message);
    const existingLinks = new Set((existingQuery.data || []).map((item) => item.playback_url));
    const seenLinks = new Set();
    const newItems = [];
    const skippedItems = [];
    for (const item of successfulFiles) {
      if (existingLinks.has(item.link) || seenLinks.has(item.link)) {
        skippedItems.push(item.file);
        skippedCount++;
      } else {
        seenLinks.add(item.link);
        newItems.push(item);
      }
    }

    const readyItems = [];
    for (const item of newItems) {
      const file = item.file;
      try {
        showMessage(deepStorageBulkStatusElement, "Envoi de la couverture de « " + file.title + " » vers " + (file.coverProvider === "cloudinary" ? "Cloudinary" : "ImageKit") + "…");
        const selectedProvider = file.coverProvider || "imagekit";
        if (!file.uploadedCover || file.uploadedCover.provider !== selectedProvider) {
          const uploaded = selectedProvider === "cloudinary"
            ? await uploadToCloudinary(file.coverFile, "image", deepStorageBulkStatusElement)
            : await uploadToImageKit(file.coverFile, deepStorageBulkStatusElement);
          const thumbnailUrl = uploaded.url || uploaded.secure_url;
          if (!thumbnailUrl) throw new Error("L'hébergeur n'a pas renvoyé l'URL de la couverture.");
          file.uploadedCover = {
            url: thumbnailUrl,
            provider: selectedProvider,
            cloudinaryPublicId: uploaded.public_id || null,
            imageKitFileId: uploaded.fileId || null
          };
        }
        item.cover = file.uploadedCover;
        file.error = "";
        readyItems.push(item);
      } catch (coverError) {
        file.error = "Couverture non envoyée : " + (coverError.message || String(coverError)) + " · Cette vidéo reste dans la sélection.";
      }
    }

    const categoryCounts = new Map();
    for (const item of readyItems) {
      const key = item.file.categoryId || "__root__";
      categoryCounts.set(key, (categoryCounts.get(key) || 0) + 1);
    }
    const categoryPositions = new Map();
    const categoryBases = new Map();
    const rows = readyItems.map((item) => {
      const file = item.file;
      const categoryId = file.categoryId || null;
      const key = categoryId || "__root__";
      if (!categoryBases.has(key)) categoryBases.set(key, getNextVideoSortOrder(categoryId));
      const position = categoryPositions.get(key) || 0;
      categoryPositions.set(key, position + 1);
      const sortOrder = categoryBases.get(key) - (categoryCounts.get(key) - 1 - position) * 10;
      return {
        title: String(file.title).trim(),
        description: "",
        provider: "deepstorage",
        announcement_id: null,
        category_id: categoryId,
        cloudinary_public_id: null,
        playback_url: item.link,
        download_url: item.link,
        thumbnail_url: item.cover.url,
        thumbnail_provider: item.cover.provider,
        thumbnail_cloudinary_public_id: item.cover.cloudinaryPublicId,
        thumbnail_imagekit_file_id: item.cover.imageKitFileId,
        format: String(file.name).split(".").pop()?.toLowerCase() || null,
        subtitle_vtt: null,
        subtitle_language: "fr",
        subtitle_label: "Français",
        is_published: true,
        sort_order: sortOrder
      };
    });
    if (rows.length) {
      const insertion = await db.from("videos").insert(rows);
      if (insertion.error) {
        const verify = await db.from("videos").select("playback_url").in("playback_url", rows.map((row) => row.playback_url));
        const savedLinks = new Set((verify.data || []).map((item) => item.playback_url));
        if (verify.error || rows.some((row) => !savedLinks.has(row.playback_url))) {
          throw new Error("Supabase n'a pas confirmé l'enregistrement groupé : " + insertion.error.message);
        }
      }
      insertedCount = rows.length;
    }
    const completedFiles = [...readyItems.map((item) => item.file), ...skippedItems];
    for (const file of completedFiles) {
      if(file.coverPreviewUrl)URL.revokeObjectURL(file.coverPreviewUrl);
      selectedDeepStorageFiles.delete(String(file.id));
    }
    const completedIds = new Set(completedFiles.map((file) => String(file.id)));
    for (const checkbox of deepStorageFilesList.querySelectorAll("[data-deepstorage-file-id]")) {
      if (completedIds.has(checkbox.dataset.deepstorageFileId)) checkbox.checked = false;
    }
    renderDeepStorageBulkQueue();
    await loadAdminVideos();
    const failedCount = queuedFiles.length - completedFiles.length;
    let message = "✓ " + insertedCount + " vidéo(s) ajoutée(s) à la bibliothèque avec leur couverture.";
    if (skippedCount) message += " " + skippedCount + " déjà présente(s), ignorée(s).";
    if (failedCount) message += " " + failedCount + " en échec : elles restent dans la sélection pour réessayer.";
    showMessage(deepStorageBulkStatusElement, message);
  } catch (error) {
    showMessage(deepStorageBulkStatusElement, "Erreur pendant l'import groupé : " + error.message);
  } finally {
    deepStorageBulkPublishing = false;
    renderDeepStorageBulkQueue();
  }
}

deepStorageBulkPublishButton?.addEventListener("click", publishSelectedDeepStorageFiles);
deepStorageBulkClearButton?.addEventListener("click", () => {
  if(deepStorageBulkPublishing)return;
  for(const file of selectedDeepStorageFiles.values())if(file.coverPreviewUrl)URL.revokeObjectURL(file.coverPreviewUrl);
  const removedIds=new Set(Array.from(selectedDeepStorageFiles.keys()).map(String));
  selectedDeepStorageFiles.clear();
  for(const checkbox of deepStorageFilesList.querySelectorAll("[data-deepstorage-file-id]"))if(removedIds.has(checkbox.dataset.deepstorageFileId))checkbox.checked=false;
  renderDeepStorageBulkQueue();
  showMessage(deepStorageBulkStatusElement,"Sélection groupée vidée.");
});

async function loadDeepStorageFiles(path = deepStorageCurrentPath, offset = 0, append = false) {
  if (!deepStorageStatus.available) {
    showMessage(deepStorageBrowserStatus, "L'accès à DeepStorage n'est pas disponible.");
    return;
  }
  deepStorageCurrentPath = path;
  deepStorageCurrentPathElement.textContent = path;
  deepStorageUpButton.disabled = path === "/";
  deepStorageRefreshButton.disabled = true;
  showMessage(deepStorageBrowserStatus, "Lecture des fichiers DeepStorage…");
  try {
    const result = await invokeDeepStorage({ action: "list", path, offset });
    if (!append) deepStorageFilesList.replaceChildren();
    const folders = Array.isArray(result.folders) ? result.folders : [];
    if (!append) {
      for (const folderEntry of folders) {
        const folderName = typeof folderEntry === "string" ? folderEntry : (folderEntry.name || folderEntry.path || "");
        if (!folderName) continue;
        const folderButton = document.createElement("button");
        folderButton.type = "button";
        folderButton.className = "alt deepstorage-folder";
        folderButton.textContent = "📁 " + folderName;
        folderButton.addEventListener("click", () => {
          selectedDeepStorageFile = null;
          deepStorageFileInput.value = "";
          deepStorageSelectedLabel.textContent = "";
          const nextPath = folderName.startsWith("/") ? folderName : path + folderName.replace(/^\/+|\/+$/g, "") + "/";
          loadDeepStorageFiles(nextPath, 0, false);
        });
        deepStorageFilesList.append(folderButton);
      }
    }
    const files = Array.isArray(result.files) ? result.files : [];
    for (const file of files) {
      const fileName = file.name || file.filename || "Fichier sans nom";
      const fileUrl = file.link || file.url || file.download_url || file.public_url || null;
      const card = document.createElement("article");
      card.className = "deepstorage-file-card";
      const name = document.createElement("strong");
      name.textContent = fileName;
      const details = document.createElement("span");
      details.textContent = formatDeepStorageSize(file.size);
      card.append(name, details);
      const bulkLabel = document.createElement("label");
      bulkLabel.className = "deepstorage-bulk-toggle";
      const bulkCheckbox = document.createElement("input");
      bulkCheckbox.type = "checkbox";
      bulkCheckbox.dataset.deepstorageFileId = String(file.id || file.file_id || "");
      bulkCheckbox.checked = selectedDeepStorageFiles.has(String(file.id || file.file_id || ""));
      bulkCheckbox.disabled = !isSupportedDeepStorageVideo(fileName) || !fileUrl || !(file.id || file.file_id);
      bulkCheckbox.addEventListener("change", () => {
        const fileId = String(file.id || file.file_id || "");
        if (bulkCheckbox.checked) {
          let directUrl;
          try {
            directUrl = new URL(fileUrl);
            if (directUrl.protocol !== "https:" || directUrl.hostname !== "share.deepstorage.dev") throw new Error();
          } catch {
            bulkCheckbox.checked = false;
            showMessage(deepStorageBulkStatusElement, "Le lien de cette vidéo n'est pas un lien DeepStorage valide.");
            return;
          }
          selectedDeepStorageFiles.set(fileId, {
            id: fileId, name: fileName, size: file.size, link: directUrl.toString(), path,
            title: fileName.replace(/\.[^.]+$/, ""), categoryId: null, coverProvider: "imagekit", coverFile: null, coverPreviewUrl: null, error: ""
          });
        } else {
          selectedDeepStorageFiles.delete(fileId);
        }
        renderDeepStorageBulkQueue();
      });
      bulkLabel.append(bulkCheckbox, document.createTextNode(" Ajouter à la sélection"));

      const selectButton = document.createElement("button");
      selectButton.type = "button";
      selectButton.textContent = isSupportedDeepStorageVideo(fileName) ? "Sélectionner cette vidéo" : "Format non pris en charge";
      selectButton.disabled = !isSupportedDeepStorageVideo(fileName) || !fileUrl;
      selectButton.addEventListener("click", () => {
        let directUrl;
        try {
          directUrl = new URL(fileUrl);
          if (directUrl.protocol !== "https:") throw new Error();
        } catch {
          showMessage(deepStorageBrowserStatus, "Le lien de lecture fourni par DeepStorage n'est pas une URL HTTPS valide.");
          return;
        }
        selectedDeepStorageFile = { id: file.id || file.file_id || null, name: fileName, size: file.size, link: directUrl.toString(), path };
        deepStorageFileInput.value = "";
        const titleInput = document.getElementById("video-name");
        if (!titleInput.value.trim()) titleInput.value = fileName.replace(/\.[^.]+$/, "");
        deepStorageSelectedLabel.textContent = "✓ Vidéo sélectionnée : " + fileName + " · " + formatDeepStorageSize(file.size) + " · aucun nouvel envoi du fichier.";
        showMessage(videoMessage, "Vidéo sélectionnée depuis DeepStorage. Ajoute une description ou une couverture si tu le souhaites, puis enregistre.");
      });
      card.append(bulkLabel, selectButton);
      deepStorageFilesList.append(card);
    }
    renderDeepStorageBulkQueue();
    if (!append && !files.length && !folders.length) {
      showMessage(deepStorageBrowserStatus, "Aucun fichier dans ce dossier.");
    } else {
      showMessage(deepStorageBrowserStatus, files.length + " fichier(s) affiché(s) sur cette page.");
    }
    if (result.has_more) {
      const moreButton = document.createElement("button");
      moreButton.type = "button";
      moreButton.className = "alt";
      moreButton.textContent = "Charger la suite";
      moreButton.addEventListener("click", () => {
        moreButton.remove();
        loadDeepStorageFiles(path, Number(result.next_offset || offset + files.length), true);
      });
      deepStorageFilesList.append(moreButton);
    }
  } catch (error) {
    showMessage(deepStorageBrowserStatus, "Impossible de lire le stockage : " + error.message);
  } finally {
    deepStorageRefreshButton.disabled = !deepStorageStatus.available;
    deepStorageUpButton.disabled = !deepStorageStatus.available || deepStorageCurrentPath === "/";
  }
}
deepStorageRefreshButton.addEventListener("click", () => loadDeepStorageFiles(deepStorageCurrentPath, 0, false));
deepStorageUpButton.addEventListener("click", () => loadDeepStorageFiles(deepStorageParentPath(deepStorageCurrentPath), 0, false));
deepStorageBulkPublishButton.addEventListener("click", publishSelectedDeepStorageFiles);
deepStorageBulkClearButton.addEventListener("click", () => {
  if (deepStorageBulkPublishing) return;
  selectedDeepStorageFiles.clear();
  for (const checkbox of deepStorageFilesList.querySelectorAll("[data-deepstorage-file-id]")) checkbox.checked = false;
  renderDeepStorageBulkQueue();
  showMessage(deepStorageBulkStatusElement, "Sélection vidée.");
});
deepStorageFileInput.addEventListener("change", () => {
  if (deepStorageFileInput.files.length) {
    selectedDeepStorageFile = null;
    deepStorageSelectedLabel.textContent = "";
  }
});


async function sendDeepStorageBinary(action, params, blob) {
  const { data: sessionData, error: sessionError } = await db.auth.getSession();
  const session = sessionData?.session;
  if (sessionError || !session?.access_token) {
    throw new Error("Ta session administrateur a expiré. Reconnecte-toi avant de relancer l'envoi.");
  }
  const query = new URLSearchParams({ action, ...params });
  const response = await fetch(SUPABASE_URL + "/functions/v1/deepstorage-upload?" + query.toString(), {
    method: "POST",
    headers: {
      Authorization: "Bearer " + session.access_token,
      apikey: SUPABASE_KEY,
      "Content-Type": blob.type || "application/octet-stream"
    },
    body: blob
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (data.code === "premium_required" || data.code === "invalid_api_key") {
      deepStorageStatus = { checked: true, available: false, message: data.error || "Accès API DeepStorage indisponible." };
      showDeepStorageStatus();
      deepStorageFileInput.disabled = true;
    }
    const failure = new Error(data.error || "DeepStorage a refusé le transfert (HTTP " + response.status + ").");
    failure.code = data.code || "deepstorage_error";
    failure.nextOffset = data.next_offset;
    failure.retryAfter = data.retry_after;
    throw failure;
  }
  return data;
}

async function uploadToDeepStorage(file) {
  const started = await invokeDeepStorage({
    action: "start",
    filename: file.name,
    size: file.size,
    content_type: file.type || "application/octet-stream"
  });

  if (started.mode === "one_shot") {
    showMessage(videoMessage, "Envoi de la vidéo vers DeepStorage…");
    return await sendDeepStorageBinary("single", { filename: file.name }, file);
  }

  if (!started.session_id || !started.chunk_size) {
    throw new Error("DeepStorage n'a pas fourni les informations nécessaires pour le transfert reprenable.");
  }

  const sessionId = started.session_id;
  const chunkSize = Number(started.chunk_size);
  let offset = Number(started.next_offset || 0);
  let chunkNumber = 0;

  try {
    while (offset < file.size) {
      await waitForOnlineConnection();
      const end = Math.min(offset + chunkSize, file.size);
      const chunk = file.slice(offset, end);
      let sent = false;
      let lastError = null;

      for (let attempt = 1; attempt <= 5 && !sent; attempt++) {
        try {
          showMessage(videoMessage,
            "Envoi DeepStorage : " + Math.round((offset / file.size) * 100) +
            "% · morceau " + (chunkNumber + 1) + " · tentative " + attempt + "/5"
          );
          const result = await sendDeepStorageBinary("chunk", {
            session_id: sessionId,
            offset: String(offset)
          }, chunk);
          offset = Number(result.next_offset ?? end);
          sent = true;
          chunkNumber++;
        } catch (error) {
          lastError = error;
          if (error.code === "premium_required" || error.code === "invalid_api_key" ||
              error.code === "upload_scope_missing" || /indisponible|Pro|clé API|administrateur/i.test(error.message)) {
            throw error;
          }
          if (error.code === "bad_offset") {
            const resumed = await invokeDeepStorage({ action: "resume", session_id: sessionId });
            offset = Number(resumed.next_offset || 0);
            sent = true;
            break;
          }
          if (attempt === 5) break;
          const delay = (error.code === "busy" || error.code === "rate_limited") && Number(error.retryAfter) > 0
            ? Number(error.retryAfter) * 1000
            : Math.min(1000 * (2 ** (attempt - 1)), 8000);
          await wait(delay);
        }
      }

      if (!sent) throw new Error("Le morceau n'a pas pu être envoyé après plusieurs tentatives. " + (lastError?.message || ""));
    }

    showMessage(videoMessage, "Finalisation du fichier sur DeepStorage…");
    const finished = await invokeDeepStorage({ action: "finish", session_id: sessionId });
    if (!finished?.link) throw new Error("DeepStorage n'a pas renvoyé le lien de lecture final.");
    return finished;
  } catch (error) {
    try { await invokeDeepStorage({ action: "abort", session_id: sessionId }); } catch {}
    throw error;
  }
}

function updateProviderFields() {
  const isCloudinary = providerSelect.value === "cloudinary";
  const isDeepStorage = providerSelect.value === "deepstorage";
  const isVioo = providerSelect.value === "vioo";
  const isDropbox = providerSelect.value === "dropbox";
  const isOneDrive = providerSelect.value === "onedrive";
  const isMux = providerSelect.value === "mux";
  const isBunny = providerSelect.value === "bunny";
  const isR2 = providerSelect.value === "r2";
  cloudinaryFields.classList.toggle("admin-hidden", !isCloudinary);
  viooFields.classList.toggle("admin-hidden", !isVioo);
  dropboxFields.classList.toggle("admin-hidden", !isDropbox);
  oneDriveFields.classList.toggle("admin-hidden", !isOneDrive);
  deepStorageFields.classList.toggle("admin-hidden", !isDeepStorage);
  muxFields.classList.toggle("admin-hidden", !isMux);
  bunnyFields.classList.toggle("admin-hidden", !isBunny);
  r2Fields.classList.toggle("admin-hidden", !isR2);
  r2FileInput.disabled = !isR2;
  if (!isR2) r2FileInput.value = "";
  bunnyVideoIdInput.disabled = !isBunny;
  bunnyDownloadUrlInput.disabled = !isBunny;

  if (!isCloudinary) videoFileInput.value = "";
  if (!isDeepStorage) {
    deepStorageFileInput.value = "";
    selectedDeepStorageFile = null;
    deepStorageSelectedLabel.textContent = "";
  }
  if (!isMux) muxFileInput.value = "";
  videoFileInput.disabled = !isCloudinary || Boolean(editingId);
  deepStorageFileInput.disabled = !isDeepStorage || !deepStorageStatus.available;
  muxFileInput.disabled = !isMux || Boolean(editingId);
  coverFileInput.disabled = false;
  cloudinaryIdInput.disabled = !isCloudinary;
  refreshOneDriveHelper();
  if (isDeepStorage) {
    saveButton.disabled = !deepStorageStatus.available && !editingId;
    checkDeepStorageAvailability(true);
  } else {
    saveButton.disabled = false;
  }
}

providerSelect.addEventListener("change", updateProviderFields);

function isOneDriveEmbedUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    if (url.protocol !== "https:") return false;

    // Liens d'intégration OneDrive classiques.
    if (["onedrive.live.com", "www.onedrive.com"].includes(url.hostname)) {
      return url.pathname.toLowerCase().includes("/embed") || url.searchParams.has("embed");
    }

    // Microsoft Graph peut retourner un lien embed raccourci 1drv.ms/v/c/...
    // Pour le format observé, le lien embed n'a pas le paramètre ?e= des liens
    // de partage classiques copiés depuis OneDrive.
    if (url.hostname === "1drv.ms") {
      return /^\/v\/c\/[^/]+\/[^/]+\/?$/i.test(url.pathname) &&
        url.search === "" &&
        url.hash === "";
    }

    return false;
  } catch {
    return false;
  }
}

function refreshOneDriveHelper() {
  const value = oneDriveUrlInput.value.trim();
  const isEmbed = Boolean(value) && isOneDriveEmbedUrl(value);

  // Le panneau et son bouton restent visibles dès que le fournisseur OneDrive est sélectionné.
  oneDriveHelper.classList.remove("admin-hidden");
  oneDriveChatGPTButton.classList.toggle("admin-hidden", isEmbed);

  if (!value) {
    oneDriveHelperMessage.textContent = "Après avoir copié ton lien de partage OneDrive, colle-le dans la case ci-dessus puis clique sur le bouton pour le transmettre à ChatGPT.";
    oneDriveChatGPTButton.textContent = "Ouvrir ChatGPT pour convertir le lien";
  } else if (isEmbed) {
    oneDriveHelperMessage.textContent = "✓ Un lien d’intégration OneDrive semble détecté. Tu peux l’enregistrer directement.";
  } else {
    oneDriveHelperMessage.textContent = "⚠ Ce lien semble être un lien de partage classique. Convertis-le en véritable lien d’intégration avec ChatGPT avant d’enregistrer.";
    oneDriveChatGPTButton.textContent = "Copier le lien et ouvrir ChatGPT";
  }
}

oneDriveUrlInput.addEventListener("input", refreshOneDriveHelper);

oneDriveChatGPTButton.addEventListener("click", async () => {
  const sharedUrl = oneDriveUrlInput.value.trim();
  if (!sharedUrl) {
    oneDriveHelperMessage.textContent = "Colle d’abord le lien de partage que tu as copié sur OneDrive dans la case située juste au-dessus.";
    oneDriveUrlInput.focus();
    return;
  }

  const prompt = "Aide-moi à convertir ce lien de partage OneDrive en véritable URL d’intégration vidéo (iframe) compatible avec mon site Zeno Video. Vérifie le type de lien et, si tu peux accéder au fichier via les outils connectés, récupère le véritable lien embed. Ne modifie aucune autorisation de partage sans me demander confirmation. Voici le lien : " + sharedUrl;

  try {
    await navigator.clipboard.writeText(prompt);
    oneDriveHelperMessage.textContent = "✓ Demande copiée. Ouverture de ChatGPT… Colle simplement le texte dans la conversation.";
  } catch {
    oneDriveHelperMessage.textContent = "ChatGPT va s’ouvrir. Si la demande n’est pas copiée automatiquement, copie le lien OneDrive et colle-le dans la conversation.";
  }
  window.open("https://chatgpt.com/", "_blank", "noopener,noreferrer");
});

function clearCoverPreview() {
  if (recropCurrentCoverButton) recropCurrentCoverButton.disabled = true;
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
  coverPreviewImage.removeAttribute("src");
  coverPreview.classList.add("admin-hidden");
}

function updateCoverProviderHelp() {
  if (!coverUploadHelp || !coverProviderSelect) return;
  coverUploadHelp.textContent = coverProviderSelect.value === "imagekit"
    ? "La miniature sera envoyée sur ImageKit (offre gratuite : 25 Mo maximum par image). Cloudinary reste disponible dans le menu si besoin."
    : "La miniature sera envoyée sur Cloudinary, quel que soit l’hébergeur de la vidéo. Tu peux choisir ImageKit dans le menu pour utiliser son CDN à la place.";
}
coverProviderSelect?.addEventListener("change", updateCoverProviderHelp);
updateCoverProviderHelp();

function displayCoverPreview(source, caption) {
  if (recropCurrentCoverButton) recropCurrentCoverButton.disabled = !currentThumbnailUrl;
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
  coverPreviewImage.src = source;
  coverPreviewCaption.textContent = caption;
  coverPreview.classList.remove("admin-hidden");
}

coverFileInput.addEventListener("change", () => {
  const file = coverFileInput.files[0];
  if (!file) {
    if (currentThumbnailUrl) {
      displayCoverPreview(currentThumbnailUrl, "Couverture actuellement enregistrée");
    } else {
      clearCoverPreview();
    }
    return;
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    coverFileInput.value = "";
    showMessage(videoMessage, "Format d'image non accepté. Choisis un fichier PNG, JPG ou WebP.");
    return;
  }

  if (coverProviderSelect.value === "imagekit" && file.size > 25 * 1024 * 1024) {
    coverFileInput.value = "";
    showMessage(videoMessage, "ImageKit Free accepte les images jusqu’à 25 Mo. Choisis une image plus légère ou utilise Cloudinary.");
    return;
  }

  previewObjectUrl = URL.createObjectURL(file);
  coverPreviewImage.src = previewObjectUrl;
  coverPreviewCaption.textContent = "Nouvelle couverture sélectionnée : " + file.name;
  coverPreview.classList.remove("admin-hidden");
  showMessage(videoMessage, "");
});

removeCoverButton.addEventListener("click", () => {
  coverFileInput.value = "";
  croppedCoverFiles.delete(coverFileInput);
  currentThumbnailUrl = null;
  clearCoverPreview();
});


async function releaseVideoAnnouncementLink(announcementId, currentVideoId = null) {
  const { data: announcement, error: announcementError } = await db
    .from("video_announcements")
    .select("id,title,media_type")
    .eq("id", announcementId)
    .maybeSingle();
  if (announcementError) throw new Error("Impossible de vérifier l’annonce : " + announcementError.message);
  // Toute annonce (photo ou vidéo) ne peut être remplacée que par une seule fiche vidéo.
  const { data: linkedVideo, error: linkedError } = await db
    .from("videos")
    .select("id,title,is_published")
    .eq("announcement_id", announcementId)
    .maybeSingle();
  if (linkedError) throw new Error("Impossible de vérifier la vidéo déjà associée : " + linkedError.message);
  if (!linkedVideo || linkedVideo.id === currentVideoId) return;

  if (linkedVideo.is_published && !confirm(
    "L’annonce « " + announcement.title + " » est déjà associée à une vidéo publiée. La nouvelle vidéo va la remplacer et masquer l’ancienne. Continuer ?"
  )) throw new Error("Remplacement annulé.");

  const { error: detachError } = await db
    .from("videos")
    .update({ announcement_id: null, is_published: false })
    .eq("id", linkedVideo.id);
  if (detachError) throw new Error("Impossible de libérer l’annonce pour la nouvelle vidéo : " + detachError.message);
}

async function permanentlyDeleteAnnouncement(item) {
  if (!confirm(
    "SUPPRESSION DÉFINITIVE\n\nSupprimer l’annonce « " + item.title +
    " » de Supabase et supprimer ses fichiers chez l’hébergeur lorsque cela est possible ?\n\nToute vidéo associée restera dans la bibliothèque avec son état de publication et sa couverture. Une couverture encore utilisée ailleurs ne sera pas supprimée. Cette action est irréversible."
  )) return false;

  announcementMessage.textContent = "Suppression de l’annonce et nettoyage de ses médias en cours…";
  try {
    const { data, error } = await db.functions.invoke("delete-video-permanently", {
      body: { announcementId: item.id }
    });
    if (error) {
      let details = error.message || "La fonction de suppression a échoué.";
      try {
        if (error.context && typeof error.context.json === "function") {
          const payload = await error.context.json();
          details = payload.error || payload.message || details;
        }
      } catch {}
      throw new Error(details);
    }
    if (!data?.success) throw new Error(data?.error || "La suppression de l’annonce n’a pas été confirmée.");
    announcementMessage.textContent = data.message || "Annonce supprimée et vidéos associées conservées.";
    if (Array.isArray(data.details) && data.details.length) {
      announcementMessage.textContent += " Détails : " + data.details.join(" · ");
    }
    await loadAdminAnnouncements();
    return true;
  } catch (error) {
    announcementMessage.textContent = "Erreur : " + (error.message || String(error));
    return false;
  }
}

async function moveAdminAnnouncement(itemId, direction) {
  const index = announcementsCache.findIndex(item => item.id === itemId);
  const targetIndex = index + direction;
  if (index < 0 || targetIndex < 0 || targetIndex >= announcementsCache.length) return;
  const current = announcementsCache[index];
  const target = announcementsCache[targetIndex];
  const currentOrder = Number(current.sort_order);
  const targetOrder = Number(target.sort_order);
  announcementMessage.textContent = "Mise à jour de l’ordre des annonces…";
  const [currentResult, targetResult] = await Promise.all([
    db.from("video_announcements").update({ sort_order: targetOrder }).eq("id", current.id),
    db.from("video_announcements").update({ sort_order: currentOrder }).eq("id", target.id)
  ]);
  if (currentResult.error || targetResult.error) {
    await loadAdminAnnouncements();
    announcementMessage.textContent = "Impossible de modifier l’ordre : " + (currentResult.error || targetResult.error).message;
    return;
  }
  await loadAdminAnnouncements();
  announcementMessage.textContent = "Ordre des annonces mis à jour.";
}

async function moveAdminAnnouncementToPosition(itemId, requestedPosition) {
  const position = Number(requestedPosition);
  const currentIndex = announcementsCache.findIndex(item => item.id === itemId);
  if (currentIndex < 0) return;
  if (!Number.isInteger(position) || position < 1 || position > announcementsCache.length) {
    announcementMessage.textContent = "Indique une position comprise entre 1 et " + announcementsCache.length + ".";
    return;
  }
  if (position === currentIndex + 1) {
    announcementMessage.textContent = "Cette annonce est déjà à la position " + position + ".";
    return;
  }
  const reordered = [...announcementsCache];
  const [selected] = reordered.splice(currentIndex, 1);
  reordered.splice(position - 1, 0, selected);
  announcementMessage.textContent = "Déplacement de l’annonce vers la position " + position + "…";
  const results = await Promise.all(reordered.map((item, index) =>
    db.from("video_announcements").update({ sort_order: (index + 1) * 1000 }).eq("id", item.id)
  ));
  const failure = results.find(result => result.error);
  if (failure) {
    await loadAdminAnnouncements();
    announcementMessage.textContent = "Le classement n’a pas pu être entièrement enregistré : " + failure.error.message;
    return;
  }
  await loadAdminAnnouncements();
  announcementMessage.textContent = "Annonce déplacée directement à la position " + position + ".";
}

async function loadAdminAnnouncements() {
  const [{ data: announcements, error }, { data: linkedVideos, error: linkedError }] = await Promise.all([
    db.from("video_announcements").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    db.from("videos").select("id,title,announcement_id,is_published,provider,mux_status").not("announcement_id", "is", null)
  ]);
  if (error || linkedError) { announcementMessage.textContent = "Chargement des annonces impossible : " + (error || linkedError).message; return; }
  announcementsCache = announcements || [];
  announcementCount.textContent = announcementsCache.length + " annonce(s)";
  announcementList.replaceChildren(); announcementSelect.replaceChildren();
  const none = document.createElement("option"); none.value = ""; none.textContent = "Aucune annonce — vidéo indépendante"; announcementSelect.append(none);
  for (const [index, item] of announcementsCache.entries()) {
    const linked = (linkedVideos || []).find(video => video.announcement_id === item.id);
    const option = document.createElement("option"); option.value = item.id;
    option.textContent = item.title + (item.media_type === "video" ? " — annonce vidéo" : " — annonce photo") + (linked ? (item.media_type === "video" ? " — remplacer l’association actuelle" : " — déjà associée") : " — disponible"); option.disabled = Boolean(linked) && item.media_type !== "video" && editingVideo?.announcement_id !== item.id; announcementSelect.append(option);
    const card = document.createElement("article"); card.className = "admin-video";
    const title = document.createElement("h3"); title.textContent = item.title;
    const status = document.createElement("p");
    const linkedStatus = !linked ? "À venir" : linked.is_published ? "Vidéo publiée" : linked.provider === "mux" && linked.mux_status !== "ready" ? "Vidéo en préparation" : "Vidéo associée — en attente de publication";
    status.textContent = linked ? linkedStatus + " : " + linked.title : linkedStatus;
    const date = document.createElement("p"); date.textContent = item.scheduled_for ? "Sortie prévue : " + new Date(item.scheduled_for).toLocaleString("fr-FR") : "Date non définie";
    const actions = document.createElement("div"); actions.className = "admin-actions";
    const moveUp = document.createElement("button"); moveUp.className = "alt announcement-order-button"; moveUp.textContent = "↑"; moveUp.title = "Monter l’annonce"; moveUp.setAttribute("aria-label", "Monter l’annonce " + item.title); moveUp.disabled = index === 0;
    moveUp.addEventListener("click", () => moveAdminAnnouncement(item.id, -1));
    const moveDown = document.createElement("button"); moveDown.className = "alt announcement-order-button"; moveDown.textContent = "↓"; moveDown.title = "Descendre l’annonce"; moveDown.setAttribute("aria-label", "Descendre l’annonce " + item.title); moveDown.disabled = index === announcementsCache.length - 1;
    moveDown.addEventListener("click", () => moveAdminAnnouncement(item.id, 1));
    const positionControl = document.createElement("div");
    positionControl.className = "announcement-position-control";
    positionControl.style.cssText = "display:inline-flex;align-items:center;gap:5px;flex-wrap:nowrap";
    const positionLabel = document.createElement("span"); positionLabel.textContent = "Position";
    const positionInput = document.createElement("input");
    positionInput.type = "number"; positionInput.min = "1"; positionInput.max = String(announcementsCache.length);
    positionInput.step = "1"; positionInput.value = String(index + 1);
    positionInput.inputMode = "numeric"; positionInput.setAttribute("aria-label", "Position souhaitée pour " + item.title);
    positionInput.style.cssText = "width:68px;min-width:58px;padding:8px 5px";
    const positionButton = document.createElement("button"); positionButton.type = "button";
    positionButton.className = "alt"; positionButton.textContent = "Déplacer";
    positionButton.title = "Placer directement cette annonce à la position saisie";
    positionButton.addEventListener("click", async () => {
      positionButton.disabled = true;
      try { await moveAdminAnnouncementToPosition(item.id, positionInput.value); }
      finally { positionButton.disabled = false; }
    });
    positionInput.addEventListener("keydown", event => {
      if (event.key === "Enter") { event.preventDefault(); positionButton.click(); }
    });
    positionControl.append(positionLabel, positionInput, positionButton);
    const edit = document.createElement("button"); edit.textContent = "Modifier";
    edit.addEventListener("click", () => {
      editingAnnouncementId = item.id;
      currentAnnouncementCover = item.cover_url || null;
      if (announcementRecropButton) announcementRecropButton.disabled = !currentAnnouncementCover;
      document.getElementById("announcement-title").value = item.title || "";
      document.getElementById("announcement-description").value = item.description || "";
      document.getElementById("announcement-scheduled").value = item.scheduled_for ? new Date(item.scheduled_for).toISOString().slice(0, 16) : "";
      announcementCoverInput.value = "";
      if (currentAnnouncementCover) { announcementCoverPreview.src = currentAnnouncementCover; announcementCoverPreview.classList.remove("admin-hidden"); }
      else announcementCoverPreview.classList.add("admin-hidden");
      document.getElementById("announcement-save").textContent = "Enregistrer l'annonce";
      document.getElementById("announcement-cancel").classList.remove("admin-hidden");
      announcementForm.scrollIntoView({ behavior: "smooth" });
    });
    const visibility = document.createElement("button"); visibility.className = "alt"; visibility.textContent = item.is_visible ? "Masquer" : "Afficher";
    visibility.addEventListener("click", async () => { const { error: e } = await db.from("video_announcements").update({ is_visible: !item.is_visible }).eq("id", item.id); if (e) announcementMessage.textContent = e.message; await loadAdminAnnouncements(); });
    const remove = document.createElement("button"); remove.className = "danger"; remove.textContent = "Supprimer";
    remove.title = "Supprime l’annonce et ses médias non partagés ; les vidéos associées et leurs couvertures sont conservées.";
    remove.addEventListener("click", async () => {
      remove.disabled = true;
      await permanentlyDeleteAnnouncement(item);
      remove.disabled = false;
    });
    actions.append(moveUp, moveDown, positionControl, edit, visibility, remove); card.append(title, status, date, actions); announcementList.append(card);
  }
  if (!announcementsCache.length) announcementList.textContent = "Aucune annonce pour le moment.";
}

announcementCoverInput.addEventListener("change", () => {
  const file = announcementCoverInput.files[0];
  if (!file) { announcementCoverPreview.classList.add("admin-hidden"); return; }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { announcementMessage.textContent = "Choisis une image PNG, JPG ou WebP."; announcementCoverInput.value = ""; return; }
  announcementCoverPreview.src = URL.createObjectURL(file); announcementCoverPreview.classList.remove("admin-hidden");
});

announcementForm.addEventListener("submit", async event => {
  event.preventDefault();
  const title = document.getElementById("announcement-title").value.trim();
  const description = document.getElementById("announcement-description").value.trim();
  const dateValue = document.getElementById("announcement-scheduled").value;
  const file = getCroppedCoverFile(announcementCoverInput);
  if (!title || (!file && !currentAnnouncementCover)) { announcementMessage.textContent = "Ajoute un titre et une couverture."; return; }
  const button = document.getElementById("announcement-save"); button.disabled = true;
  try {
    let coverUrl = currentAnnouncementCover;
    if (file) {
      announcementMessage.textContent = announcementCoverProvider.value === "imagekit" ? "Envoi de la couverture vers ImageKit…" : "Envoi de la couverture vers Cloudinary…";
      const uploaded = announcementCoverProvider.value === "imagekit" ? await uploadToImageKit(file) : await uploadToCloudinary(file, "image");
      coverUrl = uploaded.url || uploaded.secure_url;
      if (!coverUrl) throw new Error("Aucune URL de couverture reçue.");
    }
    const payload = { title, description, cover_url: coverUrl, scheduled_for: dateValue ? new Date(dateValue).toISOString() : null, updated_at: new Date().toISOString() };
    const result = editingAnnouncementId
      ? await db.from("video_announcements").update(payload).eq("id", editingAnnouncementId)
      : await db.from("video_announcements").insert({ ...payload, is_visible: true, sort_order: getNewAnnouncementSortOrder(announcementsCache) });
    if (result.error) throw result.error;
    announcementForm.reset(); editingAnnouncementId = null; currentAnnouncementCover = null;
    announcementCoverPreview.removeAttribute("src"); announcementCoverPreview.classList.add("admin-hidden");
    croppedCoverFiles.delete(announcementCoverInput);
    if (announcementRecropButton) announcementRecropButton.disabled = true;
    document.getElementById("announcement-save").textContent = "Créer l'annonce";
    document.getElementById("announcement-cancel").classList.add("admin-hidden");
    announcementMessage.textContent = "Annonce enregistrée avec succès."; await loadAdminAnnouncements();
  } catch (error) { announcementMessage.textContent = "Erreur : " + (error.message || String(error)); }
  finally { button.disabled = false; }
});

document.getElementById("announcement-cancel").addEventListener("click", () => {
  announcementForm.reset(); editingAnnouncementId = null; currentAnnouncementCover = null;
  croppedCoverFiles.delete(announcementCoverInput);
  if (announcementRecropButton) announcementRecropButton.disabled = true;
  announcementCoverPreview.removeAttribute("src"); announcementCoverPreview.classList.add("admin-hidden");
  document.getElementById("announcement-save").textContent = "Créer l'annonce";
  document.getElementById("announcement-cancel").classList.add("admin-hidden");
  announcementMessage.textContent = "";
});

announcementSelect.addEventListener("change", () => {
  const item = announcementsCache.find(announcement => announcement.id === announcementSelect.value);
  if (!item) return;
  document.getElementById("video-name").value = item.title;
  document.getElementById("video-description").value = item.description || "";

  // L'annonce propose sa couverture par défaut, sans verrouiller le choix de l'administrateur.
  // On efface une éventuelle image choisie avant le changement d'annonce pour que l'aperçu
  // corresponde toujours à la couverture réellement présélectionnée.
  coverFileInput.value = "";
  croppedCoverFiles.delete(coverFileInput);
  currentThumbnailUrl = item.cover_url || null;
  if (currentThumbnailUrl) {
    displayCoverPreview(currentThumbnailUrl, "Couverture proposée par l'annonce — tu peux la remplacer");
  } else {
    clearCoverPreview();
  }
});

function resetVideoForm() {
  videoForm.reset();
  if (subtitleFileInput) subtitleFileInput.value = "";
  if (subtitleDisplayModeSelect) subtitleDisplayModeSelect.value = "none";
  editingId = null;
  editingVideo = null;
  videoFormat = "mp4";
  currentThumbnailUrl = null;
  croppedCoverFiles.delete(coverFileInput);
  announcementSelect.value = "";
  clearCoverPreview();

  document.getElementById("form-title").textContent = "Ajouter une vidéo";
  saveButton.textContent = "Envoyer et ajouter la vidéo";
  cancelEditButton.classList.add("admin-hidden");
  videoFileInput.disabled = false;
  coverFileInput.disabled = false;
  cloudinaryIdInput.readOnly = false;
  providerSelect.value = "cloudinary";
  viooIdInput.value = "";
  viooThumbnailInput.value = "";
  dropboxUrlInput.value = "";
  oneDriveUrlInput.value = "";
  oneDriveDownloadUrlInput.value = "";
  bunnyDownloadUrlInput.value = "";
  deepStorageFileInput.value = "";
  selectedDeepStorageFile = null;
  deepStorageCurrentPath = "/";
  deepStorageCurrentPathElement.textContent = "/";
  deepStorageFilesList.replaceChildren();
  deepStorageBrowserStatus.textContent = "";
  deepStorageSelectedLabel.textContent = "";
  renderDeepStorageBulkQueue();
  muxFileInput.value = "";
  r2FileInput.value = "";
  bunnyVideoIdInput.value = "";
  updateProviderFields();
  refreshOneDriveHelper();
}


/* Modération des commentaires — toutes les actions sensibles passent par l'Edge Function authentifiée. */
const adminCommentsList = document.getElementById("admin-comments-list");
const adminCommentsMessage = document.getElementById("admin-comments-message");
const adminCommentFilter = document.getElementById("admin-comment-video-filter");
const adminCommentTotal = document.getElementById("admin-comment-total");
const adminCommentUnanswered = document.getElementById("admin-comment-unanswered");
const adminCommentHidden = document.getElementById("admin-comment-hidden");
const adminCommentVisitors = document.getElementById("admin-comment-visitors");

function commentAdminMessage(message, error = false) {
  if (!adminCommentsMessage) return;
  adminCommentsMessage.textContent = message;
  adminCommentsMessage.className = "admin-message" + (error ? " error" : "");
}
async function invokeCommentAdmin(payload) {
  const { data, error } = await db.functions.invoke("video-comments", { body: payload });
  if (error) {
    let detail = error.message || "Erreur du service de commentaires.";
    try {
      if (error.context && typeof error.context.json === "function") {
        const body = await error.context.json();
        detail = body.error || body.message || detail;
      }
    } catch {}
    throw new Error(detail);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
function formatAdminCommentDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}
function populateAdminCommentFilter() {
  if (!adminCommentFilter) return;
  const selected = adminCommentFilter.value;
  adminCommentFilter.replaceChildren();
  const all = document.createElement("option");
  all.value = "";
  all.textContent = "Toutes les vidéos";
  adminCommentFilter.append(all);
  for (const video of adminVideosCache || []) {
    const option = document.createElement("option");
    option.value = video.id;
    option.textContent = video.title || "Vidéo sans titre";
    adminCommentFilter.append(option);
  }
  adminCommentFilter.value = selected;
}
function renderAdminComments(comments) {
  adminCommentsList.replaceChildren();
  const roots = comments.filter(item => !item.parent_id);
  const replies = new Map();
  for (const item of comments.filter(item => item.parent_id)) {
    if (!replies.has(item.parent_id)) replies.set(item.parent_id, []);
    replies.get(item.parent_id).push(item);
  }
  const videoNames = new Map((adminVideosCache || []).map(video => [video.id, video.title]));
  const uniqueVisitors = new Set(roots.map(item => item.visitor_id).filter(Boolean));
  adminCommentTotal.textContent = comments.length.toLocaleString("fr-FR");
  adminCommentUnanswered.textContent = roots.filter(item => !(replies.get(item.id) || []).length).length.toLocaleString("fr-FR");
  adminCommentHidden.textContent = comments.filter(item => item.is_hidden).length.toLocaleString("fr-FR");
  adminCommentVisitors.textContent = uniqueVisitors.size.toLocaleString("fr-FR");
  if (!roots.length) {
    const empty = document.createElement("p");
    empty.className = "comments-empty";
    empty.textContent = "Aucun commentaire pour le moment.";
    adminCommentsList.append(empty);
    return;
  }
  roots.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  for (const comment of roots) {
    const card = document.createElement("article");
    card.className = "comment-admin-card";
    const heading = document.createElement("div");
    heading.className = "comment-admin-heading";
    const author = document.createElement("strong");
    author.textContent = comment.author_name || "Utilisateur";
    const date = document.createElement("span");
    date.className = "comment-admin-date";
    date.textContent = formatAdminCommentDate(comment.created_at);
    heading.append(author, date);
    const video = document.createElement("p");
    video.className = "comment-admin-meta";
    video.textContent = "Vidéo : " + (videoNames.get(comment.video_id) || "Vidéo supprimée ou indisponible");
    const content = document.createElement("p");
    content.className = "comment-content";
    content.textContent = comment.content || "";
    card.append(heading, video, content);
    if (comment.is_hidden) {
      const hidden = document.createElement("span");
      hidden.className = "comment-hidden-label";
      hidden.textContent = "COMMENTAIRE MASQUÉ";
      card.append(hidden);
    }
    const threadReplies = replies.get(comment.id) || [];
    if (threadReplies.length) {
      const replyWrap = document.createElement("div");
      replyWrap.className = "comment-admin-replies";
      for (const reply of threadReplies) {
        const replyCard = document.createElement("div");
        replyCard.className = "comment-admin-reply";
        const replyAuthor = document.createElement("strong");
        replyAuthor.textContent = reply.author_name || "Administration Zeno Video";
        const replyDate = document.createElement("small");
        replyDate.className = "comment-admin-date";
        replyDate.textContent = formatAdminCommentDate(reply.created_at);
        const replyContent = document.createElement("p");
        replyContent.textContent = reply.content || "";
        const replyDelete = document.createElement("button");
        replyDelete.type = "button";
        replyDelete.className = "danger";
        replyDelete.textContent = "Supprimer la réponse";
        replyDelete.addEventListener("click", async () => {
          if (!confirm("Supprimer cette réponse ?")) return;
          try {
            await invokeCommentAdmin({ action: "admin_delete", commentId: reply.id });
            await loadAdminComments();
          } catch (error) { commentAdminMessage(error.message, true); }
        });
        replyCard.append(replyAuthor, replyDate, replyContent, replyDelete);
        replyWrap.append(replyCard);
      }
      card.append(replyWrap);
    }
    const replyForm = document.createElement("form");
    replyForm.className = "comment-admin-reply";
    const replyLabel = document.createElement("label");
    replyLabel.textContent = threadReplies.length ? "Ajouter une autre réponse publique" : "Répondre publiquement";
    const replyInput = document.createElement("textarea");
    replyInput.rows = 2;
    replyInput.maxLength = 2000;
    replyInput.required = true;
    replyInput.placeholder = "Écris ta réponse…";
    const replyButton = document.createElement("button");
    replyButton.type = "submit";
    replyButton.textContent = "Envoyer la réponse";
    replyForm.append(replyLabel, replyInput, replyButton);
    replyForm.addEventListener("submit", async event => {
      event.preventDefault();
      const content = replyInput.value.trim();
      if (!content) return;
      replyButton.disabled = true;
      try {
        await invokeCommentAdmin({ action: "admin_reply", commentId: comment.id, content });
        await loadAdminComments();
        commentAdminMessage("Réponse publiée sous le commentaire.");
      } catch (error) {
        commentAdminMessage(error.message, true);
        replyButton.disabled = false;
      }
    });
    const actions = document.createElement("div");
    actions.className = "comment-admin-actions";
    const hideButton = document.createElement("button");
    hideButton.type = "button";
    hideButton.className = "alt";
    hideButton.textContent = comment.is_hidden ? "Rendre visible" : "Masquer";
    hideButton.addEventListener("click", async () => {
      hideButton.disabled = true;
      try {
        await invokeCommentAdmin({ action: "admin_hide", commentId: comment.id, hidden: !comment.is_hidden });
        await loadAdminComments();
        commentAdminMessage(comment.is_hidden ? "Commentaire rendu visible." : "Commentaire masqué.");
      } catch (error) {
        commentAdminMessage(error.message, true);
        hideButton.disabled = false;
      }
    });
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "danger";
    deleteButton.textContent = "Supprimer";
    deleteButton.addEventListener("click", async () => {
      if (!confirm("Supprimer ce commentaire et toutes ses réponses ? Cette action est définitive.")) return;
      deleteButton.disabled = true;
      try {
        await invokeCommentAdmin({ action: "admin_delete", commentId: comment.id });
        await loadAdminComments();
        commentAdminMessage("Commentaire supprimé.");
      } catch (error) {
        commentAdminMessage(error.message, true);
        deleteButton.disabled = false;
      }
    });
    actions.append(hideButton, deleteButton);
    card.append(replyForm, actions);
    adminCommentsList.append(card);
  }
}
async function loadAdminComments() {
  if (!adminCommentsList) return;
  populateAdminCommentFilter();
  adminCommentsList.replaceChildren();
  commentAdminMessage("Chargement des commentaires…");
  try {
    const payload = { action: "admin_list" };
    if (adminCommentFilter?.value) payload.videoId = adminCommentFilter.value;
    const result = await invokeCommentAdmin(payload);
    renderAdminComments(Array.isArray(result.comments) ? result.comments : []);
    commentAdminMessage("Commentaires actualisés.");
  } catch (error) {
    commentAdminMessage("Impossible de charger les commentaires : " + error.message, true);
    const empty = document.createElement("p");
    empty.className = "comments-empty";
    empty.textContent = "Le service de commentaires n’est pas disponible pour le moment.";
    adminCommentsList.append(empty);
  }
}
document.getElementById("refresh-admin-comments")?.addEventListener("click", loadAdminComments);
adminCommentFilter?.addEventListener("change", loadAdminComments);

function resetAdminNavigationToDashboard() {
  window.dispatchEvent(new Event("zeno:admin-reset-home"));
}

function clearAdminNavigationState() {
  const nextUrl = new URL(window.location.href);
  nextUrl.hash = "";
  window.history.replaceState(window.history.state, "", nextUrl);
}

async function openDashboard(user) {
  if (!user || user.id !== ADMIN_ID) {
    await db.auth.signOut();
    clearAdminNavigationState();
    loginSection.classList.remove("admin-hidden");
    dashboard.classList.add("admin-hidden");
    showMessage(loginMessage, "Accès réservé à l'administrateur.");
    return;
  }

  loginSection.classList.add("admin-hidden");
  dashboard.classList.remove("admin-hidden");
  updateWeeklyMaintenanceReminder();
  await loadAdminCategories();
  await loadAdminAnnouncements();
  await loadAdminVideos();
  await loadAdminComments();
  await loadHostingUsage(dropboxOAuthJustConnected);
  await checkPermanentDeleteConfig();
  await checkDeepStorageAvailability(true);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage(loginMessage, "Connexion en cours...");

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const { data, error } = await db.auth.signInWithPassword({ email, password });

  if (error) {
    showMessage(loginMessage, "Erreur : " + error.message);
    return;
  }

  resetAdminNavigationToDashboard();
  await openDashboard(data.user);
});

document.getElementById("logout-button").addEventListener("click", async () => {
  await db.auth.signOut();
  clearAdminNavigationState();
  dashboard.classList.add("admin-hidden");
  loginSection.classList.remove("admin-hidden");
  loginForm.reset();
  showMessage(loginMessage, "Déconnexion réussie.");
});

async function prepareMuxDownload(video, button) {
  if (!video?.id || video.provider !== "mux" || video.mux_status !== "ready") return;
  if (!confirm("Démarrer ou vérifier la préparation du fichier MP4 téléchargeable de « " + video.title + " » ? Mux facture le stockage du MP4 et sa livraison lorsqu'il est téléchargé.")) return;

  button.disabled = true;
  button.textContent = "Vérification du MP4…";
  muxDownloadsPreparing.add(video.id);
  showMessage(videoMessage, "Vérification de l'état du MP4 sur Mux…");

  const maxChecks = 80;
  const checkDelayMs = 15000;

  try {
    for (let attempt = 1; attempt <= maxChecks; attempt++) {
      const { data, error } = await db.functions.invoke("mux-enable-download", {
        body: { videoId: video.id }
      });

      if (error) {
        let details = error.message || "Impossible de vérifier le téléchargement Mux.";
        try {
          if (error.context && typeof error.context.json === "function") {
            const payload = await error.context.json();
            details = payload.error || payload.message || details;
          }
        } catch {}
        throw new Error(details);
      }
      if (data?.error) throw new Error(data.error);

      if (data?.ready && data?.downloadUrl) {
        muxDownloadsPreparing.delete(video.id);
        button.textContent = "Téléchargement activé";
        showMessage(videoMessage, "✓ Téléchargement activé. Le bouton est maintenant disponible sur la page publique.");
        await loadAdminVideos();
        return;
      }

      if (data?.status === "errored" || data?.status === "failed") {
        throw new Error("Mux n'a pas pu générer le MP4. La vidéo originale reste disponible ; tu peux réessayer après vérification.");
      }

      button.textContent = "MP4 en préparation…";
      showMessage(
        videoMessage,
        "Mux prépare toujours le MP4 (" + attempt + "/" + maxChecks + "). Vérification automatique toutes les 15 secondes."
      );

      if (attempt < maxChecks) {
        await new Promise(resolve => setTimeout(resolve, checkDelayMs));
      }
    }

    muxDownloadsPreparing.delete(video.id);
    button.disabled = false;
    button.textContent = "Vérifier l'état du MP4";
    showMessage(videoMessage, "Le MP4 est toujours en préparation après 20 minutes. Rien n'a été supprimé : appuie sur « Vérifier l'état du MP4 » pour contrôler à nouveau.");
  } catch (error) {
    muxDownloadsPreparing.delete(video.id);
    showMessage(videoMessage, "Erreur : " + error.message);
    button.disabled = false;
    button.textContent = "Réessayer la vérification MP4";
  }
}


async function loadAdminCategories() {
  const { data, error } = await db.from("video_categories")
    .select("id,name,parent_id,sort_order,created_at,cover_url,cover_provider,cover_cloudinary_public_id,cover_imagekit_file_id,is_published,is_hidden,is_pin_protected,genre,description,release_year")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) {
    showMessage(categoryMessage, "Impossible de charger les catégories : " + error.message);
    return;
  }
  categoriesCache = data || [];
  const parentSelect = document.getElementById("category-parent-id");
  if (parentSelect) {
    const selectedParent = parentSelect.value;
    parentSelect.replaceChildren();
    const root = document.createElement("option"); root.value = ""; root.textContent = "Bibliothèque principale"; parentSelect.append(root);
    for (const category of getOrderedCategoryTree()) {
      const option = document.createElement("option"); option.value = category.id;
      option.textContent = getCategoryPath(category); parentSelect.append(option);
    }
    parentSelect.value = selectedParent;
  }
  updateVideoCategorySelect();
  renderCategoryManager();
}

function getCategoryDescendantIds(categoryId) {
  const found = new Set();
  const queue = [categoryId];
  while (queue.length) {
    const parentId = queue.shift();
    for (const child of categoriesCache.filter(item => item.parent_id === parentId)) {
      if (!found.has(child.id)) { found.add(child.id); queue.push(child.id); }
    }
  }
  return found;
}

function getCategoryDepth(category) {
  let depth = 0, parentId = category.parent_id, guard = 0;
  while (parentId && guard++ < categoriesCache.length) {
    const parent = categoriesCache.find(item => item.id === parentId);
    if (!parent) break;
    depth++;
    parentId = parent.parent_id;
  }
  return depth;
}

function getCategoryPath(category) {
  const names = [category.name];
  let parentId = category.parent_id, guard = 0;
  while (parentId && guard++ < categoriesCache.length) {
    const parent = categoriesCache.find(item => item.id === parentId);
    if (!parent) break;
    names.unshift(parent.name);
    parentId = parent.parent_id;
  }
  return names.join(" › ");
}

function getOrderedCategoryTree() {
  const result = [], visited = new Set();
  const appendChildren = parentId => {
    const children = categoriesCache
      .filter(item => (item.parent_id || null) === (parentId || null))
      .sort((a,b) => (Number(a.sort_order)||0) - (Number(b.sort_order)||0) || a.name.localeCompare(b.name,"fr"));
    for (const item of children) {
      if (visited.has(item.id)) continue;
      visited.add(item.id); result.push(item); appendChildren(item.id);
    }
  };
  appendChildren(null);
  for (const item of categoriesCache) if (!visited.has(item.id)) result.push(item);
  return result;
}

async function saveCategoryParent(category, parentId, button) {
  const descendants = getCategoryDescendantIds(category.id);
  if (parentId === category.id || (parentId && descendants.has(parentId))) {
    showMessage(categoryMessage, "Déplacement impossible : un dossier ne peut pas être placé dans lui-même ou dans l'un de ses descendants.");
    return;
  }
  button.disabled = true;
  try {
    const siblings = categoriesCache.filter(item => (item.parent_id || null) === (parentId || null) && item.id !== category.id);
    const nextOrder = siblings.length ? Math.max(...siblings.map(item => Number(item.sort_order)||0)) + 10 : 10;
    const { error } = await db.from("video_categories").update({ parent_id: parentId || null, sort_order: nextOrder }).eq("id", category.id);
    if (error) throw error;
    showMessage(categoryMessage, "« " + category.name + " » a été déplacé dans « " + (categoriesCache.find(item => item.id === parentId)?.name || "la bibliothèque") + " ».");
    await loadAdminCategories();
  } catch (error) {
    showMessage(categoryMessage, "Impossible de déplacer le dossier : " + (error.code === "23505" ? "un dossier de même nom existe déjà dans le dossier de destination." : error.message));
    button.disabled = false;
  }
}

async function saveCategoryOrder(category, direction, button) {
  const siblings = categoriesCache
    .filter(item => (item.parent_id || null) === (category.parent_id || null))
    .sort((a,b) => (Number(a.sort_order)||0) - (Number(b.sort_order)||0));
  const index = siblings.findIndex(item => item.id === category.id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= siblings.length) return;
  [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
  button.disabled = true;
  const results = await Promise.all(siblings.map((item,i) =>
    db.from("video_categories").update({ sort_order: (i + 1) * 10 }).eq("id", item.id)
  ));
  const failed = results.find(item => item.error);
  if (failed) showMessage(categoryMessage, "Impossible d'enregistrer l'ordre : " + failed.error.message);
  else showMessage(categoryMessage, "Ordre des dossiers mis à jour.");
  await loadAdminCategories();
}

async function moveCategoryToPosition(category, requestedPosition, button) {
  const siblings = categoriesCache
    .filter(item => (item.parent_id || null) === (category.parent_id || null))
    .sort((a,b) => (Number(a.sort_order)||0) - (Number(b.sort_order)||0) || a.name.localeCompare(b.name,"fr"));
  const position = Number(requestedPosition);
  const currentIndex = siblings.findIndex(item => item.id === category.id);
  if (currentIndex < 0) return;
  if (!Number.isInteger(position) || position < 1 || position > siblings.length) {
    showMessage(categoryMessage, "Indique une position comprise entre 1 et " + siblings.length + " dans ce dossier parent.");
    return;
  }
  if (currentIndex === position - 1) {
    showMessage(categoryMessage, "Ce dossier est déjà à cette position.");
    return;
  }
  const [selected] = siblings.splice(currentIndex, 1);
  siblings.splice(position - 1, 0, selected);
  button.disabled = true;
  showMessage(categoryMessage, "Déplacement du dossier vers la position " + position + "…");
  const results = await Promise.all(siblings.map((item,index) =>
    db.from("video_categories").update({ sort_order: (index + 1) * 10 }).eq("id", item.id)
  ));
  const failed = results.find(result => result.error);
  if (failed) showMessage(categoryMessage, "Le classement n’a pas pu être entièrement enregistré : " + failed.error.message);
  else showMessage(categoryMessage, "Dossier déplacé à la position " + position + ". Le site public reprend ce classement.");
  await loadAdminCategories();
}

function updateVideoCategorySelect() {
  if (!categorySelect) return;
  const selected = categorySelect.value;
  categorySelect.replaceChildren();
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "Aucune catégorie";
  categorySelect.append(none);
  for (const category of getOrderedCategoryTree()) {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = getCategoryPath(category);
    categorySelect.append(option);
  }
  categorySelect.value = selected;
}

async function openAdminCategoryVideos(categoryId, returnToFolderCard = false) {
  activeAdminCategoryId = categoryId;
  activeAdminFolderReturnId = returnToFolderCard ? categoryId : null;
  window.dispatchEvent(new Event("zeno:admin-show-videos"));
  await loadAdminVideos();
  document.getElementById("admin-video-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function scrollToAdminFolder(folderId) {
  const target = folderId
    ? document.getElementById("category-admin-folder-" + folderId)
    : categoryList?.querySelector(".category-admin-navigation");
  (target || categoryList)?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function buildAdminFolderBreadcrumbs(folderId, onNavigate) {
  const trail = [];
  let current = categoriesCache.find(item => item.id === folderId) || null;
  while (current) {
    trail.unshift(current);
    current = current.parent_id ? categoriesCache.find(item => item.id === current.parent_id) || null : null;
  }
  const nav = document.createElement("nav");
  nav.className = "admin-folder-breadcrumbs";
  nav.setAttribute("aria-label", "Chemin du dossier");
  const root = document.createElement("button");
  root.type = "button";
  root.className = "alt";
  root.textContent = "Accueil";
  root.addEventListener("click", () => onNavigate(null));
  nav.append(root);
  trail.forEach((folder, index) => {
    const separator = document.createElement("span");
    separator.textContent = "›";
    separator.setAttribute("aria-hidden", "true");
    nav.append(separator);
    if (index === trail.length - 1) {
      const currentLabel = document.createElement("strong");
      currentLabel.textContent = folder.name;
      currentLabel.setAttribute("aria-current", "location");
      nav.append(currentLabel);
    } else {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "alt";
      button.textContent = folder.name;
      button.addEventListener("click", () => onNavigate(folder.id));
      nav.append(button);
    }
  });
  return nav;
}

function createAdminSelect(labelText, options, value, onChange) {
  const label = document.createElement("label");
  label.className = "admin-list-control";
  const caption = document.createElement("span");
  caption.textContent = labelText;
  const select = document.createElement("select");
  options.forEach(option => {
    const element = document.createElement("option");
    element.value = option.value;
    element.textContent = option.label;
    select.append(element);
  });
  select.value = value;
  select.addEventListener("change", () => onChange(select.value));
  label.append(caption, select);
  return label;
}

function prepareCategoryCreation(parentId = null) {
  const parent = parentId ? categoriesCache.find(item => item.id === parentId) : null;
  if (parentId && !parent) {
    showMessage(categoryMessage, "Impossible de créer le sous-dossier : le dossier parent est introuvable.");
    return;
  }
  const parentSelect = document.getElementById("category-parent-id");
  if (parentSelect) parentSelect.value = parentId || "";
  const context = document.getElementById("category-form-context");
  if (context) {
    context.hidden = !parent;
    context.textContent = parent ? "Nouveau sous-dossier dans : " + getCategoryPath(parent) : "";
  }
  const submit = categoryForm?.querySelector('button[type="submit"]');
  if (submit) submit.textContent = parent ? "Créer le sous-dossier" : "Créer la catégorie";
  categoryForm?.scrollIntoView({ behavior: "smooth", block: "start" });
  categoryNameInput?.focus({ preventScroll: true });
}

function isVideoInAdminCategory(video) {
  if (!video?.announcement_id) return true;
  return (announcementsCache || []).some(item =>
    item.id === video.announcement_id && item.media_type === "video"
  );
}

function renderCategoryManager() {
  if (!categoryList) return;
  categoryList.replaceChildren();
  if (!categoriesCache.length) {
    const empty = document.createElement("p");
    empty.className = "cover-help";
    empty.textContent = "Aucune catégorie pour le moment. Crée ta première catégorie ci-dessus.";
    categoryList.append(empty);
    return;
  }
  const currentFolder = activeAdminFolderId
    ? categoriesCache.find(item => item.id === activeAdminFolderId) || null
    : null;
  if (activeAdminFolderId && !currentFolder) activeAdminFolderId = null;
  let visibleCategories = categoriesCache
    .filter(item => (item.parent_id || null) === (activeAdminFolderId || null));
  visibleCategories = visibleCategories.filter(item => {
    const childCount = categoriesCache.filter(child => child.parent_id === item.id).length;
    const videoCount = adminVideosCache.filter(video => video.category_id === item.id && isVideoInAdminCategory(video)).length;
    if (adminCategoryFilter === "subfolders") return childCount > 0;
    if (adminCategoryFilter === "videos") return videoCount > 0;
    if (adminCategoryFilter === "pin") return Boolean(item.is_pin_protected);
    return true;
  });
  visibleCategories.sort((a, b) => {
    if (adminCategorySort === "name-asc") return a.name.localeCompare(b.name, "fr");
    if (adminCategorySort === "name-desc") return b.name.localeCompare(a.name, "fr");
    if (adminCategorySort === "newest") return (Date.parse(b.created_at || "") || 0) - (Date.parse(a.created_at || "") || 0) || a.name.localeCompare(b.name, "fr");
    if (adminCategorySort === "oldest") return (Date.parse(a.created_at || "") || 0) - (Date.parse(b.created_at || "") || 0) || a.name.localeCompare(b.name, "fr");
    return (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) || a.name.localeCompare(b.name, "fr");
  });

  if (currentFolder) {
    const navigation = document.createElement("div");
    navigation.className = "category-admin-navigation";
    const back = document.createElement("button");
    back.type = "button";
    back.className = "alt category-admin-back";
    back.textContent = "← Retour au dossier précédent";
    back.addEventListener("click", () => {
      activeAdminFolderId = currentFolder.parent_id || null;
      renderCategoryManager();
      scrollToAdminFolder(currentFolder.id);
    });
    const heading = document.createElement("h3");
    heading.textContent = currentFolder.name;
    const createSubfolder = document.createElement("button");
    createSubfolder.type = "button";
    createSubfolder.className = "alt category-admin-create-subfolder";
    createSubfolder.textContent = "+ Nouveau sous-dossier";
    createSubfolder.addEventListener("click", () => prepareCategoryCreation(currentFolder.id));
    navigation.append(back, heading, createSubfolder);
    navigation.append(buildAdminFolderBreadcrumbs(currentFolder.id, folderId => {
      activeAdminFolderId = folderId;
      renderCategoryManager();
      categoryList.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    const directVideos = adminVideosCache.filter(video =>
      video.category_id === currentFolder.id && isVideoInAdminCategory(video)
    );
    if (directVideos.length) {
      const videosButton = document.createElement("button");
      videosButton.type = "button";
      videosButton.className = "category-admin-videos-entry";
      videosButton.textContent = "▶ Vidéos de ce dossier (" + directVideos.length + ")";
      videosButton.addEventListener("click", () => openAdminCategoryVideos(currentFolder.id));
      navigation.append(videosButton);
    }
    categoryList.append(navigation);
  } else {
    const heading = document.createElement("p");
    heading.className = "category-list-hint";
    heading.textContent = "Bibliothèque principale · ouvre un dossier pour voir son contenu.";
    categoryList.append(heading);
  }

  const toolbar = document.createElement("div");
  toolbar.className = "admin-list-toolbar";
  const filter = createAdminSelect("Afficher", [
    { value: "all", label: "Tous les dossiers" },
    { value: "subfolders", label: "Avec sous-dossiers" },
    { value: "videos", label: "Avec vidéos" },
    { value: "pin", label: "Protégés par PIN" }
  ], adminCategoryFilter, value => { adminCategoryFilter = value; renderCategoryManager(); });
  const sort = createAdminSelect("Trier", [
    { value: "manual", label: "Ordre personnalisé" },
    { value: "name-asc", label: "Nom A → Z" },
    { value: "name-desc", label: "Nom Z → A" },
    { value: "newest", label: "Plus récents" },
    { value: "oldest", label: "Plus anciens" }
  ], adminCategorySort, value => { adminCategorySort = value; renderCategoryManager(); });
  toolbar.append(filter, sort);
  categoryList.append(toolbar);

  if (!visibleCategories.length) {
    const empty = document.createElement("p");
    empty.className = "cover-help category-admin-empty";
    empty.textContent = currentFolder
      ? "Ce dossier ne contient encore aucun sous-dossier. Ouvre-le pour consulter ou ajouter ses vidéos."
      : "Aucun dossier principal pour le moment.";
    categoryList.append(empty);
    return;
  }

  for (const category of visibleCategories) {
    const videosInCategory = adminVideosCache.filter(video => video.category_id === category.id && isVideoInAdminCategory(video));
    const card = document.createElement("article");
    card.className = "admin-video category-admin-card";
    card.id = "category-admin-folder-" + category.id;
    const name = document.createElement("input");
    name.type = "text";
    name.value = category.name;
    name.maxLength = 80;
    name.setAttribute("aria-label", "Nom de la catégorie " + category.name);
    const metadataControls = document.createElement("div");
    metadataControls.className = "category-metadata-admin";
    const genreInput = document.createElement("input");
    genreInput.type = "text";
    genreInput.maxLength = 120;
    genreInput.placeholder = "Genres (ex. Action, aventure)";
    genreInput.value = category.genre || "";
    genreInput.setAttribute("aria-label", "Genre(s) de " + category.name);
    const descriptionInput = document.createElement("textarea");
    descriptionInput.rows = 3;
    descriptionInput.maxLength = 2000;
    descriptionInput.placeholder = "Description de l’anime, de la saison ou de l’arc…";
    descriptionInput.value = category.description || "";
    descriptionInput.setAttribute("aria-label", "Description de " + category.name);
    const releaseYearInput = document.createElement("input");
    releaseYearInput.type = "number";
    releaseYearInput.min = "1900";
    releaseYearInput.max = "2100";
    releaseYearInput.placeholder = "Année de sortie (facultatif)";
    releaseYearInput.value = category.release_year || "";
    releaseYearInput.setAttribute("aria-label", "Année de sortie de " + category.name);
    const saveMetadata = document.createElement("button");
    saveMetadata.type = "button";
    saveMetadata.className = "alt";
    saveMetadata.textContent = "Enregistrer la fiche";
    saveMetadata.addEventListener("click", async () => {
      const year = releaseYearInput.value.trim();
      if (year && (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > 2100)) {
        showMessage(categoryMessage, "Indique une année comprise entre 1900 et 2100.");
        releaseYearInput.focus();
        return;
      }
      saveMetadata.disabled = true;
      const { error } = await db.from("video_categories").update({
        genre: genreInput.value.trim() || null,
        description: descriptionInput.value.trim() || null,
        release_year: year ? Number(year) : null
      }).eq("id", category.id);
      saveMetadata.disabled = false;
      if (error) {
        showMessage(categoryMessage, "Impossible d’enregistrer la fiche : " + error.message);
        return;
      }
      showMessage(categoryMessage, "Fiche de « " + category.name + " » enregistrée.");
      await loadAdminCategories();
    });
    metadataControls.append(genreInput, descriptionInput, releaseYearInput, saveMetadata);

    const coverPreview = document.createElement("div");
    coverPreview.className = "category-admin-cover-preview";
    if (category.cover_url) {
      const coverImage = document.createElement("img");
      coverImage.src = category.cover_url;
      coverImage.alt = "Couverture de " + category.name;
      coverPreview.append(coverImage);
    } else {
      coverPreview.textContent = "Aucune couverture";
    }
    const coverControls = document.createElement("div");
    coverControls.className = "category-cover-controls";
    const coverFile = document.createElement("input");
    coverFile.type = "file";
    coverFile.className = "category-cover-file";
    coverFile.accept = "image/jpeg,image/png,image/webp";
    coverFile.setAttribute("aria-label", "Choisir une couverture pour " + category.name);
    const coverProvider = document.createElement("select");
    coverProvider.setAttribute("aria-label", "Hébergeur de la couverture de " + category.name);
    coverProvider.innerHTML = '<option value="imagekit">ImageKit</option><option value="cloudinary">Cloudinary</option>';
    coverProvider.value = category.cover_provider === "cloudinary" ? "cloudinary" : "imagekit";
    const saveCover = document.createElement("button");
    saveCover.type = "button";
    saveCover.className = "alt";
    saveCover.textContent = category.cover_url ? "Changer la couverture" : "Ajouter une couverture";
    saveCover.addEventListener("click", () => saveCategoryCover(category, coverFile, coverProvider, saveCover));
    if (category.cover_url) {
      const recropCover = document.createElement("button");
      recropCover.type = "button"; recropCover.className = "alt"; recropCover.textContent = "Recadrer la couverture actuelle";
      recropCover.addEventListener("click", async () => {
        recropCover.disabled = true;
        try {
          const cropped = await openCoverCropper(category.cover_url, "couverture de " + category.name);
          if (!cropped) return;
          croppedCoverFiles.set(coverFile, cropped);
          await saveCategoryCover(category, coverFile, coverProvider, recropCover);
        } finally { recropCover.disabled = false; }
      });
      coverControls.append(recropCover);
    }
    coverControls.append(coverFile, coverProvider, saveCover);

    const count = document.createElement("p");
    const childCount = categoriesCache.filter(item => item.parent_id === category.id).length;
    count.textContent = videosInCategory.length + (videosInCategory.length > 1 ? " vidéo(s) classée(s)" : " vidéo classée") +
      (childCount ? " · " + childCount + " sous-dossier(s)" : "");
    const hierarchy = document.createElement("p");
    hierarchy.className = "cover-help";
    hierarchy.textContent = getCategoryPath(category);
    // Un dossier est effectivement publié s'il est marqué publié OU si au moins
    // une de ses vidéos indépendantes est publiée individuellement.
    const categoryTreeIds = new Set([category.id, ...getCategoryDescendantIds(category.id)]);
    const videosInCategoryTree = adminVideosCache.filter(video =>
      categoryTreeIds.has(video.category_id) && isVideoInAdminCategory(video)
    );
    const isCategoryEffectivelyPublished =
      categoriesCache.some(item => categoryTreeIds.has(item.id) && item.is_published) ||
      videosInCategoryTree.some(video => video.is_published);
    const publishCategory = document.createElement("button");
    publishCategory.type = "button";
    publishCategory.className = "alt";
    publishCategory.textContent = isCategoryEffectivelyPublished ? "Dépublier le dossier" : "Publier le dossier";
    publishCategory.addEventListener("click", async () => {
      const nextPublishedState = !isCategoryEffectivelyPublished;
      const action = isCategoryEffectivelyPublished ? "dépublier" : "publier";
      const details = isCategoryEffectivelyPublished
        ? "Le dossier et toutes les vidéos indépendantes qu'il contient seront dépubliés et disparaîtront du site public. Les vidéos resteront dans ton administration."
        : "Le dossier et toutes les vidéos indépendantes qu'il contient seront publiés et visibles sur le site public.";
      if (!confirm("Veux-tu " + action + " le dossier « " + category.name + " » ? " + details)) return;
      publishCategory.disabled = true;

      const { error: videosError } = await db.from("videos")
        .update({ is_published: nextPublishedState })
        .in("category_id", Array.from(categoryTreeIds))
        .is("announcement_id", null);
      if (videosError) {
        publishCategory.disabled = false;
        showMessage(categoryMessage, "Impossible de " + action + " les vidéos du dossier : " + videosError.message);
        return;
      }

      const { error: categoryError } = await db.from("video_categories")
        .update({ is_published: nextPublishedState, is_hidden: false })
        .in("id", Array.from(categoryTreeIds));
      if (categoryError) {
        showMessage(categoryMessage, "Les vidéos ont été " + (nextPublishedState ? "publiées" : "dépubliées") + ", mais le statut du dossier n'a pas pu être enregistré : " + categoryError.message);
        await loadAdminVideos();
        await loadAdminCategories();
        return;
      }

      showMessage(categoryMessage, "Dossier « " + category.name + " », ses sous-dossiers et toutes leurs vidéos " + (nextPublishedState ? "publiés." : "dépubliés.") );
      await loadAdminVideos();
      await loadAdminCategories();
    });

    const openFolder = document.createElement("button");
    openFolder.type = "button";
    openFolder.className = "alt category-admin-open";
    openFolder.textContent = "Ouvrir le dossier";
    openFolder.addEventListener("click", async () => {
      const hasSubfolders = categoriesCache.some(item => item.parent_id === category.id);
      if (hasSubfolders) {
        activeAdminFolderId = category.id;
        renderCategoryManager();
        categoryList.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      await openAdminCategoryVideos(category.id, true);
    });
    const moveControls = document.createElement("div");
    moveControls.className = "category-video-controls";
    const parentSelect = document.createElement("select");
    parentSelect.setAttribute("aria-label", "Déplacer " + category.name + " dans un autre dossier");
    const rootOption = document.createElement("option");
    rootOption.value = "";
    rootOption.textContent = "Bibliothèque principale";
    parentSelect.append(rootOption);
    const forbidden = getCategoryDescendantIds(category.id);
    for (const possibleParent of getOrderedCategoryTree()) {
      if (possibleParent.id === category.id || forbidden.has(possibleParent.id)) continue;
      const option = document.createElement("option");
      option.value = possibleParent.id;
      option.textContent = getCategoryPath(possibleParent);
      parentSelect.append(option);
    }
    parentSelect.value = category.parent_id || "";
    const moveCategoryButton = document.createElement("button");
    moveCategoryButton.type = "button";
    moveCategoryButton.className = "alt";
    moveCategoryButton.textContent = "Déplacer le dossier";
    moveCategoryButton.addEventListener("click", () => {
      if ((parentSelect.value || "") === (category.parent_id || "")) {
        showMessage(categoryMessage, "Ce dossier se trouve déjà à cet emplacement.");
        return;
      }
      if (!confirm("Déplacer « " + category.name + " » vers « " + (categoriesCache.find(item => item.id === parentSelect.value)?.name || "la bibliothèque principale") + " » ?")) return;
      saveCategoryParent(category, parentSelect.value, moveCategoryButton);
    });
    const orderUp = document.createElement("button");
    orderUp.type = "button"; orderUp.className = "alt"; orderUp.textContent = "↑"; orderUp.setAttribute("aria-label", "Monter le dossier " + category.name + " dans l’ordre public");
    const siblingsForOrder = categoriesCache.filter(item => (item.parent_id || null) === (category.parent_id || null)).sort((a,b) => (Number(a.sort_order)||0)-(Number(b.sort_order)||0));
    const categoryIndex = siblingsForOrder.findIndex(item => item.id === category.id);
    orderUp.disabled = categoryIndex <= 0;
    orderUp.hidden = adminCategorySort !== "manual" || adminCategoryFilter !== "all";
    orderUp.addEventListener("click", () => saveCategoryOrder(category, -1, orderUp));
    const orderDown = document.createElement("button");
    orderDown.type = "button"; orderDown.className = "alt"; orderDown.textContent = "↓"; orderDown.setAttribute("aria-label", "Descendre le dossier " + category.name + " dans l’ordre public");
    orderDown.disabled = categoryIndex < 0 || categoryIndex >= siblingsForOrder.length - 1;
    orderDown.hidden = adminCategorySort !== "manual" || adminCategoryFilter !== "all";
    orderDown.addEventListener("click", () => saveCategoryOrder(category, 1, orderDown));
    const categoryPositionInput = document.createElement("input");
    categoryPositionInput.type = "number";
    categoryPositionInput.min = "1";
    categoryPositionInput.max = String(siblingsForOrder.length);
    categoryPositionInput.step = "1";
    categoryPositionInput.value = String(categoryIndex + 1);
    categoryPositionInput.inputMode = "numeric";
    categoryPositionInput.className = "category-position-input";
    categoryPositionInput.setAttribute("aria-label", "Position du dossier " + category.name);
    categoryPositionInput.title = "Position parmi les dossiers de ce même parent";
    categoryPositionInput.style.width = "76px";
    const categoryPositionButton = document.createElement("button");
    categoryPositionButton.type = "button";
    categoryPositionButton.className = "alt";
    categoryPositionButton.textContent = "Déplacer à";
    categoryPositionButton.title = "Déplacer directement ce dossier à la position saisie";
    categoryPositionButton.disabled = categoryIndex < 0;
    categoryPositionButton.addEventListener("click", async () => {
      categoryPositionButton.disabled = true;
      try { await moveCategoryToPosition(category, categoryPositionInput.value, categoryPositionButton); }
      finally { categoryPositionButton.disabled = false; }
    });
    categoryPositionInput.addEventListener("keydown", event => {
      if (event.key === "Enter") { event.preventDefault(); categoryPositionButton.click(); }
    });
    moveControls.append(parentSelect, moveCategoryButton);

    const actions = document.createElement("div");
    actions.className = "admin-actions";

    const rename = document.createElement("button");
    rename.type = "button";
    rename.textContent = "Enregistrer le nom";
    rename.addEventListener("click", async () => {
      const newName = name.value.trim();
      if (!newName) {
        showMessage(categoryMessage, "Le nom d'une catégorie ne peut pas être vide.");
        name.focus();
        return;
      }
      rename.disabled = true;
      const { error } = await db.from("video_categories").update({ name: newName }).eq("id", category.id);
      rename.disabled = false;
      if (error) {
        showMessage(categoryMessage, "Impossible de renommer cette catégorie : " + error.message);
        return;
      }
      showMessage(categoryMessage, "Catégorie renommée.");
      await loadAdminCategories();
    });

    const empty = document.createElement("button");
    empty.type = "button";
    empty.className = "alt";
    empty.textContent = "Vider";
    empty.disabled = videosInCategory.length === 0;
    empty.addEventListener("click", async () => {
      if (!confirm("Retirer les " + videosInCategory.length + " vidéo(s) de « " + category.name + " » ? Les vidéos resteront dans Zeno Video, sans catégorie.")) return;
      empty.disabled = true;
      const { error } = await db.from("videos").update({ category_id: null }).eq("category_id", category.id);
      if (error) {
        empty.disabled = false;
        showMessage(categoryMessage, "Impossible de vider la catégorie : " + error.message);
        return;
      }
      showMessage(categoryMessage, "Catégorie vidée. Les vidéos sont conservées sans catégorie.");
      await loadAdminVideos();
      await loadAdminCategories();
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "danger";
    remove.textContent = "Supprimer la catégorie";
    remove.addEventListener("click", async () => {
      if (!confirm("Supprimer la catégorie « " + category.name + " » ? Les vidéos directes seront conservées sans catégorie. Ses sous-dossiers seront conservés et replacés dans la bibliothèque principale.")) return;
      remove.disabled = true;
      remove.disabled = true;
      const { data, error } = await db.functions.invoke("delete-video-permanently", {
        body: { categoryId: category.id, preserveVideos: true }
      });
      if (error || !data?.success) {
        remove.disabled = false;
        showMessage(categoryMessage, data?.error || error?.message || "La suppression de la catégorie n'a pas été confirmée.");
        return;
      }
      showMessage(categoryMessage, data.message || "Catégorie supprimée. Les vidéos ont été conservées sans catégorie.");
      await loadAdminCategories();
      await loadAdminVideos();
    });

    const permanentRemove = document.createElement("button");
    permanentRemove.type = "button";
    permanentRemove.className = "danger";
    permanentRemove.textContent = "Supprimer la catégorie et ses vidéos";
    permanentRemove.addEventListener("click", () => permanentlyDeleteCategory(category, videosInCategory.length, permanentRemove));


    const pinControls = document.createElement("div");
    pinControls.className = "category-pin-controls";
    const pinLabel = document.createElement("label");
    pinLabel.textContent = category.is_pin_protected ? "PIN actif — saisir un nouveau code pour le changer" : "Protéger ce dossier par un PIN";
    const pinInput = document.createElement("input");
    pinInput.type = "password"; pinInput.inputMode = "numeric"; pinInput.maxLength = 12;
    pinInput.placeholder = category.is_pin_protected ? "Nouveau PIN (4 à 12 chiffres)" : "PIN de 4 à 12 chiffres";
    pinInput.autocomplete = "new-password"; pinLabel.append(pinInput);
    const savePin = document.createElement("button"); savePin.type = "button"; savePin.className = "alt";
    savePin.textContent = category.is_pin_protected ? "Changer le PIN" : "Activer la protection";
    savePin.addEventListener("click", async () => {
      const pin = pinInput.value.trim();
      if (!/^\d{4,12}$/.test(pin)) { showMessage(categoryMessage, "Le PIN doit contenir entre 4 et 12 chiffres."); pinInput.focus(); return; }
      savePin.disabled = true;
      try {
        const { data, error } = await db.functions.invoke("category-access", { body: { action: "set_pin", categoryId: category.id, pin } });
        if (error || !data?.success) throw new Error(data?.error || error?.message || "Impossible d'enregistrer le PIN.");
        showMessage(categoryMessage, "Protection PIN activée pour « " + category.name + " ».");
        await loadAdminCategories();
      } catch (e) { showMessage(categoryMessage, "Erreur : " + e.message); savePin.disabled = false; }
    });
    pinControls.append(pinLabel, savePin);
    if (category.is_pin_protected) {
      const removePin = document.createElement("button"); removePin.type = "button"; removePin.className = "alt"; removePin.textContent = "Retirer le PIN";
      removePin.addEventListener("click", async () => {
        if (!confirm("Retirer la protection PIN du dossier « " + category.name + " » ? Ses vidéos redeviendront accessibles publiquement.")) return;
        removePin.disabled = true;
        try {
          const { data, error } = await db.functions.invoke("category-access", { body: { action: "set_pin", categoryId: category.id, pin: "" } });
          if (error || !data?.success) throw new Error(data?.error || error?.message || "Impossible de retirer le PIN.");
          showMessage(categoryMessage, "Protection retirée de « " + category.name + " ».");
          await loadAdminCategories();
        } catch (e) { showMessage(categoryMessage, "Erreur : " + e.message); removePin.disabled = false; }
      });
      pinControls.append(removePin);
    }
    actions.append(publishCategory, rename, empty, remove, permanentRemove);

    const cardHeader = document.createElement("div");
    cardHeader.className = "category-admin-card-head";
    const cardTitle = document.createElement("div");
    cardTitle.className = "category-admin-card-title";
    const visibleName = document.createElement("h3");
    visibleName.textContent = category.name;
    const quickMeta = document.createElement("p");
    quickMeta.className = "category-admin-quick-meta";
    quickMeta.textContent = count.textContent;
    cardTitle.append(visibleName, quickMeta);
    openFolder.classList.add("category-admin-open-quick");
    const categoryOrderControls = document.createElement("div");
    categoryOrderControls.className = "admin-quick-order-controls";
    categoryPositionInput.hidden = adminCategorySort !== "manual" || adminCategoryFilter !== "all";
    categoryPositionButton.hidden = adminCategorySort !== "manual" || adminCategoryFilter !== "all";
    categoryOrderControls.append(orderUp, orderDown, categoryPositionInput, categoryPositionButton);
    cardHeader.append(cardTitle, categoryOrderControls, openFolder);

    const settings = document.createElement("details");
    settings.className = "admin-item-details category-admin-details";
    const settingsSummary = document.createElement("summary");
    settingsSummary.textContent = "⚙ Paramètres et gestion";
    const settingsBody = document.createElement("div");
    settingsBody.className = "admin-item-details-body";
    settingsBody.append(name, hierarchy, metadataControls, coverPreview, coverControls, moveControls, pinControls, actions);
    settings.append(settingsSummary, settingsBody);
    card.append(cardHeader, settings);
    categoryList.append(card);
  }
}

async function uploadCategoryCover(file, provider, progressTarget = categoryMessage) {
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choisis une couverture JPG, PNG ou WebP.");
  if (provider === "cloudinary") {
    const uploaded = await uploadToCloudinary(file, "image", "Envoi de la couverture de catégorie vers Cloudinary…");
    return { cover_url: uploaded.secure_url, cover_provider: "cloudinary", cover_cloudinary_public_id: uploaded.public_id, cover_imagekit_file_id: null };
  }
  showMessage(progressTarget, "Envoi de la couverture du dossier vers ImageKit…");
  const uploaded = await uploadToImageKit(file, progressTarget);
  return { cover_url: uploaded.url, cover_provider: "imagekit", cover_cloudinary_public_id: null, cover_imagekit_file_id: uploaded.fileId };
}

async function persistCategoryCover(categoryId, coverData) {
  const { data, error } = await db.from("video_categories")
    .update(coverData)
    .eq("id", categoryId)
    .select("id,cover_url,cover_provider,cover_imagekit_file_id,cover_cloudinary_public_id")
    .single();
  if (error) throw new Error("Image envoyée, mais Supabase n’a pas confirmé son enregistrement : " + error.message);
  if (!data?.cover_url || data.cover_url !== coverData.cover_url) {
    throw new Error("L’hébergeur a reçu l’image, mais Supabase n’a pas renvoyé la couverture enregistrée. Réessaie depuis le dossier.");
  }
  return data;
}

async function saveCategoryCover(category, fileInput, providerSelect, button) {
  const file = getCroppedCoverFile(fileInput);
  if (!file) { showMessage(categoryMessage, "Choisis d'abord une image pour la couverture."); return; }
  button.disabled = true;
  try {
    showMessage(categoryMessage, "Préparation de la couverture de « " + category.name + " »…");
    const coverData = await uploadCategoryCover(file, providerSelect.value, categoryMessage);
    showMessage(categoryMessage, "Image reçue. Enregistrement et vérification dans Supabase…");
    await persistCategoryCover(category.id, coverData);
    croppedCoverFiles.delete(fileInput);
    fileInput.value = "";
    showMessage(categoryMessage, "Couverture de « " + category.name + " » enregistrée.");
    await loadAdminCategories();
  } catch (error) { showMessage(categoryMessage, "Erreur : " + error.message); }
  finally { button.disabled = false; }
}

categoryForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) { showMessage(categoryMessage, "Indique un nom pour cette catégorie."); return; }
  const parentSelect = document.getElementById("category-parent-id");
  const parentId = parentSelect?.value || null;
  const siblingOrders = categoriesCache
    .filter(item => (item.parent_id || null) === (parentId || null))
    .map(item => Number(item.sort_order) || 0);
  const nextCategorySortOrder = siblingOrders.length ? Math.max(...siblingOrders) + 10 : 10;
  const submit = categoryForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const { data, error } = await db.from("video_categories")
      .insert({ name, parent_id: parentId, sort_order: nextCategorySortOrder, genre: categoryGenreInput?.value.trim() || null, description: categoryDescriptionInput?.value.trim() || null, release_year: categoryReleaseYearInput?.value ? Number(categoryReleaseYearInput.value) : null })
      .select("id,name,parent_id,sort_order,created_at,cover_url,cover_provider,cover_cloudinary_public_id,cover_imagekit_file_id,is_published,is_hidden,genre,description,release_year")
      .single();
    if (error) throw new Error(error.code === "23505" ? "Un dossier de même nom existe déjà à cet emplacement." : error.message);
    categoryNameInput.value = "";
    if (categoryGenreInput) categoryGenreInput.value = "";
    if (categoryDescriptionInput) categoryDescriptionInput.value = "";
    if (categoryReleaseYearInput) categoryReleaseYearInput.value = "";
    activeAdminFolderId = parentId || null;
    if (parentSelect) parentSelect.value = parentId || "";
    const formContext = document.getElementById("category-form-context");
    const createdParent = parentId ? categoriesCache.find(item => item.id === parentId) : null;
    if (formContext) {
      formContext.hidden = !createdParent;
      formContext.textContent = createdParent ? "Nouveau sous-dossier dans : " + getCategoryPath(createdParent) : "";
    }
    const categorySubmit = categoryForm.querySelector('button[type="submit"]');
    if (categorySubmit) categorySubmit.textContent = parentId ? "Créer le sous-dossier" : "Créer la catégorie";
    showMessage(categoryMessage, "Catégorie « " + data.name + " » créée.");
    if (getCroppedCoverFile(categoryCoverFileInput)) {
      try {
        const coverData = await uploadCategoryCover(getCroppedCoverFile(categoryCoverFileInput), categoryCoverProviderSelect?.value || "imagekit", categoryMessage);
        showMessage(categoryMessage, "Image reçue. Enregistrement et vérification dans Supabase…");
        await persistCategoryCover(data.id, coverData);
        showMessage(categoryMessage, "Catégorie « " + data.name + " » créée avec sa couverture.");
      } catch (coverError) { showMessage(categoryMessage, "Catégorie créée, mais sa couverture n'a pas pu être enregistrée : " + coverError.message); }
    }
    if (categoryCoverFileInput) { categoryCoverFileInput.value = ""; croppedCoverFiles.delete(categoryCoverFileInput); }
    await loadAdminCategories();
    if (categorySelect) categorySelect.value = data.id;
  } catch (error) { showMessage(categoryMessage, "Impossible de créer la catégorie : " + error.message); }
  finally { submit.disabled = false; }
});

async function permanentlyDeleteCategory(category, displayedCount, button) {
  const { data: videos, error: listError } = await db.from("videos").select("id,title,provider,cloudinary_public_id,mux_asset_id,playback_url").eq("category_id", category.id);
  if (listError) { showMessage(categoryMessage, "Impossible de lire les vidéos de cette catégorie : " + listError.message); return; }
  const total = videos?.length || 0;
  const childCount = categoriesCache.filter(item => item.parent_id === category.id).length;
  const warning = "SUPPRESSION DÉFINITIVE\n\nLe dossier « " + category.name + " » et ses " + total +
    " vidéo(s) directes vont être supprimés de Zeno Video. Cette action est irréversible.\n\n" +
    childCount + " sous-dossier(s) seront conservés et replacés dans la bibliothèque principale ; leurs vidéos ne seront pas supprimées.\n\n" +
    "Cloudinary, Mux et Cloudflare R2 seront sollicités lorsque leurs connexions sont disponibles. Pour les autres hébergeurs, seules les fiches Zeno Video seront supprimées ; les fichiers distants resteront chez leur hébergeur.\n\nContinuer ?";
  if (!confirm(warning)) return;
  button.disabled = true;
  const categoryButtons = categoryList.querySelectorAll("button");
  categoryButtons.forEach(item => item.disabled = true);
  let removed = 0;
  try {
    const configResult = await db.functions.invoke("delete-video-permanently", { body: { checkOnly: true } });
    const deletionConfig = configResult.data || {};
    for (const video of videos || []) {
      const provider = String(video.provider || "cloudinary").toLowerCase();
      const canDeleteRemote = (provider === "cloudinary" && Boolean(deletionConfig.cloudinary && video.cloudinary_public_id)) ||
        (provider === "mux" && Boolean(deletionConfig.mux && video.mux_asset_id)) ||
        (provider === "r2" && Boolean(deletionConfig.r2 && video.playback_url));
      showMessage(categoryMessage, "Suppression de la vidéo " + (removed + 1) + "/" + total + " : " + video.title + "…");
      const { data, error } = await db.functions.invoke("delete-video-permanently", { body: { videoId: video.id, deleteVideoAsset: canDeleteRemote } });
      if (error || !data?.success) {
        let details = data?.error || error?.message || "La suppression n'a pas été confirmée.";
        try { if (error?.context && typeof error.context.json === "function") { const payload = await error.context.json(); details = payload.error || payload.message || details; } } catch {}
        throw new Error("Arrêt après " + removed + "/" + total + " vidéo(s). Échec sur « " + video.title + " » : " + details);
      }
      removed++;
    }
    showMessage(categoryMessage, "Suppression du dossier et de sa couverture…");
    const { data: categoryResult, error: categoryError } = await db.functions.invoke("delete-video-permanently", { body: { categoryId: category.id } });
    if (categoryError || !categoryResult?.success) throw new Error(categoryResult?.error || categoryError?.message || "Impossible de supprimer le dossier après le traitement de ses vidéos.");
    showMessage(categoryMessage, "✓ " + categoryResult.message);
    await loadAdminCategories();
    await loadAdminVideos();
  } catch (error) {
    showMessage(categoryMessage, error.message + " Le dossier est conservé pour permettre de reprendre la suppression.");
    await loadAdminCategories();
    await loadAdminVideos();
  } finally {
    categoryButtons.forEach(item => item.disabled = false);
    button.disabled = false;
  }
}

function getNextVideoSortOrder(categoryId, excludedVideoId = null) {
  const currentOrders = adminVideosCache
    .filter(video =>
      video.id !== excludedVideoId &&
      isVideoInAdminCategory(video) &&
      (video.category_id || null) === (categoryId || null)
    )
    .map(video => Number(video.sort_order) || 0);
  return currentOrders.length ? Math.min(...currentOrders) - 10 : 10;
}

async function saveVideoOrder(orderedVideos) {
  showMessage(videoMessage, "Enregistrement du nouvel ordre d’affichage…");
  const results = await Promise.all(orderedVideos.map((video, index) =>
    db.from("videos")
      .update({ sort_order: (index + 1) * 10 })
      .eq("id", video.id)
  ));
  const failed = results.find(result => result.error);
  if (failed) {
    showMessage(videoMessage, "L’ordre n’a pas pu être entièrement enregistré : " + failed.error.message);
    await loadAdminVideos();
    return;
  }
  showMessage(videoMessage, "Nouvel ordre d’affichage enregistré. Le site public sera actualisé automatiquement.");
  await loadAdminVideos();
}

async function moveVideoToPosition(video, requestedPosition, button) {
  const siblings = adminVideosCache
    .filter(item => isVideoInAdminCategory(item) && (item.category_id || null) === (video.category_id || null))
    .sort((a,b) => (Number(a.sort_order)||0) - (Number(b.sort_order)||0) || (Date.parse(b.created_at || "") || 0) - (Date.parse(a.created_at || "") || 0));
  const position = Number(requestedPosition);
  const currentIndex = siblings.findIndex(item => item.id === video.id);
  if (currentIndex < 0) return;
  if (!Number.isInteger(position) || position < 1 || position > siblings.length) {
    showMessage(videoMessage, "Indique une position comprise entre 1 et " + siblings.length + " dans ce dossier.");
    return;
  }
  if (currentIndex === position - 1) {
    showMessage(videoMessage, "Cette vidéo est déjà à cette position.");
    return;
  }
  const [selected] = siblings.splice(currentIndex, 1);
  siblings.splice(position - 1, 0, selected);
  button.disabled = true;
  await saveVideoOrder(siblings);
}

async function saveVideoCategory(video, select, button) {
  button.disabled = true;
  const nextCategoryId = select.value || null;
  const nextSortOrder = nextCategoryId === (video.category_id || null)
    ? Number(video.sort_order)
    : getNextVideoSortOrder(nextCategoryId, video.id);
  const { error } = await db.from("videos")
    .update({
      category_id: nextCategoryId,
      sort_order: nextSortOrder
    })
    .eq("id", video.id);
  button.disabled = false;
  if (error) {
    showMessage(videoMessage, "Impossible de déplacer cette vidéo : " + error.message);
    return;
  }
  showMessage(videoMessage, "Catégorie de « " + video.title + " » mise à jour.");
  await loadAdminCategories();
  await loadAdminVideos();
}

// Les titres sont numérotés selon sort_order, indépendamment du filtre d'affichage actif.
async function renameCategoryVideosByPosition(category, button) {
  const orderedVideos = adminVideosCache
    .filter(video => video.category_id === category.id)
    .sort((a, b) =>
      (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) ||
      (Date.parse(b.created_at || "") || 0) - (Date.parse(a.created_at || "") || 0)
    );
  if (!orderedVideos.length) {
    showMessage(videoMessage, "Ce dossier ne contient aucune vidéo à renommer.");
    return;
  }

  const lastEpisode = String(orderedVideos.length).padStart(2, "0");
  const confirmed = window.confirm(
    "Renommer les " + orderedVideos.length + " vidéos de « " + category.name +
    " » selon leur ordre actuel ?\\n\\n" +
    "Les titres deviendront « Épisode 01 » jusqu'à « Épisode " + lastEpisode +
    " ». Les fichiers, couvertures, liens et positions ne seront pas modifiés."
  );
  if (!confirmed) return;

  button.disabled = true;
  let renamed = 0;
  try {
    for (let index = 0; index < orderedVideos.length; index++) {
      const episodeTitle = "Épisode " + String(index + 1).padStart(2, "0");
      const { error } = await db.from("videos")
        .update({ title: episodeTitle })
        .eq("id", orderedVideos[index].id);
      if (error) {
        throw new Error("Arrêt après " + renamed + "/" + orderedVideos.length +
          " vidéo(s). Échec sur la position " + (index + 1) + " : " + error.message);
      }
      renamed++;
    }
    await loadAdminVideos();
    showMessage(videoMessage, "✓ " + renamed + " titre(s) renommé(s) selon l'ordre du dossier.");
  } catch (error) {
    await loadAdminVideos();
    showMessage(videoMessage, "Renommage incomplet : " + error.message);
  } finally {
    button.disabled = false;
  }
}

async function loadAdminVideos() {
  showMessage(videoMessage, "Chargement des vidéos...");
  videoList.innerHTML = "";

  const { data: videos, error } = await db
    .from("videos")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    showMessage(videoMessage, "Impossible d'actualiser la liste : " + error.message);
    return;
  }

  // Toutes les fiches vidéo restent accessibles dans l'administration, y compris
  // les épisodes liés à une annonce vidéo qui attendent encore leur publication.
  const libraryVideos = videos;

  adminVideosCache = videos;
  renderCategoryManager();
  showMessage(videoMessage, "");
  adminCount.textContent = libraryVideos.length + " vidéo(s)";

  const totalViews = libraryVideos.reduce((sum, video) => sum + Number(video.views || 0), 0);
  const totalDownloads = libraryVideos.reduce((sum, video) => sum + Number(video.downloads || 0), 0);
  document.getElementById("stat-total").textContent = libraryVideos.length.toLocaleString("fr-FR");
  document.getElementById("stat-published").textContent = libraryVideos.filter(video => video.is_published).length.toLocaleString("fr-FR");
  document.getElementById("stat-views").textContent = totalViews.toLocaleString("fr-FR");
  document.getElementById("stat-downloads").textContent = totalDownloads.toLocaleString("fr-FR");

  if (activeAdminCategoryId && !categoriesCache.some(category => category.id === activeAdminCategoryId)) activeAdminCategoryId = null;
  const currentCategory = categoriesCache.find(category => category.id === activeAdminCategoryId) || null;
  let visibleVideos = currentCategory
    ? libraryVideos.filter(video => video.category_id === currentCategory.id && isVideoInAdminCategory(video))
    : libraryVideos.filter(video => !video.category_id || Boolean(video.announcement_id));
  if (adminVideoFilter === "published") visibleVideos = visibleVideos.filter(video => video.is_published);
  if (adminVideoFilter === "draft") visibleVideos = visibleVideos.filter(video => !video.is_published);
  if (adminVideoFilter === "announcements") visibleVideos = visibleVideos.filter(video => Boolean(video.announcement_id));
  if (adminVideoSort === "title-asc") visibleVideos.sort((a, b) => a.title.localeCompare(b.title, "fr"));
  else if (adminVideoSort === "title-desc") visibleVideos.sort((a, b) => b.title.localeCompare(a.title, "fr"));
  else if (adminVideoSort === "newest") visibleVideos.sort((a, b) => (Date.parse(b.created_at || "") || 0) - (Date.parse(a.created_at || "") || 0));
  else if (adminVideoSort === "oldest") visibleVideos.sort((a, b) => (Date.parse(a.created_at || "") || 0) - (Date.parse(b.created_at || "") || 0));
  else if (adminVideoSort === "views") visibleVideos.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
  else visibleVideos.sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) || (Date.parse(b.created_at || "") || 0) - (Date.parse(a.created_at || "") || 0));

  if (currentCategory) {
    const navigation = document.createElement("div");
    navigation.className = "category-navigation";
    const back = document.createElement("button");
    back.type = "button";
    back.className = "alt category-back";
    back.textContent = "← Retour aux dossiers";
    back.addEventListener("click", async () => {
      activeAdminCategoryId = null;
      const returnFolderId = activeAdminFolderReturnId;
      activeAdminFolderReturnId = null;
      window.dispatchEvent(new Event("zeno:admin-show-categories"));
      await loadAdminVideos();
      scrollToAdminFolder(returnFolderId);
    });
    const heading = document.createElement("h3");
    heading.textContent = currentCategory.name + " · " + visibleVideos.length + (visibleVideos.length > 1 ? " vidéos" : " vidéo");
    navigation.append(back, heading);
    navigation.append(buildAdminFolderBreadcrumbs(currentCategory.id, folderId => {
      activeAdminFolderId = folderId;
      activeAdminCategoryId = null;
      activeAdminFolderReturnId = null;
      window.dispatchEvent(new Event("zeno:admin-show-categories"));
      renderCategoryManager();
      categoryList.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    if (visibleVideos.length > 1) {
      const reverseOrderButton = document.createElement("button");
      reverseOrderButton.type = "button";
      reverseOrderButton.className = "alt category-reverse-order";
      reverseOrderButton.textContent = "↕ Renverser l’ordre complet";
      reverseOrderButton.setAttribute(
        "aria-label",
        "Renverser l’ordre des " + visibleVideos.length + " vidéos du dossier " + currentCategory.name
      );
      reverseOrderButton.addEventListener("click", async () => {
        const confirmed = window.confirm(
          "Renverser l’ordre des " + visibleVideos.length + " vidéos de « " + currentCategory.name +
          " » ?\n\nLa première vidéo deviendra la dernière et inversement. Les autres dossiers ne seront pas modifiés."
        );
        if (!confirmed) return;
        reverseOrderButton.disabled = true;
        await saveVideoOrder([...visibleVideos].reverse());
      });
      navigation.append(reverseOrderButton);
    }

    const categoryVideoCount = adminVideosCache.filter(video => video.category_id === currentCategory.id).length;
    if (categoryVideoCount > 0) {
      const renameTitlesButton = document.createElement("button");
      renameTitlesButton.type = "button";
      renameTitlesButton.className = "alt category-reverse-order";
      renameTitlesButton.textContent = "🔢 Renommer selon l'ordre";
      renameTitlesButton.setAttribute(
        "aria-label",
        "Renommer les vidéos de " + currentCategory.name + " selon leur position"
      );
      renameTitlesButton.addEventListener("click", () =>
        renameCategoryVideosByPosition(currentCategory, renameTitlesButton)
      );
      navigation.append(renameTitlesButton);
    }
    videoList.append(navigation);
  } else {
    const heading = document.createElement("p");
    heading.className = "category-list-hint";
    heading.textContent = "Vidéos sans dossier et vidéos liées aux annonces · ouvre un dossier pour consulter les vidéos classées.";
    videoList.append(heading);
  }

  const videoToolbar = document.createElement("div");
  videoToolbar.className = "admin-list-toolbar";
  videoToolbar.append(
    createAdminSelect("Filtrer", [
      { value: "all", label: "Toutes les vidéos" },
      { value: "published", label: "Publiées" },
      { value: "draft", label: "Non publiées" },
      { value: "announcements", label: "Liées à une annonce" }
    ], adminVideoFilter, value => { adminVideoFilter = value; loadAdminVideos(); }),
    createAdminSelect("Trier", [
      { value: "manual", label: "Ordre personnalisé" },
      { value: "title-asc", label: "Titre A → Z" },
      { value: "title-desc", label: "Titre Z → A" },
      { value: "newest", label: "Plus récentes" },
      { value: "oldest", label: "Plus anciennes" },
      { value: "views", label: "Plus de lectures" }
    ], adminVideoSort, value => { adminVideoSort = value; loadAdminVideos(); })
  );
  videoList.append(videoToolbar);
  adminCount.textContent = visibleVideos.length + " vidéo(s) affichée(s)";
  if (visibleVideos.length === 0) {
    const message = document.createElement("p");
    message.className = "cover-help";
    message.textContent = currentCategory ? "Ce dossier ne contient encore aucune vidéo." : "Aucune vidéo sans catégorie. Ouvre un dossier pour consulter les vidéos classées.";
    videoList.append(message);
    return;
  }

  for (const video of visibleVideos) {
    const card = document.createElement("article");
    card.className = "admin-video";
    card.id = "admin-video-item-" + video.id;

    const title = document.createElement("h3");
    title.textContent = video.title;

    const description = document.createElement("p");
    description.textContent = video.description || "Sans description";

    const views = document.createElement("p");
    views.textContent = "Lectures démarrées : " + Number(video.views || 0).toLocaleString("fr-FR");

    const downloads = document.createElement("p");
    downloads.textContent = "Téléchargements lancés : " + Number(video.downloads || 0).toLocaleString("fr-FR");

    const status = document.createElement("p");
    status.textContent = video.provider === "mux" && video.mux_status !== "ready"
      ? "Statut : " + (video.mux_status === "errored" ? "Erreur de traitement Mux" : video.mux_status === "upload_failed" ? "Échec de l'envoi Mux" : "Traitement Mux en cours")
      : video.is_published ? "Statut : Publiée" : "Statut : Non publiée";

    const categoryLabel = document.createElement("p");
    const videoCategory = categoriesCache.find(category => category.id === video.category_id);
    categoryLabel.textContent = videoCategory
      ? "Catégorie : " + getCategoryPath(videoCategory)
      : (video.announcement_id ? "Annonce liée · hors dossier" : "Aucune catégorie");
    const categoryControls = document.createElement("div");
    categoryControls.className = "category-video-controls";
    if (isVideoInAdminCategory(video)) {
    const categoryMoveSelect = document.createElement("select");
    categoryMoveSelect.setAttribute("aria-label", "Déplacer " + video.title + " vers une catégorie");
    const noCategoryOption = document.createElement("option");
    noCategoryOption.value = "";
    noCategoryOption.textContent = "Aucune catégorie";
    categoryMoveSelect.append(noCategoryOption);
    for (const category of categoriesCache) {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = getCategoryPath(category);
      categoryMoveSelect.append(option);
    }
    categoryMoveSelect.value = video.category_id || "";
    const moveButton = document.createElement("button");
    moveButton.type = "button";
    moveButton.className = "alt";
    moveButton.textContent = "Déplacer";
    moveButton.addEventListener("click", () => saveVideoCategory(video, categoryMoveSelect, moveButton));
    categoryControls.append(categoryMoveSelect, moveButton);
    }

    const sortableVideos = visibleVideos.filter(item => isVideoInAdminCategory(item));
    const videoOrderIndex = sortableVideos.findIndex(item => item.id === video.id);
    let orderControls = null;
    if (isVideoInAdminCategory(video) && videoOrderIndex !== -1 && adminVideoSort === "manual" && adminVideoFilter === "all") {
      orderControls = document.createElement("div");
      orderControls.className = "video-order-controls";
      const orderLabel = document.createElement("span");
      orderLabel.textContent = "Ordre public";
      const moveUp = document.createElement("button");
      moveUp.type = "button";
      moveUp.className = "alt";
      moveUp.textContent = "↑";
      moveUp.disabled = videoOrderIndex === 0;
      moveUp.setAttribute("aria-label", "Monter " + video.title + " dans l’ordre public");
      moveUp.addEventListener("click", async () => {
        const reordered = [...sortableVideos];
        [reordered[videoOrderIndex - 1], reordered[videoOrderIndex]] =
          [reordered[videoOrderIndex], reordered[videoOrderIndex - 1]];
        moveUp.disabled = true;
        moveDown.disabled = true;
        await saveVideoOrder(reordered);
      });
      const moveDown = document.createElement("button");
      moveDown.type = "button";
      moveDown.className = "alt";
      moveDown.textContent = "↓";
      moveDown.disabled = videoOrderIndex === sortableVideos.length - 1;
      moveDown.setAttribute("aria-label", "Descendre " + video.title + " dans l’ordre public");
      moveDown.addEventListener("click", async () => {
        const reordered = [...sortableVideos];
        [reordered[videoOrderIndex], reordered[videoOrderIndex + 1]] =
          [reordered[videoOrderIndex + 1], reordered[videoOrderIndex]];
        moveUp.disabled = true;
        moveDown.disabled = true;
        await saveVideoOrder(reordered);
      });
      const videoPositionInput = document.createElement("input");
      videoPositionInput.type = "number";
      videoPositionInput.min = "1";
      videoPositionInput.max = String(sortableVideos.length);
      videoPositionInput.step = "1";
      videoPositionInput.value = String(videoOrderIndex + 1);
      videoPositionInput.inputMode = "numeric";
      videoPositionInput.className = "video-position-input";
      videoPositionInput.setAttribute("aria-label", "Position de " + video.title);
      videoPositionInput.title = "Position parmi les vidéos de ce même dossier";
      videoPositionInput.style.width = "76px";
      const videoPositionButton = document.createElement("button");
      videoPositionButton.type = "button";
      videoPositionButton.className = "alt";
      videoPositionButton.textContent = "Déplacer à";
      videoPositionButton.title = "Déplacer directement cette vidéo à la position saisie";
      videoPositionButton.addEventListener("click", async () => {
        videoPositionButton.disabled = true;
        try { await moveVideoToPosition(video, videoPositionInput.value, videoPositionButton); }
        finally { videoPositionButton.disabled = false; }
      });
      videoPositionInput.addEventListener("keydown", event => {
        if (event.key === "Enter") { event.preventDefault(); videoPositionButton.click(); }
      });
      orderControls.append(orderLabel, moveUp, moveDown, videoPositionInput, videoPositionButton);
    }

    const providerLabel = document.createElement("p");
    const providerNames = { cloudinary: "Cloudinary", vioo: "Vioo", dropbox: "Dropbox", onedrive: "OneDrive", deepstorage: "DeepStorage", mux: "Mux", bunny: "Bunny Stream", r2: "Cloudflare R2" };
    providerLabel.textContent = "Hébergeur : " + (providerNames[video.provider] || "Cloudinary");

    const actions = document.createElement("div");
    actions.className = "admin-actions";

    const editButton = document.createElement("button");
    editButton.textContent = "Modifier";
    editButton.addEventListener("click", () => editVideo(video));

    const publishButton = document.createElement("button");
    publishButton.className = "alt";
    publishButton.textContent = video.is_published ? "Dépublier" : "Publier";
    publishButton.disabled = video.provider === "mux" && video.mux_status !== "ready";
    publishButton.addEventListener("click", () => togglePublication(video));

    const deleteButton = document.createElement("button");
    deleteButton.className = "alt";
    deleteButton.textContent = "Supprimer + couverture";
    deleteButton.addEventListener("click", () => deleteVideo(video));

    const resetStatsButton = document.createElement("button");
    resetStatsButton.className = "danger";
    resetStatsButton.textContent = "Réinitialiser les compteurs";
    resetStatsButton.addEventListener("click", () => resetVideoStatistics(video.id, video.title));

    const permanentDeleteButton = document.createElement("button");
    permanentDeleteButton.className = "danger";
    permanentDeleteButton.textContent = "Supprimer vidéo + couverture";
    permanentDeleteButton.addEventListener("click", () => permanentlyDeleteVideo(video));

    actions.append(editButton, publishButton, deleteButton, resetStatsButton);
    if (video.provider === "mux" && video.mux_status === "ready") {
      const muxDownloadButton = document.createElement("button");
      muxDownloadButton.className = "alt";
      if (video.download_url) {
        muxDownloadButton.textContent = "Téléchargement activé";
        muxDownloadButton.disabled = true;
      } else if (muxDownloadsPreparing.has(video.id)) {
        muxDownloadButton.textContent = "MP4 en préparation…";
        muxDownloadButton.disabled = true;
      } else {
        muxDownloadButton.textContent = "Activer téléchargement MP4";
        muxDownloadButton.addEventListener("click", () => prepareMuxDownload(video, muxDownloadButton));
      }
      actions.append(muxDownloadButton);
    }
    if (["cloudinary", "mux", "r2"].includes(video.provider || "cloudinary") &&
        ((video.provider || "cloudinary") !== "mux" || Boolean(video.mux_asset_id)) &&
        ((video.provider || "cloudinary") !== "r2" || Boolean(video.playback_url))) {
      actions.append(permanentDeleteButton);
    }
    const quickHeader = document.createElement("div");
    quickHeader.className = "admin-video-quick-head";
    const quickInfo = document.createElement("div");
    quickInfo.className = "admin-video-quick-info";
    const quickStatus = document.createElement("span");
    quickStatus.className = "admin-video-quick-status";
    quickStatus.textContent = video.is_published ? "Publiée" : "Non publiée";
    if (video.announcement_id) {
      const linkedAnnouncement = announcementsCache.find(item => item.id === video.announcement_id);
      quickStatus.textContent = linkedAnnouncement?.media_type === "video"
        ? (video.is_published ? "Annonce remplacée" : "À publier · annonce liée")
        : "Annonce liée";
    }
    quickInfo.append(title, quickStatus);
    const quickCategory = document.createElement("p");
    quickCategory.className = "category-admin-quick-meta";
    quickCategory.textContent = videoCategory ? getCategoryPath(videoCategory) : (video.announcement_id ? "Vidéo liée à une annonce" : "Sans dossier");
    if (orderControls) quickHeader.append(orderControls);
    quickHeader.append(quickInfo, quickCategory);

    const settings = document.createElement("details");
    settings.className = "admin-item-details video-admin-details";
    const settingsSummary = document.createElement("summary");
    settingsSummary.textContent = "⚙ Gérer cette vidéo";
    const settingsBody = document.createElement("div");
    settingsBody.className = "admin-item-details-body";
    settingsBody.append(description, views, downloads, status, categoryLabel, categoryControls);
    settingsBody.append(providerLabel, actions);
    settings.append(settingsSummary, settingsBody);
    card.append(quickHeader, settings);
    videoList.append(card);
  }
}

function editVideo(video) {
  editingId = video.id;
  editingVideo = video;
  if (subtitleDisplayModeSelect) subtitleDisplayModeSelect.value = video.subtitle_vtt ? "external" : video.subtitle_label === "Français intégrés" ? "integrated" : "none";
  categorySelect.value = video.category_id || "";
  announcementSelect.value = video.announcement_id || "";
  videoFormat = video.format || "mp4";
  currentThumbnailUrl = video.thumbnail_url || null;
  providerSelect.value = video.provider || "cloudinary";
  oneDriveDownloadUrlInput.value = "";

  document.getElementById("video-name").value = video.title;
  document.getElementById("video-description").value = video.description || "";
  cloudinaryIdInput.value = video.cloudinary_public_id || "";

  if (providerSelect.value === "vioo") {
    viooIdInput.value = video.playback_url || "";
    viooThumbnailInput.value = video.thumbnail_url || "";
    dropboxUrlInput.value = "";
  } else if (providerSelect.value === "dropbox") {
    dropboxUrlInput.value = (video.playback_url || "").replace(/([?&])raw=1(&|$)/, "$1dl=0$2").replace(/[?&]$/, "");
    viooIdInput.value = "";
    viooThumbnailInput.value = "";
    oneDriveUrlInput.value = "";
  } else if (providerSelect.value === "onedrive") {
    oneDriveUrlInput.value = video.playback_url || "";
    oneDriveDownloadUrlInput.value = video.download_url || "";
    refreshOneDriveHelper();
    viooIdInput.value = "";
    viooThumbnailInput.value = "";
    dropboxUrlInput.value = "";
  } else if (providerSelect.value === "bunny") {
    const bunnyMatch = String(video.playback_url || "").match(/\/embed\/\d+\/([^/?#]+)/);
    bunnyVideoIdInput.value = bunnyMatch ? decodeURIComponent(bunnyMatch[1]) : "";
    bunnyDownloadUrlInput.value = video.download_url || "";
    viooIdInput.value = "";
    viooThumbnailInput.value = "";
    dropboxUrlInput.value = "";
    oneDriveUrlInput.value = "";
  } else {
    bunnyVideoIdInput.value = "";
    bunnyDownloadUrlInput.value = "";
    viooIdInput.value = "";
    viooThumbnailInput.value = "";
    dropboxUrlInput.value = "";
    oneDriveUrlInput.value = "";
  }

  if (currentThumbnailUrl) {
    displayCoverPreview(currentThumbnailUrl, "Couverture actuellement enregistrée");
  } else {
    clearCoverPreview();
  }
  updateProviderFields();

  document.getElementById("form-title").textContent = "Modifier la vidéo";
  saveButton.textContent = "Enregistrer les modifications";
  cancelEditButton.classList.remove("admin-hidden");

  videoFileInput.value = "";
  videoFileInput.disabled = true;
  coverFileInput.value = "";
  coverFileInput.disabled = false;
  videoForm.scrollIntoView({ behavior: "smooth" });
}

async function convertJpegToPng(file) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Le fichier choisi n'est pas reconnu comme une image.");
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Impossible de lire cette couverture. Essaie une image PNG ou WebP.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close?.();
    throw new Error("La conversion de la couverture n'est pas disponible sur ce navigateur.");
  }

  context.drawImage(bitmap, 0, 0);
  bitmap.close?.();

  const pngBlob = await new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("La conversion de la couverture en PNG a échoué.")), "image/png");
  });

  if (pngBlob.type !== "image/png") {
    throw new Error("Le navigateur n'a pas pu produire une image PNG.");
  }

  return pngBlob;
}

function wait(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function waitForOnlineConnection() {
  if (navigator.onLine) return Promise.resolve();
  showMessage(videoMessage, "Connexion coupée : le transfert attend le retour du réseau…");
  return new Promise(resolve => {
    window.addEventListener("online", resolve, { once: true });
  });
}

function uploadChunkToCloudinary(file, start, end, uploadId, chunkNumber, chunkCount) {
  const chunk = file.slice(start, end + 1);
  const uploadData = new FormData();
  uploadData.append("file", chunk, file.name);
  uploadData.append("upload_preset", CLOUDINARY_VIDEO_UPLOAD_PRESET);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`);
    xhr.timeout = 900000;
    xhr.setRequestHeader("X-Unique-Upload-Id", uploadId);
    xhr.setRequestHeader("Content-Range", `bytes ${start}-${end}/${file.size}`);

    xhr.upload.addEventListener("progress", event => {
      if (event.lengthComputable) {
        const totalSent = start + event.loaded;
        const percent = Math.min(100, Math.round((totalSent / file.size) * 100));
        showMessage(videoMessage, `Envoi Cloudinary par morceaux : ${percent}% · morceau ${chunkNumber}/${chunkCount}`);
      }
    });

    xhr.addEventListener("load", () => {
      let result;
      try {
        result = JSON.parse(xhr.responseText || "{}");
      } catch {
        reject(new Error("Réponse illisible de Cloudinary (HTTP " + xhr.status + ")."));
        return;
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const error = new Error(result.error?.message || "Cloudinary a refusé le morceau (HTTP " + xhr.status + ").");
        error.status = xhr.status;
        reject(error);
        return;
      }
      resolve(result);
    });

    xhr.addEventListener("error", () => reject(new Error("Connexion interrompue pendant le transfert du morceau.")));
    xhr.addEventListener("timeout", () => reject(new Error("Le transfert de ce morceau a dépassé 15 minutes.")));
    xhr.addEventListener("abort", () => reject(new Error("Envoi du morceau annulé.")));
    xhr.send(uploadData);
  });
}

async function uploadVideoInChunks(file) {
  const chunkSize = 6 * 1024 * 1024;
  const chunkCount = Math.ceil(file.size / chunkSize);
  const uploadId = crypto.randomUUID
    ? crypto.randomUUID()
    : "zeno-" + Date.now() + "-" + Math.random().toString(16).slice(2);

  let finalResponse = null;

  for (let index = 0; index < chunkCount; index++) {
    const start = index * chunkSize;
    const end = Math.min(start + chunkSize, file.size) - 1;
    let lastError = null;
    let uploadedChunk = null;

    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        showMessage(
          videoMessage,
          `Envoi Cloudinary : morceau ${index + 1}/${chunkCount} · tentative ${attempt}/5`
        );
        uploadedChunk = await uploadChunkToCloudinary(
          file, start, end, uploadId, index + 1, chunkCount
        );
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
        const retryable = !error.status || error.status === 420 || error.status >= 500;
        if (!retryable || attempt === 5) break;
        showMessage(
          videoMessage,
          `Connexion instable : nouvelle tentative du morceau ${index + 1}/${chunkCount}…`
        );
        if (!navigator.onLine) {
          await waitForOnlineConnection();
        } else {
          await wait(Math.min(1500 * (2 ** (attempt - 1)), 15000));
        }
      }
    }

    if (lastError) {
      throw new Error(
        `Le morceau ${index + 1}/${chunkCount} n'a pas pu être envoyé après 5 tentatives. ` +
        `Vérifie ta connexion puis relance l'envoi. Détail : ${lastError.message}`
      );
    }

    if (index === chunkCount - 1) {
      finalResponse = uploadedChunk;
    }
  }

  if (!finalResponse?.secure_url || !finalResponse?.public_id) {
    throw new Error("Cloudinary n'a pas confirmé la fin de l'envoi complet. Aucune vidéo ne sera enregistrée dans Supabase.");
  }

  return finalResponse;
}

async function compressVideoTo480p(file) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream || !AudioContextClass) {
    throw new Error("La compression 480p n'est pas prise en charge par ce navigateur. Choisis « Qualité originale » pour continuer.");
  }

  const video = document.createElement("video");
  const sourceUrl = URL.createObjectURL(file);
  video.preload = "auto";
  video.playsInline = true;
  video.src = sourceUrl;
  video.style.position = "fixed";
  video.style.left = "-10000px";
  video.style.top = "0";
  video.style.width = "2px";
  video.style.height = "2px";
  document.body.appendChild(video);

  let audioContext = null;
  let canvasStream = null;
  let recorder = null;

  try {
    await new Promise((resolve, reject) => {
      video.addEventListener("loadedmetadata", resolve, { once: true });
      video.addEventListener("error", () => reject(new Error("Impossible de lire cette vidéo pour la compression.")), { once: true });
      video.load();
    });

    const originalWidth = video.videoWidth;
    const originalHeight = video.videoHeight;
    if (!originalWidth || !originalHeight) {
      throw new Error("Les dimensions de la vidéo n'ont pas pu être lues.");
    }

    const longestSide = Math.max(originalWidth, originalHeight);
    if (longestSide <= 854) {
      showMessage(videoMessage, "Cette vidéo est déjà en 480p ou moins. Envoi du fichier original…");
      return file;
    }

    const ratio = 854 / longestSide;
    const width = Math.max(2, Math.floor((originalWidth * ratio) / 2) * 2);
    const height = Math.max(2, Math.floor((originalHeight * ratio) / 2) * 2);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Le traitement vidéo n'est pas disponible sur ce téléphone.");

    audioContext = new AudioContextClass();
    const audioSource = audioContext.createMediaElementSource(video);
    const audioDestination = audioContext.createMediaStreamDestination();
    audioSource.connect(audioDestination);
    await audioContext.resume();

    canvasStream = canvas.captureStream(24);
    audioDestination.stream.getAudioTracks().forEach(track => canvasStream.addTrack(track));

    const mimeCandidates = [
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9,opus",
      "video/webm"
    ];
    const mimeType = mimeCandidates.find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error("Ce navigateur ne propose pas de format vidéo compatible pour la compression 480p.");

    const chunks = [];
    recorder = new MediaRecorder(canvasStream, {
      mimeType,
      videoBitsPerSecond: 700000,
      audioBitsPerSecond: 96000
    });

    const recordingFinished = new Promise((resolve, reject) => {
      recorder.addEventListener("dataavailable", event => {
        if (event.data && event.data.size) chunks.push(event.data);
      });
      recorder.addEventListener("error", event => reject(event.error || new Error("Erreur pendant la compression vidéo.")), { once: true });
      recorder.addEventListener("stop", resolve, { once: true });
    });

    let animationFrame = 0;
    const drawFrame = () => {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        context.drawImage(video, 0, 0, width, height);
      }
      if (!video.ended && !video.paused) {
        animationFrame = requestAnimationFrame(drawFrame);
      }
    };

    video.addEventListener("timeupdate", () => {
      if (video.duration) {
        const percent = Math.min(100, Math.round((video.currentTime / video.duration) * 100));
        showMessage(videoMessage, `Compression locale en 480p : ${percent}% · ${width}×${height}`);
      }
    });

    video.addEventListener("ended", () => {
      if (recorder && recorder.state !== "inactive") recorder.stop();
    }, { once: true });

    await video.play();
    recorder.start(1000);
    drawFrame();
    await recordingFinished;
    cancelAnimationFrame(animationFrame);

    const blob = new Blob(chunks, { type: recorder.mimeType || mimeType });
    if (!blob.size) throw new Error("La compression n'a produit aucun fichier.");
    const outputName = file.name.replace(/\.[^.]+$/, "") + "-480p.webm";
    const compressedFile = new File([blob], outputName, { type: blob.type || "video/webm", lastModified: Date.now() });

    showMessage(
      videoMessage,
      `Compression terminée : ${formatFileSize(file.size)} → ${formatFileSize(compressedFile.size)}. Préparation de l'envoi…`
    );
    return compressedFile;
  } catch (error) {
    if (recorder && recorder.state !== "inactive") {
      try { recorder.stop(); } catch {}
    }
    throw error;
  } finally {
    if (canvasStream) canvasStream.getTracks().forEach(track => track.stop());
    if (audioContext) {
      try { await audioContext.close(); } catch {}
    }
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
    URL.revokeObjectURL(sourceUrl);
  }
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return "taille inconnue";
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " Ko";
  return (bytes / (1024 * 1024)).toFixed(1) + " Mo";
}

async function uploadToCloudinary(file, resourceType, progressMessage) {
  const targetMessage = progressMessage || videoMessage;
  if (resourceType === "video" && file.size > 6 * 1024 * 1024) {
    return await uploadVideoInChunks(file);
  }

  const uploadData = new FormData();
  if (resourceType === "image") {
    const pngBlob = await convertJpegToPng(file);
    uploadData.append("file", pngBlob, "zeno-cover.png");
    showMessage(targetMessage, "Couverture convertie en PNG. Envoi vers Cloudinary...");
  } else {
    uploadData.append("file", file, file.name);
  }
  uploadData.append(
    "upload_preset",
    resourceType === "image" ? CLOUDINARY_IMAGE_UPLOAD_PRESET : CLOUDINARY_VIDEO_UPLOAD_PRESET
  );

  return await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const label = resourceType === "video" ? "vidéo" : "couverture PNG";
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`);
    xhr.timeout = 900000;

    xhr.upload.addEventListener("progress", event => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        showMessage(targetMessage, `Envoi de la ${label} vers Cloudinary : ${percent}%`);
      } else {
        showMessage(targetMessage, `Envoi de la ${label} vers Cloudinary en cours…`);
      }
    });

    xhr.addEventListener("load", () => {
      let uploaded;
      try {
        uploaded = JSON.parse(xhr.responseText || "{}");
      } catch {
        reject(new Error("Réponse illisible de Cloudinary (HTTP " + xhr.status + ")."));
        return;
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(uploaded.error?.message || "Cloudinary a refusé le fichier (HTTP " + xhr.status + ")."));
        return;
      }
      if (!uploaded.secure_url || !uploaded.public_id) {
        reject(new Error("Cloudinary n'a pas renvoyé l'URL sécurisée attendue."));
        return;
      }
      resolve(uploaded);
    });

    xhr.addEventListener("error", () => reject(new Error("Connexion interrompue pendant l'envoi vers Cloudinary.")));
    xhr.addEventListener("timeout", () => reject(new Error("L'envoi vers Cloudinary a dépassé 15 minutes.")));
    xhr.addEventListener("abort", () => reject(new Error("Envoi vers Cloudinary annulé.")));
    xhr.send(uploadData);
  });
}

async function uploadToImageKit(file, progressTarget = videoMessage) {
  const { data: auth, error: authError } = await db.functions.invoke("imagekit-upload-auth", { body: {} });
  if (authError) {
    let details = authError.message || "Impossible d'obtenir l'autorisation ImageKit.";
    try {
      if (authError.context && typeof authError.context.json === "function") {
        const payload = await authError.context.json();
        details = payload.error || payload.message || details;
      }
    } catch {}
    throw new Error(details);
  }
  if (!auth?.token || !auth?.signature || !auth?.expire || !auth?.publicKey) {
    throw new Error("Supabase n'a pas fourni les paramètres sécurisés d'envoi ImageKit.");
  }
  const form = new FormData();
  form.append("file", file, file.name);
  form.append("fileName", file.name);
  form.append("publicKey", auth.publicKey);
  form.append("token", auth.token);
  form.append("expire", String(auth.expire));
  form.append("signature", auth.signature);
  form.append("folder", "/zeno-covers");
  form.append("useUniqueFileName", "true");
  form.append("isPrivateFile", "false");
  return await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "https://upload.imagekit.io/api/v1/files/upload");
    xhr.timeout = 300000;
    xhr.upload.addEventListener("progress", event => {
      const percent = event.lengthComputable ? Math.round((event.loaded / event.total) * 100) : null;
      showMessage(progressTarget || videoMessage, percent === null ? "Envoi vers ImageKit…" : percent >= 100 ? "Envoi terminé : confirmation d’ImageKit en cours…" : "Envoi vers ImageKit : " + percent + "%");
    });
    xhr.addEventListener("load", () => {
      let uploaded;
      try { uploaded = JSON.parse(xhr.responseText || "{}"); }
      catch { reject(new Error("Réponse illisible d'ImageKit (HTTP " + xhr.status + ").")); return; }
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(uploaded.message || uploaded.help || "ImageKit a refusé l'image (HTTP " + xhr.status + ")."));
        return;
      }
      if (!uploaded.url || !uploaded.fileId) {
        reject(new Error("ImageKit n'a pas renvoyé l'URL publique attendue."));
        return;
      }
      showMessage(progressTarget || videoMessage, "ImageKit a confirmé l’envoi. Enregistrement dans Zeno Video…");
      resolve(uploaded);
    });
    xhr.addEventListener("error", () => reject(new Error("Connexion interrompue pendant l'envoi vers ImageKit.")));
    xhr.addEventListener("timeout", () => reject(new Error("L'envoi vers ImageKit a dépassé 5 minutes.")));
    xhr.addEventListener("abort", () => reject(new Error("Envoi ImageKit annulé.")));
    xhr.send(form);
  });
}

function uploadToMux(file, uploadUrl) {
  return new Promise((resolve, reject) => {
    const upChunkLibrary = window.UpChunk;
    if (!upChunkLibrary?.createUpload) {
      reject(new Error("Le module d'envoi Mux n'a pas pu se charger. Recharge la page puis réessaie."));
      return;
    }

    const startedAt = Date.now();
    let lastProgressAt = startedAt;
    let lastProgressBytes = 0;
    let currentChunk = null;
    let retryCount = 0;
    let averageSpeed = 0;

    const formatUploadDuration = seconds => {
      if (!Number.isFinite(seconds) || seconds < 0) return "—";
      const total = Math.ceil(seconds);
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const secs = total % 60;
      if (hours) return hours + " h " + minutes + " min";
      if (minutes) return minutes + " min " + secs + " s";
      return secs + " s";
    };

    const formatUploadSpeed = bytesPerSecond => {
      if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) return "calcul…";
      return (bytesPerSecond / (1024 * 1024)).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " Mo/s";
    };

    const upload = upChunkLibrary.createUpload({
      endpoint: uploadUrl,
      file,
      chunkSize: 10240,
      attempts: 5,
      dynamicChunkSize: true,
      minChunkSize: 5120,
      maxChunkSize: 30720
    });

    upload.on("attempt", event => {
      const detail = event.detail || {};
      currentChunk = Number.isFinite(Number(detail.chunkNumber)) ? Number(detail.chunkNumber) + 1 : null;
    });

    upload.on("attemptFailure", () => {
      retryCount++;
    });

    upload.on("progress", event => {
      const percent = Math.max(0, Math.min(100, Number(event.detail) || 0));
      const now = Date.now();
      const elapsedSeconds = Math.max(0.001, (now - startedAt) / 1000);
      const uploadedBytes = file.size * percent / 100;
      const intervalSeconds = Math.max(0.001, (now - lastProgressAt) / 1000);
      const intervalBytes = Math.max(0, uploadedBytes - lastProgressBytes);
      const instantSpeed = intervalBytes / intervalSeconds;
      averageSpeed = uploadedBytes / elapsedSeconds;
      const remainingSeconds = averageSpeed > 0
        ? ((file.size - uploadedBytes) / averageSpeed)
        : NaN;
      const details = [
        "Envoi reprenable vers Mux : " + Math.round(percent) + "%",
        "débit moyen " + formatUploadSpeed(averageSpeed),
        "débit récent " + formatUploadSpeed(instantSpeed),
        "écoulé " + formatUploadDuration(elapsedSeconds),
        "restant estimé " + formatUploadDuration(remainingSeconds),
        "reprises " + retryCount
      ];
      if (currentChunk !== null) details.push("morceau " + currentChunk);
      showMessage(muxStatusElement || videoMessage, details.join(" · "));
      lastProgressAt = now;
      lastProgressBytes = uploadedBytes;
    });

    upload.on("offline", () => showMessage(muxStatusElement || videoMessage, "Connexion interrompue : Mux met l'envoi en pause et le reprendra automatiquement. Temps écoulé : " + formatUploadDuration((Date.now() - startedAt) / 1000) + "."));
    upload.on("online", () => showMessage(muxStatusElement || videoMessage, "Connexion rétablie : reprise de l'envoi vers Mux… Reprises détectées : " + retryCount + "."));
    upload.on("error", event => {
      reject(new Error(event.detail?.message || "Le transfert vers Mux a échoué après plusieurs tentatives."));
    });
    upload.on("success", () => {
      showMessage(muxStatusElement || videoMessage, "✓ Envoi terminé vers Mux à 100 % · durée " + formatUploadDuration((Date.now() - startedAt) / 1000) + " · reprises " + retryCount + ". Mux commence maintenant le traitement.");
      resolve();
    });
  });
}

function getR2ContentType(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "mkv") return "video/x-matroska";
  return file.type || "application/octet-stream";
}

async function getR2FileFingerprint(file) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Ce navigateur ne permet pas de vérifier l'identité du fichier avant l'envoi R2.");
  }
  // Empreinte SHA-256 de chaque bloc, puis des empreintes assemblées :
  // tous les octets du fichier participent sans charger le fichier entier en mémoire.
  const chunkSize = 8 * 1024 * 1024;
  const chunkHashes = [];
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const chunk = await file.slice(offset, Math.min(offset + chunkSize, file.size)).arrayBuffer();
    chunkHashes.push(new Uint8Array(await crypto.subtle.digest("SHA-256", chunk)));
  }
  const combined = new Uint8Array(chunkHashes.length * 32);
  chunkHashes.forEach((hash, index) => combined.set(hash, index * 32));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", combined));
  return Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
}

function getR2ObjectKeyFromMediaUrl(value) {
  try {
    const parsed = new URL(String(value || ""));
    if (parsed.hostname.toLowerCase() !== "zeno-video-media.zenof519.workers.dev") return null;
    const prefix = "/media/";
    if (!parsed.pathname.startsWith(prefix)) return null;
    const encodedSegments = parsed.pathname.slice(prefix.length).split("/");
    const key = encodedSegments.map(segment => decodeURIComponent(segment)).join("/");
    return key && !key.includes("..") ? key : null;
  } catch {
    return null;
  }
}

function assertEpisodeMediaIsIndependentFromAnnouncement(announcement, episodePlaybackUrl, episodeProvider) {
  if (!announcement || announcement.media_type !== "video") return;

  const announcementKey = getR2ObjectKeyFromMediaUrl(announcement.video_url);
  const episodeKey = getR2ObjectKeyFromMediaUrl(episodePlaybackUrl);

  if (announcement.video_provider === "r2" && episodeProvider === "r2" && (!announcementKey || !episodeKey)) {
    throw new Error("Impossible de vérifier l'identité des deux fichiers R2. L'épisode n'a pas été enregistré. Vérifie l'annonce et téléverse le fichier propre de l'épisode.");
  }
  if (announcementKey && episodeKey && announcementKey === episodeKey) {
    throw new Error("La vidéo de l'épisode pointe vers le même objet R2 que l'annonce. L'épisode n'a pas été enregistré : téléverse un fichier distinct pour l'épisode.");
  }
  if (announcement.video_url && episodePlaybackUrl && announcement.video_url === episodePlaybackUrl) {
    throw new Error("La vidéo de l'épisode utilise exactement le même lien que l'annonce. L'épisode n'a pas été enregistré : choisis un média distinct.");
  }
}

async function uploadToR2(file) {
  const { data: sessionData, error: sessionError } = await db.auth.getSession();
  const session = sessionData?.session;
  if (sessionError || !session?.access_token) throw new Error("Ta session administrateur a expiré. Reconnecte-toi avant l'envoi vers R2.");

  const authHeaders = { Authorization: "Bearer " + session.access_token, apikey: SUPABASE_KEY };
  const requestJson = async (path, method, body) => {
    const response = await fetch(new URL(path, R2_WORKER_URL), {
      method, headers: { ...authHeaders, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Cloudflare R2 a refusé la demande (HTTP " + response.status + ").");
    return data;
  };
  const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

  // IndexedDB conserve l'identifiant multipart et les ETags, jamais le contenu du fichier.
  // Après fermeture/rechargement, il suffit de sélectionner à nouveau exactement le même fichier.
  const fingerprint = await getR2FileFingerprint(file);
  // Une session d'épisode ne doit jamais reprendre le multipart créé dans Gestion des annonces.
  const fileId = ["episode", file.name, file.size, file.lastModified, fingerprint].join("|");
  const openResumeDb = () => new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error("Ce navigateur ne permet pas la sauvegarde de reprise R2. Utilise un navigateur Android récent."));
    const request = window.indexedDB.open("zeno-video-r2-resume", 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("uploads")) request.result.createObjectStore("uploads", { keyPath: "fileId" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Impossible d'ouvrir la sauvegarde locale de reprise R2."));
    request.onblocked = () => reject(new Error("La sauvegarde locale R2 est bloquée par un autre onglet. Ferme les autres onglets Zeno Video et réessaie."));
  });
  const runResumeStore = async (mode, action) => {
    const database = await openResumeDb();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction("uploads", mode);
      const request = action(transaction.objectStore("uploads"));
      let result;
      request.onsuccess = () => { result = request.result; };
      request.onerror = () => reject(request.error || new Error("Erreur de sauvegarde de la reprise R2."));
      transaction.oncomplete = () => { database.close(); resolve(result); };
      transaction.onerror = () => { database.close(); reject(transaction.error || new Error("Erreur de sauvegarde de la reprise R2.")); };
      transaction.onabort = () => { database.close(); reject(transaction.error || new Error("Sauvegarde de la reprise R2 annulée.")); };
    });
  };
  const readResume = () => runResumeStore("readonly", store => store.get(fileId));
  const readAllResumes = () => runResumeStore("readonly", store => store.getAll());
  const saveResume = value => runResumeStore("readwrite", store => store.put({ ...value, updatedAt: Date.now() }));
  const deleteResume = resumeId => runResumeStore("readwrite", store => store.delete(resumeId));
  const clearResume = () => deleteResume(fileId);

  let state;
  let isResuming = false;
  try {
    state = await readResume();
    if (state) {
      if (!state.key || !state.uploadId || state.fileId !== fileId || state.scope !== "episode" || state.fingerprint !== fingerprint) {
        throw new Error("Une ancienne session R2 existe pour ce fichier, mais ses informations sont incomplètes. Elle a été conservée ; aucun nouvel envoi n'a été lancé.");
      }
      isResuming = true;
    } else {
      const savedUploads = await readAllResumes();
      const pendingUploads = savedUploads.filter(item =>
        item && item.scope === "episode" && item.fileId && item.key && item.uploadId && Array.isArray(item.parts)
      );
      const matchingUploads = pendingUploads.filter(item =>
        item.filename === file.name && Number(item.size) === file.size &&
        item.fingerprint === fingerprint
      );

      if (matchingUploads.length > 1) {
        const choices = matchingUploads
          .sort((a, b) => Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0))
          .map((item, index) => (index + 1) + ". " + item.filename + " · " +
            new Date(Number(item.updatedAt || item.createdAt || 0)).toLocaleString("fr-FR") +
            " · " + (item.parts?.length || 0) + " partie(s)")
          .join("\n");
        throw new Error("Plusieurs anciennes sessions correspondent au nom et à la taille de ce fichier. Aucune n'a été modifiée et aucun nouvel envoi n'a été lancé. Détails :\n" + choices);
      }

      if (matchingUploads.length === 1) {
        const previous = matchingUploads[0];
        const sameModified = Number(previous.lastModified) === Number(file.lastModified);
        const prompt = sameModified
          ? "Une session R2 inachevée correspondant à ce fichier a été retrouvée (" + (previous.parts?.length || 0) +
            " partie(s) conservée(s)). Veux-tu reprendre cette session ?"
          : "Une session R2 inachevée a été retrouvée pour « " + previous.filename + " » (" +
            Number(previous.size).toLocaleString("fr-FR") + " octets, " + (previous.parts?.length || 0) +
            " partie(s) conservée(s)), mais sa date de modification diffère de celle du fichier sélectionné.\n\nConfirme uniquement si tu as sélectionné exactement la même vidéo, sans modification. Reprendre cette session ?";
        if (!window.confirm(prompt)) {
          throw new Error("Ancienne session R2 conservée. Aucun nouvel envoi n'a été lancé.");
        }
        state = { ...previous, scope: "episode", fileId, lastModified: file.lastModified, fingerprint };
        await saveResume(state);
        if (previous.fileId !== fileId) await deleteResume(previous.fileId);
        isResuming = true;
      } else if (pendingUploads.length) {
        const summary = pendingUploads.slice(0, 5).map(item =>
          "• " + item.filename + " · " + Number(item.size).toLocaleString("fr-FR") +
          " octets · " + (item.parts?.length || 0) + " partie(s)"
        ).join("\n");
        const more = pendingUploads.length > 5 ? "\n… et " + (pendingUploads.length - 5) + " autre(s)." : "";
        if (!window.confirm("D'autres sessions R2 inachevées sont sauvegardées sur cet appareil :\n" +
          summary + more + "\n\nElles seront conservées. Veux-tu démarrer un nouvel envoi pour le fichier sélectionné ?")) {
          throw new Error("Nouvel envoi annulé. Les anciennes sessions R2 sont conservées.");
        }
      }
    }
  } catch (error) {
    if (error instanceof Error && /Aucune n'a été modifiée|Ancienne session|Nouvel envoi annulé|Une ancienne session/.test(error.message)) throw error;
    throw new Error("Impossible de sécuriser la reprise de cet envoi : " + (error.message || String(error)));
  }

  if (isResuming) {
    // Récupère aussi le cas où R2 avait terminé mais où la réponse finale s'était perdue.
    const mediaPath = "/media/" + state.key.split("/").map(encodeURIComponent).join("/");
    try {
      const head = await fetch(new URL(mediaPath, R2_WORKER_URL), { method: "HEAD" });
      if (head.ok) {
        const result = { key: state.key, url: new URL(mediaPath, R2_WORKER_URL).toString(),
          size: Number(head.headers.get("Content-Length")) || file.size,
          contentType: head.headers.get("Content-Type") || file.type || "application/octet-stream",
          etag: head.headers.get("ETag") || null };
        await clearResume().catch(error => console.warn("Zeno Video R2: nettoyage local impossible.", error));
        return result;
      }
    } catch (error) { console.warn("Zeno Video R2: vérification de reprise différée.", error); }
  }

  if (!isResuming) {
    const created = await requestJson("/multipart/create", "POST", {
      filename: file.name, size: file.size, contentType: getR2ContentType(file)
    });
    if (!created.key || !created.uploadId || !Number.isSafeInteger(created.partSize) || created.partSize < 5 * 1024 * 1024) {
      throw new Error("Cloudflare R2 n'a pas renvoyé les paramètres multipart attendus.");
    }
    const count = Math.ceil(file.size / created.partSize);
    if (count < 1 || count > 10000 || created.partCount !== count) throw new Error("Le nombre de parties du téléversement R2 est invalide.");
    state = { scope: "episode", fileId, filename: file.name, size: file.size, lastModified: file.lastModified, fingerprint,
      key: created.key, uploadId: created.uploadId, partSize: created.partSize, partCount: count,
      parts: [], createdAt: Date.now(), updatedAt: Date.now() };
    try { await saveResume(state); }
    catch (error) { throw new Error("L'envoi n'a pas commencé : impossible d'enregistrer son identifiant de reprise sur cet appareil. " + (error.message || String(error))); }
  }

  if (state.scope !== "episode" || state.filename !== file.name || state.size !== file.size || state.lastModified !== file.lastModified || state.fingerprint !== fingerprint) {
    throw new Error("Le fichier sélectionné ne correspond pas à l'envoi interrompu. Sélectionne exactement le même fichier pour reprendre.");
  }
  const partCount = Math.ceil(file.size / state.partSize);
  if (!state.key || !state.uploadId || !Number.isSafeInteger(state.partSize) || state.partSize < 5 * 1024 * 1024 ||
      state.partCount !== partCount || !Array.isArray(state.parts)) {
    throw new Error("Les informations de reprise R2 sont incomplètes. L'envoi conservé n'a pas été supprimé.");
  }

  const uploadedParts = new Array(partCount);
  for (const part of state.parts) {
    const number = Number(part?.partNumber);
    if (Number.isInteger(number) && number >= 1 && number <= partCount && part.etag) {
      uploadedParts[number - 1] = { partNumber: number, etag: String(part.etag) };
    }
  }
  let completedBytes = 0;
  for (let index = 0; index < partCount; index++) {
    if (uploadedParts[index]) completedBytes += Math.min(state.partSize, file.size - index * state.partSize);
  }
  const progressByPart = new Map();
  const reportProgress = () => {
    let activeBytes = 0;
    for (const value of progressByPart.values()) activeBytes += value;
    const sent = Math.min(file.size, completedBytes + activeBytes);
    const percent = Math.min(100, Math.round(sent / file.size * 100));
    const message = (isResuming ? "Reprise Cloudflare R2 : " : "Envoi vers Cloudflare R2 : ") + percent +
      "% (" + sent.toLocaleString("fr-FR") + " / " + file.size.toLocaleString("fr-FR") + " octets)";
    showMessage(videoMessage, message);
    if (r2StatusElement) r2StatusElement.textContent = message;
  };

  if (isResuming) {
    const savedCount = uploadedParts.filter(Boolean).length;
    const message = "Reprise R2 : " + savedCount + " partie(s) déjà envoyée(s) conservée(s).";
    showMessage(videoMessage, message);
    if (r2StatusElement) r2StatusElement.textContent = message;
  }

  const uploadPart = async index => {
    const partNumber = index + 1, startByte = index * state.partSize;
    const endByte = Math.min(file.size, startByte + state.partSize), chunk = file.slice(startByte, endByte);
    const partUrl = new URL("/multipart/part", R2_WORKER_URL);
    partUrl.searchParams.set("key", state.key);
    partUrl.searchParams.set("uploadId", state.uploadId);
    partUrl.searchParams.set("partNumber", String(partNumber));
    const send = () => new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", partUrl.toString());
      xhr.timeout = 10 * 60 * 1000;
      xhr.setRequestHeader("Authorization", authHeaders.Authorization);
      xhr.setRequestHeader("apikey", authHeaders.apikey);
      xhr.setRequestHeader("Content-Type", "application/octet-stream");
      xhr.upload.addEventListener("progress", event => {
        if (event.lengthComputable) { progressByPart.set(partNumber, Math.min(chunk.size, event.loaded)); reportProgress(); }
      });
      xhr.addEventListener("load", () => {
        let data = {};
        try { data = JSON.parse(xhr.responseText || "{}"); } catch {}
        if (xhr.status < 200 || xhr.status >= 300 || !data.etag || Number(data.partNumber) !== partNumber) {
          reject(new Error(data.error || "Échec de la partie " + partNumber + " (HTTP " + xhr.status + ")."));
          return;
        }
        resolve(data);
      });
      xhr.addEventListener("error", () => reject(new Error("Connexion interrompue pendant l'envoi de la partie " + partNumber + " (HTTP " + (xhr.status || "aucune réponse") + "). Vérifie la connexion puis réessaie.")));
      xhr.addEventListener("timeout", () => reject(new Error("Délai dépassé pendant l'envoi de la partie " + partNumber + ".")));
      xhr.addEventListener("abort", () => reject(new Error("Envoi de la partie " + partNumber + " interrompu par le navigateur.")));
      xhr.send(chunk);
    });

    let lastError;
    for (let attempt = 1; attempt <= 5; attempt++) {
      progressByPart.set(partNumber, 0);
      try {
        const uploaded = await send();
        uploadedParts[index] = { partNumber, etag: uploaded.etag };
        state.parts = uploadedParts.filter(Boolean);
        // ETag écrit immédiatement : seule la partie en cours peut devoir être renvoyée.
        await saveResume(state);
        completedBytes += chunk.size;
        progressByPart.delete(partNumber);
        reportProgress();
        return;
      } catch (error) {
        lastError = error;
        progressByPart.delete(partNumber);
        reportProgress();
        if (attempt < 5) {
          const delay = Math.min(12000, 1500 * Math.pow(2, attempt - 1)) + Math.floor(Math.random() * 250);
          showMessage(videoMessage, "Partie " + partNumber + " : nouvelle tentative " + (attempt + 1) +
            "/5 dans " + (delay / 1000).toFixed(1) + " s…");
          await sleep(delay);
        }
      }
    }
    throw new Error("La partie " + partNumber + " a échoué après 5 tentatives. " + (lastError?.message || "Erreur réseau."));
  };

  try {
    // Un seul bloc à la fois. Les blocs dont l'ETag est déjà sauvegardé sont ignorés.
    for (let index = 0; index < partCount; index++) {
      if (uploadedParts[index]) continue;
      await uploadPart(index);
    }
    showMessage(videoMessage, "Toutes les parties sont conservées. Finalisation de la vidéo dans R2…");
    if (r2StatusElement) r2StatusElement.textContent = "Finalisation du fichier…";
    const completePath = "/multipart/complete?key=" + encodeURIComponent(state.key) +
      "&uploadId=" + encodeURIComponent(state.uploadId);
    const result = await requestJson(completePath, "POST", { parts: uploadedParts });
    if (!result.url || !result.key) throw new Error("Cloudflare R2 n'a pas renvoyé l'URL publique attendue.");
    await clearResume().catch(error => console.warn("Zeno Video R2 : nettoyage local impossible.", error));
    return result;
  } catch (error) {
    const percent = Math.round(completedBytes / file.size * 100);
    const message = "Envoi interrompu à " + percent + "%. Les " + uploadedParts.filter(Boolean).length +
      " partie(s) déjà envoyées sont conservées sur cet appareil. Reconnecte-toi, sélectionne exactement le même fichier, " +
      "puis relance l'envoi pour reprendre. Détail : " + (error?.message || String(error));
    showMessage(videoMessage, message);
    if (r2StatusElement) r2StatusElement.textContent = message;
    // Ne jamais annuler le multipart après une erreur réseau : l'envoi doit rester reprenable.
    throw new Error(message);
  }
}
async function loadR2Usage() {
  const status = document.getElementById("r2-hosting-settings-status");
  if (!hostingUsageCards) return;
  try {
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (sessionError || !token) throw new Error("Session administrateur indisponible.");
    const response = await fetch(R2_WORKER_URL + "/admin/usage", {
      headers: { Authorization: "Bearer " + token, apikey: SUPABASE_KEY }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Statistiques R2 indisponibles (HTTP " + response.status + ").");
    r2Status = { available: true, message: "✓ Worker R2 connecté · bucket " + data.bucket + (data.complete ? "" : " · mesure partielle") };
    if (status) {
      status.textContent = r2Status.message;
      status.className = "admin-message success";
    }
    const card = document.createElement("article");
    card.className = "hosting-usage-card";
    const heading = document.createElement("div");
    heading.className = "hosting-usage-heading";
    const title = document.createElement("h3");
    title.textContent = "Cloudflare R2";
    const state = document.createElement("span");
    state.className = "hosting-usage-status " + (data.complete ? "ok" : "partial");
    state.textContent = data.complete ? "Mesure disponible" : "Mesure partielle";
    heading.append(title, state);
    card.appendChild(heading);
    addHostingMetric(card, "Vidéos liées dans Zeno", formatUsageNumber(adminVideosCache.filter(video => video.provider === "r2").length, 0));
    addHostingMetric(card, "Objets dans le bucket", formatUsageNumber(data.objectCount, 0));
    addHostingMetric(card, "Stockage R2 utilisé", formatUsageBytes(data.totalBytes));
    addHostingMetric(card, "Bucket", data.bucket);
    if (data.note) addHostingMetric(card, "Note", data.note);
    hostingUsageCards.appendChild(card);
  } catch (error) {
    r2Status = { available: false, message: error.message || "Worker R2 non joignable." };
    if (status) {
      status.textContent = "R2 non vérifié : " + r2Status.message;
      status.className = "admin-message status-pending";
    }
    const card = document.createElement("article");
    card.className = "hosting-usage-card";
    const title = document.createElement("h3");
    title.textContent = "Cloudflare R2";
    const note = document.createElement("p");
    note.textContent = "Statistiques indisponibles : " + r2Status.message;
    card.append(title, note);
    hostingUsageCards.appendChild(card);
  }
}

videoForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  let subtitleVtt = null;
  const subtitleFile = subtitleFileInput?.files?.[0] || null;
  if (subtitleFile) {
    if (subtitleFile.size > 5 * 1024 * 1024) {
      showMessage(videoMessage, "Le fichier de sous-titres dépasse 5 Mio. Choisis un fichier SRT ou VTT plus léger.");
      return;
    }
    try {
      let subtitleText = (await subtitleFile.text()).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
      if (/\.vtt$/i.test(subtitleFile.name)) {
        if (!/^WEBVTT(?:\s|$)/i.test(subtitleText)) throw new Error("Le fichier VTT ne commence pas par WEBVTT.");
        subtitleVtt = subtitleText;
      } else if (/\.srt$/i.test(subtitleFile.name)) {
        subtitleVtt = "WEBVTT\n\n" + subtitleText.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
      } else {
        throw new Error("Format non pris en charge. Utilise un fichier .srt ou .vtt.");
      }
      if (!/\d{2}:\d{2}:\d{2}\.\d{3}\s+-->\s+\d{2}:\d{2}:\d{2}\.\d{3}/.test(subtitleVtt)) {
        throw new Error("Aucun repère temporel de sous-titres valide n'a été trouvé.");
      }
    } catch (subtitleError) {
      showMessage(videoMessage, "Sous-titres non ajoutés : " + subtitleError.message);
      return;
    }
  }

  const provider = providerSelect.value;
  const title = document.getElementById("video-name").value.trim();
  const description = document.getElementById("video-description").value.trim();
  const selectedFile = provider === "cloudinary"
    ? videoFileInput.files[0]
    : provider === "deepstorage" ? deepStorageFileInput.files[0]
    : provider === "mux" ? muxFileInput.files[0]
    : provider === "r2" ? r2FileInput.files[0] : null;
  const selectedDeepStorageAsset = provider === "deepstorage" ? selectedDeepStorageFile : null;
  const selectedCover = getCroppedCoverFile(coverFileInput);
  const selectedAnnouncementId = announcementSelect.value || null;
  const selectedAnnouncement = selectedAnnouncementId ? announcementsCache.find(item => item.id === selectedAnnouncementId) : null;
  let publicId = provider === "cloudinary" ? cloudinaryIdInput.value.trim() : null;
  let thumbnail = provider === "vioo"
    ? (viooThumbnailInput.value.trim() || currentThumbnailUrl)
    : currentThumbnailUrl;
  let thumbnailProvider = editingVideo?.thumbnail_provider || null;
  let thumbnailCloudinaryPublicId = editingVideo?.thumbnail_cloudinary_public_id || null;
  let thumbnailImageKitFileId = editingVideo?.thumbnail_imagekit_file_id || null;
  if (selectedAnnouncement) {
    // La couverture de l'annonce est réutilisée telle quelle par défaut.
    // Les identifiants hérités d'une ancienne couverture ne doivent pas être conservés.
    thumbnailProvider = null;
    thumbnailCloudinaryPublicId = null;
    thumbnailImageKitFileId = null;
    if (currentThumbnailUrl?.includes("ik.imagekit.io")) thumbnailProvider = "imagekit";
    else if (currentThumbnailUrl?.includes("res.cloudinary.com") && currentThumbnailUrl.includes("/image/upload/")) thumbnailProvider = "cloudinary";
    else if (currentThumbnailUrl?.includes("zeno-video-media.zenof519.workers.dev/media/")) thumbnailProvider = "r2";
  }
  let playbackUrl = null;
  let downloadUrl = null;
  let coverWarning = "";
  let muxUploadStarted = false;
  let muxVideoId = null;
  let coverAlreadyUploaded = false;

  if (!title) {
    showMessage(videoMessage, "Indique un titre pour la vidéo.");
    return;
  }

  if (provider === "r2" && !editingId && !selectedFile) {
    showMessage(videoMessage, "Choisis le fichier vidéo à envoyer sur Cloudflare R2.");
    return;
  }

  if (provider === "r2" && editingId && editingVideo?.provider !== "r2" && !selectedFile) {
    showMessage(videoMessage, "Pour changer l’hébergement d’une vidéo existante vers R2, sélectionne son nouveau fichier.");
    return;
  }

  if (provider === "r2" && selectedFile && selectedFile.size > R2_MAX_UPLOAD_BYTES) {
    showMessage(videoMessage, "La limite actuelle de Cloudflare R2 est de 600 Mio par vidéo.");
    return;
  }

  if (provider === "mux" && !editingId && !selectedFile) {
    showMessage(videoMessage, "Choisis le fichier vidéo à envoyer sur Mux.");
    return;
  }

  if (provider === "mux" && editingId && editingVideo?.provider !== "mux") {
    showMessage(videoMessage, "Pour changer une vidéo existante vers Mux, ajoute-la comme nouvelle vidéo plutôt que de remplacer son hébergement.");
    return;
  }

  if (provider === "deepstorage" && !editingId && !selectedFile && !selectedDeepStorageAsset) {
    showMessage(videoMessage, "Choisis un fichier dans la galerie ou importe une vidéo déjà stockée sur DeepStorage.");
    return;
  }

  if (provider === "deepstorage" && (selectedFile || selectedDeepStorageAsset) && !deepStorageStatus.available) {
    showMessage(videoMessage, deepStorageStatus.message || "L'accès API DeepStorage n'est pas disponible. Choisis un autre hébergeur.");
    await checkDeepStorageAvailability(true);
    return;
  }

  if (provider === "cloudinary" && !editingId && !selectedFile && !publicId) {
    showMessage(videoMessage, "Choisis un fichier vidéo ou saisis un identifiant public Cloudinary.");
    return;
  }

  if (provider === "bunny" && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bunnyVideoIdInput.value.trim())) {
    showMessage(videoMessage, "Indique un identifiant vidéo Bunny Stream valide (format UUID).");
    bunnyVideoIdInput.focus();
    return;
  }

  if (provider === "bunny" && bunnyDownloadUrlInput.value.trim()) {
    try {
      const bunnyDownloadUrl = new URL(bunnyDownloadUrlInput.value.trim());
      if (bunnyDownloadUrl.protocol !== "https:" || bunnyDownloadUrl.username || bunnyDownloadUrl.password) throw new Error();
    } catch {
      showMessage(videoMessage, "Le lien de téléchargement Bunny doit être une URL HTTPS valide.");
      bunnyDownloadUrlInput.focus();
      return;
    }
  }

  if (provider === "vioo" && !viooIdInput.value.trim()) {
    showMessage(videoMessage, "Indique l'identifiant ou le lien du lecteur Vioo.");
    return;
  }

  if (provider === "dropbox" && !dropboxUrlInput.value.trim()) {
    showMessage(videoMessage, "Colle le lien de partage Dropbox de la vidéo.");
    return;
  }

  if (provider === "onedrive" && !oneDriveUrlInput.value.trim()) {
    showMessage(videoMessage, "Colle le lien de lecteur OneDrive.");
    return;
  }

  if (provider === "onedrive" && !oneDriveDownloadUrlInput.value.trim()) {
    showMessage(videoMessage, "Colle aussi le lien de partage OneDrive classique pour activer le téléchargement.");
    oneDriveDownloadUrlInput.focus();
    return;
  }

  if (provider === "onedrive" && !isOneDriveEmbedUrl(oneDriveUrlInput.value)) {
    showMessage(videoMessage, "Ce lien semble être un lien de partage classique, pas un lien d’intégration. Utilise le bouton « Copier le lien et ouvrir ChatGPT », récupère le lien embed puis remplace celui-ci avant d’enregistrer.");
    refreshOneDriveHelper();
    return;
  }

  if (selectedFile) {
    const selectedExtension = selectedFile.name.split(".").pop()?.toLowerCase();
    const isR2Mkv = provider === "r2" && selectedExtension === "mkv";
    const allowedVideoType = ["video/mp4", "video/quicktime", "video/webm"].includes(selectedFile.type);
    if (!isR2Mkv && !allowedVideoType) {
      showMessage(videoMessage, provider === "r2"
        ? "Format non accepté. Choisis un fichier MP4, MOV, WebM ou MKV."
        : "Format non accepté. Choisis un fichier MP4, MOV ou WebM.");
      return;
    }
  }

  if (selectedCover && !["image/jpeg", "image/png", "image/webp"].includes(selectedCover.type)) {
    showMessage(videoMessage, "Format d'image non accepté. Choisis un fichier PNG, JPG ou WebP.");
    return;
  }

  if (provider !== "cloudinary" && thumbnail && !selectedCover) {
    try {
      const thumbnailUrl = new URL(thumbnail);
      if (thumbnailUrl.protocol !== "https:") throw new Error();
    } catch {
      showMessage(videoMessage, "L'URL de la miniature doit être une adresse HTTPS valide.");
      return;
    }
  }

  saveButton.disabled = true;
  providerSelect.disabled = true;
  videoFileInput.disabled = true;
  deepStorageFileInput.disabled = true;
  r2FileInput.disabled = true;
  coverFileInput.disabled = true;

  try {
    // Upload the selected cover first. If it fails, do not create a coverless video
    // record or upload the video asset and leave it orphaned at its provider.
    if (selectedCover) {
      showMessage(videoMessage, coverProviderSelect.value === "imagekit"
        ? "Envoi de la miniature vers ImageKit avant la vidéo..."
        : "Envoi de la couverture vers Cloudinary avant la vidéo...");
      const uploadedCover = coverProviderSelect.value === "imagekit"
        ? await uploadToImageKit(selectedCover)
        : await uploadToCloudinary(selectedCover, "image");
      thumbnail = uploadedCover.url || uploadedCover.secure_url;
      if (!thumbnail) throw new Error("L'hébergeur n'a pas renvoyé l'URL de la couverture.");
      thumbnailProvider = coverProviderSelect.value;
      thumbnailCloudinaryPublicId = coverProviderSelect.value === "cloudinary" ? uploadedCover.public_id : null;
      thumbnailImageKitFileId = coverProviderSelect.value === "imagekit" ? uploadedCover.fileId : null;
      coverAlreadyUploaded = true;
    }

    if (provider === "cloudinary") {
      if (selectedFile) {
        let fileToUpload = selectedFile;
        const quality = document.getElementById("upload-quality")?.value || "original";

        if (quality === "480p") {
          showMessage(videoMessage, "Préparation de la compression locale en 480p…");
          fileToUpload = await compressVideoTo480p(selectedFile);
        }

        showMessage(videoMessage, "Envoi de la vidéo vers Cloudinary en cours...");
        const uploadedVideo = await uploadToCloudinary(fileToUpload, "video");
        publicId = uploadedVideo.public_id;
        videoFormat = uploadedVideo.format || fileToUpload.name.split(".").pop().toLowerCase();

        if (!selectedCover && !selectedAnnouncementId) {
          thumbnail = `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/so_0/${publicId}.jpg`;
          thumbnailProvider = "cloudinary_video";
          thumbnailCloudinaryPublicId = null;
          thumbnailImageKitFileId = null;
        }
        cloudinaryIdInput.value = publicId;
      }

      if (!thumbnail && publicId) {
        thumbnail = `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/so_0/${publicId}.jpg`;
        thumbnailProvider = "cloudinary_video";
        thumbnailCloudinaryPublicId = null;
        thumbnailImageKitFileId = null;
      }

      if (!publicId) {
        throw new Error("Identifiant Cloudinary manquant.");
      }

      const playerUrl = new URL("https://player.cloudinary.com/embed/");
      playerUrl.searchParams.set("cloud_name", CLOUD_NAME);
      playerUrl.searchParams.set("public_id", publicId);
      playbackUrl = playerUrl.toString();
    } else if (provider === "vioo") {
      playbackUrl = normalizeViooEmbedUrl(viooIdInput.value);
      publicId = null;
      videoFormat = null;
    } else if (provider === "dropbox") {
      playbackUrl = normalizeDropboxUrl(dropboxUrlInput.value);
      publicId = null;
      videoFormat = null;
    } else if (provider === "onedrive") {
      playbackUrl = normalizeOneDriveEmbedUrl(oneDriveUrlInput.value);
      downloadUrl = normalizeOneDriveDownloadUrl(oneDriveDownloadUrlInput.value);
      publicId = null;
      videoFormat = null;
    } else if (provider === "r2") {
      publicId = null;
      if (selectedFile) {
        showMessage(videoMessage, "Envoi sécurisé de la vidéo vers Cloudflare R2…");
        const uploaded = await uploadToR2(selectedFile);
        playbackUrl = uploaded.url;
        downloadUrl = uploaded.url;
        videoFormat = selectedFile.name.split(".").pop()?.toLowerCase() || null;
        r2Status = { available: true, message: "✓ Connexion R2 et envoi réussis." };
        if (r2StatusElement) r2StatusElement.textContent = r2Status.message;
      } else if (editingVideo?.provider === "r2") {
        playbackUrl = editingVideo.playback_url;
        downloadUrl = editingVideo.download_url || editingVideo.playback_url;
        videoFormat = editingVideo.format || null;
      } else {
        throw new Error("Aucun fichier R2 à envoyer.");
      }
    } else if (provider === "deepstorage") {
      publicId = null;
      if (selectedDeepStorageAsset) {
        const sourcePath = String(selectedDeepStorageAsset.path || "/");
        const isAlreadyPublic = sourcePath.toLowerCase().startsWith("/shareable folder/");
        if (isAlreadyPublic) {
          playbackUrl = selectedDeepStorageAsset.link;
        } else {
          if (!selectedDeepStorageAsset.id) {
            throw new Error("DeepStorage n'a pas renvoyé l'identifiant de ce fichier. Actualise la liste puis sélectionne-le à nouveau.");
          }
          showMessage(videoMessage, "Publication sécurisée dans le dossier public DeepStorage… L’original reste à sa place, sans second téléversement.");
          const publication = await invokeDeepStorage({
            action: "publish",
            file_id: selectedDeepStorageAsset.id,
            path: sourcePath,
            link: selectedDeepStorageAsset.link
          });
          if (!publication?.published) {
            throw new Error(publication?.error || "DeepStorage n'a pas confirmé la publication du fichier.");
          }
          playbackUrl = publication.link || selectedDeepStorageAsset.link;
        }
        downloadUrl = playbackUrl;
        videoFormat = selectedDeepStorageAsset.name.split(".").pop()?.toLowerCase() || null;
      } else if (selectedFile) {
        showMessage(videoMessage, "Préparation de l'envoi sécurisé vers DeepStorage…");
        const uploaded = await uploadToDeepStorage(selectedFile);
        playbackUrl = uploaded.link;
        downloadUrl = uploaded.link;
        videoFormat = selectedFile.name.split(".").pop()?.toLowerCase() || null;
      } else if (editingVideo?.provider === "deepstorage") {
        playbackUrl = editingVideo.playback_url;
        downloadUrl = editingVideo.download_url || editingVideo.playback_url;
        videoFormat = editingVideo.format || null;
      } else {
        throw new Error("Aucun fichier DeepStorage à envoyer.");
      }
    } else if (provider === "bunny") {
      const bunnyVideoId = bunnyVideoIdInput.value.trim();
      playbackUrl = "https://player.mediadelivery.net/embed/" + BUNNY_LIBRARY_ID + "/" + encodeURIComponent(bunnyVideoId);
      downloadUrl = bunnyDownloadUrlInput.value.trim() || null;
      publicId = null;
      videoFormat = null;
    } else if (provider === "mux") {
      publicId = null;
      videoFormat = null;

      if (selectedFile) {
        if (selectedFile.size > 1024 * 1024 * 1024) {
          throw new Error("La taille maximale autorisée pour un envoi Mux depuis ce formulaire est de 1 Go.");
        }

        if (selectedCover && !coverAlreadyUploaded) {
          coverAlreadyUploaded = true;
          try {
            showMessage(videoMessage, coverProviderSelect.value === "imagekit" ? "Envoi de la miniature vers ImageKit..." : "Envoi de la miniature vers Cloudinary...");
            const uploadedCover = coverProviderSelect.value === "imagekit"
              ? await uploadToImageKit(selectedCover)
              : await uploadToCloudinary(selectedCover, "image");
            thumbnail = uploadedCover.url || uploadedCover.secure_url;
            thumbnailProvider = coverProviderSelect.value;
            thumbnailCloudinaryPublicId = coverProviderSelect.value === "cloudinary" ? uploadedCover.public_id : null;
            thumbnailImageKitFileId = coverProviderSelect.value === "imagekit" ? uploadedCover.fileId : null;
          } catch (coverError) {
            coverWarning = " La miniature n'a pas pu être envoyée (" + coverError.message + ").";
            console.error("Zeno Video Mux cover upload:", coverError);
          }
        }

        if (selectedAnnouncementId && selectedAnnouncement?.media_type === "video") {
          await releaseVideoAnnouncementLink(selectedAnnouncementId, editingId);
        }
        showMessage(videoMessage, "Préparation de l'envoi sécurisé vers Mux...");
        const { data: uploadInfo, error: uploadError } = await db.functions.invoke("mux-create-upload", {
          body: {
            title,
            description,
            filename: selectedFile.name,
            content_type: selectedFile.type || "application/octet-stream",
            size: selectedFile.size,
            thumbnail_url: thumbnail || null,
            thumbnail_provider: thumbnailProvider,
            thumbnail_cloudinary_public_id: thumbnailCloudinaryPublicId,
            thumbnail_imagekit_file_id: thumbnailImageKitFileId,
            announcement_id: selectedAnnouncementId,
            sort_order: getNextVideoSortOrder(categorySelect.value || null)
          }
        });

        if (uploadError) {
          let details = uploadError.message || "Impossible de préparer l'envoi Mux.";
          try {
            if (uploadError.context && typeof uploadError.context.json === "function") {
              const response = await uploadError.context.json();
              details = response.error || response.message || details;
            }
          } catch {}
          throw new Error(details);
        }
        if (!uploadInfo?.uploadUrl || !uploadInfo?.videoId) {
          throw new Error("Supabase n'a pas fourni l'URL sécurisée d'envoi Mux.");
        }

        muxVideoId = uploadInfo.videoId;
        try {
          await uploadToMux(selectedFile, uploadInfo.uploadUrl);
        } catch (uploadFailure) {
          await db.from("videos").update({ mux_status: "upload_failed" }).eq("id", muxVideoId);
          throw uploadFailure;
        }

        muxUploadStarted = true;
        playbackUrl = "";
        showMessage(videoMessage, selectedAnnouncementId
          ? "✓ Fichier envoyé à Mux. Traitement en cours : l'annonce restera « À VENIR » jusqu'à ton clic sur « Publier »."
          : "✓ Fichier envoyé à Mux. Traitement en cours : la vidéo indépendante sera publiée quand Mux la déclarera prête.");
      } else if (editingVideo?.provider === "mux") {
        playbackUrl = editingVideo.playback_url;
        thumbnail = selectedCover ? thumbnail : (editingVideo.thumbnail_url || thumbnail);
      } else {
        throw new Error("Aucun fichier Mux à envoyer.");
      }
    } else {
      throw new Error("Hébergeur vidéo non pris en charge.");
    }

    if (!muxUploadStarted) {
      assertEpisodeMediaIsIndependentFromAnnouncement(selectedAnnouncement, playbackUrl, provider);
      if (selectedAnnouncementId && selectedAnnouncement?.media_type === "video") {
        await releaseVideoAnnouncementLink(selectedAnnouncementId, editingId);
      }
    }

    if (selectedCover && !coverAlreadyUploaded) {
      try {
        showMessage(videoMessage, coverProviderSelect.value === "imagekit" ? "Envoi de la miniature vers ImageKit..." : "Conversion de la miniature en PNG...");
        const uploadedCover = coverProviderSelect.value === "imagekit"
          ? await uploadToImageKit(selectedCover)
          : await uploadToCloudinary(selectedCover, "image");
        thumbnail = uploadedCover.url || uploadedCover.secure_url;
        thumbnailProvider = coverProviderSelect.value;
        thumbnailCloudinaryPublicId = coverProviderSelect.value === "cloudinary" ? uploadedCover.public_id : null;
        thumbnailImageKitFileId = coverProviderSelect.value === "imagekit" ? uploadedCover.fileId : null;
      } catch (coverError) {
        coverWarning = provider === "cloudinary"
          ? " La couverture n'a pas pu être envoyée (" + coverError.message + "). Une miniature automatique sera utilisée."
          : " La miniature n'a pas pu être envoyée (" + coverError.message + "). La vidéo hébergée sur " + (provider === "dropbox" ? "Dropbox" : provider === "onedrive" ? "OneDrive" : "Vioo") + " sera enregistrée sans cette miniature.";
        console.error("Zeno Video cover upload:", coverError);
      }
    }

    if (muxUploadStarted) {
      showMessage(videoMessage, selectedAnnouncementId
        ? "✓ Vidéo envoyée à Mux. L'annonce restera « À VENIR » jusqu'à ton clic sur « Publier »." + coverWarning
        : "✓ Vidéo envoyée à Mux. Elle sera publiée après traitement." + coverWarning);
      resetVideoForm();
      await loadAdminVideos();
      await loadAdminAnnouncements();
      return;
    }

    showMessage(videoMessage, "Enregistrement de la vidéo dans la bibliothèque...");
    const subtitleMode = subtitleFile ? "external" : (subtitleDisplayModeSelect?.value || "none");
    const effectiveSubtitleVtt = subtitleMode === "external" ? (subtitleVtt ?? editingVideo?.subtitle_vtt ?? null) : null;
    const subtitleLabel = effectiveSubtitleVtt ? "Français" : subtitleMode === "integrated" ? "Français intégrés" : null;

    const videoData = {
      title,
      description,
      provider,
      announcement_id: selectedAnnouncementId,
      category_id: categorySelect.value || null,
      cloudinary_public_id: publicId,
      playback_url: playbackUrl,
      download_url: downloadUrl,
      thumbnail_url: thumbnail || null,
      thumbnail_provider: thumbnailProvider,
      thumbnail_cloudinary_public_id: thumbnailCloudinaryPublicId,
      thumbnail_imagekit_file_id: thumbnailImageKitFileId,
      format: ["cloudinary", "r2"].includes(provider) ? videoFormat : null,
      subtitle_vtt: effectiveSubtitleVtt,
      subtitle_language: editingVideo?.subtitle_language || "fr",
      subtitle_label: subtitleLabel || "Français",
      mux_upload_id: provider === "mux" ? (editingVideo?.mux_upload_id || null) : null,
      mux_asset_id: provider === "mux" ? (editingVideo?.mux_asset_id || null) : null,
      mux_playback_id: provider === "mux" ? (editingVideo?.mux_playback_id || null) : null,
      mux_status: provider === "mux" ? (editingVideo?.mux_status || null) : null
    };

    if (editingId && editingVideo) {
      const destinationCategoryId = categorySelect.value || null;
      if (destinationCategoryId !== (editingVideo.category_id || null)) {
        videoData.sort_order = getNextVideoSortOrder(destinationCategoryId, editingVideo.id);
      }
    }

    let result;
    const saveStartedAt = new Date().toISOString();
    if (editingId) {
      result = await db.from("videos").update(videoData).eq("id", editingId);
    } else {
      result = await db.from("videos").insert({
        ...videoData,
        is_published: !selectedAnnouncementId,
        sort_order: getNextVideoSortOrder(categorySelect.value || null)
      });
    }

    if (result.error && !editingId && result.error.message.includes("Failed to fetch")) {
      // Le serveur peut avoir validé l'insertion alors que le navigateur a perdu la réponse.
      const verification = await db.from("videos")
        .select("id,title,provider,playback_url")
        .eq("title", title)
        .eq("provider", provider)
        .eq("playback_url", playbackUrl)
        .gte("created_at", saveStartedAt)
        .limit(1)
        .maybeSingle();

      if (verification.error) {
        throw new Error(
          "Réponse réseau incertaine : impossible de confirmer si Supabase a enregistré la vidéo. " +
          "Ne la renvoie pas tout de suite ; recharge « Mes vidéos » pour vérifier."
        );
      }

      if (verification.data) result = { error: null };
    }

    if (result.error) {
      throw new Error(
        "Supabase a refusé l'enregistrement : " + result.error.message
      );
    }

    const successMessage = (editingId ? "Vidéo modifiée avec succès !" : "Vidéo ajoutée avec succès !") + coverWarning;
    showMessage(videoMessage, successMessage);
    resetVideoForm();
    try {
      await loadAdminVideos();
    } catch (refreshError) {
      console.error("Zeno Video: refresh after save failed:", refreshError);
      showMessage(videoMessage, successMessage + " La liste n'a pas pu être actualisée ; recharge la page pour la voir.");
    }
  } catch (error) {
    showMessage(videoMessage, "Erreur : " + error.message);
  } finally {
    saveButton.disabled = false;
    providerSelect.disabled = false;
    videoFileInput.disabled = providerSelect.value !== "cloudinary" || Boolean(editingId);
    deepStorageFileInput.disabled = providerSelect.value !== "deepstorage" || !deepStorageStatus.available;
    muxFileInput.disabled = providerSelect.value !== "mux" || Boolean(editingId);
    coverFileInput.disabled = false;
    if (providerSelect.value === "deepstorage" && !deepStorageStatus.available && !editingId) saveButton.disabled = true;
  }
});

cancelEditButton.addEventListener("click", () => {
  resetVideoForm();
  showMessage(videoMessage, "");
});

async function togglePublication(video) {
  const nextPublishedState = !video.is_published;
  if (nextPublishedState && video.provider === "mux" && video.mux_status !== "ready") {
    showMessage(videoMessage, "La vidéo doit être prête sur Mux avant publication.");
    return;
  }

  let linkedAnnouncement = null;
  if (nextPublishedState && video.announcement_id) {
    const { data, error } = await db
      .from("video_announcements")
      .select("id,title,media_type")
      .eq("id", video.announcement_id)
      .maybeSingle();
    if (error) {
      showMessage(videoMessage, "Impossible de vérifier l’annonce associée : " + error.message);
      return;
    }
    linkedAnnouncement = data || null;
  }

  const { error: publicationError } = await db.from("videos")
    .update({ is_published: nextPublishedState })
    .eq("id", video.id);
  if (publicationError) {
    showMessage(videoMessage, "Erreur : " + publicationError.message);
    return;
  }

  if (nextPublishedState && linkedAnnouncement) {
    if (linkedAnnouncement.media_type === "video") {
      // Une annonce vidéo est seulement masquée du public : elle reste dans l'administration.
      const { error: hideError } = await db
        .from("video_announcements")
        .update({ is_visible: false, updated_at: new Date().toISOString() })
        .eq("id", linkedAnnouncement.id);
      if (hideError) {
        await db.from("videos").update({ is_published: false }).eq("id", video.id);
        showMessage(videoMessage, "Publication annulée : impossible de masquer l’annonce vidéo associée. " + hideError.message);
        await loadAdminVideos();
        await loadAdminAnnouncements();
        return;
      }
    } else {
      // Une annonce image devient uniquement la couverture de l'épisode : elle disparaît
      // complètement de la liste d'administration. L'Edge Function dissocie l'épisode
      // et protège la couverture si elle est encore référencée par sa miniature.
      const { data, error: deleteError } = await db.functions.invoke("delete-video-permanently", {
        body: { announcementId: linkedAnnouncement.id }
      });
      let details = deleteError?.message || data?.error || "";
      if (deleteError?.context && typeof deleteError.context.json === "function") {
        try {
          const payload = await deleteError.context.json();
          details = payload.error || payload.message || details;
        } catch {}
      }
      if (deleteError || !data?.success) {
        await db.from("videos").update({ is_published: false }).eq("id", video.id);
        showMessage(videoMessage, "Publication annulée : l’annonce image n’a pas pu être supprimée. " + (details || "Réessaie après vérification."));
        await loadAdminVideos();
        await loadAdminAnnouncements();
        return;
      }
    }
  }

  await loadAdminVideos();
  await loadAdminAnnouncements();
}
async function deleteVideo(video) {
  const coverProvider = video.thumbnail_provider ||
    (video.thumbnail_url?.includes("ik.imagekit.io") ? "imagekit" :
      video.thumbnail_url?.includes("res.cloudinary.com") ? "cloudinary" : null);
  const coverMessage = coverProvider === "imagekit"
    ? " Sa couverture sera également supprimée d'ImageKit."
    : coverProvider === "cloudinary"
      ? " Sa couverture sera également supprimée de Cloudinary."
      : " La référence de couverture sera retirée de Supabase.";
  if (!confirm("Retirer « " + video.title + " » de la bibliothèque ?" + coverMessage + " Le fichier vidéo restera chez son hébergeur.")) return;
  showMessage(videoMessage, "Suppression de la vidéo et de sa couverture en cours…");
  const buttons = videoList.querySelectorAll("button");
  buttons.forEach(button => button.disabled = true);
  try {
    const { data, error } = await db.functions.invoke("delete-video-permanently", {
      body: { videoId: video.id, deleteVideoAsset: false }
    });
    if (error) {
      let details = error.message;
      try {
        if (error.context && typeof error.context.json === "function") {
          const payload = await error.context.json();
          details = payload.error || payload.message || details;
        }
      } catch {}
      throw new Error(details);
    }
    if (!data?.success) throw new Error(data?.error || "La suppression n'a pas été confirmée.");
    showMessage(videoMessage, data.message || "Vidéo retirée de Supabase et couverture nettoyée.");
    await loadAdminVideos();
  } catch (error) {
    showMessage(videoMessage, "Erreur : " + error.message);
    buttons.forEach(button => button.disabled = false);
  }
}

async function checkPermanentDeleteConfig() {
  let status = document.getElementById("permanent-delete-status");

  if (!status) {
    const statsPanel = document.querySelector(".stats-panel");
    if (statsPanel) {
      const panel = document.createElement("section");
      panel.className = "admin-panel delete-status-panel";
      panel.setAttribute("aria-live", "polite");
      panel.innerHTML = '<h2>État de la suppression définitive</h2><p id="permanent-delete-status" class="admin-message status-pending">Vérification de la connexion Cloudinary en attente…</p><p class="status-help">Ce contrôle ne supprime aucune vidéo. Il vérifie uniquement la connexion à Cloudinary.</p>';
      statsPanel.insertAdjacentElement("afterend", panel);
      status = document.getElementById("permanent-delete-status");
    }
  }
  if (!status) {
    console.error("Zeno Video : impossible de trouver le bloc des statistiques pour afficher le statut Cloudinary.");
    return;
  }

  status.textContent = "Vérification de la connexion Cloudinary en cours…";
  status.className = "admin-message status-pending";

  try {
    const { data, error } = await db.functions.invoke("delete-video-permanently", {
      body: { checkOnly: true }
    });

    if (error || !data?.configured) {
      status.textContent = "⚠ Suppression définitive non vérifiée : " +
        (data?.error || error?.message || "La fonction n'a pas confirmé la connexion.") +
        (data?.details ? " (" + data.details + ")" : "");
      status.className = "admin-message error";
      return;
    }

    status.textContent = "✓ Suppression définitive prête : connexions Cloudinary, ImageKit, Mux et Cloudflare R2 vérifiées. Aucun fichier n'a été supprimé.";
    status.className = "admin-message success";
  } catch (error) {
    status.textContent = "⚠ Vérification impossible : " + (error?.message || "erreur de communication avec Supabase.");
    status.className = "admin-message error";
  }
}

async function permanentlyDeleteVideo(video) {
  const provider = video.provider || "cloudinary";
  if (!["cloudinary", "mux", "r2"].includes(provider)) {
    showMessage(videoMessage, "La suppression définitive automatique est disponible pour Cloudinary, Mux et Cloudflare R2.");
    return;
  }
  if (provider === "mux" && !video.mux_asset_id) {
    showMessage(videoMessage, "Mux n'a pas encore fourni l'identifiant de l'asset. Attends la fin du traitement avant la suppression définitive.");
    return;
  }

  const providerName = provider === "mux" ? "Mux" : provider === "r2" ? "Cloudflare R2" : "Cloudinary";
  const confirmed = confirm(
    "SUPPRESSION DÉFINITIVE\n\nLa vidéo « " + video.title +
    " » sera supprimée de " + providerName + " ET de Supabase. Sa couverture hébergée sera supprimée aussi, sauf si elle est encore utilisée par une annonce ou une autre vidéo. Cette action est irréversible.\n\nContinuer ?"
  );
  if (!confirmed) return;

  showMessage(videoMessage, "Suppression définitive de " + providerName + " et Supabase en cours...");
  const buttons = videoList.querySelectorAll("button");
  buttons.forEach(button => button.disabled = true);

  try {
    const { data, error } = await db.functions.invoke("delete-video-permanently", {
      body: { videoId: video.id, deleteVideoAsset: true }
    });

    if (error) {
      let details = error.message;
      try {
        if (error.context && typeof error.context.json === "function") {
          const payload = await error.context.json();
          details = payload.error || payload.message || details;
        }
      } catch {}
      throw new Error(details);
    }

    if (!data?.success) throw new Error(data?.error || "La suppression n'a pas été confirmée.");

    showMessage(videoMessage, data.message || "Vidéo supprimée définitivement de " + providerName + " et de Supabase.");
    await loadAdminVideos();
    await loadAdminAnnouncements();
  } catch (error) {
    showMessage(videoMessage, "Erreur : " + error.message);
    buttons.forEach(button => button.disabled = false);
  }
}

window.zenoAdminSearchContent = (query) => {
  const normalized = String(query || "").trim().toLocaleLowerCase("fr");
  if (!normalized) return [];
  const terms = normalized.split(/\s+/).filter(Boolean);
  const results = [];
  for (const category of categoriesCache) {
    const path = getCategoryPath(category);
    const haystack = (path + " " + (category.genre || "") + " " + (category.description || "")).toLocaleLowerCase("fr");
    if (terms.every(term => haystack.includes(term))) {
      results.push({
        kind: "folder",
        id: category.id,
        title: "▣ " + category.name,
        detail: "Dossier · " + path
      });
    }
  }
  for (const video of adminVideosCache) {
    const category = categoriesCache.find(item => item.id === video.category_id);
    const path = category ? getCategoryPath(category) : "Sans dossier";
    const haystack = (video.title + " " + (video.description || "") + " " + path).toLocaleLowerCase("fr");
    if (terms.every(term => haystack.includes(term))) {
      results.push({
        kind: "video",
        id: video.id,
        categoryId: video.category_id || null,
        announcementId: video.announcement_id || null,
        title: "▶ " + video.title,
        detail: "Vidéo · " + path
      });
    }
  }
  return results.sort((a, b) => {
    const aExact = a.title.toLocaleLowerCase("fr").includes(normalized) ? 0 : 1;
    const bExact = b.title.toLocaleLowerCase("fr").includes(normalized) ? 0 : 1;
    return aExact - bExact || a.title.localeCompare(b.title, "fr");
  });
};

window.addEventListener("zeno:admin-open-search-result", async (event) => {
  const item = event.detail;
  if (!item?.id) return;
  if (item.kind === "folder") {
    activeAdminCategoryId = null;
    activeAdminFolderId = item.id;
    activeAdminFolderReturnId = null;
    window.dispatchEvent(new Event("zeno:admin-show-categories"));
    renderCategoryManager();
    const target = document.querySelector(".category-admin-navigation");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (item.kind === "video") {
    if (item.categoryId && !item.announcementId) {
      await openAdminCategoryVideos(item.categoryId, true);
    } else {
      activeAdminCategoryId = null;
      activeAdminFolderReturnId = null;
      window.dispatchEvent(new Event("zeno:admin-show-videos"));
      await loadAdminVideos();
    }
    document.getElementById("admin-video-item-" + item.id)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
});

async function initializeAdmin() {
  const { data, error } = await db.auth.getSession();
  if (error) {
    showMessage(loginMessage, error.message);
    return;
  }
  if (data.session) await openDashboard(data.session.user);
}

initializeAdmin();
