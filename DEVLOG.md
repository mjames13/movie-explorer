# Development Log - Movie Explorer

Individual project, so this log is used in place of team meeting minutes.

## 2026-12-09 - Planning and first build

**Planning**
- Read the Term Project Guide and picked Option 1 (TMDB). The guide asks for any 5 features, I did all 7.
- One HTML page with five views: Home, Discover Movies, Favorites, Watchlist and About. jQuery shows and
  hides them, and the `#` part of the address says which one is open, so the Back button works.
- Search and genre browsing are separate, because TMDB's `/search/movie` can't filter by genre or sort.
  Search results get a "Sort this page" box. Genre browsing uses `/discover/movie`, which sorts on the server.
- Movie details open in a `<dialog>`, which keeps keyboard focus inside and closes with Escape.
- The TMDB key can't be in front-end code, so it goes in a Cloudflare Worker (`worker/worker.js`) as a secret.

**Built**
- `index.html`, `css/style.css`, `js/api.js`, `js/storage.js`, `js/movies.js`, `js/app.js`, `worker/worker.js`.

**Bugs fixed**
- The "Sort this page" box and the page buttons showed when they should be hidden. My `display: flex`
  was beating the `hidden` attribute. Added `[hidden] { display: none !important; }`.
- Closing the details and quickly opening another movie left the new one stuck on "Loading". The close
  event came late and cancelled the new request. Now it does nothing if the dialog is open again.
- Favorites and Watchlist jumped from h1 to h3. Added a hidden h2 for screen readers.
- Posters that failed to load showed a broken image. Now they switch to the "No poster" picture.

## 2026-12-09 - Worker, GitHub Pages and live testing

**Setup**
- Made a TMDB account, got the API Read Access Token and created the Cloudflare Worker `movie-explorer-api`.
- Saved the token in Cloudflare as an encrypted secret called `TMDB_TOKEN`. It is not in this repository.
- Put the Worker address in `js/api.js`, uploaded to GitHub and turned on GitHub Pages.

**Tested on the live site**
- Home shows 10 popular and 10 top-rated movies with posters.
- Typing "inter" shows suggestions. Searching "inception" found 13 movies, and sorting by rating works.
- Action sorted by rating showed 130 pages, and Next goes to page 2.
- Details show the release date, genres, runtime, rating, language, studios, countries and 10 cast members.
- Favorites and Watchlist add and remove, and the counters update.
- Opening the Worker address directly says "Unknown request." The token never shows in any response.
- No errors in the browser console. Checked phone, tablet and desktop sizes.

**Bug fixed**
- Title A-Z started with odd entries like "!" and "#". Added `vote_count.gte=50` for that sort.

**WAVE (live site)**
- 0 errors, 0 contrast errors, AIM score 9.8 / 10.
- 8 alerts: 7 "broken same-page link" (the `#home`, `#discover` menu links used for SPA routing) and
  1 "redundant link" (logo and Home both go to `#home`). These are alerts, not errors, and the links work.
- WAVE shows "Could not reach the movie service" because WAVE loads the page from its own site and my
  Worker only answers my GitHub Pages site. That is the error message working.

## 2026-12-09 - About page, README and report

- Redid the About page with my photo, course info, project numbers and a small slide-up animation.
- Updated the README with screenshots and wrote the project report.

**Final check - bugs fixed**
- Movies saved from the details window showed "Genre not listed" on the Favorites page. The details answer
  has `genres` instead of `genre_ids`, so `storage.js` now takes the ids from `genres` when needed.
- The "Skip to main content" link changed the address to `#main`, which opened the Home view. It now only
  moves focus to the main content and stays on the same view.
