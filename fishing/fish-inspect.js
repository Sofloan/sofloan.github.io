(() => {
  'use strict';

  function create(grid) {
    const doc = grid.ownerDocument;
    const view = doc.defaultView;
    const faces = new Map(view.FishingConfig.fish.map(fish => [fish.id, fish]));
    const panel = doc.createElement('div');
    panel.id = 'fish-inspect';
    panel.className = 'reward-option';
    panel.setAttribute('role', 'tooltip');
    let anchor, drawing;

    function close() {
      if (!anchor) return;
      anchor.removeAttribute('aria-describedby');
      drawing?.classList.remove('is-inspected');
      panel.remove();
      anchor = drawing = null;
    }

    function position(menu) {
      const box = grid.getBoundingClientRect();
      const width = doc.documentElement.clientWidth;
      const height = doc.documentElement.clientHeight;
      const gap = 10;
      const leftRoom = box.left - 2 * gap;
      const rightRoom = width - box.right - 2 * gap;
      const right = menu && rightRoom >= 148;
      const room = right ? rightRoom : leftRoom;
      const above = room < 138;
      panel.style.width = Math.min(184, above ? width - 2 * gap : room) + 'px';
      const w = panel.offsetWidth, h = panel.offsetHeight;
      let x = right ? box.right + gap : box.left - gap - w;
      let y = box.top + (box.height - h) / 2;
      if (above) {
        x = (box.left + box.right - w) / 2;
        y = box.top - h - gap;
      } else if (!menu) {
        // On narrow combat screens Rotate and Cancel sit left of the grid.
        const controls = grid.parentElement.querySelector('.hold-actions').getBoundingClientRect();
        if (controls.width && controls.right <= box.left) y = controls.top - h - gap;
      }
      panel.style.left = Math.max(gap, Math.min(x, width - gap - w)) + 'px';
      panel.style.top = Math.max(gap, Math.min(y, height - gap - h)) + 'px';
    }

    function show(piece, cell, sprite, menu) {
      if (anchor === cell) return;
      const fish = faces.get(piece.tag);
      if (!fish || grid.closest('[inert]')) return close();
      if (anchor && drawing === sprite && sprite) {
        // Adjacent squares of one fish share the same stationary face.
        anchor.removeAttribute('aria-describedby');
      } else {
        close();
        const card = view.FishingCards.render(fish, {reward:true, preview:true});
        panel.replaceChildren(card);
        panel.setAttribute('aria-label', card.getAttribute('aria-label'));
        // The rewards dialog runs in the browser's top layer.
        (menu || doc.body).append(panel);
        position(menu);
        drawing = sprite;
        drawing?.classList.add('is-inspected');
      }
      anchor = cell;
      cell.setAttribute('aria-describedby', panel.id);
    }

    doc.addEventListener('pointerdown', close, true);
    doc.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }, true);
    doc.addEventListener('scroll', close, true);
    view.addEventListener('resize', close);
    view.addEventListener('blur', close);
    return {show, close};
  }

  window.FishingFishInspect = {create};
})();
