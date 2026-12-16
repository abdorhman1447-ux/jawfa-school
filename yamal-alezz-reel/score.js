// THE SCORE — single source of truth for the music AND the picture.
// The voiceover (assets/vo.mp3, ElevenLabs, Arabic male) drives the timeline: every visual hit is
// tied to the word that is spoken, and song.js plays a sound on the very same times.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const VW = node ? require('./words') : globalThis.VOWORDS;
  const { m, makeClock, makeChords } = MU;

  const FPS = 30;
  const STYLE = 'flat';
  const FORMAT = U.pickFormat('9:16');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  const clock = makeClock({ bpm: 80, offset: 0 }); // 80 BPM: 1 bar = 3s, calm and dignified
  const { T, BEAT } = clock;
  const DURATION = 60;

  const VO_AT = 2.0; // the voice starts 2s in
  const clean = (w) => w.replace(/\.\.\./g, '').replace(/[.،:]+$/, '');
  const words = VW.map((w) => ({ w: clean(w.w), t: w.t + VO_AT, end: w.end + VO_AT }));
  const at = (i) => words[i].t; // time a word starts (index into words.js)
  const find = (txt, from = 0) => { for (let i = from; i < words.length; i++) if (words[i].w.startsWith(txt)) return i; throw new Error('no word ' + txt); };

  const ev = {
    title: VO_AT - 0.5, // the title stamps half a second before "يامال العز" is said
    goal: at(find('هدف')) - 0.2,
    why: at(find('لأن')) - 0.25,
    letterSend: at(find('طالب')),
    letterArrive: at(find('جندي')),
    stages: at(find('رياض')) - 0.3,
    inits: at(find('خمس')) - 0.2,
    together: at(find('مجتمع')) - 0.25,
    hashtag: at(find('يامال', 60)),
    thanks: at(find('شكر')) - 0.1,
  };
  // the five stages appear as they are named (kindergarten .. university)
  const stageNames = ['رياض الأطفال', 'الابتدائية', 'المتوسطة', 'الثانوية', 'الجامعة'];
  const s0 = at(find('رياض')), s1 = at(find('الجامعة'));
  const stageTimes = stageNames.map((_, i) => U.lerp(s0, s1, i / 4));
  // the five initiatives: each card lands on its first spoken word
  const inits = [
    { title: 'يوم الاعتزاز بالجندي', sub: 'يوم احتفالي موحّد في المدرسة', icon: 'flag', t: at(find('يوم')) },
    { title: 'رسالة إلى بطل', sub: 'رسائل شكر بخط أيدي الطلاب', icon: 'mail', t: at(find('رسالة', 60)) },
    { title: 'رسومات العز', sub: 'لوحات الطلاب هدية للأبطال', icon: 'brush', t: at(find('رسومات')) },
    { title: 'الإذاعة المدرسية', sub: 'مشاركة صباحية عن أبطال الوطن', icon: 'mic', t: at(find('الإذاعة')) },
    { title: 'المقاعد المجانية والمنح', sub: 'مقاعد ومنح ودورات تدريبية', icon: 'cap', t: at(find('والمقاعد')) },
  ];

  const S = {
    title: [0, ev.goal], goal: [ev.goal, ev.why], why: [ev.why, ev.stages], stages: [ev.stages, ev.inits],
    inits: [ev.inits, ev.together], together: [ev.together, ev.thanks], thanks: [ev.thanks, DURATION],
  };
  const cuts = [ev.goal, ev.why, ev.stages, ev.inits, ev.together, ev.thanks];

  // harmony: a warm, proud progression, 1 chord per bar (3s), looping
  const prog = ['C', 'G', 'Am', 'F'];
  const chordList = [];
  for (let b = 0; b < 20; b++) chordList.push([b, 0, 4, prog[b % 4]]);
  const { chords, chordAt } = makeChords(clock, {
    C: { notes: ['E3', 'G3', 'C4'], bass: 'C2' },
    G: { notes: ['D3', 'G3', 'B3'], bass: 'G1' },
    Am: { notes: ['E3', 'A3', 'C4'], bass: 'A1' },
    F: { notes: ['F3', 'A3', 'C4'], bass: 'F1' },
  }, chordList);

  // subtitles straight from the voice's word times, 4 words a line, cut at sentence ends
  const subtitles = [];
  let cur = [];
  const flush = () => { if (cur.length) subtitles.push({ t: cur[0].t, end: cur[cur.length - 1].end + 0.25, text: cur.map((w) => w.w).join(' '), words: cur.map((w) => ({ w: w.w, t: w.t, end: w.end })) }); cur = []; };
  VW.forEach((raw, i) => {
    cur.push(words[i]);
    if (/[.،:]$/.test(raw.w) || cur.length >= 5) flush();
  });
  flush();
  for (let i = 0; i < subtitles.length - 1; i++) subtitles[i].end = Math.min(subtitles[i].end, subtitles[i + 1].t - 0.02);
  // the subtitles text: strip the final punctuation for a clean look
  for (const s of subtitles) { s.text = s.text.replace(/[.،:]/g, ''); s.words.forEach((w) => (w.w = w.w.replace(/[.،:]/g, ''))); }

  const markers = {
    title: { t: ev.title, sync: 'v' },
    goal: ev.goal, why: ev.why,
    letter: { t: ev.letterArrive, sync: 'av' },
    stages: ev.stages,
    card1: inits[0].t, card2: inits[1].t, card3: inits[2].t,
    card4: inits[3].t, card5: inits[4].t,
    together: ev.together,
    hashtag: { t: ev.hashtag, sync: 'av' },
    thanks: ev.thanks,
  };

  const SCORE = { FPS, STYLE, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, m, chords, chordAt, VO_AT, words, ev, S, cuts, stageNames, stageTimes, inits, subtitles, markers };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
