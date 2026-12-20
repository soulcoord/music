const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
let pw;try{pw=require('playwright')}catch{pw=require(path.join(process.env.TEMP,'folia-qa-tools/node_modules/playwright'))}
const modes='classic cadenza cappella claddagh diorama fume lumiere monet partita pendolo sonnet still tempera tilt letter'.split(' ');
(async()=>{
 const browser=await pw.chromium.launch({channel:'chrome',headless:true});
 try{
  const demo=process.argv[2]==='demo',ring=process.argv[3]==='claddagh';
  const viewport=demo?{width:960,height:608}:{width:1200,height:760};
  const page=await browser.newPage({viewport,...(demo?{recordVideo:{dir:process.env.TEMP,size:viewport}}:{})});
  const errors=[];
  page.on('pageerror',e=>{if(!errors.includes(e.message)){errors.push(e.message);console.error(e.message)}});
  await page.route('**/api/artwork*',r=>r.fulfill({json:{ok:true,cover:''}}));
  await page.goto(pathToFileURL(path.resolve('player.html')).href);
  await page.evaluate(async()=>{
   const F=Folia;await dbPromise;
   const track={id:'visual-14',title:'風的形狀',artist:'Folia Ensemble',album:'潮聲',blob:new Blob([])};
   const tile=document.createElement('canvas');tile.width=tile.height=640;
   const c=tile.getContext('2d'),g=c.createLinearGradient(0,0,500,640);
   g.addColorStop(0,'#142244');g.addColorStop(.5,'#986092');g.addColorStop(1,'#ffb373');c.fillStyle=g;c.fillRect(0,0,640,640);
   c.fillStyle='#ffdfa4';c.beginPath();c.arc(355,285,155,0,7);c.fill();
   for(let i=0;i<6;i++){c.fillStyle=['#b56070','#8a485e','#663656','#43274c','#271c3b','#12142a'][i];c.beginPath();c.moveTo(0,640);for(let x=0;x<=640;x++)c.lineTo(x,360+45*i+Math.sin(x*.012+i)*41+Math.sin(x*.04)*7);c.lineTo(640,640);c.fill()}
   track.picture=tile.toDataURL();
   await replaceQueue([hydrateTrack(track)],0,false);await loadLyrics(playlist[0]);
   F.spaces.play();F.backgroundEngine.set('latent');
   const lines=['你聽見了嗎','潮水經過漫長的夏天','沿著你的足跡','看那些微光','風把星光吹向遠方','直到天亮以前','不必急著告別','你會找到我','在每一個明天'];
   const timeline=new F.LyricsTimeline();timeline.sync(F.LyricsData.parse(lines.map((text,i)=>({text,start:i*5,end:i*5+5,speaker:i%2?'B':'A',words:i===4?['風把','星光','吹向','遠方'].map((text,j)=>({text,start:20+j*1.25,end:21.25+j*1.25})):[]}))),45);
   const runtime=new F.LyricsRuntime(timeline);
   window.sampleAt=t=>{F.runtime.frameOverride={time:t,paused:false,duration:45,lines:timeline.lines,revision:122,hasLyrics:true,lyricRuntime:runtime.get(t),lyrics:timeline.at(t),motionTime:t,audio:{...F.runtime.state.audio,bass:.38,beat:.45,mid:.31,treble:.14,rms:.35}}};
   sampleAt(23.1);document.activeElement?.blur();F.playerUI.set({playerChromeHidden:true},false);
  });
  if(demo){
   await page.evaluate(async ({modes,ring})=>{
    const F=Folia,names='流光 心象 群唱 回環 微境 浮名 繪光 莫奈 雲階 時計 商籟 靜止 凝彩 傾訴 月箋'.split(' ');
    const tag=document.createElement('aside');
    tag.style.cssText='position:fixed;bottom:8%;left:50%;transform:translateX(-50%);padding:8px 22px;border-radius:30px;color:#ffeac3;background:#171018cc;font:500 16px system-ui;letter-spacing:.2em;z-index:99999';
    document.body.append(tag);
    for(const [i,id] of modes.entries()){
     if(ring&&id!=='claddagh')continue;
     F.runtime.setMode(id);F.playerUI.set({playerChromeHidden:true},false);
     tag.textContent=String(i+1).padStart(2,'0')+'  /  '+names[i];
     const from=performance.now();
     await new Promise(done=>{
      function frame(now){
       const t=(now-from)/1000;
       sampleAt(ring?16.5+t:19.62+t*1.36);
       F.runtime.frameOverride.audio.beat=Math.pow(Math.max(0,Math.cos(t*11)),4);
       F.runtime.ui.modeLabel.classList.remove('visible');
       if(t<(ring?12:4.5))requestAnimationFrame(frame);else done();
      }
      requestAnimationFrame(frame);
     });
    }
   },{modes,ring});
   const video=page.video();await page.close();await video.saveAs(ring?'docs/claddagh.webm':'docs/lyric-reel.webm');await video.delete();
   assert.deepEqual(errors,[]);return;
  }
  await page.waitForTimeout(1500);
  for(const width of [1200,390]){
   await page.setViewportSize({width,height:width===390?844:760});
   const out=path.join(process.env.TEMP,'folia-modes-'+(process.argv[2]||'after')+'-'+width);fs.mkdirSync(out,{recursive:true});
   for(const id of process.argv[3]?[process.argv[3]]:modes){
    await page.evaluate(id=>{sampleAt(23.1);Folia.runtime.setMode(id);Folia.playerUI.set({playerChromeHidden:true},false)},id);
    await page.waitForTimeout(1100);
    await page.evaluate(()=>{const ui=Folia.runtime.ui;ui.modeLabel.classList.remove('visible')});
    await page.screenshot({path:path.join(out,id+'.png')});
    assert.equal(await page.evaluate(()=>Folia.runtime.background.id),'latent');
    if(process.argv[2]!=='before'){
     const metrics=await page.evaluate(()=>{
      const v=Folia.runtime.lyrics.view;
      const rects=[...v.root.querySelectorAll('.current .folia-word-body')].filter(el=>el.closest('.folia-glow-word')?.dataset.state!=='waiting').map(el=>el.getBoundingClientRect());
      return {mode:Folia.runtime.lyrics.mode.id,webgl:!!v.gl&&!v.gl.isContextLost(),clipped:rects.filter(r=>r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight).length,gl:v.gl?.getError()||0};
     });
     console.log(id,width,JSON.stringify(metrics));assert.equal(metrics.gl,0);
     assert.equal(metrics.mode,id);assert.equal(metrics.clipped,0,id+' clipped at '+width);
     if(['diorama','lumiere'].includes(id))assert.ok(metrics.webgl,id+' WebGL unavailable');
    }
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
