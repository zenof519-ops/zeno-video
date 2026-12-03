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
  if (now.getMonth() === 11 && now.getDate() >= 1 && now.getDate() <= 31) document.body.classList.add("zeno-christmas");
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
})();