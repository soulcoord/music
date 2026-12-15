/* DOM/renderer integration complements deterministic camera/input unit tests. */
(() => {
 const F=Folia,assert=(ok,message)=>{if(!ok)throw Error(message);};
 window.runFoliaInteractionQA=async()=>{
  await prepareFoliaHomeQA(true);const wall=F.library.wall,home=wall.home,passed=[],failed=[];
  const test=async(name,run)=>{try{await run();passed.push(name);}catch(error){failed.push(name+' — '+error.message);}},state=()=>({...F.runtime.state,now:performance.now(),dt:1/60,reduced:false});
  await test('global playback has viewport ownership and no world ancestor',()=>{
   assert(home.player.root.closest('.wall-world')===null,'HUD inside transformed world');assert(home.chrome.parentElement===wall.world.parentElement,'world/chrome are not siblings');
   assert(!wall.world.querySelector('.seam-playback,.home-player-bar'),'global playback in seam');assert(!wall.world.querySelector('.wall-info,.wall-seam'),'removed wall toolbar returned');
  });
  await test('HUD rectangle remains fixed through camera, zoom, focus, inertia and spring',()=>{
   wall.stopCameraMotion();const rect=()=>{const r=home.player.root.getBoundingClientRect();return[r.x,r.y,r.width,r.height];},before=rect(),original=[wall.cameraX,wall.cameraY,wall.zoom];
   const check=()=>rect().forEach((value,i)=>assert(Math.abs(value-before[i])<.01,'HUD moved'));
   for(const[x,y,z]of [[-30,180,.6],[40,650,1.4],[0,0,1]]){wall.cameraX=x;wall.cameraY=y;wall.zoom=z;wall.paint();check();}
   wall.moveCameraTo({x:0,y:300});wall.advanceCamera(performance.now()+100);wall.paint();check();
   wall.releaseCamera(500,300);wall.advanceCamera(performance.now()+150);wall.paint();check();wall.cameraY=-500;wall.springBack();wall.advanceCamera(performance.now()+100);wall.paint();check();
   wall.stopCameraMotion();[wall.cameraX,wall.cameraY,wall.zoom]=original;wall.paint();
  });
  await test('active panning suppresses lift, parallax, dwell and hover information',()=>{
   const card=[...home.cards.visible][0];home.hover.set(card.item.id);card.pointerX=.5;card.pointerY=.5;home.tick({...state(),now:home.hover.entered+500});
   wall.root.classList.add('panning');home.hover.suspend();home.cards.setPanning(true);const oldSelection=wall.selected;
   home.tick({...state(),now:performance.now()+1000});assert(!home.hover.hovered&&!home.hover.infoShown&&home.hover.entered===0,'dwell still active');
   assert(card.node.style.transform==='none'&&card.art.style.transform==='scale(1.015)','panning motion survived');assert(!card.node.classList.contains('reveal-actions')&&card.play.tabIndex===-1,'actions accessible during drag');assert(wall.selected===oldSelection,'selection changed during panning');wall.root.classList.remove('panning');
  });
  await test('didDrag suppresses poster activation on release click',()=>{
   const original=wall.activate;let activated=0;wall.activate=()=>activated++;const card=[...home.cards.visible][0];
   try{wall.dragController.suppressClick=true;card.node.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));assert(activated===0,'drag activated poster');wall.dragController.suppressClick=false;wall.suppressUntil=0;card.node.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));assert(activated===1,'ordinary click blocked');}finally{wall.activate=original;}
  });
  await test('small camera motion reuses overscan instead of reculling each pixel',()=>{
   wall.stopCameraMotion();wall.cameraX=wall.cameraY=0;home.cards.projectionKey='';wall.paint();const before=home.cards.cullingPasses;
   for(let i=1;i<=20;i++){wall.cameraY=i;wall.paint();}assert(home.cards.cullingPasses===before,'reculling per movement');wall.cameraY=0;wall.paint();
  });
  await test('bottom poster actions and every menu row stay above the playback HUD at different zoom levels',async()=>{
   const original=[wall.cameraX,wall.cameraY,wall.zoom],card=wall.posters[0];wall.stopCameraMotion();
   try{
    for(const zoom of [.65,1,1.6]){
     wall.zoom=zoom;const hud=document.querySelector('.global-music-player').getBoundingClientRect();wall.cameraX=card.x+card.width/2-innerWidth/zoom/2;wall.cameraY=card.y+card.height-(hud.top+26)/zoom;wall.paint();
     // Let layout-generated pointer events settle before simulating a stationary hover.
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     home.hover.set(String(card.item.id));home.hover.entered=performance.now()-1000;home.tick(state());
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     assert(card.controlsInset>0,'occluded poster did not adapt');
     for(const button of[card.play,card.more]){const r=button.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);assert(r.bottom<hud.top-12,'poster button behind HUD');assert(hit?.closest('button')===button,'poster button hit target blocked '+JSON.stringify({zoom,rect:r.toJSON(),hit:hit?.outerHTML.slice(0,220),visibility:getComputedStyle(card.actions).visibility}));}
     await home.openActions(card);const menu=document.querySelector('.music-track-menu').getBoundingClientRect();assert(menu.bottom<=hud.top-11&&menu.top>=11,'menu outside safe viewport');
     for(const button of document.querySelectorAll('.music-track-menu button')){const r=button.getBoundingClientRect();assert(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===button,'menu row blocked');}F.trackMenu.close();
     wall.cameraY+=240/zoom;wall.paint();home.tick(state());assert(card.controlsInset===0,'controls did not return when clear');
    }
   }finally{F.trackMenu.close();home.hover.set(null);[wall.cameraX,wall.cameraY,wall.zoom]=original;wall.paint();}
  });
  F.spaces.play();return{passed:passed.length,failed,contracts:passed};
 };
})();
