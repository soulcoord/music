/* One slot per real item. Connected growth has no enclosing rectangle or repeated tiles. */
(() => {
 const F=Folia;
 class NaturalWallGeometry {
  constructor(seed=72149){this.seed=seed;this.aspect=1.25;this.reset();}
  reset(){this.slots=[];this.rows=new Map();this.rowBounds=new Map();this.colBounds=new Map();this.frontier=new Map();this.ids=[];}
  occupied(x,y){return this.rows.get(y)?.has(x)||false;}
  canPlace(col,row,w,h){
   let contact=0;
   for(let y=row;y<row+h;y++){const r=this.rowBounds.get(y);if(r&&(col>r.max||col+w<r.min))return -1;for(let x=col;x<col+w;x++)if(this.occupied(x,y))return -1;}
   for(let x=col;x<col+w;x++){const c=this.colBounds.get(x);if(c&&(row>c.max||row+h<c.min))return -1;}
   for(let x=col;x<col+w;x++){contact+=+this.occupied(x,row-1)+ +this.occupied(x,row+h);}
   for(let y=row;y<row+h;y++){contact+=+this.occupied(col-1,y)+ +this.occupied(col+w,y);}
   return contact||(!this.slots.length?1:-1);
  }
  templates(item){
   const hash=F.hash(this.seed+':'+item.kind+':'+item.id),square=[1,1],wide=[2,1],tall=[1,2],hero=[2,2],kind=item.kind;
   const choices=kind==='artist'?[tall,hero]:kind==='playlist'||kind==='list'?[wide,hero]:kind==='album'?[hero,square]:[square,wide,tall,hero];
   const preferred=choices[hash%choices.length];return[preferred,...[square,wide,tall,hero].filter(s=>s!==preferred)];
  }
  place(item,rank,reused){
   let best;
   if(!rank){const [w,h]=this.templates(item)[0];best={col:-Math.floor(w/2),row:-Math.floor(h/2),w,h};}
   else{
    const candidates=[...this.frontier.values()].map(p=>({...p,cost:(p.x/this.aspect)**2+p.y**2})).sort((a,b)=>a.cost-b.cost||a.y-b.y||a.x-b.x);
    for(const[w,h]of this.templates(item)){
     let score=Infinity;
     for(const p of candidates.slice(0,32))for(let oy=0;oy<h;oy++)for(let ox=0;ox<w;ox++){
      const col=p.x-ox,row=p.y-oy,contact=this.canPlace(col,row,w,h);if(contact<0)continue;
      const noise=(F.hash(this.seed+':'+item.id+':'+col+':'+row)%1024)/4096,cost=((col+w/2)/this.aspect)**2+(row+h/2)**2-contact*.28+noise;
      if(cost<score){score=cost;best={col,row,w,h};}
     }if(best)break;
    }
    if(!best)for(const p of candidates)if(this.canPlace(p.x,p.y,1,1)>=0){best={col:p.x,row:p.y,w:1,h:1};break;}
   }
   if(!best)throw Error('Unable to extend connected poster wall');
   const slot=reused||{};Object.assign(slot,{id:String(item.id),rank,blockId:0,col:best.col,row:best.row,colSpan:best.w,rowSpan:best.h});this.slots.push(slot);this.ids.push(String(item.id));this.mark(slot);return slot;
  }
  mark(slot){
   const{x:col,y:row}= {x:slot.col,y:slot.row},w=slot.colSpan,h=slot.rowSpan;
   for(let y=row;y<row+h;y++){let cells=this.rows.get(y);if(!cells){cells=new Map();this.rows.set(y,cells);}const b=this.rowBounds.get(y);this.rowBounds.set(y,{min:Math.min(col,b?.min??col),max:Math.max(col+w,b?.max??col+w)});for(let x=col;x<col+w;x++){cells.set(x,slot.rank);this.frontier.delete(x+':'+y);}}
   for(let x=col;x<col+w;x++){const b=this.colBounds.get(x);this.colBounds.set(x,{min:Math.min(row,b?.min??row),max:Math.max(row+h,b?.max??row+h)});}
   const add=(x,y)=>{if(!this.occupied(x,y))this.frontier.set(x+':'+y,{x,y});};
   for(let x=col;x<col+w;x++){add(x,row-1);add(x,row+h);}for(let y=row;y<row+h;y++){add(col-1,y);add(col+w,y);}
  }
  reconcile(items,force=false){
   if(!force&&items.length===this.ids.length&&items.every((item,i)=>String(item.id)===this.ids[i]))return this.slots;
   const old=new Map(this.slots.map(slot=>[slot.id,slot]));this.reset();items.forEach((item,i)=>this.place(item,i,old.get(String(item.id))));return this.slots;
  }
  slotToRect(slot,cell){return{x:slot.col*cell,y:slot.row*cell,width:slot.colSpan*cell,height:slot.rowSpan*cell};}
  query(view,cell,overscan=2){
   const result=new Set(),x0=Math.floor(view.x/cell)-overscan,x1=Math.floor((view.x+view.width)/cell)+overscan,y0=Math.floor(view.y/cell)-overscan,y1=Math.floor((view.y+view.height)/cell)+overscan;this.lastVisitedCells=0;
   for(let y=y0;y<=y1;y++){const row=this.rows.get(y);if(!row)continue;for(let x=x0;x<=x1;x++){this.lastVisitedCells++;const rank=row.get(x);if(rank!=null)result.add(rank);}}return result;
  }
  bounds(cell=1){
   if(!this.slots.length)return{x:0,y:0,width:0,height:0,centerX:0,centerY:0};let area=0,cx=0,cy=0,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
   for(const s of this.slots){const a=s.colSpan*s.rowSpan;area+=a;cx+=(s.col+s.colSpan/2)*a;cy+=(s.row+s.rowSpan/2)*a;minX=Math.min(minX,s.col);minY=Math.min(minY,s.row);maxX=Math.max(maxX,s.col+s.colSpan);maxY=Math.max(maxY,s.row+s.rowSpan);}
   return{x:minX*cell,y:minY*cell,width:(maxX-minX)*cell,height:(maxY-minY)*cell,centerX:cx/area*cell,centerY:cy/area*cell};
  }
  snapshot(){return{kind:'natural',seed:this.seed,aspect:this.aspect,slots:this.slots.map(s=>({...s}))};}
  restore(snapshot){this.seed=snapshot.seed;this.aspect=snapshot.aspect;this.reset();for(const saved of snapshot.slots){const slot={...saved};this.slots.push(slot);this.ids.push(slot.id);this.mark(slot);}}
 }
 F.NaturalWallGeometry=NaturalWallGeometry;
})();
