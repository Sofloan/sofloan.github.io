(() => {
  'use strict';

  // The eye controls only edit this tab's in-memory run. URL shortcuts stay local.
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!local && location.origin !== 'https://sofloan.github.io') return;
  const css = new URL('debug.css', document.currentScript.src);
  css.search = new URL(document.currentScript.src).search;
  const canLaunchBoss = location.protocol === 'http:' || location.protocol === 'https:';
  const clamp = (number, min, max) => Math.min(max, Math.max(min, number));

  function movable(panel, handle) {
    let drag = null;
    function move(x, y) {
      const viewport = window.visualViewport;
      const left = viewport?.offsetLeft || 0;
      const top = viewport?.offsetTop || 0;
      const w = viewport?.width ?? innerWidth;
      const h = viewport?.height ?? innerHeight;
      panel.style.left = clamp(x, left + 6, left + w - panel.offsetWidth - 6) + 'px';
      panel.style.top = clamp(y, top + 6, top + h - panel.offsetHeight - 6) + 'px';
    }
    function constrain() {
      if (panel.hidden) return;
      panel.style.maxHeight = ((window.visualViewport?.height || innerHeight) - 12) + 'px';
      move(panel.offsetLeft, panel.offsetTop);
    }
    // Keep a fast drag on the grip from becoming a page fling that eats the next tap.
    handle.addEventListener('touchstart', e => e.preventDefault(), {passive:false});
    handle.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      drag = {id:e.pointerId, dx:e.clientX - panel.offsetLeft, dy:e.clientY - panel.offsetTop};
      handle.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    handle.addEventListener('pointermove', e => {
      if (drag?.id === e.pointerId) move(e.clientX - drag.dx, e.clientY - drag.dy);
    });
    handle.addEventListener('lostpointercapture', () => { drag = null; });
    handle.addEventListener('keydown', e => {
      const step = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[e.key];
      if (!step) return;
      e.preventDefault();
      move(panel.offsetLeft + step[0] * 16, panel.offsetTop + step[1] * 16);
    });
    new ResizeObserver(constrain).observe(panel);
    window.addEventListener('resize', constrain);
    window.visualViewport?.addEventListener('resize', constrain);
    return constrain;
  }

  function watchEyes(stage, ocean, enabled, toggle) {
    let lastTap = null;
    stage.style.touchAction = 'manipulation';
    // A native word selection in empty water can extend into a newly dealt hand
    // and scroll the parent portfolio when the encounter starts.
    stage.addEventListener('mousedown', e => {
      if (e.target === stage && e.button === 0 && (e.detail > 1 || ocean.eyeAt(e.clientX, e.clientY, false) != null)) {
        e.preventDefault();
      }
    });
    stage.addEventListener('click', e => {
      if (stage.dataset.story || !enabled() || e.button !== 0 || !e.detail ||
          e.target.closest('button, input, select, [role="tooltip"]')) {
        lastTap = null;
        return;
      }
      const eye = ocean.eyeAt(e.clientX, e.clientY, e.pointerType === 'touch' || e.sourceCapabilities?.firesTouchEvents);
      if (eye != null && lastTap?.eye === eye && e.timeStamp - lastTap.time < 520) {
        lastTap = null;
        toggle();
      } else lastTap = eye != null ? {eye, time:e.timeStamp} : null;
    });
  }

  function create({stage, ocean, game, config, hold, tools, render, restart}) {
    const {state} = game;
    const rules = config.parameters;
    const defaults = {...rules};
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = css.href;
    document.head.append(stylesheet);
    let panel = null;
    function bossControls() {
      const url = new URL('debug-boss.js', css);
      url.search = css.search;
      return import(url);
    }
    watchEyes(stage, ocean, () => ['route', 'player', 'deep'].includes(state.phase), () => {
      panel ??= createPanel();
      panel.toggle();
    });

    const presets = {
      0: [], 4: ['turbot'], 8: ['turbot', 'rockfish'], 12: ['turbot', 'rockfish', 'turbot'],
      13: ['turbot', 'rockfish', 'turbot', 'sprat'],
      14: ['turbot', 'rockfish', 'turbot', 'herring'],
      15: ['turbot', 'rockfish', 'turbot', 'seaBass'],
      16: ['turbot', 'rockfish', 'turbot', 'seaBass', 'sprat']
    };

    let presetId = 0;
    function loadHold(count) {
      const cargo = presets[count].map(fishId => ({fishId, id:'test-' + ++presetId}));
      const pieces = cargo.map(({id, fishId}) => {
        const fish = config.fish.find(entry => entry.id === fishId);
        return {id, name:fish.name, tag:fishId, cells:fish.shape};
      });
      if (!hold.loadCargo(pieces)) return false;
      state.cargo = cargo;
      // Do not reroll the other spots or double-count an event on this same stop.
      if (!cargo.some(game.canReject)) state.routes = state.routes.map(kind => kind === 'reject' ? 'fish' : kind);
      return true;
    }

    function setRules(changes) {
      const fight = state.phase === 'player' && state.fight;
      if (fight) {
        if ('energyPerTurn' in changes) {
          fight.energy = fight.energy === rules.energyPerTurn ? changes.energyPerTurn : Math.min(fight.energy, changes.energyPerTurn);
        }
        if ('lineMaxHp' in changes) {
          fight.line = fight.line === fight.maxLine ? changes.lineMaxHp : Math.min(fight.line, changes.lineMaxHp);
          fight.maxLine = changes.lineMaxHp;
        }
      }
      Object.assign(rules, changes);
      // Changing a ceiling is not a failed catch.
      state.anger = Math.min(state.anger, rules.deepMaxAnger - 1);
      render();
    }

    function createPanel() {
      const box = document.createElement('aside');
      box.id = 'run-debug';
      box.hidden = true;
      box.setAttribute('aria-label', 'Fishing debug controls');
      box.innerHTML = `
        <header>
          <div class="dbg-grip" tabindex="0" aria-label="Move debug panel with arrow keys" title="Drag to move">
            <i aria-hidden="true"></i><strong>Debug</strong><small id="dbg-info"></small>
          </div>
          <button type="button" id="dbg-fold" title="Minimize" aria-label="Minimize" aria-expanded="true">−</button>
          <button type="button" id="dbg-close" title="Close (Esc)" aria-label="Close debug">×</button>
        </header>
        <div id="dbg-body">
          <div class="dbg-tabs" role="group" aria-label="Debug views">
            <button type="button" data-view="live">Live</button>
            <button type="button" data-view="cards">Cards</button>
            <button type="button" data-view="rules">Run settings</button>
            <button type="button" data-view="boss">Boss</button>
          </div>
          <div class="dbg-scroll">
            <section id="dbg-live">
              <div id="dbg-stats"></div>
              <div id="dbg-route">
                <label for="dbg-fish">Fishing encounter</label>
                <div class="dbg-pair"><select id="dbg-fish"></select><button id="dbg-start" class="dbg-main">Start</button></div>
                <label for="dbg-event">Event</label>
                <div class="dbg-pair"><select id="dbg-event"></select><button id="dbg-visit">Visit</button></div>
                <label for="dbg-hold">Hold preset</label>
                <div class="dbg-pair"><select id="dbg-hold">
                  <option value="12">12 / 16 · Square</option><option value="13">13 / 16 · L shape</option>
                  <option value="14">14 / 16 · Pair</option><option value="15">15 / 16 · Last cell</option>
                  <option value="0">0 / 16 · Empty</option>
                  <option value="4">4 / 16 · A Loose Thread</option>
                  <option value="8">8 / 16 · Putrid Offering</option>
                </select><button id="dbg-load">Load</button></div>
                <p>Replaces the hold and its cards.</p>
                <button class="dbg-wide" id="dbg-release">Go to release</button>
              </div>
              <div id="dbg-fight">
                <label for="dbg-intent">The Deep’s intent</label>
                <select id="dbg-intent"></select>
                <div class="dbg-pair dbg-actions"><button class="dbg-main" id="dbg-land">Land fish</button><button id="dbg-snap">Snap line</button></div>
              </div>
            </section>
            <section id="dbg-cards">
              <label for="dbg-card">Add to hand for this fight</label>
              <div class="dbg-pair"><select id="dbg-card"></select><button class="dbg-main" id="dbg-add">Add</button></div>
              <button class="dbg-wide" id="dbg-draw">Draw one card</button>
              <div id="dbg-effects"></div>
            </section>
            <section id="dbg-rules">
              <div id="dbg-settings"></div>
              <p>Local to this run. Draw and event rolls apply on the next draw or stop.</p>
              <div class="dbg-pair dbg-actions"><button id="dbg-defaults">Reset settings</button><button id="dbg-restart">New run</button></div>
            </section>
          </div>
          <section id="dbg-boss" hidden>
            <div class="dbg-boss-bar">
              <button type="button" id="dbg-boss-back">Back to fishing</button>
              <small id="dbg-boss-status" role="status"></small>
            </div>
            <div id="dbg-boss-controls"></div>
          </section>
        </div>`;
      document.body.append(box);
      const get = id => box.querySelector('#dbg-' + id);
      const constrain = movable(box, box.querySelector('.dbg-grip'));
      const tabs = [...box.querySelectorAll('[data-view]')];
      const fields = [];
      let open = false, view = 'live', restartTimer = null, bossFrame = null;
      const editable = () => open && !bossFrame && stage.dataset.phase === state.phase && ['route','player'].includes(state.phase);
      const playing = () => editable() && state.phase === 'player';

      function options(select, entries) {
        const value = select.value;
        select.replaceChildren(...entries.map(({name, id}) => new Option(name, id)));
        if (entries.some(item => item.id === value)) select.value = value;
      }
      options(get('fish'), config.fish);
      options(get('card'), [...config.starterCards, ...config.fish, ...config.eventCards]);
      const intents = config.intents.flatMap(({name, id, effect}) => {
        const {extraPatienceLossMin:min, extraPatienceLossMax:max} = effect;
        if (min == null) return [{name, id}];
        return Array.from({length:max - min + 1}, (_, i) =>
          ({name:name + ' (−' + (min + i) + ')', id:id + '/' + (min + i)}));
      });
      options(get('intent'), intents);

      function field(group, key, label, min, limit, showMax = false) {
        const target = () => group === 'settings' ? rules : key === 'anger' ? state : state.fight;
        const row = document.createElement('div');
        row.className = 'dbg-field';
        row.innerHTML = `<label for="dbg-${key}">${label}</label>
          <button aria-label="Decrease ${label}">−</button>
          <div class="dbg-value"><input id="dbg-${key}" type="number" step="1" inputmode="numeric" min="${min}" autocomplete="off"><small></small></div>
          <button aria-label="Increase ${label}">+</button>`;
        get(group).append(row);
        const input = row.querySelector('input');
        const [minus, plus] = row.querySelectorAll('button');
        const counter = row.querySelector('small');
        const max = () => typeof limit === 'function' ? limit() : limit;
        function update() {
          row.hidden = group !== 'settings' && key !== 'anger' && state.phase !== 'player';
          if (row.hidden) return;
          const value = target()[key];
          input.max = max();
          input.value = value;
          minus.disabled = value <= min;
          plus.disabled = value >= max();
          if (showMax) counter.textContent = '/ ' + max();
        }
        function change(value) {
          if (!editable() || row.hidden) return;
          if (!Number.isFinite(value)) return update();
          value = clamp(Math.round(value), min, max());
          if (value === target()[key]) return update();
          if (group === 'settings') return setRules({[key]:value});
          target()[key] = value;
          tools.resolve();
          render();
        }
        input.addEventListener('change', () => change(input.valueAsNumber));
        input.addEventListener('focus', () => input.select());
        input.addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
        });
        minus.addEventListener('click', () => change(target()[key] - 1));
        plus.addEventListener('click', () => change(target()[key] + 1));
        fields.push(update);
      }
      field('stats', 'anger', 'Anger', 0, () => rules.deepMaxAnger, true);
      field('stats', 'energy', 'Energy', 0, () => rules.energyPerTurn, true);
      field('stats', 'line', 'Line HP', 0, () => state.fight.maxLine, true);
      field('stats', 'fatigue', 'Fatigue', 0, () => state.fight.fatigueLimit, true);
      field('stats', 'patience', 'Patience', 0, 99);
      field('effects', 'fishWard', 'Fatigue shield', 0, 20);
      field('effects', 'guard', 'Moray guard', 0, 20);
      field('effects', 'sharedGuard', 'Tarpon guard', 0, 20);
      field('settings', 'energyPerTurn', 'Energy / turn', 1, 9);
      field('settings', 'lineMaxHp', 'Max Line HP', 1, 99);
      field('settings', 'deepMaxAnger', 'Max Anger', 1, 4);
      field('settings', 'baseDraw', 'Draw / turn', 1, 10);
      field('settings', 'startingPatience', 'Initial Patience', 1, 50);
      field('settings', 'patienceLossPerTurn', 'Patience loss', 0, 9);
      field('settings', 'eventEligiblePercent', 'Event roll (%)', 0, 100);

      function disarm() {
        clearTimeout(restartTimer);
        restartTimer = null;
        get('restart').textContent = 'New run';
      }
      function sync() {
        if (bossFrame) {
          box.hidden = !open;
          get('body').inert = false;
          return;
        }
        const route = state.phase === 'route';
        box.hidden = !open || !['route', 'sailing', 'player', 'deep'].includes(stage.dataset.phase) ||
          !['route', 'player', 'deep'].includes(state.phase);
        if (box.hidden) return;
        const fight = state.fight;
        get('info').textContent = route ? 'Hold ' + game.used() + '/' + hold.capacity :
          config.fish.find(fish => fish.id === fight.fishId).name + ' · T' + fight.turn;
        get('body').inert = !editable();
        if (!editable()) return;
        if (route && view === 'cards') view = 'live';
        for (const tab of tabs) {
          if (tab.dataset.view === 'boss') { tab.hidden = !canLaunchBoss; continue; }
          tab.hidden = route && tab.dataset.view === 'cards';
          tab.setAttribute('aria-pressed', String(tab.dataset.view === view));
          get(tab.dataset.view).hidden = view !== tab.dataset.view;
        }
        get('route').hidden = !route;
        get('fight').hidden = route;
        for (const update of fields) update();
        if (route) {
          options(get('event'), tools.eligibleEvents());
          get('visit').disabled = !get('event').value;
          get('release').disabled = !state.cargo.some(game.canReject);
        } else {
          get('intent').value = fight.intentId + (fight.intentAmount == null ? '' : '/' + fight.intentAmount);
          get('draw').disabled = !fight.draw.length && !fight.discard.length;
        }
      }
      function fold(collapsed) {
        get('body').hidden = collapsed;
        get('fold').textContent = collapsed ? '+' : '−';
        get('fold').title = collapsed ? 'Expand' : 'Minimize';
        get('fold').setAttribute('aria-label', get('fold').title);
        get('fold').setAttribute('aria-expanded', String(!collapsed));
        disarm();
        constrain();
      }
      function toggle() {
        open = !open;
        sync();
        if (open) {
          fold(false);
          const frameTop = window.frameElement?.getBoundingClientRect().top || 0;
          if (box.offsetTop + frameTop < 0) box.style.top = (8 - frameTop) + 'px';
          constrain();
        } else disarm();
      }
      get('close').onclick = toggle;
      get('fold').onclick = () => fold(!get('body').hidden);
      function escapePanel(e) {
        if (e.key !== 'Escape' || e.defaultPrevented || e.currentTarget.querySelector('dialog[open]')) return;
        if (box.hidden && bossFrame?.id !== 'dbg-boss-frame') return;
        e.preventDefault();
        toggle();
      }
      document.addEventListener('keydown', escapePanel);
      function showBoss(active) {
        box.querySelector('.dbg-tabs').hidden = active;
        box.querySelector('.dbg-scroll').hidden = active;
        get('boss').hidden = !active;
        const practice = bossFrame?.id === 'dbg-boss-frame';
        get('boss-back').hidden = !practice;
        stage.inert = active || state.phase === 'escape';
        stage.classList.toggle('dbg-paused', practice);
        sync();
        constrain();
      }
      async function launchBoss() {
        if (!canLaunchBoss || !editable()) return;
        // The fishing run stays mounted on its current choice or turn.
        const frame = bossFrame = document.createElement('iframe');
        frame.id = 'dbg-boss-frame';
        frame.title = 'The Escape · Boss test';
        const status = get('boss-status');
        status.textContent = 'Loading…';
        status.title = '';
        get('info').textContent = 'Boss';
        showBoss(true);
        get('boss-back').focus({preventScroll:true});
        const unavailable = () => {
          if (frame === bossFrame) status.textContent = 'Boss unavailable';
        };
        try {
          const {createBossControls} = await bossControls();
          if (frame !== bossFrame) return;
          let connected = false;
          frame.connectBoss = api => {
            if (frame !== bossFrame) return;
            const doc = frame.contentDocument;
            watchEyes(doc.getElementById('stage'), api, () => !!api.state(), toggle);
            doc.addEventListener('keydown', escapePanel);
            const inspector = createBossControls(get('boss-controls'), api, status, get('info'));
            connected = true;
            return inspector;
          };
          frame.onload = () => { if (!connected) unavailable(); };
          frame.onerror = unavailable;
          frame.src = new URL('boss/index.html?hint=1&v=wake4cap', css);
          document.body.append(frame);
        } catch (error) {
          console.error(error);
          unavailable();
        }
      }
      function attachLive(api, createBossControls) {
        bossFrame = api.frame;
        open = false;
        disarm();
        showBoss(true);
        bossFrame.contentDocument.addEventListener('keydown', escapePanel);
        return createBossControls(get('boss-controls'), api, get('boss-status'), get('info'));
      }
      function leaveBoss() {
        if (!bossFrame) return;
        const practice = bossFrame.id === 'dbg-boss-frame';
        if (practice) bossFrame.remove();
        bossFrame = null;
        get('boss-controls').replaceChildren();
        showBoss(false);
        if (practice) box.querySelector('[data-view=boss]').focus({preventScroll:true});
      }
      get('boss-back').onclick = leaveBoss;
      for (const tab of tabs) tab.onclick = () => {
        disarm();
        if (tab.dataset.view === 'boss') return launchBoss();
        view = tab.dataset.view;
        sync();
        box.querySelector('.dbg-scroll').scrollTop = 0;
      };
      function visit(kind, id) {
        if (!editable() || !tools.visit(kind, id)) return;
        hold.cancelMove();
        render();
      }
      get('start').onclick = () => visit('fish', get('fish').value);
      get('visit').onclick = () => visit('event', get('event').value);
      get('release').onclick = () => visit('reject');
      get('load').onclick = () => {
        if (editable() && state.phase === 'route' && loadHold(get('hold').value)) render();
      };
      get('intent').onchange = () => {
        if (!playing()) return;
        const [id, amount] = get('intent').value.split('/');
        state.fight.intentId = id;
        state.fight.intentAmount = amount ? Number(amount) : null;
        render();
      };
      for (const name of ['land', 'snap']) get(name).onclick = () => {
        if (!playing()) return;
        if (name === 'land') state.fight.fatigue = state.fight.fatigueLimit;
        else state.fight.line = 0;
        tools.resolve();
        render();
      };
      get('add').onclick = () => {
        if (!playing()) return;
        state.fight.hand.push(get('card').value);
        render();
      };
      get('draw').onclick = () => { if (playing() && tools.draw()) render(); };
      get('defaults').onclick = () => { if (editable()) setRules(defaults); };
      get('restart').onclick = () => {
        if (!editable()) return;
        if (restartTimer) return restart();
        get('restart').textContent = 'Confirm reset';
        restartTimer = setTimeout(disarm, 3000);
      };
      return {toggle, sync, attachLive, close() { open=false; sync(); },
        reset() { open=false; disarm(); leaveBoss(); view = 'live'; sync(); }};
    }

    // Bind to this run's actual scene. Do not mount the practice iframe or
    // prepare a second deal when an eye is clicked.
    function connectBoss(api) {
      const {frame, engine, state:bossState} = api;
      const arena = frame.contentDocument.getElementById('stage');
      let controls, loading=false, deal, busy=false;
      const playable = () => frame.isConnected && frame.hasAttribute('data-live') &&
        !arena.inert && !arena.dataset.story && state.phase === 'escape' && !!bossState();
      async function restartBoss(options) {
        if (!options.ids) return api.restart(options);
        // A custom debug loadout replaces the catches in both games together,
        // so the normal recap can still match each kept or released fish.
        const packed = engine.pack(options.ids);
        if (!packed?.length) return false;
        const placements = packed.map(p=>({...p, cargoId:'test-' + ++presetId}));
        if (!await api.restart({...options, placements}) || !frame.isConnected) return false;
        const pieces = placements.map(p=>{
          const fish = config.fish.find(f=>f.id===p.id);
          return {id:p.cargoId, tag:p.id, name:fish.name, cells:fish.shape, mask:p.mask};
        });
        if (!hold.loadCargo(pieces)) throw new Error('Invalid test hold');
        state.cargo = placements.map(p=>({id:p.cargoId,fishId:p.id}));
        return true;
      }
      watchEyes(arena, api, playable, async () => {
        if (loading) return;
        if (!controls) {
          loading=true;
          try {
            const {createBossControls} = await bossControls();
            if (!playable()) return;
            panel ??= createPanel();
            controls = panel.attachLive({...api, restart:restartBoss},createBossControls);
            if (deal) controls.deal(...deal);
            controls.busy(busy);
          } catch (error) {
            console.error('Cannot open boss controls', error);
            return;
          } finally { loading=false; }
        }
        controls.sync();
        panel.toggle();
      });
      return {
        deal(...args) { deal=args; controls?.deal(...args); },
        busy(value) { busy=value; controls?.busy(value); },
        sync() {
          if (!controls || !frame.isConnected) return;
          if (engine.ending(bossState())) panel.close();
          else controls.sync();
        }
      };
    }

    return {
      connectBoss,
      previewEnding(outcome) {
        // Local examples exercise the same score calculation as live runs.
        const samples = {
          death:   {hold:8,  caught:3, failed:3, returned:0, hull:null, distance:0,  seconds:254},
          return:  {hold:12, caught:6, failed:1, returned:2, hull:6,    distance:30, seconds:522},
          perfect: {hold:16, caught:5, failed:0, returned:0, hull:10,   distance:30, seconds:647}
        };
        const sample = samples[outcome];
        loadHold(sample.hold);
        return {...sample, outcome, peak:outcome === 'death' ? sample.hold : 16,
          inChase:outcome !== 'death', cause:outcome === 'death' ? 'The Deep’s anger' : null};
      },
      previewEscape() {
        if (!loadHold(16)) return false;
        state.phase = 'escape';
        state.routes = [];
        return true;
      },
      previewThread() { return loadHold(4) && tools.visit('event', 'aLooseThread'); },
      sync() { panel?.sync(); },
      reset() { Object.assign(rules, defaults); panel?.reset(); }
    };
  }
  window.FishingDebug = {create, canPreview:local};
})();
