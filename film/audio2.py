"""Procedural sound design + mix for «البئر المقفلة» episode 2 («العم عايض»).
Reuses the synth library of audio.py; only the voices come from ElevenLabs.
Output: ep2/mix_raw.wav (float, stereo 48 kHz). Loudness is normalized after by ffmpeg.
"""
import os
import numpy as np
from scipy.io import wavfile
import audio as A

A.DUR = 70.0
A.N = int(A.SR * A.DUR)
SR, N = A.SR, A.N
HERE = A.HERE
tt, bp, lp, hp, db = A.tt, A.bp, A.lp, A.hp, A.db
rs = np.random.default_rng(11)


def bird(seed):
    """a short mountain-bird phrase: 2-5 frequency-swept chirps"""
    r = np.random.default_rng(seed); out = np.zeros(int(1.4 * SR)); pos = 0
    for k in range(r.integers(2, 6)):
        d = 0.05 + r.random() * 0.09; n = int(d * SR); t = tt(n)
        f0 = 2600 + r.random() * 1800; sweep = (r.random() - 0.3) * 2500
        f = f0 + sweep * t / d + 180 * np.sin(2 * np.pi * 38 * t)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2
        if pos + n > len(out): break
        out[pos:pos + n] += s; pos += n + int((0.03 + r.random() * 0.1) * SR)
    return out * 0.25


def pour(dur):
    n = int(dur * SR); t = tt(n)
    bub = rs.standard_normal(n) * (rs.random(n) > 0.995) * 4
    body = bp(rs.standard_normal(n), 400, 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))
    e = np.minimum(1, t / 0.15) * np.minimum(1, (dur - t) / 0.3)
    return bp(bub, 600, 3000) * 0.4 + body * 0.25 * e


def cane_tap(seed):
    r = np.random.default_rng(seed); n = int(0.3 * SR); t = tt(n)
    tick = bp(r.standard_normal(n), 1200, 5000) * np.exp(-t * 80)
    wood = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 40) for f in (610, 1340, 2200))
    return tick * 0.6 + wood * 0.25


def hollow_knock(seed):
    """knuckles on a wooden false bottom: a short boxy resonance"""
    r = np.random.default_rng(seed); n = int(0.6 * SR); t = tt(n)
    knock = bp(r.standard_normal(n), 300, 3000) * np.exp(-t * 120)
    box = sum(a * np.sin(2 * np.pi * f * t + r.random() * 6) * np.exp(-t * d) for f, a, d in [(180, 1, 14), (395, .6, 18), (720, .35, 26)])
    return knock * 0.6 + box * 0.5


def clink(seed, f=2900):
    r = np.random.default_rng(seed); n = int(0.8 * SR); t = tt(n)
    return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d) for k, a, d in [(1, 1, 7), (2.7, .5, 11), (5.1, .25, 16)]) * 0.25 + \
        bp(r.standard_normal(n), 3000, 8000) * np.exp(-t * 200) * 0.3


def giggle():
    """a muffled child giggle made of short voiced bursts"""
    out = np.zeros(int(1.2 * SR))
    for k in range(5):
        d = 0.09; n = int(d * SR); t = tt(n)
        f = 420 - k * 18 + 60 * np.sin(np.pi * t / d)
        src = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) + 0.3 * rs.standard_normal(n)
        s = (bp(src, 600, 1100) + 0.6 * bp(src, 1700, 2600)) * np.sin(np.pi * t / d)
        i = int(k * 0.14 * SR); out[i:i + n] += s
    return out * 0.35


def low_hit():
    n = int(3.0 * SR); t = tt(n)
    f = 38 + 30 * np.exp(-t * 6)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    noise = lp(rs.standard_normal(n), 500) * np.exp(-t * 4) * 0.5
    return A.reverb(sub + noise, A.WELL_IR, wet=0.4)


def whoosh(dur):
    n = int(dur * SR); t = tt(n)
    return bp(rs.standard_normal(n), 300, 2500) * np.sin(np.pi * (t / dur) ** 2) * 0.4


