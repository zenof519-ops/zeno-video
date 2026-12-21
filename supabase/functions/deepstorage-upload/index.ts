import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ADMIN_ID = "6683090f-57d1-4d9b-b358-6107e909c40f";
const ALLOWED_ORIGIN = "https://zenof519-ops.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-file-name",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Vary": "Origin"
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

function errorPayload(data: any, fallback: string) {
  return {
    error: data?.message || data?.error || fallback,
    code: data?.code || "deepstorage_error"
  };
}

async function authenticate(req: Request) {
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return { error: json({ error: "Connexion administrateur requise.", code: "unauthorized" }, 401) };
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = req.headers.get("apikey") ??
    Deno.env.get("SUPABASE_ANON_KEY") ??
    (() => {
      try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default; }
      catch { return undefined; }
    })();

  if (!supabaseUrl || !publishableKey) {
    return { error: json({ error: "Configuration Supabase manquante.", code: "server_config" }, 500) };
  }

  const supabase = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  let data: any;
  let error: any;
  try {
    const result = await supabase.auth.getUser();
    data = result.data;
    error = result.error;
  } catch (caught) {
    const errorName = caught instanceof Error ? caught.name : "UnknownError";
    console.error("deepstorage-upload: Supabase Auth request failed", { errorName });
    return { error: json({ error: "Le service d'authentification Supabase est temporairement indisponible.", code: "auth_unavailable" }, 503) };
  }

  if (error) {
    const authStatus = typeof error.status === "number" ? error.status : 0;
    const credentialError = authStatus === 401 || authStatus === 403;
    const status = credentialError ? 403 : 503;
    return {
      error: json({
        error: credentialError
          ? "Accès réservé à l'administrateur."
          : "Le service d'authentification Supabase est temporairement indisponible.",
        code: credentialError ? "forbidden" : "auth_unavailable"
      }, status)
    };
  }
  if (!data?.user || data.user.id !== ADMIN_ID) {
    return { error: json({ error: "Accès réservé à l'administrateur.", code: "forbidden" }, 403) };
  }
  return { user: data.user };
}

async function deepStorageAccount() {
  const key = Deno.env.get("DEEPSTORAGE_API_KEY");
  if (!key) {
    return { available: false, status: 503, code: "not_configured", message: "La clé API DeepStorage n'est pas encore configurée dans Supabase." };
  }

  let response: Response;
  try {
    response = await fetch("https://deepstorage.dev/api/v1/me", {
      headers: { Authorization: `Bearer ${key}` }
    });
  } catch {
    return { available: false, status: 503, code: "service_unreachable", message: "Impossible de joindre l'API DeepStorage pour le moment." };
  }

  const data = await response.json().catch(() => ({}));
  if (response.status === 403 && data?.code === "premium_required") {
    return { available: false, status: 403, code: "premium_required", message: "L'accès API DeepStorage Pro n'est pas actif. Choisis un autre hébergeur pour cette vidéo." };
  }
  if (response.status === 401) {
    return { available: false, status: 403, code: "invalid_api_key", message: "La clé API DeepStorage est invalide, expirée ou révoquée." };
  }
  if (!response.ok) {
    return { available: false, status: 503, code: data?.code || "api_check_failed", message: data?.message || "La disponibilité de l'API DeepStorage n'a pas pu être confirmée." };
  }

  const scopes = Array.isArray(data?.key?.scopes) ? data.key.scopes : [];
  if (!scopes.includes("upload")) {
    return { available: false, status: 403, code: "upload_scope_missing", message: "La clé API DeepStorage doit disposer du droit « upload »." };
  }
  return { available: true, status: 200, data };
}

