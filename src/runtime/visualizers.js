/* VISUALIZERS — declarative settings and five explicit render layers per mode. */
(() => {
  const F=Folia,{rgb,clamp,hash,random}=F,TAU=Math.PI*2;
  const setting=(label,value,min,max,step=.05,group='Environment')=>({label,value,min,max,step,group});
  function register(id,name,english,personality,settings,render){const saved=F.store.get('mode.'+id,{}),values={};for(const[k,v]of Object.entries(settings))values[k]=clamp(Number(saved[k]??v.value),v.min,v.max);const mode={id,name,english,personality,settings,values,preset:F.store.get('preset.'+id,'Default'),lyrics:'dom',shaderFamily:'void',performanceCost:'balanced',chrome:{trackInfo:true},layers:{background(){},midground:render,scene(c,s){if(F.visualizers.get(s.mode)?.lyrics==='canvas')F.CanvasLyrics.paint(c,s);},foreground(){},post(){}},enter(){this.entered=performance.now();},exit(){this.exited=performance.now();},render(c,s){for(const hook of Object.values(this.layers)){c.save();hook(c,s);c.restore();}}};F.visualizers.set(id,mode);}
  const lyric={lyricScale:setting('Scale',1,.6,1.6,.05,'Lyrics')};
  const art=(c,s,x,y,w,h,o={})=>F.artwork.draw(c,x*s.width,y*s.height,w*s.width,h*s.height,o);
  function line(c,x1,y1,x2,y2,color,width=1){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=color;c.stroke();}
  const label=(c,text,x,y,color,size=11)=>{c.fillStyle=color;c.font=`500 ${size}px Inter, sans-serif`;c.fillText(text,x,y);};
  register('still','靜止','STILL LIFE','light',{
    breathing:setting('Breathing',1,0,2),artworkScale:setting('Artwork scale',1,.6,1.4),...lyric
  },(c,s)=>{const scale=1+Math.sin(s.motionTime*.12)*.0075*s.settings.breathing;art(c,s,s.mobile?.14:.12,.23,s.mobile?.72:.32,s.mobile?.33:.49,{scale:scale*s.settings.artworkScale,opacity:s.mobile?.4:.8});});
  register('flow','流光','FLOW FIELD','airy',{
    density:setting('Density',1,.25,1.5,.05,'Particles'),size:setting('Sparkle size',1,.5,2,.05,'Particles'),flowStrength:setting('Flow strength',1,.2,2),glow:setting('Light response',1,0,2),...lyric
  },(c,s)=>{const {width:w,height:h,theme:t,audio:a}=s;const g=c.createRadialGradient(w*(.25+Math.sin(s.motionTime*.06)*.15),h*.65,0,w*.5,h*.5,w*.65);g.addColorStop(0,rgb(t.glow,(.04+a.rms*.14)*s.settings.glow));g.addColorStop(1,rgb(t.canvas,0));c.fillStyle=g;c.fillRect(0,0,w,h);if(s.scene.energy>.65)art(c,s,.66,.06,.35,.65,{opacity:(s.scene.energy-.65)*.12,scale:1.4});});
  register('mind','心象','MEMORY FRAGMENTS','editorial',{
    fragments:setting('Fragments',3,2,4,1),separation:setting('Separation',1,.4,1.8),grain:setting('Paper texture',1,0,2),...lyric
  },(c,s)=>{const {width:w,height:h,theme:t}=s,seed=F.runtime.track?.title||'',r=random(hash(seed));c.fillStyle=rgb(t.secondary,.035);c.fillRect(0,0,w,h);for(let i=0;i<s.settings.fragments;i++){c.save();const x=.06+i*.25,y=.1+r()*.24;c.translate(w*x,h*y);c.rotate((r()-.5)*.12*s.settings.separation);F.artwork.draw(c,0,0,w*(s.mobile?.43:.22),h*(.35+r()*.18),{crop:[r()*.35,r()*.3,.6,.65],opacity:i===1?.67:.32});c.restore();}line(c,w*.09,h*.78,w*.33,h*.78,rgb(t.muted,.25));label(c,'NOTES FROM A MEMORY',w*.09,h*.82,rgb(t.muted,.65));});
  register('cloud','雲階','VERTICAL SPACE','spatial',{
    depth:setting('Depth',1.5,.5,3,.1,'Camera'),cameraSpeed:setting('Ascent',1,.2,2,.05,'Camera'),fog:setting('Fog',1,0,2),...lyric
  },(c,s)=>{const w=s.width,h=s.height;for(let i=0;i<5;i++){const y=((i*.24+s.motionTime*.008*s.settings.cameraSpeed)%1)*h,g=c.createLinearGradient(0,y,0,y+h*.17);g.addColorStop(0,rgb(s.theme.primary,0));g.addColorStop(.5,rgb(s.theme.primary,(.035+s.audio.bass*.05)*s.settings.fog));g.addColorStop(1,rgb(s.theme.primary,0));c.fillStyle=g;c.fillRect(0,y,w,h*.17);}});
  register('name','浮名','TYPE WORLD','cinematic',{
    cameraSpeed:setting('Camera travel',1,.15,2,.05,'Camera'),depth:setting('Depth',1,.3,2.5,.1,'Camera'),...lyric
  },(c,s)=>{const t=s.theme,w=s.width,h=s.height;line(c,w*.08,h*.15,w*.92,h*.15,rgb(t.muted,.22));label(c,'TYPE / SPACE / SOUND',w*.08,h*.12,rgb(t.muted,.6));label(c,String(Math.max(0,s.lyrics.index)+1).padStart(3,'0'),w*.88,h*.86,rgb(t.accent,.7),s.mobile?18:32);});
  register('monet','莫奈','PHOTOGRAPHIC STUDY','photographic',{
    pan:setting('Slow pan',1,0,2),separation:setting('Depth separation',1,0,2),softLight:setting('Soft light',1,0,2),...lyric
  },(c,s)=>{const {width:w,height:h,theme:t}=s,chorus=s.scene.energy>.65;art(c,s,0,0,1,1,{opacity:.16,scale:1.4,blur:12});art(c,s,chorus?.05:.40,.05,s.mobile?.9:.55,.91,{opacity:.7,scale:1.03+Math.sin(s.motionTime*.05)*.02*s.settings.pan,crop:[clamp(F.artwork.focusX-.34,0,.32),0,.68,1]});c.globalCompositeOperation='screen';const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,rgb(t.secondary,.14*s.settings.softLight));g.addColorStop(1,rgb(t.canvas,0));c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';});
  register('chorus','群唱','DIALOGUE CARDS','conversational',{
    spacing:setting('Dialogue spacing',1,.5,1.6),...lyric
  },(c,s)=>{const w=s.width,h=s.height;art(c,s,.03,.14,.25,.63,{opacity:.24,crop:[0,0,.6,1]});art(c,s,.73,.25,.24,.61,{opacity:.20,crop:[.4,0,.6,1]});line(c,w*.5,h*.13,w*.5,h*.83,rgb(s.theme.muted,.1));});
  register('orbit','回環','ELLIPTICAL TRACK','condensed',{
    depth:setting('Track depth',1,.3,2),rotationSpeed:setting('Track movement',1,.2,2),...lyric
  },(c,s)=>{const w=s.width,h=s.height,rx=Math.min(w*.42,h*.7),ry=h*.24;c.save();c.translate(w*.5,h*.47);c.rotate(-.14);c.strokeStyle=rgb(s.theme.primary,.20);c.lineWidth=1;c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.stroke();const items=s.lyrics.context.filter(v=>v.line);for(const item of items){if(item.offset===0)continue;const a=clamp(item.offset/5,-1,1)*Math.PI*.78+(s.lyrics.progress-.5)*.1;const scale=.4+.45*(Math.cos(a)+1)/2;c.save();c.translate(Math.sin(a)*rx,Math.cos(a)*ry-ry*.8);c.scale(scale,scale);c.fillStyle=rgb(s.theme.lyricInactive,.12+scale*.25);c.font=`500 ${s.mobile?18:24}px Inter, Noto Sans TC, sans-serif`;c.textAlign='center';c.fillText(item.line.text,0,0);c.restore();}c.restore();});
  register('mirror','鏡台','MIRROR STAGE','futuristic',{
    cameraSpeed:setting('Speed',1,.1,2,.05,'Camera'),depth:setting('Depth',1.5,.3,3,.1,'Camera'),drift:setting('Drift',1,0,2,.05,'Camera'),density:setting('Density',1,.25,1.5,.05,'Particles'),size:setting('Size',1,.4,2,.05,'Particles'),response:setting('Response',1,0,2,.05,'Particles'),lyricDepth:setting('Depth',1,0,2,.05,'Lyrics'),...lyric
  },(c,s)=>{const w=s.width,h=s.height;line(c,w*.06,h*.12,w*.12,h*.12,rgb(s.theme.muted,.2));label(c,'M / '+String(s.lyrics.index+1).padStart(3,'0'),w*.06,h*.10,rgb(s.theme.muted,.5));});
  register('clock','時計','CHRONOGRAPH','technical',{
    dialSize:setting('Dial size',1,.65,1.3,.05,'Dial'),ringCount:setting('Rings',4,2,6,1,'Dial'),rotationSpeed:setting('Dial offset',0,-.1,.1,.01,'Dial'),artworkDial:setting('Artwork dial',1,0,1,1,'Dial'),...lyric
  },(c,s)=>{const {width:w,height:h,theme:t}=s,cx=w*.5,cy=h*(s.mobile?.43:.46),r=Math.min(w*.37,h*.39)*s.settings.dialSize,progress=s.duration?s.time/s.duration:0,angle=progress*TAU;
    c.save();c.translate(cx,cy);for(let k=0;k<s.settings.ringCount;k++){c.beginPath();c.arc(0,0,r*(.5+k*.15),0,TAU);c.strokeStyle=rgb(t.primary,.15+k*.025);c.lineWidth=.7;c.stroke();}
    c.save();c.rotate(-angle+s.settings.rotationSpeed);for(let i=0;i<120;i++){const a=i/120*TAU-Math.PI/2,inner=r*(i%10===0?.92:.97);line(c,Math.cos(a)*inner,Math.sin(a)*inner,Math.cos(a)*r,Math.sin(a)*r,rgb(t.accent,i%10===0?.65:.23),i%10===0?1.5:.7);}
    c.font=`500 ${s.mobile?9:11}px Inter, Noto Sans TC, sans-serif`;c.textAlign='left';for(const l of F.timeline.lines){if(l.static||!s.duration)continue;const a=l.start/s.duration*TAU-Math.PI/2;c.save();c.rotate(a);c.translate(r*.78,0);c.rotate(Math.PI/2);c.fillStyle=rgb(t.lyricInactive,.45);c.fillText(l.text.slice(0,s.mobile?8:14),0,0);c.restore();}c.restore();
    c.beginPath();c.arc(0,0,r*.41,0,TAU);c.save();c.clip();if(s.settings.artworkDial)F.artwork.draw(c,-r*.41,-r*.41,r*.82,r*.82,{opacity:.85,rotation:angle*.1});else{c.fillStyle=rgb(t.surface);c.fillRect(-r,-r,r*2,r*2);}c.restore();c.strokeStyle=rgb(t.highlight,.65);c.lineWidth=2;c.beginPath();c.arc(0,0,r*1.06,-Math.PI/2,-Math.PI/2+angle);c.stroke();line(c,0,-r*1.13,0,-r*.9,rgb(t.highlight),2);c.beginPath();c.arc(0,-r*1.06,3,0,TAU);c.fillStyle=rgb(t.highlight);c.fill();c.restore();label(c,F.fmt(s.time)+' / '+F.fmt(s.duration),cx-r,cy+r*1.2,rgb(t.muted,.7));label(c,'DRAG DIAL TO SEEK',cx+r*.3,cy+r*1.2,rgb(t.muted,.4),9);
  });
  class OccupancyGrid {
    constructor(width=12,height=8){this.width=width;this.height=height;this.cells=new Uint8Array(width*height);}
    free(x,y,w,h){if(x<0||y<0||x+w>this.width||y+h>this.height)return false;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(this.cells[j*this.width+i])return false;return true;}
    reserve(rect){for(let y=rect.y;y<rect.y+rect.h;y++)for(let x=rect.x;x<rect.x+rect.w;x++)if(x>=0&&y>=0&&x<this.width&&y<this.height)this.cells[y*this.width+x]=1;return rect;}
    place(w,h,random){const start=Math.floor(random()*this.width*this.height);for(let i=0;i<this.width*this.height;i++){const cell=(start+i)%(this.width*this.height),x=cell%this.width,y=Math.floor(cell/this.width);if(this.free(x,y,w,h))return this.reserve({x,y,w,h});}return {x:0,y:0,w:0,h:0};}
  }
  F.OccupancyGrid=OccupancyGrid;
  class CompositionGenerator {
    constructor(seed){this.seed=hash(seed);this.layout=null;}
    generate(section){const r=random(this.seed+hash(section)),grid=new OccupancyGrid(),typography=grid.reserve({x:1,y:3,w:10,h:3}),art=grid.place(5,3,r),circle=grid.place(2,2,r),blocks=Array.from({length:3},()=>grid.place(2,1,r)),frame=grid.place(2,2,r),strip=grid.place(1,3,r),style=Math.floor(r()*5),active=n=>style===n?1:.12;return {variant:style,typography,art,circle:{x:circle.x+circle.w/2,y:circle.y+circle.h/2,r:circle.w*.42},blocks,frame:{...frame,alpha:active(0)},strip:{...strip,alpha:active(1)},vertical:{x:11.45,y:2.8,alpha:active(2)},number:{x:11.4,y:7.6,alpha:active(3)},diagonal:{x1:8,y1:.5,x2:11.5,y2:2.5,alpha:active(4)},repeat:Array.from({length:3},(_,i)=>({x:art.x+i*1.2,y:art.y,w:1,h:2,alpha:style===1?.22:0})),occupancy:Array.from(grid.cells)};}
    static blend(from,to,progress){
      if(typeof from==='number')return F.lerp(from,to,progress);
      if(Array.isArray(from))return from.map((v,i)=>CompositionGenerator.blend(v,to[i],progress));
      return Object.fromEntries(Object.keys(from).map(k=>[k,CompositionGenerator.blend(from[k],to[k],progress)]));
    }
    pose(now){if(!this.layout)return null;const t=clamp((now-this.layout.started)/this.layout.duration);return CompositionGenerator.blend(this.layout.from,this.layout.to,t*t*(3-2*t));}
    sample(section,variant,now,reduced=false){
      const key=section+':'+variant;
      if(this.layout?.key!==key){
        const next={...this.generate(key),chorusMix:section==='chorus'?1:0},current=this.pose(now)||next;
        this.layout={key,from:current,to:next,started:now,duration:reduced?260:1100};
      }
      return this.pose(now);
    }
  }
  F.CompositionGenerator=CompositionGenerator;
  register('color','凝彩','CHROMATIC COMPOSITION','graphic',{
    composition:setting('Composition',0,0,4,1),halftone:setting('Halftone',1,0,2),artworkScale:setting('Artwork scale',1,.6,1.6),...lyric
  },(c,s)=>{const {width:w,height:h,theme:t}=s,composition=F.runtime.composition.sample(s.scene.type,Math.floor(s.settings.composition),s.now,s.reduced),cellW=w/12,cellH=h/8,chorus=composition.chorusMix;c.fillStyle=rgb(t.secondary.map((v,i)=>F.lerp(v,t.accent[i],chorus)));c.fillRect(0,0,w,h);const a=composition.art;F.artwork.draw(c,a.x*cellW,a.y*cellH,a.w*cellW,a.h*cellH,{scale:s.settings.artworkScale,crop:[.1*chorus,.1*chorus,1-.3*chorus,1-.3*chorus]});c.fillStyle=rgb(t.primary,.85);for(const b of composition.blocks)c.fillRect(b.x*cellW,b.y*cellH,b.w*cellW,b.h*cellH);const p=composition.circle;c.fillStyle=rgb(t.canvas);c.beginPath();c.arc(p.x*cellW,p.y*cellH,p.r*cellW,0,TAU);c.fill();if(s.settings.halftone){c.fillStyle=rgb(t.canvas,.32);const step=s.mobile?12:10;for(let x=0;x<w*.32;x+=step)for(let y=h*.5;y<h;y+=step){c.beginPath();c.arc(x,y,1.2*s.settings.halftone,0,TAU);c.fill();}}label(c,'FOLIA / '+String(s.lyrics.index+1).padStart(3,'0'),w*.05,h*.08,rgb(t.canvas));});
  register('confide','傾訴','WORD CHOREOGRAPHY','expressive',{
    expression:setting('Expression',1,0,2),intimacy:setting('Intimacy',1,.4,1.8),...lyric
  },(c,s)=>{const w=s.width,h=s.height;art(c,s,.63,.12,.29,.68,{opacity:.22,crop:[.2,.1,.6,.8]});line(c,w*.09,h*.76,w*.35,h*.76,rgb(s.theme.primary,.22));label(c,'WORDS LEFT UNSAID',w*.09,h*.8,rgb(s.theme.muted,.5));});
  class SwissMotion {
    constructor(){this.lastNow=null;this.lastCut=null;this.started=0;this.armed=true;this.from=0;this.target=0;this.cut=0;this.bass=0;this.treble=0;this.cutCount=0;}
    sample(audio,now,{cuts=true,reduced=false}={}){
      // The Stage and gallery can render the same mode in one frame. Advance once.
      if(now===this.lastNow)return {cut:this.cut,bass:this.bass,treble:this.treble};
      const dt=this.lastNow===null?1/60:clamp((now-this.lastNow)/1000,0,.1);this.lastNow=now;
      if(this.lastCut===null)this.lastCut=now;
      const smooth=(value,target,attack,release)=>F.lerp(value,clamp(target),1-Math.exp(-dt/(target>value?attack:release)));
      this.bass=smooth(this.bass,audio.bass,.35,.65);this.treble=smooth(this.treble,audio.treble,.3,.7);
      const progress=clamp((now-this.started)/650);this.cut=F.lerp(this.from,this.target,progress*progress*(3-2*progress));
      if(audio.beat<.2)this.armed=true;
      if(audio.beat>.65&&this.armed){this.armed=false;
        // A beat starts one held composition; its falling envelope never undoes it.
        if(cuts&&!reduced&&now-this.lastCut>=2400){this.from=this.cut;this.target=this.target?0:1;this.started=now;this.lastCut=now;this.cutCount++;}
      }
      if((!cuts||reduced)&&this.target!==0){this.from=this.cut;this.target=0;this.started=now;}
      return {cut:this.cut,bass:this.bass,treble:this.treble};
    }
  }
  F.SwissMotion=SwissMotion;
  register('resonance','商籟','SWISS MOTION POSTER','modernist',{
    displacement:setting('Bass displacement',1,0,2),cuts:setting('Graphic cuts',1,0,1,1),lineDensity:setting('Fine lines',1,.2,2),...lyric
  },(c,s)=>{const {width:w,height:h,theme:t}=s,motion=F.runtime.swissMotion.sample(s.audio,s.now,{cuts:!!s.settings.cuts,reduced:s.reduced}),response=s.reduced?.18:s.mobile?.55:1;c.fillStyle=rgb(t.foreground);c.fillRect(0,0,w,h);c.fillStyle=rgb(t.primary);c.fillRect(w*(.07+motion.cut*.11*response),h*.14,w*.42,h*.68);c.fillStyle=rgb(t.canvas);c.beginPath();c.arc(w*(.67-motion.cut*.035*response+motion.bass*.018*s.settings.displacement*response),h*.4,Math.min(w*.22,h*.28),0,TAU);c.fill();art(c,s,.08,.58,.21,.28,{opacity:1});const fineMotion=motion.treble*4*response;for(let i=0;i<Math.floor(10*s.settings.lineDensity);i++)line(c,w*.54,h*(.65+i*.012)+fineMotion,w*.91,h*(.65+i*.012)+fineMotion,rgb(t.canvas,.65));label(c,'FOLIA / MUSIQUE CONCRÈTE',w*.07,h*.08,rgb(t.canvas));label(c,'TYPE · IMAGE · FREQUENCY',w*.57,h*.91,rgb(t.canvas));});
  // Graphic compositions have both light paper and dark shapes behind a line.
  // Give their glyphs a local paper surface instead of choosing one global ink.
  for(const id of ['resonance','color'])F.visualizers.get(id).lyricSurface='paper';
})();
