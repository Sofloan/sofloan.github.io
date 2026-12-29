(() => {
  const map = document.querySelector('#methodMap');
  const motion = window.PortfolioMotion;
  if (!map || !motion || typeof approachStages === 'undefined') return;
  const svg = document.querySelector('#mapLines');
  const layer = document.querySelector('#mapNodes');
  const detail = document.querySelector('#methodDetail');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const nodes = [], roots = [], links = [], panels = [];
  const pointer = { x: 0, y: 0, active: false };
  let width = 0, height = 440, compact = false, frame = 0, lastTime = 0, elapsed = 0, activeStage = 0;
  let visible = false, touchTimer = 0;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  function element(tag, className, text) {
    const item = document.createElement(tag);
    item.className = className;
    if (text) item.textContent = text;
    return item;
  }
  function svgElement(tag, attributes) {
    const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attributes).forEach(([key, value]) => item.setAttribute(key, value));
    svg.append(item);
    return item;
  }
  const spine = svgElement('path', { class: 'map-spine' });
  const rail = svgElement('path', { class: 'map-rail' });
  function createNode(stageIndex, kind, label, groupIndex = -1, skillIndex = -1) {
    const stage = approachStages[stageIndex];
    const root = kind === 'stage';
    const item = element(root ? 'button' : 'span', 'map-node map-' + kind);
    item.style.setProperty('--branch', stage.color);
    item.dataset.stage = stage.id;
    if (root) {
      item.type = 'button';
      item.setAttribute('aria-controls', 'detail-' + stage.id);
      item.setAttribute('aria-pressed', 'false');
      item.style.setProperty('--pulse-delay', (stageIndex * .5) + 's');
      const number = element('span', 'map-number', String(stageIndex + 1).padStart(2, '0'));
      number.setAttribute('aria-hidden', 'true');
      item.append(number);
    } else item.style.pointerEvents = 'none';
    const dot = element('span', 'map-dot');
    dot.setAttribute('aria-hidden', 'true');
    item.append(dot, element('span', 'map-label', label));
    layer.append(item);
    const node = { item, stageIndex, kind, groupIndex, skillIndex, x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, w: 0, h: 0, phase: nodes.length * 1.83 };
    nodes.push(node);
    if (root) {
      item.addEventListener('click', () => select(stageIndex, true));
      item.addEventListener('pointerenter', () => highlight(stageIndex));
      item.addEventListener('pointerleave', () => highlight(-1));
      item.addEventListener('focus', () => highlight(stageIndex));
      item.addEventListener('blur', () => highlight(-1));
      item.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const step = compact && ['ArrowUp', 'ArrowDown'].includes(event.key) ? 3 : 1;
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? roots.length - 1 :
          (stageIndex + (['ArrowRight', 'ArrowDown'].includes(event.key) ? step : -step) + roots.length) % roots.length;
        select(next, true);
        roots[next].item.focus({ preventScroll: true });
      });
    }
    return node;
  }
  function connect(source, target) {
    const stageIndex = target.stageIndex;
    links.push({ source, target, stageIndex, phase: links.length * 1.37, element: svgElement('path', { class: 'map-link', stroke: approachStages[stageIndex].color }) });
  }
  approachStages.forEach((stage, index) => {
    const root = createNode(index, 'stage', stage.label);
    roots.push(root);
    stage.groups.forEach((group, groupIndex) => {
      const parent = createNode(index, 'family', group.label, groupIndex);
      connect(root, parent);
      group.skills.forEach((skill, skillIndex) => connect(parent, createNode(index, 'skill', skill, groupIndex, skillIndex)));
    });
    const panel = element('section', 'stage-detail');
    panel.id = 'detail-' + stage.id;
    panel.setAttribute('aria-labelledby', 'title-' + stage.id);
    panel.style.setProperty('--branch', stage.color);
    const heading = element('div', 'method-detail-heading');
    heading.append(element('p', 'method-trait', String(index + 1).padStart(2, '0') + ' / ' + stage.label));
    const title = element('h3', '', stage.title);
    title.id = 'title-' + stage.id;
    heading.append(title);
    panel.append(heading, element('p', 'method-description', stage.description));
    const proof=document.createElement('a');
    proof.className='proof-example';
    proof.href='#'+stage.caseHash;
    proof.textContent=stage.caseName+' ↗';
    panel.querySelector('.method-description').appendChild(proof);
    detail.append(panel);
    panels.push(panel);
  });
  function select(index, userInitiated = false) {
    activeStage = index;
    pointer.active = false;
    roots.forEach((root, i) => {
      root.item.classList.toggle('is-selected', i === index);
      root.item.setAttribute('aria-pressed', String(i === index));
      panels[i].classList.toggle('is-active', i === index);
      panels[i].setAttribute('aria-hidden', String(i !== index));
      panels[i].inert = i !== index;
    });
    detail.style.setProperty('--branch', approachStages[index].color);
    nodes.forEach(node => {
      node.item.hidden = node.kind !== 'stage' && node.stageIndex !== index;
      node.item.classList.toggle('is-current-branch', node.stageIndex === index);
    });
    links.forEach(link => {
      link.element.style.display = link.stageIndex === index ? '' : 'none';
      link.element.classList.toggle('is-current-branch', link.stageIndex === index);
    });
    rail.setAttribute('stroke', approachStages[index].color);
    layout();
  }
  function highlight(index) {
    nodes.forEach(node => node.item.classList.toggle('is-highlighted', node.stageIndex === index));
    links.forEach(link => link.element.classList.toggle('is-highlighted', link.stageIndex === index));
  }
  function layout() {
    width = map.clientWidth;
    if (!width) return;
    compact = width < 620;
    map.classList.toggle('is-compact', compact);
    map.parentElement.classList.toggle('is-compact', compact);
    // Reserve the largest branch, so neither the map nor the detail jumps on selection.
    const maxGroups = Math.max(...approachStages.map(stage => stage.groups.length));
    const maxSkills = Math.max(...approachStages.flatMap(stage => stage.groups.map(group => group.skills.length)));
    const groupHeight = maxSkills * 44 + 28;
    height = compact ? 156 + maxGroups * groupHeight + 16 : Math.max(440, 260 + maxSkills * 60);
    map.style.height = height + 'px';
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    const columns = compact ? 3 : roots.length;
    const cell = width / columns;
    roots.forEach((root, i) => {
      root.item.style.width = Math.min(132, cell - 12) + 'px';
      root.tx = cell * (i % columns + .5);
      root.ty = 38 + (compact ? Math.floor(i / columns) * 64 : 0);
    });
    nodes.forEach(node => {
      if (node.item.hidden) return;
      const count = approachStages[node.stageIndex].groups.length;
      if (node.kind !== 'stage') {
        const skills = approachStages[node.stageIndex].groups[node.groupIndex].skills.length;
        if (compact) {
          const groupY = 156 + groupHeight * (node.groupIndex + .5);
          node.item.style.width = Math.min(node.kind === 'family' ? 150 : 170, width * (node.kind === 'family' ? .34 : .40)) + 'px';
          node.tx = width * (node.kind === 'family' ? .30 : .76);
          node.ty = groupY + (node.kind === 'family' ? 0 : (node.skillIndex - (skills - 1) / 2) * 44);
        } else {
          const lane = (width - 48) / count;
          const groupX = 24 + lane * (node.groupIndex + .5);
          const groupY = 156 + (node.groupIndex % 2) * 12;
          node.item.style.width = Math.min(node.kind === 'family' ? 220 : 152, lane * (node.kind === 'family' ? .8 : .45)) + 'px';
          node.tx = groupX;
          node.ty = groupY;
          if (node.kind === 'skill') {
            if (skills === 3) {
              node.tx += [-.27, 0, .27][node.skillIndex] * lane;
              node.ty += [132, 211, 148][node.skillIndex];
            } else {
              node.tx += (node.skillIndex % 2 ? .24 : -.24) * lane;
              node.ty += 120 + Math.floor(node.skillIndex / 2) * 62;
            }
          }
        }
      }
      node.w = node.item.offsetWidth;
      node.h = node.item.offsetHeight;
      const label = node.item.querySelector('.map-label');
      node.labelW = label.offsetWidth;
      node.labelH = label.offsetHeight;
      node.tx = clamp(node.tx, node.w / 2 + 6, width - node.w / 2 - 6);
      node.ty = clamp(node.ty, node.h / 2 + 10, height - node.h / 2 - 10);
      node.x = node.tx; node.y = node.ty; node.vx = node.vy = 0;
    });
    spine.setAttribute('d', 'M 12 38 H ' + (width - 12) + (compact ? ' M 12 102 H ' + (width - 12) : ' m -6 -4 l 6 4 l -6 4'));
    render();
    updateAnimation();
  }
  function render() {
    nodes.forEach(node => {
      if (node.item.hidden) return;
      node.item.style.transform = 'translate3d(' + (node.x - node.w / 2).toFixed(2) + 'px,' + (node.y - node.h / 2).toFixed(2) + 'px,0)';
    });
    links.forEach(link => {
      if (link.stageIndex !== activeStage) return;
      const trunk = compact && link.source.kind === 'stage';
      const source = link.source, target = link.target;
      let connection;
      if (trunk) {
        connection = { sx: 2, sy: target.y - 48, tx: target.x - target.labelW / 2 - 4, ty: target.y, startAxis: 'y', endAxis: 'x' };
      } else if (compact) {
        connection = { sx: source.x + source.labelW / 2 + 4, sy: source.y, tx: target.x - target.labelW / 2 - 4, ty: target.y, startAxis: 'x', endAxis: 'x' };
      } else {
        connection = { sx: source.x, sy: source.y + source.h / 2 + (source.kind === 'stage' ? 0 : 3), tx: target.x, ty: target.y - target.labelH / 2 - 4 };
      }
      link.element.setAttribute('d', motion.connector({ ...connection, time: elapsed, phase: link.phase, amplitude: reducedMotion.matches ? 0 : compact ? 1.2 : 2.2 }));
    });
    if (compact) {
      const root = roots[activeStage];
      const last = nodes.filter(node => node.stageIndex === activeStage && node.kind === 'family').at(-1);
      // Keep the selected branch's trunk away from the labels on narrow screens.
      const railY = activeStage < 3 ? 70 : 144;
      rail.setAttribute('d', 'M ' + root.x + ' ' + (root.y + root.h / 2) + ' V ' + (railY - 6) + ' Q ' + root.x + ' ' + railY + ' ' + (root.x - 6) + ' ' + railY + ' H 8 Q 2 ' + railY + ' 2 ' + (railY + 6) + ' V ' + last.y);
    } else rail.setAttribute('d', '');
  }
  function tick(time) {
    const dt = Math.min((time - lastTime) / 16.667 || 1, 2);
    lastTime = time; elapsed += dt * .016667;
    nodes.forEach(node => {
      if (node.kind === 'stage' || node.item.hidden) return;
      motion.step(node, elapsed, dt, pointer, compact ? 7 : 12);
      node.x = clamp(node.x, node.w / 2 + 5, width - node.w / 2 - 5);
      node.y = clamp(node.y, node.h / 2 + 5, height - node.h / 2 - 5);
    });
    render(); frame = requestAnimationFrame(tick);
  }
  function updateAnimation() {
    const run = visible && !document.hidden && !reducedMotion.matches && !document.body.classList.contains('panel-open');
    map.classList.toggle('motion-running', run);
    if (run && !frame) { lastTime = performance.now(); frame = requestAnimationFrame(tick); }
    else if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
    if (reducedMotion.matches) {
      nodes.forEach(node => { node.x = node.tx; node.y = node.ty; node.vx = node.vy = 0; });
      render();
    }
  }
  function trackPointer(event) {
    const rect = map.getBoundingClientRect();
    pointer.x = event.clientX - rect.left; pointer.y = event.clientY - rect.top; pointer.active = true;
    if (event.pointerType !== 'mouse') {
      clearTimeout(touchTimer);
      touchTimer = setTimeout(() => { pointer.active = false; }, 900);
    }
  }
  map.addEventListener('pointermove', trackPointer, { passive: true });
  map.addEventListener('pointerdown', trackPointer, { passive: true });
  map.addEventListener('pointerleave', () => { pointer.active = false; });
  map.addEventListener('pointercancel', () => { pointer.active = false; });
  reducedMotion.addEventListener('change', updateAnimation);
  document.addEventListener('visibilitychange', updateAnimation);
  new MutationObserver(updateAnimation).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    updateAnimation();
  }).observe(map);
  // Start the invitation when the actual buttons are in view, not the tall skill map.
  const visibleStages = new Set();
  const stageVisibility = new IntersectionObserver(changes => {
    changes.forEach(change => {
      if (change.isIntersecting && change.intersectionRatio >= .6) visibleStages.add(change.target);
      else visibleStages.delete(change.target);
    });
    map.classList.toggle('is-inviting', visibleStages.size > 0);
  }, {threshold:.6});
  roots.forEach(root => stageVisibility.observe(root.item));
  new ResizeObserver(() => { if (map.clientWidth !== width) layout(); }).observe(map);
  document.fonts.ready.then(layout);
  select(0);
})();
