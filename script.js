/**
 * ============================================================
 * ROMANTIC DIGITAL SCRAPBOOK — script.js
 * ============================================================
 * A modular, mobile-first SPA with three visual phases:
 *   Phase 1 — PIN Authentication (custom keypad)
 *   Phase 2 — Gift Box Transition (shake + particle explosion)
 *   Phase 3 — Interactive Scrapbook (scratch-off + music player)
 *
 * All code uses ES6+ with strict mode.
 * DOM elements are safely queried at boot time.
 * ============================================================
 */
'use strict';

/* ──────────────────────────────────────────────────────────────
   0. CONFIGURATION
   ────────────────────────────────────────────────────────────── */

/** @constant {string} CORRECT_PIN — The valid unlock PIN (configurable) */
const CORRECT_PIN = '2103';

/** @constant {number} PIN_LENGTH — Number of digits expected */
const PIN_LENGTH = CORRECT_PIN.length;

/** @constant {number} PARTICLE_COUNT — Petal particles in explosion */
const PARTICLE_COUNT = 30;

/** @constant {string[]} PETAL_COLORS — Rose/pink color palette for petals */
const PETAL_COLORS = [
  '#e8a0b0', '#d4828f', '#f5d0d6', '#c06878',
  '#f0b8c8', '#b76e79', '#fce4ec', '#a04050',
  '#e88098', '#d0a0a8',
];

/**
 * Decorative element positions for the scrapbook.
 * Each entry defines: selector, top, left, rotation, scale.
 */
const DECOR_POSITIONS = [
  { id: 'decor-paper-1',  top: '5%',   left: '-10%',  rotation: -15, scale: 0.8 },
  { id: 'decor-tape-1',   top: '18%',  left: '70%',   rotation: 25,  scale: 1 },
  { id: 'decor-flower-1', top: '35%',  left: '-5%',   rotation: -10, scale: 0.9 },
  { id: 'decor-paper-2',  top: '60%',  left: '75%',   rotation: 12,  scale: 0.7 },
  { id: 'decor-tape-2',   top: '80%',  left: '5%',    rotation: -20, scale: 0.9 },
  { id: 'decor-flower-2', top: '90%',  left: '65%',   rotation: 8,   scale: 0.85 },
];


/* ──────────────────────────────────────────────────────────────
   1. DOM ELEMENT REFERENCES
   ────────────────────────────────────────────────────────────── */

// Phases
const phaseAuth      = document.getElementById('phase-auth');
const phaseGift      = document.getElementById('phase-gift');
const phaseScrapbook = document.getElementById('phase-scrapbook');

// Overlay & Navigation
const loadingOverlay = document.getElementById('loading-overlay');
const backBtn        = document.getElementById('backBtn');

// Auth elements
const pinDisplay = document.getElementById('pinDisplay');
const keypad     = document.getElementById('keypad');
const pinDots    = pinDisplay.querySelectorAll('.pin-dot');

// Gift elements
const giftBox            = document.getElementById('giftBox');
const particleContainer  = document.getElementById('particleContainer');

// Music player elements
const musicPlayer    = document.getElementById('musicPlayer');
const audioElement   = document.getElementById('audioElement');
const playPauseBtn   = document.getElementById('playPauseBtn');
const iconPlay       = document.getElementById('iconPlay');
const iconPause      = document.getElementById('iconPause');
const progressSlider = document.getElementById('progressSlider');
const currentTimeEl  = document.getElementById('currentTime');
const totalTimeEl    = document.getElementById('totalTime');
const bgAudio = document.getElementById('bgAudio');
let bgMusicStarted = false;

// Scratch canvases
const scratchCanvases = document.querySelectorAll('.scratch-canvas');


/* ──────────────────────────────────────────────────────────────
   2. MOBILE VIEWPORT HEIGHT FIX
   ────────────────────────────────────────────────────────────── */

/**
 * Adjusts the --vh CSS custom property to account for
 * the mobile browser address bar. Ensures phases fill
 * the actual visible viewport, not the layout viewport.
 */
function setViewportHeight() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
}

// Set on load and resize
setViewportHeight();
window.addEventListener('resize', setViewportHeight);


/* ══════════════════════════════════════════════════════════════
   MODULE A: AUTHENTICATION (Phase 1)
   ══════════════════════════════════════════════════════════════ */

