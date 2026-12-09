// movies.js - movie cards, Popular / Top-Rated, search, genre browsing, sorting,
// pagination, the movie details dialog and the search suggestions.

// everything the movie part of the app needs to remember
var state = {
  genres: {},      // genre id -> name, loaded once from TMDB
  movies: {},      // every movie shown on the page, by id (used by the buttons on the cards)
  discover: {
    mode: "",      // "search" or "browse" (the last way the user looked for movies)
    query: "",
    genreId: "",
    sortBy: "popularity.desc",
    pageSort: "relevance", // sorting of the current search page only
    page: 1,
    totalPages: 0,
    totalResults: 0,
    results: [],   // movies on the current page, in the order TMDB sent them
    loading: false,
    request: null,
    requestId: 0
  },
  details: {
    cache: {},     // details already loaded, by movie id
    requestId: 0,
    opener: null   // the button that opened the dialog (focus goes back to it)
  },
  suggest: {
    timer: null,
    request: null,
    requestId: 0,
    items: [],
    active: -1
  }
};

var HOME_COUNT = 10;     // movies shown in each Home section
var MAX_CAST = 10;       // cast members shown in the details
var MAX_SUGGESTIONS = 6;
var SUGGEST_DELAY = 300; // wait this long after typing stops (debounce)
var SUGGEST_MIN = 2;     // letters needed before suggestions start

// ---------- small helpers ----------

function yearText(date) {
  return /^\d{4}/.test(date || "") ? date.slice(0, 4) : "Release date unknown";
}

// "★ 7.8 / 10", or a message when nobody has rated it (so it is not shown as a real 0)
function ratingText(average, count) {
  if (typeof average == "number" && count > 0) {
    return "★ " + average.toFixed(1) + " / 10";
  }
  return "Not rated yet";
}

function genreNames(ids) {
  var names = [];
  if (Array.isArray(ids)) {
    for (var i = 0; i < ids.length && names.length < 2; i++) {
      if (state.genres[ids[i]]) {
        names.push(state.genres[ids[i]]);
      }
    }
  }
  return names.join(", ");
}

// keep only real movie objects with a valid id, and no movie twice
function cleanMovies(results) {
  var clean = [];
  var seen = {};
  if (!Array.isArray(results)) {
    return clean;
  }
  for (var i = 0; i < results.length; i++) {
    var m = results[i];
    if (m && typeof m == "object" && isValidMovieId(m.id) && !seen[m.id]) {
      seen[m.id] = true;
      if (typeof m.title != "string" || m.title == "") {
        m.title = "Untitled";
      }
      clean.push(m);
    }
  }
  return clean;
}

// loading spinner or error message (with an optional Try again button) in a status area
function showStatus($box, type, text, onRetry) {
  $box.empty().removeClass("loading error");
  if (!type) {
    return;
  }
  $box.addClass(type);
  $box.append($("<p>").text(text));
  if (onRetry) {
    $("<button type='button' class='btn btn-light'>Try again</button>").on("click", onRetry).appendTo($box);
  }
}

// ---------- movie cards ----------

// a Favorite or Watchlist button. aria-pressed tells screen readers if it is saved.
function saveButton(movie, listName) {
  var saved = isInList(listName, movie.id);
  var label = listName == "favorites" ? "Favorite" : "Watchlist";
  var $btn = $("<button type='button' class='save-btn'></button>")
    .attr({ "data-list": listName, "data-id": movie.id, "aria-pressed": saved ? "true" : "false" });
  $btn.append($("<span class='icon' aria-hidden='true'></span>"));
  $btn.append($("<span class='label'></span>").text(label));
  $btn.append($("<span class='sr-only'></span>").text(" " + movie.title));
  setSaveIcon($btn, listName, saved);
  return $btn;
}

function setSaveIcon($btn, listName, saved) {
  var icon = listName == "favorites" ? (saved ? "★" : "☆") : (saved ? "✓" : "+");
  $btn.find(".icon").text(icon);
  $btn.attr("aria-pressed", saved ? "true" : "false");
}

