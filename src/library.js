
(() => {
  'use strict';
  const body=document.body;
  const dbp=typeof dbPromise!=='undefined'?dbPromise:null;
  const previews=new Map();
  let isOpen=false,tab='songs',query='',tracks=[],lists=[],items=[],detail=null;
  const icons={library:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/><path d="M8 7h8M8 11h6"/></svg>',pause:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>',play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>'};
  function esc(s){return typeof escapeHTML==='function'?escapeHTML(String(s??'')):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function artOf(t){if(t?.cover)return t.cover;if(!t?.picture)return '';if(typeof t.picture==='string')return t.picture;if(t.picture instanceof Blob){const k=t.id??t;if(!previews.has(k))previews.set(k,URL.createObjectURL(t.picture));return previews.get(k);}return '';}
  function setArt(el,url){if(!el)return;const clean=String(url||'').replace(/["\\\n\r]/g,c=>encodeURIComponent(c));el.style.backgroundImage=clean?`url("${clean}")`:'';}
  function pruneArt(){
    const live=new Set([...tracks,...playlist,...(Folia.currentSongWorld?.browser.tracks||[])].filter(t=>!t.cover&&t.picture instanceof Blob).map(t=>t.id??t));
    for(const [key,url] of previews)if(!live.has(key)){URL.revokeObjectURL(url);previews.delete(key);}
  }
  let readGeneration=0;
  async function fetchLibrary(){
    const generation=++readGeneration;
    try{
      const db=await dbp;
      const result=await Promise.all(['tracks','playlists'].map(s=>dbRequest(db,s,'getAll')));
      if(generation!==readGeneration)return;
      [tracks,lists]=result;pruneArt();
    }catch(e){showToast('無法讀取音樂庫：'+e.message);}
  }
  const hydrate=hydrateTrack;
  async function playTracks(selected,start=0){
    const songs=selected.map(hydrate),usable=songs.filter(Boolean);
    if(!usable.length)return showToast('這些歌曲沒有可用的音源');
    const index=songs.slice(0,Math.max(0,start)).filter(Boolean).length;
    const pending=replaceQueue(usable,Math.min(index,usable.length-1));
    toggle(false);await pending;
  }
  async function playOne(t,{keepOpen=false}={}){if(!t)return;const idx=Array.isArray(playlist)?playlist.findIndex(p=>String(p.id)===String(t.id)):-1;
    if(idx>=0){if(t.isRemote)playlist[idx]={...playlist[idx],...t};if(!keepOpen)toggle(false);return loadTrack(idx,true);}
    const song=hydrate(t);if(!song){typeof showToast==='function'&&showToast('這首歌曲目前無法播放');return;}
    playlist.push(song);if(typeof renderPlaylist==='function')renderPlaylist();
    document.getElementById('emptyState')?.classList.add('hidden');if(!keepOpen)toggle(false);return loadTrack(playlist.length-1,true);
  }
  function groupFor(kind){
    if(kind==='songs')return tracks.map(t=>({kind:'song',title:t.title||'未命名歌曲',sub:Folia.musicName(t.artist)||'未知歌手',track:t,songs:[t],art:artOf(t),id:t.id}));
    if(kind==='lists')return lists.map(l=>{const set=new Set((l.trackIds||[]).map(String));const ordered=(l.trackIds||[]).map(id=>tracks.find(t=>String(t.id)===String(id))).filter(Boolean);return{kind:'list',title:l.name||'未命名歌單',sub:`${ordered.length} 首歌曲`,songs:ordered,art:ordered.map(artOf).find(Boolean)||'',id:l.id};});
    const groups=new Map();
    for(const t of tracks){
      const artist=String(Folia.musicName(t.artist)||'未知歌手').trim();
      const alb=String(Folia.musicName(t.album)||t.albumName||t.albumTitle||t.metadata?.album||'').trim();
      const isAlbum=kind==='albums';
      const key=isAlbum?(t.platform&&t.album?.id&&t.album.id!=='0'?t.platform+':'+t.album.id:(alb?`${alb.toLowerCase()}::${String(t.albumArtist||'').toLowerCase()}`:'__UNLABELED__')):(t.platform&&t.artist?.id?t.platform+':'+t.artist.id:artist.toLowerCase());
      if(!groups.has(key)) groups.set(key,{kind:isAlbum?'album':'artist',title:isAlbum?(alb||'未標記專輯'):artist,sub:'',songs:[],art:'',id:key,unlabeled:isAlbum&&!alb});
      const g=groups.get(key);g.songs.push(t);if(!g.art)g.art=artOf(t);
    }
    return [...groups.values()].map(g=>({...g,sub:`${g.songs.length} 首歌曲${g.unlabeled?' · 原始資料未包含專輯名稱':''}`}));
  }
  function matches(item,q){return !q||`${item.title} ${item.sub} ${item.songs.map(t=>`${t.title||''} ${Folia.musicName(t.artist)}`).join(' ')}`.toLowerCase().includes(q)}
  const shapes=['hero','','','','wide','tall','','wide','','',''];
  function cardHTML(it,i){const kindText={song:'TRACK',album:'ALBUM',artist:'ARTIST',list:'PLAYLIST'}[it.kind];
    const desc=it.kind==='song'?it.sub:`${it.songs.length} 首歌曲`;
    const rows=it.songs.slice(0,5).map((t,j)=>`<div class="bravais-back-row"><span>${String(j+1).padStart(2,'0')}</span><b>${esc(t.title||'未命名歌曲')}</b></div>`).join('');
    return `<article class="bravais-card ${shapes[i%shapes.length]}" tabindex="0" role="button" aria-label="${esc(it.title)}，查看資訊" data-kind="${it.kind}" data-id="${esc(it.id)}" data-idx="${i}">
      <div class="bravais-face bravais-front ${it.art?'':'bravais-noart'}"><div class="bravais-badge">${kindText} ${it.kind==='song'?String(i+1).padStart(2,'0'):''}</div><div class="bravais-card-copy"><div class="bravais-song">${esc(it.title)}</div><div class="bravais-artist">${esc(desc)}</div></div></div>
    </article>`;
  }
  let wall=null;
  function render(){
    const source=detail?detail.songs.map(t=>({kind:'song',title:t.title,sub:Folia.musicName(t.artist),songs:[t],track:t,art:artOf(t),id:t.id})):groupFor(tab);
    items=source.filter(it=>matches(it,query));wall.setItems(items,{title:detail?.title||tab});syncNow();
  }
  function showDetail(it){if(it.kind==='song'){wall.focus(it.id,true);return;}detail=it;const songs=it.songs.map(t=>({kind:'song',title:t.title,sub:Folia.musicName(t.artist),songs:[t],track:t,art:artOf(t),id:t.id}));wall.setItems(songs,{remember:true,title:it.title});}
  function editMetadata(t){
    document.getElementById('foliaMetadataEditor')?.remove();const form=Folia.el('form',{id:'foliaMetadataEditor',class:'folia-command open',role:'dialog','aria-label':'Edit track metadata'},body);Folia.el('h2',{text:'Track information'},form);for(const key of ['title','artist','album']){const label=Folia.el('label',{text:key},form);Folia.el('input',{name:key,value:key==='title'?t.title:Folia.musicName(t[key]),required:key==='title'?'required':'','aria-label':key},label).required=key==='title';}const row=Folia.el('div',{class:'wall-info-actions'},form);Folia.el('button',{type:'submit',text:'Save'},row);Folia.el('button',{type:'button',text:'Cancel'},row).onclick=()=>form.remove();form.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();form.remove();}};form.onsubmit=async e=>{e.preventDefault();const data=new FormData(form),next={title:String(data.get('title')).trim(),artist:String(data.get('artist')).trim(),album:String(data.get('album')).trim()};if(!next.title)return;if(t.provider==='music-hi'){next.artist={...t.artist,name:next.artist};next.album={...t.album,name:next.album};}try{const db=await dbp;await new Promise((resolve,reject)=>{const tx=db.transaction('tracks','readwrite'),store=tx.objectStore('tracks'),get=store.get(t.id);get.onsuccess=()=>get.result?store.put({...get.result,...next}):tx.abort();tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('歌曲已移除'));});for(const track of playlist)if(track.id===t.id)Object.assign(track,next);if(playlist[currentIndex]?.id===t.id){document.getElementById('trackTitle').textContent=next.title;document.getElementById('trackArtist').textContent=Folia.musicName(next.artist);Object.assign(Folia.runtime.track,next);Folia.runtime.lyrics.invalidate();}await fetchLibrary();render();Folia.emit('collections-changed');renderPlaylist();form.remove();}catch(error){showToast('Save failed: '+error.message);}};form.elements.title.focus();
  }
  function closeDetail(){detail=null;}
  async function removeItem(item){
    if(!item||!dbp)return false;
    const isList=['list','playlist'].includes(item.kind),selected=item.songs||[item.track].filter(Boolean),ids=new Set(selected.map(track=>String(track.id)));
    if(!isList&&!ids.size)return false;
    const db=await dbp;
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(isList?['playlists']:['tracks','playlists'],'readwrite'),playlists=tx.objectStore('playlists');
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Delete aborted'));
      if(isList)playlists.delete(item.id);
      else{
        for(const track of selected)tx.objectStore('tracks').delete(track.id);
        const cursor=playlists.openCursor();cursor.onsuccess=()=>{const entry=cursor.result;if(!entry)return;const list=entry.value,next=(list.trackIds||[]).filter(id=>!ids.has(String(id)));if(next.length!==(list.trackIds||[]).length)entry.update({...list,trackIds:next});entry.continue();};
      }
    });
    if(detail){if(isList&&String(detail.id)===String(item.id))detail=null;else if(!isList){detail.songs=detail.songs.filter(track=>!ids.has(String(track.id)));if(!detail.songs.length)detail=null;}}
    wall.history=[];await fetchLibrary();render();loadSavedPlaylists();Folia.emit('collections-changed');showToast(isList?'歌單已刪除':'已從音樂庫刪除');return true;
  }
  function syncNow(){wall?.updatePlaying(playlist[currentIndex]?.id);}
  function build(){
    const view=document.createElement('section');view.id='foliaLibrary';view.className='bravais-view wall-space';view.setAttribute('role','dialog');view.setAttribute('aria-label','Bravais Library');view.innerHTML='<div id="foliaLibraryWall"></div>';body.append(view);
    wall=new Folia.WallEngine(document.getElementById('foliaLibraryWall'),{label:'BRAVAIS',close:()=>toggle(false),open:showDetail,playCollection:it=>playTracks(it.songs),play:it=>playOne(it.songs[0],{keepOpen:true}),playAll:shuffle=>{const songs=wall.items.flatMap(it=>it.songs);playTracks(shuffle?[...songs].sort((a,b)=>Folia.hash(a.id+Date.now())-Folia.hash(b.id+Date.now())):songs);},add:it=>{for(const song of (it?.songs||wall.items.flatMap(i=>i.songs)))enqueue(song);showToast('Added to queue');}});
    wall.tool('Edit selected metadata',()=>{const item=wall.items.find(i=>String(i.id)===wall.selected);if(item?.kind==='song')editMetadata(item.songs[0]);});
    wall.options.remove=removeItem;wall.options.removeLabel=item=>['list','playlist'].includes(item.kind)?'刪除歌單':item.kind==='song'?'從音樂庫刪除':'刪除此群組的歌曲';
  }
  async function toggle(force){isOpen=typeof force==='boolean'?force:!isOpen;body.classList.toggle('bravais-open',isOpen);document.getElementById('foliaLibrary').classList.toggle('open',isOpen);if(isOpen){body.classList.remove('ui-hidden');await fetchLibrary();detail=null;query='';wall.history=[];render();requestAnimationFrame(()=>requestAnimationFrame(()=>{if(isOpen)wall.root.focus({preventScroll:true});}));}Folia.spaces?.syncOverlay();}
  function enqueue(track,next=false){const song=hydrate(track);if(!song)return false;if(next)playlist.splice(currentIndex+1,0,song);else playlist.push(song);if(currentIndex<0)loadTrack(0,false);else renderPlaylist();document.getElementById('emptyState')?.classList.add('hidden');return true;}
  Folia.library={pruneArt,toggle,refresh:fetchLibrary,getTracks:()=>tracks.slice(),getLists:()=>lists.slice(),playOne,playTracks,artOf,enqueue,remove:removeItem,get wall(){return wall;}};
  document.getElementById('audioPlayer')?.addEventListener('play',syncNow);document.getElementById('audioPlayer')?.addEventListener('pause',syncNow);
  build();
})();

