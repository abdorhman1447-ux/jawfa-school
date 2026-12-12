# /// script
# dependencies = ["numpy", "scipy"]
# ///
"""Builds the film's audio locally, with no online service:
  - vo.wav      Arabic narration, spoken by espeak-ng (installed on this machine), one clip per line
  - music.wav   a slow, solemn score synthesised here (drone + strings pad + plucked oud-like line)
  - timeline.json  when each narration line starts/ends (the film reads it to sync scenes and subtitles)
  - beats.json  a 60 bpm grid, so one beat = one second in film.js
Run from the project folder:  uv run mahjoud/audio/build_audio.py
"""
import json, subprocess, tempfile, os
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly

SR = 48000
FILM = Path(__file__).resolve().parent.parent
A = FILM / "audio"

# (on-screen text, spoken text with diacritics for correct pronunciation, scene id)
LINES = [
    ("من قرية الرخيلة في بلخزمر بمنطقة زهران،", "مِنْ قَرْيَةِ الرُّخَيْلَةِ، فِي بَلْخَزْمَرْ، بِمِنْطَقَةِ زَهْرَانْ،", "village"),
    ("خرج شاب يحمل همّ أمته.", "خَرَجَ شَابٌّ، يَحْمِلُ هَمَّ أُمَّتِهْ.", "youth"),
    ("فلما نادى الملك عبدالعزيز رحمه الله لنصرة فلسطين عام 1948م،", "فَلَمَّا نَادَى الْمَلِكُ عَبْدُ الْعَزِيزِ رَحِمَهُ اللَّهُ، لِنُصْرَةِ فِلَسْطِينَ، عَامَ أَلْفٍ وَتِسْعِمِائَةٍ وَثَمَانِيَةٍ وَأَرْبَعِينْ،", "call"),
    ("كان مجحود بن غبّاش الزهراني من أوائل السعوديين الذين لبّوا النداء،", "كَانَ مَجْحُودُ بْنُ غَبَّاشٍ الزَّهْرَانِيُّ، مِنْ أَوَائِلِ السُّعُودِيِّينَ الَّذِينَ لَبَّوُا النِّدَاءْ،", "name"),
    ("ومضى مع إخوانه إلى ساحات القتال.", "وَمَضَى مَعَ إِخْوَانِهِ، إِلَى سَاحَاتِ الْقِتَالْ.", "march"),
    ("وفي الميدان ظهرت شجاعته،", "وَفِي الْمَيْدَانِ، ظَهَرَتْ شَجَاعَتُهْ،", "field"),
    ("فتروي الأخبار أنه رفض الانسحاب من موقعه في الخطوط الأمامية", "فَتَرْوِي الْأَخْبَارُ، أَنَّهُ رَفَضَ الِانْسِحَابَ مِنْ مَوْقِعِهِ، فِي الْخُطُوطِ الْأَمَامِيَّةِ،", "hold"),
    ("قبل أن يؤمّن الذخيرة التي غنمها من العدو،", "قَبْلَ أَنْ يُؤَمِّنَ الذَّخِيرَةَ، الَّتِي غَنِمَهَا مِنَ الْعَدُوّْ،", "ammo"),
    ("ولم يتراجع حتى سلّمها للجيش السعودي،", "وَلَمْ يَتَرَاجَعْ، حَتَّى سَلَّمَهَا لِلْجَيْشِ السُّعُودِيّْ،", "deliver"),
    ("ولهذا الموقف وغيره نال التكريم تقديرًا لبسالته.", "وَلِهَذَا الْمَوْقِفِ وَغَيْرِهِ، نَالَ التَّكْرِيمَ، تَقْدِيرًا لِبَسَالَتِهْ.", "honor"),
    ("وعاد بعد الحرب إلى وطنه،", "وَعَادَ بَعْدَ الْحَرْبِ، إِلَى وَطَنِهْ،", "return"),
    ("وعاش عمرًا طويلًا يحدّث بما رأى،", "وَعَاشَ عُمُرًا طَوِيلًا، يُحَدِّثُ بِمَا رَأَى،", "elder"),
    ("حتى توفي رحمه الله في الدمام عام 2008م،", "حَتَّى تُوُفِّيَ رَحِمَهُ اللَّهُ، فِي الدَّمَّامِ، عَامَ أَلْفَيْنِ وَثَمَانِيَةْ،", "dammam"),
    ("وبقيت سيرته شاهدًا على أن أبناء هذه البلاد", "وَبَقِيَتْ سِيرَتُهُ شَاهِدًا، عَلَى أَنَّ أَبْنَاءَ هَذِهِ الْبِلَادِ،", "legacy"),
    ("كانوا مع فلسطين بالدم قبل الكلمة.", "كَانُوا مَعَ فِلَسْطِينَ بِالدَّمِ، قَبْلَ الْكَلِمَةْ.", "legacy2"),
]

INTRO = 5.0      # title card before the first line
GAP = 0.55       # silence between lines
END_PAD = 6.0    # end card after the last line


def tts(text):
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, "v.wav")
        subprocess.run(["espeak-ng", "-v", "ar", "-s", "128", "-p", "38", "-g", "2", "-w", f, text], check=True)
        sr, x = wavfile.read(f)
    x = x.astype(np.float64) / 32768.0
    x = resample_poly(x, SR, sr)
    # trim silence
    idx = np.where(np.abs(x) > 0.01)[0]
    x = x[max(0, idx[0] - 200): idx[-1] + 2400]
    return x


