import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ADMIN_ID = "6683090f-57d1-4d9b-b358-6107e909c40f";
const CLOUD_NAME = "wnonuvx4";
const R2_WORKER_URL = "https://zeno-video-media.zenof519.workers.dev";
const ALLOWED_ORIGINS = new Set([
  "https://zenof519-ops.github.io",
  "http://localhost:4321",
  "http://127.0.0.1:4321"
]);

function headersFor(origin: string | null) {
  const allowed = origin && ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://zenof519-ops.github.io";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  };
}

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headersFor(origin), "Content-Type": "application/json" }
  });
}

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function r2ObjectKeyFromUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.hostname !== "zeno-video-media.zenof519.workers.dev" || !url.pathname.startsWith("/media/")) return null;
    const key = url.pathname.slice("/media/".length).split("/").map(segment => decodeURIComponent(segment)).join("/");
    if (!key.startsWith("videos/") || key.includes("..") || key.startsWith("/") || key.includes("\\")) return null;
    return key;
  } catch {
    return null;
  }
}

async function deleteR2Object(key: string, authorization: string, publishableKey: string) {
  if (!key.startsWith("videos/") || key.includes("..") || key.includes("\\")) {
    throw new Error("Clé R2 invalide ou hors du dossier vidéos.");
  }
  const url = new URL("/admin/delete", R2_WORKER_URL);
  url.searchParams.set("key", key);
  const response = await fetch(url.toString(), {
    method: "DELETE",
    headers: { Authorization: authorization, apikey: publishableKey }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success !== true) {
    throw new Error(payload.error || ("Cloudflare R2 HTTP " + response.status));
  }
  return payload.deleted === false ? "objet déjà absent de R2" : "objet supprimé de R2";
}

function normalizedUrl(value: string) {
  const url = new URL(value);
  url.search = "";
  url.hash = "";
  return url.toString();
}

function cloudinaryVideoPublicId(urlValue: string) {
  const url = new URL(urlValue);
  const marker = "/video/upload/";
  const markerIndex = url.pathname.indexOf(marker);
  if (markerIndex < 0) return null;
  const segments = url.pathname.slice(markerIndex + marker.length).split("/").filter(Boolean);
  while (segments.length && (/^v[0-9]+$/.test(segments[0]) || /^(c_|w_|h_|q_|f_|so_|e_|a_|fl_|dpr_|g_|ar_|t_)/.test(segments[0]))) {
    segments.shift();
  }
  if (!segments.length) return null;
  const joined = segments.join("/").replace(/\.[^/.]+$/, "");
  try { return decodeURIComponent(joined); } catch { return joined; }
}

function muxPlaybackIdFromUrl(value: string) {
  try {
    const url = new URL(value);
    if (!["stream.mux.com", "player.mux.com", "image.mux.com"].includes(url.hostname)) return null;
    const segment = url.pathname.split("/").filter(Boolean)[0] || "";
    const playbackId = segment.replace(/\.(m3u8|mp4|jpg|jpeg|png|webp)$/i, "");
    return /^[A-Za-z0-9_-]{10,}$/.test(playbackId) ? playbackId : null;
  } catch {
    return null;
  }
}

function cloudinaryImagePublicId(urlValue: string) {
  const url = new URL(urlValue);
  const marker = "/image/upload/";
  const markerIndex = url.pathname.indexOf(marker);
  if (markerIndex < 0) return null;
  const segments = url.pathname.slice(markerIndex + marker.length).split("/").filter(Boolean);
  while (segments.length && (/^v[0-9]+$/.test(segments[0]) || /^(c_|w_|h_|q_|f_|so_|e_|a_|fl_|dpr_|g_|ar_|t_)/.test(segments[0]))) {
    segments.shift();
  }
  if (!segments.length) return null;
  const joined = segments.join("/").replace(/\.[^/.]+$/, "");
  try { return decodeURIComponent(joined); } catch { return joined; }
}

async function deleteCloudinaryAsset(publicId: string, resourceType: "image" | "video", apiKey: string, apiSecret: string) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signatureBase = `invalidate=true&public_id=${publicId}&timestamp=${timestamp}`;
  const signature = toHex(await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(signatureBase + apiSecret)
  ));
  const form = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: apiKey,
    signature,
    invalidate: "true"
  });
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/destroy`,
    { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form }
  );
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message || `Cloudinary HTTP ${response.status}`);
  }
  if (payload.result !== "ok" && payload.result !== "not found") {
    throw new Error("Cloudinary n'a pas confirmé la suppression : " + String(payload.result || "réponse inconnue"));
  }
  return payload.result as string;
}

async function resolveImageKitFileId(urlValue: string, privateKey: string) {
  const url = new URL(urlValue);
  const filename = decodeURIComponent(url.pathname.split("/").pop() || "");
  if (!filename) return null;
  const query = new URLSearchParams({
    path: "/zeno-covers",
    searchQuery: `name = "${filename.replace(/"/g, "\\\"")}"`,
    limit: "1000"
  });
  const response = await fetch("https://api.imagekit.io/v1/files?" + query.toString(), {
    headers: { Authorization: "Basic " + btoa(privateKey + ":") }
  });
  const payload = await response.json().catch(() => []);
  if (!response.ok) {
    throw new Error(payload.message || `ImageKit HTTP ${response.status} pendant la recherche de la couverture`);
  }
  if (!Array.isArray(payload)) throw new Error("Réponse de recherche ImageKit invalide.");
  const exact = payload.find((file: any) =>
    file?.fileId && file?.url && normalizedUrl(file.url) === normalizedUrl(urlValue)
  );
  if (exact?.fileId) return String(exact.fileId);
  const sameName = payload.filter((file: any) => file?.fileId && file?.name === filename);
  return sameName.length === 1 ? String(sameName[0].fileId) : null;
}

