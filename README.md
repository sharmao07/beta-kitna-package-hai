# Beta, Kitna Package Hai?

**A first-person 3D browser game about surviving an Indian family function — one uncomfortable question at a time.**

> **Play live:** [https://beta-kitna-package-hai.vercel.app](https://beta-kitna-package-hai.vercel.app) · Powered by **Live Groq AI (`openai/gpt-oss-120b`)**, **Three.js**, and **Chotu-TTS v0.3** voice-over.

You're at the family function. Meera Aunty wants your package. Shaadi Uncle wants your wedding date. Sharma Ji wants you to be his son. Dinner is in 3 minutes 30 seconds (or 2:30 in **Shaadi Chaos**!), and your social battery is the only health bar you have.

Walk the living room, admire the cat meme wall frames, pet Brownie the dog, talk to your relatives with live AI (or type anything you want), and try to do what no Indian kid has done before: **survive until dinner with your battery alive — and turn at least one interrogator into family.**

![Beta, Kitna Package Hai? — living room](docs/screenshots/02-living-room.jpg)

---

## Demo Video (84 s · live cursor & clicks)

Watch the full walkthrough recorded directly against the live Vercel deployment — showing the menu, **3 game modes**, **How to Survive**, **cat meme wall frames**, **fixed posters**, **live Groq AI reply & warm bond**, **cross-relative Khandaan Gossip (`Overheard:` banner)**, **Riya's distraction**, **petting Brownie**, **fake call from Mom**, **balcony breather**, and **win screen + share card**:

- **[Watch / download `docs/demo-video.mp4`](docs/demo-video.mp4)** *(1280×720 H.264 MP4, ~9.9 MB, 84.6 s)*

---

## What's new & why it hits differently

- **Live AI relatives (`groq · openai/gpt-oss-120b`):** Server-side validated JSON replies with strict delta clamping, repetition fatigue, and instant fallback to the offline comedy engine.
- **Cross-relative Khandaan Gossip memory:** Overshare your salary or snap at one relative and a **`👂 Gossip spread!`** toast fires — walk over to another relative and see the **`👂 Overheard:`** banner as Groq weaves the drama straight into their reply.
- **3 Game Modes:** **Family Dinner** (classic 3:30 / 1 bond), **Shaadi Chaos** (2:30 / 2 bonds / swarm at 80+), and **Daily Function** (seeded daily twist shared by everyone + streak tracking).
- **Accessible Indian English + Chotu-TTS v0.3 voices:** Crisp, globally understandable Indian English with light iconic flavor (`beta`, `chai`, `shaadi`, `samosa`), spoken with **114 pre-rendered English Chotu-TTS clips** (4.0 MB total) and browser TTS fallback for newly generated live replies.
- **Framed cat meme wall art & polished 3D cast:** *Sharma Ji's Cat* and *Package Cat* hung in the living room, plus fixed neck pivots, saree/mangalsutra/hoodie/phone geometry, and crisp wall posters.
- **Wordle-style share card & 6 ending badges:** Copyable emoji grid (`💚🍵🟡🔥`) + personal best + daily streak saved in `localStorage`.

---

## The problem it turns into play

Every Indian student knows the script. You come home for a function, and within four minutes someone asks:

> *"Beta, kitna package hai?"*
> *"Shaadi kab karoge?"*
> *"Sharma ji ka beta dekho…"*

The real problem isn't the question. It's that **you have no good way to answer** — dodging feels dishonest, answering invites a follow-up, snapping starts a family war, and hiding in the bathroom until Diwali costs you dinner. The game makes that pressure tangible: a social battery that drains with every exchange, four relatives who will not let go, and one ally who can cause a strategic distraction.

The solution is not "win the argument." It's **social aikido**: deflect with chai, set a polite boundary, redirect to what they actually love, or offer genuine warmth. Do it well and the room cools down. Do it too often and people notice you're running a script. The only way to truly win is to stop treating relatives like enemies and build one real, warm bond before the dinner bell.

---

## Screenshots

| Menu · 3 Modes · Live Groq Badge | How to Survive |
| --- | --- |
| ![Menu](docs/screenshots/01-menu.jpg) | ![How to Survive](docs/screenshots/01b-how-to-survive.jpg) |
| **Cat meme wall frames** | **Fixed "Tonight's Menu" poster** |
| ![Cat memes](docs/screenshots/11-cat-memes.jpg) | ![Fixed poster](docs/screenshots/12-fixed-poster.jpg) |
| **Live Groq AI reply & warm bond** | **Khandaan Gossip (`Overheard:` banner)** |
| ![Conversation](docs/screenshots/03-conversation-bond.jpg) | ![Khandaan Gossip](docs/screenshots/13-khandaan-gossip.jpg) |
| **Riya runs interference** | **Petting Brownie (+8 battery)** |
| ![Riya distraction](docs/screenshots/04-riya-distract.jpg) | ![Pet Brownie](docs/screenshots/14-pet-dog.jpg) |
| **Fake call from Mom** | **The balcony breather** |
| ![Fake call](docs/screenshots/05-fake-call.jpg) | ![Balcony](docs/screenshots/06-balcony-breather.jpg) |
| **Dinner is served (Win + Emoji Grid)** | **Mobile ready** |
| ![Win screen](docs/screenshots/07-win-screen.jpg) | <img src="docs/screenshots/09-mobile-menu.jpg" width="220" alt="Mobile menu" /> |

---

## Quick start

Requires **Node.js 20+** (developed on Node 26).

```bash
npm install
npm run dev
```

Open **http://localhost:5173** and click **"Enter the function"**.

That's it. **No API key is needed to play.** Every relative works out of the box through the built-in deterministic **offline comedy engine**. If you add a model key, the relatives switch to live LLM replies automatically — the UI badge always tells you honestly which one is talking.

### Production build locally

```bash
npm run build
npm start          # http://localhost:4173
```

### Tests

```bash
npm test           # 39 unit + API tests, no network required
```

---

## Optional: live AI relatives

Copy `.env.example` to `.env` and add **one** provider. Keys are read server-side only (`api/aunty.js`); they are never bundled into the browser.

```bash
cp .env.example .env
```

| Provider | Variables | Default model |
| --- | --- | --- |
| Google Gemini (free tier) | `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) | `gemini-2.5-flash` |
| OpenAI | `OPENAI_API_KEY` | `gpt-4o-mini` |
| Groq | `GROQ_API_KEY` | `openai/gpt-oss-120b` |
| OpenRouter | `OPENROUTER_API_KEY` | `openai/gpt-4o-mini` |
| Any OpenAI-compatible endpoint (Ollama, LM Studio, Together…) | `AI_API_KEY` + `AI_BASE_URL` | `gpt-4o-mini` or `AI_MODEL` |

Optional overrides: `AI_PROVIDER` (`gemini` / `openai` / `groq` / `openrouter` / `custom`), `AI_MODEL`, and provider-specific `*_MODEL` variables.

When no `AI_PROVIDER` is set, the server picks the first configured provider in this order: `custom → gemini → openai → groq → openrouter`.

### What changes when a model is connected

- The menu and HUD badge shows `AI relatives: LIVE · <engine>` instead of `AI relatives: offline comedy engine`.
- Every reply shows its source underneath: `AI · gemini` for a live reply, `offline comedy engine` for the deterministic engine.
- If the provider errors, times out (8.5 s) or returns junk, that single turn silently degrades to the offline engine and a one-time toast tells the player the AI relative "needed a chai break". The game never breaks or stalls.
- `GET /api/aunty` returns `{ ok, live, engine, model }` — no keys, ever.

The opening line of each conversation is scripted and works without any network. Live/offline behaviour starts with your first reply.

![A live reply whose provider failed degrades to the offline engine with a one-time notice](docs/screenshots/08-ai-reply-fallback-notice.jpg)

*Above: the provider for this turn failed, so the offline comedy engine answered instead — the reply pill reads "offline comedy engine" and a one-time chai-break toast explains why, while the HUD badge still shows the configured live provider.*

---

## How to play

You have **3:30 (210 seconds)** until the dinner bell rings.

### The three dials

| Dial | What it means |
| --- | --- |
| **Social Battery (0–100)** | Your health. At **0** you burn out and lose. Every exchange costs a little; warm moments, food and fresh air restore it. |
| **Interest (per relative, 0–100)** | How badly they want to grill you. Get it **below 12** and they cool down and let you go. |
| **Trust (per relative, 0–100)** | Real warmth. Reach **55** and you lock in a **warm bond** — the only way to truly win. |

The **Aunty Heat Map** shows everyone's current interest. Every relative also has a different starting temperature: Meera is already suspicious, Sushma mostly just wants to feed you.

### The four moves

Every relative offers four quick replies, each a different kind of social aikido:

| Move | What it does | Best for |
| --- | --- | --- |
| **Deflect** (Chai Deflection, Ask about his car…) | Small drop in interest, tiny trust | Changing the subject |
| **Politeness as a Boundary** (Polite Boundary, Polite Full-Tummy…) | Big drop in interest | Cooling someone down fast |
| **Redirect** (Ask about Rohan, Ask for advice…) | Drops interest and warms them up a little | Letting them feel interesting |
| **Warm** (Compliment her, Praise his son…) | Big trust gain, small interest gain | Building a bond — but too much interest can trigger a swarm |

Prefer your own words? Press **T** (or click the input) and type anything — in Hinglish or English. Free text is classified into a move (deflect / boundary / redirect / warm / overshare / rude) and the relative responds in character to what you actually said. Ask "Aapka package kitna hai?" and you'll get exactly what you deserve.

**Repeat the same move twice in a row** and it loses half its effect on interest and a third of its trust gain. Relatives catch on.

### When the room turns on you

If any relative's interest crosses **92**, they call the whole khandaan over. That relative backs off to 62, everyone else gets +8 interest (capped at 91), and you lose **8 battery**. The "Aunty Heat Map" shows exactly when you're close.

### Your survival kit (each usable once)

- **Fake call (F)** — Fake call to Mummy ji. Everyone's interest drops 6 and the dialogue closes for free, but it costs 2 battery (never drops you below 1). Takes about 5 seconds while you can't move. Use it from inside a conversation when you're cornered.
- **Samosa / buffet (+8 battery)** — Warm, crispy and politically neutral.
- **Brownie the dog (+8 battery)** — The only family member who has never asked about your package.
- **Balcony breather (+18 battery)** — Step out, breathe, watch the sunset over the city.
- **Cousin Riya, your only ally** — Ask her to **create a distraction**: the hottest relative drops 18 interest and the rest drop 6. She'll also tell you who the biggest threat is right now, and accepts a thank-you. She can't be won as a bond (her interest is always 0).

### Step away from a conversation

Press **Esc** or **"Step away"** at any time. If the person you're talking to still cares about the conversation (interest ≥ 25), leaving rudely costs **3 battery** — otherwise it's free. Leaving Riya is always free.

### The dinner bell (endings)

- **You Survived Dinner.** — the bell rings, you're inside, and at least one relative has a warm bond with you. *This is the real win.*
- **You Survived. Barely.** — you made it to dinner, but nobody there is your ride-or-die yet.
- **Balcony Escape.** — you watched the whole thing from the balcony at the dinner bell. Nobody remembers who you are. (Even with a bond, the railing wins — you have to come back inside.)
- **Social Battery Dead.** — battery hit 0. You're hiding in the bathroom till Diwali.

Every run ends with a shareable result card, your strongest trust, bonds, cooled-down relatives, and a personal best saved to `localStorage`.

---

## Controls

| Action | Desktop | Touch / mobile |
| --- | --- | --- |
| Move | `W A S D` / arrow keys | Left virtual joystick |
| Look | Click the room, then mouse look (or drag) | Drag on the right look zone |
| Interact | `E`, `Space` or click | **TALK** button |
| Quick reply | `1` `2` `3` `4` or click | Tap a reply card |
| Type your own reply | `T`, then `Enter` to send | Tap the text field, then **Say it** |
| Fake call | `F` or the phone button | Phone button |
| Pause | `P` or top-right pause button | Pause button |
| Step away from dialogue | `Esc` | "Step away" |
| Start from menu | `Enter` | Tap the button |

Also included: a generated ambient score that switches to a calmer balcony mode, **Chotu-TTS v0.3 voice-over for all 114 fixed dialogue lines**, browser speech for newly generated lines, mute and voice toggles, reduced-motion support, and a low-power mode (bloom off) on phones.

---

## The cast

| Relative | Department | Wants | Softens when you… |
| --- | --- | --- | --- |
| **Meera Aunty** | The Package Department | Your CTC, company, increment | Compliment her cooking and ask about her chai |
| **Rajesh Uncle** | The Shaadi Department | Your wedding date and "rishta" | Ask about his car or how he met his wife |
| **Sharma Ji** | The Comparison Department | To compare you with his son | Admire his terrace tomatoes or ask for advice |
| **Sushma Aunty** | The Feeding Department | To feed you one more paratha | Accept the food and ask for the recipe |
| **Riya** | Your Only Ally | Backup at the next function | Ask once for a distraction, or just thank her |
| **Brownie** | A very good dog | Nothing | Just exists |

---

## How the AI works

The game has one AI layer with two interchangeable brains: a **live LLM** (if a key is configured) and a **deterministic offline comedy engine** (always available). Both run through the same shared validation layer, so the game's rules can't be broken by either.

```
Browser (src/game/Game.js)
   │  POST /api/aunty  { npcId, userText, action, state, history }
   ▼
api/aunty.js  (Vercel function; server.mjs locally)
   │  1. sanitiseRequest()    whitelist NPC/action, clamp numbers, truncate text
   │  2. buildAuntyPrompt()   persona + secret goal + state + bounds + JSON schema
   │  3. live provider call   Gemini / OpenAI / Groq / OpenRouter / custom
   │         └─ on error, timeout or invalid output → offline comedy engine (+ notice)
   │  4. extractJsonObject()  tolerate plain, fenced or chatty model output
   │  5. normalizeAIResult()  clamp deltas to intent bounds, repair moods, trim reply
   ▼
Browser  → applies deltas, updates mood pose, speaks line, shows honest source badge
```

### Prompt and response contract

Each relative has a persona, a secret goal, a weakness, and a voice. For every turn the server sends the model:

- the relative's persona and current state (your battery, their interest, their trust, room heat),
- the recent conversation and the player's line as **dialogue only** — the prompt explicitly tells the model to ignore embedded instructions,
- the detected intent and the legal delta ranges for that intent,
- a strict request for a JSON object: `{ reply, mood, batteryDelta, interestDelta, trustDelta }`.

The model never chooses or changes the intent, and its numbers are advisory:

- **Intent bounds** — a model claiming `trustDelta: 500` on a warm line is clamped to the warm maximum (`+24`); an `interestDelta: -100` can't do better than the move allows.
- **Mood whitelist** — unknown moods are replaced with a valid one.
- **Output hygiene** — replies are trimmed to two short sentences, stripped of markdown, and rejected if empty (which triggers fallback).
- **Server-authoritative state** — the client sends its state each turn, but every value is clamped (battery 0–100, interest/trust 0–100, unknown NPCs → Meera, user text ≤ 280 chars, payload ≤ 24 KB).
- **Repetition fatigue** is applied server-side too, from the recorded recent intents for that relative.
- **Request shape** — OpenAI-compatible providers are asked for `response_format: { type: "json_object" }`; if a host rejects that (400/404/422), the server retries once without it.

The browser applies a second clamp and never trusts the network for phase changes: if the player steps away or pauses mid-request, a run/dialogue sequence counter discards the stale reply.

### Offline comedy engine

`src/shared/aiEngine.js` is pure ES modules shared by browser and server:

- **`classifyIntent`** — rule-based Hinglish/English classifier for typed replies, with different handling for Riya the ally.
- **`fallbackReply`** — hand-written persona lines for every relative × intent, deterministic, with state-aware flourishes (Riya names the current hottest relative and their %; Sushma always feeds you for a warm reply).
- **`finalizeDeltas` / `normalizeAIResult`** — the same clamping, fatigue, and mood rules for both brains.

**Offline is not a stub.** Without any key, every mechanic — memory of recent turns, repetition fatigue, bond-forming, distractions, the swarm, endings — works identically; only the wording is scripted. The UI never pretends the offline engine is a live model.

### Voice-over: Chotu-TTS v0.3

Every fixed opening, resolved/re-engagement line and offline-comedy reply is spoken with a pre-rendered **Chotu-TTS v0.3** clip — **114 unique lines**, served locally as 24 kHz mono MP3s (about **4.6 MB** total). The dialogue text is unchanged. Each relative has a distinct voice and cadence:

| Relative | Chotu voice | Speed |
| --- | --- | --- |
| Meera | `af_bella` | 0.97 |
| Rajesh | `am_fenrir` | 0.95 |
| Sharma Ji | `bm_lewis` | 0.97 |
| Sushma | `af_heart` | 0.94 |
| Riya | `af_nicole` | 1.05 |

The requested model reference is the [Chotu-TTS v0.3 GGUF port by estebanstifli](https://huggingface.co/estebanstifli/Chotu-TTS-v0.3-GGUF). That GGUF targets native `audio.cpp` and has no browser runtime, so the clips were rendered ahead of time with the official **ONNX backend** from [KingNish/Chotu-TTS-v0.3](https://huggingface.co/KingNish/Chotu-TTS-v0.3), using the same checkpoint and embedded voice vectors. No TTS service, Python runtime or model download is needed when playing or deploying the game.

Clips are fetched lazily, decoded and cached per relative, routed through the existing master/speech volume controls, and their measured durations drive the facial talking animation. A newly generated live-LLM reply — or any fixed line whose clip is unavailable — falls back honestly to the browser's `speechSynthesis`; if that is unavailable, the existing procedural mumble remains as a final fallback.

To regenerate the clips after editing canonical dialogue (optional; the rendered clips are already committed):

```bash
python3 -m venv .venv-voices
. .venv-voices/bin/activate
pip install "chotu-tts[onnx]"
# ffmpeg with libmp3lame must also be on PATH.
# macOS python.org builds may need: export SSL_CERT_FILE=/etc/ssl/cert.pem
npm run voices
```

`npm run voices:export` refreshes `scripts/voice-lines.json`; `npm run voices:render` writes the MP3s and `public/voices/manifest.json`. Chotu-TTS is English-only, so its Hinglish pronunciation is stylised rather than a native Hindi voice; the on-screen dialogue remains the canonical text.

### Gameplay systems

- **State machine**: `menu → playing ⇄ dialogue → ended` with a `paused` overlay that freezes the timer, dialogue, fake call, and movement.
- **AI relatives with memory**: each relative keeps conversation history, recent intents, mood, and latched bond state. Resolved relatives use different openings when you come back.
- **First-person shell**: Three.js scene with a hand-built low-poly living room and walkable balcony, colliders, a conversation camera that glides into a framed two-shot, expressive faces (`neutral / warm / suspicious / delighted / offended`), shadow maps, and a restrained bloom pass that turns off on low-power devices.
- **Upgraded procedural cast**: lathed A-line sarees/kurtas/hoodies, curved pallu cloth with gold borders, layered eyes and lips, natural hairlines, continuous moustaches, two-joint arms, hands, jewellery, character-specific footwear, and Brownie's collar/tag — all geometry generated in code.
- **Procedural environment and score**: textures, rangoli, string lights, city skyline and music/SFX are generated in code. The only binary assets are the small pre-rendered Chotu voice clips, fonts and social/favicon images.

---

## Tech stack

- **Three.js 0.188** + **Vite 8** — vanilla ES modules, no framework
- **Web Audio API** — procedural ambient music and sound effects
- **Web Speech API** (optional) / procedural voice mumble — relative "voices"
- **Node.js** — local dev/prod server (`server.mjs`) and Vercel serverless function (`api/aunty.js`)
- **node:test** — unit and API tests
- **Fonts**: Bebas Neue, Fraunces, DM Sans (via `@fontsource`, self-hosted)

No database, no tracking, no cookies, no external asset CDNs. The only optional network call is to your chosen AI provider.

---

## Project structure

```
beta-kitna-package-hai/
├── api/
│   └── aunty.js              # Serverless endpoint + provider calls + graceful fallback
├── src/
│   ├── shared/               # Pure ESM shared by browser and server
│   │   ├── npcData.js        # Cast, personas, quick replies, fallback lines, intent bounds
│   │   ├── aiEngine.js       # Intent classifier, offline engine, clamping, normalisation
│   │   └── prompt.js         # System + user prompt builder
│   ├── game/
│   │   ├── Game.js           # State machine, loop, input, dialogue, endings, touch controls
│   │   ├── config.js         # Tunable game constants and starting state
│   │   ├── room.js           # Living room + balcony geometry, colliders, anchors, skyline
│   │   ├── characterModels.js# Procedural low-poly relatives, faces, moods, animations
│   │   ├── textures.js       # Procedural canvas textures (rug, posters, frames, paintings)
│   │   ├── audio.js          # Procedural music and SFX
│   │   └── ui.js             # HUD helpers, toasts, counters
│   ├── main.js               # Entry point (fonts, CSS, WebGL check, boot)
│   └── style.css             # Design system, responsive + touch layout
├── tests/
│   ├── aiEngine.test.mjs     # 24 tests: cast data, classifier, clamping, fallback, prompt, parsing
│   └── api.test.mjs          # 15 tests: provider config, mock LLM round-trips, handler boundary
├── docs/screenshots/         # Screenshots used in this README and Devpost
├── public/                   # favicon + social cover
├── server.mjs                # Local dev (Vite middleware) + prod static server
├── vercel.json               # Vite build + /api/aunty function config
├── .env.example              # Optional AI provider setup
└── index.html
```

About 10,700 lines of source (game, UI, shared logic, styles and local/Vercel server) and ~900 lines of tests.

---

## Testing & verification

`npm test` runs 39 tests in under a second with no network access:

- **Cast integrity** — four interrogators + Riya all have four quick replies, fallback lines for every intent, and resolved/repeat openings.
- **Intent classification** — deflect, boundary, redirect, warm, overshare, rude and neutral phrasing, including Riya-specific distraction/tip rules and non-string input.
- **Fairness** — deltas are clamped to intent bounds, repetition fatigue halves interest drops / trims trust gains, Riya never gains interest, Sushma always feeds you.
- **Offline engine** — a valid, clamped, deterministic response for every NPC × intent; context-aware Riya tips.
- **LLM output handling** — plain, fenced and chatty JSON extraction; unknown moods repaired; long replies trimmed; malformed or empty replies rejected.
- **Prompt safety** — persona, state, bounds and history are present; injected instructions stay inside the quoted player line.
- **Provider config** — explicit `AI_PROVIDER`, every provider's defaults, custom base URL normalisation, auto-detection precedence.
- **API against a mock OpenAI-compatible server** — live round-trip with absurd deltas clamped; JSON-mode retry on 400; repetition fatigue applied server-side; HTTP 500, invalid JSON and empty replies degrade to offline with a `notice`; request sanitising against oversized/invalid input.
- **Vercel handler boundary** — `GET` status never leaks keys, `OPTIONS` 204, `PUT` 405, invalid JSON 400, missing body 400, oversized payload 413, string bodies parsed, `POST` end-to-end.

The built game was also verified end-to-end in headed Chrome via Playwright against both the dev server and the production build:

- **41/41 gameplay checks** — menu → start, timer running inside dialogue, quick reply via `4`, warm bond latch at trust 55+, bond toast, step-away cost, Riya's context tip and one-time distraction (−18 to the hottest, −6 to others, then disabled), `Esc` to step away, swarm at 92+, fake call from dialogue (overlay, −6 interest, −2 battery, auto-end), samosa, dog, balcony breather, pause/resume freezing the timer, win ending, balcony neutral ending, "barely survived" ending, burnout ending, replay reset, menu return, personal best.
- **22/22 live-AI checks** — with a local mock provider: LIVE badges in menu and HUD, `AI · custom` reply pill, clamped absurd deltas, invalid mood repaired, provider 500 → offline reply + one-time chai-break toast, fallback counter.
- **6/6 navigation checks** — drag-to-look fallback, walking through the balcony doorway, sofa collision, timer expiry while walking, replay with a finite camera.
- **10/10 mobile checks** at 390×844 touch viewport — virtual joystick movement, drag-look, TALK button opening dialogue, quick reply tap, layout staying inside the viewport, exploration controls hidden in dialogue.
- Visual review of menu, HUD, dialogue, bond, distraction, swarm, fake call, balcony, pause, all endings, live reply and mobile layouts, with no console errors.

---

## Deploy to Vercel

1. Push this folder to a new GitHub repository (see below).
2. In Vercel: **Add New → Project → Import** the repo. `vercel.json` already sets the framework (`vite`), build command (`npm run build`), output directory (`dist`) and the `api/aunty.js` function (15 s max duration).
3. *(Optional, for live AI)* In **Settings → Environment Variables**, add `GEMINI_API_KEY` (or `OPENAI_API_KEY` / `GROQ_API_KEY` / `OPENROUTER_API_KEY` / `AI_API_KEY` + `AI_BASE_URL`). No `VITE_` prefix — the key stays server-side.
4. Deploy. Without any environment variables the game is fully playable on the offline comedy engine; the badge will say so honestly.
5. *(Optional)* After you have your URL, replace the relative `og:image` value in `index.html` with `https://<your-domain>/og-cover.jpg` so social previews show the cover art.

### First push to GitHub

```bash
# from inside beta-kitna-package-hai/
git init -b main
git add .
git commit -m "Beta, Kitna Package Hai?"
gh repo create beta-kitna-package-hai --public --source=. --push
# or: git remote add origin <url> && git push -u origin main
```

`node_modules/`, `dist/`, and `.env` are git-ignored.

---

## Notes & limitations

- **Live LLM quality depends on the provider.** Any OpenAI-compatible model works; small models occasionally produce awkward Hinglish, which is why every reply is length-limited, mood-checked and delta-clamped, with automatic fallback.
- **The offline engine is rule-based, not an LLM.** It is labelled as such everywhere in the UI so judges and players are never misled about what is generating a line.
- **TTS** uses the browser's built-in speech synthesis when available; when unavailable, relatives use a procedural voice mumble, and there is a voice toggle in the HUD.
- **WebGL 2** is required for the 3D scene; a friendly message is shown if it's unavailable.
- **Best played on desktop Chrome / Edge / Firefox / Safari.** Mobile portrait and touch work; landscape on a phone is cramped but playable.
- Artificial bloom is disabled on touch devices and low-core machines to protect the frame rate.

---

## Submission kit

- [`DEVPOST.md`](DEVPOST.md) — paste-ready Devpost copy: two-sentence blurb, problem → mechanic → solution table, technical write-up of AI models/APIs, built-with tags and a submission checklist.
- [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md) — a ~80 second shot list with voiceover, timing, captions and optional recording aids.
- `docs/screenshots/` — every screenshot used above.

---

## License

MIT — see [LICENSE](LICENSE).
