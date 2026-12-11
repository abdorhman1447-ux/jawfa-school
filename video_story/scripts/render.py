"""Assemble the vertical story video: Ken Burns scenes + crossfades + period grade + Arabic captions + voice."""
import json, subprocess, re, os

ROOT = '/home/user/jawfa-school/video_story/'
B = ROOT + 'build/'
IMG = ROOT + 'images/final/'
W, H, FPS = 1080, 1920, 30
XF = 0.6  # crossfade seconds

segs = json.load(open(B + 'segments.json'))
timeline = json.load(open(B + 'timeline.json'))
total = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                       '-of', 'csv=p=0', B + 'voice.wav']).decode()) + 0.6

# scene -> first segment index (scene 7 starts mid-segment 9 at the word "قالت")
scene_first_seg = [0, 2, 4, 6, 7, 9, None, 10, 12, 13, 15, 16, 17, 18, 20, 22, 23, 24, 26, 28]
starts = []
for k, si in enumerate(scene_first_seg):
    if si is None:
        w = next(w for w in timeline if w['seg'] == 9 and w['text'].startswith('قالت'))
        starts.append(w['start'] - 0.15)
    else:
        starts.append(0.0 if si == 0 else segs[si]['new_start'])
ends = starts[1:] + [total]

# ---- per-scene clips with slow zoom / pan ----
moves = [
    ("1.00+0.10*t", "(iw-ow)/2", "(ih-oh)/2"),          # zoom in, centre
    ("1.10-0.10*t", "(iw-ow)/2", "(ih-oh)/2"),          # zoom out
    ("1.08", "(iw-ow)*t", "(ih-oh)/2"),                 # pan left->right
    ("1.08", "(iw-ow)*(1-t)", "(ih-oh)/2"),             # pan right->left
    ("1.00+0.10*t", "(iw-ow)/2", "(ih-oh)*0.35"),       # zoom in, upper
    ("1.08", "(iw-ow)/2", "(ih-oh)*(1-t)"),             # tilt up
]
clips = []
for k in range(20):
    dur = ends[k] - starts[k] + (XF if k < 19 else 0)
    z, x, y = moves[k % len(moves)]
    n = int(round(dur * FPS))
    # t in [0,1] across the clip; supersample for smooth sub-pixel motion
    sub = lambda e: e.replace('t', f'(n/{n})')
    zexpr = sub(z)
    vf = (f"scale={W*2}:{H*2}:force_original_aspect_ratio=increase,crop={W*2}:{H*2},"
          f"scale=w='{W*2}*({zexpr})':h='{H*2}*({zexpr})':eval=frame,"
          f"crop={W*2}:{H*2}:x='{sub(x)}':y='{sub(y)}',scale={W}:{H}:flags=lanczos,setsar=1,fps={FPS}")
    out = B + f'clip{k:02d}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-framerate', str(FPS), '-i', IMG + f'{k+1:02d}.png',
                    '-frames:v', str(n), '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16',
                    '-pix_fmt', 'yuv420p', out], check=True)
    clips.append((out, dur))
    print('clip', k + 1, round(starts[k], 2), round(dur, 2), flush=True)

# ---- captions (ASS) ----
FIX = {'وجاحت': 'ونجحت', 'الليات': 'الإبرة', 'اليوم': 'يوم', 'تنه': 'تحسبه', 'من--': 'من', 'لقت': 'لقيت',
       'وشهرة': 'وشهرته', 'هالمرة': 'هالمرأة', 'أبى': 'أبي', 'قدر': 'قدره'}
def clean(t):
    t = FIX.get(t, t)
    return t.replace('--', '').rstrip('.،,')

def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

lines = []
cur = []
for i, w in enumerate(timeline):
    cur.append(w)
    nxt = timeline[i + 1] if i + 1 < len(timeline) else None
    brk = (nxt is None or nxt['seg'] != w['seg'] or w['text'][-1:] in '.?!،,' or len(cur) >= 5
           or (nxt['start'] - w['end']) > 0.5)
    if brk:
        lines.append((cur[0]['start'], w['end'] + 0.12, ' '.join(clean(x['text']) for x in cur)))
        cur = []
# avoid overlaps
fixed = []
for j, (a, b, t) in enumerate(lines):
    if j + 1 < len(lines):
        b = min(b, lines[j + 1][0] - 0.02)
    fixed.append((a, b, t))

ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Noto Naskh Arabic,74,&H00FFFFFF,&H00FFFFFF,&H00101010,&H90000000,1,0,0,0,100,100,0,0,1,5,2,2,80,80,430,1
Style: Title,Noto Kufi Arabic,92,&H00E6F4FF,&H00FFFFFF,&H00101010,&H80000000,1,0,0,0,100,100,0,0,1,5,3,8,60,60,300,1
Style: Sub,Noto Naskh Arabic,48,&H00D8E8F0,&H00FFFFFF,&H00101010,&H80000000,0,0,0,0,100,100,0,0,1,3,2,8,60,60,430,1
Style: Credit,Noto Naskh Arabic,42,&H00D0E0E8,&H00FFFFFF,&H00101010,&H80000000,0,0,0,0,100,100,0,0,1,3,2,8,60,60,250,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ass += f"Dialogue: 1,{ts(0.2)},{ts(4.2)},Title,,0,0,0,,{{\\fad(500,600)}}لا تعرفه ولا يعرفها\n"
ass += f"Dialogue: 1,{ts(0.6)},{ts(4.2)},Sub,,0,0,0,,{{\\fad(500,600)}}قصة حقيقية — المدينة المنورة\n"
ass += (f"Dialogue: 1,{ts(total-9)},{ts(total)},Credit,,0,0,0,,{{\\fad(600,400)}}"
        f"الصوت: الشيخ عبدالله المخيلد — برنامج الأجاويد، قناة المجد\\Nالمشاهد تمثيلية مولّدة بالذكاء الاصطناعي\n")
for a, b, t in fixed:
    ass += f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{{\\fad(80,80)}}{t}\n"
open(B + 'captions.ass', 'w', encoding='utf-8').write(ass)

# ---- chain crossfades ----
inputs = []
for c, _ in clips:
    inputs += ['-i', c]
fc = []
prev = '[0:v]'
for k in range(1, 20):
    off = starts[k]
    lbl = f'[v{k}]'
    fc.append(f"{prev}[{k}:v]xfade=transition=fade:duration={XF}:offset={off:.3f}{lbl}")
    prev = lbl
# period look: warm, slightly faded, soft grain + vignette, then captions
fc.append(f"{prev}eq=saturation=0.88:contrast=0.97:gamma=1.02,"
          f"colorbalance=rs=0.04:gs=0.01:bs=-0.04:rm=0.03:bm=-0.03,"
          f"noise=alls=7:allf=t,vignette=PI/5,"
          f"fade=t=in:st=0:d=0.8,fade=t=out:st={total-1.0:.3f}:d=1.0,"
          f"ass={B}captions.ass:fontsdir=/usr/share/fonts/truetype/noto[vout]")
cmd = (['ffmpeg', '-v', 'error', '-y'] + inputs + ['-i', B + 'voice.wav', '-filter_complex', ';'.join(fc),
       '-map', '[vout]', '-map', '20:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
       '-c:a', 'aac', '-b:a', '192k', '-af', f'apad,afade=t=out:st={total-1.0:.3f}:d=1.0', '-t', f'{total:.3f}',
       '-movflags', '+faststart', ROOT + 'la_ta3rifuh.mp4'])
subprocess.run(cmd, check=True)
print('done', round(total, 2))
