# Daily News

A personal news app for the phone, in the style of Apple News / Google News.

Sections: **Milano, Italy, Europe, World, Economy, AI, Health, Sport**.
The app is in English. Milano and Italy stories come from Italian newspapers and stay in Italian (marked **IT**).

## How it works

- `scripts/feeds.mjs` lists the news sources (RSS feeds) for each section. Edit it to add or remove sources.
- `scripts/fetch-news.mjs` reads every feed and writes `public/data/news.json`.
- `public/` is the app itself: a web app you add to your phone's Home Screen. It opens full screen and works offline with the last news it loaded.
- `.github/workflows/news.yml` runs every 30 minutes on GitHub: it fetches fresh news and publishes the app on GitHub Pages.

## Install on your phone

- **Android:** open the app's address in **Chrome**, tap the **⋮** menu, then **Install app** (or **Add to Home screen**).
- **iPhone:** open it in **Safari**, tap **Share**, then **Add to Home Screen**.

## Run locally

```
npm install
npm run fetch     # download the news
npm run serve     # open http://localhost:8080
```

## Notes

- GitHub pauses scheduled runs in a repository with no activity for 60 days. If the news stops updating, open the **Actions** tab and re-enable the workflow.
- Push notifications are planned (the Alerts tab).