async function purgeImageKitCache(urlValue: string, privateKey: string) {
  const response = await fetch("https://api.imagekit.io/v1/files/purge", {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(privateKey + ":"),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ url: urlValue })
  });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 201 || response.ok) {
    return payload.requestId
      ? "purge CDN demandée (" + payload.requestId + ")"
      : "purge CDN demandée";
  }
  return "purge CDN non confirmée (HTTP " + response.status + ")";
}

async function deleteImageKitFile(fileId: string, urlValue: string, privateKey: string) {
  const response = await fetch("https://api.imagekit.io/v1/files/" + encodeURIComponent(fileId), {
    method: "DELETE",
    headers: { Authorization: "Basic " + btoa(privateKey + ":") }
  });
  if (response.status !== 204 && response.status !== 200 && response.status !== 404) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || `ImageKit HTTP ${response.status}`);
  }
  const deleted = response.status === 404 ? "not found" : "ok";
  const purge = await purgeImageKitCache(urlValue, privateKey);
  return deleted + " · " + purge;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: headersFor(origin) });
  if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origine non autorisée." }, 403, origin);
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405, origin);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Connexion administrateur requise." }, 401, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = req.headers.get("apikey") ??
    Deno.env.get("SUPABASE_ANON_KEY") ??
    (() => {
      try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default; }
      catch { return undefined; }
    })();
  const cloudinaryApiKey = Deno.env.get("CLOUDINARY_API_KEY");
  const cloudinaryApiSecret = Deno.env.get("CLOUDINARY_API_SECRET");
  const imageKitPrivateKey = Deno.env.get("IMAGEKIT_PRIVATE_KEY");
  const muxTokenId = Deno.env.get("MUX_TOKEN_ID");
  const muxTokenSecret = Deno.env.get("MUX_TOKEN_SECRET");

  if (!supabaseUrl || !publishableKey) return json({ error: "Configuration Supabase manquante." }, 500, origin);

  const supabase = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user || userData.user.id !== ADMIN_ID) {
    return json({ error: "Accès réservé à l'administrateur." }, 403, origin);
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ error: "Requête invalide." }, 400, origin);

  if (body.checkOnly === true) {
    let cloudinaryOk = false;
    let imageKitOk = false;
    let muxOk = false;
    let r2Ok = false;
    const details: string[] = [];

    if (cloudinaryApiKey && cloudinaryApiSecret) {
      try {
        const check = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/resources/video/upload?max_results=1`,
          { headers: { Authorization: "Basic " + btoa(cloudinaryApiKey + ":" + cloudinaryApiSecret) } }
        );
        cloudinaryOk = check.ok;
        if (!check.ok) details.push("Cloudinary : " + ((await check.json().catch(() => ({}))).error?.message || `HTTP ${check.status}`));
      } catch (error) { details.push("Cloudinary : " + (error instanceof Error ? error.message : String(error))); }
    } else {
      details.push("Secrets Cloudinary absents.");
    }

    if (imageKitPrivateKey) {
      try {
        const check = await fetch("https://api.imagekit.io/v1/files?limit=1", {
          headers: { Authorization: "Basic " + btoa(imageKitPrivateKey + ":") }
        });
        imageKitOk = check.ok;
        if (!check.ok) details.push("ImageKit : " + ((await check.json().catch(() => ({}))).message || `HTTP ${check.status}`));
      } catch (error) { details.push("ImageKit : " + (error instanceof Error ? error.message : String(error))); }
    } else {
      details.push("IMAGEKIT_PRIVATE_KEY absent.");
    }

    if (muxTokenId && muxTokenSecret) {
      try {
        const check = await fetch("https://api.mux.com/video/v1/assets?limit=1", {
          headers: { Authorization: "Basic " + btoa(muxTokenId + ":" + muxTokenSecret) }
        });
        muxOk = check.ok;
        if (!check.ok) {
          const payload = await check.json().catch(() => ({}));
          details.push("Mux : " + (payload?.error?.messages?.[0] || payload?.error?.message || `HTTP ${check.status}`));
        }
      } catch (error) { details.push("Mux : " + (error instanceof Error ? error.message : String(error))); }
    } else {
      details.push("Secrets MUX_TOKEN_ID / MUX_TOKEN_SECRET absents.");
    }

    try {
      const check = await fetch(R2_WORKER_URL + "/health");
      r2Ok = check.ok;
      if (!r2Ok) details.push("Cloudflare R2 : HTTP " + check.status);
    } catch (error) {
      details.push("Cloudflare R2 : " + (error instanceof Error ? error.message : String(error)));
    }

    const configured = cloudinaryOk && imageKitOk && muxOk && r2Ok;
    return json({
      configured,
      cloudinary: cloudinaryOk,
      imagekit: imageKitOk,
      mux: muxOk,
      r2: r2Ok,
      error: configured ? null : "Une ou plusieurs connexions d'hébergement ne sont pas prêtes.",
      details: details.join(" · ")
    }, 200, origin);
  }


  if (body.announcementId) {
    const announcementId = String(body.announcementId);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(announcementId)) {
      return json({ error: "Identifiant d’annonce invalide." }, 400, origin);
    }

    const { data: announcement, error: announcementError } = await supabase
      .from("video_announcements")
      .select("id,title,media_type,cover_url,video_provider,video_url")
      .eq("id", announcementId)
      .maybeSingle();
    if (announcementError) return json({ error: "Impossible de lire l’annonce : " + announcementError.message }, 500, origin);
    if (!announcement) return json({ error: "Cette annonce n’existe plus dans Supabase." }, 404, origin);

    const { data: linkedVideos, error: linkedVideosError } = await supabase
      .from("videos")
      .select("id,title,provider,playback_url,thumbnail_url,announcement_id")
      .eq("announcement_id", announcementId);
    if (linkedVideosError) return json({ error: "Impossible de vérifier les vidéos associées : " + linkedVideosError.message }, 500, origin);

    // La vidéo associée est conservée : on retire uniquement le lien vers l’annonce.
    // On ne modifie jamais is_published, playback_url, ni les métadonnées de sa couverture.
    const { error: detachError } = await supabase
      .from("videos")
      .update({ announcement_id: null })
      .eq("announcement_id", announcementId);
    if (detachError) return json({ error: "Impossible de dissocier les vidéos. L’annonce et ses fichiers sont conservés.", details: detachError.message }, 500, origin);

    const { data: stillLinked, error: verifyDetachError } = await supabase
      .from("videos")
      .select("id")
      .eq("announcement_id", announcementId)
      .limit(1);
    if (verifyDetachError || stillLinked?.length) {
      return json({ error: "La dissociation des vidéos n’a pas pu être confirmée. L’annonce est conservée.", details: verifyDetachError?.message || "Une vidéo référence encore cette annonce." }, 500, origin);
    }

    const notes: string[] = [];
    const announcementVideoUrl = announcement.video_url as string | null;
    const announcementVideoProvider = announcement.video_provider as string | null;
    let videoAssetResult = "aucun fichier vidéo séparé à supprimer";

    if (announcement.media_type === "video" && announcementVideoUrl) {
      // Une ressource encore utilisée par un épisode ne doit jamais être supprimée chez l'hébergeur.
      const { data: exactVideoReferences, error: videoReferencesError } = await supabase
        .from("videos")
        .select("id")
        .eq("playback_url", announcementVideoUrl)
        .limit(1);

      if (videoReferencesError) {
        videoAssetResult = "fichier vidéo conservé : impossible de vérifier s’il est utilisé par une fiche vidéo";
        notes.push(videoReferencesError.message);
      } else if (exactVideoReferences?.length) {
        videoAssetResult = "fichier vidéo conservé car il est encore référencé par une fiche de la bibliothèque";
      } else if (announcementVideoProvider === "cloudinary") {
        let publicId: string | null = null;
        try { publicId = cloudinaryVideoPublicId(announcementVideoUrl); } catch { publicId = null; }
        if (!publicId) {
          videoAssetResult = "fichier Cloudinary conservé : identifiant impossible à déterminer avec certitude";
        } else {
          const { data: cloudinaryReferences, error: cloudinaryReferencesError } = await supabase
            .from("videos").select("id").eq("cloudinary_public_id", publicId).limit(1);
          if (cloudinaryReferencesError) {
            videoAssetResult = "fichier Cloudinary conservé : impossible de vérifier ses références";
            notes.push(cloudinaryReferencesError.message);
          } else if (cloudinaryReferences?.length) {
            videoAssetResult = "fichier Cloudinary conservé car il est encore utilisé par une vidéo publiée";
          } else if (!cloudinaryApiKey || !cloudinaryApiSecret) {
            videoAssetResult = "fichier Cloudinary non supprimé à distance (connexion de suppression non configurée)";
          } else {
            try {
              videoAssetResult = "fichier Cloudinary : " + await deleteCloudinaryAsset(publicId, "video", cloudinaryApiKey, cloudinaryApiSecret);
            } catch (error) {
              videoAssetResult = "fichier Cloudinary conservé chez l’hébergeur après refus de suppression";
              notes.push(error instanceof Error ? error.message : String(error));
            }
          }
        }
      } else if (announcementVideoProvider === "r2") {
        const key = r2ObjectKeyFromUrl(announcementVideoUrl);
        if (!key) {
          videoAssetResult = "fichier R2 conservé : clé impossible à déterminer avec certitude";
        } else {
          // Comparer l'identité réelle de l'objet R2 (sa clé), pas seulement l'URL.
          // Une URL peut varier par ses paramètres tout en pointant vers le même fichier.
          // En cas d'erreur de lecture, on conserve toujours le fichier par sécurité.
          const [
            { data: allVideoMedia, error: allVideoMediaError },
            { data: otherAnnouncementMedia, error: otherAnnouncementMediaError }
          ] = await Promise.all([
            supabase.from("videos").select("id,playback_url,download_url"),
            supabase.from("video_announcements").select("id,video_url,video_download_url").eq("media_type", "video").neq("id", announcementId)
          ]);
          if (allVideoMediaError || otherAnnouncementMediaError) {
            videoAssetResult = "fichier R2 conservé : impossible de vérifier toutes les références par clé";
            notes.push(allVideoMediaError?.message || otherAnnouncementMediaError?.message || "");
          } else {
            const sameR2ObjectUsedByEpisode = (allVideoMedia || []).some(row =>
              r2ObjectKeyFromUrl(String(row.playback_url || "")) === key ||
              r2ObjectKeyFromUrl(String(row.download_url || "")) === key
            );
            const sameR2ObjectUsedByAnotherAnnouncement = (otherAnnouncementMedia || []).some(row =>
              r2ObjectKeyFromUrl(String(row.video_url || "")) === key ||
              r2ObjectKeyFromUrl(String(row.video_download_url || "")) === key
            );
            if (sameR2ObjectUsedByEpisode || sameR2ObjectUsedByAnotherAnnouncement) {
              videoAssetResult = "fichier R2 conservé car son objet est encore utilisé par un épisode, une vidéo ou une autre annonce";
            } else {
              try {
                videoAssetResult = "fichier Cloudflare R2 : " + await deleteR2Object(key, authorization, publishableKey);
              } catch (error) {
                videoAssetResult = "fichier R2 conservé chez l’hébergeur après refus de suppression";
                notes.push(error instanceof Error ? error.message : String(error));
              }
            }
          }
        }
      } else if (announcementVideoProvider === "mux") {
        const playbackId = muxPlaybackIdFromUrl(announcementVideoUrl);
        if (!playbackId) {
          videoAssetResult = "fichier Mux conservé : Playback ID impossible à identifier avec certitude";
        } else if (!muxTokenId || !muxTokenSecret) {
          videoAssetResult = "fichier Mux non supprimé à distance (connexion de suppression non configurée)";
        } else {
          try {
            // Mux permet de retrouver l'asset propriétaire à partir du Playback ID.
            const lookup = await fetch("https://api.mux.com/video/v1/playback-ids/" + encodeURIComponent(playbackId), {
              headers: { Authorization: "Basic " + btoa(muxTokenId + ":" + muxTokenSecret) }
            });
            const lookupPayload = await lookup.json().catch(() => ({}));
            if (!lookup.ok) throw new Error(lookupPayload?.error?.messages?.[0] || lookupPayload?.error?.message || "Mux HTTP " + lookup.status);
            const asset = lookupPayload?.data?.object;
            if (asset?.type !== "asset" || !asset?.id) {
              videoAssetResult = "fichier Mux conservé : la ressource n’est pas un asset vidéo supprimable";
            } else {
              const { data: muxReferences, error: muxReferencesError } = await supabase
                .from("videos").select("id").eq("mux_asset_id", asset.id).limit(1);
              if (muxReferencesError) {
                videoAssetResult = "fichier Mux conservé : impossible de vérifier ses références";
                notes.push(muxReferencesError.message);
              } else if (muxReferences?.length) {
                videoAssetResult = "fichier Mux conservé car son asset est encore utilisé par un épisode de la bibliothèque";
              } else {
                const deletion = await fetch("https://api.mux.com/video/v1/assets/" + encodeURIComponent(String(asset.id)), {
                  method: "DELETE",
                  headers: { Authorization: "Basic " + btoa(muxTokenId + ":" + muxTokenSecret) }
                });
                if (deletion.status !== 204 && deletion.status !== 404) {
                  const deletionPayload = await deletion.json().catch(() => ({}));
                  throw new Error(deletionPayload?.error?.messages?.[0] || deletionPayload?.error?.message || "Mux HTTP " + deletion.status);
                }
                videoAssetResult = deletion.status === 404 ? "asset Mux déjà absent" : "asset Mux supprimé";
              }
            }
          } catch (error) {
            videoAssetResult = "fichier Mux conservé chez l’hébergeur après échec de suppression";
            notes.push(error instanceof Error ? error.message : String(error));
          }
        }
      } else {
        videoAssetResult = "fichier vidéo conservé chez " + (announcementVideoProvider || "l’hébergeur externe") + " (suppression distante non disponible dans Zeno Video)";
      }
    } else if (announcement.media_type === "video" && !announcementVideoUrl) {
      videoAssetResult = "aucun fichier d’annonce séparé : la vidéo associée est conservée dans la bibliothèque";
    }

    const coverUrl = announcement.cover_url as string | null;
    let coverResult = "aucune couverture";
    if (coverUrl) {
      const [
        { data: otherVideos, error: otherVideosError },
        { data: otherAnnouncements, error: otherAnnouncementsError },
        { data: categories, error: categoriesError }
      ] = await Promise.all([
        supabase.from("videos").select("id").eq("thumbnail_url", coverUrl).limit(1),
        supabase.from("video_announcements").select("id").eq("cover_url", coverUrl).neq("id", announcementId).limit(1),
        supabase.from("video_categories").select("id").eq("cover_url", coverUrl).limit(1)
      ]);

      if (otherVideosError || otherAnnouncementsError || categoriesError) {
        coverResult = "couverture conservée : impossible de confirmer qu’elle n’est plus utilisée";
        notes.push(otherVideosError?.message || otherAnnouncementsError?.message || categoriesError?.message || "");
      } else if (otherVideos?.length || otherAnnouncements?.length || categories?.length) {
        coverResult = "couverture conservée car elle est encore utilisée par une vidéo, une annonce ou un dossier";
      } else {
        let coverProvider: string | null = null;
        if (coverUrl.includes("ik.imagekit.io")) coverProvider = "imagekit";
        else if (coverUrl.includes("res.cloudinary.com") && coverUrl.includes("/image/upload/")) coverProvider = "cloudinary";
        else if (coverUrl.includes("zeno-video-media.zenof519.workers.dev/media/")) coverProvider = "r2";

        if (coverProvider === "cloudinary") {
          if (!cloudinaryApiKey || !cloudinaryApiSecret) {
            coverResult = "couverture Cloudinary conservée chez l’hébergeur (connexion de suppression non configurée)";
          } else {
            let publicId: string | null = null;
            try { publicId = cloudinaryImagePublicId(coverUrl); } catch { publicId = null; }
            if (!publicId) {
              coverResult = "couverture Cloudinary conservée : identifiant impossible à déterminer avec certitude";
            } else {
              try { coverResult = "couverture Cloudinary : " + await deleteCloudinaryAsset(publicId, "image", cloudinaryApiKey, cloudinaryApiSecret); }
              catch (error) {
                coverResult = "couverture Cloudinary conservée chez l’hébergeur après refus de suppression";
                notes.push(error instanceof Error ? error.message : String(error));
              }
            }
          }
        } else if (coverProvider === "imagekit") {
          if (!imageKitPrivateKey) {
            coverResult = "couverture ImageKit conservée chez l’hébergeur (connexion de suppression non configurée)";
          } else {
            try {
              const fileId = await resolveImageKitFileId(coverUrl, imageKitPrivateKey);
              if (fileId) coverResult = "couverture ImageKit : " + await deleteImageKitFile(fileId, coverUrl, imageKitPrivateKey);
              else coverResult = "couverture ImageKit déjà absente ou introuvable ; référence Supabase nettoyée";
            } catch (error) {
              coverResult = "couverture ImageKit conservée chez l’hébergeur après échec de suppression";
              notes.push(error instanceof Error ? error.message : String(error));
            }
          }
        } else if (coverProvider === "r2") {
          const key = r2ObjectKeyFromUrl(coverUrl);
          if (!key) {
            coverResult = "couverture R2 conservée : clé impossible à déterminer avec certitude";
          } else {
            try { coverResult = "couverture Cloudflare R2 : " + await deleteR2Object(key, authorization, publishableKey); }
            catch (error) {
              coverResult = "couverture R2 conservée chez l’hébergeur après refus de suppression";
              notes.push(error instanceof Error ? error.message : String(error));
            }
          }
        } else {
          coverResult = "couverture externe conservée chez son hébergeur (suppression distante non disponible)";
        }
      }
    }

    const { data: deletedAnnouncement, error: deleteAnnouncementError } = await supabase
      .from("video_announcements")
      .delete()
      .eq("id", announcementId)
      .select("id");
    if (deleteAnnouncementError || !deletedAnnouncement?.length) {
      return json({
        error: "Les médias ont été traités, mais l’annonce n’a pas pu être supprimée de Supabase.",
        details: deleteAnnouncementError?.message || "Aucune annonce supprimée.",
        video: videoAssetResult,
        cover: coverResult,
        linkedVideosPreserved: linkedVideos?.length || 0
      }, 500, origin);
    }

    const linkedCount = linkedVideos?.length || 0;
    const message = "Annonce supprimée définitivement de Supabase. " +
      (linkedCount ? linkedCount + " vidéo(s) dissociée(s) et conservée(s) sans modifier leur publication ni leur couverture. " : "") +
      videoAssetResult + ". " + coverResult + ".";
    return json({
      success: true,
      title: announcement.title,
      video: videoAssetResult,
      cover: coverResult,
      linkedVideosPreserved: linkedCount,
      details: notes.filter(Boolean),
      message
    }, 200, origin);
  }


  if (body.categoryId) {
    const categoryId = String(body.categoryId);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId)) {
      return json({ error: "Identifiant de catégorie invalide." }, 400, origin);
    }

    const { data: category, error: categoryError } = await supabase
      .from("video_categories")
      .select("id,name,cover_url,cover_provider,cover_cloudinary_public_id,cover_imagekit_file_id")
      .eq("id", categoryId)
      .maybeSingle();
    if (categoryError) return json({ error: "Impossible de lire la catégorie : " + categoryError.message }, 500, origin);
    if (!category) return json({ error: "Cette catégorie n'existe plus." }, 404, origin);

    const preserveVideos = body.preserveVideos === true;
    const { data: remainingVideos, error: remainingError } = await supabase
      .from("videos").select("id").eq("category_id", categoryId).limit(1);
    if (remainingError) return json({ error: "Impossible de vérifier le contenu de la catégorie : " + remainingError.message }, 500, origin);
    if (remainingVideos?.length && preserveVideos) {
      const { error: unassignError } = await supabase.from("videos").update({ category_id: null }).eq("category_id", categoryId);
      if (unassignError) return json({ error: "Impossible de retirer les vidéos du dossier. La catégorie est conservée.", details: unassignError.message }, 500, origin);
    } else if (remainingVideos?.length) {
      return json({ error: "La catégorie contient encore des vidéos. Termine d'abord leur suppression puis réessaie." }, 409, origin);
    }

    let coverResult = "aucune couverture";
    const coverUrl = category.cover_url as string | null;
    let coverProvider = category.cover_provider as string | null;
    if (!coverProvider && coverUrl) {
      if (coverUrl.includes("ik.imagekit.io")) coverProvider = "imagekit";
      else if (coverUrl.includes("res.cloudinary.com") && coverUrl.includes("/image/upload/")) coverProvider = "cloudinary";
      else if (coverUrl.includes("zeno-video-media.zenof519.workers.dev/media/")) coverProvider = "r2";
      else coverProvider = "external";
    }

    if (coverUrl) {
      const [
        { data: otherCategories, error: otherCategoriesError },
        { data: otherVideos, error: otherVideosError },
        { data: announcements, error: announcementsError }
      ] = await Promise.all([
        supabase.from("video_categories").select("id").eq("cover_url", coverUrl).neq("id", categoryId).limit(1),
        supabase.from("videos").select("id").eq("thumbnail_url", coverUrl).limit(1),
        supabase.from("video_announcements").select("id").eq("cover_url", coverUrl).limit(1)
      ]);
      if (otherCategoriesError || otherVideosError || announcementsError) {
        return json({ error: "Impossible de vérifier si la couverture est partagée. La catégorie est conservée.", details: otherCategoriesError?.message || otherVideosError?.message || announcementsError?.message }, 500, origin);
      }
      const shared = Boolean(otherCategories?.length || otherVideos?.length || announcements?.length);
      if (shared) {
        coverResult = "couverture conservée car elle est encore utilisée ailleurs";
      } else if (coverProvider === "cloudinary") {
        if (!cloudinaryApiKey || !cloudinaryApiSecret) {
          coverResult = "couverture Cloudinary conservée chez l'hébergeur (connexion de suppression non configurée)";
        } else {
          let publicId = category.cover_cloudinary_public_id as string | null;
          if (!publicId) {
            try { publicId = cloudinaryImagePublicId(coverUrl); } catch { publicId = null; }
          }
          if (!publicId) return json({ error: "Impossible d'identifier précisément la couverture Cloudinary. La catégorie est conservée." }, 422, origin);
          try { coverResult = "couverture Cloudinary supprimée : " + await deleteCloudinaryAsset(publicId, "image", cloudinaryApiKey, cloudinaryApiSecret); }
          catch (error) { return json({ error: "Cloudinary a refusé la suppression de la couverture. La catégorie est conservée.", details: error instanceof Error ? error.message : String(error) }, 502, origin); }
        }
      } else if (coverProvider === "r2") {
        const key = r2ObjectKeyFromUrl(coverUrl);
        if (!key) return json({ error: "Impossible d'identifier précisément la couverture Cloudflare R2. La catégorie est conservée." }, 422, origin);
        try { coverResult = "couverture Cloudflare R2 : " + await deleteR2Object(key, authorization, publishableKey); }
        catch (error) { return json({ error: "Cloudflare R2 a refusé la suppression de la couverture. La catégorie est conservée.", details: error instanceof Error ? error.message : String(error) }, 502, origin); }
      } else if (coverProvider === "imagekit") {
        if (!imageKitPrivateKey) {
          coverResult = "couverture ImageKit conservée chez l'hébergeur (connexion de suppression non configurée)";
        } else {
          let fileId = category.cover_imagekit_file_id as string | null;
          try { if (!fileId) fileId = await resolveImageKitFileId(coverUrl, imageKitPrivateKey); }
          catch (error) { return json({ error: "Impossible d'identifier la couverture ImageKit. La catégorie est conservée.", details: error instanceof Error ? error.message : String(error) }, 502, origin); }
          if (fileId) {
            try { coverResult = "couverture ImageKit supprimée : " + await deleteImageKitFile(fileId, coverUrl, imageKitPrivateKey); }
            catch (error) { return json({ error: "ImageKit a refusé la suppression de la couverture. La catégorie est conservée.", details: error instanceof Error ? error.message : String(error) }, 502, origin); }
          } else {
            coverResult = "couverture ImageKit déjà absente";
          }
        }
      } else {
        coverResult = "couverture externe conservée chez son hébergeur";
      }
    }

    const { data: deletedCategory, error: deleteCategoryError } = await supabase
      .from("video_categories").delete().eq("id", categoryId).select("id");
    if (deleteCategoryError || !deletedCategory?.length) {
      return json({ error: "La couverture a été traitée, mais la catégorie n'a pas pu être supprimée.", details: deleteCategoryError?.message || "Aucune catégorie supprimée.", cover: coverResult }, 500, origin);
    }
    const message = preserveVideos
      ? "Catégorie supprimée. Les vidéos ont été conservées dans la bibliothèque sans catégorie. " + coverResult + "."
      : "Catégorie et fiches vidéo supprimées de Supabase. " + coverResult + ".";
    return json({ success: true, category: category.name, cover: coverResult, videosPreserved: preserveVideos, message }, 200, origin);
  }

  const videoId = String(body.videoId ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(videoId)) {
    return json({ error: "Identifiant vidéo invalide." }, 400, origin);
  }
  const deleteVideoAsset = body.deleteVideoAsset === true;

  const { data: video, error: selectError } = await supabase
    .from("videos")
    .select("id,title,provider,cloudinary_public_id,mux_asset_id,playback_url,thumbnail_url,thumbnail_provider,thumbnail_cloudinary_public_id,thumbnail_imagekit_file_id,announcement_id")
    .eq("id", videoId)
    .maybeSingle();

  if (selectError) return json({ error: "Impossible de lire la vidéo : " + selectError.message }, 500, origin);
  if (!video) return json({ error: "Cette vidéo n'existe plus dans la bibliothèque." }, 404, origin);
  const videoProvider = (video.provider || "cloudinary") as string;
  if (deleteVideoAsset && !["cloudinary", "mux", "r2"].includes(videoProvider)) {
    return json({ error: "La suppression définitive du fichier source n'est disponible que pour Cloudinary, Mux et Cloudflare R2." }, 400, origin);
  }
  if (deleteVideoAsset && videoProvider === "cloudinary" && !video.cloudinary_public_id) {
    return json({ error: "Aucun identifiant vidéo Cloudinary n'est associé à cette fiche." }, 400, origin);
  }
  if (deleteVideoAsset && videoProvider === "mux" && !video.mux_asset_id) {
    return json({ error: "Aucun identifiant d'asset Mux n'est associé à cette vidéo. Le fichier n'est peut-être pas encore prêt sur Mux." }, 409, origin);
  }
  if (deleteVideoAsset && videoProvider === "mux" && (!muxTokenId || !muxTokenSecret)) {
    return json({ error: "Secrets Mux absents : vérifie MUX_TOKEN_ID et MUX_TOKEN_SECRET dans les secrets Edge Functions." }, 503, origin);
  }

  let coverResult = "aucune couverture";
  const thumbnailUrl = video.thumbnail_url as string | null;
  let coverProvider = video.thumbnail_provider as string | null;
  if (!coverProvider && thumbnailUrl) {
    if (thumbnailUrl.includes("ik.imagekit.io")) coverProvider = "imagekit";
    else if (thumbnailUrl.includes("res.cloudinary.com") && thumbnailUrl.includes("/image/upload/")) coverProvider = "cloudinary";
    else if (thumbnailUrl.includes("res.cloudinary.com") && thumbnailUrl.includes("/video/upload/")) coverProvider = "cloudinary_video";
    else if (thumbnailUrl.includes("image.mux.com")) coverProvider = "mux";
    else if (thumbnailUrl.includes("zeno-video-media.zenof519.workers.dev/media/")) coverProvider = "r2";
  }

  let coverIsShared = false;
  if (thumbnailUrl) {
    const [
      { data: otherVideos, error: otherVideosError },
      { data: announcements, error: announcementsError },
      { data: categories, error: categoriesError }
    ] = await Promise.all([
      supabase.from("videos").select("id").eq("thumbnail_url", thumbnailUrl).neq("id", videoId).limit(1),
      supabase.from("video_announcements").select("id").eq("cover_url", thumbnailUrl).limit(1),
      supabase.from("video_categories").select("id").eq("cover_url", thumbnailUrl).limit(1)
    ]);
    if (otherVideosError || announcementsError || categoriesError) {
      return json({ error: "Impossible de vérifier si la couverture est encore utilisée. Aucun fichier de couverture n'a été supprimé.", details: otherVideosError?.message || announcementsError?.message || categoriesError?.message }, 500, origin);
    }
    coverIsShared = Boolean(otherVideos?.length || announcements?.length || categories?.length);
  }

  if (deleteVideoAsset && coverIsShared && (coverProvider === "mux" || coverProvider === "cloudinary_video")) {
    return json({ error: "Suppression interrompue : cette miniature est encore utilisée par une annonce ou une autre vidéo. Modifie d'abord cette référence pour éviter de casser son affichage." }, 409, origin);
  }

  const r2VideoKey = deleteVideoAsset && videoProvider === "r2"
    ? r2ObjectKeyFromUrl(String(video.playback_url || ""))
    : null;
  if (deleteVideoAsset && videoProvider === "r2" && !r2VideoKey) {
    return json({ error: "Impossible d'identifier précisément le fichier vidéo Cloudflare R2. La fiche est conservée." }, 422, origin);
  }
  const r2CoverKey = thumbnailUrl && !coverIsShared && coverProvider === "r2"
    ? r2ObjectKeyFromUrl(thumbnailUrl)
    : null;
  if (thumbnailUrl && !coverIsShared && coverProvider === "r2" && !r2CoverKey) {
    return json({ error: "Impossible d'identifier précisément la couverture Cloudflare R2. La fiche vidéo est conservée." }, 422, origin);
  }

  let resolvedImageKitFileId = video.thumbnail_imagekit_file_id as string | null;
  let resolvedCloudinaryCoverPublicId = (video.thumbnail_cloudinary_public_id as string | null) || null;
  if (thumbnailUrl && !coverIsShared && coverProvider === "imagekit" && imageKitPrivateKey) {
    try {
      if (!resolvedImageKitFileId) resolvedImageKitFileId = await resolveImageKitFileId(thumbnailUrl, imageKitPrivateKey);
    } catch (error) {
      return json({ error: "Impossible d'identifier la couverture ImageKit. La vidéo n'a pas été supprimée.", details: error instanceof Error ? error.message : String(error) }, 502, origin);
    }
  }
  if (thumbnailUrl && !coverIsShared && coverProvider === "cloudinary" && cloudinaryApiKey && cloudinaryApiSecret) {
    try {
      if (!resolvedCloudinaryCoverPublicId) resolvedCloudinaryCoverPublicId = cloudinaryImagePublicId(thumbnailUrl);
    } catch {
      resolvedCloudinaryCoverPublicId = null;
    }
    if (!resolvedCloudinaryCoverPublicId) return json({ error: "Impossible d'identifier précisément la couverture Cloudinary. La vidéo n'a pas été supprimée." }, 422, origin);
  }

  let videoResult = "fichier vidéo conservé chez l'hébergeur";
  if (deleteVideoAsset && videoProvider === "mux") {
    try {
      const response = await fetch("https://api.mux.com/video/v1/assets/" + encodeURIComponent(String(video.mux_asset_id)), {
        method: "DELETE",
        headers: { Authorization: "Basic " + btoa(muxTokenId + ":" + muxTokenSecret) }
      });
      if (response.status !== 204 && response.status !== 404) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.error?.messages?.[0] || payload?.error?.message || `Mux HTTP ${response.status}`);
      }
      videoResult = response.status === 404 ? "asset déjà absent de Mux" : "asset supprimé de Mux";
    } catch (error) {
      return json({ error: "Mux a refusé la suppression de la vidéo. La fiche et sa couverture sont conservées.", details: error instanceof Error ? error.message : String(error) }, 502, origin);
    }
  } else if (deleteVideoAsset && videoProvider === "r2") {
    try {
      videoResult = await deleteR2Object(r2VideoKey as string, authorization, publishableKey);
    } catch (error) {
      return json({ error: "Cloudflare R2 a refusé la suppression de la vidéo. La fiche et sa couverture sont conservées.", details: error instanceof Error ? error.message : String(error) }, 502, origin);
    }
  } else if (deleteVideoAsset && videoProvider === "cloudinary") {
    if (!cloudinaryApiKey || !cloudinaryApiSecret) {
      return json({ error: "Secrets Cloudinary absents : vérifie CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET." }, 503, origin);
    }
    try {
      videoResult = await deleteCloudinaryAsset(video.cloudinary_public_id, "video", cloudinaryApiKey, cloudinaryApiSecret);
    } catch (error) {
      return json({ error: "Cloudinary a refusé la suppression de la vidéo. La fiche et sa couverture sont conservées.", details: error instanceof Error ? error.message : String(error) }, 502, origin);
    }
  }

  if (thumbnailUrl && coverProvider === "mux") {
    coverResult = deleteVideoAsset && videoProvider === "mux"
      ? "miniature Mux supprimée avec l'asset"
      : "miniature Mux conservée avec l'asset vidéo";
  } else if (thumbnailUrl && coverIsShared) {
    coverResult = "couverture conservée car elle est encore utilisée par une autre vidéo ou une annonce";
  } else if (thumbnailUrl && coverProvider === "r2") {
    try { coverResult = await deleteR2Object(r2CoverKey as string, authorization, publishableKey); }
    catch (error) {
      return json({ error: "Cloudflare R2 a refusé la suppression de la couverture. La fiche vidéo reste dans Supabase.", details: error instanceof Error ? error.message : String(error), video: videoResult }, 502, origin);
    }
  } else if (thumbnailUrl && coverProvider === "imagekit") {
    if (!imageKitPrivateKey) {
      coverResult = "couverture ImageKit conservée chez l'hébergeur (connexion de suppression non configurée)";
    } else {
      const fileId = resolvedImageKitFileId;
      if (fileId) {
        try { coverResult = await deleteImageKitFile(fileId, thumbnailUrl, imageKitPrivateKey); }
        catch (error) {
          return json({ error: "ImageKit a refusé la suppression de la couverture. La fiche vidéo reste dans Supabase.", details: error instanceof Error ? error.message : String(error), video: videoResult }, 502, origin);
        }
      } else {
        coverResult = "couverture ImageKit déjà absente";
      }
    }
  } else if (thumbnailUrl && coverProvider === "cloudinary") {
    if (!cloudinaryApiKey || !cloudinaryApiSecret) {
      coverResult = "couverture Cloudinary conservée chez l'hébergeur (connexion de suppression non configurée)";
    } else {
      const publicId = resolvedCloudinaryCoverPublicId as string;
      if (!publicId) return json({ error: "Impossible d'identifier précisément la couverture Cloudinary. La fiche vidéo reste dans Supabase.", video: videoResult }, 422, origin);
      try { coverResult = await deleteCloudinaryAsset(publicId, "image", cloudinaryApiKey, cloudinaryApiSecret); }
      catch (error) {
        return json({ error: "Cloudinary a refusé la suppression de la couverture. La fiche vidéo reste dans Supabase.", details: error instanceof Error ? error.message : String(error), video: videoResult }, 502, origin);
      }
    }
  } else if (thumbnailUrl && coverProvider === "cloudinary_video") {
    coverResult = deleteVideoAsset && videoProvider === "cloudinary"
      ? "miniature supprimée avec la vidéo source"
      : "miniature générée par la vidéo source : elle reste chez l'hébergeur tant que la vidéo est conservée";
  } else if (thumbnailUrl) {
    coverResult = "URL externe non gérée : référence retirée de Supabase uniquement";
  }

  const { data: deletedRows, error: deleteError } = await supabase
    .from("videos")
    .delete()
    .eq("id", videoId)
    .select("id");
  if (deleteError || !deletedRows?.length) {
    return json({
      error: "Les fichiers distants ont été traités, mais la fiche vidéo n'a pas pu être supprimée de Supabase.",
      details: deleteError?.message ?? "Aucune ligne supprimée.",
      cover: coverResult,
      video: videoResult
    }, 500, origin);
  }

  const message = deleteVideoAsset
    ? `Vidéo supprimée de ${videoProvider === "mux" ? "Mux" : videoProvider === "r2" ? "Cloudflare R2" : "Cloudinary"} et de Supabase. ${coverResult}.`
    : coverResult.startsWith("miniature générée")
      ? "Vidéo retirée de Supabase. La miniature automatique reste liée au fichier vidéo conservé chez son hébergeur."
      : coverResult.startsWith("URL externe")
        ? "Vidéo retirée de Supabase. La référence de couverture externe a été retirée, mais le fichier externe n'a pas été touché."
        : "Vidéo retirée de Supabase ; " + coverResult + ".";
  return json({ success: true, title: video.title, cover: coverResult, video: videoResult, message }, 200, origin);
});
