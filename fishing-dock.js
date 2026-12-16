(() => {
  const dock = document.getElementById('paper-boat');
  const play = document.getElementById('fishing-play');
  const panel = document.getElementById('fishing-panel');
  const leave = document.getElementById('fishing-close');
  const note = dock.querySelector('.fishing-load-note');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gameVersion = new URL(document.currentScript.src).searchParams.get('v');
  let run = null;
  let loadTimer;
  const behindReward = new Set();

  function focusReward(visible) {
    // The dialog is centred in the game frame, which can extend beyond
    // a short screen. Keep it in view without scrolling the surrounding page.
    if (visible && run) dock.style.setProperty('--reward-top',run.getBoundingClientRect().top+'px');
    else dock.style.removeProperty('--reward-top');
    dock.toggleAttribute('data-reward', visible);
    if (visible) {
      for (const element of [...document.querySelectorAll('.skip-link,.header-band,#profile,#projects,.footer-band'), leave]) {
        if (element.inert) continue;
        behindReward.add(element);
        element.inert = true;
      }
    } else {
      for (const element of behindReward) element.inert = false;
      behindReward.clear();
      // On very small screens the last card can have been played with the
      // surface off screen. Bring the fishing area back after the choice.
      if (run) run.scrollIntoView({block:'nearest',behavior:'instant'});
    }
  }

  function showDock() {
    dock.scrollIntoView({block:'start', behavior:reduced.matches ? 'instant' : 'smooth'});
  }

  function loadFailed(frame) {
    if (frame !== run || dock.dataset.expanded === 'true') return;
    clearTimeout(loadTimer);
    frame.remove();
    run = null;
    play.removeAttribute('aria-busy');
    play.textContent = 'Play';
    note.textContent = 'The game couldn’t load. Select Play to try again.';
    note.hidden = false;
  }

  function closeRun() {
    const departing = run;
    if (!departing) return;
    run = null;
    focusReward(false);
    clearTimeout(loadTimer);
    panel.inert = true;
    dock.dataset.expanded = 'false';
    play.setAttribute('aria-expanded', 'false');
    leave.hidden = true;
    play.focus({preventScroll:true});
    showDock();
    // Let the game fade out before discarding this run, even on a quick replay.
    if (reduced.matches) departing.remove();
    else setTimeout(() => departing.remove(), 240);
  }

  play.addEventListener('click', () => {
    if (run) return;
    const url = new URL('fishing/index.html', document.baseURI);
    if (gameVersion) url.searchParams.set('v', gameVersion);
    url.searchParams.set('portfolio', '1');
    if (['localhost','127.0.0.1','[::1]'].includes(location.hostname) &&
        new URLSearchParams(location.search).get('preview') === 'escape') {
      url.searchParams.set('preview', 'escape');
    }
    const scene = dock.querySelector('.fishing-scene').dataset;
    if (scene.boatX !== undefined) {
      url.searchParams.set('boat', scene.boatX);
      url.searchParams.set('heading', scene.heading);
      url.searchParams.set('turn', scene.turn);
    }
    const frame = document.createElement('iframe');
    frame.id = 'fishing-run';
    frame.title = 'Fishing run';
    frame.src = url.href;
    run = frame;
    note.hidden = true;
    play.textContent = 'Loading…';
    play.setAttribute('aria-busy', 'true');
    panel.querySelector('iframe')?.remove();
    panel.prepend(frame);
    loadTimer = setTimeout(() => loadFailed(frame), 10000);
  });

  window.addEventListener('message', event => {
    if (!run || event.origin !== location.origin || event.source !== run.contentWindow) return;
    if (event.data?.type === 'fishing:failed') {
      loadFailed(run);
    } else if (event.data?.type === 'fishing:close') {
      closeRun();
    } else if (event.data?.type === 'fishing:reward') {
      focusReward(event.data.open === true);
    } else if (event.data?.type === 'fishing:ready' && dock.dataset.expanded !== 'true') {
      clearTimeout(loadTimer);
      play.removeAttribute('aria-busy');
      play.textContent = 'Play';
      play.setAttribute('aria-expanded', 'true');
      dock.dataset.expanded = 'true';
      panel.inert = false;
      leave.hidden = false;
      run.contentDocument.querySelector('#story:not([hidden]) #story-next, #routes button')?.focus({preventScroll:true});
      showDock();
    }
  });
  leave.addEventListener('click', closeRun);
  play.hidden = false;
})();
