(() => {
  const motion = window.PortfolioMotion;
  if (!motion) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const headingSelector = '#hero-title > span, #hero-title > em, h2, .method-detail h3, .card-copy strong';
  const selector = headingSelector + ', .project-card, .case-media';
  const headings = new Map();
  const pointer = { x: 0, y: 0, active: false, touch: false };
  let frame = 0, lastTime = 0, elapsed = 0, touchTimer = 0;

  function eligible(node) {
    if (!node.visible || !node.element.isConnected || node.element.closest('[aria-hidden="true"], [hidden], [inert]')) return false;
    return !document.body.classList.contains('panel-open') || !!node.element.closest('.project-panel');
  }
  function render(node) {
    node.element.style.transform = 'translate3d(' + node.x.toFixed(2) + 'px,' + node.y.toFixed(2) + 'px,0)';
  }
  function updateAnimation() {
    if (reducedMotion.matches) {
      headings.forEach(node => { node.x = node.y = node.vx = node.vy = 0; render(node); });
    }
    const run = !document.hidden && !reducedMotion.matches && [...headings.values()].some(eligible);
    if (run && !frame) { lastTime = performance.now(); frame = requestAnimationFrame(tick); }
    else if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const node = headings.get(entry.target);
      if (node) node.visible = entry.isIntersecting;
    });
    updateAnimation();
  });
  function register() {
    headings.forEach((node, element) => {
      if (!element.isConnected) { observer.unobserve(element); headings.delete(element); }
    });
    document.querySelectorAll(selector).forEach(element => {
      if (headings.has(element)) return;
      const tile = element.matches('.project-card, .case-media');
      element.classList.add(tile ? 'floating-tile' : 'floating-heading');
      headings.set(element, { element, tile, visible: false, x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, w: 0, h: 0, phase: headings.size * 1.83 });
      observer.observe(element);
    });
    updateAnimation();
  }
  function tick(time) {
    const dt = Math.min((time - lastTime) / 16.667 || 1, 2);
    lastTime = time; elapsed += dt * .016667;
    // Read all bounds before writing any transforms.
    const active = [...headings.values()].filter(eligible).map(node => ({ node, rect: node.element.getBoundingClientRect() }));
    active.forEach(({ node, rect }) => {
      node.w = rect.width; node.h = rect.height;
      const localPointer = {
        x: pointer.x - (rect.left + rect.width / 2 - node.x),
        y: pointer.y - (rect.top + rect.height / 2 - node.y),
        active: pointer.active
      };
      // Headings retain their drift; headings and tiles react at half strength.
      motion.step(node, elapsed, dt, localPointer, pointer.touch ? 3.5 : 6, node.tile ? .5 : 1);
    });
    active.forEach(({ node }) => render(node));
    frame = requestAnimationFrame(tick);
  }
  function trackPointer(event) {
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
    pointer.touch = event.pointerType !== 'mouse';
    if (pointer.touch) {
      clearTimeout(touchTimer);
      touchTimer = setTimeout(() => { pointer.active = false; }, 900);
    }
  }
  document.addEventListener('pointermove', trackPointer, { passive: true });
  document.addEventListener('pointerdown', trackPointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; });
  document.addEventListener('pointercancel', () => { pointer.active = false; });
  window.addEventListener('blur', () => { pointer.active = false; });
  document.addEventListener('visibilitychange', updateAnimation);
  reducedMotion.addEventListener('change', updateAnimation);
  new MutationObserver(register).observe(document.body, { childList: true, subtree: true });
  new MutationObserver(updateAnimation).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(updateAnimation).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['aria-hidden', 'hidden', 'inert'] });
  register();
})();
