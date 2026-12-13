const introPhotos = [
  "pareja/pareja.png",
  "pareja/pareja2.png",
  "pareja/pareja3.png",
  "pareja/pareja4.png",
  "pareja/pareja5.png"
];

const mainScreenPhotos = [
  "kurumi/kurumi.png",
  "kurumi/kurumi2.png",
  "kurumi/kurumi3.png",
  "kurumi/piano.png",
  "kurumi/piano2.png",
  "kurumi/piano3.png",
];

const cornerPhotosPool = [
  "pochacco/pochacco.png",
  "pochacco/pochacco2.png",
  "pochacco/pochacco3.png",
  "pochacco/pochacco4.png",
  "pochacco/pochacco5.png",
  "pochacco/pochacco6.png",
  "pochacco/pochacco7.png"
];

const cornerPositions = [
  "corner-top-left",
  "corner-top-right",
  "corner-bottom-left",
  "corner-bottom-right"
];

const introOverlay = document.getElementById("intro-overlay");
const introHeartBtn = document.getElementById("intro-heart-btn");
const introPhotoRain = document.getElementById("intro-photo-rain");
const mainPhotoRain = document.getElementById("main-photo-rain");
const randomCardBtn = document.getElementById("random-card-btn");
const envelopes = document.querySelectorAll(".envelope-wrapper");

const letterModal = document.getElementById("letter-modal");
const closeModalBtn = document.getElementById("close-modal-btn");

const modalArtistImg = document.getElementById("modal-artist-img");
const modalCardNumber = document.getElementById("modal-card-number");
const modalSongTitle = document.getElementById("modal-song-title");
const modalArtistName = document.getElementById("modal-artist-name");
const modalVideoContainer = document.getElementById("modal-video-container");

const cornerPhotoElements = [
  document.getElementById("corner-photo-1"),
  document.getElementById("corner-photo-2"),
  document.getElementById("corner-photo-3")
];

let activeEnvelopeElement = null;
let isAnimating = false;
let hasEnteredMainScreen = false;

window.addEventListener("DOMContentLoaded", () => {
  drawHeartNebula();

  const isPhone = window.matchMedia("(max-width: 600px)").matches;

  createContinuousPhotoRain(introPhotoRain, introPhotos, {
    totalParticles: isPhone ? 9 : 13,
    minDuration: 4.8,
    maxDuration: 7.4,
    maxOpacity: 0.85,
    extraClass: ""
  });

  createContinuousPhotoRain(mainPhotoRain, mainScreenPhotos, {
    totalParticles: isPhone ? 6 : 10,
    minDuration: 5.5,
    maxDuration: 8.8,
    maxOpacity: 0.65,
    extraClass: "main-screen-photo"
  });

  setupEnvelopesFromHTML();

  startShootingStars();

  introHeartBtn.addEventListener("click", handleHeartClick);

  randomCardBtn.addEventListener("click", openRandomEnvelope);
});

function handleHeartClick() {
  if (hasEnteredMainScreen) return;
  hasEnteredMainScreen = true;

  introOverlay.classList.add("fade-out");

  triggerCardsCascade();

  startSkyLanterns();

  stopShootingStars();

  setTimeout(() => {
    clearShootingStars();
    introOverlay.remove();
    startBackgroundShootingStars();
  }, 900);
}

function createContinuousPhotoRain(container, photoList, options) {
  const fragment = document.createDocumentFragment();
  const { totalParticles, minDuration, maxDuration, maxOpacity, extraClass } = options;

  const indexes = Array.from({ length: totalParticles }, (_, i) => i);
  const columns = shuffleArray(indexes);
  const phases = shuffleArray(indexes);
  const slotWidth = 96 / totalParticles;
  const photoOrder = shuffleArray(photoList);

  for (let i = 0; i < totalParticles; i++) {
    const img = document.createElement("img");
    img.src = photoOrder[i % photoOrder.length];
    img.alt = "";
    img.decoding = "async";
    img.className = `falling-photo ${extraClass}`.trim();

    img.style.left = (2 + (columns[i] + 0.15 + Math.random() * 0.7) * slotWidth).toFixed(2) + "%";

    const duration = (minDuration + Math.random() * (maxDuration - minDuration)).toFixed(2);
    img.style.animationDuration = `${duration}s`;

    img.style.animationDelay = (((phases[i] + Math.random()) / totalParticles) * maxDuration).toFixed(2) + "s";

    const startRot = Math.floor(Math.random() * 28 - 14);
    const endRot = startRot + (Math.random() > 0.5 ? 24 : -24);
    const swayX = Math.floor(Math.random() * 50 - 25);
    const scale = (0.85 + Math.random() * 0.25).toFixed(2);

    img.style.setProperty("--start-rot", `${startRot}deg`);
    img.style.setProperty("--end-rot", `${endRot}deg`);
    img.style.setProperty("--sway-x", `${swayX}px`);
    img.style.setProperty("--photo-scale", scale);
    img.style.setProperty("--max-opacity", maxOpacity);

    fragment.appendChild(img);
  }

  container.replaceChildren(fragment);
}

