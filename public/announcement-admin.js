(() => {
const SUPABASE_URL = "https://pvzucwayxudnnmskkodk.supabase.co";
const SUPABASE_KEY = "sb_publishable_v8D1gyzp2peCtsYj7Zxh8w_PdSAiajV";
const R2_WORKER_URL = "https://zeno-video-media.zenof519.workers.dev";
const R2_MAX_UPLOAD_BYTES = 500 * 1024 * 1024;
const ADMIN_ID = "6683090f-57d1-4d9b-b358-6107e909c40f";
const CLOUD_NAME = "wnonuvx4";
const BUNNY_LIBRARY_ID = "811150";
const CLOUDINARY_VIDEO_UPLOAD_PRESET = "zeno_video_upload";
const CLOUDINARY_IMAGE_UPLOAD_PRESET = "zeno_cover_upload";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const integratedManager = Boolean(document.getElementById("announcement-manager"));
const getManagerElement = id => document.getElementById(integratedManager ? "announcement-manager-" + id : id);
let integratedManagerUserId = null;

const loginSection = integratedManager ? null : document.getElementById("login-section");
const dashboard = document.getElementById("dashboard");
const form = getManagerElement("announcement-form");
const message = getManagerElement("form-message");
const list = getManagerElement("announcement-list");
const mediaType = getManagerElement("media-type");
const videoFields = getManagerElement("video-fields");
const providerSelect = getManagerElement("video-provider");
const coverInput = getManagerElement("cover-file");
const coverProviderSelect = getManagerElement("cover-provider");
const coverPreview = getManagerElement("cover-preview");
const cloudinaryFile = getManagerElement("cloudinary-file");
const cloudinarySource = getManagerElement("cloudinary-source");
const muxFile = getManagerElement("mux-file");
const muxStatus = getManagerElement("mux-status");
const viooSource = getManagerElement("vioo-source");
const dropboxSource = getManagerElement("dropbox-source");
const oneDriveSource = getManagerElement("onedrive-source");
const oneDriveHelperMessage = getManagerElement("onedrive-helper-message");
const oneDriveChatGPTButton = getManagerElement("onedrive-chatgpt-button");
const deepStorageFile = getManagerElement("deepstorage-file");
const deepStorageSource = getManagerElement("deepstorage-source");
const deepStorageStatusElement = getManagerElement("deepstorage-status");
const bunnySource = getManagerElement("bunny-source");
const bunnyDownloadSource = getManagerElement("bunny-download-source");
const youtubeSource = getManagerElement("youtube-source");
const r2File = getManagerElement("r2-file");
const r2StatusElement = getManagerElement("r2-status");
const saveButton = getManagerElement("save-button");

let announcements = [];
function getNewAnnouncementSortOrder(items) {
  const orders = (items || []).map(item => Number(item.sort_order)).filter(Number.isFinite);
  return orders.length ? Math.min(...orders) - 1000 : 0;
}
let editingId = null;
let editingItem = null;
let currentCover = null;
let coverObjectUrl = null;

let croppedCoverFile = null;
const recropCoverButton = getManagerElement("recrop-cover-current");
const cropModal = getManagerElement("cover-crop-modal");
const cropViewport = getManagerElement("cover-crop-viewport");
const cropImage = getManagerElement("cover-crop-image");
const cropZoom = getManagerElement("cover-crop-zoom");
const cropTitle = getManagerElement("cover-crop-title");
const cropApply = getManagerElement("cover-crop-apply");
const cropCancel = getManagerElement("cover-crop-cancel");
let cropState = null, cropResolve = null;
function selectedCoverFile(){return croppedCoverFile||coverInput.files?.[0]||null;}
function clampCrop(){
  if(!cropState)return;const s=cropState,w=s.image.naturalWidth*s.scale,h=s.image.naturalHeight*s.scale;
  s.left=w<=s.vw?(s.vw-w)/2:Math.min(0,Math.max(s.vw-w,s.left));
  s.top=h<=s.vh?(s.vh-h)/2:Math.min(0,Math.max(s.vh-h,s.top));
  cropImage.style.width=w+"px";cropImage.style.height=h+"px";cropImage.style.left=s.left+"px";cropImage.style.top=s.top+"px";
}
function finishCrop(file){cropModal.classList.add("admin-hidden");cropImage.onload=null;cropImage.onerror=null;cropImage.removeAttribute("src");cropState=null;const done=cropResolve;cropResolve=null;done?.(file);}
function openCrop(source,name){
  return new Promise(resolve=>{
    if(cropResolve)cropResolve(null);cropResolve=resolve;cropTitle.textContent="Recadrer : "+name;cropModal.classList.remove("admin-hidden");cropZoom.value="1";
    cropImage.onload=()=>{
      const vw=Math.max(1,cropViewport.getBoundingClientRect().width),vh=vw*9/16;
      cropViewport.style.height=vh+"px";const scale=Math.max(vw/cropImage.naturalWidth,vh/cropImage.naturalHeight);
      cropState={image:cropImage,vw,vh,base:scale,scale,left:(vw-cropImage.naturalWidth*scale)/2,top:(vh-cropImage.naturalHeight*scale)/2,drag:false,x:0,y:0};clampCrop();
    };
    cropImage.onerror=()=>finishCrop(null);if(/^https?:/i.test(source))cropImage.crossOrigin="anonymous";else cropImage.removeAttribute("crossorigin");cropImage.src=source;
  });
}
cropZoom.addEventListener("input",()=>{
  if(!cropState)return;const s=cropState,next=s.base*Number(cropZoom.value||1),ratio=next/s.scale;
  s.left=s.vw/2-(s.vw/2-s.left)*ratio;s.top=s.vh/2-(s.vh/2-s.top)*ratio;s.scale=next;clampCrop();
});
cropViewport.addEventListener("pointerdown",e=>{if(!cropState)return;cropState.drag=true;cropState.x=e.clientX;cropState.y=e.clientY;cropViewport.setPointerCapture(e.pointerId);});
cropViewport.addEventListener("pointermove",e=>{if(!cropState?.drag)return;const s=cropState;s.left+=e.clientX-s.x;s.top+=e.clientY-s.y;s.x=e.clientX;s.y=e.clientY;clampCrop();});
for(const name of ["pointerup","pointercancel","lostpointercapture"])cropViewport.addEventListener(name,()=>{if(cropState)cropState.drag=false;});
cropCancel.addEventListener("click",()=>finishCrop(null));
cropModal.addEventListener("click",e=>{if(e.target===cropModal)finishCrop(null);});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!cropModal.classList.contains("admin-hidden"))finishCrop(null);});
cropApply.addEventListener("click",()=>{
  if(!cropState)return;const s=cropState,canvas=document.createElement("canvas");canvas.width=1600;canvas.height=900;const ctx=canvas.getContext("2d");
  const sx=Math.max(0,-s.left/s.scale),sy=Math.max(0,-s.top/s.scale),sw=Math.min(s.image.naturalWidth-sx,s.vw/s.scale),sh=Math.min(s.image.naturalHeight-sy,s.vh/s.scale);
  try{ctx.drawImage(s.image,sx,sy,sw,sh,0,0,1600,900);canvas.toBlob(blob=>{if(!blob){show(message,"Impossible de créer l'image recadrée.");finishCrop(null);return;}finishCrop(new File([blob],"zeno-announcement-cover.webp",{type:blob.type||"image/webp",lastModified:Date.now()}));},"image/webp",.92);}
  catch(error){show(message,"Cette couverture ne peut pas être recadrée depuis son hébergeur. Téléverse à nouveau l'image originale.");console.warn(error);finishCrop(null);}
});
async function cropNewCover(file){
  const url=URL.createObjectURL(file);
  try{
    const cropped=await openCrop(url,file.name);
    if(!cropped){coverInput.value="";croppedCoverFile=null;return;}
    croppedCoverFile=cropped;if(coverObjectUrl)URL.revokeObjectURL(coverObjectUrl);
    coverObjectUrl=URL.createObjectURL(cropped);coverPreview.src=coverObjectUrl;coverPreview.classList.remove("admin-hidden");
  }finally{URL.revokeObjectURL(url);}
}
document.addEventListener("change",async event=>{
  if(event.target!==coverInput)return;event.preventDefault();event.stopImmediatePropagation();
  const file=coverInput.files?.[0];if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){coverInput.value="";show(message,"Choisis une image PNG, JPG ou WebP.");return;}
  if(coverProviderSelect.value==="imagekit"&&file.size>25*1024*1024){coverInput.value="";show(message,"ImageKit Free accepte les images jusqu’à 25 Mo. Choisis une image plus légère ou Cloudinary.");return;}
  await cropNewCover(file);
},true);
recropCoverButton.addEventListener("click",async()=>{
  if(!currentCover)return;const cropped=await openCrop(currentCover,"couverture actuelle de l'annonce");if(!cropped)return;
  croppedCoverFile=cropped;if(coverObjectUrl)URL.revokeObjectURL(coverObjectUrl);
  coverObjectUrl=URL.createObjectURL(cropped);coverPreview.src=coverObjectUrl;coverPreview.classList.remove("admin-hidden");
});

