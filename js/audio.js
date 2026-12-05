// Alle Geräusche werden live mit Web Audio aus Rauschen und Schwingungen erzeugt – nach dem Vorbild echter Waldgeräusche.
// Grundgerüst (Hall, Rauschen, Töne) aus der Cardle-Engine übernommen.
let ctx = null, master = null, hall = null, rausch = null, braun = null, atmoBus = null, musikBus = null;
let lautstaerke = 0.6, stumm = false, musikAn = true, atmoAn = true;
const timer = [];
let entsperrt = false;

export function einstellen({ volumen = lautstaerke, aus = stumm, musik = musikAn, atmo = atmoAn } = {}) {
  lautstaerke = volumen; stumm = aus; musikAn = musik; atmoAn = atmo;
  if (!ctx) return;
  master.gain.setTargetAtTime(stumm ? 0 : lautstaerke, ctx.currentTime, 0.05);
  musikBus.gain.setTargetAtTime(musikAn ? 0.55 : 0, ctx.currentTime, 0.3);
  atmoBus.gain.setTargetAtTime(atmoAn ? 1 : 0, ctx.currentTime, 0.3);
}

function init() {
  if (!entsperrt) return false;
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = stumm ? 0 : lautstaerke;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3.5;
  master.connect(comp).connect(ctx.destination);
  atmoBus = ctx.createGain(); atmoBus.gain.value = atmoAn ? 1 : 0; atmoBus.connect(master);
  musikBus = ctx.createGain(); musikBus.gain.value = musikAn ? 0.55 : 0; musikBus.connect(master);
  // weisses und braunes Rauschen
  const len = ctx.sampleRate * 3;
  rausch = ctx.createBuffer(1, len, ctx.sampleRate);
  braun = ctx.createBuffer(1, len, ctx.sampleRate);
  const w = rausch.getChannelData(0), b = braun.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { w[i] = Math.random() * 2 - 1; last = (last + 0.02 * w[i]) / 1.02; b[i] = last * 3.5; }
  // Waldhall: lang, dunkel
  hall = ctx.createConvolver();
  const hl = ctx.sampleRate * 3.4;
  const ir = ctx.createBuffer(2, hl, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let lp = 0; for (let i = 0; i < hl; i++) { lp = lp * 0.6 + (Math.random() * 2 - 1) * 0.4; x[i] = lp * Math.pow(1 - i / hl, 2.6) * (i < ctx.sampleRate * 0.02 ? i / (ctx.sampleRate * 0.02) : 1); } }
  hall.buffer = ir;
  const hg = ctx.createGain(); hg.gain.value = 0.5; hall.connect(hg).connect(master);
  return true;
}
export function entsperren() { entsperrt = true; if (init()) starteAtmosphaere(); }
const jetzt = () => ctx.currentTime;

function panner(p) { const s = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (s.pan) s.pan.value = p; return s; }

function rauschen({ dauer = 0.2, typ = 'bandpass', f = 2000, f2 = null, q = 1, gain = 0.3, an = 0.005, t = 0, hallAnteil = 0, pan = 0, bus = null, braunes = false, rate = 1 }) {
  if (!init()) return;
  bus = bus || master;
  const t0 = jetzt() + t;
  const src = ctx.createBufferSource(); src.buffer = braunes ? braun : rausch; src.playbackRate.value = rate;
  const fil = ctx.createBiquadFilter(); fil.type = typ; fil.Q.value = q;
  fil.frequency.setValueAtTime(f, t0);
  if (f2) fil.frequency.exponentialRampToValueAtTime(f2, t0 + dauer);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + an);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  const pn = panner(pan);
  src.connect(fil).connect(g).connect(pn).connect(bus);
  if (hallAnteil) { const h = ctx.createGain(); h.gain.value = hallAnteil; g.connect(h).connect(hall); }
  src.start(t0, Math.random() * 2, dauer + 0.1);
}

function ton({ f = 440, typ = 'sine', dauer = 0.3, gain = 0.2, an = 0.005, t = 0, f2 = null, hallAnteil = 0.3, detune = 0, pan = 0, bus = null, vibrato = 0, tiefpass = 0 }) {
  if (!init()) return;
  bus = bus || master;
  const t0 = jetzt() + t;
  const o = ctx.createOscillator(); o.type = typ; o.detune.value = detune;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dauer);
  if (vibrato) { const l = ctx.createOscillator(); l.frequency.value = 5.5; const lg = ctx.createGain(); lg.gain.value = vibrato; l.connect(lg).connect(o.frequency); l.start(t0); l.stop(t0 + dauer + 0.1); }
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + an);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  let kette = o;
  if (tiefpass) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = tiefpass; kette = o.connect(fl); }
  const pn = panner(pan);
  kette.connect(g).connect(pn).connect(bus);
  if (hallAnteil) { const h = ctx.createGain(); h.gain.value = hallAnteil; g.connect(h).connect(hall); }
  o.start(t0); o.stop(t0 + dauer + 0.05);
}