function getCardDataFromElement(envelope) {
  return {
    id: envelope.dataset.id || Array.prototype.indexOf.call(envelopes, envelope) + 1,
    title: envelope.dataset.title || "Canción Especial",
    artist: envelope.dataset.artist || "Artista",
    artistPhoto: envelope.dataset.photo || "",
    videoUrl: envelope.dataset.video || ""
  };
}

function setupEnvelopesFromHTML() {
  envelopes.forEach((envelope, index) => {
    envelope.style.animationDelay = `${Math.min(index * 0.15, 1.5)}s`;
    envelope.addEventListener("click", () => handleEnvelopeClick(envelope));
  });
}

function triggerCardsCascade() {
  envelopes.forEach((envelope) => {
    envelope.classList.add("cascade-enter");

    envelope.addEventListener(
      "animationend",
      () => {
        envelope.classList.remove("cascade-enter");
        envelope.classList.add("cascade-done");
        envelope.style.animationDelay = "0s";
      },
      { once: true }
    );
  });
}

function openRandomEnvelope() {
  if (isAnimating || activeEnvelopeElement || envelopes.length === 0) return;

  const chosenEnvelope = envelopes[Math.floor(Math.random() * envelopes.length)];
  chosenEnvelope.scrollIntoView({ behavior: "smooth", block: "center" });

  handleEnvelopeClick(chosenEnvelope);
}

function handleEnvelopeClick(envelopeElement) {
  if (isAnimating || activeEnvelopeElement) return;
  isAnimating = true;
  activeEnvelopeElement = envelopeElement;

  envelopeElement.classList.add("stage-1");

  setTimeout(() => {
    envelopeElement.classList.add("stage-2");
  }, 450);

  setTimeout(() => {
    openLetterModal(getCardDataFromElement(envelopeElement));
    isAnimating = false;
  }, 1150);
}

