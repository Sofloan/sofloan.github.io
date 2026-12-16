(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = $('stage'), message = $('escape-guide'), hold = $('hold'), note = $('hold-note');
  let ready, visible=false, inspecting, danger, wakeSeen, releaseSeen;
  let timer, last, wakeTime, idle, nudged, noteTime;
  const animations = new Set();

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(stage);

  function animate(element, frames, duration, delay=0) {
    if (still.matches || !element.animate) return;
    const animation=element.animate(frames,{duration,delay,easing:'ease-in-out'});
    animations.add(animation);
    animation.onfinish=animation.oncancel=()=>animations.delete(animation);
  }
  function hideMessage() {
    message.hidden=true;
    message.textContent='';
    wakeTime=0;
  }
  function showMessage(parent, text) {
    parent.append(message);
    message.textContent=text;
    message.hidden=false;
  }
  function clearNote() {
    if (note.hasAttribute('data-advice')) {
      note.removeAttribute('data-advice');
      note.replaceChildren();
    }
    noteTime=0;
  }
  function stopCue() {
    for (const animation of animations) animation.cancel();
    animations.clear();
    hold.removeAttribute('data-nudge');
    clearNote();
  }
  function stop() {
    clearInterval(timer);
    timer=null;
    ready=danger=false;
    inspecting=null;
    stopCue();
    hideMessage();
  }
  function prepare() {
    stop();
    wakeSeen=releaseSeen=nudged=false;
    idle=0;
    showMessage($('crossing'),'Reach the lighthouse before The Deep sinks your ship.');
  }
  function nudge() {
    nudged=true;
    hold.setAttribute('data-nudge','');
    hold.querySelectorAll('.piece').forEach((piece,i)=>{
      animate(piece,[{translate:'0 0'},{translate:'0 -5px',offset:.42},{translate:'0 0'}],550,i*105);
    });
  }

  // This clock is for optional reading time only. No turn or input waits on it.
  function tick() {
    const now=performance.now(), dt=Math.min(300,now-last);
    last=now;
    if (!visible || document.hidden || stage.inert || document.querySelector('dialog[open]') ||
        stage.querySelector('[data-help][aria-expanded=true]')) return;
    if (wakeTime>0) {
      wakeTime-=dt;
      if (wakeTime<=0) hideMessage();
    } else if (noteTime>0) {
      noteTime-=dt;
      if (noteTime<=0) clearNote();
    } else if (ready && danger && !releaseSeen) {
      if (inspecting) return;
      idle+=dt;
      if (!nudged && idle>=600) nudge();
      if (idle>=2450) hold.removeAttribute('data-nudge');
      if (idle>=4800) {
        releaseSeen=true;
        note.setAttribute('data-advice','');
        note.textContent='Release a fish to push The Deep back.';
        noteTime=6500;
      }
    } else {
      clearInterval(timer);
      timer=null;
    }
  }
  function watch() {
    if (timer!=null) return;
    last=performance.now();
    timer=setInterval(tick,120);
  }
  function dealt() {
    ready=true;
    if (danger) watch();
  }

  // Read only committed, unblocked damage. Hovering a risky card does not
  // count as the first threat and a guard can cancel the lesson immediately.
  function board(forecast) {
    inspecting=null;
    idle=0;
    stopCue();
    danger=forecast?.damage>0;
    if (!forecast || (wakeTime>0 && !forecast.wake)) hideMessage();
    if (ready && danger && !releaseSeen) watch();
  }
  function inspect(kind) {
    inspecting=kind;
    if (!kind) return;
    idle=0;
    stopCue();
    if (kind==='release') releaseSeen=true;
    if (kind==='play' ? message.parentNode===$('crossing') : wakeTime>0) hideMessage();
  }
  function wake(limit,cap) {
    if (wakeSeen) return;
    wakeSeen=true;
    showMessage($('intent'),'Sail past '+limit+' spaces in one turn and The Deep gains up to '+cap+' extra spaces.');
    wakeTime=5600;
    animate($('intent-wake'),[{scale:1},{scale:1.13,offset:.35},{scale:1}],650);
    watch();
  }
  window.EscapeGuide={prepare,board,inspect,wake,dealt,stop};
})();
