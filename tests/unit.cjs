const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={console,performance,EventTarget,Event,structuredClone,parseLyricsText(){},localStorage:{getItem(){return null},setItem(){}},CustomEvent:class extends Event{constructor(type,o){super(type);this.detail=o.detail}},document:{createElement(){return{getContext(){return{}}}},documentElement:{style:{setProperty(){}}}},window:null};context.window=context;vm.createContext(context);
for(const name of ['core','theme','typography','lyrics/render-hints', 'lyrics/model','lyrics/scene-analyzer','motion','particles','renderer','visualizers','direction','gestures','experience','optics','art-direction'])vm.runInContext(fs.readFileSync(`src/runtime/${name}.js`,'utf8'),context);
const F=context.Folia;let passed=0;const test=(name,fn)=>{fn();passed++;console.log('PASS',name);};
test('plain LRC, fractional stamps, offsets and multiple tags',()=>{const a=F.LyricsData.parse('[ar:test]\n[offset:-100]\n[00:02]line\n[00:04.5][00:08.050]repeat');assert.equal(a.length,3);assert.equal(a[0].time,1.9);assert.equal(a[1].time,4.4);assert(Math.abs(a[2].time-7.95)<1e-9);assert(a.every(l=>!l.words.length));});
test('real word timing preserved, not synthesized',()=>{const a=F.LyricsData.parse('[00:02]<00:02.10>我<00:02.30>等你\n[00:04]下一句');assert.equal(a[0].words[0].time,2.1);assert(Math.abs(a[0].words[1].duration-1.7)<1e-9);assert.equal(a[1].words.length,0);});
test('timeline boundaries, nine-line context, seek backwards',()=>{const raw=F.LyricsData.parse(Array.from({length:12},(_,i)=>`[00:${String(i*3+2).padStart(2,'0')}]line ${i}`).join('\n')),t=new F.LyricsTimeline();t.sync(raw,40);assert.equal(t.at(0).index,-1);assert.equal(t.at(8).index,2);assert.equal(t.at(20).context.length,9);assert.equal(t.at(5).index,1);assert.equal(t.at(39).current.end,40);});
test('static lyrics have no invented playhead',()=>{const t=new F.LyricsTimeline();t.sync(F.LyricsData.parse('one\ntwo'),60);assert.equal(t.at(20).current,null);assert.equal(t.at(20).staticOnly,true);});
test('same seed yields identical graphic composition inputs',()=>{const r=F.random(F.hash('落海')),r2=F.random(F.hash('落海'));for(let i=0;i<100;i++)assert.equal(r(),r2());});
test('camera has inertia and converges without overshoot',()=>{const camera=new F.CameraEngine();camera.aim({x:20});camera.tick(1/60,false,false);assert(camera.position.x>0&&camera.position.x<1);for(let i=0;i<900;i++)camera.tick(1/60,false,false);assert(Math.abs(camera.position.x-20)<.001);});
test('theme morph interpolates every token',()=>{const theme=new F.ThemeEngine(),old=theme.current.primary[0];theme.morph(theme.make([240,20,40],[5,180,220]));const start=theme.started;theme.tick(start+600);assert(theme.current.primary[0]>old&&theme.current.primary[0]<240);theme.tick(start+1201);assert.equal(theme.current.primary[0],240);assert.equal(Object.keys(theme.current).length,11);});
test('FPS governor degrades after sustained poor FPS and recovers slowly',()=>{const q=new F.PerformanceGovernor();for(let i=1;i<=200;i++)q.tick(1/30,i*1000/30);assert(q.scale<.85);assert(q.count<1);const previous=q.count;for(let i=1;i<=700;i++)q.tick(1/60,7000+i*1000/60);assert(q.count>previous);assert(q.count<=1);});
test('rapid RMS fluctuations cannot recut inferred sections frame by frame',()=>{
  const timeline=F.timeline=new F.LyricsTimeline();timeline.sync(Array.from({length:60},(_,i)=>({time:i*3,type:'standard',text:'refrain',words:[]})),180);
  const analyzer=new F.SceneAnalyzer(),dt=1/60;let time=0;
  for(let i=0;i<180;i++){time+=dt;analyzer.tick(time,180,timeline.at(time),{rms:i%2?.06:.002},dt);}
  assert.equal(analyzer.sections.length,0);
  for(let i=0;i<180;i++){time+=dt;analyzer.tick(time,180,timeline.at(time),{rms:.06},dt);}
  assert.equal(analyzer.label,'chorus');
  const count=analyzer.sections.length;
  for(let i=0;i<60;i++){time+=dt;analyzer.tick(time,180,timeline.at(time),{rms:.002},dt);}
  assert.equal(analyzer.label,'chorus');assert.equal(analyzer.sections.length,count);
  for(let i=0;i<360;i++){time+=dt;analyzer.tick(time,180,timeline.at(time),{rms:.002},dt);}
  assert.equal(analyzer.label,'break');assert.equal(analyzer.sections.length,count+1);
});
test('pause preserves section identity; seeking can establish a new section',()=>{
  const a=new F.SceneAnalyzer(),t=F.timeline,dt=1/60;let time=0;
  for(let i=0;i<180;i++){time+=dt;a.tick(time,180,t.at(time),{rms:.06},dt);}
  assert.equal(a.label,'chorus');
  for(let i=0;i<600;i++)a.tick(time,180,t.at(time),{rms:0},dt,false);
  assert.equal(a.label,'chorus');a.tick(178,180,t.at(178),{rms:0},dt,false);assert.equal(a.label,'outro');
});
test('graphic layouts morph continuously, including interrupted transitions',()=>{
  const generator=new F.CompositionGenerator('stable cover'),initial=generator.sample('verse',0,0);
  assert.deepEqual(generator.sample('chorus',0,1000),initial);
  const middle=generator.sample('chorus',0,1550);assert.equal(middle.chorusMix,.5);
  assert.deepEqual(generator.sample('break',0,1550),middle);
  assert.equal(generator.sample('break',0,3000).chorusMix,0);
  assert.deepEqual(generator.sample('break',0,5000),generator.sample('break',0,6000));
});
test('graphic lyric surfaces retain contrast on both black geometry and white paper',()=>{
  const theme=new F.ThemeEngine();const contrast=(F.luminance(theme.current.foreground)+.05)/(F.luminance(theme.current.canvas)+.05);assert(contrast>7);
  for(const id of ['color','resonance'])assert.equal(F.visualizers.get(id).lyricSurface,'paper');
  const layers={scene:{dataset:{lyricSurface:'paper'}},mask:{style:{}},lyrics:{querySelector(){throw Error('global sampling should not recolor paper ink');}}};
  new F.ContrastEngine(layers).tick(1000);assert.equal(layers.scene.dataset.contrast,'paper');assert.equal(layers.mask.style.opacity,0);
});
test('Swiss cuts hold their new layout after the beat envelope decays',()=>{
  const motion=new F.SwissMotion(),silent={bass:0,treble:0,beat:0};motion.sample(silent,0);motion.sample(silent,2500);
  const hit=motion.sample({...silent,beat:1},2516);assert.equal(hit.cut,0);assert.equal(motion.target,1);
  const release=motion.sample({...silent,beat:.64},2532);assert(release.cut>0&&release.cut<1);assert.equal(motion.target,1);
  assert.equal(motion.sample(silent,3200).cut,1);assert.equal(motion.sample(silent,4500).cut,1);
  assert.equal(motion.cutCount,1);
});
test('Swiss beat storms have bounded motion and cannot cause rapid composition cuts',()=>{
  const motion=new F.SwissMotion();let previous=0,maxStep=0;
  for(let i=0;i<720;i++){const now=i*1000/60,signal=i%2,pose=motion.sample({bass:signal,treble:signal,beat:signal},now),position=.07+pose.cut*.11;
    if(i)maxStep=Math.max(maxStep,Math.abs(position-previous));previous=position;
    const duplicate=motion.sample({bass:1,treble:1,beat:1},now);assert.equal(duplicate.cut,pose.cut);assert.equal(duplicate.bass,pose.bass);
  }
  assert(motion.cutCount<=5);assert(maxStep<.006,'large per-frame geometry jump');assert(motion.bass<.7&&motion.bass>.3,'bass should smooth frame noise');
});
test('Swiss reduced motion keeps beat cuts disabled',()=>{
  const motion=new F.SwissMotion();for(let i=0;i<600;i++)motion.sample({bass:i%2,treble:i%2,beat:i%2},i*1000/60,{reduced:true});
  assert.equal(motion.cutCount,0);assert.equal(motion.cut,0);
});

