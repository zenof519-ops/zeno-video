const SUPABASE_URL = "https://pvzucwayxudnnmskkodk.supabase.co";
const SUPABASE_KEY = "sb_publishable_v8D1gyzp2peCtsYj7Zxh8w_PdSAiajV";
const CLOUD_NAME = "wnonuvx4";

let id = document.body?.dataset.videoId || new URLSearchParams(location.search).get("id");
const announcementId = new URLSearchParams(location.search).get("a");
let linkedAnnouncement = null;
const wrap = document.getElementById("player-wrap");
const downloadButton = document.getElementById("download-video");

let viewRegistered = false;
let activeProvider = "unknown";

function captureAnalytics(eventName, properties = {}) {
  try {
    // Send immediately with sendBeacon so the event is not lost during navigation.
    window.posthog?.capture?.(
      eventName,
      { ...properties, provider: activeProvider },
      { transport: "sendBeacon", send_instantly: true }
    );
  } catch {
    // Analytics must never interrupt video playback or downloads.
  }
}

async function registerViewOnce() {
  if (viewRegistered) return;

  viewRegistered = true;
  captureAnalytics("video_launch_requested");

  try {
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/video-counter`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ videoId: id, event: "view" })
      }
    );

    if (!response.ok) {
      viewRegistered = false;
      console.error(
        "Erreur de comptabilisation :",
        await response.text()
      );
    }
  } catch (error) {
    viewRegistered = false;
    console.error(
      "Impossible d'enregistrer le lancement :",
      error
    );
  }
}

function showCoverPreview(video, launchButton, note) {
  if (!video.thumbnail_url) {
    wrap.replaceChildren(launchButton, note);
    return;
  }

  const preview = document.createElement("div");
  preview.style.position = "relative";
  preview.style.width = "100%";
  preview.style.aspectRatio = "16 / 9";
  preview.style.overflow = "hidden";
  preview.style.background = "#000";
  preview.style.borderRadius = "12px";

  const cover = document.createElement("img");
  cover.src = video.thumbnail_url;
  cover.alt = "Couverture de " + (video.title || "la vidéo");
  cover.loading = "eager";
  cover.decoding = "async";
  cover.style.display = "block";
  cover.style.width = "100%";
  cover.style.height = "100%";
  cover.style.objectFit = "contain";
  cover.addEventListener("error", () => {
    preview.remove();
    wrap.replaceChildren(launchButton, note);
  }, { once: true });

  launchButton.style.position = "absolute";
  launchButton.style.left = "50%";
  launchButton.style.top = "50%";
  launchButton.style.transform = "translate(-50%, -50%)";
  launchButton.style.zIndex = "1";
  launchButton.style.margin = "0";
  launchButton.style.whiteSpace = "nowrap";

  preview.append(cover, launchButton);
  wrap.replaceChildren(preview, note);
}

function showViooPlayer(video) {
  const launchButton = document.createElement("button");
  launchButton.type = "button";
  launchButton.className = "btn";
  launchButton.textContent = "▶ Lancer la lecture";

  const note = document.createElement("p");
  note.className = "stats-note";
  note.textContent =
    "Le lancement sera comptabilisé lorsque tu appuieras sur ce bouton.";

  launchButton.addEventListener("click", () => {
    if (launchButton.disabled) return;

    launchButton.disabled = true;
    launchButton.textContent = "Ouverture du lecteur…";

    // Vioo est dans une iframe externe : Zeno compte le clic de lancement,
    // pas le démarrage réel de la lecture dans le lecteur Vioo.
    registerViewOnce();

    const frame = document.createElement("iframe");
    frame.src = video.playback_url;
    frame.loading = "eager";
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.allowFullscreen = true;
    frame.title = video.title;
    frame.referrerPolicy = "strict-origin-when-cross-origin";

    wrap.replaceChildren(frame);
  });

  showCoverPreview(video, launchButton, note);
}

function showMuxPlayer(video) {
  const launchButton = document.createElement("button");
  launchButton.type = "button";
  launchButton.className = "btn";
  launchButton.textContent = "▶ Lancer la lecture";

  const note = document.createElement("p");
  note.className = "stats-note";
  note.textContent = "Le lancement sera comptabilisé lorsque tu appuieras sur ce bouton.";

  launchButton.addEventListener("click", () => {
    if (launchButton.disabled || !video.mux_playback_id) return;
    launchButton.disabled = true;
    launchButton.textContent = "Ouverture du lecteur Mux…";
    registerViewOnce();

    const playerUrl = new URL("https://player.mux.com/" + encodeURIComponent(video.mux_playback_id));
    playerUrl.searchParams.set("accent-color", "#b88cff");
    playerUrl.searchParams.set("metadata-video-id", video.id);
    playerUrl.searchParams.set("metadata-video-title", video.title);

    const frame = document.createElement("iframe");
    frame.src = playerUrl.toString();
    frame.loading = "eager";
    frame.allow = "accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;";
    frame.allowFullscreen = true;
    frame.title = video.title;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.style.width = "100%";
    frame.style.aspectRatio = "16 / 9";
    frame.style.border = "0";
    wrap.replaceChildren(frame);
  });

  showCoverPreview(video, launchButton, note);
}

function showBunnyPlayer(video) {
  const launchButton = document.createElement("button");
  launchButton.type = "button";
  launchButton.className = "btn";
  launchButton.textContent = "▶ Lancer la lecture";

  const note = document.createElement("p");
  note.className = "stats-note";
  note.textContent = "Le lancement sera comptabilisé lorsque tu appuieras sur ce bouton.";

  launchButton.addEventListener("click", () => {
    if (launchButton.disabled) return;
    launchButton.disabled = true;
    launchButton.textContent = "Ouverture du lecteur Bunny…";
    registerViewOnce();

    const frame = document.createElement("iframe");
    frame.src = video.playback_url;
    frame.loading = "eager";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.title = video.title;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.style.width = "100%";
    frame.style.aspectRatio = "16 / 9";
    frame.style.border = "0";
    wrap.replaceChildren(frame);
  });

  if (video.download_url) {
    downloadButton.href = video.download_url;
    downloadButton.hidden = false;
  } else {
    downloadButton.removeAttribute("href");
    downloadButton.hidden = true;
  }
  showCoverPreview(video, launchButton, note);
}

function showCloudinaryPlayer(video, mediaUrl, downloadUrl) {
  const launchButton = document.createElement("button");
  launchButton.type = "button";
  launchButton.className = "btn";
  launchButton.textContent = "▶ Lancer la lecture";
  const note = document.createElement("p");
  note.className = "stats-note";
  note.textContent = "Le lancement sera comptabilisé lorsque la lecture commencera.";
  launchButton.addEventListener("click", async () => {
    if (launchButton.disabled) return;
    launchButton.disabled = true;
    launchButton.textContent = "Ouverture du lecteur…";
    const media = document.createElement("video");
    media.controls = true;
    media.playsInline = true;
    media.preload = "metadata";
    if (video.thumbnail_url) media.poster = video.thumbnail_url;
    media.style.width = "100%";
    media.style.maxWidth = "100%";
    media.style.height = "auto";
    media.style.display = "block";
    media.style.background = "#000";
    media.src = mediaUrl;
    media.addEventListener("playing", registerViewOnce);
    media.addEventListener("error", () => console.error("Erreur de lecture vidéo Cloudinary :", media.error));
    wrap.replaceChildren(media);
    try { await media.play(); } catch { /* Contrôles disponibles si autoplay est refusé. */ }
  });
  downloadButton.href = downloadUrl;
  downloadButton.hidden = false;
  showCoverPreview(video, launchButton, note);
}

function showOneDrivePlayer(video) {
  const launchButton = document.createElement("button");
  launchButton.type = "button";
  launchButton.className = "btn";
  launchButton.textContent = "▶ Lancer la lecture";

  const note = document.createElement("p");
  note.className = "stats-note";
  note.textContent = "Le lancement sera comptabilisé lorsque tu appuieras sur ce bouton.";

  launchButton.addEventListener("click", () => {
    if (launchButton.disabled) return;
    launchButton.disabled = true;
    launchButton.textContent = "Ouverture du lecteur OneDrive…";
    registerViewOnce();

    const frame = document.createElement("iframe");
    frame.src = video.playback_url;
    frame.loading = "eager";
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.allowFullscreen = true;
    frame.title = video.title;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    wrap.replaceChildren(frame);
  });

  showCoverPreview(video, launchButton, note);
}

async function loadVideo() {
  try {
    if (announcementId) {
      const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
      const announcementResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/video_announcements?select=id,title,description,cover_url,scheduled_for&id=eq.${encodeURIComponent(announcementId)}&is_visible=eq.true`,
        { headers }
      );
      if (!announcementResponse.ok) throw new Error("Impossible de récupérer cette annonce.");
      const announcements = await announcementResponse.json();
      const announcement = announcements[0];
      linkedAnnouncement = announcement || null;
      // Compatibilité avec les anciens liens ?a=... : si l'annonce a été masquée
      // après remplacement, retrouver directement la vidéo publiée qui lui est liée.
      const linkedResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/videos?select=id&announcement_id=eq.${encodeURIComponent(announcementId)}&is_published=eq.true&limit=1`,
        { headers }
      );
      if (!linkedResponse.ok) throw new Error("Impossible de vérifier la disponibilité de cette vidéo.");
      const linked = await linkedResponse.json();
      if (!announcement) {
        if (!linked[0]) throw new Error("Annonce introuvable ou vidéo remplacée indisponible.");
        id = linked[0].id;
      } else {
        if (!linked[0]) {
          document.title = announcement.title + " — Bientôt sur Zeno Video";
          document.getElementById("video-title").textContent = announcement.title;
          document.getElementById("video-description").textContent = announcement.description || "";
          const cover = document.createElement("img");
          cover.src = announcement.cover_url;
          cover.alt = "Couverture de " + announcement.title;
          cover.style.display = "block"; cover.style.width = "100%"; cover.style.maxWidth = "900px";
          cover.style.maxHeight = "70vh"; cover.style.objectFit = "contain"; cover.style.margin = "0 auto";
          const label = document.createElement("p"); label.className = "eyebrow"; label.textContent = "À VENIR";
          const message = document.createElement("p"); message.className = "intro";
          message.textContent = announcement.scheduled_for
            ? "Sortie prévue le " + new Date(announcement.scheduled_for).toLocaleString("fr-FR") + "."
            : "Cette vidéo sera bientôt disponible sur Zeno Video.";
          wrap.replaceChildren(cover, label, message);
          downloadButton.hidden = true;
          return;
        }
        id = linked[0].id;
      }
    }
    if (!id) throw new Error("Vidéo introuvable");

    let videos = [];
    const protectedCachedVideo = sessionStorage.getItem("zeno_protected_video_" + id);
    if (protectedCachedVideo) {
      try { videos = [JSON.parse(protectedCachedVideo)]; } catch { sessionStorage.removeItem("zeno_protected_video_" + id); }
    }
    if (!videos.length) {
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/videos?select=id,title,description,thumbnail_url,thumbnail_provider,playback_url,download_url,cloudinary_public_id,format,provider,mux_playback_id,created_at,category_id,subtitle_vtt,subtitle_language,subtitle_label&id=eq.${encodeURIComponent(id)}&is_published=eq.true`,
        { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
      );
      if (!response.ok) throw new Error("Impossible de récupérer cette vidéo.");
      videos = await response.json();
    }
    const video = videos[0];

    if (!video) {
      throw new Error("Vidéo introuvable");
    }
    if (linkedAnnouncement) {
      video.title = linkedAnnouncement.title;
      video.description = linkedAnnouncement.description || "";
      const hasCustomThumbnail = Boolean(video.thumbnail_url) && Boolean(video.thumbnail_provider) && video.thumbnail_provider !== "cloudinary_video";
      video.thumbnail_url = hasCustomThumbnail ? video.thumbnail_url : (linkedAnnouncement.cover_url || video.thumbnail_url);
    }

    const seoTitle = document.body?.dataset.seoTitle || (video.title + " — Zeno Video");
    document.title = seoTitle;
    document.getElementById("video-title").textContent =
      video.title;

    document.getElementById("video-description").textContent =
      video.description || "";

    const provider = video.provider || (video.cloudinary_public_id ? "cloudinary" : "vioo");
    activeProvider = provider;

    if (document.body?.dataset.seoPage === "true") {
    const canonicalUrl = new URL(document.body.dataset.canonicalUrl || location.href);
    const seoThumbnailUrl = document.body.dataset.seoThumbnailUrl || video.thumbnail_url;
    let canonicalLink = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.rel = "canonical";
      document.head.append(canonicalLink);
    }
    canonicalLink.href = canonicalUrl.toString();
    const setMeta = (selector, attribute, key, value) => {
      if (!value) return;
      let element = document.head.querySelector(selector);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.append(element);
      }
      element.content = value;
    };
    const pageDescription = (video.description || document.body.dataset.seoDescription || `Regarde ${video.title} sur Zeno Video.`).slice(0, 300);
    setMeta('meta[name="description"]', "name", "description", pageDescription);
    setMeta('meta[property="og:type"]', "property", "og:type", "video.other");
    setMeta('meta[property="og:site_name"]', "property", "og:site_name", "Zeno Video");
    setMeta('meta[property="og:title"]', "property", "og:title", seoTitle);
    setMeta('meta[property="og:description"]', "property", "og:description", pageDescription);
    setMeta('meta[property="og:url"]', "property", "og:url", canonicalUrl.toString());
    setMeta('meta[property="og:image"]', "property", "og:image", seoThumbnailUrl);
    setMeta('meta[name="twitter:card"]', "name", "twitter:card", seoThumbnailUrl ? "summary_large_image" : "summary");
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", seoTitle);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", pageDescription);
    if (seoThumbnailUrl) setMeta('meta[name="twitter:image"]', "name", "twitter:image", seoThumbnailUrl);
    if (seoThumbnailUrl && video.created_at) {
      const videoData = {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: seoTitle,
        description: pageDescription,
        thumbnailUrl: [seoThumbnailUrl],
        uploadDate: video.created_at,
        mainEntityOfPage: canonicalUrl.toString(),
        inLanguage: "fr"
      };
      if (provider === "mux" && video.mux_playback_id) {
        videoData.embedUrl = "https://player.mux.com/" + encodeURIComponent(video.mux_playback_id);
      } else if (["bunny", "vioo", "onedrive"].includes(provider) && video.playback_url) {
        videoData.embedUrl = video.playback_url;
      } else if (["r2", "deepstorage", "dropbox"].includes(provider) && video.playback_url) {
        videoData.contentUrl = video.playback_url;
      } else if (provider === "cloudinary" && video.cloudinary_public_id) {
        const publicId = video.cloudinary_public_id.split("/").map(encodeURIComponent).join("/");
        videoData.contentUrl = `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/${publicId}.${(video.format || "mp4").toLowerCase()}`;
      }
      let structuredData = document.getElementById("zeno-video-structured-data");
      if (!structuredData) {
        structuredData = document.createElement("script");
        structuredData.id = "zeno-video-structured-data";
        structuredData.type = "application/ld+json";
        document.head.append(structuredData);
      }
      structuredData.textContent = JSON.stringify(videoData);
    }
    }

    activeProvider = provider;

    if (provider === "cloudinary" && video.cloudinary_public_id) {
      const publicId = video.cloudinary_public_id.split("/").map(encodeURIComponent).join("/");
      const format = (video.format || "mp4").toLowerCase();
      const mediaUrl = `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/${publicId}.${format}`;
      const downloadUrl = `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/fl_attachment/${publicId}`;
      showCloudinaryPlayer(video, mediaUrl, downloadUrl);
    } else if (provider === "mux" && video.mux_playback_id) {
      showMuxPlayer(video);
      if (video.download_url) {
        downloadButton.href = video.download_url;
        downloadButton.hidden = false;
      } else {
        downloadButton.hidden = true;
      }
    } else if (provider === "bunny" && video.playback_url) {
      showBunnyPlayer(video);
    } else if (provider === "vioo" && video.playback_url) {
      showViooPlayer(video);
      // Aucun lien de téléchargement direct Vioo n'étant disponible.
      downloadButton.remove();
    } else if (provider === "onedrive" && video.playback_url) {
      showOneDrivePlayer(video);
      if (video.download_url) {
        const downloadUrl = new URL(video.download_url);
        downloadUrl.searchParams.set("download", "1");
        downloadButton.href = downloadUrl.toString();
        downloadButton.hidden = false;
      } else {
        downloadButton.hidden = true;
      }
    } else if (provider === "dropbox" && video.playback_url) {
      const media = document.createElement("video");
      media.controls = true;
      media.playsInline = true;
      media.preload = "metadata";
      if (video.thumbnail_url) media.poster = video.thumbnail_url;
      media.style.width = "100%";
      media.style.maxWidth = "100%";
      media.style.height = "auto";
      media.style.display = "block";
      media.style.background = "#000";
      media.src = video.playback_url;
      media.addEventListener("playing", registerViewOnce);
      media.addEventListener("error", () => {
        console.error("Erreur de lecture Dropbox :", media.error);
      });
      wrap.replaceChildren(media);

      // Dropbox prend en charge dl=1 pour forcer le téléchargement du fichier partagé.
      const downloadUrl = new URL(video.playback_url);
      downloadUrl.searchParams.delete("raw");
      downloadUrl.searchParams.set("dl", "1");
      downloadButton.href = downloadUrl.toString();
      downloadButton.hidden = false;
    } else if (provider === "deepstorage" && video.playback_url) {
      const media = document.createElement("video");
      media.controls = true;
      media.playsInline = true;
      media.preload = "metadata";
      if (video.thumbnail_url) media.poster = video.thumbnail_url;
      media.style.width = "100%";
      media.style.maxWidth = "100%";
      media.style.height = "auto";
      media.style.display = "block";
      media.style.background = "#000";
      let subtitleTrack = null;
      let subtitleUrl = null;
      if (video.subtitle_vtt && /^WEBVTT(?:\s|$)/i.test(video.subtitle_vtt.trim())) {
        subtitleUrl = URL.createObjectURL(new Blob([video.subtitle_vtt], { type: "text/vtt;charset=utf-8" }));
        subtitleTrack = document.createElement("track");
        subtitleTrack.kind = "subtitles";
        subtitleTrack.label = video.subtitle_label || "Français";
        subtitleTrack.srclang = video.subtitle_language || "fr";
        subtitleTrack.src = subtitleUrl;
        subtitleTrack.default = true;
        media.appendChild(subtitleTrack);
        subtitleTrack.addEventListener("load", () => {
          try { subtitleTrack.track.mode = "showing"; } catch {}
        }, { once: true });
      }
      media.src = video.playback_url;
      media.addEventListener("playing", registerViewOnce);
      media.addEventListener("error", () => {
        console.error("Erreur de lecture DeepStorage :", media.error);
      });
      const isIntegratedFrench = !subtitleTrack && video.subtitle_label === "Français intégrés";
      if (isIntegratedFrench) {
        const subtitleControls = document.createElement("div");
        subtitleControls.className = "subtitle-controls";
        subtitleControls.style.cssText = "display:flex;align-items:center;gap:8px;margin:10px 0;color:inherit;";
        const subtitleLabel = document.createElement("label");
        subtitleLabel.textContent = "Sous-titres : ";
        const subtitleSelect = document.createElement("select");
        subtitleSelect.setAttribute("aria-label", "Sous-titres intégrés");
        subtitleSelect.disabled = true;
        subtitleSelect.style.cssText = "max-width:100%;padding:8px;border-radius:8px;background:#211b35;color:inherit;border:1px solid #76649a;";
        const integratedOption = document.createElement("option");
        integratedOption.value = "integrated";
        integratedOption.textContent = video.subtitle_label || "Français intégrés";
        subtitleSelect.appendChild(integratedOption);
        subtitleSelect.value = "integrated";
        subtitleLabel.appendChild(subtitleSelect);
        subtitleControls.appendChild(subtitleLabel);
        wrap.replaceChildren(media, subtitleControls);
      } else {
        const subtitleControls = document.createElement("div");
        subtitleControls.className = "subtitle-controls";
        subtitleControls.style.cssText = "display:flex;align-items:center;gap:8px;margin:10px 0;color:inherit;";
        const subtitleLabel = document.createElement("label");
        subtitleLabel.textContent = "Sous-titres : ";
        const subtitleSelect = document.createElement("select");
        subtitleSelect.setAttribute("aria-label", "Choisir les sous-titres");
        subtitleSelect.style.cssText = "max-width:100%;padding:8px;border-radius:8px;background:#211b35;color:inherit;border:1px solid #76649a;";
        const offOption = document.createElement("option");
        offOption.value = "off";
        offOption.textContent = "Désactivés";
        subtitleSelect.appendChild(offOption);
        if (subtitleTrack) {
          const onOption = document.createElement("option");
          onOption.value = "fr";
          onOption.textContent = video.subtitle_label || "Français";
          subtitleSelect.appendChild(onOption);
          subtitleSelect.value = "fr";
        } else {
          subtitleSelect.disabled = true;
        }
        subtitleSelect.addEventListener("change", () => {
          if (!media.textTracks) return;
          for (const track of media.textTracks) track.mode = "disabled";
          if (subtitleSelect.value !== "off" && media.textTracks.length) media.textTracks[0].mode = "showing";
        });
        subtitleLabel.appendChild(subtitleSelect);
        subtitleControls.appendChild(subtitleLabel);
        wrap.replaceChildren(media, subtitleControls);
        if (!subtitleTrack) {
          const subtitleNote = document.createElement("p");
          subtitleNote.className = "stats-note";
          subtitleNote.textContent = "Aucun fichier de sous-titres français n’est encore associé à cet épisode. Ajoute son fichier SRT ou VTT depuis l’administration.";
          wrap.appendChild(subtitleNote);
        }
      }
      media.addEventListener("emptied", () => { if (subtitleUrl) URL.revokeObjectURL(subtitleUrl); }, { once: true });
      downloadButton.href = video.download_url || video.playback_url;
      downloadButton.hidden = false;
    } else if (provider === "r2" && video.playback_url) {
      const media = document.createElement("video");
      media.controls = true;
      media.playsInline = true;
      media.preload = "metadata";
      if (video.thumbnail_url) media.poster = video.thumbnail_url;
      media.style.width = "100%";
      media.style.maxWidth = "100%";
      media.style.height = "auto";
      media.style.display = "block";
      media.style.background = "#000";
      media.src = video.playback_url;
      media.addEventListener("playing", registerViewOnce);
      media.addEventListener("error", () => {
        console.error("Erreur de lecture Cloudflare R2 :", media.error);
      });
      wrap.replaceChildren(media);
      if ((video.format || "").toLowerCase() === "mkv") {
        const compatibilityNote = document.createElement("p");
        compatibilityNote.className = "stats-note";
        compatibilityNote.textContent = "La lecture directe du MKV dépend du navigateur et des codecs utilisés. Si la vidéo ne démarre pas, utilise le bouton Télécharger.";
        wrap.appendChild(compatibilityNote);
      }
      const downloadUrl = new URL(video.download_url || video.playback_url);
      downloadUrl.searchParams.set("download", "1");
      downloadButton.href = downloadUrl.toString();
      downloadButton.target = "_self";
      downloadButton.hidden = false;
    } else {
      throw new Error("Le lecteur de cette vidéo n'est pas configuré correctement.");
    }

    await initializeVideoComments(id);

  } catch (error) {
    document.getElementById("video-title").textContent =
      error.message;

    document.getElementById("error-message").hidden = false;
    wrap.hidden = true;
  }
}

