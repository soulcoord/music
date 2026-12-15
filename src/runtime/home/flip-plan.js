/* A geometric wave: unchanged content has no turn and no transform writes. */
(() => {
 const F=Folia;
 class FlipPlan {
  static signature(item){return item?[item.id,item.kind,item.title,item.sub,item.art].join('|'):'';}
  constructor(wall,items,originId){
   this.entries=new Map();this.items=items;this.duration=420;
   const origin=wall.byId?.get(String(originId))||wall.byId?.get(wall.selected)||[...wall.home.cards.visible][0];
   this.origin=origin?{x:origin.x+origin.width/2,y:origin.y+origin.height/2,rank:origin.slot.rank}:{x:wall.cameraX+wall.root.clientWidth/2,y:wall.cameraY+wall.root.clientHeight/2,rank:-1};
   for(const card of wall.home.cards.visible)this.add(card,card.slot.rank,FlipPlan.signature(card.item)!==FlipPlan.signature(items[card.slot.rank]),!items[card.slot.rank]?'exit':'content');
  }
  add(card,rank,changed=true,type='enter'){
   const distance=Math.hypot(card.x+card.width/2-this.origin.x,card.y+card.height/2-this.origin.y),variance=rank===this.origin.rank?0:(F.hash(String(rank))%13)-6;
   const delay=rank===this.origin.rank?0:Math.max(0,Math.min(220,distance*.12)+variance),entry={rank,card,changed,type,delay,midpoint:210+delay,end:420+delay};
   this.entries.set(rank,entry);if(changed)this.duration=Math.max(this.duration,entry.end);return entry;
  }
 }
 F.FlipPlan=FlipPlan;
})();
