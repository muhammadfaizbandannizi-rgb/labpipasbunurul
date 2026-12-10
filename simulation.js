/* =============================================
   BIODIESEL SIMULATION - STAGE LOGIC
   ============================================= */

/* ======== GLOBAL STATE ======== */
const SimState = {
  currentStage: 1,
  score: 0,
  stars: 0,
  volume: 0,
  filterProgress: 0,
  reactorProgress: 0,
  sepProgress: 0,
  reactorPaused: false,
  reactorRunning: false,
  stages: {
    1: { completed: false },
    2: { completed: false },
    3: { completed: false },
    4: { completed: false },
    5: { completed: false }
  }
};

/* ======== HELPERS ======== */
function updateScore(points) {
  SimState.score += points;
  SimState.stars = Math.min(5, Math.floor(SimState.score / 20));
  const scoreEl = document.getElementById('score');
  const starsEl = document.getElementById('stars');
  if (scoreEl) scoreEl.textContent = SimState.score;
  if (starsEl) starsEl.textContent = SimState.stars;
}

function markStepDone(stepNum) {
  const dot = document.getElementById(`step-dot-${stepNum}`);
  if (dot) {
    dot.classList.remove('active');
    dot.classList.add('done');
    dot.querySelector('.step-circle').textContent = '✓';
  }
  if (stepNum < 5) {
    const conn = document.getElementById(`conn-${stepNum}-${stepNum + 1}`);
    if (conn) conn.classList.add('active');
    const nextDot = document.getElementById(`step-dot-${stepNum + 1}`);
    if (nextDot) nextDot.classList.add('active');
  }
}

function disableButton(id) {
  const btn = document.getElementById(id);
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Memproses...';
  }
}

function enableButton(id, label) {
  const btn = document.getElementById(id);
  if (btn) {
    btn.disabled = false;
    btn.innerHTML = label;
  }
}

function goToStage(n) {
  document.querySelectorAll('.stage').forEach(s => s.classList.add('hidden'));
  const next = document.getElementById(`stage-${n}`);
  if (next) {
    next.classList.remove('hidden');
    next.style.animation = 'none';
    requestAnimationFrame(() => { next.style.animation = ''; });
  }
  SimState.currentStage = n;
}

/* ======== STAGE 1: POURING ======== */
let pourCount = 0;
const POUR_REQUIRED = 3;

async function startPouring() {
  AudioEngine.playClick();
  if (SimState.stages[1].completed) return;

  disableButton('pourBtn');
  AnimHelper.pandaSay('Tuang minyaknya dengan hati-hati! 🛢️');

  const bottleWrapper = document.getElementById('oilBottleWrapper');
  const liquidStream = document.getElementById('liquidStream');
  const dropletsContainer = document.getElementById('dropletsContainer');

  // Tilt bottle animation
  bottleWrapper.classList.add('pouring');
  AudioEngine.playPour(2);

  // Show stream after short delay
  setTimeout(() => {
    liquidStream.classList.remove('hidden');
    dropletsContainer.classList.remove('hidden');
    // Create droplets periodically
    let dropInterval = setInterval(() => {
      AnimHelper.createDroplets(dropletsContainer, 20, 10, '#D4A017', 4);
    }, 150);

    // Animate volume increase
    pourCount++;
    const startVol = SimState.volume;
    const targetVol = Math.min(100, startVol + 33);
    const volFill = document.getElementById('volFill');
    const volText = document.getElementById('volumeText');

    AnimHelper.animateValue({
      from: startVol,
      to: targetVol,
      duration: 1800,
      onUpdate: (v) => {
        SimState.volume = Math.round(v);
        volFill.style.width = v + '%';
        volText.textContent = Math.round(v);
        // Fill tank liquid SVG
        const tankLiquid = document.getElementById('tankLiquid');
        const tankSurface = document.getElementById('tankSurface');
        if (tankLiquid) {
          const fillH = (v / 100) * 48;
          const baseY = 103 - fillH;
          tankLiquid.setAttribute('height', fillH);
          tankLiquid.setAttribute('y', baseY);
          tankLiquid.setAttribute('fill-opacity', '0.85');
        }
        if (tankSurface) {
          tankSurface.setAttribute('y', 103 - (v / 100) * 48);
          tankSurface.setAttribute('fill-opacity', (v / 100) * 0.6);
        }
      },
      onDone: () => {
        clearInterval(dropInterval);
        liquidStream.classList.add('hidden');
        dropletsContainer.classList.add('hidden');

        bottleWrapper.classList.remove('pouring');

        // Animate tank fill effect
        AnimHelper.flashElement(document.getElementById('collectionTank'));

        if (SimState.volume >= 99) {
          // Stage complete
          SimState.stages[1].completed = true;
          updateScore(20);
          markStepDone(1);
          AudioEngine.playStageComplete();
          AnimHelper.showToast('✅ Tahap 1 Selesai! Minyak sudah tertampung!');
          AnimHelper.pandaSay('Bagus sekali! Minyak sudah penuh! Lanjut ke penyaringan! ⚙️');
          disableButton('pourBtn');
          document.getElementById('pourBtn').innerHTML = '✅ Selesai';

          setTimeout(() => goToStage(2), 1800);
        } else {
          enableButton('pourBtn', `🫗 TUANGKAN LAGI (${POUR_REQUIRED - pourCount}x lagi)`);
          AnimHelper.showToast(`✅ Sudah ${SimState.volume}% terisi! Tuang lagi!`);
        }
      }
    });
  }, 500);
}