// Holz-Marimba: Grundton + unharmonischer Oberton (3,9×) wie ein angeschlagenes Holzstück
function holz(f, t = 0, gain = 0.12, hallAnteil = 0.35, pan = 0) {
  ton({ f, typ: 'sine', dauer: 0.7, gain, t, hallAnteil, pan });
  ton({ f: f * 3.93, typ: 'sine', dauer: 0.12, gain: gain * 0.35, t, hallAnteil: hallAnteil * 0.5, pan });
  ton({ f: f * 2, typ: 'triangle', dauer: 0.25, gain: gain * 0.2, t, hallAnteil, pan });
}
const MOLL_PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31];
const DUR_PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
const hz = (h, basis = 220) => basis * 2 ** (h / 12);

// ---------- Atmosphäre ----------
let atmoLaeuft = false;
function starteAtmosphaere() {
  if (atmoLaeuft || !ctx) return;
  atmoLaeuft = true;
  // Wind: nur noch ein sehr leises, tiefes Rauschen, das langsam an- und abschwillt (kein Zischen)
  const src = ctx.createBufferSource(); src.buffer = braun; src.loop = true;
  const fil = ctx.createBiquadFilter(); fil.type = 'lowpass'; fil.frequency.value = 170; fil.Q.value = 0.2;
  const fil2 = ctx.createBiquadFilter(); fil2.type = 'lowpass'; fil2.frequency.value = 260; fil2.Q.value = 0.2;
  const g = ctx.createGain(); g.gain.value = 0.028;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.035;
  const lg = ctx.createGain(); lg.gain.value = 0.016;
  lfo.connect(lg).connect(g.gain);
  src.connect(fil).connect(fil2).connect(g).connect(atmoBus);
  src.start(); lfo.start();
  // Grillen, sehr leise und fern
  const zirp = () => { if (!atmoAn) return; const pan = Math.random() * 1.6 - 0.8, f = 4200 + Math.random() * 600; for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) ton({ f, typ: 'sine', dauer: 0.035, gain: 0.004, t: i * 0.07, hallAnteil: 0.4, pan, bus: atmoBus }); };
  plane(zirp, 2, 5);
  // Ab und zu ein leises Blätterrascheln
  plane(() => Sound.rascheln(0.25, Math.random() * 1.6 - 0.8, atmoBus), 14, 32);
  // Knackender Zweig, selten
  plane(() => Sound.zweig(Math.random() * 1.6 - 0.8, 0.35), 45, 110);
  // Uhu ruft
  plane(() => Sound.uhu(), 25, 60, 8);
  // Ferner Waldkauz, selten
  plane(() => Sound.kauz(), 70, 160, 50);
  starteMusik();
}
function plane(fn, min, max, erster = null) {
  const lauf = () => { const ms = (min + Math.random() * (max - min)) * 1000; timer.push(setTimeout(() => { try { fn(); } catch { /* still */ } lauf(); }, ms)); };
  if (erster !== null) timer.push(setTimeout(() => { try { fn(); } catch { /* still */ } lauf(); }, erster * 1000)); else lauf();
}

