from pathlib import Path
import re
ROOT=Path(__file__).resolve().parent.parent
p=ROOT/'src/core.js';s=p.read_text(encoding='utf-8')
s=re.sub(r"^.*\$\('themeToggle'\).*\n",'',s,flags=re.M)
s=s.replace("            $('fontSizeSlider').value = lrcSize;","            $('fontSizeSlider').value = lrcSize; Folia.store.set('lyricScale', Number(lrcSize)/1.8);")
p.write_text(s,encoding='utf-8')
p=ROOT/'src/library.js';s=p.read_text(encoding='utf-8');a=s.index('  function installButton()');b=s.index('  async function toggle(',a);s=s[:a]+s[b:];s=s.replace('build();installButton();','build();').replace('build();installButton()','build()');
s=re.sub(r'\s*<div class="bravais-face bravais-back">.*?</button></div>', '',s,flags=re.S)
s=re.sub(r"\s*view.querySelector\('#foliaLibraryGrid'\).addEventListener\('dblclick'.*?\);",'',s)
p.write_text(s,encoding='utf-8')
p=ROOT/'src/runtime/ui.js';s=p.read_text(encoding='utf-8')
s=s.replace('this.returnFocus=null;this.build();','this.returnFocus=null;this.gestures=new F.GestureManager();this.build();')
s=s.replace("&&document.activeElement.matches(':focus-visible')",'')
a=s.index("      this.timeline.addEventListener('pointerdown'");b=s.index("      this.timeline.addEventListener('keydown'",a)
s=s[:a]+"""      this.gestures.bind(this.timeline,{accept:()=>Number.isFinite(audio.duration)&&audio.duration>0,start:e=>{e.preventDefault();this.preview(at(e));},move:e=>this.preview(at(e)),end:()=>this.commitSeek(),cancel:()=>this.cancelSeek()});
"""+s[b:]
a=s.index('      let start=null,dial=false');b=s.index("      F.on('mode'",a)
s=s[:a]+"""      let dial=null;
      this.gestures.bind(this.runtime.layers.root,{
        accept:e=>!e.target.closest('button,input')&&!this.isOverlayOpen(),
        start:e=>{const g=F.GestureManager.dialGeometry(innerWidth,innerHeight,this.runtime.mode.values.dialSize||1,this.runtime.mobile),distance=Math.hypot(e.clientX-g.x,e.clientY-g.y);dial=this.runtime.mode.id==='clock'&&Number.isFinite(audio.duration)&&distance>g.radius*.42&&distance<g.radius*1.15?g:null;if(dial){e.preventDefault();this.preview(F.GestureManager.dialTime(e.clientX,e.clientY,audio.duration,dial));}},
        move:e=>{if(dial)this.preview(F.GestureManager.dialTime(e.clientX,e.clientY,audio.duration,dial));},
        end:(e,state)=>{if(dial){dial=null;this.commitSeek();return;}if(!state.drag||!this.runtime.mobile)return;this.suppressTap=performance.now()+400;const {dx,dy}=state;if(Math.abs(dx)>85&&Math.abs(dx)>Math.abs(dy)*1.6)changeTrack(dx<0?1:-1);else if(dy<-85&&Math.abs(dy)>Math.abs(dx)*1.5){if(state.y>innerHeight*.75)F.spaces.lattice(true);else this.lyricsFocus(true);}else if(dy>100)this.lyricsFocus(false);},
        longPress:()=>{if(this.runtime.mobile&&!dial)this.inspector(true);},cancel:()=>{dial=null;this.cancelSeek();}
      });
"""+s[b:]
a=s.index('    applyPreset(name)');b=s.index('    trapFocus(',a)
s=s[:a]+"""    applyPreset(name){const m=this.runtime.mode,values=m.presets[name];if(!values)return;for(const[k,s]of Object.entries(m.settings))m.values[k]=Math.round(clamp(values[k]??s.value,s.min,s.max)/s.step)*s.step;m.preset=name;store.set('preset.'+m.id,name);store.set('mode.'+m.id,m.values);this.renderInspector();}
    lyricsFocus(open){if(!this.lyricSheet){this.lyricSheet=el('section',{class:'folia-lyric-sheet',role:'dialog','aria-label':'歌詞瀏覽'},document.body);const close=el('button',{class:'folia-close',text:'×','aria-label':'關閉歌詞'},this.lyricSheet);close.onclick=()=>this.lyricsFocus(false);this.lyricList=el('div',{class:'folia-lyric-scroll'},this.lyricSheet);}this.lyricSheet.classList.toggle('open',open);if(open){this.lyricList.replaceChildren();for(const line of F.timeline.lines){const b=el('button',{text:line.text},this.lyricList);b.onclick=()=>{if(!line.static&&Number.isFinite(audio.duration))audio.currentTime=line.start;this.lyricsFocus(false);};}}this.wake();}
"""+s[b:]
a=s.index("      if(this.galleryEl.classList.contains('open')&&s.now-this.galleryTime>130)")
b=s.index('\n    }\n  }',a)
s=s[:a]+"""      if(this.galleryEl.classList.contains('open')&&s.now-this.galleryTime>220){this.galleryTime=s.now;for(const p of this.previews){const rect=p.canvas.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight||rect.right<0||rect.left>innerWidth)continue;const w=this.runtime.mobile?480:320,h=270;if(p.canvas.width!==w){p.canvas.width=w;p.canvas.height=h;}this.runtime.layers.renderTo(p.canvas,s,p.mode);}}
"""+s[b:]
p.write_text(s,encoding='utf-8')