/* ======== STAGE 2: FILTERING ======== */
let filterTimer = null;
let filterProgress = 0;

function startFiltering() {
  AudioEngine.playClick();
  if (SimState.stages[2].completed) return;

  disableButton('filterBtn');
  AnimHelper.pandaSay('Mesin penyaring mulai bekerja! ⚙️🔧');
  AudioEngine.startMachineHum();

  // Activate filter machine visuals
  const filterMachine = document.getElementById('filterMachine');
  const gear1 = document.getElementById('gear1');
  const gear2 = document.getElementById('gear2');
  const motorLight = document.getElementById('filterMotorLight');

  filterMachine.classList.add('active');
  gear1.classList.add('spinning');
  gear2.classList.add('spinning');
  motorLight.classList.add('active');

  // Animate input liquid draining
  const inputLiquid = document.getElementById('filterInputLiquid');
  const outputLiquid = document.getElementById('filterOutputLiquid');
  const filterFill = document.getElementById('filterFill');
  const filterProgressEl = document.getElementById('filterProgress');
  const cleanLiquid = document.getElementById('filterCleanLiquid');
  const dirts = ['dirt1','dirt2','dirt3','dirt4'].map(id => document.getElementById(id));

  let prog = 0;
  const totalDuration = 4000;
  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    prog = Math.min((elapsed / totalDuration) * 100, 100);
    filterProgress = prog;

    // Update progress bar
    filterFill.style.width = prog + '%';
    filterProgressEl.textContent = Math.round(prog);

    // Drain input liquid
    const inputH = 23 * (1 - prog / 100);
    if (inputLiquid) {
      inputLiquid.setAttribute('height', inputH);
      inputLiquid.setAttribute('y', 55 + (23 - inputH));
    }

    // Fill output liquid
    const outputH = 23 * (prog / 100);
    if (outputLiquid) {
      outputLiquid.setAttribute('height', outputH);
      outputLiquid.setAttribute('y', 80 - outputH);
      outputLiquid.setAttribute('fill-opacity', '0.9');
    }

    // Show clean liquid in filter
    if (prog > 20 && cleanLiquid) {
      cleanLiquid.setAttribute('fill-opacity', (prog - 20) / 100);
    }

    // Remove dirt particles progressively
    dirts.forEach((d, i) => {
      if (d && prog > (i + 1) * 20) {
        d.style.opacity = Math.max(0, 1 - (prog - (i + 1) * 20) / 15);
      }
    });

    // Bubble sound occasionally
    if (Math.random() < 0.03) AudioEngine.playBubble();

    if (prog < 100) {
      requestAnimationFrame(step);
    } else {
      // Complete
      filterMachine.classList.remove('active');
      gear1.classList.remove('spinning');
      gear2.classList.remove('spinning');
      motorLight.classList.remove('active');
      AudioEngine.stopMachineHum();

      SimState.stages[2].completed = true;
      updateScore(20);
      markStepDone(2);
      AudioEngine.playStageComplete();
      AnimHelper.showToast('✅ Penyaringan Selesai! Minyak sudah bersih!');
      AnimHelper.pandaSay('Hebat! Minyak sudah bersih dari kotoran! Siap ke reaktor! ⚗️');

      setTimeout(() => goToStage(3), 1800);
    }
  }
  requestAnimationFrame(step);
}

