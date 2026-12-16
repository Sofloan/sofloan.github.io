(function () {
  'use strict';

  function normalize(cells, size = Infinity) {
    if (!Array.isArray(cells) || !cells.length ||
        cells.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isInteger))) {
      throw new TypeError('A cargo shape needs a list of integer coordinate pairs.');
    }
    const left = Math.min(...cells.map(p => p[0]));
    const top = Math.min(...cells.map(p => p[1]));
    const result = cells.map(([x, y]) => [x - left, y - top])
      .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    if (new Set(result.map(p => p.join(','))).size !== result.length ||
        result.some(([x, y]) => x >= size || y >= size)) {
      throw new RangeError('A cargo shape needs distinct squares that fit the hold.');
    }
    return result;
  }

  function copy(piece) {
    return { ...piece, cells: piece.cells.map(p => p.slice()) };
  }

  function squares(piece) {
    return piece.cells.map(([dx, dy]) => [piece.x + dx, piece.y + dy]);
  }

  function rotateCells(cells, bottom = Math.max(...cells.map(p => p[1]))) {
    return normalize(cells.map(([x, y]) => [bottom - y, x]));
  }

  // One bit per square. Legal poses inform reward availability, never player placement.
  function createLayout(size = 4) {
    const cache = new Map();
    const mask = piece => piece.cells.reduce((bits, [dx, dy]) =>
      bits | (1 << (piece.x + dx + (piece.y + dy) * size)), 0);

    function poses(shape) {
      let cells = normalize(shape, size);
      const key = cells.join(';');
      if (cache.has(key)) return cache.get(key);
      const candidates = new Map();
      for (let turns = 0; turns < 4; turns++) {
        const right = Math.max(...cells.map(p => p[0]));
        const bottom = Math.max(...cells.map(p => p[1]));
        for (let y = 0; y + bottom < size; y++) {
          for (let x = 0; x + right < size; x++) {
            const pose = { x, y, cells, turns };
            const bits = mask(pose);
            if (!candidates.has(bits)) candidates.set(bits, pose);
          }
        }
        cells = rotateCells(cells);
      }
      const result = Array.from(candidates, ([bits, pose]) => ({bits, pose}));
      cache.set(key, result);
      return result;
    }

    function firstFit(shape, occupied, requiredMask) {
      return poses(shape).find(option => (requiredMask == null || option.bits === requiredMask) &&
        !(occupied & option.bits))?.pose || null;
    }

    // Test actual one-fish moves, not just a repacking of all the shapes.
    // Equivalent fish can trade identities without creating another board state.
    function canRearrange(pieces, shape) {
      if (pieces.reduce((n, p) => n + p.cells.length, shape.length) > size * size) return false;
      const goals = poses(shape).map(p => p.bits);
      const moves = new Map();
      for (const piece of pieces) {
        const start = mask(piece);
        if (moves.has(start)) continue;
        const destinations = poses(piece.cells).map(p => p.bits);
        for (const dest of destinations) moves.set(dest, destinations);
      }
      const boards = [pieces.map(mask).sort((a,b) => a-b)];
      const seen = new Set([boards[0].join(',')]);
      for (let i = 0; i < boards.length; i++) {
        const board = boards[i];
        const occupied = board.reduce((bits, piece) => bits | piece, 0);
        if (goals.some(goal => !(goal & occupied))) return true;
        for (let j = 0; j < board.length; j++) {
          const rest = occupied ^ board[j];
          for (const dest of moves.get(board[j])) {
            if (dest === board[j] || (dest & rest)) continue;
            if (goals.some(goal => !(goal & (rest | dest)))) return true;
            const next = board.slice();
            next[j] = dest;
            next.sort((a,b) => a-b);
            const key = next.join(',');
            if (seen.has(key)) continue;
            seen.add(key);
            boards.push(next);
          }
        }
      }
      return false;
    }

    return { mask, firstFit, canRearrange };
  }

  function create(root, onChange = function () {}, size = 4) {
    const doc = root.ownerDocument;
    const onboard = new Map();
    const layout = createLayout(size);
    let draft = null;
    let trial = null;
    let active = null;
    let grip = [0, 0];
    let cursor = 0;
    let aim = null;
    let gesture = null;
    let releaseChoices = null;
    const motion = () => !!grid.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function guide(type, piece, canRotateHere = false) {
      draft?.onGuide?.(type, {
        index:piece?.index ?? null, piece:piece ? copy(piece) : null, canRotateHere,
        selected:!!trial || !!(gesture?.dragged && gesture.piece.id === draft.id),
        placed:trial?.x != null
      });
    }

    function element(tag, className, label) {
      const node = doc.createElement(tag);
      node.className = className;
      if (tag === 'button') node.type = 'button';
      if (label) node.textContent = label;
      return node;
    }

    root.classList.add('hold-kit');
    const grid = element('div', 'hold-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', `Cargo hold, ${size} rows and ${size} columns`);
    grid.style.setProperty('--hold-size', size);
    const buttons = Array.from({ length: size * size }, (_, index) => {
      const cell = element('button', 'hold-cell');
      cell.dataset.cell = String(index);
      grid.append(cell);
      return cell;
    });
    const drawings = element('div', 'hold-drawings');
    drawings.setAttribute('aria-hidden', 'true');
    grid.append(drawings);
    const sprites = new Map();
    const controls = element('div', 'hold-actions');
    const rotateButton = element('button', 'hold-rotate', 'Rotate');
    const cancelButton = element('button', 'hold-cancel', 'Cancel');
    rotateButton.title = 'Rotate clockwise (R or right click)';
    cancelButton.title = 'Cancel move (Escape)';
    controls.append(rotateButton, cancelButton);
    const message = element('p', 'hold-message');
    message.setAttribute('role', 'status');
    root.replaceChildren(grid, controls, message);
    const inspection = window.FishingFishInspect?.create(grid);

    function occupancy(exceptId) {
      const occupied = new Map();
      function add(piece) {
        if (piece.id === exceptId) return;
        for (const [x, y] of squares(piece)) occupied.set(x + y * size, piece);
      }
      for (const piece of onboard.values()) add(piece);
      if (trial && trial.x !== null) add(trial);
      return occupied;
    }

    function inspectAt(index, touch = false) {
      if (!inspection || gesture) return;
      // While aiming a pending placement the cursor is steering a ghost.
      if (!touch && active && (!draft || active.x == null)) return inspection.close();
      const piece = occupancy().get(index);
      if (!piece || !onboard.has(piece.id)) return inspection.close();
      inspection.show(piece, buttons[index], sprites.get(piece.id), draft?.menu);
    }

    function fits(piece) {
      if (!piece || piece.x === null) return false;
      const occupied = occupancy(piece.id);
      return squares(piece).every(([x, y]) =>
        x >= 0 && y >= 0 && x < size && y < size && !occupied.has(x + y * size));
    }

    const extent = (piece, axis) => 1 + Math.max(...piece.cells.map(p => p[axis]));
    function sizeDrawing(img, piece, unit, suffix) {
      const w = extent(piece, 0), h = extent(piece, 1);
      const sideways = piece.turns % 2;
      img.style.width = (sideways ? h : w) * unit + suffix;
      img.style.height = (sideways ? w : h) * unit + suffix;
      img.style.transform = 'translate(-50%, -50%) rotate(' + piece.turns * 90 + 'deg)';
    }

    function renderDrawings(visible, moving, valid) {
      for (const [id, img] of sprites) {
        if (visible.get(id)?.tag !== img.dataset.tag) { img.remove(); sprites.delete(id); }
      }
      for (const piece of visible.values()) {
        let img = sprites.get(piece.id);
        if (!img) {
          img = window.FishArt.image(piece.tag);
          if (!img) continue;
          img.dataset.tag = piece.tag;
          img.dataset.pieceId = String(piece.id);
          sprites.set(piece.id, img);
          drawings.append(img);
        }
        img.style.left = (piece.x + extent(piece, 0) / 2) * 100 / size + '%';
        img.style.top = (piece.y + extent(piece, 1) / 2) * 100 / size + '%';
        sizeDrawing(img, piece, 100 / size, '%');
        img.style.zIndex = piece === moving ? 1 : 0;
        img.classList.toggle('is-muted', Boolean((piece === moving && !valid) || (releaseChoices && !releaseChoices.has(piece.id))));
      }
    }

    function render() {
      inspection?.close();
      const dragging = gesture?.dragged;
      // Hover and keyboard navigation only change the ghost. The last drop
      // stays the sole source of truth for the counter and Confirm.
      const ghostPose = aim != null && active ? at(active, aim, grip) : null;
      const moving = dragging ? gesture.pose : ghostPose || (active?.x != null ? active : null);
      const valid = fits(moving);
      const visible = new Map(onboard);
      if (trial && trial.x !== null) visible.set(trial.id, trial);
      if (dragging) visible.delete(gesture.piece.id);
      if (moving) visible.set(moving.id, moving);
      const occupied = occupancy(dragging ? gesture.piece.id : ghostPose?.id);
      const ghost = new Set(moving ? squares(moving).map(p => p.join(',')) : []);
      buttons.forEach((button, i) => {
        const x = i % size, y = Math.floor(i / size);
        const stored = occupied.get(i);
        const preview = ghost.has(x + ',' + y);
        const piece = preview ? moving : stored;
        const classes = ['hold-cell'];
        if (stored) classes.push('is-filled');
        if (stored && moving && stored.id === moving.id) classes.push('is-origin');
        if (preview) classes.push('is-preview', valid ? 'is-valid' : 'is-invalid');
        if (piece && piece === trial) classes.push('is-trial');
        if (moving && i === cursor && !draft) classes.push('is-cursor');
        if (piece) {
          if (!window.FishArt.has(piece.tag)) classes.push('uses-tiles');
          const dx = x - piece.x, dy = y - piece.y;
          if (dx === piece.cells[0][0] && dy === piece.cells[0][1]) classes.push('is-head');
          for (const [dir, ax, ay] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) {
            if (piece.cells.some(p => p[0] === dx + ax && p[1] === dy + ay)) classes.push('joins-' + dir);
          }
          button.style.setProperty('--fish-color', piece.color);
          button.dataset.fish = piece.name;
        } else {
          button.style.removeProperty('--fish-color');
          delete button.dataset.fish;
        }
        button.className = classes.join(' ');
        button.tabIndex = i === cursor ? 0 : -1;
        let label = 'Column ' + (x + 1) + ', row ' + (y + 1) + ', ' + (piece ? piece.name : 'empty');
        if (releaseChoices) {
          const eligible = Boolean(stored && releaseChoices.has(stored.id));
          button.setAttribute('aria-disabled', String(!eligible));
          if (stored) label += eligible ? ', choose to release' : ', locked in hold';
        } else {
          button.removeAttribute('aria-disabled');
        }
        if (preview && !valid) label += ', blocked';
        else if (piece && piece.id === draft?.id) label += piece === trial ? ', provisional catch' : ', preview';
        button.setAttribute('aria-label', label);
      });
      renderDrawings(visible, moving, valid);
      const selected = dragging ? gesture.piece : active;
      rotateButton.disabled = cancelButton.disabled = !active;
      if (draft) {
        const picked = selected?.id === draft.id ? selected : trial;
        draft.cards.forEach(({button}, i) => {
          const pressed = picked?.index === i;
          button.setAttribute('aria-pressed', String(pressed));
          button.toggleAttribute('data-dragging', !!dragging && selected?.index === i);
          const turns = pressed ? picked.turns : 0;
          const art = button.querySelector('.fc-footprint');
          art.classList.toggle('sideways', turns % 2 === 1);
          art.style.transform = 'rotate(' + turns * 90 + 'deg)';
        });
        draft.rotate.disabled = !selected || selected.cells.length < 2;
        draft.confirm.disabled = !!dragging || !fits(trial);
        draft.onCount(trial?.x != null ? trial.cells.length : 0);
        return;
      }
      let help = onboard.size ? 'Select a fish to move it.' : 'The hold is empty.';
      if (releaseChoices) help = 'Choose a fish to release.';
      else if (moving && !valid) help = 'Blocked. Try another square or rotate.';
      else if (moving) help = 'Tap a square or drop to move ' + moving.name + '.';
      if (message.textContent !== help) message.textContent = help;
    }

    function firstFit(cells) {
      let occupied = 0;
      for (const piece of onboard.values()) occupied |= layout.mask(piece);
      return layout.firstFit(cells, occupied);
    }

    // Check an entire preset before replacing any existing pieces.
    function loadCargo(pieces) {
      let occupied = 0;
      const placed = new Map();
      for (const piece of pieces) {
        const pose = layout.firstFit(piece.cells, occupied, piece.mask);
        if (!pose || placed.has(piece.id)) return false;
        occupied |= layout.mask(pose);
        placed.set(piece.id, copy({...piece, ...pose}));
      }
      onboard.clear();
      for (const [id, piece] of placed) onboard.set(id, piece);
      stopDrag();
      endDraft();
      active = releaseChoices = null;
      cursor = 0;
      render();
      return true;
    }

    // Only placed cargo lives in onboard. Selecting a card never chooses a square.
    // The trial and an in-flight drag are separate so a failed drop is reversible.
    function fromCard(index) {
      return trial?.index === index ? trial : draft.cards[index].piece;
    }

    function focusPiece(piece, handle) {
      aim = null;
      active = piece;
      grip = handle || piece?.cells[0] || [0, 0];
    }

    function gripAt(piece, index) {
      return [index % size - piece.x, Math.floor(index / size) - piece.y];
    }

    function cardGrip(piece, x, y) {
      const art = draft.cards[piece.index].button.querySelector('.fc-footprint').getBoundingClientRect();
      const col = (x - art.left) * extent(piece, 0) / art.width;
      const row = (y - art.top) * extent(piece, 1) / art.height;
      // The centre of an even footprint falls on a seam, not on a specific tile.
      if (Math.min(Math.abs(col - Math.round(col)), Math.abs(row - Math.round(row))) < .07) return piece.cells[0];
      return piece.cells.find(([dx, dy]) => dx === Math.floor(col) && dy === Math.floor(row)) || piece.cells[0];
    }

    function at(piece, index, handle) {
      return {...piece, x: index % size - handle[0], y: Math.floor(index / size) - handle[1]};
    }

    // Keep the square held by the player fixed. For an already deposited
    // piece only, slide the result just enough to stay within the board.
    function turn(piece, handle, clamp = false) {
      const bottom = extent(piece, 1) - 1;
      const next = [bottom - handle[1], handle[0]];
      const rotated = {...piece, cells:rotateCells(piece.cells, bottom), turns:(piece.turns + 1) % 4};
      if (piece.x !== null) {
        rotated.x += handle[0] - next[0];
        rotated.y += handle[1] - next[1];
        if (clamp) {
          rotated.x = Math.min(size - extent(rotated, 0), Math.max(0, rotated.x));
          rotated.y = Math.min(size - extent(rotated, 1), Math.max(0, rotated.y));
        }
      }
      return {rotated, next};
    }

    function blocked(piece, handle) {
      let canRotateHere = false;
      if (draft && piece?.id === draft.id) {
        // A failed first drag still leaves the card ready to rotate, without
        // displacing a previously valid trial of this or the other fish.
        if (trial?.x == null) {
          trial = {...piece, x:null, y:null};
          focusPiece(trial, handle);
        }
        canRotateHere = piece.cells.length > 1 && active === trial &&
          trial.index === piece.index && trial.turns === piece.turns &&
          fits(turn(piece, handle).rotated) &&
          (trial.x === null || fits(turn(trial, grip, true).rotated));
      }
      message.textContent = 'That space is blocked.';
      if (motion()) {
        grid.animate([{translate:'0'}, {translate:'-3px'}, {translate:'3px'}, {translate:'0'}], {duration:165});
      }
      render();
      guide('blocked', piece, canRotateHere);
    }

    function moveStored(piece) {
      const previous = onboard.get(piece.id);
      if (previous.x === piece.x && previous.y === piece.y && previous.turns === piece.turns) return;
      onboard.set(piece.id, piece);
      onChange({type:'moved', piece:copy(piece)});
    }

    function place(piece, handle) {
      aim = null;
      if (!fits(piece)) return blocked(piece, handle);
      if (piece.id === draft?.id) {
        trial = piece;
        focusPiece(trial, handle);
        message.textContent = piece.name + ' ready to confirm.';
      } else {
        focusPiece(trial);
        moveStored(piece);
      }
      render();
      if (draft && motion()) {
        sprites.get(piece.id)?.animate([{scale:.945},{scale:1.04,offset:.55},{scale:1}],
          {duration:240,easing:'ease-out'});
      }
      guide('place', piece);
    }

    function selectCard(index) {
      if (draft.cards[index].button.disabled) return;
      trial = trial?.index === index ? null : fromCard(index);
      focusPiece(trial);
      message.textContent = trial ? trial.name + ' selected. Choose a square in the hold.' : 'Selection cleared.';
      render();
      guide(trial ? 'select' : 'cancel', trial || draft.cards[index].piece);
    }

    function tap(index, touch = false) {
      cursor = index;
      const item = occupancy().get(index);
      if (releaseChoices) {
        if (item && releaseChoices.has(item.id)) {
          render();
          buttons[index].focus({preventScroll:true});
          onChange({type:'request-release', piece:copy(item)});
        }
        return;
      }
      if (item && (draft || !active || (touch && item.id !== active.id))) {
        if (active?.id === item.id && item !== trial) focusPiece(trial);
        else focusPiece(item, gripAt(item, index));
      } else if (active) {
        return place(at(active, index, grip), grip);
      }
      render();
      if (touch && item && active === item) inspectAt(index, true);
    }

    // Interpolate around the gripped cell rather than spinning the sprite
    // about its centre. Also animate the small edge correction, if any.
    function animateTurn(piece, handle, rotated, next, sprite, art, oldWidth) {
      if (!draft || !motion()) return;
      const timing = {duration:220, easing:'cubic-bezier(.25,.68,.26,1)'};
      const end = rotated.turns * 90;
      if (art && art.offsetWidth) {
        art.animate([
          {transform:'rotate('+(end-90)+'deg) scale('+oldWidth/art.offsetWidth+')'},
          {transform:'rotate('+end+'deg) scale(1)'}
        ],timing);
      }
      if (!sprite) return;
      const unit = grid.clientWidth / size;
      const dx = (next[0] + .5 - extent(rotated,0)/2) * unit;
      const dy = (next[1] + .5 - extent(rotated,1)/2) * unit;
      const x = piece.x == null ? 0 : (piece.x + handle[0] - rotated.x - next[0]) * unit;
      const y = piece.y == null ? 0 : (piece.y + handle[1] - rotated.y - next[1]) * unit;
      const frame = (x, y, angle) => ({transform:
        `translate(-50%, -50%) translate(${x+dx}px,${y+dy}px) rotate(${angle}deg) translate(${-dx}px,${-dy}px) rotate(${end}deg)`});
      sprite.animate([frame(x,y,-90), frame(0,0,0)],timing);
    }

    function rotate() {
      const drag = gesture?.dragged ? gesture : null;
      const piece = drag ? drag.piece : active;
      if (!piece || piece.cells.length < 2) return;
      const handle = drag ? drag.grip : grip;
      const {rotated, next} = turn(piece, handle, !drag);
      const art = draft?.cards[piece.index]?.button.querySelector('.fc-footprint');
      const oldWidth = art?.offsetWidth;
      if (drag) {
        drag.piece = rotated;
        drag.grip = next;
        positionDrag(drag.lastX, drag.lastY, true);
        const sprite = drag.pose ? sprites.get(piece.id) : drag.float;
        animateTurn({...piece, x:null}, handle, rotated, next, sprite, art, oldWidth);
        guide('rotate', rotated);
        return;
      }
      if (draft && piece.x !== null && !fits(rotated)) return blocked();
      if (draft && piece.id !== draft.id) {
        moveStored(rotated);
      } else if (draft) trial = rotated;
      active = rotated;
      grip = next;
      render();
      animateTurn(piece, handle, rotated, next, sprites.get(piece.id), art, oldWidth);
      guide('rotate', rotated);
    }

    function indexAt(x, y) {
      const b = grid.getBoundingClientRect();
      if (!b.width || !b.height) return -1;
      const col = Math.floor((x - b.left) * size / b.width);
      const row = Math.floor((y - b.top) * size / b.height);
      return col >= 0 && col < size && row >= 0 && row < size ? row * size + col : -1;
    }

    function previewCell(index) {
      // Placed trials stay put when the cursor crosses the board on its
      // way to Confirm. They can still be dragged or moved by another tap.
      const target = draft && !gesture && active === trial && trial?.x === null && index >= 0 ? index : null;
      if (target === aim) return;
      aim = target;
      render();
    }

    function begin(event, card = -1) {
      if (releaseChoices || event.button !== 0 || !event.isPrimary || gesture) return;
      if (card >= 0 && (!draft || draft.cards[card].button.disabled)) return;
      const x = event.clientX, y = event.clientY;
      const index = card < 0 ? indexAt(x, y) : -1;
      if (index < 0 && card < 0) return;
      const item = card < 0 ? occupancy().get(index) : fromCard(card);
      const touch = event.pointerType === 'touch';
      const reselect = touch && item && active && item.id !== active.id;
      const piece = card < 0 && !draft && active && !reselect ? active : item || active;
      if (!piece) return;
      event.preventDefault();
      const handle = card >= 0 ? cardGrip(piece, x, y) : piece === item ? gripAt(item, index) : grip;
      gesture = {id:event.pointerId, x, y, card, index, piece, grip:handle, touch};
      (card < 0 ? buttons[index] : event.currentTarget).focus({preventScroll:true});
      // Shift the touch target by less than half a square. A finger centred
      // on a cell still targets that cell. Preview and drop use the same point.
      gesture.lift = gesture.touch && draft ? Math.min(22, grid.clientWidth / size * .42) : 0;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    function positionDrag(x, y, force = false) {
      const g = gesture;
      g.lastX = x;
      g.lastY = y;
      y -= g.lift;
      const index = indexAt(x, y);
      if (index < 0) {
        const lifting = !g.float && g.card >= 0;
        if (!g.float) {
          g.float = window.FishArt.image(g.piece.tag);
          if (g.float) {
            g.float.className = 'hold-ghost';
            (draft?.menu || doc.body).append(g.float);
          }
        }
        if (g.float) {
          const unit = grid.getBoundingClientRect().width / size;
          g.float.hidden = false;
          sizeDrawing(g.float, g.piece, unit, 'px');
          g.float.style.left = (x + (extent(g.piece,0) / 2 - g.grip[0] - .5) * unit) + 'px';
          g.float.style.top = (y + (extent(g.piece,1) / 2 - g.grip[1] - .5) * unit - (g.touch && !draft ? 22 : 0)) + 'px';
          if (lifting && motion()) {
            const art = draft.cards[g.card].button.querySelector('.fc-footprint');
            const scale = art.getBoundingClientRect().width / (extent(g.piece,0) * unit);
            const pose = g.float.style.transform;
            g.float.animate([{transform:pose+' scale('+scale+')'},{transform:pose+' scale(1)'}],
              {duration:185,easing:'ease-out'});
          }
        }
      } else if (g.float) g.float.hidden = true;
      if (force || g.lastIndex !== index) {
        g.lastIndex = index;
        g.pose = index >= 0 ? at(g.piece, index, g.grip) : null;
        render();
      }
    }

    function track(event) {
      if (!gesture) {
        if (active && event.pointerType === 'mouse') {
          const i = indexAt(event.clientX, event.clientY);
          if (draft) return previewCell(i);
          if (i >= 0 && i !== cursor) { cursor = i; active = at(active, i, grip); render(); }
        }
        return;
      }
      if (gesture.id !== event.pointerId) return;
      if (!gesture.dragged) {
        if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 5) return;
        gesture.dragged = true;
        aim = null;
        grid.classList.add('is-dragging');
        guide('drag', gesture.piece);
      }
      positionDrag(event.clientX, event.clientY);
    }

    function stopDrag() {
      gesture?.float?.remove();
      gesture = null;
      grid.classList.remove('is-dragging');
    }

    function finish(event) {
      if (!gesture || event.pointerId !== gesture.id || event.button !== 0) return;
      track(event);
      const g = gesture;
      stopDrag();
      if (!g.dragged) {
        if (g.card >= 0) selectCard(g.card);
        else tap(g.index, g.touch);
        return;
      }
      if (g.pose) {
        cursor = g.lastIndex;
        return place(g.pose, g.grip);
      } else if (g.piece.id === draft?.id && g.piece.index === trial?.index) {
        const rect = draft.cards[g.piece.index].button.getBoundingClientRect();
        if (g.lastX >= rect.left && g.lastX <= rect.right && g.lastY >= rect.top && g.lastY <= rect.bottom) {
          trial = null;
          focusPiece(null);
        }
      }
      render();
      guide('cancel', g.piece);
    }

    function cancel() {
      const previous = gesture?.piece || active;
      aim = null;
      if (gesture) stopDrag();
      else if (active && active !== trial) focusPiece(trial);
      else { trial = null; focusPiece(null); }
      render();
      guide('cancel', previous);
    }

    function bindSurface(surface, card = -1) {
      // These surfaces use pointer events. Stop mobile fling detection from
      // swallowing the first tap on a control immediately after a quick drag.
      surface.addEventListener('touchstart', e => {
        if ((draft || gesture?.touch) && !surface.disabled && e.touches.length === 1) e.preventDefault();
      }, {passive:false});
      surface.addEventListener('pointerdown', e => begin(e, card));
      surface.addEventListener('pointermove', track);
      surface.addEventListener('pointerup', finish);
      for (const kind of ['pointercancel','lostpointercapture']) {
        surface.addEventListener(kind, e => { if (gesture?.id === e.pointerId) cancel(); });
      }
      surface.addEventListener('click', e => {
        if (gesture || (card >= 0 && !draft) || (!releaseChoices && e.detail !== 0)) return;
        if (card >= 0) selectCard(card);
        else {
          const cell = e.target.closest('[data-cell]');
          if (cell) tap(Number(cell.dataset.cell));
        }
      });
      surface.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (releaseChoices || e.pointerType === 'touch' || surface.disabled || (card >= 0 && !draft)) return;
        if (!gesture) {
          if (card >= 0) { trial = fromCard(card); focusPiece(trial); }
          else {
            const index = indexAt(e.clientX, e.clientY), item = occupancy().get(index);
            if (item && (draft || !active)) focusPiece(item, gripAt(item, index));
          }
        }
        rotate();
        render();
      });
    }

    function keys(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const key = e.key.toLowerCase();
      const step = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] }[e.key];
      if (step && !gesture && grid.contains(e.target)) {
        const i = Number(e.target.dataset.cell);
        const x = Math.max(0, Math.min(size - 1, i % size + step[0]));
        const y = Math.max(0, Math.min(size - 1, Math.floor(i / size) + step[1]));
        cursor = y * size + x;
        if (!draft && active) active = at(active, cursor, grip);
        render();
        buttons[cursor].focus({preventScroll:true});
      } else if (key === 'r' && (active || gesture)) {
        if (!e.repeat) rotate();
      } else if (key === 'escape' && (draft || active || gesture)) {
        if (!e.repeat) cancel();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    }

    bindSurface(grid);
    grid.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && !e.buttons && !gesture) inspectAt(Number(e.target.dataset.cell));
    });
    grid.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse') inspection?.close();
      if (!gesture) previewCell(-1);
    });
    grid.addEventListener('focusin', e => {
      if (e.target.matches('.hold-cell:focus-visible')) {
        const index = Number(e.target.dataset.cell);
        previewCell(index);
        inspectAt(index);
      }
    });
    grid.addEventListener('focusout', e => {
      if (!grid.contains(e.relatedTarget)) {
        inspection?.close();
        previewCell(-1);
      }
    });
    rotateButton.addEventListener('click', () => {
      if (gesture) return;
      rotate();
      buttons[cursor].focus({preventScroll:true});
    });
    cancelButton.addEventListener('click', cancel);
    doc.defaultView.addEventListener('blur', () => { if (gesture) cancel(); });
    root.addEventListener('keydown', e => { if (!draft) keys(e); });

    function beginDraft(options) {
      stopDrag();
      aim = trial = active = null;
      cursor = 0;
      draft = options;
      draft.cards.forEach(({button, piece}, index) => {
        piece.cells = normalize(piece.cells, size);
        Object.assign(piece, {id:draft.id, index, turns:0, x:null, y:null});
        bindSurface(button, index);
      });
      draft.menu.addEventListener('keydown', keys);
      draft.rotate.addEventListener('click', rotate);
      controls.hidden = true;
      message.textContent = 'Drag a fish into the hold or select a card and then a square.';
      render();
    }

    function endDraft() {
      if (!draft) return;
      stopDrag();
      draft.menu.removeEventListener('keydown', keys);
      draft.rotate.removeEventListener('click', rotate);
      aim = trial = active = draft = null;
      controls.hidden = false;
      render();
    }

    function confirmDraft(accept) {
      if (!draft || gesture || !fits(trial) || onboard.has(trial.id)) return false;
      if (!accept(trial.index, trial.id)) return false;
      const stored = copy(trial);
      delete stored.index;
      onboard.set(stored.id, stored);
      endDraft();
      return true;
    }

    render();
    return {
      beginDraft, endDraft, confirmDraft,
      currentTrial: () => !gesture && fits(trial) ? copy(trial) : null,
      loadCargo,
      canFit: cells => Boolean(firstFit(cells)),
      canRearrange: cells => layout.canRearrange(Array.from(onboard.values()), cells),
      cancelMove() {
        stopDrag();
        active = null;
        render();
      },
      capacity: size * size,
      fish: () => Array.from(onboard.values(), copy),
      used: () => Array.from(onboard.values()).reduce((sum, p) => sum + p.cells.length, 0),
      setReleaseChoices(ids) {
        releaseChoices = ids ? new Set(ids) : null;
        stopDrag();
        active = null;
        if (releaseChoices) {
          for (const [index, piece] of occupancy()) {
            if (releaseChoices.has(piece.id)) { cursor = index; break; }
          }
        }
        render();
      },
      discard(id) {
        const piece = onboard.get(id);
        if (!piece) return false;
        onboard.delete(id);
        if (active?.id === id || gesture?.piece.id === id) { active = null; stopDrag(); }
        render();
        onChange({ type: 'discarded', piece: copy(piece) });
        return true;
      },
      reset() { loadCargo([]); }
    };
  }

  if (typeof window !== 'undefined') window.HoldKit = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = { createLayout };
})();
