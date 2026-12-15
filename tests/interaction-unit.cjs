const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let clock=0,nextId=1,frames=new Map();
const context={console,EventTarget,Event,performance:{now:()=>clock},innerWidth:1440,innerHeight:900,localStorage:{getItem(){return null},setItem(){}},requestAnimationFrame:fn=>{const id=nextId++;frames.set(id,fn);return id},cancelAnimationFrame:id=>frames.delete(id),addEventListener(){}};context.window=context;vm.createContext(context);
for(const file of ['core','home/spatial-surface','home/drag-controller'])vm.runInContext(fs.readFileSync('src/runtime/'+file+'.js','utf8'),context);
const F=context.Folia;F.runtime={reduced:false};let count=0;
const test=(name,fn)=>{fn();count++;console.log('PASS',name)};
function frame(time){clock=time;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));}
function make(){
 clock=0;frames.clear();F.runtime.reduced=false;const classes=new Set(),captured=new Set();let paints=0,captures=0,suspends=0;
 const root={dataset:{},style:{},classList:{contains:value=>classes.has(value),add:value=>classes.add(value),remove:(...values)=>values.forEach(value=>classes.delete(value))},addEventListener(){},setPointerCapture:id=>{captures++;captured.add(id)},hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id)};
 const wall=new F.SpatialSurface(root);wall.world={style:{}};wall.scope={signal:undefined};wall.home={cards:{bounds:{x:-1000,y:-1000,width:5000,height:5000},viewport:{width:1440,height:900},setPanning(){}},hover:{suspend(){suspends++}}};
 const paint=wall.paint.bind(wall);wall.paint=()=>{paints++;paint()};const controller=new F.WallDragController(wall);
 return{wall,controller,root,get paints(){return paints},get captures(){return captures},get suspends(){return suspends}};
}
function event(x,y,time,extra={}){clock=time;return{clientX:x,clientY:y,timeStamp:time,pointerId:1,isPrimary:true,button:0,target:{closest(){return null}},preventDefault(){},...extra};}
test('ten one-pixel samples cumulatively cross the threshold with no early movement or capture',()=>{
 const h=make();h.controller.down(event(0,0,0));for(let i=1;i<=7;i++){h.controller.move(event(i,0,i*4));assert.equal(h.wall.pendingCameraX,undefined);assert.equal(h.captures,0);assert(!h.wall.drag.active);}
 for(let i=8;i<=10;i++)h.controller.move(event(i,0,i*4));assert(h.wall.drag.didDrag&&h.root.classList.contains('panning'));assert.equal(h.captures,1);assert.equal(h.paints,0);frame(42);assert.equal(h.wall.cameraX,-10);
});
test('sub-threshold jitter preserves the click candidate and leaves the camera completely still',()=>{
 const h=make();h.controller.down(event(10,20,0));for(let i=1;i<=6;i++)h.controller.move(event(10+i,20,i*10));frame(65);h.controller.up(event(16,20,70));assert.equal(h.wall.cameraX,0);assert.equal(h.wall.cameraY,0);assert.equal(h.captures,0);assert.equal(h.controller.suppressClick,false);assert(!h.wall.motion);
});
test('a drag permanently suppresses the release click for that interaction',()=>{
 const h=make();h.controller.down(event(0,0,0));h.controller.move(event(20,0,30));h.controller.up(event(20,0,40));assert.equal(h.wall.drag,null);assert(h.controller.suppressClick);assert(h.wall.suppressUntil>clock);assert(!h.root.classList.contains('panning'));
});
test('fast release creates a bounded px-per-second fling',()=>{
 const h=make();h.controller.down(event(0,0,0));h.controller.move(event(100,0,50));h.controller.up(event(100,0,55));assert.equal(h.wall.motion.kind,'fling');assert.equal(h.wall.velocityX,-2000);frame(155);assert(h.wall.cameraX<-100);
 h.wall.releaseCamera(100000,100000);assert(Math.hypot(h.wall.velocityX,h.wall.velocityY)*h.wall.zoom<=4000.0001);
});
test('a release older than eighty milliseconds has no inertia',()=>{
 const h=make();h.controller.down(event(0,0,0));h.controller.move(event(100,0,50));h.controller.up(event(100,0,151));assert.equal(h.wall.motion,null);assert.equal(h.wall.velocityX,0);frame(160);assert.equal(h.wall.cameraX,-100);
});
test('a slow release below forty pixels per second stops directly',()=>{
 const h=make();h.controller.down(event(0,0,0));h.controller.move(event(10,0,400));h.controller.up(event(10,0,405));assert.equal(h.wall.motion,null);assert.equal(h.wall.velocityX,0);frame(410);assert.equal(h.wall.cameraX,-10);
});
test('sixty and two-hundred-forty hertz inputs produce the same displacement and release travel',()=>{
 const run=steps=>{const h=make();h.controller.down(event(0,0,0));for(let i=1;i<=steps;i++)h.controller.move(event(120*i/steps,60*i/steps,200*i/steps));frame(200);const direct=[h.wall.cameraX,h.wall.cameraY];h.controller.up(event(120,60,201));frame(501);return[...direct,h.wall.cameraX,h.wall.cameraY];};
 const a=run(12),b=run(48);a.forEach((value,i)=>assert(Math.abs(value-b[i])<1e-8));assert.equal(a[0],-120);assert.equal(a[1],-60);
});
test('active dragging is one-to-one in the legal region at any zoom',()=>{
 const h=make();h.wall.zoom=.5;h.controller.down(event(0,0,0));h.controller.move(event(100,50,100));frame(101);assert.equal(h.wall.cameraX,-200);assert.equal(h.wall.cameraY,-100);frame(800);assert.equal(h.wall.cameraX,-200);
});
test('a second pointer and non-left mouse buttons cannot take over',()=>{
 const h=make();h.controller.down(event(0,0,0));h.controller.move(event(20,0,20));h.controller.down(event(500,500,25,{pointerId:2,isPrimary:false}));h.controller.move(event(600,500,30,{pointerId:2,isPrimary:false}));assert.equal(h.wall.drag.pointerId,1);assert.equal(h.wall.pendingCameraX,-20);
 h.controller.up(event(600,500,31,{pointerId:2,isPrimary:false}));assert(h.wall.drag);h.controller.cancel('blur');h.controller.down(event(0,0,50,{button:2}));assert.equal(h.wall.drag,null);
});
test('any new primary down stops wheel, focus, release and spring motion including on controls',()=>{
 for(const kind of ['wheel','focus','fling','spring']){const h=make();if(kind==='fling')h.wall.releaseCamera(500,0);else h.wall.moveCameraTo({x:200,y:200},kind);assert(h.wall.motion);h.controller.down(event(0,0,10,{target:{closest(){return {}}}}));assert.equal(h.wall.motion,null);assert.equal(h.wall.target,null);assert.equal(h.wall.running,false);assert.equal(h.wall.drag,undefined);}
});
test('rubber resistance is small outside bounds and release returns to the legal wall',()=>{
 const h=make();h.wall.home.cards.bounds={x:0,y:0,width:2000,height:1500};const p=h.wall.constrainCamera(-100,0,true);assert(p.x<-15&&p.x>-25);h.wall.cameraX=0;h.controller.down(event(0,0,0));h.controller.move(event(100000,0,50));frame(60);assert(h.wall.cameraX>-73);h.controller.up(event(100000,0,200));
 for(let t=216;t<3000;t+=16)frame(t);const b=h.wall.getCameraBounds();assert(h.wall.cameraX>=b.minCameraX&&h.wall.cameraX<=b.maxCameraX);assert(h.wall.cameraY>=b.minCameraY&&h.wall.cameraY<=b.maxCameraY);
});
test('reduced motion clamps without fling or rebound',()=>{
 const h=make();F.runtime.reduced=true;h.wall.home.cards.bounds={x:0,y:0,width:1440,height:900};h.controller.down(event(0,0,0));h.controller.move(event(1000,1000,10));frame(11);assert.equal(h.wall.cameraX,0);assert.equal(h.wall.cameraY,0);h.controller.up(event(1000,1000,12));assert.equal(h.wall.motion,null);
});
test('cancel, lost capture and blur clear the complete panning state',()=>{
 for(const reason of ['pointercancel','lostpointercapture','blur']){const h=make();h.controller.down(event(0,0,0));h.controller.move(event(10,0,10));h.controller.cancel(reason,reason==='blur'?undefined:event(10,0,11));assert.equal(h.wall.drag,null);assert(!h.root.classList.contains('panning'));assert(!h.root.hasPointerCapture(1));assert(!h.wall.motion);}
});
test('many pointer moves cause at most one camera paint per animation frame',()=>{
 const h=make();h.controller.down(event(0,0,0));for(let i=1;i<=40;i++)h.controller.move(event(i,0,i));assert.equal(h.paints,0);assert.equal(frames.size,1);frame(42);assert.equal(h.paints,1);assert.equal(h.wall.cameraX,-40);assert.equal(h.suspends,1);
});
console.log(count+' interaction unit checks passed.');
