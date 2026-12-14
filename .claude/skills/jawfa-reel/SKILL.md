---
name: jawfa-reel
description: Make a short vertical reel for the «جوالك أذكى» phone-tips channel in its house style (dark ground, amber accent, Arabic kinetic type, phone drawn in code, synthesized music + SFX), then lay the user's own voice recording on it. Use when the user asks for a new reel/مقطع about a phone tip or feature, asks for the narration script to record, or sends a voice recording to put on a reel.
---

# جوالك أذكى reel

The house style and method, first used for `reels/backtap/` (iPhone Back Tap). Build on the
`motion-reel` skill (its scripts: scaffold, beats, render, sfx, mix); this file says what is fixed
for this channel. Reply to the user in Arabic (Gulf/Saudi register is fine).

## Voice: the user records it, never generated

The user rejected generated Arabic voices. **Do not use ElevenLabs or any TTS.** The flow is:

1. Build the reel with music + SFX only (no VO), and send it.
2. Give the user the **recording script**: numbered lines, each with its scene and its time budget
   (seconds and roughly how many words), e.g. `٣) (7–14 ث، ≈6 ث) كيف تفعّلها؟ …`.
   Budget ~2.5 words per second; leave the end card's last ~1.5 s free.
   Recording tips to include: one take, quiet room, phone mic close, **pause about one second
   between lines**, no music; send wav/mp3/m4a.
3. When the recording arrives: save it as `<film>/audio/vo/take.<ext>`, then
   `python3 .claude/skills/jawfa-reel/scripts/place_vo.py <film> <film>/audio/vo/take.<ext>`.
   It splits the take at the pauses into exactly as many phrases as `<film>/vo_lines.json` has,
   places each at its line's start, speeds a phrase at most 1.15x if it overruns, and reports.
   - If it finds the wrong number of phrases, it prints them: ask for clearer pauses, or edit
     `vo_lines.json` to match what was said.
   - If a line is reported TOO LONG, shift the following scenes later (raise the scene's beat
     boundaries in `film.js`, extend `film.json` duration, re-run `beats.py --duration`) rather
     than rushing the voice. Words the user changed while recording: update on-screen text to match.
4. `node <motion-reel>/scripts/mix.mjs <film>` (ducks the music under the voice) → `out/<film>/final.mp4`.
   If scenes moved, re-render the video first (`render.mjs --video-only`).
5. Listen-check timing against the scenes and send the final.

`vo_lines.json` is written together with the script in step 2: `[{"t": start_s, "text": "…"}]`,
one entry per line, `t` = the scene's start (a little after a cut).

## House style (keep identical across episodes)

- Format 9:16, 1080×1920, 60 fps, 15–25 s, 120 bpm synthesized house in A minor
  (`beats.py --synth --flavor house --bpm 120 --mode minor --tonic A --duration N --drop 2`).
- Colours: ink `#0B0D12`, card `#161A23`, line `#2A3040`, paper `#F4F1EA`, muted `#B8BDC9`,
  **one accent amber `#FFB020`**. Faint drifting dot grid on the dark ground.
- Fonts: Display = Cairo Black (`template/display.ttf`), UI = IBM Plex Sans Arabic Bold
  (`template/ui.ttf`). Copy both to `<film>/fonts/`; `template/index.html` has the `@font-face`
  rules and `dir="rtl"`.
- Arabic text: never per-glyph animation (it breaks letter joining). Animate **per word** with
  `wordsLine()` (RTL, words placed right-to-left) and `txt()` from `template/film.example.js`;
  set `ctx.direction = 'rtl'`. Words enter with a bouncy spring: scale 0.8→1, rise, alpha.
- Safe area: keep text inside `FORMAT.safe` (bottom 430 px and right 150 px are covered by the
  Instagram UI). Minimum sizes: headline 150+, body/cards 62+.
- Cuts land on beats; transitions are whips (old scene leaves, new one enters) with a whoosh.
  Every accent is in `HITS` so `sfx.mjs` voices it.

## Scene structure (adapt per tip)

1. **Hook (0–3 s)**: the surprising claim in two lines, the punch word(s) in amber, one muted
   kicker line under it.
2. **Demo (3–7 s)**: the phone drawn in code (`phoneBack` / `phoneFront`: generic, no brand logo,
   no fake real-app screens beyond abstract blocks) showing the action: taps with ripples,
   a flip, a flash, a thumbnail flying to the corner.
3. **How to enable (7–14 s)**: «كيف تفعّلها؟» + numbered path cards, one per beat-bar, last one
   lights amber. Use the exact Arabic iOS/Android menu names (check them; say if unsure).
4. **Options / payoff (14–18 s)**: cards with the choices, drawn icons, an amber chip for the extra.
5. **End card (last ~4 s)**: amber ground, «جوالك أذكى» wordmark + underline sweep, «تابعنا لحيل أكثر».

`template/film.example.js` is the full Back Tap film: copy it as the starting `film.js` and
replace the scene contents; keep the helpers (`wordsLine`, `txt`, `ground`, `phoneBack`,
`phoneFront`, `chevron`, icon functions) and the `SHIFT` trick for moving later scenes.

## Checks before sending

Contact sheet + phone sheet (`render.mjs --contact`), fix overlapping words, text outside the
safe area, wordmark overflow. Verify `final.mp4` with ffprobe (1080×1920, 60 fps, audio present).
Commit `reels/<film>/` source, `final.mp4` and `poster.png`; `audio/` and previews stay ignored.
