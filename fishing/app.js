(() => {
  'use strict';

  const ui = id => document.getElementById(id);
  const search = new URLSearchParams(window.location.search);
  const inPortfolio = window.parent !== window && search.get('portfolio') === '1';
  // A deferred script can fail while the rest of the document loads. Do not
  // let the intro promise a playable run if a later action would be broken.
  const required = ['FishingConfig','FishingGame','FishArt','HoldKit','FishingCards','FishingFishInspect',
    'FishingPiles','FishingHand','FishingVessel','ShipWater','FishingOcean','FishingCrossing',
    'FishingStory','FishingRecap','FishingOnboarding','FishingStow'];
  if (required.some(name => !window[name])) {
    if (inPortfolio) window.parent.postMessage({type:'fishing:failed'}, location.origin);
    else {
      const retry = document.createElement('button');
      retry.textContent = 'The game couldn’t load. Try again';
      retry.onclick = () => location.reload();
      document.body.replaceChildren(retry);
    }
    return;
  }
  document.documentElement.classList.toggle('portfolio-embedded', inPortfolio);
  const testTools = window.FishingDebug ? {} : null;
  const config = {...window.FishingConfig, parameters: {...window.FishingConfig.parameters}};
  const rules = config.parameters;
  const fishById = new Map(config.fish.map(fish => [fish.id, fish]));
  const cards = new Map([...config.starterCards, ...config.fish, ...config.eventCards].map(card => [card.id, card]));
  const intents = new Map(config.intents.map(intent => [intent.id, intent]));
  const routeTypes = {
    fish: {icon: 'fishing', text: 'Fish', label: 'Fishing spot'},
    reject: {icon: 'release', text: 'Release', label: 'Release spot'},
    event: {icon: 'event', text: 'Event', label: 'Event spot'}
  };
  const colours = ['#cba14f', '#8ca9af', '#d6b869', '#cc9272', '#819a85', '#bb7c70', '#9d99bd', '#699f9d'];
  let previousPhase = null;
  let enemyTimer = null;
  const hold = window.HoldKit.create(ui('hold'), change => {
    if (change.type === 'discarded') stowing.discarded(change.piece.id);
    if (change.type === 'request-release') {
      requestRelease(change.piece);
      return;
    }
    if (change.type === 'moved') {
      stowing.moved();
      if (game.state.phase === 'catch') {
        game.refreshRewardFits();
        updateRewardLabels();
      }
      updateHold();
    }
  }, rules.holdSide);
  const game = window.FishingGame.create(config, Math.random,
    fish => hold.canFit(fish.shape), fish => hold.canRearrange(fish.shape), testTools);
  const manifest = ui('manifest');
  const rewardMenu = ui('reward-menu');
  const stowing = window.FishingStow.create(rewardMenu);
  const releaseMenu = ui('release-menu');
  const eventMenu = ui('event-menu');
  let backgroundBlurred = false;
  let releaseCandidate = null;
  const stage = ui('stage');
  const vessel = ui('vessel-hud');
  const boatEffects = ui('boat-effects');
  const fishLabel = document.querySelector('.fish-readout');
  const routeList = ui('routes');
  const angerReadout = document.querySelector('.anger-readout');
  let angerX = 0, guardLeft = 4, guardRight = 0, guardWidth = 0;
  function measureAngerAnchor() {
    const box = angerReadout.getBoundingClientRect();
    const area = stage.getBoundingClientRect();
    angerX = box.left + box.width / 2 - area.left;
    // On wide screens Anger and the hold flank the boat. Keep the whole row
    // of effects between them, even when starting a fight from the idle boat.
    guardLeft = area.width > 740 ? box.right - area.left + 8 : 4;
    guardRight = (area.width > 740 ? manifest.getBoundingClientRect().left - area.left : area.width) - 4;
  }
  const angerLayout = new ResizeObserver(measureAngerAnchor);
  for (const node of [stage, manifest, angerReadout, ui('patience-readout')]) angerLayout.observe(node);
  let sailing = false;
  let openHelp = null;
  let turnPreviewFrom = null;
  const handView = window.FishingHand.create({
    hand: ui('hand'), drawPile: document.querySelector('.draw-pile .pile-back'),
    discardPile: document.querySelector('.discard-pile .pile-back'), stage, cardById: cards,
    lineCost: game.lineCost,
    onDraw: stowing.drawn,
    onDealReady: () => guide.dealReady(),
    onPreview: (index,source) => {
      if (game.state.phase !== 'player' || stage.hasAttribute('data-playing-card')) return;
      if (index != null && openHelp) showHelp(null);
      if (index != null) clearTurnPreview();
      if (turnPreviewFrom) return;
      const prediction = index == null ? null : game.previewPlay(index);
      guide.preview(index,source,prediction);
      updateReadings(game.state.fight,prediction);
    },
    onPlay: (index,button) => guide.play(index,button,()=>{
      if (game.state.phase === 'player') render();
      else {
        // The rewards already reflect committed positions, even during the last card's animation.
        hold.cancelMove();
        ui('hold').inert = true;
        updateReadings(game.state.fight);
        updateActiveEffects(null);
        // Reel in the final pull while the played card travels to the discard.
        syncOcean('player');
        guide.outcome(game.state.fight,game.state.phase === 'catch');
        ui('end-turn').disabled = true;
        inspector?.sync();
        handView.finishPlay(render);
      }
    }),
  });
  function syncBackdrop() {
    const blur = rewardMenu.open || ui('pile-menu').open;
    if (inPortfolio && backgroundBlurred !== blur) {
      backgroundBlurred = blur;
      window.parent.postMessage({type:'fishing:reward', open:blur}, window.location.origin);
    }
  }
  const piles = window.FishingPiles.create({
    game, cards, stage, syncBackdrop,
    clearPreview() {
      handView.closePreview();
      showHelp(null);
      clearTurnPreview();
    }
  });
  let baseline = null;
  const ocean = window.FishingOcean.create(ui('sea'), {
    endTurnButton: ui('end-turn'),
    entryBoatX: inPortfolio ? parseFloat(search.get('boat')) : undefined,
    entryHeading: inPortfolio ? parseFloat(search.get('heading')) : undefined,
    entryTurn: inPortfolio ? parseFloat(search.get('turn')) : undefined,
    onFrame({boatX, boatY, mastY, lineX, fishX, fishY, spots, deepY, waveAt, surfaceOffsetAt}) {
      angerReadout.style.setProperty('--surface-swell', surfaceOffsetAt(angerX).toFixed(2) + 'px');
      if (deepY !== baseline) {
        baseline = deepY;
        stage.style.setProperty('--deep-y', deepY + 'px');
      }
      vessel.style.setProperty('--boat-x',boatX + 'px'); vessel.style.top = mastY + 'px';
      if (!boatEffects.hidden) {
        const right = Math.max(boatX, lineX) + 24, left = boatX - 100 - guardWidth;
        const x = right + guardWidth <= guardRight ? right : left;
        boatEffects.style.setProperty('--guard-x', Math.max(guardLeft, x) + 'px');
        boatEffects.style.top = (boatY + 2) + 'px';
      }
      fishLabel.style.setProperty('--fish-x', fishX + 'px'); fishLabel.style.top = fishY + 'px';
      if (!routeList.hidden) {
        spots.forEach(({x, y}, i) => {
          const button = routeList.children[i];
          if (button) { button.style.left = x + 'px'; button.style.top = y + 'px'; }
        });
      }
      handView.wave(waveAt);
      piles.wave(waveAt);
    },
  });

  function syncOcean(phase, fight = game.state.fight) {
    const {anger} = game.state;
    ocean.setScene({
      phase, anger, maxAnger:rules.deepMaxAnger,
      lineHp:fight?.line,
      patience:fight?.patience, startingPatience:rules.startingPatience,
      fatigueProgress:fight ? fight.fatigue / fight.fatigueLimit : 0,
    });
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function action(label, callback, className = '') {
    const button = element('button', className, label);
    button.type = 'button';
    button.addEventListener('click', callback);
    return button;
  }

  // Story frames sit over the live sea. They never spend a turn or select a route.
  const story = ui('story');
  const guide = window.FishingOnboarding.create({stage, game, cards, ocean, hand:handView, updateReadings, syncOcean});
  ui('objective').textContent = 'Fill your hold.';

  // Only count time spent in the run, including the crossing but not the slides.
  let startedAt = null, elapsed = 0;
  function pauseClock() {
    if (startedAt !== null) elapsed += performance.now() - startedAt;
    startedAt = null;
  }
  let timing = false;
  function startClock() {
    timing = true;
    elapsed = 0;
    startedAt = document.hidden ? null : performance.now();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseClock();
    else if (timing) startedAt = performance.now();
  });
  function makeSummary(stats = game.recap()) {
    timing = false;
    pauseClock();
    return {seconds:Math.floor(elapsed / 1000), ...stats,
      pieces:hold.fish(), score:window.FishingGame.scoreRun(stats)};
  }
  function finishRun() {
    restart({skipIntro:true});
  }
  const crossing = window.FishingCrossing.create({stage,ocean,hold,game,makeSummary,finishRun,
    connectBoss:api=>inspector?.connectBoss(api)});

  function startFishing(quick = false) {
    startClock();
    render();
    guide.depart(quick);
  }

  function presentStory(key, example) {
    const intro = key === 'intro';
    const summary = intro ? null : makeSummary(example);
    const direct = example && search.get('recap') === '1';
    const frames = config.scenes[key];
    const showResults = () => window.FishingRecap.show(story, summary, finishRun);
    stage.dataset.story = key;
    window.FishingStory.show({
      story, key, frames:direct ? frames.slice(-1) : frames,
      lastLabel:intro ? 'Set sail' : 'View results',
      finish() {
        if (!intro) return showResults();
        guide.leaveStory(story,()=>{
          stage.removeAttribute('data-story');
          story.hidden = true;
          startFishing();
        });
      }
    });
    if (direct) showResults();
  }

  function beginRun() {
    stage.dataset.phase = 'intro';
    syncOcean('intro');
    inspector?.sync();
    presentStory('intro');
  }

  function holdSquare(piece) {
    const [dx, dy] = piece.cells[0];
    return String.fromCharCode(65 + piece.x + dx) + (piece.y + dy + 1);
  }

  function requestRelease(piece) {
    if (game.state.phase !== 'reject' || releaseMenu.open) return;
    releaseCandidate = piece.id;
    ui('release-name').textContent = 'Release ' + piece.name + '?';
    ui('release-detail').textContent = 'Throw back the fish at ' + holdSquare(piece) + ' and remove its card from your deck.';
    releaseMenu.showModal();
  }

  function reading(id, current, predicted, max) {
    const changed = predicted != null && predicted !== current;
    const node = ui(id);
    node.classList.toggle('forecast-value', changed);
    node.classList.toggle('forecast-gain',changed && predicted>current);
    node.textContent = (predicted ?? current) + ' / ' + max;
  }

  function meterText(value, max, predicted) {
    const actual = value + ' of ' + max;
    return predicted != null && predicted !== value ? actual + ', would become ' + predicted : actual;
  }

  function releaseTurns(patience, fight, handLoss) {
    if (patience <= 0) return 0;
    // The revealed intent is already known. Later turns use the ordinary Patience loss.
    const remaining = patience - (fight.intentAmount ?? 0) - handLoss;
    if (remaining <= rules.patienceLossPerTurn) return 1;
    return rules.patienceLossPerTurn ? Math.ceil(remaining / rules.patienceLossPerTurn) : Infinity;
  }

  function updatePatience(fight, preview) {
    const turns = releaseTurns(fight.patience, fight, game.previewIntent().handPatienceLoss);
    // At turn end the known intent and the discarded hand have already acted.
    // Don't subtract them a second time or peek at the next random intent.
    const after = !preview ? turns : preview.intentApplied != null
      ? releaseTurns(preview.patience, {}, 0)
      : releaseTurns(preview.patience, fight, preview.handPatienceLoss);
    const counter = ui('patience');
    counter.textContent = after === Infinity ? '∞' : String(after);
    counter.classList.toggle('forecast-value', after !== turns);
    counter.classList.toggle('forecast-gain', after > turns);
    ui('patience-readout').dataset.turns = after;
    const description = after === 0 ? 'The Deep will release the fish.' :
      'The Deep will release the fish in ' + counter.textContent + (after === 1 ? ' turn.' : ' turns.');
    ui('patience-readout').setAttribute('aria-label', description);
    ui('patience-help').textContent = description;
  }

  function previewRange(id, value, max, predicted) {
    const range = ui(id);
    range.hidden = predicted == null || value === predicted;
    if (range.hidden) return;
    range.style.left = (100 * Math.min(value, predicted) / max) + '%';
    range.style.width = (100 * Math.abs(predicted - value) / max) + '%';
    range.classList.toggle('is-gain', predicted > value);
  }

  function effectBadge(id, points) {
    const button = ui(id);
    button.hidden = !points;
    if (!points) {
      if (openHelp === button) showHelp(null);
      return;
    }
    const tip = ui(button.getAttribute('aria-controls'));
    button.querySelector('b').textContent = points;
    tip.querySelector('[data-points]').textContent = points;
    button.setAttribute('aria-label', tip.querySelector('strong').textContent + ', ' + points + ' remaining');
  }

  function updateActiveEffects(fight) {
    boatEffects.hidden = !fight?.guard && !fight?.sharedGuard && !fight?.whisperingStone;
    const stone = ui('stone-effect');
    stone.hidden = !fight?.whisperingStone;
    if (stone.hidden && openHelp === stone) showHelp(null);
    effectBadge('moray-guard', fight?.guard);
    effectBadge('tarpon-guard', fight?.sharedGuard);
    effectBadge('fish-ward', fight?.fishWard);
    guardWidth = 44 * boatEffects.querySelectorAll('.status-inspect:not([hidden])').length;
  }

  let energyCells = [];
  function updateReadings(fight, preview = null) {
    if (energyCells.length !== rules.energyPerTurn) {
      energyCells = Array.from({length: rules.energyPerTurn}, () => element('i'));
      ui('energy-track').replaceChildren(...energyCells);
    }
    const energy = fight?.energy ?? rules.energyPerTurn;
    const max = fight?.maxLine ?? rules.lineMaxHp;
    const line = fight?.line ?? max;
    reading('energy', energy, preview?.energy, rules.energyPerTurn);
    reading('line-hp', line, preview?.line, max);
    ui('energy-meter').setAttribute('aria-valuenow', energy);
    ui('energy-meter').setAttribute('aria-valuemax', rules.energyPerTurn);
    ui('line-meter').setAttribute('aria-valuenow', line);
    ui('line-meter').setAttribute('aria-valuemax', max);
    ui('energy-meter').setAttribute('aria-valuetext', meterText(energy, rules.energyPerTurn, preview?.energy));
    ui('line-meter').setAttribute('aria-valuetext', meterText(line, max, preview?.line));
    ui('energy-info').setAttribute('aria-label','Energy ' + meterText(energy, rules.energyPerTurn, preview?.energy));
    ui('line-info').setAttribute('aria-label','Line HP ' + meterText(line, max, preview?.line));
    ui('line-fill').style.transform = 'scaleX(' + line / max + ')';
    previewRange('line-preview', line, max, preview?.line);
    energyCells.forEach((cell, i) => {
      cell.classList.toggle('charged', i < energy);
      cell.classList.toggle('is-spent', !!preview && i >= preview.energy && i < energy);
      cell.classList.toggle('is-refilled', !!preview && i >= energy && i < preview.energy);
    });
    const anger = game.state.anger;
    Array.from(ui('anger').children).forEach((mark, i) => {
      mark.classList.toggle('is-filled', i < anger);
      mark.classList.toggle('is-predicted', !!preview && i >= anger && i < preview.anger);
    });
    ui('anger').setAttribute('aria-label', 'Anger ' + meterText(anger, rules.deepMaxAnger, preview?.anger));
    if (!fight) return;
    const fatigueBar = ui('fish-fatigue');
    fatigueBar.max = fight.fatigueLimit;
    fatigueBar.value = fight.fatigue;
    fatigueBar.setAttribute('aria-valuetext', meterText(fight.fatigue, fight.fatigueLimit, preview?.fatigue));
    ui('fatigue-info').setAttribute('aria-label','Fatigue ' + meterText(fight.fatigue, fight.fatigueLimit, preview?.fatigue));
    reading('fatigue-value', fight.fatigue, preview?.fatigue, fight.fatigueLimit);
    previewRange('fatigue-preview', fight.fatigue, fight.fatigueLimit, preview?.fatigue);
    const ward = ui('fish-ward');
    const wardPoints = preview?.fishWard ?? fight.fishWard;
    const showWard = wardPoints !== fight.fishWard;
    ward.hidden = !fight.fishWard && !wardPoints;
    ward.querySelector('b').textContent = wardPoints;
    ward.querySelector('b').classList.toggle('forecast-value',showWard);
    ward.toggleAttribute('data-predicted',showWard);
    ward.inert = !fight.fishWard && showWard;
    for (const [id,key] of [['moray-guard','guard'],['tarpon-guard','sharedGuard']]) {
      if (!fight[key]) continue;
      const count = ui(id).querySelector('b');
      count.textContent = preview?.[key] ?? fight[key];
      count.classList.toggle('forecast-value', !!preview && preview[key] !== fight[key]);
    }
    updatePatience(fight, preview);
    ui('draw-count').textContent = fight.draw.length;
    ui('discard-count').textContent = fight.discard.length;
  }

  const intentIcons = {
    theDeepWatches: 'the_deep_watches', frayTheLine: 'fray_the_line',
    borrowedVigor: 'borrowed_vigor', growingImpatience: 'growing_impatience',
    abyssalShelter: 'abyssal_shelter', undertow: 'undertow', tangledTackle: 'tangled_tackle'
  };

  function fishEffects(fight, intent, forecast, playing) {
    const effect = intent.effect;
    const changes = [];
    if (forecast.incoming) changes.push(forecast.lineLost
      ? 'your line loses ' + forecast.lineLost + ' HP'
      : 'your guard blocks all ' + forecast.incoming + ' damage to the line');
    if (forecast.restored) changes.push('the fish loses ' + forecast.restored + ' Fatigue');
    if (effect.fishWard) changes.push('the fish gains a shield that blocks up to ' + effect.fishWard + ' Fatigue during your next turn');
    if (fight.intentAmount != null) changes.push('The Deep spends ' + fight.intentAmount + ' extra Patience (' + forecast.patienceLoss + ' total)');
    if (!Object.keys(effect).length) changes.push('The Deep takes no action');
    const description = [];
    if (changes.length) {
      const when = playing ? 'When you end your turn, ' : 'As The Deep acts, ';
      description.push(when + changes.join(' and ') + '.');
    }
    if (effect.nextDrawPenalty || forecast.bonusDraw) {
      const count = forecast.nextDraw;
      description.push('At the start of your next turn, draw up to ' + count + (count === 1 ? ' card.' : ' cards.'));
    }
    const icon = intentIcons[intent.id];
    const glyph = ui('intent-glyph');
    glyph.classList.toggle('status-picto', Boolean(icon));
    glyph.dataset.picto = icon || '';
    glyph.textContent = icon ? '' : '?';
    ui('fish-intent-heading').textContent = intent.name;
    ui('fish-intent-detail').textContent = description.join(' ') || intent.text;
  }

  const helpButtons = [...document.querySelectorAll('[data-help]')];
  const helpPanels = [...new Set(helpButtons.map(button => ui(button.getAttribute('aria-controls'))))];
  let pinnedHelp = false;
  let closeTimer;
  const endTurn = ui('end-turn');
  function clearTurnPreview(source) {
    if (!turnPreviewFrom || (source && source !== turnPreviewFrom)) return;
    turnPreviewFrom = null;
    guide.forecastTurn(null);
    if (game.state.phase === 'player') updateReadings(game.state.fight);
  }
  function previewTurn(source) {
    if (endTurn.disabled || endTurn.hidden || stage.hasAttribute('data-playing-card') ||
        game.state.phase !== 'player' || turnPreviewFrom === source) return;
    if (source === 'button' && openHelp) showHelp(null);
    handView.closePreview();
    const projection = game.previewEndTurn();
    if (!projection) return;
    turnPreviewFrom = source;
    updateReadings(game.state.fight,projection);
    guide.forecastTurn(projection);
  }
  endTurn.addEventListener('pointerenter',e=>{
    if (e.pointerType === 'mouse') previewTurn('button');
  });
  endTurn.addEventListener('pointerleave',()=>clearTurnPreview('button'));
  endTurn.addEventListener('focus',()=>{
    if (endTurn.matches(':focus-visible')) previewTurn('button');
  });
  endTurn.addEventListener('blur',()=>clearTurnPreview('button'));
  function describeThreat() {
    const key = openHelp?.dataset.help;
    const panelId = openHelp?.getAttribute('aria-controls');
    for (const panel of helpPanels) panel.hidden = panel.id !== panelId;
    for (const button of helpButtons) {
      button.setAttribute('aria-expanded', String(button === openHelp));
      if (button === openHelp) button.setAttribute('aria-describedby', panelId);
      else button.removeAttribute('aria-describedby');
    }
    if (key === 'anger') ui('threat-help').textContent = 'Each failed catch adds ' + rules.angerPerFailedCatch + ' Anger. At ' + rules.deepMaxAnger + ', the sea swallows your boat.';
  }
  function showHelp(button, pin = false) {
    clearTimeout(closeTimer);
    if (button !== ui('fish-effects')) clearTurnPreview(button ? undefined : 'intent');
    if (button) handView.closePreview();
    openHelp = button;
    pinnedHelp = pin;
    describeThreat();
    guide.inspectMeter(button?.dataset.help);
    if (button === ui('fish-effects')) previewTurn('intent');
  }
  function leaveHelp() {
    if (!pinnedHelp && !openHelp?.matches(':focus-visible')) {
      closeTimer = setTimeout(() => showHelp(null), 150);
    }
  }
  for (const button of helpButtons) {
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') showHelp(button, openHelp === button && pinnedHelp);
    });
    button.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') leaveHelp(); });
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) showHelp(button); });
    button.addEventListener('blur', () => { if (openHelp === button) showHelp(null); });
    button.addEventListener('click', () => {
      if (openHelp === button && pinnedHelp) showHelp(null);
      else showHelp(button, true);
    });
  }
  for (const panel of helpPanels) {
    panel.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    panel.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') leaveHelp(); });
  }
  document.addEventListener('pointerdown', event => {
    if (openHelp && !event.target.closest('[data-help], [role="tooltip"]')) showHelp(null);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (openHelp) showHelp(null);
      clearTurnPreview();
    }
  });

  function renderBattle(state) {
    const fight = state.fight;
    const playing = state.phase === 'player';
    const intent = intents.get(fight.intentId);
    const forecast = game.previewIntent();
    fishEffects(fight, intent, forecast, playing);
    ui('turn-action').textContent = playing ? 'End turn' : 'The Deep’s turn';
    ui('turn').textContent = playing ? fight.turn : '';
    ui('draw-count').parentElement.classList.toggle('is-empty', fight.draw.length === 0);
    ui('discard-count').parentElement.classList.toggle('is-empty', fight.discard.length === 0);
    ui('end-turn').disabled = !playing;
    const deal = introDeal => handView.render(fight, {playing, canPlay: index => game.canPlay(index), introDeal});
    if (playing) guide.encounter(fight,deal);
    else deal(false);
    if (!playing && enemyTimer === null) {
      guide.deepTurn(fight,forecast);
      enemyTimer = window.setTimeout(() => handView.afterSettle(() => {
        enemyTimer = null;
        if (game.state.phase === 'deep' && game.state.fight === fight) {
          game.resolveDeep();
          render();
        }
      }), 950);
    }
  }

  function renderEvent(state) {
    const encounter = state.event;
    const node = encounter.story.nodes[encounter.node];
    const resolved = state.phase === 'eventResult';
    const towed = fishById.get(encounter.towedFishId);
    const showFish = Boolean(towed && (!resolved || encounter.rewardId));
    const preview = ui('towed-card');
    preview.hidden = !showFish;
    eventMenu.classList.toggle('has-tow', showFish);
    preview.replaceChildren();
    if (showFish) preview.append(window.FishingCards.render(towed, {reward:true, preview:true}));
    ui('event-title').textContent = encounter.story.name;
    ui('event-story').textContent = encounter.result ?? node.text;
    const options = ui('event-options');
    options.replaceChildren();
    if (resolved) {
      options.append(action('Continue', () => { if (game.nextRoute()) render(); }));
    } else {
      for (const [i, option] of node.options.entries()) {
        const [label, detail] = option.label.split('\n');
        const button = action(label, () => {
          if (!game.answerEvent(i)) return;
          if (encounter.releasedId != null) hold.discard(encounter.releasedId);
          render();
        });
        if (option.anger > 0) {
          const fatal = state.anger + option.anger >= rules.deepMaxAnger;
          button.append(element('span', 'event-price', '+' + option.anger + ' Anger' +
            (fatal ? ' · The Deep will swallow your ship.' : ' · Gain Whispering Stone')));
          button.title = cards.get(option.card).text;
        } else if (option.copyTowedFish) {
          button.append(element('span', 'event-price', '+1 ' + towed.name + ' card'));
        } else if (detail) {
          button.append(element('span', 'event-price', detail));
        }
        options.append(button);
      }
    }
    if (!eventMenu.open) eventMenu.showModal();
    eventMenu.scrollTop = 0;
    ui('event-title').focus({preventScroll:true});
  }

  function updateCount(extra = 0) {
    const count = ui('capacity');
    const used = hold.used();
    const label = used + (extra ? ' +' + extra : '') + ' / ' + hold.capacity;
    if (count.textContent === label) return;
    if (extra) count.replaceChildren(String(used), element('b','trial-count',' +' + extra), ' / ' + hold.capacity);
    else count.textContent = label;
  }

  function updateHold() {
    updateCount();
    const perfect = game.perfectFits().length > 0;
    manifest.classList.toggle('has-perfect-fit', perfect);
    ui('perfect-info').hidden = !perfect;
    if (!perfect && openHelp === ui('perfect-fit')) showHelp(null);
  }

  function updateRewardLabels() {
    const labels = {perfect:'Perfect fit', fit:'', tooLarge:'Too large', blocked:'No room', rearrange:'Rearrange to fit'};
    Array.from(ui('reward-cards').children).forEach((option, i) => {
      const fit = game.state.rewardFits[i];
      option.dataset.fit = fit;
      option.querySelector('button').disabled = fit === 'tooLarge' || fit === 'blocked';
      option.querySelector('.fit-label').textContent = labels[fit];
    });
  }

  function showRewards() {
    const cards = game.state.rewards.map(id => {
      const fish = fishById.get(id);
      const option = element('div', 'reward-option');
      const button = window.FishingCards.render(fish, {reward:true});
      const label = element('span', 'fit-label');
      label.id = 'fit-' + id;
      button.setAttribute('aria-describedby', label.id);
      option.append(button, label);
      const color = colours[config.fish.indexOf(fish) % colours.length];
      return {option, button, piece:{name:fish.name, tag:id, cells:fish.shape, color}};
    });
    ui('reward-cards').replaceChildren(...cards.map(card => card.option));
    updateRewardLabels();
    // The same grid and stored fish stay interactive for the entire choice.
    ui('reward-hold').append(manifest);
    hold.beginDraft({
      menu:rewardMenu, cards, id:game.state.catchId, rotate:ui('rotate-reward'),
      confirm:ui('confirm-reward'), onCount:updateCount, onGuide:stowing.action
    });
    stowing.open(hold.fish().map(fish => fish.id));
  }
  function render() {
    const state = game.state;
    const phase = state.phase;
    clearTurnPreview();
    guide.clearCardPreview();
    if (previousPhase !== phase) guide.phaseChange(phase);
    if (phase !== 'deep' && enemyTimer !== null) {
      clearTimeout(enemyTimer);
      enemyTimer = null;
    }
    const atEvent = phase === 'event' || phase === 'eventResult';
    if (!atEvent && eventMenu.open) {
      eventMenu.close();
      ui('towed-card').replaceChildren();
      ui('event-options').replaceChildren();
    }
    if (phase !== previousPhase && (phase === 'reject' || previousPhase === 'reject')) {
      hold.setReleaseChoices(phase === 'reject' ? state.cargo.filter(game.canReject).map(piece => piece.id) : null);
    }
    if (phase !== 'catch' && rewardMenu.open) {
      stowing.close();
      hold.endDraft();
      rewardMenu.close();
      stage.insertBefore(manifest, ui('end-turn'));
      ui('reward-cards').replaceChildren();
    }
    const battle = phase === 'player' || phase === 'deep';
    stage.dataset.phase = phase;
    piles.sync();
    const choosingSpot = phase === 'route';
    if (!battle) { ui('turn').textContent = ''; handView.clear(); }
    ui('end-turn').hidden = !battle;
    ui('vessel-hud').hidden = !battle;
    ui('battle').hidden = !battle;
    ui('routes').hidden = phase !== 'route';
    ui('routes').replaceChildren();
    const choices = ui('choices');
    choices.replaceChildren();
    ui('anger').replaceChildren(...Array.from({length: rules.deepMaxAnger}, () => {
      const mark = element('span', 'anger-mark');
      const skull = element('span', 'status-picto');
      skull.dataset.picto = 'anger';
      mark.append(skull);
      mark.setAttribute('aria-hidden', 'true');
      return mark;
    }));
    ui('anger').setAttribute('role', 'img');
    ui('anger').removeAttribute('aria-labelledby');
    updateReadings(state.fight);
    updateActiveEffects(battle ? state.fight : null);
    ui('hold').inert = !['route', 'player', 'catch', 'reject'].includes(phase);
    if (ui('hold').inert && phase !== previousPhase) hold.cancelMove();
    updateHold();

    if (choosingSpot) {
      for (const [index, type] of state.routes.entries()) {
        const route = routeTypes[type];
        const button = action(route.text, () => {
          if (sailing || game.state.phase !== 'route') return;
          hold.cancelMove();
          ui('hold').inert = true;
          sailing = true; stage.dataset.phase = 'sailing';
          piles.sync();
          inspector?.sync();
          guide.selectSpot(button);
          syncOcean('sailing');
          ocean.sailTo(index, () => {
            sailing = false;
            if (game.choose(index)) render();
          });
        }, 'route');
        const icon = element('span', 'status-picto');
        icon.dataset.picto = route.icon;
        icon.setAttribute('aria-hidden', 'true');
        button.prepend(icon);
        button.dataset.kind = route.icon;
        button.setAttribute('aria-label', route.label + ', location ' + (index + 1));
        ui('routes').append(button);
      }
      if (previousPhase !== 'route') ocean.newSpots(state.routes.length);
    } else if (atEvent) {
      renderEvent(state);
    } else if (battle) {
      renderBattle(state);
    } else if (phase === 'catch') {
      if (!rewardMenu.open) showRewards();
    } else if (phase === 'failed') {
      choices.append(element('p', 'outcome', state.fight.line <= 0 ? 'The line snapped.' : 'The Deep released the fish.'));
      choices.append(action('Choose a new route', () => { game.nextRoute(); render(); }, 'primary'));
    } else if (phase === 'escape' && previousPhase !== phase) {
      crossing.begin();
    } else if (phase === 'won' || phase === 'lost') {
      presentStory(phase === 'lost' ? 'death' : game.used() === hold.capacity ? 'perfect' : 'return');
    }
    choices.hidden = !choices.childElementCount;
    const outcome = choices.querySelector('.outcome');
    if (outcome) {
      outcome.id = 'run-outcome';
      choices.querySelector('button').setAttribute('aria-describedby', outcome.id);
    }
    if (previousPhase !== phase) showHelp(null);
    else describeThreat();
    if (previousPhase !== phase) measureAngerAnchor();
    syncOcean(phase);
    if (phase === 'player' && previousPhase === 'route' && state.fight.turn === 1) guide.bite();
    if (phase === 'player') guide.playerTurn(state.fight,previousPhase);
    if (phase === 'failed' && previousPhase !== phase) guide.failure();
    if (previousPhase && previousPhase !== phase && phase !== 'catch') {
      const focusTargets = {route:routeList.firstElementChild, player:ui('battle'), deep:ui('battle'),
        reject:ui('hold').querySelector('.hold-cell[tabindex="0"]')};
      (focusTargets[phase] ?? choices.querySelector('button'))?.focus({preventScroll:true});
    }
    syncBackdrop();
    previousPhase = phase;
    inspector?.sync();
  }

  function restart({skipIntro = false} = {}) {
    ui('pile-menu').close();
    clearTurnPreview();
    clearTimeout(enemyTimer);
    enemyTimer = null;
    guide.reset();
    stowing.reset();
    timing = false;
    pauseClock();
    story.hidden = true;
    stage.removeAttribute('data-story');
    crossing.reset();
    inspector?.reset();
    hold.reset();
    ocean.reset();
    game.restart();
    previousPhase = null;
    if (skipIntro) startFishing(true);
    else beginRun();
  }

  endTurn.addEventListener('click', () => {
    clearTurnPreview();
    guide.beforeEnd();
    if (game.endTurn()) render();
  });
  ui('skip-reward').addEventListener('click', () => { if (game.releaseCatch()) render(); });
  ui('confirm-reward').addEventListener('click', () => {
    const piece = hold.currentTrial();
    if (!piece || !hold.confirmDraft((index, id) =>
      id === game.state.catchId && game.selectReward(index) && game.keepCatch())) return;
    updateCount();
    stowing.confirm(piece, render);
  });
  ui('choose-another').addEventListener('click', () => releaseMenu.close());
  ui('confirm-release').addEventListener('click', () => {
    if (releaseCandidate === null || !game.reject(releaseCandidate)) return;
    hold.discard(releaseCandidate);
    releaseMenu.close();
    render();
  });
  releaseMenu.addEventListener('close', () => { if (!releaseMenu.open) releaseCandidate = null; });
  rewardMenu.addEventListener('cancel', event => event.preventDefault());
  eventMenu.addEventListener('cancel', event => event.preventDefault());
  const inspector = window.FishingDebug?.create({
    stage, ocean, game, config, hold, tools:testTools, render, restart
  });
  const preview = window.FishingDebug?.canPreview && search.get('preview');
  if (preview === 'escape' && inspector.previewEscape()) {
    startClock();
    render();
  } else if (!inPortfolio && preview === 'aLooseThread' && inspector.previewThread()) {
    startClock();
    render();
  } else if (!inPortfolio && ['return', 'perfect', 'death'].includes(preview)) {
    stage.dataset.phase = preview === 'death' ? 'lost' : 'won';
    syncOcean(stage.dataset.phase);
    presentStory(preview, inspector.previewEnding(preview));
  } else beginRun();
  if (inPortfolio) window.parent.postMessage({type:'fishing:ready'}, window.location.origin);
})();
