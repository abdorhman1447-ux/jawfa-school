// THE SONG — a tender piano/strings bed under the student's voice; a soft bell on every photo cut.
const path = require('path');
const { SR, Bus, reverb } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const sc = require('./score');
const { DURATION, m, ev, BEAT } = sc;
const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const pad = bus(), str = bus(), keys = bus(), fx = bus(), verb = bus();

for (const c of sc.chords) {
  if (c.t0 >= DURATION - 2) continue;
  const dur = Math.min(c.t1, DURATION - 0.5) - c.t0;
  for (const n of c.notes) { const p = I.padNote(n, dur, { cutoff: 1100, attack: 1.0, release: 1.8 }); pad.addStereo(p.L, p.R, c.t0, 0.08); }
  // a slow broken-chord piano (e-piano) on each beat, from the second bar
  if (c.t0 >= sc.T(1)) c.notes.concat([c.notes[1] + 12]).forEach((n, k) => { const e = I.epiano(n + 12, BEAT * 1.6); keys.addMono(e, c.t0 + k * BEAT, 0.22, -0.3 + k * 0.2); verb.addMono(e, c.t0 + k * BEAT, 0.15); });
  // strings enter halfway, for the family and the promise
  if (c.t0 >= sc.shots[5].t - 0.1) { const s = I.strings(c.bass + 24, dur, { attack: 1.0, release: 1.4, bright: 0.6, seed: Math.round(c.t0) }); str.addStereo(s.L, s.R, c.t0, 0.12); }
}
// a soft bell on each cut
sc.shots.slice(1).forEach((s, i) => { const b = I.musicBox(m(['C6', 'A5', 'F5', 'G5', 'C6', 'D6', 'A5', 'F6'][i % 8]), { decay: 1.6 }); keys.addMono(b, s.t, 0.16); verb.addMono(b, s.t, 0.25); });
fx.addMono(I.noiseSweep(1.4, 400, 4000, { pink: true, shape: (x) => x * x }), sc.shots[8].t - 1.4, 0.12);
{ const x = I.timpani(m('F2'), { decay: 1.4 }); fx.addMono(x, sc.shots[8].t, 0.5); verb.addMono(x, sc.shots[8].t, 0.2); }
for (const n of ['F3', 'A3', 'C4', 'F4']) { const s = I.strings(m(n), DURATION - ev.endCard - 1, { attack: 0.8, release: 1.6, seed: m(n) }); str.addStereo(s.L, s.R, ev.endCard, 0.1); }
{ const b = I.musicBox(m('F6'), { decay: 2.2 }); keys.addMono(b, ev.endCard, 0.25); verb.addMono(b, ev.endCard, 0.3); }

const voice = MIX.loadAudio(path.join(__dirname, 'assets/vo.mp3'), { at: sc.VO_AT, length: DURATION });
voice.n = N; voice.L = voice.L.subarray(0, N); voice.R = voice.R.subarray(0, N);
MIX.duck([pad, str, keys], voice, { depth: 0.4, release: 0.5, threshold: 0.05 });
const stems = { voice, pad, str, keys, fx, verb: reverb(verb, { room: 0.88, damp: 0.35 }) };
const GAIN = { voice: 1.0, pad: 0.45, str: 0.5, keys: 0.22, fx: 0.4, verb: 0.5 };
const out = path.join(__dirname, 'out');
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 25);
MIX.fadeOut(mix, DURATION - 3, DURATION);
const M = MIX.master(mix, 0.7, undefined, { lufs: -14 });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION}s, ${M.lufs.toFixed(1)} LUFS)`);
