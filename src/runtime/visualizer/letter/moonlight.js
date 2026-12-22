/* The moon, its light, its broken image on the lake, and the rabbit that hops before it. */
(() => {
  const F=Folia,tau=Math.PI*2;
  const oval=(c,x,y,rx,ry,a=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fill();};
  const ear=(c,x,y,angle,len,wide)=>{
    c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(-wide*.45,0);
    c.bezierCurveTo(-wide*1.25,-len*.45,-wide*.7,-len*.95,0,-len);c.bezierCurveTo(wide*.8,-len*.9,wide*1.1,-len*.4,wide*.45,0);c.closePath();c.fill();c.restore();
  };
  // Unit box is 100 tall with the paws at y=0, facing left.
  function sitting(c,color,twitch){
    c.fillStyle=color;ear(c,-19,-66,.34+twitch,37,6.6);oval(c,37,-17,8.5,8);
    oval(c,13,-23,27,23);oval(c,-8,-34,18,26,.32);oval(c,17,-15,17,14.5);
    oval(c,8,-4,17,4.4);oval(c,-19,-5,8,4.6);oval(c,-16,-16,6,14,.1);
    oval(c,-24,-57,15.5,12.6,-.18);oval(c,-33,-52,7.5,6.4);ear(c,-24,-66,-.02-twitch*.6,41,7);
  }
  function leaping(c,color){
    c.fillStyle=color;ear(c,-31,-49,1.2,37,6);oval(c,37,-39,8,7.5);
    ear(c,28,-24,2.05,37,7);ear(c,-20,-24,-1.95,32,5.5);
    oval(c,2,-34,35,17,-.12);oval(c,22,-34,19,17);ear(c,24,-22,2.3,38,6.6);ear(c,-22,-27,-2.15,34,5.2);
    oval(c,-35,-43,14.5,11.6,-.15);oval(c,-44,-39,7,5.8);ear(c,-34,-50,.95,40,6.6);
  }
  let mist;
  function moonSprite(r){
    const size=Math.ceil(r*2.1),canvas=document.createElement('canvas');canvas.width=canvas.height=size*2;
    const c=canvas.getContext('2d'),rand=F.random(1515);c.scale(2,2);c.translate(size/2,size/2);
    const glow=c.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);glow.addColorStop(0,'#fffef6');glow.addColorStop(.6,'#fbeec8');glow.addColorStop(1,'#eec98d');
    c.fillStyle=glow;c.beginPath();c.arc(0,0,r,0,tau);c.fill();c.save();c.clip();c.scale(-1,1);
    for(let i=0;i<190;i++){c.fillStyle=`rgba(196,150,92,${.02+rand()*.035})`;const a=rand()*tau,d=Math.sqrt(rand())*r;c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,r*(.02+rand()**2*.19),0,tau);c.fill();}
    // Open seas and a warm limb.
    for(const [x,y,s] of [[-.34,-.4,.3],[-.52,-.02,.27],[-.14,-.12,.2],[.2,-.38,.24],[.42,-.12,.18],[.3,.12,.15],[-.36,.34,.2],[.62,.06,.1]])for(let i=0;i<16;i++){const a=rand()*tau,q=Math.sqrt(rand())*s;c.fillStyle='rgba(176,140,98,.05)';oval(c,(x+Math.cos(a)*q)*r,(y+Math.sin(a)*q)*r,r*s*(.3+rand()*.5),r*s*(.2+rand()*.4),rand()*3);}
    const limb=c.createRadialGradient(0,0,r*.72,0,0,r);limb.addColorStop(0,'rgba(216,160,90,0)');limb.addColorStop(1,'rgba(216,150,84,.38)');c.fillStyle=limb;c.fillRect(-r,-r,r*2,r*2);
    c.restore();return {canvas,size};
  }
  let beam,mote;
  function sprites(){
    if(beam)return;
    beam=document.createElement('canvas');beam.width=128;beam.height=256;
    const c=beam.getContext('2d');
    for(let y=0;y<256;y++){
      const q=y/255,half=14+50*q,a=Math.min(1,q*7)*(1-q)**1.25,g=c.createLinearGradient(64-half,0,64+half,0);
      for(const [at,k] of [[0,0],[.25,.28],[.5,1],[.75,.28],[1,0]])g.addColorStop(at,`rgba(226,236,255,${a*k})`);
      c.fillStyle=g;c.fillRect(0,y,128,1);
    }
    mote=document.createElement('canvas');mote.width=mote.height=32;
    const m=mote.getContext('2d'),g=m.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fffdf2');g.addColorStop(.18,'#fff4d4dd');g.addColorStop(.45,'#cfe0ff33');g.addColorStop(1,'#cfe0ff00');m.fillStyle=g;m.fillRect(0,0,32,32);
    mist=document.createElement('canvas');mist.width=256;mist.height=96;const v=mist.getContext('2d');v.scale(1,.375);const fog=v.createRadialGradient(128,128,0,128,128,126);fog.addColorStop(0,'rgba(196,214,244,.62)');fog.addColorStop(.5,'rgba(176,200,238,.24)');fog.addColorStop(1,'rgba(170,196,236,0)');v.fillStyle=fog;v.fillRect(0,0,256,256);
  }
  class Moonlight {
    constructor(back,front,water){this.back=back;this.front=front;this.water=water;this.image=document.createElement('canvas');sprites();}
    size(state){
      const d=state.preview?1:F.lyricDpr(state,1.5),w=Math.round(state.width*d),h=Math.round(state.height*d);
      if(this.back.width===w&&this.back.height===h&&this.d===d)return;
      for(const canvas of [this.back,this.front]){canvas.width=w;canvas.height=h;}
      this.d=d;this.moon=F.LetterScenes.moonOf(state.width,state.height);this.sprite=moonSprite(this.moon.r);this.stamp=null;
      // The water canvas covers the lake only.
      this.edge=Math.floor(F.LetterScenes.shore(state.width,state.height));this.water.width=w;this.water.height=Math.ceil((state.height-this.edge)*d);
      Object.assign(this.water.style,{top:this.edge+'px',height:state.height-this.edge+'px'});
      this.image.width=this.image.height=Math.ceil(this.moon.r*2.1);
    }
    rays(c,state,time,strength){
      const {x,y,r}=this.moon,L=Math.hypot(state.width,state.height)*.86;
      for(let i=0;i<9;i++){
        const angle=-.62+i*.25+Math.sin(time*.11+i*2.1)*.05,wide=r*(.75+(i*37%10)/10*1.3);
        c.save();c.translate(x,y);c.rotate(angle);
        c.globalAlpha=strength*(.55+.45*Math.sin(time*(.31+i*.043)+i*1.9));
        c.drawImage(beam,-wide,r*.35,wide*2,L*(.72+(i*53%10)/36));c.restore();
      }
      c.globalAlpha=1;
    }
    draw(state,rabbit){
      this.size(state);
      const time=state.reduced?2.6:state.time,stamp=[time.toFixed(3),rabbit.x.toFixed(1),rabbit.y.toFixed(1),rabbit.air.toFixed(2)].join();
      if(stamp===this.stamp)return;
      this.stamp=stamp;
      const {width:w,height:h}=state,{x,y,r}=this.moon,pulse=F.stagePulse(state),d=this.d;
      const b=this.back.getContext('2d'),f=this.front.getContext('2d');
      for(const c of [b,f]){c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);}
      const sky=b.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#060d25');sky.addColorStop(.4,'#112b57');sky.addColorStop(.7,'#33588a');sky.addColorStop(1,'#142a50');b.fillStyle=sky;b.fillRect(0,0,w,h);
      const stars=F.random(77);for(let i=0;i<150;i++){const u=stars()*w,v=stars()**1.5*h*.6;b.globalAlpha=(.25+.6*stars())*(.6+.4*Math.sin(time*(.5+stars())+i));b.fillStyle='#eaf2ff';b.fillRect(u,v,1.6,1.6);}b.globalAlpha=1;
      const halo=b.createRadialGradient(x,y,r*.8,x,y,r*3.4);
      halo.addColorStop(0,`rgba(255,240,200,${.42+pulse*.2})`);halo.addColorStop(.35,'rgba(220,226,255,.13)');halo.addColorStop(1,'rgba(200,220,255,0)');
      b.fillStyle=halo;b.fillRect(x-r*3.4,y-r*3.4,r*6.8,r*6.8);
      this.rays(b,state,time,.62+pulse*.3);
      b.drawImage(this.sprite.canvas,x-this.sprite.size/2,y-this.sprite.size/2,this.sprite.size,this.sprite.size);
      this.rays(f,state,time+7,.24+pulse*.16);
      // Silver dust and osmanthus petals sink through the light.
      const rand=F.random(8152),unit=Math.min(w,h),count=state.preview?26:84;
      for(let i=0;i<count;i++){
        const q=(rand()+time*(.022+rand()*.035))%1,angle=-.75+rand()*2.1,reach=Math.hypot(w,h)*.8*rand(),depth=rand(),turn=rand()*tau;
        const px=x-Math.sin(angle)*reach*.75-q*w*.07+Math.sin(time*.6+turn)*9,py=y-r*.7+Math.cos(angle)*reach*.3+q*h*.72;
        const glow=Math.sin(q*Math.PI)*(.35+.65*Math.sin(time*(1+depth*1.7)+turn)**2),s=unit*(.007+depth*depth*.021);
        const c=i%3?f:b;c.globalAlpha=glow;
        if(i%9===4){
          c.save();c.translate(px,py);c.rotate(turn+time*.7);c.scale(1,.4+.6*Math.abs(Math.sin(time+turn)));c.fillStyle=i%2?'#ffd98c':'#f3b6a2';
          c.beginPath();c.ellipse(0,0,s*.62,s*.34,0,0,tau);c.fill();c.restore();
        }else c.drawImage(mote,px-s,py-s,s*2,s*2);
      }
      f.globalAlpha=1;b.globalAlpha=1;
      this.shadow(f,rabbit,time,pulse);this.lake(state,rabbit,time,pulse);this.weather(f,state,time);
    }
    // The moon lies on the lake upside down, sliced by every ripple that crosses it.
    lake(state,rabbit,time,pulse){
      const {width:w,height:h}=state,{x,y,r}=this.moon,s=this.edge,deep=h-s,u=Math.min(w,h),k=F.LetterScenes.squash(w,h),c=this.water.getContext('2d');
      c.setTransform(this.d,0,0,this.d,0,0);c.clearRect(0,0,w,deep);
      const image=this.image,size=image.width,g=image.getContext('2d'),left=x-size/2,top=y-size/2,span=Math.min(deep,(s-top)*k);
      g.clearRect(0,0,size,size);g.drawImage(this.sprite.canvas,0,0,size,size);g.save();g.translate(-left,-top);this.shadow(g,rabbit,time,pulse);g.restore();
      const wave=(q,t)=>{const p=Math.sqrt(q)*34;return Math.sin(p-t*1.7)+.6*Math.sin(p*2.3-t*2.6+1)+.35*Math.sin(p*4.1+t*1.9);};
      for(let row=0;row<span;){
        const q=row/span,step=span*(.012+q*.02),from=s-(row+step)/k-top,tall=step/k;
        if(from<size&&from+tall>0){
          const shift=span*(.008+q*.075)*wave(q,time),wide=size*(1+q*.12+.035*Math.sin(q*50-time*2.1));
          c.drawImage(image,0,from,size,tall,x-wide/2+shift,row,wide,step+.6);
        }
        row+=step;
      }
      const rand=F.random(640);
      // Swells open long dark gaps in the image: hairlines far off, wide lenses close by.
      c.globalCompositeOperation='destination-out';c.fillStyle='#000';c.beginPath();
      for(let i=0;i<230;i++){
        const q=(rand()**.8+time*.004*(.5+rand()))%1,beat=.5+.5*Math.sin(time*(.7+rand()*1.3)+i*2.7),long=r*(.06+q*.42)*(.45+rand())*(.55+.45*beat),thick=span*(.0035+q*.03)*(.35+.65*beat);
        const px=x+(rand()*2-1)*r*1.25+span*(.008+q*.075)*wave(q,time),py=q*span*1.04;c.moveTo(px+long,py);c.ellipse(px,py,long,thick,0,0,tau);
      }
      c.fill();
      c.globalCompositeOperation='destination-in';const fade=c.createLinearGradient(0,0,0,span);fade.addColorStop(0,'rgba(0,0,0,.86)');fade.addColorStop(.35,'rgba(0,0,0,.66)');fade.addColorStop(1,'rgba(0,0,0,.2)');c.fillStyle=fade;c.fillRect(0,0,w,deep);
      c.globalCompositeOperation='destination-over';
      // Light soaks into the water around the image.
      const mid=(s-y)*k,glow=c.createRadialGradient(0,0,0,0,0,r*2.5);
      glow.addColorStop(0,`rgba(255,214,140,${.5+pulse*.2})`);glow.addColorStop(.38,'rgba(236,196,140,.24)');glow.addColorStop(.7,'rgba(140,170,220,.09)');glow.addColorStop(1,'rgba(110,150,220,0)');
      c.save();c.translate(x,mid);c.scale(1,Math.max(.4,k));c.fillStyle=glow;c.fillRect(-r*2.5,-r*2.5,r*5,r*5);c.restore();
      c.globalCompositeOperation='source-over';
      // Night sky caught on the ripples, right across the lake.
      for(let i=0;i<110;i++){
        const q=rand()**1.5,sway=Math.sin(time*(.5+rand())+i*1.7),len=u*(.02+q*.13)*(.5+rand());c.globalAlpha=(.05+.13*(.5+.5*sway));c.fillStyle=i%3?'#8fb4ea':'#030a1c';
        c.fillRect(((rand()+time*.0035*(rand()-.3))%1+1)%1*(w+len)-len,q*deep,len,.8+q*2);
      }
      // Sparks scatter from the edges of the image and widen towards the viewer.
      for(let i=0;i<210;i++){
        const q=rand()**1.3,beat=Math.sin(time*(1.1+rand()*1.9)+i*2.4),spread=(rand()+rand()+rand()-1.5)*r*(1.05+q*.7),len=u*(.006+q*.045)*(.4+rand())*(.6+.4*beat);
        c.globalAlpha=Math.max(0,beat)**1.6*(.95-q*.45)*(1-Math.min(.75,Math.abs(spread)/(r*1.9)));c.fillStyle=i%3?'#ffe2a4':'#fffdf4';
        c.fillRect(x+spread+u*(.002+q*.012)*wave(q,time)-len/2,q*deep,len,1+q*2);
      }
      // Now and then a petal touches down and rings open.
      for(let i=0;i<3;i++){
        const beat=time/4.6+i/3,n=Math.floor(beat),age=beat-n,spot=F.random(n*37+i*911+5);spot();
        const q=.22+spot()*.62,cx=x+(spot()-.5)*w*.62,cy=q*deep;
        for(let ring=0;ring<3;ring++){const p=age*1.25-ring*.13;if(p<=0||p>=1)continue;c.globalAlpha=(1-p)**1.6*.5;c.strokeStyle=ring%2?'#a9c8f5':'#ffeec4';c.lineWidth=1+q;c.beginPath();c.ellipse(cx,cy,u*(.01+p*.11)*(.5+q),u*(.01+p*.11)*(.5+q)*.24,0,0,tau);c.stroke();}
      }
      // A bright waterline where the bank meets the moon's image.
      const line=c.createLinearGradient(x-r*1.3,0,x+r*1.3,0);line.addColorStop(0,'rgba(255,226,160,0)');line.addColorStop(.5,'rgba(255,240,200,.8)');line.addColorStop(1,'rgba(255,226,160,0)');
      c.globalAlpha=.55+.2*Math.sin(time*.9);c.fillStyle=line;c.fillRect(x-r*1.3,h*.005,r*2.6,1.4);c.globalAlpha=1;
    }
    // Idle mist hugs the ground.
    weather(c,state,time){
      const {width:w,height:h}=state,rand=F.random(2203),base=this.moon.y+this.moon.r;
      for(let i=0;i<7;i++){const wide=w*(.35+rand()*.4),x=((rand()+time*(.004+rand()*.006))%1)*(w+wide)-wide/2;c.globalAlpha=.1+rand()*.12;c.drawImage(mist,x-wide/2,base-h*(.02+rand()*.09),wide,h*(.07+rand()*.08));}
      c.globalAlpha=1;
    }
    // Cut from the same dark paper as the scenery, with moonlight along its back.
    shadow(c,{x,y,size,tilt,air,facing},time,pulse){
      const phase=time%5.3,pose=color=>air>.12?leaping(c,color):sitting(c,color,phase<.5?Math.sin(phase*tau*4)*.13:0);
      c.save();c.translate(x,y);c.rotate(tilt);c.scale(facing*size/100,size/100*(1-Math.sin(time*2.1)*.012-pulse*.03));
      c.save();c.translate(facing*(x<this.moon.x?1:-1)*1.5,-1.9);pose('#fff3cf');c.restore();pose('#040916');
      c.fillStyle='#ffcf8a';if(!(phase>3.1&&phase<3.24)){air>.12?oval(c,-40,-45,1.9,2.2):oval(c,-29.5,-59,1.9,2.2);}
      c.restore();
    }
  }
  F.LetterMoonlight=Moonlight;
})();