// one movie card. All text goes in with .text(), so nothing from the API can run as HTML.
// removeFrom is "favorites" or "watchlist" on those pages (adds a Remove button).
function movieCard(movie, removeFrom) {
  state.movies[movie.id] = movie;
  var $li = $("<li class='movie-card'></li>");
  $("<img>").attr({
    src: posterUrl(movie.poster_path, "w342"),
    alt: "Poster for " + movie.title,
    loading: "lazy",
    width: 342,
    height: 513
  }).addClass("poster").appendTo($li);

  var $info = $("<div class='card-info'></div>").appendTo($li);
  $("<h3 class='card-title'></h3>").text(movie.title).appendTo($info);
  $("<p class='card-meta'></p>").text(yearText(movie.release_date)).appendTo($info);
  $("<p class='card-rating'></p>").text(ratingText(movie.vote_average, movie.vote_count)).appendTo($info);
  var genres = genreNames(movie.genre_ids);
  $("<p class='card-genres'></p>").text(genres || "Genre not listed").appendTo($info);

  var $buttons = $("<div class='card-buttons'></div>").appendTo($info);
  $("<button type='button' class='btn details-btn'></button>")
    .attr("data-id", movie.id)
    .text("View Details")
    .append($("<span class='sr-only'></span>").text(" for " + movie.title))
    .appendTo($buttons);
  if (removeFrom) {
    $("<button type='button' class='btn btn-light remove-btn'></button>")
      .attr({ "data-id": movie.id, "data-list": removeFrom })
      .text("Remove")
      .append($("<span class='sr-only'></span>").text(" " + movie.title + " from " + (removeFrom == "favorites" ? "Favorites" : "Watchlist")))
      .appendTo($buttons);
  }
  if (removeFrom != "favorites") {
    $buttons.append(saveButton(movie, "favorites"));
  }
  if (removeFrom != "watchlist") {
    $buttons.append(saveButton(movie, "watchlist"));
  }
  return $li;
}

// put movies in a list, with the small fade-in animation
function showMovies($list, movies, removeFrom) {
  $list.empty().removeClass("fade-in");
  for (var i = 0; i < movies.length; i++) {
    $list.append(movieCard(movies[i], removeFrom));
  }
  void $list[0].offsetWidth; // restart the animation
  $list.addClass("fade-in");
}

// after saving or removing, update every button for that movie on the whole page
function updateSaveButtons(movieId) {
  $(".save-btn[data-id='" + movieId + "']").each(function () {
    var listName = $(this).attr("data-list");
    setSaveIcon($(this), listName, isInList(listName, movieId));
  });
}

// ---------- Home: Popular and Top-Rated ----------

// each section has its own list and status area, so one can't overwrite the other
function loadHomeSection(kind) {
  var $list = $(kind == "popular" ? "#popularList" : "#topList");
  var $status = $(kind == "popular" ? "#popularStatus" : "#topStatus");
  var request = kind == "popular" ? getPopularMovies(1) : getTopRatedMovies(1);

  showStatus($status, "loading", "Loading " + (kind == "popular" ? "popular" : "top-rated") + " movies...");
  request
    .done(function (data) {
      var movies = cleanMovies(data && data.results).slice(0, HOME_COUNT);
      if (movies.length == 0) {
        showStatus($status, "error", "No movies are available in this section right now.", function () {
          loadHomeSection(kind);
        });
        return;
      }
      showStatus($status, "");
      showMovies($list, movies);
    })
    .fail(function (xhr, textStatus) {
      console.log("Home section failed:", kind, textStatus, xhr && xhr.status);
      $list.empty();
      showStatus($status, "error", apiErrorMessage(xhr, textStatus), function () {
        loadHomeSection(kind);
      });
    });
}

// ---------- genres ----------

function loadGenres() {
  getGenres()
    .done(function (data) {
      var genres = data && Array.isArray(data.genres) ? data.genres : [];
      var $select = $("#genreSelect");
      for (var i = 0; i < genres.length; i++) {
        var g = genres[i];
        if (g && isValidMovieId(g.id) && typeof g.name == "string") {
          state.genres[g.id] = g.name;
          $("<option>").val(g.id).text(g.name).appendTo($select);
        }
      }
      // cards drawn before the genres arrived get their genre names now
      $(".movie-card").each(function () {
        var movie = state.movies[$(this).find(".details-btn").attr("data-id")];
        if (movie) {
          $(this).find(".card-genres").text(genreNames(movie.genre_ids) || "Genre not listed");
        }
      });
    })
    .fail(function (xhr, textStatus) {
      console.log("Genres failed:", textStatus, xhr && xhr.status);
      $("#genreSelect").after($("<p class='form-error'></p>").text("The genre list could not be loaded, so only All Genres is available. " + apiErrorMessage(xhr, textStatus)));
    });
}

// ---------- Discover: search and browse ----------

