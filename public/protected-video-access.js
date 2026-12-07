const SUPABASE_URL = "https://pvzucwayxudnnmskkodk.supabase.co";
const SUPABASE_KEY = "sb_publishable_v8D1gyzp2peCtsYj7Zxh8w_PdSAiajV";

const body = document.body;
const videoId = body.dataset.videoId;
const categoryId = body.dataset.categoryId;
const watchUrl = body.dataset.watchUrl;
const form = document.getElementById("protected-pin-form");
const input = document.getElementById("protected-pin-input");
const submit = document.getElementById("protected-pin-submit");
const error = document.getElementById("protected-pin-error");
const status = document.getElementById("protected-pin-status");

form?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!/^\\d{4,12}$/.test(input.value)) {
    error.textContent = "Entre un PIN de 4 à 12 chiffres.";
    return;
  }

  submit.disabled = true;
  error.textContent = "";
  status.textContent = "Vérification du code…";

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/category-access`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ action: "verify", categoryId, pin: input.value })
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.error || "PIN incorrect.");

    const videos = Array.isArray(result.videos) ? result.videos : [];
    const target = videos.find(video => video.id === videoId);
    if (!target) throw new Error("Cette vidéo n’est plus disponible dans ce dossier.");

    const access = {
      rootCategoryId: categoryId,
      categories: Array.isArray(result.categories) ? result.categories : [],
      videos
    };
    sessionStorage.setItem("zeno_protected_category_" + categoryId, JSON.stringify(access));
    for (const video of videos) {
      sessionStorage.setItem("zeno_protected_video_" + video.id, JSON.stringify(video));
    }

    status.textContent = "Code accepté. Ouverture du lecteur…";
    const destination = new URL(watchUrl, location.href);
    destination.searchParams.set("id", videoId);
    location.replace(destination.toString());
  } catch (cause) {
    error.textContent = cause.message || "Impossible de vérifier le code.";
    input.value = "";
    input.focus();
  } finally {
    submit.disabled = false;
    status.textContent = "";
  }
});
