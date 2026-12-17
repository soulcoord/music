(() => {
  const F = Folia;
  class LumiereVisualizer {
    constructor(root) {
      this.root = root; root.className = 'lumiere-lighting'; this.nodes = []; this.key = '';
      this.canvas = F.el('canvas', { 'aria-label': '光束照明歌詞' }, root);
      this.mask = document.createElement('canvas'); this.maskContext = this.mask.getContext('2d'); this.art = document.createElement('canvas');
      this.fallback = F.el('div', { class: 'lighting-fallback' }, root);
      this.gl = this.canvas.getContext('webgl', { alpha: true, antialias: false });
      this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.key = ''; this.init(); });
      if (this.gl) this.init();
    }
    init() {
      const gl = this.gl;
      const vertex = 'attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}';
      const fragment = `precision mediump float;varying vec2 uv;uniform sampler2D lyrics;uniform sampler2D previousLyrics;uniform float lineMix;uniform sampler2D art;uniform vec2 target[12];uniform float count,time,power,smoke,aspect,showText,detail;uniform vec3 lightColor;uniform vec3 bodyColor;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
        void main(){
          float mist=.42;
          if(detail>.5)mist=noise(uv*8.+vec2(time*.028,0.))*.55+noise(uv*31.-time*.012)*.45;
          vec3 shafts=vec3(0.);
          vec3 pearl=mix(lightColor,vec3(1.),.44);
          vec3 tint=mix(lightColor,bodyColor,.22);
          for(int i=0;i<3;i++){
            if(float(i)>=count)break;
            vec2 t=target[i];
            float dy=uv.y-t.y,z=clamp(dy/max(.01,1.-t.y),0.,1.);
            float swing=.024*sin(time*.45+float(i));
            float center=mix(t.x,.48+(float(i)-1.)*.13+swing,z);
            float width=(.026+.072*(1.-z))*min(1.,aspect*1.24);
            float d=(uv.x-center)*aspect;
            float beam=d/width;
            float cutoff=smoothstep(-.09,.06,dy);
            shafts+=mix(tint,pearl,z)*exp(-beam*beam)*(.30+mist*.36*smoke)*cutoff;
            shafts+=pearl*exp(-abs(d)*23.-abs(dy)*58.)*.20;
          }
          float text=mix(texture2D(previousLyrics,uv).a,texture2D(lyrics,uv).a,lineMix);
          float edge=detail>.5?texture2D(art,uv).r:0.;
          vec3 base=vec3(.017)+tint*(.037+mist*.045*smoke+edge*.026);
          vec3 haze=shafts*power/(1.+.4*count);
          float ink=showText*text;
          gl_FragColor=vec4((base+haze/(1.+haze))*(1.-ink*.65)+mix(bodyColor,vec3(1.),.48)*ink,1.);
        }`;
      this.program = F.WebGLWorld.prototype.program.call({ gl }, vertex, fragment); this.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
      this.loc={position:gl.getAttribLocation(this.program,'position')};
      for(const name of ['target[0]','count','time','power','detail','smoke','aspect','showText','lightColor','bodyColor','lyrics','previousLyrics','lineMix','art'])this.loc[name]=gl.getUniformLocation(this.program,name);
      this.targetValues=new Float32Array(24);this.focus=null;this.lightColor=new Float32Array(3);this.bodyColor=new Float32Array(3);
      this.entries=new Map();this.uploaded=new Map();this.activeEntry=null;this.previousEntry=null;
      this.texture=gl.createTexture();this.edge=gl.createTexture();this.artRevision=-1;
      const blank=document.createElement('canvas');blank.width=blank.height=1;this.upload(this.texture,blank,0);
    }
    upload(texture, canvas, unit) {
      const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture);
      const dimensions=canvas.width+'x'+canvas.height,allocated=this.uploaded.get(texture);
      if(allocated!==dimensions){
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);this.uploaded.set(texture,dimensions);
      }else{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);}
    }
    prepare(line,state){
      const ratio=state.width/state.height, limit=state.preview?640:1120;
      const w=Math.max(1,Math.round(limit*Math.min(1,ratio))),h=Math.max(1,Math.round(w/ratio)),typo=state.playerUI.typography;
      const size=Math.min(72,Math.max(36,state.width*.06))*w/state.width*typo.lyricScale*state.settings.lyricScale;
      const key=[state.revision,line?.start,line?.text,w,h,size,typo.font,typo.weight].join('|');
      if(this.entries.has(key))return this.entries.get(key);
      const options={width:w*.84,height:h*.48,size,font:F.lyricFonts[typo.font],weight:typo.weight};
      const prepared=line?F.prepareTimedText(this.maskContext,line,options):null;
      const entry={key,line,w,h,texture:this.gl.createTexture(),prepared,staticText:null,
        samples:new Uint8Array(prepared?.uniform?Math.min(1,prepared.glyphs.length):prepared?.glyphs.length||0).fill(255), anchors:[]};
      for(const glyph of prepared?.glyphs||[]){
        let anchor=entry.anchors[glyph.wordIndex];
        if(!anchor){
          anchor=entry.anchors[glyph.wordIndex]={word:glyph.word,x:0,y:0,count:0};
        }
        anchor.x+=.5+(glyph.x+glyph.advance*.5-glyph.rowWidth*.5)/w;
        anchor.y+=.59-glyph.y/h;
        anchor.count++;
      }
      for(const anchor of entry.anchors){anchor.x/=anchor.count;anchor.y/=anchor.count;}
      this.entries.set(key,entry);
      for(const [id,item] of this.entries){
        if(this.entries.size<=4)break;
        if(item===entry||item===this.activeEntry||item===this.previousEntry)continue;
        this.gl.deleteTexture(item.texture);this.uploaded.delete(item.texture);this.entries.delete(id);
      }
      return entry;
    }
    raster(state,entry,rest=false){
      const time=state.lyricRuntime.time,staticText=!!(state.reduced||rest||!entry.line),steps=state.preview?8:16;
      const changed=!staticText&&F.sampleTimedText(entry.prepared,time,entry.samples,steps,.61);
      if(!changed&&staticText===entry.staticText)return;
      entry.staticText=staticText;
      const {w,h,line,prepared}=entry,canvas=this.mask,c=this.maskContext;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      c.clearRect(0,0,w,h);
      if(line)F.drawTimedText(c,line,time,{x:w*.5,y:h*.41,prepared,timed:!staticText,
        color:'#fff',glowBlur:0,samples:entry.samples,steps});
      this.upload(entry.texture,canvas,0);
    }
    update(state) {
      const line = state.lyricRuntime.activeLine, gl = this.gl;
      this.fallback.hidden = !!gl && !this.lost;
      if(!gl||this.lost){
        const text=state.playerUI.showText?line?.text||'':'';
        if(this.fallback.textContent!==text)this.fallback.textContent=text;
        return;
      }
      if(!state.width||!state.height)return;
      const entry=this.prepare(line,state),snap=state.seek||state.reduced;
      if(entry!==this.activeEntry){
        this.previousEntry=snap?null:this.activeEntry;this.activeEntry=entry;this.entered=state.now;this.key=entry.key;
      }
      if(snap)this.previousEntry=null;
      this.raster(state,entry);
      const duration=F.renderHints(line).enterDuration*1000;
      const t=this.previousEntry&&duration?F.clamp((state.now-this.entered)/duration):1;
      const blend=t*t*(3-2*t);
      if(t===1)this.previousEntry=null;
      const upcoming=state.lyricRuntime.upcomingLine;
      if(state.playerUI.showText&&!state.preview&&!state.seek&&F.shouldPreheatLine(upcoming,state.lyricRuntime.time))this.raster(state,this.prepare(upcoming,state),true);
      const artRevision=state.preview?-1:F.artwork?.revision??-1;
      if (this.artRevision !== artRevision || !this.uploaded.has(this.edge)) {
        this.artRevision=artRevision;this.art.width=this.art.height=96;const c=this.art.getContext('2d',{willReadFrequently:true});
        if(artRevision>=0)F.artwork.draw(c,0,0,96,96);
        const data=c.getImageData(0,0,96,96),source=new Uint8ClampedArray(data.data);
        for(let y=1;y<95;y++)for(let x=1;x<95;x++){
          const i=(y*96+x)*4;
          data.data[i]=Math.min(255,Math.abs(source[i+4]-source[i-4])+Math.abs(source[i+384]-source[i-384]));
        }
        c.putImageData(data,0,0);this.upload(this.edge,this.art,1);
      }
      const dpr=F.lyricDpr(state,1.25),w=Math.round(state.width*dpr),h=Math.round(state.height*dpr);
      if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
      gl.viewport(0,0,w,h);gl.useProgram(this.program);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
      const position=this.loc.position;gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);

      const time=state.lyricRuntime.time;
      let x=.5,y=.59;
      for(const anchor of entry.anchors){
        x=anchor.x;y=anchor.y;
        if(time<anchor.word.end)break;
      }
      if(!this.focus||snap)this.focus={x,y};
      else {
        const follow=1-Math.exp(-(state.dt||.016)*8);
        this.focus.x=F.lerp(this.focus.x,x,follow);this.focus.y=F.lerp(this.focus.y,y,follow);
      }
      const targets=this.targetValues,count=state.preview||state.reduced?1:3;
      for(let i=0;i<count;i++){
        targets[i*2]=F.clamp(this.focus.x+(i-(count-1)*.5)*.105,.08,.92);
        targets[i*2+1]=this.focus.y+(i===1?0:.025);
      }
      gl.uniform2fv(this.loc['target[0]'], targets);
      for (const [key, value] of Object.entries({ count, time: state.reduced ? 0 : state.time, power: (.88 + (state.preview ? 0 : F.stagePulse(state)*.24 + Math.sin((state.reduced?0:state.time)*1.15)*.08)) * state.settings.light, detail: Number(!state.preview), smoke: state.settings.smoke ?? 1, aspect: state.width / state.height, showText: Number(state.playerUI.showText) })) gl.uniform1f(this.loc[key], value);
      const palette=F.lyricPalette(state.theme);
      for (const [key,value] of [['lightColor',palette.accent],['bodyColor',palette.lyricActive]]){const target=key==='lightColor'?this.lightColor:this.bodyColor;for(let i=0;i<3;i++)target[i]=value[i]/255;gl.uniform3fv(this.loc[key],target);}
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, entry.texture); gl.uniform1i(this.loc.lyrics, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.edge); gl.uniform1i(this.loc.art, 1); gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.previousEntry?.texture||this.texture);gl.uniform1i(this.loc.previousLyrics,2);gl.uniform1f(this.loc.lineMix,blend);gl.drawArrays(gl.TRIANGLES,0,6);
    }
    dispose() { const gl = this.gl; if (gl) { for(const entry of this.entries?.values()||[])gl.deleteTexture(entry.texture);gl.deleteTexture(this.texture); gl.deleteTexture(this.edge); gl.deleteBuffer(this.buffer); gl.deleteProgram(this.program); gl.getExtension('WEBGL_lose_context')?.loseContext(); } this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('lumiere', LumiereVisualizer);
})();
