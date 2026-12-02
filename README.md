# huspicysoup.github.io

Studio site for huspicysoup — https://huspicysoup.github.io/

Plain static files (no build step). `.nojekyll` makes GitHub Pages serve them as-is.

- `index.html` – the page
- `assets/css/site.css`, `assets/js/site.js` – styles and interactions
- `assets/js/games.js` – the game list shown in the "Games" grid
- `app-ads.txt` – AdMob authorised sellers file. **Keep it at the site root.**

## Add a game

1. Put its images in `assets/games/<slug>/` (icon ~512×512 webp, one wide gameplay image).
2. Add an entry to `assets/js/games.js` (copy the Pop a Planet one).
   Leave a store link empty until that store page is live.

## Preview locally

    python3 -m http.server 4173

then open http://127.0.0.1:4173/ (add `?motion=1` to force animations on a machine with "reduce motion" enabled).
