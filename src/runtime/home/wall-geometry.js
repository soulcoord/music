/* Block -> stable ranked slots -> content. Pixels are a final projection. */
(() => {
 const F=Folia;
 class WallGeometry {
  constructor(){this.slots=[];this.blocks=[];this.rows=[];this.blockCapacity=8;this.blockCellColumns=4;this.configuredBlockColumns=2;this.columns=4;this.blockColumns=1;this.rowCount=0;this.tileGap=2;this.wallSeam=new F.WallSeam();this.changedBlocks=new Set();}
  templateFor(items,index){
   const content=items.slice(index*this.blockCapacity,(index+1)*this.blockCapacity),key=content.map(item=>item.kind+':'+item.id).join('|');
   if(content.length>0&&content.length<=2)return 'B';
   return F.wallBlockTemplates[F.hash(key)%F.wallBlockTemplates.length].id;
  }
  configure(mobile,width=1440){
   this.configuredBlockColumns=mobile?1:width>1900?3:2;return this.configureColumns();
  }
  configureColumns(){
   const columns=Math.max(1,Math.min(this.configuredBlockColumns,this.blocks.length||1));if(columns===this.blockColumns&&this.columns===columns*this.blockCellColumns)return false;
   this.blockColumns=columns;this.columns=columns*this.blockCellColumns;this.changedBlocks=new Set();
   if(this.items&&!this.reconciling)this.reconcile(this.items,true);
   else{for(const block of this.blocks)if(block)this.positionBlock(block);this.index();}return true;
  }
  build(items,columns){
   if(columns)this.configuredBlockColumns=Math.max(1,Math.round(columns/4));
   this.blocks=[];this.slots=[];this.rows=[];this.wallSeam=new F.WallSeam();this.reconcile(items,false);return this.slots;
  }
  reconcile(items,preserve=true){
   const base=Math.ceil(items.length/this.blockCapacity),count=this.balancedRows?Math.min(items.length,Math.ceil(base/this.configuredBlockColumns)*this.configuredBlockColumns):base;this.changedBlocks=new Set();if(!preserve)this.wallSeam.row=4;
   this.items=items;this.reconciling=true;this.itemCount=items.length;this.blocks.length=count;this.slots.length=items.length;this.configureColumns();
   let startRank=0;
   for(let index=0;index<count;index++){
    let block=this.blocks[index];const template=preserve&&block?block.template:this.templateFor(items,index);
    const rowStart=Math.floor(index/this.blockColumns)*this.blockColumns,rowBlocks=Math.min(this.blockColumns,count-rowStart),rowItems=Math.min(this.blockColumns*this.blockCapacity,items.length-rowStart*this.blockCapacity),local=index-rowStart;
    const activeCount=this.balancedRows?Math.floor(items.length/count)+(index<items.length%count?1:0):Math.floor(rowItems/rowBlocks)+(local<rowItems%rowBlocks?1:0);
    if(!block){block={id:index,slots:[]};this.blocks[index]=block;}
    Object.assign(block,{template,activeCount,startRank,rowBlocks});this.positionBlock(block);startRank+=activeCount;
   }
   this.slots.length=items.length;this.reconciling=false;this.index();this.wallSeam.row=this.wallSeam.select(this.rowCount,this.wallSeam.row);return this.slots;
  }
  ensure(items){return this.reconcile(items,true);}
  positionBlock(block){
   const template=F.wallBlockTemplates.find(template=>template.id===block.template),partial=this.blocks.length>1&&block.activeCount===4?F.wallFourCompositions[block.template]:(this.blocks.length>1?F.wallRowCompositions:F.wallPartialCompositions)[block.activeCount],blockWidth=this.columns/(block.rowBlocks||this.blockColumns),col=(block.id%this.blockColumns)*blockWidth,row=Math.floor(block.id/this.blockColumns)*4;
   Object.assign(block,{col,row,colSpan:blockWidth,rowSpan:partial?.rows||4});block.order=template.slots.map((_,i)=>i);
   for(let index=0;index<8;index++){let local=partial?.slots[index]||template.slots[index];if(partial&&block.activeCount!==4&&['C','D'].includes(block.template))local={...local,col:4-local.col-local.colSpan};
    const rank=(block.startRank??block.id*8)+index,active=index<block.activeCount,slot=active?(this.slots[rank]||{rank}):{rank};
    const left=Math.round(local.col*blockWidth/4),right=Math.round((local.col+local.colSpan)*blockWidth/4);
    Object.assign(slot,{rank,blockId:block.id,col:col+left,row:row+local.row,colSpan:right-left,rowSpan:local.rowSpan});block.slots[index]=slot;if(active)this.slots[rank]=slot;
   }this.changedBlocks.add(block.id);
  }
  reflowBlock(id,templateId,reindex=true){
   const block=this.blocks[id];if(!block||block.template===templateId)return[];
   block.template=templateId;block.order=null;this.positionBlock(block);if(reindex)this.indexBlock(block);return block.slots.slice(0,block.activeCount);
  }
  moveSeam(row){
   const previous=this.wallSeam.row,next=this.wallSeam.select(this.rowCount,row);if(previous===next)return[];
   this.wallSeam.row=next;
   const from=Math.min(previous,next),to=Math.max(previous,next),affected=[];
   for(let blockRow=Math.floor(from/4);blockRow<Math.ceil(to/4);blockRow++)for(let col=0;col<this.blockColumns;col++){const block=this.blocks[blockRow*this.blockColumns+col];if(block)affected.push(block);}
   return affected;
  }
  index(){
   this.rows=[];for(const block of this.blocks)if(block)this.indexBlock(block);
   this.rowCount=this.blocks.reduce((max,block)=>block?Math.max(max,block.row+block.rowSpan):max,0);
  }
  indexBlock(block){for(const slot of block.slots.slice(0,block.activeCount??8))for(let row=slot.row;row<slot.row+slot.rowSpan;row++){this.rows[row]||=[];for(let col=slot.col;col<slot.col+slot.colSpan;col++)this.rows[row][col]=slot.rank;}}
  slotToRect(slot,cell=190,cellHeight=cell){const pitch=cell+this.tileGap,pitchY=cellHeight+this.tileGap;return{x:slot.col*pitch,y:slot.row*pitchY+this.wallSeam.offset(slot.row),width:slot.colSpan*pitch-this.tileGap,height:slot.rowSpan*pitchY-this.tileGap};}
  query(rect,cell=190,overscan=2,cellHeight=cell){
   const pitch=cell+this.tileGap,pitchY=cellHeight+this.tileGap,c0=Math.max(0,Math.floor(rect.x/pitch)-overscan),c1=Math.min(this.columns-1,Math.floor((rect.x+rect.width)/pitch)+overscan),
    r0=Math.max(0,Math.floor(this.wallSeam.gridY(rect.y,cellHeight,this.tileGap)/pitchY)-overscan),r1=Math.min(this.rowCount-1,Math.floor(this.wallSeam.gridY(rect.y+rect.height,cellHeight,this.tileGap)/pitchY)+overscan),ranks=new Set();
   this.lastVisitedCells=0;for(let row=r0;row<=r1;row++)for(let col=c0;col<=c1;col++){this.lastVisitedCells++;const rank=this.rows[row]?.[col];if(rank!=null)ranks.add(rank);}return ranks;
  }
  snapshot(){return{balancedRows:!!this.balancedRows,blockCapacity:this.blockCapacity,blockCellColumns:this.blockCellColumns,configuredBlockColumns:this.configuredBlockColumns,blockColumns:this.blockColumns,tileGap:this.tileGap,seam:{row:this.wallSeam.row,size:this.wallSeam.size},blocks:this.blocks.map(block=>({id:block.id,template:block.template,activeCount:block.activeCount,startRank:block.startRank,rowBlocks:block.rowBlocks,order:[...block.order]}))};}
  restore(snapshot){
   this.balancedRows=!!snapshot.balancedRows;this.blockCapacity=snapshot.blockCapacity||8;this.blockCellColumns=snapshot.blockCellColumns||4;this.configuredBlockColumns=snapshot.configuredBlockColumns||snapshot.blockColumns;this.blockColumns=snapshot.blockColumns;this.columns=this.blockColumns*this.blockCellColumns;this.tileGap=snapshot.tileGap;this.wallSeam=new F.WallSeam(snapshot.seam.row,snapshot.seam.size);
   this.blocks=[];this.slots=[];this.itemCount=snapshot.blocks.reduce((n,block)=>n+(block.activeCount??8),0);this.changedBlocks=new Set();for(const saved of snapshot.blocks){const block={...saved,slots:[]};this.blocks.push(block);this.positionBlock(block);}this.index();
  }
 }
 WallGeometry.templates=F.wallBlockTemplates;F.WallGeometry=WallGeometry;
})();