// Ruhige Musik: warme, langsam wechselnde Dur-Akkorde und eine sanfte Spieluhr
const AKKORDE = [
  [53, 57, 60, 64, 67],  // Fmaj9
  [48, 52, 55, 59, 62],  // Cmaj9
  [50, 53, 57, 60, 64],  // Dm9
  [46, 50, 53, 57, 60],  // Bbmaj7(9)
];
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
let akkordIndex = 0;
function flaeche(noten, t0, dauer) {
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, t0);
  bus.gain.linearRampToValueAtTime(0.022, t0 + 3.5);
  bus.gain.setValueAtTime(0.022, t0 + dauer - 3.5);
  bus.gain.linearRampToValueAtTime(0.0001, t0 + dauer + 1);
  const fil = ctx.createBiquadFilter(); fil.type = 'lowpass'; fil.frequency.value = 900; fil.Q.value = 0.4;
  bus.connect(fil).connect(musikBus);
  const h = ctx.createGain(); h.gain.value = 0.45; fil.connect(h).connect(hall);
  for (const m of noten) for (const [typ, det, gw] of [['sine', -4, 1], ['triangle', 5, 0.35]]) {
    const o = ctx.createOscillator(); o.type = typ; o.frequency.value = midi(m); o.detune.value = det;
    const og = ctx.createGain(); og.gain.value = gw;
    o.connect(og).connect(bus); o.start(t0); o.stop(t0 + dauer + 1.2);
  }
}
function starteMusik() {
  const naechster = () => {
    if (musikAn) { const t0 = jetzt() + 0.05; flaeche(AKKORDE[akkordIndex], t0, 12); }
    akkordIndex = (akkordIndex + 1) % AKKORDE.length;
  };
  naechster();
  timer.push(setInterval(naechster, 10000));
  // Spieluhr: wenige, weiche Töne aus dem aktuellen Akkord, eine Oktave höher, mit Echo
  const phrase = () => {
    if (!musikAn) return;
    const akk = AKKORDE[(akkordIndex + AKKORDE.length - 1) % AKKORDE.length];
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const m = akk[1 + Math.floor(Math.random() * 4)] + 12 + (Math.random() < 0.3 ? 12 : 0);
      const t = i * (0.6 + Math.random() * 0.4);
      ton({ f: midi(m), typ: 'sine', dauer: 2.4, gain: 0.022, an: 0.01, t, hallAnteil: 0.8, pan: Math.random() * 0.6 - 0.3, bus: musikBus });
      ton({ f: midi(m) * 2, typ: 'sine', dauer: 0.6, gain: 0.004, t, hallAnteil: 0.8, bus: musikBus });
      ton({ f: midi(m), typ: 'sine', dauer: 1.8, gain: 0.008, t: t + 0.42, hallAnteil: 0.9, pan: Math.random() * 0.6 - 0.3, bus: musikBus });
    }
  };
  plane(phrase, 4, 10);
}