// letters or numbers in any language are needed
function checkSearch(text) {
  if (text == "") {
    return "Please type a movie title or keyword.";
  }
  if (!/[\p{L}\p{N}]/u.test(text)) {
    return "Please include at least one letter or number.";
  }
  return "";
}

function startSearch() {
  var text = $.trim($("#searchInput").val());
  var problem = checkSearch(text);
  hideSuggestions();
  if (problem) {
    $("#searchError").text(problem);
    $("#searchInput").trigger("focus");
    return;
  }
  $("#searchError").text("");
  var d = state.discover;
  if (d.loading && d.mode == "search" && d.query == text) {
    return; // the same search is already running
  }
  d.mode = "search";
  d.query = text;
  d.pageSort = "relevance";
  $("#pageSort").val("relevance");
  loadResults(1); // a new search always starts on page 1
}

function startBrowse() {
  var d = state.discover;
  d.mode = "browse";
  d.genreId = $("#genreSelect").val();
  d.sortBy = $("#browseSort").val();
  loadResults(1); // a new filter always starts on page 1
}

// turn the Discover buttons off while a request runs, and back on after
function setDiscoverLoading(isLoading) {
  state.discover.loading = isLoading;
  $("#searchBtn").prop("disabled", isLoading).text(isLoading && state.discover.mode == "search" ? "Searching..." : "Search");
  $("#browseBtn").prop("disabled", isLoading).text(isLoading && state.discover.mode == "browse" ? "Loading..." : "Browse");
  updatePager();
}

// load one page for the current mode (search or browse)
function loadResults(page) {
  var d = state.discover;
  d.requestId++;
  var myId = d.requestId;
  if (d.request) {
    d.request.abort(); // stop an older request, only the newest one matters
  }

  var what = d.mode == "search" ? "\"" + d.query + "\"" : browseLabel();
  setDiscoverLoading(true);
  showStatus($("#resultsStatus"), "loading", "Loading " + what + (page > 1 ? ", page " + page : "") + "...");

  d.request = d.mode == "search" ? searchMovies(d.query, page) : discoverMovies(d.genreId, d.sortBy, page);
  d.request
    .done(function (data) {
      if (myId != d.requestId) {
        return; // an older answer arrived late, ignore it
      }
      showResults(data, page);
    })
    .fail(function (xhr, textStatus) {
      if (textStatus == "abort" || myId != d.requestId) {
        return;
      }
      console.log("Discover request failed:", textStatus, xhr && xhr.status);
      showStatus($("#resultsStatus"), "error", apiErrorMessage(xhr, textStatus), function () {
        loadResults(page);
      });
    })
    .always(function () {
      if (myId == d.requestId) {
        d.request = null;
        setDiscoverLoading(false);
      }
    });
}

function browseLabel() {
  var d = state.discover;
  var genre = d.genreId ? state.genres[d.genreId] || "Selected genre" : "All genres";
  var sort = $("#browseSort option[value='" + d.sortBy + "']").text().toLowerCase();
  return genre + " movies, " + sort + " first";
}

function showResults(data, page) {
  var d = state.discover;
  var movies = cleanMovies(data && data.results);
  var total = data ? Number(data.total_results) || 0 : 0;
  var pages = data ? Number(data.total_pages) || 0 : 0;

  showStatus($("#resultsStatus"), "");
  d.page = page;
  d.results = movies;
  d.totalResults = total;
  d.totalPages = Math.min(pages, MAX_PAGES);

  if (movies.length == 0) {
    $("#resultsList").empty();
    $("#pageSortBox").prop("hidden", true);
    $("#pagination").prop("hidden", true);
    $("#resultsTitle").text(d.mode == "search" ? "Search Results" : "Browse Results");
    $("#resultsInfo").text(d.mode == "search" ? "No movies found for \"" + d.query + "\". Check the spelling or try other words." : "No movies found for this genre and sort.");
    return;
  }

  if (d.mode == "search") {
    $("#resultsTitle").text("Search Results");
    $("#resultsInfo").text(total.toLocaleString() + " movie" + (total == 1 ? "" : "s") + " found for \"" + d.query + "\".");
  } else {
    $("#resultsTitle").text("Browse Results");
    $("#resultsInfo").text(browseLabel() + " · " + total.toLocaleString() + " movies.");
  }
  // the search API can't sort, so search pages get their own "sort this page" box
  $("#pageSortBox").prop("hidden", d.mode != "search");
  showMovies($("#resultsList"), sortPage(movies));
  $("#pagination").prop("hidden", d.totalPages <= 1 && page == 1);
  updatePager();
}

