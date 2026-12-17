(() => {
  class MusicError extends Error { constructor(code,message,cause){super(message);this.code=code;this.recoverable=true;this.cause=cause;} }
  const fail=(code,message,cause)=>new MusicError(code,message,cause);
  const C={timeout:10000,searchTimeout:35000,searchTTL:5*60e3,albumTTL:24*60*60e3,artistTTL:6*60*60e3};
  const names={search:'SEARCH',album:'ALBUM',getUrl:'RESOLVE',getLyric:'LYRICS'};
  const searchUnavailable='線上音樂搜尋暫時不穩，請再試一次';
  const display=value=>typeof value==='object'&&value?String(value.name||''):String(value||'');
  const norm=s=>display(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  async function musicApi(action,fields,signal){
    const controller=new AbortController();let timedOut=false;
    // The Bridge can spend up to three upstream attempts and two delays on a search.
    const searching=action==='search';
    const timer=setTimeout(()=>{timedOut=true;controller.abort();},searching?C.searchTimeout:C.timeout),abort=()=>controller.abort();
    if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
    try{
      const base=location.protocol.startsWith('http')&&['127.0.0.1','localhost'].includes(location.hostname)?location.origin:'http://127.0.0.1:8765';
      const response=await fetch(base+'/api/music/'+action,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:new URLSearchParams({platform:'kuwo',...fields}),signal:controller.signal});
      if(!response.ok)throw fail(names[action]+'_FAILED',searching?searchUnavailable:'音樂服務暫時無法使用');
      const result=await response.json();if(result.code!==0)throw fail(names[action]+'_FAILED',searching?searchUnavailable:'音樂服務無法完成請求');return result.data;
    }catch(error){if(timedOut)throw fail(names[action]+'_TIMEOUT',searching?searchUnavailable:'音樂服務逾時',error);if(error.name==='AbortError'||error instanceof MusicError)throw error;throw fail('NETWORK_ERROR','無法連線音樂服務，請確認本機 Bridge 已啟動',error);}
    finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
  }
  function normalize(raw){const artistId=String(raw.artist_id||''),albumId=String(raw.album_id||'0');return {id:'kuwo:'+String(raw.id),provider:'music-hi',platform:'kuwo',providerSongId:String(raw.id),title:raw.name||'',artist:{id:artistId,name:raw.artist||''},album:{id:albumId,name:raw.album_name||''},cover:raw.pic_url||'',duration:Number(raw.duration)||0,qualities:Array.isArray(raw.minfo)?raw.minfo.map(q=>({level:q.level||'',format:String(q.format||'').toLowerCase(),bitrate:Number(q.bitrate)||0,size:q.size||''})).filter(q=>q.format&&q.bitrate):[],resolver:{time:raw.time,sign:raw.sign}};}
  function quality(song,preference='auto'){const list=Array.isArray(song.qualities)?song.qualities:[],flac=q=>q.format==='flac',high=q=>q.format==='mp3'&&Number(q.bitrate)===320,low=q=>q.format==='mp3'&&Number(q.bitrate)===128,order=preference==='high'?[high,flac,low]:preference==='data-saver'?[low,high,flac]:[flac,high,low];return order.map(f=>list.find(f)).find(Boolean)||list[0]||null;}
  class MusicService {
    constructor(){this.cache=new Map();}
    read(key){const hit=this.cache.get(key);if(!hit)return null;if(hit.until<=Date.now()){this.cache.delete(key);return null;}return hit.value;}
    write(key,value,ttl){this.cache.set(key,{value,until:Date.now()+ttl});return value;}
    async search(keyword,{page=1,size=20,signal,fresh=false}={}){
      const key=JSON.stringify(['search',keyword,page,size]),cached=!fresh&&this.read(key);
      if(cached)return cached;
      const data=await musicApi('search',{keyword,page,size},signal);
      const total=Number(data?.total)||0;
      if(!Array.isArray(data?.list)||(!data.list.length&&total>0))throw fail('SEARCH_FAILED',searchUnavailable);
      return this.write(key,{songs:data.list.map(normalize),total},C.searchTTL);
    }
    async album(id,{signal}={}){id=String(id||'0');if(id==='0')throw fail('ALBUM_FAILED','此歌曲沒有專輯');const key='album:'+id,cached=this.read(key);if(cached)return cached;const data=await musicApi('album',{id},signal),info=data?.info||{};return this.write(key,{id:'kuwo:'+id,providerAlbumId:id,platform:'kuwo',name:info.name||'',cover:info.pic_url||'',artist:{id:String(info.artist_id||''),name:info.artist||''},info:{description:info.description||''},total:Number(data?.total)||0,songs:(data?.list||[]).map(normalize)},C.albumTTL);}
    async artistCatalog(name,{artistId,signal}={}){
      const key=JSON.stringify(['artist',artistId||'',name]),cached=this.read(key);if(cached)return cached;
      const size=20,first=await this.search(name,{page:1,size,signal}),counts=new Map();
      for(const song of first.songs){const id=song.artist.id;if(id&&id!=='0'){const item=counts.get(id)||{id,name:song.artist.name,count:0,exact:0};item.count++;if(norm(song.artist.name)===norm(name))item.exact++;counts.set(id,item);}}
      const selected=artistId?counts.get(String(artistId))||{id:String(artistId),name}:([...counts.values()].sort((a,b)=>b.exact-a.exact||b.count-a.count)[0]);
      if(!selected)throw fail('SONG_NOT_FOUND','找不到歌手');
      const all=[...first.songs],pages=Math.ceil(first.total/size);for(let page=2;page<=pages;page++){const result=await this.search(name,{page,size,signal});all.push(...result.songs);if(!result.songs.length)break;}
      const unique=new Map();for(const song of all)if(song.artist.id===selected.id)unique.set(song.providerSongId,song);const songs=[...unique.values()],albums=new Map();
      for(const song of songs){if(song.album.id&&song.album.id!=='0'&&!albums.has(song.album.id))albums.set(song.album.id,{id:'kuwo:'+song.album.id,providerAlbumId:song.album.id,platform:'kuwo',name:song.album.name,cover:song.cover});}
      return this.write(key,{id:'kuwo:'+selected.id,providerArtistId:selected.id,platform:'kuwo',name,cover:songs.find(s=>s.cover.includes('/star/starheads/'))?.cover||songs[0]?.cover||'',songs,albums:[...albums.values()],otherSongs:songs.filter(s=>!s.album.id||s.album.id==='0'),collaborations:songs.filter(s=>norm(s.artist.name)!==norm(name))},C.artistTTL);
    }
    async resolve(song,preference='auto',{signal}={}){const q=quality(song,preference);if(!q||!q.format||!q.bitrate)throw fail('NO_QUALITY','這首歌沒有可用音質');if(!song.resolver?.time||!song.resolver?.sign)throw fail('RESOLVE_FAILED','歌曲需要重新連線');const data=await musicApi('getUrl',{songid:song.providerSongId,format:q.format,bitrate:q.bitrate,time:song.resolver.time,sign:song.resolver.sign},signal);if(!data?.url||!/^https?:\/\//i.test(data.url))throw fail('RESOLVE_FAILED','音樂服務沒有回傳播放網址');return {url:data.url,format:q.format,bitrate:q.bitrate,duration:song.duration,resolvedAt:Date.now()};}
    async lyricRequest(song,signal){if(!song.resolver?.time||!song.resolver?.sign)throw fail('LYRICS_FAILED','歌詞需要重新連線');return musicApi('getLyric',{songid:song.providerSongId,time:song.resolver.time,sign:song.resolver.sign},signal);}
    async refreshSong(song,{signal}={}){const result=await this.search([song.title,display(song.artist)].filter(Boolean).join(' '),{size:50,signal,fresh:true});let match=result.songs.find(s=>song.providerSongId&&s.providerSongId===song.providerSongId);if(!match&&!song.providerSongId){const candidates=result.songs.filter(s=>norm(s.title)===norm(song.title)&&norm(s.artist)===norm(song.artist)&&(!display(song.album)||!s.album.name||norm(s.album)===norm(song.album))&&(!song.duration||!s.duration||Math.abs(s.duration-song.duration)<=5));if(candidates.length===1)match=candidates[0];}if(!match)throw fail('SONG_NOT_FOUND','找不到可確認的歌曲，請重新搜尋');return match;}
  }
  Folia.music=new MusicService();Folia.MusicService=MusicService;Folia.selectMusicQuality=quality;Folia.musicName=display;Folia.normalizeMusicSong=normalize;
})();
