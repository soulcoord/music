(() => {
 const F=Folia;
 F.homeSurfaces=new Set();
 const defaults={version:3,cardStyle:'cover',collectionStyle:'cover',artworkFit:'cover',minOpacity:.68,lyrics:true};
 class HomeSurface {
  constructor(wall){
   this.wall=wall;this.root=wall.root;const saved=F.store.get('wallAppearance',{});this.settings={...defaults,...saved};if(!saved.version)this.settings.collectionStyle='cover';if(saved.version!==3&&(!saved.minOpacity||saved.minOpacity===.36))this.settings.minOpacity=.68;this.settings.version=3;this.root.classList.add('folia-home');
   this.stage=new F.HomeStageBackdrop(this);this.ambient=this.stage;this.lyrics=new F.LyricBackdrop(this.root);
   wall.world.classList.add('home-card-world');this.hover=new F.CardHover(this);this.cards=new F.CardWorld(this);this.transitions=new F.WallTransitionDirector(wall);
   this.chrome=F.el('div',{class:'home-chrome'},this.root);this.chrome.append(wall.tools);this.player=new F.HomePlayerBar(this.chrome);
   this.empty=F.el('section',{class:'home-empty-composition','aria-label':'建立音樂庫',hidden:''},this.chrome);F.el('small',{text:'你的音樂世界'},this.empty);F.el('h1',{text:'從一首喜歡的歌開始'},this.empty);F.el('p',{text:'匯入音樂，或搜尋想聽的歌曲。'},this.empty);const emptyActions=F.el('div',{},this.empty);F.el('button',{text:'匯入音樂'},emptyActions).onclick=()=>document.getElementById('fileInput').click();F.el('button',{text:'搜尋歌曲'},emptyActions).onclick=()=>F.spaces.search();
   const top=F.el('header',{class:'home-top-chrome'},this.chrome);F.el('span',{class:'home-space-name',text:wall.options.label||'HOME'},top);
   const brand=this.brand=F.el('button',{class:'home-brand',text:'FOLIA','aria-label':'展開音樂庫分類','aria-expanded':'false'},top);brand.onclick=()=>{if(wall.history.length){wall.back();return;}brand.setAttribute('aria-expanded',String(this.root.closest('.wall-space').classList.toggle('home-navigation-open')));};
   const actions=F.el('div',{},top);F.el('button',{text:'⚙','aria-label':'海報牆設定'},actions).onclick=()=>wall.tools.open=!wall.tools.open;
   this.overlays=F.el('div',{class:'home-overlays'},this.root);this.overlays.append(wall.filter);this.menu=F.el('div',{class:'home-card-menu',role:'menu',hidden:''},this.overlays);
   this.installSettings();F.bus.addEventListener('wall-appearance',event=>{this.settings={...event.detail};for(const card of wall.posters)card.node.dataset.cardStyle=card.item.kind&&card.item.kind!=='song'?this.settings.collectionStyle:this.settings.cardStyle;this.cards.layout();},{signal:wall.scope.signal});
   this.root.addEventListener('pointerdown',event=>{if(!event.target.closest('.home-card-menu,.wall-card-actions'))this.closeActions();},{signal:wall.scope.signal});
   F.homeSurfaces.add(this);
  }
  installSettings(){
   const set=(key,value)=>{this.settings[key]=value;F.store.set('wallAppearance',this.settings);F.emit('wall-appearance',this.settings);};
   this.root.dataset.artworkFit=this.settings.artworkFit;
   const fitRow=F.el('label',{class:'home-wall-setting'},this.wall.menu);F.el('span',{text:'封面顯示'},fitRow);const fit=F.el('select',{'aria-label':'封面顯示'},fitRow);for(const[value,text]of [['cover','滿版磁貼'],['contain','完整封面']])F.el('option',{value,text},fit);fit.value=this.settings.artworkFit;fit.onchange=()=>set('artworkFit',fit.value);
   F.bus.addEventListener('wall-appearance',event=>{this.root.dataset.artworkFit=event.detail.artworkFit||'cover';},{signal:this.wall.scope.signal});
   for(const[label,key]of[['Track cards','cardStyle'],['Collections','collectionStyle']]){
    const row=F.el('label',{class:'home-wall-setting'},this.wall.menu);F.el('span',{text:label},row);const select=F.el('select',{'aria-label':label},row);
    for(const value of['cover','polaroid'])F.el('option',{value,text:value==='cover'?'Cover':'Polaroid'},select);select.value=this.settings[key];select.onchange=()=>set(key,select.value);
   }
   for(const[label,key,min,max]of[['Minimum opacity','minOpacity',.5,1]]){
    const row=F.el('label',{class:'home-wall-setting'},this.wall.menu);F.el('span',{text:label},row);const input=F.el('input',{type:'range',min,max,step:.01,value:this.settings[key],'aria-label':label},row);input.oninput=()=>set(key,+input.value);
   }
   const row=F.el('label',{class:'home-wall-setting'},this.wall.menu);F.el('span',{text:'Lyrics behind wall'},row);const check=F.el('input',{type:'checkbox','aria-label':'Lyrics behind wall'},row);check.checked=this.settings.lyrics;check.onchange=()=>set('lyrics',check.checked);
   this.wall.tool('Recompose selected area',()=>{const card=this.wall.byId.get(this.wall.selected);if(!card||this.transitions.phase!=='idle')return;if(this.cards.naturalEnabled){this.cards.reflowBlock(0);return;}const block=this.cards.geometry.blocks[card.slot.blockId],next='ABCD'[('ABCD'.indexOf(block.template)+1)%4];this.cards.reflowBlock(block.id,next);});
  }
  isVisible(){const space=this.root.closest('.wall-space');return !this.root.hidden&&(!space||space.classList.contains('open'));}
  paint(){this.cards.project();}
  controlBounds(){
   const root=this.root.getBoundingClientRect(),hud=document.querySelector('.global-music-player')||this.player.root,player=hud.hidden?null:hud.getBoundingClientRect();
   return{left:root.left+12,right:root.right-12,top:root.top+12,bottom:Math.min(root.bottom-12,player?player.top-12:Infinity),root};
  }
  tick(state){
   if(!this.isVisible()){if(this.wall.drag||this.wall.motion||this.wall.running)this.wall.dragController?.cancel('hidden');if(this.transitions.phase!=='idle')this.transitions.finish();return;}
   this.player.tick({track:state.track,paused:state.paused,time:state.time,duration:state.duration,volume:audio.muted?0:audio.volume,artworkRevision:F.artwork.revision});
   const count=this.wall.items.length;this.root.classList.toggle('home-empty',count===0);this.root.classList.toggle('home-few',count>0&&count<3);this.empty.hidden=count>0;
   const nested=this.wall.history.length>0;if(nested!==this.nested){this.nested=nested;this.brand.textContent=nested?'← FOLIA':'FOLIA';this.brand.setAttribute('aria-label',nested?'返回上一層':'展開音樂庫分類');}
   const stamp=[this.root.clientWidth,this.root.clientHeight,this.player.root.hidden].join('|');if(stamp!==this.layoutStamp){this.layoutStamp=stamp;this.wall.layout();}
   this.transitions.tick(state.now);const attention=this.hover.tick(state);this.cards.tick(state,attention);this.ambient.tick(state);this.lyrics.tick(state,this.settings.lyrics&&count>0,this.cards);
  }
  openActions(card){
   this.closeActions();this.hover.set(String(card.item.id));this.menuCard=card;
   this.menu.replaceChildren();this.menu.hidden=false;this.menu.setAttribute('aria-label',card.item.title+' 的操作');
   const item=card.item,actions=[['播放',()=>this.wall.play(item.id)],['加入播放佇列',()=>this.wall.options.add?.(item)],['聚焦海報',()=>this.wall.focus(item.id,true)]];
   if(this.wall.options.remove)actions.push([this.wall.options.removeLabel?.(item)||'刪除',()=>this.wall.options.remove(item),'danger']);
   for(const[label,action,kind]of actions)F.el('button',{text:label,role:'menuitem',...(kind?{class:'home-menu-danger'}:{})},this.menu).onclick=async()=>{this.closeActions();try{await action();}catch(error){console.error('Poster action failed',error);showToast('操作失敗，請再試一次');}};
   const safe=this.controlBounds(),anchor=card.more.getBoundingClientRect();this.menu.style.maxHeight=Math.max(40,safe.bottom-safe.top)+'px';
   const rect=this.menu.getBoundingClientRect(),top=anchor.bottom+8+rect.height<=safe.bottom?anchor.bottom+8:anchor.top-rect.height-8;
   Object.assign(this.menu.style,{left:(F.clamp(anchor.right-rect.width,safe.left,Math.max(safe.left,safe.right-rect.width))-safe.root.left)+'px',top:(F.clamp(top,safe.top,Math.max(safe.top,safe.bottom-rect.height))-safe.root.top)+'px'});this.menu.querySelector('button').focus({preventScroll:true});
  }
  closeActions(){this.menu.hidden=true;this.menuCard=null;}
  dispose(){this.hover.dispose();this.transitions.finish();this.lyrics.dispose();this.stage.dispose();F.homeSurfaces.delete(this);}
 }
 F.HomeSurface=HomeSurface;F.BravaisSurface=class extends HomeSurface{};F.LatticeSurface=class extends HomeSurface{};
})();
