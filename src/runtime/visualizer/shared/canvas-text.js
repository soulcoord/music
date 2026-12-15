/* Layout is prepared once; frame drawing only samples light and timing. */
(() => {
  const F=Folia, layouts=new WeakMap();
  F.prepareTimedText=(context,line,options={})=>{
    const {width=1000,height=400,size=64,font=F.fontFamily,weight=700}=options;
    let cached=layouts.get(line);if(!cached){cached=new Map();layouts.set(line,cached);}
    const key=[width,height,size,font,weight].join('|');if(cached.has(key))return cached.get(key);
    const fit=F.TextLayout.fit(context,line.text,width,height,{size,weight,font,maxLines:6});
    context.font=`${weight} ${fit.size}px ${font}`;
    const words=line.words.length?line.words:[{text:line.text,start:line.start,end:line.end,lineTimed:true}],glyphs=[];
    const windows=words.flatMap((word,index)=>F.prepareWordGlow(word).windows.map(window=>({...window,word,index})));let cursor=0;
    const glyphWindows=new Map();let offset=0;for(const window of windows){glyphWindows.set(offset,window);offset+=window.text.length;}
    fit.rows.forEach((text,row)=>{
      const rowWidth=context.measureText(text).width;let offsetX=0;
      for(const character of F.graphemes(text)){
        while(cursor<line.text.length&&line.text[cursor]!==character[0]&&/\s/.test(line.text[cursor]))cursor++;
        const window=glyphWindows.get(cursor)||windows.at(-1),advance=context.measureText(character).width;
        glyphs.push({text:character,window,word:window?.word||words.at(-1),wordIndex:window?.index||0,x:offsetX,rowWidth,y:(row-(fit.rows.length-1)/2)*fit.lineHeight,advance});
        offsetX+=advance;cursor+=character.length;
      }
    });
    const prepared={...fit,glyphs,font,weight};cached.set(key,prepared);if(cached.size>8)cached.delete(cached.keys().next().value);return prepared;
  };
  F.drawTimedText=(context,line,time,options={})=>{
    const {x=0,y=0,color='#fff',glow='#acd5ef',align='center',timed=true}=options;
    const prepared=F.prepareTimedText(context,line,options);context.font=`${prepared.weight} ${prepared.size}px ${prepared.font}`;context.textBaseline='middle';context.textAlign='left';
    for(const glyph of prepared.glyphs){
      const sample=timed?F.graphemeGlow(glyph.window,time):{body:1,glow:0};
      context.save();context.globalAlpha*=Math.max(options.minimumOpacity||0,sample.body);context.fillStyle=color;context.shadowColor=glow;context.shadowBlur=timed?sample.glow*18:0;
      context.fillText(glyph.text,x+glyph.x-(align==='left'?0:glyph.rowWidth/2),y+glyph.y);context.restore();
    }
    return prepared;
  };
})();
