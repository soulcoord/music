/* PREFERENCES — app settings and persisted, per-track visual profiles. */
(() => {
 const F=Folia,{el,store}=F;
 class Preferences {
  constructor(runtime){
   this.runtime=runtime;const container=document.querySelector('#settingsDrawer .list-content');
   const group=el('section',{class:'settings-group'},container);el('h3',{text:'Language'},group);
   this.select(group,'UI language','interfaceLanguage',[['zh-Hant','繁體中文'],['zh-Hans','简体中文']],'zh-Hant');
   const bridge=el('section',{class:'settings-group'},container);this.bridgeInfo=el('p',{class:'folia-runtime-info',text:'正在檢查 Bridge…'},bridge);el('button',{text:'重新檢查 Bridge'},bridge).onclick=()=>this.health();this.health();
   const inspector=runtime.ui.panel.settings;
   const profiles=el('section',{class:'folia-inspector-group'},inspector);el('h3',{text:'歌曲視覺設定'},profiles);
   el('button',{text:'儲存這首歌的視覺設定',id:'foliaSaveProfile'},profiles).onclick=()=>this.saveProfile();el('button',{text:'移除這首歌的視覺設定',id:'foliaRemoveProfile'},profiles).onclick=()=>this.removeProfile();
   document.getElementById('fontSizeSlider').addEventListener('input',e=>F.playerUI.set({typography:{lyricScale:Number(e.target.value)/1.8}}));
  }
  select(parent,label,key,choices,fallback){const row=el('label',{class:'folia-setting'},parent);el('span',{text:label},row);const input=el('select',{'aria-label':label},row);for(const[value,text]of choices)el('option',{value,text},input);input.value=store.get(key,fallback);input.onchange=()=>{store.set(key,input.value);if(key==='interfaceLanguage')F.emit('language',input.value);if(key==='lyricDisplay')this.runtime.lyrics.key='';};return input;}
  async health(){try{const data=await bridgeJSON('/api/health');F.bridge={...data,available:true};this.bridgeInfo.textContent=data.version>=10?'Bridge '+data.version+' · audio proxy / artwork / search ready':'偵測到舊版 Bridge，請關閉舊視窗後重新執行 start_player.bat。';}catch{F.bridge={available:false};this.bridgeInfo.textContent='Bridge 未啟動或版本較舊。本機匯入可使用；網路搜尋請重新啟動 start_player.bat。';}}
  key(track=this.runtime.track){return String(track?.id||((track?.title||'')+'::'+(track?.artist||'')));}
  profile(){const rt=this.runtime;return {version:2,playerUI:{animationIntensity:F.playerUI.value.animationIntensity,typography:{...F.playerUI.value.typography},subtitle:{...F.playerUI.value.subtitle},harmony:{...F.playerUI.value.harmony},lyricOffset:F.playerUI.value.lyricOffset},mode:rt.mode.id,settings:{...rt.mode.values},theme:structuredClone(rt.theme.target),direction:store.get('sceneDirection','auto'),preset:rt.mode.preset,background:rt.background.id};}
  restore(track){const profile=track.visualProfile||store.get('profile.'+this.key(track),null);if(!profile||!F.visualizers.has(profile.mode))return;if(profile.playerUI)F.playerUI.set(profile.playerUI);const mode=F.visualizers.get(profile.mode);for(const[k,v]of Object.entries(profile.settings||{})){const schema=mode.settings[k];if(schema)mode.values[k]=schema.type?v:Number.isFinite(v)?F.clamp(v,schema.min,schema.max):schema.value;}if(profile.direction)store.set('sceneDirection',profile.direction);if(profile.background)this.runtime.background.set(profile.background);mode.preset=profile.preset||'Custom';this.runtime.setMode(mode.id);if(profile.theme)this.runtime.theme.morph(profile.theme);this.runtime.profileTheme=profile.theme||null;}
  async persist(profile){const track=this.runtime.track;if(!track)return;track.visualProfile=profile;store.set('profile.'+this.key(),profile);const db=await dbPromise;await new Promise((resolve,reject)=>{const tx=db.transaction('tracks','readwrite'),table=tx.objectStore('tracks'),get=table.get(track.id);get.onsuccess=()=>{if(get.result)table.put({...get.result,visualProfile:profile});};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
  async saveProfile(){if(!this.runtime.track){showToast('先選一首歌，再儲存 Visual');return;}try{await this.persist(this.profile());showToast('已儲存這首歌的 Visual');}catch(error){showToast('Visual 儲存失敗：'+error.message);}}
  async removeProfile(){if(!this.runtime.track)return;await this.persist(null);showToast('已移除這首歌的 Visual');}
 }
 F.Preferences=Preferences;
})();
