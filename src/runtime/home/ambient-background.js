(() => {
 const F=Folia;
 class AmbientBackground {
  constructor(root){this.root=F.el('div',{class:'home-ambient','aria-hidden':'true'},root);this.revision=-1;}
  tick(state){
   if(this.revision===F.artwork?.revision)return;this.revision=F.artwork?.revision;
   const canvas=document.createElement('canvas');canvas.width=canvas.height=96;F.artwork?.draw(canvas.getContext('2d'),0,0,96,96);
   const old=this.current,next=this.current=F.el('div',{class:'home-ambient-picture'},this.root);next.style.backgroundImage='url('+canvas.toDataURL('image/jpeg',.65)+')';
   this.outgoing?.remove();this.outgoing=old;
   if(state.reduced){old?.remove();return;}
   next.animate([{opacity:0},{opacity:1}],{duration:900,easing:'ease-out'});
   if(old)old.animate([{opacity:1},{opacity:0}],{duration:900,easing:'ease-out'}).finished.catch(()=>{}).then(()=>old.remove());
  }
 }
 F.AmbientBackground=AmbientBackground;
})();
