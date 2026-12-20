/* Layout is prepared once; frame drawing only samples light and timing. */
(() => {
  const F=Folia, layouts=new WeakMap();
  F.prepareTimedText=(context,line,options={})=>{
    const {width=1000,height=400,size=64,font=F.fontFamily,weight=700,maxLines=6}=options;
    let cached=layouts.get(line);if(!cached){cached=new Map();layouts.set(line,cached);}
    const key=[width,height,size,font,weight,maxLines].join('|');if(cached.has(key))return cached.get(key);
    const fit=options.fit||F.TextLayout.fit(context,line.text,width,height,{size,weight,font,maxLines});
    context.font=`${weight} ${fit.size}px ${font}`;
    const words=line.words.length?line.words:[{text:line.text,start:line.start,end:line.end,lineTimed:true}],glyphs=[];
    let cursor=0,offset=0;
    const glyphWindows=new Map();
    words.forEach((word,index)=>{
      const position=line.text.indexOf(word.text,offset);
      if(position!==-1)offset=position;
      for(const window of F.prepareWordGlow(word).windows){
        glyphWindows.set(offset,{...window,word,index});
        offset+=window.text.length;
      }
    });
    const fallback=glyphWindows.values().next().value;
    const rows = [];
    fit.rows.forEach((text,row)=>{
      const rowWidth=context.measureText(text).width,y=(row-(fit.rows.length-1)/2)*fit.lineHeight;
      rows.push({text,width:rowWidth,y});let offsetX=0;
      for(const character of F.graphemes(text)){
        while(cursor<line.text.length&&line.text[cursor]!==character[0]&&/\s/.test(line.text[cursor]))cursor++;
        const window=glyphWindows.get(cursor)||glyphWindows.get(cursor-1)||fallback,advance=context.measureText(character).width;
        glyphs.push({text:character,window,word:window?.word||words.at(-1),wordIndex:window?.index||0,x:offsetX,rowWidth,y,advance});
        offsetX+=advance;cursor+=character.length;
      }
    });
    const prepared={...fit,glyphs,font,weight,rowsMetrics:rows,maxWidth:Math.max(0,...rows.map(row=>row.width)),uniform:!line.words.length};cached.set(key,prepared);if(cached.size>8)cached.delete(cached.keys().next().value);return prepared;
  };
  F.timedFragments=(line,phrases)=>{
      let wordOffset=0,phraseOffset=0;
      const words=line.words.map(word=>{
        const match=line.text.indexOf(word.text,wordOffset),from=match<0?wordOffset:match;
        wordOffset=from+word.text.length;
        return {word,from,to:wordOffset};
      });
      return phrases.map(text=>{
        const from=phraseOffset,to=from+text.length;
        phraseOffset=to;
        const timed=[];
        for(const span of words){
          if(span.to<=from||span.from>=to)continue;
          if(span.from>=from&&span.to<=to){timed.push(span.word);continue;}
          const start=Math.max(from,span.from)-span.from,end=Math.min(to,span.to)-span.from;
          const windows=F.prepareWordGlow(span.word).windows;
          const first=F.graphemes(span.word.text.slice(0,start)).length;
          const last=F.graphemes(span.word.text.slice(0,end)).length-1;
          timed.push({text:span.word.text.slice(start,end),start:windows[first].start,end:windows[last].end});
        }
        return {text,words:timed,start:line.start,end:line.end};
      });
  };
  F.lyricPalette=theme=>{
    const {accent=[176,198,210], primary=accent, secondary=accent,
      lyricActive=[244,245,240], canvas=[9,13,18]}=theme||{};
    return {accent,primary,secondary,lyricActive,canvas};
  };
  F.lyricDpr=(state,cap=1.5)=>Math.min(state.dpr||1,state.preview?1:cap);
  F.sampleTimedText=(layout,time,samples,steps,minimumOpacity)=>{
    let dirty=false;
    for(let i=0;i<samples.length;i++){
      const sample=F.graphemeGlow(layout.glyphs[i].window,time);
      const level=Math.round(Math.max(sample.body,minimumOpacity)*steps);
      if(samples[i]!==level){samples[i]=level;dirty=true;}
    }
    return dirty;
  };
  F.drawTimedText=(context,line,time,options={})=>{
    const {x=0,y=0,color='#fff',glow='#acd5ef',align='center',timed=true,glowBlur=18,
      minimumOpacity=0,prepared=F.prepareTimedText(context,line,options)}=options;
    context.save();
    context.font=`${prepared.weight} ${prepared.size}px ${prepared.font}`;
    context.textBaseline='middle';context.textAlign='left';context.fillStyle=color;
    if(glowBlur)context.shadowColor=glow;
    const alpha=context.globalAlpha;
    const paint=(item,offset,sample)=>{
      if(timed){
        context.globalAlpha=alpha*Math.max(minimumOpacity,sample.body);
        if(glowBlur)context.shadowBlur=sample.glow*glowBlur;
      }
      context.fillText(item.text,x+(align==='left'?0:-offset/2)+(item.x||0),y+item.y);
    };
    const read=(glyph,index)=>{
      if(!options.samples)return F.graphemeGlow(glyph.window,time);
      return {body:options.samples[index]/options.steps,glow:0};
    };
    if(!timed||prepared.uniform){
      const sample=timed&&prepared.glyphs.length?read(prepared.glyphs[0],0):{body:1,glow:0};
      for(const row of prepared.rowsMetrics)paint(row,row.width,sample);
    }else{
      for(let i=0;i<prepared.glyphs.length;i++){
        const glyph=prepared.glyphs[i];
        paint(glyph,glyph.rowWidth,read(glyph,i));
      }
    }
    context.restore();return prepared;
  };
})();
