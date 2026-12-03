# Slither Spell — Snake Battle Typing Game for Kids

![Slither Spell gameplay](screenshot-claim.png)

Silly, smiling snakes slither along three paths toward **Pip the typing robot**.
Each snake carries a letter or a word in big, easy-to-read letters. Type it and Pip zaps
a magic star, the letters turn green, and the snake goes **poof** into confetti.

Made for young children who have almost never typed before: it starts with just **F** and **J**
and grows, one small step at a time, to full words and short phrases.

Built for poidh bounty #1573: https://poidh.xyz/base/bounty/1573

## How to play

1. Open `index.html` in any modern browser (double-click works, no install, no internet needed).
2. Put your pointer fingers on **F** and **J** (feel the little bumps).
3. When a snake slides in, type the letters in its bubble. The **glowing key** on the on-screen
   keyboard and the **lit-up finger** on the hand pictures show exactly what to press next.
4. Finish the word to poof the snake. Clear the level to earn up to 3 stars.
5. Beat the three-headed **boss snake** at the end of each world to win a sticker.

Keys: type letters/space to play · `Esc` pauses · `Enter` presses the big button on menus.
On tablets/phones, tap the on-screen keyboard.

## Features

- **16 levels in 4 hand-drawn worlds** – Sunny Garden, Jungle Jumble, Desert Dunes, Starry Space.
  Everything is drawn with code on a canvas; no image files are loaded.
- **Gentle progression for beginners**
  - World 1: `f j` → `f j d k` → whole home row → boss
  - World 2: top-row reach (`e r u i`) → every letter → 2–3 letter words → boss
  - World 3: 3-letter → 4-letter → 4–5 letter words → boss
  - World 4: 5–6 letter words → short phrases with spaces → longer phrases → final boss
- **Boss battles** – a big three-headed snake whose heads each carry one part of a long word
  (ASK·DAD·SALAD, CROC·O·DILE, RAT·TLE·SNAKE, ASTRO·NAUT·ZOOM ZOOM). Poof the heads one by one.
- **Finger coaching** – on-screen keyboard coloured by finger (touch-typing colours), the next key
  glows, the right finger lights up on the hand pictures, and a line says e.g.
  “Press **k** with your **RIGHT middle finger**”. F and J show their bumps.
- **Never punishing**
  - Wrong key = soft “bonk”, a little wobble on the snake and the key; typed letters are kept.
  - A snake that reaches Pip costs a heart and bounces back to try again. Hearts refill over time.
  - Run out of hearts? “Rest time!” – hearts refill and play continues. **No game over.**
  - Every finished level earns at least 1 star.
- **Adaptive pace** – snakes slow down automatically after mistakes or bumps, and speed up a
  little when the child is typing cleanly.
- **Power-ups** – 4 clean snakes in a row summon a **golden snake**. Poof it to get
  **Freeze** (all snakes stop), **Slow-mo** or a **Shield** that bounces the next snake away.
- **Fun feedback** – magic-star bolts, poof clouds, confetti, praise words, streak counter,
  rising musical notes as a word fills in. All sounds are generated live with WebAudio.
- **Read aloud** – optional: the device voice says each new letter or word (Web Speech API, offline on most devices).
- **Stars, stickers and progress** saved in the browser (`localStorage`) – level map, sticker book.
- **Grown-ups corner** – snake speed (slow/normal/fast), practice mode (no hearts, snakes wait),
  lower-case or CAPITAL letters, word theme (mixed / animals / colours / food), sound on/off,
  read-aloud on/off, finger hints on/off, reset progress.
- **Pause** button and `Esc`; auto-pauses when the tab is hidden.
- **Child-safe content** – hand-curated word lists (animals, colours, food, everyday words, short
  friendly phrases). No accounts, no ads, no tracking, no network requests.

## Tech

- Plain HTML + CSS + JavaScript, no framework, no build step, no CDN, system fonts only.
- `js/words.js` word lists and level design · `js/render.js` all canvas drawing ·
  `js/keyboard.js` on-screen keyboard & finger hints · `js/audio.js` WebAudio sounds + read-aloud ·
  `js/game.js` game engine · `js/ui.js` menus, settings, saved progress.
- `og.html` is the template used to render `og-image.png` (1200×630) with the game's own drawing code.

## Deploying

It is a static site – upload the folder to any static host (GitHub Pages, Netlify, Vercel, …).

**Important:** social sites need absolute URLs for previews. After deploying, edit `index.html`
and change `og:image` / `twitter:image` from `og-image.png` to the full URL
(e.g. `https://example.com/slither-spell/og-image.png`) and fill in `og:url`.

## Tests

`tests/` contains Playwright scripts used during development (`npm i playwright` then e.g.
`node tests/test-snake.js index.html 0-15`). They play through all 16 levels automatically,
including deliberate wrong keys, and check hearts / rest time, power-ups, practice mode, pause,
tapping the on-screen keyboard and saved settings, reporting any page errors.

## License

MIT – see [LICENSE](LICENSE). Copyright (c) 2026 Muse.
