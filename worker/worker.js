// worker.js - a small Cloudflare Worker that keeps the TMDB key private.
//
// The website calls this Worker instead of TMDB. The Worker checks that the request is one of
// the movie requests the app uses, adds the secret key, asks TMDB, and sends the answer back.
// The key is saved in Cloudflare as a secret called TMDB_TOKEN, never in the website code.

// websites that are allowed to use this Worker
var ALLOWED_ORIGINS = [
  "https://mjames13.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
];

// the only TMDB paths the app needs
var ALLOWED_PATHS = [
  /^\/search\/movie$/,
  /^\/movie\/popular$/,
  /^\/movie\/top_rated$/,
  /^\/discover\/movie$/,
  /^\/genre\/movie\/list$/,
  /^\/movie\/[1-9][0-9]{0,9}$/,
  /^\/movie\/[1-9][0-9]{0,9}\/credits$/
];

function corsHeaders(origin) {
  var headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin"
  };
  if (ALLOWED_ORIGINS.indexOf(origin) != -1) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function reply(status, data, origin) {
  return new Response(JSON.stringify(data), { status: status, headers: corsHeaders(origin) });
}

export default {
  async fetch(request, env) {
    var origin = request.headers.get("Origin") || "";
    var url = new URL(request.url);

    if (request.method == "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method != "GET") {
      return reply(405, { error: "Only GET requests are allowed." }, origin);
    }
    // browsers always send Origin for these requests, so other websites are turned away
    if (origin && ALLOWED_ORIGINS.indexOf(origin) == -1) {
      return reply(403, { error: "This website is not allowed to use this service." }, origin);
    }

    var allowed = false;
    for (var i = 0; i < ALLOWED_PATHS.length; i++) {
      if (ALLOWED_PATHS[i].test(url.pathname)) {
        allowed = true;
      }
    }
    if (!allowed) {
      return reply(404, { error: "Unknown request." }, origin);
    }
    if (!env.TMDB_TOKEN) {
      return reply(500, { error: "The service is not configured." }, origin);
    }

    // copy the query string, but never let the caller send their own key
    var params = new URLSearchParams(url.search);
    params.delete("api_key");
    var tmdbUrl = "https://api.themoviedb.org/3" + url.pathname + "?" + params.toString();

    try {
      var tmdb = await fetch(tmdbUrl, {
        headers: { "Authorization": "Bearer " + env.TMDB_TOKEN, "Accept": "application/json" },
        // good answers are cached for 5 minutes (fewer calls to TMDB), errors are never cached
        cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 300, "300-599": 0 } }
      });
      var body = await tmdb.text();
      var headers = corsHeaders(origin);
      headers["Cache-Control"] = tmdb.ok ? "public, max-age=300" : "no-store";
      return new Response(body, { status: tmdb.status, headers: headers });
    } catch (e) {
      console.log("TMDB request failed:", e.message);
      return reply(502, { error: "Could not reach TMDB." }, origin);
    }
  }
};
