// storage.js - Favorites and Watchlist, saved in the browser with localStorage.
// The two lists are independent, so the same movie can be in both.

var LIST_KEYS = {
  favorites: "movieExplorer.favorites",
  watchlist: "movieExplorer.watchlist"
};

var lists = { favorites: [], watchlist: [] };
var storageWorks = true; // false when the browser blocks localStorage (some private modes)

// check once if localStorage can be used
function testStorage() {
  try {
    localStorage.setItem("movieExplorer.test", "1");
    localStorage.removeItem("movieExplorer.test");
    return true;
  } catch (e) {
    console.log("localStorage is not available:", e.name);
    return false;
  }
}

// read one list. Broken or strange data is skipped instead of crashing the app.
function readList(name) {
  if (!storageWorks) {
    return [];
  }
  var saved;
  try {
    saved = JSON.parse(localStorage.getItem(LIST_KEYS[name]) || "[]");
  } catch (e) {
    console.log("Saved " + name + " were damaged and were reset.", e.name);
    return [];
  }
  if (!Array.isArray(saved)) {
    return [];
  }
  var good = [];
  for (var i = 0; i < saved.length; i++) {
    var m = saved[i];
    if (m && typeof m == "object" && isValidMovieId(m.id) && typeof m.title == "string" && findIndex(good, m.id) == -1) {
      good.push(m);
    }
  }
  return good;
}

function saveList(name) {
  if (!storageWorks) {
    return; // the list still works until the page is closed
  }
  try {
    localStorage.setItem(LIST_KEYS[name], JSON.stringify(lists[name]));
  } catch (e) {
    console.log("Could not save " + name + ":", e.name);
    showAppMessage("Your " + name + " could not be saved in this browser (storage may be full or blocked).");
  }
}

function loadLists() {
  storageWorks = testStorage();
  if (!storageWorks) {
    showAppMessage("This browser is blocking storage, so Favorites and the Watchlist will only last until you close the page.");
  }
  lists.favorites = readList("favorites");
  lists.watchlist = readList("watchlist");
}

// position of a movie in a list, or -1
function findIndex(list, movieId) {
  for (var i = 0; i < list.length; i++) {
    if (String(list[i].id) == String(movieId)) {
      return i;
    }
  }
  return -1;
}

function isInList(name, movieId) {
  return findIndex(lists[name], movieId) != -1;
}

// the details answer has "genres" ([{ id, name }]) instead of "genre_ids", so get the ids from it
function genreIdsOf(movie) {
  if (Array.isArray(movie.genre_ids)) {
    return movie.genre_ids.slice(0, 5);
  }
  var ids = [];
  if (Array.isArray(movie.genres)) {
    for (var i = 0; i < movie.genres.length && ids.length < 5; i++) {
      if (movie.genres[i] && typeof movie.genres[i].id == "number") {
        ids.push(movie.genres[i].id);
      }
    }
  }
  return ids;
}

// only the information needed to show the movie card is stored
function smallMovie(movie) {
  return {
    id: Number(movie.id),
    title: String(movie.title || "Untitled"),
    poster_path: typeof movie.poster_path == "string" ? movie.poster_path : null,
    release_date: typeof movie.release_date == "string" ? movie.release_date : "",
    vote_average: typeof movie.vote_average == "number" ? movie.vote_average : null,
    vote_count: typeof movie.vote_count == "number" ? movie.vote_count : 0,
    genre_ids: genreIdsOf(movie)
  };
}

// add the movie if it is not in the list, remove it if it is. Returns true if it is now in the list.
function toggleInList(name, movie) {
  if (!movie || !isValidMovieId(movie.id)) {
    return false;
  }
  var i = findIndex(lists[name], movie.id);
  if (i == -1) {
    lists[name].unshift(smallMovie(movie)); // newest first
  } else {
    lists[name].splice(i, 1);
  }
  saveList(name);
  return i == -1;
}

function removeFromList(name, movieId) {
  var i = findIndex(lists[name], movieId);
  if (i != -1) {
    lists[name].splice(i, 1);
    saveList(name);
  }
}

// another tab changed the lists: read them again so this tab stays the same
function watchOtherTabs(onChange) {
  window.addEventListener("storage", function (e) {
    if (e.key == LIST_KEYS.favorites || e.key == LIST_KEYS.watchlist) {
      lists.favorites = readList("favorites");
      lists.watchlist = readList("watchlist");
      onChange();
    }
  });
}
