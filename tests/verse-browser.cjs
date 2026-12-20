const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve('player.html')).href);
  await page.waitForFunction(()=>window.Folia?.runtime?.state?.theme);
  for(const [width,height] of [[390,844],[1200,760]]){
   await page.setViewportSize({width,height});
   const result=await page.evaluate(({width,height})=>{
    const F=Folia,issues=[];
    const timeline=new F.LyricsTimeline(),text=['風','就讓那片遙遠的星光穿過夏天的雨落在曾經一起走過的路上','All the rivers run through the city and out into the night','夢醒了'];
    timeline.sync(F.LyricsData.parse(text.map((text,i)=>({start:i*2,end:i*2+2,text}))),8);
    const ui=structuredClone(F.playerUI.value);ui.showText=true;
    let count=0,fadeSamples=0,mirrorChecks=0;
    for(const [mode,def] of F.visualizers){
     const root=F.el('section',{},document.body);root.style.cssText='position:fixed;inset:0';
     const runtime=new F.LyricsRuntime(timeline),v=new def.Renderer(root);
     let now=200;
     try{
      for(const time of [.7,1.92,2.03,2.55,3.91,4.01,4.65,6.55,2.6]){
       const state={...F.runtime.state,width,height,mode,now:now+=250,time,dt:.033,paused:false,reduced:time===2.6,
        lines:timeline.lines,revision:555,playerUI:ui,hasLyrics:true,settings:def.values,lyricRuntime:runtime.get(time)};
       v.update(state);count++;
       if(![2.55,4.65,2.6].includes(time))continue;
       const words=[...root.querySelectorAll('.current .folia-word-body,.still-current')];
       const clips=words.filter(n=>{const r=n.getBoundingClientRect();return r.left<-2||r.right>width+2||r.top<-2||r.bottom>height+2});
       if(clips.length)issues.push([mode,time,clips.length,clips[0].textContent]);
       if(v.gl)assertGL(v.gl);
       if(mode==='diorama'){
        // Render the same glass with the text mask disabled. Only reflected strokes
        // should change inside the small window at the centre of each facet.
        const gl=v.gl;
        const pixels=()=>{
         const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
         return v.shards.map(shard=>{
          const r=Math.floor(shard.size*Math.min(w,h)*.31);
          const buf=new Uint8Array(r*r*16);
          gl.readPixels(Math.round(shard.x*w)-r,Math.round((1-shard.y)*h)-r,r*2,r*2,gl.RGBA,gl.UNSIGNED_BYTE,buf);
          return buf;
         });
        };
        const reflected=pixels();
        gl.uniform1f(v.loc.hasText,0);gl.drawArrays(gl.TRIANGLES,0,v.vertices);
        const clear=pixels();
        if(reflected.length!==(width<height?4:5))issues.push(['missing mirrors',width]);
        reflected.forEach((buf,k)=>{
         let ink=0;
         for(let p=0;p<buf.length;p+=4)if(buf[p]-clear[k][p]>24)ink++;
         if(ink<buf.length*.005)issues.push(['blank reflection',time,k,ink]);
         mirrorChecks++;
        });
        assertGL(gl);
       }
      }
      if(mode==='claddagh'){
       const sample=(time,theme,paused=false)=>{
        v.update({...F.runtime.state,width,height,mode,time,theme,paused,now:time*1000,dt:1/60,
          reduced:false,playerUI:ui,settings:def.values,lines:timeline.lines,revision:555,
          hasLyrics:true,lyricRuntime:runtime.get(time)});
        const el=v.mounted.get(2).glyphs[0].node;
        return [el.style.color,el.style.transform,el.getBoundingClientRect().x];
       };
       const theme=new F.ThemeEngine();
       const cover=rgb=>{
        const image=new Uint8ClampedArray(48*48*4);
        for(let i=0;i<image.length;i+=4)image.set([...rgb,255],i);
        const p=F.PaletteAnalyzer.analyze(image);
        return theme.make(p.primary,p.secondary,p.accent);
       };
       const cold=cover([28,68,105]),warm=cover([247,193,140]),fallback=theme.fallback('no-cover');
       const colours=[cold,warm,fallback].map(p=>sample(4.05,p)[0]);
       if(new Set(colours).size!==3)issues.push(['cover palette',colours]);
       const before=sample(3.999,cold),after=sample(4.001,cold);
       if(Math.abs(before[2]-after[2])>width*.01)issues.push(['boundary jump',before,after]);
       const pos=sample(4.18,cold)[1];
       sample(5.25,cold);
       if(sample(4.18,cold,true)[1]!==pos)issues.push(['seek drift']);
       root.dataset.contrast='dark';
       const ink=sample(4.05,warm)[0].match(/[0-9.]+/g).slice(0,3).map(Number);
       if(F.luminance(ink)>.16)issues.push(['bright background contrast',ink]);
       console.log('palettes',colours);
      }
      if(v.presence){
       const step=time=>v.update({...F.runtime.state,width,height,mode,time,now:time*1000,dt:1/60,
        seek:false,reduced:false,paused:false,playerUI:ui,settings:def.values,lines:timeline.lines,
        hasLyrics:true,revision:555,lyricRuntime:runtime.get(time)});
       step(.5);step(1.1);step(1.8);
       let prior=0;
       for(let i=0;i<=20;i++){
        step(2+i/60);
        const alpha=Number(v.presence.current.host.style.opacity);
        const sum=v.presence.outgoing.reduce((a,slot)=>a+Number(slot.host.style.opacity),alpha);
        if(Math.abs(sum-1)>.001||alpha<prior||alpha-prior>.12)issues.push([mode,'dissolve',i,alpha,sum]);
        prior=alpha;fadeSamples++;
       }
       if(prior!==1||v.presence.outgoing.length)issues.push([mode,'unfinished fade']);
      }
     }finally{v.dispose();root.remove()}
    }
    function assertGL(gl){if(gl.getError())throw Error('GL failure')}
    return {count,fadeSamples,mirrorChecks,issues};
   },{width,height});
   console.log(width,JSON.stringify(result));
   if(result.issues.length)process.exitCode=1;
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
