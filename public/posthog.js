(function () {
  const config = window.ZENO_POSTHOG_CONFIG;

  if (!config || !config.token || !config.host || window.__ZENO_POSTHOG_INITIALIZED__) {
    return;
  }

  window.__ZENO_POSTHOG_INITIALIZED__ = true;

  // Keep campaign attribution available to later video events in this tab/session.
  const attributionStorageKey = "zeno-video-attribution-v1";
  const cleanValue = value => {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, 120);
  };
  const normalizeSource = value => cleanValue(value)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  const sourceFromReferrer = () => {
    try {
      const referrer = document.referrer;
      if (!referrer) return "";
      const host = new URL(referrer).hostname.toLowerCase();
      if (host === location.hostname || host.endsWith("." + location.hostname)) return "";
      if (host.includes("google.") || host === "com.google.android.googlequicksearchbox") return "google";
      if (host.includes("facebook.") || host === "fb.me" || host.endsWith(".fb.me")) return "facebook";
      if (host.includes("discord.") || host === "discord.gg") return "discord";
      if (host.includes("tiktok.")) return "tiktok";
      if (host.includes("instagram.")) return "instagram";
      if (host.includes("whatsapp.") || host === "wa.me") return "whatsapp";
      if (host === "x.com" || host.endsWith(".x.com") || host.includes("twitter.") || host === "t.co") return "x";
      if (host.includes("reddit.")) return "reddit";
      if (host === "t.me" || host.includes("telegram.")) return "telegram";
      if (host.includes("youtube.") || host === "youtu.be") return "youtube";
      return "other_referral";
    } catch {
      return "";
    }
  };

  let savedAttribution = null;
  try {
    savedAttribution = JSON.parse(sessionStorage.getItem(attributionStorageKey) || "null");
  } catch {}

  const params = new URLSearchParams(location.search);
  const currentSource = normalizeSource(params.get("utm_source"));
  let attribution = savedAttribution && typeof savedAttribution === "object" ? savedAttribution : null;

  if (currentSource) {
    attribution = {
      utm_source: currentSource,
      utm_medium: cleanValue(params.get("utm_medium")) || (attribution?.utm_medium || ""),
      utm_campaign: cleanValue(params.get("utm_campaign")) || (attribution?.utm_campaign || ""),
      utm_content: cleanValue(params.get("utm_content")) || (attribution?.utm_content || ""),
      utm_term: cleanValue(params.get("utm_term")) || (attribution?.utm_term || ""),
      traffic_source_method: "utm"
    };
  } else if (!attribution) {
    const inferredSource = sourceFromReferrer();
    attribution = {
      utm_source: inferredSource || "direct",
      utm_medium: inferredSource ? "referral" : "direct",
      traffic_source_method: inferredSource ? "referrer" : "direct"
    };
  }

  attribution.traffic_source = attribution.utm_source || "direct";
  try {
    sessionStorage.setItem(attributionStorageKey, JSON.stringify(attribution));
  } catch {}

  // Official PostHog browser snippet: SDK assets use the dedicated CDN host;
  // event ingestion continues to use the project API host.
  !function (t, e) {
    var o, n, p, r;
    e.__SV || (
      window.posthog = e,
      e._i = [],
      e.init = function (i, s, a) {
        function g(t, e) {
          var o = e.split(".");
          2 == o.length && (t = t[o[0]], e = o[1]);
          t[e] = function () {
            t.push([e].concat(Array.prototype.slice.call(arguments, 0)));
          };
        }
        (p = t.createElement("script")).type = "text/javascript";
        p.crossOrigin = "anonymous";
        p.async = !0;
        p.src = s.api_host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js";
        (r = t.getElementsByTagName("script")[0]).parentNode.insertBefore(p, r);
        var u = e;
        for (
          void 0 !== a ? u = e[a] = [] : a = "posthog",
          u.people = u.people || [],
          u.toString = function (t) {
            var e = "posthog";
            return "posthog" !== a && (e += "." + a), t || (e += " (stub)"), e;
          },
          u.people.toString = function () { return u.toString(1) + ".people (stub)"; },
          o = "init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),
          n = 0; n < o.length; n++
        ) g(u, o[n]);
        e._i.push([i, s, a]);
      },
      e.__SV = 1
    );
  }(document, window.posthog || []);

  window.posthog.init(config.token, {
    api_host: config.host,
    defaults: "2026-05-30",
    capture_pageview: true,
    capture_performance: { web_vitals: true },
    autocapture: false,
    loaded: function (client) {
      client.register_for_session({
        traffic_source: attribution.traffic_source,
        traffic_source_method: attribution.traffic_source_method,
        utm_source: attribution.utm_source,
        ...(attribution.utm_medium ? { utm_medium: attribution.utm_medium } : {}),
        ...(attribution.utm_campaign ? { utm_campaign: attribution.utm_campaign } : {}),
        ...(attribution.utm_content ? { utm_content: attribution.utm_content } : {}),
        ...(attribution.utm_term ? { utm_term: attribution.utm_term } : {})
      });
    }
  });
})();
