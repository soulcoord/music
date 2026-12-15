/* The provider returns data as an LRC string. Keep canonical lyrics separate from display transforms. */
(() => {
  const F=Folia, cache=new Map(), inflight=new Map();
  const clean=s=>String(s||'').replace(/[\uFEFF\u200B-\u200D\u2060]/g,'').trim();
  function decode(s){if(!s.includes('&')||typeof document==='undefined')return s;const node=document.createElement('textarea');node.innerHTML=s;return node.value;}
  function normalizeLyrics(song,text){
    if(text==null||text===''||(Array.isArray(text)&&!text.length))return {songId:song.id,synced:false,instrumental:true,lines:[]};
    if(typeof text!=='string')throw Object.assign(new Error('無法辨識歌詞格式'),{code:'LYRICS_FAILED',recoverable:true});
    text=text.replace(/[\uFEFF\u200B-\u200D\u2060]/g,'');
    const offset=Number(text.match(/\[offset:\s*([+-]?\d+)\s*\]/i)?.[1]||0)/1000, lines=[],seen=new Set();
    const stamp=m=>Number(m[1])*60+Number(m[2])+Number('0.'+(m[3]||'0'))+offset;
    for(const raw of text.split(/\r\n|\n|\r/)){
      if(/^\s*\[(?:ar|ti|al|by|offset|re|ve|length):/i.test(raw))continue;
      const tags=[...raw.matchAll(/\[(\d+):([0-5]\d)(?:\.(\d{1,3}))?\]/g)];
      let body=clean(decode(raw.replace(/\[\d+:[0-5]\d(?:\.\d{1,3})?\]/g,'')));
      if(!body||(!tags.length&&/^\s*\[/.test(raw)))continue;
      const wordTags=[...body.matchAll(/<(\d+):([0-5]\d)(?:\.(\d{1,3}))?>([^<]*)/g)];
      const baseWords=wordTags.map(w=>({text:w[4],startTime:Math.max(0,stamp(w))}));
      if(baseWords.length)body=clean(baseWords.map(w=>w.text).join(''));
      const times=tags.length?tags.map(t=>Math.max(0,stamp(t))):[null];
      for(const startTime of times){const key=String(startTime)+'\0'+body;if(seen.has(key))continue;seen.add(key);
        const shift=startTime===null||!tags.length?0:startTime-Math.max(0,stamp(tags[0]));
        lines.push({startTime,endTime:null,text:body,translation:null,romanization:null,words:baseWords.length?baseWords.map(w=>({...w,startTime:w.startTime+shift,endTime:null})):null});
      }
    }
    const synced=lines.some(l=>l.startTime!==null);
    if(synced){const timed=lines.filter(l=>l.startTime!==null).sort((a,b)=>a.startTime-b.startTime);for(let i=0;i<timed.length;i++){const l=timed[i],next=timed.slice(i+1).find(n=>n.startTime>l.startTime)?.startTime;l.endTime=next??(Number(song.duration)>l.startTime?Number(song.duration):l.startTime+6);if(l.words)l.words.forEach((w,j)=>{w.endTime=Math.max(w.startTime,l.words[j+1]?.startTime??l.endTime);});}return {songId:song.id,synced:true,instrumental:!timed.length,lines:timed};}
    return {songId:song.id,synced:false,instrumental:!lines.length,lines};
  }
  async function readCache(key){if(cache.has(key))return cache.get(key);try{const db=await dbPromise;const result=await new Promise(resolve=>{const r=db.transaction('lyrics_cache').objectStore('lyrics_cache').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null);});if(result?.data){cache.set(key,result.data);return result.data;}}catch{}return null;}
  async function writeCache(key,data,required=false){
    try{
      const db=await dbPromise;
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('lyrics_cache','readwrite');
        tx.objectStore('lyrics_cache').put({id:key,data});
        tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('歌詞儲存失敗'));
      });
    }catch(error){if(required)throw error;}
    cache.set(key,data);
  }
  function aborted(signal){if(signal?.aborted)throw new DOMException('Aborted','AbortError');}
  F.MusicService.prototype.resolveLyrics=async function(song,{signal}={}){
    const key='lyrics:'+song.id;aborted(signal);let entry=inflight.get(key);
    if(!entry){
      const controller=new AbortController();entry={controller,users:0};
      entry.promise=(async()=>{const cached=await readCache(key);aborted(controller.signal);if(cached)return cached;
        let text;try{text=await this.lyricRequest(song,controller.signal);}catch(error){if(error.name==='AbortError')throw error;const fresh=await this.refreshSong(song,{signal:controller.signal});aborted(controller.signal);text=await this.lyricRequest(fresh,controller.signal);}
        aborted(controller.signal);const data=normalizeLyrics(song,text);await writeCache(key,data);aborted(controller.signal);return data;
      })().finally(()=>{if(inflight.get(key)===entry)inflight.delete(key);});inflight.set(key,entry);
    }
    entry.users++;
    return new Promise((resolve,reject)=>{let done=false;const finish=(error,value)=>{if(done)return;done=true;signal?.removeEventListener('abort',onAbort);entry.users--;if(!entry.users&&inflight.get(key)===entry){inflight.delete(key);entry.controller.abort();}error?reject(error):resolve(value);};const onAbort=()=>finish(new DOMException('Aborted','AbortError'));if(signal?.aborted)return onAbort();signal?.addEventListener('abort',onAbort,{once:true});entry.promise.then(value=>finish(null,value),error=>finish(error));});
  };
  F.saveSongLyrics=async (song,text)=>{const key='lyrics:'+song.id,entry=inflight.get(key);if(entry){inflight.delete(key);entry.controller.abort();}const data=normalizeLyrics(song,text);await writeCache(key,data,true);return data;};
  F.normalizeLyrics=normalizeLyrics;
  F.lyricsToTimeline=data=>data.lines.map(line=>({time:line.startTime??0,end:line.endTime??undefined,type:line.startTime===null?'static':line.words?.length?'enhanced':'standard',text:line.text,translation:line.translation||'',romanization:line.romanization||'',words:line.words?.map(w=>({text:w.text,time:w.startTime,duration:Math.max(0,w.endTime-w.startTime)}))||[]}));
})();
