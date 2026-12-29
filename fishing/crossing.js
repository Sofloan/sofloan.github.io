(() => {
  'use strict';
  const origin=location.protocol==='file:'?'*':location.origin;

  // Prepare the deal in parallel with the final catch. Only switch surfaces
  // when the fishing sea is still and the chase has painted that same frame.
  function create({stage,ocean,hold,game,makeSummary,finishRun,connectBoss}) {
    let frame, setup, retry, timer;
    let calm=false,connected=false,prepared=false,started=false;
    const send=(type,params={})=>frame.contentWindow.postMessage({type,...params},origin);
    function depart(){
      if(!calm || !prepared || started)return;
      started=true;
      send('fishing:depart',{shore:ocean.shore()});
    }
    function clearFrame(){
      clearTimeout(timer);
      frame?.remove();frame=null;
      retry?.remove();retry=null;
      connected=prepared=started=false;
    }
    function unavailable(){
      clearFrame();
      // Keep the accepted catch, deck and seed in memory for a network retry.
      retry=document.createElement('div');
      retry.id='escape-retry';
      retry.setAttribute('role','alert');
      const button=document.createElement('button');
      button.className='primary';button.textContent='Try again';
      button.onclick=load;
      retry.append('The crossing couldn’t load.',button);
      document.body.append(retry);button.focus({preventScroll:true});
    }
    function load(){
      clearFrame();
      const f=frame=document.createElement('iframe');
      f.connectDepths=window.frameElement?.connectDepths;
      f.title='The Escape';f.id='escape-frame';
      f.connectBoss=api=>frame===f ? connectBoss?.({...api,frame:f}) : undefined;
      f.inert=true;
      f.onerror=()=>{if(frame===f)unavailable()};
      // Browsers also fire "load" on an iframe when the request failed.
      // Its deferred scripts normally announce the engine before this event.
      f.onload=()=>{
        if(frame!==f || connected)return;
        clearTimeout(timer);
        timer=setTimeout(()=>{if(frame===f && !connected)unavailable()},900);
      };
      f.src='boss/index.html?run=1&v=shore-3';
      document.body.append(f);
      timer=setTimeout(()=>{if(frame===f&&!started)unavailable()},20000);
    }
    window.addEventListener('message',e=>{
      if(!frame || e.source!==frame.contentWindow || (origin!=='*' && e.origin!==origin))return;
      const data=e.data;
      switch(data?.type){
        case 'boss:loaded':
          connected=true;
          clearTimeout(timer);
          timer=setTimeout(()=>{if(!prepared)unavailable()},20000);
          send('fishing:deal',{setup});
          break;
        case 'boss:prepared':
          clearTimeout(timer);
          prepared=true;depart();
          break;
        case 'boss:running':
          if(!started)return;
          ocean.pause();
          frame.inert=false;
          frame.dataset.live='';
          break;
        case 'boss:failed':
          unavailable();
          break;
        case 'boss:finish':
          if(!game.finishEscape(data.result))return;
          for(const piece of hold.fish()){
            if(!game.state.cargo.some(p=>p.id===piece.id))hold.discard(piece.id);
          }
          send('fishing:recap',{summary:makeSummary()});
          break;
        case 'boss:leave':
          if(['won','lost'].includes(game.state.phase))finishRun();
          break;
      }
    });
    function begin(){
      setup=game.escapeSetup(hold.fish());
      if(!setup)throw new Error('Final catch not committed.');
      setup.seed=crypto.getRandomValues(new Uint32Array(1))[0];
      stage.inert=true;
      ocean.stillWater(()=>{calm=true;depart()});
      load();
    }
    function reset(){
      clearFrame();stage.inert=false;
      calm=false;setup=null;
    }
    return {begin,reset};
  }
  window.FishingCrossing={create};
})();
