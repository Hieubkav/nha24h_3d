let audioCtx = null;
let suspendTimer = 0;

function getAudioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  clearTimeout(suspendTimer);
  suspendTimer = setTimeout(() => {
    if (audioCtx && audioCtx.state === 'running') audioCtx.suspend().catch(() => {});
  }, 3000);
  return audioCtx;
}

export function playCreak(opening) {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.32, t0);
    master.connect(ctx.destination);

    const nLen = Math.floor(ctx.sampleRate * 0.18);
    const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nDat = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nDat[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.04));

    const latch = ctx.createBufferSource();
    latch.buffer = nBuf;
    const lf = ctx.createBiquadFilter();
    lf.type = 'bandpass';
    lf.frequency.value = 2100;
    lf.Q.value = 4;
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0.22, t0);
    lg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.045);
    latch.connect(lf);
    lf.connect(lg);
    lg.connect(master);
    latch.start(t0);

    function groan(start, dur, f0, f1, f2, f3, rate, bp0, bp1, vol) {
      const osc = ctx.createOscillator();
      const fm = ctx.createOscillator();
      const fmG = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0, start);
      osc.frequency.exponentialRampToValueAtTime(f1, start + dur * 0.34);
      osc.frequency.exponentialRampToValueAtTime(f2, start + dur * 0.70);
      osc.frequency.exponentialRampToValueAtTime(f3, start + dur);
      fm.type = 'sine';
      fm.frequency.setValueAtTime(rate * 1.5, start);
      fmG.gain.value = 16;
      fm.connect(fmG);
      fmG.connect(osc.frequency);

      const bpA = ctx.createBiquadFilter();
      const bpB = ctx.createBiquadFilter();
      bpA.type = 'bandpass';
      bpA.Q.value = 6.2;
      bpA.frequency.setValueAtTime(bp0, start);
      bpA.frequency.exponentialRampToValueAtTime(bp1, start + dur * 0.55);
      bpA.frequency.exponentialRampToValueAtTime(bp0 * 0.9, start + dur);
      bpB.type = 'bandpass';
      bpB.Q.value = 8.5;
      bpB.frequency.setValueAtTime(bp1 * 1.75, start);

      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const stick = ctx.createGain();
      const env = ctx.createGain();
      lfo.type = 'triangle';
      lfo.frequency.setValueAtTime(rate, start);
      lfo.frequency.linearRampToValueAtTime(rate * 0.72, start + dur);
      stick.gain.value = 0.58;
      lfoG.gain.value = 0.42;
      lfo.connect(lfoG);
      lfoG.connect(stick.gain);
      env.gain.setValueAtTime(0.0008, start);
      env.gain.linearRampToValueAtTime(vol, start + 0.035);
      env.gain.setValueAtTime(vol * 0.92, start + dur * 0.78);
      env.gain.exponentialRampToValueAtTime(0.0008, start + dur);

      osc.connect(bpA);
      osc.connect(bpB);
      bpA.connect(stick);
      bpB.connect(stick);
      stick.connect(env);
      env.connect(master);
      osc.start(start);
      fm.start(start);
      lfo.start(start);
      osc.stop(start + dur + 0.02);
      fm.stop(start + dur + 0.02);
      lfo.stop(start + dur + 0.02);
    }

    if (opening) {
      groan(t0 + 0.04, 0.46, 245, 455, 305, 215, 25, 680, 1220, 0.72);
      groan(t0 + 0.54, 0.38, 325, 575, 470, 275, 31, 960, 1640, 0.62);
    } else {
      groan(t0 + 0.03, 0.42, 465, 305, 390, 225, 28, 1120, 720, 0.65);
      groan(t0 + 0.48, 0.28, 360, 260, 310, 185, 24, 880, 610, 0.55);
      const th = ctx.createOscillator();
      const tg = ctx.createGain();
      th.type = 'sine';
      th.frequency.setValueAtTime(118, t0 + 0.84);
      th.frequency.exponentialRampToValueAtTime(42, t0 + 1.0);
      tg.gain.setValueAtTime(0.001, t0 + 0.835);
      tg.gain.linearRampToValueAtTime(0.48, t0 + 0.845);
      tg.gain.exponentialRampToValueAtTime(0.001, t0 + 1.01);
      th.connect(tg);
      tg.connect(master);
      th.start(t0 + 0.835);
      th.stop(t0 + 1.02);
    }
  } catch (e) {}
}

export function playBark() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.34, t0);
    master.connect(ctx.destination);

    const nLen = Math.floor(ctx.sampleRate * 0.06);
    const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nDat = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nDat[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));

    function yip(start, pitchMul) {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const fm = ctx.createOscillator();
      const fmG = ctx.createGain();
      o1.type = 'sawtooth';
      o2.type = 'triangle';
      o1.frequency.setValueAtTime(390 * pitchMul, start);
      o1.frequency.exponentialRampToValueAtTime(840 * pitchMul, start + 0.028);
      o1.frequency.exponentialRampToValueAtTime(530 * pitchMul, start + 0.085);
      o1.frequency.exponentialRampToValueAtTime(280 * pitchMul, start + 0.145);
      o2.frequency.setValueAtTime(780 * pitchMul, start);
      o2.frequency.exponentialRampToValueAtTime(1480 * pitchMul, start + 0.03);
      o2.frequency.exponentialRampToValueAtTime(520 * pitchMul, start + 0.145);
      fm.type = 'sine';
      fm.frequency.value = 58;
      fmG.gain.value = 26;
      fm.connect(fmG);
      fmG.connect(o1.frequency);

      const f1 = ctx.createBiquadFilter();
      const f2 = ctx.createBiquadFilter();
      const env = ctx.createGain();
      const g2 = ctx.createGain();
      f1.type = 'bandpass';
      f1.Q.value = 3.2;
      f1.frequency.setValueAtTime(980 * pitchMul, start);
      f1.frequency.exponentialRampToValueAtTime(1680 * pitchMul, start + 0.035);
      f1.frequency.exponentialRampToValueAtTime(780 * pitchMul, start + 0.145);
      f2.type = 'bandpass';
      f2.Q.value = 4.5;
      f2.frequency.setValueAtTime(2200 * pitchMul, start);
      g2.gain.value = 0.35;
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(0.92, start + 0.014);
      env.gain.exponentialRampToValueAtTime(0.55, start + 0.08);
      env.gain.exponentialRampToValueAtTime(0.001, start + 0.155);

      o1.connect(f1);
      o2.connect(g2);
      g2.connect(f2);
      f1.connect(env);
      f2.connect(env);
      env.connect(master);

      const puff = ctx.createBufferSource();
      puff.buffer = nBuf;
      const pf = ctx.createBiquadFilter();
      pf.type = 'bandpass';
      pf.frequency.value = 1500;
      pf.Q.value = 2;
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.32, start);
      pg.gain.exponentialRampToValueAtTime(0.001, start + 0.045);
      puff.connect(pf);
      pf.connect(pg);
      pg.connect(master);

      o1.start(start);
      o2.start(start);
      fm.start(start);
      puff.start(start);
      o1.stop(start + 0.17);
      o2.stop(start + 0.17);
      fm.stop(start + 0.17);
    }

    yip(t0 + 0.01, 1.0);
    yip(t0 + 0.25, 1.08);
    yip(t0 + 0.51, 1.15);
  } catch (e) {}
}

export function playToneClick(freq, dur = 0.04, vol = 0.22) {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, t0);
    o.frequency.exponentialRampToValueAtTime(freq * 0.42, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.01);
  } catch (e) {}
}
