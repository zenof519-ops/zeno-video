const SITE_URL = "https://zenof519-ops.github.io/zeno-video/";
const SUPABASE_URL = "https://pvzucwayxudnnmskkodk.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_v8D1gyzp2peCtsYj7Zxh8w_PdSAiajV";
const CLOUDINARY_CLOUD_NAME = "wnonuvx4";
const EXCLUDED_CATEGORY = "dbs beerus remake";

// Fiche SEO publique sans média pour cette vidéo du dossier songs/edits.
// La lecture reste protégée : le lecteur et ses URLs média ne sont remis qu'après vérification du PIN.
const PIN_PROTECTED_SEO_ENTRIES = [{
  id: "8e349df5-a662-4d1f-a475-c12301e90dbe",
  title: "Gogeta test",
  description: "Test du site. Cette vidéo est rangée dans le dossier songs/edits de Zeno Video. Le dossier reste protégé par un code PIN : saisis le code pour accéder à la lecture.",
  categoryPath: "songs/edits",
  categoryId: "1d5adc26-2dd9-4137-8cdd-a4715bb83a41",
  canonicalUrl: new URL("video/8e349df5-a662-4d1f-a475-c12301e90dbe/", SITE_URL).toString(),
  seoTitle: "Gogeta test — songs/edits | Zeno Video",
  seoDescription: "Gogeta test : vidéo de démonstration rangée dans le dossier songs/edits de Zeno Video. L'accès à la lecture reste protégé par le code PIN du dossier.",
  thumbnailUrl: null,
  uploadDate: null,
  contentUrl: null,
  embedUrl: null,
  requiresPin: true
}];

async function readPublicRows(table, query) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: SUPABASE_PUBLIC_KEY, Authorization: `Bearer ${SUPABASE_PUBLIC_KEY}`, Accept: "application/json" }
  });
  if (!response.ok) throw new Error(`Supabase public SEO query failed for ${table} (HTTP ${response.status}).`);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error(`Supabase returned an invalid ${table} response.`);
  return rows;
}

function safeHttpsUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "http:" && url.hostname === "res.cloudinary.com") url.protocol = "https:";
    return url.protocol === "https:" ? url.toString() : null;
  } catch { return null; }
}

function normalizedName(value) {
  return String(value || "").trim().toLocaleLowerCase("fr");
}

function isExcludedName(value) {
  return normalizedName(value).includes(EXCLUDED_CATEGORY);
}

function buildCategoryPath(categoryId, categoriesById) {
  const names = [];
  const seen = new Set();
  let current = categoriesById.get(categoryId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.name);
    current = current.parent_id ? categoriesById.get(current.parent_id) : null;
  }
  return names.join(" — ");
}

function categoryAllowsIndexing(categoryId, categoriesById) {
  const seen = new Set();
  let current = categoriesById.get(categoryId);
  while (current) {
    if (seen.has(current.id)) return false;
    seen.add(current.id);
    if (current.is_hidden || current.is_pin_protected || isExcludedName(current.name)) return false;
    current = current.parent_id ? categoriesById.get(current.parent_id) : null;
  }
  return true;
}

function getMediaMetadata(video) {
  const provider = String(video.provider || "cloudinary").toLowerCase();
  const playbackUrl = safeHttpsUrl(video.playback_url);
  if (provider === "cloudinary" && video.cloudinary_public_id) {
    const publicId = String(video.cloudinary_public_id).split("/").map(encodeURIComponent).join("/");
    const format = String(video.format || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
    return { contentUrl: `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/video/upload/${publicId}.${format}` };
  }
  if (provider === "mux" && video.mux_playback_id) return { embedUrl: `https://player.mux.com/${encodeURIComponent(video.mux_playback_id)}` };
  if (["bunny", "vioo", "onedrive"].includes(provider) && playbackUrl) return { embedUrl: playbackUrl };
  if (playbackUrl) return { contentUrl: playbackUrl };
  return null;
}

export async function getPublicSeoVideos() {
  const videoQuery = new URLSearchParams({
    select: "id,title,description,thumbnail_url,created_at,provider,playback_url,download_url,cloudinary_public_id,format,mux_playback_id,category_id,is_published",
    is_published: "eq.true", order: "created_at.desc", limit: "1000"
  });
  const categoryQuery = new URLSearchParams({
    select: "id,name,parent_id,is_hidden,is_pin_protected", limit: "1000"
  });
  const [videos, categories] = await Promise.all([
    readPublicRows("videos", videoQuery.toString()),
    readPublicRows("video_categories", categoryQuery.toString())
  ]);
  const categoriesById = new Map(categories.map(category => [category.id, category]));

  return videos.filter(video => {
    if (!video.is_published || !video.id || !String(video.title || "").trim()) return false;
    if (isExcludedName(video.title) || !categoryAllowsIndexing(video.category_id, categoriesById)) return false;
    return Boolean(getMediaMetadata(video));
  }).map(video => {
    const categoryPath = buildCategoryPath(video.category_id, categoriesById);
    const canonicalUrl = new URL(`video/${encodeURIComponent(video.id)}/`, SITE_URL).toString();
    const title = String(video.title).trim();
    const seoTitle = `${title}${categoryPath ? ` — ${categoryPath}` : ""} | Zeno Video`;
    const description = String(video.description || "").trim();
    const seoDescription = (description || `Regarde ${title}${categoryPath ? ` de ${categoryPath}` : ""} sur Zeno Video. Lecture en ligne sans compte.`).slice(0, 300);
    const thumbnailUrl = safeHttpsUrl(video.thumbnail_url);
    const parsedDate = video.created_at ? new Date(video.created_at) : null;
    const uploadDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null;
    const media = getMediaMetadata(video);
    return { id: video.id, title, description, categoryPath, canonicalUrl, seoTitle, seoDescription, thumbnailUrl, uploadDate, contentUrl: media.contentUrl || null, embedUrl: media.embedUrl || null };
  }).concat(PIN_PROTECTED_SEO_ENTRIES).sort((a, b) => String(b.uploadDate || "").localeCompare(String(a.uploadDate || "")));
}
