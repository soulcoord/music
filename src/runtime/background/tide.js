/* A seeded coast with perspective wavelets. The playback clock drives all motion. */
(() => {
  const F=Folia, tau=2*Math.PI;
  const gradient=(g,stops)=>{for(const [at,color] of stops)g.addColorStop(at,color);return g;};
  function disk(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function haze(c,x,y,r,color){
    disk(c,x,y,r,gradient(c.createRadialGradient(x,y,0,x,y,r),[[0,color],[1,'transparent']]));
  }
  class Tide {
    constructor(){this.plate=document.createElement('canvas');this.frame=document.createElement('canvas');}
    compose(w,h,seed){
      const rand=F.random(seed),c=this.plate.getContext('2d'),portrait=w<h;
      this.plate.width=this.frame.width=w;this.plate.height=this.frame.height=h;
      const horizon=this.horizon=Math.floor(h*(portrait?.57:.6));
      const x=this.x=w*(portrait?.72:.705),y=h*(portrait?.232:.364),r=Math.min(w*.13,h*(portrait?.085:.125));
      c.fillStyle=gradient(c.createLinearGradient(0,0,0,horizon),[
        [0,'#060e22'],[.54,'#193455'],[.79,'#53617b'],[.94,'#cb8878'],[1,'#ffbd88']]);
      c.fillRect(0,0,w,horizon);
      haze(c,x,y,r*3.6,'#ffaf855c');
      for(let i=0;i<w*h/2300;i++){
        const u=rand(),v=rand();
        c.globalAlpha=(1-v)*(.25+.74*rand());
        disk(c,u*w,v*horizon,.3+rand()*w/1800,'#e6f7ff');
      }
      c.globalAlpha=1;
      haze(c,x,y,r*1.45,'#ffd789aa');
      disk(c,x,y,r,gradient(c.createLinearGradient(x,y-r,x,y+r),[[0,'#fffbe5'],[.64,'#ffdc9c'],[1,'#ff9763']]));
      c.save();c.clip();
      for(let i=0;i<340;i++)disk(c,x+(rand()*2-1)*r,y+(rand()*2-1)*r,r*(.012+rand()**3*.15),'#c6723910');
      c.restore();
      // Thin bands of coastal mist pass in front of the lower lunar limb.
      for(let i=0;i<44;i++){
        const u=rand()*w,v=y+r*(.55+rand()*1.26),len=(.04+.27*rand())*w;
        c.fillStyle=gradient(c.createLinearGradient(u-len,0,u+len,0),[[0,'#af859000'],[.5,i%3?'#da958b38':'#53486644'],[1,'#ad869600']]);
        c.fillRect(u-len,v,2*len,1+rand()*h*.007);
      }
      for(let layer=0;layer<4;layer++){
        const phase=rand()*tau;
        c.beginPath();c.moveTo(0,horizon);
        for(let j=0;j<=600;j++){
          const u=j/600,d=Math.abs(u-x/w);
          const ridge=.56+.19*Math.sin(u*31+phase)+.12*Math.sin(u*69+phase)+.06*Math.cos(u*150)+rand()*.024;
          c.lineTo(u*w,horizon-h*Math.max(0,d-.04-layer*.052)*ridge*(.45-layer*.055));
        }
        c.lineTo(w,horizon);c.closePath();c.fillStyle=['#75577480','#493f61bb','#253553','#102339'][layer];c.fill();
      }
      c.fillStyle=gradient(c.createLinearGradient(0,horizon,0,h),[[0,'#955f60'],[.06,'#3f4e66'],[.34,'#162f4a'],[1,'#040e1d']]);
      c.fillRect(0,horizon,w,h-horizon);
      c.save();c.translate(x,horizon);c.scale(.43,1);
      haze(c,0,0,(h-horizon)*1.22,'#ffad6859');c.restore();
      // A small offshore light on a promontory.
      const bx=w*.14,by=horizon-h*.057,k=Math.min(w,h)*.0015;
      c.save();c.translate(bx,by);c.scale(k,k);c.fillStyle='#0a192a';
      c.beginPath();c.moveTo(-2,0);c.lineTo(-4,32);c.lineTo(4,32);c.lineTo(2,0);c.fill();
      c.fillRect(-4,-1,8,2);c.fillRect(-3,-6,6,2);c.fillStyle='#ffe2a1';c.fillRect(-2,-4,4,3);
      haze(c,0,-2,14,'#ffc2709a');c.restore();
      c.fillStyle='#0a192a';c.beginPath();c.moveTo(0,horizon+h*.035);
      for(let j=0;j<=140;j++){
        const u=j/140;
        c.lineTo(u*w*.26,horizon+h*(.03-.083*(1-u)-rand()*.007-.012*Math.cos(u*11)));
      }
      c.fill();
      this.waves=Array.from({length:w<=640?600:1650},(_,i)=>{
        const z=rand()**2,light=i%3===0,spread=w*(.022+.16*z);
        return {z,light,u:light?x+(rand()+rand()-1)*spread:rand()*w,
          v:horizon+z*(h-horizon),phase:rand()*tau,length:w*(.001+z*.021)*(.3+rand()),opacity:rand()};
      });
    }
    paint(c,s){
      const factor=Math.min(1, (s.preview?640:s.quality?.scale<.7?1100:1800)/Math.max(s.width,s.height));
      const w=Math.round(s.width*factor),h=Math.round(s.height*factor);
      const seed=F.hash(s.track?.id||'tide'),key=w+':'+h+':'+seed;
      if(this.key!==key){this.compose(w,h,seed);this.key=key;this.last=null;}
      const time=s.reduced?0:Math.floor(s.time*30)/30;
      if(this.last!==time){
        this.last=time;
        const p=this.frame.getContext('2d');
        p.drawImage(this.plate,0,0);
        const intensity=({calm:.55,chaotic:1.45})[s.playerUI.animationIntensity]||1;
        const bass=s.reduced?0:F.clamp((s.audio?.bass||0)*1.8+(s.audio?.beat||0)*.36)*intensity;
        const depth=h-this.horizon;
        // A single meteor crosses the sky at the beginning of every fourth line.
        const lyric=s.lyricRuntime,age=lyric?.time-lyric?.activeLine?.start;
        if(!s.reduced&&!s.preview&&lyric.activeLineIndex%4===0&&age>=0&&age<1.8){
          const t=age/1.8,x=w*(.61-.21*t),y=h*(.085+.125*t);
          const tail=p.createLinearGradient(x,y,x+w*.105,y-h*.0625);
          tail.addColorStop(0,'#fff5d7');tail.addColorStop(1,'#fff5d700');
          p.globalAlpha=Math.sin(Math.PI*t)*.88;
          p.beginPath();p.moveTo(x,y);p.lineTo(x+w*.105,y-h*.0625);
          p.strokeStyle=tail;p.lineWidth=1.1;p.stroke();
          disk(p,x,y,1.5,'#fffcef');haze(p,x,y,9,'#fff1bf96');
          p.globalAlpha=1;
        }
        for(const wave of this.waves){
          const {z,light,u,v,phase,length,opacity}=wave;
          const a=phase+time*(.72+z*.88),b=Math.sin(a);
          const glint=.5+.5*Math.cos(a*2+z*14);
          p.globalAlpha=light?F.clamp((.12+.84*glint+.17*bass)*(.2+opacity)*Math.pow(1-z,.8)):.08+.24*glint;
          p.fillStyle=light?(opacity>.55?'#fff1c8':'#ffab66'):opacity>.45?'#96bddb':'#031125';
          const offset=Math.sin(z*22-time*1.25)*z*depth*(.014+.014*bass);
          p.fillRect(u+b*length,v+offset+b*z*3,length*(.45+glint),.62+z*h*.002);
        }
        p.globalAlpha=1;
        // A travelling swell breaks into bright arcs on the near water.
        for(let row=0;row<8;row++){
          const z=(row+1)/10;
          const crest=p.createLinearGradient(0,0,w,0);
          for(let i=0;i<=8;i++)crest.addColorStop(i/8,'rgba(144,197,228,'+(.028+.044*Math.sin(i*3.71+row+time*.32)**2)+')');
          p.beginPath();
          for(let i=0;i<=100;i++){
            const q=i/100,amplitude=z*z*depth*(.023+.014*bass);
            p.lineTo(q*w,this.horizon+depth*z+amplitude*(Math.sin(q*18+time+row)+.42*Math.sin(q*57-time*1.3)));
          }
          p.strokeStyle=crest;p.lineWidth=.5+z;p.stroke();
        }
      }
      c.drawImage(this.frame,0,0,s.width,s.height);
    }
    release(){this.key=null;this.waves=null;this.plate.width=this.frame.width=1;}
  }
  F.Tide=Tide;
})();
