/* Viewport atmosphere owns no slots, camera coordinates or playback controls. */
(() => {
 const F=Folia;
 class HomeStageBackdrop {
  constructor(home){
   this.home=home;this.root=F.el('div',{class:'home-stage','aria-hidden':'true'},home.root);this.root.inert=true;
   this.frost=F.el('div',{class:'home-stage-frost'},this.root);
   this.artwork=F.el('div',{class:'home-stage-artwork'},this.root);
   this.vignette=F.el('div',{class:'home-stage-vignette'},this.root);
   this.grain=F.el('div',{class:'home-stage-grain'},this.root);
   this.ghost=F.el('div',{class:'wall-ghost-mosaic','aria-hidden':'true'},home.root);this.ghost.inert=true;
   this.cache=new Map();this.request=0;this.key='';this.progress=1;
  }
  frame(source){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
   new F.ArtworkObject(source).draw(canvas.getContext('2d'),0,0,192,192);return canvas;
  }
  layer(source,arts=this.home.wall.posters?.slice(0,6).map(card=>card.artworkCSS)||[]){
   const css='url('+JSON.stringify(source.toDataURL('image/jpeg',.75))+')',host=F.el('div',{class:'home-stage-picture'},this.artwork),ghost=F.el('div',{class:'wall-ghost-field'},this.ghost);
   host.style.backgroundImage=css;host.style.opacity=ghost.style.opacity='1';ghost.style.setProperty('--stage-art',css);
   // A decorative surface, never added to the wall's content/slot registry.
   for(let i=0;i<16;i++){const plate=F.el('div',{class:'wall-ghost-plate'},ghost),col=i%4,row=Math.floor(i/4),seed=F.hash('stage-cloud-'+i);Object.assign(plate.style,{left:col*28-12+(seed%11)+'%',top:row*29-14+((seed>>4)%13)+'%',width:35+(seed%16)+'%',height:32+((seed>>8)%18)+'%',rotate:(seed%13-6)+'deg'});if(arts.length)plate.style.setProperty('--ghost-art',arts[(i+row)%arts.length]);}
   return{host,ghost,source,arts};
  }
  remove(layer){layer?.host.remove();layer?.ghost.remove();}
  commit(source,reduced=false){
   if(this.disposed)return;
   // Freeze the visible mixture if a selection interrupts an existing dissolve.
   let from=this.current?.source;const oldArts=this.current?.arts;
   if(this.outgoing&&this.progress<1){const canvas=this.frame(this.outgoing.source),ctx=canvas.getContext('2d');ctx.globalAlpha=this.progress;ctx.drawImage(this.current.source,0,0);from=canvas;}
   this.remove(this.outgoing);this.remove(this.current);this.outgoing=null;
   if(from&&!reduced)this.outgoing=this.layer(from,oldArts);
   this.current=this.layer(source);this.progress=this.outgoing?0:1;this.started=performance.now();this.paint(this.progress);
  }
  paint(progress){
   if(this.current){this.current.host.style.opacity=String(progress);this.current.ghost.style.opacity=String(progress);}
   // Incoming is composited over an opaque outgoing image, avoiding a dark dip.
   if(progress>=1){this.remove(this.outgoing);this.outgoing=null;}
  }
  choose(state){
   const wall=this.home.wall,selected=wall.byId?.get(wall.selected),item=selected?.item;
   if(item)return{key:'selected:'+item.id,url:item.art||F.spaces.artURL(item.track||{title:item.title,artist:item.sub})};
   if(F.artwork?.image)return{key:'playing:'+F.artwork.revision,source:F.artwork.image};
   const first=wall.items?.[0];return first?{key:'first:'+first.id,url:first.art||F.spaces.artURL(first.track||{title:first.title,artist:first.sub})}:{key:'theme'};
  }
  tick(state){
   const width=this.home.root.clientWidth||innerWidth,height=this.home.root.clientHeight||innerHeight,count=this.home.wall.items?.length||0,sparse=count<(width<650?5:8);
   this.ghost.hidden=count===0;
   if(this.sparse!==sparse){this.sparse=sparse;this.home.root.classList.toggle('home-sparse',sparse);}
   // Minimum extents belong to stage composition, not the frozen wall geometry or physics.
   if(this.width!==width||this.height!==height){this.width=width;this.height=height;this.extents={x:-width*.08,y:-height*.05,width:width*1.16,height:height*1.1};Object.assign(this.ghost.style,{left:this.extents.x+'px',top:this.extents.y+'px',width:this.extents.width+'px',height:this.extents.height+'px'});}
   this.reduced=state.reduced;
   const choice=this.choose(state);
   if(choice.key!==this.key||choice.url!==this.url||choice.source!==this.source||this.items!==this.home.wall.items){
    this.key=choice.key;this.url=choice.url;this.source=choice.source;this.items=this.home.wall.items;const request=++this.request;
    if(choice.source)this.commit(this.frame(choice.source),state.reduced);
    else if(choice.url){
     if(this.cache.has(choice.url))this.commit(this.cache.get(choice.url),state.reduced);
     else{const image=new Image();if(!/^(data:|blob:)/.test(choice.url))image.crossOrigin='anonymous';
      image.onload=()=>{if(this.disposed||request!==this.request)return;try{const source=this.frame(image);this.cache.set(choice.url,source);if(this.cache.size>12)this.cache.delete(this.cache.keys().next().value);this.commit(source,this.reduced);}catch{/* Theme fields remain complete for a non-readable image. */}};
      image.onerror=()=>{};image.src=choice.url;
     }
    }
   }
   if(this.outgoing){const t=state.reduced?1:F.clamp((state.now-this.started)/900);this.progress=t*t*(3-2*t);this.paint(this.progress);}
  }
  dispose(){this.disposed=true;this.request++;this.cache.clear();this.root.remove();this.ghost.remove();}
 }
 F.HomeStageBackdrop=HomeStageBackdrop;
})();
