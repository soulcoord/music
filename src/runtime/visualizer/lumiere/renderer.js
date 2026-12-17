(() => {
  const F = Folia;
  const ivory = [248, 229, 187];
  const displayFont = 'Georgia, "Noto Serif TC", "PMingLiU", serif';
  const tokenPattern = /\p{Script=Han}[\uFE0E\uFE0F]?|[\p{Script=Latin}\p{N}]+(?:['’\u2010-][\p{Script=Latin}\p{N}]+)*|[^\s]/gu;

  function lyricTokens(line) {
    const spans = [];
    let cursor = 0;
    for (const word of line.words || []) {
      const start = line.text.indexOf(word.text, cursor);
      if (start < 0) continue;
      cursor = start + word.text.length;
      spans.push({ start, end: cursor, word });
    }
    const tokens = [];
    for (const match of line.text.matchAll(tokenPattern)) {
      if (/^\p{P}$/u.test(match[0]) && tokens.length && match.index === tokens.at(-1).end) {
        tokens.at(-1).text += match[0];
        tokens.at(-1).end+=match[0].length;
      } else tokens.push({ text: match[0], start: match.index, end: match.index + match[0].length });
    }
    return tokens.map(({text,start,end},i) => {
      const matches = spans.filter(span => span.start < end && span.end > start);
      const first = matches[0], last = matches.at(-1);
      const at = (span, pos) => F.lerp(span.word.start, span.word.end, F.clamp((pos-span.start)/(span.end-span.start)));
      return { text,
        start: first ? at(first,start) : F.lerp(line.start,line.end,i/tokens.length),
        end: last ? at(last,end) : F.lerp(line.start,line.end,(i+1)/tokens.length) };
    });
  }

  class LumiereVisualizer {
    constructor(root) {
      this.root = root; this.nodes = []; this.entries = new Map();
      root.className = 'lumiere-lighting';
      this.sky = F.el('canvas', { 'aria-hidden': 'true' }, root);
      this.canvas = F.el('canvas', { role: 'img', 'aria-label': '繪光歌詞' }, root);
      this.sky.style.mixBlendMode = this.canvas.style.mixBlendMode = 'normal';
      this.fallback = F.el('div', { class: 'lighting-fallback' }, root);
      this.context = this.canvas.getContext('2d');
      this.ghosts = document.createElement('canvas');
      this.gl = this.sky.getContext('webgl', { alpha: false, antialias: false, depth: false });
      this.sky.addEventListener('webglcontextlost', event => { event.preventDefault(); this.lost = true; });
      this.sky.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); });
      if (this.gl) this.init();
      this.star = this.makeStar();
      const random = F.random(129217);
      this.stars = Array.from({ length: 168 }, (_, i) => ({
        x: random(), y: random(), size: .45 + random() ** 2 * 1.7,
        brightness: .17 + random() * .55, phase: random()*Math.PI*2, glint: i % 9 === 0
      }));
    }

    init() {
      const gl = this.gl;
      const vertex = `attribute vec2 position;varying vec2 uv;
        void main(){uv=vec2(position.x,-position.y)*.5+.5;gl_Position=vec4(position,0.,1.);}`;
      const fragment = `precision mediump float;
        varying vec2 uv;
        uniform vec3 lightColor,spaceColor;
        uniform float phase,aspect,power,smoke;
        float gaussian(float x){return exp(-x*x);}
        void main(){
          float y=uv.y;
          float drift=sin(phase)*.012;
          float ray=uv.x-.125-y*.51-drift;
          float width=.019+y*.103;
          float focus=gaussian(ray/width);
          float reflected=gaussian((ray+y*.12+.018)/(width*1.35));
          float strands=.27*gaussian((ray+.023+y*.037)/(width*.25))
            +.17*gaussian((ray-.019-y*.02)/(width*.36));
          float mist=.69+.15*sin(uv.x*13.+y*19.-phase)
            +.09*sin(uv.x*37.-y*17.+phase);
          float falloff=1./(1.+y*3.6);
          float veil=gaussian((ray+.047)/(width*2.8))*.064*smoke;
          vec2 p=(uv-vec2(.45,.46))*vec2(min(aspect,1.45),1.);
          vec3 base=spaceColor*(.83+.28*gaussian(length(p)*1.75));
          float radiance=((focus*.28+reflected*.074+strands)*mist*falloff*smoke+veil)*power;
          gl_FragColor=vec4(base+lightColor*radiance,1.);
        }`;
      this.program = F.WebGLWorld.prototype.program.call({ gl }, vertex, fragment);
      this.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(this.program,'position');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
      this.loc = Object.fromEntries(['lightColor','spaceColor','phase','aspect','power','smoke']
        .map(name => [name,gl.getUniformLocation(this.program,name)]));
      this.skyKey = '';
    }

    makeStar() {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = 64;
      const c = sprite.getContext('2d');
      const halo = c.createRadialGradient(32,32,0,32,32,24);
      halo.addColorStop(0,'#fff5d7aa'); halo.addColorStop(.22,'#fff0c63d'); halo.addColorStop(1,'#fff0c600');
      c.fillStyle=halo;c.fillRect(0,0,64,64);
      c.fillStyle='#fff8e5';
      c.beginPath();
      c.moveTo(32,3);c.quadraticCurveTo(32.5,30,55,32);
      c.quadraticCurveTo(33,33,32,61);c.quadraticCurveTo(31,33,9,32);
      c.quadraticCurveTo(31.5,30,32,3);c.fill();
      return sprite;
    }

    makeToken(token, font, weight, scale) {
      const sprite = document.createElement('canvas');
      const size = token.size, w = Math.ceil(token.width+size*.9), h = Math.ceil(size*1.82);
      sprite.width = Math.ceil(w*scale); sprite.height = Math.ceil(h*scale);
      const c = sprite.getContext('2d');
      c.setTransform(scale,0,0,scale,0,0);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${weight} ${size}px ${font}`;
      c.fillStyle='#fff6df';c.shadowColor='#ffe5a680';c.shadowBlur=size*.17*scale;
      c.fillText(token.text,w/2,h/2);
      c.shadowBlur=0;c.fillText(token.text,w/2,h/2);
      return { ...token, sprite, w, h };
    }

    prepare(line,state) {
      const {width:w,height:h} = state, typo = state.playerUI.typography;
      const scale=F.lyricDpr(state,1.35);
      const dpr=state.preview ? Math.min(scale,.85) : scale;
      const font = typo.font === 'system' ? displayFont : F.lyricFonts[typo.font] || displayFont;
      const weight = typo.weight || 600;
      const key = [state.revision,line.start,line.end,line.text,w,h,font,weight,typo.lyricScale,state.settings.lyricScale,dpr].join('|');
      if (this.entries.has(key)) return this.entries.get(key);
      const random = F.random(F.hash(line.text));
      const c = this.context;
      const tokens = lyricTokens(line).map(token => ({ ...token, depth: random(), tilt: (random()-.5)*.29, phase: random()*Math.PI*2 }));
      const usableWidth=w*.83, usableHeight=h*.29;
      let size=F.clamp(Math.min(w*.105,h*.089),20,74)*(typo.lyricScale||1)*(state.settings.lyricScale||1);
      let rows, gaps, rowHeight;
      for (let attempt=0;attempt<27;attempt++) {
        rows=[{ tokens:[], width:0 }];
        gaps=size*.38;rowHeight=size*1.42;
        let oversized=false;
        for (const token of tokens) {
          token.size=size*(.79+token.depth*.25);
          c.font=`${weight} ${token.size}px ${font}`;
          token.width=c.measureText(token.text).width;
          oversized ||= token.width>usableWidth;
          let row=rows.at(-1);
          if (row.tokens.length && row.width+gaps+token.width>usableWidth) {
            row={tokens:[],width:0};rows.push(row);
          }
          row.width+=(row.tokens.length?gaps:0)+token.width;
          row.tokens.push(token);
        }
        if (!oversized && rows.length*rowHeight<=usableHeight) break;
        size*=.88;
      }
      for (let i=rows.length-1;i>0;i--) {
        const left=rows[i-1],right=rows[i];
        while (left.tokens.length>1) {
          const token=left.tokens.at(-1), shift=token.width+gaps;
          if (right.width+shift>usableWidth||right.width+shift>=left.width) break;
          left.tokens.pop();right.tokens.unshift(token);
          left.width-=shift;right.width+=shift;
        }
      }
      const glyphs=rows.flatMap((row,rowIndex) => {
        let x=(w-row.width)/2;
        const center=h*.637+(rowIndex-(rows.length-1)/2)*rowHeight;
        return row.tokens.map((token,i) => {
          const glyph = this.makeToken(token,font,weight,dpr);
          glyph.x=x+token.width/2;
          glyph.y=center+(Math.sin(i*1.4+rowIndex*.8)*.39+(token.depth-.5)*.22)*size;
          glyph.row=rowIndex;
          x+=token.width+gaps;
          return glyph;
        });
      });
      const entry={ key, line, glyphs, size };
      this.entries.set(key,entry);
      if (this.entries.size>4) this.entries.delete(this.entries.keys().next().value);
      return entry;
    }

    raster(state, line, dpr) {
      const {width:w,height:h} = state, runtime=state.lyricRuntime;
      const index=runtime.visualLineIndex??runtime.activeLineIndex;
      const neighbors=[state.lines[index-1],line,state.lines[index+1]].map(item=>F.graphemes(item?.text || '').filter(s=>/\p{L}/u.test(s)));
      const key = [w,h,dpr,state.revision,...neighbors.map(chars=>chars.join(''))].join('|');
      if (key===this.ghostKey) return;
      this.ghostKey=key;
      const canvas=this.ghosts, c=canvas.getContext('2d');
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      c.setTransform(dpr,0,0,dpr,0,0);c.textAlign='center';c.textBaseline='middle';
      const outlines=[
        [.065,.12,.38,-.31,1,0,.19],[.24,.25,.36,.21,1,2,.25],
        [.36,.12,.22,-.16,0,1,.11],[.43,.31,.29,-.34,2,1,.18],
        [.76,.175,.18,.24,0,3,.095],[.88,.43,.24,.28,2,3,.12],
        [.12,.79,.15,-.31,0,0,.11],[.81,.84,.14,.24,2,2,.11]
      ];
      for (const [x,y,size,tilt,source,offset,alpha] of outlines) {
        const chars=neighbors[source].length ? neighbors[source] : neighbors[1];
        if (!chars.length) continue;
        c.save();c.translate(w*x,h*y);c.rotate(tilt);
        const px=Math.min(w*(w<h?.51:.28),h*size);
        c.font=`500 ${px}px ${displayFont}`;
        c.lineWidth=Math.max(.7,px*.008);
        c.strokeStyle=F.rgb(ivory,alpha);
        c.strokeText(chars[offset%chars.length],0,0);c.restore();
      }
    }

    drawSky(state, phase, pulse) {
      const gl=this.gl, {width:w,height:h}=state;
      const ratio=Math.min(state.preview?.6:1,720/w,490/h);
      const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio));
      if(this.sky.width!==width||this.sky.height!==height){this.sky.width=width;this.sky.height=height;}
      const {accent,canvas}=F.lyricPalette(state.theme);
      const light=state.settings.light??1, smoke=state.settings.smoke??1;
      const key=[width,height,phase,pulse,light,smoke,...accent,...canvas].join('|');
      if (key===this.skyKey) return;
      this.skyKey=key;
      gl.viewport(0,0,width,height);gl.useProgram(this.program);
      gl.uniform3f(this.loc.lightColor,...ivory.map((channel,i)=>F.lerp(channel,accent[i],.25)/255));
      gl.uniform3f(this.loc.spaceColor,...[9,11,19].map((channel,i)=>(channel+canvas[i]*.085+accent[i]*.015)/255));
      gl.uniform1f(this.loc.phase,phase);gl.uniform1f(this.loc.aspect,w/h);
      gl.uniform1f(this.loc.power,light*(.79+pulse*.27));gl.uniform1f(this.loc.smoke,.42+smoke*.58);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }

    drawStars(c,state,time) {
      const {width:w,height:h}=state, count=state.preview?76:this.stars.length;
      c.fillStyle='#fff5dd';
      for (let i=0;i<count;i++) {
        const star=this.stars[i];
        const twinkle=.62+.38*Math.sin(star.phase+time*(.69+i%5*.16));
        const x=star.x*w,y=star.y*h,sz=star.size;
        c.globalAlpha=(.30+twinkle*.70)*star.brightness*(star.y>.51&&star.y<.77?.65:1);
        if (star.glint) {
          const span=7+sz*8;
          c.drawImage(this.star,x-span/2,y-span/2,span,span);
        } else c.fillRect(x,y,sz,sz);
      }
      c.globalAlpha=1;
    }

    drawLyrics(c,entry,state,time,pulse,opacity) {
      const clock=state.lyricRuntime.time;
      const points=entry.glyphs.map(glyph=>{
        const sway=state.reduced?0:Math.sin(time*.81+glyph.phase);
        const duration=Math.max(.04,glyph.end-glyph.start);
        const progress=F.clamp((clock-glyph.start)/duration);
        const sung=clock>=glyph.start;
        const arrival=sung ? F.clamp((clock-glyph.start)/Math.min(.145,duration*.48)) : 0;
        const active=state.reduced?0:arrival*(1-F.clamp((progress-.62)/.38));
        return { glyph, x:glyph.x+sway*1.6, y:glyph.y+sway*(1.3+2*glyph.depth),
          tilt:glyph.tilt+sway*.029, active, sung };
      });
      c.lineWidth=.7;
      for (let i=1;i<points.length;i++) {
        const a=points[i-1],b=points[i];
        if (a.glyph.row!==b.glyph.row) continue;
        const dx=b.x-a.x, sway=state.reduced?0:Math.sin(time*.73+i)*5;
        for (let strand=0;strand<(state.preview?1:2);strand++) {
          const bend=(i%2?1:-1)*(entry.size*(.62+strand*.40)+sway+pulse*5);
          c.strokeStyle=F.rgb(ivory,opacity*(strand?.12:.26));
          c.beginPath();c.moveTo(a.x,a.y+entry.size*.24);
          c.bezierCurveTo(a.x+dx*.06,a.y+bend,b.x-dx*.17,b.y-bend*.48,b.x,b.y+entry.size*.22);c.stroke();
        }
      }
      for (const {glyph,x,y,tilt,active,sung} of points) {
        const {sprite,w,h,depth}=glyph;
        c.save();c.translate(x,y);c.rotate(tilt);
        c.globalAlpha=opacity*(state.reduced?.92:(sung?.81:.56)+active*.18+depth*.04);
        c.drawImage(sprite,-w/2,-h/2,w,h);c.restore();
        if (active>.32 && !state.preview) {
          const span=entry.size*(.29+active*.29);
          c.globalAlpha=opacity*active*.88;
          c.drawImage(this.star,x+glyph.width*.34-span/2,y-glyph.size*.31-span/2,span,span);
        }
      }
      c.globalAlpha=1;
    }

    update(state) {
      const runtime=state.lyricRuntime;
      const line=runtime.activeLine||runtime.renderLine||runtime.recentCompletedLine;
      const label=state.playerUI.showText?line?.text||'':'';
      if (label!==this.label) {
        this.label=label;this.canvas.setAttribute('aria-label',label||'繪光星空');
      }
      const available=!!this.context&&!!this.gl&&!this.lost;
      this.fallback.hidden=available;
      if (!this.fallback.hidden && this.fallback.textContent!==label) this.fallback.textContent=label;
      if (!available||!state.width||!state.height) {
        this.canvas.hidden=true;this.sky.hidden=true;return;
      }
      this.canvas.hidden=false;this.sky.hidden=false;
      const {width:w,height:h}=state, cap=F.lyricDpr(state,1.35), dpr=state.preview?Math.min(cap,.85):cap;
      const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
      if (this.canvas.width!==width||this.canvas.height!==height) { this.canvas.width=width;this.canvas.height=height; }
      const entry=label?this.prepare(line,state):null;
      if (entry!==this.activeEntry) { this.activeEntry=entry;this.entered=state.now; }
      const upcoming=runtime.upcomingLine;
      if (state.playerUI.showText&&!state.preview&&!state.seek&&F.shouldPreheatLine(upcoming,runtime.time)) this.prepare(upcoming,state);
      const time=state.reduced?0:runtime.time,pulse=state.preview?0:F.stagePulse(state);
      this.drawSky(state,(time*.22)%(Math.PI*2),pulse);
      const c=this.context;
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
      this.drawStars(c,state,time);
      if (entry) {
        this.raster(state,line,Math.min(dpr,1));
        const drift=state.reduced?0:Math.sin(time*.24);
        c.drawImage(this.ghosts,drift*7,-drift*4,w,h);
        const opacity=state.reduced||state.seek ? 1 : .82+.18*F.clamp((state.now-this.entered)/280);
        this.drawLyrics(c,entry,state,time,pulse,opacity);
      }
    }

    dispose() {
      if (this.gl) { this.gl.deleteBuffer(this.buffer);this.gl.deleteProgram(this.program);this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
      this.entries.clear();this.root.replaceChildren();
    }
  }
  F.visualizerRenderers.set('lumiere',LumiereVisualizer);
})();
