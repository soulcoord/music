/* Input writes pending coordinates; the camera frame performs DOM work. */
(() => {
 const F=Folia;
 class WallDragController {
  constructor(wall){
   this.wall=wall;const signal=wall.scope.signal,listen=(target,type,handler,options={})=>target.addEventListener(type,handler,{...options,signal});
   listen(wall.root,'pointerdown',event=>this.down(event),{capture:true});listen(window,'pointermove',event=>this.move(event),{passive:false});
   listen(window,'pointerup',event=>this.up(event));listen(window,'pointercancel',event=>this.cancel('pointercancel',event));listen(wall.root,'lostpointercapture',event=>this.cancel('lostpointercapture',event));listen(window,'blur',()=>this.cancel('blur'));
   listen(wall.root,'click',event=>{
    if(event.target.closest('.home-card-menu'))return;
    if(this.suppressClick||wall.drag?.didDrag||performance.now()<(wall.suppressUntil||0)){this.suppressClick=false;event.preventDefault();event.stopImmediatePropagation();return;}
    if(event.target.closest('button,input,details,.home-chrome,.home-overlays'))return;const card=event.target.closest('.wall-poster');if(card)wall.activate(card.dataset.wallId,event.detail===0);
   },{capture:true});
   listen(wall.root,'wheel',event=>{
    if(event.target.closest('details,.wall-info,.home-chrome,.home-overlays')||wall.root.classList.contains('wall-grid'))return;event.preventDefault();if(wall.drag)return;
    if(event.ctrlKey){const r=wall.root.getBoundingClientRect();wall.zoomAt(event.deltaY,event.clientX-r.left,event.clientY-r.top);}else wall.wheelPan(event.deltaX,event.deltaY);
   },{passive:false});
  }
  down(event){
   const wall=this.wall;if(event.isPrimary===false||event.button!==0||wall.drag)return;
   wall.stopCameraMotion();wall.requestCameraFrame();this.suppressClick=false;wall.suppressUntil=0;
   if(wall.reordering||wall.root.classList.contains('wall-grid')||event.target.closest('button,input,select,textarea,details,.wall-info,.home-chrome,.home-overlays'))return;
   wall.drag={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,startCameraX:wall.cameraX,startCameraY:wall.cameraY,startZoom:wall.zoom,lastX:event.clientX,lastY:event.clientY,lastTime:event.timeStamp,vx:0,vy:0,samples:[],active:false,didDrag:false};
  }
  sample(d,event){
   const dx=event.clientX-d.lastX,dy=event.clientY-d.lastY,dt=(event.timeStamp-d.lastTime)/1000;if(!dx&&!dy)return;
   if(dt>0){if(dt>.08)d.samples=[];d.samples.push({x:-dx/dt,y:-dy/dt});if(d.samples.length>4)d.samples.shift();let weight=0,x=0,y=0;d.samples.forEach((sample,index)=>{const w=index+1;weight+=w;x+=sample.x*w;y+=sample.y*w;});d.vx=x/weight;d.vy=y/weight;}
   d.lastX=event.clientX;d.lastY=event.clientY;d.lastTime=event.timeStamp;
  }
  move(event){
   const wall=this.wall,d=wall.drag;if(!d||event.pointerId!==d.pointerId)return;
   const totalDX=event.clientX-d.startX,totalDY=event.clientY-d.startY;this.sample(d,event);
   if(!d.active){if(Math.hypot(totalDX,totalDY)<=7)return;d.active=d.didDrag=true;wall.root.classList.add('panning');this.suppressClick=true;wall.home.hover.suspend();wall.home.cards.setPanning(true);try{wall.root.setPointerCapture(d.pointerId);}catch{}}
   event.preventDefault?.();const p=wall.constrainCamera(d.startCameraX-totalDX/d.startZoom,d.startCameraY-totalDY/d.startZoom,true);wall.queueCamera(p.x,p.y);
  }
  clear(){
   const wall=this.wall,d=wall.drag;if(!d)return;wall.drag=null;wall.root.classList.remove('panning');wall.home.cards.setPanning(false);
   try{if(wall.root.hasPointerCapture(d.pointerId))wall.root.releasePointerCapture(d.pointerId);}catch{}return d;
  }
  up(event){
   const wall=this.wall,d=wall.drag;if(!d||event.pointerId!==d.pointerId)return;
   if(event.clientX!==d.lastX||event.clientY!==d.lastY)this.move(event);
   this.clear();if(!d.didDrag)return;wall.suppressUntil=performance.now()+250;const stale=event.timeStamp-d.lastTime>80;
   wall.releaseCamera(stale?0:d.vx,stale?0:d.vy);
  }
  cancel(reason,event){
   const wall=this.wall,d=wall.drag;if(event&&(!d||event.pointerId!==d.pointerId))return;
   if(d?.didDrag){this.suppressClick=true;wall.suppressUntil=performance.now()+250;}this.clear();wall.stopCameraMotion();
   if(reason==='blur'||reason==='hidden'||reason==='dispose'){const p=wall.constrainCamera(wall.cameraX,wall.cameraY);wall.queueCamera(p.x,p.y);}else wall.springBack();
  }
  dispose(){this.cancel('dispose');this.wall.stopCameraMotion();}
 }
 F.WallDragController=WallDragController;
})();
