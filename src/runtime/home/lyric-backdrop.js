(() => {
 const F=Folia;
 class LyricBackdrop {
  constructor(root){this.root=F.el('div',{class:'home-wall-lyrics','aria-hidden':'true'},root);this.presence=new F.LyricPresenceStage(this.root);this.key='';}
  tick(state,enabled,world){
   const runtime=state.lyricRuntime,line=runtime.activeLine||runtime.recentCompletedLine,upcoming=runtime.upcomingLine;
   const mobile=world?.viewport.width<650,key=(state.track?.id||'')+':'+(line?.start??'')+':'+(line?.text||'')+':'+mobile;
   this.root.hidden=!enabled||!line;
   if(key!==this.key){
    this.key=key;let slot=null;
    if(line){const host=F.el('div',{class:'wall-lyric-frame'},this.root),poses=[['-5%','20%','18%'],['-7%','22%','38%'],['12%','12%','32%'],['20%','-8%','40%'],['12%','-10%','58%']],pose=poses[F.hash(key)%poses.length];host.dataset.anchor=String(F.hash(key)%poses.length);
     Object.assign(host.style,{left:pose[0],right:pose[1],top:pose[2]});F.el('div',{class:'wall-lyric-current',text:line.text},host);F.el('div',{class:'wall-lyric-next',text:upcoming?.text||''},host);slot={host};}
    if(slot&&mobile){const bottom=(world.bounds.y+world.bounds.height-world.wall.cameraY)*world.wall.zoom,y=Math.min(world.available.hudTop-100,Math.max(world.available.top+32,(bottom+world.available.hudTop)/2));slot.host.style.top=y+(F.hash(key)%5-2)*7+'px';}
    this.presence.activate(slot,state.now,{enterDuration:.55,exitDuration:.65,lineTransitionMode:'normal'},state.reduced);
   }
   this.presence.tick(state.now,state.reduced);
  }
  dispose(){this.presence.clear();}
 }
 F.LyricBackdrop=LyricBackdrop;
})();
