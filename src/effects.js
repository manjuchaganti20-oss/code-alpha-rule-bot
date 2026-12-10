/**
 * Futuristic Visual & Sound Effects Engine
 *
 * Includes:
 * - 60 FPS animated glowing canvas particles
 * - Subtle background layer mouse parallax
 * - Desktop-only custom cursor, radial glow, particle trail, click ripple, magnetic buttons
 * - Touch-device detection that disables custom cursor features automatically
 * - Synthesized subtle Web Audio UI sound effects controlled by user preference
 */

let soundEnabled = true;
let audioCtx = null;

export function setSoundEnabled(enabled) {
  soundEnabled = Boolean(enabled);
}

export function playUiSound(type = 'click') {
  if (!soundEnabled) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'send') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'receive') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.11);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(460, now);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  } catch {
    // Ignore audio context autoplay restrictions safely
  }
}

export function initParticleCanvas() {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  if (prefersReducedMotion) return;

  let width = 0;
  let height = 0;
  const particles = [];
  const PARTICLE_COUNT = 38;

  const resize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      hue: i % 3 === 0 ? '6, 182, 212' : i % 3 === 1 ? '37, 99, 235' : '124, 58, 237',
    });
  }

  const tick = () => {
    ctx.clearRect(0, 0, width, height);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const alpha = isDark ? 0.52 : 0.34;

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.hue}, ${alpha})`;
      ctx.fill();
    }

    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

export function initCursorAndPointerEffects() {
  const isTouchDevice =
    window.matchMedia('(hover: none), (pointer: coarse)').matches ||
    'ontouchstart' in window;

  // Button ripple works nicely on both desktop & touch
  document.addEventListener('click', (event) => {
    const targetBtn = event.target.closest('.ripple-btn');
    if (targetBtn) {
      const rect = targetBtn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement('span');
      ripple.className = 'btn-ripple-span';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
      targetBtn.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 580);
    }
  });

  if (isTouchDevice) {
    return;
  }

  const cursorGlow = document.getElementById('cursor-glow');
  const cursorRing = document.getElementById('cursor-ring');
  const cursorDot = document.getElementById('cursor-dot');
  const parallaxLayers = Array.from(document.querySelectorAll('[data-parallax]'));

  if (!cursorGlow || !cursorRing || !cursorDot) return;

  document.body.classList.add('custom-cursor-active');

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;
  let lastTrailTime = 0;

  const updateCursorHoverState = (target) => {
    const interactive = target?.closest('button, a, input, textarea, [role="button"]');
    cursorRing.classList.toggle('is-hovering', Boolean(interactive));
  };

  document.addEventListener('mousemove', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;

    cursorDot.style.opacity = '1';
    cursorRing.style.opacity = '1';
    cursorGlow.style.opacity = '1';

    cursorDot.style.left = `${mouseX}px`;
    cursorDot.style.top = `${mouseY}px`;
    cursorGlow.style.left = `${mouseX}px`;
    cursorGlow.style.top = `${mouseY}px`;

    updateCursorHoverState(event.target);

    // Subtle parallax shift across depth layers
    const centerX = mouseX - window.innerWidth / 2;
    const centerY = mouseY - window.innerHeight / 2;
    for (let i = 0; i < parallaxLayers.length; i += 1) {
      const layer = parallaxLayers[i];
      const depth = Number(layer.getAttribute('data-parallax')) || 0;
      layer.style.transform = `translate3d(${centerX * depth}px, ${centerY * depth}px, 0)`;
    }

    // Fading particle trail (throttled for 60 FPS smoothness)
    const now = performance.now();
    if (now - lastTrailTime > 36) {
      lastTrailTime = now;
      const trail = document.createElement('span');
      trail.className = 'cursor-trail-particle';
      trail.style.left = `${mouseX}px`;
      trail.style.top = `${mouseY}px`;
      document.body.appendChild(trail);
      window.setTimeout(() => trail.remove(), 550);
    }
  });

  document.addEventListener('mouseleave', () => {
    cursorDot.style.opacity = '0';
    cursorRing.style.opacity = '0';
    cursorGlow.style.opacity = '0';
  });

  // Global click ripple effect
  document.addEventListener('click', (event) => {
    const wave = document.createElement('span');
    wave.className = 'click-ripple';
    wave.style.left = `${event.clientX}px`;
    wave.style.top = `${event.clientY}px`;
    document.body.appendChild(wave);
    window.setTimeout(() => wave.remove(), 560);
  });

  // Magnetic pull on interactive buttons
  document.addEventListener('mousemove', (event) => {
    const magBtn = event.target.closest('[data-magnetic]');
    if (!magBtn) return;
    const rect = magBtn.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.16;
    const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.16;
    magBtn.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  });

  document.addEventListener(
    'mouseout',
    (event) => {
      const magBtn = event.target.closest('[data-magnetic]');
      if (magBtn) {
        magBtn.style.transform = 'translate3d(0, 0, 0)';
      }
    },
    true
  );

  // Smooth spring follow loop for outer cursor ring
  const followLoop = () => {
    ringX += (mouseX - ringX) * 0.2;
    ringY += (mouseY - ringY) * 0.2;
    cursorRing.style.left = `${ringX}px`;
    cursorRing.style.top = `${ringY}px`;
    requestAnimationFrame(followLoop);
  };
  requestAnimationFrame(followLoop);
}
