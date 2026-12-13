(() => {
  const init = () => {
    const dashboard = document.getElementById("dashboard");
    const workspace = document.getElementById("admin-workspace");
    const root = document.getElementById("admin-view-root");
    if (!dashboard || !workspace || !root) return;
    const used = new Set([workspace, dashboard.querySelector(":scope > .section-title")]);
    const take = node => { if(node && node.parentElement===dashboard && !used.has(node)){used.add(node);return node;} return null; };
    const id = name => take(document.getElementById(name));
    const panel = name => take(document.getElementById(name)?.closest("section"));
    // L’ancien formulaire simple reste masqué dans le DOM pour préserver les sélecteurs utilisés par le formulaire vidéo.
    const legacyAnnouncementPanel = panel("announcement-form");
    legacyAnnouncementPanel?.classList.add("admin-hidden");
    const pages = [
      {id:"overview",title:"Tableau de bord",desc:"Vue générale, statistiques et maintenance du samedi.",nodes:[id("weekly-maintenance-panel"),take(dashboard.querySelector(":scope > .stats-panel"))]},
      {id:"announcements",title:"Créer une annonce à venir",desc:"Créer et gérer les annonces photo ou vidéo avec leur couverture.",nodes:[id("announcement-manager")]},
      {id:"videos",title:"Gestion des vidéos",desc:"Ajouter, modifier, publier, classer et gérer les vidéos.",nodes:[panel("video-form"),panel("admin-video-list")]},
      {id:"categories",title:"Dossiers et catégories",desc:"Créer et organiser les dossiers de la vidéothèque.",nodes:[id("category-management")]},
      {id:"comments",title:"Gestion des commentaires",desc:"Lire les avis, répondre, masquer ou supprimer.",nodes:[id("comment-management")]},
      {id:"hosting",title:"Surveillance des hébergeurs",desc:"Mesures, quotas, volumes hébergés et contrôles des services.",nodes:[id("hosting-usage-panel"),id("bunny-hosting-settings"),id("deepstorage-hosting-settings"),id("r2-hosting-settings"),take(dashboard.querySelector(":scope > .delete-status-panel"))]}
    ];
    Array.from(dashboard.children).filter(node=>!used.has(node)).forEach(node=>pages[0].nodes.push(take(node)));
    pages.forEach(page=>{
      const view=document.createElement("section");view.className="admin-view";view.dataset.adminView=page.id;view.hidden=page.id!=="overview";
      const heading=document.createElement("div");heading.className="admin-view-heading";
      const h=document.createElement("h2");h.textContent=page.title;const p=document.createElement("p");p.textContent=page.desc;heading.append(h,p);view.append(heading);
      page.nodes.filter(Boolean).forEach(node=>view.append(node));root.append(view);
    });
    const buttons=Array.from(workspace.querySelectorAll("[data-admin-page]"));
    const views=Array.from(root.querySelectorAll("[data-admin-view]"));
    const go=(page,focus,persist=true)=>{
      const target=views.find(view=>view.dataset.adminView===page);if(!target)return;
      views.forEach(view=>view.hidden=view!==target);
      if(persist){
        const currentPage=new URLSearchParams(window.location.hash.replace(/^#/, "")).get("admin")||"overview";
        if(currentPage!==page){
          const nextUrl=new URL(window.location.href);
          nextUrl.hash="admin="+page;
          window.history.pushState(
            { ...(window.history.state||{}), zenoAdminPage:page },
            "",
            nextUrl
          );
        }
      }
      buttons.forEach(button=>button.dataset.adminPage===page?button.setAttribute("aria-current","page"):button.removeAttribute("aria-current"));
      workspace.classList.remove("admin-drawer-open");document.getElementById("admin-mobile-menu")?.setAttribute("aria-expanded","false");
      if(page==="announcements")window.dispatchEvent(new Event("zeno:announcement-manager-opened"));
      if(focus){const el=document.getElementById(focus);if(el){el.scrollIntoView({behavior:"smooth",block:"start"});if(el.matches("input,button,select,textarea"))el.focus({preventScroll:true});}}
    };
    buttons.forEach(button=>button.addEventListener("click",()=>go(button.dataset.adminPage)));
    window.addEventListener("zeno:admin-show-videos",()=>go("videos"));
    window.addEventListener("zeno:admin-show-categories",()=>go("categories"));
    workspace.querySelectorAll("[data-admin-go]").forEach(button=>button.addEventListener("click",()=>{
      const page=button.dataset.adminGo;const focus=button.dataset.adminFocus||(page==="announcements"?"announcement-manager-title":page==="videos"?"video-name":page==="categories"?"category-name":null);go(page,focus);
    }));
    const mobile=document.getElementById("admin-mobile-menu");
    mobile?.addEventListener("click",()=>{const open=!workspace.classList.contains("admin-drawer-open");workspace.classList.toggle("admin-drawer-open",open);mobile.setAttribute("aria-expanded",String(open));});
    document.getElementById("admin-sidebar-backdrop")?.addEventListener("click",()=>{workspace.classList.remove("admin-drawer-open");mobile?.setAttribute("aria-expanded","false");});
    const search=document.getElementById("admin-global-search"),results=document.getElementById("admin-search-results");
    const commands=[
      ["Tableau de bord","Statistiques et vue générale","overview","","accueil dashboard"],
      ["Maintenance du samedi","Actualiser les contrôles et valider la maintenance","overview","run-weekly-maintenance-checks","samedi maintenance actualiser"],
      ["Statistiques globales","Vidéos publiées, lectures et téléchargements","overview","stat-total","statistiques vues lectures téléchargements"],
      ["Créer une annonce à venir","Créer une annonce photo ou vidéo avec couverture","announcements","announcement-manager-title","annonce annonces photo vidéo couverture"],
      ["Ajouter une vidéo","Formulaire d'envoi et de publication","videos","video-name","vidéo video ajouter upload publier"],
      ["Mes vidéos","Liste, classement, modification et suppression","videos","admin-video-list","mes vidéos supprimer modifier classer"],
      ["Dossiers et catégories","Créer ou organiser les dossiers","categories","category-name","dossier dossiers catégories sous-dossier"],
      ["Commentaires","Répondre, masquer et supprimer les avis","comments","refresh-admin-comments","commentaires avis réponse masquer"],
      ["Surveillance des hébergeurs","Mesures, quotas et espace utilisé","hosting","hosting-usage-panel","hébergeurs stockage espace quota cloud"],
      ["Actualiser les mesures des hébergeurs","Relancer la collecte des statistiques","hosting","refresh-hosting-usage","actualiser refresh mesures quotas"],
      ["Cloudflare R2","Paramètres et vérification du Worker","hosting","r2-hosting-settings","cloudflare r2 worker"],
      ["Bunny Stream","Paramètres de la bibliothèque","hosting","bunny-hosting-settings","bunny stream"],
      ["DeepStorage","État de connexion et mesures disponibles","hosting","deepstorage-hosting-settings","deepstorage stockage"],
      ["État de la suppression définitive","Vérifier les connexions de suppression","hosting","permanent-delete-status","suppression définitive cloudinary imagekit mux"],
      ["Connecter Dropbox","Connexion du compte pour les mesures","hosting","connect-dropbox","dropbox connecter"],
      ["Réinitialiser les statistiques globales","Action sensible du tableau de bord","overview","reset-all-stats","réinitialiser reset statistiques"]
    ];
    const closeResults=()=>{results.hidden=true;};
    const runCommand=item=>{if(item[2]==="url"){window.location.href=item[3];return;}go(item[2],item[3]||null);closeResults();search.value="";};
    const appendResult=(titleText,detailText,onClick)=>{
      const button=document.createElement("button");button.type="button";button.className="admin-search-result";button.setAttribute("role","option");
      const title=document.createElement("span");title.textContent=titleText;
      const detail=document.createElement("small");detail.textContent=detailText;
      button.append(title,detail);button.addEventListener("click",()=>{onClick();closeResults();search.value="";});results.append(button);
    };
    const render=()=>{
      const query=(search.value||"").trim().toLocaleLowerCase("fr");results.replaceChildren();if(!query){closeResults();return;}
      const commandMatches=commands.filter(item=>item.join(" ").toLocaleLowerCase("fr").includes(query)).slice(0,5);
      const contentMatches=typeof window.zenoAdminSearchContent==="function" ? window.zenoAdminSearchContent(query).slice(0,7) : [];
      commandMatches.forEach(item=>appendResult(item[0], "Action · "+item[1],()=>runCommand(item)));
      contentMatches.forEach(item=>appendResult(item.title,item.detail,()=>window.dispatchEvent(new CustomEvent("zeno:admin-open-search-result",{detail:item}))));
      if(!commandMatches.length&&!contentMatches.length){const empty=document.createElement("div");empty.className="admin-search-result";empty.textContent="Aucun dossier, vidéo, rubrique ou action trouvé";results.append(empty);}
      results.hidden=false;
    };
    search?.addEventListener("input",render);
    search?.addEventListener("keydown",event=>{if(event.key==="Escape"){results.hidden=true;search.blur();}if(event.key==="Enter"&&!results.hidden)results.querySelector("button")?.click();});
    document.addEventListener("click",event=>{if(!event.target.closest(".admin-search-wrap"))results.hidden=true;});
    window.addEventListener("zeno:admin-reset-home",()=>go("overview"));
    window.addEventListener("popstate",()=>{
      // Ne pas restaurer une rubrique protégée si la session administrateur est fermée.
      if(dashboard.classList.contains("admin-hidden"))return;
      const requested=new URLSearchParams(window.location.hash.replace(/^#/, "")).get("admin");
      const page=views.some(view=>view.dataset.adminView===requested)?requested:"overview";
      go(page,null,false);
    });
    const requestedPage=new URLSearchParams(window.location.hash.replace(/^#/, "")).get("admin");
    const initialPage=views.some(view=>view.dataset.adminView===requestedPage)?requestedPage:"overview";
    go(initialPage,null,false);
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();