/* MOTION — inertial camera, shared artwork and non-black scene transitions. */
(() => {
  const F=Folia,{clamp,lerp}=F;
  class CameraEngine {
    constructor(){this.position={x:0,y:0,z:0};this.target={x:0,y:0,z:0};this.velocity={x:0,y:0,z:0};this.zoom=1;this.roll=0;this.shake=0;}
    aim(target){Object.assign(this.target,target);}
    tick(dt,reduced,paused){const step=Math.min(dt,.05),strength=reduced?.12:1;for(const k of ['x','y','z']){const goal=this.target[k]*strength;this.velocity[k]+=(goal-this.position[k])*9*step;this.velocity[k]*=Math.exp(-step*(paused?7:5));this.position[k]+=this.velocity[k]*step;}this.zoom=1+this.position.z*.04;this.roll=this.position.x*.003;this.shake*=Math.exp(-dt*9);return this;}
  }
  class SharedTransition {
    constructor(){this.captured=null;this.pending=null;}
    capture(node){if(!node)return;const rect=node.getBoundingClientRect();if(rect.width<2||rect.height<2)return;const bg=getComputedStyle(node).backgroundImage;if(bg==='none')return;const card=node.closest('.bravais-card,.folia-hit,.lattice-card,.folia-detail-header,.wall-poster'),title=card?.querySelector('.bravais-song,.folia-hit-title,.lattice-song,.folia-detail-name,.wall-copy strong');this.captured={rect,bg,title:title?{rect:title.getBoundingClientRect(),text:title.textContent,font:getComputedStyle(title).font}:null};}
    to(target){const source=this.captured;this.captured=null;if(!source||!target)return;const r=target.getBoundingClientRect(),clone=F.el('div',{class:'folia-shared-art'},document.body);Object.assign(clone.style,{backgroundImage:source.bg,left:source.rect.left+'px',top:source.rect.top+'px',width:source.rect.width+'px',height:source.rect.height+'px'});const reduced=F.runtime?.reduced;const a=clone.animate([{transform:'none',opacity:1},{transform:`translate(${r.left-source.rect.left}px,${r.top-source.rect.top}px) scale(${r.width/source.rect.width},${r.height/source.rect.height})`,opacity:.95},{transform:`translate(${r.left-source.rect.left}px,${r.top-source.rect.top}px) scale(${r.width/source.rect.width},${r.height/source.rect.height})`,opacity:0}],{duration:reduced?250:1000,easing:'cubic-bezier(.22,.7,.18,1)',fill:'forwards'});a.finished.catch(()=>{}).finally(()=>clone.remove());
      const titleTarget=document.querySelector('#foliaLibrary.detail-open .folia-detail-name')||document.getElementById('trackTitle');if(source.title&&titleTarget){const end=titleTarget.getBoundingClientRect(),start=source.title.rect,label=F.el('div',{class:'folia-shared-title',text:source.title.text},document.body);Object.assign(label.style,{left:start.left+'px',top:start.top+'px',font:source.title.font,width:start.width+'px'});label.animate([{transform:'none',opacity:.9},{transform:`translate(${end.left-start.left}px,${end.top-start.top}px) scale(${clamp(end.height/Math.max(1,start.height),.3,3)})`,opacity:0}],{duration:reduced?220:850,easing:'cubic-bezier(.22,.7,.18,1)',fill:'forwards'}).finished.catch(()=>{}).finally(()=>label.remove());}
    }
  }
  class TransitionEngine {
    constructor(){this.active=null;this.outgoing=null;this.started=0;this.duration=800;}
    set(next,now=performance.now()){if(next===this.active)return;if(this.outgoing&&this.outgoing!==this.active){this.outgoing.dispose?.();F.runtime?.layers.worldRenderer.releaseMode?.(this.outgoing.id);}this.outgoing=this.active;this.outgoing?.exit?.();this.active=next;next.enter?.();this.started=now;F.emit('mode',next);}
    progress(now){const t=clamp((now-this.started)/this.duration);if(t===1&&this.outgoing){this.outgoing.dispose?.();F.runtime?.layers.worldRenderer.releaseMode?.(this.outgoing.id);this.outgoing=null;}return t*t*(3-2*t);}
  }
  F.CameraEngine=CameraEngine;F.SharedTransition=SharedTransition;F.TransitionEngine=TransitionEngine;
})();
