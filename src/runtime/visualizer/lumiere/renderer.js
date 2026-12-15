(() => {
  const F = Folia;
  class LumiereVisualizer {
    constructor(root) {
      this.root = root; root.className = 'lumiere-lighting'; this.nodes = []; this.key = '';
      this.canvas = F.el('canvas', { 'aria-label': '光束照明歌詞' }, root);
      this.mask = document.createElement('canvas'); this.art = document.createElement('canvas');
      this.fallback = F.el('div', { class: 'lighting-fallback' }, root);
      this.gl = this.canvas.getContext('webgl', { alpha: true, antialias: false });
      this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.key = ''; this.init(); });
      if (this.gl) this.init();
    }
    init() {
      const gl = this.gl;
      const vertex = 'attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}';
      const fragment = `precision mediump float;varying vec2 uv;uniform sampler2D lyrics;uniform sampler2D previousLyrics;uniform float lineMix;uniform sampler2D art;uniform vec2 target[12];uniform float count,time,power,smoke,aspect,showText;uniform vec3 lightColor;uniform vec3 bodyColor;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
        void main(){
          float mist=noise(uv*7.+vec2(time*.045,0.))*.65+noise(uv*24.-time*.018)*.35;
          vec3 shafts=vec3(0.);
          vec3 pearl=mix(vec3(1.,.84,.54),lightColor,.24);
          vec3 ice=mix(vec3(.21,.67,1.),lightColor,.22);
          for(int i=0;i<12;i++){
            if(float(i)>=count)break;
            vec2 t=target[i];
            float dy=uv.y-t.y;
            float z=clamp(dy/max(.01,1.-t.y),0.,1.);
            float swing=.06*sin(time*.48+float(i));
            float center=mix(t.x,.5+swing,z);
            float width=(.019+.097*(1.-z))*min(1.,aspect*1.24);
            float d=(uv.x-center)*aspect;
            float k=aspect*.28*z;
            float left=(d+k)/width,right=(d-k)/width;
            float lens=exp(-abs(d)*16.-abs(dy)*42.);
            float cutoff=smoothstep(-.24,.04,dy);
            shafts+=(ice*exp(-left*left)+pearl*exp(-right*right))*(.23+mist*.74)*cutoff;
            shafts+=pearl*lens*.72;
          }
          vec4 text=mix(texture2D(previousLyrics,uv),texture2D(lyrics,uv),lineMix);
          float glow=0.;
          for(int i=0;i<8;i++){
            float angle=float(i)*.7854;
            vec2 d=vec2(cos(angle)/aspect,sin(angle))*.009;
            vec4 sample=texture2D(lyrics,uv+d);glow+=sample.a*sample.r*.055;
          }
          vec2 cell=uv*vec2(aspect,1.)*64.+vec2(time*.44,time*.8);
          float dust=smoothstep(.89,.99,hash(floor(cell)))*(1.-smoothstep(.0,.11,length(fract(cell)-.5)));
          float edge=texture2D(art,uv).r;
          vec3 base=vec3(.022,.032,.082)+ice*(mist*.12*smoke+edge*.04);
          vec3 haze=shafts*(power*(.69+mist*.25*smoke+dust))/(1.+.3*count);
          vec3 paper=mix(bodyColor,vec3(1.),.6);
          vec3 letters=paper*text.a*(.34+.83*text.r)+pearl*glow;
          gl_FragColor=vec4(base+haze/(1.+haze*1.15)*(1.-.6*showText*exp(-abs(uv.y-.5)*18.))+letters*showText,1.);
        }`;
      this.program = F.WebGLWorld.prototype.program.call({ gl }, vertex, fragment); this.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
      this.loc={position:gl.getAttribLocation(this.program,'position')};
      for(const name of ['target[0]','count','time','power','smoke','aspect','showText','lightColor','bodyColor','lyrics','previousLyrics','lineMix','art'])this.loc[name]=gl.getUniformLocation(this.program,name);
      this.targetValues=new Float32Array(24);this.lightColor=new Float32Array(3);this.bodyColor=new Float32Array(3);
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
      const w=Math.min(1280,Math.round(1800*state.width/state.height)),h=Math.round(w*state.height/state.width),typo=state.playerUI.typography;
      const key=[state.revision,line?.start,line?.text,w,h,typo.font,typo.weight,typo.lyricScale,state.settings.lyricScale].join('|');
      if(this.entries.has(key))return this.entries.get(key);
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');
      const options={width:w*.84,height:h*.48,size:Math.min(72,Math.max(36,state.width*.06))*w/state.width*typo.lyricScale*state.settings.lyricScale,font:F.lyricFonts[typo.font],weight:typo.weight};
      const entry={key,line,canvas,texture:this.gl.createTexture(),targets:[],prepared:line?F.prepareTimedText(c,line,options):null,lastSample:''};
      this.entries.set(key,entry);this.raster(line,state,entry);
      for(const [id,item]of this.entries)if(this.entries.size>4&&item!==entry&&item!==this.activeEntry&&item!==this.previousEntry){this.gl.deleteTexture(item.texture);this.uploaded.delete(item.texture);this.entries.delete(id);}
      return entry;
    }
    raster(line,state,entry){
      const time=state.lyricRuntime.time,sample=line?(time<line.start?'waiting':time>line.end+.6?'passed':Math.floor(time*30)):'empty';
      if(entry.lastSample===sample)return;entry.lastSample=sample;
      const c=entry.canvas.getContext('2d'),w=entry.canvas.width,h=entry.canvas.height;entry.targets.length=0;c.clearRect(0,0,w,h);
      if(line){
        const layout=entry.prepared;c.font=`${layout.weight} ${layout.size}px ${layout.font}`;c.textBaseline='middle';c.textAlign='left';
        for(const glyph of layout.glyphs){
          const value=F.graphemeGlow(glyph.window,time),status=F.resolveWordState(glyph.word,time),gray=Math.round(status==='waiting'?24:Math.min(255,122+value.glow*133));
          const x=(w-glyph.rowWidth)/2+glyph.x,y=h*.41+glyph.y;c.fillStyle=`rgb(${gray},${gray},${gray})`;c.fillText(glyph.text,x,y);
          if(status==='active'&&!entry.targets.some(target=>target.index===glyph.wordIndex))entry.targets.push({index:glyph.wordIndex,x:(x+glyph.advance/2)/w,y:1-y/h});
        }
      }
      this.upload(entry.texture,entry.canvas,0);
    }
    update(state) {
      const line = state.lyricRuntime.activeLine, gl = this.gl;
      this.fallback.hidden = !!gl && !this.lost; this.fallback.textContent = state.playerUI.showText ? line?.text || '' : '';
      if (!gl || this.lost) return;
      const entry=this.prepare(line,state);
      if(entry!==this.activeEntry){this.previousEntry=this.activeEntry;this.activeEntry=entry;this.entered=state.now;this.key=entry.key;}
      this.raster(line,state,entry);
      const transition=state.reduced?0:F.renderHints(line).enterDuration,blend=transition?F.clamp((state.now-this.entered)/(transition*1000)):1;
      if(this.previousEntry&&blend<1)this.raster(this.previousEntry.line,state,this.previousEntry);
      if(blend===1)this.previousEntry=null;
      if(F.shouldPreheatLine(state.lyricRuntime.upcomingLine,state.lyricRuntime.time))this.prepare(state.lyricRuntime.upcomingLine,state);
      if (this.artRevision !== F.artwork.revision) {
        this.artRevision = F.artwork.revision; this.art.width = this.art.height = 128; const c = this.art.getContext('2d', { willReadFrequently: true }); F.artwork.draw(c, 0, 0, 128, 128);
        const data = c.getImageData(0, 0, 128, 128), source = new Uint8ClampedArray(data.data);
        for (let y = 1; y < 127; y++) for (let x = 1; x < 127; x++) { const i = (y * 128 + x) * 4, value = Math.min(255, Math.abs(source[i + 4] - source[i - 4]) + Math.abs(source[i + 512] - source[i - 512])); data.data[i] = data.data[i + 1] = data.data[i + 2] = value; }
        c.putImageData(data, 0, 0); this.upload(this.edge, this.art, 1);
      }
      const dpr = Math.min(1.5, state.dpr || 1), w = Math.round(state.width * dpr), h = Math.round(state.height * dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.useProgram(this.program); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      const position = this.loc.position; gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      const targets = this.targetValues, lights = (entry.targets.length ? entry.targets : [{ x: .3 + Math.sin(state.reduced?0:state.time * .08) * .1, y: .6 }, { x: .7, y: .55 }]).slice(0, 12);
      targets.fill(0);lights.forEach((target, index) => { targets[index * 2] = target.x; targets[index * 2 + 1] = target.y; });
      gl.uniform2fv(this.loc['target[0]'], targets);
      for (const [key, value] of Object.entries({ count: lights.length, time: state.reduced ? 0 : state.time, power: (.86 + F.stagePulse(state)*.7) * state.settings.light, smoke: state.settings.smoke ?? 1, aspect: state.width / state.height, showText: Number(state.playerUI.showText) })) gl.uniform1f(this.loc[key], value);
      for (const [key,value] of [['lightColor',state.theme.glow],['bodyColor',state.theme.lyricActive]]){const target=key==='lightColor'?this.lightColor:this.bodyColor;for(let i=0;i<3;i++)target[i]=value[i]/255;gl.uniform3fv(this.loc[key],target);}
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, entry.texture); gl.uniform1i(this.loc.lyrics, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.edge); gl.uniform1i(this.loc.art, 1); gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.previousEntry?.texture||this.texture);gl.uniform1i(this.loc.previousLyrics,2);gl.uniform1f(this.loc.lineMix,blend);gl.drawArrays(gl.TRIANGLES,0,6);
    }
    dispose() { const gl = this.gl; if (gl) { for(const entry of this.entries?.values()||[])gl.deleteTexture(entry.texture);gl.deleteTexture(this.texture); gl.deleteTexture(this.edge); gl.deleteBuffer(this.buffer); gl.deleteProgram(this.program); gl.getExtension('WEBGL_lose_context')?.loseContext(); } this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('lumiere', LumiereVisualizer);
})();
