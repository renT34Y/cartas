window.addEventListener("DOMContentLoaded", () => {
  const scroller = document.getElementById("timeline-scroller");
  const stage = document.getElementById("timeline-stage");
  const svg = document.getElementById("red-thread-svg");
  const ghostPath = document.getElementById("thread-ghost-path");
  const glowPath = document.getElementById("thread-glow-path");
  const mainPath = document.getElementById("thread-main-path");
  const looseStrand = document.getElementById("thread-loose-strand");
  const twistTexture = document.getElementById("thread-twist-texture");
  const needle = document.getElementById("thread-needle");
  const prevBtn = document.getElementById("timeline-prev");
  const nextBtn = document.getElementById("timeline-next");
  const scrollHint = document.getElementById("scroll-hint");

  const revealNodes = document.querySelectorAll(".reveal-node");
  const anchors = Array.from(document.querySelectorAll(".thread-anchor"));
  const emaCards = Array.from(document.querySelectorAll(".node-card, .future-card"));

  const isLite = window.matchMedia("(max-width: 820px), (hover: none)").matches;

  let totalPathLength = 0;
  let anchorLengths = [];
  let xProfile = [];
  let endX = 0;

  let targetProgress = 0;
  let currentProgress = 0;
  let progressVelocity = 0;
  let lastFrameTime = 0;
  let rafId = null;
  let drawnProgress = -1;

  let lastScrollLeft = scroller ? scroller.scrollLeft : 0;
  let lastScrollSampleTime = performance.now();
  let scrollVelocityPx = 0;

  const cardPendulums = emaCards.map((card, index) => {
    const parentNode = card.closest(".reveal-node");
    return {
      card,
      parentNode,
      angle: 0,
      angularVelocity: 0,
      stiffness: 75 + (index % 3) * 10,
      damping: 4.2 + (index % 2) * 0.5,
      inertiaFactor: 0.85 + ((index % 3) - 1) * 0.1
    };
  });

  document.querySelectorAll(".node-message p").forEach((p) => {
    p.textContent = p.textContent
      .split("\n")
      .map((line) => line.trim())
      .join("\n")
      .trim();
  });

  const onScreen = new Set();
  if ("IntersectionObserver" in window) {
    const screenObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("en-pantalla", entry.isIntersecting);
        if (entry.isIntersecting) onScreen.add(entry.target);
        else onScreen.delete(entry.target);
      });
    }, { rootMargin: "0px 10%" });
    revealNodes.forEach((node) => screenObserver.observe(node));
  } else {
    revealNodes.forEach((node) => onScreen.add(node));
  }

  function enablePendulumAfterEntrance(node) {
    const card = node.querySelector(".node-card, .future-card");
    if (!card) return;

    const unlock = (e) => {
      if (e && e.target !== card) return;
      card.removeEventListener("transitionend", unlock);
      card.classList.add("pendulum-ready");
    };

    card.addEventListener("transitionend", unlock);
    setTimeout(() => card.classList.add("pendulum-ready"), 850);
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            enablePendulumAfterEntrance(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: "0px -8% 0px 0px", threshold: 0.12 }
    );
    revealNodes.forEach((node) => observer.observe(node));
  } else {
    revealNodes.forEach((node) => {
      node.classList.add("is-visible");
      enablePendulumAfterEntrance(node);
    });
  }

  function centerWithin(el, ancestor) {
    let x = el.offsetWidth / 2;
    let y = el.offsetHeight / 2;
    let node = el;
    while (node && node !== ancestor) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return { x, y };
  }

  function buildOrganicThreadPath() {
    if (!stage || !svg || anchors.length === 0) return;

    const width = stage.offsetWidth;
    const height = stage.offsetHeight;
    if (width === 0 || height === 0) return;

    const isMobile = window.matchMedia("(max-width: 820px)").matches;
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    const points = anchors.map((anchor) => {
      const { x, y } = centerWithin(anchor, stage);
      const node = anchor.closest(".timeline-node, .future-destination");
      const pin = node ? node.querySelector(".node-pin") : null;
      const pinCenter = pin ? centerWithin(pin, stage) : null;
      return { x, y, pinX: pinCenter ? pinCenter.x : null, pinY: pinCenter ? pinCenter.y : null };
    });

    const startX = points[0].x;
    const startY = points[0].y;

    let dMain = `M ${startX.toFixed(1)} ${startY.toFixed(1)}`;
    let dLoose = `M ${startX.toFixed(1)} ${(startY + 5).toFixed(1)}`;

    let prevX = startX;
    let prevY = startY;

    points.forEach((pt, idx) => {
      if (idx > 0) {
        const dx = pt.x - prevX;
        const dir = idx % 2 === 0 ? -1 : 1;
        const sway = (isMobile ? 18 : 32) * dir;

        const c1x = prevX + dx * 0.34;
        const c1y = prevY + sway;
        const c2x = pt.x - dx * 0.32;
        const c2y = pt.y - sway * 0.88;

        dMain += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
        dLoose += ` C ${(c1x + 12).toFixed(1)} ${(c1y - sway * 0.42).toFixed(1)}, ${(c2x - 12).toFixed(1)} ${(c2y + sway * 0.42).toFixed(1)}, ${pt.x.toFixed(1)} ${(pt.y + 4 * dir).toFixed(1)}`;
      }

      const dir = idx % 2 === 0 ? -1 : 1;
      const loopW = isMobile ? 15 : 24;
      const loopH = isMobile ? 18 : 25;
      dMain += ` C ${(pt.x - loopW).toFixed(1)} ${(pt.y - loopH).toFixed(1)}, ${(pt.x + loopW).toFixed(1)} ${(pt.y - loopH).toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;

      if (pt.pinX !== null && pt.pinY !== null) {
        const midY = (pt.y + pt.pinY) / 2;
        const side = isMobile ? 13 : 17;
        dMain += ` Q ${(pt.x + side).toFixed(1)} ${midY.toFixed(1)}, ${pt.pinX.toFixed(1)} ${pt.pinY.toFixed(1)}`;
        dMain += ` Q ${(pt.x - side).toFixed(1)} ${(midY + 6).toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      }

      prevX = pt.x;
      prevY = pt.y;
    });

    ghostPath.setAttribute("d", dMain);
    glowPath.setAttribute("d", dMain);
    mainPath.setAttribute("d", dMain);
    twistTexture.setAttribute("d", dMain);
    looseStrand.setAttribute("d", dLoose);

    totalPathLength = mainPath.getTotalLength();
    const looseLength = looseStrand.getTotalLength();

    mainPath.style.strokeDasharray = `${totalPathLength}`;
    glowPath.style.strokeDasharray = `${totalPathLength}`;
    twistTexture.style.strokeDasharray = `2.5 5.5`;
    looseStrand.style.strokeDasharray = `${looseLength}`;
    looseStrand.dataset.length = `${looseLength}`;

    computeAnchorLengths(points);
    updateTargetFromScroll(true);
  }

  function computeAnchorLengths(points) {
    anchorLengths = [];
    if (totalPathLength <= 0) return;

    const samples = 520;
    const sampled = [];
    xProfile = [];
    let runMaxX = -Infinity;
    for (let i = 0; i <= samples; i++) {
      const len = (i / samples) * totalPathLength;
      const p = mainPath.getPointAtLength(len);
      sampled.push({ len, x: p.x, y: p.y });
      runMaxX = Math.max(runMaxX, p.x);
      xProfile.push({ len, x: runMaxX });
    }
    endX = points.length ? points[points.length - 1].x : 0;

    points.forEach((pt) => {
      let bestLen = 0;
      let bestDist = Infinity;
      sampled.forEach((s) => {
        const dist = Math.hypot(s.x - pt.x, s.y - pt.y);
        if (dist < bestDist) {
          bestDist = dist;
          bestLen = s.len;
        }
      });
      anchorLengths.push(bestLen);
    });
  }

  function updateTargetFromScroll(instant = false) {
    if (!stage || totalPathLength === 0) return;

    const now = performance.now();
    const currentScrollLeft = scroller.scrollLeft;
    const deltaScroll = currentScrollLeft - lastScrollLeft;
    const dtScroll = Math.max(0.008, (now - lastScrollSampleTime) / 1000);

    lastScrollLeft = currentScrollLeft;
    lastScrollSampleTime = now;

    if (!instant) {
      const instantVelocity = deltaScroll / dtScroll;
      scrollVelocityPx = scrollVelocityPx * 0.7 + instantVelocity * 0.3;
    } else {
      scrollVelocityPx = 0;
    }

    const max = scroller.scrollWidth - scroller.clientWidth;
    const slideProgress = max > 0 ? Math.min(1, currentScrollLeft / max) : 1;
    const focusStageX = currentScrollLeft + scroller.clientWidth * (0.62 + 0.38 * slideProgress);

    let ratio = 0;
    if (xProfile.length > 1 && focusStageX > xProfile[0].x) {
      if (focusStageX >= endX) {
        ratio = 1;
      } else {
        let lo = 0;
        let hi = xProfile.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (xProfile[mid].x >= focusStageX) hi = mid;
          else lo = mid + 1;
        }
        const a = xProfile[Math.max(0, lo - 1)];
        const b = xProfile[lo];
        const span = b.x - a.x;
        const t = span > 0 ? (focusStageX - a.x) / span : 1;
        ratio = (a.len + (b.len - a.len) * Math.max(0, Math.min(1, t))) / totalPathLength;
      }
    }

    targetProgress = Math.max(0, Math.min(1, ratio));

    if (instant) {
      currentProgress = targetProgress;
      progressVelocity = 0;
      applyThreadVisuals(currentProgress, 0);
      return;
    }

    if (rafId === null) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(renderThreadFrame);
    }
  }

  function updatePendulumPhysics(dt) {
    scrollVelocityPx *= Math.exp(-7 * dt);
    if (Math.abs(scrollVelocityPx) < 1) {
      scrollVelocityPx = 0;
    }

    const maxDragAngle = 35;
    let rawTargetAngle = scrollVelocityPx * 0.007;
    rawTargetAngle = Math.max(-maxDragAngle, Math.min(maxDragAngle, rawTargetAngle));

    let anyCardSwinging = false;

    cardPendulums.forEach((item) => {
      if (!item.parentNode || !item.parentNode.classList.contains("is-visible")) return;

      // Solo se balancean las tarjetas que se ven
      if (!onScreen.has(item.parentNode)) {
        if (item.angle !== 0 || item.angularVelocity !== 0) {
          item.angle = 0;
          item.angularVelocity = 0;
          item.card.style.transform = "";
        }
        return;
      }

      const targetAngle = rawTargetAngle * item.inertiaFactor * (isLite ? 0.5 : 1);

      const springForce = (targetAngle - item.angle) * item.stiffness;
      const dampingForce = -item.angularVelocity * item.damping;
      const angularAcceleration = springForce + dampingForce;

      item.angularVelocity += angularAcceleration * dt;
      item.angle += item.angularVelocity * dt;

      if (Math.abs(item.angle) > 0.05 || Math.abs(item.angularVelocity) > 0.05 || Math.abs(rawTargetAngle) > 0.05) {
        anyCardSwinging = true;
        const rotY = item.angle * 0.2;
        item.card.style.transform = isLite
          ? `rotate(${item.angle.toFixed(2)}deg)`
          : `rotate(${item.angle.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      } else if (item.angle !== 0 || item.angularVelocity !== 0) {
        item.angle = 0;
        item.angularVelocity = 0;
        item.card.style.transform = "rotate(0deg) rotateY(0deg)";
      }
    });

    return anyCardSwinging;
  }

  function renderThreadFrame(now) {
    rafId = null;

    const dt = Math.min((now - lastFrameTime) / 1000, 0.05) || 0.016;
    lastFrameTime = now;

    const diff = targetProgress - currentProgress;
    const springStrength = 18;
    const damping = 0.78;

    progressVelocity = (progressVelocity + diff * springStrength * dt) * Math.pow(damping, dt * 60);
    currentProgress += progressVelocity * dt * 60 + diff * (1 - Math.exp(-7.5 * dt));

    currentProgress = Math.max(0, Math.min(1, currentProgress));

    const speedMagnitude = Math.abs(diff) + Math.abs(progressVelocity);
    if (Math.abs(currentProgress - drawnProgress) > 0.0002) {
      applyThreadVisuals(currentProgress, speedMagnitude);
    }

    const isPendulumActive = updatePendulumPhysics(dt);
    const isThreadMoving = Math.abs(targetProgress - currentProgress) > 0.00035 || Math.abs(progressVelocity) > 0.00035;

    if (isThreadMoving || isPendulumActive) {
      rafId = requestAnimationFrame(renderThreadFrame);
    } else {
      currentProgress = targetProgress;
      progressVelocity = 0;
      applyThreadVisuals(currentProgress, 0);
    }
  }

  function applyThreadVisuals(progress, speedMagnitude) {
    drawnProgress = progress;
    const drawnLength = totalPathLength * progress;
    const offset = Math.max(0, totalPathLength - drawnLength).toFixed(1);

    mainPath.style.strokeDashoffset = offset;
    glowPath.style.strokeDashoffset = offset;

    const looseLength = parseFloat(looseStrand.dataset.length || "0");
    if (looseLength > 0) {
      const looseOffset = Math.max(0, looseLength * (1 - progress));
      looseStrand.style.strokeDashoffset = `${looseOffset.toFixed(1)}`;
    }

    if (drawnLength > 4 && progress < 0.998) {
      const tipPoint = mainPath.getPointAtLength(drawnLength);
      const behindPoint = mainPath.getPointAtLength(Math.max(0, drawnLength - 4));
      const angleDeg = Math.atan2(tipPoint.y - behindPoint.y, tipPoint.x - behindPoint.x) * (180 / Math.PI);

      const clipRight = Math.max(0, 100 - (tipPoint.x / Math.max(1, stage.offsetWidth)) * 100);
      twistTexture.style.clipPath = `inset(0 ${clipRight.toFixed(2)}% 0 0)`;

      needle.classList.add("active");
      needle.classList.toggle("is-moving", speedMagnitude > 0.004);
      needle.setAttribute(
        "transform",
        `translate(${tipPoint.x.toFixed(1)}, ${tipPoint.y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`
      );
    } else {
      twistTexture.style.clipPath = progress >= 0.998 ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)";
      needle.classList.remove("active", "is-moving");
    }

    anchors.forEach((anchor, i) => {
      const parentBlock = anchor.closest(".timeline-node, .future-destination");
      if (!parentBlock) return;
      if (drawnLength >= (anchorLengths[i] || 0) - 14) {
        parentBlock.classList.add("knot-reached");
      } else {
        parentBlock.classList.remove("knot-reached");
      }
    });
  }

  function updateControls() {
    const max = scroller.scrollWidth - scroller.clientWidth;
    prevBtn.disabled = scroller.scrollLeft <= 4;
    nextBtn.disabled = scroller.scrollLeft >= max - 4;
    scrollHint.classList.toggle("is-hidden", scroller.scrollLeft > 24);
  }

  function stepSize() {
    const first = stage.querySelector(".timeline-node");
    const second = first && first.nextElementSibling;
    return second ? second.offsetLeft - first.offsetLeft : scroller.clientWidth * 0.8;
  }

  prevBtn.addEventListener("click", () => scroller.scrollBy({ left: -stepSize(), behavior: "smooth" }));
  nextBtn.addEventListener("click", () => scroller.scrollBy({ left: stepSize(), behavior: "smooth" }));

  scroller.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

      const box = scroller.getBoundingClientRect();
      const fitsOnScreen = box.height <= window.innerHeight && box.top >= -4 && box.bottom <= window.innerHeight + 4;
      if (!fitsOnScreen) return;

      const max = scroller.scrollWidth - scroller.clientWidth;
      const goingRight = event.deltaY > 0;
      if ((goingRight && scroller.scrollLeft >= max - 1) || (!goingRight && scroller.scrollLeft <= 0)) return;

      event.preventDefault();
      scroller.scrollLeft += event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY;
    },
    { passive: false }
  );

  let drag = null;
  scroller.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag = { x: event.clientX, left: scroller.scrollLeft, moved: false };
  });
  window.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 5) return;
      drag.moved = true;
      scroller.classList.add("is-dragging");
      if (window.getSelection) window.getSelection().removeAllRanges();
    }
    scroller.scrollLeft = drag.left - dx;
  });
  function endDrag() {
    drag = null;
    scroller.classList.remove("is-dragging");
  }
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  scroller.addEventListener("dragstart", (event) => event.preventDefault());

  let rebuildTimer = null;
  function queueRebuild() {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => {
      buildOrganicThreadPath();
      updateControls();
    }, 120);
  }

  buildOrganicThreadPath();
  updateControls();

  if ("ResizeObserver" in window) {
    new ResizeObserver(queueRebuild).observe(stage);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(queueRebuild);
  }

  function fitPhoto(img) {
    const frame = img.closest(".node-photo-frame");
    if (!frame || !img.naturalWidth || !img.naturalHeight) return;
    const ratio = Math.min(1.6, Math.max(0.8, img.naturalWidth / img.naturalHeight));
    frame.style.setProperty("--photo-ratio", ratio.toFixed(3));
  }
  
  stage.querySelectorAll(".node-photo-frame img").forEach((img) => {
    if (img.complete) {
      fitPhoto(img);
    } else {
      img.addEventListener("load", () => {
        fitPhoto(img); // si cambia el tamaño, ResizeObserver rehace el hilo
      }, { once: true });
    }
  });
  
  queueRebuild();

  scroller.addEventListener("scroll", () => {
    updateTargetFromScroll(false);
    updateControls();
  }, { passive: true });

  let lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth !== lastWidth) {
      lastWidth = window.innerWidth;
      queueRebuild();
    } else {
      updateTargetFromScroll(false);
    }
  });

});