loadVideo();

// Keep the browser's native link behavior: PostHog records the click,
// while Chrome opens the download in a separate tab without a scripted popup.
downloadButton.target = "_blank";
downloadButton.rel = "noopener noreferrer";

downloadButton.addEventListener("click", () => {
  if (downloadButton.hidden || !id) return;

  // PostHog's sendBeacon transport is designed for events sent as navigation begins.
  captureAnalytics("video_download_requested", { video_id: id });

  // Preserve the existing Zeno download counter without delaying the browser download.
  fetch(`${SUPABASE_URL}/functions/v1/video-counter`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ videoId: id, event: "download" }),
    keepalive: true
  }).then((response) => {
    if (!response.ok) {
      console.error("Comptage du téléchargement impossible :", response.status);
    }
  }).catch((error) => {
    console.error("Comptage du téléchargement impossible :", error);
  });
});

function getShareableVideoUrl() {
  const shareUrl = new URL(location.href);
  shareUrl.searchParams.delete("v");
  shareUrl.searchParams.delete("a");
  if (document.body?.dataset.seoPage === "true") {
    shareUrl.searchParams.delete("id");
  } else if (id) {
    shareUrl.searchParams.set("id", id);
  }
  return shareUrl.toString();
}

document.getElementById("copy-watch-link").onclick = async () => {
  const shareUrl = getShareableVideoUrl();
  try {
    await navigator.clipboard.writeText(shareUrl);
    document.getElementById("copy-watch-link").textContent = "Lien copié !";
  } catch {
    prompt("Copie ce lien :", shareUrl);
  }
};


