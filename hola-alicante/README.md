# ¡Hola Alicante! 🏖️

A visual + audio Spanish learning game for beginners — built for the move to Alicante, Spain.

**See it. Hear it. Play it.** Every word has a picture, and every word is spoken aloud in Spanish using your browser's built-in Spanish voice (with a 🐢 slow-mode button when it's too fast).

## How to play

Just open `index.html` in any modern browser — no install, no build step, works on your phone.

- **📖 Aprender** — flashcards with pictures and audio. Tap a card to reveal the English, plus memory tips.
- **❓ Quiz** — three question styles, mixed randomly: pick the right picture, listen and choose the meaning, or translate into Spanish.
- **🧩 Parejas** — match Spanish words to their pictures.
- **🎲 Quiz mixto** — questions pulled from every category.

You earn ⭐ XP for correct answers and keep a 🔥 daily streak. Progress is saved in your browser.

## What's inside

Six beginner categories tuned for daily life in Alicante:

| Category | What you'll learn |
|---|---|
| 👋 Saludos | Greetings & politeness |
| 🔢 Números | Numbers 1–10 (and 100) |
| 🥘 Comida y bebida | Ordering food, drinks, and the bill |
| 🏙️ Por la ciudad | Beach, market, pharmacy, TRAM, castle |
| 🆘 Frases útiles | Survival phrases ("¿Cuánto cuesta?", "No entiendo") |
| 📅 Tiempo y días | Time words and (mostly sunny) weather |

Vocabulary lives in [`data.js`](data.js) — adding a word is one line, so grow the app as your Spanish grows.

## Tech

Plain HTML, CSS, and JavaScript. Zero dependencies. Audio via the Web Speech API (`speechSynthesis` with an `es-ES` voice), sound effects via WebAudio, progress in `localStorage`.

## Hosting

Drop it on any static host. For GitHub Pages: repo **Settings → Pages → Deploy from a branch**, pick your default branch, and it'll be live at `https://<user>.github.io/<repo>/`.

¡Buena suerte con la mudanza! 🇪🇸