/** @type {string} currentPin — Accumulates digits as the user taps */
let currentPin = '';

/**
 * Updates the visual PIN dots to reflect the current entry state.
 * Fills dots up to the length of `currentPin` and clears the rest.
 */
function updatePinDisplay() {
  pinDots.forEach((dot, index) => {
    if (index < currentPin.length) {
      dot.classList.add('filled');
    } else {
      dot.classList.remove('filled');
    }
  });
}

/**
 * Handles a digit being pressed on the custom keypad.
 * - Appends digit to `currentPin`.
 * - Once all digits are entered, validates against CORRECT_PIN.
 * - On success: transitions to Phase 2.
 * - On failure: shakes the PIN display and resets.
 *
 * @param {string} digit — The digit character ('0'–'9')
 */
function handleDigitPress(digit) {
  // Don't accept more digits than PIN length
  if (currentPin.length >= PIN_LENGTH) return;

  currentPin += digit;
  updatePinDisplay();

  // Check if all digits have been entered
  if (currentPin.length === PIN_LENGTH) {
    // Small delay so the user sees the last dot fill
    setTimeout(() => {
      if (currentPin === CORRECT_PIN) {
        // ✅ Correct PIN — show loading screen then transition to Phase 2
        showLoading(() => {
          transitionToPhase(phaseAuth, phaseGift);
          updateBackBtnVisibility();
        });
      } else {
        // ❌ Wrong PIN — shake and reset
        pinDisplay.classList.add('shake');
        setTimeout(() => {
          pinDisplay.classList.remove('shake');
          currentPin = '';
          updatePinDisplay();
        }, 400);
      }
    }, 200);
  }
}

/**
 * Handles the delete/backspace button.
 * Removes the last entered digit from `currentPin`.
 */
function handleDelete() {
  if (currentPin.length === 0) return;
  currentPin = currentPin.slice(0, -1);
  updatePinDisplay();
}

/**
 * Keypad click event delegation.
 * Reads `data-key` from each button to determine action.
 */
keypad.addEventListener('click', (e) => {
  const btn = e.target.closest('.key-btn');
  if (!btn) return;

  const key = btn.dataset.key;
  if (key === 'delete') {
    handleDelete();
  } else {
    handleDigitPress(key);
  }
});

// Also support physical keyboard for desktop testing
document.addEventListener('keydown', (e) => {
  // Only handle during auth phase
  if (phaseAuth.classList.contains('hidden')) return;

  if (e.key >= '0' && e.key <= '9') {
    handleDigitPress(e.key);
  } else if (e.key === 'Backspace') {
    handleDelete();
  }
});


/* ══════════════════════════════════════════════════════════════
   MODULE B: PHASE TRANSITIONS & NAVIGATION
   ══════════════════════════════════════════════════════════════ */

/**
 * Shows the fullscreen flower loading overlay for 1.5 seconds.
 * Triggers the callback in the middle (after fade-in is complete),
 * then fades out the loading screen.
 *
 * @param {Function} callback
 */
function showLoading(callback) {
  loadingOverlay.classList.remove('hidden');
  
  setTimeout(() => {
    if (callback) callback();
    
    setTimeout(() => {
      loadingOverlay.classList.add('hidden');
    }, 600);
  }, 600);
}

/**
 * Updates the visibility of the floating back button based on active phase.
 */
function updateBackBtnVisibility() {
  if (phaseAuth && !phaseAuth.classList.contains('hidden')) {
    backBtn.classList.add('hidden');
  } else {
    backBtn.classList.remove('hidden');
  }
}

/**
 * Smoothly transitions between two phases.
 * Fades out the current phase, then fades in the next.
 *
 * @param {HTMLElement} fromPhase — The phase to hide
 * @param {HTMLElement} toPhase   — The phase to reveal
 */
function transitionToPhase(fromPhase, toPhase) {
  fromPhase.classList.add('hidden');

  // Wait for fade-out to mostly complete before showing next
  setTimeout(() => {
    toPhase.classList.remove('hidden');
  }, 600);
}


/* ══════════════════════════════════════════════════════════════
   MODULE C: GIFT BOX (Phase 2)
   ══════════════════════════════════════════════════════════════ */

/** @type {boolean} giftOpened — Prevents re-triggering the gift animation */
let giftOpened = false;

