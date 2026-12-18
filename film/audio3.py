"""Procedural sound design + mix for «البئر المقفلة» episode 3 («الحصن»).
Reuses the synth library of audio.py (and a few sounds of audio2.py); only the voices come from ElevenLabs.
Output: ep3/mix_raw.wav (float, stereo 48 kHz). Loudness is normalized after by ffmpeg.
"""
import os
import numpy as np
from scipy.io import wavfile
import audio as A

import audio2 as B  # (bird, clink, low_hit, whoosh); importing it sets A.DUR to 70, so set ours after
A.DUR = 75.0
A.N = int(A.SR * A.DUR)

SR, N = A.SR, A.N
HERE = A.HERE
tt, bp, lp, hp, db = A.tt, A.bp, A.lp, A.hp, A.db
rs = np.random.default_rng(31)


def stone_scrape(dur, seed):
    """a stone block dragged out of its niche: gritty, low, uneven"""
    r = np.random.default_rng(seed); n = int(dur * SR); t = tt(n)
    grit = bp(r.standard_normal(n), 150, 1800) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 7 * t + r.random() * 6)))
    jitter = (r.random(n) > 0.997) * r.standard_normal(n) * 6
    e = np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2)
    return (grit * 0.5 + bp(jitter, 800, 4000) * 0.3) * e


def stone_thud():
    n = int(1.6 * SR); t = tt(n)
    f = 55 + 40 * np.exp(-t * 18)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    dust = bp(rs.standard_normal(n), 300, 3000) * np.exp(-t * 25) * 0.4
    return A.reverb(body + dust, A.ROOM_IR, wet=0.45)


def key_click(seed, f=1900):
    r = np.random.default_rng(seed); n = int(0.25 * SR); t = tt(n)
    click = bp(r.standard_normal(n), 2000, 7000) * np.exp(-t * 160)
    ring = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d) for k, a, d in [(1, 1, 30), (2.4, .5, 45)])
    return click * 0.6 + ring * 0.25


def note_slap(seed):
    """a banknote landing on a wooden table"""
    r = np.random.default_rng(seed); n = int(0.3 * SR); t = tt(n)
    return bp(r.standard_normal(n), 900, 6000) * np.exp(-t * 60) * 0.5 + np.pad(A.paper(0.25, seed), (0, n))[:n] * 0.3


def flies(n, seed):
    r = np.random.default_rng(seed); t = tt(n); out = np.zeros(n)
    for k in range(3):
        f = 180 + 40 * k + 25 * np.sin(2 * np.pi * (0.3 + 0.2 * k) * t + r.random() * 6)
        out += np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.2 + 0.13 * k) * t + k)) ** 2
    return bp(out, 200, 1400) * 0.05


def crickets(n, seed):
    r = np.random.default_rng(seed); t = tt(n); out = np.zeros(n)
    for k in range(4):
        f = 4200 + r.random() * 900; rate = 14 + r.random() * 6
        gate = (np.sin(2 * np.pi * rate * t + r.random() * 6) > 0.4) * (np.sin(2 * np.pi * (0.35 + 0.2 * r.random()) * t + r.random() * 6) > -0.2)
        out += np.sin(2 * np.pi * f * t) * lp(gate.astype(float), 300) * (0.4 + 0.6 * r.random())
    return out * 0.05


VO = [  # file, start, kind
    ('s01', 1.6, 'salem'), ('f01', 8.0, 'fahd'), ('s02', 12.4, 'salem'), ('s03', 18.2, 'salem'),
    ('s04', 38.6, 'salem_in'), ('g01', 42.8, 'grand'), ('g02', 50.8, 'grand'), ('f02', 65.5, 'fahd_whisper'),
]


