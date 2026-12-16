// The dock, the fishing board and the chase use the same waterline and silhouette.
window.FishingVessel = (() => {
  'use strict';
  const widthFor = width => Math.max(62, Math.min(96, width * .12));
  const sprite = new Image();
  const silhouette = document.createElement('canvas');
  silhouette.width = 0;
  sprite.onload = () => {
    silhouette.width = sprite.naturalWidth;
    silhouette.height = sprite.naturalHeight;
    const mask = silhouette.getContext('2d');
    mask.drawImage(sprite, 0, 0);
    mask.globalCompositeOperation = 'source-in';
    mask.fillStyle = '#252a3d';
    mask.fillRect(0, 0, silhouette.width, silhouette.height);
  };
  sprite.src = new URL('assets/ship.png', document.currentScript.src).href;

  function create({direction = 1, turn, onReady} = {}) {
    direction = direction < 0 ? -1 : 1;
    let position = Number.isFinite(turn) ? Math.min(1, Math.max(-1, turn)) : direction;
    if (!silhouette.width && onReady) sprite.addEventListener('load', onReady, {once:true});

    function face(dx, instant = false) {
      if (dx) direction = Math.sign(dx);
      if (instant) position = direction;
    }

    function advance(dt) {
      const step = 2 * dt / .5;
      position += Math.max(-step, Math.min(step, direction - position));
    }

    // Sample the water over the length of the hull so short waves don't jerk the mast.
    function pose(x, width, surface) {
      const span = widthFor(width) * .337;
      const left = surface(x - span), right = surface(x + span);
      const slope = .19 * Math.tanh((right - left) / (.4 * span));
      const y = (left + 2 * surface(x) + right) * .25;
      const scale = widthFor(width) / 774;
      const lineX = x - 306 * scale * Math.sin(position * Math.PI / 2) * Math.cos(slope);
      return {y, slope, scale, lineX};
    }

    function draw(ctx, x, y, slope, scale) {
      if (!silhouette.width || !ctx) return;
      const heading = Math.sin(position * Math.PI / 2);
      // Keep a narrow bow visible as the two profiles cross, even at low frame rates.
      const beam = Math.sqrt(.09 + .91 * heading * heading);
      const blend = Math.min(1, Math.max(-1, heading * 4));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(slope);
      ctx.scale(scale * beam, scale);
      const opacity = ctx.globalAlpha;
      if (blend > -1) {
        ctx.globalAlpha = opacity * Math.min(1, 1 + blend);
        ctx.drawImage(silhouette, -548, -686);
      }
      if (blend < 1) {
        ctx.scale(-1, 1);
        ctx.globalAlpha = opacity * Math.min(1, 1 - blend);
        ctx.drawImage(silhouette, -548, -686);
      }
      ctx.restore();
    }

    return {face, advance, pose, draw, get direction() {return direction}, get turn() {return position}};
  }
  return {create, widthFor};
})();