VO = [  # file, start, kind
    ('s01', 2.6, 'salem'), ('s02', 11.6, 'salem'), ('u01', 20.6, 'uncle'), ('u02', 26.6, 'uncle'),
    ('s03', 34.6, 'salem'), ('f01', 41.6, 'fahd'), ('s04', 46.3, 'salem'), ('s05', 53.5, 'salem'),
    ('s06', 57.5, 'salem'), ('f02', 61.3, 'fahd'),
]


def main():
    vo, sfx, amb, mus = A.Bus(), A.Bus(), A.Bus(), A.Bus()
    vo_mask = np.zeros(N)
    for name, at, kind in VO:
        x = A.load_mp3(os.path.join(HERE, 'ep2', 'vo', name + '.mp3'))
        x = hp(x, 90 if kind != 'fahd' else 140)
        x = A.compress(x / np.abs(x).max() * 0.8)
        if kind == 'salem':
            x = x + 0.15 * bp(x, 3000, 5000)
            vo.add(x, at, 1.0)
        elif kind == 'uncle':  # outdoors, close and dry, a touch warmer
            x = x + 0.2 * lp(x, 250)
            vo.add(A.reverb(x, A.ROOM_IR, wet=0.12), at, 0.95, -0.1)
        else:  # Fahd: a bit away from mic, outdoor air
            vo.add(A.reverb(x, A.ROOM_IR, wet=0.18), at, 0.85, 0.15)
        i = int(at * SR); vo_mask[i:i + len(x)] = 1

    # shot 1: two irregular knocks over the reminder
    sfx.add(A.knock(1.0, 1), 0.4, 0.9)
    sfx.add(A.knock(0.9, 2), 1.25, 0.8)
    # shot 2: dawn breath of a sleepless night
    sfx.add(A.breath(1.6, False, 4), 2.1, 0.35)
    # shot 3: morning — rooster-less, but birds and breeze carry it
    # shot 4: coffee pour + finjan set down
    sfx.add(pour(2.4), 12.3, 0.45, -0.2)
    sfx.add(clink(3, 2200), 15.0, 0.25, -0.2)
    # shot 5: paper handed over
    sfx.add(A.paper(2.2, 21), 16.6, 0.5, 0.1)
    sfx.add(A.paper(1.0, 22), 19.3, 0.3)
    # shot 6: paper trembling quietly
    sfx.add(A.paper(3.2, 23) * 0.5, 21.0, 0.3)
    # shot 8: cane taps and slow steps into the house
    for k in range(5):
        sfx.add(cane_tap(40 + k), 30.3 + k * 0.72, 0.45, 0.15)
        sfx.add(A.footstep(60 + k), 30.6 + k * 0.72, 0.3)
    # shot 9: door slam (with shake in picture)
    sfx.add(A.door_slam(), 34.15, 0.85)
    sfx.add(A.reverb(A.door_slam() * 0.3, A.ROOM_IR, wet=0.8, dry=0), 34.2, 0.4)
    # shot 10: Fahd's giggle
    sfx.add(giggle(), 38.1, 0.45, 0.3)
    # shot 11: running feet
    for k in range(10): sfx.add(A.footstep(80 + k), 41.2 + k * 0.33, 0.12 + 0.03 * k, 0.3 - 0.05 * k)
    # shot 12: chest hinge creak
    sfx.add(A.creak(1.0, 11, 9), 46.0, 0.3, -0.2)
    # shot 13: hollow knocks
    for k, at in enumerate([50.6, 51.0, 51.55]): sfx.add(hollow_knock(k), at, 0.8)
    # shot 14: false bottom lifts; key slides
    sfx.add(A.creak(0.8, 16, 12), 52.9, 0.35)
    sfx.add(clink(7), 54.2, 0.35, 0.1)
    # shot 15: key against the lock
    sfx.add(clink(8, 3400), 58.4, 0.4, 0.2)
    sfx.add(A.chain(9, 3), 58.6, 0.3, 0.2)
    # shot 16: glint shimmer
    n = int(1.6 * SR); t = tt(n)
    sfx.add(sum(np.sin(2 * np.pi * f * t) for f in (3520, 4400, 5280)) * np.sin(np.pi * t / 1.6) ** 2 * 0.05, 62.0, 0.5)
    # shot 17: whoosh into the fortress + low hit
    sfx.add(whoosh(0.9), 64.2, 0.5)
    sfx.add(low_hit(), 65.0, 0.8)
    # shot 18: one distant knock
    sfx.add(A.knock(0.45, 30), 69.0, 0.35)

    # ambience: daytime breeze + birds (outdoors), room tone (indoors)
    w = A.wind(N, 5, 200, 1200, gust=0.15)
    out_gain = A.env_points([(0, 0), (2.0, 0), (2.2, 0.06), (5.8, 0.06), (6.2, 0.35), (16, 0.3), (16.2, 0.18), (30, 0.25), (34.1, 0.25),
                             (34.2, 0.05), (36.9, 0.05), (37.1, 0.3), (46, 0.3), (46.2, 0.0), (65, 0), (65.2, 0.4), (67.8, 0.4), (68, 0), (70, 0)])
    amb.L += w[:, 0] * out_gain * 0.35; amb.R += w[:, 1] * out_gain * 0.35
    birds = A.Bus(); r = np.random.default_rng(3); tb = 6.2
    while tb < 45:
        birds.add(bird(int(r.integers(1e6))), tb, 0.5 + 0.5 * r.random(), r.uniform(-0.8, 0.8)); tb += 0.8 + r.random() * 2.2
    bg = A.env_points([(0, 0), (6, 0), (6.5, 1), (29.8, 0.8), (30, 0.4), (34.1, 0.4), (34.2, 0.1), (36.9, 0.1), (37.1, 0.9), (46, 0.9), (46.3, 0), (70, 0)])
    amb.L += birds.L * bg; amb.R += birds.R * bg
    room = lp(rs.standard_normal(N), 300) * A.env_points([(0, 0), (2, 0.06), (6, 0.06), (6.2, 0), (46, 0), (46.2, 0.06), (64.8, 0.06), (65, 0), (70, 0)])
    amb.L += room; amb.R += room

    # music: hijaz drone + oud, paused at the discovery (53–57) then rising
    d = A.drone(N, [73.42, 110.0, 146.83], 4)
    mus_gain = A.env_points([(0, 0), (2.0, 0), (3.5, 0.25), (6, 0.35), (20, 0.35), (21, 0.5), (30, 0.4), (34.1, 0.0), (36.8, 0.0),
                             (37.5, 0.25), (50, 0.3), (52.8, 0.0), (57.0, 0.0), (58, 0.35), (64.5, 0.6), (67.5, 0.0), (70, 0)])
    mus.L += d[:, 0] * mus_gain * 0.5; mus.R += d[:, 1] * mus_gain * 0.5
    D, Eb, Fs, G, A2, Bb, C, D3 = 73.42, 77.78, 92.50, 98.0, 110.0, 116.54, 130.81, 146.83
    phrase = [(3.2, D, .8), (6.5, A2, .8), (7.3, Bb, .6), (8.1, A2, .7), (9.2, G, .7), (10.2, Fs, .8),
              (17.0, D3, .6), (18.0, C, .5), (18.9, Bb, .6), (20.1, A2, .8),
              (24.5, Eb, .6), (25.3, D, .7),
              (38.0, G, .5), (38.6, A2, .5), (39.2, Bb, .6), (40.4, A2, .6),
              (47.5, Fs, .6), (48.5, G, .5), (49.6, Fs, .6),
              (57.8, D, .8), (59.6, Eb, .6), (61.2, Fs, .7), (62.4, G, .7), (63.4, A2, .8), (64.2, D3, .9)]
    for k, (at, f, v) in enumerate(phrase):
        mus.add(A.reverb(A.oud_note(f, 3.2, v, 100 + k), A.ROOM_IR, wet=0.3), at, 0.55 * v, 0.15 * np.sin(k))

    m = np.convolve(vo_mask, np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same')
    duck = 1 - m * (1 - db(-9)); amb_duck = 1 - m * (1 - db(-4))
    mus.L *= duck; mus.R *= duck; amb.L *= amb_duck; amb.R *= amb_duck

    mix = vo.stereo() * 1.0 + sfx.stereo() * 0.9 + amb.stereo() * 0.8 + mus.stereo() * 0.7
    mix /= np.abs(mix).max() * 1.12
    out = os.path.join(HERE, 'ep2')
    wavfile.write(os.path.join(out, 'mix_raw.wav'), SR, mix.astype(np.float32))
    print('ok', mix.shape)


if __name__ == '__main__':
    main()
