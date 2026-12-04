# huspicysoup.github.io

Studio site for huspicysoup — https://huspicysoup.github.io/

Black & white pixel style. Plain static files, no build step (`.nojekyll` makes GitHub Pages serve them as-is).

| File | What it is |
|---|---|
| `index.html` | the page (all sections) |
| `assets/css/site.css` | styles; colour tokens at the top (`--bg`, `--fg`, light theme below) |
| `assets/js/i18n.js` | every piece of text in 10 languages + the language list (flag, name) |
| `assets/js/pixels.js` | all pixel art as text grids: the studio logo, flags, icons, the cat |
| `assets/js/site.js` | language picker, light/dark, the spicy soup, the mini planet demo, the farm cat |
| `assets/fonts/` | Ark Pixel 10px (SIL Open Font License, `ARK-PIXEL-OFL.txt`) |
| `app-ads.txt` | AdMob authorised sellers file. **Keep it at the site root, unchanged.** |

## Text and languages

Elements carry `data-i18n="key"` (text), `data-i18n-html="key"` (text with `<br>`/`<em>`) or
`data-i18n-attr="aria-label:key"`. Add the key to `STR.en` in `i18n.js` and to the other languages;
a missing translation falls back to English. Links can share a language: `?lang=zh`, `?lang=ja` …

Ark Pixel is used at multiples of 10px only (10, 20, 30, 40, 60) so every glyph lands on whole pixels.

## Add a game

Copy one `<article class="game">` block in `index.html`, put its images in `assets/games/<slug>/`
(a wide art image and an icon), and add its text keys to `i18n.js`.

## Easter eggs

Tap the soup five times. Or type ↑ ↑ ↓ ↓ ← → ← → B A.

## Preview locally

    python3 -m http.server 4173

then open http://127.0.0.1:4173/
