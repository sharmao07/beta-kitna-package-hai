# Demo video script — 60–90 seconds

**Target length:** ~78 seconds · **Resolution:** 1920×1080 or 1440×900 at 60 fps · **Audio:** microphone voiceover + game sound (or voiceover only, music ducked).

**One-line goal of the video:** a judge who has never heard of the game should understand the problem, see the four moves, understand *why* warmth beats deflection, and see the win screen — all in under 80 seconds.

---

## Before you record

1. `npm install && npm run dev`, open **http://localhost:5173** in Chrome, close other tabs, hide bookmarks bar (or record just the page area at 1440×900).
2. **Optional live AI:** put `GEMINI_API_KEY=...` in `.env`, restart `npm run dev`, and confirm the menu badge says **`AI relatives: LIVE · gemini`**. Without a key the badge says *offline comedy engine* — the video still works, just don't claim live AI in the voiceover (the badge is visible on screen).
3. Zoom browser to 100%, turn system sound on, click once on the page so audio is unlocked, and leave the HUD **voice toggle on**. The fixed opening and offline lines use the bundled **Chotu-TTS v0.3** clips; let Meera's opening finish so the voice and lip movement are visible in the recording. Any newly generated live-LLM wording uses the browser voice instead.
4. Rehearse the beats below once so you know where Riya, the buffet, Brownie and the balcony door are.
5. Record in one take if possible; pause 1 second between actions so the editor has room to cut.

---

## Shot list

| # | Time | On screen (what you do) | Voiceover |
| --- | --- | --- | --- |
| **1** | 0:00–0:06 | Menu over the living room. Title **BETA, KITNA PACKAGE HAI?**, guest list on the right. Cursor hovers over **Enter the function**. Click. | *"Every Indian student knows this question."* |
| **2** | 0:06–0:14 | First-person living room. Walk forward with **W** into the room: string lights, relatives with speech bubbles, HUD slides in. Pan slightly across the **Aunty Heat Map** on the right and **Social Battery 100%** on the left. | *"Beta, kitna package hai? It's a first-person survival game — your social battery is your health bar, and the aunties are the boss fight."* |
| **3** | 0:14–0:20 | Walk up to **Meera Aunty**. The prompt **"E — Talk to Meera Aunty"** appears. Press **E**. The camera glides into the conversation shot over her shoulder; dialogue panel slides up. | *"Dinner is three and a half minutes away. Let's talk to Meera Aunty, from the Package Department."* |
| **4** | 0:20–0:28 | Dialogue opens: *"Are, aa gaye! Beta, baitho na… toh batao, kitna package hai?"* Pause for the laugh. Press **4 — Compliment her**. Reply lands: interest +, trust +24. | *"I can dodge, set a boundary, redirect… or actually be warm. Watch what happens when I stop treating her like an enemy."* |
| **5** | 0:28–0:36 | Press **4** again. Second reply. **Trust hits 60 → "Warm bond locked in!"** toast; mission checklist ticks **Build one warm bond**; `♥ BOND` chip appears on Meera's row in the Heat Map. | *"Trust fifty-five or more locks in a warm bond. That, not dodging, is how you actually win."* |
| **6** | 0:36–0:43 | Press **T**, type a free-text line — e.g. `Aapki cooking aur chai dono hi kamaal ki hain!` — press **Enter**. Your words appear as *"You: …"*, then her in-character reply with the source pill (`AI · gemini` if live, `offline comedy engine` if not). | *"Or type anything yourself — in Hinglish — and she answers in character."* |
| **7** | 0:43–0:51 | Press **Esc** to step away. Cut to walking over to **Riya** (blue hoodie, back-left corner). Press **E**. Press **1 — Create a distraction**. Toast: *Meera −18 interest, everyone else −6*; the Heat Map bars drop; the distraction button is now disabled (one use only). | *"Stuck? Cousin Riya is your only ally. One strategic distraction cools the whole room — once."* |
| **8** | 0:51–0:57 | Press **F**. The phone overlay slides in: **INCOMING CALL — Mummy ji**, the fake script, a 5-second ring. Toasts show everyone's interest −6. | *"Cornered? Fake call from Mummy ji. Everyone suddenly remembers they had other things to do."* |
| **9** | 0:57–1:07 | Quick cuts, each 2–3 seconds: walk to the buffet → **samosa +8**; pet **Brownie** → **+8**; step through the balcony doorway → sunset skyline → **Deep breath +18** (music softens). HUD battery ticks up each time. | *"Samosa. The dog. And the balcony — eighteen battery, free therapy with a view."* |
| **10** | 1:07–1:14 | Cut: walk back inside, Heat Map calm, timer hits **00:00**. Dinner bell. End screen: **YOU SURVIVED DINNER.** — *Warm bond secured with Meera Aunty.* | *"Come back inside before the dinner bell, with one real bond, and… you survived dinner."* |
| **11** | 1:14–1:22 | Slow pan over the result card: **1/4 warm bonds**, strongest trust, share button, *Play again*. End card: **Beta, Kitna Package Hai?** — *Play in your browser. No download. No key needed.* + repo URL. | *"Deflect, set boundaries, stay human. Beta, Kitna Package Hai? Play it in your browser — link below."* |

