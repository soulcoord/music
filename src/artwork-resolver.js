
(() => {
  const checked = new Set();
  const jobs = new Map();
  const MIN_ART = 760;

  function keyOf(track){ return String(track?.id || `${track?.title||''}::${track?.artist||''}`); }
  function isAppleHd(url){ return typeof url==='string' && /mzstatic\.com/i.test(url) && /(?:900|1000|1200|1400|1500|2000)x/i.test(url); }
  const artUrl=track=>Folia.library.artOf(track);
  function imageSize(url){
    return new Promise(resolve=>{
      if(!url) return resolve({w:0,h:0});
      const im=new Image(); let done=false;
      const finish=(w=0,h=0)=>{if(done)return;done=true;resolve({w,h});};
      im.decoding='async';
      im.onload=()=>finish(im.naturalWidth||0,im.naturalHeight||0);
      im.onerror=()=>finish();
      im.src=url;
      setTimeout(()=>finish(),4500);
    });
  }
  async function persist(track,url){
    try{
      const db=await dbPromise;
      const store=db.transaction('tracks','readwrite').objectStore('tracks');
      const old=await new Promise(res=>{const q=store.get(track.id);q.onsuccess=e=>res(e.target.result);q.onerror=()=>res(null)});
      if(old){ old.picture=url; store.put(old); }
    }catch(e){}
  }
  function setBg(el,url){ if(el) el.style.backgroundImage=url?`url("${String(url).replace(/"/g,'%22')}")`:''; }
  function patchVisible(track,index,url){
    index=playlist.indexOf(track);
    if(index<0)return;
    if(index===currentIndex){
      currentImgUrl=url;
      Folia.emit('artwork-updated',{track,index,url});
      setBg(document.getElementById('v25ClockCover'),url);
      setBg(document.getElementById('v3MonetBackdrop'),url);
      setBg(document.getElementById('foliaLatticeNowArt'),url);
      setBg(document.getElementById('foliaLibraryNowArt'),url);
      if('mediaSession' in navigator){
        try{ navigator.mediaSession.metadata=new MediaMetadata({title:track.title||'',artist:Folia.musicName(track.artist),artwork:[{src:url,sizes:'1200x1200',type:'image/jpeg'}]}); }catch(e){}
      }
      if(typeof sampleArtwork==='function') try{sampleArtwork(url,`${track.title||''} ${Folia.musicName(track.artist)}`)}catch(e){}
    }
    const lattice=document.querySelector(`.lattice-card[data-index="${index}"] .lattice-art`); setBg(lattice,url);
    if(lattice) lattice.classList.remove('no-art');
    try{
      const safeId=(window.CSS&&CSS.escape)?CSS.escape(String(track.id)):String(track.id).replace(/["\\]/g,'\\$&');
      const front=document.querySelector(`.bravais-card[data-kind="song"][data-id="${safeId}"] .bravais-front`); setBg(front,url); if(front) front.classList.remove('bravais-noart');
    }catch(e){}
  }
  async function fetchHd(track){
    const qs=`?title=${encodeURIComponent(track?.title||'')}&artist=${encodeURIComponent(Folia.musicName(track?.artist))}`;
    const data=await bridgeJSON('/api/artwork'+qs);
    return data?.cover||'';
  }
  async function enhance(track,index,{force=false}={}){
    if(!track?.title) return '';
    const k=keyOf(track);
    if(!force && checked.has(k)) return '';
    if(jobs.has(k)) return jobs.get(k);
    const job=Promise.resolve().then(async()=>{
      try{
        let current=artUrl(track);
        if(!force && isAppleHd(current)){ checked.add(k); return current; }
        // Blob artwork is kept unless it is visibly small. Remote URL thumbnails are checked too.
        if(current){
          const {w,h}=await imageSize(current);
          if(!force && w>=MIN_ART && h>=MIN_ART){ checked.add(k); return current; }
          if(track.picture instanceof Blob && Math.max(w,h)>=600){ checked.add(k); return current; }
        }
        const hd=await fetchHd(track);
        checked.add(k);
        if(!hd || hd===current) return current;
        if(keyOf(track)!==k)return '';
        track.picture=hd;
        patchVisible(track,index,hd);
        await persist(track,hd);
        return hd;
      }catch(e){ checked.add(k); return ''; }
      finally{ jobs.delete(k); }
    });
    jobs.set(k,job); return job;
  }

  // Wrap the final playback loader so the current cover upgrades quietly after load.
  if(typeof loadTrack==='function'){
    const prior=loadTrack;
    loadTrack=async function(index,...rest){
      const t=playlist[index];
      const result=await prior.call(this,index,...rest);
      if(t&&playlist[currentIndex]===t) enhance(t,currentIndex);
      return result;
    };
  }

  // Upgrade a bounded number of saved remote thumbnails in the background, without blocking startup.
  async function warm(){
    if(!Array.isArray(playlist)||!playlist.length) return;
    const candidates=playlist.map((t,i)=>({t,i})).filter(x=>x.t?.isRemote).slice(0,28);
    let cursor=0;
    const worker=async()=>{
      while(cursor<candidates.length){
        const n=cursor++; const {t,i}=candidates[n];
        await enhance(t,i);
        await new Promise(r=>setTimeout(r,90));
      }
    };
    await Promise.all([worker(),worker()]);
  }
  window.addEventListener('DOMContentLoaded',()=>setTimeout(warm,850));
  if(document.readyState!=='loading') setTimeout(warm,850);
  window.foliaEnhanceArtwork=(track,index,force=false)=>enhance(track,index,{force});
})();
