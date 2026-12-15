/* THEME / ARTWORK — sampled palette, saliency focus, composable image objects. */
(() => {
  const F=Folia,{clamp,lerp,hash,random}=F;
  const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
  const luminance=rgb=>rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const saturation=c=>(Math.max(...c)-Math.min(...c))/Math.max(1,Math.max(...c));
  const hue=c=>{const [r,g,b]=c.map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;if(d<.001)return 0;return ((max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4)*60+360)%360;};
  const hueDistance=(a,b)=>{const d=Math.abs(hue(a)-hue(b));return Math.min(d,360-d);};
  class PaletteAnalyzer {
    static analyze(data){
      const samples=[];for(let i=0;i<data.length;i+=8){const c=[data[i],data[i+1],data[i+2]],l=luminance(c);if(l>.015&&l<.95)samples.push({c,w:.25+saturation(c)*.75});}
      if(!samples.length)return {primary:[85,118,142],secondary:[148,155,159],accent:[213,173,129]};
      const centers=[samples[0].c.slice()];while(centers.length<5){let best=samples[0],score=-1;for(const p of samples){const d=Math.min(...centers.map(c=>p.c.reduce((v,n,i)=>v+(n-c[i])**2,0)))*p.w;if(d>score){score=d;best=p;}}centers.push(best.c.slice());}
      let groups;for(let pass=0;pass<7;pass++){groups=centers.map(()=>({sum:[0,0,0],weight:0,count:0}));for(const p of samples){let index=0,distance=Infinity;for(let k=0;k<centers.length;k++){const d=p.c.reduce((v,n,i)=>v+(n-centers[k][i])**2,0);if(d<distance){distance=d;index=k;}}const g=groups[index];g.weight+=p.w;g.count++;for(let j=0;j<3;j++)g.sum[j]+=p.c[j]*p.w;}groups.forEach((g,i)=>{if(g.weight)centers[i]=g.sum.map(n=>n/g.weight);});}
      const ranked=centers.map((c,i)=>({c,count:groups[i].count,score:Math.sqrt(groups[i].count)*(saturation(c)+.18)*(1-Math.abs(luminance(c)-.28))})).filter(g=>g.count).sort((a,b)=>b.score-a.score);
      const primary=ranked[0].c,secondary=ranked.slice(1).sort((a,b)=>(hueDistance(primary,b.c)+20)*b.score-(hueDistance(primary,a.c)+20)*a.score)[0]?.c||mix(primary,[178,177,162],.5);
      const colorful=ranked.filter(g=>saturation(g.c)>.18&&hueDistance(primary,g.c)>35).sort((a,b)=>hueDistance(primary,b.c)*b.score-hueDistance(primary,a.c)*a.score);
      const cool=primary[2]>primary[0],accent=colorful[0]?.c||(cool?[221,177,134]:[139,186,211]);return {primary,secondary,accent:mix(accent,[244,245,240],.12)};
    }
  }
  class FocusAnalyzer {
    static analyze(data,size=48){let best=null;for(let by=0;by<4;by++)for(let bx=0;bx<4;bx++){const histogram=new Float32Array(16);let edges=0,sum=0,square=0,skin=0,n=0;const cell=size/4;for(let y=Math.max(1,by*cell);y<(by+1)*cell;y++)for(let x=Math.max(1,bx*cell);x<(bx+1)*cell;x++){const i=(y*size+x)*4,r=data[i],g=data[i+1],b=data[i+2],l=(r+g+b)/3;histogram[Math.min(15,l>>4)]++;sum+=l;square+=l*l;edges+=Math.abs(l-(data[i-4]+data[i-3]+data[i-2])/3);skin+=r>80&&r>g*1.08&&g>b*1.05&&r-b>20?1:0;n++;}if(!n)continue;let entropy=0;for(const count of histogram){const p=count/n;if(p)entropy-=p*Math.log2(p);}const variance=Math.sqrt(Math.max(0,square/n-(sum/n)**2));const cx=(bx+.5)/4,cy=(by+.5)/4,prior=1-((cx-.5)**2+(cy-.42)**2)*.55;const score=(entropy*12+variance*.5+edges/n*.75+skin/n*14)*prior;if(!best||score>best.score)best={score,x:cx,y:cy};}return {x:best&&best.score>3?clamp(best.x,.14,.86):.5,y:best&&best.score>3?clamp(best.y,.16,.8):.42};}
  }
  class ThemeEngine {
    constructor(){this.current=this.make([93,128,148],[169,168,152]);this.from=this.current;this.target=this.current;this.started=0;this.locks=F.store.get('themeLocks',{});}
    make(a,b,accent){const white=[244,245,240],black=[9,12,16];return {canvas:mix(a,black,.9),surface:mix(a,black,.78),foreground:white,muted:mix(a,white,.48),primary:a,secondary:b,accent:accent||mix(a[2]>a[0]?[221,177,134]:[139,186,211],white,.12),highlight:white,lyricActive:white,lyricInactive:mix(a,white,.28),glow:mix(a,b,.2)};}
    fallback(seed){const r=random(hash(seed));return this.make([60+r()*110,80+r()*90,95+r()*100],[100+r()*85,100+r()*75,90+r()*95]);}
    morph(tokens){this.from=structuredClone(this.current);this.target=structuredClone(tokens);for(const[k,v]of Object.entries(this.locks))if(v)this.target[k]=v.slice();this.started=performance.now();}
    lock(key,locked){if(locked)this.locks[key]=this.target[key].slice();else delete this.locks[key];F.store.set('themeLocks',this.locks);}
    setToken(key,color){const next=structuredClone(this.target);next[key]=color;if(this.locks[key]){this.locks[key]=color;F.store.set('themeLocks',this.locks);}this.morph(next);}
    tick(now){const t=clamp((now-this.started)/1200),e=t*t*(3-2*t);for(const k in this.target)this.current[k]=mix(this.from[k],this.target[k],e);if(t<1||!this.painted){this.painted=true;const st=document.documentElement.style;for(const[k,v]of Object.entries(this.current))st.setProperty('--theme-'+k,v.map(Math.round).join(' '));st.setProperty('--p1',this.current.primary.map(Math.round).join(','));st.setProperty('--p2',this.current.secondary.map(Math.round).join(','));}return this.current;}
  }
  class ArtworkObject {
    constructor(source,options={}){Object.assign(this,{source,crop:[0,0,1,1],position:[.5,.5],scale:1,rotation:0,mask:'none',blur:0,opacity:1,blend:'source-over',depth:0},options);}
    draw(ctx,x,y,w,h){if(!this.source)return;ctx.save();ctx.globalAlpha*=this.opacity;ctx.globalCompositeOperation=this.blend;ctx.translate(x+w*this.position[0],y+h*this.position[1]);ctx.rotate(this.rotation);if(this.mask==='circle'){ctx.beginPath();ctx.arc(0,0,Math.min(w,h)/2,0,Math.PI*2);ctx.clip();}ctx.filter=this.blur?`blur(${this.blur}px)`:'none';const im=this.source,sw=im.width*this.crop[2],sh=im.height*this.crop[3],ratio=Math.max(w/sw,h/sh)*this.scale;ctx.drawImage(im,im.width*this.crop[0],im.height*this.crop[1],sw,sh,-sw*ratio/2,-sh*ratio/2,sw*ratio,sh*ratio);ctx.restore();}
  }
  class ArtworkEngine {
    constructor(theme){this.theme=theme;this.image=null;this.previous=null;this.points=[];this.focusX=.5;this.focusY=.42;this.request=0;this.url='';this.transition=1;this.changedAt=0;this.objects=[];this.cache=new Map();}
    procedural(track){const c=document.createElement('canvas');c.width=c.height=768;const g=c.getContext('2d'),seed=hash((track.title||'')+F.musicName(track.artist)),r=random(seed),t=this.theme.fallback(String(seed)),family=seed%5,col=(key)=>`rgb(${t[key].join(',')})`;c.dataset.family=['typography','grid','gradient','minimal','geometric'][family];g.fillStyle=col('canvas');g.fillRect(0,0,768,768);
      if(family===0){g.save();g.translate(60,370);g.rotate(-Math.PI/2);g.fillStyle=col('primary');g.font='900 270px system-ui';g.fillText(String(seed%100).padStart(2,'0'),-230,270);g.restore();}
      if(family===1){for(let y=0;y<6;y++)for(let x=0;x<6;x++){if(r()>.55){g.fillStyle=col(r()>.5?'primary':'secondary');g.fillRect(24+x*124,24+y*124,116,116);}}}
      if(family===2){const gradient=g.createLinearGradient(0,0,768,768);gradient.addColorStop(0,col('primary'));gradient.addColorStop(.5,col('canvas'));gradient.addColorStop(1,col('accent'));g.fillStyle=gradient;g.fillRect(0,0,768,768);}
      if(family===3){g.fillStyle=col('secondary');g.fillRect(74,80,6,420);g.strokeStyle=col('primary');g.lineWidth=2;g.strokeRect(180,90,460,410);}
      if(family===4){g.fillStyle=col('primary');g.fillRect(72,72,420,420);g.fillStyle=col('accent');g.beginPath();g.moveTo(330,60);g.lineTo(710,490);g.lineTo(180,490);g.fill();}
      g.fillStyle=col('foreground');g.font='600 54px system-ui, Microsoft JhengHei, sans-serif';const text=Array.from(track.title||'FOLIA');for(let i=0;i<Math.min(text.length,27);i+=9)g.fillText(text.slice(i,i+9).join(''),54,565+i/9*59,660);g.font='20px system-ui, Microsoft JhengHei, sans-serif';g.fillText(F.musicName(track.artist)||'A WORLD IN SOUND',56,733,650);return c;}
    async load(url,track={}){const id=++this.request;this.url=url||'';const seed=(track.title||'FOLIA')+F.musicName(track.artist);this.theme.morph(this.theme.fallback(seed));let image=this.procedural(track);this.commit(image,seed);if(!url)return;
      try{image=await new Promise((resolve,reject)=>{const im=new Image();if(!url.startsWith('blob:')&&!url.startsWith('data:'))im.crossOrigin='anonymous';im.onload=()=>resolve(im);im.onerror=reject;im.src=url;});if(id!==this.request)return;this.commit(image,seed);}catch{if(id===this.request)F.emit('artwork-fallback',{url});}
    }
    commit(image,seed){this.previous=this.image;this.image=image;this.changedAt=performance.now();const c=document.createElement('canvas');c.width=c.height=48;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,48,48);let data;try{data=ctx.getImageData(0,0,48,48).data;}catch{return;}
      this.points=[];for(let y=1;y<47;y++)for(let x=1;x<47;x++){const i=(y*48+x)*4,rgb=[data[i],data[i+1],data[i+2]],light=luminance(rgb),edge=Math.abs(data[i]-data[i-4])/255+Math.abs(data[i]-data[i-192])/255;this.points.push({x:x/48-.5,y:.5-y/48,z:(light-.4)*.45+edge*.14,luminance:light,edge,color:rgb});}
      const focus=FocusAnalyzer.analyze(data);this.focusX=focus.x;this.focusY=focus.y;this.revision=(this.revision||0)+1;
      const palette=PaletteAnalyzer.analyze(data);this.palette=palette;this.theme.morph(this.theme.make(palette.primary,palette.secondary,palette.accent));
      const fx=this.focusX,fy=this.focusY;this.objects=[new ArtworkObject(image),new ArtworkObject(image,{crop:[clamp(fx-.22,0,.56),clamp(fy-.26,0,.48),.44,.52]}),new ArtworkObject(image,{blur:36,opacity:.22,scale:1.3}),new ArtworkObject(image,{crop:[.15,.15,.55,.55],scale:1.12})];F.emit('artwork',this);
    }
    draw(ctx,x,y,w,h,options={}){if(!this.image)return;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();const obj=new ArtworkObject(this.image,options);const p=clamp((performance.now()-this.changedAt)/700);if(this.previous&&p<1)new ArtworkObject(this.previous,options).draw(ctx,x,y,w,h);obj.opacity=(options.opacity??1)*p;obj.draw(ctx,x,y,w,h);ctx.restore();}
  }
  F.ThemeEngine=ThemeEngine;F.ArtworkEngine=ArtworkEngine;F.ArtworkObject=ArtworkObject;F.luminance=luminance;F.PaletteAnalyzer=PaletteAnalyzer;F.FocusAnalyzer=FocusAnalyzer;
})();
