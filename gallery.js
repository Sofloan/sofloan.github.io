// Justified rows preserve the full artwork and its native aspect ratio.
window.PortfolioGallery = (() => {
  function rows(ratios, width, target, gap) {
    const n = ratios.length, cost = Array(n + 1).fill(Infinity), breaks = Array(n);
    cost[n] = 0;
    for (let i = n - 1; i >= 0; i--) {
      let sum = 0;
      for (let j = i; j < Math.min(n, i + 4); j++) {
        sum += ratios[j];
        const h = (width - (j - i) * gap) / sum;
        const last = j === n - 1;
        const height = last ? Math.min(h, target * 1.2) : h;
        const empty = last ? Math.max(0, width - sum * height - (j - i) * gap) / width : 0;
        const score = ((height - target) / target) ** 2 + empty ** 2 * .4 + cost[j + 1];
        if (score < cost[i]) { cost[i] = score; breaks[i] = { end: j + 1, height }; }
      }
    }
    const result = [];
    for (let i = 0; i < n;) {
      const row = breaks[i];
      result.push({ start: i, end: row.end, height: row.height }); i = row.end;
    }
    return result;
  }
  function mount(gallery) {
    if (!gallery) return () => {};
    const figures = [...gallery.querySelectorAll('.case-media')];
    let frame = 0;
    function layout() {
      frame = 0;
      const width = gallery.clientWidth, gap = parseFloat(getComputedStyle(gallery).gap) || 16;
      if (!width) return;
      const ratios = figures.map(figure => {
        const img = figure.querySelector('img'), video = figure.querySelector('video');
        return img?.naturalWidth ? img.naturalWidth / img.naturalHeight : video?.videoWidth ? video.videoWidth / video.videoHeight : Number(figure.dataset.ratio) || 16 / 9;
      });
      const target = width < 600 ? 210 : width < 1000 ? 260 : 300;
      const plan = width < 480 ? ratios.map((ratio, i) => ({start: i, end: i + 1, height: Math.min(width / ratio, 520)})) : rows(ratios, width, target, gap);
      plan.forEach(row => {
        for (let i = row.start; i < row.end; i++) {
          figures[i].style.width = Math.max(1, Math.min(width, ratios[i] * row.height) - .1).toFixed(2) + 'px';
        }
      });
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(layout); };
    const observer = new ResizeObserver(schedule); observer.observe(gallery);
    gallery.addEventListener('load', schedule, true);
    gallery.addEventListener('loadedmetadata', schedule, true);
    layout();
    return () => {
      observer.disconnect(); cancelAnimationFrame(frame);
      gallery.removeEventListener('load', schedule, true);
      gallery.removeEventListener('loadedmetadata', schedule, true);
    };
  }
  return Object.freeze({ rows, mount });
})();
