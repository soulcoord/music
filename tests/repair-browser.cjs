const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.join(process.env.TEMP,'folia-qa-tools/node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/artwork*',route=>route.fulfill({json:{ok:true,cover:''},headers:{'Access-Control-Allow-Origin':'*'}}));
  await page.goto(pathToFileURL(path.resolve('player.html')).href);
  await page.waitForFunction(()=>document.body.dataset.mainSpace==='home');
  await page.evaluate(async()=>{await dbPromise;await Folia.currentSongWorld.browser.refresh()});
  await page.screenshot({path:'tests/artifacts/listening-room-empty.png'});
  const report=await page.evaluate(async()=>{
   const passed=[],check=(test,label)=>{if(!test)throw Error(label);passed.push(label)};
   const db=await dbPromise;
   const local={id:'A',title:'晨光落在城市的另一側 — 特別收錄現場版',artist:'Folia Ensemble',blob:new Blob(['A']),picture:new Blob(['art'])};
   const remote={id:'B',title:'B',provider:'music-hi',resolver:{sign:'test',time:1},artist:{name:'C'}};
   Folia.music.resolveLyrics=async t=>({songId:t.id,lines:[]});
   let finish,signal;
   Folia.music.resolve=(_,quality,options)=>new Promise(resolve=>{finish=resolve;signal=options.signal});
   const load=replaceQueue([remote]);
   pausePlayback();
   check(signal.aborted,'pause aborts remote');
   finish({url:'https://example.invalid/canceled'});await load;
   check(!audio.hasAttribute('src')&&!playerMedia,'pause cannot restart');
   const retry=resumePlayback();
   replaceQueue([]);
   finish({url:'https://example.invalid/stale'});await retry;
   check(currentIndex===-1&&!playlist.length&&!audio.hasAttribute('src')&&!Folia.runtime.track&&!Folia.timeline.lines.length,'clear cancels pending playback');
   const previous=await dbRequest(db,'tracks','getAll');
   const original=IDBObjectStore.prototype.add;
   IDBObjectStore.prototype.add=function(...args){
     const r=original.apply(this,args);if(this.name==='tracks')r.onsuccess=()=>this.transaction.abort();return r;
   };
   try{
     await handleFiles([new File(['fake'],'abort.WAV',{type:'audio/wav'})]);
     check(!playlist.length&&(await dbRequest(db,'tracks','getAll')).length===previous.length,'aborted import does not enqueue');
     check(!await savePlaylist('add',{id:'failed',trackIds:['A']},[local])&&!await dbRequest(db,'playlists','get','failed'),'playlist rollback atomic');
   }finally{IDBObjectStore.prototype.add=original;}
   const a=hydrateTrack(local),b=hydrateTrack({...local,id:'C',picture:null});
   await replaceQueue([a,b],0,false);
   const art=currentImgUrl,revoked=[];
   const revoke=URL.revokeObjectURL.bind(URL);URL.revokeObjectURL=u=>{revoked.push(u);revoke(u)};
   moveTrack(0,1);moveTrack(-1,0);await removeTrack(-1);
   check(playlist[currentIndex]===a&&currentIndex===1&&playlist.length===2,'index bounds and reorder');
   await removeTrack(1);
   check(audio.paused&&playlist[currentIndex]===b&&revoked.includes(a.url)&&revoked.includes(art),'paused removal releases art and audio');
   await removeTrack(0);check(revoked.includes(b.url)&&currentIndex===-1,'last URL released');
   check(decodeLyrics(Uint8Array.from([255,254,45,78]).buffer)==='中'&&decodeLyrics(Uint8Array.from([254,255,78,45]).buffer)==='中'&&decodeLyrics(Uint8Array.from([164,164]).buffer)==='中','UTF-16 and Big5');
   const parsed=parseLyricsText('\uFEFF[offset: -500 ]\r[00:60]invalid\r[0:01.5][0:04.5]春<0:02>日\r[0:06]光');
   check(parsed.length===3&&parsed[0].text==='春日'&&parsed[1].words[1].time===4.5&&parsed[2].time===5.5,'offset, CR, prefix, repeat, invalid seconds');
   let deliver;
   await replaceQueue([hydrateTrack(local),hydrateTrack({...local,id:'C'})],0,false);
   const pending=importLyrics(playlist[0],{arrayBuffer:()=>new Promise(r=>deliver=r)});
   await loadTrack(1,false);
   deliver(new TextEncoder().encode('[00:01]only for A').buffer);await pending;
   await loadLyrics(playlist[1]);
   check(!lyricsData.length&&(await dbRequest(db,'lyrics_cache','get','local:A')).text.endsWith('only for A'),'same title import stays on original song');
   replaceQueue([]);
   return passed;
  });
  console.log(report);
  const rate=8000,n=rate*45,b=Buffer.alloc(44+n*2);
  b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  const name='晨光落在城市的另一側 — 特別收錄現場版';
  await page.locator('#fileInput').setInputFiles([{name:name+'.WAV',mimeType:'audio/wav',buffer:b},{name:name+'.LRC',mimeType:'text/plain',buffer:Buffer.from('[00:00]風沿著河岸走過\n[00:10]光落在你的窗前\n[00:20]遠方的鐘聲響起')}]);
  await page.waitForFunction(()=>!audio.paused&&audio.duration===45&&Folia.timeline.lines.length===3);
  await page.locator('.song-world-controls [data-action=play]').click();
  await page.waitForFunction(()=>audio.paused);
  await page.evaluate(()=>Folia.playerUI.set({lyricOffset:1},false));
  await page.locator('.song-world-next').click();
  await page.waitForFunction(()=>audio.currentTime===9&&document.querySelector('.song-world-current').textContent==='光落在你的窗前');
  await page.waitForSelector('#toastArea .toast',{state:'detached'});
  for(const [width,height] of [[1366,768],[768,850],[390,844],[320,640]]){
   await page.setViewportSize({width,height});
   await page.waitForTimeout(250);
   const bounds=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    return {right:rect('.song-world-meta').right,controls:rect('.song-world-controls').bottom,strip:rect('.home-track-strip').top,lyrics:rect('.song-world-lyrics').right,art:rect('.song-world-art-button').bottom};
   });
   assert.ok(bounds.right<=width&&bounds.lyrics<=width&&bounds.controls<=bounds.strip+1&&bounds.art<bounds.strip,JSON.stringify({width,bounds}));
   await page.screenshot({path:'tests/artifacts/listening-room-'+width+'.png'});
  }
  assert.deepEqual(errors,[]);
  console.log('Local file playback, lyric seek and responsive layout passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
