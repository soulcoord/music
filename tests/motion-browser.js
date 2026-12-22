/* Deterministic clocks verify choreography rather than relying on screenshots alone. */
(() => {
 const F=Folia,assert=(value,message)=>{if(!value)throw Error(message)};
 window.runFoliaMotionQA=async()=>{
  const results=[],metrics={};
  const test=async(name,fn)=>{try{await fn();results.push({name,pass:true})}catch(error){results.push({name,pass:false,error:error.message})}};
  const phrases=[{start:0,end:2,text:'LOVE',translation:'第一句',romanization:'first',words:[{text:'LOVE',start:0,end:2}],backgroundVocals:[{start:0,end:2,text:'ah',words:[{text:'ah',start:0,end:2}]}]},
   {start:2,end:4,text:'STAY',translation:'第二句',romanization:'second',words:[{text:'STAY',start:2,end:4}],backgroundVocals:[{start:2,end:4,text:'oh',words:[{text:'oh',start:2,end:4}]}]},
   {start:4.8,end:5,text:'Ah!'}, {start:5,end:5.05,text:'Oh!'}, {start:6,end:8,text:'Next phrase'}];
  const sandbox=(id,source=phrases,Type)=>{
   const timeline=new F.LyricsTimeline();timeline.sync(F.LyricsData.parse(source),90);const runtime=new F.LyricsRuntime(timeline);
   const root=F.el('section',{},document.getElementById('stageExtensions'));root.style.cssText='position:absolute;inset:0;pointer-events:none';
   const view=new(Type||F.visualizers.get(id).Renderer)(root),ui=structuredClone(F.playerUI.value);ui.showText=true;ui.subtitle.contentMode='both';ui.subtitle.hidden=false;ui.harmony.visible=true;
   let previous=0,now=1000,lastState;
   const step=(time,wallStep=16.6667)=>{
    now+=wallStep;
    lastState={...F.runtime.state,now,dt:Math.min(.1,Math.max(.001,time-previous)),time,motionTime:time,mode:id,paused:false,reduced:false,seek:false,playerUI:ui,settings:F.visualizers.get(id)?.values||{},lines:timeline.lines,revision:timeline.revision,hasLyrics:true,lyricRuntime:runtime.get(time)};
    previous=time;view.update(lastState);return lastState;
   };
   const advance=(from,to)=>{for(let time=from;time<to-.001;time+=1/60)step(time);return step(to)};
   return{view,root,step,advance,timeline,runtime,get state(){return lastState},dispose(){view.dispose?.();root.remove()}};
  };
  await test('Classic reuses preheated DOM and overlaps the actual old and new lines',()=>{
   const box=sandbox('classic');try{
    box.advance(1.3,1.85);const outgoing=box.view.line,prepared=box.view.presence.prepared;assert(prepared?.line===box.timeline.lines[1],'next line not prepared');
    box.advance(1.86,2.01);assert(box.view.presence.current===prepared,'prepared composition was rebuilt');assert(outgoing.isConnected,'old DOM was removed on activation');
    box.advance(2.02,2.15);assert(outgoing.isConnected&&box.view.presence.outgoing.length===1,'overlap missing');box.advance(2.16,2.4);assert(!outgoing.isConnected,'exit did not clean up');
   }finally{box.dispose()}
  });
  await test('active word and grapheme glow keep changing within a sustained word',()=>{
   const box=sandbox('classic');try{box.advance(.1,.65);const word=box.view.words[0],before=Array.from(word.graphemeProgress),glow=word.glyphGlows.map(node=>node.style.opacity).join(',');box.advance(.66,1.3);
    assert(word===box.view.words[0],'word was rebuilt mid-note');assert(Array.from(word.graphemeProgress).some((p,i)=>p!==before[i]),'grapheme progress froze');assert(glow!==word.glyphGlows.map(node=>node.style.opacity).join(','),'glow froze while active');
   }finally{box.dispose()}
  });
  await test('Classic measures intrinsic text rather than shrinking for animated entry overflow',()=>{
   const box=sandbox('classic',[{start:0,end:4,text:'I love you',words:[{text:'I ',start:0,end:1},{text:'love ',start:1,end:3},{text:'you',start:3,end:4}]}]);
   try{box.step(.2);const size=parseFloat(getComputedStyle(box.view.line).fontSize),rect=box.view.line.getBoundingClientRect();
    assert(size>=Math.min(72,innerWidth*.06)*.9,'short phrase was shrunk by entry transforms');assert(Math.abs(rect.x+rect.width/2-innerWidth/2)<40,'short composition not centered');
   }finally{box.dispose()}
  });
  await test('micro phrases activate instantly and never accumulate long exit tails',()=>{
   const box=sandbox('classic');try{box.advance(4.5,4.99);box.step(5.01);assert(box.view.presence.current.line.text==='Oh!','wrong micro line');assert(box.view.presence.current.host.style.opacity==='1','micro enter lag');assert(box.view.presence.outgoing.length===0,'micro retained a long exit');box.step(5.09);assert(!box.view.line,'micro remained after its render window');}finally{box.dispose()}
  });
  await test('subtitle and harmony retain outgoing nodes with simultaneous incoming nodes',()=>{
   for(const Type of[F.SubtitleOverlay,F.HarmonyOverlay]){
    const box=sandbox('classic',phrases,Type);try{box.advance(1.3,1.9);const old=box.view.presence.current.host;box.advance(1.91,2.02);
     assert(old.isConnected&&box.view.presence.current.host!==old,'overlay replaced its old DOM');assert(box.view.presence.outgoing.length===1,'overlay overlap missing');box.advance(2.03,2.4);assert(!old.isConnected,'overlay tail leaked');
    }finally{box.view.presence.clear();box.dispose()}
   }
  });
  await test('mechanical rails keep mounted line identity and phase across line 28 gap',()=>{
   const source=Array.from({length:32},(_,i)=>({start:i*2,end:i*2+1.5,text:'line '+i}));
   for(const id of['claddagh','pendolo']){const box=sandbox(id,source);try{box.step(57);const old=box.view.mounted.get(28).row,next=box.view.mounted.get(29).row;box.step(57.8);
    assert(box.view.state?.lyricRuntime.visualLineIndex===28||box.view.key.endsWith(':28'),'gap lost visual focus');assert(box.view.mounted.get(28).row===old,'gap rebuilt rail');box.step(58.01);
    assert(box.view.mounted.get(28).row===old&&box.view.mounted.get(29).row===next,'focus change replaced retained rows');
   }finally{box.dispose()}}
  });
  await test('Canvas directors activate prepared programs and hold composition through a gap',()=>{
   for(const id of['sonnet','tempera']){const box=sandbox(id);try{box.advance(1.3,1.8);const prepared=id==='sonnet'?box.view.prepare(box.timeline.lines[1],box.state):box.view.compile(box.timeline.lines[1],box.state);box.advance(1.81,2.01);
    assert((id==='sonnet'?box.view.fragments:box.view.program)===prepared,'program compiled on activation');box.advance(2.02,4.4);assert(box.view.key.includes(':1:'),'gap reset director focus');
   }finally{box.dispose()}}
  });
  await test('GPU steady frames perform no location lookups or geometry buffer uploads',()=>{
   for(const id of['diorama','lumiere']){const box=sandbox(id);try{box.step(1.6);box.step(1.7);const gl=box.view.gl;if(!gl)continue;
    const counts={getUniformLocation:0,getAttribLocation:0,bufferData:0,bufferSubData:0},originals={};
    for(const name of Object.keys(counts)){originals[name]=gl[name];gl[name]=function(...args){counts[name]++;return originals[name].apply(this,args)}}
    const times=[];try{for(let i=0;i<45;i++){const start=performance.now();box.step(1.7);times.push(performance.now()-start)}}finally{for(const name of Object.keys(counts))gl[name]=originals[name]}
    assert(counts.getUniformLocation===0&&counts.getAttribLocation===0,'locations queried per frame: '+id);assert(counts.bufferData===0&&counts.bufferSubData===0,'steady geometry uploaded: '+id);
    assert(gl.getError()===gl.NO_ERROR,'WebGL error: '+id);times.sort((a,b)=>a-b);metrics[id]={steadyFrameCalls:counts,cpuMedianMs:times[22],cpuP95Ms:times[42]};
   }finally{box.dispose()}}
  });
  await test('Lumiere activates the preheated lyric mask rather than rebuilding layout',()=>{
   const box=sandbox('lumiere');try{box.advance(1.3,1.8);if(!box.view.gl)return;const prepared=box.view.prepare(box.timeline.lines[1],box.state);box.advance(1.81,2.01);assert(box.view.activeEntry===prepared,'preheated mask was discarded');}finally{box.dispose()}
  });
  await test('Diorama camera stays at the completed segment during the line gap',()=>{
   const box=sandbox('diorama',Array.from({length:32},(_,i)=>({start:i*2,end:i*2+1.5,text:'line '+i})));try{box.step(57);box.step(57.8);assert(box.view.lastIndex===28,'camera index reset in gap');}finally{box.dispose()}
  });
  await test('rapid changes, seek-back and reduced motion leave bounded presence nodes',()=>{
   const box=sandbox('classic',Array.from({length:30},(_,i)=>({start:i*.24,end:i*.24+.22,text:'line '+i})));try{box.advance(.01,5.9);assert(box.view.root.children.length<=4,'unbounded retained compositions');box.step(.05);assert(box.view.presence.outgoing.length===0,'seek kept stale tails');const state=box.state;state.reduced=true;box.view.update(state);assert(!box.view.presence.outgoing.length,'reduced motion retained tails');}finally{box.dispose()}
  });
  return{passed:results.filter(item=>item.pass).length,failed:results.filter(item=>!item.pass),metrics};
 };
})();