let deepStorageStatus = {checked:false,available:false,message:"Vérification de l’accès API DeepStorage…"};

function show(element,text){if(element)element.textContent=text;}
function showMessage(element,text){show(element,text);}
function updateMediaFields(){
  const isVideo=mediaType.value==="video";
  videoFields.classList.toggle("admin-hidden",!isVideo);
  if(isVideo)updateProviderFields();
}
function updateProviderFields(){
  const provider=providerSelect.value;
  for(const name of ["cloudinary","mux","vioo","dropbox","onedrive","deepstorage","bunny","youtube","r2"]){
    getManagerElement(name+"-fields").classList.toggle("admin-hidden",provider!==name);
  }
  deepStorageFile.disabled=provider!=="deepstorage"||!deepStorageStatus.available;
  muxFile.disabled=provider!=="mux"||Boolean(editingId);
  cloudinaryFile.disabled=provider!=="cloudinary";
  bunnySource.disabled=provider!=="bunny";
  bunnyDownloadSource.disabled=provider!=="bunny";
  youtubeSource.disabled=provider!=="youtube";
  r2File.disabled=provider!=="r2";
  if(provider!=="r2")r2File.value="";
  if(provider==="deepstorage")checkDeepStorageAvailability(false);
}
mediaType.addEventListener("change",updateMediaFields);
providerSelect.addEventListener("change",updateProviderFields);

coverInput.addEventListener("change",()=>{
  const file=coverInput.files[0];
  if(coverObjectUrl)URL.revokeObjectURL(coverObjectUrl);
  coverObjectUrl=null;
  if(!file){
    if(currentCover){coverPreview.src=currentCover;coverPreview.classList.remove("admin-hidden");}
    else coverPreview.classList.add("admin-hidden");
    return;
  }
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){
    coverInput.value="";
    show(message,"Choisis une image PNG, JPG ou WebP.");
    return;
  }
  if(coverProviderSelect.value==="imagekit"&&file.size>25*1024*1024){
    coverInput.value="";
    show(message,"ImageKit Free accepte les images jusqu’à 25 Mo. Choisis une image plus légère ou Cloudinary.");
    return;
  }
  coverObjectUrl=URL.createObjectURL(file);
  coverPreview.src=coverObjectUrl;
  coverPreview.classList.remove("admin-hidden");
});

