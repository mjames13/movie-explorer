// app.js - starts the app, single-page navigation, the event handlers,
// and the Favorites / Watchlist pages.

var VIEWS = {
  home: "Home",
  discover: "Discover Movies",
  favorites: "Favorites",
  watchlist: "Watchlist",
  about: "About"
};
var currentView = "";

// message bar under the header (for problems that affect the whole app)
function showAppMessage(text) {
  $("#appMessage").text(text).prop("hidden", false);
}

// ---------- single-page navigation ----------
// the part of the address after # says which section to show (#home, #discover ...).
// jQuery only hides and shows the sections, so nothing on the page is lost when switching.

function showView(name, moveFocus) {
  if (!VIEWS[name]) {
    name = "home";
  }
  if (name == currentView) {
    return;
  }
  currentView = name;
  $(".view").prop("hidden", true);
  $("#view-" + name).prop("hidden", false);

  // mark the current menu link for screen readers and with a style
  $("#mainNav a").removeAttr("aria-current").removeClass("active");
  $("#mainNav a[data-view='" + name + "']").attr("aria-current", "page").addClass("active");
  document.title = VIEWS[name] + " | Movie Explorer";

  if (name == "favorites" || name == "watchlist") {
    showSavedList(name);
  }

  // close the phone menu after a link is used
  $("#mainNav").removeClass("open");
  $("#menuToggle").attr("aria-expanded", "false");

  // move keyboard focus to the new heading so screen readers announce the new section
  if (moveFocus) {
    window.scrollTo(0, 0);
    $("#view-" + name + " h1").trigger("focus");
  }
}

function viewFromHash() {
  return location.hash.replace("#", "") || "home";
}

// ---------- Favorites and Watchlist pages ----------

function showSavedList(name) {
  var movies = lists[name];
  var $list = $("#" + name + "List");
  var label = name == "favorites" ? "Favorites" : "Watchlist";
  if (movies.length == 0) {
    $list.empty();
    $("#" + name + "Info").text(name == "favorites"
      ? "You have no favorite movies yet. Use the ☆ Favorite button on any movie to add it here."
      : "Your Watchlist is empty. Use the + Watchlist button on any movie to add it here.");
    return;
  }
  $("#" + name + "Info").text("You have " + movies.length + " movie" + (movies.length == 1 ? "" : "s") + " in your " + label + ".");
  showMovies($list, movies, name);
}

function updateCounts() {
  $("#favCount").text(lists.favorites.length);
  $("#watchCount").text(lists.watchlist.length);
}

// after a list changes: update the counts, every button for that movie, and the open list page
function afterListChange(movieId) {
  updateCounts();
  updateSaveButtons(movieId);
  if (currentView == "favorites" || currentView == "watchlist") {
    showSavedList(currentView);
  }
}

// a poster that fails to download is replaced with the "No poster" picture.
// image errors don't bubble up, so this listens in the "capture" phase for the whole page.
document.addEventListener("error", function (e) {
  var img = e.target;
  if (img.tagName == "IMG" && img.getAttribute("src") != NO_POSTER && /image\.tmdb\.org/.test(img.src)) {
    img.src = NO_POSTER;
  }
}, true);

// ---------- start the app ----------
$(function () {
  loadLists();
  updateCounts();
  watchOtherTabs(function () {
    updateCounts();
    $(".save-btn").each(function () {
      setSaveIcon($(this), $(this).attr("data-list"), isInList($(this).attr("data-list"), $(this).attr("data-id")));
    });
    if (currentView == "favorites" || currentView == "watchlist") {
      showSavedList(currentView);
    }
  });

  if (!apiIsConfigured()) {
    showAppMessage("The movie service is not set up yet, so movies can't be loaded. Favorites and the Watchlist still work.");
  }

  // navigation: the links change the # part of the address, then this shows the section
  $(window).on("hashchange", function () {
    showView(viewFromHash(), true);
  });
  showView(viewFromHash(), false);

  // the skip link would change the # and open the Home view, so it only moves focus instead
  $(".skip-link").on("click", function (e) {
    e.preventDefault();
    $("#main").trigger("focus");
  });

  $("#menuToggle").on("click", function () {
    var open = !$("#mainNav").hasClass("open");
    $("#mainNav").toggleClass("open", open);
    $(this).attr("aria-expanded", open ? "true" : "false");
  });

  // all the handlers are set up once here. The cards are added later, so the clicks are
  // "delegated" to the document. This way navigating many times never adds duplicate handlers.
  $(document).on("click", ".details-btn", function () {
    openDetails($(this).attr("data-id"), this);
  });

  $(document).on("click", ".save-btn", function () {
    var id = $(this).attr("data-id");
    var listName = $(this).attr("data-list");
    var movie = state.movies[id] || lists.favorites[findIndex(lists.favorites, id)] || lists.watchlist[findIndex(lists.watchlist, id)];
    if (movie) {
      toggleInList(listName, movie);
      afterListChange(id);
    }
  });

  $(document).on("click", ".remove-btn", function () {
    var id = $(this).attr("data-id");
    var listName = $(this).attr("data-list");
    // keep keyboard focus in a sensible place after the card disappears
    var $next = $(this).closest(".movie-card").next(".movie-card").find(".details-btn");
    removeFromList(listName, id);
    afterListChange(id);
    if ($next.length) {
      $("#" + listName + "List .details-btn[data-id='" + $next.attr("data-id") + "']").trigger("focus");
    } else {
      $("#" + listName + "Title").trigger("focus");
    }
  });

  // Discover forms. preventDefault stops the browser from reloading the page.
  $("#searchForm").on("submit", function (e) {
    e.preventDefault();
    startSearch();
  });
  $("#browseForm").on("submit", function (e) {
    e.preventDefault();
    startBrowse();
  });
  $("#genreSelect, #browseSort").on("change", startBrowse);
  $("#clearBtn").on("click", clearSearch);
  $("#pageSort").on("change", function () {
    state.discover.pageSort = $(this).val();
    showMovies($("#resultsList"), sortPage(state.discover.results));
  });
  $("#prevPage").on("click", function () {
    if (state.discover.page > 1) {
      loadResults(state.discover.page - 1);
    }
  });
  $("#nextPage").on("click", function () {
    if (state.discover.page < state.discover.totalPages) {
      loadResults(state.discover.page + 1);
    }
  });

  // search suggestions
  $("#searchInput").on("input", onSearchTyping).on("keydown", onSearchKeys);
  $("#suggestions").on("mousedown", ".suggestion", function (e) {
    e.preventDefault(); // keep focus in the textbox until the click is handled
  }).on("click", ".suggestion", function () {
    pickSuggestion(Number($(this).attr("data-index")));
  });
  $("#searchInput").on("blur", function () {
    setTimeout(hideSuggestions, 150);
  });

  // details dialog: close button, Escape (the browser's "cancel" event) and clicking outside it
  var dialog = document.getElementById("detailsDialog");
  $("#closeDetails").on("click", closeDetails);
  dialog.addEventListener("click", function (e) {
    if (e.target == dialog) {
      closeDetails(); // the click was on the dark area around the box
    }
  });
  dialog.addEventListener("close", function () {
    if (dialog.open) {
      return; // it was opened again for another movie before this event arrived
    }
    state.details.requestId++; // a late answer for this movie is ignored
    var opener = state.details.opener;
    if (opener && document.body.contains(opener)) {
      opener.focus(); // focus goes back to where the user was
    }
  });

  // load the data
  loadGenres();
  loadHomeSection("popular");
  loadHomeSection("top");
});
