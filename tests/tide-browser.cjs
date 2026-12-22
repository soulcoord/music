const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
let pw;try{pw=require('playwright')}catch{pw=require(path.join(process.env.TEMP,'folia-qa-tools/node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await page.route('**/api/artwork*',r=>r.fulfill({json:{ok:true,cover:''}}));
  await page.goto(pathToFileURL(path.resolve('player.html')).href);
  await page.evaluate(async()=>{
   await dbPromise;
   const rate=8000,n=rate*60,a=new ArrayBuffer(44+n*2),v=new DataView(a);
   const text=(p,s)=>[...s].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)));
   text(0,'RIFF');text(8,'WAVEfmt ');text(36,'data');
   for(const [p,x] of [[4,n*2+36],[16,16],[24,rate],[28,2*rate],[40,2*n]])v.setUint32(p,x,true);
   for(const [p,x] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(p,x,true);
   for(let i=0;i<n;i++)v.setInt16(44+2*i,Math.sin(i*.08)*8000,true);
   const song={id:'sea',title:'島嶼的夜',artist:'Folia Ensemble',blob:new Blob([a],{type:'audio/wav'})};
   await dbRequest(await dbPromise,'lyrics_cache','put',{id:'local:sea',text:'[00:00]月光落在海面上\n[00:10]Morning comes along the water\n[00:20]我想把整座城市的燈火收進一個小小的玻璃瓶裡\n[00:30]<00:30>夜<00:32>色<00:34>漸深'});
   await replaceQueue([hydrateTrack(song)],0,false);
   Folia.spaces.play();
  });
  await page.waitForFunction(()=>audio.duration===60&&Folia.timeline.lines.length===4);
  await page.evaluate(()=>{audio.currentTime=4;Folia.runtime.ui.wake()});
  await page.locator('#foliaVisualBtn').click();
  await page.locator('.tide-pair').scrollIntoViewIfNeeded();
  await page.waitForTimeout(450);
  await page.screenshot({path:'tests/artifacts/tide-picker.png'});
  await page.locator('.tide-pair').click();
  await page.waitForFunction(()=>Folia.runtime.mode.id==='letter'&&Folia.backgroundEngine.id==='tide'&&document.querySelector('#foliaActiveLine.letter-upright'));
  await page.mouse.move(700,410);
  const capture=async name=>{
   await page.waitForTimeout(850);
   await page.screenshot({path:'tests/artifacts/tide-'+name+'.png'});
   const box=await page.locator('#foliaActiveLine').boundingBox();
   assert.ok(box&&box.y>0&&box.x>0&&box.y+box.height<page.viewportSize().height*.8&&box.x+box.width<=page.viewportSize().width,JSON.stringify(box));
  };
  await capture('desktop');
  await page.evaluate(()=>{document.activeElement?.blur();Folia.runtime.ui.wake()});
  await page.waitForFunction(()=>document.body.dataset.ui==='immersive',null,{timeout:5000});
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.music-main-nav').evaluate(n=>getComputedStyle(n).opacity),'0');
  await page.screenshot({path:'tests/artifacts/tide-immersive.png'});
  await page.mouse.move(715,32);
  await page.waitForFunction(()=>document.body.dataset.ui==='control');
  await page.setViewportSize({width:390,height:844});
  await capture('mobile');
  for(const [second,name] of [[12,'english'],[22,'long'],[33,'timed']]){
   await page.evaluate(t=>audio.currentTime=t,second);
   await page.waitForFunction(t=>Folia.runtime.state.lyricRuntime.activeLineIndex===Math.floor(t/10),second);
   await capture(name);
   assert.equal(await page.locator('#foliaActiveLine').evaluate(el=>el.classList.contains('letter-upright')),second!==12);
  }
  assert.deepEqual(await page.locator('#foliaActiveLine .folia-glow-word').evaluateAll(nodes=>nodes.map(n=>n.dataset.state)),['passed','active','waiting','waiting']);
  const hash=()=>page.evaluate(()=>Folia.backgroundEngine.tide.frame.toDataURL().slice(-3000));
  const before=await hash();await page.waitForTimeout(200);assert.equal(await hash(),before);
  await page.evaluate(()=>audio.play());
  await page.waitForFunction(()=>audio.currentTime>33.25);
  assert.notEqual(await hash(),before);
  await page.evaluate(()=>{audio.pause();Folia.store.set('motion','reduced');Folia.runtime.updateMotion();audio.currentTime=2});
  await page.waitForFunction(()=>Folia.backgroundEngine.tide.last===0);
  const still=await hash();
  await page.evaluate(()=>audio.currentTime=8);
  await page.waitForTimeout(250);
  assert.equal(await hash(),still);
  await page.evaluate(()=>{Folia.store.set('motion','full');Folia.runtime.updateMotion();audio.currentTime=4;Folia.runtime.setMode('classic')});
  await page.waitForTimeout(400);
  assert.notEqual(await hash(),before);
  assert.equal(await page.evaluate(()=>Folia.backgroundEngine.id),'tide');
  await page.evaluate(()=>{Folia.runtime.setMode('letter');Folia.backgroundEngine.set('latent')});
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(()=>Folia.backgroundEngine.tide.frame.width),1);
  assert.deepEqual(errors,[]);
  console.log('Tide pair, four lyric layouts, timing, pause, seek, independent toggles and release passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