**Total: ~80 seconds.**

---

## Voiceover-only read (≈ 145 words, ~75–80 s at a relaxed pace)

> Every Indian student knows this question: *Beta, kitna package hai?*
> It's a first-person survival game — your social battery is your health bar, and the aunties are the boss fight.
> Dinner is three and a half minutes away. Let's talk to Meera Aunty, from the Package Department.
> I can dodge, set a boundary, redirect… or actually be warm. Watch what happens when I stop treating her like an enemy.
> Trust fifty-five or more locks in a warm bond. That, not dodging, is how you actually win.
> Or type anything yourself — in Hinglish — and she answers in character.
> Stuck? Cousin Riya is your only ally. One strategic distraction cools the whole room — once.
> Cornered? Fake call from Mummy ji. Everyone suddenly remembers they had other things to do.
> Samosa. The dog. And the balcony — eighteen battery, free therapy with a view.
> Come back inside before the dinner bell, with one real bond, and… you survived dinner.
> Deflect, set boundaries, stay human. *Beta, Kitna Package Hai?* Play it in your browser — link below.

---

## If you only have 60 seconds

Drop shot 9 to a single 3-second cut (balcony +18), trim shot 2 to 5 seconds, and end on the win screen — the story still reads: question → pressure → warmth → bond → distraction → fake call → breather → win.

## If you have 90 seconds

Add a **swarm beat** between shots 8 and 9: press **4** on Rajesh Uncle a few times until his interest crosses 92 — *"SWARM! Rajesh Uncle called the whole khandaan."* — then recover with the fake call or Riya. It shows the failure pressure and makes the win feel earned.

---

## Optional recording aids (DevTools console, not part of the game)

Recording a 3.5-minute timer in real time is awkward, so these shortcuts are fine for capture. Everything else should be real clicks and keys.

```js
// Skip ahead to the dinner bell while standing inside:
__game.timeLeft = 1.2;

// Fast-travel next to Riya (back-left corner) instead of walking the whole room:
__game.player.x = -3.2; __game.player.z = -1.3; __game.player.yaw = Math.atan2(-(-4.12 + 3.2), -(-2.12 + 1.3));

// Nudge the swarm beat along (for a 90 s cut): talk to Rajesh Uncle, send warm
// replies until his interest crosses 92 — or set it close first so one reply tips it:
__game.interests.rajesh = 90;
```

For a cleanly framed end screen, stand inside the living room (`x > -5`) when the timer hits 0 with Meera's bond active.

---

## Captions and thumbnail

- **Thumbnail:** the menu screenshot (`docs/screenshots/01-menu.jpg`) with the title **"Survive the Aunties"** or the win screen with **"POV: You survived the family function"**.
- **Burned-in captions for the key mechanics** (also helps muted viewing on Devpost):
  - `Social Battery = your health`
  - `Trust 55+ = warm bond = the real win`
  - `Riya's distraction: −18 hottest, −6 everyone else (once)`
  - `Fake call: −6 interest to all, −2 battery (once)`
  - `Repeat the same move → it stops working`
- **End card text:** `Beta, Kitna Package Hai? — play in your browser. Free. No download.` plus the live URL and GitHub URL.
