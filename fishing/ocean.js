(() => {
  'use strict';

  const paper = '#f3f1ed';
  const water = '#252a3d';
  const abyss = '#181c2b';
  const cream = '#f2eee8';
  const salmon = '#ffae9f';
  const tau = 2 * Math.PI;
  const floorWaveScale = .75;
  const calmDuration = 2;
  const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
  const teeth = [.036, .05, .077, .326, .349, .365, .637, .663, .681, .918, .93];

  function ease(value) {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function create(canvas, {onFrame, endTurnButton, entryBoatX, entryHeading, entryTurn} = {}) {
    const ctx = canvas.getContext('2d');
    const depths = window.frameElement?.connectDepths?.(canvas);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ship = window.FishingVessel.create({direction:entryHeading, turn:entryTurn, onReady:()=>paint()});
    const foam = window.ShipWater.create(surface);
    if (motion.matches) ship.face(0,true);
    let width = 0, height = 0, ratio = 1, sailingWidth = 0;
    let fishIconSize = 24;
    let waterLevel = .30, fishLevel = .45, deepLevel = .80;
    let time = 0, lastTime = null, frame = 0, visible = true, disposed = false;
    let boat = .46, velocity = 0, voyage = null;
    let departure=null, quiet=0, paused=false;
    let reelFrom = 0, reelTarget = 0, reelChangedAt = 0;
    let lineHp = 10, preview = 0, previewTarget = 0;
    let reactions = Object.create(null);
    let phase = 'route', anger = 0, patience = 4, phaseStart = 0;
    let startingPatience = 4, maxAnger = 3;
    let spotRandom = [], spotCenter = .5, fractions = [];
    let opening = null, biteAt = -Infinity, tugAt = -Infinity;
    let deepY = 0, amplitude = 0, threat = 0;
    let floorY = 0;
    const eyes = [];
    let nextEye = 0, lastGaze = 0, pointer = null;
    let buttonArea = null, measureButton = true;

    // Keep fishing spots between the two HUD panels as the sea widens.
    function sailingX(fraction) {
      return width / 2 + (fraction - .5) * sailingWidth;
    }

    function surfaceOffsetAt(x) {
      const angle = x * 3 * tau / width;
      const distance = (x - sailingX(boat)) / clamp(width * .13, 65, 190);
      const local = Math.exp(-.5 * distance * distance);
      const swell = (Math.sin(angle - time * 1.35) + .25 * Math.sin(angle * 1.73 - time * 1.03)
        + .12 * Math.sin(angle * 3.1 + time * .62)) / 1.37;
      const heightAtBoat = clamp(width * .018, 6, 12) * (.86 + .14 * Math.sin(time * .48));
      return (1-quiet) * heightAtBoat * (.22 + .78 * local) * swell;
    }

    function surface(x) {
      return height * waterLevel + surfaceOffsetAt(x);
    }

    // Both the painted edge and the card rail sample this curve, in stage pixels.
    function waveAt(x) {
      if (depths) return depths.waveAt(x);
      const u = x / (width || 1);
      return amplitude * (.65 * Math.sin(u * 11.7 - time * .43)
        + .29 * Math.sin(u * 24.4 + time * .29) + .15 * Math.sin(u * 43.2 - time * .31));
    }

    function floorWaveAt(x) {
      return floorWaveScale * waveAt(x + width * .055);
    }

    function disc(x, y, radius, colour) {
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.arc(x, y, radius, 0, tau); ctx.fill();
    }

    function fillBelow(atY, colour, samples) {
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.moveTo(0, atY(0));
      for (let i = 1; i <= samples; i++) {
        const x = width * i / samples;
        ctx.lineTo(x, atY(x));
      }
      ctx.lineTo(width, height); ctx.lineTo(0, height); ctx.closePath(); ctx.fill();
    }

    function eyePosition(eye) {
      const radius = (4 + 8.5 * eye.size) * (width < 620 ? .84 : 1);
      const inset = radius + 4;
      const x = inset + eye.x * (width - 2 * inset);
      const stillY = deepY + inset + eye.depth * (floorY - deepY - 2 * inset);
      const waveTravel = 1 - eye.depth;
      const y = stillY + waveAt(x) * waveTravel + floorWaveAt(x) * eye.depth;
      // Allow for both moving edges when checking clearance around End turn.
      const maxSwell = Math.min(7,height * .008) * 1.2 * 1.09 * (waveTravel + floorWaveScale * eye.depth);
      const clear = !buttonArea || Math.hypot(
        x - clamp(x, buttonArea.left, buttonArea.right),
        Math.max(0,buttonArea.top - stillY - maxSwell,stillY - maxSwell - buttonArea.bottom)
      ) >= radius + 8;
      return {x, y, radius, clear};
    }

    function eyeAt(clientX, clientY, touch) {
      if (depths) return depths.eyeAt(clientX,clientY,touch);
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return null;
      const px = (clientX - box.left) * width / box.width;
      const py = (clientY - box.top) * height / box.height;
      if (py < deepY + waveAt(px) || py > floorY + floorWaveAt(px)) return null;
      // Include a little space around a blinking eye, especially on a touch screen.
      return eyes.find(eye => {
        const {x, y, radius} = eyePosition(eye);
        return Math.hypot(x - px, y - py) <= (touch ? 22 : radius + 5);
      }) ?? null;
    }

    function spawnEye(watching = false) {
      // Ambient animation has its own randomness; its framerate cannot affect a draw or fishing reward.
      const rolls = crypto.getRandomValues(new Uint32Array(7));
      const unit = index => rolls[index] / 4294967296;
      const eye = {
        x:unit(0), depth:unit(1), size:unit(2), born:time, life:watching ? 1.35 : 3.4 + 4.2 * unit(3),
        blinkEvery:2.5 + 2.3 * unit(4), blinkOffset:2 * unit(5),
        gazeX:0, gazeY:-3, watching,
      };
      for (let attempt = 0; attempt < 6; attempt++) {
        if (eyePosition(eye).clear) {
          eyes.push(eye);
          break;
        }
        crypto.getRandomValues(rolls.subarray(0,2));
        eye.x = unit(0); eye.depth = unit(1);
      }
      if (!watching) nextEye = time + (1.25 + 2.6 * unit(6)) / (1 + threat);
    }

    function drawEyes(boatX, boatY) {
      const still = motion.matches;
      const layoutChanged = measureButton;
      if (layoutChanged) {
        buttonArea = null;
        if (endTurnButton && !endTurnButton.hidden) {
          const button = endTurnButton.getBoundingClientRect(), sea = canvas.getBoundingClientRect();
          buttonArea = {left:button.left-sea.left, right:button.right-sea.left,
            top:button.top-sea.top, bottom:button.bottom-sea.top};
        }
        measureButton = false;
      }
      for (let i = eyes.length-1; i >= 0; i--) {
        if (time - eyes[i].born >= eyes[i].life || (layoutChanged && !eyePosition(eyes[i]).clear)) eyes.splice(i, 1);
      }
      const limit = (width < 620 ? 2 : 4) + (threat > .55 ? 1 : 0);
      if (!departure && ((!eyes.length && still) || (time >= nextEye && eyes.length < limit))) spawnEye();
      const bounds = pointer && canvas.getBoundingClientRect();
      const aimX = pointer ? (pointer.x - bounds.left) * width / bounds.width : boatX;
      const aimY = pointer ? (pointer.y - bounds.top) * height / bounds.height : boatY;
      const follow = still ? 1 : 1 - Math.exp(-14 * (time - lastGaze));
      lastGaze = time;
      for (const eye of eyes) {
        const {x, y, radius} = eyePosition(eye);
        const age = time - eye.born, remaining = Math.min(eye.life - age,departure ? .99 + .34*eye.depth - (time-departure.start) : Infinity);
        if(remaining<=0)continue;
        const blinkAge = (age + eye.blinkOffset) % eye.blinkEvery;
        const blink = blinkAge < .04 ? 1 - ease(blinkAge / .04) : ease((blinkAge - .04) / .10);
        const opening = still ? 1 : ease((age - .08) / .27) * ease((remaining - .15) / .19) * blink;
        const length = still ? 1 : ease(remaining / .15);
        const dx = (eye.watching ? boatX : aimX) - x, dy = (eye.watching ? boatY : aimY) - y;
        const distance = Math.hypot(dx, dy);
        const reach = Math.min(radius * .72 - .8, distance * .18) / (distance || 1);
        eye.gazeX += (dx * reach - eye.gazeX) * follow;
        eye.gazeY += (dy * reach - eye.gazeY) * follow;
        ctx.save();
        ctx.translate(x, y); ctx.scale(length, Math.max(.045, opening));
        disc(0, 0, radius, cream);
        if (opening > .13) disc(eye.gazeX, eye.gazeY, radius * .28, abyss);
        ctx.restore();
      }
    }

    function trackPointer(event) {
      pointer = event.pointerType === 'touch' ? null : {x:event.clientX, y:event.clientY};
      if (motion.matches && visible && !document.hidden) paint();
    }

    function releasePointer() {
      pointer = null;
      if (motion.matches && visible && !document.hidden) paint();
    }

    function drawDeep() {
      deepY = height * deepLevel;
      const close = phase === 'player' || phase === 'deep' ? ease(1 - patience / Math.max(1, startingPatience)) : 0;
      threat = .58 * clamp(anger / Math.max(1, maxAnger), 0, 1) + .42 * close;
      amplitude = Math.min(7, height * .008) * (.8 + .4 * threat) * (1-quiet);
      fillBelow(x => deepY + waveAt(x), abyss, 160);
      fillBelow(x => floorY + floorWaveAt(x), water, 160);
      ctx.fillStyle = abyss;
      teeth.forEach((fraction, i) => {
        const x = width * fraction, y = deepY + waveAt(x);
        const slope = (waveAt(x + 1) - waveAt(x - 1)) * .5;
        const growth = ease((.37 + .5 * Math.sin(time * .61 + i * 2.7 + .6 * Math.sin(i + time * .24))) / .8);
        const scale = width < 700 ? .76 : 1;
        const length = scale * (7 + (i * 7 + 3) % 13 + 7 * threat) * Math.max(i % 4 === 0 ? .34 : 0, growth)
          * (phase === 'deep' ? 1.19 : 1) * (1-quiet);
        if (length < .7) return;
        const half = scale * (.95 + i % 3 * .33) * Math.min(1, Math.sqrt(length / 5));
        const lean = (i % 2 ? -.17 : .12) * length;
        ctx.save(); ctx.translate(x, y + .7); ctx.rotate(Math.atan(slope));
        ctx.beginPath(); ctx.moveTo(-half, 0);
        ctx.quadraticCurveTo(-half * .43, -length * .32, lean, -length);
        ctx.quadraticCurveTo(half * .66, -length * .27, half, 0);
        ctx.closePath(); ctx.fill(); ctx.restore();
      });
    }

    function drawBoat(x, {y, slope, scale}) {
      const sink = phase === 'lost' ? ease(motion.matches ? 1 : (time - phaseStart) / .9) : 0;
      if (sink >= 1) return;
      ship.draw(ctx, x, y + sink * 610 * scale, slope + sink * ship.direction * .25, scale);
    }

    function reelProgress() {
      if (motion.matches) return reelTarget;
      return reelFrom + (reelTarget - reelFrom) * ease((time - reelChangedAt) / .32);
    }

    function reelTo(progress) {
      if (progress === reelTarget) return;
      reelFrom = motion.matches ? progress : reelProgress();
      reelTarget = progress;
      reelChangedAt = time;
    }

    function clearReactions() {
      preview = previewTarget = 0;
      reactions = Object.create(null);
      for (let i = eyes.length-1; i >= 0; i--) if (eyes[i].watching) eyes.splice(i, 1);
    }

    function ageOf(action) {
      return time - (reactions[action] ?? -Infinity);
    }

    function react(action) {
      if (motion.matches || (phase !== 'player' && phase !== 'deep')) return;
      if (action === 'pull') { tugAt = time; return; }
      if (action === 'watch') {
        if (ageOf('watch') < 1.35) return;
        spawnEye(true); spawnEye(true);
      }
      if (action === 'caught') reelTo(1);
      if (action === 'snap' || action === 'release' || action === 'caught') previewTarget = 0;
      reactions[action] = time;
    }

    // One pull and a softer rebound, both at rest by the time the gauges settle.
    function pull(age) {
      if (age <= 0 || age >= .34) return 0;
      return Math.sin(age / .34 * tau) * (1 - ease((age - .06) / .28));
    }

    function drawLine(lineX, lineY, mouthX, mouthY, tension) {
      // The line either recoils from the break, or reels back without the fish.
      const snap = ageOf('snap');
      let drop = ease((time - biteAt) / .48);
      if (Number.isFinite(snap)) drop *= .56 * (1 - ease(snap / .22));
      else if (reactions.release != null) drop *= 1 - ease(ageOf('release') / .31);
      if (!drop) return;
      mouthX = lineX + (mouthX - lineX) * drop;
      mouthY = lineY + (mouthY - lineY) * drop;
      const depth = mouthY - lineY;
      const curve = Math.min(1, depth / 45);
      const taut = (mouthX - lineX) * tension / 3;
      const hurt = Math.min(ageOf('damage'), ageOf('warning'), snap);
      const warning = ageOf('warning') < .38;
      const repair = 1 - ease(ageOf('repair') / .36);
      const shake = pull(hurt) * (warning ? 7 : 4) * curve;
      ctx.lineWidth = (lineHp <= 2 ? 1 : 1.3) + .55 * tension + repair + (warning ? .65 : 0);
      ctx.strokeStyle = repair > .02 ? paper : hurt < .26 || warning || lineHp <= 2 ? salmon : '#f3f1edc7';
      ctx.beginPath(); ctx.moveTo(lineX, lineY);
      ctx.bezierCurveTo(lineX + taut + shake, lineY + depth * .38,
        mouthX - taut - shake + (8 + Math.sin(time) * 1.5) * curve * (1 - tension),
        mouthY - 19 * curve, mouthX, mouthY);
      ctx.stroke();
    }

    // A small fan of drops above the wave. The
    // trajectories use the spot index, never the fishing random stream.
    function burst(spot, index, age) {
      if (age < 0 || age >= .7) return;
      const t = age / .7;
      for (let j = 0; j < 5; j++) {
        const u = clamp((t - j * .045) / .78, 0, 1);
        const rise = 4 * u * (1 - u);
        const height = 16 + 13 * Math.sin(index * 4 + j * 2.4) ** 2;
        ctx.globalAlpha = .88 * rise;
        disc(spot.x + (j - 2) * (2 + 8 * u), spot.y - height * rise, 1.4 + (j % 2) * .65, water);
      }
    }

    function drawBubbles(spot, index) {
      let opacity = 1, scale = 1, focus = 0;
      if (opening) {
        const age = time - opening.start - opening.stagger * index;
        const picked = opening.picked === index;
        const sailed = time - opening.sailedAt;
        if (age < 0 && !picked) return;
        if (opening.picked < 0) {
          focus = opening.emphasis[index];
          opacity = ease(age / .24);
          burst(spot, index, age);
          burst(spot, index, time - opening.prompt - .14 * index);
        } else if (picked) {
          scale = 1 - .5 * Math.sin(Math.PI * clamp(sailed / .28, 0, 1));
          if (phase !== 'sailing') opacity = 1 - ease((time - phaseStart) / .16);
        } else {
          opacity = ease(age / .24) * (1 - ease(sailed / .22));
          if (!opacity) return;
        }
      }
      for (let j = 0; j < 3; j++) {
        const progress = (time * .64 + index * .31 + j / 3) % 1;
        ctx.globalAlpha = Math.sin(Math.PI * progress) * .9 * opacity;
        const wobble = Math.sin(progress * 4 + index + j * 2);
        disc(spot.x + wobble * (2 + 5 * progress), spot.y - progress * (28 + focus * 7) - 1,
          (1.1 + (1 - progress) * 1.55) * (scale + focus * .25), water);
      }
      const colour = focus > .25 || voyage?.index === index ? salmon : paper;
      ctx.globalAlpha = opacity; disc(spot.x, spot.y + 13, (2.8 + .7 * focus) * scale, colour);
      ctx.globalAlpha = 1;
    }

    function paint(dt=0) {
      if (disposed || paused || !width || !height) return;
      // Only the water settles here. Keep the last fishing position and heading
      // all the way through the handoff and the two knocks.
      if (departure) quiet=motion.matches ? 1 : ease((time-departure.start)/calmDuration);
      const boatX = sailingX(boat), pose = ship.pose(boatX, width, surface);
      const bite = pull(time - biteAt - .48), tug = pull(time - tugAt);
      const recoil = bite - .72 * tug;
      pose.y += 25 * pose.scale * recoil;
      pose.slope -= .085 * ship.turn * recoil;
      const {y:boatY, lineX} = pose, lineY = surface(lineX) + 1;
      const mastY = boatY - 492 * pose.scale;
      // The anonymous fish sprite faces up and right; attach the line at its mouth.
      const mouthOffsetX = fishIconSize * .39, mouthOffsetY = -fishIconSize * .32;
      const landedX = lineX - mouthOffsetX, landedY = lineY + 4 - mouthOffsetY;
      const restingX = clamp(boatX - sailingWidth * (width < 620 ? .03 : .04) + Math.sin(time * .77) * 3, 25, width - 25);
      const restingY = height * fishLevel + Math.sin(time * 1.2) * 2;
      // Preview stays visual. Blend it out over the real pull, never through a
      // second pass at rest when the player commits the decisive card.
      const remaining = 1 - reelProgress();
      const slack = remaining - preview * Math.min(.55 * remaining, 15 / Math.max(1, restingY - landedY));
      const escapeAge = Math.min(ageOf('snap'), ageOf('release'));
      const fleeing = Number.isFinite(escapeAge) ? ease(escapeAge / .4) : 0;
      const drift = ageOf('current');
      const current = drift < .43 ? Math.sin(Math.PI * drift / .43) : 0;
      const fishX = landedX + (restingX - landedX) * slack + 12 * current
        + (boatX > width / 2 ? -1 : 1) * 36 * fleeing;
      const fishY = landedY + (restingY - landedY) * slack + 4 * current + 28 * fleeing;
      const spots = fractions.map(fraction => {
        const x = sailingX(fraction);
        return {x, y:surface(x), fraction};
      });
      if (ctx) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.globalAlpha = 1; ctx.fillStyle = paper; ctx.fillRect(0, 0, width, height);
        drawBoat(boatX, pose);
        fillBelow(surface, water, 160);
        if (!motion.matches && !departure && phase!=='lost') {
          foam.draw(ctx,boatX,pose,ship.turn,dt,recoil);
        }
        if (depths) {
          deepY = height * deepLevel;
          depths.reveal(ctx, deepY, width, height);
        } else drawDeep();
        if (phase === 'player' || phase === 'deep') {
          drawLine(lineX, lineY, fishX + mouthOffsetX, fishY + mouthOffsetY, Math.max(0, bite, tug, preview, current));
          const landed = ageOf('caught') - .25;
          if (landed >= 0 && landed < .22) {
            ctx.save(); burst({x:lineX,y:lineY}, 1, landed * 3.2); ctx.restore();
          }
        }
        // A spot can already be under the keel. Let the bubbles finish fading.
        if (phase === 'route' || phase === 'sailing' || (opening?.picked >= 0 && time - phaseStart < .22)) {
          spots.forEach((spot,i) => {if (opening || !voyage || voyage.index === i) drawBubbles(spot,i);});
        }
      } else {
        deepY = height * deepLevel;
      }
      onFrame?.({boatX, boatY, mastY, lineX, fishX, fishY, spots, deepY, waveAt, surfaceOffsetAt});
      if (ctx && !depths && quiet<1) drawEyes(boatX, boatY);
      if (departure?.ready && quiet===1) {
        const ready=departure.ready;
        departure.ready=null;
        ready();
      }
    }

    function layoutSpots() {
      const count = spotRandom.length;
      const step = Math.min(.86 / Math.max(1, count - 1), Math.max(.145, 71 / Math.max(280, width)));
      fractions = spotRandom.map((jitter, i) => clamp(spotCenter + (i - (count - 1) / 2) * step + jitter * step, .05, .95));
    }

    function resize() {
      foam.reset();
      measureButton = true;
      const previousSailingWidth = sailingWidth;
      width = canvas.clientWidth; height = canvas.clientHeight;
      sailingWidth = Math.min(width, 1440);
      if (previousSailingWidth) velocity *= sailingWidth / previousSailingWidth;
      if (sailingWidth && Number.isFinite(entryBoatX)) {
        boat = .5 + (clamp(entryBoatX, 0, 1) - .5) * width / sailingWidth;
        entryBoatX = undefined;
      }
      ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      const style = getComputedStyle(canvas);
      fishIconSize = parseFloat(style.getPropertyValue('--picto-size')) || 24;
      const fixedShore = parseFloat(style.getPropertyValue('--embedded-shore'));
      waterLevel = Number.isFinite(fixedShore) && height ? fixedShore / height : parseFloat(style.getPropertyValue('--water-level')) || .30;
      fishLevel = parseFloat(style.getPropertyValue('--fish-level')) || .45;
      deepLevel = parseFloat(style.getPropertyValue('--deep-level')) || .80;
      if (width > 740 && height) {
        // Keep the countdown above a fully raised card, even on a short laptop.
        // The card rail uses clamp(126px,12vw,154px) with a 4:5 aspect ratio.
        const raisedHeight = clamp(width * .12,126,154) * 1.25;
        const maxDepth = height * deepLevel - raisedHeight - 137;
        fishLevel = Math.min(fishLevel,Math.max(waterLevel + 38/height,maxDepth/height));
      }
      const bandHeight = parseFloat(style.getPropertyValue('--deep-band-height')) || 128;
      floorY = Math.min(height * deepLevel + bandHeight, height - 24);
      layoutSpots(); paint();
    }

    function advanceVoyage(dt) {
      const target = fractions[voyage.index] * sailingWidth;
      const smoothTime = .56, omega = 2 / smoothTime;
      const maxDelta = clamp(sailingWidth * .26, 135, 340) * smoothTime;
      const position = boat * sailingWidth;
      const delta = clamp(position - target, -maxDelta, maxDelta);
      const temporary = (velocity + omega * delta) * dt, decay = Math.exp(-omega * dt);
      velocity = (velocity - omega * temporary) * decay;
      boat = (position - delta + (delta + temporary) * decay) / sailingWidth;
      const remaining = Math.abs(target - boat * sailingWidth);
      let arrive;
      if (remaining <= clamp(width * .045, 20, 30) && voyage.arrive) {
        arrive = voyage.arrive; voyage.arrive = null;
      }
      if (remaining < .05 && Math.abs(velocity) < .1) {
        boat = target / sailingWidth; velocity = 0; voyage = null;
      }
      return arrive;
    }

    function queue() {
      if (!frame && !disposed && !paused && visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(tick);
    }

    function tick(now) {
      frame = 0;
      const dt = lastTime === null ? 0 : Math.min(.05, (now - lastTime) / 1000);
      lastTime = now; time += dt;
      if (reelTarget < 1) preview += (previewTarget - preview) * (1 - Math.exp(-dt * 18));
      if (opening && opening.picked < 0) {
        const blend = 1 - Math.exp(-dt * 16);
        for (let i=0; i<opening.emphasis.length; i++) {
          opening.emphasis[i] += ((opening.focus === i ? 1 : 0) - opening.emphasis[i]) * blend;
        }
      }
      ship.advance(dt);
      const arrive = voyage && width ? advanceVoyage(dt) : null;
      paint(dt); arrive?.(); queue();
    }

    function reschedule() {
      cancelAnimationFrame(frame); frame = 0; lastTime = null;
      if (disposed) return;
      if (motion.matches) {
        foam.reset();
        reelFrom = reelTarget; ship.face(0,true);
        clearReactions();
        opening = null; biteAt = tugAt = -Infinity;
      }
      if (motion.matches && voyage) {
        const {index, arrive} = voyage; voyage = null; velocity = 0;
        boat = fractions[index]; paint(); arrive?.();
      } else if (motion.matches) paint();
      queue();
    }

    const observer = new ResizeObserver(resize);
    const visibility = new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; reschedule();});
    observer.observe(canvas);
    if (endTurnButton) observer.observe(endTurnButton);
    visibility.observe(canvas);
    window.addEventListener('pointermove', trackPointer, {passive:true});
    window.addEventListener('pointerdown', trackPointer, {passive:true});
    document.documentElement.addEventListener('pointerleave', releasePointer);
    window.addEventListener('blur', releasePointer);
    document.addEventListener('visibilitychange', reschedule); motion.addEventListener('change', reschedule);
    resize(); queue();
    return {
      eyeAt,
      stillWater(ready) {
        voyage=null;velocity=0;
        departure={start:time,ready};
        paint();queue();
      },
      shore(){
        return {waterLevel,deepLevel,floor:floorY/height,boatX:sailingX(boat)/width,heading:ship.direction};
      },
      pause(){
        paused=true;
        cancelAnimationFrame(frame);frame=0;
      },
      setScene(state) {
        measureButton = true;
        // A test encounter can skip the trip to a spot entirely. Keep its
        // readouts in the fishing area, clear of the two side panels.
        if (phase === 'route' && state.phase === 'player') boat = .5;
        if (state.phase !== phase) phaseStart = time;
        phase = state.phase; anger = state.anger ?? 0; patience = state.patience ?? startingPatience;
        if (phase !== 'route' && phase !== 'sailing' && phase !== 'player') opening = null;
        if (phase !== 'player') biteAt = tugAt = -Infinity;
        if (phase !== 'player') previewTarget = 0;
        if (phase !== 'player' && phase !== 'deep') clearReactions();
        lineHp = state.lineHp ?? 10;
        maxAnger = state.maxAnger ?? maxAnger; startingPatience = state.startingPatience ?? startingPatience;
        const progress = clamp(state.fatigueProgress ?? 0, 0, 1);
        if (phase === 'route' || phase === 'sailing') {
          reelFrom = reelTarget = 0;
        } else reelTo(progress);
        paint();
      },
      newSpots(count) {
        opening = null;
        voyage = null; velocity = 0;
        spotCenter = .50 + (Math.random() - .5) * .046;
        spotRandom = Array.from({length: count}, () => (Math.random() - .5) * .15);
        layoutSpots(); paint();
      },
      openSpots(delayMs = 0, staggerMs = 0) {
        if (motion.matches) return;
        opening = {start:time + delayMs / 1000, stagger:staggerMs / 1000,
          focus:-1, emphasis:fractions.map(()=>0), prompt:-Infinity, picked:-1, sailedAt:Infinity};
        paint();
      },
      promptSpots() {
        if (opening) opening.prompt = time;
      },
      highlightSpot(index) {
        if (opening) opening.focus = index;
      },
      firstBite() {
        if (motion.matches || phase !== 'player') return;
        biteAt = time;
        paint();
      },
      tug() {
        react('pull');
      },
      react,
      previewCatch(active) {
        previewTarget = active && !motion.matches && phase === 'player' && reelTarget < 1 ? 1 : 0;
      },
      sailTo(index, arrive) {
        if (disposed || !Number.isInteger(index) || index < 0 || index >= fractions.length) return;
        if (opening) { opening.picked = index; opening.sailedAt = time; }
        const distance = (fractions[index] - boat) * sailingWidth;
        if (Math.abs(distance) > 1) ship.face(distance, motion.matches);
        voyage = {index, arrive}; reschedule();
      },
      reset() {
        foam.reset();
        opening = null; biteAt = tugAt = -Infinity;
        clearReactions();
        reelFrom = reelTarget = 0;
        departure=null;quiet=0;paused=false;lastTime=null;queue();
        ship.face(1,true);
        voyage = null; velocity = 0; boat = .46; anger = 0; patience = startingPatience;
        phase = 'route'; phaseStart = time; spotRandom = []; fractions = []; paint();
      },
      dispose() {
        disposed = true; cancelAnimationFrame(frame); observer.disconnect(); visibility.disconnect();
        window.removeEventListener('pointermove', trackPointer); window.removeEventListener('pointerdown', trackPointer);
        document.documentElement.removeEventListener('pointerleave', releasePointer); window.removeEventListener('blur', releasePointer);
        document.removeEventListener('visibilitychange', reschedule); motion.removeEventListener('change', reschedule);
      }
    };
  }

  window.FishingOcean = {create};
})();
