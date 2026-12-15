/* Browser contracts for persistent cards, attention and collection navigation. */
(() => {
 const F=Folia,assert=(value,message)=>{if(!value)throw Error(message);};
 function cover(index){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=420;const c=canvas.getContext('2d');
   const palette=[['#c05d43','#132b35'],['#557e8a','#16222e'],['#d5b883','#62634d'],['#b6b4c9','#303345'],['#d26f65','#502e45'],['#7e9b8b','#182f32']][index%6];
  c.fillStyle=palette[1];c.fillRect(0,0,420,420);c.fillStyle=palette[0];c.beginPath();c.ellipse(210+(index%3-1)*55,195,150,200,index*.48,0,Math.PI*2);c.fill();
  c.strokeStyle='#ffffff55';c.lineWidth=1;for(let j=0;j<9;j++){c.beginPath();c.arc(210,210,40+j*19,index*.3,index*.3+Math.PI*1.6);c.stroke();}
  c.fillStyle='#f4eee3';c.font='12px sans-serif';c.fillText('F O L I A   /   S T U D I O   S E S S I O N S',27,352);
  return canvas.toDataURL('image/jpeg',.85);
 }
 window.prepareFoliaHomeQA=async(idle=false)=>{
  await F.spaces.libraryWall();const wall=F.library.wall;wall.autofocus=false;
  const titles=['After Hours','空白的輪廓','Blue / Dawn','Slow Motion','昨日の庭','Still Here'];
  const kinds=['song','album','artist','playlist'];
  const items=Array.from({length:40},(_,index)=>({id:'home-qa-'+index,kind:kinds[index%4],title:titles[index%6],sub:index%4===0?'Folia Ensemble':'Studio Sessions · 12 tracks',art:cover(index),songs:[],track:index===0?F.runtime.track:{id:'home-track-'+index}}));
  // The hero is a track so that the thin Now Playing edge can be inspected.
  items[0].kind='song';wall.setItems(items,{title:'Your collection'});wall.history=[];wall.focus(items[0].id,true);
  wall.cameraX=wall.target.x;wall.cameraY=wall.target.y;wall.stopCameraMotion();wall.updatePlaying(F.runtime.track?.id);wall.paint();
  if(idle){wall.selected=wall.expanded=null;const world=wall.home.cards,bounds=world.naturalEnabled?world.natural.bounds(world.cell):null,position=bounds?{x:bounds.centerX-innerWidth/wall.zoom/2,y:bounds.centerY-innerHeight/wall.zoom/2}:wall.constrainCamera(0,0);wall.cameraX=position.x;wall.cameraY=position.y;wall.hovered=null;wall.home.hover.set(null);for(const card of wall.posters){card.selected=false;card.node.classList.remove('wall-selected','wall-expanded');card.lift.snap(0);}wall.paint();wall.updateInfo();}
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));wall.stopCameraMotion();wall.layout();
  return items;
 };
 window.runFoliaHomeQA=async()=>{
  const passed=[],failed=[],metrics={},test=(name,run)=>{try{run();passed.push(name);}catch(error){failed.push(name+' — '+error.message);}};
  F.library.wall.home.cards.forceFinite=true;await foliaQAFixture();await prepareFoliaHomeQA();const wall=F.library.wall,home=wall.home,state=()=>({...F.runtime.state,now:performance.now(),dt:1/60,reduced:false});
  test('depth changes presentation without changing idle geometry',()=>{
   const viewport={width:1440,height:900},center=F.DepthProjector.resolve({centerX:720,centerY:450},viewport),edge=F.DepthProjector.resolve({centerX:0,centerY:0},viewport);
   assert(center.scale===1&&edge.scale===1,'distance shrinks footprint');assert(center.band==='near'&&edge.band==='far'&&edge.opacity===.68,'depth presentation');assert(!F.DepthProjector.bias,'random geometry bias survived');
   const idle=[...home.cards.visible].find(card=>!card.selected&&!card.playing);home.tick(state());const matrix=new DOMMatrix(getComputedStyle(idle.node).transform);assert(matrix.m11===1&&matrix.m22===1&&matrix.m41===0&&matrix.m42===0&&matrix.m43===0,'idle transform');
   assert(getComputedStyle(idle.title).opacity==='0','idle metadata visible');assert(getComputedStyle(idle.body).borderRadius==='0px'&&getComputedStyle(idle.body).boxShadow==='none','idle card styling');
  });
  test('one stage environment owns atmosphere, with independent lyrics behind cards',()=>{
   home.tick(state());assert(home.lyrics.root.textContent.includes('I love you'),'missing playing lyrics');
   const z=node=>+getComputedStyle(node).zIndex;
   assert(z(home.ambient.root)<z(home.lyrics.root)&&z(home.lyrics.root)<z(wall.world)&&z(wall.world)<z(home.chrome),'layer order');assert(!wall.root.querySelector('.home-wall-fog,.home-wall-grain'),'legacy atmosphere remains');
   assert(!wall.world.contains(home.lyrics.root),'lyrics inside cards');
  });
  test('attention reveals shade, title, artist and actions in separate stages without fetching',()=>{
   const card=wall.posters[1],selected=wall.posters[0];let fetched=0;const original=window.fetch;window.fetch=(...args)=>{fetched++;return original(...args);};
   try{
    card.node.dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));const at=home.hover.entered;
    home.tick({...state(),now:at+100});assert(card.node.classList.contains('reveal-shade')&&!card.node.classList.contains('reveal-title'),'shade dwell');
    home.tick({...state(),now:at+160});assert(card.node.classList.contains('reveal-title')&&!card.node.classList.contains('reveal-artist'),'title dwell');
    home.tick({...state(),now:at+220});assert(card.node.classList.contains('reveal-artist')&&!card.node.classList.contains('reveal-actions'),'artist dwell');
    home.tick({...state(),now:at+300});assert(card.node.classList.contains('reveal-actions')&&card.play.tabIndex===0,'actions dwell');
    assert(+wall.posters[2].node.style.opacity<wall.posters[2].projection.opacity,'neighbors did not recede');assert(fetched===0,'hover fetched content');
    card.node.dispatchEvent(new PointerEvent('pointerout',{bubbles:true,pointerType:'mouse'}));home.tick(state());assert(home.hover.hovered===null,'hover did not clear');
   }finally{window.fetch=original;home.hover.set(null);}
  });
  test('full bleed cover is default for tracks and collections, playing card has a thin progress edge',()=>{
   const hero=wall.posters[0],collection=wall.posters[3];home.tick({...state(),time:15,duration:30});
   assert(hero.node.dataset.cardStyle==='cover'&&collection.node.dataset.cardStyle==='cover','cover default');assert(hero.playing,'playing identity');
   assert(hero.edge.style.transform==='scaleX(0.5)'&&parseFloat(getComputedStyle(hero.edge).height)===2,'progress edge');
   wall.updatePlaying(undefined);assert(wall.posters.every(card=>!card.playing),'undefined track marked playing');wall.updatePlaying(F.runtime.track.id);
  });
  test('full-bleed artwork is default and complete cover is a separate persistent appearance option',()=>{
   for(const card of wall.posters){
    assert(card.cover instanceof HTMLImageElement&&getComputedStyle(card.cover).objectFit==='cover','not full bleed');
    assert(card.cover.getAttribute('src')===card.item.art,'wrong artwork');assert(getComputedStyle(card.art).filter==='none','blurred default');
    assert(card.cover.parentElement===card.body&&card.cover.style.transform==='','foreground inherits artwork parallax');
   }
   assert(wall.posters.some(card=>card.width>card.height)&&wall.posters.some(card=>card.height>card.width),'missing aspect fixtures');
   const select=wall.menu.querySelector('select[aria-label="封面顯示"]');select.value='contain';select.dispatchEvent(new Event('change'));assert(getComputedStyle(wall.posters[0].cover).objectFit==='contain','contain option');select.value='cover';select.dispatchEvent(new Event('change'));
  });
  test('first activation selects, second activation opens; artwork swaps at flip midpoint on the same node',()=>{
   const originalOpen=wall.options.open,item=wall.posters[3].item,node=wall.posters[0].node,slotNode=wall.posters[0].slotNode,oldSlot=wall.posters[0].slot,rect=slotNode.style.cssText,oldTitle=wall.posters[0].title.textContent;
   wall.options.open=()=>wall.setItems([{id:'nested',kind:'song',title:'Inside the album',sub:'One track',songs:[]}],{remember:true,title:item.title});
   try{
    wall.activate(item.id);assert(wall.home.transitions.phase==='idle'&&wall.selected===String(item.id),'first tap opened');
    wall.activate(item.id);assert(wall.home.transitions.phase==='outgoing','second tap did not open');
    const at=home.transitions.started;home.transitions.tick(at+200);assert(wall.posters[0].title.textContent===oldTitle&&wall.posters[0].node===node,'old artwork removed too early');
    home.transitions.tick(at+home.transitions.plan.entries.get(0).midpoint+1);assert(wall.posters[0].title.textContent==='Inside the album'&&wall.posters[0].node===node,'midpoint recreated card');assert(wall.posters[0].slotNode===slotNode&&wall.posters[0].slot===oldSlot,'slot identity changed');assert(home.cards.geometry.columns===4&&Math.abs(parseFloat(slotNode.style.left)-wall.posters[0].x)<.01,'sparse geometry did not reframe');
    home.transitions.tick(at+home.transitions.plan.duration+30);assert(home.transitions.phase==='idle'&&!wall.root.hasAttribute('aria-busy'),'unfinished flip');
    assert(wall.back(),'history missing');home.transitions.finish();assert(wall.items.length===40&&wall.selected===String(item.id),'history not restored');
   }finally{wall.options.open=originalOpen;home.transitions.finish();}
  });
  test('filter, grid and appearance changes retain camera navigation and card identities',()=>{
   const node=wall.posters[0].node;wall.render('After Hours');assert(wall.posters.length===7,'wall filter');wall.render();assert(wall.posters[0].node===node,'filter replaced retained item');
   wall.root.classList.add('wall-grid');wall.layout();home.tick(state());assert(wall.world.style.transform==='none'&&getComputedStyle(wall.world).display==='grid','grid fallback');wall.root.classList.remove('wall-grid');
   const select=wall.menu.querySelector('select[aria-label="Track cards"]');select.value='polaroid';select.dispatchEvent(new Event('change'));assert(wall.posters[0].node.dataset.cardStyle==='polaroid','appearance not applied');select.value='cover';select.dispatchEvent(new Event('change'));wall.layout();
  });
  test('integer spans tessellate with exact seams and no overlapping occupancy',()=>{
   const geometry=home.cards.geometry,gap=geometry.tileGap,occupied=new Set();for(const slot of geometry.slots){const rect=geometry.slotToRect(slot,180);assert(rect.width===slot.colSpan*(180+gap)-gap&&rect.height===slot.rowSpan*(180+gap)-gap,'non-integer footprint');
    for(let y=slot.row;y<slot.row+slot.rowSpan;y++)for(let x=slot.col;x<slot.col+slot.colSpan;x++){const key=x+':'+y;assert(!occupied.has(key),'overlap');occupied.add(key);}}
   let sharedEdge=false;for(const a of geometry.slots)for(const b of geometry.slots)if(a.col+a.colSpan===b.col&&a.row===b.row){const ra=geometry.slotToRect(a),rb=geometry.slotToRect(b);assert(rb.x-ra.x-ra.width===gap,'tile gap');sharedEdge=true;}assert(sharedEdge,'adjacent fixture');
  });
  test('five thousand items update only viewport plus overscan and do not run per-frame filters',()=>{
   const original=wall.items,art=original[0].art;wall.setItems(Array.from({length:5000},(_,i)=>({id:'large-'+i,kind:'song',title:'Track '+i,sub:'Large library',art})));home.tick(state());
   assert(home.cards.updatedCards<120,'updated entire library');const examined=home.cards.geometry.lastVisitedCells;assert(examined<160,'queried entire occupancy grid');assert(home.cards.visible.size<120,'unbounded visible set');
   assert([...home.cards.visible].every(card=>!card.node.style.filter),'per-frame inline filter');metrics.largeWall={items:5000,updatedCards:home.cards.updatedCards,visitedCells:examined};
   wall.cameraY+=2000;wall.paint();home.tick(state());assert(home.cards.updatedCards<120&&home.cards.visible.size>0,'panning invalidated culling');
   wall.setItems(original);
  });
  test('wall has no context toolbar or reserved lane while playback retains viewport ownership',()=>{
   assert(!wall.root.querySelector('.wall-info,.wall-seam,.home-info-strip'),'wall toolbar remains');assert(home.cards.geometry.wallSeam.size===0,'reserved lane remains');
   assert(home.player.root.parentElement===home.chrome&&home.chrome.parentElement===wall.world.parentElement,'HUD ownership');
  });
  test('recomposition preserves all nodes and moves only slots in the affected block',()=>{
   const before=wall.posters.map(card=>({node:card.slotNode,rect:[card.x,card.y,card.width,card.height]})),block=home.cards.geometry.blocks[0],next='ABCD'[('ABCD'.indexOf(block.template)+1)%4];
   home.cards.reflowBlock(0,next);let changed=0;
   wall.posters.forEach((card,index)=>{assert(card.slotNode===before[index].node,'reflow replaced a node');const same=JSON.stringify([card.x,card.y,card.width,card.height])===JSON.stringify(before[index].rect);if(card.slot.blockId!==0)assert(same,'unrelated block moved');else if(!same)changed++;});assert(changed>0&&changed<=8,'block did not reflow');
   assert(wall.posters[0].plate.style.getPropertyValue('--plate-art')==='var(--poster-art)'&&wall.posters[0].slotNode.style.getPropertyValue('--poster-art').includes('data:image'),'plate not derived from artwork');
  });
  test('flip wave swaps each changed tile at its own midpoint while unchanged content stays still',()=>{
   const original=wall.items,next=original.map((item,index)=>index===0?item:{...item,title:'Wave '+index}),origin=[...home.cards.visible].find(card=>card.slot.rank>1),oldTitles=new Map(wall.posters.map(card=>[card.slot.rank,card.title.textContent]));
   wall.setItems(next,{remember:true,title:'Wave',originId:origin.item.id});const director=home.transitions,plan=director.plan,at=director.started;
   assert(plan.entries.get(origin.slot.rank).delay===0,'wrong origin');const unchanged=plan.entries.get(0),unchangedTransform=wall.posters[0].body.style.transform;
   director.tick(at+100);if(unchanged)assert(wall.posters[0].body.style.transform===unchangedTransform,'unchanged slot flipped');
   const delayed=[...plan.entries.values()].find(entry=>entry.changed&&entry.type==='content'&&entry.delay>20);assert(delayed,'no geometric wave');
   director.tick(at+211);assert(wall.posters[origin.slot.rank].title.textContent==='Wave '+origin.slot.rank,'origin did not swap');assert(delayed.card.title.textContent===oldTitles.get(delayed.rank),'distant tile swapped too early');
   director.tick(at+delayed.midpoint+1);assert(delayed.card.title.textContent==='Wave '+delayed.rank,'distant tile missed midpoint');director.tick(at+plan.duration+30);assert(director.phase==='idle','wave did not finish');
   wall.back();director.finish();assert(wall.items===original,'wave history not restored');
  });
  test('finite fallback zoom preserves real poster count, identities and uniform tile geometry',()=>{
   const refs=wall.posters.map(card=>card.node),slots=JSON.stringify(home.cards.geometry.slots),zoom=wall.zoom;
   for(const value of[.7,1,1.4]){wall.zoom=value;wall.paint();home.tick(state());assert(wall.world.querySelectorAll('.wall-poster').length===wall.items.length,'zoom generated copies');assert(wall.posters.every((card,i)=>card.node===refs[i]),'zoom replaced source nodes');assert(JSON.stringify(home.cards.geometry.slots)===slots&&home.cards.cell===home.cards.cellHeight,'zoom distorted tiles');}wall.zoom=zoom;wall.paint();
  });
  home.cards.forceFinite=false;wall.layout();F.spaces.play();return{passed:passed.length,failed,contracts:passed,metrics};
 };
 window.assertFoliaMicroGrid=()=>{
  const wall=F.library.wall,world=wall.home.cards;assert(world.naturalEnabled,'natural mobile wall');assert(Math.abs(world.cell-112)<.01,'mobile cell size');assert(wall.posters.every(card=>card.width<=258.01),'desktop giant tile on mobile');
  const button=wall.home.player.root.getBoundingClientRect();assert(button.left>=0&&button.right<=innerWidth+1,'HUD clipped');return{columns:4,cell:world.cell,maxTileWidth:Math.max(...wall.posters.map(card=>card.width))};
 };
})();