/**
 * Creates a single petal particle at the gift box center.
 * Each petal flies outward in a random direction with gravity.
 *
 * @param {number} x — Center X coordinate
 * @param {number} y — Center Y coordinate
 */
function createPetal(x, y) {
  const petal = document.createElement('div');
  petal.classList.add('petal');

  // Random size between 8px and 22px
  const size = 8 + Math.random() * 14;
  petal.style.width  = `${size}px`;
  petal.style.height = `${size}px`;

  // Random petal shape — alternate between circles and petal-like shapes
  const shapes = [
    '50% 0 50% 0',       // leaf/petal
    '50%',               // circle
    '40% 60% 60% 40%',   // organic blob
    '0 50% 50% 0',       // rotated petal
  ];
  petal.style.borderRadius = shapes[Math.floor(Math.random() * shapes.length)];

  // Random color from palette
  petal.style.background = PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];

  // Start at center of the gift box
  petal.style.left = `${x}px`;
  petal.style.top  = `${y}px`;
  petal.style.position = 'absolute';

  // Random trajectory angle and distance
  const angle    = Math.random() * Math.PI * 2; // 0 to 2π
  const distance = 100 + Math.random() * 200;   // 100–300px
  const duration = 1000 + Math.random() * 800;  // 1–1.8s

  particleContainer.appendChild(petal);

  // Animate using the Web Animations API for smooth burst + gravity
  const destX = Math.cos(angle) * distance;
  const destY = Math.sin(angle) * distance;

  petal.animate([
    {
      transform: 'translate(0, 0) rotate(0deg) scale(0.3)',
      opacity: 1,
    },
    {
      transform: `translate(${destX * 0.5}px, ${destY * 0.5}px) rotate(180deg) scale(1)`,
      opacity: 1,
      offset: 0.35,
    },
    {
      transform: `translate(${destX}px, ${destY + 60}px) rotate(360deg) scale(0.2)`,
      opacity: 0,
    },
  ], {
    duration,
    easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    fill: 'forwards',
  });

  // Remove from DOM after animation
  setTimeout(() => petal.remove(), duration + 100);
}

/**
 * Triggers the full gift-opening sequence:
 * 1. Shake the gift box (0.5s)
 * 2. Spawn particle explosion
 * 3. Transition to Phase 3
 */
function openGift() {
  if (giftOpened) return;
  giftOpened = true;

  // 1. Shake animation via CSS class
  giftBox.classList.add('gift-shake');

  // 2. After shake completes, trigger particle burst
  setTimeout(() => {
    // Get center of the gift box relative to the particle container
    const rect    = giftBox.getBoundingClientRect();
    const contRect = particleContainer.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2 - contRect.left;
    const centerY = rect.top + rect.height / 2 - contRect.top;

    // Spawn particles
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Stagger slightly for a more natural burst
      setTimeout(() => createPetal(centerX, centerY), i * 20);
    }

    // 3. Fade to Phase 3 after particles have started
    setTimeout(() => {
      showLoading(() => {
        transitionToPhase(phaseGift, phaseScrapbook);
        updateBackBtnVisibility();
        // Show music player once scrapbook is visible
        setTimeout(() => {
          musicPlayer.classList.remove('hidden');
          positionDecorElements();
          initScratchCanvases();
        }, 800);
      });
    }, 900);

  }, 550); // Wait for shake to finish (0.5s)
}

// Bind click/touch to gift box
giftBox.addEventListener('click', openGift);
giftBox.addEventListener('touchend', (e) => {
  e.preventDefault();
  openGift();
});


/* ══════════════════════════════════════════════════════════════
   MODULE D: SCRAPBOOK DECORATIONS (Phase 3)
   ══════════════════════════════════════════════════════════════ */

/**
 * Positions decorative elements (torn paper, tape, flowers)
 * at randomized locations with rotation for a handmade feel.
 */
function positionDecorElements() {
  DECOR_POSITIONS.forEach(({ id, top, left, rotation, scale }) => {
    const el = document.getElementById(id);
    if (!el) return;

    el.style.top       = top;
    el.style.left      = left;
    el.style.transform = `rotate(${rotation}deg) scale(${scale})`;
    el.style.opacity   = '0.45';
    el.style.animation = `floatDecor 4s ease-in-out infinite`;
    el.style.setProperty('--rotation', `${rotation}deg`);
    el.style.animationDelay = `${Math.random() * 2}s`;
  });
}


