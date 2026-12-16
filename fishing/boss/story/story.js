// The fishing game and the standalone chase load this same slideshow.
(() => {
  'use strict';
  const base = document.currentScript.src;
  const descriptions = {
    quai: 'A hooded figure waits beside the moored trawler under a red lantern.',
    marche: 'A clammy hand reaches out. Two brass fish clasp the stranger’s sleeve.',
    depart: 'The trawler heads out to sea through the lighthouse beam.',
    naufrage: 'A wave swallows the trawler. Only its bow and two red windows remain above water.',
    ressac: 'A sailor in a torn coat lies in the shallows.',
    manche: 'Three red stitches cross a tear in the sailor’s sleeve.'
  };

  function show({story, key, frames, lastLabel, finish}) {
    const art = story.querySelector('.story-art');
    const copy = story.querySelector('#story-copy');
    const next = story.querySelector('.primary');
    const skip = story.querySelector('#story-skip');
    // Load only this sequence. The two beach shots share one painting.
    const images = new Map();
    for (const {shot} of frames) {
      const file = shot === 'manche' ? 'ressac' : shot;
      if (images.has(file)) continue;
      const image = new Image();
      image.draggable = false;
      image.onerror = () => { image.hidden = true; };
      image.src = new URL(file + '.webp', base);
      images.set(file, image);
    }

    let index = 0;
    function display() {
      const {shot, speaker, text} = frames[index];
      const detail = shot === 'manche';
      const image = images.get(detail ? 'ressac' : shot);
      if (image) image.alt = descriptions[shot];
      art.classList.toggle('detail', detail);
      art.replaceChildren(...(image ? [image] : []));
      copy.hidden = !text;
      copy.querySelector('#story-speaker').textContent = speaker;
      copy.querySelector('#story-line').textContent = text;
      story.setAttribute('aria-labelledby', text ? 'story-line' : next.id);
      const last = index === frames.length - 1;
      next.textContent = last ? lastLabel : 'Continue';
      if (skip) skip.hidden = key !== 'intro' || last;
      if (index && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (const el of [art, copy]) {
          if (!el.hidden) el.animate([{opacity:0}, {opacity:1}], {duration:320, easing:'ease-out'});
        }
      }
    }
    story.hidden = false;
    next.onclick = () => ++index < frames.length ? display() : finish();
    if (skip) skip.onclick = finish;
    display();
    next.focus({preventScroll:true});
  }
  window.FishingStory = {show};
})();
