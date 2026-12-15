/* PARTICLES — stateful curl advection, history trails and structured depth bands. */
(() => {
  const F=Folia,{clamp,lerp}=F;
  class FlowParticles {
    constructor(count=6500,seed=741){this.count=count;this.position=new Float32Array(count*3);this.previous=new Float32Array(count*3);this.velocity=new Float32Array(count*3);this.age=new Float32Array(count);this.life=new Float32Array(count);this.energy=new Float32Array(count);this.history=Array.from({length:3},()=>new Float32Array(count*3));this.field=new Float32Array(33*19*2);this.random=F.random(seed);this.last=null;this.frame=0;for(let i=0;i<count;i++)this.reset(i);for(const h of this.history)h.set(this.position);}
    reset(i){const k=i*3,r=this.random;this.position[k]=(r()-.5)*6;this.position[k+1]=(r()-.5)*3.5;this.position[k+2]=(r()-.5)*2;this.velocity[k]=this.velocity[k+1]=this.velocity[k+2]=0;this.age[i]=0;this.life[i]=7+r()*14;this.energy[i]=.15+r()*.4;}
    static noise(x,y,t){const ix=Math.floor(x),iy=Math.floor(y),it=Math.floor(t*.18),ft=t*.18-it,fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),st=ft*ft*(3-2*ft),n=(a,b,c)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return v-Math.floor(v);},plane=c=>lerp(lerp(n(ix,iy,c),n(ix+1,iy,c),sx),lerp(n(ix,iy+1,c),n(ix+1,iy+1,c),sx),sy);return lerp(plane(it),plane(it+1),st);}
    tick(s){if(this.last===s.now)return;const dt=this.last===null?1/60:clamp((s.now-this.last)/1000,0,.06);this.last=s.now;const speed=(s.reduced?.2:1)*(.16+.84*(s.playEnergy??1)),strength=(s.settings.flowStrength||1)*(.3+s.audio.bass*.8+s.scene.energy*.25),tm=s.motionTime;
      // Curl of a scalar potential: a divergence-free velocity field sampled once.
      for(let y=0;y<19;y++)for(let x=0;x<33;x++){const u=x*.15,v=y*.18,e=.08,k=(y*33+x)*2;this.field[k]=(FlowParticles.noise(u,v+e,tm)-FlowParticles.noise(u,v-e,tm))/(2*e);this.field[k+1]=-(FlowParticles.noise(u+e,v,tm)-FlowParticles.noise(u-e,v,tm))/(2*e);}
      this.previous.set(this.position);if(this.frame++%3===0){for(let j=2;j>0;j--)this.history[j].set(this.history[j-1]);this.history[0].set(this.position);}
      const count=Math.min(this.count,Math.ceil(this.count*s.quality.count));for(let i=0;i<count;i++){const k=i*3,x=this.position[k],y=this.position[k+1],gx=clamp((x/6+.5)*32,0,31.99),gy=clamp((y/3.5+.5)*18,0,17.99),ix=Math.floor(gx),iy=Math.floor(gy),tx=gx-ix,ty=gy-iy,index=(iy*33+ix)*2;
        for(let axis=0;axis<2;axis++){const v=lerp(lerp(this.field[index+axis],this.field[index+2+axis],tx),lerp(this.field[index+66+axis],this.field[index+68+axis],tx),ty);this.velocity[k+axis]=(this.velocity[k+axis]+v*strength*dt)*Math.exp(-dt*1.25);this.position[k+axis]+=this.velocity[k+axis]*dt*speed;}
        this.age[i]+=dt*speed;this.energy[i]=lerp(this.energy[i],.2+s.audio.rms*.8+s.audio.treble*(i%7===0?.6:.1),1-Math.exp(-dt*2));
        if(Math.abs(this.position[k])>3.3||Math.abs(this.position[k+1])>2||this.age[i]>this.life[i]){this.reset(i);this.previous.set(this.position.subarray(k,k+3),k);for(const h of this.history)h.set(this.position.subarray(k,k+3),k);}
      }
    }
  }
  F.FlowParticles=FlowParticles;
})();
