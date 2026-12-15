/* GESTURES — ownership, cancellation and capture shared by every pointer surface. */
(() => {
  const F=Folia;
  class GestureManager {
    constructor(){this.owner=null;this.bindings=[];window.addEventListener('blur',()=>this.cancel());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.cancel();});}
    bind(target,handlers,{threshold=9,longPress=550}={}){let active=null,timer=null;const clear=()=>{clearTimeout(timer);timer=null;};
      target.addEventListener('pointerdown',e=>{if(this.owner||e.button>0||handlers.accept?.(e)===false)return;active={id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp,lastX:e.clientX,lastY:e.clientY,drag:false,long:false};this.owner={target,id:e.pointerId,cancel:()=>{clear();handlers.cancel?.();active=null;}};target.setPointerCapture?.(e.pointerId);handlers.start?.(e);timer=setTimeout(()=>{if(active&&!active.drag){active.long=true;handlers.longPress?.(e);}},longPress);});
      target.addEventListener('pointermove',e=>{if(!active||active.id!==e.pointerId)return;const dx=e.clientX-active.x,dy=e.clientY-active.y;if(Math.hypot(dx,dy)>threshold){active.drag=true;clear();}handlers.move?.(e,{...active,dx,dy});active.lastX=e.clientX;active.lastY=e.clientY;});
      target.addEventListener('pointerup',e=>{if(!active||active.id!==e.pointerId)return;clear();const state={...active,dx:e.clientX-active.x,dy:e.clientY-active.y};this.owner=null;active=null;handlers.end?.(e,state);if(!state.drag&&!state.long)handlers.tap?.(e);});
      target.addEventListener('pointercancel',()=>this.cancel());target.addEventListener('lostpointercapture',()=>{if(this.owner?.target===target)this.cancel();});this.bindings.push(target);
    }
    cancel(){const owner=this.owner;this.owner=null;owner?.cancel();}
    static dialGeometry(width,height,scale=1,mobile=false,settings={}){return {x:width*(settings.centerX??.5),y:height*(mobile?.43:.46),radius:Math.min(width*.37,height*.39)*scale*(settings.radius||1)};}
    static dialTime(x,y,duration,geometry){const angle=Math.atan2(y-geometry.y,x-geometry.x)+Math.PI/2;return ((angle%(Math.PI*2)+Math.PI*2)%(Math.PI*2))/(Math.PI*2)*duration;}
  }
  F.GestureManager=GestureManager;
})();
