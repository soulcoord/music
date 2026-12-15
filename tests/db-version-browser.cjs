const assert=require('node:assert/strict'),path=require('node:path');
let pw;
try{pw=require('playwright')}catch{pw=require(path.join(process.env.TEMP,'folia-qa-tools/node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({channel:'chrome',headless:true});
 try{
  for(const version of [9,8,7,12,0,10]){
   const page=await browser.newPage();
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const p=new URL(r.request().url()).pathname;
    if(p==='/player.html')return r.fulfill({path:path.resolve('player.html'),contentType:'text/html; charset=utf-8'});
    if(p==='/seed')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>seed</title>'});
    return r.fulfill({json:{ok:true,cover:''}});
   });
   await page.goto('http://127.0.0.1:18788/seed');
   if(version)await page.evaluate(v=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('immersive-player-pro',v);
    req.onupgradeneeded=()=>{
     const db=req.result;
     db.createObjectStore('tracks',{keyPath:'id'}).put({id:'keep',title:'保留歌曲',artist:'測試',blob:new Blob(['audio']),extra:'custom'});
     db.createObjectStore('settings',{keyPath:'key'}).put({key:'custom',value:42});
     db.createObjectStore('lyrics_cache',{keyPath:'id'}).put({id:'local:keep',text:'[00:00]保留歌詞'});
     if(v>=8&&v!==10)db.createObjectStore('playlists',{keyPath:'id'}).put({id:'list',name:'保留歌單',trackIds:['keep']});
     db.createObjectStore('extra').put('preserved','marker');
    };
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{req.result.close();resolve()};
   }),version);
   await page.goto('http://127.0.0.1:18788/player.html');
   const result=await page.evaluate(async()=>{
    const db=await dbPromise;
    await Folia.library.refresh();
    return {version:db.version,stores:[...db.objectStoreNames],tracks:Folia.library.getTracks().map(t=>[t.title,t.extra,t.blob.size]),
     lists:Folia.library.getLists().map(l=>l.trackIds),setting:await getSetting(db,'custom'),
     marker:db.objectStoreNames.contains('extra')?await dbRequest(db,'extra','get','marker'):null};
   });
   assert.equal(result.version,version===10?11:Math.max(version,8));
   for(const name of ['tracks','settings','lyrics_cache','playlists'])assert.ok(result.stores.includes(name));
   if(version){
    assert.equal(result.marker,'preserved');assert.equal(result.setting,42);
    assert.deepEqual(result.tracks,[['保留歌曲','custom',5]]);
    assert.deepEqual(result.lists,version>=8&&version!==10?[['keep']]:[]);
    await page.waitForFunction(()=>playlist[currentIndex]?.id==='keep'&&Folia.timeline.lines[0]?.text==='保留歌詞');
   }
   await page.evaluate(()=>saveSetting('test-write','ok'));
   await page.reload();
   assert.equal(await page.evaluate(async()=>getSetting(await dbPromise,'test-write')),'ok');
   assert.deepEqual(errors,[]);
   console.log('PASS',version||'fresh','->',result.version);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
