(() => {
 const F=Folia;
 class CardHover {
  constructor(home){
   this.home=home;this.wall=home.wall;this.hovered=null;this.entered=0;const root=this.wall.root,signal=this.wall.scope.signal;
   const over=e=>{if(e.pointerType==='touch'||this.wall.drag?.active)return;const card=e.target.closest('.wall-poster');if(card&&card!==e.relatedTarget?.closest?.('.wall-poster'))this.set(card.dataset.wallId);};
   root.addEventListener('pointerover',over,{signal});
   root.addEventListener('pointerout',e=>{if(e.pointerType==='touch')return;const next=e.relatedTarget?.closest?.('.wall-poster');if(!next)this.set(null);},{signal});
   root.addEventListener('pointermove',e=>{
    if(this.wall.drag?.active){this.suspend();return;}
    const card=this.wall.byId?.get(this.hovered);if(!card)return;
    const rect=card.node.getBoundingClientRect();card.pointerX=F.clamp((e.clientX-rect.left)/rect.width-.5,-.5,.5);card.pointerY=F.clamp((e.clientY-rect.top)/rect.height-.5,-.5,.5);
   },{signal});
   root.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||e.isPrimary===false||this.wall.drag&&this.wall.drag.pointerId!==e.pointerId||e.target.closest('button'))return;const node=e.target.closest('.wall-poster');if(!node)return;
    root.classList.add('wall-touch');this.press={x:e.clientX,y:e.clientY};
    this.longPress=setTimeout(()=>{if(this.wall.drag?.didDrag)return;const card=this.wall.posters.find(p=>p.node===node);if(card){this.wall.suppressUntil=performance.now()+600;this.home.openActions(card);}},550);
   },{signal});
   for(const name of['pointerup','pointercancel'])root.addEventListener(name,()=>clearTimeout(this.longPress),{signal});
  }
  set(id){if(!this.home.menu.hidden||this.hovered===id)return;this.hovered=id;this.entered=performance.now();}
  suspend(){clearTimeout(this.longPress);this.home.closeActions();this.set(null);this.entered=0;}
  tick(state){
   if(this.wall.drag?.active||this.wall.root.classList.contains('panning')){this.wall.root.classList.remove('wall-attention','wall-playing-focus');return{hovered:null,selected:null,attention:null,panning:true};}
   const hovered=this.wall.byId?.get(this.hovered),selected=this.wall.byId?.get(this.wall.selected),attention=hovered||selected;
   this.wall.root.classList.toggle('wall-attention',!!attention);this.wall.root.classList.toggle('wall-playing-focus',!!attention?.playing);
   return{hovered,selected,attention};
  }
  dispose(){clearTimeout(this.longPress);}
 }
 F.CardHover=CardHover;
})();
