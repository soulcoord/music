/* Parsing and binary-search timeline. No presentation dependencies. */
(() => {
 const F=Folia,{clamp}=F;
  function nextTimes(lines){
    const times=new Map();let next;
    for(let i=lines.length-1;i>=0;i--){
      const time=lines[i].time;
      if(time!==next)times.set(time,next);
      next=time;
    }
    return times;
  }
  class LyricsData {
    static parse(text=''){
      if(Array.isArray(text))return text.map(l=>({time:l.start??l.time??0,end:l.end,type:l.words?.length?'enhanced':'standard',text:l.text||'',translation:l.translation||'',romanization:l.romanization||'',speaker:l.speaker||'',duet:!!l.duet,emotion:l.emotion||'',backgroundVocals:l.backgroundVocals||[],words:(l.words||[]).map(w=>({text:w.text,time:w.start??w.time,duration:Math.max(.001,(w.end??w.start??w.time)-(w.start??w.time))}))})).sort((a,b)=>a.time-b.time);
      if(typeof text==='object'&&text)return this.parse(text.lines||text.lyrics||[]);
      if(typeof text==='string'&&/^\s*[\[{]/.test(text)){try{const json=JSON.parse(text);if(Array.isArray(json)||json?.lines||json?.lyrics)return this.parse(json);}catch{}}
      text=String(text??'').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
      const stamp=tag=>{const m=tag.match(/(\d+):(\d{2})(?:\.(\d{1,3}))?/);return m?+m[1]*60+(+m[2])+Number('0.'+(m[3]||0)):0;};
      const byTime=new Map(),out=[],offset=Number(text.match(/\[offset:\s*([+-]?\d+)\s*\]/i)?.[1]||0)/1000;
      for(const raw of String(text).split(/\r?\n/)){
        if(/^\s*\[(?:ar|ti|al|by|offset|re|ve|length):/i.test(raw))continue;
        const tags=[...raw.matchAll(/\[(\d+:[0-5]\d(?:\.\d{1,3})?)\]/g)],fields={};let body=raw.replace(/\[\d+:[0-5]\d(?:\.\d{1,3})?\]/g,'').replace(/\[(translation|romanization|speaker):([^\]]*)\]/gi,(_,k,v)=>{fields[k.toLowerCase()]=v;return '';}).trim();if(!body)continue;
        if(!tags.length&&/^\s*\[\d+:/.test(raw))continue;
        const wordTags=[...body.matchAll(/<(\d+:[0-5]\d(?:\.\d{1,3})?)>([^<]*)/g)];
        const words=wordTags.map(w=>({text:w[2],time:Math.max(0,stamp(w[1])+offset)}));
        if(wordTags.length&&wordTags[0].index>0)words.unshift({text:body.slice(0,wordTags[0].index),time:Math.max(0,stamp(tags[0]?.[1]||'')+offset)});
        if(tags.length)for(const tag of tags){const start=Math.max(0,stamp(tag[1])+offset),shift=start-Math.max(0,stamp(tags[0][1])+offset);const previous=byTime.get(start);if(previous?.text===body)continue;if(previous&&!words.length&&!previous.translation){previous.translation=body;continue;}out.push({time:start,type:words.length?'enhanced':'standard',text:words.length?words.map(w=>w.text).join(''):body,...fields,words:words.map(w=>({...w,time:Math.max(0,w.time+shift)}))});if(!previous)byTime.set(start,out.at(-1));}
        else out.push({time:0,type:'static',text:body});
      }
      out.sort((a,b)=>a.time-b.time);
      const ends=nextTimes(out);out.forEach(l=>{const next=ends.get(l.time);for(let j=0;j<(l.words?.length||0);j++)l.words[j].duration=Math.max(.001,(l.words[j+1]?.time??next??l.words[j].time)-l.words[j].time);});return out;
    }
    static normalizeText(text){return String(text).normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\p{S}\s]/gu,'');}
    static normalize(raw,duration){if(!raw.length)return [];const ends=nextTimes(raw),counts=new Map();for(const l of raw){const key=this.normalizeText(l.text||l.words?.map(w=>w.text).join(''));counts.set(key,(counts.get(key)||0)+1);}return raw.filter(l=>l.text||l.words?.length).map((l,i)=>{const end=(Number.isFinite(l.end)&&l.end>l.time?l.end:ends.get(l.time))||(duration>l.time?duration:l.time+6),text=l.text||l.words.map(w=>w.text).join('');return {start:l.time||0,end,text,translation:l.translation||'',romanization:l.romanization||'',speaker:l.speaker||'',duet:!!l.duet,emotion:l.emotion||'',backgroundVocals:this.normalize(this.parse(Array.isArray(l.backgroundVocals)?l.backgroundVocals:[]),end).map(v=>({...v,start:v.start||l.time||0,end:Math.min(end,v.end)})),repeats:counts.get(this.normalizeText(text))||1,static:l.type==='static',words:l.type==='enhanced'?l.words.map((w,j)=>({text:w.text,start:w.time,end:l.words[j+1]?.time??(w.duration>.01?Math.min(end,w.time+w.duration):end)})):[]};});}
  }
  const normalize = LyricsData.normalize;
  LyricsData.normalize = function(raw,duration){return normalize.call(this,raw,duration).map(line=>({...line,renderHints:F.buildRenderHints(line)}));};
  class LyricsTimeline {
    constructor(){this.lines=[];this.raw=null;this.duration=0;this.revision=0;}
    sync(raw,duration){if(this.raw===raw&&this.duration===duration)return;this.raw=raw;this.duration=duration;this.lines=LyricsData.normalize(raw,duration);this.revision++;}
    at(time,radius=4){let lo=0,hi=this.lines.length-1,index=-1;while(lo<=hi){const m=(lo+hi)>>1;if(this.lines[m].start<=time){index=m;lo=m+1;}else hi=m-1;}const current=this.lines[index]||null,staticOnly=this.lines.length>0&&this.lines.every(l=>l.static);return {time,index,current:staticOnly?null:current,previous:this.lines[index-1]||null,next:this.lines[index+1]||null,progress:current?clamp((time-current.start)/(current.end-current.start)):0,wordProgress:current?.words.map(w=>clamp((time-w.start)/Math.max(.001,w.end-w.start)))||[],context:Array.from({length:radius*2+1},(_,i)=>({offset:i-radius,line:this.lines[index+i-radius]||null})),staticOnly};}
    textAt(time){return this.at(time).current?.text||'';}
  }
 F.LyricsData=LyricsData;F.LyricsTimeline=LyricsTimeline;parseLyricsText=text=>LyricsData.parse(text);
})();
