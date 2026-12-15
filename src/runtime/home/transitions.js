(() => {
 const F=Folia;
 class WallTransitionDirector {
  constructor(wall){this.wall=wall;this.phase='idle';this.serial=0;this.retired=[];this.pending=new Map();}
  retire(card){card.node.inert=true;this.retired.push(card);}
  run(commit,items=[],originId){
   this.finish();this.plan=new F.FlipPlan(this.wall,items,originId);this.oldCards=new Set(this.wall.posters);this.commit=commit;this.started=performance.now();this.phase='outgoing';this.serial++;
   this.wall.home.hover.set(null);this.wall.root.dataset.wallTransition=this.phase;this.wall.root.setAttribute('aria-busy','true');
   for(const entry of this.plan.entries.values())if(entry.changed)entry.card.node.inert=true;
   if(F.runtime?.reduced||!this.wall.posters.length)this.finish();
  }
  deferUpdate(card,item,index){
   if(!this.committing)return false;const entry=this.plan.entries.get(index);
   if(!entry?.changed||!this.oldCards.has(card))return false;
   card.item=item;card.node.inert=true;this.pending.set(card,{item,index});return true;
  }
  swap(){
   if(!this.commit)return;const commit=this.commit;this.commit=null;this.committing=true;
   try{commit();}finally{this.committing=false;}
   for(const card of this.wall.home.cards.visible)if(!this.plan.entries.has(card.slot.rank))this.plan.add(card,card.slot.rank,true,'enter');
   this.phase='incoming';this.wall.root.dataset.wallTransition=this.phase;
  }
  applyPending(card){const update=this.pending.get(card);if(update){F.PosterCard.apply(card,update.item,update.index,this.wall);this.pending.delete(card);}card.node.inert=false;}
  tick(now){
   if(this.phase==='idle')return;const elapsed=now-this.started;
   if(elapsed>=210&&this.phase==='outgoing')this.swap();
   for(const entry of this.plan.entries.values()){
    if(!entry.changed)continue;const card=entry.card,t=F.clamp((elapsed-entry.delay)/420);
    if(elapsed>=entry.midpoint&&this.phase==='incoming'&&entry.type!=='exit')this.applyPending(card);
    if(entry.type==='enter'&&elapsed<entry.midpoint){card.body.style.opacity='0';card.body.style.transform='rotateY(-86deg)';continue;}
    const second=t>=.5,u=second?(t-.5)*2:t*2,eased=u*u*(3-2*u);
    if(entry.type==='exit'&&second){card.slotNode.style.opacity=String(1-eased);continue;}
    card.body.style.transform=`rotateY(${second?-86+86*eased:86*eased}deg)`;card.body.style.opacity=String(second?.3+.7*eased:1-.7*eased);
   }
   if(elapsed>=this.plan.duration+20)this.finish();
  }
  finish(){
   if(this.commit)this.swap();for(const card of this.pending.keys())this.applyPending(card);
   this.phase='idle';this.wall.root.dataset.wallTransition='idle';this.wall.root.removeAttribute('aria-busy');
   for(const entry of this.plan?.entries.values()||[]){entry.card.body.style.transform='';entry.card.body.style.opacity='';entry.card.node.inert=false;}
   for(const card of this.retired)card.slotNode.remove();this.retired=[];this.pending.clear();
  }
 }
 F.WallTransitionDirector=WallTransitionDirector;
})();