// sort only the movies on the current search page (the note next to the box says so)
function sortPage(movies) {
  var how = state.discover.mode == "search" ? state.discover.pageSort : "relevance";
  var list = movies.slice();
  var rating = function (m) { return m.vote_count > 0 && typeof m.vote_average == "number" ? m.vote_average : -1; };
  var date = function (m) { return /^\d{4}-\d{2}-\d{2}$/.test(m.release_date || "") ? m.release_date : ""; };
  if (how == "rating") {
    list.sort(function (a, b) { return rating(b) - rating(a); });
  } else if (how == "newest") {
    list.sort(function (a, b) { return date(b).localeCompare(date(a)); });
  } else if (how == "oldest") {
    // movies without a date go to the end
    list.sort(function (a, b) { return (date(a) || "9999").localeCompare(date(b) || "9999"); });
  } else if (how == "title") {
    list.sort(function (a, b) { return a.title.localeCompare(b.title); });
  }
  return list;
}

function updatePager() {
  var d = state.discover;
  $("#pageInfo").text(d.totalPages ? "Page " + d.page + " of " + d.totalPages.toLocaleString() : "");
  $("#prevPage").prop("disabled", d.loading || d.page <= 1);
  $("#nextPage").prop("disabled", d.loading || d.page >= d.totalPages);
}

function clearSearch() {
  $("#searchInput").val("");
  $("#searchError").text("");
  hideSuggestions();
  if (state.discover.mode == "search") {
    var d = state.discover;
    d.requestId++;
    if (d.request) {
      d.request.abort();
    }
    d.mode = "";
    d.results = [];
    d.totalPages = 0;
    d.page = 1;
    $("#resultsList").empty();
    $("#pagination, #pageSortBox").prop("hidden", true);
    $("#resultsTitle").text("Results");
    $("#resultsInfo").text("Search for a movie or pick a genre to see results.");
    showStatus($("#resultsStatus"), "");
    setDiscoverLoading(false);
  }
  $("#searchInput").trigger("focus");
}

// ---------- movie details dialog ----------

function openDetails(movieId, opener) {
  if (!isValidMovieId(movieId)) {
    return;
  }
  var dt = state.details;
  dt.requestId++;
  var myId = dt.requestId;
  dt.opener = opener || document.activeElement;

  var dialog = document.getElementById("detailsDialog");
  $("#detailsTitle").text("Movie Details");
  if (!dialog.open) {
    dialog.showModal(); // moves focus into the dialog and keeps it there
  }
  $("#closeDetails").trigger("focus");

  if (dt.cache[movieId]) {
    showDetails(dt.cache[movieId].movie, dt.cache[movieId].cast, dt.cache[movieId].castFailed);
    return;
  }

  showStatus($("#detailsBody"), "loading", "Loading movie details...");
  // details and credits are asked for at the same time. Only details are required.
  var detailsRequest = getMovieDetails(movieId);
  var creditsRequest = getMovieCredits(movieId);
  var credits = null;
  var creditsFailed = false;
  creditsRequest
    .done(function (data) { credits = data; })
    .fail(function () { creditsFailed = true; });

  detailsRequest
    .done(function (movie) {
      // wait for the credits too (they may already be finished)
      creditsRequest.always(function () {
        if (myId != dt.requestId) {
          return;
        }
        if (!movie || typeof movie != "object" || !isValidMovieId(movie.id)) {
          showStatus($("#detailsBody"), "error", "The movie service sent details that could not be read.");
          return;
        }
        var cast = credits && Array.isArray(credits.cast) ? credits.cast : [];
        dt.cache[movieId] = { movie: movie, cast: cast, castFailed: creditsFailed };
        showDetails(movie, cast, creditsFailed);
      });
    })
    .fail(function (xhr, textStatus) {
      if (myId != dt.requestId) {
        return;
      }
      console.log("Details request failed:", textStatus, xhr && xhr.status);
      showStatus($("#detailsBody"), "error", apiErrorMessage(xhr, textStatus), xhr && xhr.status == 404 ? null : function () {
        openDetails(movieId, dt.opener);
      });
    });
}

// one "label: value" row of the details. value can be empty, then fallback is shown.
function detailRow($dl, label, value, fallback) {
  $("<dt>").text(label).appendTo($dl);
  var $dd = $("<dd>").appendTo($dl);
  if (value) {
    $dd.text(value);
  } else {
    $dd.append($("<span class='muted'></span>").text(fallback));
  }
}

