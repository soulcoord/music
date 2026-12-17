(() => {
  const F = Folia;
  const focus = [.5,.43];
  const mirrorSites = [
    [.03,.05],[.26,.14],[.53,.025],[.64,.155],[.94,.10],
    [-.04,.38],[.19,.34],[.51,.43],[.79,.33],[1.02,.46],
    [.13,.57],[.36,.73],[.68,.60],[.88,.73],
    [-.02,.88],[.22,.91],[.52,.96],[.76,.87],[1.01,.91]
  ];

  function cutPolygon(points, normal, offset) {
    const result=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      const da=a[0]*normal[0]+a[1]*normal[1]-offset,db=b[0]*normal[0]+b[1]*normal[1]-offset;
      if(da<=0)result.push(a);
      if((da<0&&db>0)||(da>0&&db<0)){
        const fraction=da/(da-db);
        result.push([F.lerp(a[0],b[0],fraction),F.lerp(a[1],b[1],fraction)]);
      }
    }
    return result;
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
      this.root=root;this.nodes=[];this.textures=new Map();
      root.className='diorama-world';
      this.canvas=F.el('canvas',{role:'img','aria-label':'微境碎鏡倒影'},root);
      this.raster=document.createElement('canvas');this.context=this.raster.getContext('2d');
      this.gl=this.canvas.getContext('webgl',{alpha:false,antialias:false,depth:false});
      this.fallback=F.el('div',{class:'diorama-fallback'},root);
      this.canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.lost=true;});
      this.canvas.addEventListener('webglcontextrestored',()=>{
        this.lost=false;this.textures.clear();this.activeEntry=null;this.previousEntry=null;this.init();
      });
      if(this.gl)this.init();
    }

    init() {
      const gl=this.gl;
      const vertex=`attribute vec2 position;attribute vec4 facet;
        attribute float bevel;
        varying mediump vec2 point;varying mediump vec4 surface;varying mediump float rim;
        void main(){point=position;surface=facet;rim=bevel;gl_Position=vec4(position.x*2.-1.,1.-position.y*2.,0.,1.);}`;
      const fragment=`precision mediump float;
        varying vec2 point;varying vec4 surface;varying float rim;
        uniform sampler2D image,previousImage;
        uniform vec2 center,textSpan;
        uniform vec3 tint,secondary,paper,spaceColor;
        uniform float phase,pulse,exchange,settle,depth,mirrorY,layer,hasText;

        float lyric(vec2 coords,float softness,bool crossfade){
          if(any(lessThan(coords,vec2(0.)))||any(greaterThan(coords,vec2(1.))))return 0.;
          float ink=texture2D(image,coords).a;
          if(softness>0.){
            ink=ink*.56+.22*(texture2D(image,coords+vec2(softness,softness)).a
                            +texture2D(image,coords-vec2(softness,softness)).a);
          }
          if(crossfade&&exchange<.999)ink=mix(texture2D(previousImage,coords).a,ink,exchange);
          return ink;
        }

        void main(){
          vec2 p=point,delta=p-surface.xy;
          float id=surface.z,farSide=surface.w;
          float protect=smoothstep(.70,1.25,length((p-center)/vec2(.49,.095)));
          float tilt=sin(phase+id*6.283)*pulse;
          float sweep=exp(-abs(dot(p,vec2(.78,.49))-.64-.26*sin(phase+id*.48))*25.);
          if(layer>.5){
            float edge=clamp(rim,0.,1.);
            float silver=pow(edge,4.)*(.065+id*.24+sweep*.17+(1.-settle)*.12);
            vec3 facetColor=mix(tint,vec3(.79,.86,.94),.55);
            gl_FragColor=vec4(facetColor,protect*(silver+(1.-edge)*.08));
            return;
          }

          float gradient=clamp(.47+dot(delta,vec2(.85,-.74))+(id-.5)*.55,0.,1.);
          float pools=1.-smoothstep(.04,.68,length((p-center)*vec2(1.,.83)));
          vec3 glass=mix(tint,secondary,clamp(id+.14,0.,1.));
          vec3 base=spaceColor*(.79+pools*.38)+glass*(.041+gradient*.067+farSide*.027);
          base+=mix(glass,vec3(.65,.73,.81),.30)*sweep*(.012+id*.018+pulse*.009);
          base*=.73+.27*(1.-smoothstep(.30,.76,length(p-vec2(.51,.48))));

          if(hasText>.5){
            // A continuous flipped image directly below the focal plane.
            if(p.y>mirrorY-textSpan.y*.25){
              float water=(p.y-mirrorY)*27.;
              float ripple=sin(water*2.8-phase*1.7)*(.0014*pulse+.0011);
              vec2 reflected=vec2(p.x-center.x+ripple,(mirrorY-p.y)/.72)/textSpan+.5;
              float fade=1.-smoothstep(-.015,textSpan.y*.42,p.y-mirrorY);
              float ripples=.90+.10*sin(water*2.35-phase);
              float ink=lyric(reflected,.0018,true)*fade*ripples*(.43-id*.11);
              base=mix(base,mix(glass,paper,.61),ink);
            }

            // Each polygon uses its own reflected sightline and recession.
            float handed=id>.46?1.:-1.;
            float distanceFade=1.-smoothstep(.15,.59,length(surface.xy-center));
            vec2 pivot=surface.xy+vec2((id-.5)*.085,(id-.45)*.105);
            vec2 ray=p-pivot;
            vec2 view=vec2(handed*(ray.x+ray.y*(id-.51)*.82),
                           -ray.y+ray.x*(id-.48)*.49+tilt*ray.x*.08);
            float recession=.30+id*.31+distanceFade*.18+depth*.09;
            vec2 reflected=view/(textSpan*recession)+.5;
            float ink=lyric(reflected,.002+farSide*.003,true)*protect;
            float scatter=ink*(.095+distanceFade*.18+(1.-farSide)*.11);
            base=mix(base,mix(glass,paper,.53),scatter);
            if(farSide>.44&&distance(p,center)>.19){
              float echo=lyric((view+vec2((id-.48)*.048,.056))/(textSpan*recession*.59)+.5,.006,true);
              base=mix(base,mix(glass,paper,.47),echo*protect*.076);
            }

            // Unreflected text is sampled cleanly on a stationary focal plane.
            float hero=lyric((p-center)/textSpan+.5,0.,false);
            base=mix(base,paper,hero*mix(.88,1.,exchange));
          }
          gl_FragColor=vec4(base,1.);
        }`;
      this.program=F.WebGLWorld.prototype.program.call({gl},vertex,fragment);
      this.buffer=gl.createBuffer();
      this.loc={};
      for(const key of ['position','facet','bevel'])this.loc[key]=gl.getAttribLocation(this.program,key);
      for(const key of ['image','previousImage','center','textSpan','tint','secondary','paper','spaceColor','phase','pulse','exchange','settle','depth','mirrorY','layer','hasText']){
        this.loc[key]=gl.getUniformLocation(this.program,key);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
      for(const [name,size,offset] of [['position',2,0],['facet',4,8],['bevel',1,24]]){
        gl.enableVertexAttribArray(this.loc[name]);gl.vertexAttribPointer(this.loc[name],size,gl.FLOAT,false,28,offset);
      }
      this.blank=gl.createTexture();
      this.bindTexture(this.blank,0);
      this.textureParameters();
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      this.geometryKey='';
    }

    anchor(index) { return mirrorSites[index]; }

    prepareScene(state) {
      const {width:w,height:h}=state,key=w+':'+h+':'+!!state.preview;
      if(key===this.geometryKey)return;
      const ratio=F.clamp(w/h,.72,1.55)**2;
      const sites=mirrorSites.map((_,i)=>this.anchor(i)).filter((_,i)=>!state.preview||i%4!==0||i===16);
      const panels=[],seams=[],random=F.random(36073);
      for(const [x,y] of sites){
        const facet=[x,y,random(),random()];
        let polygon=[[0,0],[1,0],[1,1],[0,1]];
        for(const [otherX,otherY] of sites){
          if(otherX===x&&otherY===y)continue;
          polygon=cutPolygon(polygon,[(otherX-x)*ratio,otherY-y],
            ((otherX**2-x**2)*ratio+otherY**2-y**2)/2);
        }
        if(polygon.length<3)continue;
        const vertex=(target,point,rim=0)=>target.push(...point,...facet,rim);
        for(let i=1;i<polygon.length-1;i++){
          vertex(panels,polygon[0]);vertex(panels,polygon[i]);vertex(panels,polygon[i+1]);
        }
        for(let i=0;i<polygon.length;i++){
          const a=polygon[i],b=polygon[(i+1)%polygon.length];
          if((a[0]===b[0]&&(a[0]===0||a[0]===1))||(a[1]===b[1]&&(a[1]===0||a[1]===1)))continue;
          const dx=(b[0]-a[0])*w,dy=(b[1]-a[1])*h,length=Math.hypot(dx,dy);
          if(length<1)continue;
          const bevel=1.10+facet[2]*1.65,ox=-dy/length*bevel/w,oy=dx/length*bevel/h;
          const innerA=[a[0]+ox,a[1]+oy],innerB=[b[0]+ox,b[1]+oy];
          vertex(seams,a,1);vertex(seams,b,1);vertex(seams,innerA);
          vertex(seams,innerA);vertex(seams,b,1);vertex(seams,innerB);
        }
      }
      const gl=this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...panels,...seams]),gl.STATIC_DRAW);
      this.panelVertices=panels.length/7;this.seamVertices=seams.length/7;this.geometryKey=key;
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
      this.prepareScene(state);
      this.lastIndex=runtime.visualLineIndex??runtime.activeLineIndex;

      const entry=line?this.prepareText(line,state,dpr):null;
      const snap=state.reduced||state.seek||!entry;
      if(entry!==this.activeEntry){
        this.previousEntry=snap||this.textKey!==entry.key?null:this.activeEntry;
        this.activeEntry=entry;this.textKey=entry?.key;this.entered=state.now;
      }
      if(snap)this.previousEntry=null;
      const elapsed=state.now-(this.entered??-Infinity);
      const t=snap?1:F.clamp(elapsed/375),exchange=t*t*(3-2*t);
      if(t===1)this.previousEntry=null;
      const upcoming=runtime.upcomingLine;
      if(state.playerUI.showText&&!state.preview&&!state.seek&&F.shouldPreheatLine(upcoming,runtime.time)){
        this.drawText(upcoming,this.prepareText(upcoming,state,dpr),state,false);
      }
      if(entry)this.drawText(line,entry,state,!!line.words.length&&!state.reduced);

      gl.viewport(0,0,w,h);gl.useProgram(this.program);
      const {primary,accent,secondary,canvas}=F.lyricPalette(state.theme);
      gl.uniform3f(this.loc.tint,...primary.map((value,i)=>F.lerp(value,accent[i],.46)/255));
      gl.uniform3f(this.loc.secondary,...secondary.map(value=>value/255));
      gl.uniform3f(this.loc.spaceColor,...[12,16,23].map((value,i)=>(value+canvas[i]*.25)/255));
      gl.uniform3f(this.loc.paper,.949,.963,.979);
      gl.uniform1f(this.loc.phase,state.reduced?0:((runtime.time||0)*.51)%(Math.PI*2));
      gl.uniform1f(this.loc.pulse,state.reduced||state.preview?0:F.stagePulse(state)*.72+.16);
      gl.uniform1f(this.loc.depth,(state.settings.depth??1)/2.5);
      gl.uniform1f(this.loc.exchange,this.previousEntry?exchange:1);
      gl.uniform1f(this.loc.settle,exchange);
      gl.uniform1f(this.loc.hasText,entry?1:0);
      gl.uniform2f(this.loc.center,...focus);
      gl.uniform2f(this.loc.textSpan,.91,.27);
      const inkHeight=entry?(entry.layout.size+(entry.layout.rows.length-1)*entry.layout.lineHeight)/h:0;
      gl.uniform1f(this.loc.mirrorY,focus[1]+inkHeight*.86+.025);
      this.bindTexture(entry?.texture||this.blank,0);gl.uniform1i(this.loc.image,0);
      this.bindTexture(this.previousEntry?.texture||this.blank,1);gl.uniform1i(this.loc.previousImage,1);
      gl.disable(gl.BLEND);gl.uniform1f(this.loc.layer,0);
      gl.drawArrays(gl.TRIANGLES,0,this.panelVertices);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(this.loc.layer,1);
      gl.drawArrays(gl.TRIANGLES,this.panelVertices,this.seamVertices);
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