/* ======== STAGE 3: REACTOR ======== */
let reactorRAF = null;
let reactorStartTime = null;
let reactorAccumulated = 0;
const REACTOR_DURATION = 6000;

function startReactor() {
  if (SimState.stages[3].completed) return;
  if (SimState.reactorRunning) return;

  AudioEngine.playClick();
  disableButton('reactorBtn');
  document.getElementById('reactorPauseBtn').disabled = false;

  SimState.reactorRunning = true;
  SimState.reactorPaused = false;
  AnimHelper.pandaSay('Reaksi sedang berlangsung di dalam reaktor! ⚗️✨');

  const reactorFill = document.getElementById('reactorFill');
  const reactorProgressEl = document.getElementById('reactorProgress');
  const reactorLiquid = document.getElementById('reactorLiquid');
  const swirlGroup = document.getElementById('swirlGroup');
  const glowOverlay = document.getElementById('reactorGlowOverlay');
  const bubbleContainer = document.getElementById('bubbleContainer');

  // Reaction step elements
  const steps = ['rs1','rs2','rs3','rs4'].map(id => document.getElementById(id));
  steps.forEach(s => { if(s) s.classList.add('hidden'); });
  steps[0] && steps[0].classList.remove('hidden');

  // Fill liquid into reactor
  if (reactorLiquid) {
    reactorLiquid.setAttribute('fill-opacity', '0.85');
  }

  // Start glow
  glowOverlay.classList.add('active');

  // Show swirl
  swirlGroup.setAttribute('opacity', '1');

  // Start bubbling
  AnimHelper.startBubbling('#reactorTank', 'bubbleContainer', 40, 160, 100, 180, 500);

  // Also animate reactor liquid fill
  AnimHelper.animateValue({
    from: 0,
    to: 125,
    duration: 1200,
    onUpdate: (v) => {
      if (reactorLiquid) {
        reactorLiquid.setAttribute('height', v);
        reactorLiquid.setAttribute('y', 200 - v);
      }
    }
  });

  reactorStartTime = performance.now();

  function reactorStep(now) {
    if (SimState.reactorPaused) {
      reactorRAF = requestAnimationFrame(reactorStep);
      return;
    }

    const elapsed = now - reactorStartTime + reactorAccumulated;
    const prog = Math.min((elapsed / REACTOR_DURATION) * 100, 100);

    reactorFill.style.width = prog + '%';
    reactorProgressEl.textContent = Math.round(prog);

    // Show reaction steps
    if (prog >= 10 && steps[0]) { steps[0].classList.remove('hidden'); steps[0].classList.add('active'); }
    if (prog >= 30 && steps[1]) { steps[1].classList.remove('hidden'); steps[1].classList.add('active'); }
    if (prog >= 60 && steps[2]) { steps[2].classList.remove('hidden'); steps[2].classList.add('active'); }
    if (prog >= 90 && steps[3]) { steps[3].classList.remove('hidden'); steps[3].classList.add('active'); }

    // Change liquid color as reaction progresses
    if (reactorLiquid) {
      const hue = 40 - prog * 0.3; // shift from yellow towards golden
      reactorLiquid.setAttribute('fill', `hsl(${hue}, 90%, 55%)`);
    }

    if (prog < 100) {
      reactorRAF = requestAnimationFrame(reactorStep);
    } else {
      SimState.reactorRunning = false;
      AnimHelper.stopBubbling('#reactorTank');
      glowOverlay.classList.remove('active');
      swirlGroup.setAttribute('opacity', '0');
      document.getElementById('reactorPauseBtn').disabled = true;

      SimState.stages[3].completed = true;
      updateScore(20);
      markStepDone(3);
      AudioEngine.playStageComplete();
      AnimHelper.showToast('✅ Reaksi Selesai! Biodiesel mulai terbentuk!');
      AnimHelper.pandaSay('Luar biasa! Reaksi berhasil! Sekarang kita pisahkan lapisannya! 🧪');

      setTimeout(() => goToStage(4), 1800);
    }
  }
  reactorRAF = requestAnimationFrame(reactorStep);
}

function pauseReactor() {
  if (!SimState.reactorRunning) return;
  AudioEngine.playClick();
  if (SimState.reactorPaused) {
    // Resume
    SimState.reactorPaused = false;
    reactorStartTime = performance.now();
    document.getElementById('reactorPauseBtn').textContent = '⏸ Jeda';
    AnimHelper.pandaSay('Reaktor dilanjutkan! ⚗️');
  } else {
    // Pause
    SimState.reactorPaused = true;
    reactorAccumulated += performance.now() - reactorStartTime;
    document.getElementById('reactorPauseBtn').textContent = '▶ Lanjut';
    AnimHelper.pandaSay('Reaktor dijeda. Klik lanjut untuk meneruskan.');
  }
}

