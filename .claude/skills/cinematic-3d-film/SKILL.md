---
name: cinematic-3d-film
description: Make a realistic, cinematic vertical (9:16) film episode entirely from code — three.js 3D scenes with procedural PBR textures, real lighting and shadows, lens effects and film grade — rendered frame by frame to MP4, with only the voices coming from an external audio service. Use for «البئر المقفلة» episodes or any request to build a film/shot "inside Claude Code" without image or video generators.
---

# Cinematic 3D film from code

The picture is built only with code: geometry, textures, lights, camera and post-processing.
No image/video generation tools. The only outside service allowed is for spoken voices (ElevenLabs).
Everything else in the sound (foley, ambience, music) is synthesized in Python.

Working template: `film/lab/key3d.src.js` (one shot) and `film/episode3.src.js` (full episode).
Shared tooling: `film/render.js`, `film/stills.js`, `film/audio.py` (synth library).

## 1. Plan before code

1. Read the episode plan (story doc). Write a shot table: start/end seconds, what is seen, camera move, who speaks.
2. Episodes run 65–80 s, 1080×1920, 24 fps. Shots of 3–8 s; one idea per shot.
3. **People:** never show faces close up. Show characters from behind, small in a wide shot, or as backlit
   silhouettes. Hands only in shadow or not at all — let objects move "by themselves" (a stone slides out,
   a key turns) and sell it with sound. Realism lives in places and objects: stone, iron, wood, brass, fog, light.

## 2. Voices (the only external step)

- ElevenLabs `creative_generate_speech`, model `eleven_v4`, `generations_count` 1, one line per call, reuse one flow_id.
- Fixed cast for this series: Salem `3nav5pHC1EYvWOd5LmnA` (Saud), grandfather `IK7YYZcSpmlkjKrQxbSn` (Raed),
  uncle Ayed `J2Z3tuMqE0CqqJrwY2RV` (Tahir), Fahd `0pDT8WvJXiBq0hxYB2Cp` (Salama).
- Put emotion as English tags in brackets: `[whispering]`, `[tired, quiet]`.
- Poll `creative_get_flow_run_status`, download the mp3 links (host elevenlabsusercontent.com) into `film/epN/vo/`,
  measure each with ffprobe, then time the shots around the real durations.

## 3. The 3D page

- One `epN.src.js` bundled with esbuild into an IIFE (`npx esbuild src.js --bundle --format=iife --minify --outfile=...bundle.js`);
  three.js from npm (`three`, addons via `three/examples/jsm/...`). Page has a 2D canvas `#c` (the output) and an offscreen WebGL canvas.
- Expose `window.renderFrame(t)` (pure function of time — no `performance.now`, no Math.random), `window.filmReady`, `window.FILM = {W,H,FPS,DURATION}`.
- Each shot owns its own `THREE.Scene` + camera, built once at init; `renderFrame` picks the shot and poses everything from `t`.

Proven renderer settings:
```js
renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoft is removed in r18x
renderer.toneMapping = THREE.ACESFilmicToneMapping;
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.2–0.35;
scene.fog = new THREE.FogExp2(color, density);
```
Post chain: `RenderPass → BokehPass (focus = distance to subject, aperture ~0.004, maxblur ~0.012) → UnrealBloomPass (0.2–0.3, 0.5, 0.9) → OutputPass → grade ShaderPass`
(grade = radial chromatic aberration, cool shadows/warm highlights, vignette, film grain seeded by time, optional sepia for flashbacks).
Render target: `new WebGLRenderTarget(W, H, { samples: 4, type: HalfFloatType })`.

Lighting recipe: one strong motivated key (low sun / lantern) with shadows, one coloured fill without shadows
(hemisphere, cool), env reflections low. Practical lights (lanterns, windows) = small emissive mesh + PointLight + bloom.

## 4. Materials — bake them, never flat colours

Bake canvas textures at init with deterministic value-noise fbm (`bake(size, fn)` returns color/roughness/bump maps):
- **Rusted iron:** dark iron base, rust crust mixed with fine noise (`flake`), desaturated browns (≈ [0.30,0.15,0.08]),
  pits, vertical streaks. High roughness, metalness 0.35–0.55, bumpScale 1.5–2.
- **Brass:** metalness 1, roughness 0.2–0.55 from tarnish noise, faint scratches, clearcoat 0.15.
- **Stone masonry:** rows of irregular blocks, dark mortar lines in the bump map, per-block tint, lichen/dust noise.
- **Wood:** stretched noise grain along the planks, darker gaps, iron studs as small spheres.
- Set `texture.repeat` from the real size of each object so texel density stays even. Avoid saturated orange — it reads fake.

## 5. Camera language

Every shot moves: slow push-in, drift, or crane; add a hand-held breath (low-frequency noise ±0.03).
Rack focus to move the eye. Dust motes (additive Points) in light shafts. Fog cards (soft noise sprites) drifting for depth.

## 6. Overlay, audio, render

- Composite: `octx.drawImage(glCanvas)`, then subtitles (Amiri 700 58px, white with black stroke, y=1560, rtl),
  titles (Amiri / Reem Kufi from `film/fonts`). Fahd's lines in warm yellow, elders' in pale blue.
- Sound: `film/audioN.py` imports `audio.py` (knock, wind, footstep, creak, paper, oud_note, drone, Bus, reverb…),
  places VO with ducking, renders `epN/mix_raw.wav`; then `ffmpeg volume=XdB,alimiter=limit=0.80` until loudnorm reads −14 LUFS (±0.3).
- Check stills first: `node stills.js <scratch> epN.html t1 t2 …` → hstack contact sheet → look at it, fix, repeat.
- Render: `node render.js epN.html epN/mix.wav out.mp4` (≈1.7 s/frame in the CPU container; run in background for full episodes).
- Verify with ffprobe (duration, 1080×1920, h264+aac) and a few extracted frames before sending. Do not commit mp4s.
