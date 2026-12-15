const path = require('node:path'), fs = require('node:fs'), { spawn } = require('node:child_process'), net = require('node:net');
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(path.join(process.env.TEMP || '/tmp', 'folia-qa-tools/node_modules/playwright')); }
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  const port = await new Promise(resolve => { const server = net.createServer(); server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolve(port)); }); });
  const server = spawn('python', ['src/bridge.py', '--port', String(port), '--no-browser'], { windowsHide: true, stdio: 'ignore' });
  let browser;
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) break; } catch {} await wait(100); }
    browser = await playwright.chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${port}/tests/player.test.html`);
    const result = await page.evaluate(() => runFoliaQA()); console.log(JSON.stringify({ ...result, pageErrors: errors }, null, 2));
    if (result.failed.length || errors.length) process.exitCode = 1;
    const motion=await page.evaluate(()=>runFoliaMotionQA());console.log(JSON.stringify({motion},null,2));if(motion.failed.length)process.exitCode=1;
    const home=await page.evaluate(()=>runFoliaHomeQA());console.log(JSON.stringify({home},null,2));if(home.failed.length)process.exitCode=1;
    const interaction=await page.evaluate(()=>runFoliaInteractionQA());console.log(JSON.stringify({interaction},null,2));if(interaction.failed.length)process.exitCode=1;
    const stage=await page.evaluate(()=>runFoliaStageQA());console.log(JSON.stringify({stage},null,2));if(stage.failed.length)process.exitCode=1;
    const playerUI=await page.evaluate(()=>runFoliaPlayerUIQA());console.log(JSON.stringify({playerUI},null,2));if(playerUI.failed.length)process.exitCode=1;
    const deletion=await page.evaluate(()=>runFoliaDeleteQA());console.log(JSON.stringify({deletion},null,2));if(deletion.failed.length)process.exitCode=1;
    const composition=await page.evaluate(()=>runFoliaCompositionQA());console.log(JSON.stringify({composition},null,2));if(composition.failed.length)process.exitCode=1;
    if(process.argv.includes('--contracts-only'))return;
    await page.locator('#qaResults').evaluate(node => node.hidden = true);
    const out = path.join(__dirname, 'artifacts'); fs.mkdirSync(out, { recursive: true });
    const checkVolume=async label=>{
      await page.evaluate(()=>{document.activeElement?.blur();Folia.runtime.ui.wake();});await page.mouse.move(200,200);await page.waitForTimeout(300);
      const volume=page.locator('.player-transport-volume'),icon=volume.locator('#volIcon'),slider=volume.locator('#volSlider'),before=await icon.boundingBox();
      if(!await slider.evaluate(node=>getComputedStyle(node).visibility==='hidden'&&node.getBoundingClientRect().width===0))throw Error('Volume did not collapse: '+label);
      await icon.hover();await page.waitForTimeout(300);const a=await icon.boundingBox(),b=await slider.boundingBox();
      if(a.x>=b.x||b.width<79||Math.abs(before.x-a.x-88)>1)throw Error('Volume order or hover expansion failed: '+label);
      if(Math.abs(a.y+a.height/2-b.y-b.height/2)>1||Math.abs(b.x+b.width-(await page.viewportSize()).width+28)>1)throw Error('Volume alignment failed: '+label);
      const initial=await page.evaluate(()=>audio.muted);await icon.click();if(await page.evaluate(()=>audio.muted)===initial)throw Error('Hover moved mute target: '+label);await icon.click();
      await page.screenshot({path:path.join(out,'volume-expanded-'+label+'.png')});await page.mouse.move(200,200);await page.waitForTimeout(300);
    };
    const checkPosterHUD=async label=>{
      await page.evaluate(async()=>{await prepareFoliaHomeQA(true);const w=Folia.library.wall,c=w.posters[1],hud=document.querySelector('.global-music-player').getBoundingClientRect();w.stopCameraMotion();w.zoom=1;w.cameraX=c.x+c.width/2-innerWidth/2;w.cameraY=c.y+c.height-hud.top-26;w.paint();window.hudMenuQA={add:w.options.add,added:0};w.options.add=()=>hudMenuQA.added++;});
      const poster=page.locator('#foliaLibraryWall .wall-poster').nth(1);await poster.hover({position:{x:40,y:40}});await page.waitForTimeout(600);
      const more=poster.locator('.wall-card-actions button').nth(1),r=await more.boundingBox(),hud=await page.locator('.global-music-player').boundingBox();
      if(r.y+r.height>hud.y-12)throw Error('Bottom poster actions obscured by HUD: '+label);
      await more.click();const menu=page.locator('#foliaLibraryWall .home-card-menu'),rect=await menu.boundingBox();
      if(rect.y+rect.height>hud.y-11)throw Error('Bottom menu obscured by HUD: '+label);
      await page.screenshot({path:path.join(out,'poster-actions-hud-'+label+'.png')});await menu.getByRole('menuitem',{name:'加入播放佇列',exact:true}).click();
      if(!await page.evaluate(()=>hudMenuQA.added===1&&Folia.library.wall.home.menu.hidden))throw Error('Bottom menu option not clickable: '+label);
      await page.evaluate(()=>{Folia.library.wall.options.add=hudMenuQA.add;});
    };
    await page.evaluate(() => { document.activeElement?.blur(); Folia.runtime.ui.wake(); });
    await page.waitForTimeout(500);await page.screenshot({ path: path.join(out, 'classic-desktop.png') });
    await checkVolume('desktop');
    for(const [id,kind] of [['foliaQueueBtn','queue'],['foliaVisualBtn','panel']]){
      await page.evaluate(()=>{Folia.spaces.play();Folia.runtime.ui.wake();});await page.mouse.move(1438,898);await page.waitForTimeout(250);
      await page.locator('#'+id).click();
      if(!await page.evaluate(kind=>Folia.playerUI.value.playerPanelOpen&&(kind==='queue'?Folia.runtime.ui.panel.activeTab==='queue'&&!Folia.runtime.ui.panel.queue.hidden:Folia.runtime.ui.panel.pickerOpen),kind))throw Error('Native action click intercepted: '+id);
    }
    await page.evaluate(()=>Folia.spaces.play());
    await page.evaluate(() => Folia.runtime.ui.panel.open(true, 'controls')); await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(out, 'player-panel.png') });
    await page.keyboard.press('Tab');
    if (!await page.evaluate(() => document.getElementById('playerPanel').contains(document.activeElement))) throw Error('Panel focus escaped');
    await page.keyboard.press('Escape'); await page.mouse.move(20, 20);
    if (!await page.locator('#stageBackButton').evaluate(node => node.classList.contains('revealed'))) throw Error('Back hotspot did not reveal');
    await page.mouse.move(700, 400);
    if (await page.locator('#stageBackButton').evaluate(node => node.classList.contains('revealed'))) throw Error('Back hotspot did not hide');
    for (const id of ['cadenza','claddagh','diorama','fume','lumiere','monet','partita','pendolo','sonnet','still','tempera','tilt','cappella']) {
      await page.evaluate(id => { Folia.runtime.setMode(id); }, id); await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(out, id + '-desktop.png') });
    }
    await checkPosterHUD('desktop');
    await page.evaluate(()=>prepareFoliaHomeQA(true));await page.waitForTimeout(400);await page.keyboard.press('ArrowRight');
    const wallFocus=await page.evaluate(()=>{const wall=Folia.library.wall,card=wall.byId.get(wall.selected);return !!card&&document.activeElement===card.node&&getComputedStyle(card.node).outlineStyle==='solid';});
    if(!wallFocus)throw Error('Wall keyboard focus or outline failed');
    // Traverse from the actual more button to every menu row, including the last row
    // outside the poster. Programmatic button.click() cannot detect hover dismissal.
    await page.evaluate(async()=>{await prepareFoliaHomeQA(true);const w=Folia.library.wall;w.stopCameraMotion();w.paint();window.menuQA={calls:[],play:w.play,add:w.options.add,focus:w.focus,remove:w.options.remove,removeLabel:w.options.removeLabel};w.play=()=>menuQA.calls.push('播放');w.options.add=()=>menuQA.calls.push('加入播放佇列');w.focus=()=>menuQA.calls.push('聚焦海報');w.options.removeLabel=()=> '刪除測試項目';w.options.remove=()=>menuQA.calls.push('刪除測試項目');});
    const menuIndex=await page.evaluate(()=>{const w=Folia.library.wall;return w.posters.findIndex(card=>{const r=card.node.getBoundingClientRect();return card.item.kind!=='song'&&card.visible&&r.x>20&&r.y>56&&r.right<innerWidth-20&&r.bottom<innerHeight-160;});});
    if(menuIndex<0){await page.evaluate(()=>{const w=Folia.library.wall,c=w.posters.filter(c=>c.item.kind!=='song'&&c.width*w.zoom<innerWidth-80&&c.height*w.zoom<innerHeight-240).sort((a,b)=>a.slot.row-b.slot.row)[0];menuQA.focus.call(w,c.item.id);const target={...w.target};w.stopCameraMotion();w.cameraX=target.x;w.cameraY=target.y;w.paint();});}
    const actualMenuIndex=menuIndex>=0?menuIndex:await page.evaluate(()=>{const w=Folia.library.wall;return w.posters.findIndex(card=>{const r=card.node.getBoundingClientRect();return card.item.kind!=='song'&&card.visible&&r.x>20&&r.y>56&&r.right<innerWidth-20&&r.bottom<innerHeight-160;});});
    if(actualMenuIndex<0)throw Error('No visible menu fixture');
    const poster=page.locator('#foliaLibraryWall .wall-poster').nth(actualMenuIndex),more=poster.locator('.wall-card-actions button').nth(1),menu=page.locator('#foliaLibraryWall .home-card-menu');
    const openMenu=async()=>{await poster.hover();await page.waitForTimeout(600);let r=await more.boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:12});await page.waitForTimeout(150);r=await more.boundingBox();await page.mouse.click(r.x+r.width/2,r.y+r.height/2);if(!await menu.isVisible())throw Error('Menu did not open');};
    for(const label of ['播放','加入播放佇列','聚焦海報','刪除測試項目']){
      await openMenu();const row=menu.getByRole('menuitem',{name:label,exact:true}),r=await row.boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:24});
      if(!await menu.isVisible())throw Error('Menu disappeared during pointer traversal: '+label);await page.mouse.click(r.x+r.width/2,r.y+r.height/2);
      if(!await page.evaluate(label=>menuQA.calls.at(-1)===label,label))throw Error('Menu action not reached: '+label);if(await menu.isVisible())throw Error('Menu stayed open after action');
    }
    await openMenu();await page.mouse.move(20,150,{steps:20});if(!await menu.isVisible())throw Error('Hover outside dismissed menu');await page.mouse.click(20,150);if(await menu.isVisible())throw Error('Outside click did not dismiss menu');
    await openMenu();await page.keyboard.press('Escape');if(await menu.isVisible())throw Error('Escape did not dismiss menu');
    await page.evaluate(()=>{const w=Folia.library.wall;w.play=menuQA.play;w.options.add=menuQA.add;w.focus=menuQA.focus;w.options.remove=menuQA.remove;w.options.removeLabel=menuQA.removeLabel;});
    // Real high-frequency small mouse moves must cross the cumulative threshold.
    await page.evaluate(async()=>{await prepareFoliaHomeQA(true);const w=Folia.library.wall;w.stopCameraMotion();window.dragQA={events:[],activations:0,activate:w.activate,hud:document.querySelector('.global-music-player').getBoundingClientRect().toJSON()};w.activate=()=>dragQA.activations++;});
    await page.evaluate(()=>{for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>dragQA.events.push({type,id:e.target.closest?.(".wall-poster")?.dataset.wallId,scroll:[Folia.library.wall.root.scrollLeft,Folia.library.wall.root.scrollTop],target:e.target.className,defaultPrevented:e.defaultPrevented,drag:Folia.library.wall.drag&&{active:Folia.library.wall.drag.active,x:Folia.library.wall.drag.startX},active:document.activeElement?.className}),{capture:true,once:true});});
    const point=await page.evaluate(()=>{const r=[...Folia.library.wall.home.cards.visible].map(c=>c.node.getBoundingClientRect()).find(r=>r.x>30&&r.y>70&&r.right<innerWidth&&r.bottom<innerHeight-80);return{x:r.x+35,y:r.y+35};});
    await page.mouse.move(point.x,point.y);await page.mouse.down();
    for(let i=1;i<=6;i++)await page.mouse.move(point.x+i,point.y);
    if(!await page.evaluate(()=>{const w=Folia.library.wall;return !w.drag.active&&w.cameraX===w.drag.startCameraX&&w.cameraY===w.drag.startCameraY&&!w.root.hasPointerCapture(w.drag.pointerId);} ))throw Error('Native click jitter moved camera/captured');
    await page.mouse.up();if(!await page.evaluate(()=>dragQA.activations===1))throw Error('Native jitter click blocked '+JSON.stringify(await page.evaluate(point=>({events:dragQA.events,point,target:document.elementFromPoint(point.x+6,point.y)?.outerHTML.slice(0,350),count:dragQA.activations,drag:Folia.library.wall.drag,suppressed:Folia.library.wall.dragController.suppressClick,until:Folia.library.wall.suppressUntil,now:performance.now()}),point)));
    await page.mouse.move(point.x,point.y);await page.mouse.down();for(let i=1;i<=10;i++)await page.mouse.move(point.x,point.y+i);
    if(!await page.evaluate(()=>{const w=Folia.library.wall;return w.drag.active&&w.drag.didDrag&&w.root.classList.contains('panning')&&w.root.hasPointerCapture(w.drag.pointerId)&&!w.home.hover.hovered;}))throw Error('Native cumulative drag failed');
    await page.waitForTimeout(110);await page.mouse.up();
    if(!await page.evaluate(()=>{const w=Folia.library.wall;return dragQA.activations===1&&!w.root.classList.contains('panning')&&w.motion?.kind!=='fling';}))throw Error('Native stale release flung or clicked');
    await page.evaluate(()=>{const w=Folia.library.wall;w.activate=dragQA.activate;w.stopCameraMotion();const a=document.querySelector('.global-music-player').getBoundingClientRect().toJSON();if(JSON.stringify(a)!==JSON.stringify(dragQA.hud))throw Error('HUD moved during native drag');});
    await page.evaluate(()=>prepareFoliaHomeQA(true));await page.mouse.move(20,495);await page.waitForTimeout(1000);await page.screenshot({path:path.join(out,'artwork-world-desktop.png')});
    await page.mouse.move(720,400);await page.waitForTimeout(550);await page.screenshot({path:path.join(out,'artwork-world-hover.png')});
    if(await page.evaluate(()=>Folia.library.wall.root.scrollLeft!==0||Folia.library.wall.root.scrollTop!==0))throw Error('Camera wall became a native scroll surface');
    for(const count of [0,1,2,3,4,5,6,7,9,10,14,17]){await page.evaluate(count=>prepareFoliaSparseQA(count),count);await page.mouse.move(20,150);await page.waitForTimeout(1100);await page.screenshot({path:path.join(out,'stage-sparse-'+count+'-desktop.png')});}
    await page.evaluate(async()=>{await prepareFoliaSparseQA(3);const w=Folia.library.wall;w.focus(w.items[0].id,true);});await page.mouse.move(20,150);await page.waitForTimeout(1100);await page.screenshot({path:path.join(out,'stage-sparse-3-selected-desktop.png')});
    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await page.screenshot({path:path.join(out,'artwork-world-mobile.png')});
    home.metrics.mobile=await page.evaluate(()=>assertFoliaMicroGrid());
    await checkPosterHUD('mobile');
    for(const count of [0,1,2,3,4,5,6]){await page.evaluate(count=>prepareFoliaSparseQA(count),count);await page.waitForTimeout(1100);const sparse=await page.evaluate(()=>Folia.library.wall.home.stage.sparse);if(sparse!==(count<5))throw Error('Mobile sparse threshold');await page.screenshot({path:path.join(out,'stage-sparse-'+count+'-mobile.png')});}
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Wall mobile overflow');
    await page.evaluate(()=>Folia.spaces.play());await page.evaluate(() => Folia.runtime.setMode('classic')); await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(out, 'classic-mobile.png') });
    await checkVolume('mobile');
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error('Mobile overflow');
    await page.evaluate(() => Folia.runtime.ui.panel.open(true, 'controls')); await page.waitForTimeout(350); await page.screenshot({ path: path.join(out, 'panel-mobile.png') });
    for(const [id,kind] of [['foliaQueueBtn','queue'],['foliaVisualBtn','panel']]){
      await page.evaluate(()=>{Folia.spaces.play();Folia.runtime.ui.wake();Folia.runtime.ui.hotspots.set(false,true);});await page.waitForTimeout(250);await page.locator('#'+id).click();
      if(!await page.evaluate(kind=>Folia.playerUI.value.playerPanelOpen&&(kind==='queue'?Folia.runtime.ui.panel.activeTab==='queue'&&!Folia.runtime.ui.panel.queue.hidden:Folia.runtime.ui.panel.pickerOpen),kind))throw Error('Mobile action click intercepted: '+id);
    }
    const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const touch = await touchContext.newPage(); await touch.goto(`http://127.0.0.1:${port}/tests/player.test.html`);
    await touch.locator('#qaResults').evaluate(node => node.hidden = true);
    await touch.evaluate(()=>Folia.spaces.play());
    await touch.touchscreen.tap(378, 770);
    if (!await touch.evaluate(() => Folia.playerUI.value.panelHotspotActive && !Folia.playerUI.value.playerPanelOpen)) throw Error('Touch hotspot skipped the guide');
    await touch.waitForTimeout(1550);
    if (await touch.evaluate(() => Folia.playerUI.value.panelHotspotActive)) throw Error('Touch guide did not expire');
    await touch.touchscreen.tap(378, 770); await touch.locator('#playerPanelGuide').tap();
    if (!await touch.evaluate(() => Folia.playerUI.value.playerPanelOpen)) throw Error('Touch guide did not open panel');
    await touch.evaluate(async()=>{Folia.runtime.ui.panel.open(false);await prepareFoliaHomeQA();});await touch.waitForTimeout(700);
    // Focus an album in the center, then use real touch events for select/open.
    await touch.evaluate(()=>{const wall=Folia.library.wall;wall.focus(wall.items[3].id);wall.cameraX=wall.target.x;wall.cameraY=wall.target.y;wall.target=null;wall.velocityX=wall.velocityY=0;wall.expanded=null;wall.paint();});await touch.waitForTimeout(150);
    await touch.locator('#foliaLibraryWall .wall-poster').nth(3).tap({position:{x:65,y:65}});
    if(!await touch.evaluate(()=>Folia.library.wall.expanded===String(Folia.library.wall.items[3].id)&&Folia.library.wall.home.transitions.phase==='idle'))throw Error('First touch did not select only');
    const touchCard=await touch.locator('#foliaLibraryWall .wall-poster').nth(3).boundingBox(),cdp=await touch.context().newCDPSession(touch);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touchCard.x+65,y:touchCard.y+65}]});await touch.waitForTimeout(620);
    if(!await touch.evaluate(()=>!Folia.library.wall.home.menu.hidden))throw Error('Long press did not open actions');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    if(!await touch.evaluate(()=>Folia.library.wall.home.transitions.phase==='idle'))throw Error('Long press opened the collection');
    await touch.locator('#foliaLibraryWall .home-card-menu').getByRole('menuitem',{name:'聚焦海報',exact:true}).tap();
    if(!await touch.evaluate(()=>Folia.library.wall.home.menu.hidden&&Folia.library.wall.home.transitions.phase==='idle'))throw Error('Long-press click suppression blocked menu action');
    await touch.evaluate(()=>{Folia.library.wall.home.closeActions();Folia.library.wall.suppressUntil=0;});
    await touch.locator('#foliaLibraryWall .wall-poster').nth(3).tap({position:{x:65,y:65}});
    if(!await touch.evaluate(()=>Folia.library.wall.home.transitions.phase==='outgoing'))throw Error('Second touch did not open collection');
    await touch.waitForTimeout(650);
    await touchContext.close();
    if(errors.length)throw Error(errors.join('; '));
    fs.writeFileSync(path.join(__dirname,'motion-results.json'),JSON.stringify({regression:result,motion,home,interaction,stage,playerUI,deletion,composition,native:['desktop/mobile collapsible volume order, right alignment and mute','desktop/mobile bottom poster actions avoid HUD and menu option is clickable','keyboard focus','mouse jitter click','cumulative mouse drag','stale release','HUD isolation','desktop hotspots','desktop queue/panel click','mobile queue/panel click','menu pointer traversal to all four actions','menu stays open on hover outside','menu closes on outside click or Escape','mobile micro-grid','mobile sparse thresholds','touch guide','touch wall navigation','immediate long-press menu action']},null,2));
    console.log('PASS native menu traversal/click/dismissal, bottom poster HUD avoidance, volume order/collapse/mute, interaction, HUD isolation, mobile/touch checks and 44 visual captures');
  } finally { await browser?.close(); server.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
