// THE SONG — a calm, proud orchestral bed under the Arabic voiceover, with a sound on every
// visual hit from score.js. Writes out/music.wav (voice included).
const path = require('path');
const { SR, Bus, reverb } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const sc = require('./score');
const { DURATION, m, ev, BEAT } = sc;

const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const pad = bus(), str = bus(), keys = bus(), perc = bus(), fx = bus(), verb = bus();

// ---------- harmony: pads + strings, one chord per bar ----------
for (const c of sc.chords) {
  if (c.t0 >= DURATION - 1) continue;
  const dur = Math.min(c.t1, DURATION - 0.5) - c.t0;
  for (const n of c.notes) { const p = I.padNote(n, dur, { cutoff: 1300, attack: 0.8, release: 1.6 }); pad.addStereo(p.L, p.R, c.t0, 0.08); }
  const s = I.strings(c.bass + 24, dur, { attack: 0.9, release: 1.2, bright: 0.6, seed: Math.round(c.t0) });
  str.addStereo(s.L, s.R, c.t0, 0.12);
  const lo = I.strings(c.bass + 12, dur, { attack: 1.2, release: 1.4, bright: 0.4, seed: 7 + Math.round(c.t0) });
  str.addStereo(lo.L, lo.R, c.t0, 0.1);
}
// a soft heartbeat pulse on beats 1 and 3 once the story starts (not in the title or the ending)
for (let t = sc.ev.goal; t < sc.ev.thanks - 0.2; t += BEAT * 2) perc.addMono(I.thud(70, 0.12), t, 0.25);

// ---------- hits, each tied to an event in the score ----------
const tim = (t, note, g) => { const x = I.timpani(m(note)); perc.addMono(x, t, g); verb.addMono(x, t, 0.2); };
tim(ev.title, 'C2', 0.9); fx.addMono(I.subBoom(1.8), ev.title, 0.35);
fx.addMono(I.noiseSweep(1.2, 300, 5000, { pink: true, shape: (x) => x * x }), ev.title - 1.2, 0.2); // riser into the title
for (const t of sc.cuts) fx.addMono(I.noiseSweep(0.45, 4000, 600, { pink: true }), t - 0.2, 0.18); // whoosh on each cut
// the letter flies from the student to the soldier and lands with a glass chime
fx.addMono(I.noiseSweep(ev.letterArrive - ev.letterSend, 800, 3000, { pink: true }), ev.letterSend, 0.08);
{ const g = I.glass(3); keys.addMono(g, ev.letterArrive, 0.35); verb.addMono(g, ev.letterArrive, 0.3); }
// the five stages climb a scale
['C5', 'D5', 'E5', 'G5', 'C6'].forEach((n, i) => { const x = I.marimba(m(n), { thock: 0 }); keys.addMono(x, sc.stageTimes[i], 0.4, -0.4 + i * 0.2); verb.addMono(x, sc.stageTimes[i], 0.15); });
// each initiative card lands on a bell + soft timpani
['E5', 'G5', 'A5', 'C6', 'E6'].forEach((n, i) => {
  const t = sc.inits[i].t, b = I.musicBox(m(n));
  keys.addMono(b, t, 0.3); verb.addMono(b, t, 0.25); perc.addMono(I.timpani(m('C2'), { decay: 0.6 }), t, 0.35);
});
// the hashtag stamp and the closing
tim(ev.hashtag, 'C2', 0.8); perc.addMono(I.crash(9), ev.hashtag, 0.18);
const endChord = ['C4', 'E4', 'G4', 'C5'];
for (const n of endChord) { const s = I.strings(m(n), DURATION - ev.thanks - 1, { attack: 0.6, release: 1.5, seed: m(n) }); str.addStereo(s.L, s.R, ev.thanks, 0.09); }
{ const b = I.musicBox(m('C6'), { decay: 2 }); keys.addMono(b, ev.thanks, 0.3); verb.addMono(b, ev.thanks, 0.3); }

// ---------- voice + mix ----------
const voice = MIX.loadAudio(path.join(__dirname, 'assets/vo.mp3'), { at: sc.VO_AT, length: DURATION });
voice.n = N; voice.L = voice.L.subarray(0, N); voice.R = voice.R.subarray(0, N);
MIX.duck([pad, str, keys], voice, { depth: 0.45, release: 0.4, threshold: 0.05 });
const stems = { voice, pad, str, keys, perc, fx, verb: reverb(verb, { room: 0.85, damp: 0.35 }) };
const GAIN = { voice: 1.0, pad: 0.4, str: 0.45, keys: 0.2, perc: 0.35, fx: 0.4, verb: 0.5 };
const out = path.join(__dirname, 'out');
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 25);
MIX.fadeOut(mix, DURATION - 2.5, DURATION);
const M = MIX.master(mix, 0.7, undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : -14 });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION}s, ${M.lufs !== undefined ? M.lufs.toFixed(1) + ' LUFS' : ''})`);
