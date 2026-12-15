/* Only isolated QA records are deleted; exercise direct deletion and IndexedDB. */
(() => {
 const F=Folia,assert=(ok,message)=>{if(!ok)throw Error(message);};
 window.runFoliaDeleteQA=async()=>{
  const passed=[],failed=[],test=async(name,run)=>{try{await run();passed.push(name);}catch(error){failed.push(name+' — '+error.message);}};
  const db=await dbPromise,a={id:'delete-qa-a',title:'刪除測試甲',artist:'測試',album:'測試專輯'},b={id:'delete-qa-b',title:'刪除測試乙',artist:'測試',album:'測試專輯'},list={id:'delete-qa-list',name:'刪除測試歌單',trackIds:[a.id,b.id,a.id]};
  const put=()=>new Promise((resolve,reject)=>{const tx=db.transaction(['tracks','playlists'],'readwrite');tx.objectStore('tracks').put(a);tx.objectStore('tracks').put(b);tx.objectStore('playlists').put(list);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  const read=(store,id)=>new Promise((resolve,reject)=>{const request=db.transaction(store).objectStore(store).get(id);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  try{
   await put();await F.spaces.libraryWall();const wall=F.library.wall;
   await test('opening and dismissing the Chinese menu does not delete records',async()=>{
    const card=wall.byId.get(a.id);assert(card,'fixture not in wall');await wall.home.openActions(card);
    assert([...document.querySelectorAll('.music-track-menu button')].some(node=>node.textContent==='從音樂庫刪除'),'missing/localization');
    F.trackMenu.close();assert(await read('tracks',a.id),'dismiss deleted song');assert((await read('playlists',list.id)).trackIds.length===3,'dismiss edited list');
   });
   await test('one menu click deletes immediately without a dialog and cleans saved references',async()=>{
    await wall.home.openActions(wall.byId.get(a.id));const button=[...document.querySelectorAll('.music-track-menu button')].find(node=>node.textContent==='從音樂庫刪除');await button.onclick();assert(!document.getElementById('customDialog').classList.contains('open'),'unexpected confirmation');
    assert(!await read('tracks',a.id),'record persists');assert((await read('playlists',list.id)).trackIds.join('|')===b.id,'dangling references');assert(!wall.byId.has(a.id)&&wall.history.length===0,'stale wall/history');
    await F.library.refresh();assert(!F.library.getTracks().some(track=>track.id===a.id),'deleted song returns on refresh');assert(await read('tracks',b.id),'unrelated song deleted');
   });
   await test('playlist deletion removes only the playlist and retains its songs',async()=>{
    assert(await F.library.remove({kind:'list',id:list.id,title:list.name,songs:[b]}),'list delete result');assert(!await read('playlists',list.id),'playlist persists');assert(await read('tracks',b.id),'playlist deletion removed track');
   });
   await test('album and artist group deletion removes only the requested group tracks',async()=>{
    await put();assert(await F.library.remove({kind:'album',id:'qa-album',title:'測試專輯',songs:[a,b]}),'group delete result');assert(!await read('tracks',a.id)&&!await read('tracks',b.id),'group records persist');assert((await read('playlists',list.id)).trackIds.length===0,'group references persist');
   });
   await test('queue removal targets one occurrence and never deletes its library record',async()=>{
    const original=playlist.slice(),index=currentIndex,track=playlist[0];assert(track,'queue fixture missing');
    try{playlist.push(track);F.spaces.play();F.runtime.ui.panel.open(true,'queue');const buttons=F.runtime.ui.panel.queue.querySelectorAll('.panel-queue-row button:last-child');buttons[buttons.length-1].click();await new Promise(resolve=>setTimeout(resolve,20));assert(playlist.length===original.length&&playlist[0]===original[0],'removed more than one occurrence');assert(await read('tracks',track.id),'queue removal deleted database record');F.runtime.ui.panel.open(false);}
    finally{playlist=original;currentIndex=index;renderPlaylist();}
   });
  }finally{
   const tx=db.transaction(['tracks','playlists'],'readwrite');tx.objectStore('tracks').delete(a.id);tx.objectStore('tracks').delete(b.id);tx.objectStore('playlists').delete(list.id);await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});await F.library.refresh();F.spaces.play();
  }
  return{passed:passed.length,failed,contracts:passed};
 };
})();