function normalizeViooEmbedUrl(value){
  const raw=String(value||"").trim();
  if(/^[A-Za-z0-9_-]+$/.test(raw))return "https://vioo.cc/embed/"+raw;
  const iframeSource=raw.match(/src\s*=\s*["']([^"']+)["']/i);
  const candidate=iframeSource?iframeSource[1]:raw;
  let url;
  try{url=new URL(candidate);}catch{throw new Error("Indique un identifiant Vioo ou une URL de lecteur Vioo valide.");}
  if(url.protocol!=="https:"||!["vioo.cc","www.vioo.cc"].includes(url.hostname))throw new Error("Le lecteur doit provenir de https://vioo.cc.");
  const match=url.pathname.match(/^\/embed\/([A-Za-z0-9_-]+)\/?$/);
  if(!match)throw new Error("Utilise le lien du lecteur Vioo au format https://vioo.cc/embed/IDENTIFIANT.");
  return "https://vioo.cc/embed/"+match[1];
}
function normalizeYouTubeEmbedUrl(value){
  const raw=String(value||"").trim();
  if(!raw)throw new Error("Colle un lien de vidéo YouTube.");
  let url;try{url=new URL(raw);}catch{throw new Error("Le lien YouTube n’est pas une URL valide.");}
  if(url.protocol!=="https:"||!["youtube.com","www.youtube.com","m.youtube.com","youtu.be","youtube-nocookie.com","www.youtube-nocookie.com"].includes(url.hostname))throw new Error("Utilise un lien HTTPS provenant de YouTube (youtube.com ou youtu.be).");
  let id="";
  if(url.hostname==="youtu.be")id=url.pathname.split("/").filter(Boolean)[0]||"";
  else {
    const parts=url.pathname.split("/").filter(Boolean);
    if(url.pathname==="/watch")id=url.searchParams.get("v")||"";
    else if(["embed","shorts","live"].includes(parts[0]))id=parts[1]||"";
  }
  if(!/^[A-Za-z0-9_-]{11}$/.test(id))throw new Error("Impossible de reconnaître l’identifiant de cette vidéo YouTube. Colle un lien youtube.com/watch, youtu.be, /shorts ou /live.");
  return "https://www.youtube-nocookie.com/embed/"+id;
}
function normalizeDropboxUrl(value){
  let url;
  try{url=new URL(String(value||"").trim());}catch{throw new Error("Colle un lien de partage Dropbox valide.");}
  if(url.protocol!=="https:"||!["dropbox.com","www.dropbox.com"].includes(url.hostname))throw new Error("Le lien doit provenir de https://www.dropbox.com.");
  if(!/^\/(scl\/fi|s)\//.test(url.pathname))throw new Error("Utilise un lien de partage Dropbox vers un fichier, pas un dossier.");
  url.searchParams.delete("dl");url.searchParams.set("raw","1");
  return url.toString();
}
function normalizeOneDriveEmbedUrl(value){
  const raw=String(value||"").trim();
  const iframeSource=raw.match(/src\s*=\s*["']([^"']+)["']/i);
  const candidate=iframeSource?iframeSource[1]:raw;
  let url;
  try{url=new URL(candidate);}catch{throw new Error("Colle un lien de lecteur OneDrive valide.");}
  const allowed=["1drv.ms","onedrive.live.com","www.onedrive.com"].includes(url.hostname);
  if(url.protocol!=="https:"||!allowed||!url.pathname.startsWith("/"))throw new Error("Le lien doit provenir de OneDrive.");
  return url.toString();
}
function isOneDriveEmbedUrl(value){
  try{
    const url=new URL(String(value||"").trim());
    if(url.protocol!=="https:")return false;
    if(["onedrive.live.com","www.onedrive.com"].includes(url.hostname))return url.pathname.toLowerCase().includes("/embed")||url.searchParams.has("embed");
    if(url.hostname==="1drv.ms")return /^\/v\/c\/[^/]+\/[^/]+\/?$/i.test(url.pathname)&&!url.search&&!url.hash;
    return false;
  }catch{return false;}
}
function refreshOneDriveHelper(){
  const value=oneDriveSource.value.trim();
  const isEmbed=Boolean(value)&&isOneDriveEmbedUrl(value);
  getManagerElement("onedrive-helper").classList.remove("admin-hidden");
  oneDriveChatGPTButton.classList.toggle("admin-hidden",isEmbed);
  if(!value)oneDriveHelperMessage.textContent="Colle ton lien de partage OneDrive ici. Si ce n’est pas encore un lien Embed, le bouton peut t’aider à le convertir.";
  else if(isEmbed)oneDriveHelperMessage.textContent="✓ Un lien d’intégration OneDrive semble détecté. Tu peux l’enregistrer.";
  else oneDriveHelperMessage.textContent="⚠ Ce lien semble être un lien de partage classique. Convertis-le en véritable lien Embed avant de publier.";
}
oneDriveSource.addEventListener("input",refreshOneDriveHelper);
oneDriveChatGPTButton.addEventListener("click",async()=>{
  const sharedUrl=oneDriveSource.value.trim();
  if(!sharedUrl){oneDriveHelperMessage.textContent="Colle d’abord ton lien OneDrive.";oneDriveSource.focus();return;}
  const prompt="Aide-moi à convertir ce lien de partage OneDrive en véritable URL d’intégration vidéo (iframe) compatible avec mon site Zeno Video. Vérifie le type de lien et récupère le véritable lien Embed si possible. Ne modifie aucune autorisation. Voici le lien : "+sharedUrl;
  try{await navigator.clipboard.writeText(prompt);oneDriveHelperMessage.textContent="✓ Demande copiée. Ouverture de ChatGPT : colle le texte dans la conversation.";}
  catch{oneDriveHelperMessage.textContent="ChatGPT va s’ouvrir. Copie le lien OneDrive et colle-le dans la conversation.";}
  window.open("https://chatgpt.com/","_blank","noopener,noreferrer");
});

async function ensureAdminSession(){
  let {data,error}=await db.auth.getSession();
  if(error)throw new Error("Vérification de la session impossible : "+error.message);
  let session=data?.session;
  if(!session?.access_token)throw new Error("Ta session administrateur n’est plus active. Reconnecte-toi : les champs de l’annonce sont conservés.");
  if(session.user?.id!==ADMIN_ID)throw new Error("La session actuelle n’a pas les droits administrateur. Reconnecte-toi avec le compte Zeno Video.");
  const expiresAt=Number(session.expires_at||0);
  if(expiresAt&&expiresAt<=Math.floor(Date.now()/1000)+90){
    const refreshed=await db.auth.refreshSession();
    if(refreshed.error||!refreshed.data?.session){
      throw new Error("La session administrateur a expiré et n’a pas pu être renouvelée. Reconnecte-toi : les champs de l’annonce sont conservés.");
    }
    session=refreshed.data.session;
    if(session.user?.id!==ADMIN_ID)throw new Error("La session renouvelée n’a pas les droits administrateur. Reconnecte-toi avec le compte Zeno Video.");
  }
  return session;
}

async function uploadCover(file){
  const data=new FormData();data.append("file",file);data.append("upload_preset",CLOUDINARY_IMAGE_UPLOAD_PRESET);
  let response;
  try{
    response=await fetch("https://api.cloudinary.com/v1_1/"+CLOUD_NAME+"/image/upload",{method:"POST",body:data});
  }catch(error){
    throw new Error("Connexion interrompue pendant l’envoi vers Cloudinary. Vérifie la connexion puis réessaie : les champs de l’annonce sont conservés.");
  }
  const result=await response.json().catch(()=>({}));
  if(!response.ok||!result.secure_url)throw new Error(result.error?.message||"Échec de l’envoi de la couverture sur Cloudinary.");
  return result;
}

async function uploadToImageKit(file){
  const {data:auth,error:authError}=await db.functions.invoke("imagekit-upload-auth",{body:{}});
  if(authError){
    let details=authError.message||"Impossible d’obtenir l’autorisation ImageKit.";
    try{if(authError.context&&typeof authError.context.json==="function"){const payload=await authError.context.json();details=payload.error||payload.message||details;}}catch{}
    throw new Error(details);
  }
  if(!auth?.token||!auth?.signature||!auth?.expire||!auth?.publicKey)throw new Error("Supabase n’a pas fourni les paramètres sécurisés d’envoi ImageKit.");
  const data=new FormData();
  data.append("file",file,file.name);data.append("fileName",file.name);data.append("publicKey",auth.publicKey);
  data.append("token",auth.token);data.append("expire",String(auth.expire));data.append("signature",auth.signature);
  data.append("folder","/zeno-covers");data.append("useUniqueFileName","true");data.append("isPrivateFile","false");
  return await new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest();xhr.open("POST","https://upload.imagekit.io/api/v1/files/upload");xhr.timeout=300000;
    xhr.upload.addEventListener("progress",event=>{
      const percent=event.lengthComputable?Math.round(event.loaded/event.total*100):null;
      show(message,percent===null?"Envoi de l’image vers ImageKit…":"Envoi de l’image vers ImageKit : "+percent+"%");
    });
    xhr.addEventListener("load",()=>{
      let uploaded;try{uploaded=JSON.parse(xhr.responseText||"{}");}catch{reject(new Error("Réponse illisible d’ImageKit (HTTP "+xhr.status+")."));return;}
      if(xhr.status<200||xhr.status>=300){reject(new Error(uploaded.message||uploaded.help||"ImageKit a refusé l’image (HTTP "+xhr.status+")."));return;}
      if(!uploaded.url||!uploaded.fileId){reject(new Error("ImageKit n’a pas renvoyé l’URL publique attendue."));return;}
      resolve(uploaded);
    });
    xhr.addEventListener("error",()=>reject(new Error("Connexion interrompue pendant l’envoi vers ImageKit.")));
    xhr.addEventListener("timeout",()=>reject(new Error("L’envoi ImageKit a dépassé 5 minutes.")));
    xhr.addEventListener("abort",()=>reject(new Error("Envoi ImageKit annulé.")));
    xhr.send(data);
  });
}

