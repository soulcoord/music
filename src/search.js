/* Online song search. Library filtering is handled in the library view. */
(() => {
 const F=Folia;let open=false,query='',items=[],selected=0,generation=0,timer,controller,lastQuery='';
 const view=document.createElement('section');view.id='foliaSearch';view.className='folia-search-view';view.setAttribute('role','dialog');view.setAttribute('aria-label','搜尋歌曲');
 view.innerHTML='<header class="folia-search-header"><div><div class="folia-search-kicker">DISCOVER & PLAY</div><div class="folia-search-title">Search</div></div><button class="folia-search-close" id="foliaSearchClose" aria-label="關閉搜尋">×</button></header><div class="folia-search-field"><input id="foliaSearchInput" class="folia-search-input" placeholder="搜尋歌曲或歌手…" aria-label="搜尋歌曲或歌手" autocomplete="off"></div><div class="search-status"><span id="foliaSearchHint" role="status"></span><button type="button" class="folia-search-retry" hidden>重試</button></div><div class="folia-search-scroll"><div class="folia-search-grid" id="foliaSearchGrid"></div></div><div class="folia-search-focus" aria-hidden="true"></div><footer class="folia-search-footer"><span>↑ ↓ 選取 · Enter 播放 · Esc 返回</span><span>Ctrl / Cmd + K</span></footer>';
 document.body.append(view);const input=view.querySelector('input'),grid=view.querySelector('#foliaSearchGrid'),status=view.querySelector('#foliaSearchHint'),retry=view.querySelector('.folia-search-retry');
 const formatTime=value=>Number(value)>0?Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0'):'';
 function highlight(){for(const [i,node] of [...grid.querySelectorAll('[data-result]')].entries()){node.classList.toggle('selected',i===selected);node.setAttribute('aria-selected',String(i===selected));}const song=items[selected];const focus=view.querySelector('.folia-search-focus');if(song){focus.style.backgroundImage=song.cover?'url('+JSON.stringify(song.cover)+')':'';focus.classList.add('visible');}else focus.classList.remove('visible');}
 function render(songs){items=songs;selected=Math.min(selected,Math.max(items.length-1,0));grid.replaceChildren();if(!items.length){const empty=document.createElement('div');empty.className='folia-search-empty';empty.textContent=query?'找不到符合的歌曲':'輸入歌曲或歌手名稱';grid.append(empty);return;}items.forEach((song,i)=>{const row=document.createElement('div');row.className='folia-hit song-row';row.dataset.result=i;row.setAttribute('role','option');const play=document.createElement('button');play.className='song-row-main';play.setAttribute('aria-label','播放 '+song.title);const art=document.createElement('span');art.className='folia-hit-art';if(song.cover)art.style.backgroundImage='url('+JSON.stringify(song.cover)+')';const content=document.createElement('span');content.className='folia-hit-content';const title=document.createElement('strong');title.className='folia-hit-title';title.textContent=song.title;const sub=document.createElement('span');sub.className='folia-hit-sub';sub.textContent=[F.musicName(song.artist),F.musicName(song.album)].filter(Boolean).join(' · ');content.append(title,sub);const duration=document.createElement('span');duration.className='song-row-duration';duration.textContent=formatTime(song.duration);const icon=document.createElement('span');icon.className='song-row-play';icon.textContent='▶';play.append(art,content,duration,icon);play.onclick=()=>choose(i);const more=document.createElement('button');more.className='song-row-more';more.textContent='⋯';more.setAttribute('aria-label',song.title+' 的操作');more.onclick=e=>{e.stopPropagation();selected=i;highlight();F.trackMenu.open(song,more);};row.append(play,more);grid.append(row);});highlight();}
 async function run(){
  clearTimeout(timer);controller?.abort();controller=new AbortController();const id=++generation;
  if(!open)return;
  lastQuery=query;retry.hidden=true;
  if(!query){grid.classList.remove('is-loading');status.textContent='';render([]);return;}
  items=[];selected=0;grid.replaceChildren();highlight();
  status.textContent='搜尋中…';grid.classList.add('is-loading');
  try{
   const result=await F.music.search(query,{size:20,signal:controller.signal});
   if(id!==generation||!open)return;
   render(result.songs);
   status.textContent=result.songs.length?`${result.total} 首符合的歌曲`:'';
  }catch(error){
   if(id!==generation||!open||error.name==='AbortError')return;
   lastQuery='';status.textContent=error.message;retry.hidden=false;
  }finally{if(id===generation)grid.classList.remove('is-loading');}
 }
 async function choose(index,{queueOnly=false}={}){const song=items[index];if(!song)return;selected=index;highlight();try{if(queueOnly){F.library.enqueue(song);showToast('已加入佇列');}else{await F.library.playOne(song,{keepOpen:true});}}catch(error){showToast('無法播放：'+error.message);}}
 function toggle(force){const next=typeof force==='boolean'?force:!open;if(next===open)return;open=next;view.classList.toggle('open',open);if(open){query='';input.value='';items=[];selected=0;lastQuery='';status.textContent='';retry.hidden=true;render([]);setTimeout(()=>input.focus(),30);}else{controller?.abort();grid.classList.remove('is-loading');clearTimeout(timer);generation++;}F.spaces?.syncOverlay();}
 retry.onclick=()=>{input.focus();run();};
 view.querySelector('#foliaSearchClose').onclick=()=>{toggle(false);F.spaces?.home?.();};input.oninput=()=>{query=input.value.trim();selected=0;controller?.abort();generation++;clearTimeout(timer);timer=setTimeout(run,300);};input.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(items.length){selected=(selected+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;highlight();grid.querySelectorAll('[data-result]')[selected]?.scrollIntoView({block:'nearest'});}}else if(e.key==='Enter'){e.preventDefault();if(query!==lastQuery){clearTimeout(timer);run();}else choose(selected,{queueOnly:e.shiftKey});}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();toggle(false);F.spaces?.home?.();}};
 F.search={toggle,choose,highlight,getItems:()=>items.slice()};
})();
