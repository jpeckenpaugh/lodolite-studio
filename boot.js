(async () => {
  const boot = document.querySelector('#boot');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isProjectsMode = () => document.body.dataset.mode === "projects";
  const orbitRings = [
    { el: document.querySelector('.orbit--inner .orbit-face'), step: -30 },
    { el: document.querySelector('.orbit--mid .orbit-face'), step: 30 },
    { el: document.querySelector('.orbit--outer .orbit-face'), step: 60 },
    { el: document.querySelector('.orbit--edge .orbit-face'), step: 10 },
  ].filter((ring) => ring.el);
  const orbitRipples = new Map();
  const shadowModels = Array.from(document.querySelectorAll('.model-shadow'));
  const shadowOrder = ['gem', 'human', 'chip', 'buddha'];
  let spinnerShowModel = null;
  let pendingSpinnerModel = null;
  let guided = false;
  const gemShadow = document.querySelector('.model-shadow[data-model="gem"]');
  if (gemShadow && new URLSearchParams(location.search).get('gem') !== 'classic') {
    gemShadow.src = 'shadows/gem-crystal.png';
  }

  function featureShadow(name) {
    shadowModels.forEach((image) => {
      image.classList.toggle('is-featured', image.dataset.model === name);
    });
    document.querySelectorAll('.project-card').forEach((card) => {
      card.classList.toggle('is-featured', card.dataset.slot === name);
    });
    document.querySelectorAll('.figure-button').forEach((button) => {
      const select = button.querySelector('.figure-select');
      button.removeAttribute('aria-current');
      if (!select) return;
      if (name && button.dataset.figure === name) {
        select.setAttribute('aria-current', 'true');
      } else {
        select.removeAttribute('aria-current');
      }
    });
  }

  function setSpinner(name) {
    if (!shadowOrder.includes(name)) {
      return;
    }
    if (typeof spinnerShowModel === "function") {
      spinnerShowModel(name);
    } else {
      pendingSpinnerModel = name;
    }
  }

  const wheelEl = document.querySelector("#figure-wheel");
  const wheelParam = new URLSearchParams(location.search).get("wheel");
  const WHEEL_BASE = {
    gem: [-0.25, -0.25],
    human: [0.25, -0.25],
    buddha: [-0.25, 0.25],
    chip: [0.25, 0.25],
  };
  let wheelAngle = 0;
  let sceneMode = "emblem";
  let sceneFigure = "";
  let scenePendingReady = false;
  let resizeTimer = 0;

  function wheelEnabled() {
    if (wheelParam === "1") return true;
    if (wheelParam === "0") return false;
    return (
      innerWidth >= 820 &&
      innerHeight >= 600 &&
      innerWidth / innerHeight >= 1.05
    );
  }

  function setWheelAngle(angle, immediate) {
    let next = angle;
    if (!immediate) {
      next += Math.round((wheelAngle - next) / 360) * 360;
    }
    wheelAngle = next;
    if (!wheelEl) return;
    if (immediate) {
      wheelEl.classList.add("is-instant");
      wheelEl.style.setProperty("--wheel-angle", angle + "deg");
      void wheelEl.offsetWidth;
      wheelEl.classList.remove("is-instant");
      return;
    }
    wheelEl.style.setProperty("--wheel-angle", next + "deg");
  }

  function stageWheel(figure, immediate) {
    if (!wheelEnabled() || !figure || !WHEEL_BASE[figure]) {
      setWheelAngle(0, immediate);
      return;
    }
    const [bx, by] = WHEEL_BASE[figure];
    const base =
      (Math.atan2(by * innerHeight, bx * innerWidth) * 180) / Math.PI;
    let target = 180 - base;
    target = (((target + 180) % 360) + 360) % 360 - 180;
    setWheelAngle(target, immediate);
  }

  function setFocusScale(figure) {
    if (!wheelEl) return;
    if (!wheelEnabled() || !figure) {
      wheelEl.style.removeProperty("--focus-scale");
      return;
    }
    const radius = 0.25 * Math.hypot(innerWidth, innerHeight);
    const stageX = innerWidth / 2 - radius;
    const bubbleWidth = Math.min(544, innerWidth - 32);
    const bubbleLeft = innerWidth - bubbleWidth - 16;
    const margin = 12;
    const leftRoom = stageX - margin;
    const rightRoom = bubbleLeft - margin - stageX;
    const verticalRoom = innerHeight / 2 - margin;
    if (isProjectsMode()) {
      const card = Array.from(document.querySelectorAll(".project-card")).find(
        (item) => item.dataset.slot === figure,
      );
      const cardWidth = card && card.offsetWidth > 0 ? card.offsetWidth : 300;
      const cardHeight = card && card.offsetHeight > 0 ? card.offsetHeight : 160;
      const halfW = cardWidth / 2;
      const halfH = cardHeight / 2;
      const scale = Math.max(
        0.55,
        Math.min(
          1,
          leftRoom / halfW,
          rightRoom / halfW,
          verticalRoom / halfH,
        ),
      );
      wheelEl.style.setProperty("--focus-scale", scale.toFixed(3));
      return;
    }
    const half = Math.min(512, 0.44 * Math.min(innerWidth, innerHeight)) / 2;
    const scale = Math.max(
      0.55,
      Math.min(1, leftRoom / half, rightRoom / half),
    );
    wheelEl.style.setProperty("--focus-scale", scale.toFixed(3));
  }

  function applyScene(mode, figure, immediate) {
    const next = mode === "focus" || mode === "overview" ? mode : "emblem";
    sceneMode = next;
    sceneFigure = next === "focus" ? figure || "" : "";
    document.body.dataset.scene = next;
    document.body.dataset.figure = next === "focus" ? figure || "" : "";
    const wheelOn = wheelEnabled();
    if (next === "focus" && figure) {
      stageWheel(figure, immediate);
    } else {
      setWheelAngle(0, immediate);
      setFocusScale("");
    }
    const indexHost = document.getElementById("idx-agent");
    if (indexHost) {
      const side =
        !wheelOn &&
        next === "focus" &&
        (figure === "human" || figure === "chip")
          ? "left"
          : "right";
      indexHost.dataset.lodoliteSide = side;
      if (
        !wheelOn &&
        next === "focus" &&
        (figure === "chip" || figure === "buddha")
      ) {
        indexHost.dataset.lodoliteLift = "up";
      } else {
        indexHost.removeAttribute("data-lodolite-lift");
      }
    }
    if (!boot.hasAttribute("data-ready")) {
      if (next === "focus" && figure) setFocusScale(figure);
      scenePendingReady = true;
      return;
    }
    scenePendingReady = false;
    if (next === "focus" && figure) {
      featureShadow(figure);
      setFocusScale(figure);
      turnOrbits(1);
      rippleOrbits();
      if (!isProjectsMode()) setSpinner(figure);
      return;
    }
    featureShadow("");
    if (!isProjectsMode()) setSpinner("gem");
    if (next === "overview") {
      turnOrbits(1);
      rippleOrbits();
    }
  }

  window.addEventListener("lodolite:scene", (event) => {
    const detail = event && event.detail;
    if (!detail || typeof detail.mode !== "string") {
      return;
    }
    applyScene(detail.mode, detail.figure);
  });

  window.addEventListener("resize", () => {
    if (resizeTimer) {
      clearTimeout(resizeTimer);
    }
    resizeTimer = window.setTimeout(() => {
      resizeTimer = 0;
      applyScene(sceneMode, sceneFigure, true);
    }, 140);
  });

  const figureButtons = Array.from(document.querySelectorAll(".figure-button"));
  figureButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      if (
        event.target &&
        typeof event.target.closest === "function" &&
        event.target.closest(".project-actions")
      ) {
        return;
      }
      if (!boot.hasAttribute("data-ready")) {
        return;
      }
      const figure = button.dataset.figure;
      if (!figure) {
        return;
      }
      try {
        if (isProjectsMode()) {
          window.dispatchEvent(
            new CustomEvent("lodolite:project-select", {
              detail: { slot: figure },
            }),
          );
        } else {
          window.dispatchEvent(
            new CustomEvent("lodolite:select", { detail: { figure } }),
          );
        }
      } catch (error) {}
    });
  });

  const catalogueButton = document.querySelector("#catalogue-button");
  if (catalogueButton) {
    catalogueButton.addEventListener("click", () => {
      try {
        window.dispatchEvent(new CustomEvent("lodolite:catalogue"));
      } catch (error) {}
    });
  }

  function showStudioModel(name) {
    if (isProjectsMode()) {
      return;
    }
    if (!shadowOrder.includes(name)) {
      return;
    }
    guided = true;
    featureShadow(name);
    turnOrbits(1);
    rippleOrbits();
    setSpinner(name);
  }

  window.addEventListener('lodolite:model', (event) => {
    if (isProjectsMode()) {
      return;
    }
    const model = event && event.detail && event.detail.model;
    if (typeof model === 'string') {
      showStudioModel(model);
    }
  });

  function turnOrbits(steps = 1) {
    orbitRings.forEach((ring) => {
      const turns = Number(ring.el.dataset.orbitTurn || 0) + ring.step * steps;
      ring.el.dataset.orbitTurn = String(turns);
      ring.el.style.setProperty('--orbit-turn', turns + 'deg');
    });
  }

  function rippleOrbits() {
    if (reduceMotion || !orbitRings.length) return;
    orbitRings.forEach((ring, index) => {
      const previous = orbitRipples.get(ring.el);
      if (previous) previous.cancel();
      const ripple = ring.el.animate(
        [
          { scale: 1, offset: 0, easing: 'ease-out' },
          { scale: .98, offset: .34, easing: 'ease-in-out' },
          { scale: 1.02, offset: .67, easing: 'ease-in-out' },
          { scale: 1, offset: 1 },
        ],
        {
          duration: 300,
          delay: index * 100,
          easing: 'ease-in-out',
          fill: 'none',
        }
      );
      orbitRipples.set(ring.el, ripple);
      ripple.finished
        .catch(() => {})
        .then(() => {
          if (orbitRipples.get(ring.el) === ripple) {
            orbitRipples.delete(ring.el);
          }
        });
    });
  }

  function startOrbitTurns() {
    if (!orbitRings.length) return;
    const turnMs = duration / 4;
    for (let index = 0; index < 4; index += 1) {
      setTimeout(() => {
        if (guided || isProjectsMode()) {
          return;
        }
        turnOrbits(1);
        rippleOrbits();
        featureShadow(shadowOrder[(index + 1) % shadowOrder.length]);
      }, index * turnMs);
    }
  }

  const params = new URLSearchParams(location.search);
  const preview = params.has('preview');
  const asset = preview || params.has('reduced') ? 'boot-small' : 'boot';
  const fps = 30;
  const stride = 2 * fps;
  const cycle = stride * 4;
  const duration = cycle * 1000 / fps;
  // Proportional advances from ldlt-fiveseven 0.1.0, smooth 5x.
  const wordmark = document.querySelector('#wordmark');
  let offset = 0;
  const letters = [28, 28, 28, 28, 18, 18, 28, 27].map(width => {
    const letter = document.createElement('span');
    letter.style.width = width + 'px';
    letter.style.setProperty('--letter-x', -offset + 'px');
    offset += width;
    wordmark.append(letter);
    return letter;
  });
  const poster = new Image(128, 128);
  poster.alt = '';
  poster.src = asset + '-gem.png?v=130';
  boot.append(poster);

  let spinStarted = false;
  let spinTimelinePromise = null;

  function loadSpinTimeline() {
    if (spinTimelinePromise) return spinTimelinePromise;
    spinTimelinePromise = (async () => {
      const response = await fetch(asset + '.webp?v=130');
      if (!response.ok) throw new Error('boot.webp ' + response.status);
      const data = await response.arrayBuffer();
      const decoder = new ImageDecoder({ data, type: 'image/webp' });
      await decoder.tracks.ready;
      const track = decoder.tracks.selectedTrack;
      const frameCount = track && track.frameCount ? track.frameCount : 240;
      return { decoder, frameCount };
    })();
    return spinTimelinePromise;
  }

  async function enableSpin() {
    if (spinStarted || preview || typeof ImageDecoder !== 'function') {
      return;
    }
    spinStarted = true;
    const labels = ['Gem', 'Human', 'Chip', 'Buddha'];
    const canvas = document.createElement('canvas');
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const backingSize = Math.round(128 * pixelRatio);
    canvas.width = canvas.height = backingSize;
    canvas.style.width = '128px';
    canvas.style.height = '128px';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let timeline;
    try {
      timeline = await loadSpinTimeline();
    } catch (error) {
      console.warn('Skipping static model frames', error);
      return;
    }
    const { decoder, frameCount } = timeline;
    const stride = Math.round(frameCount / labels.length);
    const cache = new Map();
    const cacheLimit = 64;
    let currentTick = 0;
    let spinFrame = 0;
    let spinToken = 0;

    const frameAt = async (frameIndex) => {
      const index = ((Math.round(frameIndex) % frameCount) + frameCount) % frameCount;
      const cached = cache.get(index);
      if (cached) return cached;
      const { image } = await decoder.decode({ frameIndex: index });
      const bitmap = await createImageBitmap(image);
      image.close();
      cache.set(index, bitmap);
      while (cache.size > cacheLimit) {
        const oldest = cache.keys().next().value;
        const stale = cache.get(oldest);
        cache.delete(oldest);
        if (stale && stale.close) stale.close();
      }
      return bitmap;
    };

    const paint = async (atTick) => {
      const bitmap = await frameAt(atTick);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    };

    const animateTo = (target, duration) => {
      spinToken += 1;
      const token = spinToken;
      if (spinFrame) {
        cancelAnimationFrame(spinFrame);
        spinFrame = 0;
      }
      const startTick = currentTick;
      const delta = target - startTick;
      const startTime = performance.now();
      const step = async (now) => {
        if (token !== spinToken) return;
        const t = Math.min(1, Math.max(0, (now - startTime) / duration));
        const pos = startTick + delta * t;
        currentTick = ((pos % frameCount) + frameCount) % frameCount;
        try {
          await paint(pos);
        } catch (error) {}
        if (token !== spinToken) return;
        if (t < 1) {
          spinFrame = requestAnimationFrame(step);
        } else {
          spinFrame = 0;
          currentTick = ((target % frameCount) + frameCount) % frameCount;
        }
      };
      spinFrame = requestAnimationFrame(step);
    };

    const showModel = (name) => {
      const index = shadowOrder.indexOf(name);
      if (index < 0) {
        return;
      }
      boot.setAttribute('aria-label', 'Lodolite ' + labels[index]);
      const base = index * stride;
      const current = ((currentTick % frameCount) + frameCount) % frameCount;
      let target = base;
      if (target < current - 0.5) {
        target += frameCount;
      }
      if (Math.abs(target - current) < 1) {
        if (spinFrame) {
          spinToken += 1;
          cancelAnimationFrame(spinFrame);
          spinFrame = 0;
        }
        currentTick = base;
        paint(base).catch(() => {});
        return;
      }
      const quarters = (target - current) / stride;
      const duration = Math.round(Math.min(1900, 650 + quarters * 350));
      animateTo(target, duration);
    };

    try {
      await paint(0);
    } catch (error) {
      console.warn('Skipping static model frames', error);
      return;
    }
    boot.replaceChildren(canvas);
    boot.classList.add('spin-ready');
    boot.setAttribute('aria-label', 'Lodolite Gem');
    spinnerShowModel = showModel;
    if (pendingSpinnerModel) {
      const pending = pendingSpinnerModel;
      pendingSpinnerModel = null;
      showModel(pending);
    }
  }

  function finish(interactive = false) {
    if (!boot.classList.contains('resting')) {
      if (!boot.classList.contains('spin-ready')) {
        boot.replaceChildren(poster);
      }
      boot.classList.add('resting');
      boot.setAttribute('aria-label', 'Lodolite gem');
      signalReady();
    }
    if (interactive) {
      if (!guided && !isProjectsMode()) {
        featureShadow('gem');
      }
      if (
        isProjectsMode() &&
        scenePendingReady &&
        document.body.dataset.scene
      ) {
        applyScene(sceneMode, sceneFigure, true);
      }
      enableSpin();
    }
  }

  function signalReady() {
    if (boot.hasAttribute('data-ready')) return;
    boot.setAttribute('data-ready', '');
    document.dispatchEvent(new Event('studio-ready'));
  }

  function revealLetters() {
    const revealDuration = duration / 2;
    const interval = revealDuration / letters.length;
    setTimeout(signalReady, 2000);
    letters.forEach((letter, i) => {
      letter.animate([{opacity: 0}, {opacity: 1}], {
        duration: interval, delay: i * interval, easing: 'ease-in-out', fill: 'both'
      });
    });
    const shadow = document.querySelector('#wordmark-shadow');
    if (shadow) {
      shadow.animate([{opacity: 0}, {opacity: 1}], {
        duration: revealDuration, easing: 'ease-in-out', fill: 'both'
      });
    }
  }

  if (!preview) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish(true);
    boot.replaceChildren(poster);
    revealLetters();
    setTimeout(() => finish(true), 2600);
    return;
  }

  // Only the interactive reduced-model preview needs random access to poses.
  const models = ['gem', 'human', 'npu', 'buddha'];
  const frontPose = [4, 4, 49, 4];
  const boxes = [[57,29,206,266], [30,22,260,286], [11,44,298,233], [29,24,262,271]];
  const poses = 50;
  const count = 100;
  const overlap = count - stride;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return finish();
  try {
    const frames = await Promise.all(models.map(model =>
      Promise.all(Array.from({length: poses}, async (_, i) => {
        const image = new Image();
        image.src = 'frames/' + model + '/' + String(i).padStart(2, '0') + '.png?v=130';
        await image.decode();
        return image;
      }))
    ));
    boot.replaceChildren(canvas);
    revealLetters();
    // Add weighted premultiplied pixels so overlapping opaque regions stay opaque.
    ctx.globalCompositeOperation = 'lighter';
    let tick = 0;
    let lastTime;
    let target = Infinity;
    let pending;
    const labels = ['Gem', 'Human', 'Chip', 'Buddha'];
    const controls = document.createElement('div');

    function cycleTo(name) {
      const index = labels.indexOf(name);
      if (index < 0) throw new RangeError('Unknown model: ' + name);
      // Choose the next matching apex, including the current one when held.
      const apex = index * stride;
      target = apex + Math.ceil((tick - apex) / cycle) * cycle;
      resume(name);
    }

    function resume(selection) {
      for (const button of controls.children) {
        button.setAttribute('aria-pressed', String(button.textContent === selection));
      }
      if (pending == null) {
        lastTime = undefined;
        pending = requestAnimationFrame(play);
      }
    }

    controls.id = 'controls';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Cycle to a model or resume looping');
    for (const name of [...labels, 'Loop']) {
      const button = document.createElement('button');
      button.textContent = name;
      button.onclick = () => {
        if (name !== 'Loop') return cycleTo(name);
        target = Infinity;
        resume('Loop');
      };
      controls.append(button);
    }
    wordmark.after(controls);

    function play(now) {
      pending = null;
      if (!canvas.isConnected || canvas.classList.contains('resting')) return;
      if (lastTime !== undefined) tick = Math.min(target, tick + (now - lastTime) * fps / 1000);
      lastTime = now;
      const t = (tick + count / 2) % cycle;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frames.forEach((sequence, model) => {
        // The previous Buddha spin overlaps the next gem.
        const offset = t - model * stride;
        const age = offset < 0 ? offset + cycle : offset;
        if (age < 0 || age >= count) return;
        const fadeIn = age / overlap;
        const fadeOut = (count - age) / overlap;
        ctx.globalAlpha = Math.min(1, fadeIn, fadeOut);

        const u = Math.abs(2 * age / count - 1);
        const turn = 0.08 * u + 0.92 * u ** 3 * (10 - 15 * u + 6 * u * u);
        const delta = Math.round(poses * turn / 2);
        const frame = (frontPose[model] + (age < count / 2 ? -delta : delta) + poses) % poses;
        const rise = 1 - u;
        const scale = 0.5 + 0.5 * rise * rise * (3 - 2 * rise);
        const [x, y, w, h] = boxes[model];
        const ratio = canvas.width * scale / Math.max(w, h);
        ctx.drawImage(sequence[frame], x, y, w, h,
          (canvas.width - w * ratio) / 2, (canvas.height - h * ratio) / 2, w * ratio, h * ratio);
      });
      if (tick < target) pending = requestAnimationFrame(play);
    }
    resume('Loop');
  } catch (error) {
    console.warn('Skipping Studio animation', error);
    finish();
  }
})();
