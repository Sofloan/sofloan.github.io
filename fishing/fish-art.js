(() => {
  'use strict';

  const species = new Set(['sprat', 'herring', 'seaBass', 'turbot', 'morayEel', 'rockfish', 'tarpon', 'schoolOfSprats']);

  function image(id) {
    if (!species.has(id)) return null;
    const img = document.createElement('img');
    img.src = 'assets/fish/' + id + '.webp';
    img.alt = '';
    img.draggable = false;
    return img;
  }

  window.FishArt = { image, has: id => species.has(id) };
})();
