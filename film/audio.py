"""Procedural sound design + mix for «البئر المقفلة» episode 1.
Everything except the voices is synthesized here from code (numpy/scipy).
Output: audio/mix_raw.wav (float, stereo 48 kHz). Loudness is normalized after by ffmpeg.
"""
import subprocess, os
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 48000
DUR = 72.0
N = int(SR * DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
rs = np.random.default_rng(7)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)
def tt(n):
    return np.arange(n) / SR
def db(x):
    return 10 ** (x / 20)
def env_points(points):
    """piecewise-linear gain envelope over the whole film: [(time, gain), ...]"""
    tx = np.arange(N) / SR
    p = np.array(points)
    return np.interp(tx, p[:, 0], p[:, 1])


class Bus:
    def __init__(self):
        self.L = np.zeros(N); self.R = np.zeros(N)
    def add(self, sig, at, gain=1.0, pan=0.0):
        i = int(at * SR)
        if i >= N: return
        sig = sig[: N - i]
        l = np.cos((pan + 1) * np.pi / 4) * gain; r = np.sin((pan + 1) * np.pi / 4) * gain
        if sig.ndim == 2:
            self.L[i:i + len(sig)] += sig[:, 0] * gain; self.R[i:i + len(sig)] += sig[:, 1] * gain
        else:
            self.L[i:i + len(sig)] += sig * l * 1.414; self.R[i:i + len(sig)] += sig * r * 1.414
    def stereo(self):
        return np.stack([self.L, self.R], 1)


def ir(seconds, decay, lo=80, hi=6000, flutter=0.0, seed=1):
    r = np.random.default_rng(seed)
    n = int(seconds * SR); t = tt(n)
    x = r.standard_normal((n, 2)) * np.exp(-t / decay)[:, None]
    if flutter:  # periodic reflections inside a stone cylinder
        x *= (1 + 0.8 * (np.sin(2 * np.pi * t / flutter) > 0.6))[:, None]
    for c in range(2): x[:, c] = bp(x[:, c], lo, hi)
    return x / np.sqrt((x ** 2).sum() / 2)


WELL_IR = ir(3.0, 0.75, 60, 3500, flutter=0.047, seed=3)
ROOM_IR = ir(0.7, 0.12, 150, 5000, seed=5)


def reverb(sig, irr, wet=0.5, dry=1.0):
    out = np.stack([fftconvolve(sig, irr[:, 0]), fftconvolve(sig, irr[:, 1])], 1)
    d = np.zeros_like(out); d[: len(sig), 0] = sig; d[: len(sig), 1] = sig
    return d * dry + out * wet


# ---------------- sound objects ----------------
def knock(power=1.0, seed=0):
    """The series signature: iron lid struck from below. Low thump + metallic ring + deep well tail."""
    r = np.random.default_rng(seed)
    n = int(1.2 * SR); t = tt(n)
    f0 = 92 * (1 + 0.6 * np.exp(-t * 40))
    thump = np.sin(2 * np.pi * np.cumsum(f0) / SR) * np.exp(-t * 11) * 1.0
    click = bp(r.standard_normal(n), 600, 4000) * np.exp(-t * 90) * 0.6
    ring = sum(a * np.sin(2 * np.pi * f * t + r.random() * 6) * np.exp(-t * d)
               for f, a, d in [(312, .35, 9), (587, .3, 11), (1043, .25, 14), (1677, .18, 18), (2390, .12, 24), (3110, .07, 30)])
    dry = (thump + click + ring * 0.8) * power
    wet = reverb(dry, WELL_IR, wet=0.55, dry=0.9)
    return wet


def wind(n, seed, lo=150, hi=900, gust=0.25):
    r = np.random.default_rng(seed)
    x = r.standard_normal((n, 2))
    t = tt(n)
    mod = 0.55 + 0.45 * np.sin(2 * np.pi * 0.07 * t + seed) * np.sin(2 * np.pi * 0.13 * t)
    mod += gust * np.maximum(0, np.sin(2 * np.pi * 0.05 * t + 1.3 * seed)) ** 4
    for c in range(2):
        a = bp(x[:, c], lo, hi)
        b = bp(x[:, c], hi * 1.2, hi * 3) * 0.25 * mod  # whistle
        x[:, c] = (a + b) * mod
    return x / np.abs(x).max()


