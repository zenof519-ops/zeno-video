const SUPABASE_URL = "https://pvzucwayxudnnmskkodk.supabase.co";
const SUPABASE_KEY = "sb_publishable_v8D1gyzp2peCtsYj7Zxh8w_PdSAiajV";
const CLOUD_NAME = "wnonuvx4";

const grid = document.getElementById("video-grid");
const count = document.getElementById("video-count");
const empty = document.getElementById("empty-message");
const categoryFilters = document.getElementById("category-filters");

async function registerDownload(videoId) {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/video-counter`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ videoId, event: "download" })
    });
    if (!response.ok) console.error("Comptage du téléchargement impossible :", await response.text());
  } catch (error) { console.error("Comptage du téléchargement impossible :", error); }
}

async function loadVideos() {
  try {
    const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
    const [videoResponse, announcementResponse, categoryResponse] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/videos?select=id,title,description,playback_url,download_url,thumbnail_url,cloudinary_public_id,provider,announcement_id,category_id&is_published=eq.true&order=sort_order.asc,created_at.desc`, { headers }),
      fetch(`${SUPABASE_URL}/rest/v1/video_announcements?select=id,title,description,cover_url,scheduled_for,media_type,video_url,sort_order&is_visible=eq.true&order=sort_order.asc,created_at.desc`, { headers }),
      fetch(`${SUPABASE_URL}/rest/v1/rpc/get_public_video_categories`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: "{}" })
    ]);
    if (!videoResponse.ok) throw new Error("Supabase (" + videoResponse.status + ") : " + await videoResponse.text());
    if (!announcementResponse.ok) throw new Error("Chargement des annonces impossible (" + announcementResponse.status + ").");
    if (!categoryResponse.ok) throw new Error("Chargement des catégories impossible (" + categoryResponse.status + ").");
    const videos = await videoResponse.json();
    const announcements = await announcementResponse.json();
    const categories = await categoryResponse.json();
    const announcementIds = new Set(announcements.map(item => item.id));
    const linkedVideos = videos.filter(video => video.announcement_id && announcementIds.has(video.announcement_id));
    const regularVideos = videos.filter(video => !video.announcement_id || !announcementIds.has(video.announcement_id));
    const categoryVideos = regularVideos;
    const publicCategories = categories;
    window.ZenoSearchData = { categories: publicCategories, videos: categoryVideos, announcements };
    window.dispatchEvent(new CustomEvent('zeno:search-index-ready', { detail: window.ZenoSearchData }));
    const getProtectedAncestor = category => {
      let current = category, protectedCategory = null, guard = 0;
      while (current && guard++ < categories.length) {
        if (current.is_pin_protected) protectedCategory = current;
        current = categories.find(item => item.id === current.parent_id);
      }
      // Le dossier protégé le plus haut dans l'arborescence déverrouille toute sa branche.
      return protectedCategory;
    };

    function getVideoPageUrl(video) {
      const legacyUrl = "watch.html?v=10&id=" + encodeURIComponent(video.id);
      if (String(video.title || "").toLocaleUpperCase("fr").includes("DBS BEERUS REMAKE")) return legacyUrl;
      let current = categories.find(item => item.id === video.category_id);
      let guard = 0;
      while (current && guard++ < categories.length) {
        const categoryName = String(current.name || "").trim().toLocaleUpperCase("fr");
        if (current.is_pin_protected || current.is_hidden || categoryName === "DBS BEERUS REMAKE") return legacyUrl;
        current = categories.find(item => item.id === current.parent_id);
      }
      return new URL("video/" + encodeURIComponent(video.id) + "/", new URL(".", location.href)).toString();
    }
    const getCategoryChildren = (parentId, source = publicCategories) =>
      source.filter(item => (item.parent_id || null) === (parentId || null))
        .sort((a,b) => (Number(a.sort_order)||0)-(Number(b.sort_order)||0) || a.name.localeCompare(b.name,"fr"));

    function updateCategoryUrl(categoryId) {
      const nextUrl = new URL(window.location.href);
      if (categoryId) nextUrl.searchParams.set("category", categoryId);
      else nextUrl.searchParams.delete("category");
      if (nextUrl.href !== window.location.href) {
        window.history.replaceState(window.history.state, "", nextUrl);
      }
    }
    window.ZenoLibraryMenu?.setCategories(publicCategories);
    grid.replaceChildren();

    function makeDownload(video) {
      const download = document.createElement("a");
      download.className = "btn alt";
      download.textContent = "Télécharger";
      download.dataset.videoId = video.id;
      download.dataset.videoTitle = video.title || "Vidéo";
      const provider = String(video.provider || "cloudinary").toLowerCase();
      if (provider === "cloudinary" && video.cloudinary_public_id) {
        const publicId = video.cloudinary_public_id.split("/").map(encodeURIComponent).join("/");
        download.href = `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/fl_attachment/${publicId}`;
      } else if (provider === "onedrive" && video.download_url) {
        const u = new URL(video.download_url); u.searchParams.set("download", "1"); download.href = u.toString();
      } else if (provider === "deepstorage" && (video.download_url || video.playback_url)) {
        download.href = video.download_url || video.playback_url;
      } else if (provider === "dropbox" && video.playback_url) {
        const u = new URL(video.playback_url); u.searchParams.delete("raw"); u.searchParams.set("dl", "1"); download.href = u.toString();
      } else if (provider === "mux" && video.download_url) {
        download.href = new URL(video.download_url).toString();
      } else if (provider === "bunny" && video.download_url) {
        // Bunny MP4 Fallback : ouvrir le lecteur MP4 natif du navigateur dans un nouvel onglet.
        download.href = new URL(video.download_url).toString();
      } else if (provider === "r2" && video.playback_url) {
        const downloadUrl = new URL(video.download_url || video.playback_url);
        downloadUrl.searchParams.set("download", "1");
        download.href = downloadUrl.toString();
      }
      if (download.href) {
        if (provider === "r2") {
          // Let the Worker return Content-Disposition: attachment in this tab.
          download.addEventListener("click", () => { void registerDownload(video.id); });
        } else {
          download.addEventListener("click", async event => {
            event.preventDefault();
            window.open(download.href, "_blank", "noopener,noreferrer");
            await registerDownload(video.id);
          });
        }
        return download;
      }
      return null;
    }

    function makeCard(title, description, imageUrl, url, label, video = null, cardType = "normal") {
      const card = document.createElement("article"); card.className = "card";
      const thumb = document.createElement("a"); thumb.className = "thumb"; thumb.href = url;
      if (cardType === "video-announcement") {
        thumb.classList.add("announcement-video-thumb");
        const clock = document.createElement("span"); clock.className = "announcement-clock"; clock.setAttribute("aria-hidden", "true");
        const hourHand = document.createElement("span"); hourHand.className = "announcement-clock-hand announcement-clock-hour";
        const minuteHand = document.createElement("span"); minuteHand.className = "announcement-clock-hand announcement-clock-minute";
        clock.append(hourHand, minuteHand); thumb.append(clock);
      } else { thumb.textContent = label === "À VENIR" ? "◷" : "▶"; }
      if (imageUrl) { thumb.style.backgroundImage = `url("${imageUrl}")`; thumb.style.backgroundSize = "cover"; thumb.style.backgroundPosition = "center"; }
      const badge = document.createElement("p"); badge.className = "eyebrow"; badge.textContent = label;
      const h = document.createElement("h3"); h.textContent = title;
      const p = document.createElement("p"); p.textContent = description || "";
      const action = document.createElement("a"); action.className = "btn"; action.href = url; action.textContent = cardType === "video-announcement" ? "Regarder" : (label === "À VENIR" ? "Voir l'annonce" : "Regarder");
      const copy = document.createElement("button"); copy.className = "btn alt"; copy.textContent = "Copier le lien";
      copy.onclick = async () => {
        const link = new URL(url, location.href).href;
        try { await navigator.clipboard.writeText(link); copy.textContent = "Lien copié !"; }
        catch { prompt("Copie ce lien :", link); }
      };
      card.append(thumb, badge, h, p, action);
      if (video) { const download = makeDownload(video); if (download) card.append(download); }
      card.append(copy); grid.append(card);
    }

    function makeFolderCard(category, onClick, isUnlocked = false, access = null) {
      const total = (access?.videos || categoryVideos).filter(video => video.category_id === category.id).length;
      const childCount = getCategoryChildren(category.id).length;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "category-folder";
      const folder = document.createElement("span");
      folder.className = "category-folder-art";
      if (!category.cover_url) {
        const zenoHead = document.createElement("span");
        zenoHead.className = "category-folder-zeno-head";
        zenoHead.setAttribute("aria-hidden", "true");
        folder.append(zenoHead);
      } else {
        try {
          const cover = new URL(category.cover_url);
          if (cover.protocol === "https:") folder.style.setProperty("--folder-cover", "url(" + JSON.stringify(cover.href) + ")");
        } catch {}
      }
      const name = document.createElement("strong");
      name.textContent = category.name + (category.genre ? " (" + category.genre + ")" : "");
      const amount = document.createElement("span");
      amount.className = "category-folder-count";
      const locked = category.is_pin_protected && !isUnlocked;
      amount.textContent = locked ? "🔒 PIN requis" :
        [childCount ? childCount + (childCount > 1 ? " dossiers" : " dossier") : "", total ? total + (total > 1 ? " vidéos" : " vidéo") : ""].filter(Boolean).join(" · ") || "Dossier vide";
      if (locked) {
        const lock = document.createElement("span");
        lock.className = "category-lock-mark"; lock.textContent = "🔒";
        lock.setAttribute("aria-label", "Dossier protégé par PIN"); folder.append(lock);
      }
      button.append(folder, name, amount);
      button.addEventListener("click", onClick);
      return button;
    }

    function makeQuickJump(label, items) {
      const wrapper = document.createElement("div");
      wrapper.className = "category-quick-jump";
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "category-quick-jump-toggle";
      toggle.textContent = "☷ " + label;
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-haspopup", "true");
      const menu = document.createElement("div");
      menu.className = "category-quick-jump-menu";
      menu.hidden = true;
      menu.setAttribute("aria-label", label);
      const closeMenu = () => {
        menu.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        document.removeEventListener("pointerdown", closeOnOutside);
      };
      const closeOnOutside = event => {
        if (!wrapper.contains(event.target)) closeMenu();
      };
      toggle.addEventListener("click", () => {
        const opening = menu.hidden;
        menu.hidden = !opening;
        toggle.setAttribute("aria-expanded", String(opening));
        if (opening) document.addEventListener("pointerdown", closeOnOutside);
        else document.removeEventListener("pointerdown", closeOnOutside);
      });
      wrapper.addEventListener("keydown", event => {
        if (event.key === "Escape" && !menu.hidden) {
          closeMenu();
          toggle.focus();
        }
      });
      for (const item of items) {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "category-quick-jump-option";
        option.textContent = item.label;
        option.addEventListener("click", () => {
          closeMenu();
          item.onSelect();
        });
        menu.append(option);
      }
      wrapper.append(toggle, menu);
      return wrapper;
    }

    function renderHome() {
      updateCategoryUrl(null);
      categoryFilters.replaceChildren();
      categoryFilters.hidden = false;
      const rootCategories = getCategoryChildren(null);
      for (const category of rootCategories) {
        categoryFilters.append(makeFolderCard(category, () => {
          const protectedRoot = getProtectedAncestor(category);
          if (protectedRoot) openProtectedCategory(protectedRoot);
          else renderCategory(category);
        }));
      }

      grid.replaceChildren();
      const uncategorizedVideos = categoryVideos.filter(video => !video.category_id);
      const total = rootCategories.length + announcements.length + uncategorizedVideos.length;
      count.textContent = total + (total > 1 ? " éléments" : " élément");
      empty.hidden = total !== 0;
      empty.textContent = "Aucun dossier, aucune annonce ni vidéo disponible pour le moment.";
      const byAnnouncement = new Map(linkedVideos.map(video => [video.announcement_id, video]));
      for (const announcement of announcements) {
        const linked = byAnnouncement.get(announcement.id);
        const isVideoAnnouncement = announcement.media_type === "video";
        // Une vidéo liée et publiée remplace toujours l'annonce, même si celle-ci conserve une ancienne URL d'aperçu.
        const isReplaced = Boolean(linked);
        // Ouvrir directement la vidéo publiée : l'annonce peut être masquée après remplacement.
        const url = isReplaced
          ? getVideoPageUrl(linked)
          : "announcement.html?id=" + encodeURIComponent(announcement.id);
        const label = isReplaced ? "DISPONIBLE" : "À VENIR";
        makeCard(announcement.title, isReplaced ? (linked.description || "") : "", isReplaced ? (linked.thumbnail_url || announcement.cover_url) : announcement.cover_url, url, label, isReplaced ? linked : null, "normal");
      }
      for (const video of uncategorizedVideos) {
        const url = getVideoPageUrl(video);
        makeCard(video.title, video.description, video.thumbnail_url, url, "DISPONIBLE", video);
      }
    }


    async function openProtectedCategory(category, initialCategory = category) {
      const cached = sessionStorage.getItem("zeno_protected_category_" + category.id);
      if (cached) {
        try {
          const cachedAccess = JSON.parse(cached);
          if (cachedAccess && !Array.isArray(cachedAccess) &&
              Array.isArray(cachedAccess.categories) && Array.isArray(cachedAccess.videos)) {
            renderCategory(initialCategory, cachedAccess);
            return;
          }
          // Ancien format : tableau de vidéos seul. Il faut redemander le PIN pour charger l'arborescence complète.
          sessionStorage.removeItem("zeno_protected_category_" + category.id);
        } catch {
          sessionStorage.removeItem("zeno_protected_category_" + category.id);
        }
      }
      const overlay = document.createElement("div");
      overlay.className = "zeno-pin-overlay";
      const dialog = document.createElement("section");
      dialog.className = "zeno-pin-dialog";
      dialog.setAttribute("role", "dialog"); dialog.setAttribute("aria-modal", "true");
      const close = document.createElement("button"); close.type = "button"; close.className = "zeno-pin-close"; close.textContent = "×"; close.setAttribute("aria-label", "Fermer");
      const icon = document.createElement("div"); icon.className = "zeno-pin-icon"; icon.textContent = "🔒";
      const title = document.createElement("h2"); title.textContent = category.name;
      const subtitle = document.createElement("p"); subtitle.textContent = "Ce dossier est protégé. Saisis le PIN pour accéder aux vidéos.";
      const input = document.createElement("input"); input.className = "zeno-pin-input"; input.type = "password"; input.inputMode = "numeric"; input.maxLength = 12; input.placeholder = "••••"; input.autocomplete = "one-time-code"; input.setAttribute("aria-label", "Code PIN");
      const error = document.createElement("p"); error.className = "zeno-pin-error"; error.setAttribute("aria-live", "polite");
      const keypad = document.createElement("div"); keypad.className = "zeno-pin-keypad";
      const status = document.createElement("p"); status.className = "zeno-pin-status";
      let busy = false;
      const closeModal = () => overlay.remove();
      close.addEventListener("click", closeModal);
      overlay.addEventListener("click", e => { if (e.target === overlay) closeModal(); });
      for (const key of ["1","2","3","4","5","6","7","8","9","clear","0","back"]) {
        const b = document.createElement("button"); b.type = "button"; b.className = "zeno-pin-key";
        b.textContent = key === "clear" ? "Effacer" : key === "back" ? "⌫" : key;
        b.addEventListener("click", () => {
          if (key === "clear") input.value = "";
          else if (key === "back") input.value = input.value.slice(0,-1);
          else if (input.value.length < 12) input.value += key;
          input.dispatchEvent(new Event("input"));
        });
        keypad.append(b);
      }
      const submit = document.createElement("button"); submit.type = "button"; submit.className = "zeno-pin-submit"; submit.textContent = "Déverrouiller";
      async function verify() {
        if (busy) return;
        if (!/^\d{4,12}$/.test(input.value)) { error.textContent = "Entre un PIN de 4 à 12 chiffres."; return; }
        busy = true; submit.disabled = true; status.textContent = "Vérification…"; error.textContent = "";
        try {
          const response = await fetch(`${SUPABASE_URL}/functions/v1/category-access`, {
            method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ action: "verify", categoryId: category.id, pin: input.value })
          });
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.error || "PIN incorrect.");
          const access = {
            rootCategoryId: category.id,
            categories: Array.isArray(result.categories) ? result.categories : [category],
            videos: Array.isArray(result.videos) ? result.videos : []
          };
          const visibleAccessIds = new Set(access.categories
            .filter(item => item.is_published || access.videos.some(video => video.category_id === item.id))
            .map(item => item.id));
          for (const item of access.categories) {
            if (!visibleAccessIds.has(item.id)) continue;
            let parentId = item.parent_id, guard = 0;
            while (parentId && guard++ < access.categories.length) {
              visibleAccessIds.add(parentId);
              parentId = access.categories.find(candidate => candidate.id === parentId)?.parent_id || null;
            }
          }
          access.categories = access.categories.filter(item => visibleAccessIds.has(item.id));
          sessionStorage.setItem("zeno_protected_category_" + category.id, JSON.stringify(access));
          for (const video of access.videos) sessionStorage.setItem("zeno_protected_video_" + video.id, JSON.stringify(video));
          closeModal(); renderCategory(initialCategory, access);
        } catch (e) { error.textContent = e.message || "Impossible de vérifier le PIN."; input.value = ""; input.focus(); }
        finally { busy = false; submit.disabled = false; status.textContent = ""; }
      }
      submit.addEventListener("click", verify);
      input.addEventListener("keydown", e => { if (e.key === "Enter") verify(); });
      dialog.append(close, icon, title, subtitle, input, keypad, error, submit, status);
      overlay.append(dialog); document.body.append(overlay); input.focus();
    }

    function renderCategory(category, access = null) {
      updateCategoryUrl(category.id);
      categoryFilters.replaceChildren();
      categoryFilters.hidden = false;
      const categorySource = access?.categories || publicCategories;
      const children = getCategoryChildren(category.id, categorySource);
      const visibleVideos = (access?.videos || categoryVideos).filter(video => video.category_id === category.id);
      const navigation = document.createElement("div");
      navigation.className = "category-navigation public-category-navigation";
      const back = document.createElement("button");
      back.type = "button";
      back.className = "btn alt category-back";
      const parent = category.parent_id ? categorySource.find(item => item.id === category.parent_id) : null;
      back.textContent = parent ? "← Retour à " + parent.name : "← Retour à la bibliothèque";
      back.addEventListener("click", () => parent ? renderCategory(parent, access) : renderHome());
      const heading = document.createElement("h2");
      heading.textContent = category.name + (category.genre ? " (" + category.genre + ")" : "");
      navigation.append(back);

      const naturalOrder = (a, b) =>
        String(a || "").localeCompare(String(b || ""), "fr", { numeric: true, sensitivity: "base" });
      if (children.length) {
        const folderItems = [...children].sort((a, b) => naturalOrder(a.name, b.name)).map(child => ({
          label: child.name,
          onSelect: () => {
            if (access) renderCategory(child, access);
            else {
              const protectedRoot = getProtectedAncestor(child);
              if (protectedRoot) openProtectedCategory(protectedRoot);
              else renderCategory(child);
            }
          }
        }));
        navigation.append(makeQuickJump("Sous-dossiers", folderItems));
      }
      if (visibleVideos.length) {
        const episodeItems = [...visibleVideos].sort((a, b) => naturalOrder(a.title, b.title)).map(video => ({
          label: video.title || "Vidéo sans titre",
          onSelect: () => { window.location.href = getVideoPageUrl(video); }
        }));
        navigation.append(makeQuickJump("Épisodes", episodeItems));
      }
      navigation.append(heading);
      categoryFilters.append(navigation);

      const categoryIntro = document.createElement("section");
      categoryIntro.className = "category-anime-intro";
      if (category.genre || category.release_year) {
        const details = document.createElement("div");
        details.className = "category-anime-details";
        if (category.genre) {
          const genre = document.createElement("span");
          genre.className = "category-anime-genre";
          genre.textContent = category.genre;
          details.append(genre);
        }
        if (category.release_year) {
          const year = document.createElement("span");
          year.className = "category-anime-year";
          year.textContent = "Sortie : " + category.release_year;
          details.append(year);
        }
        categoryIntro.append(details);
      }
      if (category.description) {
        const description = document.createElement("p");
        description.className = "category-anime-description";
        description.textContent = category.description;
        categoryIntro.append(description);
      }
      if (categoryIntro.childElementCount) categoryFilters.append(categoryIntro);

      grid.replaceChildren();
      count.textContent = (children.length + visibleVideos.length) + " élément(s)";
      empty.hidden = children.length + visibleVideos.length !== 0;
      empty.textContent = "Aucun dossier ni vidéo dans cette catégorie pour le moment.";

      for (const child of children) {
        grid.append(makeFolderCard(child, () => {
          if (access) renderCategory(child, access);
          else {
            const protectedRoot = getProtectedAncestor(child);
            if (protectedRoot) openProtectedCategory(protectedRoot);
            else renderCategory(child);
          }
        }, Boolean(access), access));
      }
      for (const video of visibleVideos) {
        const url = getVideoPageUrl(video);
        makeCard(video.title, video.description, video.thumbnail_url, url, "DISPONIBLE", video);
      }
    }

    const requestedCategoryId = new URLSearchParams(location.search).get("category");
    const requestedCategory = publicCategories.find(category => category.id === requestedCategoryId);
    if (requestedCategory) {
      const protectedRoot = getProtectedAncestor(requestedCategory);
      if (protectedRoot) openProtectedCategory(protectedRoot, requestedCategory);
      else renderCategory(requestedCategory);
    } else renderHome();
  } catch (error) {
    count.textContent = "Erreur de chargement";
    empty.hidden = false;
    empty.textContent = error.message;
  }
}
loadVideos();
