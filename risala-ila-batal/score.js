// THE SCORE — «رسالة إلى بطل»: a student's letter to a soldier, read over realistic photos.
// The voiceover (assets/vo.mp3) drives every cut; song.js scores the same times.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const VW = node ? require('./words') : globalThis.VOWORDS;
  const { m, makeClock, makeChords } = MU;

  const FPS = 30, STYLE = 'flat';
  const FORMAT = U.pickFormat('9:16');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  const clock = makeClock({ bpm: 72, offset: 0 });
  const { T, BEAT } = clock;
  const VO_AT = 2.6;
  const clean = (w) => w.replace(/\.\.\./g, '').replace(/[«»]/g, '').replace(/[.،:]+$/, '');
  const words = VW.map((w) => ({ w: clean(w.w), raw: w.w, t: w.t + VO_AT, end: w.end + VO_AT }));
  const find = (txt, from = 0) => { for (let i = from; i < words.length; i++) if (words[i].w.startsWith(txt)) return i; throw new Error('no word ' + txt); };
  const at = (txt, from) => words[find(txt, from)].t;
  const DURATION = 52;

  // one photo per line of the letter; each shot starts a little before its first word
  const shots = [
    { img: 'assets/img/1-writing.jpg', t: 0, move: { from: { zoom: 1.18, x: 0.5, y: 0.45 }, to: { zoom: 1.02, x: 0.5, y: 0.5 } } },
    { img: 'assets/img/2-assembly.jpg', t: at('كل') - 0.3, move: { from: { zoom: 1.0, x: 0.5, y: 0.6 }, to: { zoom: 1.15, x: 0.5, y: 0.3 } } },
    { img: 'assets/img/3-border.jpg', t: at('وأنت') - 0.15, move: { from: { zoom: 1.2, x: 0.5, y: 0.35 }, to: { zoom: 1.05, x: 0.5, y: 0.45 } } },
    { img: 'assets/img/4-gate.jpg', t: at('نحمل') - 0.2, move: { from: { zoom: 1.05, x: 0.5, y: 0.5 }, to: { zoom: 1.2, x: 0.5, y: 0.45 } } },
    { img: 'assets/img/5-drawing.jpg', t: at('اليوم') - 0.25, move: { from: { zoom: 1.0, x: 0.5, y: 0.6 }, to: { zoom: 1.25, x: 0.45, y: 0.5 } } },
    { img: 'assets/img/6-wall.jpg', t: at('وكتبت') - 0.2, move: { from: { zoom: 1.15, x: 0.6, y: 0.4 }, to: { zoom: 1.02, x: 0.5, y: 0.5 } } },
    { img: 'assets/img/7-family.jpg', t: at('إلى', 55) - 0.2, move: { from: { zoom: 1.02, x: 0.5, y: 0.5 }, to: { zoom: 1.2, x: 0.45, y: 0.45 } } },
    { img: 'assets/img/8-letter.jpg', t: at('أعد') - 0.2, move: { from: { zoom: 1.0, x: 0.5, y: 0.55 }, to: { zoom: 1.28, x: 0.5, y: 0.35 } } },
    { img: 'assets/img/9-salute.jpg', t: at('شكر', 75) - 0.25, move: { from: { zoom: 1.25, x: 0.5, y: 0.5 }, to: { zoom: 1.0, x: 0.5, y: 0.5 } } },
  ];
  shots.forEach((s, i) => (s.end = i < shots.length - 1 ? shots[i + 1].t : DURATION));
  const XF = 0.7; // crossfade length
  const ev = { title: 0.4, voEnd: words[words.length - 1].end, endCard: words[words.length - 1].end + 0.6, yamal: at('يامال') };

  // subtitles: one sentence at a time, cut at punctuation
  const subtitles = [];
  let cur = [];
  const flush = () => { if (cur.length) subtitles.push({ t: cur[0].t - 0.05, end: cur[cur.length - 1].end + 0.3, text: cur.map((w) => w.w).join(' ') }); cur = []; };
  words.forEach((w) => { cur.push(w); if (/[.،:]$|\.\.\.$/.test(w.raw) || cur.length >= 6) flush(); });
  flush();
  for (let i = 0; i < subtitles.length - 1; i++) subtitles[i].end = Math.min(subtitles[i].end, subtitles[i + 1].t - 0.02);

  const prog = ['F', 'C', 'Dm', 'Bb'];
  const list = []; for (let b = 0; b < 17; b++) list.push([b, 0, 4, prog[b % 4]]);
  const { chords, chordAt } = makeChords(clock, {
    F: { notes: ['F3', 'A3', 'C4'], bass: 'F1' }, C: { notes: ['E3', 'G3', 'C4'], bass: 'C2' },
    Dm: { notes: ['D3', 'F3', 'A3'], bass: 'D2' }, Bb: { notes: ['D3', 'F3', 'Bb3'], bass: 'Bb1' },
  }, list);

  const markers = { title: ev.title, endCard: ev.endCard };
  shots.forEach((s, i) => (markers['shot' + (i + 1)] = s.t));
  const SCORE = { FPS, STYLE, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, m, chords, chordAt, VO_AT, words, shots, XF, ev, subtitles, markers, S: { all: [0, DURATION] } };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
