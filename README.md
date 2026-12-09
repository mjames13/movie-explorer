<div align="center">

<a href="https://mjames13.github.io/movie-explorer/"><img src="assets/images/readme-header.svg" width="100%" alt="Movie Explorer - IT 4403 term project by James Chakanyuka, Kennesaw State University. Click to open the live site."></a>

</div>

---

## 👋 About

Hi, I'm **James Chakanyuka**, a student at **Kennesaw State University** 🦉.
**Movie Explorer** is my term project for **IT 4403: Adv Web and Mobile App** (Section W01, Fall 2026, CCSE),
Option 1 (Default TMDB Project).

It is a single-page application (SPA) made with HTML, CSS, JavaScript and jQuery. It uses the
[TMDB (The Movie Database) API](https://developer.themoviedb.org/docs) to search and browse real movies,
show full details with the cast, and save movies to your own Favorites and Watchlist.
The page never reloads.

---

## 🚀 Quick Links

| | Page | Link |
|:-:|---|---|
| 🌐 | Live website | [Open](https://mjames13.github.io/movie-explorer/) |
| 🔍 | Discover Movies | [Open](https://mjames13.github.io/movie-explorer/#discover) |
| ⭐ | Favorites | [Open](https://mjames13.github.io/movie-explorer/#favorites) |
| 📄 | Project report (PDF) | [reports folder](reports/) |
| 📝 | Development log | [DEVLOG.md](DEVLOG.md) |

---

## ✨ Features

| # | Feature | Where |
|:-:|---|---|
| 1 | 🔎 **Two discovery methods**: search by title or keyword, and browse by genre | Discover Movies |
| 2 | 🔀 **Multiple views**: sorting, filtering and pagination (Previous / Next, page indicator) | Discover Movies |
| 3 | 🔥 **Popular content**: Popular and Top-Rated movies | Home |
| 4 | 🎬 **Detailed views**: overview, release date, genres, runtime, rating, language, production and main cast | Details window |
| 5 | ⭐ **User lists**: Favorites and Watchlist, saved with localStorage | Favorites, Watchlist |
| 6 | 💡 **Search suggestions**: autocomplete with small posters and years, keyboard support | Discover Movies |
| 7 | 🎭 **Genre filtering** using the genre list from TMDB | Discover Movies |

Also:
- ⚡ True SPA: navigation, search, filters, sorting, pages, details and saving never reload the page.
- ⏳ Loading messages, friendly error messages and **Try again** buttons.
- 📱 Works on desktop, tablet and phone.
- ♿ Accessibility: landmarks, headings, labels, keyboard support, visible focus, an accessible dialog and autocomplete.
  WAVE result on the live site: **0 errors, 0 contrast errors**.

---

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><img src="screenshots/1-home.png" width="420" alt="Home view with Popular Movies"><br><sub>🏠 Home</sub></td>
    <td align="center"><img src="screenshots/2-autocomplete.png" width="420" alt="Autocomplete suggestions while typing"><br><sub>💡 Search suggestions</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/4-browse.png" width="420" alt="Browsing the Action genre"><br><sub>🎭 Browse by genre</sub></td>
    <td align="center"><img src="screenshots/5-details.png" width="420" alt="Movie details dialog with cast"><br><sub>🎬 Movie details</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/6-favorites.png" width="420" alt="Favorites list"><br><sub>⭐ Favorites</sub></td>
    <td align="center"><img src="screenshots/7-mobile.png" width="180" alt="Home view on a phone"><br><sub>📱 Phone view</sub></td>
  </tr>
</table>

---

## 🛠️ Built With

| Tool | Used for |
|---|---|
| 🧱 HTML5, CSS3 | Page structure, Grid / Flexbox layout, media queries |
| 💲 jQuery 3.8 | Page updates and **jQuery AJAX** for every API request |
| 🎞️ TMDB API | Live movie data, posters and cast |
| 💾 localStorage | Favorites and Watchlist |
| ☁️ Cloudflare Workers | Keeps the TMDB key private |
| 🐙 GitHub Pages | Hosting |

---

## 🔐 How the TMDB key is kept private

Anything inside front-end code can be read by anyone (even a gitignored config file once it is
deployed). So the key is **not** in this repository or on the website.

1. The website sends its requests to a small **Cloudflare Worker** (`worker/worker.js`).
2. The Worker only allows the 7 TMDB requests this app uses, and only from this website.
3. The Worker adds the key (saved in Cloudflare as a secret named `TMDB_TOKEN`) and asks TMDB.
4. The answer goes back to the website.

<details>
<summary><b>☁️ Setting up the Worker (free Cloudflare plan)</b></summary>
<br>

1. Get a TMDB account and an **API Read Access Token** at https://www.themoviedb.org/settings/api.
2. Log in to https://dash.cloudflare.com and go to **Workers & Pages → Create → Create Worker**.
3. Name it `movie-explorer-api`, click **Deploy**, then **Edit code**.
4. Replace the code with `worker/worker.js` and click **Deploy**.
5. In the Worker go to **Settings → Variables and Secrets → Add**, type **Secret**, name `TMDB_TOKEN`,
   and paste the API Read Access Token. Save.
6. Copy the Worker address (like `https://movie-explorer-api.NAME.workers.dev`) and put it in
   `API_BASE` at the top of `js/api.js`.

</details>

---

## 📁 Folder Structure

```
movie-explorer/
├── index.html           🏠 the one HTML page (all views and the details dialog)
├── css/style.css        🎨 design, cards, responsive layout, focus styles
├── js/api.js            🌐 jQuery AJAX requests and error messages
├── js/storage.js        💾 Favorites and Watchlist (localStorage)
├── js/movies.js         🎬 cards, search, genres, sorting, pages, details, suggestions
├── js/app.js            ⚙️ start-up, SPA navigation, event handlers
├── assets/images/       🖼️ "no poster" image and this README header
├── worker/worker.js     ☁️ Cloudflare Worker that adds the secret key
├── screenshots/         📸 screenshots of the live site
├── reports/             📄 project report (PDF)
├── DEVLOG.md            📝 development log
└── README.md
```

---

## ▶️ Run It

- **Online:** open the **[live website](https://mjames13.github.io/movie-explorer/)**.
- **On your computer:** the Worker only accepts requests from the live website and `http://localhost:8000`.
  Start a small server in the project folder (for example `python -m http.server 8000`) and open
  http://localhost:8000.

<details>
<summary><b>🐙 Deploying to GitHub Pages</b></summary>
<br>

Upload the files to the repository, then go to **Settings → Pages**, choose **Deploy from a branch**,
branch **main**, folder **/ (root)** and save. The site appears at `https://mjames13.github.io/movie-explorer/`.

</details>

---

## ⚠️ Known Limitations

- TMDB search can't be combined with a genre filter or server sorting, so search and genre browsing are
  separate. On search results the "Sort this page" box sorts only the 20 movies on the current page.
- TMDB only returns the first 500 pages of any list, so the app stops at page 500.
- Favorites and the Watchlist are saved in this browser only (no account), so they don't move to other devices.

---

<div align="center">

**Made by James Chakanyuka** · Kennesaw State University 🖤💛

<sub>This product uses the TMDB API but is not endorsed or certified by TMDB.<br>
Movie data and images from <a href="https://www.themoviedb.org/">The Movie Database (TMDB)</a></sub>

</div>
