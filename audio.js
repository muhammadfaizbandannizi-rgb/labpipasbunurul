/* =============================================
   BIODIESEL SIMULATION - WEB AUDIO ENGINE
   ============================================= */

const AudioEngine = (() => {
  let ctx = null;

  function getCtx() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
    }
    return ctx;
  }

  function resumeCtx() {
    const c = getCtx();
    if (c && c.state === 'suspended') c.resume();
    return c;
  }

  /* --- Utility: simple envelope --- */
  function envelope(gainNode, attack, sustain, release, peakGain = 0.4) {
    const t = ctx.currentTime;
    gainNode.gain.setValueAtTime(0, t);
    gainNode.gain.linearRampToValueAtTime(peakGain, t + attack);
    gainNode.gain.setValueAtTime(peakGain, t + attack + sustain);
    gainNode.gain.linearRampToValueAtTime(0, t + attack + sustain + release);
  }

  /* --- Liquid pour sound (white noise filtered) --- */
  function playPour(duration = 2) {
    const c = resumeCtx();
    if (!c) return;
    const bufSize = c.sampleRate * duration;
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.3;

    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.8;

    const gain = c.createGain();
    envelope(gain, 0.1, duration - 0.4, 0.3, 0.35);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
  }

  /* --- Bubble pop sound --- */
  function playBubble() {
    const c = resumeCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, c.currentTime + 0.12);
    gain.gain.setValueAtTime(0.3, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + 0.15);
  }

  /* --- Machine hum --- */
  let machineOsc = null, machineGain = null;
  function startMachineHum() {
    const c = resumeCtx();
    if (!c) return;
    machineOsc = c.createOscillator();
    machineGain = c.createGain();
    machineOsc.type = 'sawtooth';
    machineOsc.frequency.value = 55;
    machineGain.gain.setValueAtTime(0, c.currentTime);
    machineGain.gain.linearRampToValueAtTime(0.08, c.currentTime + 0.4);
    machineOsc.connect(machineGain);
    machineGain.connect(c.destination);
    machineOsc.start();
  }
  function stopMachineHum() {
    if (machineGain && ctx) {
      machineGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      setTimeout(() => { try { machineOsc.stop(); } catch(e){} }, 500);
    }
  }

  /* --- Success chime --- */
  function playSuccess() {
    const c = resumeCtx();
    if (!c) return;
    [523, 659, 784, 1047].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = c.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.25, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  /* --- Click feedback --- */
  function playClick() {
    const c = resumeCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.value = 1200;
    gain.gain.setValueAtTime(0.15, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + 0.08);
  }

  /* --- Stage complete fanfare --- */
  function playStageComplete() {
    const c = resumeCtx();
    if (!c) return;
    [[392,0],[494,0.1],[587,0.2],[784,0.3],[988,0.45]].forEach(([freq, delay]) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t = c.currentTime + delay;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.3, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  /* --- Grand finale --- */
  function playFinale() {
    const c = resumeCtx();
    if (!c) return;
    const notes = [261,329,392,523,659,784,1047,1319];
    notes.forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const t = c.currentTime + i * 0.1;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  return {
    playPour,
    playBubble,
    startMachineHum,
    stopMachineHum,
    playSuccess,
    playClick,
    playStageComplete,
    playFinale
  };
})();
