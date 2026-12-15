// --- Core & Utils ---
    const $ = id => document.getElementById(id);
    const escapeHTML = str => {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    };
    
    // SVGs for dynamic icons
    const icons = {
        play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>',
        pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>',
        next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>',
        prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>',
        loopAll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
        loopOne: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><text x="10" y="15" font-size="10" font-family="sans-serif" stroke="none" fill="currentColor">1</text></svg>',
        volHigh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>',
        volLow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>',
        volMute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>',
        grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/></svg>',
        trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
        edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
        save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>',
        addList: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>',
        fullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>'
    };

    // --- Custom Dialog System ---
    function askConfirm(title) {
        return new Promise(resolve => {
            const mask = $('overlayMask');
            const dialog = $('customDialog');
            if(mask) mask.classList.add('open');
            if(dialog) dialog.classList.add('open');
            $('dialogTitle').textContent = title;
            $('dialogInput').style.display = 'none';
            $('dialogSelect').style.display = 'none';
            $('dialogConfirm').onclick = () => { closeDialog(); resolve(true); };
            $('dialogCancel').onclick = () => { closeDialog(); resolve(false); };
        });
    }
    
    function askPrompt(title, defaultVal) {
        return new Promise(resolve => {
            const mask = $('overlayMask');
            const dialog = $('customDialog');
            if(mask) mask.classList.add('open');
            if(dialog) dialog.classList.add('open');
            $('dialogTitle').textContent = title;
            $('dialogInput').style.display = 'block';
            $('dialogSelect').style.display = 'none';
            $('dialogInput').value = defaultVal || '';
            $('dialogInput').focus();
            $('dialogConfirm').onclick = () => { closeDialog(); resolve($('dialogInput').value); };
            $('dialogCancel').onclick = () => { closeDialog(); resolve(null); };
        });
    }

    async function askSelectPlaylist(title) {
        const db = await dbPromise;
        const lists = await dbRequest(db,'playlists','getAll').catch(e=>{showToast(e.message);return null;});if(!lists)return null;
        
        if (lists.length === 0) {
            showToast("目前沒有建立任何歌單，請先建立新歌單");
            return null;
        }

        return new Promise(resolve => {
            const mask = $('overlayMask');
            const dialog = $('customDialog');
            if(mask) mask.classList.add('open');
            if(dialog) dialog.classList.add('open');
            
            $('dialogTitle').textContent = title;
            $('dialogInput').style.display = 'none';
            
            const select = $('dialogSelect');
            select.style.display = 'block';
            select.innerHTML = lists.map(l => `<option value="${l.id}">${escapeHTML(l.name)}</option>`).join('');

            $('dialogConfirm').onclick = () => { closeDialog(); select.style.display = 'none'; resolve(select.value); };
            $('dialogCancel').onclick = () => { closeDialog(); select.style.display = 'none'; resolve(null); };
        });
    }

    function closeDialog() {
        const dialog = $('customDialog');
        const mask = $('overlayMask');
        if(dialog) dialog.classList.remove('open');
        if(mask && !document.querySelector('.drawer.open')) mask.classList.remove('open');
    }

    // State
    let playlist = [];
    let currentIndex = -1;
    let currentViewingListId = null; // 紀錄目前正在查看的歌單詳細內容
    let lyricsData = [];
    let cachedDomLines = [];
    let loopMode = 0; 
    let shuffleMode = false;
    let sleepTimerId = null;
    let isDragging = false;
    let draggedItem = null;
    let animationFrameId = null;
    let currentLineText = "";
    let currentImgUrl = "";

    // --- IndexedDB ---
    const DB_NAME = "immersive-player-pro";
    const DB_MIN_VERSION = 8;
    const DB_STORES = {tracks:'id', settings:'key', lyrics_cache:'id', playlists:'id'};

    function openLibraryDB(version) {
        return new Promise((resolve,reject)=>{
            const req = version === undefined ? indexedDB.open(DB_NAME) : indexedDB.open(DB_NAME,version);
            req.onupgradeneeded = () => {
                const db=req.result;
                for(const [name,keyPath] of Object.entries(DB_STORES)){
                    if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath});
                }
            };
            req.onblocked = () => showToast('請關閉其他播放器分頁以完成資料庫升級');
            req.onsuccess = () => {
                const db=req.result;
                db.onversionchange = () => {db.close();showToast('資料庫已更新，請重新整理');};
                resolve(db);
            };
            req.onerror = () => reject(req.error);
        });
    }

    const dbPromise = (async()=>{
        // A newer player may already own this origin's schema. Never downgrade it.
        let db;
        try { db=await openLibraryDB(DB_MIN_VERSION); }
        catch(error){
            if(error.name!=='VersionError')throw error;
            db=await openLibraryDB();
        }
        if(Object.keys(DB_STORES).every(name=>db.objectStoreNames.contains(name)))return db;
        const nextVersion=db.version+1;
        db.close();
        return openLibraryDB(nextVersion);
    })();

    function committed(tx) {
        return new Promise((resolve,reject)=>{
            tx.oncomplete=resolve;
            tx.onabort=()=>reject(tx.error || new Error('交易已取消'));
        });
    }
    async function dbRequest(db,store,method,...args) {
        const tx=db.transaction(store,method.startsWith('get')?'readonly':'readwrite');
        const request=tx.objectStore(store)[method](...args);
        await committed(tx);
        return request.result;
    }
    async function savePlaylist(method,value,songs=[]) {
        try {
            const db=await dbPromise;
            if(!songs.length)await dbRequest(db,'playlists',method,value);
            else {
                const tx=db.transaction(['tracks','playlists'],'readwrite'),tracks=tx.objectStore('tracks');
                tx.objectStore('playlists')[method](value);
                for(const song of new Map(songs.map(t=>[t.id,t])).values()){
                    const req=tracks.get(song.id);
                    req.onsuccess=()=>{if(!req.result){const {url,...stored}=song;tracks.add(stored);}};
                }
                await committed(tx);
            }
            Folia.emit('collections-changed');
            return true;
        } catch(error) { showToast('歌單儲存失敗：'+error.message); return false; }
    }
    // --- Init ---
    window.addEventListener('DOMContentLoaded', async () => {
        setupMediaSession();
        bindAllEvents();
        try {
        const db = await dbPromise;
        const theme = await getSetting(db, 'theme');
        
        const lrcSize = await getSetting(db, 'lrc_size');
        if(lrcSize) {
            document.documentElement.style.setProperty('--lrc-size', lrcSize + 'rem');
            $('fontSizeSlider').value = lrcSize; Folia.store.set('lyricScale', Number(lrcSize)/1.8);
        }

        const tracks = await dbRequest(db,'tracks','getAll');
        
        const migrations=tracks.filter(track=>track.provider==='hi-music'||(track.isRemote&&!track.provider&&!track.needsRelink));
        if(migrations.length){
            const tx=db.transaction('tracks','readwrite'),store=tx.objectStore('tracks');
            for(const track of migrations){
                const req=store.get(track.id);
                req.onsuccess=()=>{
                    const t=req.result;if(!t)return;
                    if(t.provider==='hi-music'){
                        t.provider='music-hi';t.artist={id:String(t.artistId||''),name:Folia.musicName(t.artist)};
                        t.album={id:String(t.albumId||'0'),name:Folia.musicName(t.album)};
                        delete t.artistId;delete t.albumId;
                    }else if(t.isRemote&&!t.provider)t.needsRelink=true;
                    else return;
                    delete t.url;store.put(t);Object.assign(track,t);delete track.url;
                };
            }
            await committed(tx);
            Folia.emit('collections-changed');
        }
        if(tracks.length > 0) {
            if(playlist.length || playbackGeneration)return;
            playlist = tracks.map(hydrateTrack).filter(Boolean);

            if(playlist.length > 0) {
                $('emptyState').classList.add('hidden');
                renderPlaylist();
                loadTrack(0, false);
            }
        }
        
        } catch(error) { showToast('音樂庫讀取失敗：'+error.message); }
    });
    function setupMediaSession() {
        if ('mediaSession' in navigator) {
            navigator.mediaSession.setActionHandler('play', () => resumePlayback());
            navigator.mediaSession.setActionHandler('pause', pausePlayback);
            navigator.mediaSession.setActionHandler('previoustrack', () => changeTrack(-1));
            navigator.mediaSession.setActionHandler('nexttrack', () => changeTrack(1));
            navigator.mediaSession.setActionHandler('seekto', (details) => {
                if (Number.isFinite(details.seekTime)) {
                    audio.currentTime = details.seekTime;
                    updateMediaSessionPosition();
                }
            });
        }
        audio.addEventListener('play', updateMediaSessionPosition);
        audio.addEventListener('pause', updateMediaSessionPosition);
        audio.addEventListener('seeked', updateMediaSessionPosition);
        audio.addEventListener('ratechange', updateMediaSessionPosition);
        audio.addEventListener('durationchange', updateMediaSessionPosition);
    }

    function updateMediaSessionPosition() {
        if ('mediaSession' in navigator && audio.duration && !isNaN(audio.duration)) {
            try {
                navigator.mediaSession.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate, position: audio.currentTime });
            } catch(e) {}
        }
    }

    async function getSetting(db, key) {
        return (await dbRequest(db,'settings','get',key))?.value ?? null;
    }
    async function saveSetting(key, value) {
        try { await dbRequest(await dbPromise,'settings','put',{key,value}); }
        catch(error){showToast('設定儲存失敗：'+error.message);}
    }

    // --- Playback Control ---
    const audio = $('audioPlayer');


    let playbackGeneration=0, playerMedia=null, recoveryUsed=false, playbackController=null;
    let pendingPlayback=null;
    function invalidatePlayback(){
        playbackGeneration++;
        playbackController?.abort();
        playbackController=new AbortController();
        pendingPlayback=null;
        return playbackGeneration;
    }
    function hydrateTrack(t){
        if(!t)return null;
        if(t.provider==='music-hi'||t.isRemote)return {...t};
        return t.blob instanceof Blob?{...t,url:URL.createObjectURL(t.blob)}:null;
    }
    function releaseTracks(tracks){
        const retained=new Set(playlist.map(t=>t.url));
        for(const t of tracks)if(t.url?.startsWith('blob:')&&!retained.has(t.url))URL.revokeObjectURL(t.url);
        Folia.library?.pruneArt();
    }
    function replaceQueue(next,index=0,play=true){
        const previous=playlist;
        playlist=next;
        $('emptyState').classList.toggle('hidden',!!next.length);
        if(next.length){
            const loading=loadTrack(index,play);
            releaseTracks(previous);
            return loading;
        }
        invalidatePlayback();
        currentIndex=-1;
        audio.pause();audio.removeAttribute('src');audio.load();
        Folia.audio.prepare(null,false);
        playerMedia=Folia.playerMedia=null;
        currentImgUrl=currentLineText='';
        lyricRequestGeneration++;lyricController?.abort();
        Folia.lyricsState={status:'idle',data:null,error:null};
        lyricsData=[];cachedDomLines=[];renderLyricsDOM();
        $('trackTitle').textContent='FOLIA';$('trackArtist').textContent='';
        if('mediaSession' in navigator){navigator.mediaSession.metadata=null;navigator.mediaSession.setPositionState?.();}
        updatePlayState(false);Folia.emit('track-cleared');renderPlaylist();
        releaseTracks(previous);
    }
    function playbackAction(){return !audio.paused?'暫停':pendingPlayback!==null?'取消載入':'播放';}
    function pausePlayback(){
        invalidatePlayback();Folia.audio.requestedPlay=false;audio.pause();updatePlayState(false);
    }
    async function resumePlayback(refresh=false,position=0){
        if(!playlist.length||pendingPlayback!==null)return;
        if(currentIndex<0)return loadTrack(0);
        const track=playlist[currentIndex],generation=playbackGeneration;
        const remote=track.provider==='music-hi'||track.isRemote;
        if(!refresh)recoveryUsed=false;
        pendingPlayback=generation;
        try {
            if(remote&&(!playerMedia||refresh))await playOnline(track,generation,refresh,position);
            else await audio.play();
        } catch(error){
            if(generation!==playbackGeneration||error.name==='AbortError')return;
            updatePlayState(false);
            if(!Folia.audio.fallingBack)showToast(error.name==='NotAllowedError'?'請按播放以開始聆聽':'播放失敗：'+error.message);
        } finally {if(generation===playbackGeneration)pendingPlayback=null;}
    }
    async function loadTrack(index, play = true) {
        if(!Number.isInteger(index)||!playlist[index])return;
        currentIndex = index;
        const track = playlist[index];
        
        invalidatePlayback(); recoveryUsed=false; playerMedia=Folia.playerMedia=null;
        audio.pause(); audio.removeAttribute('src'); audio.load();
        if(track.provider==='music-hi'||track.isRemote)Folia.audio.prepare(null,false);
        else {Folia.audio.prepare(track,play);audio.src=track.url;}
        audio.playbackRate = parseFloat($('speedSelect').value);
        
        $('trackTitle').textContent = track.title;
        $('trackArtist').textContent = Folia.musicName(track.artist);
        
        currentImgUrl=Folia.library.artOf(track);

        currentLineText = Folia.musicName(track.artist);

        if ('mediaSession' in navigator) {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: track.title, artist: Folia.musicName(track.artist), album: Folia.musicName(track.album),
                artwork: currentImgUrl ? [{ src: currentImgUrl }] : []
            });
        }

        renderPlaylist();
        updatePlayState(false);
        window.Folia?.trackChanged(track);
        loadLyrics(track); 
        
        if(play)await resumePlayback();
    }

    async function persistRelink(old, fresh) {
        const db=await dbPromise;
        await new Promise((resolve,reject)=>{const tx=db.transaction(['tracks','playlists'],'readwrite'), tracks=tx.objectStore('tracks');
            const get=tracks.get(old.id);get.onsuccess=()=>{if(get.result){tracks.delete(old.id);tracks.put({...get.result,...fresh,url:undefined,isRemote:undefined,needsRelink:false});}};
            if(old.id!==fresh.id){const cursor=tx.objectStore('playlists').openCursor();cursor.onsuccess=()=>{const entry=cursor.result;if(!entry)return;const list=entry.value;entry.update({...list,trackIds:(list.trackIds||[]).map(id=>id===old.id?fresh.id:id)});entry.continue();};}
            tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('歌曲更新失敗'));
        });
        Object.assign(old,fresh,{url:undefined,isRemote:undefined,needsRelink:false});
    }
    async function playOnline(track,generation,refresh=false,position=0){
        try {
            const signal=playbackController.signal;
            if(refresh||track.isRemote||track.needsRelink||!track.resolver){
                const fresh=await Folia.music.refreshSong(track,{signal});
                if(signal.aborted)return;
                await persistRelink(track,fresh);
                if(signal.aborted)return;
            }
            const media=await Folia.music.resolve(track,localStorage.getItem('foliaAudioQuality')||'auto',{signal});
            if(generation!==playbackGeneration)return;
            playerMedia=media;Folia.playerMedia=media;
            Folia.audio.prepare({url:media.url,isRemote:true},true);
            audio.src=Folia.audio.sourceURL({url:media.url,isRemote:true});
            if(position>0)audio.addEventListener('loadedmetadata',()=>{audio.currentTime=Math.min(position,audio.duration||position);},{once:true,signal});
            audio.playbackRate=Number($('speedSelect').value)||1;
            await audio.play();
        } catch(error){
            if(generation!==playbackGeneration)return;
            if(error.name==='NotAllowedError'||error.name==='AbortError')throw error;
            playerMedia=null;Folia.playerMedia=null;
            if(!recoveryUsed){recoveryUsed=true;return playOnline(track,generation,true,position);}
            if(track.isRemote){track.needsRelink=true;delete track.url;}
            throw error;
        }
    }
    audio.addEventListener('error',async()=>{
        const track=playlist[currentIndex];
        if(!track||!audio.error||!playerMedia||pendingPlayback!==null)return;
        playerMedia=null;Folia.playerMedia=null;
        if(recoveryUsed){showToast('播放失敗，請重試或重新搜尋');return;}
        if(!Folia.audio.requestedPlay)return;
        recoveryUsed=true;showToast('重新連線…');
        await resumePlayback(true,audio.currentTime||0);
    });

    function updatePlayState(playing) {
        const btn = $('playBtn');
        if(playing) {
            btn.innerHTML = icons.pause;
            btn.classList.add('playing');

            if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
            startAnimationLoop();
        } else {
            btn.innerHTML = icons.play;
            btn.classList.remove('playing');

            if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
            stopAnimationLoop();
        }
    }

    // --- Embedded Lyrics Parser ---
    function parseLyricsText(text){return Folia.LyricsData.parse(text);}

    let lyricRequestGeneration=0, lyricController=null;
    async function loadLyrics(track) {
        const generation=++lyricRequestGeneration;
        lyricController?.abort(); lyricController=new AbortController();
        const current=()=>generation===lyricRequestGeneration && currentIndex!==-1 && playlist[currentIndex]===track;
        lyricsData=[];cachedDomLines=[];renderLyricsDOM();
        Folia.lyricsState={status:'loading',data:null,error:null};
        if(track.provider==='music-hi'){
            try {
                const data=await Folia.music.resolveLyrics(track,{signal:lyricController.signal});
                if(!current()||data.songId!==track.id)return;
                lyricsData=Folia.lyricsToTimeline(data);renderLyricsDOM();
                Folia.lyricsState={status:data.lines.length?'ready':'unavailable',data,error:null};
            } catch(error){if(!current()||error.name==='AbortError')return;Folia.lyricsState={status:'error',data:null,error};}
            return;
        }
        try {
            const db=await dbPromise;
            const cached=await dbRequest(db,'lyrics_cache','get','local:'+track.id)
                ?? await dbRequest(db,'lyrics_cache','get',track.title+track.artist);
            if(!current())return;
            if(cached?.text){parseLyrics(cached.text);return;}
        } catch(error){if(current())Folia.lyricsState={status:'error',data:null,error};return;}
        Folia.lyricsState={status:'unavailable',data:null,error:null};
    }

    function parseLyrics(text) {
        lyricsData = parseLyricsText(text || "");
        renderLyricsDOM();Folia.lyricsState={status:lyricsData.length?'ready':'unavailable',data:null,error:null};
    }

    function renderLyricsDOM() { Folia.timeline?.sync(lyricsData,Number.isFinite(audio.duration)?audio.duration:0); Folia.emit('lyrics',lyricsData); }

    // --- Animation Loop ---
    function startAnimationLoop() {}
    function stopAnimationLoop() {}
    function updateVisuals() {}

    audio.addEventListener('timeupdate', () => {
        const t = audio.currentTime;
        const d = audio.duration || 0;
        if(!isDragging && d) {
            const pct = (t / d) * 100;
            $('progressFill').style.width = `${pct}%`;
            $('currTime').textContent = fmtTime(t);
            $('totTime').textContent = fmtTime(d);
        }
    });

    // --- Global Event Bindings ---
    function bindAllEvents() {
        $('playBtn').addEventListener('click', () => {
            if(!audio.paused||pendingPlayback!==null)pausePlayback();
            else resumePlayback();
        });

        $('prevBtn').addEventListener('click', () => {
            if(audio.currentTime > 3) audio.currentTime = 0;
            else changeTrack(-1);
        });
        $('nextBtn').addEventListener('click', () => changeTrack(1));

        audio.addEventListener('ended', () => {
            if(!audio.ended)return;
            if(loopMode === 1) { audio.currentTime = 0; resumePlayback(); }
            else changeTrack(1);
        });

        $('shuffleBtn').addEventListener('click', function() {
            shuffleMode = !shuffleMode;
            this.classList.toggle('active', shuffleMode);
            showToast(shuffleMode ? "隨機播放開啟" : "隨機播放關閉");
        });

        $('loopBtn').addEventListener('click', function() {
            loopMode = (loopMode + 1) % 2;
            this.innerHTML = loopMode === 1 ? icons.loopOne : icons.loopAll;
            this.classList.toggle('active', loopMode === 1);
            showToast(loopMode === 1 ? "單曲循環" : "列表循環");
        });

        const heroUpload = $('heroUpload');
        const fileInput = $('fileInput');
        const lrcOnlyInput = $('lrcOnlyInput');

        heroUpload.addEventListener('click', () => fileInput.click());
        $('addBtn').addEventListener('click', () => fileInput.click());
        heroUpload.addEventListener('dragover', (e) => { e.preventDefault(); heroUpload.style.borderColor = 'var(--text-main)'; heroUpload.style.background = 'var(--bg-glass-hover)'; });
        heroUpload.addEventListener('dragleave', () => { heroUpload.style.borderColor = 'var(--border-color)'; heroUpload.style.background = 'rgba(255,255,255,0.02)'; });
        heroUpload.addEventListener('drop', (e) => {
            e.preventDefault();
            heroUpload.style.borderColor = 'var(--border-color)'; heroUpload.style.background = 'rgba(255,255,255,0.02)';
            handleFiles([...e.dataTransfer.files]).catch(e=>showToast(e.message));
        });
        fileInput.addEventListener('change',()=>{const files=[...fileInput.files];fileInput.value='';handleFiles(files).catch(e=>showToast(e.message));});

        $('uploadLrcBtn').addEventListener('click', () => {
            if(playlist.length === 0) { showToast("請先播放歌曲"); return; }
            lrcOnlyInput.click();
        });

        lrcOnlyInput.addEventListener('change', async (e) => {
            const file=e.target.files[0],track=playlist[currentIndex];
            e.target.value='';
            if(!file||!track)return;
            try {
                await importLyrics(track,file);
                showToast('已匯入歌詞至：'+track.title);
                toggleDrawer('settingsDrawer',false);
            } catch(error){showToast('歌詞匯入失敗：'+error.message);}
        });


        $('tabQueue').addEventListener('click', () => switchPlaylistTab('queue'));
        $('tabLists').addEventListener('click', () => switchPlaylistTab('lists'));
        
        $('backToListsBtn').addEventListener('click', () => {
            currentViewingListId = null;
            $('viewListDetail').style.display = 'none';
            $('viewLists').style.display = 'block';
            loadSavedPlaylists();
        });

        $('saveQueueBtn').addEventListener('click', async () => {
            if(playlist.length === 0) { showToast("佇列為空"); return; }
            const name = await askPrompt("儲存為新歌單", "新歌單 " + new Date().toLocaleDateString());
            if(name) {
                const trackIds = playlist.map(t => t.id);
                if(!await savePlaylist('add',{id:crypto.randomUUID(),name,trackIds,createdAt:Date.now()},playlist.slice()))return;
                showToast("歌單已儲存");
                if($('tabLists').classList.contains('active')) loadSavedPlaylists();
            }
        });

        $('clearBtn').addEventListener('click', async () => {
            if(!(await askConfirm('確定清空佇列? (不會刪除我的歌單)'))) return;
            replaceQueue([]);
        });

        
        document.querySelectorAll('.close-btn').forEach(btn => {
            btn.addEventListener('click', function() { toggleDrawer(this.closest('.drawer').id, false); });
        });
        $('overlayMask').addEventListener('click', () => { 
            document.querySelectorAll('.drawer.open').forEach(d => toggleDrawer(d.id, false));
        });

        $('fontSizeSlider').addEventListener('input', (e) => { document.documentElement.style.setProperty('--lrc-size', e.target.value + 'rem'); document.documentElement.style.setProperty('--user-lyric-scale', Number(e.target.value)/1.8); saveSetting('lrc_size', e.target.value); });
        $('speedSelect').addEventListener('change', (e) => audio.playbackRate = parseFloat(e.target.value));
        
        $('sleepSelect').addEventListener('change', (e) => {
            const min = parseInt(e.target.value);
            if(sleepTimerId) clearTimeout(sleepTimerId);
            if(min > 0) {
                showToast(`將於 ${min} 分鐘後停止播放`);
                sleepTimerId = setTimeout(() => { pausePlayback(); showToast('睡眠定時已觸發'); $('sleepSelect').value = "0"; }, min * 60 * 1000);
            }
        });

        $('volSlider').addEventListener('input', (e) => {
            const val = parseFloat(e.target.value); 
            audio.volume = val;
            audio.muted = false; 
            $('volIcon').innerHTML = val === 0 ? icons.volMute : val < 0.5 ? icons.volLow : icons.volHigh;
            e.target.style.setProperty('--vol-pct', `${val * 100}%`); 
        });
        $('volSlider').style.setProperty('--vol-pct', `${$('volSlider').value * 100}%`);

        // --- 智慧動態右鍵選單 (Smart Context Menu) ---
        const ctxMenu = $('customContextMenu');
        window.addEventListener('contextmenu', (e) => {
            if(e.target.tagName === 'INPUT' && e.target.type === 'text') return; 
            e.preventDefault();
            
            ctxMenu.innerHTML = ''; // 清空先前的選單項目
            const trackItem = e.target.closest('.track-item');
            let menuItems = [];

            if (trackItem) {
                if (trackItem.closest('#viewQueue')) {
                    // 點擊佇列中的歌曲
                    const idx = parseInt(trackItem.dataset.index);
                    menuItems = [
                        { icon: icons.play, text: '播放此首', action: () => loadTrack(idx) },
                        { icon: icons.trash, text: '從佇列移除', action: () => removeTrack(idx), color: '#ef4444' },
                        { divider: true },
                        { icon: icons.addList, text: '加入到已建立的歌單', action: () => addTrackToExistingList(playlist[idx]) },
                        { icon: icons.save, text: '單獨存為新歌單', action: () => saveSingleToNewList(idx) }
                    ];
                } else if (trackItem.closest('#viewLists')) {
                    // 點擊已儲存的歌單
                    const listId = trackItem.dataset.listId;
                    const listName = trackItem.dataset.listName;
                    const trackIds = JSON.parse(trackItem.dataset.trackIds || '[]');
                    menuItems = [
                        { icon: icons.play, text: '載入並播放', action: () => loadPlaylistIntoQueue(trackIds) },
                        { icon: icons.edit, text: '重新命名', action: () => renamePlaylist(listId, listName) },
                        { divider: true },
                        { icon: icons.trash, text: '刪除歌單', action: () => deletePlaylistById(listId), color: '#ef4444' }
                    ];
                }
            } 
            
            // 全域預設選單
            if (menuItems.length === 0) {
                menuItems = [
                    { icon: audio.paused ? icons.play : icons.pause, text: '播放 / 暫停', action: () => $('playBtn').click() },
                    { icon: icons.next, text: '下一首', action: () => changeTrack(1) },
                    { icon: icons.prev, text: '上一首', action: () => changeTrack(-1) },
                    { divider: true },
                    { icon: icons.save, text: '目前佇列存為歌單', action: () => $('saveQueueBtn').click() },
                    { icon: icons.addList, text: '建立空白歌單', action: () => createNewEmptyList() },
                    { divider: true },
                    { icon: icons.volMute, text: '靜音切換', action: () => toggleMute() },
                    { icon: icons.fullscreen, text: '全螢幕切換', action: () => toggleFullscreen() }
                ];
            }

            // 動態生成 DOM
            menuItems.forEach(item => {
                if (item.divider) {
                    const div = document.createElement('div');
                    div.className = 'context-divider';
                    ctxMenu.appendChild(div);
                } else {
                    const div = document.createElement('div');
                    div.className = 'context-item';
                    if(item.color) div.style.color = item.color;
                    div.innerHTML = `${item.icon} ${item.text}`;
                    div.addEventListener('click', () => {
                        item.action();
                        ctxMenu.classList.remove('show');
                    });
                    ctxMenu.appendChild(div);
                }
            });

            let x = e.clientX;
            let y = e.clientY;
            ctxMenu.style.display = 'block'; 
            
            requestAnimationFrame(() => {
                const menuWidth = ctxMenu.offsetWidth || 240; 
                const menuHeight = ctxMenu.offsetHeight || 300;
                
                if(x + menuWidth > window.innerWidth) x = window.innerWidth - menuWidth - 10;
                if(y + menuHeight > window.innerHeight) y = window.innerHeight - menuHeight - 10;
                
                ctxMenu.style.left = `${x}px`; 
                ctxMenu.style.top = `${y}px`;
                ctxMenu.classList.add('show');
            });
        });

        window.addEventListener('click', (e) => { 
            if(!e.target.closest('#customContextMenu')) ctxMenu.classList.remove('show'); 
        });

        $('wipeDbBtn').addEventListener('click', async () => {
            if(!(await askConfirm('確定要抹除所有資料嗎？此操作不可逆，所有歌曲與設定都會消失。'))) return;
            if(!(await askConfirm('請再次確認：真的要刪除嗎？'))) return;

            const db = await dbPromise;
            const stores = ['tracks', 'settings', 'lyrics_cache', 'playlists'];
            const tx = db.transaction(stores, 'readwrite');
            stores.forEach(s => tx.objectStore(s).clear());

            tx.onabort=()=>showToast('清除失敗，資料已保留');
            tx.oncomplete = () => { showToast('資料已清除...'); setTimeout(() => location.reload(), 1000); };
        });
    }

    // --- 新增的歌單與播放器功能函數 ---
    function toggleMute() {
        audio.muted = !audio.muted;
        $('volIcon').innerHTML = audio.muted || audio.volume === 0 ? icons.volMute : audio.volume < 0.5 ? icons.volLow : icons.volHigh;
        $('volSlider').value = audio.muted ? 0 : audio.volume;
        $('volSlider').style.setProperty('--vol-pct', `${(audio.muted ? 0 : audio.volume) * 100}%`);
    }

    function toggleFullscreen() {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(()=>{});
        else document.exitFullscreen();
    }

    async function saveSingleToNewList(index) {
        const track = playlist[index];
        if(!track) return;
        const name = await askPrompt("將歌曲存為新歌單", "包含 " + track.title + " 的歌單");
        if(name) {
            if(!await savePlaylist('add',{
                id: crypto.randomUUID(), name, trackIds: [track.id], createdAt: Date.now()
            },[track]))return;
            showToast("已建立新歌單");
            if($('tabLists').classList.contains('active')) loadSavedPlaylists();
        }
    }

    async function createNewEmptyList() {
        const name = await askPrompt("建立空白歌單", "新歌單 " + new Date().toLocaleDateString());
        if(name) {
            if(!await savePlaylist('add',{
                id: crypto.randomUUID(), name, trackIds: [], createdAt: Date.now() 
            }))return;
            showToast("已建立空白歌單");
            if(!$('tabLists').classList.contains('active')) {
                switchPlaylistTab('lists');
            } else {
                loadSavedPlaylists();
            }
        }
    }

    async function addTrackToExistingList(track) {
        const listId = await askSelectPlaylist("選擇要加入的歌單");
        if (!listId) return;
        try {
            const db = await dbPromise;
            const result = await new Promise((resolve, reject) => {
                const tx = db.transaction(['playlists', 'tracks'], 'readwrite');
                const lists = tx.objectStore('playlists'), tracks = tx.objectStore('tracks');
                let outcome = null;
                const request = lists.get(listId);
                request.onsuccess = () => {
                    const list = request.result;
                    if (!list) return;
                    if ((list.trackIds || []).includes(track.id)) { outcome = { duplicate: true }; return; }
                    list.trackIds = [...(list.trackIds || []), track.id];
                    lists.put(list); outcome = { name: list.name };
                    const existing = tracks.get(track.id);
                    existing.onsuccess = () => { if (!existing.result) { const { url, ...stored } = track; tracks.put(stored); } };
                };
                tx.oncomplete = () => resolve(outcome);
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('歌單更新失敗'));
            });
            if (!result) { showToast('找不到歌單'); return; }
            if (result.duplicate) { showToast('歌單中已存在此首歌曲'); return; }
            showToast(`已成功加入至 "${result.name}"`);
            if (currentViewingListId === listId) renderPlaylistDetail();
            Folia.emit('collections-changed');
        } catch (error) { showToast('無法加入歌單：' + error.message); }
    }

    async function updatePlaylist(id,change){
        try{
            const db=await dbPromise,tx=db.transaction('playlists','readwrite'),store=tx.objectStore('playlists');
            const req=store.get(id);let updated=false;
            req.onsuccess=()=>{
                if(!req.result||!change(req.result))return;
                store.put(req.result);updated=true;
            };
            await committed(tx);
            if(updated)Folia.emit('collections-changed');else showToast('歌單已變更，請重新開啟');
            return updated;
        }catch(error){showToast('更新失敗：'+error.message);return false;}
    }
    async function renamePlaylist(id, oldName) {
        const newName = await askPrompt("重新命名歌單", oldName);
        if(newName && newName !== oldName) {
            if(await updatePlaylist(id,list=>{list.name=newName;return true;})){
                showToast('重新命名成功');loadSavedPlaylists();
            }
        }
    }

    async function deletePlaylistById(id) {
        if(await askConfirm('確定要刪除此歌單嗎？')) {
            if(!await savePlaylist('delete',id))return;
            loadSavedPlaylists();
            showToast("歌單已刪除");
        }
    }

    function changeTrack(dir) {
        if(playlist.length === 0) return;
        let nextIdx;
        if(shuffleMode && playlist.length>1 && currentIndex>=0) nextIdx=(currentIndex+1+Math.floor(Math.random()*(playlist.length-1)))%playlist.length;
        else {
            nextIdx = currentIndex + dir;
            if(nextIdx >= playlist.length) nextIdx = 0;
            if(nextIdx < 0) nextIdx = playlist.length - 1;
        }
        loadTrack(nextIdx);
    }

    function decodeLyrics(buffer){
        const bytes=new Uint8Array(buffer);
        const encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8';
        try{return new TextDecoder(encoding,{fatal:true}).decode(bytes);}
        catch{
            for(const label of ['big5','gb18030']){
                try{return new TextDecoder(label,{fatal:true}).decode(bytes);}catch{}
            }
            throw new Error('無法辨識歌詞編碼');
        }
    }
    const lyricImports=new Map();
    async function importLyrics(track,file){
        const key=track.id,token=Symbol();
        lyricImports.set(key,token);
        try{
            const text=decodeLyrics(await file.arrayBuffer());
            if(!text.trim())throw new Error('歌詞檔為空');
            if(lyricImports.get(key)!==token)return;
            if(track.provider==='music-hi')await Folia.saveSongLyrics(track,text);
            else await dbRequest(await dbPromise,'lyrics_cache','put',{id:'local:'+key,text});
            if(lyricImports.get(key)===token&&playlist[currentIndex]?.id===key)await loadLyrics(playlist[currentIndex]);
        }finally{if(lyricImports.get(key)===token)lyricImports.delete(key);}
    }
    async function handleFiles(files) {
        if(files.length === 0) return;
        showToast(`處理 ${files.length} 個檔案中...`);
        const db = await dbPromise;
        let audioFiles = [], lrcFiles = [];

        for(let file of files) {
            if(file.type.startsWith('audio/') || /\.(mp3|flac|wav|ogg|m4a|aac|opus)$/i.test(file.name)) {
                audioFiles.push(file);
            } else if(/\.(lrc|txt)$/i.test(file.name)) {
                lrcFiles.push(file);
            }
        }

        const added=[];let failures=0,matched=0;
        for (let file of audioFiles) {
            try {
                const meta = await readMetadata(file);
                const track = {
                    id: crypto.randomUUID(), title: meta.title || file.name.replace(/\.[^/.]+$/, ""),
                    artist: meta.artist || 'Unknown Artist', album: meta.album || '', albumArtist: meta.albumArtist || '', picture: meta.picture, blob: file, filename: file.name
                };
                await dbRequest(db,'tracks','add',track);
                added.push(track);
            } catch (err) {failures++;console.warn(file.name,err);}
        }

        const candidates=[...added,...playlist];
        for(const file of lrcFiles){
            const name=file.name.replace(/\.[^.]+$/,'').trim().toLowerCase();
            const track=candidates.find(t=>t.filename?.replace(/\.[^.]+$/,'').trim().toLowerCase()===name)
                ||candidates.find(t=>t.title?.trim().toLowerCase()===name);
            if(!track){failures++;continue;}
            try{await importLyrics(track,file);matched++;}catch(error){failures++;console.warn(file.name,error);}
        }
        if(added.length){
            const start=playlist.length;
            for(const t of added)playlist.push(hydrateTrack(t));
            $('emptyState').classList.add('hidden');
            if(currentIndex===-1)loadTrack(start);else renderPlaylist();
            Folia.emit('collections-changed');
        }
        showToast('已新增 '+added.length+' 首歌，配對 '+matched+' 份歌詞'+(failures?'，失敗或未配對 '+failures+' 個檔案':''));
    }

    function readMetadata(file) {
        return new Promise((resolve) => {
            new jsmediatags.Reader(file).setTagsToRead(["title", "artist", "album", "albumartist", "picture"]).read({
                onSuccess: (tag) => {
                    const { title, artist, album, albumartist, picture } = tag.tags;
                    let pictureBlob = null;
                    if (picture) {
                        const data = new Uint8Array(picture.data);
                        pictureBlob = new Blob([data], { type: picture.format });
                    }
                    resolve({ title, artist, album, albumArtist: albumartist, picture: pictureBlob });
                },
                onError: () => resolve({})
            });
        });
    }

    // --- Search Integration (Local Bridge) ---
    const bridgeBase = location.protocol.startsWith('http') && ['127.0.0.1','localhost'].includes(location.hostname) ? location.origin : "http://127.0.0.1:8765";

    async function bridgeJSON(path, options = {}) {
        try {
            const resp = await fetch(bridgeBase + path, {signal:AbortSignal.timeout(15000),...options});
            const raw = await resp.text();
            let data;
            try { data = JSON.parse(raw); }
            catch { throw new Error(`Bridge 回傳不是 JSON (HTTP ${resp.status})`); }
            if (!resp.ok || data.ok === false) throw new Error(data.error || `HTTP ${resp.status}`);
            return data;
        } catch (e) {
            if (String(e).includes('Failed to fetch')) {
                throw new Error('無法連線本機 Bridge，請用「start_player.bat」開啟');
            }
            throw e;
        }
    }

    // --- Playlist UI ---
    function renderPlaylist() { $('trackCount').textContent=playlist.length; Folia.emit('queue',{index:currentIndex}); }

    function switchPlaylistTab(tab) { Folia.spaces?.showQueueTab(tab); }

    async function loadSavedPlaylists() {
        const db = await dbPromise;
        const lists=await dbRequest(db,'playlists','getAll').catch(e=>showToast(e.message));if(!lists)return;
        const container = $('savedListsContent'); container.innerHTML = '';
        if(lists.length === 0) { container.innerHTML = '<div style="text-align:center; color:var(--text-sub); padding:30px;">暫無儲存的歌單</div>'; return; }

        lists.forEach(list => {
            const div = document.createElement('div'); 
            div.className = 'track-item';
            div.dataset.listId = list.id;
            div.dataset.listName = list.name;
            div.dataset.trackIds = JSON.stringify(list.trackIds);
            
            div.innerHTML = `
                <div class="action-icon" style="opacity:1"><svg viewBox="0 0 24 24" fill="none" stroke="var(--text-main)" stroke-width="2" width="20" height="20"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg></div>
                <div class="item-info">
                    <div class="item-title">${escapeHTML(list.name)}</div>
                    <div class="item-artist">${list.trackIds.length} 首歌曲</div>
                </div>
            `;
            div.addEventListener('click', (e) => {
                openPlaylistDetail(list.id);
            });
            container.appendChild(div);
        });
    }

    async function openPlaylistDetail(listId) {
        currentViewingListId = listId;
        $('viewLists').style.display = 'none';
        $('viewListDetail').style.display = 'flex';
        $('footerLists').style.display = 'none';
        renderPlaylistDetail();
    }

    async function renderPlaylistDetail() {
        if(!currentViewingListId) return;
        const db = await dbPromise;
        const id=currentViewingListId;
        const list=await dbRequest(db,'playlists','get',id).catch(e=>showToast(e.message));if(id!==currentViewingListId)return;
        
        if(!list) { $('backToListsBtn').click(); return; }
        
        $('detailListName').textContent = list.name;
        const container = $('listDetailTracks');
        container.innerHTML = '';
        
        $('playDetailListBtn').onclick = () => loadPlaylistIntoQueue(list.trackIds);

        if(list.trackIds.length === 0) {
            container.innerHTML = '<div style="text-align:center; color:var(--text-sub); padding:30px; line-height:1.6;">這份歌單還是空的喔！<br>你可以在其他歌曲上點擊右鍵將其加入。</div>';
            return;
        }

        const allTracks=await dbRequest(db,'tracks','getAll').catch(e=>showToast(e.message));if(!allTracks||id!==currentViewingListId)return;
        
        list.trackIds.forEach((tid, index) => {
            const track = allTracks.find(t => t.id === tid);
            if(!track) return; 
            
            const div = document.createElement('div');
            div.className = 'track-item';
            div.innerHTML = `
                <div class="item-info" style="margin-left:5px;">
                    <div class="item-title">${escapeHTML(track.title)}</div>
                    <div class="item-artist">${escapeHTML(Folia.musicName(track.artist))}</div>
                </div>
                <div class="action-icon danger remove-from-list-btn" title="從歌單移除">${icons.trash}</div>
            `;
            // 單獨刪除按鈕
            div.querySelector('.remove-from-list-btn').addEventListener('click', async (e) => {
                e.stopPropagation();
                if(await askConfirm(`確定將 "${track.title}" 從歌單中移除？`)) {
                    await updatePlaylist(list.id,current=>{
                        if(current.trackIds[index]!==tid)return false;
                        current.trackIds.splice(index,1);return true;
                    });
                    renderPlaylistDetail();
                }
            });
            // 點擊歌曲，將整份歌單載入佇列，並直接跳到該歌曲開始播放
            div.addEventListener('click', () => {
                loadPlaylistIntoQueue(list.trackIds, index);
            });
            container.appendChild(div);
        });
    }

    async function loadPlaylistIntoQueue(trackIds, startIndex = 0) {
        if(!(await askConfirm("這將會覆蓋目前的播放佇列，確定嗎？"))) return;
        const db = await dbPromise;
        const token=playbackGeneration;
        try {
            const lookup=new Map((await dbRequest(db,'tracks','getAll')).map(t=>[t.id,t]));
            if(token!==playbackGeneration)return;
            const newQueue=[];
            let start=0;
            trackIds.forEach((tid,i)=>{
                const song=hydrateTrack(lookup.get(tid));
                if(song){if(i<startIndex)start++;newQueue.push(song);}
            });
            if(!newQueue.length)return showToast('找不到可播放的歌曲');
            replaceQueue(newQueue,Math.min(start,newQueue.length-1));
            switchPlaylistTab('queue');
            showToast('已載入 '+newQueue.length+' 首歌曲');
        } catch(error){showToast('載入失敗：'+error.message);}
    }

    async function removeTrack(index) {
        if(!Number.isInteger(index)||!playlist[index])return;
        if(playlist.length===1)return replaceQueue([]);
        const removed=playlist.splice(index,1);
        if(index===currentIndex)loadTrack(index%playlist.length,!audio.paused||pendingPlayback!==null);
        else {if(index<currentIndex)currentIndex--;renderPlaylist();}
        releaseTracks(removed);
    }

    function moveTrack(from, to) {
        if(!Number.isInteger(from)||!Number.isInteger(to)||!playlist[from]||!playlist[to]||from===to)return;
        const item = playlist.splice(from, 1)[0];
        playlist.splice(to, 0, item);
        if(currentIndex === from) currentIndex = to;
        else if(currentIndex > from && currentIndex <= to) currentIndex--;
        else if(currentIndex < from && currentIndex >= to) currentIndex++;
        renderPlaylist();
    }

    // --- UI Utilities ---
    function toggleDrawer(id, show) {
        const drawer = $(id); const mask = $('overlayMask');if(!drawer)return;
        if(show) { drawer.classList.add('open'); mask.classList.add('open'); } 
        else { drawer.classList.remove('open'); if(!document.querySelector('.drawer.open') && !$('customDialog').classList.contains('open')) mask.classList.remove('open'); }
    }

    function applyTheme(type) { document.documentElement.setAttribute('data-theme', type); }

    function fmtTime(s) {
        if(isNaN(s)) return "0:00";
        const m = Math.floor(s / 60); const sec = Math.floor(s % 60);
        return `${m}:${sec.toString().padStart(2, '0')}`;
    }

    function showToast(msg) {
        const t = document.createElement('div'); t.className = 'toast';
        t.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg> <span>${escapeHTML(msg)}</span>`;
        $('toastArea').replaceChildren(t);
        setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(20px) scale(0.9)'; setTimeout(() => t.remove(), 400); }, 3000);
    }
  
audio.addEventListener('play',()=>updatePlayState(true));
audio.addEventListener('pause',()=>updatePlayState(false));
audio.addEventListener('error',()=>updatePlayState(false));
