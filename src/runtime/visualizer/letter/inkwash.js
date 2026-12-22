/* Scenery soaks into the night like ink into wet paper, and is rinsed out the same way. */
(() => {
  const F=Folia,EDGE=190,smooth=v=>{v=F.clamp(v);return v*v*(3-2*v);};
  let grain;
  // Soft fibrous noise shared by every wash, 256 square and seamless.
  function paper(){
    if(grain)return grain;
    const size=256,rand=F.random(4021);rand();grain=new Float32Array(size*size);let total=0;
    for(const [cell,gain] of [[64,1],[32,.6],[16,.34],[8,.2],[4,.1]]){
      const n=size/cell,grid=Float32Array.from({length:n*n},()=>rand());total+=gain;
      for(let y=0;y<size;y++){
        const v=y/cell,j=Math.floor(v),fy=smooth(v-j),a=j%n*n,b=(j+1)%n*n;
        for(let x=0;x<size;x++){const u=x/cell,i=Math.floor(u),fx=smooth(u-i),k=(i+1)%n;grain[y*size+x]+=gain*F.lerp(F.lerp(grid[a+i],grid[a+k],fx),F.lerp(grid[b+i],grid[b+k],fx),fy);}
      }
    }
    for(let i=0;i<grain.length;i++)grain[i]/=total;
    return grain;
  }
  class InkWash {
    constructor(){this.sheet=document.createElement('canvas');this.mask=document.createElement('canvas');}
    // When the brush reaches each point of a layer, 0 to 1, spreading from `ink`.
    prepare(layer,w,h,seed){
      const k=EDGE/Math.max(w,h),gw=Math.round(w*k),gh=Math.round(h*k),field=new Float32Array(gw*gh),noise=paper(),[ox,oy]=layer.ink;
      let low=9,high=0;
      for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
        const dx=(x/gw-ox)*gw,dy=(y/gh-oy)*gh,n=noise[((y+seed*31)%256)*256+(x+seed*57)%256];
        const v=Math.hypot(dx,dy)/EDGE*1.25+(n-.5)*1.05;field[y*gw+x]=v;low=Math.min(low,v);high=Math.max(high,v);
      }
      for(let i=0;i<field.length;i++)field[i]=(field[i]-low)/(high-low);
      // The wet bloom around fresh strokes is the layer itself, blurred by shrinking.
      const bloom=document.createElement('canvas');bloom.width=Math.ceil(gw*.42);bloom.height=Math.ceil(gh*.42);
      const c=bloom.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(layer.node,0,0,bloom.width,bloom.height);
      Object.assign(layer,{field,gw,gh,bloom});
    }
    // Pale water arrives first, the dense ink settles behind it.
    stencil({field,gw,gh},t,out){
      const {mask}=this;if(mask.width!==gw||mask.height!==gh){mask.width=gw;mask.height=gh;this.pixels=null;}
      const c=mask.getContext('2d'),image=this.pixels||=c.createImageData(gw,gh),{data}=image,p=t*(out?1.7:1.46);
      for(let i=0;i<field.length;i++){
        const a=out?1-smooth((p-field[i]*.7)/1):.38*smooth((p-field[i])/.2)+.62*smooth((p-field[i]-.13)/.33);
        data[i*4+3]=a*255;
      }
      c.putImageData(image,0,0);
    }
    draw(c,layer,t,out,w,h,d,pose){
      if(t<=0&&!out||t>=1&&out)return;
      const {sheet}=this;if(sheet.width!==c.canvas.width||sheet.height!==c.canvas.height){sheet.width=c.canvas.width;sheet.height=c.canvas.height;}
      c.save();
      const [ox,oy]=pose.origin;c.translate(pose.x*d+ox*w*d,pose.y*d+oy*h*d);c.transform(1,0,Math.tan(pose.skew*Math.PI/180),1,0,0);c.translate(-ox*w*d,-oy*h*d);
      if(t>=1||t<=0)c.drawImage(layer.node,0,0);
      else{
        const s=sheet.getContext('2d'),wet=out?t*.8:(1-t)*.9;this.stencil(layer,t,out);
        s.globalCompositeOperation='copy';s.globalAlpha=1;s.drawImage(layer.node,0,0);
        s.globalCompositeOperation='source-over';s.globalAlpha=wet*.6;s.imageSmoothingQuality='high';s.drawImage(layer.bloom,0,0,sheet.width,sheet.height);
        s.globalAlpha=1;s.globalCompositeOperation='destination-in';s.drawImage(this.mask,0,0,sheet.width,sheet.height);
        c.drawImage(sheet,0,0);
      }
      c.restore();
    }
  }
  F.LetterInkWash=InkWash;
})();