/* ======== STAGE 4: SEPARATION ======== */
function startSeparation() {
  if (SimState.stages[4].completed) return;
  AudioEngine.playClick();
  disableButton('separationBtn');
  AnimHelper.pandaSay('Proses pemisahan dimulai! Lihat dua lapisan terbentuk! 🟡🟤');

  AudioEngine.startMachineHum();

  const sepFill = document.getElementById('sepFill');
  const sepProgressEl = document.getElementById('sepProgress');
  const glycerolLayer = document.getElementById('glycerolLayer');
  const biodieselLayer = document.getElementById('biodieselLayer');
  const sepLine = document.getElementById('sepLine');
  const tank = document.getElementById('separationTank');

  // Start subtle bubbles
  AnimHelper.startBubbling('#separationTank', 'sepBubbles', 35, 145, 130, 220, 700);

  // Fill the whole tank with mixture first
  const mixtureEl = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  mixtureEl.setAttribute('x', '31');
  mixtureEl.setAttribute('y', '230');
  mixtureEl.setAttribute('width', '118');
  mixtureEl.setAttribute('height', '0');
  mixtureEl.setAttribute('rx', '5');
  mixtureEl.setAttribute('fill', '#B8860B');
  mixtureEl.setAttribute('fill-opacity', '0.8');
  tank.insertBefore(mixtureEl, tank.querySelector('#glycerolLayer'));

  AnimHelper.animateValue({
    from: 0,
    to: 160,
    duration: 1500,
    easing: AnimHelper.easeOut,
    onUpdate: (v) => {
      mixtureEl.setAttribute('height', v);
      mixtureEl.setAttribute('y', 230 - v);
    },
    onDone: () => {
      // Now animate separation — base Y is 230 (bottom of tank window area)
      AnimHelper.animateValue({
        from: 0,
        to: 100,
        duration: 5000,
        easing: AnimHelper.easeInOut,
        onUpdate: (prog) => {
          sepFill.style.width = prog + '%';
          sepProgressEl.textContent = Math.round(prog);

          // Glycerol sinks to bottom: fills 30% of 160px = ~48px from bottom
          const glycH = Math.min((prog / 100) * 48, 48);
          const glycY = 230 - glycH;
          glycerolLayer.setAttribute('height', Math.max(glycH, 0));
          glycerolLayer.setAttribute('y', glycY);
          glycerolLayer.setAttribute('fill-opacity', Math.min(prog / 50, 1));

          // Biodiesel floats above glycerol: fills 60% of 160px = ~96px
          const bioH = Math.min((prog / 100) * 96, 96);
          const bioY = glycY - bioH;
          biodieselLayer.setAttribute('height', Math.max(bioH, 0));
          biodieselLayer.setAttribute('y', bioY);
          biodieselLayer.setAttribute('fill-opacity', Math.min(prog / 60, 1));

          // Fade out mixture
          mixtureEl.setAttribute('fill-opacity', Math.max(0.8 - prog / 80, 0));

          // Show separation line between layers
          if (prog > 40) {
            const lineAlpha = Math.min((prog - 40) / 40, 1);
            sepLine.setAttribute('opacity', lineAlpha);
            sepLine.setAttribute('y1', glycY);
            sepLine.setAttribute('y2', glycY);
            sepLine.setAttribute('x1', '31');
            sepLine.setAttribute('x2', '149');
          }

          if (Math.random() < 0.04) AudioEngine.playBubble();
        },
        onDone: () => {
          mixtureEl.remove();
          AnimHelper.stopBubbling('#separationTank');
          AudioEngine.stopMachineHum();

          SimState.stages[4].completed = true;
          updateScore(20);
          markStepDone(4);
          AudioEngine.playStageComplete();
          AnimHelper.showToast('✅ Pemisahan Berhasil! Biodiesel siap dipanen!');
          AnimHelper.pandaSay('Yeay! Dua lapisan sudah terpisah! Biodieselnya warna kuning cerah! 🌟');

          setTimeout(() => goToStage(5), 1800);
        }
      });
    }
  });
}

