// Only the presentation remembers what the player has discovered this run.
// The hold owns every trial and the game remains the only source of draws.
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = () => !reduced.matches && !!Element.prototype.animate;
  const ui = id => document.getElementById(id);
  const explanation = 'Keep a fish to add its card to your deck.';

  function create(menu) {
    const guide = ui('reward-guide');
    const rotate = ui('rotate-reward');
    const grid = ui('hold').querySelector('.hold-grid');
    const moves = new Set(), cues = new Set();
    let seen, selected, placed, rotated, kept, pendingCard;
    let touch, misses, lastMiss, choiceTimer, finishTimer, inView = false;
    let drawnObserver, highlighted, glowTimer;
    let storedIds, rearranged, blockedDrops, nudged;

    function animate(el, frames, duration, delay = 0, group = moves) {
      if (!el || !motion()) return;
      const animation = el.animate(frames, {
        duration, delay, easing:'cubic-bezier(.22,.75,.3,1)', fill:'backwards'
      });
      group.add(animation);
      animation.onfinish = animation.oncancel = () => group.delete(animation);
      return animation;
    }
    function cancel(group) {
      for (const animation of group) animation.cancel();
      group.clear();
    }
    function stopIdle() {
      clearInterval(choiceTimer);
      cancel(cues);
      rotate.removeAttribute('data-nudge');
      grid.removeAttribute('data-suggest-move');
      guide.hidden = kept;
      if (!kept && guide.textContent !== explanation) guide.textContent = explanation;
    }
    function say(text) {
      guide.hidden = false;
      guide.textContent = text;
      animate(guide,[{opacity:.3},{opacity:1}],300,0,cues);
    }
    function ripple() {
      const side = Math.sqrt(grid.querySelectorAll('.hold-cell').length);
      grid.querySelectorAll('.hold-cell').forEach((cell,i) => {
        const delay = ((i % side) + Math.floor(i / side)) * 65;
        animate(cell,[{backgroundColor:'transparent'},{backgroundColor:'#f3f1ed2b',offset:.45},
          {backgroundColor:'transparent'}],620,delay,cues);
      });
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .4;
    }, {threshold:[0,.4]});
    // Both lessons count only time spent looking at the choice.
    function observeChoice(tick) {
      let elapsed = 0, last = performance.now();
      choiceTimer = setInterval(() => {
        const now = performance.now(), dt = now - last;
        last = now;
        if (!menu.open || !inView || document.hidden || menu.inert || menu.querySelector('[data-dragging]')) return;
        elapsed += Math.min(dt,400);
        tick(elapsed);
      },160);
    }
    function waitForGesture(picked = false, delay = 0) {
      if (placed || kept) return;
      let step = selected ? 1 : 0;
      const times = picked ? [0,4000,9000] : [5000,9000,14000];
      observeChoice(elapsed => {
        if (elapsed < times[step] + delay) return;
        if (step === 0) {
          for (const art of menu.querySelectorAll('.fc-art-frame')) {
            animate(art,[{translate:'0 0'},{translate:'0 -5px',offset:.42},{translate:'0 0'}],800,0,cues);
          }
        } else if (step === 1) ripple();
        else {
          say(picked ? (touch ? 'Tap a square in the hold.' : 'Click a square in the hold.')
            : (touch ? 'Tap a fish, then tap a square.' : 'Drag a fish into your hold.'));
          clearInterval(choiceTimer);
        }
        step++;
      });
    }
    function moved() {
      rearranged = true;
      if (menu.open) stopIdle();
    }
    function suggestMove() {
      const firstCue = !nudged;
      nudged = true;
      if (firstCue) {
        for (const sprite of grid.querySelectorAll('img[data-piece-id]')) {
          if (!storedIds.has(sprite.dataset.pieceId)) continue;
          animate(sprite,[{translate:'0 0'},{translate:'0 -4px',offset:.42},{translate:'0 0'}],550,200,cues);
        }
      }
      observeChoice(elapsed => {
        grid.toggleAttribute('data-suggest-move', firstCue && elapsed >= 650 && elapsed < 2250);
        if (elapsed < (firstCue ? 4900 : 2400)) return;
        say('You can move fish already in your hold.');
        clearInterval(choiceTimer);
      });
    }
    menu.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; },true);
    menu.addEventListener('keydown', () => { touch = false; },true);

    function open(stored = []) {
      storedIds = new Set(stored.map(String));
      blockedDrops = 0;
      nudged = false;
      touch = matchMedia('(pointer:coarse)').matches;
      misses = 0;
      lastMiss = null;
      const introduction = !seen;
      seen = true;
      stopIdle();
      menu.toggleAttribute('data-first-choice',introduction);
      menu.toggleAttribute('data-deck-learned',kept);
      if (!kept) menu.setAttribute('aria-describedby',guide.id);
      menu.showModal();
      menu.scrollTop = 0;
      observer.observe(menu);
      const appear = (el,start,dy,duration) => animate(el,[
        {opacity:0,translate:'0 '+dy+'px',scale:.974,visibility:'hidden'},
        {opacity:1,translate:'0 -1px',scale:1.003,visibility:'visible',offset:.8},
        {opacity:1,translate:'0 0',scale:1,visibility:'visible'}
      ],duration,start);
      if (introduction) {
        animate(menu,[{opacity:0},{opacity:1}],320);
        menu.querySelectorAll('.reward-option').forEach((card,i) => appear(card,190+i*200,11,410));
        appear(ui('reward-hold'),510,5,390);
        appear(menu.querySelector('.reward-actions'),540,3,340);
      }
      waitForGesture(false,introduction && motion() ? 900 : 0);
    }

    function action(type, detail) {
      stopIdle();
      if (type === 'rotate') rotated = true;
      if (type === 'place' && detail.index != null) {
        selected = placed = true;
        blockedDrops = 0;
      }
      if (detail.index != null && (type === 'select' || type === 'drag')) selected = true;
      if (type === 'blocked' && detail.canRotateHere && !rotated && !rotate.disabled) {
        const id = detail.piece.id + '/' + detail.index;
        misses = lastMiss === id ? misses + 1 : 1;
        lastMiss = id;
        rotate.setAttribute('data-nudge','');
        animate(rotate,[{scale:1},{scale:1.07,offset:.36},{scale:1}],520,0,cues);
        if (misses >= 2) say('Try rotating the fish.');
        return;
      }
      if (type === 'blocked' && detail.index != null && storedIds.size && !rearranged &&
          !detail.placed && !detail.canRotateHere && ++blockedDrops >= 2) {
        suggestMove();
        return;
      }
      if (type !== 'drag') {
        misses = 0;
        waitForGesture(detail.selected);
      }
    }

    function clearGlow() {
      drawnObserver?.disconnect();
      clearTimeout(glowTimer);
      highlighted?.classList.remove('first-kept-draw');
      drawnObserver = highlighted = null;
    }
    function drawn(additions) {
      if (!pendingCard || !additions.length) return;
      const item = additions.find(i => i.id === pendingCard.tag);
      if (!item) return;
      clearGlow();
      highlighted = item.slot;
      // On a narrow hand the new card can be outside the visible scroll area.
      // Leave it in its actual draw position and light it when it comes into view.
      drawnObserver = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio < .45 || highlighted !== item.slot || !item.slot.isConnected) return;
        pendingCard = null;
        drawnObserver.disconnect();
        highlighted.classList.add('first-kept-draw');
        glowTimer = setTimeout(clearGlow,1600);
      }, {threshold:.45});
      drawnObserver.observe(item.button.querySelector('.fc-heading'));
    }
    function discarded(id) {
      if (pendingCard?.id === id) {
        pendingCard = null;
        clearGlow();
      }
    }

    function close() {
      clearTimeout(finishTimer);
      observer.disconnect();
      stopIdle();
      cancel(moves);
      menu.inert = false;
      menu.removeAttribute('data-stowing');
      menu.removeAttribute('data-first-choice');
      menu.removeAttribute('data-deck-learned');
      menu.removeAttribute('aria-describedby');
      menu.querySelector('.tidal-back')?.remove();
    }
    function confirm(piece, render) {
      const first = !kept;
      stopIdle();
      cancel(moves);
      if (first) pendingCard = {id:piece.id, tag:piece.tag};
      kept = true;
      if (!motion()) { render(); return; }
      // The game has already accepted the exact placement. Keep this same
      // dialog in place for the short confirmation, with no second submission.
      menu.inert = true;
      menu.setAttribute('data-stowing','');
      const duration = first ? 1050 : 360;
      const sprite = [...grid.querySelectorAll('img')].find(el => el.dataset.pieceId === String(piece.id));
      if (sprite) {
        const pose = sprite.style.transform;
        const settle = [1,1.10,.975,1].map(s => ({transform:pose+' scale('+s+')'}));
        animate(sprite,settle,first ? 420 : 230);
      }
      animate(ui('capacity'),[{color:'#ffad9b',scale:1.12},{color:'#f3f1ed',scale:1}],first ? 510 : 260);
      if (first) {
        const options = menu.querySelectorAll('.reward-option');
        const chosen = options[piece.index];
        const back = document.createElement('span');
        back.className = 'tidal-back';
        back.setAttribute('aria-hidden','true');
        chosen.append(back);
        const front = chosen.querySelector('button');
        back.style.height = front.offsetHeight+'px';
        const stay = {duration:735, delay:90, easing:'ease-in-out',fill:'forwards'};
        const turn = (node,keyframes) => moves.add(node.animate(keyframes,stay));
        turn(options[1-piece.index],[{opacity:1},{opacity:0,translate:'0 6px',offset:.42},{opacity:0}]);
        turn(front,[{transform:'perspective(700px) rotateY(0)'},{transform:'perspective(700px) rotateY(90deg)',offset:.42},
          {transform:'perspective(700px) rotateY(90deg)'}]);
        turn(back,[{opacity:0,transform:'perspective(700px) rotateY(-90deg)'},
          {opacity:1,transform:'perspective(700px) rotateY(-90deg)',offset:.42},
          {opacity:1,transform:'perspective(700px) rotateY(0) scale(.93)',offset:.69},
          {opacity:0,transform:'translateY(25%) scale(.21)'}]);
      }
      const fadeTime = first ? 235 : 155;
      animate(menu,[{opacity:1},{opacity:0}],fadeTime,duration-fadeTime);
      finishTimer = setTimeout(() => {
        render();
        if (first && sprite?.isConnected && !ui('manifest').hidden) {
          animate(sprite,[{translate:'0 0'},{translate:'0 -4px',offset:.38},{translate:'0 0'}],520,95);
        }
      },duration);
    }
    function reset() {
      close();
      clearGlow();
      seen = selected = placed = rotated = kept = rearranged = false;
      pendingCard = null;
    }
    reset();
    return {open,action,confirm,close,reset,drawn,discarded,moved};
  }
  window.FishingStow = {create};
})();
