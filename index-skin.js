// Keep the shared INDEX button, SVG expressions, accessories and events intact.
(() => {
  let automatic = false;

  function studioReady() {
    return new Promise(resolve => {
      if (document.querySelector('#boot[data-ready]')) {
        resolve();
        return;
      }
      document.addEventListener('studio-ready', resolve, { once: true });
    });
  }

  function attach(host) {
    if (!host) return false;
    const root = host.shadowRoot;
    const button = root?.querySelector('.mascot');
    const body = button?.querySelector('.avatar-body-group');
    if (!root || !button || !body) return false;
    // Shared core reads this synchronously when idxReady resolves.
    host.idxSkinReady = setup(host, root, button);
    return true;
  }

  function watchLegacy() {
    if (attach(document.getElementById('idx-agent'))) return;
    const observer = new MutationObserver(() => {
      if (attach(document.getElementById('idx-agent'))) observer.disconnect();
    });
    setTimeout(() => observer.disconnect(), 8000);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  async function setup(host, root, button) {
    host.setAttribute('data-chat-pending', '');
    const entry = document.createElement('style');
    entry.textContent = `
      :host([data-chat-pending]) .bubble-shell { visibility: hidden; }
      .bubble-shell {
        transition: transform 380ms cubic-bezier(.45, 0, .55, 1);
      }
      @media (min-width: 760px) {
        :host([data-lodolite-side="left"]) .bubble-shell {
          transform: translateX(-50%);
        }
      }
      /* Let the active figure show faintly through the shared assistant's bubble. */
      .bubble {
        background-color: rgba(255, 255, 255, .9) !important;
      }
      /* On phones, lift the bubble clear of the lower figures (Chip and Agent).
         Dynamic viewport units keep the top margin when mobile browser bars are shown. */
      @media (max-width: 759.98px) {
        /* Keep tall, non-lifted bubbles inside the visible viewport too. */
        .bubble {
          max-height: min(46rem, calc(100vh - 148px - env(safe-area-inset-top, 0px)));
          max-height: min(46rem, calc(100svh - 148px - env(safe-area-inset-top, 0px)));
        }
        :host([data-lodolite-lift="up"]) .bubble-shell {
          transform: translateY(calc(116px - 25vh - 22vmin));
          transform: translateY(calc(116px - 25dvh - 22dvmin));
        }
        :host([data-lodolite-lift="up"]) .bubble {
          max-height: calc(75vh - 22vmin - 32px - env(safe-area-inset-top, 0px));
          max-height: calc(75svh - 22svmin - 32px - env(safe-area-inset-top, 0px));
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .bubble-shell { transition: none; }
      }
    `;
    root.append(entry);

    const bubble = root.querySelector('.bubble');
    const isOpen = () =>
      Boolean(bubble) && !bubble.hidden && bubble.classList.contains('is-visible');
    const pending = () => host.hasAttribute('data-chat-pending');
    const cancelPending = () => host.removeAttribute('data-chat-pending');
    button.addEventListener('click', event => {
      if (!pending()) return;
      cancelPending();
      if (isOpen()) event.stopImmediatePropagation();
    }, { capture: true });
    // A figure selection, catalogue, mode or project request supersedes the guided greeting.
    for (const type of ['lodolite:select', 'lodolite:catalogue', 'lodolite:mode', 'lodolite:project']) {
      window.addEventListener(type, cancelPending, { once: true });
    }

    // A slow or missing sprite must never hold the conversation hostage.
    Promise.all([host.idxSettled, studioReady()]).then(() => {
      if (!pending()) return;
      setTimeout(() => {
        if (!pending()) return;
        cancelPending();
        if (isOpen()) return;
        automatic = true;
        try { button.click(); } finally { automatic = false; }
      }, 700);
    });

    const sheet = new Image();
    sheet.src = 'index-cube.webp';
    try {
      await sheet.decode();
    } catch {
      return;
    }

    const size = 96;
    const columns = 8;
    const poses = 48;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    function draw(pose) {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(sheet, pose % columns * size, Math.floor(pose / columns) * size,
                    size, size, 0, 0, size, size);
    }

    // Shared INDEX stores its navigation angle on the mascot, modulo 360.
    const angle = () => parseFloat(button.style.getPropertyValue('--avatar-angle')) || 0;
    let heading = angle();
    let position = (poses - heading * poses / 360) % poses;
    draw(position);
    const style = document.createElement('style');
    style.textContent = `
      .mascot { display: grid; grid-template: 100% / 100%; place-items: center; }
      .mascot .avatar-body-group { display: none; }
      .mascot .eye circle { fill: url(#idx-avatar-ink); }
      .mascot :is(.eyes, .accessory) {
        filter: drop-shadow(0 0.6px 0.7px rgba(10, 25, 55, 0.24));
      }
      .mascot > canvas, .mascot > svg {
        grid-area: 1 / 1;
        width: 100%;
        height: 100%;
        scale: var(--cube-scale, 1);
        pointer-events: none;
      }
      .mascot > canvas { filter: drop-shadow(0 2px 4px #289eff38); }
      @media (prefers-reduced-motion: no-preference) {
        .mascot:not(.is-entering) > :is(canvas, svg) {
          animation: studio-float 3.6s ease-in-out infinite;
        }
        @keyframes studio-float {
          0%, 100% { translate: 0 2px; }
          50% { translate: 0 -2px; }
        }
      }
    `;
    root.append(style);
    button.prepend(canvas);

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const ease = t => t * t * (3 - 2 * t);
    let animation;
    let destination = position;
    const wrap = pose => ((pose % poses) + poses) % poses;

    function animateTo(end, spin = false) {
      cancelAnimationFrame(animation);
      const start = performance.now();
      const from = position;
      const duration = spin ? 1000 * 50 / 30 : 380;
      button.style.removeProperty('--cube-scale');

      function step(now) {
        const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - start) / duration));
        position = from + (end - from) * ease(t);
        draw(wrap(Math.round(position)));
        if (spin) {
          button.style.setProperty('--cube-scale', 0.5 + 0.5 * ease(Math.abs(2 * t - 1)));
        }
        if (t < 1) {
          animation = requestAnimationFrame(step);
        } else {
          animation = null;
          position = destination = wrap(end);
        }
      }
      step(start);
    }

    // Follow actual navigation, including keyboard actions and the 270° ↔ 0° seam.
    const navigation = new MutationObserver(() => {
      const next = angle();
      if (next === heading) return;
      const delta = (next - heading + 540) % 360 - 180;
      heading = next;
      destination -= delta * poses / 360;
      // If navigation interrupts a full spin, resume from its nearest revolution.
      destination += Math.round((position - destination) / poses) * poses;
      animateTo(destination);
    });
    navigation.observe(button, { attributes: true, attributeFilter: ['style'] });

    button.addEventListener('click', () => {
      if (!automatic && !animation && !reduced.matches) animateTo(position + poses, true);
    });
  }

  if (window.idxReady) {
    window.idxReady.then(attach);
  } else {
    watchLegacy();
  }
})();