function showDeepStorageStatus(){
  deepStorageStatusElement.textContent=deepStorageStatus.message;
  deepStorageStatusElement.className="admin-message "+(deepStorageStatus.available?"success":deepStorageStatus.checked?"error":"status-pending");
}
async function invokeDeepStorage(payload){
  const {data,error}=await db.functions.invoke("deepstorage-upload",{body:payload});
  if(error){
    let details=error.message||"La fonction DeepStorage a échoué.";
    try{if(error.context&&typeof error.context.json==="function"){const response=await error.context.json();details=response.error||response.message||details;}}catch{}
    throw new Error(details);
  }
  if(data?.error)throw new Error(data.error);
  return data;
}
async function checkDeepStorageAvailability(force=false){
  if(!force&&deepStorageStatus.checked)return deepStorageStatus.available;
  deepStorageStatus={checked:false,available:false,message:"Vérification de l’accès API DeepStorage…"};showDeepStorageStatus();
  try{
    const data=await invokeDeepStorage({action:"status"});
    deepStorageStatus=data?.available
      ?{checked:true,available:true,message:"✓ DeepStorage API disponible ("+(data.plan||"offre payante")+"). Tu peux envoyer une vidéo."}
      :{checked:true,available:false,message:data?.message||"DeepStorage API indisponible. Choisis un autre hébergeur."};
  }catch(error){deepStorageStatus={checked:true,available:false,message:(error.message||"Vérification impossible.")+" Choisis un autre hébergeur si l’accès API n’est pas actif."};}
  showDeepStorageStatus();deepStorageFile.disabled=providerSelect.value!=="deepstorage"||!deepStorageStatus.available;
  return deepStorageStatus.available;
}
async function sendDeepStorageBinary(action,params,blob){
  const {data:sessionData,error:sessionError}=await db.auth.getSession();
  const session=sessionData?.session;
  if(sessionError||!session?.access_token)throw new Error("Ta session administrateur a expiré. Reconnecte-toi avant de relancer l’envoi.");
  const query=new URLSearchParams({action,...params});
  const response=await fetch(SUPABASE_URL+"/functions/v1/deepstorage-upload?"+query.toString(),{
    method:"POST",headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY,"Content-Type":blob.type||"application/octet-stream"},body:blob
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok){
    const failure=new Error(data.error||"DeepStorage a refusé le transfert (HTTP "+response.status+").");
    failure.code=data.code||"deepstorage_error";failure.retryAfter=data.retry_after;throw failure;
  }
  return data;
}
async function uploadToDeepStorage(file){
  const started=await invokeDeepStorage({action:"start",filename:file.name,size:file.size,content_type:file.type||"application/octet-stream"});
  if(started.mode==="one_shot"){show(message,"Envoi de la vidéo vers DeepStorage…");return await sendDeepStorageBinary("single",{filename:file.name},file);}
  if(!started.session_id||!started.chunk_size)throw new Error("DeepStorage n’a pas fourni les informations nécessaires au transfert reprenable.");
  const sessionId=started.session_id,chunkSize=Number(started.chunk_size);let offset=Number(started.next_offset||0),chunkNumber=0;
  try{
    while(offset<file.size){
      await waitForOnlineConnection();const end=Math.min(offset+chunkSize,file.size),chunk=file.slice(offset,end);let sent=false,lastError=null;
      for(let attempt=1;attempt<=5&&!sent;attempt++){
        try{
          show(message,"Envoi DeepStorage : "+Math.round(offset/file.size*100)+"% · morceau "+(chunkNumber+1)+" · tentative "+attempt+"/5");
          const result=await sendDeepStorageBinary("chunk",{session_id:sessionId,offset:String(offset)},chunk);
          offset=Number(result.next_offset??end);sent=true;chunkNumber++;
        }catch(error){
          lastError=error;
          if(["premium_required","invalid_api_key","upload_scope_missing"].includes(error.code)||/indisponible|Pro|clé API|administrateur/i.test(error.message))throw error;
          if(error.code==="bad_offset"){const resumed=await invokeDeepStorage({action:"resume",session_id:sessionId});offset=Number(resumed.next_offset||0);sent=true;break;}
          if(attempt===5)break;
          await wait(error.retryAfter?Number(error.retryAfter)*1000:Math.min(1000*(2**(attempt-1)),8000));
        }
      }
      if(!sent)throw new Error("Le morceau n’a pas pu être envoyé après plusieurs tentatives. "+(lastError?.message||""));
    }
    show(message,"Finalisation du fichier sur DeepStorage…");
    const finished=await invokeDeepStorage({action:"finish",session_id:sessionId});
    if(!finished?.link)throw new Error("DeepStorage n’a pas renvoyé le lien de lecture final.");
    return finished;
  }catch(error){try{await invokeDeepStorage({action:"abort",session_id:sessionId});}catch{}throw error;}
}