/* Commentaires publics sans compte — les droits de modification reposent sur un jeton local propre au commentaire. */
const COMMENTS_API = `${SUPABASE_URL}/functions/v1/video-comments`;
const VISITOR_STORAGE_KEY = "zeno-video-comment-visitor-v1";
const COMMENT_TOKENS_KEY = "zeno-video-comment-edit-tokens-v1";
const commentsSection = document.getElementById("comments-section");
const commentsList = document.getElementById("comments-list");
const commentsForm = document.getElementById("comment-form");
const commentsInput = document.getElementById("comment-content");
const commentsMessage = document.getElementById("comment-message");
const commentsSubmit = document.getElementById("comment-submit");
const commentsCancelEdit = document.getElementById("comment-cancel-edit");
const commentsCount = document.getElementById("comments-count");
let currentCommentVideoId = null;
let currentVisitorId = null;
let editingCommentId = null;
let visitorDisplayName = "Visiteur";

function createLocalUuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, char => {
    const value = Math.random() * 16 | 0;
    return (char === "x" ? value : (value & 3 | 8)).toString(16);
  });
}
function getVisitorId() {
  try {
    let value = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!value || !/^[0-9a-f-]{36}$/i.test(value)) {
      value = createLocalUuid();
      localStorage.setItem(VISITOR_STORAGE_KEY, value);
    }
    return value;
  } catch {
    return createLocalUuid();
  }
}
function getCommentTokens() {
  try {
    const value = JSON.parse(localStorage.getItem(COMMENT_TOKENS_KEY) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}
function saveCommentToken(commentId, token) {
  try {
    const tokens = getCommentTokens();
    tokens[commentId] = token;
    localStorage.setItem(COMMENT_TOKENS_KEY, JSON.stringify(tokens));
  } catch {
    setCommentMessage("Ton commentaire est publié, mais le navigateur n’a pas pu mémoriser son droit de modification. Évite d’effacer les données du navigateur.");
  }
}
function setCommentMessage(message, isError = false) {
  if (!commentsMessage) return;
  commentsMessage.textContent = message;
  commentsMessage.className = "admin-message" + (isError ? " error" : "");
}
async function callCommentsApi(payload) {
  const response = await fetch(COMMENTS_API, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Impossible de contacter le service de commentaires.");
  return data;
}
function formatCommentDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}
function createCommentElement(comment, isReply = false) {
  const article = document.createElement("article");
  article.className = isReply ? "comment-card comment-reply" : "comment-card";
  const header = document.createElement("div");
  header.className = "comment-header";
  const author = document.createElement("strong");
  author.textContent = comment.author_name || "Utilisateur";
  const date = document.createElement("time");
  date.dateTime = comment.created_at || "";
  date.textContent = formatCommentDate(comment.created_at);
  header.append(author, date);
  const content = document.createElement("p");
  content.className = "comment-content";
  content.textContent = comment.content || "";
  article.append(header, content);
  if (comment.updated_at && comment.created_at && new Date(comment.updated_at) - new Date(comment.created_at) > 1000) {
    const edited = document.createElement("small");
    edited.className = "comment-edited";
    edited.textContent = "Modifié";
    article.append(edited);
  }
  if (!isReply && comment.author_type === "visitor" && getCommentTokens()[comment.id]) {
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "comment-edit-button";
    edit.textContent = "Modifier";
    edit.addEventListener("click", () => {
      editingCommentId = comment.id;
      commentsInput.value = comment.content || "";
      commentsSubmit.textContent = "Enregistrer la modification";
      commentsCancelEdit.hidden = false;
      setCommentMessage("Tu modifies ton commentaire.");
      commentsInput.focus();
      commentsForm.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    article.append(edit);
  }
  return article;
}
async function renderVideoComments() {
  const result = await callCommentsApi({ action: "list", videoId: currentCommentVideoId });
  const comments = Array.isArray(result.comments) ? result.comments : [];
  const roots = comments.filter(item => !item.parent_id);
  commentsCount.textContent = roots.length + (roots.length > 1 ? " commentaires" : " commentaire");
  commentsList.replaceChildren();
  if (!roots.length) {
    const empty = document.createElement("p");
    empty.className = "comments-empty";
    empty.textContent = "Aucun commentaire pour le moment. Sois le premier à donner ton avis !";
    commentsList.append(empty);
    return;
  }
  const replies = new Map();
  for (const item of comments.filter(item => item.parent_id)) {
    if (!replies.has(item.parent_id)) replies.set(item.parent_id, []);
    replies.get(item.parent_id).push(item);
  }
  for (const item of roots) {
    const group = document.createElement("div");
    group.className = "comment-thread";
    group.append(createCommentElement(item));
    for (const reply of replies.get(item.id) || []) group.append(createCommentElement(reply, true));
    commentsList.append(group);
  }
}
async function initializeVideoComments(videoId) {
  if (!videoId || !commentsSection || !commentsForm) return;
  currentCommentVideoId = videoId;
  currentVisitorId = getVisitorId();
  commentsSection.hidden = false;
  setCommentMessage("Préparation de ton espace de commentaires…");
  try {
    await renderVideoComments();
    setCommentMessage("Aucun compte n’est nécessaire. Ton pseudonyme automatique sera attribué à ton premier commentaire.");
  } catch (error) {
    commentsList.replaceChildren();
    const message = document.createElement("p");
    message.className = "comments-empty";
    message.textContent = error.message;
    commentsList.append(message);
    setCommentMessage(error.message, true);
  }
}
function resetCommentEditor() {
  editingCommentId = null;
  commentsForm.reset();
  commentsSubmit.textContent = "Envoyer le commentaire";
  commentsCancelEdit.hidden = true;
}
commentsCancelEdit?.addEventListener("click", () => {
  resetCommentEditor();
  setCommentMessage("Modification annulée.");
});
commentsForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const content = commentsInput.value.trim();
  if (document.getElementById("comment-website")?.value) return;
  if (!content || content.length > 2000 || !currentCommentVideoId) return;
  commentsSubmit.disabled = true;
  setCommentMessage(editingCommentId ? "Modification en cours…" : "Envoi du commentaire…");
  try {
    if (editingCommentId) {
      const token = getCommentTokens()[editingCommentId];
      if (!token) throw new Error("Le droit de modification n’est plus disponible sur cet appareil.");
      await callCommentsApi({ action: "edit", commentId: editingCommentId, editToken: token, content });
      resetCommentEditor();
      await renderVideoComments();
      setCommentMessage("Ton commentaire a été modifié.");
    } else {
      const editToken = createLocalUuid();
      const result = await callCommentsApi({
        action: "create",
        videoId: currentCommentVideoId,
        visitorId: currentVisitorId,
        editToken,
        content
      });
      if (result.comment?.id) saveCommentToken(result.comment.id, editToken);
      visitorDisplayName = result.comment?.author_name || visitorDisplayName;
      resetCommentEditor();
      await renderVideoComments();
      setCommentMessage("Commentaire envoyé. Merci pour ton avis !");
    }
  } catch (error) {
    setCommentMessage(error.message, true);
  } finally {
    commentsSubmit.disabled = false;
  }
});
