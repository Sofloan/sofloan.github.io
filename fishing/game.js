(function () {
  'use strict';

  // Only a delivered catch earns cargo points. A ship that sinks keeps its
  // progress instead, even if some of the cargo has already been returned.
  function scoreRun({outcome, failed = 0, peak = 0, hold = 0, hull = 0, distance = 0, inChase}) {
    const items = [];
    function award(label, points) { items.push({label, points}); }
    if (outcome === 'death') {
      award('Best hold', Math.min(16, peak) * 10);
      if (inChase) award('Distance sailed', Math.min(30, distance) * 5);
    } else if (outcome === 'return' || outcome === 'perfect') {
      award('Safe return', 400);
      award('Cargo ashore', Math.min(16, hold) * 25);
      if (outcome === 'perfect') award('Full hold', 100);
      if (failed === 0) award('No failed catches', 50);
      else if (failed === 1) award('One failed catch', 25);
      else award('2+ failed catches', 0);
      // Giving back the last fish ends the escape early, before the lighthouse.
      if (distance >= 30) award('Hull at finish', Math.min(10, hull) * 5);
    }
    return {total:items.reduce((sum, item) => sum + item.points, 0), items};
  }

  function create(config, rng = Math.random, canFit = null, canRearrange = null, testTools = null) {
    const { parameters: rules, starterCards, fish, intents, events, eventCards } = config;
    const cards = new Map([...starterCards, ...fish, ...eventCards].map(card => [card.id, card]));
    const species = new Map(fish.map(entry => [entry.id, entry]));
    const deepActions = new Map(intents.map(intent => [intent.id, intent]));
    const intentWeight = intents.reduce((total, intent) => total + intent.weight, 0);
    const capacity = rules.holdSide ** 2;
    const largestFish = Math.max(...fish.map(entry => entry.shape.length));
    const eventMilestones = [Math.ceil(capacity / 4), Math.min(Math.ceil(capacity * .75), capacity - largestFish)];
    const state = {};
    let caughtCount, failedCount, peak, crossing;

    function integer(min, max) {
      return min + Math.floor(rng() * (max - min + 1));
    }

    function shuffle(pile) {
      for (let end = pile.length - 1; end > 0; end--) {
        const other = integer(0, end);
        [pile[end], pile[other]] = [pile[other], pile[end]];
      }
      return pile;
    }

    function used() {
      return state.cargo.reduce((total, item) => total + species.get(item.fishId).shape.length, 0);
    }

    function canReject(item) {
      return !species.get(item.fishId).effect.lockedInHold;
    }

    function weighted(entries) {
      let roll = rng() * entries.reduce((sum, entry) => sum + entry.weight, 0);
      return entries.find(entry => (roll -= entry.weight) < 0) || entries[entries.length - 1];
    }

    function eligibleEvents() {
      return events.filter(event => {
        if (event.once && state.visited.includes(event.id)) return false;
        if (event.minCells != null && used() < event.minCells) return false;
        if (event.id === 'oneKnockBelow') return state.anger > 0 && state.cargo.some(canReject);
        if (event.id === 'theWreckage') return !state.bonusDeck.includes('whisperingStone');
        return true;
      });
    }

    function needsEvent() {
      if (state.eventStops >= eventMilestones.length) return false;
      if (used() >= eventMilestones[state.eventStops]) return true;
      // Even a run lost in three straight fights must offer two separate opportunities.
      const failuresLeft = Math.ceil((rules.deepMaxAnger - state.anger) / rules.angerPerFailedCatch);
      return failuresLeft <= eventMilestones.length - state.eventStops;
    }

    function enterRoute(message) {
      state.phase = 'route';
      state.fight = null;
      state.catchId = null;
      state.selectedFishId = null;
      state.rewards = [];
      state.rewardFits = [];
      state.event = null;
      const count = rng() * 100 < rules.maxRoutesPercent ? rules.maxRoutes : rules.minRoutes;
      const pool = [{id:'fish', weight:rules.fishWeight}];
      if (rng() * 100 < rules.eventEligiblePercent && eligibleEvents().length) {
        pool.push({id:'event', weight:rules.eventWeight});
      }
      if (state.cargo.some(canReject) && rules.maxReleases > 0) pool.push({id:'reject', weight:rules.releaseWeight});
      const routes = Array(rules.guaranteedFish).fill('fish');
      let releases = 0;
      while (routes.length < count) {
        const pick = weighted(pool);
        routes.push(pick.id);
        if (pick.id === 'reject' && ++releases === rules.maxReleases) pool.splice(pool.indexOf(pick), 1);
      }
      if (!routes.includes('event') && needsEvent() && eligibleEvents().length) {
        // Prefer a spare fishing slot to keep a release available whenever possible.
        const spare = routes.indexOf('fish', rules.guaranteedFish);
        const slot = spare >= 0 ? spare : routes.indexOf('reject');
        if (slot >= 0) routes[slot] = 'event';
      }
      if (routes.includes('event')) state.eventStops++;
      state.routes = shuffle(routes);
      state.message = message;
    }

    function restart() {
      caughtCount = failedCount = peak = 0;
      crossing = null;
      state.anger = rules.startingAnger;
      state.cargo = [];
      state.bonusDeck = [];
      state.visited = [];
      state.eventStops = 0;
      enterRoute('Choose a fishing spot.');
      return true;
    }

    function recap() {
      const hold = used();
      const outcome = state.phase === 'lost' ? 'death' :
        state.phase === 'won' ? (hold === capacity ? 'perfect' : 'return') : null;
      return {
        outcome, caught:caughtCount, failed:failedCount, peak:Math.max(peak, hold), hold,
        returned:crossing?.returned ?? 0, hull:crossing?.hull ?? null,
        distance:crossing?.distance ?? 0, inChase:crossing !== null || state.phase === 'escape',
        cause:outcome === 'death' ? (crossing ? 'Hull destroyed' : 'The Deep’s anger') : null,
      };
    }

    function drawCards(fight, count) {
      let drawn = 0;
      while (drawn < count) {
        if (!fight.draw.length) {
          if (!fight.discard.length) break;
          fight.draw = shuffle(fight.discard);
          fight.discard = [];
        }
        fight.hand.push(fight.draw.pop());
        drawn++;
      }
      return drawn;
    }

    function revealIntent(fight) {
      let pick = rng() * intentWeight;
      let intent = intents.find(action => {
        pick -= action.weight;
        return pick < 0;
      }) || intents[intents.length - 1];
      if (intent.id === fight.intentId && intent.onRepeat) intent = deepActions.get(intent.onRepeat);
      fight.intentId = intent.id;
      const effect = intent.effect;
      // Keep the same random stream for later turns, even when the opening amount is fixed.
      const rolled = effect.extraPatienceLossMin == null ? null :
        integer(effect.extraPatienceLossMin, effect.extraPatienceLossMax);
      fight.intentAmount = fight.turn === 1 ? effect.openingExtraPatienceLoss ?? rolled : rolled;
    }

    function resetTurnValues(fight) {
      fight.turn++;
      fight.guard = 0;
      fight.drawOnBlock = 0;
      fight.repaired = false;
      fight.sharedGuard = 0;
      fight.energy = rules.energyPerTurn;
      fight.triggeredMarkLoss = 0;
    }

    function startTurn(fight, drawCount = rules.baseDraw) {
      resetTurnValues(fight);
      drawCards(fight, drawCount);
      revealIntent(fight);
      state.phase = 'player';
    }

    function choose(index) {
      if (state.phase !== 'route' || !Number.isInteger(index) || !state.routes[index]) return false;
      return visit(state.routes[index]);
    }

    // Event copies persist even when a fish of the same species leaves the hold.
    function deckEntries() {
      const entries = starterCards.flatMap(card => Array.from({length:card.copies},
        (_, i) => ({id:card.id, key:'starter/' + card.id + '/' + i})));
      for (const piece of state.cargo) entries.push({id:piece.fishId, key:'fish/' + piece.id, cargoId:piece.id});
      state.bonusDeck.forEach((id, i) => entries.push({id, key:'event/' + i}));
      return entries;
    }

    function visit(kind, selection) {
      state.routes = [];
      if (kind === 'event') {
        state.phase = 'event';
        const story = selection ?? weighted(eligibleEvents());
        // Draw the fish once, on arrival, independently of the cargo and the reward draft.
        const towedFishId = story.nodes.opening.options.some(option => option.copyTowedFish)
          ? weighted(fish).id : null;
        state.event = {story, node:'opening', result:null, releasedId:null, towedFishId, rewardId:null};
        if (story.once) state.visited.push(story.id);
        return true;
      }
      if (kind === 'reject') {
        state.phase = 'reject';
        state.message = 'Choose one fish to throw back.';
        return true;
      }
      const caught = selection ?? weighted(fish);
      const occupied = used();
      const band = rules.fatigueBands.find(({start,end}) => occupied >= start && occupied <= end);
      const fatigueLimit = integer(caught.fatigueMin, caught.fatigueMax) + band.extra;
      const maxLine = rules.lineMaxHp;
      const deck = deckEntries().map(entry => entry.id);
      state.fight = {
        fishId: caught.id, fatigue: 0, fatigueLimit, fishWard: 0, line: maxLine, maxLine, occupied, offerings: 0,
        patience: rules.startingPatience, turn: 0, hand: [], draw: shuffle(deck), discard: [],
      };
      startTurn(state.fight);
      state.message = '';
      return true;
    }

    function answerEvent(index) {
      if (state.phase !== 'event' || !Number.isInteger(index)) return false;
      const encounter = state.event;
      const option = encounter.story.nodes[encounter.node].options[index];
      if (!option) return false;
      if (option.next) {
        encounter.node = option.next;
        return true;
      }
      if (option.release) {
        const available = state.cargo.filter(canReject);
        const item = available[integer(0, available.length - 1)];
        encounter.releasedId = item.id;
        state.cargo.splice(state.cargo.indexOf(item), 1);
      }
      state.anger = Math.max(0, Math.min(rules.deepMaxAnger, state.anger + (option.anger || 0)));
      if (state.anger === rules.deepMaxAnger) {
        state.phase = 'lost';
        return true;
      }
      encounter.rewardId = option.copyTowedFish ? encounter.towedFishId : (option.card ?? null);
      if (encounter.rewardId) state.bonusDeck.push(encounter.rewardId);
      encounter.result = option.result;
      state.phase = 'eventResult';
      return true;
    }

    function perfectFits() {
      const free = capacity - used();
      if (!canFit || !free || free > capacity / 4) return [];
      return fish.filter(entry => entry.shape.length === free && canFit(entry));
    }

    function draftRewards(caught) {
      // Take one snapshot of committed cargo. Moving a fish after choosing never rerolls the pair.
      const free = capacity - used();
      const exact = perfectFits();
      const fits = entry => entry.shape.length <= free && (!canFit || canFit(entry));
      let pair;
      if (exact.length >= 2) {
        // Both square fish are offered even if neither was the hooked fish.
        pair = shuffle(exact).slice(0, 2);
      } else {
        const others = fish.filter(entry => entry !== caught);
        const pool = exact.length && exact[0] !== caught ? exact :
          fits(caught) ? others : others.filter(fits);
        // The one-cell Sprat guarantees a fallback for every non-full hold.
        pair = shuffle(pool.length ? [caught, weighted(pool)] : [caught]);
      }
      return pair.map(entry => entry.id);
    }

    // Re-evaluate the same two offers after moving cargo. Never draw again here.
    function refreshRewardFits() {
      if (state.phase !== 'catch') return;
      const free = capacity - used();
      const exact = perfectFits();
      state.rewardFits = state.rewards.map(id => {
        const entry = species.get(id);
        if (exact.includes(entry)) return 'perfect';
        if (entry.shape.length > free) return 'tooLarge';
        if (!canFit || canFit(entry)) return 'fit';
        return canRearrange && !canRearrange(entry) ? 'blocked' : 'rearrange';
      });
    }

    function catchOutcome(fight) {
      // The same pull can land a fish and break the line. A landed fish always wins.
      if (fight.fatigue >= fight.fatigueLimit) return 'catch';
      return fight.line <= 0 || fight.patience <= 0 ? 'failed' : null;
    }

    function angerAfterFailure() {
      return Math.min(rules.deepMaxAnger, state.anger + rules.angerPerFailedCatch);
    }

    function finishIfNeeded() {
      const fight = state.fight;
      const outcome = catchOutcome(fight);
      if (outcome === 'catch') {
        const caught = species.get(fight.fishId);
        state.phase = 'catch';
        caughtCount++;
        state.catchId = 'catch-' + caughtCount;
        state.rewards = draftRewards(caught);
        refreshRewardFits();
        state.message = 'Catch landed.';
        return;
      }
      if (!outcome) return;
      // Count resolved attempts only. Events can independently add or remove Anger.
      failedCount++;
      state.anger = angerAfterFailure();
      const cause = fight.line <= 0 ? 'The line snapped.' : 'The Deep ran out of patience.';
      const lost = state.anger >= rules.deepMaxAnger;
      state.phase = lost ? 'lost' : 'failed';
      state.message = cause + (lost ? ' The Deep swallowed your ship.' :
        ' Catch lost. Anger ' + state.anger + '/' + rules.deepMaxAnger + '.');
    }

    function lineCost(card, fight) {
      return Math.max(0, card.cost - fight.energy) * (fight.whisperingStone || 0);
    }

    function handEffect(fight, key) {
      return fight.hand.reduce((total, id) => total + (cards.get(id).effect[key] || 0), 0);
    }

    function canPlay(index) {
      if (state.phase !== 'player' || !Number.isInteger(index)) return false;
      const card = cards.get(state.fight.hand[index]);
      const fight = state.fight;
      return Boolean(card && !card.effect.unplayable && card.cost != null &&
        (card.cost <= fight.energy || (fight.whisperingStone && lineCost(card, fight) <= fight.line)));
    }

    function damageLine(fight, amount, source, result) {
      // Spend the narrower Moray protection first so Tarpon can cover either source.
      const fromMoray = source === 'deep' ? Math.min(fight.guard, amount) : 0;
      const fromTarpon = source === 'deep' || source === 'rustyHook'
        ? Math.min(fight.sharedGuard, amount - fromMoray) : 0;
      fight.guard -= fromMoray;
      fight.sharedGuard -= fromTarpon;
      const blocked = fromMoray + fromTarpon;
      const damage = Math.min(fight.line, amount - blocked);
      fight.line -= damage;
      if (blocked) result.push(blocked + ' Line damage blocked');
      if (damage) result.push('Line −' + damage);
    }

    function patienceChange(effect, fight) {
      if (effect.lowPatienceThreshold != null && fight.patience <= effect.lowPatienceThreshold) return effect.lowPatienceGain;
      if (effect.repeatAtCells != null && fight.occupied >= effect.repeatAtCells && fight.offerings) return effect.repeatPatience;
      return effect.patience || 0;
    }

    function copiesToDiscard(effect, fight) {
      if (fight.line === 0 || (effect.skipCopyAfterRepair && fight.repaired)) return 0;
      return effect.discardCopies || 0;
    }

    function applyCardValues(fight, card, result) {
      const effect = card.effect;
      const payment = lineCost(card, fight);
      fight.energy = Math.max(0, fight.energy - card.cost);
      fight.line -= payment;
      if (fight.line === 0) return;
      if (effect.stoneRate) fight.whisperingStone = effect.stoneRate;

      const fatigue = fight.line === fight.maxLine ? effect.fullLineFatigue ?? effect.fatigue : effect.fatigue;
      if (fatigue) {
        const blocked = Math.min(fight.fishWard, fatigue);
        const applied = Math.min(fight.fatigueLimit - fight.fatigue, fatigue - blocked);
        fight.fishWard -= blocked;
        fight.fatigue += applied;
        if (blocked) result.push(blocked + ' Fatigue blocked');
        if (applied) result.push('Fatigue +' + applied);
      }
      if (effect.lineDamage) damageLine(fight, effect.lineDamage, card.id, result);
      if (card.type === 'Attack') {
        // Marks stay in hand until end of turn. A later draw may add fresh copies.
        const marks = handEffect(fight, 'firstAttackLineLoss');
        const penalty = marks - fight.triggeredMarkLoss;
        if (penalty > 0) damageLine(fight, penalty, 'curse', result);
        fight.triggeredMarkLoss = marks;
      }
      if (effect.repair) {
        const repaired = Math.min(fight.maxLine - fight.line, Math.max(0, effect.repair - handEffect(fight, 'repairPenalty')));
        fight.line += repaired;
        if (repaired > 0) fight.repaired = true;
        result.push('line +' + repaired);
      }
      const change = patienceChange(effect, fight);
      if (effect.repeatAtCells != null) fight.offerings++;
      if (change) {
        fight.patience = Math.max(0, fight.patience + change);
        result.push('patience ' + (change > 0 ? '+' : '−') + Math.abs(change));
      }
      if (effect.guard) {
        fight.guard += effect.guard;
        // Moray guard pools its protection and triggers one bonus draw on a hit.
        if (effect.drawOnBlock) fight.drawOnBlock = effect.drawOnBlock;
        result.push('guard +' + effect.guard);
      }
      if (effect.sharedGuard) {
        fight.sharedGuard += effect.sharedGuard;
        result.push('Hook and Deep guard +' + effect.sharedGuard);
      }
    }

    // Pile counts are predictable across a reshuffle without spending RNG.
    function previewDraw(fight, wanted) {
      const reshuffle = wanted > fight.draw.length;
      const available = fight.draw.length + (reshuffle ? fight.discard.length : 0);
      const nextDraw = Math.min(available, wanted);
      return { nextDraw, drawCount: available - nextDraw, discardCount: reshuffle ? 0 : fight.discard.length };
    }

    function previewPlay(index) {
      if (!canPlay(index)) return null;
      const fight = state.fight;
      const card = cards.get(fight.hand[index]);
      const projected = {...fight, hand:fight.hand.filter((_, i) => i !== index)};
      applyCardValues(projected, card, []);
      const wanted = projected.line > 0 ? card.effect.draw || 0 : 0;
      const copies = copiesToDiscard(card.effect, projected);
      const {drawCount, discardCount} = previewDraw(fight, wanted);
      return {
        energy: projected.energy, line: projected.line, fatigue: projected.fatigue,
        patience: projected.patience, handPatienceLoss:handEffect(projected, 'endTurnPatienceLoss'),
        guard: projected.guard, sharedGuard: projected.sharedGuard,
        fishWard: projected.fishWard, drawCount,
        discardCount: discardCount + (card.effect.stoneRate ? 0 : 1) + copies,
        anger: catchOutcome(projected) === 'failed' ? angerAfterFailure() : state.anger,
      };
    }

    function play(index) {
      if (!canPlay(index)) return false;
      const fight = state.fight;
      const [cardId] = fight.hand.splice(index, 1);
      const card = cards.get(cardId);
      const effect = card.effect;
      const result = [];
      applyCardValues(fight, card, result);
      // Draw first: neither the card in play nor its temporary copies can draw themselves.
      if (fight.line > 0 && effect.draw) result.push('drew ' + drawCards(fight, effect.draw));
      const copies = copiesToDiscard(effect, fight);
      if (copies) {
        fight.discard.push(...Array(copies).fill(cardId));
        result.push('copy added to discard');
      }
      if (!effect.stoneRate) fight.discard.push(cardId);
      state.message = card.name + ' · ' + result.join(', ') + '.';
      finishIfNeeded();
      return true;
    }

    function discardHand(fight) {
      const handPatienceLoss = handEffect(fight, 'endTurnPatienceLoss');
      fight.patience = Math.max(0, fight.patience - handPatienceLoss);
      fight.discard.push(...fight.hand);
      fight.hand = [];
      fight.fishWard = 0;
      return handPatienceLoss;
    }

    function endTurn() {
      if (state.phase !== 'player') return false;
      const fight = state.fight;
      discardHand(fight);
      state.phase = 'deep';
      state.message = deepActions.get(fight.intentId).name + '…';
      finishIfNeeded();
      return true;
    }

    function previewIntent(fight = state.fight) {
      if (!fight) return null;
      const effect = deepActions.get(fight.intentId).effect;
      const redirectsHeal = fight.fatigue === 0 && Boolean(effect.restedFishLineDamage);
      const incoming = redirectsHeal ? effect.restedFishLineDamage :
        (fight.line === fight.maxLine ? effect.fullLineDamage ?? effect.lineDamage : effect.lineDamage) || 0;
      const bonusDraw = incoming > 0 && fight.guard > 0 ? fight.drawOnBlock : 0;
      return {
        incoming, lineLost: Math.min(fight.line, Math.max(0, incoming - fight.guard - fight.sharedGuard)),
        heals: !redirectsHeal && Boolean(effect.restoreFatigue),
        restored: redirectsHeal ? 0 : Math.min(effect.restoreFatigue || 0, fight.fatigue),
        nextDraw: Math.max(1, rules.baseDraw - (effect.nextDrawPenalty || 0)) + bonusDraw,
        bonusDraw,
        handPatienceLoss: handEffect(fight, 'endTurnPatienceLoss'),
        patienceLoss: rules.patienceLossPerTurn + (fight.intentAmount ?? 0),
      };
    }

    function applyIntent(fight, result) {
      const effect = deepActions.get(fight.intentId).effect;
      const {incoming, heals, restored, nextDraw, patienceLoss} = previewIntent(fight);
      if (heals) {
        fight.fatigue -= restored;
        result.push('Fatigue −' + restored);
      }
      if (incoming) damageLine(fight, incoming, 'deep', result);
      if (effect.fishWard) {
        fight.fishWard = effect.fishWard;
        result.push('fish will block up to ' + effect.fishWard + ' Fatigue next turn');
      }
      if (effect.nextDrawPenalty) result.push('next draw: ' + nextDraw);
      fight.patience = Math.max(0, fight.patience - patienceLoss);
      result.push('patience −' + patienceLoss);
      return nextDraw;
    }

    function previewEndTurn() {
      if (state.phase !== 'player') return null;
      // Discarding replaces the hand and appends to the discard pile. The draw
      // pile stays untouched until the actual turn, as does the next intent.
      const fight = {...state.fight, discard:state.fight.discard.slice()};
      const handPatienceLoss = discardHand(fight);
      const intentApplied = !catchOutcome(fight);
      const wanted = intentApplied ? applyIntent(fight, []) : 0;
      const failed = catchOutcome(fight) === 'failed';
      const anger = failed ? angerAfterFailure() : state.anger;
      const outcome = failed ? (anger >= rules.deepMaxAnger ? 'lost' : 'failed') : null;
      if (!failed) resetTurnValues(fight);
      return {
        energy:fight.energy, line:fight.line, fatigue:fight.fatigue, patience:fight.patience,
        guard:fight.guard, sharedGuard:fight.sharedGuard, fishWard:fight.fishWard,
        handPatienceLoss, intentApplied, anger, outcome,
        ...previewDraw(fight, failed ? 0 : wanted),
      };
    }

    function resolveDeep() {
      if (state.phase !== 'deep') return false;
      const fight = state.fight;
      const intent = deepActions.get(fight.intentId);
      const result = [];
      const nextDraw = applyIntent(fight, result);
      state.message = intent.name + ' · ' + result.join(', ') + '.';
      finishIfNeeded();
      if (state.phase === 'deep') startTurn(fight, nextDraw);
      return true;
    }

    function selectReward(index) {
      if (state.phase !== 'catch' || !Number.isInteger(index) || !state.rewards[index]) return false;
      if (['tooLarge', 'blocked'].includes(state.rewardFits[index])) return false;
      state.selectedFishId = state.rewards[index];
      state.rewards = [];
      state.rewardFits = [];
      state.phase = 'stow';
      state.message = 'Stow ' + species.get(state.selectedFishId).name + ' in your hold.';
      return true;
    }

    function keepCatch() {
      if (state.phase !== 'stow') return false;
      const caught = species.get(state.selectedFishId);
      if (used() + caught.shape.length > capacity) return false;
      // The hold calls this only after confirming a legal position for the entire shape.
      state.cargo.push({ id: state.catchId, fishId: caught.id });
      const cells = used();
      peak = Math.max(peak, cells);
      if (cells === capacity) {
        state.phase = 'escape';
        state.fight = null;
        state.catchId = null;
        state.selectedFishId = null;
        state.message = '';
      } else enterRoute(caught.name + ' stowed.');
      return true;
    }

    // Read the grid only after confirmDraft has committed the final piece.
    // The boss adds one card per fish itself. Event copies have no cargo owner.
    function escapeSetup(pieces) {
      if (state.phase !== 'escape' || !Array.isArray(pieces) ||
          pieces.length !== state.cargo.length || pieces.some(piece => piece?.id == null)) return null;
      const byId = new Map(pieces.map(piece => [piece.id, piece]));
      const placements = [];
      for (const {id, fishId} of state.cargo) {
        const piece = byId.get(id);
        if (!piece || piece.tag !== fishId) return null;
        placements.push({id:fishId, cargoId:id, x:piece.x, y:piece.y, turn:piece.turns});
      }
      const deck = deckEntries().filter(entry => entry.cargoId == null).map(entry => entry.id);
      return {ids:placements.map(piece => piece.id), deck, placements};
    }

    function finishEscape(result) {
      if (state.phase !== 'escape' || !Array.isArray(result?.cargo) || result.cargo.some(piece => piece?.cargoId == null) ||
          !['perfect','return','death'].includes(result.phase)) return false;
      const kept = new Map(result.cargo.map(piece => [piece.cargoId, piece.id]));
      const cargo = state.cargo.filter(piece => kept.get(piece.id) === piece.fishId);
      if (cargo.length !== result.cargo.length) return false;
      const full = cargo.length === state.cargo.length && used() === capacity;
      if ((result.phase === 'perfect' && !full) || (result.phase === 'return' && full)) return false;
      peak = Math.max(peak, used());
      crossing = {
        returned:state.cargo.length - cargo.length,
        hull:result.hull ?? null,
        distance:result.ship ?? 0,
      };
      state.cargo = cargo;
      state.phase = result.phase === 'death' ? 'lost' : 'won';
      return true;
    }

    function releaseCatch() {
      if (state.phase === 'catch') enterRoute('Catch skipped.');
      else if (state.phase === 'stow') enterRoute(species.get(state.selectedFishId).name + ' released.');
      else return false;
      return true;
    }

    function reject(cargoId) {
      if (state.phase !== 'reject') return false;
      const index = state.cargo.findIndex(item => item.id === cargoId);
      if (index === -1 || !canReject(state.cargo[index])) return false;
      const [removed] = state.cargo.splice(index, 1);
      enterRoute(species.get(removed.fishId).name + ' removed from the hold and deck.');
      return true;
    }

    function nextRoute() {
      if (state.phase !== 'failed' && state.phase !== 'eventResult') return false;
      enterRoute('Choose your next spot.');
      return true;
    }

    // Only the local inspector receives these hooks. All outcomes still use the normal run rules.
    if (testTools) Object.assign(testTools, {
      eligibleEvents,
      visit(kind, id) {
        if (state.phase !== 'route') return false;
        if (kind === 'reject') return state.cargo.some(canReject) && visit(kind);
        const selection = kind === 'fish' ? species.get(id) :
          kind === 'event' ? eligibleEvents().find(event => event.id === id) : null;
        return Boolean(selection && visit(kind, selection));
      },
      draw() { return state.phase === 'player' && drawCards(state.fight, 1); },
      resolve() {
        if (state.anger >= rules.deepMaxAnger) state.phase = 'lost';
        else if (state.phase === 'player') finishIfNeeded();
      },
    });
    restart();
    return { state, used, perfectFits, refreshRewardFits, choose, answerEvent, deckEntries,
      canReject, reject, canPlay, lineCost, previewPlay, play, previewEndTurn, endTurn, previewIntent, resolveDeep, selectReward,
      keepCatch, releaseCatch, escapeSetup, finishEscape, nextRoute, restart, recap };
  }

  const api = { create, scoreRun };
  if (typeof window !== 'undefined') window.FishingGame = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
