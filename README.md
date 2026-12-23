# What is my Opsec Level?

A hacker-themed quiz website. It asks 21 questions about the apps, sites, programs and operating systems you use, plus a few key habits. It works out how private your online identity is as an **OPSEC level from 0 to 100** with a rank, from GLASS HOUSE to GHOST. Then it draws a picture of your result that you can save and share.

Everything runs in your browser. Your answers are never sent anywhere.

## Features

- 21 single-choice questions in 8 categories: SYSTEM, BROWSING, COMMS, ACCESS, NETWORK, DATA, APPS and IDENTITY.
- A level from 0 to 100, a rank title, a bar for each category, and the 5 "upgrade paths" (open-source alternatives) that would raise your level the most.
- A 1080×1350 PNG share card with your level, rank, category bars, an optional hacker alias and the date. Your actual answers are never on it.
- **Save PNG** everywhere, **Copy image** where the browser supports it, and **Share** where the device supports sharing files (most phones).
- Hacker theme: matrix rain, CRT scanlines, glitch text, typing terminal and a fake "analyzing" scan.
- Keyboard shortcuts: `1`–`7` answer, `←` or `Backspace` goes back.
- An **FX: ON/OFF** switch. Animations start off automatically if your system asks for reduced motion.
- Works on phones, tablets and desktops.

## Privacy

- **No servers, no tracking.** No analytics, no cookies, no localStorage, and no third-party files (no CDNs, no Google Fonts). The font is bundled in `fonts/`.
- **Answers live only in memory.** Refresh the page and they're gone.
- **The browser enforces it.** `index.html` sets a Content-Security-Policy with `connect-src 'none'`, so code running on the page *cannot* make fetch, XHR, WebSocket or beacon requests. Images can only be `data:`/`blob:` or the site's own files, and forms can't be submitted anywhere.
- Once the page has loaded, you can turn off your internet and everything, including saving the picture, still works.

## Run it

**Easiest:** double-click `index.html`. It works straight from your disk (no build step, no install).

**Or serve it locally:**

```sh
cd WhatIsMyOpsecLevel
python3 -m http.server 8000 --bind 127.0.0.1
# open http://127.0.0.1:8000
```

## Put it online

It's a plain static site, so any static host works (GitHub Pages, Netlify, Cloudflare Pages, your school's web space…). Upload the whole folder with `index.html` at the top.

For GitHub Pages: push the folder to a repository, then go to **Settings → Pages**, choose **Deploy from a branch**, pick your branch and the `/ (root)` folder, and save.

Optional: put the site's address in `OPSEC.SITE_URL` at the top of `js/questions.js` and it will be printed at the bottom of every share card.

## How the level is calculated

- Each answer is worth 0–10 points, and the best answer to every question is worth 10.
- Each question has a weight. Computer OS, phone OS, browser, messaging, passwords and 2FA count ×3. DNS, documents, maps and app permissions count ×1. Everything else counts ×2.
- `level = round(100 × Σ(weight × points) / Σ(weight × 10))`
- Category bars use the same formula with only that category's questions.
- Upgrade paths are the questions with the biggest `weight × (10 − points)`, with the exact level you'd get by changing only that answer.

| Level | Rank |
|---|---|
| 0–14 | GLASS HOUSE |
| 15–29 | OPEN BOOK |
| 30–44 | SCRIPT KIDDIE |
| 45–59 | OPERATIVE |
| 60–74 | SHADOW |
| 75–89 | PHANTOM |
| 90–100 | GHOST |

## Change the questions

All questions, ranks and categories are plain data in `js/questions.js`. Each question looks like this:

```js
{
  id: 'browser',            // unique
  category: 'browsing',     // one of OPSEC.CATEGORIES
  weight: 3,                // 1–3
  prompt: 'Which web browser do you use the most?',
  why: 'One line on why this matters.',
  options: [
    { label: 'Google Chrome', points: 1 },
    { label: 'Tor Browser', note: 'optional small text', points: 10 }
  ],
  tip: 'The open-source upgrade, shown when the answer is not the best one.'
}
```

Rules: points are whole numbers from 0 to 10, and every question needs **exactly one** option worth 10, so a perfect score is 100. After editing, open `tests/test.html` to check that everything still passes.

## Tests

Open `tests/test.html` in a browser. It checks the question data (unique ids, valid points, ranks covering 0–100 with no gaps) and the scoring (perfect = 100, worst = 6, random answers checked against an independent calculation, improving an answer never lowers your level, tip ordering, bad input rejected).

## Files

```
index.html          the page and its Content-Security-Policy
css/style.css       theme, animations, layout
js/questions.js     questions, categories, ranks (data only)
js/scoring.js       level, category and tip calculation (no DOM)
js/effects.js       matrix rain, typing, count-up, FX switch
js/card.js          draws the share picture with <canvas>
js/app.js           screens, quiz flow, save / copy / share
fonts/              Noto Sans Mono + its licence (SIL OFL 1.1)
tests/              unit tests (open test.html)
```

## Credits and disclaimer

- Font: [Noto Sans Mono](https://github.com/notofonts/latin-greek-cyrillic), © The Noto Project Authors, SIL Open Font License 1.1 (see `fonts/OFL.txt`).
- Product names belong to their owners. This site isn't affiliated with any of them.
- This quiz is for fun and learning. It gives general privacy guidance, not a security guarantee, and no score makes anyone untraceable.