function shuffleArray(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomizeCornerPhotos() {
  const randomPhotos = shuffleArray(cornerPhotosPool).slice(0, 3);
  const randomCorners = shuffleArray(cornerPositions).slice(0, 3);

  cornerPhotoElements.forEach((photoEl, index) => {
    photoEl.src = randomPhotos[index];
    photoEl.className = `corner-polaroid ${randomCorners[index]}`;
    const rotation = (Math.random() * 16 - 8).toFixed(1);
    photoEl.style.setProperty("--polaroid-rot", `${rotation}deg`);
  });
}

function openLetterModal(card) {
  modalArtistImg.src = card.artistPhoto;
  modalArtistImg.alt = card.artist;
  modalCardNumber.textContent = `Carta #${card.id}`;
  modalSongTitle.textContent = card.title;
  modalArtistName.textContent = card.artist;

  randomizeCornerPhotos();

  renderVideoPlayer(card.videoUrl);

  letterModal.classList.add("active");
  letterModal.setAttribute("aria-hidden", "false");
}

const MP3_REGEX = /\.mp3(\?.*)?$/i;

function renderVideoPlayer(videoUrl) {
  modalVideoContainer.innerHTML = "";
  
  const isAudio = MP3_REGEX.test(videoUrl);
  const player = document.createElement(isAudio ? "audio" : "video");
  
  player.src = videoUrl;
  player.controls = true;
  player.autoplay = true;
  
  if (isAudio) {
    player.style.width = "100%";
  } else {
    player.playsInline = true;
    player.style.width = "100%";
    player.style.maxHeight = "min(350px, 50vh)";
    player.style.objectFit = "contain";
  }

  modalVideoContainer.appendChild(player);
}

function closeLetterModal() {
  if (isAnimating || !activeEnvelopeElement) return;
  isAnimating = true;

  letterModal.classList.remove("active");
  letterModal.setAttribute("aria-hidden", "true");
  modalVideoContainer.innerHTML = "";

  setTimeout(() => {
    activeEnvelopeElement.classList.remove("stage-2");
  }, 200);

  setTimeout(() => {
    activeEnvelopeElement.classList.remove("stage-1");
    activeEnvelopeElement = null;
    isAnimating = false;
  }, 750);
}

closeModalBtn.addEventListener("click", closeLetterModal);

letterModal.addEventListener("click", (event) => {
  if (event.target === letterModal) {
    closeLetterModal();
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && letterModal.classList.contains("active")) {
    closeLetterModal();
  }
});

const shootingStarsLayer = document.getElementById("shooting-stars");

const SHOOTING_MODES = {
  intro: { max: 5, delayMin: 600, delayRange: 2200, doubleChance: 0.3, speedMin: 750, speedRange: 650, lengthMin: 110, lengthRange: 120, startYMax: 0.4, hitPhotos: true },
  background: { max: 4, delayMin: 1300, delayRange: 2400, doubleChance: 0.2, speedMin: 600, speedRange: 450, lengthMin: 90, lengthRange: 90, startYMax: 0.3, hitPhotos: false, skyOnly: true, opacity: 0.85 }
};

let shootingLayer = shootingStarsLayer;
let shootingMode = SHOOTING_MODES.intro;

const SHOOTING_HIT_MARGIN = 22;
const PHOTO_FLASH_DURATION = 320;
const PHOTO_FLASH_COOLDOWN = 900;
const SKY_FADE_DISTANCE = 130;

let activeShootingStars = [];
let shootingSpawnTimer = null;
let shootingStarsRunning = false;
let shootingRafId = null;
let shootingLastTime = 0;
const photoFlashCooldown = new WeakMap();

function startShootingStars(layer = shootingStarsLayer, mode = SHOOTING_MODES.intro) {
  if (!layer || shootingStarsRunning) return;
  shootingLayer = layer;
  shootingMode = mode;
  shootingStarsRunning = true;
  shootingSpawnTimer = setTimeout(spawnAndScheduleShootingStar, 400);
}

function startSkyLanterns() {
  const nightBackground = document.querySelector(".camping-night-bg");
  if (!nightBackground || nightBackground.querySelector(".sky-lanterns")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const layer = document.createElement("div");
  layer.className = "sky-lanterns";
  layer.setAttribute("aria-hidden", "true");

  const isPhone = window.matchMedia("(max-width: 600px)").matches;
  const total = isPhone ? 5 : 9;

  const columns = shuffleArray(Array.from({ length: total }, (_, i) => i));
  const slotWidth = 88 / total;

  for (let i = 0; i < total; i++) {
    const depth = Math.random();
    const lantern = document.createElement("span");
    lantern.className = "sky-lantern" + (Math.random() < 0.3 ? " sky-lantern-rose" : "");

    const vars = {
      "--x": `${(4 + (columns[i] + 0.15 + Math.random() * 0.7) * slotWidth).toFixed(1)}%`,
      "--size": (13 + depth * 13).toFixed(1),
      "--peak": (0.55 + depth * 0.4).toFixed(2),
      "--rise": (78 + Math.random() * 16).toFixed(0),
      "--drift": (-40 + Math.random() * 110).toFixed(0),
      "--sway": (8 + Math.random() * 14).toFixed(0),
      "--dur": `${(52 - depth * 14 + Math.random() * 6).toFixed(1)}s`,
      "--delay": `${(((i + Math.random()) / total) * 16).toFixed(1)}s`
    };
    Object.entries(vars).forEach(([name, value]) => lantern.style.setProperty(name, value));
    layer.appendChild(lantern);
  }

  nightBackground.insertBefore(layer, nightBackground.querySelector(".camping-scene-svg"));
}

function startBackgroundShootingStars() {
  const nightBackground = document.querySelector(".camping-night-bg");
  if (!nightBackground || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const layer = document.createElement("div");
  layer.className = "shooting-stars camp-shooting-stars";
  layer.setAttribute("aria-hidden", "true");
  nightBackground.insertBefore(layer, nightBackground.querySelector(".camping-scene-svg"));

  const isPhone = window.matchMedia("(max-width: 600px)").matches;
  startShootingStars(layer, { ...SHOOTING_MODES.background, max: isPhone ? 3 : SHOOTING_MODES.background.max });
}

function stopShootingStars() {
  shootingStarsRunning = false;
  clearTimeout(shootingSpawnTimer);
}

function clearShootingStars() {
  stopShootingStars();
  activeShootingStars.forEach((star) => star.el.remove());
  activeShootingStars = [];
  if (shootingRafId !== null) {
    cancelAnimationFrame(shootingRafId);
    shootingRafId = null;
  }
}

function spawnAndScheduleShootingStar() {
  if (!shootingStarsRunning) return;

  if (!document.hidden && !letterModal.classList.contains("active")) {
    spawnShootingStar();

    if (Math.random() < shootingMode.doubleChance) {
      setTimeout(() => {
        if (shootingStarsRunning) spawnShootingStar();
      }, 120 + Math.random() * 250);
    }
  }

  shootingSpawnTimer = setTimeout(spawnAndScheduleShootingStar, shootingMode.delayMin + Math.random() * shootingMode.delayRange);
}

function spawnShootingStar() {
  if (activeShootingStars.length >= shootingMode.max) return;

  const W = window.innerWidth;
  const H = window.innerHeight;
  const angleRad = (24 + Math.random() * 26) * (Math.PI / 180);
  const dirX = Math.cos(angleRad);
  const dirY = Math.sin(angleRad);
  const fromLeftEdge = Math.random() < 0.35;
  const speed = shootingMode.speedMin + Math.random() * shootingMode.speedRange;
  const length = shootingMode.lengthMin + Math.random() * shootingMode.lengthRange;

  const star = {
    el: document.createElement("div"),
    x: fromLeftEdge ? -20 : -W * 0.05 + Math.random() * W * 0.45,
    y: fromLeftEdge ? Math.random() * H * shootingMode.startYMax : -20 - Math.random() * 40,
    vx: dirX * speed,
    vy: dirY * speed,
    length,
    angleDeg: Math.atan2(dirY, dirX) * (180 / Math.PI),
    limitY: shootingMode.skyOnly ? getSkyLimit() - 8 : null
  };

  star.el.className = "shooting-star";
  star.el.style.width = `${length.toFixed(0)}px`;
  applyShootingStarTransform(star);
  shootingLayer.appendChild(star.el);
  activeShootingStars.push(star);

  if (shootingRafId === null) {
    shootingLastTime = performance.now();
    shootingRafId = requestAnimationFrame(shootingStarsTick);
  }
}

function getSkyLimit() {
  const scene = document.querySelector(".camping-scene-svg");
  const farMountains = scene && scene.querySelector("path");
  if (!farMountains) return window.innerHeight * 0.6;

  const box = scene.getBoundingClientRect();
  const view = scene.viewBox.baseVal;
  const scale = Math.max(box.width / view.width, box.height / view.height);
  return box.bottom - (view.height - farMountains.getBBox().y) * scale;
}

function applyShootingStarTransform(star) {
  star.el.style.transform =
    `translate3d(${(star.x - star.length).toFixed(1)}px, ${(star.y - 1).toFixed(1)}px, 0) rotate(${star.angleDeg.toFixed(1)}deg)`;

  if (star.limitY !== null) {
    const fade = Math.max(0, Math.min(1, (star.limitY - star.y) / SKY_FADE_DISTANCE));
    star.el.style.opacity = (shootingMode.opacity * fade).toFixed(2);
  }
}

function shootingStarsTick(now) {
  const dt = Math.min((now - shootingLastTime) / 1000, 0.05);
  shootingLastTime = now;

  const W = window.innerWidth;
  const H = window.innerHeight;

  const photoRects = [];
  if (shootingMode.hitPhotos) {
    for (const photo of introPhotoRain.children) {
      const rect = photo.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < H) photoRects.push({ photo, rect });
    }
  }

  activeShootingStars = activeShootingStars.filter((star) => {
    const prevX = star.x;
    const prevY = star.y;
    star.x += star.vx * dt;
    star.y += star.vy * dt;

    checkShootingStarHit(prevX, prevY, star.x, star.y, photoRects);

    const isGone = star.y > H + star.length || star.x > W + star.length || (star.limitY !== null && star.y >= star.limitY);
    if (isGone) {
      star.el.remove();
      return false;
    }

    applyShootingStarTransform(star);
    return true;
  });

  if (activeShootingStars.length > 0) {
    shootingRafId = requestAnimationFrame(shootingStarsTick);
  } else {
    shootingRafId = null;
  }
}

function checkShootingStarHit(x0, y0, x1, y1, photoRects) {
  if (photoRects.length === 0) return;

  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12));

  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const px = x0 + (x1 - x0) * t;
    const py = y0 + (y1 - y0) * t;

    for (const { photo, rect } of photoRects) {
      if (
        px >= rect.left - SHOOTING_HIT_MARGIN &&
        px <= rect.right + SHOOTING_HIT_MARGIN &&
        py >= rect.top - SHOOTING_HIT_MARGIN &&
        py <= rect.bottom + SHOOTING_HIT_MARGIN
      ) {
        flashPhoto(photo);
      }
    }
  }
}

