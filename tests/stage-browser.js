/* Viewport material and sparse-library contracts, without mutating wall geometry. */
(() => {
 const F=Folia,assert=(ok,message)=>{if(!ok)throw Error(message);},wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 window.prepareFoliaSparseQA=async count=>{
  const items=await prepareFoliaHomeQA(true),wall=F.library.wall;wall.setItems(items.slice(0,count),{title:count+' tracks'});wall.selected=null;wall.home.hover.set(null);wall.stopCameraMotion();wall.layout();if(wall.home.cards.naturalEnabled){const b=wall.home.cards.natural.bounds(wall.home.cards.cell);wall.cameraX=b.centerX-innerWidth/wall.zoom/2;wall.cameraY=b.centerY-innerHeight/wall.zoom/2;wall.paint();}wall.home.tick({...F.runtime.state,now:performance.now(),dt:1/60});return count;
 };
 window.runFoliaStageQA=async()=>{
  const passed=[],failed=[],metrics={},test=async(name,run)=>{try{await run();passed.push(name);}catch(error){failed.push(name+' — '+error.message);}};
  await prepareFoliaHomeQA(true);const wall=F.library.wall,home=wall.home,stage=home.stage,items=wall.items;
  const state=()=>({...F.runtime.state,now:performance.now(),dt:1/60,reduced:false});
  await test('zero, three, four, five and dense libraries keep a full viewport stage including below HUD',async()=>{
   for(const count of[0,3,4,5,40]){wall.setItems(items.slice(0,count));home.tick(state());
    const root=wall.root.getBoundingClientRect(),r=stage.root.getBoundingClientRect(),hud=home.player.root.getBoundingClientRect();
    assert(r.left===root.left&&r.top===root.top&&r.width===root.width&&r.height===root.height,'content-sized backdrop '+count);
    assert(r.bottom>=hud.bottom&&r.left<=hud.left&&r.right>=hud.right,'background discontinuity at HUD');assert(stage.sparse===(count<8),'desktop sparse threshold');
    assert(stage.extents.width>=root.width*1.1&&stage.extents.height>=root.height*1.05,'minimum stage extents');
   }metrics.counts=[0,3,4,5,40];metrics.canvas=getComputedStyle(wall.root).backgroundColor;
  });
  await test('four edge color fields, soft fog and grain remain when content is empty',()=>{
   wall.setItems([]);home.tick(state());const frost=getComputedStyle(stage.frost),vignette=getComputedStyle(stage.vignette),grain=getComputedStyle(stage.grain);
   assert((frost.backgroundImage.match(/radial-gradient/g)||[]).length===4,'missing edge fields');assert(parseFloat(frost.opacity)>.7&&frost.filter.includes('56px'),'weak/incomplete frost');
   assert(vignette.backgroundImage.includes('radial-gradient')&&grain.backgroundImage!=='none'&&+grain.opacity>=.03,'missing material');assert(getComputedStyle(stage.root).display!=='none','empty library hides stage');
  });
  await test('ghost mosaic is inert decoration with no metadata, controls or slots',()=>{
   wall.setItems(items.slice(0,3));home.tick(state());assert(stage.ghost.inert&&stage.ghost.getAttribute('aria-hidden')==='true','ghost accessibility');
   assert(getComputedStyle(stage.ghost).pointerEvents==='none','ghost receives pointer');assert([...stage.ghost.children].every(field=>field.children.length===16),'ghost plate budget');assert(getComputedStyle(stage.ghost.firstElementChild).display!=='grid','visible ghost grid');
   assert(!stage.ghost.querySelector('button,input,article,.wall-slot,.wall-copy,[tabindex]')&&!stage.ghost.textContent.trim(),'ghost resembles content');
   assert(stage.ghost.parentElement===wall.world.parentElement&&+getComputedStyle(stage.ghost).zIndex<+getComputedStyle(wall.world).zIndex,'ghost ownership/order');
  });
  await test('playing and selected artwork dissolve with retained outgoing material and bounded layers',async()=>{
   wall.selected=null;home.tick(state());await wait(30);stage.tick({...state(),now:performance.now()+1000});const previous=stage.current.source;
   wall.selected=String(items[1].id);home.tick(state());await wait(80);assert(stage.current.source!==previous,'selected artwork ignored');assert(stage.outgoing,'old artwork removed');
   stage.tick({...state(),now:stage.started+450});assert(Math.abs(+stage.current.host.style.opacity-.5)<.01,'no midpoint dissolve');assert(stage.outgoing.host.style.opacity==='1','dark crossfade dip');
   const mixture=stage.current;stage.commit(previous);assert(stage.current!==mixture&&stage.artwork.children.length===2&&stage.ghost.children.length===2,'unbounded interrupted dissolve');
   stage.tick({...state(),now:stage.started+1000});assert(!stage.outgoing&&stage.artwork.children.length===1,'outgoing not removed');
   wall.selected=null;home.tick(state());assert(stage.key.startsWith('playing:'),'playing artwork ignored');
  });
  await test('sparse toggle changes only material, retaining tile rectangles, seam and HUD ownership',()=>{
   wall.setItems(items.slice(0,3));home.tick(state());const cards=wall.posters.map(card=>({node:card.slotNode,rect:card.slotNode.getBoundingClientRect().toJSON()})),seam=home.cards.geometry.wallSeam.size;
   stage.tick(state());home.root.classList.remove('home-sparse');const rects=wall.posters.map(card=>card.slotNode.getBoundingClientRect().toJSON());
   rects.forEach((rect,i)=>assert(JSON.stringify(rect)===JSON.stringify(cards[i].rect),'sparse style caused reflow'));assert(JSON.stringify(seam)===JSON.stringify(home.cards.geometry.wallSeam.size),'seam moved');
   assert(stage.root.getAnimations({subtree:true}).every(animation=>animation.effect.getKeyframes().every(frame=>!frame.width&&!frame.height)),'geometry animated');assert(home.player.root.closest('.wall-world')===null,'HUD reparented');stage.sparse=undefined;stage.tick(state());
  });
  await test('reduced motion settles material immediately without changing layout',()=>{
   stage.commit(stage.current.source,true);stage.tick({...state(),reduced:true});assert(!stage.outgoing&&stage.current.host.style.opacity==='1','reduced dissolve');assert(wall.items.length===3,'reduced mode changed contents');
  });
  F.spaces.play();return{passed:passed.length,failed,contracts:passed,metrics};
 };
})();
