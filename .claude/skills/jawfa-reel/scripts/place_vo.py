#!/usr/bin/env python3
"""Place the user's own voice recording on a reel's timeline.

    python3 place_vo.py <film_dir> <recording.(wav|mp3|m4a|ogg)>

Reads  <film>/vo_lines.json   [{"t": start_seconds, "text": "..."}, ...]  (one entry per line)
       <film>/film.json       duration
Writes <film>/audio/vo.wav    (mix.mjs ducks the music under it)

The recording is one take with a short pause (~0.5-1 s) between lines. It is split at silences into
exactly as many phrases as vo_lines.json has lines; each phrase is placed at its line's start time.
A phrase longer than its slot is sped up (at most 1.15x) and reported; if still too long, it is
reported so the script line (or the scene timing) can be fixed instead of rushing the voice.
Needs only ffmpeg/ffprobe.
"""
import json, re, subprocess, sys
from pathlib import Path

MAX_TEMPO = 1.15
GAP_AFTER = 0.08  # silence kept between a phrase's end and the next line


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def duration(path):
    return float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)]).stdout)


def speech_segments(path, noise_db, min_gap):
    err = run(['ffmpeg', '-hide_banner', '-i', str(path), '-af', f'silencedetect=noise={noise_db}dB:d={min_gap}', '-f', 'null', '-']).stderr
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    total = duration(path)
    segs, cur = [], 0.0
    for s, e in zip(starts, ends + [total] * (len(starts) - len(ends))):
        if s - cur > 0.15:
            segs.append((cur, s))
        cur = e
    if total - cur > 0.15:
        segs.append((cur, total))
    return segs


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    film, rec = Path(sys.argv[1]), Path(sys.argv[2])
    lines = json.loads((film / 'vo_lines.json').read_text())
    dur = float(json.loads((film / 'film.json').read_text())['duration'])
    n = len(lines)

    segs = None
    for noise in (-35, -40, -30):
        for gap in (0.6, 0.5, 0.4, 0.3, 0.25, 0.8):
            s = speech_segments(rec, noise, gap)
            if len(s) == n:
                segs = s
                break
        if segs:
            break
    if not segs:
        s = speech_segments(rec, -35, 0.4)
        print(f'found {len(s)} phrases, expected {n}. Phrases (s): ' + ', '.join(f'{a:.2f}-{b:.2f}' for a, b in s))
        sys.exit('Ask for a take with a clear pause (~1 s) between lines, or split it by hand.')

    inputs, chains, report = [], [], []
    for i, ((a, b), line) in enumerate(zip(segs, lines)):
        a, b = max(0.0, a - 0.05), b + 0.05
        length = b - a
        nxt = lines[i + 1]['t'] if i + 1 < n else dur - 0.3
        slot = nxt - line['t'] - GAP_AFTER
        tempo = 1.0
        if length > slot:
            tempo = min(MAX_TEMPO, length / slot)
        out_len = length / tempo
        flag = '' if out_len <= slot + 1e-3 else f'  TOO LONG by {out_len - slot:.2f}s: shorten the line or move the next scene'
        report.append(f'{i + 1}. at {line["t"]:6.2f}s  {length:.2f}s' + (f' x{tempo:.2f}' if tempo > 1 else '') + f'  (slot {slot:.2f}s){flag}  {line["text"]}')
        ms = int(round(line['t'] * 1000))
        inputs += ['-ss', f'{a:.3f}', '-t', f'{length:.3f}', '-i', str(rec)]
        chains.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.02,afade=t=out:st={length - 0.04:.3f}:d=0.04'
                      + (f',atempo={tempo:.4f}' if tempo > 1 else '') + f',adelay={ms}|{ms}[p{i}]')
    graph = ';'.join(chains) + ';' + ''.join(f'[p{i}]' for i in range(n)) + \
        f'amix=inputs={n}:normalize=0,highpass=f=80,apad=whole_dur={dur},atrim=0:{dur}[vo]'
    out = film / 'audio' / 'vo.wav'
    out.parent.mkdir(parents=True, exist_ok=True)
    r = run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *inputs, '-filter_complex', graph, '-map', '[vo]', str(out)])
    if r.returncode:
        sys.exit(r.stderr)
    print('\n'.join(report))
    print(f'-> {out}')


if __name__ == '__main__':
    main()
