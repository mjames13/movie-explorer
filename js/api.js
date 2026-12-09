// api.js - TMDB API settings and the jQuery AJAX requests.
//
// The TMDB key is NOT in this file. Anything in front-end code can be seen by anyone,
// so the requests go to a small Cloudflare Worker (see worker/worker.js). The Worker
// adds the secret key and passes the request on to https://api.themoviedb.org/3.

// address of my Cloudflare Worker (it forwards to TMDB). Change this after deploying the Worker.
var API_BASE = "https://movie-explorer-api.munashejames13.workers.dev";

// TMDB image server. Posters only need a path and a size, no key.
var IMAGE_BASE = "https://image.tmdb.org/t/p/";
var NO_POSTER = "assets/images/no-poster.svg";
var REQUEST_TIMEOUT = 15000; // 15 seconds
var MAX_PAGES = 500;         // TMDB never returns pages after 500

// true when API_BASE has been set to a real Worker address
function apiIsConfigured() {
  return /^https:\/\//.test(API_BASE) && API_BASE.indexOf("YOUR-SUBDOMAIN") == -1;
}

// one reusable GET request. path is a TMDB path like "/movie/popular",
// params is an object like { page: 2 }. jQuery builds and encodes the query string.
function apiGet(path, params) {
  if (!apiIsConfigured()) {
    // act like a failed request so every caller shows its normal error message
    return $.Deferred().reject({ status: "config" }, "config").promise();
  }
  return $.ajax({
    url: API_BASE + path,
    method: "GET",
    data: $.extend({ language: "en-US" }, params || {}),
    dataType: "json",
    timeout: REQUEST_TIMEOUT
  });
}

// ---------- the TMDB requests the app uses ----------

function getPopularMovies(page) {
  return apiGet("/movie/popular", { page: page || 1 });
}

function getTopRatedMovies(page) {
  return apiGet("/movie/top_rated", { page: page || 1 });
}

function searchMovies(query, page) {
  return apiGet("/search/movie", { query: query, page: page || 1, include_adult: false });
}

// genreId can be "" for all genres. sortBy is a TMDB sort like "popularity.desc".
function discoverMovies(genreId, sortBy, page) {
  var params = { sort_by: sortBy, page: page || 1, include_adult: false };
  if (genreId) {
    params.with_genres = genreId;
  }
  // without a minimum vote count, "highest rated" is full of movies with 1 vote
  if (sortBy == "vote_average.desc") {
    params["vote_count.gte"] = 300;
  }
  // only movies that have already come out (otherwise "newest" shows movies from years ahead)
  if (sortBy == "primary_release_date.desc") {
    params["primary_release_date.lte"] = todayText();
    params["vote_count.gte"] = 20;
  }
  if (sortBy == "primary_release_date.asc") {
    params["vote_count.gte"] = 20; // skip records with no date or no information
  }
  if (sortBy == "title.asc") {
    params["vote_count.gte"] = 50; // A-Z starts with lots of odd titles like "!" without this
  }
  return apiGet("/discover/movie", params);
}

function getGenres() {
  return apiGet("/genre/movie/list", {});
}

function getMovieDetails(movieId) {
  return apiGet("/movie/" + movieId, {});
}

function getMovieCredits(movieId) {
  return apiGet("/movie/" + movieId + "/credits", {});
}

// ---------- helpers ----------

// today as "YYYY-MM-DD"
function todayText() {
  var d = new Date();
  var month = String(d.getMonth() + 1).padStart(2, "0");
  var day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + month + "-" + day;
}

// full poster address, or the placeholder when TMDB has no poster.
// the path is checked so only a real TMDB image path is used.
function posterUrl(path, size) {
  if (typeof path == "string" && /^\/[A-Za-z0-9_-]+\.(jpg|jpeg|png)$/.test(path)) {
    return IMAGE_BASE + size + path;
  }
  return NO_POSTER;
}

// TMDB movie ids are positive whole numbers
function isValidMovieId(id) {
  return /^[1-9][0-9]{0,9}$/.test(String(id));
}

// turn a failed request into a friendly message (never shows the key or raw error text)
function apiErrorMessage(xhr, textStatus) {
  if (textStatus == "config" || (xhr && xhr.status == "config")) {
    return "The movie service is not set up yet (no API address). Please try again later.";
  }
  if (textStatus == "timeout") {
    return "The movie service took too long to answer. Please try again.";
  }
  if (textStatus == "parsererror") {
    return "The movie service sent data that could not be read. Please try again.";
  }
  if (!xhr || xhr.status === 0) {
    return "Could not reach the movie service. Please check your internet connection.";
  }
  if (xhr.status == 401) {
    return "The movie service rejected the request (the API key is missing or not valid).";
  }
  if (xhr.status == 404) {
    return "This movie could not be found on TMDB.";
  }
  if (xhr.status == 429) {
    return "Too many requests were sent in a short time. Please wait a few seconds and try again.";
  }
  if (xhr.status >= 500) {
    return "The movie service is having problems right now (error " + xhr.status + "). Please try again later.";
  }
  return "Something went wrong while loading movies (error " + xhr.status + "). Please try again.";
}
