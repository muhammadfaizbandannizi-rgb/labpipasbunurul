/* =============================================
   BIODIESEL SIMULATION - ANIMATION HELPERS
   ============================================= */

const AnimHelper = (() => {

  /* ---- Generic easing ---- */
  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  /* ---- Animate a numeric property over time ----
   * options: { from, to, duration, onUpdate, onDone, easing }
   */
  function animateValue(options) {
    const { from, to, duration, onUpdate, onDone, easing = easeInOut } = options;
    const start = performance.now();
    function step(now) {
      const elapsed = now - start;
      const rawProgress = Math.min(elapsed / duration, 1);
      const progress = easing(rawProgress);
      onUpdate(from + (to - from) * progress, rawProgress);
      if (rawProgress < 1) {
        return requestAnimationFrame(step);
      } else {
        onDone && onDone();
      }
    }
    return requestAnimationFrame(step);
  }

  /* ---- Liquid stream particles ---- */
  function createDroplets(container, x, y, color = '#D4A017', count = 8) {
    for (let i = 0; i < count; i++) {
      const d = document.createElement('div');
      d.className = 'droplet';
      d.style.cssText = `
        left: ${x + (Math.random() - 0.5) * 30}px;
        top: ${y}px;
        background: ${color};
        animation-delay: ${Math.random() * 0.3}s;
        animation-duration: ${0.5 + Math.random() * 0.5}s;
      `;
      container.appendChild(d);
      d.addEventListener('animationend', () => d.remove());
    }
  }

  /* ---- Animate SVG rect height from bottom ----
   * rect element, to a final height value, over duration ms
   */
  function fillTankLiquid(rectEl, containerHeight, fillPercent, duration = 1200) {
    const maxHeight = containerHeight;
    const targetHeight = (fillPercent / 100) * maxHeight;
    const startY = parseFloat(rectEl.getAttribute('y')) || 0;
    const startHeight = parseFloat(rectEl.getAttribute('height')) || 0;
    const baseY = startY + startHeight;

    return new Promise(resolve => {
      animateValue({
        from: startHeight,
        to: targetHeight,
        duration,
        easing: easeOut,
        onUpdate: (val) => {
          rectEl.setAttribute('height', val);
          rectEl.setAttribute('y', baseY - val);
        },
        onDone: resolve
      });
    });
  }

  /* ---- Animate progress bar ---- */
  function animateProgress(fillEl, labelEl, fromPct, toPct, duration, onDone) {
    animateValue({
      from: fromPct,
      to: toPct,
      duration,
      easing: easeInOut,
      onUpdate: (val) => {
        fillEl.style.width = val + '%';
        if (labelEl) labelEl.textContent = Math.round(val);
      },
      onDone
    });
  }

  /* ---- Bubble burst in element ---- */
  function spawnBubble(svgEl, x, y, size = 6) {
    const ns = 'http://www.w3.org/2000/svg';
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', x);
    circle.setAttribute('cy', y);
    circle.setAttribute('r', size);
    circle.setAttribute('fill', 'rgba(255,220,100,0.6)');
    circle.setAttribute('stroke', 'rgba(255,180,50,0.4)');
    circle.setAttribute('stroke-width', '1');

    const dist = 30 + Math.random() * 60;
    const targetY = y - dist;
    const startTime = performance.now();
    const bubbleDuration = 800 + Math.random() * 600;

    svgEl.appendChild(circle);

    function animBubble(now) {
      const t = Math.min((now - startTime) / bubbleDuration, 1);
      const easedT = easeInOut(t);
      const curY = y - (y - targetY) * easedT;
      const sway = Math.sin(t * Math.PI * 3) * 4;
      const scale = 1 - t * 0.5;
      const opacity = 1 - t;
      circle.setAttribute('cy', curY);
      circle.setAttribute('cx', x + sway);
      circle.setAttribute('r', size * scale);
      circle.setAttribute('opacity', opacity);
      if (t < 1) {
        requestAnimationFrame(animBubble);
      } else {
        circle.remove();
      }
    }
    requestAnimationFrame(animBubble);
    AudioEngine.playBubble();
  }

  /* ---- Continuous bubbling ---- */
  let bubbleIntervals = {};
  function startBubbling(svgId, containerId, minX, maxX, minY, maxY, interval = 400) {
    if (bubbleIntervals[svgId]) clearInterval(bubbleIntervals[svgId]);
    const svgEl = document.querySelector(svgId);
    if (!svgEl) return;
    const container = document.getElementById(containerId);

    bubbleIntervals[svgId] = setInterval(() => {
      const x = minX + Math.random() * (maxX - minX);
      const y = minY + Math.random() * (maxY - minY);
      const size = 3 + Math.random() * 7;
      spawnBubble(svgEl, x, y, size);
    }, interval);
  }

  function stopBubbling(svgId) {
    if (bubbleIntervals[svgId]) {
      clearInterval(bubbleIntervals[svgId]);
      delete bubbleIntervals[svgId];
    }
  }

  /* ---- Star burst effect ---- */
  function burstStars(container) {
    const emojis = ['⭐','🌟','✨','💫','🎊','🎉'];
    for (let i = 0; i < 20; i++) {
      const el = document.createElement('div');
      el.className = 'star-particle';
      const angle = (i / 20) * 360;
      const dist = 60 + Math.random() * 100;
      const tx = Math.cos(angle * Math.PI / 180) * dist;
      const ty = Math.sin(angle * Math.PI / 180) * dist;
      el.style.setProperty('--tx', tx + 'px');
      el.style.setProperty('--ty', ty + 'px');
      el.style.left = '50%';
      el.style.top = '50%';
      el.style.transform = 'translate(-50%,-50%)';
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      el.style.animationDelay = (Math.random() * 0.3) + 's';
      container.appendChild(el);
      el.addEventListener('animationend', () => el.remove());
    }
  }

  /* ---- Confetti rain ---- */
  function launchConfetti(container) {
    const colors = ['#FFD54F','#4CAF50','#2196F3','#E91E63','#FF9800','#9C27B0','#00BCD4'];
    for (let i = 0; i < 60; i++) {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      const color = colors[Math.floor(Math.random() * colors.length)];
      const left = Math.random() * 120 - 10;
      const dur = 1.5 + Math.random() * 2;
      const size = 6 + Math.random() * 10;
      el.style.cssText = `
        left: ${left}%;
        top: -20px;
        width: ${size}px;
        height: ${size * 0.6}px;
        background: ${color};
        border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
        animation-duration: ${dur}s;
        animation-delay: ${Math.random() * 1.5}s;
      `;
      container.appendChild(el);
      el.addEventListener('animationend', () => el.remove());
    }
  }

  /* ---- Ripple effect on element ---- */
  function addRipple(parent, x, y) {
    const ripple = document.createElement('div');
    ripple.className = 'ripple-effect';
    ripple.style.left = (x - 10) + 'px';
    ripple.style.top = (y - 10) + 'px';
    parent.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }

  /* ---- Show toast message ---- */
  function showToast(msg, isError = false, duration = 2500) {
    const toast = document.getElementById('successToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden', 'error');
    if (isError) toast.classList.add('error');
    toast.classList.remove('hidden');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.add('hidden'), duration);
  }

  /* ---- Update panda speech ---- */
  function pandaSay(msg) {
    const speech = document.getElementById('pandaSpeech');
    if (!speech) return;
    speech.style.animation = 'none';
    speech.textContent = msg;
    requestAnimationFrame(() => {
      speech.style.animation = 'speechPop 0.4s cubic-bezier(0.17,0.67,0.83,0.67) forwards';
    });
  }

  /* ---- Flash element ---- */
  function flashElement(el, colorClass = 'success-flash') {
    el.classList.add(colorClass);
    el.addEventListener('animationend', () => el.classList.remove(colorClass), { once: true });
  }

  /* ---- Animate SVG fill opacity ---- */
  function fadeInFill(el, duration = 600) {
    return new Promise(resolve => {
      animateValue({
        from: 0,
        to: 1,
        duration,
        onUpdate: (v) => el.setAttribute('fill-opacity', v),
        onDone: resolve
      });
    });
  }

  /* ---- Animate separation layers ---- */
  function animateSeparationLayers(glycerolEl, biodieselEl, sepLineEl, totalHeight = 160) {
    return new Promise(async resolve => {
      const glycerolTarget = totalHeight * 0.3;
      const biodieselTarget = totalHeight * 0.6;

      // Fill from bottom: glycerol first
      await fillTankLiquid(glycerolEl, totalHeight, 30, 1800);
      sepLineEl && sepLineEl.setAttribute('opacity', '1');
      // Then biodiesel on top
      const glycerolBottom = parseFloat(glycerolEl.getAttribute('y'));
      const biodieselStart = glycerolBottom;
      biodieselEl.setAttribute('y', biodieselStart);
      biodieselEl.setAttribute('height', 0);

      await fillTankLiquid(biodieselEl, totalHeight, 55, 2000);
      resolve();
    });
  }

  return {
    animateValue,
    easeInOut,
    easeOut,
    createDroplets,
    fillTankLiquid,
    animateProgress,
    spawnBubble,
    startBubbling,
    stopBubbling,
    burstStars,
    launchConfetti,
    addRipple,
    showToast,
    pandaSay,
    flashElement,
    fadeInFill,
    animateSeparationLayers
  };
})();
