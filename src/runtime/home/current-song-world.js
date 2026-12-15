/* Home is a view of the existing global player and lyric runtime. */
(() => {
 const F=Folia,el=F.el;
 class CurrentSongWorld {
  constructor(){this.generation=0;this.id=null;this.url='';this.root=el('section',{class:'current-song-world',id:'currentSongWorld','aria-label':'目前播放的歌曲',hidden:''},document.body);
   this.root.innerHTML=`
    <div class="song-world-background" aria-hidden="true"><div class="song-world-image"></div><div class="song-world-image"></div><div class="song-world-wash"></div></div>
    <div class="song-world-empty">
      <small>FOLIA &nbsp; / &nbsp; LISTENING ROOM</small>
      <h1>選一首歌，<br>讓唱片轉起來。</h1>
      <p>從音樂庫挑一首，或匯入本機音訊與同名歌詞。</p>
      <button class="song-world-search">搜尋音樂 ↗</button><button class="room-import">＋ 匯入檔案</button>
    </div>
    <div class="song-world-content">
      <div class="song-world-lyrics" aria-live="off">
        <small class="room-index"></small>
        <button class="song-world-previous"></button>
        <button class="song-world-current"></button>
        <button class="song-world-next"></button>
        <button class="room-lyrics-import">＋ 匯入歌詞</button>
      </div>
      <div class="song-world-song">
        <button class="song-world-art-button" aria-label="進入沉浸播放器"><i class="room-disc" aria-hidden="true"></i><img class="song-world-art" alt=""><span>進入沉浸播放器 ↗</span></button>
        <div class="song-world-meta"><small></small><h1></h1><p></p></div>
        <div class="song-world-progress"><span class="song-world-time">0:00</span><input type="range" min="0" max="1" step="0.001" value="0" aria-label="播放進度"><span class="song-world-duration">0:00</span></div>
        <div class="song-world-controls"><button data-action="expand" class="song-world-expand">沉浸模式 ↗</button></div>
      </div>
    </div>`;
   this.bg=[...this.root.querySelectorAll('.song-world-image')];this.art=this.root.querySelector('.song-world-art');this.previous=this.root.querySelector('.song-world-previous');this.current=this.root.querySelector('.song-world-current');this.next=this.root.querySelector('.song-world-next');this.title=this.root.querySelector('.song-world-meta h1');this.artist=this.root.querySelector('.song-world-meta p');this.seek=this.root.querySelector('input');this.clock=this.root.querySelector('.song-world-time');this.duration=this.root.querySelector('.song-world-duration');this.browser=new F.HomePlaylistBrowser(this);
   this.root.querySelector('.song-world-search').onclick=()=>F.spaces.search();this.root.querySelector('.song-world-art-button').onclick=()=>F.spaces.play();this.root.querySelector('[data-action="expand"]').onclick=()=>F.spaces.play();this.seek.oninput=()=>{if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=Number(this.seek.value)*audio.duration;};
   const find=selector=>this.root.querySelector(selector);
   this.status=find('.song-world-meta small');this.counter=find('.room-index');
   this.importLyrics=find('.room-lyrics-import');
   this.importLyrics.onclick=()=>$('uploadLrcBtn').click();
   find('.room-import').onclick=()=>$('fileInput').click();
   const controls=find('.song-world-controls');
   for(const [key,label] of [['prev','上一首'],['play','播放'],['next','下一首']]){
     const button=el('button',{'data-action':key,'aria-label':label});
     button.innerHTML=icons[key];button.onclick=()=>$(key+'Btn').click();
     controls.insertBefore(button,find('.song-world-expand'));
     if(key==='play')this.play=button;
   }
   for(const button of [this.previous,this.current,this.next]){
     button.onclick=()=>F.playback.seekToLyricTime(button.lineTime);
   }
  }
  show(value){this.root.hidden=!value;if(value)this.browser.refresh();else this.browser.closeSheet();}
  fmt(t){const n=Math.max(0,Math.floor(Number(t)||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
  async setArtwork(track,url){const request=++this.generation;if(!url){this.art.removeAttribute('src');this.bg.forEach(x=>x.classList.remove('visible'));return;}try{const image=new Image();image.src=url;await image.decode();if(request!==this.generation||this.id!==String(track.id))return;const cap=Math.min(336,Math.max(144,Math.floor(Math.min(image.naturalWidth,image.naturalHeight)/Math.max(1,devicePixelRatio))));this.root.style.setProperty('--song-art-cap',cap+'px');this.art.src=url;const incoming=this.bg[(this.slot=(this.slot||0)^1)],outgoing=this.bg[this.slot^1];incoming.style.backgroundImage='url('+JSON.stringify(url)+')';requestAnimationFrame(()=>{if(request!==this.generation)return;incoming.classList.add('visible');outgoing.classList.remove('visible');});}catch{if(request===this.generation){this.art.removeAttribute('src');this.bg.forEach(x=>x.classList.remove('visible'));}}}
  tick(state){this.browser.tick(state);const track=state.track;this.root.classList.toggle('has-song',!!track);this.root.classList.toggle('is-paused',state.paused);if(!track){if(this.id!==null){this.id=null;this.generation++;this.art.removeAttribute('src');this.bg.forEach(x=>x.classList.remove('visible'));}return;}
   const id=String(track.id),url=F.library.artOf(track)||F.spaces.artURL(track);if(id!==this.id||url!==this.url){this.id=id;this.url=url;this.setArtwork(track,url);}if(this.title.textContent!==(track.title||''))this.title.title=this.title.textContent=track.title||'';const artist=F.musicName(track.artist);if(this.artist.textContent!==artist)this.artist.title=this.artist.textContent=artist;
   const set=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
   const time=this.fmt(state.time),duration=this.fmt(state.duration||track.duration);
   set(this.clock,time);set(this.duration,duration);
   const progress=state.duration?F.clamp(state.time/state.duration):0;
   const step=Math.round(progress*1000);
   if(this.lastStep!==step||this.seek.disabled!==!state.duration){
     this.seek.disabled=!state.duration;this.lastStep=step;this.seek.value=progress;
     this.seek.style.setProperty('--elapsed',step/10+'%');
   }
   if(this.seek.getAttribute('aria-valuetext')!==time+' / '+duration)this.seek.setAttribute('aria-valuetext',time+' / '+duration);
   const waiting=state.paused&&pendingPlayback!==null;
   const action=playbackAction();
   if(this.play.getAttribute('aria-label')!==action){
     this.play.innerHTML=state.paused&&!waiting?icons.play:icons.pause;
     this.play.setAttribute('aria-label',action);
   }
   const number=n=>String(n).padStart(2,'0');
   set(this.status,(waiting?'連線中':state.paused?'已暫停':'播放中')+'   /   '+number(currentIndex+1)+' — '+number(playlist.length));
   const r=state.lyricRuntime,lines=state.lines||[],index=r.activeLineIndex>=0?r.activeLineIndex:r.recentCompletedLineIndex;
   const active=r.activeLine||r.recentCompletedLine;
   const status=F.lyricsState?.status;
   const label=status==='loading'?'讀取歌詞中':status==='error'?'歌詞載入失敗':'尚無同步歌詞';
   set(this.counter,r.staticOnly?'歌詞  /  純文字':lines.length?'歌詞  /  '+number(Math.max(1,index+1))+' — '+number(lines.length):label);
   this.importLyrics.hidden=!!lines.length||status==='loading';
   const trio=r.staticOnly?[null,lines[0],lines[1]]:[lines[index-1],active,r.upcomingLine];
   [this.previous,this.current,this.next].forEach((node,i)=>{
     const line=trio[i],text=line?.text||'';
     if(node.textContent!==text||node.lineTime!==line?.start||node.disabled!==(!state.duration||!!r.staticOnly)){
       set(node,text);node.hidden=!text;node.lineTime=line?.start;node.disabled=!state.duration||!!r.staticOnly;
       node.title=node.disabled||!line?'':'跳至 '+this.fmt(F.playback.playbackTime(line.start));
     }
   });
   this.root.classList.toggle('has-lyrics',!!lines.length);
  }
 }
 F.CurrentSongWorld=CurrentSongWorld;
})();
