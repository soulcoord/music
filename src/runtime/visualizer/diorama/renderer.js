(() => {
  const F = Folia;
  class DioramaVisualizer {
    constructor(root) {
      this.root = root; this.nodes = []; this.key = ''; this.segments = []; this.camera = null; this.textures = new Map();
      root.className = 'diorama-world';
      this.canvas = F.el('canvas', { 'aria-label': '3D 歌詞走廊' }, root);
      this.raster = document.createElement('canvas'); this.context = this.raster.getContext('2d');
      this.gl = this.canvas.getContext('webgl', { alpha: true, antialias: false });
      this.fallback = F.el('div', { class: 'diorama-fallback' }, root);
      this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.fallback.hidden = false; });
      this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.textures.clear(); this.init(); });
      if (this.gl) this.init();
    }
    init() {
      const gl = this.gl;
      const vertex = `attribute vec3 position;attribute vec2 uv;
        uniform vec3 camera;uniform vec2 aim;uniform float aspect;uniform mediump float pulse;
        varying vec2 tex;varying float distance;
        void main(){
          vec3 p=position-camera;float a=aim.x,b=aim.y;
          float x=p.x*cos(a)-p.z*sin(a),z=p.x*sin(a)+p.z*cos(a);
          float y=p.y*cos(b)-z*sin(b);z=p.y*sin(b)+z*cos(b);
          gl_Position=vec4(x/aspect*1.7,y*1.7+.13*z,z-.16,z);
          tex=uv;distance=z;gl_PointSize=clamp(24./max(z,.1),1.,4.)*(1.+pulse);
        }`;
      const fragment = `precision mediump float;varying vec2 tex;varying float distance;
        uniform sampler2D image;uniform vec3 tint,secondary,bodyColor;uniform float textured,opacity,pulse,phase;
        void main(){
          float fog=exp(-max(0.,distance-4.)*.056);
          if(textured>.5){
            vec4 col=texture2D(image,tex);gl_FragColor=vec4(bodyColor,col.a*opacity*fog);
          }else{
            float shine=pow(.5+.5*cos(distance*.81-phase+tex.x),5.);
            vec3 ink=mix(tint,secondary,tex.y)*(.62+shine*.29);
            gl_FragColor=vec4(ink,opacity*fog*(.48+shine*.48+pulse*.35));
          }
        }`;
      this.program = F.WebGLWorld.prototype.program.call({ gl }, vertex, fragment);
      this.loc = { position: gl.getAttribLocation(this.program, 'position'), uv: gl.getAttribLocation(this.program, 'uv') };
      for (const name of ['camera','aim','aspect','image','tint','secondary','bodyColor','textured','opacity','pulse','phase']) this.loc[name] = gl.getUniformLocation(this.program, name);
      this.buffers = Object.fromEntries(['geometry','particles','lyrics'].map(name => [name,{handle:gl.createBuffer(),capacity:0,count:0}]));
      this.sceneCache = new Map(); this.boundBatch = null; this.available = true;
    }
    anchor(index, origin = [0, 0, 0]) { return [origin[0] + Math.sin(index * .63) * 1.8, Math.cos(index * .47) * .7, origin[2] + index * 7]; }
    uploadBatch(name, data, key) {
      const gl=this.gl,batch=this.buffers[name];if(batch.key===key)return;
      gl.bindBuffer(gl.ARRAY_BUFFER,batch.handle);
      if(!batch.capacity||batch.capacity<data.byteLength){batch.capacity=2**Math.ceil(Math.log2(Math.max(256,data.byteLength)));gl.bufferData(gl.ARRAY_BUFFER,batch.capacity,gl.DYNAMIC_DRAW);}
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data);batch.count=data.length/5;batch.key=key;this.boundBatch=null;
    }
    mesh(name, kind, texture, opacity, first=0, count=this.buffers[name].count) {
      const gl=this.gl;
      if(this.boundBatch!==name){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.buffers[name].handle);gl.enableVertexAttribArray(this.loc.position);gl.vertexAttribPointer(this.loc.position,3,gl.FLOAT,false,20,0);
        gl.enableVertexAttribArray(this.loc.uv);gl.vertexAttribPointer(this.loc.uv,2,gl.FLOAT,false,20,12);this.boundBatch=name;
      }
      gl.uniform1f(this.loc.textured,texture?1:0);gl.uniform1f(this.loc.opacity,opacity);
      if(texture){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);}gl.drawArrays(kind,first,count);
    }
    prepareScene(state,n) {
      const key=this.segments.map(segment=>segment.id).join('|')+':'+Math.floor(n)+':'+state.mobile+':'+Math.round(state.quality.count*10)+':'+state.preview+':'+state.reduced;
      if(this.sceneCache.has(key))return this.sceneCache.get(key);
      const geometry=[],particles=[],quads=[],draws=[];
      for(const segment of this.segments){
        for(let i=Math.max(0,Math.floor(n)-2);i<Math.floor(n)+15;i++){
          // Faceted portals share a vanishing point. Depth pulses run entirely on the GPU.
          const p=this.anchor(i,segment.origin),next=this.anchor(i+1,segment.origin);
          const vertex=(pos,n,k)=>{
            const a=n*Math.PI/6+k*.14;
            return [pos[0]+Math.cos(a)*(state.mobile?1.24:3.68),pos[1]+Math.sin(a)*2.1,pos[2],n*.32,n%2];
          };
          for(let j=0;j<12;j++){
            const a=vertex(p,j,i),b=vertex(p,(j+1)%12,i);
            geometry.push(...a,...b,...a,...vertex(next,j,i+1));
            if(j%2===0)geometry.push(...a,...vertex(next,j+1,i+1));
          }
          const random=F.random(F.hash(segment.id+i));for(let j=0;j<(!state.reduced&&!state.preview?8*state.quality.count:0);j++)particles.push(p[0]+(random()-.5)*10,(random()-.5)*6,p[2]+random()*7,0,0);
        }
        for(let i=Math.max(0,Math.floor(n)-1);i<Math.min(segment.lines.length,Math.floor(n)+7);i++){
          const p=this.anchor(i,segment.origin),rw=state.mobile?1.52:3.6,rh=rw/3,first=quads.length/5;
          for(const v of[[-rw,-rh,0,1],[rw,-rh,1,1],[-rw,rh,0,0],[-rw,rh,0,0],[rw,-rh,1,1],[rw,rh,1,0]])quads.push(p[0]+v[0],p[1]+v[1],p[2],v[2],v[3]);
          draws.push({segment,line:segment.lines[i],index:i,first});
        }
      }
      const scene={key,geometry:new Float32Array(geometry),particles:new Float32Array(particles),lyrics:new Float32Array(quads),draws};this.sceneCache.set(key,scene);
      if(this.sceneCache.size>3)this.sceneCache.delete(this.sceneCache.keys().next().value);return scene;
    }
    texture(line, state, segment, index, active) {
      const id=segment.id+':'+index,gl=this.gl,c=this.context,canvas=this.raster;
      const w=state.preview||state.mobile?768:1152,h=w/3,scale=w/1536;
      const typography=state.playerUI.typography;
      const key=[w,typography.font,typography.weight,typography.lyricScale,state.settings.lyricScale].join(':');
      let entry=this.textures.get(id);
      if(!entry){entry={texture:gl.createTexture()};this.textures.set(id,entry);}
      const layoutChanged=entry.key!==key;
      if(layoutChanged){
        entry.key=key;
        entry.layout=F.prepareTimedText(c,line,{width:1420*scale,height:440*scale,
          size:148*scale*typography.lyricScale*state.settings.lyricScale,font:F.lyricFonts[typography.font],weight:typography.weight});
        entry.samples=new Uint8Array(entry.layout.uniform?Math.min(1,entry.layout.glyphs.length):entry.layout.glyphs.length).fill(255);
      }
      const timed=active&&!state.reduced,steps=state.preview?6:12,time=state.lyricRuntime.time;
      const changed=timed&&F.sampleTimedText(entry.layout,time,entry.samples,steps,.67);
      if(layoutChanged||timed!==entry.timed||changed){
        entry.timed=timed;
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
        c.clearRect(0,0,w,h);
        F.drawTimedText(c,line,time,{x:w/2,y:h/2,prepared:entry.layout,timed,
          glowBlur:0,samples:entry.samples,steps});
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,entry.texture);
        if(entry.width!==w){
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);entry.width=w;
        }else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
      }
      entry.seen=state.now;return entry.texture;
    }
    update(state) {
      const line = state.lyricRuntime.activeLine, index = state.lyricRuntime.visualLineIndex ?? state.lyricRuntime.activeLineIndex, song = (state.track?.id || state.track?.title || 'preview') + ':' + state.revision;
      this.root.hidden = false;
      this.fallback.hidden = !!this.available && !this.lost;
      if (!this.gl || !this.available || this.lost) {
        const text=state.playerUI.showText?line?.text||state.track?.title||'':'';
        if(this.fallback.textContent!==text)this.fallback.textContent=text;
        return;
      }
      if(!state.width||!state.height)return;
      if (this.song !== song) {
        const origin = this.camera ? [this.camera[0] + 20, 0, this.camera[2] + 80] : [0, 0, 0];
        const segment = { id: song, origin, lines: state.lines, created: state.now };
        this.segments.push(segment); this.segments = this.segments.slice(-2); this.segment = segment; this.song = song;
        if (this.camera && !state.reduced) this.flight = { from: [...this.camera], started: state.now };
      }
      const n = state.hasLyrics ? Math.max(0,index) : state.time / 6;
      const at = this.anchor(n, this.segment.origin), target = [at[0], at[1] + .1, at[2] - 5.4 / (.7 + state.settings.depth * .3) + (state.lyricRuntime.visualProgress ?? state.lyricRuntime.progress) * .5];
      if (!this.camera || state.seek || state.reduced || Math.abs(n - (this.lastIndex ?? n)) > 3) {
        this.camera = [...target];
        if(this.flight){this.flight=null;this.segments=[this.segment];}
      }
      const dt = Math.min(.05, state.dt || .016), follow = 1 - Math.exp(-dt * 3.6);
      if (this.flight) {
        const t = F.clamp((state.now - this.flight.started) / 2200), eased = t * t * (3 - 2 * t);
        this.camera = target.map((value, axis) => F.lerp(this.flight.from[axis], value, eased) + (axis === 1 ? Math.sin(t * Math.PI) * 4 : 0));
        if (t >= 1) { this.flight = null; this.segments = [this.segment]; }
      } else this.camera = this.camera.map((value, axis) => F.lerp(value, target[axis], follow));
      this.lastIndex = n;
      const gl = this.gl, dpr = F.lyricDpr(state,1.3), w = Math.round(state.width * dpr), h = Math.round(state.height * dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(this.program);
      gl.uniform3fv(this.loc.camera, this.camera);
      gl.uniform1f(this.loc.pulse,F.stagePulse(state));
      gl.uniform1f(this.loc.phase,state.reduced?0:state.time*1.65);
      const distance = Math.max(.5, at[2] - this.camera[2]);
      gl.uniform2f(this.loc.aim, Math.atan2(at[0] - this.camera[0], distance), Math.atan2(at[1] - this.camera[1], distance));
      gl.uniform1f(this.loc.aspect, state.width / state.height); gl.uniform1i(this.loc.image, 0); const {accent,secondary,lyricActive}=F.lyricPalette(state.theme);
      gl.uniform3f(this.loc.tint,accent[0]/255,accent[1]/255,accent[2]/255);
      gl.uniform3f(this.loc.secondary,secondary[0]/255,secondary[1]/255,secondary[2]/255);
      gl.uniform3f(this.loc.bodyColor,lyricActive[0]/255,lyricActive[1]/255,lyricActive[2]/255);
      const scene=this.prepareScene(state,n);
      for(const name of ['geometry','particles','lyrics'])this.uploadBatch(name,scene[name],scene.key);
      this.mesh('geometry',gl.LINES,null,.60);if(scene.particles.length)this.mesh('particles',gl.POINTS,null,.72);
      if(state.playerUI.showText)for(const draw of scene.draws){
        const active=draw.segment===this.segment&&draw.index===index;
        this.mesh('lyrics',gl.TRIANGLES,this.texture(draw.line,state,draw.segment,draw.index,active),active?1:.18,draw.first,6);
      }
      if(state.playerUI.showText&&!state.preview&&!state.seek&&F.shouldPreheatLine(state.lyricRuntime.upcomingLine,state.lyricRuntime.time)){
        this.prepareScene(state,n+1);const next=state.lyricRuntime.upcomingLineIndex;
        if(next>=0)this.texture(state.lyricRuntime.upcomingLine,state,this.segment,next);
      }
      for (const [id, entry] of this.textures) if (state.now - entry.seen > 5000) { gl.deleteTexture(entry.texture); this.textures.delete(id); }
      this.key = song + ':' + index;
    }
    dispose() { const gl = this.gl; if (gl) { for (const entry of this.textures.values()) gl.deleteTexture(entry.texture); for(const batch of Object.values(this.buffers||{}))gl.deleteBuffer(batch.handle); gl.deleteProgram(this.program); gl.getExtension('WEBGL_lose_context')?.loseContext(); } this.root.replaceChildren(); }
  }
  Folia.visualizerRenderers.set('diorama', DioramaVisualizer);
})();