def engine(n):
    t = tt(n)
    f = 46 + 4 * np.sin(2 * np.pi * 0.2 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    hum = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)
    rumble = lp(rs.standard_normal(n), 220) * 2
    return lp(hum * 0.4 + rumble, 400) * 0.5


def footstep(seed):
    r = np.random.default_rng(seed); n = int(0.25 * SR); t = tt(n)
    grit = bp(r.standard_normal(n), 900, 5000) * np.exp(-t * 45) * (r.random(n) > 0.55)
    thud = lp(r.standard_normal(n), 250) * np.exp(-t * 30) * 3
    return grit * 0.5 + thud * 0.5


def creak(dur, f0, seed):
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n)
    f = f0 * (1 + 0.35 * np.sin(2 * np.pi * (1.5 + r.random()) * t))
    pulses = np.sin(2 * np.pi * np.cumsum(f) / SR)
    s = np.sign(pulses) * np.abs(pulses) ** 6  # stick-slip
    e = np.sin(np.pi * t / dur) ** 0.5
    return bp(s * e, 300, 3000) * 0.6


def paper(dur, seed):
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n)
    crack = r.standard_normal(n) * (r.random(n) > 0.985) * 6
    body = bp(r.standard_normal(n), 1500, 7000) * (0.3 + 0.7 * np.abs(np.sin(2 * np.pi * 1.7 * t)))
    return bp(crack + body * 0.4, 800, 9000) * np.sin(np.pi * t / dur) * 0.5


def door_slam():
    n = int(0.9 * SR); t = tt(n)
    thump = lp(rs.standard_normal(n), 300) * np.exp(-t * 18) * 3
    latch = bp(rs.standard_normal(n), 2000, 6000) * np.exp(-(t - 0.05).clip(0) * 60) * (t > 0.05)
    return thump + latch * 0.5


def breath(dur, inhale=False, seed=0):
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n)
    e = np.sin(np.pi * (t / dur) ** (0.5 if inhale else 1.4))
    return bp(r.standard_normal(n), 500 if inhale else 300, 3500 if inhale else 2200) * e * 0.35


def chain(seed, hits=5):
    r = np.random.default_rng(seed); out = np.zeros(int(1.2 * SR))
    for k in range(hits):
        n = int(0.35 * SR); t = tt(n)
        s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(2100 + r.random() * 900, 30), (3900 + r.random() * 1500, 45), (6100 + r.random() * 1000, 60)])
        i = int((0.05 + k * 0.13 + r.random() * 0.05) * SR)
        out[i:i + n] += s[: len(out) - i] * (0.3 + 0.5 * r.random())
    return out * 0.4


def oud_note(freq, dur=3.0, vel=1.0, seed=0):
    """Karplus-Strong pluck with a body resonance: oud-like."""
    r = np.random.default_rng(seed)
    n = int(dur * SR); period = int(SR / freq)
    buf = r.uniform(-1, 1, period) * vel
    buf = lp(np.concatenate([buf, buf]), 3500)[:period]
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % period]
        buf[i % period] = 0.5 * (buf[i % period] + buf[(i + 1) % period]) * 0.996
    body = bp(out, 90, 2500) + 0.3 * bp(out, 180, 320)
    t = tt(n)
    return body * np.minimum(1, t * 400) * np.exp(-t * 0.9)


def drone(n, freqs, seed=0):
    t = tt(n); r = np.random.default_rng(seed); x = np.zeros((n, 2))
    for f in freqs:
        for c in range(2):
            det = f * (1 + (r.random() - 0.5) * 0.004)
            saw = 2 * ((det * t + r.random()) % 1) - 1
            x[:, c] += saw * (0.6 + 0.4 * np.sin(2 * np.pi * 0.05 * t + r.random() * 6))
    for c in range(2): x[:, c] = lp(x[:, c], 700)
    return x / np.abs(x).max()


