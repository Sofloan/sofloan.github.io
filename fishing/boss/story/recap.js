// Both the fishing scene and the chase use the final still of their slideshow.
(() => {
  'use strict';
  const titles = {death:'Lost at sea', return:'Returned to shore', perfect:'Perfect return'};
  const number = new Intl.NumberFormat('en-US');
  const pad = n => String(n).padStart(2, '0');
  function node(tag, name, text) {
    const el = document.createElement(tag);
    if (name) el.className = name;
    if (text != null) el.textContent = text;
    return el;
  }

  function holdImage(pieces) {
    const grid = node('div', 'recap-hold');
    grid.setAttribute('role', 'img');
    grid.setAttribute('aria-label', pieces.length ? 'Final hold, ' + pieces.map(p => p.name).join(', ') : 'Empty hold');
    for (const piece of pieces) {
      const img = window.FishArt.image(piece.tag);
      if (!img) continue;
      const w = 1 + Math.max(...piece.cells.map(p => p[0]));
      const h = 1 + Math.max(...piece.cells.map(p => p[1]));
      const sideways = piece.turns % 2;
      Object.assign(img.style, {
        left:(piece.x + w / 2) * 25 + '%', top:(piece.y + h / 2) * 25 + '%',
        width:(sideways ? h : w) * 25 + '%', height:(sideways ? w : h) * 25 + '%',
        transform:'translate(-50%, -50%) rotate(' + piece.turns * 90 + 'deg)'
      });
      grid.append(img);
    }
    return grid;
  }

  function breakdown(wrap, button, items, signal) {
    const tip = node('dl', 'recap-points');
    tip.id = 'recap-points';
    tip.hidden = true;
    for (const {label, points} of items) {
      tip.append(node('dt', '', label), node('dd', '', '+' + points));
    }
    wrap.append(tip);
    button.setAttribute('aria-controls', tip.id);
    button.setAttribute('aria-expanded', 'false');
    let pinned = false;
    function reveal(visible, pin = false) {
      pinned = pin;
      tip.hidden = !visible;
      button.setAttribute('aria-expanded', String(visible));
    }
    button.onpointerenter = e => { if (e.pointerType === 'mouse' && !pinned) reveal(true); };
    button.onfocus = () => { if (button.matches(':focus-visible')) reveal(true); };
    button.onclick = () => reveal(!pinned, !pinned);
    wrap.onpointerleave = () => { if (!pinned && !button.matches(':focus-visible')) reveal(false); };
    button.onblur = () => reveal(false);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') reveal(false); }, {signal});
    document.addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) reveal(false); }, {signal});
  }

  function show(story, stats, finish) {
    const handlers = new AbortController();
    const copy = story.querySelector('#story-copy');
    const next = story.querySelector('.primary');
    const root = node('div', 'run-recap');
    const heading = node('div', 'recap-heading');
    const content = node('div', 'recap-total');
    const title = node('h1', 'recap-title', titles[stats.outcome]);
    title.id = 'recap-title';
    title.tabIndex = -1;
    const score = node('button', 'recap-score');
    score.type = 'button';
    const {total, items} = stats.score;
    const amount = node('span', '', number.format(total));
    amount.setAttribute('aria-hidden', 'true');
    score.setAttribute('aria-label', 'Score ' + total + ' out of 1,000. Show points breakdown');
    score.append(amount, node('small', '', '/ 1,000'));
    content.append(title, score);
    breakdown(content, score, items, handlers.signal);
    heading.append(content, holdImage(stats.pieces));
    const details = node('dl', 'recap-stats');
    function row(name, value) {
      const entry = node('div');
      entry.append(node('dt', '', name), node('dd', '', value));
      details.append(entry);
    }
    const lost = stats.outcome === 'death';
    const attempts = stats.caught + stats.failed;
    row('Fish caught', attempts ? stats.caught + ' / ' + attempts : '—');
    row(lost ? 'Best hold' : 'Ship’s hold', (lost ? stats.peak : stats.hold) + ' / 16');
    if (lost) {
      if (stats.inChase) row('Distance sailed', stats.distance + ' / 30');
      row('Cause of death', stats.cause);
    } else {
      row('Fish returned to The Deep', stats.returned);
      row('Hull HP', stats.hull + ' / 10');
    }
    row('Time at sea', pad(Math.floor(stats.seconds / 60)) + ':' + pad(stats.seconds % 60));
    root.append(heading, details);
    story.classList.add('has-recap');
    story.setAttribute('aria-labelledby', title.id);
    copy.hidden = false;
    copy.append(root);
    next.textContent = lost ? 'Try again' : 'Start a new run';
    title.focus({preventScroll:true});

    let frame;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const start = performance.now();
      const count = now => {
        const t = Math.max(0, Math.min(1, (now - start) / 1200));
        amount.textContent = number.format(Math.floor(total * (1 - (1 - t) ** 3)));
        if (t < 1) frame = requestAnimationFrame(count);
      };
      count(start);
      [...details.children].forEach((el, index) => {
        el.animate([{opacity:0,transform:'translateY(5px)'}, {opacity:1,transform:'none'}],
          {duration:350,delay:170 + index * 90,fill:'backwards',easing:'ease-out'});
      });
    }
    next.onclick = () => {
      next.onclick = null;
      cancelAnimationFrame(frame);
      handlers.abort();
      root.remove();
      story.classList.remove('has-recap');
      story.hidden = true;
      finish();
    };
  }
  window.FishingRecap = {show};
})();