async function upstreamJson(url: string, init: RequestInit) {
  const key = Deno.env.get("DEEPSTORAGE_API_KEY");
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${key}`,
        ...(init.headers || {})
      }
    });
  } catch (caught) {
    const errorName = caught instanceof Error ? caught.name : "UnknownError";
    console.error("deepstorage-upload: DeepStorage request failed", { errorName });
    return {
      ok: false,
      status: 503,
      data: {
        error: "Impossible de joindre l'API DeepStorage pour le moment.",
        code: "service_unreachable"
      }
    };
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const parsed = errorPayload(data, `DeepStorage a répondu HTTP ${response.status}.`);
    return { ok: false, status: response.status, data: { ...parsed, next_offset: data?.next_offset, retry_after: response.headers.get("Retry-After") } };
  }
  return { ok: true, status: response.status, data };
}

Deno.serve(async (req: Request) => {
  try {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const origin = req.headers.get("origin");
  if (origin && origin !== ALLOWED_ORIGIN) return json({ error: "Origine non autorisée.", code: "forbidden_origin" }, 403);

  const auth = await authenticate(req);
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const action = url.searchParams.get("action") || (req.method === "POST" ? "json" : "");
  let payload: any = {};
  if (req.headers.get("content-type")?.includes("application/json")) {
    payload = await req.json().catch(() => ({}));
  } else if (action === "json") {
    payload = await req.json().catch(() => ({}));
  }
  const operation = payload.action || action;
  const apiKey = Deno.env.get("DEEPSTORAGE_API_KEY");

  if (operation === "status") {
    const account = await deepStorageAccount();
    if (!account.available) {
      return json({ available: false, code: account.code, message: account.message }, account.status);
    }
    return json({
      available: true,
      plan: account.data.plan || "paid",
      username: account.data.username || null,
      keyExpiresAt: account.data.key?.expires_at || null
    });
  }

  if (!apiKey) {
    return json({
      error: "La clé API DeepStorage n'est pas configurée dans Supabase.",
      code: "not_configured"
    }, 503);
  }

  if (operation === "list") {
    const account = await deepStorageAccount();
    if (!account.available) return json({ error: account.message, code: account.code }, account.status);
    const scopes = Array.isArray(account.data?.key?.scopes) ? account.data.key.scopes : [];
    if (!scopes.includes("read")) {
      return json({ error: "La clé API DeepStorage doit disposer du droit « read » pour afficher les fichiers.", code: "read_scope_missing" }, 403);
    }
    const requestedPath = String(payload.path || "/").trim();
    const offset = Number(payload.offset || 0);
    if (!requestedPath.startsWith("/") || requestedPath.includes("..") || !Number.isSafeInteger(offset) || offset < 0) {
      return json({ error: "Dossier ou pagination invalide.", code: "invalid_path" }, 400);
    }
    const path = requestedPath.endsWith("/") ? requestedPath : requestedPath + "/";
    const query = new URLSearchParams({ path, offset: String(offset) });
    const listed = await upstreamJson("https://deepstorage.dev/api/v1/files?" + query.toString(), { method: "GET" });
    if (!listed.ok) return json(listed.data, listed.status);
    return json(listed.data);
  }


  if (operation === "publish") {
    const account = await deepStorageAccount();
    if (!account.available) return json({ error: account.message, code: account.code }, account.status);

    const scopes = Array.isArray(account.data?.key?.scopes) ? account.data.key.scopes : [];
    if (!scopes.includes("write")) {
      return json({ error: "La clé API DeepStorage doit disposer du droit « write » pour publier une vidéo.", code: "write_scope_missing" }, 403);
    }

    const fileId = String(payload.file_id || "").trim();
    if (!/^[A-Za-z0-9_-]{8,128}$/.test(fileId)) {
      return json({ error: "Identifiant de fichier DeepStorage invalide.", code: "invalid_file_id" }, 400);
    }

    const sourcePath = String(payload.path || "/").trim();
    const link = String(payload.link || "").trim();
    let parsedLink: URL;
    try {
      parsedLink = new URL(link);
      if (parsedLink.protocol !== "https:" || parsedLink.hostname !== "share.deepstorage.dev") throw new Error();
    } catch {
      return json({ error: "DeepStorage n'a pas fourni de lien public de lecture valide.", code: "invalid_share_link" }, 400);
    }

    if (sourcePath.toLowerCase().startsWith("/shareable folder/")) {
      return json({ published: true, already_public: true, link: parsedLink.toString() });
    }

    const copied = await upstreamJson(
      "https://deepstorage.dev/api/v1/files/" + encodeURIComponent(fileId) + "/copy",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: "/Shareable Folder/" })
      }
    );

    if (!copied.ok) {
      if (copied.status === 409 && copied.data?.code === "already_exists") {
        let offset = 0;
        let found = false;
        for (let page = 0; page < 20; page++) {
          const query = new URLSearchParams({ path: "/Shareable Folder/", offset: String(offset) });
          const listed = await upstreamJson("https://deepstorage.dev/api/v1/files?" + query.toString(), { method: "GET" });
          if (!listed.ok) break;
          if (Array.isArray(listed.data?.files) && listed.data.files.some((item: any) => item.link === parsedLink.toString())) {
            found = true;
            break;
          }
          if (!listed.data?.has_more) break;
          const nextOffset = Number(listed.data.next_offset);
          if (!Number.isSafeInteger(nextOffset) || nextOffset <= offset) break;
          offset = nextOffset;
        }
        if (found) {
          return json({ published: true, already_public: true, link: parsedLink.toString() });
        }
        return json({
          error: "Un fichier portant déjà ce nom existe dans le dossier public DeepStorage, mais son lien est différent. Renomme le fichier source puis réessaie.",
          code: "shareable_name_conflict"
        }, 409);
      }
      return json(copied.data, copied.status);
    }

    return json({
      published: true,
      already_public: false,
      link: copied.data?.link || parsedLink.toString(),
      copy_id: copied.data?.id || null
    });
  }


  if (operation === "publish-batch") {
    const account = await deepStorageAccount();
    if (!account.available) return json({ error: account.message, code: account.code }, account.status);
    const scopes = Array.isArray(account.data?.key?.scopes) ? account.data.key.scopes : [];
    if (!scopes.includes("write")) return json({ error: "La clé API DeepStorage doit disposer du droit « write » pour publier plusieurs vidéos.", code: "write_scope_missing" }, 403);
    if (!Array.isArray(payload.files) || payload.files.length < 1 || payload.files.length > 500) {
      return json({ error: "Sélection invalide : choisis entre 1 et 500 vidéos.", code: "invalid_batch" }, 400);
    }
    const files = [];
    const seenIds = new Set();
    for (const item of payload.files) {
      const fileId = String(item?.file_id || "").trim();
      const sourcePath = String(item?.path || "/").trim();
      const link = String(item?.link || "").trim();
      if (!/^[A-Za-z0-9_-]{8,128}$/.test(fileId) || seenIds.has(fileId)) return json({ error: "Un identifiant de fichier DeepStorage est invalide ou présent plusieurs fois.", code: "invalid_file_id" }, 400);
      if (!sourcePath.startsWith("/") || sourcePath.includes("..")) return json({ error: "Le dossier source d'une vidéo est invalide.", code: "invalid_path" }, 400);
      let parsedLink: URL;
      try {
        parsedLink = new URL(link);
        if (parsedLink.protocol !== "https:" || parsedLink.hostname !== "share.deepstorage.dev") throw new Error();
      } catch {
        return json({ error: "Un lien public de lecture DeepStorage est invalide.", code: "invalid_share_link" }, 400);
      }
      seenIds.add(fileId);
      files.push({ file_id: fileId, path: sourcePath, link: parsedLink.toString() });
    }
    const privateFiles = files.filter((file) => !file.path.toLowerCase().startsWith("/shareable folder/"));
    let copyResults = new Map();
    if (privateFiles.length) {
      const copied = await upstreamJson("https://deepstorage.dev/api/v1/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "copy", dest: "/Shareable Folder/", items: privateFiles.map((file) => ({ id: file.file_id })) })
      });
      if (!copied.ok) return json(copied.data, copied.status);
      if (!Array.isArray(copied.data?.results)) return json({ error: "DeepStorage n'a pas renvoyé le résultat de la copie groupée.", code: "invalid_batch_response" }, 502);
      copyResults = new Map(copied.data.results.map((item) => [String(item.id || ""), item]));
    }
    const failedCopies = privateFiles.filter((file) => copyResults.get(file.file_id)?.ok !== true);
    const alreadyShareableLinks = new Set();
    if (failedCopies.length) {
      let offset = 0;
      for (let page = 0; page < 20; page++) {
        const query = new URLSearchParams({ path: "/Shareable Folder/", offset: String(offset) });
        const listed = await upstreamJson("https://deepstorage.dev/api/v1/files?" + query.toString(), { method: "GET" });
        if (!listed.ok) break;
        for (const item of (Array.isArray(listed.data?.files) ? listed.data.files : [])) if (item.link) alreadyShareableLinks.add(String(item.link));
        if (!listed.data?.has_more) break;
        const nextOffset = Number(listed.data.next_offset);
        if (!Number.isSafeInteger(nextOffset) || nextOffset <= offset) break;
        offset = nextOffset;
      }
    }
    const results = files.map((file) => {
      const alreadyPublic = file.path.toLowerCase().startsWith("/shareable folder/");
      const copy = copyResults.get(file.file_id);
      const sameFileAlreadyPublic = !alreadyPublic && copy?.ok !== true && alreadyShareableLinks.has(file.link);
      const published = alreadyPublic || copy?.ok === true || sameFileAlreadyPublic;
      return { file_id: file.file_id, published, already_public: alreadyPublic || sameFileAlreadyPublic, link: file.link,
        error: published ? null : (copy?.error || "DeepStorage n'a pas pu copier ce fichier dans Shareable Folder. Vérifie le nom du fichier ou réessaie.") };
    });
    return json({ published: results.filter((item) => item.published).length, failed: results.filter((item) => !item.published).length, results });
  }

  if (operation === "start") {
    const account = await deepStorageAccount();
    if (!account.available) {
      return json({ error: account.message, code: account.code }, account.status);
    }
    const filename = String(payload.filename || "").split(/[\\/]/).pop()?.trim();
    const size = Number(payload.size);
    const contentType = String(payload.content_type || "application/octet-stream");
    if (!filename || filename === "." || filename === ".." || !Number.isSafeInteger(size) || size <= 0) {
      return json({ error: "Nom ou taille de fichier invalide.", code: "invalid_file" }, 400);
    }
    const started = await upstreamJson("https://deepstorage.dev/api/v1/uploads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: filename, size, content_type: contentType, folder: "/Zeno Video/" })
    });
    if (!started.ok) return json(started.data, started.status);
    return json(started.data);
  }

  if (operation === "single") {
    const filename = url.searchParams.get("filename") || "video";
    const safeName = filename.split(/[\\/]/).pop() || "video";
    const bytes = new Uint8Array(await req.arrayBuffer());
    const uploaded = await upstreamJson(
      "https://deepstorage.dev/api/v1/upload?filename=" + encodeURIComponent(safeName) + "&path=%2FZeno%20Video%2F",
      { method: "POST", headers: { "Content-Type": req.headers.get("content-type") || "application/octet-stream" }, body: bytes }
    );
    if (!uploaded.ok) return json(uploaded.data, uploaded.status);
    return json(uploaded.data);
  }

  if (operation === "chunk") {
    const sessionId = url.searchParams.get("session_id");
    const offset = Number(url.searchParams.get("offset"));
    if (!sessionId || !Number.isSafeInteger(offset) || offset < 0) {
      return json({ error: "Session ou position de morceau invalide.", code: "invalid_chunk" }, 400);
    }
    const bytes = new Uint8Array(await req.arrayBuffer());
    const uploaded = await upstreamJson(
      `https://deepstorage.dev/api/v1/uploads/${encodeURIComponent(sessionId)}/chunk?offset=${offset}`,
      { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: bytes }
    );
    if (!uploaded.ok) return json(uploaded.data, uploaded.status);
    return json(uploaded.data);
  }

  if (operation === "resume" || operation === "finish" || operation === "abort") {
    const sessionId = url.searchParams.get("session_id") || payload.session_id;
    if (!sessionId) return json({ error: "Identifiant de session manquant.", code: "invalid_session" }, 400);
    const method = operation === "resume" ? "GET" : operation === "finish" ? "POST" : "DELETE";
    const endpoint = `https://deepstorage.dev/api/v1/uploads/${encodeURIComponent(sessionId)}${operation === "finish" ? "/finish" : ""}`;
    const result = await upstreamJson(endpoint, { method });
    if (!result.ok) return json(result.data, result.status);
    return json(result.data);
  }

  return json({ error: "Action DeepStorage inconnue.", code: "invalid_action" }, 400);
  } catch (caught) {
    const errorName = caught instanceof Error ? caught.name : "UnknownError";
    console.error("deepstorage-upload: unhandled request failure", { method: req.method, errorName });
    return json({ error: "Une erreur interne est survenue. Réessaie plus tard.", code: "internal_error" }, 500);
  }
});
