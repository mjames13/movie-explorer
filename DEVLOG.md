# Individual Development Log - Movie Explorer

Individual project (approved by the instructor), used instead of team meeting minutes.
AI-assisted development (Claude) was approved for this project. This log records what was actually done.

## 2026-12-09 - Requirements, planning and first build

**Requirements analysis**
- Read the official IT 4403 Term Project Guide (Option 1, default TMDB project) and the detailed project instructions.
- Chose to implement all 7 application features (the guide asks for any 5).

**Planning and design decisions**
- One HTML page (`index.html`) with five sections: Home, Discover Movies, Favorites, Watchlist, About.
  jQuery shows and hides them; the part of the address after `#` says which one is open, so the back button works.
- Keyword search and genre browsing are separate, because TMDB's `/search/movie` cannot filter by genre or sort.
  Search pages get a "Sort this page" box that is clearly labeled as sorting only the current page.
  Genre browsing uses `/discover/movie`, which sorts on the server.
- Movie details open in a native `<dialog>`, which keeps keyboard focus inside and closes with Escape.
- Details and credits are requested only when a movie is opened, and cached after that.
- API key: front-end code is public, so the key is kept in a Cloudflare Worker (`worker/worker.js`) as a secret.
  The Worker only allows the 7 TMDB paths the app uses and only requests from the live site and localhost.

**Files created**
- `index.html`, `css/style.css`, `js/api.js`, `js/storage.js`, `js/movies.js`, `js/app.js`,
  `assets/images/no-poster.svg`, `worker/worker.js`, `README.md`, `.gitignore`, `DEVLOG.md`

**Testing performed (with a fake TMDB server, because the real key was not set up yet)**
- 118 automated browser tests: navigation, search, validation, special characters, pagination, genre browsing,
  sorting, details, Favorites, Watchlist, suggestions, error messages, overlapping requests and broken storage.
- 25 automated tests for accessibility (axe-core scan of every section), keyboard use and
  screen sizes 320, 375, 414, 768, 1024 and 1280 pixels.
- Code checks: ESLint, html-validate and stylelint with no errors or warnings.

**Errors found and fixed**
1. The "Sort this page" box and the page buttons were still visible when they should be hidden.
   Cause: their CSS (`display: flex`) overrode the `hidden` attribute. Fix: a `[hidden] { display: none !important; }` rule.
2. Closing the details and quickly opening another movie could leave the new one stuck on "Loading".
   Cause: the dialog's `close` event arrived after the new movie was opened and cancelled its request.
   Fix: the close handler now does nothing if the dialog is already open again.
3. The accessibility scan found a skipped heading level on the Favorites and Watchlist pages (h1 straight to h3).
   Fix: added a heading for the list (visible to screen readers).
4. Posters that failed to download showed a broken image. Fix: a page-wide image error handler swaps in the
   "No poster" picture.

**AI assistance used**
- Claude wrote the first version of the code, the Worker, the tests and this log from the project requirements,
  and ran the tests and code checks.

**To understand before the demo**
- How `showView()` in `app.js` switches sections without reloading.
- How `apiGet()` in `api.js` builds the request and how `apiErrorMessage()` turns errors into messages.
- How `loadResults()` in `movies.js` uses `requestId` so an old answer can't replace newer results.
- How `onSearchTyping()` waits 300 ms (debounce) before asking for suggestions.
- How `storage.js` checks saved data before using it.

## 2026-12-09 - Worker, GitHub Pages and live testing

**What I did**
- Made a TMDB account, got the API Read Access Token and created the Cloudflare Worker `movie-explorer-api`.
- Pasted `worker/worker.js` into the Worker and saved the token as an encrypted secret called `TMDB_TOKEN`.
  The token is only in Cloudflare, not in this repository or the website files.
- Put the Worker address in `js/api.js`, uploaded the project to GitHub and turned on GitHub Pages.

**Testing on the live site (real TMDB data)**
- Home loads 10 popular and 10 top-rated movies with posters.
- Autocomplete shows suggestions after 2 letters ("inter" -> Inter, Inter Nos...).
- Search for "inception" found 13 movies. Sorting the page by rating works.
- Browse Action sorted by rating showed 130 pages and Next went to page 2.
- Details dialog showed release date, genres, runtime, rating, language, studios, countries and 10 cast members.
- Favorites and Watchlist add/remove worked and the counters updated.
- Opening the Worker address directly shows "Unknown request." and a movie that does not exist gives 404.
  The token never showed up in any response.
- No errors in the browser console.

**Problem found and fixed**
- Sorting by Title A-Z started with strange entries like "!" and "#". I added `vote_count.gte=50`
  for that sort so it lists real movies.
- One of my test files still expected the old placeholder Worker address, so I updated the test.

**WAVE results (live site)**
- 0 errors, 0 contrast errors, AIM score 9.8 / 10.
- 8 alerts: 7 "broken same-page link" and 1 "redundant link". The nav links use `#home`, `#discover` etc.
  for the single-page routing, so there is no element with that id on purpose. The redundant link is
  the "Movie Explorer" logo and "Home" both going to `#home`. Both are alerts, not errors, and the links work.
- WAVE shows "Could not reach the movie service" because WAVE loads the page from its own website,
  and my Worker only answers requests from my GitHub Pages site. That message is the app's error handling working.

## Still to do
- Take screenshots and write the PDF report.