function flashPhoto(photo) {
  const now = performance.now();
  if (now - (photoFlashCooldown.get(photo) || 0) < PHOTO_FLASH_COOLDOWN) return;

  if (parseFloat(getComputedStyle(photo).opacity) < 0.25) return;

  photoFlashCooldown.set(photo, now);
  photo.classList.add("photo-flash");
  setTimeout(() => photo.classList.remove("photo-flash"), PHOTO_FLASH_DURATION);
}

function drawHeartNebula() {
  const canvas = document.getElementById("nebula-canvas");
  if (!canvas) return;

  const W = 1200;
  const H = 1140;
  const shownWidth = Math.min(window.innerHeight, window.innerWidth * 1.12) * (window.devicePixelRatio || 1);
  const k = Math.min(1, Math.max(0.5, shownWidth / W));
  canvas.width = Math.round(W * k);
  canvas.height = Math.round(H * k);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(k, k);

  let seed = 20260;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const range = (a, b) => a + rand() * (b - a);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;

  const ph = [rand() * 6.28, rand() * 6.28, rand() * 6.28, rand() * 6.28];
  const noise = (x, y) =>
    (Math.sin(x * 0.009 + ph[0]) +
      Math.sin(y * 0.011 + ph[1]) +
      Math.sin((x - y) * 0.006 + ph[2]) +
      Math.sin((x + y) * 0.015 + ph[3]) * 0.5) / 3.5;

  const CX = 600;
  const CY = 582;
  const ORIGIN_Y = 507;
  const S = 30;
  const heartPoint = (t, k = 1) => {
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const x = CX + hx * S;
    const y = ORIGIN_Y - hy * S;
    return { x: CX + (x - CX) * k, y: CY + (y - CY) * k };
  };

  const stops = [
    [0.0, [255, 190, 110]],
    [0.12, [245, 130, 85]],
    [0.25, [225, 80, 140]],
    [0.38, [180, 80, 215]],
    [0.5, [255, 170, 210]],
    [0.62, [120, 120, 240]],
    [0.75, [235, 90, 165]],
    [0.88, [250, 140, 80]],
    [1.0, [255, 190, 110]]
  ];
  const colorAt = (t) => {
    const u = (t + Math.PI) / (2 * Math.PI);
    for (let i = 1; i < stops.length; i++) {
      if (u <= stops[i][0]) {
        const [u0, c0] = stops[i - 1];
        const [u1, c1] = stops[i];
        const f = (u - u0) / (u1 - u0);
        return c0.map((v, j) => Math.round(v + (c1[j] - v) * f));
      }
    }
    return stops[stops.length - 1][1];
  };
  const brighten = (c, amount) => c.map((v) => Math.round(v + (255 - v) * amount));

  const blob = (x, y, r, c, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${a})`);
    g.addColorStop(0.5, `rgba(${c[0]},${c[1]},${c[2]},${(a * 0.45).toFixed(4)})`);
    g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const edgeWeight = (t) => {
    const d = Math.min(Math.abs(t), Math.PI - Math.abs(t));
    return 0.1 + 0.9 * Math.min(1, d / 0.85);
  };

  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < 80; i++) {
    const t = range(-Math.PI, Math.PI);
    const p = heartPoint(t, range(1.04, 1.2));
    blob(p.x, p.y, range(140, 280), colorAt(t), range(0.06, 0.11) * edgeWeight(t));
  }

  const deep = [[45, 60, 200], [95, 50, 190], [30, 90, 220]];
  for (let i = 0; i < 50; i++) {
    const t = range(-Math.PI, Math.PI);
    const p = heartPoint(t, Math.sqrt(rand()) * 0.62);
    blob(p.x, p.y, range(110, 250), deep[i % 3], range(0.09, 0.15));
  }

  for (let i = 0; i < 420; i++) {
    const t = range(-Math.PI, Math.PI);
    const p = heartPoint(t, 0.97 + gauss() * 0.09);
    const x = p.x + noise(p.x, p.y) * 40;
    const y = p.y + noise(p.y, p.x) * 40;
    blob(x, y, range(28, 95), brighten(colorAt(t), rand() * 0.25), range(0.09, 0.2) * edgeWeight(t));
  }

  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 90; i++) {
    const t = range(-Math.PI, Math.PI);
    const p = heartPoint(t, 0.93 + gauss() * 0.06);
    blob(p.x + noise(p.x, p.y) * 30, p.y + noise(p.y, p.x) * 30, range(25, 60), [14, 4, 28], range(0.12, 0.2) * edgeWeight(t));
  }
  ctx.globalCompositeOperation = "lighter";

  for (let s = 0; s < 24; s++) {
    const t0 = range(-Math.PI, Math.PI);
    const len = range(0.25, 0.6);
    const kBase = 1 + gauss() * 0.06;
    const wobble = range(0.02, 0.05);
    const dir = rand() < 0.5 ? 1 : -1;
    for (let j = 0; j < 20; j++) {
      const t = t0 + dir * (j / 20) * len;
      const p = heartPoint(t, kBase + Math.sin(j * 0.5) * wobble);
      blob(p.x + noise(p.x, p.y) * 18, p.y + noise(p.y, p.x) * 18, range(5, 12), brighten(colorAt(t), 0.5), range(0.1, 0.18) * edgeWeight(t));
    }
  }

  for (let i = 0; i < 220; i++) {
    const t = range(-Math.PI, Math.PI);
    const p = heartPoint(t, 1 + gauss() * 0.012);
    blob(p.x + noise(p.x, p.y) * 8, p.y + noise(p.y, p.x) * 8, range(5, 14), brighten(colorAt(t), 0.6), range(0.15, 0.26) * edgeWeight(t));
  }

  const hotSpots = [
    { t: 0, k: 0.99, r: 100, c: [235, 120, 200], a: 0.18 },
    { t: -2.3, k: 1, r: 100, c: [255, 150, 70], a: 0.5 },
    { t: 1.5, k: 1, r: 85, c: [255, 90, 80], a: 0.45 },
    { t: -1.1, k: 1, r: 70, c: [255, 150, 205], a: 0.4 },
    { t: 2.3, k: 1, r: 70, c: [255, 160, 80], a: 0.4 }
  ];
  hotSpots.forEach((h) => {
    const p = heartPoint(h.t, h.k);
    blob(p.x, p.y, h.r, h.c, h.a);
    blob(p.x, p.y, h.r * 0.35, [255, 235, 235], h.a * 0.45);
  });

  blob(CX, 500, 300, [90, 150, 255], 0.22);
  blob(CX, 500, 130, [190, 225, 255], 0.3);

  const starColors = [[255, 255, 255], [207, 227, 255], [255, 233, 200], [255, 226, 239]];
  for (let i = 0; i < 260; i++) {
    const x = range(30, W - 30);
    const y = range(30, H - 30);
    const c = starColors[Math.floor(rand() * starColors.length)];
    const size = range(0.6, 2.2);
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${range(0.5, 1).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();

    if (i < 16) {
      blob(x, y, 16, c, 0.45);
      const arm = range(10, 22);
      ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},0.55)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm * 1.2);
      ctx.lineTo(x, y + arm * 1.2);
      ctx.stroke();
    }
  }

  ctx.globalCompositeOperation = "destination-out";
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(1, 0.95);
  const fade = ctx.createRadialGradient(0, 0, 520, 0, 0, 590);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,1)");
  ctx.fillStyle = fade;
  ctx.fillRect(-W, -H, W * 2, H * 2);
  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
}