(() => {
  'use strict';

  // Start with just the multiset. The display shuffle must neither reveal the
  // next card nor consume random numbers from the run.
  function shuffledView(ids) {
    const view = [...ids].sort();
    const noise = crypto.getRandomValues(new Uint32Array(view.length));
    for (let i = view.length - 1; i > 0; i--) {
      const j = Math.floor(noise[i] / 4294967296 * (i + 1));
      [view[i], view[j]] = [view[j], view[i]];
    }
    return view;
  }

  function create({game, cards, stage, clearPreview, syncBackdrop}) {
    const ui = id => document.getElementById(id);
    const menu = ui('pile-menu'), grid = ui('pile-grid');
    const deck = ui('deck-pile');
    const draw = ui('draw-count').parentElement;
    const discard = ui('discard-count').parentElement;
    const permanent = () => game.deckEntries().map(entry => entry.id);

    function sync() {
      const phase = stage.dataset.phase;
      if (menu.open && phase !== menu.dataset.phase) menu.close();
      deck.hidden = phase !== 'route';
      if (!deck.hidden) ui('deck-count').textContent = game.deckEntries().length;
      draw.disabled = discard.disabled = phase !== 'player';
    }

    function show(title, source, read) {
      const phase = source === deck ? 'route' : 'player';
      if (stage.dataset.phase !== phase || game.state.phase !== phase || menu.open ||
          stage.hasAttribute('data-playing-card')) return;
      clearPreview();
      const ids = read();
      ui('pile-title').textContent = title + ' · ' + ids.length;
      ui('pile-order').hidden = source !== draw || ids.length < 2;
      ui('pile-empty').hidden = !!ids.length;
      grid.replaceChildren(...ids.map(id => {
        const cell = document.createElement('div');
        cell.className = 'reward-option';
        cell.append(window.FishingCards.render(cards.get(id), {reward:true, preview:true}));
        return cell;
      }));
      menu.dataset.phase = phase;
      menu.showModal();
      menu.scrollTop = 0;
      syncBackdrop();
    }

    deck.addEventListener('click', () => show('Deck',deck,permanent));
    draw.addEventListener('click', () => show('Draw pile',draw,() => shuffledView(game.state.fight.draw)));
    discard.addEventListener('click', () => show('Discard',discard,() => game.state.fight.discard));
    ui('pile-close').addEventListener('click', () => menu.close());
    menu.addEventListener('click', event => {
      if (event.target !== menu) return;
      const r = menu.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) menu.close();
    });
    menu.addEventListener('close', () => {
      if (menu.open) return;
      grid.replaceChildren();
      syncBackdrop();
    });

    function wave(sample) {
      if (!deck.hidden) deck.style.setProperty('--pile-tide',sample(window.innerWidth / 2).toFixed(2)+'px');
    }
    return {sync, wave};
  }
  window.FishingPiles = {create};
})();