// ---------- Soundeffekte ----------
export const Sound = {
  // Laub, das sich bewegt: viele kurze Hochpass-Körner
  rascheln(staerke = 1, pan = 0, bus = null) {
    const n = 6 + Math.floor(staerke * 8);
    for (let i = 0; i < n; i++) rauschen({ dauer: 0.03 + Math.random() * 0.06, typ: 'bandpass', f: 2200 + Math.random() * 4500, q: 0.9, gain: (0.03 + Math.random() * 0.04) * staerke, t: i * 0.035 + Math.random() * 0.05, pan, bus });
  },
  zweig(pan = 0, gain = 1) {
    rauschen({ dauer: 0.05, typ: 'bandpass', f: 1800, q: 3, gain: 0.12 * gain, pan, hallAnteil: 0.8, bus: atmoBus });
    rauschen({ dauer: 0.03, typ: 'highpass', f: 3500, gain: 0.08 * gain, t: 0.02, pan, hallAnteil: 0.8, bus: atmoBus });
    rauschen({ dauer: 0.08, typ: 'lowpass', f: 600, gain: 0.08 * gain, t: 0.01, pan, hallAnteil: 0.6, bus: atmoBus });
  },
  // Uhu: tiefes, weiches „buho“ – Betonung auf der ersten Silbe
  uhu(nah = false) {
    if (!init()) return;
    const pan = Math.random() * 1.4 - 0.7;
    const basis = 300 + Math.random() * 30;
    const g = nah ? 0.16 : 0.09;
    const tp = nah ? 1200 : 700;
    ton({ f: basis * 1.07, f2: basis, typ: 'sine', dauer: 0.42, gain: g, an: 0.06, hallAnteil: 1.0, pan, bus: atmoBus, tiefpass: tp, vibrato: 2 });
    ton({ f: basis * 2.14, f2: basis * 2, typ: 'triangle', dauer: 0.35, gain: g * 0.12, an: 0.06, hallAnteil: 1.0, pan, bus: atmoBus, tiefpass: tp });
    ton({ f: basis * 0.97, f2: basis * 0.9, typ: 'sine', dauer: 0.5, gain: g * 0.75, an: 0.05, t: 0.55, hallAnteil: 1.0, pan, bus: atmoBus, tiefpass: tp, vibrato: 3 });
    rauschen({ dauer: 0.4, typ: 'bandpass', f: basis * 2, q: 4, gain: g * 0.08, an: 0.05, hallAnteil: 0.6, pan, bus: atmoBus });
  },
  // Waldkauz: „huuu … hu … hu-huuuu“ mit Tremolo, weit weg
  kauz() {
    const pan = Math.random() * 1.4 - 0.7;
    const f = 620 + Math.random() * 40;
    ton({ f, f2: f * 0.95, dauer: 0.75, gain: 0.03, an: 0.08, hallAnteil: 1, pan, bus: atmoBus, tiefpass: 1400, vibrato: 4 });
    ton({ f: f * 0.92, dauer: 0.18, gain: 0.02, t: 1.9, hallAnteil: 1, pan, bus: atmoBus, tiefpass: 1400 });
    [0, 0.3, 0.55].forEach((d, i) => ton({ f: f * (1 - i * 0.02), f2: f * 0.9, dauer: i === 2 ? 1.0 : 0.16, gain: 0.025, t: 2.4 + d, hallAnteil: 1, pan, bus: atmoBus, tiefpass: 1400, vibrato: i === 2 ? 14 : 0 }));
  },
  // Eulenflug: weiche Flügelschläge, fast lautlos
  fluegel(dauer = 6, panVon = -0.8, panNach = 0.8) {
    const schlaege = Math.floor(dauer * 1.6);
    for (let i = 0; i < schlaege; i++) { const t = i / 1.6 + Math.random() * 0.1; rauschen({ dauer: 0.22, typ: 'lowpass', f: 420, f2: 220, q: 0.8, gain: 0.05, an: 0.08, t, pan: panVon + (panNach - panVon) * (i / schlaege), braunes: true }); }
  },
  pflanzen() { rauschen({ dauer: 0.15, typ: 'lowpass', f: 900, gain: 0.05 }); },
  // Pilz aus dem Boden drehen: dumpfes Ploppen, Erde, Knacken
  pfluecken() {
    ton({ f: 180, f2: 70, typ: 'sine', dauer: 0.16, gain: 0.2, hallAnteil: 0.1 });
    rauschen({ dauer: 0.12, typ: 'lowpass', f: 1100, gain: 0.16, braunes: false });
    rauschen({ dauer: 0.03, typ: 'bandpass', f: 2600, q: 2, gain: 0.08, t: 0.04 });
    this.rascheln(0.5);
  },
  laubWeg() { this.rascheln(1.4); rauschen({ dauer: 0.35, typ: 'bandpass', f: 1200, f2: 3000, q: 0.7, gain: 0.05 }); },
  schneiden() { rauschen({ dauer: 0.18, typ: 'highpass', f: 3000, f2: 7000, q: 1, gain: 0.09, an: 0.02 }); rauschen({ dauer: 0.04, typ: 'bandpass', f: 1400, q: 3, gain: 0.08, t: 0.16 }); },
  riechen() { for (const t of [0, 0.28]) rauschen({ dauer: 0.2, typ: 'bandpass', f: 1600, f2: 2600, q: 1.4, gain: 0.08, an: 0.07, t }); },
  lupe() { ton({ f: 1320, typ: 'sine', dauer: 0.25, gain: 0.04, hallAnteil: 0.5 }); ton({ f: 1980, typ: 'sine', dauer: 0.3, gain: 0.03, t: 0.06, hallAnteil: 0.5 }); },
  klick() { holz(880, 0, 0.05, 0.1); },
  oeffnen() { this.rascheln(0.6); holz(440, 0, 0.06, 0.4); },
  // Richtig: Holz-Marimba, steigt mit der Serie
  richtig(serie = 1) {
    const s = Math.min(13, serie);
    const basis = hz(DUR_PENTA[s % 14], 261.63);
    holz(basis, 0, 0.13); holz(basis * 1.5, 0.08, 0.09); holz(basis * 2, 0.16, 0.08);
    if (s >= 5) holz(basis * 2.5, 0.24, 0.06);
    if (s >= 10) ton({ f: basis * 4, typ: 'sine', dauer: 1.2, gain: 0.03, t: 0.3, hallAnteil: 0.9 });
  },
  knapp() { holz(330, 0, 0.1); holz(392, 0.1, 0.08); },
  // Falsch: hohles „Tok“ und ein Seufzer des Waldes
  falsch() {
    holz(146, 0, 0.14, 0.4); holz(138, 0.16, 0.1, 0.4);
    rauschen({ dauer: 0.9, typ: 'bandpass', f: 700, f2: 300, q: 2, gain: 0.05, an: 0.2, t: 0.1, hallAnteil: 0.6 });
  },
  gift() { this.falsch(); ton({ f: 220, f2: 110, typ: 'sawtooth', dauer: 0.9, gain: 0.03, hallAnteil: 0.6, tiefpass: 800 }); },
  // Korb: Weidengeflecht knarzt
  korb() {
    for (let i = 0; i < 4; i++) rauschen({ dauer: 0.025, typ: 'bandpass', f: 900 + Math.random() * 500, q: 8, gain: 0.08, t: i * 0.045 });
    ton({ f: 120, f2: 80, typ: 'sine', dauer: 0.12, gain: 0.12, hallAnteil: 0.05, t: 0.05 });
  },
  muenze() { ton({ f: 1760, typ: 'sine', dauer: 0.25, gain: 0.04, hallAnteil: 0.4 }); ton({ f: 2637, typ: 'sine', dauer: 0.35, gain: 0.03, t: 0.05, hallAnteil: 0.5 }); },
  sporen(n = 5) { for (let i = 0; i < n; i++) ton({ f: 1600 + Math.random() * 1400, typ: 'sine', dauer: 0.18, gain: 0.018, t: i * 0.04, hallAnteil: 0.6, pan: Math.random() - 0.5 }); },
  // Karte enthüllen: Laubrascheln + aufsteigende Tropfen je Seltenheit, ab „selten“ ein schimmernder Chor
  karte(selten = 1) {
    this.rascheln(0.8);
    const n = 2 + selten;
    for (let i = 0; i < n; i++) ton({ f: hz(DUR_PENTA[i + selten], 392), typ: 'sine', dauer: 0.8, gain: 0.05, t: 0.15 + i * 0.08, hallAnteil: 0.8 });
    if (selten >= 4) this.schimmer(selten);
  },
  schimmer(st = 5) {
    if (!init()) return;
    const t0 = jetzt();
    const dauer = 1.8 + st * 0.3;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    const bus = ctx.createGain();
    for (const ff of [650, 1100, 2500]) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = 7; bus.connect(b).connect(g); }
    for (const m of [1, 1.25, 1.5, 2]) for (const d of [-8, 0, 7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 196 * m; o.detune.value = d; o.connect(bus); o.start(t0); o.stop(t0 + dauer + 0.1); }
    g.connect(master); const h = ctx.createGain(); h.gain.value = 0.9; g.connect(h).connect(hall);
  },
  // Holo-Ausführungen: glitzernde Töne, Ghost Rare mit verhallten Hauchtönen (aus Cardle)
  holo(h) {
    if (h === 'ghost') {
      for (const [f, t] of [[523, 0], [659, 0.12], [784, 0.3], [1046, 0.5]]) ton({ f, typ: 'sine', dauer: 1.6, gain: 0.04, t, hallAnteil: 0.9, detune: Math.random() * 12 - 6 });
      rauschen({ dauer: 1.2, typ: 'bandpass', f: 800, f2: 2600, q: 3, gain: 0.03, an: 0.4, hallAnteil: 0.8 });
      return;
    }
    const basis = h === 'secret' ? 784 : h === 'holo' ? 659 : 523;
    for (let i = 0; i < (h === 'secret' ? 8 : 5); i++) ton({ f: basis * 2 ** (DUR_PENTA[i] / 12), typ: 'sine', dauer: 0.45, gain: 0.045, t: i * 0.055, hallAnteil: 0.6 });
  },
  leuchtend() { for (let i = 0; i < 9; i++) ton({ f: hz(DUR_PENTA[i + 3], 523), typ: 'sine', dauer: 0.6, gain: 0.035, t: i * 0.06, hallAnteil: 0.9, pan: (i % 2 ? 0.4 : -0.4) }); },
  // Kochen: Brutzeln aus vielen Knisterkörnern über Rauschen
  brutzeln(dauer = 2.2) {
    rauschen({ dauer, typ: 'highpass', f: 2500, q: 0.5, gain: 0.05, an: 0.15 });
    for (let i = 0; i < dauer * 40; i++) rauschen({ dauer: 0.01 + Math.random() * 0.02, typ: 'highpass', f: 3000 + Math.random() * 5000, gain: 0.03 + Math.random() * 0.05, t: Math.random() * dauer });
  },
  feuer() { for (let i = 0; i < 3; i++) rauschen({ dauer: 0.015, typ: 'highpass', f: 2000 + Math.random() * 3000, gain: 0.04, t: Math.random() * 0.3, bus: atmoBus }); },
  levelUp() { [0, 4, 7, 12, 16, 19].forEach((h, i) => holz(hz(h, 261.63), i * 0.09, 0.1)); this.schimmer(5); },
  quest() { [7, 12, 16].forEach((h, i) => holz(hz(h, 261.63), i * 0.1, 0.09)); this.muenze(); },
  eule() { this.uhu(true); this.leuchtend(); },
};
