(() => {
  const F = Folia;
  const focus = [.5,.43];
  const LIGHT = [-.55,-.835];
  const FLOATS = 11;

  function hull(points) {
    points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const lower=[],upper=[];
    for(const p of points){while(lower.length>=2&&cross(lower[lower.length-2],lower[lower.length-1],p)<=0)lower.pop();lower.push(p);}
    for(let i=points.length-1;i>=0;i--){const p=points[i];while(upper.length>=2&&cross(upper[upper.length-2],upper[upper.length-1],p)<=0)upper.pop();upper.push(p);}
    upper.pop();lower.pop();
    return lower.concat(upper);
  }

  // Sharp, irregular, convex shard outline normalised to a unit radius.
  function shardOutline(random, elongation) {
    const points=[],count=3+Math.floor(random()*3);
    for(let i=0;i<count;i++){
      const a=random()*Math.PI*2,r=.5+random()*.5;
      points.push([Math.cos(a)*r,Math.sin(a)*r*elongation]);
    }
    points.push([1,(random()-.5)*elongation*.5],[-(.55+random()*.45),(random()-.5)*elongation]);
    let poly=hull(points);
    if(poly.length<3)poly=[[1,0],[-.6,elongation*.7],[-.4,-elongation*.6]];
    const radius=Math.max(...poly.map(p=>Math.hypot(p[0],p[1])))||1;
    return poly.map(p=>[p[0]/radius,p[1]/radius]);
  }

  const inCore=(x,y,pad=1)=>((x-focus[0])/(.45*pad))**2+((y-focus[1])/(.155*pad))**2<1;

  function makeShards(seed, count, state) {
    const random=F.random(seed),h=state.height||1,unit=Math.min(state.width||1,h)/h,ar=(state.width||1)/h;
    const classes=[
      {share:.32,depth:[.06,.28],size:[.022,.055],elong:[.5,.9]},
      {share:.46,depth:[.34,.74],size:[.08,.2],elong:[.22,.55]},
      {share:.22,depth:[.8,1],size:[.02,.05],elong:[.4,.8]}
    ];
    const shards=[];
    for(const [ci,cls] of classes.entries()){
      const n=ci===2?Math.round(count*cls.share):ci===1?Math.round(count*cls.share):Math.round(count*cls.share);
      for(let k=0;k<n;k++){
        const lerp=(range)=>range[0]+(range[1]-range[0])*random();
        const shard={cls:ci,depth:lerp(cls.depth),size:lerp(cls.size)*unit,id:random(),poly:shardOutline(random,lerp(cls.elong)),
          rot:random()*Math.PI*2,rotSpeed:(random()-.5)*(.05+.12*(1-ci*.25)),ax:random()*6.28,axSpeed:.12+random()*.25,
          ph:random()*6.28,sp:.12+random()*.22,x:0,y:0,vx:0,vy:0,mirror:0,tilt:(random()-.5)*.34};
        let best=null,bestScore=-1e9;
        for(let t=0;t<80;t++){
          const x=random()*1.08-.04,y=random()*1.1-.05;
          if(inCore(x,y,1+shard.size*1.5))continue;
          let gap=1e9;
          for(const o of shards)gap=Math.min(gap,Math.hypot((x-o.x)*ar,y-o.y)-(shard.size+o.size)*1.1);
          if(gap>0){best={x,y};break;}
          if(gap>bestScore){bestScore=gap;best={x,y};}
        }
        best=best||{x:.1+random()*.8,y:random()<.5?.08:.92};
        shard.x=shard.tx=best.x;shard.y=shard.ty=best.y;
        shards.push(shard);
      }
    }
    // Only a handful of mid-depth shards near the text catch a cropped reflection of it.
    shards.filter(s=>s.cls===1&&Math.abs(s.y-focus[1])>.17&&Math.abs(s.y-focus[1])<.42&&s.x>.1&&s.x<.9)
      .slice(0,4).forEach(s=>{s.mirror=1;});
    shards.sort((a,b)=>a.depth-b.depth);
    return shards;
  }

  function balancedFit(context,text,width,height,target,font,weight) {
    text=text.trim();
    context.font=`${weight} 100px ${font}`;
    const measure=value=>context.measureText(value).width/100;
    const glyphs=F.graphemes(text),fullWidth=measure(text);
    const single=Math.min(target,width/Math.max(.01,fullWidth),height*.8);
    if(glyphs.length<=14||single>=target*.73)return {rows:[text],size:single,lineHeight:single*1.25};

    let balanced=null;
    let best=Infinity;
    for(let i=2;i<=glyphs.length-2;i++){
      const left=glyphs.slice(0,i).join('').trimEnd(),right=glyphs.slice(i).join('').trimStart();
      if(F.graphemes(left).length<2||F.graphemes(right).length<2||/^\p{P}/u.test(right))continue;
      const a=measure(left),b=measure(right);
      const splitsWord=/[\p{Script=Latin}\p{N}]$/u.test(glyphs[i-1])&&/^[\p{Script=Latin}\p{N}]/u.test(glyphs[i]);
      const score=Math.max(a,b)+Math.abs(a-b)*.32+(splitsWord?fullWidth*.26:0);
      if(score<best){best=score;balanced={rows:[left,right],width:Math.max(a,b)};}
    }
    if(!balanced)return {rows:[text],size:single,lineHeight:single*1.25};
    const size=Math.min(target,width/balanced.width,height/2.45);
    return {rows:balanced.rows,size,lineHeight:size*1.25};
  }

  class DioramaVisualizer {
    constructor(root) {
      this.root=root;this.nodes=[];this.textures=new Map();this.shards=[];this.clock=0;this.fade=0;
      root.className='diorama-world';
      this.canvas=F.el('canvas',{role:'img','aria-label':'微境碎鏡倒影'},root);
      this.raster=document.createElement('canvas');this.context=this.raster.getContext('2d');
      this.gl=this.canvas.getContext('webgl',{alpha:false,antialias:true,depth:false});
      this.fallback=F.el('div',{class:'diorama-fallback'},root);
      this.canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.lost=true;});
      this.canvas.addEventListener('webglcontextrestored',()=>{
        this.lost=false;this.textures.clear();this.activeEntry=null;this.previousEntry=null;this.init();
      });
      if(this.gl)this.init();
    }

    init() {
      const gl=this.gl;
      const vertex=`attribute vec2 position;attribute vec2 uv;attribute vec4 facet;attribute vec3 extra;
        varying mediump vec2 point,detail;varying mediump vec4 surface;varying mediump vec3 more;
        void main(){point=position;detail=uv;surface=facet;more=extra;gl_Position=vec4(position.x*2.-1.,1.-position.y*2.,0.,1.);}`;
      const fragment=`precision mediump float;
        varying vec2 point,detail;varying vec4 surface;varying vec3 more;
        uniform sampler2D image,previousImage;
        uniform vec2 center,textSpan;
        uniform vec3 tint,secondary,paper,spaceColor;
        uniform float phase,pulse,exchange,mirrorY,hasText,aspect,fade;

        float lyric(vec2 coords,float softness,bool crossfade){
          if(any(lessThan(coords,vec2(0.)))||any(greaterThan(coords,vec2(1.))))return 0.;
          float ink=texture2D(image,coords).a;
          if(softness>0.){
            ink=ink*.5+.125*(texture2D(image,coords+vec2(softness,softness)).a+texture2D(image,coords-vec2(softness,softness)).a
              +texture2D(image,coords+vec2(softness,-softness)).a+texture2D(image,coords+vec2(-softness,softness)).a);
          }
          if(crossfade&&exchange<.999)ink=mix(texture2D(previousImage,coords).a,ink,exchange);
          return ink;
        }

        void main(){
          vec2 p=point;
          float kind=more.x;
          if(kind<.5){
            // Deep negative space: dark field, faint cover-colour pools, one slow beam.
            float r=length((p-vec2(.5,.46))*vec2(aspect*.8,1.));
            vec3 base=spaceColor*(.5+.55*(1.-smoothstep(0.,.95,r)));
            base+=tint*exp(-length((p-vec2(.27,.3))*vec2(aspect,1.))*2.6)*.10;
            base+=secondary*exp(-length((p-vec2(.78,.72))*vec2(aspect,1.))*3.)*.07;
            float q=dot(vec2(p.x*aspect,p.y),vec2(.82,.57));
            float beam=exp(-pow((q-(.62+.28*sin(phase*.23)))*3.1,2.));
            base+=mix(tint,vec3(.7,.8,.95),.5)*beam*.028;
            base*=1.-.5*smoothstep(.5,1.2,r);
            base+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;
            if(hasText>.5){
              if(p.y>mirrorY){
                float rel=p.y-mirrorY;
                vec2 reflected=vec2(p.x-center.x,(mirrorY-p.y)/.72)/textSpan+.5;
                float fadeOut=1.-smoothstep(0.,textSpan.y*.2,rel);
                base=mix(base,mix(tint,paper,.6),lyric(reflected,.002,true)*fadeOut*fadeOut*.15);
              }
              float blur=(1.-exchange)*.007;
              vec2 off=vec2(sin(p.y*46.+phase*2.)*.0045,0.)*(1.-exchange);
              float hero=lyric((p-center+off)/textSpan+.5,blur,true);
              base=mix(base,paper,hero*mix(.8,1.,exchange));
            }
            gl_FragColor=vec4(base,1.);
            return;
          }
          float id=surface.x,depth=surface.y;
          if(kind<1.5){
            vec2 uv=detail;
            float g=clamp(.5+dot(uv,vec2(.62,-.62))*.5,0.,1.);
            vec3 glass=mix(tint,secondary,id);
            vec3 col=mix(spaceColor*.5,glass*.34+vec3(.04,.055,.08),g);
            float slide=sin(phase*.6+id*17.)*1.35,gate=smoothstep(.25,.9,sin(phase*.31+id*11.)*.5+.5);
            float sheen=exp(-pow((dot(uv,vec2(.78,.62))-slide)*3.4,2.))*gate;
            col+=mix(vec3(.62,.74,.9),glass,.35)*sheen*(.16+depth*.14);
            float alpha=mix(.15,.42,depth)*(.5+.5*g)+sheen*.1*depth;
            if(more.y>0.&&hasText>.5){
              vec2 A=vec2(p.x*aspect,p.y),Q=vec2(aspect*(.5+(id-.5)*.2),more.y),d=vec2(cos(more.z),sin(more.z));
              vec2 R=2.*(Q+d*dot(A-Q,d))-A;
              vec2 rp=vec2(R.x/aspect+(id-.5)*.22,R.y);
              vec2 cc=(rp-center)/textSpan+.5;
              float ink=lyric(cc,.0025,true);
              float ink2=lyric(cc+vec2(.004,0.),.0025,true);
              float ink3=lyric(cc-vec2(.004,0.),.0025,true);
              float edge=1.-smoothstep(.55,1.,length(uv));
              float shimmer=.55+.45*sin(phase*.7+id*20.);
              vec3 refl=vec3(ink3*.9+ink*.1,ink,ink2*.9+ink*.1);
              col+=paper*refl*.3*edge*shimmer;
              alpha+=ink*.16*edge*shimmer;
            }
            gl_FragColor=vec4(col,alpha*fade);
            return;
          }
          float rim=surface.z,lit=surface.w;
          float core=pow(rim,2.3)*lit,hair=pow(rim,5.)*.08;
          vec3 spec=mix(vec3(.74,.86,1.),paper,.5*lit);
          spec=mix(spec,mix(vec3(.45,.78,1.),vec3(1.,.8,.62),rim),.2*lit);
          float a=(core*(.5+depth*.8)+hair*(.4+depth))*(1.+pulse*.6);
          gl_FragColor=vec4(spec,clamp(a,0.,1.)*fade);
        }`;
      this.program=F.WebGLWorld.prototype.program.call({gl},vertex,fragment);
      this.buffer=gl.createBuffer();
      this.loc={};
      for(const key of ['position','uv','facet','extra'])this.loc[key]=gl.getAttribLocation(this.program,key);
      for(const key of ['image','previousImage','center','textSpan','tint','secondary','paper','spaceColor','phase','pulse','exchange','mirrorY','hasText','aspect','fade']){
        this.loc[key]=gl.getUniformLocation(this.program,key);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
      for(const [name,size,offset] of [['position',2,0],['uv',2,8],['facet',4,16],['extra',3,32]]){
        gl.enableVertexAttribArray(this.loc[name]);gl.vertexAttribPointer(this.loc[name],size,gl.FLOAT,false,FLOATS*4,offset);
      }
      this.maxVertices=3200;this.data=new Float32Array(this.maxVertices*FLOATS);
      gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW);
      this.blank=gl.createTexture();
      this.bindTexture(this.blank,0);
      this.textureParameters();
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    }

    // Regenerate on a new song, drift to fresh anchors on every new line.
    updateShards(state,dt) {
      const track=state.track,song=(track?.id||track?.title||'')+':'+state.revision,count=state.preview?14:24;
      const key=song+':'+state.width+':'+state.height;
      const index=this.lastIndex;
      if(this.songKey!==key||this.shards.length<count-3&&!state.preview){
        this.songKey=key;this.shardIndex=index;
        this.shards=makeShards(Math.floor(Math.random()*0xffff_ffff),count,state);
        this.fade=state.reduced?1:0;
      }else if(index>=0&&index!==this.shardIndex){
        this.shardIndex=index;
        const ar=(state.width||1)/(state.height||1);
        for(const s of this.shards){
          for(let t=0;t<14;t++){
            const x=F.clamp(s.x+(Math.random()-.5)*.2,-.04,1.04),y=F.clamp(s.y+(Math.random()-.5)*.2,-.05,1.05);
            if(inCore(x,y,1+s.size*1.5))continue;
            s.tx=x;s.ty=y;break;
          }
          s.tilt=F.clamp(s.tilt+(Math.random()-.5)*.14,-.2,.2);
          const dx=(s.x-focus[0])*ar,dy=s.y-focus[1],len=Math.hypot(dx,dy)||1,push=.1*(.35+s.depth);
          if(!state.reduced){s.vx+=dx/len*push/ar;s.vy+=dy/len*push;}
        }
        if(!state.reduced)this.kick=1;
      }
      this.fade=state.reduced?1:Math.min(1,this.fade+dt/.9);
      const reduced=state.reduced;
      for(const s of this.shards){
        if(reduced){s.x=s.tx;s.y=s.ty;s.vx=s.vy=0;continue;}
        s.vx+=((s.tx-s.x)*5.5-s.vx*4.3)*dt;s.vy+=((s.ty-s.y)*5.5-s.vy*4.3)*dt;
        s.x+=s.vx*dt;s.y+=s.vy*dt;
      }
    }

    buildGeometry(state,pulse) {
      const w=state.width,h=state.height,S=Math.min(w,h),d=this.data,t=this.clock,reduced=state.reduced;
      let n=0;
      const push=(x,y,u,v,a,b,c,e,kind,my,tilt)=>{
        if(n>=this.maxVertices)return;
        const i=n*FLOATS;d[i]=x;d[i+1]=y;d[i+2]=u;d[i+3]=v;d[i+4]=a;d[i+5]=b;d[i+6]=c;d[i+7]=e;d[i+8]=kind;d[i+9]=my;d[i+10]=tilt;n++;
      };
      for(const [x,y] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])push(x,y,0,0,0,0,0,0,0,0,0);
      for(const s of this.shards){
        const amp=.35+s.depth*.8,rt=reduced?0:t;
        const cx=(s.x+(reduced?0:Math.sin(rt*s.sp+s.ph)*.011*amp))*w,cy=(s.y+(reduced?0:Math.cos(rt*s.sp*.83+s.ph*1.7)*.013*amp))*h;
        const rot=s.rot+rt*s.rotSpeed,ax=Math.cos(s.ax+rt*s.axSpeed)*.5+.5,sx=.45+.55*ax;
        const cr=Math.cos(rot),sr=Math.sin(rot),radius=s.size*S;
        const pts=s.poly.map(([lx,ly])=>{
          const px=lx*sx,py=ly+lx*(1-sx)*.18;
          return [cx+(px*cr-py*sr)*radius,cy+(px*sr+py*cr)*radius];
        });
        let ccx=0,ccy=0;for(const p of pts){ccx+=p[0];ccy+=p[1];}ccx/=pts.length;ccy/=pts.length;
        const mirrorY=s.mirror?(s.y+focus[1])/2:0,tilt=s.tilt;
        const bw=(1+s.depth*1.9)+pulse*.8;
        for(let i=0;i<pts.length;i++){
          const a=pts[i],b=pts[(i+1)%pts.length];
          push(ccx/w,ccy/h,0,0,s.id,s.depth,0,0,1,mirrorY,tilt);
          for(const p of [a,b])push(p[0]/w,p[1]/h,(p[0]-ccx)/radius,(p[1]-ccy)/radius,s.id,s.depth,0,0,1,mirrorY,tilt);
        }
        for(let i=0;i<pts.length;i++){
          const a=pts[i],b=pts[(i+1)%pts.length];
          const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
          if(len<2)continue;
          let nx=dy/len,ny=-dx/len;
          if(nx*((a[0]+b[0])/2-ccx)+ny*((a[1]+b[1])/2-ccy)<0){nx=-nx;ny=-ny;}
          const facing=nx*LIGHT[0]+ny*LIGHT[1],lit=Math.max(0,(facing-.5)/.5)**1.2;
          const edgeLit=lit+.05;
          const tv=p=>F.clamp(.5+.8*(((p[0]-ccx)*LIGHT[0]+(p[1]-ccy)*LIGHT[1])/radius),.08,1);
          const la=edgeLit*tv(a),lb=edgeLit*tv(b);
          const ia=[a[0]-nx*bw,a[1]-ny*bw],ib=[b[0]-nx*bw,b[1]-ny*bw];
          const v=(p,rim,l)=>push(p[0]/w,p[1]/h,0,0,s.id,s.depth,rim,l,2,0,0);
          v(a,1,la);v(b,1,lb);v(ia,0,la);v(ia,0,la);v(b,1,lb);v(ib,0,lb);
        }
      }
      const gl=this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,d.subarray(0,n*FLOATS));
      return n;
    }

    bindTexture(texture, unit) {
      const gl=this.gl;
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
    }

    textureParameters() {
      const gl=this.gl;
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }

    prepareText(line,state,dpr) {
      const typo=state.playerUI.typography,w=state.width,h=state.height;
      const width=Math.max(1,Math.round(w*.91*dpr)),height=Math.max(1,Math.round(h*.27*dpr));
      const size=Math.max(19,Math.min(66,w*.084,h*.115))*dpr*(typo.lyricScale||1)*(state.settings.lyricScale||1);
      let entry=this.textures.get(line);
      const key=[width,height,size,typo.font,typo.weight].join(':');
      if(entry?.key===key)return entry;
      if(entry)this.gl.deleteTexture(entry.texture);
      const font=F.lyricFonts[typo.font]||F.lyricFonts.system,weight=typo.weight||700;
      const fit=balancedFit(this.context,line.text,width*.93,height*.91,size,font,weight);
      const layout=F.prepareTimedText(this.context,line,{width:width*.93,height:height*.91,size,font,weight,fit});
      entry={key,layout,width,height,texture:this.gl.createTexture(),samples:new Uint8Array(layout.uniform?0:layout.glyphs.length).fill(255)};
      this.textures.set(line,entry);
      for(const [cached,item] of this.textures){
        if(this.textures.size<=5)break;
        if(item===entry||item===this.activeEntry||item===this.previousEntry)continue;
        this.gl.deleteTexture(item.texture);this.textures.delete(cached);
      }
      return entry;
    }

    drawText(line,entry,state,timed) {
      const steps=state.preview?6:12,time=state.lyricRuntime.time;
      const changed=timed&&F.sampleTimedText(entry.layout,time,entry.samples,steps,.76);
      if(entry.uploaded&&timed===entry.timed&&!changed)return;
      const {width,height}=entry,canvas=this.raster,c=this.context,gl=this.gl;
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      c.clearRect(0,0,width,height);
      F.drawTimedText(c,line,time,{x:width/2,y:height/2,prepared:entry.layout,timed,glowBlur:0,samples:entry.samples,steps});
      this.bindTexture(entry.texture,0);
      if(entry.uploaded)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
      else{
        this.textureParameters();
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
      }
      entry.uploaded=true;entry.timed=timed;
    }

    update(state) {
      const runtime=state.lyricRuntime;
      const line=state.playerUI.showText?(runtime.activeLine||runtime.renderLine||runtime.recentCompletedLine):null;
      this.root.hidden=false;
      this.fallback.hidden=!!this.gl&&!this.lost;
      this.canvas.hidden=!this.fallback.hidden;
      if(!this.fallback.hidden){
        const text=state.playerUI.showText?line?.text||state.track?.title||'':'';
        if(this.fallback.textContent!==text)this.fallback.textContent=text;
        return;
      }
      if(!state.width||!state.height)return;
      const label=line?.text||'微境碎鏡倒影';
      if(label!==this.label){this.label=label;this.canvas.setAttribute('aria-label',label);}
      const gl=this.gl,dpr=F.lyricDpr(state,1.3),w=Math.round(state.width*dpr),h=Math.round(state.height*dpr);
      if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
      this.lastIndex=runtime.visualLineIndex??runtime.activeLineIndex;
      const dt=state.reduced?0:Math.min(.05,state.dt||.016);
      this.clock+=dt;
      this.updateShards(state,dt||.016);

      const entry=line?this.prepareText(line,state,dpr):null;
      const snap=state.reduced||state.seek||!entry;
      if(entry!==this.activeEntry){
        this.previousEntry=snap||this.textKey!==entry.key?null:this.activeEntry;
        this.activeEntry=entry;this.textKey=entry?.key;this.entered=state.now;
      }
      if(snap)this.previousEntry=null;
      const elapsed=state.now-(this.entered??-Infinity);
      const t=snap?1:F.clamp(elapsed/420),exchange=t*t*(3-2*t);
      if(t===1)this.previousEntry=null;
      const upcoming=runtime.upcomingLine;
      if(state.playerUI.showText&&!state.preview&&!state.seek&&F.shouldPreheatLine(upcoming,runtime.time)){
        this.drawText(upcoming,this.prepareText(upcoming,state,dpr),state,false);
      }
      if(entry)this.drawText(line,entry,state,!!line.words.length&&!state.reduced);

      const pulse=state.reduced||state.preview?0:F.stagePulse(state)*.72+.16;
      const vertices=this.buildGeometry(state,state.reduced?0:pulse);
      gl.viewport(0,0,w,h);gl.useProgram(this.program);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
      for(const [name,size,offset] of [['position',2,0],['uv',2,8],['facet',4,16],['extra',3,32]]){
        gl.vertexAttribPointer(this.loc[name],size,gl.FLOAT,false,FLOATS*4,offset);
      }
      const {primary,accent,secondary,canvas}=F.lyricPalette(state.theme);
      gl.uniform3f(this.loc.tint,...primary.map((value,i)=>F.lerp(value,accent[i],.46)/255));
      gl.uniform3f(this.loc.secondary,...secondary.map(value=>value/255));
      gl.uniform3f(this.loc.spaceColor,...[9,12,18].map((value,i)=>(value+canvas[i]*.2)/255));
      gl.uniform3f(this.loc.paper,.949,.963,.979);
      gl.uniform1f(this.loc.phase,state.reduced?0:this.clock*.51%(Math.PI*40));
      gl.uniform1f(this.loc.pulse,pulse);
      gl.uniform1f(this.loc.exchange,this.previousEntry?exchange:1);
      gl.uniform1f(this.loc.hasText,entry?1:0);
      gl.uniform1f(this.loc.aspect,state.width/state.height);
      gl.uniform1f(this.loc.fade,this.fade);
      gl.uniform2f(this.loc.center,...focus);
      gl.uniform2f(this.loc.textSpan,.91,.27);
      const inkHeight=entry?(entry.layout.size+(entry.layout.rows.length-1)*entry.layout.lineHeight)/h:0;
      gl.uniform1f(this.loc.mirrorY,focus[1]+inkHeight*.86+.025);
      this.bindTexture(entry?.texture||this.blank,0);gl.uniform1i(this.loc.image,0);
      this.bindTexture(this.previousEntry?.texture||this.blank,1);gl.uniform1i(this.loc.previousImage,1);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES,0,vertices);
    }

    dispose() {
      const gl=this.gl;
      if(gl){
        for(const entry of this.textures.values())gl.deleteTexture(entry.texture);
        gl.deleteTexture(this.blank);gl.deleteBuffer(this.buffer);gl.deleteProgram(this.program);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
      this.textures.clear();this.root.replaceChildren();
    }
  }
  F.visualizerRenderers.set('diorama',DioramaVisualizer);
})();
