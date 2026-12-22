# Devpost submission copy — Beta, Kitna Package Hai?

Everything below is ready to paste into the Devpost form (replace the bracketed links after deploying).

---

## Two-sentence description (for the Devpost blurb)

> **Beta, Kitna Package Hai?** is a first-person 3D browser game where you walk through an Indian family function and try to survive until dinner with your social battery intact while four AI relatives grill you about your package, your shaadi, and Sharma ji's beta. Instead of fighting back, you win by deflecting with chai, setting a polite boundary, redirecting to what they love, or offering real warmth — and by turning at least one interrogator into a genuine warm bond before the dinner bell rings.

*(Two sentences. Fits Devpost's short-description limit; also usable as the tagline.)*

**Tagline:** *Aunty ka sawaal. Aapki social battery. Dinner tak zinda rehna.*

---

## Inspiration — the real problem

"Beta, kitna package hai?"

It's the most-asked question in every Indian student's life, and almost nobody has a good answer. Say the number and the comparison starts. Refuse and you're "attitude wala." Snap and you've ruined the function for your parents. Hide on the balcony and the parathas are gone before you come back.

The problem is not the question itself — it's that **we are never taught how to handle it.** We improvise under pressure, run out of energy, and either overshare, lie badly, or avoid family gatherings altogether. And the same aunties and uncles who ask are usually lonely, proud, or just waiting for someone to ask them something back.

I wanted to make that invisible pressure **visible and playable**: a social battery instead of a health bar, relatives instead of enemies, and a win condition that isn't "defeat the boss" but "actually connect with one of them before dinner."

---

## What it does

**Beta, Kitna Package Hai?** is a complete, polished, browser-playable first-person 3D game. It runs on desktop with WASD + mouse, and on phones with a virtual joystick and drag-look.

- **Walkable low-poly family home** — a warm living room and a balcony with a sunset city skyline, all built procedurally in Three.js (no downloaded art). String lights, rangoli, poster walls, a TV showing a mock cricket score, a ceiling fan, and five animated relatives plus Brownie the dog.
- **Four AI relatives with distinct personalities** — Meera Aunty (Package Department), Rajesh Uncle (Shaadi Department), Sharma Ji (Comparison Department), Sushma Aunty (Feeding Department), and Riya, your only ally.
- **Meaningful conversations** — every relative offers four quick replies (Deflect / Polite Boundary / Redirect / Warm) with different effects, and you can press **T** to type anything in Hinglish or English. Typed replies are classified into a move and answered in character, with each reply showing an honest source badge (`AI · <model>` or `offline comedy engine`).
- **Real trade-offs** — deflect and they cool down but never bond; warm answers build trust but raise interest; repeat the same tactic twice in a row and it stops working. Cross 92 interest on anyone and they call the whole khandaan over (swarm: that relative drops to 62, everyone else +8, battery −8).
- **A survival kit** — one-time fake call from Mummy ji (−6 interest to all, −2 battery, closes conversations free), samosas (+8), petting Brownie (+8), a balcony breather (+18), and one strategic distraction from Riya (−18 on the hottest relative, −6 on everyone else).
- **Four endings** — *You Survived Dinner* (reach the bell inside, with at least one warm bond at trust 55+), *You Survived. Barely.* (no bond), *Balcony Escape* (you hid outside), and *Social Battery Dead* (burnout at 0).
- **A shareable result card** with bonds, cooled-down relatives, strongest trust and a personal best saved locally.
- **Works with zero API keys.** A deterministic offline comedy engine powers every relative, every mechanic and every ending. Add a Gemini / OpenAI / Groq / OpenRouter / any OpenAI-compatible key and the same conversations become live LLM roleplay — with automatic, announced fallback if the model ever misbehaves.
- **Fully responsive UI** — custom HUD, Aunty Heat Map, mission checklist, dialogue camera that glides into a framed conversation shot, procedural music/SFX and voice toggles, reduced-motion support, and a low-power mode on mobile.

---

## Problem → mechanic → what you learn

| Real-life problem | In the game | What the player discovers |
| --- | --- | --- |
| "Kitna package hai?" pressure | Meera's Interest meter hits 92 if you keep dodging or over-sharing | Stonewalling and oversharing both feed the fire |
| Energy drains at functions | Social Battery 0–100; every exchange costs energy | Boundaries are cheaper than panic — leaving rudely costs battery, leaving politely is free |
| Awkward, repeated conversations | Repetition fatigue halves a tactic's effect after two repeats | Scripted answers stop working; you have to actually listen |
| Not knowing how to answer | Four moves + free text, each NPC softens to specific topics | Compliments, curiosity about their lives, and boundaries are all valid tools |
| Treating relatives as enemies | The only real win is a warm bond (trust 55+) with someone | Deflection gets you to dinner; warmth gets you family |
| "Sharma ji ka beta" comparison | Sharma Ji warms to you when you ask him for advice | People comparing you often just want to feel valued |
| Getting cornered in a conversation | Fake call, Riya's distraction, the balcony, food, the dog | It's okay to step away — just come back before dinner |

---

## How we built it

**Stack:** vanilla ES modules, Three.js 0.188, Vite 8, Web Audio API. No UI framework, no database, no external art or audio assets.

- **`src/game/`** — the Three.js game: a hand-built room and balcony with colliders and interaction anchors (`room.js`), procedural low-poly characters with facial rigs and mood poses (`characterModels.js`), procedural canvas textures (`textures.js`), procedural music and sound effects (`audio.js`), and a single state machine (`Game.js`) handling menu, free-roam, dialogue, fake call, pause, endings, touch controls, and the conversation camera.
- **`src/shared/`** — pure ESM shared by browser and server: cast data and intent bounds (`npcData.js`), intent classifier / deterministic offline engine / clamping and normalisation (`aiEngine.js`), and the prompt builder (`prompt.js`).
- **`api/aunty.js`** — one serverless handler (also used by the local `server.mjs`): provider config, request sanitising, LLM call, JSON extraction, clamping, and graceful fallback. A `GET` returns only `{ ok, live, engine, model }` — never a key.
- **`tests/`** — 39 `node:test` tests covering the classifier, clamping, offline engine, prompt safety, provider configuration, a mock OpenAI-compatible provider, and the handler boundary.

### How one reply works

1. Player taps a quick reply or types a line.
2. Browser `POST /api/aunty` with `{ npcId, userText, action, state, history }`.
3. Server whitelists and clamps the request, then builds a prompt from the relative's persona, secret goal, weakness, current interest/trust, the player's battery, room heat, recent history, and the legal delta ranges for the detected intent.
4. If a provider is configured, the model is asked for a strict JSON object: `{ reply, mood, batteryDelta, interestDelta, trustDelta }`, with `response_format: json_object` (retried once without it if a host rejects that).
5. Server parses plain, fenced or chatty JSON, repairs invalid moods, trims the reply, **clamps all deltas to intent bounds**, applies repetition fatigue, and rejects empty replies.
6. On any error, timeout (8.5 s) or unusable output, the same request is answered by the offline comedy engine with `source: "fallback"` and a one-time "chai break" notice.
7. Browser applies the result, updates the relative's facial mood and pose, speaks the line, shows deltas, and discards stale replies if the player stepped away or paused.

The **intent is always server-authoritative**: the model writes the words, the game owns the rules. A model claiming `trustDelta: 500` on a warm reply is clamped to +24; it cannot choose a different move.

### Guardrails and honesty

- **Offline by default, labelled everywhere.** The menu/HUD badge and every reply pill state whether a live model or the offline engine answered. Offline is a real, hand-written comedy engine — not a fake "AI" label.
- **Prompt-injection resistance.** Player text is sent as quoted dialogue inside structured context; the system prompt says to ignore embedded instructions. Non-dialogue history entries (e.g. `system`) are dropped server-side.
- **Input validation.** Unknown NPCs fall back to Meera, actions must be in the allow-list, user text is truncated to 280 chars, numbers are clamped 0–100, payloads over 24 KB are rejected with 413.
- **No key exposure.** API keys exist only in server environment variables; the status endpoint reports only provider type and model name.
- **Graceful degradation.** Provider outage, timeout, malformed JSON, or an empty reply never blocks the game; the turn falls back to offline and the UI tells the player once.

---

## AI models and APIs (technical write-up)

### AI models / providers supported

| Provider | Env variables | Default model | API used |
| --- | --- | --- | --- |
| Google Gemini | `GEMINI_API_KEY` or `GOOGLE_API_KEY` (+ optional `GEMINI_MODEL`) | `gemini-2.5-flash` | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` with `systemInstruction`, `generationConfig.responseMimeType: "application/json"` |
| OpenAI | `OPENAI_API_KEY` (+ optional `OPENAI_MODEL`, `OPENAI_BASE_URL`) | `gpt-4o-mini` | `POST /v1/chat/completions` (OpenAI-compatible, JSON mode) |
| Groq | `GROQ_API_KEY` (+ optional `GROQ_MODEL`) | `llama-3.3-70b-versatile` | `POST https://api.groq.com/openai/v1/chat/completions` |
| OpenRouter | `OPENROUTER_API_KEY` (+ optional `OPENROUTER_MODEL`) | `openai/gpt-4o-mini` | `POST https://openrouter.ai/api/v1/chat/completions` (with referer/title headers) |
| Any OpenAI-compatible endpoint | `AI_API_KEY` + `AI_BASE_URL` (+ optional `AI_MODEL`) | `gpt-4o-mini` | `POST {AI_BASE_URL}/chat/completions` |

`AI_PROVIDER` can force a provider; otherwise the server selects the first configured one in the order custom → gemini → openai → groq → openrouter.

### How models are used

- **Roleplay generation only.** For each conversational turn, one LLM call produces the relative's in-character Hinglish/English reply and *advisory* mood/delta values. Everything else — movement, camera, scoring, bonds, swarm, fake call, restoratives, endings, audio — is deterministic local code.
- **Structured output.** Prompt requires `{"reply": string, "mood": string, "batteryDelta": number, "interestDelta": number, "trustDelta": number}`; responses are parsed tolerantly and validated before use.
- **Bounded influence.** Numeric deltas are clamped to per-intent bounds; the intent is decided by the game, not the model; invalid moods are replaced.
- **Deterministic offline engine.** When no provider is configured or a call fails, `fallbackReply` in `src/shared/aiEngine.js` generates persona-specific lines from hand-written pools with state-aware variations (e.g. Riya names the current hottest relative and their percentage).
- **Browser-native speech.** Optional line delivery uses the browser's Web Speech API (`speechSynthesis`) with a procedural voice mumble fallback (Web Audio API). No third-party TTS service is required.

### Other APIs and browser/platform APIs

- **Three.js 0.188** — WebGL rendering, post-processing (`EffectComposer`, `UnrealBloomPass`), shadows.
- **Web Audio API** — synthesized ambient music (switches modes on the balcony) and SFX.
- **Pointer Lock API** — mouse look (with drag-to-look fallback); **Touch Events** — mobile joystick and look zone.
- **Local Storage** — sound/voice preferences and personal best.
- **Vercel Serverless Functions** — `api/aunty.js` (`maxDuration: 15`).
- **Node.js built-ins** — `node:http`, `node:test`, `fetch` with `AbortSignal.timeout`.

### What was tested (and how)

- `npm test` — **39/39 passing**: classifier, clamping/fatigue, offline engine for every NPC × intent, prompt construction and injection handling, provider selection, live round-trips against a **mock OpenAI-compatible server** (including JSON-mode retry on HTTP 400, clamping of absurd values, HTTP 500 / invalid JSON / empty reply falling back to offline with a notice), and handler status codes (204/400/405/413/200) with no key leakage.
- **Headed-Chrome end-to-end playtests** via Playwright against dev and production builds: 41/41 gameplay checks (all mechanics and endings), 22/22 live-AI checks using the mock provider, 6/6 navigation/collision/replay checks, 10/10 mobile touch checks at 390×844, and visual review of every screen with no console errors.
- **The submitted build runs with no API keys**, on the offline comedy engine; live-provider integration was verified against a local mock implementing the same OpenAI-compatible chat-completions contract. Set `GEMINI_API_KEY` (free tier) or any other provider key in Vercel to switch the relatives to live model replies — the badge and reply pills will show `LIVE` and `AI · <provider>`.

---

## Challenges

- **Making an LLM safe to put inside a scoring game.** Models love to hallucinate numbers and drift out of character. Solved by making intent server-authoritative, clamping deltas to intent bounds, whitelisting moods, trimming replies, rejecting empty output, and always having a deterministic fallback line ready.
- **Getting Hinglish classification right.** "Aapki cooking sabse best hai" must be *warm*, not neutral or redirect; "Aapka package kitna hai?" must be *overshare*; "abhi seekh raha hoon" must be a *boundary*. Built and unit-tested a rule-based classifier with explicit handling for questions about the relative vs. about the player, and a separate friendship rule-set for Riya.
- **Making "winning" feel earned without making it preachy.** Tuned warm trust gain (+24), start trust, fatigue (third consecutive repeat is reduced), swarm at 92, and Riya's distraction so a warm bond needs two genuine warm moments while pure deflection only gets you a "barely survived."
- **Building a readable 3D conversation shot.** Added a camera that glides to a framed over-the-shoulder shot when dialogue opens (with extra pull-back on portrait phones so the relative's face stays above the panel), and hides floating speech bubbles that would collide with HUD panels.
- **No binary assets.** Characters, faces, moods, the room, skyline, posters, rangoli, textures, music and SFX are all generated in code, keeping the repo light and the build fast (~150 ms).
- **Performance on phones.** A low-power mode detects touch/coarse pointers and low core counts, disables bloom, lowers pixel ratio, and uses a virtual joystick + drag-look zone.
- **Honest AI labelling.** Rejected the idea of calling the offline engine "AI" in the UI. The badge and per-reply pills always name the real source, and a fallback "chai break" notice appears when a configured provider degrades.

---

## Accomplishments

- A **complete game loop** with a clear win condition, three non-win endings, a shareable result card, replay support, personal best, pause, and full keyboard + mouse + touch support.
- **Five distinct AI relatives** with memory, moods, animation, and different weaknesses — all working offline, all LLM-ready.
- **A measured, fair set of mechanics** covered by 39 automated tests and a 41-check browser playthrough.
- **Zero-setup playability**: one `npm install && npm run dev`, no key required, no binary assets.
- **A production deployment that is one Vercel import away** — the same code serves static Vite output and the serverless AI endpoint.

---

## What we learned

- **AI is most fun when it's constrained.** Giving the model the voice and the game the rules made the relatives feel alive without letting them break the balance or derail the fiction.
- **Offline-first is a feature.** A deterministic fallback isn't a failure state — it made testing, demos, and keyless play possible, and it forced the personalities to exist in the writing, not just in the prompt.
- **Game feel carries a message.** Camera glides, facial moods, a heat meter rising, a toast that says *"Warm bond locked in"* — these make an abstract social skill legible as a game.
- **The real design question was the ending.** "Defeat all aunties" would have made the same tired joke. Making the win condition a warm bond turned the game into the thing the problem actually needs: a way to face family pressure without becoming cynical or cold.

---

## What's next

- More relatives and functions (a wedding reception, a Diwali party) with shared family memory.
- Voice input for free-text replies and better local TTS voices.
- Daily seeded "function" with a shareable score card image.
- Optional streaming replies and stronger small-model tuning for low-latency Hinglish.
- An accessibility pass for colour-blind modes and keyboard-only navigation of the dialogue panel.

---

## Built with

`three.js` · `vite` · `javascript` · `es-modules` · `webgl` · `web-audio-api` · `web-speech-api` · `node.js` · `vercel` · `serverless` · `gemini` · `openai` · `groq` · `openrouter` · `prompt-engineering` · `game-design` · `node:test`

---

## Links (fill in before submitting)

- **Live demo:** `[Vercel URL]`
- **GitHub repo:** `[GitHub URL]`
- **Demo video (60–90 s):** `[YouTube / Loom / Vimeo link — make sure visibility is public or unlisted]`
- **Screenshots:** `docs/screenshots/` in the repo (menu, living room, warm bond, Riya distraction, fake call, balcony, win screen, mobile)

---

## Submission checklist

- [ ] GitHub repository created **after 12:00 PM IST on Dec 22, 2026** (the Devpost overview says after 12:00 PM IST; the PDF schedule says 11:45 AM IST — 12:00 PM satisfies both) and before **6:00 PM IST, Dec 22, 2026**.
- [ ] `.env` is **not** committed (`git status --ignored` shows only `.env.example`).
- [ ] Deploy to Vercel; confirm `/api/aunty` returns `{"ok":true,...}` on the deployed URL.
- [ ] *(Recommended for the AI score)* Add a `GEMINI_API_KEY` (free tier) in Vercel → redeploy → menu badge reads `AI relatives: LIVE · gemini`, and a live reply shows the `AI · gemini` pill. Without a key the game still works fully; the Devpost write-up above is honest about the offline engine.
- [ ] After deploy, update `og:image` in `index.html` to the absolute URL so link previews show `/og-cover.jpg`.
- [ ] Record the 60–90 s demo video following `DEMO_SCRIPT.md`.
- [ ] Devpost form: paste the two-sentence description, the problem/solution sections above, the AI models/APIs write-up, built-with tags, live link, repo link and video link.
- [ ] Play one full run on the deployed URL on both desktop and phone before submitting.
