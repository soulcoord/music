const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={console,performance,EventTarget,Event,structuredClone,parseLyricsText(){},localStorage:{getItem(){return null},setItem(){}},CustomEvent:class extends Event{constructor(type,o){super(type);this.detail=o.detail}}};context.window=context;vm.createContext(context);
for(const file of ['core','typography','lyrics/render-hints','lyrics/model','lyrics/runtime','visualizer/shared/presence','visualizer/classic/word-glow','visualizer/classic/timing','visualizer/shared/canvas-text'])vm.runInContext(fs.readFileSync('src/runtime/'+file+'.js','utf8'),context);
const F=context.Folia;let count=0;const test=(name,fn)=>{fn();count++;console.log('PASS',name)};
test('visual index holds line 28 across a gap and is deterministic on backward seek',()=>{
 const timeline=new F.LyricsTimeline();timeline.sync(F.LyricsData.parse(Array.from({length:32},(_,i)=>({start:2+i*2,end:3+i*2,text:'line '+i}))),70);const runtime=new F.LyricsRuntime(timeline);
 assert.equal(runtime.get(58.5).visualLineIndex,28);const gap=runtime.get(59.7);assert.equal(gap.activeLineIndex,-1);assert.equal(gap.visualLineIndex,28);assert.equal(gap.recentCompletedLineIndex,28);assert.equal(gap.visualProgress,1);
 assert.equal(runtime.get(60.01).visualLineIndex,29);assert.equal(runtime.get(2.5).visualLineIndex,0);assert.equal(runtime.get(0).visualLineIndex,-1);assert.equal(runtime.get(80).visualLineIndex,31);
});
test('render hints classify micro and short phrases without changing raw stamps',()=>{
 const timeline=new F.LyricsTimeline();timeline.sync(F.LyricsData.parse([{start:2,end:2.05,text:'Ah!'},{start:3,end:3.15,text:'Oh!'},{start:4,end:7,text:'long phrase'}]),10);
 assert.equal(timeline.lines[0].renderHints.lineTransitionMode,'none');assert.equal(timeline.lines[1].renderHints.wordRevealMode,'fast');assert.equal(timeline.lines[2].renderHints.timingClass,'normal');
 assert(timeline.lines[0].renderHints.renderEndTime>=2.067);assert.equal(timeline.lines[0].end,2.05);assert(timeline.lines[1].renderHints.enterDuration<.07);
});
test('spring overshoots, settles and is independent of frame subdivision',()=>{
 const a=new F.SpringValue(0),b=new F.SpringValue(0);let peak=0;for(let i=0;i<120;i++)peak=Math.max(peak,a.step(1,1/120));for(let i=0;i<30;i++)b.step(1,1/30);
 assert(peak>1.02&&peak<1.1);assert(Math.abs(a.value-b.value)<1e-8);assert(Math.abs(a.value-1)<.001);
});
test('word light continues through a long vowel with separate character peaks',()=>{
 const word={text:'LOVE',start:3,end:5},prepared=F.prepareWordGlow(word),first=prepared.windows[0],last=prepared.windows[3];
 assert.equal(prepared.timing,'word-window');assert(F.graphemeGlow(first,3.08).glow>F.graphemeGlow(last,3.08).glow);assert(F.graphemeGlow(last,4.6).glow>F.graphemeGlow(first,4.6).glow);
 assert.equal(word.start,3);assert.equal(word.end,5);assert.equal(F.prepareWordGlow(word),prepared);
 const plain=F.prepareWordGlow({text:'LOVE',start:3,end:5,lineTimed:true});assert(plain.windows.every(w=>w.start===3&&w.end===5));
});
test('presence retains the actual outgoing node until its exit completes',()=>{
 const host=()=>({dataset:{},style:{},connected:true,querySelectorAll(){return[]},setAttribute(){},removeAttribute(){},remove(){this.connected=false}});
 const stage=new F.LyricPresenceStage({}),a={host:host()},b={host:host()},hints={enterDuration:.22,exitDuration:.28,lineTransitionMode:'normal'};
 stage.activate(a,0,hints);stage.tick(250);stage.activate(b,250,hints);stage.tick(350);
 assert.equal(stage.current,b);assert.equal(stage.outgoing[0],a);assert(a.host.connected);assert(a.host.style.opacity>0&&a.host.style.opacity<1);stage.tick(531);assert.equal(a.host.connected,false);assert.equal(stage.outgoing.length,0);
 stage.activate({host:host()},600,{enterDuration:0,exitDuration:0,lineTransitionMode:'none'});assert.equal(stage.outgoing.length,0);
});
test('cached canvas layout eliminates repeat text measurements',()=>{
 let measures=0;const c={font:'',measureText(text){measures++;return{width:text.length*20}}},line={text:'LOVE YOU',start:0,end:3,words:[]};
 const first=F.prepareTimedText(c,line,{width:400,height:200,size:50});const before=measures;assert.equal(F.prepareTimedText(c,line,{width:400,height:200,size:50}),first);assert.equal(measures,before);
});
test('preheat window is bounded and never activates a future line',()=>{const line={start:5};assert.equal(F.shouldPreheatLine(line,4),false);assert.equal(F.shouldPreheatLine(line,4.5),true);assert.equal(F.shouldPreheatLine(line,5),false)});
console.log(count+' motion unit checks passed.');
