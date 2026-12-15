/* One camera owner and one frame queue for drag, wheel, focus and release. */
(() => {
 const F=Folia;
 class SpatialSurface {
  constructor(root){
   this.root=root;this.cameraX=this.cameraY=this.velocityX=this.velocityY=0;this.zoom=1;this.target=null;this.motion=null;this.running=false;this.cameraFrameId=null;
   this.cameraFrame=now=>{this.cameraFrameId=null;this.flushPendingCamera();const again=this.advanceCamera(now);this.paint();if(again)this.requestCameraFrame();};
  }
  getCameraBounds(){
   const bounds=this.home?.cards.bounds,viewport=this.home?.cards.viewport;if(!bounds||!viewport)return{minCameraX:0,maxCameraX:0,minCameraY:0,maxCameraY:0};
   const insets=viewport.insets||{left:0,right:0,top:0,bottom:0};
   const natural=this.home?.cards.naturalEnabled,padding=natural&&this.items?.length?28/this.zoom:0;
   const axis=(start,size,view,before,after)=>{const usable=view-before-after;if(natural){const center=start+(size-view)/2;return size<=usable?[center-padding,center+padding]:[start-before-padding,start+size-view+after+padding];}return size<=usable?[start+(size-usable)/2-before,start+(size-usable)/2-before]:[start-before,start+size-view+after];};
   const x=axis(bounds.x,bounds.width,viewport.width/this.zoom,insets.left/this.zoom,insets.right/this.zoom),y=axis(bounds.y,bounds.height,viewport.height/this.zoom,insets.top/this.zoom,insets.bottom/this.zoom);
   return{minCameraX:x[0],maxCameraX:x[1],minCameraY:y[0],maxCameraY:y[1]};
  }
  constrainCamera(x,y,rubber=false){
   const b=this.getCameraBounds(),viewport=this.home?.cards.viewport||{width:innerWidth,height:innerHeight};
   const axis=(value,min,max,view)=>{const edge=F.clamp(value,min,max);if(!rubber||F.runtime?.reduced)return edge;const excess=value-edge;return edge+excess*.2/(1+Math.abs(excess)/Math.max(1,view*.25));};
   return{x:axis(x,b.minCameraX,b.maxCameraX,viewport.width/this.zoom),y:axis(y,b.minCameraY,b.maxCameraY,viewport.height/this.zoom)};
  }
  pendingPosition(){return{x:this.pendingCameraX??this.cameraX,y:this.pendingCameraY??this.cameraY};}
  queueCamera(x,y){this.pendingCameraX=x;this.pendingCameraY=y;this.requestCameraFrame();}
  flushPendingCamera(){if(this.pendingCameraX!=null){this.cameraX=this.pendingCameraX;this.cameraY=this.pendingCameraY;this.pendingCameraX=this.pendingCameraY=null;}}
  requestCameraFrame(){if(this.cameraFrameId==null)this.cameraFrameId=requestAnimationFrame(this.cameraFrame);}
  stopCameraMotion(){
   if(this.cameraFrameId!=null)cancelAnimationFrame(this.cameraFrameId);this.cameraFrameId=null;this.flushPendingCamera();this.motion=this.target=null;this.running=false;this.velocityX=this.velocityY=0;
  }
  paint(){
   this.world.style.transform=this.root.classList.contains('wall-grid')?'none':`translate3d(${-this.cameraX*this.zoom}px,${-this.cameraY*this.zoom}px,0) scale(${this.zoom})`;
   this.root.dataset.cameraX=this.cameraX.toFixed(2);this.root.dataset.cameraY=this.cameraY.toFixed(2);this.root.dataset.zoom=this.zoom.toFixed(3);
  }
  start(){const target=this.target;if(target)this.moveCameraTo(target);}
  moveCameraTo(target,kind='focus'){
   this.stopCameraMotion();const to=this.constrainCamera(target.x,target.y);
   if(F.runtime?.reduced){this.queueCamera(to.x,to.y);return;}
   this.target=to;this.motion={kind,started:performance.now(),from:{x:this.cameraX,y:this.cameraY},to};this.running=true;this.requestCameraFrame();
  }
  wheelPan(dx,dy){
   const previous=this.motion?.kind==='wheel'?this.motion.to:this.pendingPosition();this.moveCameraTo({x:previous.x+dx*.7/this.zoom,y:previous.y+dy*.7/this.zoom},'wheel');
  }
  zoomAt(delta,x,y){
   this.stopCameraMotion();const before=this.zoom,natural=this.home?.cards.naturalEnabled,min=natural?.55:this.home?.cards.coverZoom??.45,next=F.clamp(before-delta*.001,min,natural?1.8:Math.max(1.4,min*2.5)),worldX=this.cameraX+x/before,worldY=this.cameraY+y/before;
   this.zoom=next;const p=this.constrainCamera(worldX-x/next,worldY-y/next);this.queueCamera(p.x,p.y);
  }
  releaseCamera(vx,vy){
   this.stopCameraMotion();const speed=Math.hypot(vx,vy);
   if(F.runtime?.reduced||speed<40){this.springBack();return false;}
   const factor=Math.min(1,4000/speed);this.velocityX=vx*factor/this.zoom;this.velocityY=vy*factor/this.zoom;
   this.motion={kind:'fling',started:performance.now(),from:{x:this.cameraX,y:this.cameraY},amplitude:{x:this.velocityX*.3,y:this.velocityY*.3}};this.running=true;this.requestCameraFrame();return true;
  }
  springBack(){
   const to=this.constrainCamera(this.cameraX,this.cameraY);
   if(F.runtime?.reduced||Math.hypot(to.x-this.cameraX,to.y-this.cameraY)*this.zoom<=.5){this.queueCamera(to.x,to.y);this.motion=this.target=null;this.running=false;return;}
   this.moveCameraTo(to,'spring');
  }
  advanceCamera(now){
   const m=this.motion;if(!m||this.drag?.active)return false;const t=Math.max(0,(now-m.started)/1000);
   if(m.kind==='fling'){
    const decay=Math.exp(-t/.28),p=this.constrainCamera(m.from.x+m.amplitude.x*(1-decay),m.from.y+m.amplitude.y*(1-decay),true);this.cameraX=p.x;this.cameraY=p.y;
    if(Math.hypot(m.amplitude.x,m.amplitude.y)*decay*this.zoom<=.5){this.motion=null;this.springBack();return!!this.motion;}return true;
   }
   const omega=m.kind==='spring'?16:m.kind==='wheel'?16:12,ease=(1+omega*t)*Math.exp(-omega*t);
   this.cameraX=m.to.x+(m.from.x-m.to.x)*ease;this.cameraY=m.to.y+(m.from.y-m.to.y)*ease;
   if(Math.hypot(this.cameraX-m.to.x,this.cameraY-m.to.y)*this.zoom<=.5){this.cameraX=m.to.x;this.cameraY=m.to.y;this.motion=this.target=null;this.running=false;return false;}return true;
  }
 }
 F.SpatialSurface=SpatialSurface;
})();
