(() => {
  const F=Folia;
  const smooth=x=>{const t=F.clamp(x);return t*t*(3-2*t);};
  const mix=(a,b,k)=>a.map((v,i)=>F.lerp(v,b[i],k));
  const depth=a=>.34+.66*Math.exp(-.73*a*a);
  // Two open bends. The centre passes in front and the tips recede in opposite
  // directions. Sample by arc length in em to preserve spacing through each bend.
  function orbit(rx,ry,size){
    const steps=256,distances=[0],step=2.43/steps;
    const slope=a=>ry*(.061-.136*Math.cos(1.84*a));
    for(let i=1;i<=steps;i++){
      const a=(i-.5)*step;
      distances.push(distances[i-1]+step*Math.hypot(rx*Math.cos(a),slope(a))/(size*depth(a)*(1+.26*smooth((a-.84)/.62))));
    }
    const limit=distances[steps];
    return {limit,point(distance){
      const d=Math.abs(distance);
      let lo=0,hi=steps;
      while(hi-lo>1){
        const mid=(hi+lo)>>1;
        if(distances[mid]<d)lo=mid;else hi=mid;
      }
      const a=Math.sign(distance)*step*(lo+(d-distances[lo])/(distances[hi]-distances[lo]));
      return {x:rx*Math.sin(a),y:ry*(.061*a-.074*Math.sin(1.84*a)),z:depth(a),
        tilt:Math.atan2(slope(a),Math.hypot(rx*Math.cos(a),ry*.105))*.82};
    }};
  }

  function palette(theme,dark){
    const {primary,accent,secondary,lyricActive,canvas}=F.lyricPalette(theme);
    const paper=dark?canvas:lyricActive;
    const readable=colour=>{
      let result=colour;
      for(let i=0;i<8&&(dark?F.luminance(result)>.15:F.luminance(result)<.38);i++)result=mix(result,paper,.18);
      return result;
    };
    return {front:readable(mix(primary,paper,.51)),lit:readable(accent),
      past:readable(primary),next:readable(secondary)};
  }

  class CladdaghVisualizer {
    constructor(root){
      this.root=root;root.className='claddagh-ring-stage';
      this.mounted=new Map();this.nodes=[];this.key='';
      this.measure=document.createElement('canvas').getContext('2d');
    }
    mount(line,index){
      const row=F.el('div',{class:'claddagh-ring-line','data-line-index':index,'aria-label':line.text},this.root);
      const glyphs=[];
      let length=0;
      for(const word of F.segmentLyric(line)){
        for(const window of F.prepareWordGlow(word).windows){
          const advance=this.measure.measureText(window.text).width/100+.12;
          const node=F.el('span',{class:'ring-letter folia-word-body',text:window.text,'aria-hidden':'true'},row);
          glyphs.push({node,window,word,at:length+advance*.5});
          length+=advance;
        }
      }
      const item={row,line,index,glyphs,length,span:length+1.18};
      this.mounted.set(index,item);
      return item;
    }
    layout(state,focus){
      const w=state.width,h=state.height,arc=state.settings.arc;
      const font=F.poemFont(state),weight=F.clamp(state.playerUI.typography.weight,400,650);
      const size=Math.min(w*.095,h*.118)*F.clamp(state.settings.lyricScale*state.playerUI.typography.lyricScale,.65,1.32);
      const style=[w,h,arc,size,font,weight,state.revision].join('|');
      if(this.style!==style){
        this.style=style;this.root.replaceChildren();this.mounted.clear();
        this.measure.font=weight+' 100px '+font;
        Object.assign(this.root.style,{fontFamily:font,fontSize:size+'px',fontWeight:weight});
        this.rx=w*.416;
        this.ry=Math.min(w*1.47,h)*(.76+.24*arc);
        this.path=orbit(this.rx,this.ry,size);
        this.key='';
      }
      const key=state.revision+':'+focus;
      if(key===this.key)return;
      this.key=key;
      const keep=new Set();
      const add=(index,offset)=>{
        const item=this.mounted.get(index)||this.mount(state.lines[index],index);
        keep.add(index);item.offset=offset;item.row.classList.toggle('current',focus===index);
        item.row.setAttribute('aria-hidden',String(focus!==index));
        return item;
      };
      const current=add(focus,0);
      for(const sign of [-1,1]){
        let edge=current.span/2;
        for(let i=focus+sign;i>=0&&i<state.lines.length&&edge<current.span/2+this.path.limit+2;i+=sign){
          const item=add(i,0);
          item.offset=sign*(edge+item.span/2);
          edge+=item.span;
        }
      }
      for(const [index,item] of this.mounted){
        if(!keep.has(index)){item.row.remove();this.mounted.delete(index);}
      }
      this.nodes=Array.from(this.mounted.values(),item=>item.row);
    }
    // Neighbours share the same position and speed at a line boundary.
    travel(index,time,lines){
      const duration=i=>Math.max(.025,(lines[i+1]?.start??lines[i].end)-lines[i].start);
      const speed=i=>this.mounted.get(i).span/duration(i);
      const rate=speed(index),span=this.mounted.get(index).span;
      const joint=i=>this.mounted.has(i)?2*speed(i)/(rate+speed(i)):0;
      const t=F.clamp((time-lines[index].start)/duration(index));
      const u=1-t;
      const phase=smooth(t)+t*u*(u*joint(index-1)-t*joint(index+1));
      return span*(phase-.5);
    }
    update(state){
      const runtime=state.lyricRuntime,focus=runtime.visualLineIndex??runtime.activeLineIndex;
      this.root.hidden=!state.playerUI.showText||!state.lines.length||runtime.staticOnly;
      if(this.root.hidden)return;
      const index=Math.max(0,focus);
      this.layout(state,index);
      const current=this.mounted.get(index),time=runtime.time;
      // A stationary line must remain readable even when longer than the visible path.
      const wrap=state.reduced&&current.length>this.path.limit*1.3;
      this.root.classList.toggle('ring-wrapped',wrap);
      if(wrap){
        this.root.style.setProperty('--reading-size',Math.min(state.width*.065,state.height*.082,Math.sqrt(state.width*state.height*.24/current.glyphs.length))+'px');
        for(const {node} of current.glyphs)node.hidden=false;
        return;
      }
      const shift=state.reduced?0:this.travel(index,time,state.lines);
      const cx=state.width*.5,cy=state.height*.409,limit=this.path.limit;
      const colours=palette(state.theme,this.root.closest('[data-contrast]')?.dataset.contrast==='dark');
      for(const item of this.mounted.values()){
        const delta=item.offset-shift,half=item.length*.5;
        const emphasis=state.reduced?Number(item===current):smooth((item.span*.5+1.6-Math.abs(delta))/3.2);
        for(const letter of item.glyphs){
          const distance=delta+letter.at-half,el=letter.node;
          if(Math.abs(distance)>=limit){
            if(!el.hidden)el.hidden=true;
            continue;
          }
          if(el.hidden)el.hidden=false;
          const point=this.path.point(distance),z=point.z;
          const x=cx+point.x,y=cy+point.y,tilt=point.tilt;
          const duration=Math.max(.04,letter.word.end-letter.word.start);
          const edge=Math.min(.16,duration*.35);
          const singing=smooth((time-letter.word.start)/edge)*smooth((letter.word.end-time)/edge);
          const glow=item!==current||focus<0?0:letter.word.lineTimed
            ? .12*singing : .78*singing+.22*F.graphemeGlow(letter.window,time).glow;
          const opacity=smooth((limit-Math.abs(distance))/4)*(.16+.27*z+emphasis*(.46+.11*glow));
          const base=mix(colours.past,colours.next,smooth(.5+distance*.15));
          const ink=mix(base,colours.front,emphasis*(.52+.4*z));
          F.writeVisualStyle(el.style,'transform','translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate(-50%,-50%) rotate('+tilt.toFixed(4)+'rad) scale('+z.toFixed(4)+')');
          F.writeVisualStyle(el.style,'opacity',opacity.toFixed(3));
          F.writeVisualStyle(el.style,'color',F.rgb(mix(ink,colours.lit,glow)));
        }
      }
    }
    dispose(){this.mounted.clear();this.nodes=[];this.root.replaceChildren();}
  }
  F.visualizerRenderers.set('claddagh',CladdaghVisualizer);
})();
