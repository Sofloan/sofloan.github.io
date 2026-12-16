(() => {
  'use strict';

  const colours = {
    sprat: '#cba14f', herring: '#8ca9af', seaBass: '#d6b869', turbot: '#cc9272',
    morayEel: '#819a85', rockfish: '#bb7c70', tarpon: '#9d99bd', schoolOfSprats: '#699f9d',
  };

  const illustrations = {
    bloodKnot:'blood_knot', coldMark:'cold_mark', putridOffering:'putrid_offering',
    rustyHook:'rusty_hook', theLastCount:'the_last_count', whisperingStone:'whispering_stone',
  };

  function footprint(card) {
    const grid = span('fc-footprint');
    const columns = 1 + Math.max(...card.shape.map(([x]) => x));
    grid.style.setProperty('--columns', columns);
    grid.style.setProperty('--rows', 1 + Math.max(...card.shape.map(([, y]) => y)));
    grid.style.setProperty('--tile-colour', colours[card.id] || '#89a699');
    for (const [x, y] of card.shape) {
      const tile = span('fc-tile');
      tile.style.gridColumnStart = x + 1;
      tile.style.gridRowStart = y + 1;
      grid.append(tile);
    }
    const drawing = window.FishArt.image(card.id);
    if (drawing) grid.append(drawing);
    const frame = span('fc-art-frame');
    frame.append(grid);
    return frame;
  }

  function shapeLabel(shape) {
    const rows = [];
    for (let y = 0; y <= Math.max(...shape.map(cell => cell[1])); y++) {
      const columns = shape.filter(cell => cell[1] === y).map(([x]) => x + 1);
      if (columns.length) rows.push('row ' + (y + 1) + ', ' + (columns.length === 1 ? 'column ' : 'columns ') + columns.join(' and '));
    }
    return 'Hold footprint: ' + rows.join('; ') + '.';
  }

  function span(className, text) {
    const node = document.createElement('span');
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Keep the full rule in the accessible label, and the current value on the card.
  function effectText(card, fight) {
    const e = card.effect;
    if (e.repeatAtCells != null) {
      if (!fight) return 'Gain ' + e.patience + ' Patience. At ' + e.repeatAtCells + '+ filled cells, gain ' + e.repeatPatience + ' on repeat uses this catch.';
      if (fight.occupied < e.repeatAtCells) return 'Gain ' + e.patience + ' Patience.';
      return fight.offerings
        ? 'Gain ' + e.repeatPatience + ' Patience. Already used this catch.'
        : 'Gain ' + e.patience + ' Patience. Further uses this catch give ' + e.repeatPatience + '.';
    }
    if (e.lowPatienceThreshold != null) {
      return 'Draw ' + e.draw + '. Gain ' + e.patience + ' Patience, or ' + e.lowPatienceGain +
        ' if Patience is ' + e.lowPatienceThreshold + ' or less.';
    }
    if (e.drawOnBlock) {
      return 'Block up to ' + e.guard + ' Line damage from The Deep. If you block, draw ' + e.drawOnBlock + ' extra next turn.';
    }
    if (e.skipCopyAfterRepair) {
      return 'Lose ' + e.lineDamage + ' Line HP. Draw ' + e.draw + '. ' + (fight?.repaired
        ? 'Line repaired this turn. No copy.'
        : 'Add a copy to discard this catch unless you repaired this turn.');
    }
    return card.text;
  }

  function render(card, {onClick, disabled = false, reward = false, preview = false} = {}) {
    const button = document.createElement(preview ? 'article' : 'button');
    if (!preview) {
      button.type = 'button';
      button.disabled = disabled;
    }
    button.className = reward ? 'card fishing-card card-reward' : 'card fishing-card';
    button.dataset.cardId = card.id;
    const header = span('fc-heading');
    const cost = span('fc-cost');
    if (card.cost != null) {
      const bolt = span('status-picto fc-bolt');
      bolt.dataset.picto = 'energy';
      bolt.setAttribute('aria-hidden', 'true');
      cost.append(bolt);
    }
    cost.append(document.createTextNode(card.cost == null ? '—' : String(card.cost)));
    cost.title = card.cost == null ? 'Unplayable' : card.cost + ' energy';
    const name = document.createElement('strong');
    name.textContent = card.name;
    header.append(cost, name);

    const art = span('fc-art');
    art.setAttribute('aria-hidden', 'true');
    if (card.shape) art.append(footprint(card));
    else if (illustrations[card.id]) {
      const image = document.createElement('img');
      image.className = 'fc-illustration';
      image.src = 'assets/cards/' + illustrations[card.id] + '.webp';
      image.alt = '';
      image.draggable = false;
      art.append(image);
    }
    const effect = span('fc-effect', effectText(card));
    button.append(header, art, effect);
    const label = [card.name];
    if (card.cost != null || !/^unplayable\b/i.test(card.text)) label.push(cost.title);
    label.push(card.text);
    if (card.shape && !preview) label.push(shapeLabel(card.shape));
    button.setAttribute('aria-label', label.join('. ').replace(/\.\./g, '.'));
    if (onClick) button.addEventListener('click', onClick);
    return button;
  }

  window.FishingCards = {render, effectText};
})();
