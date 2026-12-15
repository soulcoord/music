(() => {
 const F=Folia;
 class CardWorld {
  constructor(home){this.home=home;this.wall=home.wall;this.geometry=new F.WallGeometry();this.natural=new F.NaturalWallGeometry();this.visible=new Set();this.blockPlates=new Map();this.visibleBlocks=new Set();}
  get naturalEnabled(){return this.wall.options.label==='BRAVAIS'&&!this.forceFinite&&!this.wall.root.classList.contains('wall-grid');}
  snapshot(){return this.naturalEnabled?this.natural.snapshot():this.geometry.snapshot();}
  restore(snapshot){if(snapshot.kind==='natural')this.natural.restore(snapshot);else this.geometry.restore(snapshot);}
  configureGeometry(width){
   const g=this.geometry,balanced=width>=650&&this.wall.posters.length>8,capacity=balanced?4:8,cells=balanced?6:4,changed=g.blockCapacity!==capacity||g.blockCellColumns!==cells;
   g.blockCapacity=capacity;g.blockCellColumns=cells;g.balancedRows=balanced;if(changed)g.reconcile(this.wall.posters.map(card=>card.item),true);
   const height=this.wall.root.clientHeight||innerHeight,count=Math.ceil(this.wall.posters.length/capacity);g.configuredBlockColumns=balanced?F.clamp(Math.round(Math.sqrt(count*(width/height)/1.5)),2,6):width<650?1:width>1900?3:2;g.configureColumns();
  }
  reconcile(preserve=false){
   const items=this.wall.posters.map(card=>card.item);
   if(this.naturalEnabled){this.natural.reconcile(items);this.visible.clear();this.projectionKey='';this.wall.posters.forEach((card,index)=>{card.slot=this.natural.slots[index];card.visible=false;card.slotNode.style.visibility='hidden';card.slotNode.dataset.rank=index;});return;}
   this.configureGeometry(this.wall.root.clientWidth||innerWidth);this.geometry.reconcile(items,preserve);
   this.visible.clear();this.projectionKey='';
   this.wall.posters.forEach((card,index)=>{card.slot=this.geometry.slots[index];card.slotNode.dataset.rank=index;card.slotNode.style.visibility='hidden';card.visible=false;});
  }
  layout(){
   const wall=this.wall,width=wall.root.clientWidth||innerWidth,height=wall.root.clientHeight||innerHeight;this.geometry.wallSeam.size=0;this.geometry.tileGap=0;
   const hud=this.home.player?.root,hudTop=hud&&!hud.hidden?hud.offsetTop:height;
   this.viewport={width,height,insets:{left:0,right:0,top:0,bottom:0}};this.available={top:0,bottom:height,height,hudTop};this.configureGeometry(width);
   if(this.naturalEnabled){
    this.cell=width<650?112:190;this.cellHeight=this.cell;this.coverZoom=.55;this.finiteWall=false;this.origin={x:0,y:0};this.bounds=this.natural.bounds(this.cell);
    this.natural.reconcile(wall.posters.map(card=>card.item));this.bounds=this.natural.bounds(this.cell);
    const entering=this.lastLayout!=='natural';if(entering&&wall.posters.length){wall.zoom=1;wall.cameraX=this.bounds.centerX-width/2;wall.cameraY=this.bounds.centerY-height/2;this.lastLayout='natural';}
    wall.posters.forEach((card,index)=>{card.slot=this.natural.slots[index];this.position(card,!entering&&this.home.transitions.phase!=='idle');});for(const plate of this.blockPlates.values())plate.style.visibility='hidden';
    wall.columns=Math.max(1,Math.round(Math.sqrt(wall.posters.length)));this.projectionKey='';this.project();return;
   }
   if(this.lastLayout==='natural'){this.geometry.reconcile(wall.posters.map(card=>card.item),false);wall.posters.forEach((card,index)=>card.slot=this.geometry.slots[index]);}this.lastLayout='finite';
   const g=this.geometry,finite=g.blocks.length<=g.blockColumns,slots=g.slots,minCol=finite&&slots.length?Math.min(...slots.map(s=>s.col)):0,maxCol=finite&&slots.length?Math.max(...slots.map(s=>s.col+s.colSpan)):g.columns,columns=Math.max(1,maxCol-minCol),rows=Math.max(1,Math.min(4,g.rowCount));
   this.cell=width<650?128:136;this.cellHeight=this.cell;this.finiteWall=finite;
   const pitch=this.cell+g.tileGap,worldWidth=columns*pitch-g.tileGap,worldHeight=Math.max(1,g.rowCount*pitch-g.tileGap);
   this.coverZoom=slots.length?Math.max(width/worldWidth,height/worldHeight):1;
   const frameKey=[width,height,g.columns,g.rowCount,columns,wall.posters.length].join('|'),reframe=frameKey!==this.frameKey;
   if(reframe){this.frameKey=frameKey;wall.stopCameraMotion();wall.zoom=Math.max(1,this.coverZoom)*1.06;wall.cameraX=(worldWidth-width/wall.zoom)/2;wall.cameraY=finite?(worldHeight-height/wall.zoom)/2:0;}
   this.origin={x:-minCol*pitch,y:0};wall.columns=g.columns;
   this.bounds={x:0,y:0,width:worldWidth,height:worldHeight};
   for(const card of wall.posters){
    this.position(card,reframe&&this.home.transitions.phase!=='idle');
   }
   this.syncBlockPlates();
   this.projectionKey='';this.project();
  }
  position(card,animate=false){
   if(!animate){card.reflowAnimation?.cancel();card.reflowAnimation=null;}
   const previous={x:card.x,y:card.y,width:card.width,height:card.height},rect=(this.naturalEnabled?this.natural:this.geometry).slotToRect(card.slot,this.cell,this.cellHeight);
   Object.assign(card,{x:rect.x+this.origin.x,y:rect.y+this.origin.y,width:rect.width,height:rect.height});
   Object.assign(card.slotNode.style,{left:card.x+'px',top:card.y+'px',width:card.width+'px',height:card.height+'px'});
   if(animate&&card.visible&&!F.runtime?.reduced){card.reflowAnimation?.cancel();card.reflowAnimation=card.slotNode.animate([{transform:`translate(${previous.x-card.x}px,${previous.y-card.y}px) scale(${previous.width/card.width},${previous.height/card.height})`},{transform:'none'}],{duration:420,easing:'cubic-bezier(.22,.68,.2,1)'});}
  }
  syncBlockPlates(only){
   const active=new Set();for(const block of only||this.geometry.blocks){
    active.add(block.id);let plate=this.blockPlates.get(block.id);if(!plate){plate=F.el('div',{class:'wall-block-plate','aria-hidden':'true'},this.wall.world);plate.style.visibility='hidden';this.blockPlates.set(block.id,plate);}
    const rect=this.geometry.slotToRect(block,this.cell,this.cellHeight),art=this.wall.posters[block.startRank??block.id*8]?.artworkCSS||'';
    Object.assign(plate.style,{left:this.origin.x+rect.x+'px',top:this.origin.y+rect.y+'px',width:rect.width+'px',height:rect.height+'px'});plate.style.setProperty('--plate-art',art);
   }
   if(!only)for(const[id,plate]of this.blockPlates)if(!active.has(id)){plate.remove();this.blockPlates.delete(id);}
  }
  reflowBlock(id,template){
   if(this.naturalEnabled){this.natural.seed++;this.natural.reconcile(this.wall.posters.map(card=>card.item),true);this.wall.posters.forEach((card,index)=>{card.slot=this.natural.slots[index];this.position(card,true);});this.bounds=this.natural.bounds(this.cell);this.projectionKey='';this.project();return this.natural.slots;}
   const slots=this.geometry.reflowBlock(id,template);for(const slot of slots){const card=this.wall.posters[slot.rank];if(card)this.position(card,true);}
   this.wall.root.dataset.reflowBlocks=slots.length?String(id):'';this.projectionKey='';this.project();return slots;
  }
  moveSeam(row){
   const blocks=this.geometry.moveSeam(row);for(const block of blocks)for(const slot of block.slots.slice(0,block.activeCount)){const card=this.wall.posters[slot.rank];if(card)this.position(card,true);}
   this.syncBlockPlates(blocks);this.wall.root.dataset.reflowBlocks=blocks.map(block=>block.id).join(',');this.projectionKey='';this.project();return blocks;
  }
  project(){
   const wall=this.wall,viewport=this.viewport;if(!viewport)return;
   const grid=wall.root.classList.contains('wall-grid'),key=[wall.cameraX,wall.cameraY,wall.zoom,grid,wall.root.scrollTop,viewport.width,viewport.height].join('|');
   if(key===this.projectionKey)return;const force=!this.projectionKey;this.projectionKey=key;
   const view={x:wall.cameraX-this.origin.x,y:wall.cameraY-this.origin.y,width:viewport.width/wall.zoom,height:viewport.height/wall.zoom},window=this.cullWindow;
   const recull=force||this.cullMode!==grid||!window||window.zoom!==wall.zoom||grid||view.x<window.left||view.x+view.width>window.right||view.y<window.top||view.y+view.height>window.bottom;
   let ranks=this.cachedRanks;
   if(grid){
    const columns=viewport.width<650?2:Math.max(1,Math.floor((viewport.width-78)/182)),rowHeight=252,first=Math.max(0,Math.floor(wall.root.scrollTop/rowHeight)-2)*columns,
     end=Math.min(wall.posters.length,first+(Math.ceil(viewport.height/rowHeight)+5)*columns);ranks=new Set();for(let i=first;i<end;i++)ranks.add(i);
   }else if(recull){ranks=(this.naturalEnabled?this.natural:this.geometry).query(view,this.cell,2,this.cellHeight);const margin=Math.min(this.cell+this.geometry.tileGap,this.cellHeight+this.geometry.tileGap)*1.25;this.cullWindow={left:view.x-margin,right:view.x+view.width+margin,top:view.y-margin,bottom:view.y+view.height+margin,zoom:wall.zoom};}
   if(recull){this.cullMode=grid;this.cachedRanks=ranks;this.cullingPasses=(this.cullingPasses||0)+1;}
   const anchor=this.depthAnchor,refreshDepth=force||recull||!anchor||anchor.zoom!==wall.zoom||Math.hypot(wall.cameraX-anchor.x,wall.cameraY-anchor.y)>=this.cell*.2;
   if(!recull&&!refreshDepth)return;
   this.depthAnchor={x:wall.cameraX,y:wall.cameraY,zoom:wall.zoom};this.depthPasses=(this.depthPasses||0)+1;
   const next=new Set(),visibleBlocks=new Set();
   for(const rank of ranks){const card=wall.posters[rank];if(!card)continue;next.add(card);
    visibleBlocks.add(card.slot.blockId);if(!card.visible){card.visible=true;card.slotNode.style.visibility='';}
    const centerX=(card.x+card.width/2-wall.cameraX)*wall.zoom,centerY=(card.y+card.height/2-wall.cameraY)*wall.zoom;
    card.projection=F.DepthProjector.resolve({centerX,centerY},viewport,this.home.settings);
    const band=grid?'near':card.projection.band;if(card.depthBand!==band){card.depthBand=band;card.node.dataset.depth=band;}
   }
   for(const card of this.visible)if(!next.has(card)){card.visible=false;card.slotNode.style.visibility='hidden';}
   this.visible=next;
   for(const id of visibleBlocks){const plate=this.blockPlates.get(id);if(plate)plate.style.visibility='';}
   for(const id of this.visibleBlocks)if(!visibleBlocks.has(id)){const plate=this.blockPlates.get(id);if(plate)plate.style.visibility='hidden';}this.visibleBlocks=visibleBlocks;
  }
  focusTarget(card){
   const {wall}=this,insets=this.viewport.insets,bounds=wall.getCameraBounds(),cx=(insets.left+(this.viewport.width-insets.left-insets.right)/2)/wall.zoom,cy=(insets.top+(this.viewport.height-insets.top-insets.bottom)/2)/wall.zoom;
   return{x:F.clamp(card.x+card.width/2-cx,bounds.minCameraX,bounds.maxCameraX),y:F.clamp(card.y+card.height/2-cy,bounds.minCameraY,bounds.maxCameraY)};
  }
  setPanning(active){
   if(!active)return;
   for(const card of this.visible){card.presentation={z:0,scale:1};card.lift.snap(0);card.imageX.snap(0);card.imageY.snap(0);card.attention.snap(1);card.pointerX=card.pointerY=0;
    card.node.style.transform='none';card.art.style.transform='scale(1.015)';card.node.classList.remove('is-hovered','is-focused','reveal-shade','reveal-title','reveal-artist','reveal-actions');card.play.tabIndex=card.more.tabIndex=-1;
   }
  }
  placeControls(attention){
   const active=new Set([attention.hovered,attention.selected].filter(Boolean));
   for(const card of this.controlCards||[])if(!active.has(card)){card.node.style.removeProperty('--card-controls-inset');card.controlsInset=0;}
   this.controlCards=active;if(!active.size)return;
   const safe=this.home.controlBounds();
   for(const card of active){
    const rect=card.node.getBoundingClientRect(),scale=rect.height/card.height;
    const inset=Math.ceil(F.clamp((rect.bottom-safe.bottom)/Math.max(.01,scale),0,Math.max(0,card.height-54)));
    if(inset!==card.controlsInset){card.controlsInset=inset;card.node.style.setProperty('--card-controls-inset',inset+'px');}
   }
  }
  tick(state,attention){
   this.project();const reduced=state.reduced,grid=this.wall.root.classList.contains('wall-grid');this.updatedCards=0;
   for(const card of this.visible){
    if(attention.panning){card.node.style.opacity=String(grid?1:card.projection.opacity);continue;}
    this.updatedCards++;const hover=attention.hovered===card,selected=card.selected,focus=hover||selected,target=selected?1:(hover?.86:0);
    const lift=reduced?card.lift.snap(0):card.lift.step(target,state.dt,180,23),targetAttention=attention.attention&&!focus?.78:1,
     dim=reduced?card.attention.snap(targetAttention):card.attention.step(targetAttention,state.dt,90,20);
    const z=selected?42:32,expansion=selected?.03:.028;card.presentation={z:grid?0:lift*z,scale:1+lift*expansion};
    card.node.style.transform=`translate3d(0,${-lift*3}px,${grid?0:lift*z}px) scale(${1+lift*expansion})`;
    card.node.style.opacity=String((grid?1:card.projection.opacity)*dim);card.slotNode.style.zIndex=selected?'22':hover?'20':card.playing?'2':'1';
    card.node.classList.toggle('is-hovered',hover);card.node.classList.toggle('is-focused',selected);
    const dwell=hover?state.now-this.home.hover.entered:selected?1000:0;
    for(const[stage,delay]of[['shade',80],['title',140],['artist',200],['actions',280]])card.node.classList.toggle('reveal-'+stage,dwell>=delay);
    card.play.tabIndex=card.more.tabIndex=dwell>=280?0:-1;
    const px=reduced?0:card.imageX.step(hover?card.pointerX*-8:0,state.dt,140,22),py=reduced?0:card.imageY.step(hover?card.pointerY*-8:0,state.dt,140,22);
    card.art.style.transform=`translate(${px}px,${py}px) scale(${1.015+lift*.02})`;
    if(card.playing&&!this.home.transitions.pending?.has(card)){card.edge.style.transform=`scaleX(${state.duration?F.clamp(state.time/state.duration):0})`;const glyph=state.paused?'▶':'Ⅱ';if(card.play.textContent!==glyph)card.play.textContent=glyph;card.play.setAttribute('aria-label',(state.paused?'播放 ':'暫停 ')+card.item.title);}
   }
   this.placeControls(attention);
  }
 }
 F.CardWorld=CardWorld;
})();