def main():
    vo, sfx, amb, mus = A.Bus(), A.Bus(), A.Bus(), A.Bus()
    vo_mask = np.zeros(N)
    for name, at, kind in VO:
        x = A.load_mp3(os.path.join(HERE, 'ep3', 'vo', name + '.mp3'))
        x = hp(x, 140 if kind.startswith('fahd') else 90)
        x = A.compress(x / np.abs(x).max() * 0.8)
        if kind == 'salem':  # outdoors on the mountain
            vo.add(A.reverb(x + 0.15 * bp(x, 3000, 5000), A.ROOM_IR, wet=0.08), at, 1.0, -0.05)
        elif kind == 'salem_in':  # inside the stone hall
            vo.add(A.reverb(x, A.ROOM_IR, wet=0.3), at, 0.95)
        elif kind == 'grand':  # the diary read as a memory: warm, distant, a little old-radio
            x = bp(x, 160, 5200) + 0.25 * lp(x, 300)
            vo.add(A.reverb(x, A.WELL_IR, wet=0.22), at, 0.95)
        elif kind == 'fahd':
            vo.add(A.reverb(x, A.ROOM_IR, wet=0.15), at, 0.85, 0.15)
        else:  # urgent whisper at the night window
            vo.add(A.reverb(x, A.ROOM_IR, wet=0.2), at, 0.9, 0.2)
        i = int(at * SR); vo_mask[i:i + len(x)] = 1

    # shot 1: aerial reveal of the fort — a low hit under the title
    sfx.add(B.whoosh(1.4), 1.3, 0.35)
    sfx.add(B.low_hit(), 2.5, 0.55)
    # shot 2: footsteps on rock, two walkers
    for k in range(22):
        sfx.add(A.footstep(200 + k), 7.2 + k * 0.4, 0.22, -0.15)
        if k < 20: sfx.add(A.footstep(300 + k), 7.4 + k * 0.42, 0.15, 0.2)
    # shot 3: wind on the gate; a hand on the old wood
    sfx.add(A.knock(0.35, 41), 20.6, 0.2)
    # shot 4: heavy double door groans open
    sfx.add(A.creak(2.2, 9, 51), 22.3, 0.55, -0.25)
    sfx.add(A.creak(1.8, 12, 52), 22.9, 0.45, 0.25)
    sfx.add(A.reverb(A.door_slam() * 0.25, A.ROOM_IR, wet=0.9, dry=0), 24.6, 0.4)
    # shot 5: the stone plug slides out, falls
    sfx.add(stone_scrape(1.4, 61), 27.9, 0.55)
    sfx.add(stone_thud(), 29.4, 0.8)
    # shot 6: the key turns; the lid opens
    for k, at in enumerate([33.95, 34.25, 34.5]): sfx.add(key_click(70 + k, 1700 + 300 * k), at, 0.6)
    sfx.add(A.creak(1.4, 14, 73), 35.1, 0.45)
    # shot 7: pages
    sfx.add(A.paper(1.6, 81), 37.3, 0.45)
    sfx.add(A.paper(0.9, 82), 40.4, 0.3)
    # shot 9: banknotes slapped down one by one
    for i in range(7): sfx.add(note_slap(90 + i), 50.95 + i * 0.75, 0.55, 0.1 * np.sin(i))
    # shot 10: page turn at dusk
    sfx.add(A.paper(1.4, 99), 58.8, 0.5)
    # shot 11: a distant dog, the lantern swinging (creak), a breath
    sfx.add(A.creak(0.6, 22, 101) * 0.4, 63.2, 0.2, -0.3)
    sfx.add(A.breath(1.2, True, 7), 64.4, 0.3)
    # shot 12: end card — one knock from below
    sfx.add(A.knock(0.6, 120), 72.6, 0.5)

    # ambience
    w = A.wind(N, 9, 180, 1100, gust=0.3)
    wind_gain = A.env_points([(0, 0.25), (7, 0.4), (16, 0.4), (16.2, 0.3), (22, 0.3), (22.6, 0.08), (37, 0.08), (37.2, 0.02),
                              (42, 0.02), (42.5, 0.35), (50, 0.35), (50.2, 0.05), (61, 0.05), (61.5, 0.15), (71, 0.12), (71.5, 0), (75, 0)])
    amb.L += w[:, 0] * wind_gain * 0.35; amb.R += w[:, 1] * wind_gain * 0.35
    birds = A.Bus(); r = np.random.default_rng(5); tb = 3.0
    while tb < 21:
        birds.add(B.bird(int(r.integers(1e6))), tb, 0.3 + 0.4 * r.random(), r.uniform(-0.8, 0.8)); tb += 1.2 + r.random() * 2.5
    amb.L += birds.L; amb.R += birds.R
    fl = flies(N, 3) * A.env_points([(0, 0), (42.5, 0), (43.5, 1), (49.5, 1), (50, 0), (75, 0)])
    amb.L += fl; amb.R += fl * 0.8
    cr = crickets(N, 4) * A.env_points([(0, 0), (61, 0), (62, 1), (70.5, 1), (71, 0), (75, 0)])
    amb.L += cr; amb.R += np.roll(cr, 900)
    room = lp(rs.standard_normal(N), 300) * A.env_points([(0, 0), (22.4, 0), (22.8, 0.06), (42, 0.06), (42.2, 0), (50, 0), (50.2, 0.04), (61, 0.04), (61.2, 0), (75, 0)])
    amb.L += room; amb.R += room

    # music: hijaz drone + oud; a sepia lament for the drought flashback; pause before the final whisper
    d = A.drone(N, [73.42, 110.0, 146.83], 6)
    mus_gain = A.env_points([(0, 0.0), (1.0, 0.35), (6.5, 0.45), (8, 0.3), (22, 0.3), (26, 0.4), (29.3, 0.0), (33.8, 0.0), (35.2, 0.4),
                             (42, 0.5), (57, 0.45), (61, 0.3), (64.8, 0.0), (68.5, 0.0), (69, 0.5), (71, 0.6), (72.4, 0.0), (75, 0)])
    mus.L += d[:, 0] * mus_gain * 0.5; mus.R += d[:, 1] * mus_gain * 0.5
    D, Eb, Fs, G, A2, Bb, C, D3 = 73.42, 77.78, 92.50, 98.0, 110.0, 116.54, 130.81, 146.83
    phrase = [(1.4, D, .9), (2.6, A2, .8), (3.6, Bb, .7), (4.6, A2, .7), (5.8, D3, .8),
              (16.5, G, .6), (17.4, Fs, .6), (18.6, Eb, .6), (19.8, D, .7),
              (35.6, D, .6), (36.5, Eb, .6), (37.5, Fs, .7),
              (42.6, D3, .7), (43.6, C, .6), (44.6, Bb, .7), (46.0, A2, .8), (47.4, G, .6), (48.6, Fs, .7),
              (52.0, Eb, .6), (53.4, D, .7), (55.0, Eb, .6), (56.2, D, .8),
              (59.0, A2, .6), (60.2, G, .6),
              (69.0, D, .9), (69.7, Eb, .8), (70.4, Fs, .8), (71.1, G, .9), (71.8, A2, 1.0)]
    for k, (at, f, v) in enumerate(phrase):
        mus.add(A.reverb(A.oud_note(f, 3.2, v, 300 + k), A.ROOM_IR, wet=0.3), at, 0.55 * v, 0.15 * np.sin(k))

    m = np.convolve(vo_mask, np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same')
    duck = 1 - m * (1 - db(-9)); amb_duck = 1 - m * (1 - db(-4))
    mus.L *= duck; mus.R *= duck; amb.L *= amb_duck; amb.R *= amb_duck

    mix = vo.stereo() * 1.0 + sfx.stereo() * 0.9 + amb.stereo() * 0.8 + mus.stereo() * 0.7
    mix /= np.abs(mix).max() * 1.12
    out = os.path.join(HERE, 'ep3')
    wavfile.write(os.path.join(out, 'mix_raw.wav'), SR, mix.astype(np.float32))
    print('ok', mix.shape)


if __name__ == '__main__':
    main()
