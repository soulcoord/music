(() => {
 const F=Folia,assert=(ok,message)=>{if(!ok)throw Error(message);};
 window.runFoliaCompositionQA=async()=>{
  const passed=[],failed=[],metrics={},test=async(name,run)=>{try{await run();passed.push(name);}catch(error){failed.push(name+' — '+error.message);}};
  const items=await prepareFoliaHomeQA(true),wall=F.library.wall,home=wall.home,world=home.cards,state=()=>({...F.runtime.state,now:performance.now(),dt:1/60,reduced:false});
  const show=count=>{wall.setItems(items.slice(0,count));wall.stopCameraMotion();home.tick(state());};
  await test('one real song produces exactly one real poster without generated copies',()=>{
   wall.zoom=1;for(const n of[0,1,3,4,5,9,14,17,40]){show(n);assert(wall.posters.length===n&&world.natural.slots.length===n,'source count');assert(wall.world.querySelectorAll('.wall-poster').length===n,'extra poster copies');assert(new Set(wall.posters.map(c=>c.item.id)).size===n,'duplicate identities');assert(wall.zoom===1,'library size changed zoom');assert(wall.posters.every(c=>c.width<=380&&c.height<=380),'oversized tile');}
  });
  await test('natural placement joins shared edges without an enclosing rectangle',()=>{
   show(40);const g=world.natural,b=g.bounds(),area=g.slots.reduce((n,s)=>n+s.colSpan*s.rowSpan,0);assert(area<b.width*b.height,'forced rectangular wall');let shared=false;
   for(const a of wall.posters)for(const c of wall.posters)if(a.slot.col+a.slot.colSpan===c.slot.col&&Math.max(a.y,c.y)<Math.min(a.y+a.height,c.y+c.height)){assert(Math.abs(a.x+a.width-c.x)<.001,'broken shared edge');shared=true;}assert(shared,'no connected neighbours');
  });
  await test('camera stays near actual posters with a small edge buffer and settles back on release',()=>{
   show(14);const b=wall.getCameraBounds();assert(Object.values(b).every(Number.isFinite),'unbounded camera');
   for(const p of[{x:-1e5,y:2e5},{x:3e5,y:-4e5}]){const actual=wall.constrainCamera(p.x,p.y,true);assert(actual.x>=b.minCameraX-innerWidth*.051/wall.zoom&&actual.x<=b.maxCameraX+innerWidth*.051/wall.zoom&&actual.y>=b.minCameraY-innerHeight*.051/wall.zoom&&actual.y<=b.maxCameraY+innerHeight*.051/wall.zoom,'excessive empty travel');wall.cameraX=actual.x;wall.cameraY=actual.y;wall.paint();wall.springBack();wall.advanceCamera(performance.now()+2000);wall.stopCameraMotion();wall.paint();assert(wall.cameraX>=b.minCameraX-.5&&wall.cameraX<=b.maxCameraX+.5&&wall.cameraY>=b.minCameraY-.5&&wall.cameraY<=b.maxCameraY+.5,'release stayed outside');assert(world.visible.size>0,'all posters left the viewport');assert(wall.world.querySelectorAll('.wall-poster').length===14,'wall grew copies');}
  });
  await test('zoom is independent of the song count and retains the chosen scale',()=>{
   show(14);wall.zoom=.8;wall.zoomAt(0,300,200);wall.stopCameraMotion();assert(Math.abs(wall.zoom-.8)<.001,'content cover floor');show(1);assert(Math.abs(wall.zoom-.8)<.001,'auto fit to one song');wall.zoom=1;
  });
  await test('empty library has a complete stage and import/search but no leftover lyrics or posters',()=>{
   show(0);assert(!home.empty.hidden&&home.empty.querySelectorAll('button').length===2,'empty actions');assert(home.lyrics.root.hidden&&home.stage.ghost.hidden,'empty content leak');assert(!wall.root.querySelector('.wall-seam,.wall-info,.home-info-strip'),'removed toolbar returned');
  });
  await test('random arrangement stays fixed while panning and history restores its exact slots',()=>{
   show(14);const original=wall.items,layout=JSON.stringify(world.natural.snapshot());wall.zoom=.9;const saved=wall.constrainCamera(123,-321);wall.cameraX=saved.x;wall.cameraY=saved.y;wall.paint();const hud=home.player.root.getBoundingClientRect().toJSON();
   for(const p of[[1200,-900],[-4500,3800]]){const c=wall.constrainCamera(...p);wall.cameraX=c.x;wall.cameraY=c.y;wall.paint();assert(JSON.stringify(world.natural.snapshot())===layout,'layout shuffled on drag');}wall.cameraX=saved.x;wall.cameraY=saved.y;
   wall.setItems(original.slice(0,5),{remember:true,title:'Nested'});home.transitions.finish();wall.back();home.transitions.finish();assert(wall.items===original&&JSON.stringify(world.natural.snapshot())===layout,'history lost arrangement');assert(wall.cameraX===saved.x&&wall.cameraY===saved.y&&wall.zoom===.9,'history lost camera');assert(JSON.stringify(hud)===JSON.stringify(home.player.root.getBoundingClientRect().toJSON()),'HUD moved');
  });
  await test('shuffle changes only actual poster placement and retains all data identities',()=>{
   show(14);const refs=wall.posters.map(c=>c.node),before=JSON.stringify(world.natural.snapshot());world.reflowBlock(0);assert(JSON.stringify(world.natural.snapshot())!==before,'shuffle unchanged');assert(wall.posters.every((c,i)=>c.node===refs[i]),'shuffle rebuilt posters');assert(wall.world.querySelectorAll('.wall-poster').length===14,'shuffle duplicated songs');for(const c of wall.posters)c.reflowAnimation?.cancel();
  });
  await test('five thousand actual songs use local culling with no generated extension',()=>{
   const bulk=Array.from({length:5000},(_,i)=>({...items[i%items.length],id:'natural-large-'+i}));wall.setItems(bulk);wall.cameraX=-720;wall.cameraY=-450;wall.paint();home.tick(state());assert(wall.posters.length===5000&&wall.world.querySelectorAll('.wall-poster').length===5000,'manufactured content');assert(world.updatedCards<140&&world.natural.lastVisitedCells<300,'full-library projection');metrics.largeWall={items:5000,updatedCards:world.updatedCards,visitedCells:world.natural.lastVisitedCells};show(14);
  });
  F.spaces.play();return{passed:passed.length,failed,contracts:passed,metrics};
 };
})();