def warm_voice(x):
    # soften the synthetic edge: high-pass rumble, tame harsh highs, add a short room
    x = sosfilt(butter(2, 90, "hp", fs=SR, output="sos"), x)
    x = sosfilt(butter(2, 6500, "lp", fs=SR, output="sos"), x)
    room = np.zeros_like(x)
    for dly, g in [(0.023, 0.22), (0.041, 0.15), (0.067, 0.10), (0.093, 0.06)]:
        n = int(dly * SR)
        room[n:] += g * x[:-n]
    return x + room


clips = [warm_voice(tts(s)) for _, s, _ in LINES]
t = INTRO
timeline = []
for (shown, _, scene), c in zip(LINES, clips):
    d = len(c) / SR
    timeline.append({"text": shown, "scene": scene, "start": round(t, 3), "end": round(t + d, 3)})
    t += d + GAP
total = int(np.ceil(t - GAP + END_PAD))

vo = np.zeros(total * SR)
for seg, c in zip(timeline, clips):
    i = int(seg["start"] * SR)
    vo[i:i + len(c)] += c
vo *= 0.8 / np.max(np.abs(vo))

# ---------------------------------------------------------------- score
rng = np.random.default_rng(7)
N = total * SR
tt = np.arange(N) / SR
music = np.zeros((N, 2))

def env(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e

def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N: return
    sig = sig[: N - i]
    music[i:i + len(sig), 0] += sig * gain * np.sqrt(0.5 * (1 - pan))
    music[i:i + len(sig), 1] += sig * gain * np.sqrt(0.5 * (1 + pan))

def note(f):  # midi -> Hz
    return 440 * 2 ** ((f - 69) / 12)

def pad(midi, dur, gain):
    n = int(dur * SR); x = np.arange(n) / SR
    s = np.zeros(n)
    for det in (-0.12, 0.0, 0.11):
        f = note(midi + det)
        ph = rng.uniform(0, 6.28)
        s += sum(np.sin(2 * np.pi * f * k * x + ph) / k ** 1.6 for k in range(1, 7))
    s *= (1 + 0.15 * np.sin(2 * np.pi * 0.2 * x)) * env(n, dur * 0.35, dur * 0.4)
    return s * gain / 6

def pluck(midi, gain, dur=2.2):  # Karplus-Strong, oud-like
    f = note(midi); p = int(SR / f); n = int(dur * SR)
    buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.996 * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out * gain

# D Hijaz-flavoured progression (D, Eb, F#, G, A, Bb, C), slow and solemn
chords = [[50, 57, 62, 66], [48, 55, 60, 63], [46, 53, 58, 62], [45, 52, 57, 61]]
seg_len = 8.0
k = 0
while k * seg_len < total:
    for m in chords[k % 4]:
        add(pad(m, seg_len + 3, 0.05), k * seg_len, pan=rng.uniform(-0.4, 0.4))
    k += 1
# drone on D
drone = sum(np.sin(2 * np.pi * note(38) * h * tt) / h ** 2 for h in (1, 2, 3)) * 0.05
music[:, 0] += drone; music[:, 1] += drone
# oud phrases in the gaps and at key moments
scale = [62, 63, 66, 67, 69, 70, 72, 74]
phrase_times = [0.6, 2.0, 3.3] + [seg["end"] + 0.05 for seg in timeline[::3]] + [total - 5.5, total - 4.5, total - 3.0]
for j, pt in enumerate(phrase_times):
    for q in range(3):
        add(pluck(scale[(j * 3 + q * 2) % len(scale)], 0.18), pt + q * 0.32, pan=0.25 - 0.5 * (q % 2))
# frame drum on the battle lines
battle = [s for s in timeline if s["scene"] in ("field", "hold", "ammo")]
if battle:
    a, b = battle[0]["start"] - 0.5, battle[-1]["end"] + 0.5
    x = 0.0; i = 0
    while a + x < b:
        n = int(0.5 * SR); xx = np.arange(n) / SR
        hit = np.sin(2 * np.pi * (70 + 60 * np.exp(-xx * 30)) * xx) * np.exp(-xx * 9)
        add(hit, a + x, gain=0.35 if i % 4 == 0 else 0.18)
        x += 0.75; i += 1
# fade in/out and master the bed lightly
music *= env(N, 2.5, 4.0)[:, None]
music = np.tanh(music * 1.4) / 1.4
music *= 0.7 / np.max(np.abs(music))

wavfile.write(A / "vo.wav", SR, (np.stack([vo, vo], 1) * 32767).astype(np.int16))
wavfile.write(A / "music.wav", SR, (music * 32767).astype(np.int16))
(FILM / "timeline.json").write_text(json.dumps({"duration": total, "intro": INTRO, "lines": timeline}, ensure_ascii=False, indent=1))
(FILM / "beats.json").write_text(json.dumps({"bpm": 60, "period": 1.0, "offset": 0.0, "beats": list(range(total + 1)), "sections": [], "energy": []}))
cfg = json.loads((FILM / "film.json").read_text())
cfg["duration"] = total
cfg["poster"] = round(timeline[3]["start"] + 1.5, 2)
(FILM / "film.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=1))
print("duration", total)
for s in timeline: print(f'{s["start"]:6.2f}-{s["end"]:6.2f}  {s["scene"]:8s} {s["text"]}')
