/* Chinese display labels preserve persisted values and real pointer targets. */
(() => {
 const F=Folia,assert=(ok,message)=>{if(!ok)throw Error(message);};
 window.runFoliaPlayerUIQA=async()=>{
  const passed=[],failed=[],test=(name,run)=>{try{run();passed.push(name);}catch(error){failed.push(name+' — '+error.message);}},ui=F.runtime.ui,panel=ui.panel;
  F.spaces.play();panel.open(true,'controls');
  test('player tabs, appearance, options and accessibility labels are Traditional Chinese',()=>{
   assert(panel.root.getAttribute('aria-label')==='播放器面板','dialog label');assert(Object.values(panel.tabs).map(node=>node.textContent).join('|')==='控制|進階設定|歌詞|播放佇列','tabs');
   assert(panel.appearance.style.center.textContent.includes('流光')&&panel.appearance.background.center.textContent.includes('潛影'),'mode display labels');
   for(const node of panel.controls.querySelectorAll('label,h3,button'))assert(!/[a-z]{2,}/i.test(node.textContent),'English control '+node.textContent);
   const font=panel.settings.querySelector('select[aria-label="字型"]');assert(font.options[0].value==='system'&&font.options[0].textContent==='系統字型','font label/value');
   assert(document.getElementById('foliaPreset').options[0].value==='Default'&&document.getElementById('foliaPreset').options[0].textContent==='預設','preset identity changed');
  });
  test('all fifteen mode settings, image sources and preview titles are localized',()=>{
   for(const mode of F.visualizers.values()){
    F.runtime.setMode(mode.id);panel.renderModeSettings();
    for(const root of [panel.modeSettings,panel.themeSettings]){
     const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
     while(node=walker.nextNode())assert(!/[a-z]{2,}/i.test(node.nodeValue),'English setting '+mode.id+': '+node.nodeValue);
    }
   }
   for(const name of panel.picker.querySelectorAll('.style-preview-card > strong'))assert(!/[a-z]/i.test(name.textContent),'English preview');F.runtime.setMode('classic');
  });
  test('removed bottom subtitle controls are absent and Chinese motion settings preserve values',()=>{
   assert(!panel.settings.querySelector('select[aria-label="字幕內容"],input[aria-label="字幕大小"],input[aria-label="顯示字幕"]'),'obsolete subtitle controls');
   const select=panel.settings.querySelector('#foliaMotion'),original=F.store.get('motion','system');try{select.value='reduced';select.dispatchEvent(new Event('change'));assert(F.store.get('motion')==='reduced'&&select.selectedOptions[0].textContent==='減少動態','motion label/value');}finally{select.value=original;select.dispatchEvent(new Event('change'));}
  });
  test('background gallery labels and corner guide are localized',()=>{
   const gallery=F.backgroundEngine.gallery;assert(gallery.querySelector('h1').textContent==='背景樣式','gallery heading');
   assert([...gallery.querySelectorAll('.folia-gallery-copy')].every(node=>!/[a-z]{2,}/i.test(node.textContent)),'English background');assert(document.getElementById('playerPanelGuide').textContent.includes('播放器'),'English guide');
  });
  panel.open(false);await new Promise(resolve=>setTimeout(resolve,360));ui.wake();ui.hotspots.set(false,true);
  test('volume slider shares the transport row and preserves volume, mute and keyboard controls',()=>{
   const slider=document.getElementById('volSlider'),mute=document.getElementById('volIcon');assert(ui.root.contains(slider)&&ui.root.contains(mute)&&!panel.root.contains(slider),'volume still in panel');assert(document.querySelectorAll('#volSlider').length===1,'duplicate volume control');slider.focus();
   const value=audio.volume,muted=audio.muted;try{slider.value=.35;slider.dispatchEvent(new Event('input',{bubbles:true}));assert(Math.abs(audio.volume-.35)<.001&&!audio.muted,'slider did not change audio');mute.click();assert(audio.muted,'mute failed');mute.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));assert(!audio.muted,'keyboard unmute failed');}finally{slider.value=value;slider.dispatchEvent(new Event('input',{bubbles:true}));audio.muted=muted;}
   const r=slider.getBoundingClientRect(),play=document.getElementById('playBtn').getBoundingClientRect();assert(Math.abs((r.top+r.bottom-play.top-play.bottom)/2)<2,'volume on a different row');
  });
  test('revealed corner guide and discovery target do not overlap either action button',()=>{
   const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
   const guide=document.getElementById('playerPanelGuide').getBoundingClientRect(),zone=document.getElementById('panelRevealHotspot').getBoundingClientRect();
   for(const id of ['foliaQueueBtn','foliaVisualBtn']){const r=document.getElementById(id).getBoundingClientRect();assert(!overlap(r,guide),'guide obscures '+id);assert(!overlap(r,zone),'hotspot intercepts '+id);assert(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).closest('#'+id),'wrong hit target '+id);}
  });
  ui.hotspots.set(false,false);return{passed:passed.length,failed,contracts:passed};
 };
})();
