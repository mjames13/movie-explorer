# 🎬 Movie Explorer

A movie discovery single-page application (SPA) made with HTML, CSS, JavaScript and jQuery, using the
[TMDB (The Movie Database) API](https://developer.themoviedb.org/docs).

**IT 4403: Adv Web and Mobile App** (Section W01, Fall Semester 2026), Kennesaw State University. Term Project, Option 1 (Default TMDB Project), by James Chakanyuka.

- Live website: https://mjames13.github.io/movie-explorer/
- Source code: https://github.com/mjames13/movie-explorer

## Features

All seven features from the project guide:

| # | Feature | Where |
|---|---------|-------|
| 1 | Two discovery methods: search by title or keyword, and browse by genre | Discover Movies |
| 2 | Multiple views: sorting, filtering and pagination (Previous / Next, page indicator) | Discover Movies |
| 3 | Popular content: Popular and Top-Rated movies | Home |
| 4 | Detailed views: overview, release date, genres, runtime, rating, language, production, main cast with characters | Movie details window |
| 5 | User lists: Favorites and Watchlist, saved with localStorage | Favorites, Watchlist |
| 6 | Search suggestions: autocomplete with small posters and years, keyboard support | Discover Movies |
| 7 | Genre filtering using the genre list from TMDB | Discover Movies |

Other things the app does:
- True SPA: one HTML page. Navigation, search, filters, sorting, pages, details and saving never reload the page.
- Loading spinners, friendly error messages and Try again buttons.
- Works on desktop, tablet and phone.
- Accessibility: landmarks, headings, labels, keyboard support, visible focus, an accessible dialog and an accessible autocomplete.

## Technologies

- HTML5, CSS3 (Grid, Flexbox, media queries)
- JavaScript and jQuery 3.8 (jQuery AJAX for every API request)
- TMDB REST API (JSON)
- localStorage (Favorites and Watchlist)
- Cloudflare Workers (keeps the TMDB key private)
- GitHub and GitHub Pages

## Files

```
movie-explorer/
├── index.html              the one HTML page (all sections and the details dialog)
├── css/style.css           design, card layout, responsive layout, focus styles, animations
├── js/api.js               API address, the jQuery AJAX requests and error messages
├── js/storage.js           Favorites and Watchlist (localStorage)
├── js/movies.js            cards, Popular / Top-Rated, search, genres, sorting, pages, details, suggestions
├── js/app.js               start-up, SPA navigation, event handlers, Favorites / Watchlist pages
├── assets/images/          "no poster" placeholder image
├── worker/worker.js        Cloudflare Worker that adds the secret TMDB key
├── DEVLOG.md               individual development log
└── README.md
```

## How the TMDB key is kept private

Anything inside front-end code can be read by anyone (including a gitignored config file once it is
deployed). So the key is **not** in this repository or on the website.

1. The website sends its requests to a small **Cloudflare Worker** (`worker/worker.js`).
2. The Worker only allows the 7 TMDB requests this app uses and only from this website.
3. The Worker adds the key (saved in Cloudflare as a secret named `TMDB_TOKEN`) and asks TMDB.
4. The answer goes back to the website.

### Setting up the Worker (free Cloudflare plan)

1. Get a TMDB account and an **API Read Access Token** at https://www.themoviedb.org/settings/api.
2. Log in to https://dash.cloudflare.com and go to **Workers & Pages → Create → Create Worker**.
3. Name it `movie-explorer-api`, click **Deploy**, then **Edit code**.
4. Replace the code with `worker/worker.js` and click **Deploy**.
5. In the Worker go to **Settings → Variables and Secrets → Add**, type **Secret**, name `TMDB_TOKEN`,
   and paste the API Read Access Token. Save.
6. Copy the Worker address (like `https://movie-explorer-api.NAME.workers.dev`) and put it in
   `API_BASE` at the top of `js/api.js`.

## Running it

- Online: open the live website.
- On your computer: the Worker only accepts requests from the live website and `http://localhost:8000`.
  Start a small server in the project folder (for example `python -m http.server 8000`) and open
  http://localhost:8000.

## Deploying to GitHub Pages

Upload the files to the repository, then go to **Settings → Pages**, choose **Deploy from a branch**,
branch **main**, folder **/ (root)** and save. The site appears at `https://mjames13.github.io/movie-explorer/`.

## Known limitations

- TMDB search can't be combined with a genre filter or server sorting, so search and genre browsing are
  separate. On search results the "Sort this page" box sorts only the 20 movies on the current page.
- TMDB only returns the first 500 pages of any list, so the app stops at page 500.
- Favorites and the Watchlist are saved in this browser only (no account), so they don't move to other devices.

## Credits

This product uses the TMDB API but is not endorsed or certified by TMDB. Movie data and images come from
[The Movie Database (TMDB)](https://www.themoviedb.org/).

AI assistance (Claude) was used to help write and test the code, with instructor approval.
