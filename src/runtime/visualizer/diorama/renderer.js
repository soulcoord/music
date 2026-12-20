(() => {
  const F = Folia;
  const focus = [.5,.43];
  const LIGHT = [-.55,-.835];
  const FLOATS = 11;

  // Broad inner faces leave space for a full glyph, with a little of its neighbours.
  const faces=[
    [[-1,-.18],[-.46,-.62],[.85,-.39],[.56,.53],[-.67,.4]],
    [[-.93,-.47],[.35,-.64],[1,.03],[.46,.44],[-.7,.57]],
    [[-.84,-.44],[.7,-.58],[1,.23],[-.23,.62],[-1,.09]],
    [[-1,.14],[-.56,-.57],[.49,-.4],[.93,.29],[-.49,.57]]
  ];
  function makeShards(seed,state) {
    const random=F.random(seed),portrait=state.width<state.height;
    const places=portrait
      ? [[.21,.21,.202,-.33],[.75,.16,.174,.26],[.27,.645,.168,.29],[.8,.61,.198,-.32]]
      : [[.175,.19,.139,-.31],[.67,.143,.115,.21],[.884,.243,.096,-.38],[.32,.661,.129,.2],[.764,.648,.146,-.2]];
    return places.map(([x,y,size,rot],i)=>({
      x,y,tx:x,ty:y,homeX:x,homeY:y,vx:0,vy:0,size,rot,poly:faces[i%faces.length],
      id:random(),depth:.35+random()*.45,ph:random()*Math.PI*2,sp:.15+random()*.12
    }));
  }

  // Coordinates are in the same raster used for the main text, including wrapped rows.
  function reflectionTargets(layout,width,height){
    const letters=layout.glyphs.filter(g=>/[\p{L}\p{N}]/u.test(g.text));
    return (letters.length?letters:layout.glyphs.filter(g=>g.text.trim())).map(g=>[
      .5+(g.x+g.advance*.5-g.rowWidth*.5)/width,.5+g.y/height
    ]);
  }
  function targetFor(entry,index,count){
    const list=entry?.targets;
    if(!list?.length)return [.5,.5];
    return list[Math.floor((index+.5)*list.length/count)];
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
        uniform vec2 center,textSpan;uniform vec4 glyphSpan;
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
                vec2 reflected=vec2(p.x-center.x,mirrorY-center.y-.016-rel/.66)/textSpan+.5;
                float fadeOut=1.-smoothstep(0.,textSpan.y*.37,rel);
                base=mix(base,mix(tint,paper,.6),lyric(reflected,.002,true)*fadeOut*fadeOut*.21);
              }
              vec2 local=(p-center)/textSpan+.5;
              float hero=lyric(local,(1.-exchange)*.003,true);
              vec3 frost=mix(vec3(.79,.85,.89),paper,smoothstep(.1,.8,local.y));
              base=mix(base,frost,hero);
            }
            gl_FragColor=vec4(base,1.);
            return;
          }
          float id=surface.x,depth=surface.y;
          if(kind<1.5){
            vec2 uv=detail;
            float g=clamp(.5+dot(uv,vec2(.62,-.62))*.5,0.,1.);
            vec3 glass=mix(vec3(.48,.59,.68),mix(tint,secondary,id),.18);
            vec3 col=mix(spaceColor*.5,glass*.67+vec3(.04,.055,.08),g);
            float slide=sin(phase*.6+id*17.)*1.35,gate=smoothstep(.25,.9,sin(phase*.31+id*11.)*.5+.5);
            float sheen=exp(-pow((dot(uv,vec2(.78,.62))-slide)*3.4,2.))*gate;
            col+=mix(vec3(.62,.74,.9),glass,.35)*sheen*(.16+depth*.14);
            float alpha=mix(.14,.38,depth)*(.5+.5*g)+sheen*.1*depth;
            if(hasText>.5){
              // Local coordinates follow each moving facet. Mirror along its own vertical axis.
              vec2 offset=vec2(-uv.x,uv.y)*mix(1.62,1.32,smoothstep(.6,1.3,aspect));
              float ink=texture2D(image,clamp(surface.zw+offset*glyphSpan.xy,.001,.999)).a;
              if(exchange<.999){
                float oldInk=texture2D(previousImage,clamp(more.yz+offset*glyphSpan.zw,.001,.999)).a;
                ink=mix(oldInk,ink,exchange);
              }
              float edge=1.-smoothstep(.48,1.,length(uv));
              float reflection=ink*edge*(.76+.09*g);
              col=mix(col,mix(paper,glass,.18),reflection);
              alpha+=reflection*(1.-alpha)*.83;
            }
            gl_FragColor=vec4(col,alpha*fade);
            return;
          }
          float rim=surface.z,lit=surface.w;
          float core=pow(rim,2.3)*lit,hair=pow(rim,5.)*.08;
          vec3 spec=mix(vec3(.74,.86,1.),paper,.5*lit);
          spec=mix(spec,mix(vec3(.45,.78,1.),vec3(1.,.8,.62),rim),.2*lit);
          float a=(core*(.56+depth*.63)+hair*(.4+depth))*(1.+pulse*.18);
          gl_FragColor=vec4(spec,clamp(a,0.,1.)*fade);
        }`;
      this.program=F.WebGLWorld.prototype.program.call({gl},vertex,fragment);
      this.mappedEntry=null;this.geometryKey=null;this.buffer=gl.createBuffer();
      this.loc={};
      for(const key of ['position','uv','facet','extra'])this.loc[key]=gl.getAttribLocation(this.program,key);
      for(const key of ['image','previousImage','center','textSpan','glyphSpan','tint','secondary','paper','spaceColor','phase','pulse','exchange','mirrorY','hasText','aspect','fade']){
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
    anchor(shard,random) {
      return [shard.homeX+(random()-.5)*.036,shard.homeY+(random()-.5)*.022];
    }
    updateShards(state,dt) {
      const key=[state.track?.id,state.revision,state.width,state.height].join(':');
      const index=this.lastIndex;
      if(this.songKey!==key){
        this.songKey=key;this.shardIndex=index;
        this.shards=makeShards(F.hash(key),state);
        this.fade=1;
      }else if(index>=0&&index!==this.shardIndex){
        this.shardIndex=index;
        const random=F.random(F.hash(key+':'+index));
        for(const s of this.shards)[s.tx,s.ty]=this.anchor(s,random);
      }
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
      const push=(x,y,u,v,a,b,c,e,kind,prevU,prevV)=>{
        if(n>=this.maxVertices)return;
        const i=n*FLOATS;d[i]=x;d[i+1]=y;d[i+2]=u;d[i+3]=v;d[i+4]=a;d[i+5]=b;d[i+6]=c;d[i+7]=e;d[i+8]=kind;d[i+9]=prevU;d[i+10]=prevV;n++;
      };
      for(const [x,y] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])push(x,y,0,0,0,0,0,0,0,0,0);
      for(const [index,s] of this.shards.entries()){
        const amp=.4+s.depth*.55*state.settings.depth,rt=reduced?0:t;
        const cx=(s.x+(reduced?0:Math.sin(rt*s.sp+s.ph)*.009*amp))*w;
        const cy=(s.y+(reduced?0:Math.cos(rt*s.sp*.83+s.ph)*.008*amp))*h;
        const rot=s.rot+(reduced?0:Math.sin(rt*.18+s.ph)*.09);
        const cr=Math.cos(rot),sr=Math.sin(rot),radius=s.size*S*(1+.07*(state.settings.depth-1));
        const sx=.92+.06*Math.cos(rt*s.sp+s.ph);
        const pts=s.poly.map(([x,y])=>{
          const px=x*sx,py=y+x*(1-sx)*.18;
          return [cx+(px*cr-py*sr)*radius,cy+(px*sr+py*cr)*radius,x,y];
        });
        const ccx=cx,ccy=cy;
        const [u,v]=targetFor(this.activeEntry,index,this.shards.length);
        const [oldU,oldV]=targetFor(this.previousEntry,index,this.shards.length);
        const bw=(1+s.depth*1.9)+pulse*.8;
        for(let i=0;i<pts.length;i++){
          const a=pts[i],b=pts[(i+1)%pts.length];
          push(ccx/w,ccy/h,0,0,s.id,s.depth,u,v,1,oldU,oldV);
          for(const p of [a,b])push(p[0]/w,p[1]/h,p[2],p[3],s.id,s.depth,u,v,1,oldU,oldV);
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
      const size=Math.max(19,Math.min(90,w*.091,h*.12))*dpr*(typo.lyricScale||1)*(state.settings.lyricScale||1);
      let entry=this.textures.get(line);
      const key=[width,height,size,typo.font,typo.weight].join(':');
      if(entry?.key===key)return entry;
      if(entry)this.gl.deleteTexture(entry.texture);
      const font=F.poemFont(state),weight=typo.weight||600;
      const fit=balancedFit(this.context,line.text,width*.93,height*.91,size,font,weight);
      const layout=F.prepareTimedText(this.context,line,{width:width*.93,height:height*.91,size,font,weight,fit});
      entry={key,layout,width,height,targets:reflectionTargets(layout,width,height),texture:this.gl.createTexture(),samples:new Uint8Array(layout.uniform?0:layout.glyphs.length).fill(255)};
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
      const dt=state.reduced||state.paused?0:Math.min(.05,state.dt||.016);
      const frame=state.reduced?0:state.time;
      const geometryKey=[state.track?.id,state.revision,w,h,this.lastIndex,state.reduced,state.settings.depth,frame].join('/');
      if(this.geometryKey!==geometryKey){
        this.clock+=dt;
        this.updateShards(state,dt);
      }

      const entry=line?this.prepareText(line,state,dpr):null;
      const snap=state.reduced||state.seek||!entry;
      if(entry!==this.activeEntry){
        this.previousEntry=snap||this.textKey!==entry.key?null:this.activeEntry;
        this.activeEntry=entry;this.textKey=entry?.key;this.entered=state.now;
      }
      if(snap)this.previousEntry=null;
      const elapsed=state.now-(this.entered??-Infinity);
      const duration=Math.min(380,F.renderHints(line).enterDuration*1000);
      const t=snap||!duration?1:F.clamp(elapsed/duration),exchange=t*t*(3-2*t);
      if(t===1)this.previousEntry=null;
      const upcoming=runtime.upcomingLine;
      if(state.playerUI.showText&&!state.preview&&!state.seek&&F.shouldPreheatLine(upcoming,runtime.time)){
        this.drawText(upcoming,this.prepareText(upcoming,state,dpr),state,false);
      }
      if(entry)this.drawText(line,entry,state,!!line.words.length&&!state.reduced);

      const pulse=state.reduced||state.preview?0:F.stagePulse(state)*.72+.16;
      if(this.geometryKey!==geometryKey||this.mappedEntry!==entry){
        this.mappedEntry=entry;
        this.vertices=this.buildGeometry(state,state.reduced?0:pulse);
        this.geometryKey=geometryKey;
      }
      const vertices=this.vertices;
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
      if(entry){
        const prev=this.previousEntry||entry;
        gl.uniform4f(this.loc.glyphSpan,entry.layout.size/entry.width,entry.layout.size/entry.height,
          prev.layout.size/prev.width,prev.layout.size/prev.height);
      }
      const inkHeight=entry?(entry.layout.size+(entry.layout.rows.length-1)*entry.layout.lineHeight)/h:0;
      gl.uniform1f(this.loc.mirrorY,focus[1]+inkHeight*.5+.016);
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