/* ══════════════════════════════════════════════════════════════
   MODULE E: SCRATCH-OFF POLAROIDS (Canvas API)
   ══════════════════════════════════════════════════════════════ */

/**
 * Initializes all scratch-off canvases.
 * Each <canvas> is positioned over its corresponding photo.
 * Filled with a rose-gold cover and "Scratch Me ✨" text.
 * Touch/mouse events erase the canvas to reveal the photo beneath.
 */
function initScratchCanvases() {
  scratchCanvases.forEach((canvas) => {
    const container = canvas.parentElement;
    const rect      = container.getBoundingClientRect();

    // Match canvas dimensions to its photo container
    canvas.width  = rect.width;
    canvas.height = rect.height;

    const ctx = canvas.getContext('2d');

    // ── Fill with rose-gold gradient ──
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#b76e79');
    gradient.addColorStop(0.5, '#d4a0a8');
    gradient.addColorStop(1, '#c06878');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // ── Draw "Scratch Me ✨" text ──
    ctx.fillStyle    = '#fff';
    ctx.font         = `bold ${Math.max(16, canvas.width * 0.07)}px 'Playfair Display', Georgia, serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur   = 4;
    ctx.fillText('Scratch Me ✨', canvas.width / 2, canvas.height / 2);
    ctx.shadowBlur = 0;

    // ── Scratch state tracking ──
    let isScratching  = false;
    let scratchedArea = 0;

    /**
     * Erases the canvas at the given coordinates.
     * Uses `destination-out` composite to cut holes in the fill.
     *
     * @param {number} x — X coordinate relative to canvas
     * @param {number} y — Y coordinate relative to canvas
     */
    function scratch(x, y) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();

      // Track approximate scratched percentage
      scratchedArea++;
      const totalNeeded = (canvas.width * canvas.height) / (Math.PI * 22 * 22 * 4);
      if (scratchedArea > totalNeeded * 0.4) {
        // User scratched enough — auto-clear the rest
        revealFull(canvas, ctx);
      }
    }

    /**
     * Gets the position of a pointer event relative to the canvas.
     * Handles both mouse and touch events.
     *
     * @param {MouseEvent|TouchEvent} e
     * @returns {{ x: number, y: number }}
     */
    function getPos(e) {
      const canvasRect = canvas.getBoundingClientRect();
      const touch = e.touches ? e.touches[0] : e;
      return {
        x: touch.clientX - canvasRect.left,
        y: touch.clientY - canvasRect.top,
      };
    }

    // ── Mouse Events ──
    canvas.addEventListener('mousedown', (e) => {
      isScratching = true;
      const pos = getPos(e);
      scratch(pos.x, pos.y);
      hideBadge(canvas.dataset.polaroid);
    });

    canvas.addEventListener('mousemove', (e) => {
      if (!isScratching) return;
      const pos = getPos(e);
      scratch(pos.x, pos.y);
    });

    canvas.addEventListener('mouseup',    () => { isScratching = false; });
    canvas.addEventListener('mouseleave', () => { isScratching = false; });

    // ── Touch Events ──
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      isScratching = true;
      const pos = getPos(e);
      scratch(pos.x, pos.y);
      hideBadge(canvas.dataset.polaroid);
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (!isScratching) return;
      const pos = getPos(e);
      scratch(pos.x, pos.y);
    }, { passive: false });

    canvas.addEventListener('touchend', () => { isScratching = false; });
  });
}

/**
 * Fades out and removes the canvas to fully reveal the photo.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {CanvasRenderingContext2D} ctx
 */
function revealFull(canvas, ctx) {
  // Animate canvas opacity to 0, then clear
  canvas.style.transition = 'opacity 0.5s ease';
  canvas.style.opacity = '0';

  setTimeout(() => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.style.pointerEvents = 'none';
  }, 500);
}

/**
 * Hides the "Scratch Me" badge for a given polaroid.
 *
 * @param {string} polaroidId — The data-for value of the badge
 */
function hideBadge(polaroidId) {
  const badge = document.querySelector(`.scratch-badge[data-for="${polaroidId}"]`);
  if (badge) badge.classList.add('hidden');
}


/* ══════════════════════════════════════════════════════════════
   MODULE F: SPOTIFY-STYLE MUSIC PLAYER
   ══════════════════════════════════════════════════════════════ */

/** @type {boolean} isPlaying — Current playback state */
let isPlaying = false;

/**
 * Toggles audio playback and updates the play/pause icon.
 */
function togglePlayPause() {
  if (isPlaying) {
    // Jeda Lana Del Rey
    audioElement.pause();
    
    // Lanjutkan musik background (About You)
    bgAudio.play().catch(() => {});
    
    iconPlay.style.display  = 'block';
    iconPause.style.display = 'none';
    playPauseBtn.setAttribute('aria-label', 'Play');
  } else {
    // Mainkan Lana Del Rey
    audioElement.play().catch((err) => {
      console.warn('Audio playback blocked:', err.message);
    });
    
    // Jeda musik background (About You) agar tidak bertabrakan
    bgAudio.pause();
    
    iconPlay.style.display  = 'none';
    iconPause.style.display = 'block';
    playPauseBtn.setAttribute('aria-label', 'Pause');
  }
  isPlaying = !isPlaying;
}

/**
 * Formats a duration in seconds to M:SS string.
 *
 * @param {number} seconds — The time in seconds
 * @returns {string} Formatted time (e.g. "3:05")
 */
function formatTime(seconds) {
  if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Updates the progress slider and time displays
 * as the audio plays. Called on every `timeupdate` event.
 */
function updateProgress() {
  if (!audioElement.duration) return;

  const pct = (audioElement.currentTime / audioElement.duration) * 100;

  // Update slider value and CSS custom property for the green fill
  progressSlider.value = pct;
  progressSlider.style.setProperty('--progress', pct);

  // Update time labels
  currentTimeEl.textContent = formatTime(audioElement.currentTime);
  totalTimeEl.textContent   = formatTime(audioElement.duration);
}

/**
 * Handles user scrubbing (seeking) via the range slider.
 * Calculates new currentTime from the slider percentage.
 */
function handleSeek() {
  if (!audioElement.duration) return;
  const seekTime = (progressSlider.value / 100) * audioElement.duration;
  audioElement.currentTime = seekTime;

  // Update visual immediately
  progressSlider.style.setProperty('--progress', progressSlider.value);
}

// ── Bind player events ──
playPauseBtn.addEventListener('click', togglePlayPause);
audioElement.addEventListener('timeupdate', updateProgress);
progressSlider.addEventListener('input', handleSeek);

// When audio metadata loads, display total duration
audioElement.addEventListener('loadedmetadata', () => {
  totalTimeEl.textContent = formatTime(audioElement.duration);
});

// Reset to play icon when audio ends
audioElement.addEventListener('ended', () => {
  isPlaying = false;
  iconPlay.style.display  = 'block';
  iconPause.style.display = 'none';
  playPauseBtn.setAttribute('aria-label', 'Play');
  // Lanjutkan musik background otomatis jika lagu Lana habis
  bgAudio.play().catch(() => {});
  progressSlider.value = 0;
  progressSlider.style.setProperty('--progress', 0);
});


/* ══════════════════════════════════════════════════════════════
   MODULE G: BACKGROUND PARTICLES ENGINE (Canvas)
   ══════════════════════════════════════════════════════════════ */

/**
 * Initializes the background particle system drawing drifting/falling
 * flower petals and mini-hearts continuously.
 */
function initBackgroundParticles() {
  const canvas = document.getElementById('bg-particle-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  let width = window.innerWidth;
  let height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
  
  window.addEventListener('resize', () => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
  });
  
  const particles = [];
  const particleCount = 35;
  const colors = ['#e8a0b0', '#d4828f', '#f5d0d6', '#c06878', '#f0b8c8', '#b76e79'];
  
  class Particle {
    constructor() {
      this.reset();
      this.y = Math.random() * height; // initial spread
    }
    
    reset() {
      this.x = Math.random() * width;
      this.y = -20;
      this.size = 5 + Math.random() * 10;
      this.speedY = 0.8 + Math.random() * 1.5;
      this.speedX = -0.5 + Math.random() * 1.2;
      this.type = Math.random() < 0.65 ? 'petal' : 'heart';
      this.color = colors[Math.floor(Math.random() * colors.length)];
      this.rotation = Math.random() * 360;
      this.rotationSpeed = -1.5 + Math.random() * 3;
      this.opacity = 0.35 + Math.random() * 0.5;
      this.swingAmount = 0.4 + Math.random() * 1.2;
      this.swingSpeed = 0.01 + Math.random() * 0.02;
      this.swingAngle = Math.random() * Math.PI;
    }
    
    update() {
      this.y += this.speedY;
      this.swingAngle += this.swingSpeed;
      this.x += this.speedX + Math.sin(this.swingAngle) * this.swingAmount;
      this.rotation += this.rotationSpeed;
      
      if (this.y > height + 20 || this.x < -20 || this.x > width + 20) {
        this.reset();
      }
    }
    
    draw() {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate((this.rotation * Math.PI) / 180);
      ctx.globalAlpha = this.opacity;
      ctx.fillStyle = this.color;
      
      if (this.type === 'petal') {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-this.size/2, -this.size, -this.size, -this.size/2, 0, 0);
        ctx.bezierCurveTo(this.size/2, -this.size, this.size, -this.size/2, 0, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        const d = this.size;
        ctx.moveTo(0, d / 4);
        ctx.quadraticCurveTo(-d / 2, -d / 2, -d, d / 4);
        ctx.quadraticCurveTo(-d, d, 0, d * 1.3);
        ctx.quadraticCurveTo(d, d, d, d / 4);
        ctx.quadraticCurveTo(d / 2, -d / 2, 0, d / 4);
        ctx.closePath();
        ctx.fill();
      }
      
      ctx.restore();
    }
  }
  
  for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle());
  }
  
  function animate() {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }
    requestAnimationFrame(animate);
  }
  
  animate();
}

/* ══════════════════════════════════════════════════════════════
   MODULE H: BACK NAVIGATION EVENT
   ══════════════════════════════════════════════════════════════ */

backBtn.addEventListener('click', () => {
  if (!phaseGift.classList.contains('hidden')) {
    // Back from Gift to Auth
    showLoading(() => {
      transitionToPhase(phaseGift, phaseAuth);
      currentPin = '';
      updatePinDisplay();
      setTimeout(updateBackBtnVisibility, 100);
    });
  } else if (!phaseScrapbook.classList.contains('hidden')) {
    // Back from Scrapbook to Gift
    showLoading(() => {
      transitionToPhase(phaseScrapbook, phaseGift);
      
      // Reset gift box opened state so user can re-open
      giftOpened = false;
      giftBox.classList.remove('gift-shake');
      
      // Stop and reset audio playback
      if (isPlaying) {
        audioElement.pause();
        isPlaying = false;
        iconPlay.style.display  = 'block';
        iconPause.style.display = 'none';
        playPauseBtn.setAttribute('aria-label', 'Play');
        // Lanjutkan background music jika user kembali ke halaman sebelumnya
        bgAudio.play().catch(() => {});
      }
      musicPlayer.classList.add('hidden');
      
      setTimeout(updateBackBtnVisibility, 100);
    });
  }
});


/* ══════════════════════════════════════════════════════════════
   MODULE I: INITIALIZATION
   ══════════════════════════════════════════════════════════════ */

/**
 * Boot-up routine. Runs after DOM is fully ready.
 * - Ensures correct initial phase visibility.
 * - Triggers the background particles.
 * - Runs the initial boot loader overlay.
 */
function init() {
  // Ensure Phase 1 is visible, others hidden
  phaseAuth.classList.remove('hidden');
  phaseGift.classList.add('hidden');
  phaseScrapbook.classList.add('hidden');
  musicPlayer.classList.add('hidden');
  updateBackBtnVisibility();

  // Show loading overlay on initial boot, then fade it out after 1.5 seconds
  loadingOverlay.classList.remove('hidden');
  setTimeout(() => {
    loadingOverlay.classList.add('hidden');
  }, 1500);

  // Initialize the falling particles
  initBackgroundParticles();

  // Log startup for debugging
  console.log(
    '%c💗 Romantic Digital Scrapbook loaded!',
    'color: #b76e79; font-size: 14px; font-weight: bold;'
  );
  console.log(`PIN length: ${PIN_LENGTH} digits`);
}

// Memutar background music pada klik/sentuhan pertama user
document.body.addEventListener('click', () => {
  if (!bgMusicStarted) {
    bgAudio.volume = 0.4; // Atur volume background (40%) agar tidak terlalu keras
    bgAudio.play().catch((err) => console.log('Autoplay blocked:', err));
    bgMusicStarted = true;
  }
});

// Run init when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
