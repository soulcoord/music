const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={console,performance,EventTarget,Event,localStorage:{getItem(){return null},setItem(){}}};context.window=context;vm.createContext(context);
for(const file of ['core','home/block-templates','home/wall-seam','home/wall-geometry','home/flip-plan'])vm.runInContext(fs.readFileSync('src/runtime/'+file+'.js','utf8'),context);
const F=context.Folia,items=Array.from({length:80},(_,i)=>({id:'item-'+i,kind:['song','album','artist','playlist'][i%4],title:'Title '+i}));let count=0;
function test(name,fn){fn();count++;console.log('PASS',name);}
test('every authored template covers a complete block without overlap',()=>{
 assert.equal(F.wallBlockTemplates.length,4);
 for(const template of F.wallBlockTemplates){const cells=new Set();assert.equal(template.slots.length,8);for(const slot of template.slots)for(let y=slot.row;y<slot.row+slot.rowSpan;y++)for(let x=slot.col;x<slot.col+slot.colSpan;x++){assert(x>=0&&x<4&&y>=0&&y<4);const key=x+':'+y;assert(!cells.has(key));cells.add(key);}assert.equal(cells.size,16);}
});
test('composition is deterministic with stable block ranks and authored variation',()=>{
 const a=new F.WallGeometry(),b=new F.WallGeometry();a.build(items);b.build(items);assert.equal(JSON.stringify(a.snapshot()),JSON.stringify(b.snapshot()));assert(new Set(a.blocks.map(block=>block.template)).size>1);a.slots.forEach((slot,index)=>assert.equal(slot.rank,index));
});
test('reflow changes only one block and retains all slot objects',()=>{
 const g=new F.WallGeometry();g.build(items);const refs=[...g.slots],before=g.slots.map(slot=>JSON.stringify(slot)),block=g.blocks[2],next='ABCD'[('ABCD'.indexOf(block.template)+1)%4];
 const affected=g.reflowBlock(2,next);assert.equal(affected.length,8);g.slots.forEach((slot,index)=>{assert.equal(slot,refs[index]);if(slot.blockId!==2)assert.equal(JSON.stringify(slot),before[index]);});assert(affected.some(slot=>JSON.stringify(slot)!==before[slot.rank]));
});
test('structural seam reserves actual space independently of the two pixel tile gap',()=>{
 const g=new F.WallGeometry();g.build(items);assert.equal(g.tileGap,2);const seam=g.wallSeam.rect(g.columns,180,g.tileGap);assert.equal(seam.height,56);
 for(const slot of g.slots){const r=g.slotToRect(slot,180);assert(r.y+r.height<=seam.y||r.y>=seam.y+seam.height);assert.equal(r.width,slot.colSpan*182-2);}
 const above=g.slots.find(s=>s.row+s.rowSpan===4),below=g.slots.find(s=>s.row===4);assert.equal(g.slotToRect(below,180).y-(g.slotToRect(above,180).y+g.slotToRect(above,180).height),58);
});
test('moving the seam displaces only intervening blocks',()=>{
 const g=new F.WallGeometry();g.build(items);const before=g.slots.map(slot=>g.slotToRect(slot)),affected=g.moveSeam(8),ids=new Set(affected.map(block=>block.id));assert.equal(g.wallSeam.row,8);
 for(const slot of g.slots){const now=g.slotToRect(slot);if(!ids.has(slot.blockId))assert.equal(JSON.stringify(now),JSON.stringify(before[slot.rank]));else assert.equal(now.y,before[slot.rank].y-56);}
});
test('mobile reflows to four micro columns with bounded two-cell tiles and stable ranks',()=>{
 const g=new F.WallGeometry();g.build(items);const refs=[...g.slots];g.configure(true,390);assert.equal(g.columns,4);const cell=(390-g.tileGap*3)/4;assert.equal(cell,96);
 for(const slot of g.slots){assert.equal(slot,refs[slot.rank]);assert(g.slotToRect(slot,cell).width<=194);assert(slot.col+slot.colSpan<=4);}
 const saved=JSON.stringify(g.snapshot()),restored=new F.WallGeometry();restored.restore(g.snapshot());assert.equal(JSON.stringify(restored.snapshot()),saved);
});
test('large-wall queries visit only viewport rows and include all visible slots around the seam',()=>{
 const g=new F.WallGeometry();g.build(Array.from({length:5000},(_,i)=>({...items[0],id:String(i)})));const rect={x:0,y:500,width:1440,height:900},ranks=g.query(rect,190,2);assert(g.lastVisitedCells<160);assert(ranks.size<100);
 for(const slot of g.slots){const r=g.slotToRect(slot);if(r.x<rect.x+rect.width&&r.x+r.width>rect.x&&r.y<rect.y+rect.height&&r.y+r.height>rect.y)assert(ranks.has(slot.rank));}
});
test('flip plan originates at the activated tile, ignores unchanged content and is independent of iteration order',()=>{
 const g=new F.WallGeometry();g.build(items);const cards=items.map((item,index)=>({item,slot:g.slots[index],...g.slotToRect(g.slots[index])})),next=items.map((item,index)=>index===0?item:{...item,title:'New '+index});
 const wall={byId:new Map(cards.map(card=>[card.item.id,card])),selected:items[20].id,posters:cards,home:{cards:{visible:new Set(cards)}},root:{clientWidth:1440,clientHeight:900},cameraX:0,cameraY:0};
 const a=new F.FlipPlan(wall,next,items[20].id);assert.equal(a.entries.get(20).delay,0);assert.equal(a.entries.get(0).changed,false);assert(a.entries.get(79).delay>a.entries.get(20).delay);
 wall.home.cards.visible=new Set([...cards].reverse());const b=new F.FlipPlan(wall,next,items[20].id);for(const[rank,entry]of a.entries)assert.equal(entry.delay,b.entries.get(rank).delay);
});
test('one actual block uses four columns at every desktop width and sparse subsets have balanced visual mass',()=>{
 for(const width of[1440,1920,2560])for(let n=1;n<=8;n++){
  const g=new F.WallGeometry();g.configure(false,width);g.build(items.slice(0,n));assert.equal(g.blockColumns,1);assert.equal(g.columns,4);
  const selected=g.slots.slice(0,n);let area=0,x=0,y=0;for(const s of selected){const a=s.colSpan*s.rowSpan;area+=a;x+=(s.col+s.colSpan/2)*a;y+=(s.row+s.rowSpan/2)*a;}
  assert(Math.abs(x/area-2)<1e-8&&Math.abs(y/area-g.blocks[0].rowSpan/2)<1e-8,`unbalanced ${width}/${n}`);
  const occupied=new Set();for(const s of selected)for(let row=s.row;row<s.row+s.rowSpan;row++)for(let col=s.col;col<s.col+s.colSpan;col++){assert(!occupied.has(col+':'+row),'overlap');occupied.add(col+':'+row);}
  const pending=[occupied.values().next().value],connected=new Set();while(pending.length){const key=pending.pop();if(connected.has(key)||!occupied.has(key))continue;connected.add(key);const[c,r]=key.split(':').map(Number);pending.push((c-1)+':'+r,(c+1)+':'+r,c+':'+(r-1),c+':'+(r+1));}assert.equal(connected.size,occupied.size,'disconnected cluster');
  const min=Math.min(...selected.map(s=>s.col)),max=Math.max(...selected.map(s=>s.col+s.colSpan));assert.equal(occupied.size,(max-min)*g.blocks[0].rowSpan,'internal hole');
 }
 const g=new F.WallGeometry();g.configure(false,2560);g.build(items.slice(0,9));assert.equal(g.blockColumns,2);assert.equal(g.columns,8);
 const first=g.slots[0];g.reconcile(items.slice(0,3),true);assert.equal(g.columns,4);assert.equal(g.slots[0],first);assert.equal(g.blocks.length,1);
});
test('partial multi-block rows fill every cell without gaps through resizing, deletion and history',()=>{
 const covered=g=>{for(let row=0;row<g.rowCount;row++){const cells=g.rows[row]||[],filled=cells.map((rank,col)=>rank==null?null:col).filter(col=>col!=null);if(!filled.length)continue;for(let col=Math.min(...filled);col<=Math.max(...filled);col++)assert(cells[col]!=null,`gap at ${col}/${row}`);}
  for(const block of g.blocks){const cells=new Set();for(const slot of block.slots.slice(0,block.activeCount))for(let y=slot.row;y<slot.row+slot.rowSpan;y++)for(let x=slot.col;x<slot.col+slot.colSpan;x++){assert(!cells.has(x+':'+y),'overlap');cells.add(x+':'+y);}const active=block.slots.slice(0,block.activeCount),lo=Math.min(...active.map(s=>s.col)),hi=Math.max(...active.map(s=>s.col+s.colSpan));assert.equal(cells.size,(hi-lo)*block.rowSpan,'partial block hole');}
  assert.equal(new Set(g.slots).size,g.itemCount,'aliased rank');g.slots.forEach((s,i)=>{assert.equal(s.rank,i);assert(g.blocks[s.blockId].slots.includes(s));});
 };
 for(const width of[1440,1920,2560])for(let n=9;n<=40;n++){const g=new F.WallGeometry();g.configure(false,width);g.build(items.slice(0,n));covered(g);const refs=[...g.slots];g.configure(true,390);covered(g);g.configure(false,width);covered(g);g.slots.forEach((s,i)=>assert.equal(s,refs[i]));const restored=new F.WallGeometry();restored.restore(g.snapshot());covered(restored);g.reconcile(items.slice(0,n-1),true);covered(g);g.slots.forEach((s,i)=>assert.equal(s,refs[i]));}
});
test('balanced compact blocks add vertical rows without enlarging one tail item into a full-width poster',()=>{
 for(let n=9;n<=40;n++){const g=new F.WallGeometry();g.blockCapacity=4;g.blockCellColumns=6;g.balancedRows=true;g.configuredBlockColumns=n>24?3:2;g.build(items.slice(0,n));assert(g.rowCount>=8);assert.equal(g.blocks.length%g.blockColumns,0);assert.equal(g.slots.length,n);for(const s of g.slots)assert(s.colSpan<=3,'oversized tail tile');for(let y=0;y<g.rowCount;y++)for(let x=0;x<g.columns;x++)assert(g.rows[y]?.[x]!=null,'incomplete row');const restored=new F.WallGeometry();restored.restore(g.snapshot());assert.equal(JSON.stringify(restored.snapshot()),JSON.stringify(g.snapshot()));}
});
console.log(count+' wall unit checks passed.');
