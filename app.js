/* =============================================
   BIODIESEL SIMULATION - APP CONTROLLER
   ============================================= */

/* ===== PAGE NAVIGATION ===== */
function goToLab() {
  AudioEngine.playClick();
  document.getElementById('landing-page').classList.remove('active');
  document.getElementById('landing-page').classList.add('hidden');
  document.getElementById('lab-page').classList.remove('hidden');
  document.getElementById('lab-page').classList.add('active');
  AnimHelper.pandaSay('Selamat datang di Laboratorium! Mari kita mulai! 🔬');
}

function goToLanding() {
  AudioEngine.playClick();
  document.getElementById('lab-page').classList.remove('active');
  document.getElementById('lab-page').classList.add('hidden');
  document.getElementById('landing-page').classList.remove('hidden');
  document.getElementById('landing-page').classList.add('active');
}

function showGuide() {
  AudioEngine.playClick();
  document.getElementById('guide-modal').classList.remove('hidden');
}

function closeGuide() {
  AudioEngine.playClick();
  document.getElementById('guide-modal').classList.add('hidden');
}

/* ===== HINT SYSTEM ===== */
function showHint(stageNum) {
  AudioEngine.playClick();
  const hintEl = document.getElementById(`hint${stageNum}`);
  if (!hintEl) return;
  if (hintEl.classList.contains('visible')) {
    hintEl.classList.remove('visible');
  } else {
    // Hide all other hints first
    document.querySelectorAll('.panda-hint').forEach(h => h.classList.remove('visible'));
    hintEl.classList.add('visible');
  }

  const hints = [
    null, // index 0 unused
    'Klik tombol "TUANGKAN MINYAK" sebanyak 3 kali untuk mengisi wadah penampungan dengan minyak jelantah! 🛢️',
    'Tekan tombol "MULAI PENYARINGAN" dan tunggu mesin bekerja membersihkan minyak dari kotoran! 🔧',
    'Jalankan reaktor untuk memulai proses reaksi. Kamu bisa jeda kapan saja! ⚗️',
    'Tekan tombol pemisahan dan perhatikan dua lapisan terbentuk secara alami! 🧪',
    'Tekan "SELESAIKAN SIMULASI" untuk mendapatkan bintang dan poinmu! 🏆'
  ];

  if (hints[stageNum]) AnimHelper.pandaSay(hints[stageNum]);
}

/* ===== KEYBOARD SHORTCUTS ===== */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeGuide();
});

/* ===== CLOSE MODAL BY CLICKING OUTSIDE ===== */
document.getElementById('guide-modal')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('guide-modal')) closeGuide();
});

/* ===== ADD CLICK FEEDBACK ON ALL BUTTONS ===== */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (btn && !btn.disabled) {
    btn.classList.add('jello-anim');
    btn.addEventListener('animationend', () => btn.classList.remove('jello-anim'), { once: true });
  }
});

/* ===== PANDA MASCOT CLICK (landing) ===== */
const landingPanda = document.getElementById('landingPanda');
if (landingPanda) {
  landingPanda.addEventListener('click', () => {
    AudioEngine.playClick();
    const messages = [
      'Halo! Aku Panda Bio! 🐼',
      'Biodiesel itu ramah lingkungan! 🌿',
      'Ayo mulai petualangan kita! 🚀',
      'Kamu pasti bisa membuat biodiesel! 💪',
      'Biodiesel dibuat dari minyak nabati! 🌻'
    ];
    const speech = document.getElementById('landingSpeech');
    if (speech) {
      speech.textContent = messages[Math.floor(Math.random() * messages.length)];
    }
  });
}

/* ===== PANDA GUIDE CLICK (in lab) ===== */
const pandaGuide = document.getElementById('pandaGuide');
if (pandaGuide) {
  pandaGuide.addEventListener('click', () => {
    AudioEngine.playClick();
    showHint(SimState.currentStage);
  });
}

/* ===== EQUIPMENT CLICK FEEDBACK ===== */
document.querySelectorAll('.equipment').forEach(eq => {
  eq.addEventListener('click', () => {
    AudioEngine.playClick();
    eq.classList.add('equipment-hit');
    eq.addEventListener('animationend', () => eq.classList.remove('equipment-hit'), { once: true });
  });
});

/* ===== LANDING PANDA AUTO-CYCLE ===== */
let pandaMessages = [
  'Halo! Aku Panda Bio! Siap membuat biodiesel? 🌱',
  'Biodiesel adalah bahan bakar ramah lingkungan! 🌿',
  'Ayo ikuti simulasi seru ini bersama aku! 🐼',
  'Minyak jelantah bisa diubah jadi biodiesel! 🛢️➡️⛽',
  'Klik MULAI PETUALANGAN untuk memulai! 🚀'
];
let pandaMsgIndex = 0;
setInterval(() => {
  if (!document.getElementById('landing-page')?.classList.contains('active')) return;
  pandaMsgIndex = (pandaMsgIndex + 1) % pandaMessages.length;
  const speech = document.getElementById('landingSpeech');
  if (speech) {
    speech.style.animation = 'none';
    speech.textContent = pandaMessages[pandaMsgIndex];
    requestAnimationFrame(() => {
      speech.style.animation = 'speechPop 0.5s cubic-bezier(0.17,0.67,0.83,0.67) forwards';
    });
  }
}, 5000);

/* ===== RESIZE HANDLER ===== */
window.addEventListener('resize', () => {
  // Ensure stages are properly shown
  document.querySelectorAll('.stage:not(.hidden)').forEach(s => {
    s.style.display = 'block';
  });
});

/* ===== INITIAL STATE ===== */
window.addEventListener('DOMContentLoaded', () => {
  // Start on landing page, stage 1 active
  goToStage(1);
  console.log('🌱 Petualangan Biodiesel - Siap!');
});
