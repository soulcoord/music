(() => {
 const F=Folia;
 class PosterCard {
  static create(wall,item,index){
   const slotNode=F.el('div',{class:'wall-slot'},wall.world),plate=F.el('div',{class:'wall-slot-plate','aria-hidden':'true'},slotNode);
   const node=F.el('article',{class:'wall-poster',role:'button',tabindex:'-1'},slotNode);
   const body=F.el('div',{class:'wall-card-body'},node),art=F.el('div',{class:'wall-art','aria-hidden':'true'},body);
   const cover=F.el('img',{class:'wall-cover-image',alt:'',draggable:'false',decoding:'async'},body);
   F.el('div',{class:'wall-card-shade','aria-hidden':'true'},body);
   const copy=F.el('div',{class:'wall-copy'},body),kind=F.el('small',{},copy),title=F.el('strong',{},copy),sub=F.el('span',{},copy);
   const actions=F.el('div',{class:'wall-card-actions'},body),play=F.el('button',{'aria-label':'播放'},actions),more=F.el('button',{text:'•••','aria-label':'海報操作'},actions);
   const edge=F.el('div',{class:'wall-progress-edge','aria-hidden':'true'},body);
   const card={slotNode,plate,node,body,art,cover,copy,kind,title,sub,actions,play,more,edge,x:0,y:0,width:0,height:0,depth:0,selected:false,playing:false,focus:false,
    lift:new F.SpringValue(0),attention:new F.SpringValue(1),imageX:new F.SpringValue(0),imageY:new F.SpringValue(0),pointerX:0,pointerY:0};
   play.onclick=e=>{e.stopPropagation();if(card.playing)document.getElementById('playBtn').click();else wall.play(card.item.id);};
   more.onclick=e=>{e.stopPropagation();wall.home.openActions(card);};
   this.update(card,item,index,wall);return card;
  }
  static update(card,item,index,wall){
   if(wall.home?.transitions?.deferUpdate(card,item,index))return;
   this.apply(card,item,index,wall);
  }
  static apply(card,item,index,wall){
   card.item=item;card.node.dataset.wallId=String(item.id);card.node.dataset.index=item.index??index;
   card.node.setAttribute('aria-label',item.title+' · '+(item.sub||''));card.kind.textContent=item.kind==='song'?'TRACK':(item.kind||'collection').toUpperCase();card.title.textContent=item.title||'Untitled';card.sub.textContent=item.sub||'';
   const url=item.art||F.spaces?.artURL(item.track||{title:item.title,artist:item.sub})||'';
   card.artworkCSS=url?'url('+JSON.stringify(url)+')':'';card.slotNode.style.setProperty('--poster-art',card.artworkCSS);
   if(url){if(card.cover.getAttribute('src')!==url)card.cover.src=url;}else card.cover.removeAttribute('src');card.cover.hidden=!url;
   card.art.style.backgroundImage='var(--poster-art)';card.plate.style.setProperty('--plate-art','var(--poster-art)');
   card.play.setAttribute('aria-label','播放 '+item.title);card.more.setAttribute('aria-label',item.title+' 的操作');card.play.textContent='▶';
   card.node.dataset.cardStyle=item.kind&&item.kind!=='song'?wall.home.settings.collectionStyle:wall.home.settings.cardStyle;
  }
 }
 F.PosterCard=PosterCard;
})();
