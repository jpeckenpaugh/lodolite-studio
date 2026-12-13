(() => {
  const SEEK_DEPTH_URL = 'https://seek-depth.net/?ref=lodolite&auto_start=1';

  const GREETING_HTML = `
    <div class="ldlt-tour-copy" data-ldlt-tour="1">
      <p>Hi, welcome to Lodolite. I'm <strong>INDEX</strong>! Some might call me a state machine parading as a paperclip… You can call me your In-Browser Artificial Intelligence Agentic Tour Guide, if you like.</p>
      <p>So, want to play a game? How about a vibe-coded, 3-dimensional take on the classic Minesweeper PC game?</p>
    </div>
    <div class="ldlt-tour-actions">
      <button type="button" class="ldlt-tour-btn ldlt-tour-btn--primary" data-tour-action="yes">Yes</button>
      <button type="button" class="ldlt-tour-btn" data-tour-action="else">Show me something else</button>
    </div>
  `;

  function openSeekDepthFrame() {
    let overlay = document.getElementById('ldlt-frame-overlay');
    if (overlay) return;

    overlay = document.createElement('div');
    overlay.id = 'ldlt-frame-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'SeekDepth 3D Minesweeper');
    overlay.innerHTML = `
      <style>
        #ldlt-frame-overlay {
          position: fixed;
          top: 10px;
          left: 10px;
          right: 10px;
          bottom: 120px;
          z-index: 9000;
          border-radius: 14px;
          overflow: hidden;
          background: #0d1117;
          box-shadow: 0 18px 48px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.12);
          display: flex;
          flex-direction: column;
        }
        #ldlt-frame-close {
          position: absolute;
          top: 10px;
          right: 10px;
          z-index: 2;
          width: 32px;
          height: 32px;
          border: none;
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.78);
          color: #f8fafc;
          font: 600 18px/1 system-ui, sans-serif;
          cursor: pointer;
          display: grid;
          place-items: center;
          backdrop-filter: blur(6px);
        }
        #ldlt-frame-close:hover {
          background: rgba(30, 41, 59, 0.95);
        }
        #ldlt-frame-overlay iframe {
          width: 100%;
          height: 100%;
          border: 0;
          display: block;
        }
      </style>
      <button type="button" id="ldlt-frame-close" aria-label="Close game">×</button>
      <iframe src="${SEEK_DEPTH_URL}" title="SeekDepth 3D Minesweeper" allow="autoplay; fullscreen"></iframe>
    `;

    const close = () => {
      overlay.remove();
      document.removeEventListener('keydown', onKeyDown);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };

    overlay.querySelector('#ldlt-frame-close').addEventListener('click', close);
    document.addEventListener('keydown', onKeyDown);
    document.body.appendChild(overlay);
  }

  function installTourPrompt() {
    const host = document.querySelector('#idx-agent');
    const root = host?.shadowRoot || host;
    const bubble = root?.querySelector('.bubble');
    if (!root || !bubble) return false;

    const styleTarget = host?.shadowRoot || document.head;
    if (!styleTarget.querySelector('#ldlt-tour-style')) {
      const style = document.createElement('style');
      style.id = 'ldlt-tour-style';
      style.textContent = `
        :host(:not([data-ldlt-done="1"])) .bubble:not(:has([data-ldlt-tour])) {
          visibility: hidden;
        }
        .ldlt-tour-copy {
          display: grid;
          gap: 8px;
          font-size: 13px;
          line-height: 1.45;
        }
        .ldlt-tour-copy p { margin: 0; }
        .ldlt-tour-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }
        .ldlt-tour-btn {
          border: 1px solid rgba(15, 23, 42, 0.16);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.85);
          color: #0f172a;
          font: 500 12.5px/1 system-ui, sans-serif;
          padding: 7px 12px;
          cursor: pointer;
        }
        .ldlt-tour-btn:hover { background: #ffffff; }
        .ldlt-tour-btn--primary {
          background: #0f172a;
          color: #ffffff;
          border-color: #0f172a;
        }
        .ldlt-tour-btn--primary:hover { background: #1e293b; }
      `;
      styleTarget.append(style);
    }

    const contentTarget = bubble.querySelector('.bubble-body, .bubble-content') || bubble;
    if (host.dataset.ldltDone === '1' || contentTarget.querySelector('[data-ldlt-tour]')) return true;
    const currentHTML = contentTarget.innerHTML.trim();
    if (!currentHTML) return false;
    const originalHTML = contentTarget.innerHTML;
    contentTarget.innerHTML = GREETING_HTML;

    if (!contentTarget.dataset.ldltBound) {
      contentTarget.dataset.ldltBound = '1';
      contentTarget.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-tour-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-tour-action');
        if (action === 'yes') {
          const mascotBtn = root.querySelector('.mascot');
          if (mascotBtn && !bubble.hidden && bubble.classList.contains('is-visible')) {
            mascotBtn.click();
          } else {
            bubble.classList.remove('is-visible');
            bubble.hidden = true;
          }
          openSeekDepthFrame();
        } else if (action === 'else') {
          host.dataset.ldltDone = '1';
          contentTarget.innerHTML = originalHTML;
        }
      });
    }

    return true;
  }

  function waitAndInstall() {
    installTourPrompt();
    const observer = new MutationObserver(() => {
      installTourPrompt();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 15000);
  }

  waitAndInstall();
})();
