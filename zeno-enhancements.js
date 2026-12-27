(() => {
  const search = document.getElementById("zeno-global-search");
  const results = document.getElementById("zeno-search-results");
  const clear = document.getElementById("zeno-search-clear");
  const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").trim();
  let index = null;

  function setIndex(data) { index = data; if (search?.value.trim()) render(search.value); }
  window.addEventListener("zeno:search-index-ready", event => setIndex(event.detail));
  if (window.ZenoSearchData) setIndex(window.ZenoSearchData);

  function categoryPath(category, categories) {
    const parts = [category.name];
    let parentId = category.parent_id, guard = 0;
    while (parentId && guard++ < categories.length) {
      const parent = categories.find(item => item.id === parentId);
      if (!parent) break;
      parts.unshift(parent.name); parentId = parent.parent_id;
    }
    return parts.join(" › ");
  }
  function render(query) {
    if (!results) return;
    results.replaceChildren();
    const term = normalize(query);
    results.hidden = !term;
    if (!term) return;
    if (!index) { results.textContent = "Chargement de la bibliothèque…"; return; }
    const categories = index.categories || [];
    const videos = index.videos || [];
    const protectedRootFor = category => {
      let current = category, guard = 0;
      while (current && guard++ < categories.length) {
        if (current.is_pin_protected) return current;
        current = categories.find(item => item.id === current.parent_id);
      }
      return null;
    };
    const matches = [];
    for (const category of categories) {
      const protectedRoot = protectedRootFor(category);
      if (protectedRoot && protectedRoot.id !== category.id) continue;
      if (normalize(category.name).includes(term)) matches.push({type:"Dossier",title:category.name,path:categoryPath(category,categories),url:"?category="+encodeURIComponent(category.id),icon:"📁"});
    }
    for (const video of videos) {
      const category = categories.find(item => item.id === video.category_id);
      const protectedRoot = category ? protectedRootFor(category) : null;
      if (protectedRoot) continue;
      if (normalize(video.title).includes(term)) {
        const path = category ? categoryPath(category,categories) : "Bibliothèque";
        matches.push({type:"Vidéo",title:video.title,path,url:"watch.html?v=10&id="+encodeURIComponent(video.id),icon:"▶"});
      }
    }
    for (const announcement of (index.announcements || [])) {
      if (normalize(announcement.title).includes(term)) matches.push({type:"Annonce",title:announcement.title,path:"Annonces",url:"announcement.html?id="+encodeURIComponent(announcement.id),icon:"◷"});
    }
    if (!matches.length) {
      const p=document.createElement("p"); p.className="zeno-search-empty"; p.textContent="Aucun résultat trouvé. Essaie un autre nom."; results.append(p); return;
    }
    for (const item of matches.slice(0,30)) {
      const a=document.createElement("a"); a.className="zeno-search-result"; a.href=item.url;
      const symbol=document.createElement("span"); symbol.className="zeno-search-result-icon"; symbol.textContent=item.icon;
      const copy=document.createElement("span"); copy.className="zeno-search-result-copy";
      const title=document.createElement("strong"); title.textContent=item.title;
      const path=document.createElement("small"); path.textContent=item.path+" · "+item.type;
      copy.append(title,path); a.append(symbol,copy); results.append(a);
    }
    if (matches.length > 30) { const p=document.createElement("p"); p.className="zeno-search-empty"; p.textContent="30 premiers résultats affichés. Affine ta recherche."; results.append(p); }
  }
  search?.addEventListener("input", () => render(search.value));
  search?.addEventListener("keydown", event => { if(event.key==="Escape"){search.value="";render("");search.blur();} });
  clear?.addEventListener("click", () => { search.value="";render("");search.focus(); });
  document.addEventListener("click", event => { if(results && !results.contains(event.target) && event.target!==search) results.hidden=true; });
  search?.addEventListener("focus", () => { if(search.value.trim()) results.hidden=false; });

  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();
  const isChristmasSeason = month === 11 && day >= 1 && day <= 31;
  const isChristmasGreeting = month === 11 && day >= 25 && day <= 31;
  if (isChristmasSeason) document.body.classList.add("zeno-christmas");
  if (isChristmasGreeting) document.body.classList.add("zeno-christmas-special");
  const isNewYearPreview = new URLSearchParams(window.location.search).get("theme") === "new-year-2027";
  if (isNewYearPreview) {
    document.body.classList.remove("zeno-christmas", "zeno-christmas-special");
    document.body.classList.add("zeno-new-year");
  } else if (month === 0 && day <= 7) {
    document.body.classList.add("zeno-new-year");
  } else {
    document.body.classList.remove("zeno-new-year");
  }

  // Feux d'artifice en particules : éclats circulaires répartis sur tout l'arrière-plan.
  if (document.body.classList.contains("zeno-new-year") && !document.querySelector(".ny-fireworks-layer")) {
    const layer = document.createElement("div");
    layer.className = "ny-fireworks-layer";
    layer.setAttribute("aria-hidden", "true");
    const palette = ["#ffd36b","#fff4c2","#ff7f86","#ffad69","#6ee7a8","#61d5ff","#a99aff","#f28bd4"];
    const bursts = [
      {x:"9%",y:"17%",delay:"-0.2s"},
      {x:"84%",y:"23%",delay:"-1.4s"},
      {x:"17%",y:"73%",delay:"-2.5s"},
      {x:"82%",y:"76%",delay:"-0.8s"},
      {x:"51%",y:"47%",delay:"-2.0s"}
    ];
    bursts.forEach((point, burstIndex) => {
      const burst = document.createElement("div");
      burst.className = "ny-firework-burst";
      burst.style.left = point.x;
      burst.style.top = point.y;
      burst.style.setProperty("--burst-delay", point.delay);

      // Three perfectly concentric rings: each ring shares the same centre,
      // with evenly spaced particles and a small coordinated rotation.
      const core = document.createElement("span");
      core.className = "ny-firework-core";
      core.style.setProperty("--burst-delay", point.delay);
      burst.append(core);

      const rings = [
        { count: 16, radius: 28, delay: "0s" },
        { count: 24, radius: 51, delay: "0.07s" },
        { count: 32, radius: 74, delay: "0.14s" }
      ];
      rings.forEach((spec, ringIndex) => {
        const ring = document.createElement("div");
        ring.className = "ny-firework-ring";
        ring.style.setProperty("--ring-radius", spec.radius + "px");
        ring.style.setProperty("--ring-delay", spec.delay);
        for (let i = 0; i < spec.count; i++) {
          const angle = (Math.PI * 2 * i) / spec.count;
          const particle = document.createElement("i");
          particle.className = "ny-firework-particle " + (i % 4 === 0 ? "round" : i % 3 === 0 ? "long" : "");
          particle.style.setProperty("--px", (Math.cos(angle) * spec.radius).toFixed(2) + "px");
          particle.style.setProperty("--py", (Math.sin(angle) * spec.radius).toFixed(2) + "px");
          const color = palette[(Math.floor(i / (spec.count / palette.length)) + ringIndex * 2 + burstIndex) % palette.length];
          particle.style.setProperty("--particle-color", color);
          particle.style.setProperty("--particle-glow", color + "cc");
          ring.append(particle);
        }
        burst.append(ring);
      });
      layer.append(burst);
    });
    document.body.prepend(layer);
  }

  const year = document.getElementById("zeno-copyright-year");
  if (year) year.textContent = String(now.getFullYear());

  const STORAGE_KEY = "zeno_download_history_v1";
  function readHistory(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");}catch{return[];}}
  function saveHistory(items){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(items.slice(0,100)));}catch{}}
  document.addEventListener("click", event => {
    const link = event.target.closest("a");
    if(!link || !/télécharger|download/i.test(link.textContent||"")) return;
    const url = link.href;
    if(!url || url.startsWith("javascript:")) return;
    const title = link.dataset.videoTitle || document.querySelector("h1")?.textContent?.trim() || document.querySelector(".card h3")?.textContent?.trim() || "Vidéo";
    const items=readHistory();
    items.unshift({id:Date.now()+"-"+Math.random().toString(36).slice(2,8),title,url,startedAt:new Date().toISOString(),status:"requested"});
    saveHistory(items);
  }, true);

  // Carrousel éditorial des annonces : sa rotation est ancrée à l'horloge
  // de session, afin que les navigations entre accueil, dossiers et vidéos
  // ne remettent jamais le diaporama à zéro.
  (() => {
    const searchSection = document.querySelector(".global-search");
    if (!searchSection || document.getElementById("zeno-announcement-carousel")) return;
    const section = document.createElement("section");
    section.id = "zeno-announcement-carousel";
    section.className = "zeno-announcement-carousel";
    section.setAttribute("aria-label", "Annonces à la une");
    section.hidden = new URLSearchParams(window.location.search).has("category");
    section.innerHTML = [
      '<div class="zeno-carousel-heading"><div><span class="zeno-carousel-kicker"><i></i> ✦ À LA UNE</span><p>Les dernières actualités à découvrir</p></div><span class="zeno-carousel-live"><b></b> ACTUALITÉS</span></div>',
      '<div class="zeno-carousel-shell"><div class="zeno-carousel-stage" aria-live="off"></div>',
      '<div class="zeno-carousel-bottom">',
      '<div class="zeno-carousel-controls"><span class="zeno-carousel-counter" aria-live="polite">0 / 0</span><button type="button" class="zeno-carousel-prev" aria-label="Annonce précédente">‹</button><button type="button" class="zeno-carousel-next" aria-label="Annonce suivante">›</button><button type="button" class="zeno-carousel-pause" aria-label="Mettre le diaporama en pause" title="Pause">Ⅱ</button></div></div>',
      '<div class="zeno-carousel-progress" aria-hidden="true"><span></span></div></div>'
    ].join("");
    searchSection.parentNode.insertBefore(section, searchSection);
    const libraryTitle = document.querySelector("#videos .section-title h2");
    if (libraryTitle) libraryTitle.textContent = "Mes vidéos";
    const stage = section.querySelector(".zeno-carousel-stage");
    const counter = section.querySelector(".zeno-carousel-counter");
    const progress = section.querySelector(".zeno-carousel-progress span");
    const pauseButton = section.querySelector(".zeno-carousel-pause");
    const delay = 9000;
    const stateKey = "zeno_announcement_carousel_v1";
    let items = [], active = 0, nextAt = 0, ticker = null, paused = false, pausedAt = 0, touchStartX = null;

    const modulo = value => ((value % items.length) + items.length) % items.length;
    function readState() {
      try {
        const saved = JSON.parse(sessionStorage.getItem(stateKey) || "null");
        if (saved && Number.isInteger(saved.index) && Number.isFinite(saved.nextAt)) {
          active = modulo(saved.index);
          nextAt = saved.nextAt;
          return true;
        }
      } catch {}
      active = Math.floor(Math.random() * items.length);
      nextAt = Date.now() + delay;
      persistState();
      return false;
    }
    function persistState() {
      try { sessionStorage.setItem(stateKey, JSON.stringify({ index: active, nextAt })); } catch {}
    }
    function catchUp() {
      if (!items.length) return;
      const now = Date.now();
      if (!nextAt || !Number.isFinite(nextAt)) nextAt = now + delay;
      if (nextAt <= now) {
        const elapsedSlides = Math.floor((now - nextAt) / delay) + 1;
        active = modulo(active + elapsedSlides);
        nextAt += elapsedSlides * delay;
        persistState();
        return true;
      }
      return false;
    }
    function updatePause() {
      pauseButton.textContent = paused ? "▶" : "Ⅱ";
      pauseButton.setAttribute("aria-label", paused ? "Reprendre le diaporama" : "Mettre le diaporama en pause");
      pauseButton.title = paused ? "Lecture" : "Pause";
    }
    function drawProgress() {
      progress.style.animation = "none";
      void progress.offsetWidth;
      if (!paused && items.length > 1) {
        const remaining = Math.max(0.05, (nextAt - Date.now()) / 1000);
        progress.style.animation = "zeno-carousel-progress " + remaining + "s linear forwards";
      }
    }
    function drawSlide() {
      if (!items.length) return;
      const item = items[active], slide = document.createElement("article");
      slide.className = "zeno-carousel-slide";
      const backdrop = document.createElement("div"); backdrop.className = "zeno-carousel-backdrop";
      if (item.cover_url) {
        const image = document.createElement("img");
        image.src = item.cover_url; image.alt = ""; image.loading = "eager"; image.decoding = "async";
        backdrop.append(image);
      }
      const shade = document.createElement("div"); shade.className = "zeno-carousel-shade";
      const copy = document.createElement("div"); copy.className = "zeno-carousel-copy";
      const heading = document.createElement("h3"); heading.textContent = item.title || "Nouvelle annonce Zeno Video";
      const description = document.createElement("p"); description.textContent = String(item.description || "").replace(/\s+/g, " ").trim();
      const link = document.createElement("a"); link.className = "zeno-carousel-cta";
      link.href = "announcement.html?id=" + encodeURIComponent(item.id);
      link.innerHTML = '<span>Découvrir l’annonce</span><b aria-hidden="true">↗</b>';
      copy.append(heading);
      if (description.textContent) copy.append(description);
      copy.append(link); slide.append(backdrop, shade, copy); stage.replaceChildren(slide);
      counter.textContent = (active + 1) + " / " + items.length;
      drawProgress();
    }
    function show(next, manual = true) {
      if (!items.length) return;
      active = modulo(next);
      if (manual) nextAt = Date.now() + delay;
      persistState();
      drawSlide();
    }
    function tick() {
      if (paused || items.length < 2) return;
      if (catchUp()) drawSlide();
    }
    function startTicker() {
      if (ticker) clearInterval(ticker);
      ticker = setInterval(tick, 250);
    }
    function render(announcements) {
      items = (Array.isArray(announcements) ? announcements : []).filter(item => item && item.id && item.is_visible !== false);
      section.hidden = !items.length;
      if (!items.length) {
        if (ticker) clearInterval(ticker);
        ticker = null;
        return;
      }
      section.querySelector(".zeno-carousel-controls").classList.toggle("is-single", items.length < 2);
      readState();
      catchUp();
      drawSlide();
      startTicker();
    }
    section.querySelector(".zeno-carousel-prev").addEventListener("click", () => show(active - 1));
    section.querySelector(".zeno-carousel-next").addEventListener("click", () => show(active + 1));
    pauseButton.addEventListener("click", () => {
      paused = !paused;
      if (paused) { pausedAt = Date.now(); progress.style.animationPlayState = "paused"; }
      else {
        if (pausedAt) nextAt += Date.now() - pausedAt;
        pausedAt = 0;
        persistState();
        drawProgress();
      }
      updatePause();
    });
    section.addEventListener("touchstart", event => { touchStartX = event.changedTouches[0]?.clientX ?? null; }, {passive:true});
    section.addEventListener("touchend", event => {
      if (touchStartX === null) return;
      const delta = event.changedTouches[0].clientX - touchStartX;
      if (Math.abs(delta) > 45) show(active + (delta < 0 ? 1 : -1));
      touchStartX = null;
    }, {passive:true});
    window.addEventListener("pagehide", persistState);
    window.addEventListener("pageshow", () => { if (catchUp()) drawSlide(); drawProgress(); });
    window.addEventListener("zeno:search-index-ready", event => render(event.detail?.announcements));
    if (window.ZenoSearchData?.announcements) render(window.ZenoSearchData.announcements);
    updatePause();
  })();

})();