function namesOf(list) {
  var names = [];
  if (Array.isArray(list)) {
    for (var i = 0; i < list.length; i++) {
      if (list[i] && typeof list[i].name == "string") {
        names.push(list[i].name);
      }
    }
  }
  return names.join(", ");
}

function languageName(code) {
  if (typeof code != "string" || code == "") {
    return "";
  }
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code);
  } catch (e) {
    console.log("Unknown language code:", code, e.name);
    return code.toUpperCase();
  }
}

function showDetails(movie, cast, castFailed) {
  movie.genre_ids = genreIdsOf(movie); // so the card genres still work if this movie is saved
  state.movies[movie.id] = movie;
  $("#detailsTitle").text(movie.title || "Movie Details");
  var $body = $("#detailsBody").empty().removeClass("loading error");
  var $top = $("<div class='details-top'></div>").appendTo($body);

  $("<img>").attr({
    src: posterUrl(movie.poster_path, "w342"),
    alt: "Poster for " + (movie.title || "this movie"),
    width: 342,
    height: 513
  }).addClass("poster details-poster").appendTo($top);

  var $info = $("<div class='details-info'></div>").appendTo($top);
  if (movie.tagline) {
    $("<p class='tagline'></p>").text(movie.tagline).appendTo($info);
  }
  var $dl = $("<dl class='details-list'></dl>").appendTo($info);
  var date = /^\d{4}-\d{2}-\d{2}$/.test(movie.release_date || "") ? new Date(movie.release_date + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "";
  if (movie.original_title && movie.original_title != movie.title) {
    detailRow($dl, "Original title", movie.original_title, "");
  }
  detailRow($dl, "Release date", date, "Release date unknown");
  detailRow($dl, "Genres", namesOf(movie.genres), "Genres not listed");
  detailRow($dl, "Runtime", movie.runtime > 0 ? Math.floor(movie.runtime / 60) + "h " + (movie.runtime % 60) + "m" : "", "Runtime not listed");
  detailRow($dl, "Rating", movie.vote_count > 0 && typeof movie.vote_average == "number" ? movie.vote_average.toFixed(1) + " / 10 from " + movie.vote_count.toLocaleString() + " vote" + (movie.vote_count == 1 ? "" : "s") : "", "Not rated yet");
  detailRow($dl, "Language", languageName(movie.original_language), "Language not listed");
  detailRow($dl, "Production", namesOf(movie.production_companies), "Production companies not listed");
  detailRow($dl, "Countries", namesOf(movie.production_countries), "Countries not listed");

  var $buttons = $("<div class='card-buttons details-buttons'></div>").appendTo($info);
  $buttons.append(saveButton(movie, "favorites")).append(saveButton(movie, "watchlist"));
  $("<a class='btn btn-light' target='_blank' rel='noopener noreferrer'></a>")
    .attr("href", "https://www.themoviedb.org/movie/" + Number(movie.id))
    .text("View on TMDB")
    .append($("<span class='sr-only'></span>").text(" (opens in a new tab)"))
    .appendTo($buttons);

  $("<h3>Overview</h3>").appendTo($body);
  $("<p class='overview'></p>").text(movie.overview || "No overview is available for this movie.").appendTo($body);

  $("<h3>Main Cast</h3>").appendTo($body);
  var actors = [];
  for (var i = 0; i < cast.length && actors.length < MAX_CAST; i++) {
    if (cast[i] && typeof cast[i].name == "string") {
      actors.push(cast[i]);
    }
  }
  if (actors.length == 0) {
    $("<p class='muted'></p>").text(castFailed ? "Cast information could not be loaded right now." : "No cast information is available for this movie.").appendTo($body);
    return;
  }
  var $cast = $("<ul class='cast-list'></ul>").appendTo($body);
  for (var j = 0; j < actors.length; j++) {
    var $person = $("<li>").appendTo($cast);
    $("<span class='actor'></span>").text(actors[j].name).appendTo($person);
    $("<span class='character'></span>").text(actors[j].character ? "as " + actors[j].character : "Character not listed").appendTo($person);
  }
}

function closeDetails() {
  var dialog = document.getElementById("detailsDialog");
  if (dialog.open) {
    dialog.close();
  }
}

// ---------- search suggestions (autocomplete) ----------

function hideSuggestions() {
  var s = state.suggest;
  clearTimeout(s.timer);
  s.requestId++;
  if (s.request) {
    s.request.abort();
    s.request = null;
  }
  s.items = [];
  s.active = -1;
  $("#suggestions").empty().prop("hidden", true);
  $("#searchInput").attr("aria-expanded", "false").removeAttr("aria-activedescendant");
}

// called on every key typed: waits until typing stops, then asks TMDB
function onSearchTyping() {
  var s = state.suggest;
  var text = $.trim($("#searchInput").val());
  clearTimeout(s.timer);
  if (text.length < SUGGEST_MIN || checkSearch(text)) {
    hideSuggestions();
    return;
  }
  s.timer = setTimeout(function () {
    loadSuggestions(text);
  }, SUGGEST_DELAY);
}

function loadSuggestions(text) {
  var s = state.suggest;
  s.requestId++;
  var myId = s.requestId;
  if (s.request) {
    s.request.abort();
  }
  s.request = searchMovies(text, 1);
  s.request
    .done(function (data) {
      if (myId != s.requestId) {
        return; // the user kept typing, this answer is old
      }
      showSuggestions(cleanMovies(data && data.results).slice(0, MAX_SUGGESTIONS));
    })
    .fail(function (xhr, textStatus) {
      if (textStatus == "abort" || myId != s.requestId) {
        return;
      }
      console.log("Suggestions failed:", textStatus, xhr && xhr.status);
      showSuggestionNote("Suggestions are not available right now. You can still press Search.");
    })
    .always(function () {
      if (myId == s.requestId) {
        s.request = null;
      }
    });
}

function showSuggestionNote(text) {
  state.suggest.items = [];
  state.suggest.active = -1;
  var $list = $("#suggestions").empty().prop("hidden", false);
  $("<li class='suggestion-note' role='option' aria-disabled='true'></li>").text(text).appendTo($list);
  $("#searchInput").attr("aria-expanded", "true").removeAttr("aria-activedescendant");
}

function showSuggestions(movies) {
  var s = state.suggest;
  if (movies.length == 0) {
    showSuggestionNote("No suggestions found. Press Search to see all results.");
    return;
  }
  s.items = movies;
  s.active = -1;
  var $list = $("#suggestions").empty().prop("hidden", false);
  for (var i = 0; i < movies.length; i++) {
    var m = movies[i];
    var $li = $("<li class='suggestion' role='option' aria-selected='false'></li>")
      .attr({ id: "suggestion-" + i, "data-index": i });
    $("<img alt=''>").attr({ src: posterUrl(m.poster_path, "w92"), width: 32, height: 48 }).appendTo($li);
    $("<span class='s-title'></span>").text(m.title).appendTo($li);
    $("<span class='s-year'></span>").text(/^\d{4}/.test(m.release_date || "") ? m.release_date.slice(0, 4) : "").appendTo($li);
    $list.append($li);
  }
  $("#searchInput").attr("aria-expanded", "true").removeAttr("aria-activedescendant");
}

function moveSuggestion(step) {
  var s = state.suggest;
  if (s.items.length == 0) {
    return;
  }
  s.active = (s.active + step + s.items.length) % s.items.length;
  $("#suggestions .suggestion").attr("aria-selected", "false").removeClass("active");
  var $item = $("#suggestion-" + s.active).attr("aria-selected", "true").addClass("active");
  $("#searchInput").attr("aria-activedescendant", "suggestion-" + s.active);
  $item[0].scrollIntoView({ block: "nearest" });
}

// picking a suggestion opens that movie's details
function pickSuggestion(index) {
  var movie = state.suggest.items[index];
  if (!movie) {
    return;
  }
  state.movies[movie.id] = movie;
  $("#searchInput").val(movie.title);
  hideSuggestions();
  openDetails(movie.id, document.getElementById("searchInput"));
}

function onSearchKeys(e) {
  var s = state.suggest;
  var open = !$("#suggestions").prop("hidden");
  if (e.key == "ArrowDown" && open) {
    e.preventDefault();
    moveSuggestion(1);
  } else if (e.key == "ArrowUp" && open) {
    e.preventDefault();
    moveSuggestion(-1);
  } else if (e.key == "Enter" && open && s.active >= 0) {
    e.preventDefault(); // pick the suggestion instead of submitting the search
    pickSuggestion(s.active);
  } else if (e.key == "Escape" && open) {
    e.preventDefault();
    hideSuggestions();
  }
}