function wait(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function waitForOnlineConnection() {
  if (navigator.onLine) return Promise.resolve();
  showMessage(message, "Connexion coupée : le transfert attend le retour du réseau…");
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
        showMessage(message, `Envoi Cloudinary par morceaux : ${percent}% · morceau ${chunkNumber}/${chunkCount}`);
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
          message,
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
          message,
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

async function uploadToCloudinary(file, resourceType, progressMessage) {
  if (resourceType === "video" && file.size > 6 * 1024 * 1024) {
    return await uploadVideoInChunks(file);
  }

  const uploadData = new FormData();
  if (resourceType === "image") {
    const pngBlob = await convertJpegToPng(file);
    uploadData.append("file", pngBlob, "zeno-cover.png");
    showMessage(message, "Couverture convertie en PNG. Envoi vers Cloudinary...");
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
        showMessage(message, `Envoi de la ${label} vers Cloudinary : ${percent}%`);
      } else {
        showMessage(message, `Envoi de la ${label} vers Cloudinary en cours…`);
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


function uploadToMux(file, uploadUrl) {
  return new Promise((resolve, reject) => {
    const upChunkLibrary = window.UpChunk;
    if (!upChunkLibrary?.createUpload) {
      reject(new Error("Le module d'envoi Mux n'a pas pu se charger. Recharge la page puis réessaie."));
      return;
    }

    const upload = upChunkLibrary.createUpload({
      endpoint: uploadUrl,
      file,
      chunkSize: 5120,
      attempts: 5,
      dynamicChunkSize: true,
      minChunkSize: 256,
      maxChunkSize: 20480
    });

    upload.on("progress", event => {
      const percent = Math.round(Number(event.detail) || 0);
      showMessage(message, "Envoi reprenable vers Mux : " + percent + "%");
    });
    upload.on("offline", () => showMessage(message, "Connexion interrompue : Mux met l'envoi en pause et le reprendra automatiquement."));
    upload.on("online", () => showMessage(message, "Connexion rétablie : reprise de l'envoi vers Mux…"));
    upload.on("error", event => {
      reject(new Error(event.detail?.message || "Le transfert vers Mux a échoué après plusieurs tentatives."));
    });
    upload.on("success", resolve);
  });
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
      showMessage(message, "Cette vidéo est déjà en 480p ou moins. Envoi du fichier original…");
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
        showMessage(message, `Compression locale en 480p : ${percent}% · ${width}×${height}`);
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
      message,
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


function normalizeCloudinarySource(value){
  const raw=String(value||"").trim();
  if(!raw)throw new Error("Choisis un fichier vidéo ou indique son identifiant public Cloudinary.");
  if(/^https:\/\//i.test(raw)){const url=new URL(raw);if(url.protocol!=="https:"||url.hostname!=="res.cloudinary.com")throw new Error("L’URL doit provenir de Cloudinary.");return raw;}
  if(!/^[A-Za-z0-9_\/-]+$/.test(raw))throw new Error("Identifiant public Cloudinary invalide.");
  return raw;
}
function normalizeHttpsSource(value,label){
  let url;try{url=new URL(String(value||"").trim());}catch{throw new Error("Indique une URL HTTPS valide pour "+label+".");}
  if(url.protocol!=="https:")throw new Error("L’URL de "+label+" doit commencer par https://.");
  return url.toString();
}

function resetForm(){
  form.reset();r2File.value="";editingId=null;editingItem=null;currentCover=null;croppedCoverFile=null;
  recropCoverButton.disabled=true;
  if(coverObjectUrl)URL.revokeObjectURL(coverObjectUrl);coverObjectUrl=null;
  coverPreview.removeAttribute("src");coverPreview.classList.add("admin-hidden");
  saveButton.textContent="Publier l’annonce";getManagerElement("cancel-button").classList.add("admin-hidden");
  muxStatus.textContent="Envoi direct depuis ton téléphone vers Mux, avec reprise automatique si la connexion est interrompue. Limite de ce formulaire : 1 Go.";
  updateMediaFields();show(message,"");
}
getManagerElement("cancel-button").addEventListener("click",resetForm);

async function moveAnnouncement(itemId, direction){
  const index=announcements.findIndex(item=>item.id===itemId),targetIndex=index+direction;
  if(index<0||targetIndex<0||targetIndex>=announcements.length)return;
  const current=announcements[index],target=announcements[targetIndex];
  const currentOrder=Number(current.sort_order),targetOrder=Number(target.sort_order);
  show(message,"Mise à jour de l’ordre des annonces…");
  const [currentResult,targetResult]=await Promise.all([
    db.from("video_announcements").update({sort_order:targetOrder}).eq("id",current.id),
    db.from("video_announcements").update({sort_order:currentOrder}).eq("id",target.id)
  ]);
  if(currentResult.error||targetResult.error){
    await loadAnnouncements();
    show(message,"Impossible de modifier l’ordre : "+(currentResult.error||targetResult.error).message);
    return;
  }
  await loadAnnouncements();
  show(message,"Ordre des annonces mis à jour.");
}

async function moveAnnouncementToPosition(itemId,requestedPosition){
  const position=Number(requestedPosition),currentIndex=announcements.findIndex(item=>item.id===itemId);
  if(currentIndex<0)return;
  if(!Number.isInteger(position)||position<1||position>announcements.length){
    show(message,"Indique une position comprise entre 1 et "+announcements.length+".");return;
  }
  if(position===currentIndex+1){show(message,"Cette annonce est déjà à la position "+position+".");return;}
  const reordered=[...announcements], [selected]=reordered.splice(currentIndex,1);
  reordered.splice(position-1,0,selected);
  show(message,"Déplacement de l’annonce vers la position "+position+"…");
  const results=await Promise.all(reordered.map((item,index)=>
    db.from("video_announcements").update({sort_order:(index+1)*1000}).eq("id",item.id)
  ));
  const failure=results.find(result=>result.error);
  if(failure){await loadAnnouncements();show(message,"Le classement n’a pas pu être entièrement enregistré : "+failure.error.message);return;}
  await loadAnnouncements();show(message,"Annonce déplacée directement à la position "+position+".");
}

async function loadAnnouncements(){
  const {data,error}=await db.from("video_announcements").select("*").order("sort_order",{ascending:true}).order("created_at",{ascending:false});
  if(error){show(message,"Chargement impossible : "+error.message);return;}
  announcements=data||[];getManagerElement("count").textContent=announcements.length+" annonce(s)";list.replaceChildren();
  if(!announcements.length){list.textContent="Aucune annonce pour le moment.";return;}
  const {data:linked,error:linkedError}=await db.from("videos").select("announcement_id,mux_status").not("announcement_id","is",null);
  if(linkedError){show(message,"Vérification des vidéos associées impossible : "+linkedError.message);return;}
  const linkedRows=linked||[],linkedIds=new Set(linkedRows.map(row=>row.announcement_id));
  for(const [index,item] of announcements.entries()){
    const card=document.createElement("article");card.className="admin-video";
    const title=document.createElement("h3");title.textContent=item.title;
    const detail=document.createElement("p"),kind=item.media_type==="video"?"Vidéo · "+(item.video_provider||"Hébergeur inconnu"):"Photo";
    const linkedVideo=linkedRows.find(row=>row.announcement_id===item.id);
    const muxState=item.video_provider==="mux"&&linkedVideo?" · "+(linkedVideo.mux_status==="ready"?"Mux prêt":["errored","upload_failed"].includes(linkedVideo.mux_status)?"Erreur Mux":"Traitement Mux en cours"):"";
    detail.textContent=kind+muxState+(item.is_visible?" · Visible":" · Masquée");
    const date=document.createElement("p");date.textContent=item.scheduled_for?"Date prévue : "+new Date(item.scheduled_for).toLocaleString("fr-FR"):"Date non définie";
    const actions=document.createElement("div");actions.className="admin-actions";
    const moveUp=document.createElement("button");moveUp.className="alt announcement-order-button";moveUp.textContent="↑";moveUp.title="Monter l’annonce";moveUp.setAttribute("aria-label","Monter l’annonce "+item.title);moveUp.disabled=index===0;moveUp.addEventListener("click",()=>moveAnnouncement(item.id,-1));
    const moveDown=document.createElement("button");moveDown.className="alt announcement-order-button";moveDown.textContent="↓";moveDown.title="Descendre l’annonce";moveDown.setAttribute("aria-label","Descendre l’annonce "+item.title);moveDown.disabled=index===announcements.length-1;moveDown.addEventListener("click",()=>moveAnnouncement(item.id,1));
    const positionControl=document.createElement("div");positionControl.className="announcement-position-control";positionControl.style.cssText="display:inline-flex;align-items:center;gap:5px;flex-wrap:nowrap";
    const positionLabel=document.createElement("span");positionLabel.textContent="Position";
    const positionInput=document.createElement("input");positionInput.type="number";positionInput.min="1";positionInput.max=String(announcements.length);positionInput.step="1";positionInput.value=String(index+1);positionInput.inputMode="numeric";positionInput.setAttribute("aria-label","Position souhaitée pour "+item.title);positionInput.style.cssText="width:68px;min-width:58px;padding:8px 5px";
    const positionButton=document.createElement("button");positionButton.type="button";positionButton.className="alt";positionButton.textContent="Déplacer";positionButton.title="Placer directement cette annonce à la position saisie";
    positionButton.addEventListener("click",async()=>{positionButton.disabled=true;try{await moveAnnouncementToPosition(item.id,positionInput.value);}finally{positionButton.disabled=false;}});
    positionInput.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();positionButton.click();}});
    positionControl.append(positionLabel,positionInput,positionButton);
    const edit=document.createElement("button");edit.textContent="Modifier";
    edit.addEventListener("click",()=>{
      editingId=item.id;editingItem=item;currentCover=item.cover_url||null;
      recropCoverButton.disabled=!currentCover;
      getManagerElement("title").value=item.title||"";
      getManagerElement("description").value=item.description||"";
      getManagerElement("scheduled").value=item.scheduled_for?new Date(item.scheduled_for).toISOString().slice(0,16):"";
      mediaType.value=item.media_type||"photo";providerSelect.value=item.video_provider||"cloudinary";
      coverProviderSelect.value=currentCover&&currentCover.includes("ik.imagekit.io")?"imagekit":"cloudinary";
      cloudinarySource.value=item.video_provider==="cloudinary"?item.video_url||"":"";
      viooSource.value=item.video_provider==="vioo"?item.video_url||"":"";
      dropboxSource.value=item.video_provider==="dropbox"?item.video_url||"":"";
      oneDriveSource.value=item.video_provider==="onedrive"?item.video_url||"":"";
      deepStorageSource.value=item.video_provider==="deepstorage"?item.video_url||"":"";
      const bunnyMatch=String(item.video_url||"").match(/\/embed\/\d+\/([^/?#]+)/);
      bunnySource.value=item.video_provider==="bunny"&&bunnyMatch?decodeURIComponent(bunnyMatch[1]):"";
      bunnyDownloadSource.value=item.video_provider==="bunny"?item.video_download_url||"":"";
      youtubeSource.value=item.video_provider==="youtube"?item.video_url||"":"";
      coverInput.value="";
      if(currentCover){coverPreview.src=currentCover;coverPreview.classList.remove("admin-hidden");}else coverPreview.classList.add("admin-hidden");
      updateMediaFields();
      if(item.video_provider==="mux")muxStatus.textContent=item.video_url&&!item.video_url.startsWith("mux-pending")?"Vidéo Mux déjà traitée. Pour la remplacer, crée une nouvelle annonce.":"Cette annonce attend la fin du traitement Mux. Pour remplacer le fichier, crée une nouvelle annonce.";
      saveButton.textContent="Enregistrer les modifications";getManagerElement("cancel-button").classList.remove("admin-hidden");
      form.scrollIntoView({behavior:"smooth"});
    });
    const visibility=document.createElement("button");visibility.className="alt";visibility.textContent=item.is_visible?"Masquer":"Afficher";
    visibility.addEventListener("click",async()=>{const {error:e}=await db.from("video_announcements").update({is_visible:!item.is_visible}).eq("id",item.id);if(e)show(message,e.message);await loadAnnouncements();});
    const remove=document.createElement("button");remove.className="danger";remove.textContent="Supprimer";
    remove.title="Supprime l’annonce et ses médias non partagés ; les vidéos associées et leurs couvertures sont conservées.";
    remove.addEventListener("click",async()=>{
      if(!confirm("SUPPRESSION DÉFINITIVE\\n\\nSupprimer l’annonce « "+item.title+" » de Supabase et nettoyer ses fichiers chez l’hébergeur lorsque c’est possible ?\\n\\nToute vidéo associée restera dans la bibliothèque avec sa publication et sa couverture. Une couverture encore utilisée ailleurs sera conservée. Cette action est irréversible."))return;
      remove.disabled=true;show(message,"Suppression de l’annonce et nettoyage de ses médias en cours…");
      try{
        const {data,error}=await db.functions.invoke("delete-video-permanently",{body:{announcementId:item.id}});
        if(error){
          let details=error.message||"La fonction de suppression a échoué.";
          try{if(error.context&&typeof error.context.json==="function"){const payload=await error.context.json();details=payload.error||payload.message||details;}}catch{}
          throw new Error(details);
        }
        if(!data?.success)throw new Error(data?.error||"La suppression de l’annonce n’a pas été confirmée.");
        show(message,data.message||"Annonce supprimée et vidéos associées conservées.");
        if(Array.isArray(data.details)&&data.details.length)show(message,(data.message||"Annonce supprimée.")+" Détails : "+data.details.join(" · "));
        await loadAnnouncements();
      }catch(error){show(message,"Erreur : "+(error.message||String(error)));remove.disabled=false;}
    });
    actions.append(moveUp,moveDown,positionControl,edit,visibility,remove);card.append(title,detail,date,actions);list.append(card);
  }
}

function getR2ContentType(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "mkv") return "video/x-matroska";
  return file.type || "application/octet-stream";
}

async function getAnnouncementR2FileFingerprint(file) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Ce navigateur ne permet pas de vérifier l'identité du fichier avant l'envoi R2.");
  }
  // Empreinte de tous les octets par blocs, sans charger le fichier entier en mémoire.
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

async function uploadAnnouncementToR2(file) {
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
  const fingerprint = await getAnnouncementR2FileFingerprint(file);
  const fileId = ["announcement", file.name, file.size, file.lastModified, fingerprint].join("|");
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
      if (!state.key || !state.uploadId || state.fileId !== fileId || state.fingerprint !== fingerprint) {
        throw new Error("Une ancienne session R2 existe pour ce fichier, mais ses informations sont incomplètes. Elle a été conservée ; aucun nouvel envoi n'a été lancé.");
      }
      isResuming = true;
    } else {
      const savedUploads = await readAllResumes();
      const pendingUploads = savedUploads.filter(item =>
        item && item.scope === "announcement" && item.fileId && item.key && item.uploadId && Array.isArray(item.parts)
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
        state = { ...previous, fileId, lastModified: file.lastModified, fingerprint };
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
    state = { scope: "announcement", fileId, filename: file.name, size: file.size, lastModified: file.lastModified, fingerprint,
      key: created.key, uploadId: created.uploadId, partSize: created.partSize, partCount: count,
      parts: [], createdAt: Date.now(), updatedAt: Date.now() };
    try { await saveResume(state); }
    catch (error) { throw new Error("L'envoi n'a pas commencé : impossible d'enregistrer son identifiant de reprise sur cet appareil. " + (error.message || String(error))); }
  }

  if (state.filename !== file.name || state.size !== file.size || state.lastModified !== file.lastModified || state.fingerprint !== fingerprint) {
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
    showMessage(message, message);
    if (r2StatusElement) r2StatusElement.textContent = message;
  };

  if (isResuming) {
    const savedCount = uploadedParts.filter(Boolean).length;
    const message = "Reprise R2 : " + savedCount + " partie(s) déjà envoyée(s) conservée(s).";
    showMessage(message, message);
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
          showMessage(message, "Partie " + partNumber + " : nouvelle tentative " + (attempt + 1) +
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
    showMessage(message, "Toutes les parties sont conservées. Finalisation de la vidéo dans R2…");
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
    showMessage(message, message);
    if (r2StatusElement) r2StatusElement.textContent = message;
    // Ne jamais annuler le multipart après une erreur réseau : l'envoi doit rester reprenable.
    throw new Error(message);
  }
}
async function saveMuxAnnouncement({title,description,dateValue,coverUrl,coverUpload,coverProvider,file}){
  if(!file)throw new Error("Choisis le fichier vidéo à envoyer sur Mux.");
  if(file.size>1024*1024*1024)throw new Error("La taille maximale autorisée pour un envoi Mux est de 1 Go.");
  const pendingToken="mux-pending:"+(crypto.randomUUID?crypto.randomUUID():Date.now());
  const {data:created,error:createError}=await db.from("video_announcements").insert({
    title,description,cover_url:coverUrl,scheduled_for:dateValue?new Date(dateValue).toISOString():null,
    media_type:"video",video_provider:"mux",video_url:pendingToken,is_visible:false,sort_order:getNewAnnouncementSortOrder(announcements)
  }).select("id").single();
  if(createError)throw new Error("Impossible de préparer l’annonce Mux : "+createError.message);
  let muxVideoId=null;
  try{
    show(message,"Préparation de l’envoi sécurisé vers Mux…");
    const {data:uploadInfo,error:uploadError}=await db.functions.invoke("mux-create-upload",{
      body:{title,description,filename:file.name,content_type:file.type||"application/octet-stream",size:file.size,
        thumbnail_url:coverUrl,thumbnail_provider:coverProvider,
        thumbnail_cloudinary_public_id:coverProvider==="cloudinary"?coverUpload?.public_id||null:null,
        thumbnail_imagekit_file_id:coverProvider==="imagekit"?coverUpload?.fileId||null:null,announcement_id:created.id}
    });
    if(uploadError){
      let details=uploadError.message||"Impossible de préparer l’envoi Mux.";
      try{if(uploadError.context&&typeof uploadError.context.json==="function"){const payload=await uploadError.context.json();details=payload.error||payload.message||details;}}catch{}
      throw new Error(details);
    }
    if(!uploadInfo?.uploadUrl||!uploadInfo?.videoId)throw new Error("Supabase n’a pas fourni l’URL sécurisée d’envoi Mux.");
    muxVideoId=uploadInfo.videoId;
    await uploadToMux(file,uploadInfo.uploadUrl);
    const {error:visibleError}=await db.from("video_announcements").update({is_visible:true}).eq("id",created.id);
    if(visibleError)throw new Error("La vidéo a été envoyée, mais l’annonce n’a pas pu être rendue visible : "+visibleError.message);
    show(message,"✓ Vidéo envoyée à Mux. Le traitement continue automatiquement. L’annonce sera lisible dès que Mux aura terminé.");
    return created.id;
  }catch(error){
    if(muxVideoId)await db.from("videos").update({mux_status:"upload_failed",is_published:false}).eq("id",muxVideoId);
    await db.from("video_announcements").update({is_visible:false,video_url:"mux-error"}).eq("id",created.id);
    throw error;
  }
}

form.addEventListener("submit",async event=>{
  event.preventDefault();
  const title=getManagerElement("title").value.trim();
  const description=getManagerElement("description").value.trim();
  const dateValue=getManagerElement("scheduled").value;
  const type=mediaType.value,provider=providerSelect.value,coverFile=selectedCoverFile();
  if(!title){show(message,"Ajoute un titre.");return;}
  if(!coverFile&&!currentCover){show(message,"Ajoute une couverture à cette annonce.");return;}
  const cloudFile=cloudinaryFile.files[0],deepFile=deepStorageFile.files[0],muxSelectedFile=muxFile.files[0];
  const r2SelectedFile=r2File.files[0];
  const selectedVideoFile=provider==="cloudinary"?cloudFile:provider==="deepstorage"?deepFile:provider==="mux"?muxSelectedFile:provider==="r2"?r2SelectedFile:null;
  if(type==="video"&&selectedVideoFile){const isR2Mkv=provider==="r2"&&/\.mkv$/i.test(selectedVideoFile.name);if(!isR2Mkv&&!["video/mp4","video/quicktime","video/webm"].includes(selectedVideoFile.type)){show(message,provider==="r2"?"Format R2 non accepté. Choisis un fichier MP4, MOV, WebM ou MKV.":"Format vidéo non accepté. Choisis un fichier MP4, MOV ou WebM.");return;}}
  if(type==="video"&&provider==="r2"&&!editingId&&!r2SelectedFile){show(message,"Choisis le fichier vidéo à envoyer sur Cloudflare R2.");return;}
  if(type==="video"&&provider==="r2"&&editingId&&editingItem?.video_provider!=="r2"&&!r2SelectedFile){show(message,"Pour changer l’hébergement d’une annonce existante vers R2, sélectionne son nouveau fichier.");return;}
  if(type==="video"&&provider==="r2"&&r2SelectedFile&&r2SelectedFile.size>R2_MAX_UPLOAD_BYTES){show(message,"La limite actuelle de Cloudflare R2 est de 500 Mio par fichier.");return;}
  if(type==="video"&&provider==="mux"&&!editingId&&!muxSelectedFile){show(message,"Choisis le fichier vidéo à envoyer sur Mux.");return;}
  if(type==="video"&&provider==="deepstorage"&&!deepStorageStatus.available&&deepFile){show(message,deepStorageStatus.message||"L’API DeepStorage n’est pas disponible.");await checkDeepStorageAvailability(true);return;}
  if(type==="video"&&provider==="onedrive"&&!isOneDriveEmbedUrl(oneDriveSource.value)){show(message,"Ce lien n’est pas un véritable lien Embed OneDrive. Utilise le bouton pour le convertir.");refreshOneDriveHelper();return;}
  if(type==="video"&&provider==="bunny"&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bunnySource.value.trim())){show(message,"Indique un identifiant vidéo Bunny Stream valide (format UUID).");bunnySource.focus();return;}
  if(type==="video"&&provider==="bunny"&&bunnyDownloadSource.value.trim()){
    try{const url=new URL(bunnyDownloadSource.value.trim());if(url.protocol!=="https:"||url.username||url.password)throw new Error();}
    catch{show(message,"Le lien de téléchargement Bunny doit être une URL HTTPS valide.");bunnyDownloadSource.focus();return;}
  }

  saveButton.disabled=true;providerSelect.disabled=true;
  try{
    await ensureAdminSession();
    const coverProvider=coverProviderSelect.value;
    let coverUrl=currentCover,coverUpload=null;
    if(coverFile){
      if(coverProvider==="imagekit"){
        if(coverFile.size>25*1024*1024)throw new Error("ImageKit Free accepte les images jusqu’à 25 Mo. Choisis une image plus légère ou Cloudinary.");
        show(message,"Envoi de la couverture vers ImageKit…");coverUpload=await uploadToImageKit(coverFile);coverUrl=coverUpload.url;
      }else{
        show(message,"Envoi de la couverture vers Cloudinary…");coverUpload=await uploadCover(coverFile);coverUrl=coverUpload.secure_url;
      }
    }
    if(type==="video"&&provider==="mux"&&!editingId){
      await saveMuxAnnouncement({title,description,dateValue,coverUrl,coverUpload,coverProvider,file:muxSelectedFile});
      resetForm();await loadAnnouncements();return;
    }
    let videoUrl=null,videoDownloadUrl=null;
    if(type==="video"){
      if(provider==="cloudinary"){
        const raw=cloudinarySource.value.trim();
        if(cloudFile){
          show(message,"Envoi de la vidéo vers Cloudinary…");
          let fileToUpload=cloudFile;
          if(getManagerElement("upload-quality").value==="480p"){show(message,"Préparation de la compression locale en 480p…");fileToUpload=await compressVideoTo480p(cloudFile);}
          const uploaded=await uploadToCloudinary(fileToUpload,"video");videoUrl=uploaded.secure_url;
        }else if(raw)videoUrl=normalizeCloudinarySource(raw);
        else if(editingItem?.video_provider==="cloudinary")videoUrl=editingItem.video_url;
        else throw new Error("Choisis un fichier vidéo Cloudinary ou indique son identifiant public.");
      }else if(provider==="r2"){
        if(r2SelectedFile){
          show(message,"Envoi sécurisé de la vidéo vers Cloudflare R2…");
          const uploaded=await uploadAnnouncementToR2(r2SelectedFile);videoUrl=uploaded.url;videoDownloadUrl=uploaded.url;
          if(r2StatusElement)r2StatusElement.textContent="✓ Envoi vers R2 terminé.";
        }else if(editingItem?.video_provider==="r2"){videoUrl=editingItem.video_url;videoDownloadUrl=editingItem.video_download_url||editingItem.video_url;}
        else throw new Error("Choisis le fichier vidéo à envoyer sur Cloudflare R2.");
      }else if(provider==="deepstorage"){
        if(deepFile){show(message,"Préparation de l’envoi sécurisé vers DeepStorage…");const uploaded=await uploadToDeepStorage(deepFile);videoUrl=uploaded.link;}
        else if(deepStorageSource.value.trim())videoUrl=normalizeHttpsSource(deepStorageSource.value,"DeepStorage");
        else if(editingItem?.video_provider==="deepstorage")videoUrl=editingItem.video_url;
        else throw new Error("Choisis un fichier à envoyer sur DeepStorage ou indique son URL HTTPS.");
      }else if(provider==="mux"){
        if(editingItem?.video_provider==="mux"&&editingItem.video_url)videoUrl=editingItem.video_url;
        else throw new Error("Pour une nouvelle annonce Mux, choisis le fichier vidéo. Pour remplacer une annonce Mux existante, crée une nouvelle annonce.");
      }else if(provider==="vioo")videoUrl=normalizeViooEmbedUrl(viooSource.value);
      else if(provider==="dropbox")videoUrl=normalizeDropboxUrl(dropboxSource.value);
      else if(provider==="onedrive")videoUrl=normalizeOneDriveEmbedUrl(oneDriveSource.value);
      else if(provider==="bunny"){
        videoUrl="https://player.mediadelivery.net/embed/"+BUNNY_LIBRARY_ID+"/"+encodeURIComponent(bunnySource.value.trim());
        videoDownloadUrl=bunnyDownloadSource.value.trim()||null;
      }else if(provider==="youtube")videoUrl=normalizeYouTubeEmbedUrl(youtubeSource.value);
      else throw new Error("Hébergeur vidéo non pris en charge.");
    }
    const payload={title,description,cover_url:coverUrl,scheduled_for:dateValue?new Date(dateValue).toISOString():null,
      media_type:type,video_provider:type==="video"?provider:null,video_url:type==="video"?videoUrl:null,
      video_download_url:type==="video"&&["bunny","r2"].includes(provider)?videoDownloadUrl:null,updated_at:new Date().toISOString()};
    const result=editingId?await db.from("video_announcements").update(payload).eq("id",editingId):await db.from("video_announcements").insert({...payload,is_visible:true,sort_order:getNewAnnouncementSortOrder(announcements)});
    if(result.error)throw new Error(result.error.message);
    show(message,"Annonce enregistrée avec succès.");resetForm();await loadAnnouncements();
  }catch(error){show(message,"Erreur : "+(error.message||String(error)));}
  finally{saveButton.disabled=false;providerSelect.disabled=false;updateProviderFields();}
});

async function openDashboard(user){
  if(integratedManager){
    if(!user||user.id!==ADMIN_ID){show(message,"Connecte-toi à l’administration Zeno Video pour gérer les annonces.");integratedManagerUserId=null;return;}
    if(integratedManagerUserId===user.id)return;
    integratedManagerUserId=user.id;
    await loadAnnouncements();await checkDeepStorageAvailability(true);
    return;
  }
  if(!user||user.id!==ADMIN_ID){await db.auth.signOut();loginSection.classList.remove("admin-hidden");dashboard.classList.add("admin-hidden");show(document.getElementById("login-message"),"Accès réservé à l’administrateur.");return;}
  loginSection.classList.add("admin-hidden");dashboard.classList.remove("admin-hidden");
  await loadAnnouncements();await checkDeepStorageAvailability(true);
}
if(integratedManager){
  const openIntegratedManager=async()=>{
    const {data,error}=await db.auth.getSession();
    if(error){show(message,error.message);return;}
    if(data?.session)await openDashboard(data.session.user);
    else show(message,"Connecte-toi à l’administration Zeno Video pour gérer les annonces.");
  };
  db.auth.getSession().then(({data,error})=>{if(error)show(message,error.message);if(data?.session)openDashboard(data.session.user);});
  window.addEventListener("zeno:announcement-manager-opened",openIntegratedManager);
}else{
  db.auth.getSession().then(({data,error})=>{if(error)show(document.getElementById("login-message"),error.message);if(data?.session)openDashboard(data.session.user);});
  document.getElementById("login-form").addEventListener("submit",async event=>{
    event.preventDefault();show(document.getElementById("login-message"),"Connexion en cours…");
    const {data,error}=await db.auth.signInWithPassword({email:document.getElementById("email").value,password:document.getElementById("password").value});
    if(error){show(document.getElementById("login-message"),"Erreur : "+error.message);return;}await openDashboard(data.user);
  });
  document.getElementById("logout-button").addEventListener("click",async()=>{await db.auth.signOut();dashboard.classList.add("admin-hidden");loginSection.classList.remove("admin-hidden");});
}
updateMediaFields();refreshOneDriveHelper();
})();