/* ======== STAGE 5: FINISH ======== */
function finishSimulation() {
  if (SimState.stages[5].completed) return;
  AudioEngine.playClick();
  SimState.stages[5].completed = true;

  disableButton('finishBtn');
  updateScore(20);

  // Show result bottle with animation
  const bottleWrapper = document.getElementById('resultBottleWrapper');
  bottleWrapper.style.animation = 'bottleAppear 1s cubic-bezier(0.34,1.56,0.64,1) forwards';

  setTimeout(() => {
    // Stars burst
    AnimHelper.burstStars(document.getElementById('starsBurst'));
    // Confetti
    AnimHelper.launchConfetti(document.getElementById('confettiContainer'));
    // Audio
    AudioEngine.playFinale();

    // Show final score panel
    setTimeout(() => {
      const finalScore = document.getElementById('finalScore');
      finalScore.classList.remove('hidden');
      document.getElementById('finalPoints').textContent = SimState.score;
      document.getElementById('finalStars').textContent = SimState.stars;

      // Render stars
      const starsDisplay = document.getElementById('scoreStarsDisplay');
      starsDisplay.textContent = '⭐'.repeat(SimState.stars) + '☆'.repeat(5 - SimState.stars);

      markStepDone(5);
      AnimHelper.pandaSay('SELAMAT! Kamu berhasil membuat Biodiesel! Kamu hebat! 🏆🎉');
    }, 1200);

  }, 800);
}

function replaySimulation() {
  AudioEngine.playClick();
  // Reset state
  Object.assign(SimState, {
    currentStage: 1,
    score: 0,
    stars: 0,
    volume: 0,
    filterProgress: 0,
    reactorProgress: 0,
    sepProgress: 0,
    reactorPaused: false,
    reactorRunning: false,
    stages: { 1:{completed:false},2:{completed:false},3:{completed:false},4:{completed:false},5:{completed:false} }
  });
  pourCount = 0;
  reactorAccumulated = 0;
  if (reactorRAF) cancelAnimationFrame(reactorRAF);

  // Reset UI elements
  document.getElementById('score').textContent = '0';
  document.getElementById('stars').textContent = '0';
  document.getElementById('volFill').style.width = '0%';
  document.getElementById('volumeText').textContent = '0';
  document.getElementById('filterFill').style.width = '0%';
  document.getElementById('filterProgress').textContent = '0';
  document.getElementById('reactorFill').style.width = '0%';
  document.getElementById('reactorProgress').textContent = '0';
  document.getElementById('sepFill').style.width = '0%';
  document.getElementById('sepProgress').textContent = '0';
  document.getElementById('finalScore').classList.add('hidden');

  // Reset SVG elements
  ['tankLiquid','tankSurface'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.setAttribute('height','0'); el.setAttribute('y','103'); }
  });
  const reactorLiquid = document.getElementById('reactorLiquid');
  if (reactorLiquid) { reactorLiquid.setAttribute('height','0'); reactorLiquid.setAttribute('y','200'); }
  ['glycerolLayer','biodieselLayer'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.setAttribute('height','0'); el.setAttribute('fill-opacity','0'); }
  });
  const sepLine = document.getElementById('sepLine');
  if (sepLine) sepLine.setAttribute('opacity','0');

  // Reset step indicators
  for (let i = 1; i <= 5; i++) {
    const dot = document.getElementById(`step-dot-${i}`);
    if (dot) {
      dot.classList.remove('active','done');
      dot.querySelector('.step-circle').textContent = i;
      if (i === 1) dot.classList.add('active');
    }
    if (i < 5) {
      const conn = document.getElementById(`conn-${i}-${i+1}`);
      if (conn) conn.classList.remove('active');
    }
  }

  // Reset buttons
  enableButton('pourBtn', '🫗 TUANGKAN MINYAK');
  enableButton('filterBtn', '⚙️ MULAI PENYARINGAN');
  enableButton('reactorBtn', '⚗️ JALANKAN REAKTOR');
  enableButton('separationBtn', '🧪 MULAI PEMISAHAN');
  enableButton('finishBtn', '🎉 SELESAIKAN SIMULASI!');

  // Hide hints
  document.querySelectorAll('.panda-hint').forEach(h => h.classList.remove('visible'));

  goToStage(1);
  AnimHelper.pandaSay('Siap mulai lagi! Ayo buat biodiesel! 🌱');
  AnimHelper.showToast('🔄 Simulasi diulang dari awal!');
}
