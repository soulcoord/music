
(() => {
  'use strict';
  let open=false,kind='local',query='',items=[],selected=0,timer=0,reqId=0;
  const $id=id=>document.getElementById(id);
  function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
  function make(){
    if($id('foliaSearch'))return;
    const el=document.createElement('section');el.id='foliaSearch';el.className='folia-search-view';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','探索音樂');
    el.innerHTML=`<div class="folia-search-header"><div><div class="folia-search-kicker">DISCOVER &amp; PLAY</div><div class="folia-search-title">探索音樂<span style="color:rgba(255,255,255,.32)">.</span></div></div><button class="folia-search-close" aria-label="關閉搜尋" id="foliaSearchClose">×</button></div>
      <div class="folia-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 5 5"/></svg><input id="foliaSearchInput" class="folia-search-input" placeholder="歌曲、歌手、專輯…" autocomplete="off" aria-label="搜尋內容"></div>
      <div class="folia-search-cats" role="tablist"><button class="folia-search-cat active" data-kind="local" role="tab" aria-selected="true">我的音樂庫</button><button class="folia-search-cat" data-kind="online" role="tab" aria-selected="false">網路搜尋</button><span class="folia-search-desc" id="foliaSearchHint">搜尋已收藏的音樂</span></div>
      <div class="folia-search-scroll"><div id="foliaSearchGrid" class="folia-search-grid"></div></div>
      <div class="folia-search-footer"><span>↑ ↓ 選取 · Enter 開始播放或加入 · Esc 返回</span><span>Ctrl / Cmd + K 開啟搜尋</span></div>`;
    document.body.appendChild(el);
    $id('foliaSearchClose').onclick=()=>toggle(false);
    $id('foliaSearchInput').addEventListener('input',e=>{query=e.target.value.trim();selected=0;clearTimeout(timer);if(kind==='online'){if(!query){render([]);return;}timer=setTimeout(()=>run(),380);}else run()});
    el.querySelector('.folia-search-cats').addEventListener('click',e=>{const btn=e.target.closest('[data-kind]');if(!btn)return;kind=btn.dataset.kind;selected=0;el.querySelectorAll('[data-kind]').forEach(b=>{const active=b===btn;b.classList.toggle('active',active);b.setAttribute('aria-selected',active?'true':'false')});$id('foliaSearchHint').textContent=kind==='local'?'搜尋已收藏的音樂':'使用本機 Bridge 查找線上歌曲';run()});
    $id('foliaSearchGrid').addEventListener('click',e=>{const btn=e.target.closest('[data-result]');if(btn)choose(Number(btn.dataset.result))});
    $id('foliaSearchInput').addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!items.length)return;selected=(selected+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;highlight();}
      else if(e.key==='Enter'){e.preventDefault();if(kind==='online'&&(!items.length||query!==lastOnlineQuery)){clearTimeout(timer);run();return;}choose(selected);}
      else if(e.key==='Escape'){e.preventDefault();toggle(false)}
    });
  }
  let lastOnlineQuery='';
  function toggle(force){const next=typeof force==='boolean'?force:!open;if(next===open)return;open=next;const el=$id('foliaSearch');if(!el)return;el.classList.toggle('open',open);
    if(open){kind='local';selected=0;el.querySelectorAll('[data-kind]').forEach(b=>{const active=b.dataset.kind==='local';b.classList.toggle('active',active);b.setAttribute('aria-selected',active?'true':'false')});$id('foliaSearchHint').textContent='搜尋已收藏的音樂';$id('foliaSearchInput').value='';query='';document.body.classList.remove('ui-hidden');Folia.library?.refresh().then(()=>{if(open&&kind==='local')run()});setTimeout(()=>$id('foliaSearchInput')?.focus(),30);run();}
    else{clearTimeout(timer);reqId++;query='';$id('foliaSearchInput').blur();}
  }
  function setArt(el,url){if(!el||!url)return;el.style.backgroundImage=`url("${String(url).replace(/["\\\n\r]/g,c=>encodeURIComponent(c))}")`}
  function render(data){items=data||[];selected=Math.min(selected,Math.max(0,items.length-1));const grid=$id('foliaSearchGrid');if(!grid)return;
    if(!items.length){grid.innerHTML=`<div class="folia-search-empty" style="grid-column:1/-1">${kind==='local'?(query?'找不到符合的收藏歌曲':'你的音樂庫還沒有歌曲，或尚未開始搜尋。'):query?'沒有找到符合的線上歌曲':'輸入關鍵字，開始搜尋線上音樂'}<div style="margin-top:18px"><button class="folia-btn" id="foliaImport">匯入本機音樂</button></div></div>`;grid.querySelector('#foliaImport')?.addEventListener('click',()=>{$id('fileInput')?.click();toggle(false)});return;}
    grid.innerHTML=items.map((it,i)=>`<button class="folia-hit ${i===selected?'selected':''}" data-result="${i}" aria-label="${esc(it.title)} ${esc(it.artist)}"><span class="folia-hit-art" data-cover="${i}">${it.art?'':'♫'}</span><span class="folia-hit-content"><span class="folia-hit-title" style="display:block">${esc(it.title)}</span><span class="folia-hit-sub" style="display:block">${esc(it.artist||'未知歌手')}</span></span><span class="folia-hit-action">${it.remote?'加入':'播放'}</span></button>`).join('');
    grid.querySelectorAll('[data-cover]').forEach(n=>setArt(n,items[Number(n.dataset.cover)]?.art));
  }
  function highlight(){const els=[...$id('foliaSearchGrid').querySelectorAll('[data-result]')];els.forEach((el,i)=>el.classList.toggle('selected',i===selected));els[selected]?.scrollIntoView({block:'nearest',behavior:'smooth'});}
  async function run(){const id=++reqId;if(!open)return;
    if(kind==='local'){
      const tracks=Folia.library?.getTracks()||[];const q=query.toLowerCase();render(tracks.filter(t=>!q||`${t.title||''} ${t.artist||''} ${t.album||t.albumName||''}`.toLowerCase().includes(q)).slice(0,150).map(t=>({title:t.title||'未命名歌曲',artist:t.artist||'未知歌手',art:Folia.library?.artOf(t)||'',track:t,remote:false})));
      return;
    }
    if(!query){render([]);return;}lastOnlineQuery=query;$id('foliaSearchGrid').innerHTML='<div class="folia-search-empty" style="grid-column:1/-1"><span class="folia-search-loading"></span>正在搜尋線上歌曲…</div>';
    try{
      if(typeof bridgeJSON!=='function')throw Error('播放器的 Bridge 搜尋功能尚未載入');
      const response=await bridgeJSON('/api/search?q='+encodeURIComponent(query));if(id!==reqId||!open||kind!=='online')return;
      render((response.results||[]).slice(0,80).map(r=>({title:r.title||'未命名歌曲',artist:r.singer||'未知歌手',remote:true,playPage:r.playPage,art:''})));
    }catch(e){if(id!==reqId||!open)return;items=[];$id('foliaSearchGrid').innerHTML=`<div class="folia-search-empty" style="grid-column:1/-1">無法完成網路搜尋：${esc(e.message||String(e))}<div style="font-size:.78rem;margin-top:12px">請確認本機 Bridge 已啟動；本機音樂庫不受影響。</div></div>`;}
  }
  async function choose(idx){const it=items[idx];if(!it)return;selected=idx;highlight();
    if(it.remote){if(!it.playPage)return;const button=$id('foliaSearchGrid').querySelector(`[data-result="${idx}"]`);if(button)button.disabled=true;
      try{if(typeof addRemoteTrack==='function'){await addRemoteTrack(it.playPage);toggle(false)}else throw Error('目前無法加入遠端歌曲');}finally{if(button)button.disabled=false;}
    }else{await Folia.library?.playOne(it.track);toggle(false);}
  }
  // Capture the original button before the old drawer's handler sees the click.
  document.addEventListener('click',e=>{if(e.target.closest('#searchBtn')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();toggle(true)}},true);
  window.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();toggle(true);return;}
    if(e.key==='Escape'&&open){e.preventDefault();e.stopImmediatePropagation();toggle(false)}
  },true);
  Folia.search={toggle};
  make();
})();

