(() => {
 const F=Folia;
 class DepthProjector {
  static resolve(card,viewport,settings={}){
   const distance=Math.hypot(card.centerX-viewport.width/2,card.centerY-viewport.height/2),max=Math.max(1,Math.hypot(viewport.width/2,viewport.height/2)),t=F.clamp(distance/max);
   return{t,scale:1,opacity:F.lerp(1,settings.minOpacity??.68,t),band:t<.35?'near':t<.7?'mid':'far'};
  }
 }
 F.DepthProjector=DepthProjector;
})();