# ---------------- voices ----------------
def load_mp3(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def compress(x, thr=0.25, ratio=3.0):
    e = np.abs(x)
    a = np.exp(-1 / (0.005 * SR)); rel = np.exp(-1 / (0.12 * SR))
    env = np.zeros_like(e); v = 0.0
    for i in range(0, len(e), 32):  # block-wise follower is fast enough
        pk = e[i:i + 32].max()
        v = pk if pk > v else v * rel ** 32
        env[i:i + 32] = v
    g = np.where(env > thr, (thr + (env - thr) / ratio) / np.maximum(env, 1e-9), 1.0)
    return x * g


VO = [  # file, start, kind
    ('v01', 4.0, 'salem'), ('v02', 8.4, 'salem'), ('v03', 13.4, 'salem'), ('v04', 18.6, 'salem'),
    ('v05', 23.3, 'salem'), ('v06', 28.2, 'salem'), ('g07', 31.8, 'jad'), ('v08', 42.3, 'salem'),
    ('v09', 48.4, 'salem'), ('v10', 58.3, 'salem'),
]


def main():
    vo = Bus(); sfx = Bus(); amb = Bus(); mus = Bus()
    vo_mask = np.zeros(N)

    for name, at, kind in VO:
        x = load_mp3(os.path.join(HERE, 'audio', 'vo', name + '.mp3'))
        x = hp(x, 90)
        if kind == 'salem':
            x = compress(x / np.abs(x).max() * 0.8)
            x = x + 0.15 * bp(x, 3000, 5000)  # presence
            vo.add(x, at, 1.0)
        else:  # grandfather: a memory — darker, roomy
            x = lp(hp(x, 160), 4200)
            x = compress(x / np.abs(x).max() * 0.8)
            vo.add(reverb(x, ROOM_IR, wet=0.35, dry=0.9), at, 0.95)
        i = int(at * SR); vo_mask[i:i + len(x)] = 1

    # signature knocks
    for k, at in enumerate([0.35, 1.55, 2.75]): sfx.add(knock(1.0, k), at, 0.9)
    for k, at in enumerate([53.7, 54.9, 56.1]): sfx.add(knock(1.15, 10 + k), at, 1.0)
    sfx.add(knock(0.5, 20), 70.3, 0.35)
    # sub hit felt in the chest at the well knocks
    for at in [53.7, 54.9, 56.1]:
        n = int(0.8 * SR); t = tt(n)
        sfx.add(np.sin(2 * np.pi * 42 * t) * np.exp(-t * 6), at, 0.5)

    # shot 2: chain creak
    sfx.add(creak(1.4, 9, 1), 4.6, 0.25, -0.3)
    # shot 3-4: distant engine, then stop + car door
    n = int((16.2 - 7.5) * SR)
    eng = engine(n) * np.minimum(1, tt(n) / 1.5) * np.minimum(1, (n / SR - tt(n)) / 0.4)
    amb.add(eng, 7.5, 0.5, 0.1)
    sfx.add(door_slam(), 16.4, 0.55, 0.35)
    # shot 5: footsteps on stone, lantern handle creak
    for k in range(7): sfx.add(footstep(30 + k), 17.9 + k * 0.62, 0.45, -0.1 + 0.2 * (k % 2))
    sfx.add(creak(0.7, 14, 2), 19.4, 0.2, 0.4)
    # shot 7: paper rustle
    sfx.add(paper(2.4, 3), 28.0, 0.5, 0.1)
    sfx.add(paper(1.2, 4), 31.4, 0.35, 0.0)
    # shot 9: gust + shutter creaks
    sfx.add(creak(1.2, 6, 5), 37.9, 0.35, 0.5)
    sfx.add(creak(0.9, 7, 6), 39.6, 0.25, 0.5)
    # shot 10: footsteps out of the house
    for k in range(6): sfx.add(footstep(50 + k), 41.8 + k * 0.7, 0.35, 0.1 * (k % 2))
    # shot 11: breath vapor and chain touch
    sfx.add(breath(1.4, False, 1), 48.3, 0.5)
    sfx.add(chain(7), 49.6, 0.5, 0.2)
    sfx.add(breath(1.3, False, 2), 50.6, 0.45)
    # shot 13: gasp + trembling lantern
    sfx.add(breath(0.5, True, 3), 57.3, 0.8)
    sfx.add(chain(8, 9) * 0.5, 57.6, 0.4, 0.3)
    sfx.add(footstep(77), 57.75, 0.5)

    # ambience: night wind through the whole film with a gap of silence before the knocks
    w = wind(N, 1); w2 = wind(N, 2, 300, 1600, gust=0.6)
    wind_gain = env_points([(0, 0), (3.2, 0.0), (3.6, 0.35), (7.5, 0.35), (8, 0.55), (13, 0.5), (17.5, 0.35), (22.5, 0.12), (36.8, 0.12),
                            (37.5, 0.7), (39, 0.25), (41.5, 0.55), (47.5, 0.4), (50, 0.15), (52.6, 0.02), (53.6, 0.0),
                            (56.8, 0.0), (57.2, 0.25), (61.5, 0.6), (66.5, 0.6), (67.5, 0.0), (72, 0)])
    amb.L += w[:, 0] * wind_gain * 0.35 + w2[:, 0] * wind_gain * 0.12
    amb.R += w[:, 1] * wind_gain * 0.35 + w2[:, 1] * wind_gain * 0.12
    # room tone indoors
    room = lp(rs.standard_normal(N), 300) * env_points([(0, 0), (22.4, 0), (22.6, 0.05), (41.4, 0.05), (41.6, 0), (72, 0)])
    amb.L += room; amb.R += room

    # music: low drone (D + A) and sparse oud phrase in maqam hijaz
    d = drone(N, [73.42, 110.0, 146.83], 1)
    mus_gain = env_points([(0, 0), (3.4, 0), (6, 0.35), (21, 0.35), (22.5, 0.5), (36, 0.4), (37, 0.55), (48, 0.3),
                           (51.0, 0.0), (57.0, 0.0), (58.5, 0.25), (64, 0.3), (66.5, 0.0), (72, 0)])
    mus.L += d[:, 0] * mus_gain * 0.5; mus.R += d[:, 1] * mus_gain * 0.5
    # oud: D2 Eb2 F#2 G2 A2 Bb2 C3 D3
    D, Eb, Fs, G, A, Bb, C, D3 = 73.42, 77.78, 92.50, 98.0, 110.0, 116.54, 130.81, 146.83
    phrase = [(5.0, D3, 1.0), (6.1, C, .7), (6.8, Bb, .7), (7.6, A, .9),
              (12.5, A, .6), (13.2, Bb, .6), (13.9, A, .7), (14.8, Fs, .8),
              (22.7, D, 1.0),  # the single oud note as the majlis is revealed
              (25.5, Eb, .6), (26.2, D, .7),
              (33.0, G, .5), (34.2, Fs, .5), (35.4, Eb, .6), (36.4, D, .8),
              (42.0, A, .6), (43.0, Bb, .6), (44.0, A, .6), (45.4, G, .7), (46.6, Fs, .8),
              (59.2, D, .7), (61.0, Eb, .5), (62.0, D, .6), (63.8, D3, .5)]
    for k, (at, f, v) in enumerate(phrase):
        sig = oud_note(f, 3.2, v, k)
        mus.add(reverb(sig, ROOM_IR, wet=0.3), at, 0.55 * v, 0.15 * np.sin(k))

    # duck music & ambience under voice (smoothed mask)
    m = np.convolve(vo_mask, np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same')
    duck = 1 - m * (1 - db(-9))
    mus.L *= duck; mus.R *= duck
    amb_duck = 1 - m * (1 - db(-4))
    amb.L *= amb_duck; amb.R *= amb_duck

    mix = vo.stereo() * 1.0 + sfx.stereo() * 0.9 + amb.stereo() * 0.8 + mus.stereo() * 0.7
    mix /= np.abs(mix).max() * 1.12
    wavfile.write(os.path.join(HERE, 'audio', 'mix_raw.wav'), SR, mix.astype(np.float32))
    # stems for later editing
    for nm, b in [('vo', vo), ('sfx', sfx), ('amb', amb), ('music', mus)]:
        s = b.stereo(); s = s / max(1e-9, np.abs(s).max()) * 0.9
        wavfile.write(os.path.join(HERE, 'audio', f'stem_{nm}.wav'), SR, s.astype(np.float32))
    print('ok', mix.shape)


if __name__ == '__main__':
    main()