test('explicit line end and real word duration survive JSON normalization',()=>{const raw=F.LyricsData.parse([{start:2,end:6,text:'hello',translation:'bonjour',romanization:'roman',words:[{text:'hello',start:2.2,end:3.4}]}]),lines=F.LyricsData.normalize(raw,30);assert.equal(lines[0].end,6);assert.equal(lines[0].words[0].end,3.4);assert.equal(lines[0].translation,'bonjour');});
test('Storyboard partitions preserve text and never invent word timings',()=>{const text='one two three four five six seven eight nine ten',phrases=F.Storyboard.phrases(text,3);assert.equal(phrases.join(''),text);const state={current:{text,words:[]},progress:.9,time:9},shot=F.Storyboard.at(state);assert.equal(shot.timing,'visual-shots');assert.equal(state.current.words.length,0);assert(shot.index>0);});
test('word storyboard stays at its final phrase after the final word ends',()=>{const text='one two three four five six seven eight nine ten',words=text.split(' ').map((text,i)=>({text:text+' ',start:i,end:i+.5})),shot=F.Storyboard.at({current:{text,words},progress:.99,time:15});assert.equal(shot.index,shot.phrases.length-1);assert.equal(shot.timing,'words');});
test('flow noise remains continuous over adjacent frames',()=>{for(let i=0;i<100;i++){const a=F.FlowParticles.noise(1.42,3.73,i*.1),b=F.FlowParticles.noise(1.42,3.73,i*.1+1/60);assert(Math.abs(a-b)<.01);assert(a>=0&&a<=1);}});
test('text wrapping does not start a line with CJK closing punctuation',()=>{const ctx={measureText:t=>({width:Array.from(t).length*10})},rows=F.TextLayout.wrap(ctx,'ABCD, EFGH! IJKL.',45);assert(rows.every(r=>!/^[,.!?]/.test(r)));assert.equal(rows.join('').replace(/\s/g,''),'ABCD,EFGH!IJKL.');});
test('text fitting constrains long titles to the available area',()=>{const ctx={font:'',measureText(t){return{width:t.length*(parseFloat(this.font.split(' ')[1])||20)*.5}}},layout=F.TextLayout.fit(ctx,'a very long title with many words repeated repeated repeated',300,160,{size:90,maxLines:4});assert(layout.size<90);assert(layout.rows.length*layout.lineHeight<=160);});
test('palette retains distinct cool and warm accents',()=>{const data=new Uint8ClampedArray(400*4);for(let i=0;i<400;i++){const color=i<280?[40,75,150]:[180,110,50];data.set([...color,255],i*4);}const palette=F.PaletteAnalyzer.analyze(data);assert(Math.max(...palette.primary.map((v,i)=>Math.abs(v-palette.accent[i])))>50);});
test('uniform artwork uses a conservative focus fallback',()=>{const data=new Uint8ClampedArray(48*48*4).fill(120),focus=F.FocusAnalyzer.analyze(data);assert.equal(focus.x,.5);assert.equal(focus.y,.42);});
test('clock geometry and seeking share an asymmetric center',()=>{const g=F.GestureManager.dialGeometry(1000,700,1,false,{centerX:-.1,radius:1.4});assert.equal(g.x,-100);assert(g.radius>300);assert.equal(F.GestureManager.dialTime(g.x,g.y-g.radius,200,g),0);assert.equal(F.GestureManager.dialTime(g.x+g.radius,g.y,200,g),50);});
test('clock escapement is bounded and settles without dragging the playhead',()=>{const clock=new F.ClockEscapement(),s={time:10,duration:100,now:0,lyrics:{index:1},settings:{escapement:1},reduced:false};clock.sample(s);s.now=100;const angle=clock.sample(s),base=.1*Math.PI*2;assert(Math.abs(angle-base)<.018);s.now=3000;assert(Math.abs(clock.sample(s)-base)<1e-8);s.time=60;assert(Math.abs(clock.sample(s)-.6*Math.PI*2)<.018);});
test('all fourteen legacy modes have family-compatible settings and presets',()=>{assert.equal(F.visualizers.size,14);for(const mode of F.visualizers.values()){assert(mode.presets.Default);assert.equal(typeof mode.dispose,'function');for(const[key,schema]of Object.entries(mode.settings)){const value=mode.values[key];if(schema.type==='select')assert(schema.options.includes(value));else if(!schema.type)assert(Number.isFinite(value)&&value>=schema.min&&value<=schema.max);}}});
test('mirror geometry variants generate finite, distinct spatial shapes',()=>{F.artwork={points:[]};const signatures=new Set();for(const shape of ['ring','cylinder','cube','crystal','artwork']){const out=new Float32Array(300);for(let i=0;i<100;i++)F.mirrorGeometry(shape,i,100,{settings:{depth:1.5,radialDensity:1,circumference:1}},out,i*3);assert(out.every(Number.isFinite));signatures.add(Array.from(out.slice(0,30)).map(v=>v.toFixed(2)).join(','));}assert.equal(signatures.size,5);});
console.log(`${passed} unit checks passed.`);

