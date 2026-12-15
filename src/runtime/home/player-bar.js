/* Global playback HUD. Its inputs contain no spatial-surface state. */
(() => {
 const F=Folia;
 class HomePlayerBar {
  constructor(parent){
   this.root=F.el('aside',{class:'home-player-bar','aria-label':'全域播放控制',hidden:''},parent);
   const track=F.el('button',{class:'home-player-track','aria-label':'開啟播放器'},this.root);track.onclick=()=>F.spaces.play();
   this.art=F.el('span',{class:'home-player-art','aria-hidden':'true'},track);const copy=F.el('span',{class:'home-player-copy'},track);this.title=F.el('strong',{},copy);this.artist=F.el('small',{},copy);
   const transport=F.el('div',{class:'home-player-transport'},this.root);
   this.previous=F.el('button',{class:'home-player-skip',text:'‹','aria-label':'上一首'},transport);this.previous.onclick=()=>document.getElementById('prevBtn').click();
   this.play=F.el('button',{text:'▶','aria-label':'播放'},transport);this.play.onclick=()=>document.getElementById('playBtn').click();
   this.next=F.el('button',{class:'home-player-skip',text:'›','aria-label':'下一首'},transport);this.next.onclick=()=>document.getElementById('nextBtn').click();
   const timeline=F.el('div',{class:'home-player-timeline'},this.root);this.clock=F.el('small',{},timeline);this.seek=F.el('input',{type:'range',min:0,max:1,step:.001,value:0,'aria-label':'播放進度'},timeline);this.duration=F.el('small',{},timeline);
   this.seek.oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=+this.seek.value*audio.duration;};
   const volume=F.el('label',{class:'home-player-volume'},this.root);F.el('span',{text:'♪','aria-hidden':'true'},volume);this.volume=F.el('input',{type:'range',min:0,max:1,step:.01,value:1,'aria-label':'音量'},volume);
   this.volume.oninput=()=>{const slider=document.getElementById('volSlider');slider.value=this.volume.value;slider.dispatchEvent(new Event('input',{bubbles:true}));};
   const open=F.el('button',{class:'home-player-open',text:'↗','aria-label':'開啟播放舞台'},this.root);open.onclick=()=>F.spaces.play();
  }
  time(value){const seconds=Math.max(0,Math.floor(value||0));return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
  tick(state){
   this.root.hidden=!state.track;if(!state.track)return;
   if(this.title.textContent!==state.track.title)this.title.textContent=state.track.title;
   if(this.artist.textContent!==F.musicName(state.track.artist))this.artist.textContent=F.musicName(state.track.artist);
   const action=playbackAction();
   if(this.play.getAttribute('aria-label')!==action){this.play.textContent=action==='播放'?'▶':'Ⅱ';this.play.setAttribute('aria-label',action);}
   if(this.clock.textContent!==this.time(state.time))this.clock.textContent=this.time(state.time);
   if(this.duration.textContent!==this.time(state.duration))this.duration.textContent=this.time(state.duration);
   this.seek.value=state.duration?F.clamp(state.time/state.duration):0;
   this.volume.value=state.volume;
   const key=String(state.track.id)+':'+state.artworkRevision;
   if(key!==this.artKey){this.artKey=key;const url=F.spaces.artURL(state.track);this.art.style.backgroundImage=url?'url('+JSON.stringify(url)+')':'';}
  }
 }
 F.HomePlayerBar=HomePlayerBar;
})();
