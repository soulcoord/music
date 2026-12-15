/* WALL — one spatial interaction model for library collections and the queue. */
(() => {
 const F=Folia,{el,clamp}=F;
 class WallEngine extends F.SpatialSurface {
  constructor(root,options={}){super(root);this.root=root;this.options=options;this.items=[];this.posters=[];this.history=[];this.selected=null;this.expanded=null;this.cameraX=0;this.cameraY=0;this.velocityX=0;this.velocityY=0;this.zoom=1;this.target=null;this.running=false;this.autofocus=true;this.scope=new AbortController();root.classList.add('folia-wall');root.tabIndex=0;root.setAttribute('aria-label',options.label||'海報牆');
   this.world=el('div',{class:'wall-world'},root);this.filter=el('input',{class:'wall-filter',placeholder:'Filter this wall…','aria-label':'篩選目前海報牆',hidden:''},root);this.filter.oninput=()=>this.render(this.filter.value);this.tools=el('details',{class:'wall-tools'},root);el('summary',{text:'⌘','aria-label':'海報牆工具'},this.tools);this.menu=el('div',{class:'wall-tool-menu'},this.tools);this.tool('Focus current track',()=>this.focusPlaying());this.tool('Auto focus',b=>{this.autofocus=!this.autofocus;b.setAttribute('aria-pressed',this.autofocus);},true);this.tool('Wall / Grid',()=>{root.classList.toggle('wall-grid');this.layout();});this.tool('Lighting',()=>root.classList.toggle('wall-lit'));this.tool('Hints',()=>root.classList.toggle('wall-hints'));
   this.home=new (options.label==='LATTICE'?F.LatticeSurface:F.BravaisSurface)(this);
   const listen=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal:this.scope.signal});
   this.dragController=new F.WallDragController(this);
   listen(root,'keydown',e=>this.key(e));this.observer=new ResizeObserver(()=>this.layout());this.observer.observe(root);
  }
  tool(label,action,pressed){const b=el('button',{text:label,...(pressed?{'aria-pressed':'true'}:{})},this.menu);b.onclick=()=>action(b);return b;}
  setItems(items,{remember=false,title='',transition=false,originId=this.selected}={}){
   this.home.closeActions();this.stopCameraMotion();this.home.transitions.finish();
   if(remember)this.history.push({items:this.items,title:this.title,x:this.cameraX,y:this.cameraY,zoom:this.zoom,selected:this.selected,geometry:this.home.cards.snapshot(),origin:{...this.home.cards.origin}});
   const commit=()=>{this.stopCameraMotion();this.title=title;this.items=items;this.selected=null;this.expanded=null;this.filter.value='';this.filter.hidden=true;this.velocityX=this.velocityY=0;this.target=null;
    if(!remember&&!transition&&!this.home.cards.naturalEnabled)this.cameraX=this.cameraY=0;this.render('',true,remember||transition);
    this.updatePlaying(this.playingId);this.paint();};
   if((remember||transition)&&this.posters.length)this.home.transitions.run(commit,items,originId);else commit();
  }
  render(query='',reuse=false,preserveSlots=false){
   const visible=this.items.filter(item=>!query||(item.title+' '+item.sub).toLowerCase().includes(query.toLowerCase())),old=this.posters;
   const byId=new Map(old.map(card=>[String(card.item.id),card])),used=new Set();this.posters=[];
   visible.forEach((item,index)=>{
    let card=preserveSlots?old[index]:byId.get(String(item.id));if(card&&used.has(card))card=null;
    if(!card&&reuse)card=old.find(candidate=>!used.has(candidate));
    if(!card)card=F.PosterCard.create(this,item,index);else F.PosterCard.update(card,item,index,this);
    used.add(card);card.selected=String(item.id)===this.selected;card.node.classList.toggle('wall-selected',card.selected);card.node.classList.toggle('wall-expanded',String(item.id)===this.expanded);card.node.setAttribute('aria-pressed',String(card.selected));
    this.world.append(card.slotNode);this.posters.push(card);
   });
   for(const card of old)if(!used.has(card)){if(preserveSlots&&this.home.transitions.phase==='outgoing')this.home.transitions.retire(card);else card.slotNode.remove();}this.world.querySelector('.wall-empty')?.remove();
   if(!this.posters.length&&query)el('p',{class:'wall-empty',text:'沒有符合的項目'},this.world);
   this.byId=new Map(this.posters.map(card=>[String(card.item.id),card]));this.home.cards.reconcile(preserveSlots);this.layout();this.updateInfo();
  }
  layout(){this.home?.cards.layout();if(!this.drag?.active&&!this.motion){const p=this.constrainCamera(this.cameraX,this.cameraY);this.cameraX=p.x;this.cameraY=p.y;}this.paint();}
  paint(){super.paint();this.home?.paint();}
  start(){super.start();}
  focus(id,expand=false){const p=this.posters.find(p=>String(p.item.id)===String(id));if(!p)return;this.selected=String(id);if(expand)this.expanded=this.selected;for(const poster of this.posters){poster.selected=poster===p;poster.focus=poster===p;poster.node.classList.toggle('wall-selected',poster.selected);poster.node.classList.toggle('wall-expanded',poster===p&&this.expanded===this.selected);poster.node.setAttribute('aria-pressed',String(poster.selected));}if(this.root.classList.contains('wall-grid')){p.node.scrollIntoView({block:'center',inline:'center',behavior:F.runtime?.reduced?'instant':'smooth'});this.updateInfo();return;}this.target=this.home.cards.focusTarget(p);this.start();this.updateInfo();}
  activate(id,keyboard=false){
   if(this.drag?.didDrag||this.root.classList.contains('panning')||performance.now()<(this.suppressUntil||0)||this.home.transitions.phase!=='idle')return;const card=this.posters.find(card=>String(card.item.id)===String(id));if(!card)return;
   const alreadyFocused=this.selected===String(id)&&this.expanded===String(id);
   if(alreadyFocused){if(card.item.kind&&card.item.kind!=='song')this.options.open?.(card.item);else this.play(id);return;}
   this.focus(id,true);if(keyboard)card.node.focus({preventScroll:true});
  }
  play(id=this.selected){const card=this.posters.find(card=>String(card.item.id)===String(id));if(!card)return;F.shared?.capture(card.art);if(card.item.kind&&card.item.kind!=='song'&&this.options.playCollection)this.options.playCollection(card.item);else this.options.play?.(card.item);}
  updatePlaying(id){const changed=this.playingId!==id;this.playingId=id;for(const p of this.posters){p.playing=id!=null&&p.item.track?.id!=null&&String(p.item.track.id)===String(id);p.node.classList.toggle('wall-playing',p.playing);}if(this.autofocus&&(changed||!this.selected))this.focusPlaying();}
  focusPlaying(){const p=this.posters.find(p=>p.playing);if(p)this.focus(p.item.id);}
  updateInfo(){} // Compatibility hook for existing collection adapters; no wall toolbar.
  back(){
   if(this.home.transitions.phase!=='idle'){this.home.transitions.finish();return true;}
   if(this.expanded){this.expanded=null;this.posters.forEach(card=>card.node.classList.remove('wall-expanded'));this.updateInfo();return true;}
   const previous=this.history.pop();if(!previous)return false;
   this.home.transitions.run(()=>{this.items=previous.items;this.title=previous.title;this.cameraX=previous.x;this.cameraY=previous.y;this.zoom=previous.zoom;this.selected=previous.selected;if(previous.geometry)this.home.cards.restore(previous.geometry);if(previous.origin)this.home.cards.origin=previous.origin;this.render('',true,true);this.updatePlaying(this.playingId);},previous.items,this.selected);return true;
  }
  openFilter(value=''){this.filter.hidden=false;this.filter.value=value;this.filter.focus();this.render(value);}
  key(e){if(this.drag?.active){e.preventDefault();if(e.key==='Escape')this.dragController.cancel('escape');return;}if(e.target.closest('.home-card-menu')){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.home.closeActions();this.root.focus();}return;}if(e.target.closest('button,summary'))return;if(e.defaultPrevented||e.target.closest('input,select,textarea')){if(e.key==='Escape'&&!this.filter.hidden){e.preventDefault();e.stopPropagation();this.filter.hidden=true;this.render();this.root.focus();}return;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();e.stopPropagation();this.openFilter();return;}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!this.back())this.options.close?.();return;}if(e.key==='Enter'){e.preventDefault();e.stopPropagation();this.activate(this.selected||this.posters[0]?.item.id,true);return;}const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(directions[e.key]){e.preventDefault();e.stopPropagation();const index=Math.max(0,this.posters.findIndex(p=>String(p.item.id)===this.selected));if(e.altKey&&this.options.reorder){const destination=clamp(index+(directions[e.key][0]||directions[e.key][1]*this.columns),0,this.posters.length-1);this.options.reorder(this.posters[index].item,this.posters[destination].item);return;}const current=this.posters[index],[dx,dy]=directions[e.key],candidates=this.posters.filter(p=>p!==current&&((p.x-current.x)*dx+(p.y-current.y)*dy)>0);candidates.sort((a,b)=>{const score=p=>Math.hypot(p.x-current.x,p.y-current.y)+Math.abs((p.x-current.x)*dy-(p.y-current.y)*dx)*2;return score(a)-score(b);});const destination=candidates[0]||current;this.focus(destination?.item.id);destination?.node.focus({preventScroll:true});return;}if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();e.stopPropagation();this.openFilter(e.key);}}
  dispose(){this.dragController.dispose();this.home.dispose();this.scope.abort();this.observer.disconnect();this.root.replaceChildren();}
 }
 F.WallEngine=WallEngine;
})();
