/* Verses in running script, strewn across a moonlit shadow theatre. */
(() => {
  const F=Folia,CJK=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
  const FONT='"Folia Brush"',LATIN='"Brush Script MT","Segoe Script","Ink Free",'+FONT;
  const PARTICLE=/^[的了著過嗎吧呢啊們地得在是和與就也都而之\p{P}]$/u;
  const glyphs=text=>Array.from(text);
  const isUpright=(line,state)=>{
    const text=line.text.trim();
    return state.settings.flow!=='horizontal'&&glyphs(text).length<=60&&!/[a-z]{2}/i.test(text)&&CJK.test(text);
  };
  let pen;
  const inkWidth=(text,family)=>{pen||=document.createElement('canvas').getContext('2d');pen.font='100px '+family;return pen.measureText(text).width/100;};

  // One verse: composed once in a flat plane, then lit by the moon.
  class Verse {
    constructor(host,line,index,state,geometry,terrain){
      this.line=line;this.geometry=geometry;this.upright=isUpright(line,state);
      this.random=F.random(F.hash([state.track?.id,index,line.text].join('|')));this.random();
      const {typography}=state.playerUI,custom=typography.font==='system'?null:F.lyricFonts[typography.font];
      this.family=custom||(this.upright||CJK.test(line.text)?FONT+',"DFKai-SB","STKaiti",serif':LATIN+',cursive');
      this.root=F.el('div',{class:'folia-active-line letter-verse'+(this.upright?' letter-upright':''),'aria-label':line.text},host);
      this.root.dataset.timing=line.words.length?'word':'line';
      this.root.style.fontFamily=this.family;
      const [left,top,width,height]=geometry.text,scale=typography.lyricScale*(state.settings.lyricScale||1);
      this.units=this.split(line);
      this.placed=this.roam(terrain,index,state,scale);
      Object.assign(this.root.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      this.words=this.placed.map(({unit,x,y,size,turn})=>{
        const word=new F.GlowWord(unit,this.root,{margin:0});
        Object.assign(word.root.style,{left:x.toFixed(1)+'px',top:y.toFixed(1)+'px',fontSize:size.toFixed(1)+'px',transform:`translate(-50%,-50%) rotate(${turn.toFixed(3)}rad)`});
        this.moonlit(word,x,y,turn);
        return word;
      });
    }
    // Ink is moon-white; a dark copy, cut to the disc above the hills, covers it on the moon.
    moonlit(word,x,y,turn){
      const {moon,ridge,text:[ox,oy]}=this.geometry,cos=Math.cos(turn),sin=Math.sin(turn),lune=[];
      for(let i=0;i<60;i++){
        const a=i*Math.PI/30,X=moon.x+moon.r*Math.cos(a),Y=Math.min(moon.y+moon.r*Math.sin(a),ridge(X)-moon.r*.05),dx=X-x-ox,dy=Y-y-oy;
        lune.push(`calc(50% + ${(dx*cos+dy*sin).toFixed(1)}px) calc(50% + ${(dy*cos-dx*sin).toFixed(1)}px)`);
      }
      const {body}=word;body.textContent=body.dataset.ink=word.word.text;body.classList.add('letter-moonlit');body.style.setProperty('--lune',`polygon(${lune.join(',')})`);
    }
    // A verse may be strewn, but must still read down each column and right to left.
    disorder(placed){
      let faults=0;
      for(let i=1;i<placed.length;i++){const a=placed[i-1],b=placed[i],s=(a.size+b.size)/2;if(a.col===b.col&&(b.y-a.y<s*.42||Math.abs(b.x-a.x)>s*1.05))faults++;}
      for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++){const a=placed[i],b=placed[j];if(b.col>a.col&&a.x-b.x<(a.size+b.size)*(b.col-a.col===1?.17:.3))faults++;}
      return faults;
    }
    // Try many throws of the brush and keep the one that lands in open sky.
    roam(terrain,index,state,scale){
      const [ox,oy,W,H]=this.geometry.text;let best;
      const shots=Math.max(6,Math.min(30,Math.round(330/this.units.length)));
      for(let shot=0;shot<shots;shot++){
        const zone=this.geometry.zones[shot%this.geometry.zones.length],[zx,zy,zw,zh]=zone,area={W:zw,H:zh};
        const placed=(this.upright?this.scatter(area,index+shot,state,scale):this.rows(area,state,scale)).map(p=>({...p,x:p.x+zx-ox,y:p.y+zy-oy}));
        const half=p=>this.upright?p.size*.5:inkWidth(p.unit.text,this.family)*p.size*.5,hit=(p,x,y)=>terrain(x+ox,y+oy,half(p),p.size*.5);
        // Slip individual characters past twigs and the rabbit without breaking the reading order.
        let faults=this.upright?this.disorder(placed):0;
        if(this.upright)for(const p of placed){
          let here=hit(p,p.x,p.y);if(here<.03)continue;const home=[p.x,p.y];let pick=home;
          for(let ring=1;ring<=4;ring++)for(let a=0;a<8;a++){
            const x=F.clamp(p.x+Math.cos(a*Math.PI/4)*p.size*.28*ring,p.size*.5,W-p.size*.5),y=F.clamp(p.y+Math.sin(a*Math.PI/4)*p.size*.28*ring,p.size*.5,H-p.size*.5);
            if(placed.some(o=>o!==p&&Math.hypot(o.x-x,o.y-y)<(o.size+p.size)*.49))continue;
            const cost=hit(p,x,y)+ring*.025;if(cost>=here)continue;
            [p.x,p.y]=[x,y];if(this.disorder(placed)<=faults){here=cost;pick=[x,y];}[p.x,p.y]=home;
          }
          [p.x,p.y]=pick;
        }
        const blocked=placed.reduce((sum,p)=>sum+hit(p,p.x,p.y),0)/placed.length,worst=Math.max(...placed.map(p=>hit(p,p.x,p.y))),size=placed.reduce((sum,p)=>sum+p.size,0)/placed.length;
        const score=size/Math.min(state.width,state.height)*2-blocked*8-worst*2.2-(this.upright?this.disorder(placed)*.6:0);
        if(!best||score>best.score)best={score,placed};
      }
      return best.placed;
    }
    split(line){
      const joined=line.words.length&&line.words.map(w=>w.text).join('')===line.text;
      const source=joined&&this.upright?line.words:F.segmentLyric(line),edges=new Set();let at=0;
      for(const unit of F.segmentLyric(line))edges.add(at+=unit.text.length);
      at=0;const units=[];
      for(const word of source){
        const chars=glyphs(word.text),apart=this.upright||CJK.test(word.text),step=word.lineTimed?0:(word.end-word.start)/chars.length;
        if(!apart){at+=word.text.length;if(word.text.trim())units.push({...word,text:word.text.trim(),edge:true,pause:/\p{P}\s*$/u.test(word.text)});continue;}
        chars.forEach((text,i)=>{
          at+=text.length;
          if(!text.trim()){if(units.length)units.at(-1).edge=units.at(-1).pause=true;return;}
          units.push({...word,text,start:word.start+i*step,end:step?word.start+(i+1)*step:word.end,edge:edges.has(at),pause:/\p{P}/u.test(text)});
        });
      }
      return units;
    }
    // Break into k groups, preferring phrase and dictionary boundaries.
    groups(weights,k,strict){
      const units=this.units,n=units.length,target=weights.reduce((a,b)=>a+b,0)/k,sums=[0];
      for(const weight of weights)sums.push(sums.at(-1)+weight);
      const cost=units.map((unit,i)=>unit.pause?-target*.8:(unit.edge?0:strict)+(/^[的了著過嗎吧呢啊們\p{P}]/u.test(units[i+1]?.text||'')?strict:0));
      let best=Array(n+1).fill(Infinity);best[0]=0;const back=[];
      for(let c=0;c<k;c++){
        const next=Array(n+1).fill(Infinity),from=[];
        for(let end=c+1;end<=n;end++)for(let start=c;start<end;start++){
          const score=best[start]+(sums[end]-sums[start]-target)**2+(end<n?cost[end-1]:0);
          if(score<next[end]){next[end]=score;from[end]=start;}
        }
        best=next;back.push(from);
      }
      const ends=[n];for(let c=k-1;c>0;c--)ends.unshift(back[c][ends[0]]);
      let start=0;return ends.map(end=>{const group=units.slice(start,end).map((unit,i)=>({unit,weight:weights[start+i]}));start=end;return group;});
    }
    /* Three hands: strewn words, a giant opening character, and falling steps. */
    scatter({W,H},index,state,scale){
      const rnd=this.random,n=this.units.length,hand=n<4?0:(index+F.hash(state.track?.id||'letter'))%3;
      const weights=this.units.map(unit=>/\p{P}/u.test(unit.text)?.55:PARTICLE.test(unit.text)?.7+rnd()*.12:.88+rnd()*.42);
      // A few characters are pressed harder than the rest.
      const strong=this.units.map((unit,i)=>i).filter(i=>!PARTICLE.test(this.units[i].text));
      if(hand===1&&strong.length)weights[strong[0]<3?strong[0]:0]=2.25;
      else for(let i=0;i<Math.max(1,Math.round(n/7))&&strong.length;i++)weights[strong.splice(Math.floor(rnd()*strong.length),1)[0]]=1.55+rnd()*.3;
      const gap=1.02+state.settings.tracking*.5,total=weights.reduce((a,b)=>a+b,0);
      let best;
      for(let k=1;k<=Math.min(n,10);k++){
        const columns=this.groups(weights,k,3.2),tall=Math.max(...columns.map(c=>c.reduce((sum,g)=>sum+g.weight,0)))*gap,wide=columns.reduce((sum,c)=>sum+Math.max(...c.map(g=>g.weight)),0)*1.1;
        const torn=columns.slice(0,-1).filter(c=>!c.at(-1).unit.edge).length;
        // Leave slack for the stagger; steps want more, shorter columns.
        const size=Math.min(H*(hand===2?.7:.82)/tall,W*.95/wide,H*.36),score=size*(1-torn*.12)*(k===1&&n>2?.6:1);
        if(!best||score>best.score)best={columns,size,score,wide};
      }
      const size=Math.min(best.size*Math.min(1.12,scale),best.size*1.12),{columns}=best,k=columns.length;
      const free=Math.max(0,W-best.wide*size),phase=rnd()<.5?0:1,placed=[];
      let right=W-free*.5/(k+1)*k*.35;const step=free/(k+.6);
      columns.forEach((column,i)=>{
        const col=i,wide=Math.max(...column.map(g=>g.weight))*1.1*size,height=column.reduce((sum,g)=>sum+g.weight,0)*gap*size,slack=Math.max(0,H-height);
        const lift=k===1?.5:hand===2?i/(k-1):(i+phase)%2?.72+rnd()*.28:rnd()*.26;
        let y=slack*lift;const x=right-wide/2;right-=wide+step*(.6+rnd()*.6);
        for(const {unit,weight} of column){
          const s=weight*size,h=s*gap;
          placed.push({unit,col,size:s,x:x+(rnd()-.5)*size*.46,y:y+h/2+(rnd()-.5)*size*.1,turn:(rnd()-.5)*(weight>1.5?.16:.34)});y+=h;
        }
      });
      // Settle collisions without returning to a grid.
      for(let pass=0;pass<26;pass++){
        for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++){
          const a=placed[i],b=placed[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,need=(a.size+b.size)*.5*.98;
          if(d<need){const p=(need-d)/2/d;a.x-=dx*p;a.y-=dy*p;b.x+=dx*p;b.y+=dy*p;}
        }
        for(const p of placed){const r=p.size*.5;p.x=F.clamp(p.x,r,W-r);p.y=F.clamp(p.y,r,H-r);}
      }
      return placed;
    }
    rows({W,H},state,scale){
      const rnd=this.random,n=this.units.length,weights=this.units.map(unit=>unit.text.length<4?.82+rnd()*.12:.95+rnd()*.4);
      weights[weights.indexOf(Math.max(...weights))]*=1.25;
      const widths=this.units.map((unit,i)=>inkWidth(unit.text,this.family)*weights[i]+.3);
      let best;
      for(let k=1;k<=Math.min(n,6);k++){
        const lines=this.groups(widths,k,1.5);let at=0;
        const measured=lines.map(line=>line.map(({unit,weight})=>({unit,width:weight,weight:weights[at++]})));
        const wide=Math.max(...measured.map(line=>line.reduce((sum,g)=>sum+g.width,0))),tall=measured.reduce((sum,line)=>sum+Math.max(...line.map(g=>g.weight)),0)*1.16;
        const size=Math.min(W*.93/wide,H*.94/tall,H*.32);
        if(!best||size>best.size)best={lines:measured,size,tall};
      }
      const size=best.size*Math.min(1,scale),placed=[];let y=(H-best.tall*size)/2;
      best.lines.forEach((line,i)=>{
        const h=Math.max(...line.map(g=>g.weight))*1.16*size,width=line.reduce((sum,g)=>sum+g.width,0)*size,slack=W-width;
        let x=slack*(i%2?.55+rnd()*.4:rnd()*.4);
        for(const {unit,width:wide,weight} of line){
          placed.push({unit,size:weight*size,x:x+wide*size/2,y:y+h/2+(rnd()-.5)*size*.2,turn:(rnd()-.5)*.12});x+=wide*size;
        }
        y+=h;
      });
      return placed;
    }
    update(time,state,profile){
      const {line,words}=this,span=Math.min(1.7,Math.max(.1,line.end-line.start)*.45),timed=this.root.dataset.timing==='word',n=words.length;
      words.forEach((word,i)=>{
        word.update(time,profile);
        // Each character soaks in from its first stroke down, on the playback clock.
        const age=time-line.start,t=state.reduced?1:F.clamp((age-(timed?.25:1)*i/n*span)/.62),k=t*t*(3-2*t);
        F.writeVisualStyle(word.body.style,'opacity',Math.min(1,k*1.8).toFixed(2));
        F.writeVisualStyle(word.root.style,'scale',(1+(1-k)*.07).toFixed(3));
        F.writeVisualStyle(word.body.style,'maskImage',t<1?`linear-gradient(170deg,#000 ${(k*145-45).toFixed(0)}%,transparent ${(k*145).toFixed(0)}%)`:'none');
      });
    }
  }

  const lineAt=(index,state)=>{const line=state.lines?.[index];return line?.text.trim()?line:null;};
  const titleOf=state=>F.musicName?.(state.track?.title)||state.track?.title||'';
  // Before the first line, or without lyrics, the song's own name is written.
  const invocation=state=>({text:state.hasLyrics&&state.lyricRuntime.staticOnly?'未同步歌詞 開啟面板閱讀':titleOf(state)||'月箋',start:-9,end:-1,words:[]});
  const place=state=>{const r=state.lyricRuntime,at=Math.max(r.activeLineIndex??-1,r.activeLine?-1:r.visualLineIndex??-1);return {opening:at<0,index:Math.max(0,at)};};

  /* Whole-screen silhouettes. The scenery turns over with each stanza, the ink with each line. */
  const STANZA=3,TURN=5400,LEAVE=620;
  class Letter {
    constructor(root){
      this.root=root;root.className='letter-stage';root.setAttribute('aria-live','off');
      this.key='';this.fitKey='';this.words=[];this.nodes=[];
      if(!F.letterFont)F.letterFont=document.fonts?.load('40px '+FONT,'月箋').then(list=>{F.letterFontReady=list.length>0;}).catch(()=>{});
      this.back=F.el('canvas',{class:'letter-light','aria-hidden':'true'},root);
      this.stage=F.el('div',{class:'letter-table'},root);
      this.front=F.el('canvas',{class:'letter-light','aria-hidden':'true'},root);
      this.ink=F.el('div',{class:'letter-sky'},root);
      this.water=F.el('canvas',{class:'letter-water','aria-hidden':'true'});
      this.light=new F.LetterMoonlight(this.back,this.front,this.water);
      this.wash=new F.LetterInkWash();this.painting=F.el('canvas',{class:'letter-layer','aria-hidden':'true'});
      this.sets=new Map();this.leaving=[];
    }
    canvas(paint,state,seed){
      const node=F.el('canvas',{class:'letter-layer','aria-hidden':'true'}),d=state.preview?1:F.lyricDpr(state,1.5),{width:w,height:h}=state;
      node.width=Math.round(w*d);node.height=Math.round(h*d);const c=node.getContext('2d');c.scale(d,d);paint(c,w,h,F.random(seed));return node;
    }
    // Scenes are painted a layer at a time so the next one is ready before its cue.
    prepare(number,state,all){
      let set=this.sets.get(number);
      if(!set){this.sets.set(number,set={number,scene:F.LetterScenes.scenes[(number+this.seed)%F.LetterScenes.scenes.length],layers:[],mirrored:0});}
      const painted=set.layers.length;
      while(set.layers.length<set.scene.layers.length){
        const layer=set.scene.layers[set.layers.length],node=this.canvas(layer.paint,state,this.seed%9973+number*131+set.layers.length*17+5);
        node.style.visibility='hidden';if(layer.wind)node.style.transformOrigin=layer.wind.map(v=>v*100+'%').join(' ');this.stage.append(node);set.layers.push({...layer,node});
        if(!all)break;
      }
      // Then the bank and its scenery are mirrored on the lake, again one layer a frame.
      if(all||painted===set.layers.length)while(set.mirrored<set.layers.length){
        const layer=set.layers[set.mirrored++];
        if(!layer.near)F.LetterScenes.mirror(set.layers[0].node.getContext('2d'),state.width,state.height,layer.node,F.random(number*7+3));
        if(!all)break;
      }
      return set;
    }
    // Idle frames ready the next scene and work out how both will soak in and out.
    rehearse(number,state){
      const next=this.prepare(number+1,state,false);if(next.mirrored<next.layers.length||next.layers.length<next.scene.layers.length)return;
      for(const set of [this.set,next]){const i=set.layers.findIndex(layer=>!layer.field);if(i>=0){this.wash.prepare(set.layers[i],state.width,state.height,set.number*3+i);return;}}
    }
    region(state,index){
      const w=state.width,h=state.height,tall=w<h,rand=F.random(this.seed+index*53);rand();
      // Short verses wander; long ones take the whole sky.
      const length=glyphs(lineAt(index,state)?.text||'').length,frame=[w*.05,h*(tall?.075:.1),w*.9,h*(tall?.6:.58)],[side,top]=this.set.scene.clear||[0,0];if(tall){frame[1]+=h*top;frame[3]-=h*top;}else frame[2]-=w*side;
      const zones=Array.from({length:6},(_,i)=>{const grow=i%3===2?1.2:1,W=Math.min(frame[2],w*(tall?.86:length<=6?.46:length<=12?.6:.74)*grow),H=Math.min(frame[3],h*(tall?.46:length<=6?.42:.48)*grow);return [frame[0]+(frame[2]-W)*rand(),frame[1]+(frame[3]-H)*rand(),W,H];});
      const {moonOf,crest}=F.LetterScenes,k=this.set.scene.k;
      return {form:'sky',text:frame,zones,moon:moonOf(w,h),ridge:x=>crest(x,w,h,k)};
    }
    // Coarse shadow map of the painted scenery, plus the rabbit's seat.
    terrain(state,index){
      const w=state.width,h=state.height,gw=72,gh=Math.round(72*h/w),set=this.set;
      if(!set.map){
        const probe=document.createElement('canvas');probe.width=gw;probe.height=gh;const c=probe.getContext('2d',{willReadFrequently:true});
        // Pavilion, pagoda and bridge are part of the bank: count whatever stands above its crest.
        const read=()=>c.getImageData(0,0,gw,gh).data;c.drawImage(set.layers[0].node,0,0,gw,gh);const land=read();
        c.clearRect(0,0,gw,gh);for(const layer of set.layers.slice(1))c.drawImage(layer.node,0,0,gw,gh);const data=read();
        set.map=Float32Array.from({length:gw*gh},(_,i)=>Math.max(data[i*4+3],(Math.floor(i/gw)+1)/gh*h<F.LetterScenes.crest((i%gw+.5)/gw*w,w,h,set.scene.k)?land[i*4+3]:0)/255);
      }
      const seat=this.seat(state,index),size=seat.size,moon=F.LetterScenes.moonOf(w,h),lake=F.LetterScenes.shore(w,h)+h*.03;
      return (x,y,rx,ry)=>{
        const i0=Math.max(0,Math.floor((x-rx)/w*gw)),i1=Math.min(gw-1,Math.floor((x+rx)/w*gw)),j0=Math.max(0,Math.floor((y-ry)/h*gh)),j1=Math.min(gh-1,Math.floor((y+ry)/h*gh));let sum=0,n=0;
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){sum+=set.map[j*gw+i];n++;}
        const over=Math.max(0,Math.min(x+rx,seat.x+size*.45)-Math.max(x-rx,seat.x-size*.45))*Math.max(0,Math.min(y+ry,seat.y)-Math.max(y-ry,seat.y-size*1.08));
        // Dark ink would vanish where grass and hills cross the lower limb.
        const ground=F.LetterScenes.crest(x,w,h,set.scene.k),low=Math.abs(x-moon.x)<moon.r+rx*.5&&y+ry>ground-h*.03&&y-ry*.7<ground?.45:0;
        // Pale ink needs dark water, not the moon's own image.
        const glare=y+ry>lake&&Math.abs(x-moon.x)<moon.r*.85+rx?.4:0;
        return sum/Math.max(1,n)+over/(rx*ry*4)*1.4+low+glare;
      };
    }
    update(state){
      this.root.hidden=!state.playerUI.showText;
      const {opening,index}=place(state),base=[state.revision,state.track?.id,state.width,state.height,!!F.letterFontReady].join('|');
      if(base!==this.base){
        this.base=base;this.seed=F.hash(state.track?.id||'letter');this.sets.clear();this.stage.replaceChildren();this.ink.replaceChildren();
        this.leaving=[];this.verse=null;this.verseKey=null;this.set=this.old=null;this.last=null;this.rabbitAt=null;this.facing=1;
        const far=this.canvas(F.LetterScenes.far,state,this.seed);this.stage.append(far,this.water,this.painting);this.hills=far;
      }
      this.root.dataset.ink=state.settings.ink;
      const instant=state.reduced||state.seek||state.preview||this.last==null||Math.abs(index-this.last)>1;
      const number=Math.floor(index/STANZA),now=state.now;
      if(this.set?.number!==number){
        const set=this.prepare(number,state,true);
        if(this.old)this.strike(this.old);
        this.old=instant?null:this.set;if(instant&&this.set)this.strike(this.set);
        this.set=set;this.turned=instant?-1e9:now;
        // A hurried stanza gets a quicker brush.
        const next=state.lines?.[(number+1)*STANZA],first=state.lines?.[number*STANZA];this.turn=next&&first?F.clamp((next.start-first.start)*650,900,TURN):TURN;
      }
      const t=F.clamp((now-this.turned)/this.turn),turning=t<1&&!state.reduced&&!state.seek;
      if(!turning&&this.old){this.strike(this.old);this.old=null;}
      this.scenery(state,turning?t:1);
      if(!turning&&!state.preview&&!state.reduced&&state.lines?.[(number+1)*STANZA])this.rehearse(number,state);
      for(const [key,set] of this.sets)if(key<number-1||key>number+1){if(set!==this.set&&set!==this.old)this.strike(set);}
      const sway=state.reduced?0:state.time;
      F.writeVisualStyle(this.hills.style,'transform',`translateX(${(Math.sin(sway*.07)*state.width*.006).toFixed(2)}px) scale(1.03)`);

      const line=opening?invocation(state):lineAt(index,state)||invocation(state);
      const look=[base,index,line.text,line.start,JSON.stringify(state.playerUI.typography),JSON.stringify(state.settings),this.key===''?this.refresh=(this.refresh||0)+1:this.refresh||0].join('|');
      if(look!==this.verseKey){
        this.verseKey=look;
        if(this.verse){
          const {root}=this.verse;root.classList.remove('current');root.removeAttribute('id');root.setAttribute('aria-hidden','true');
          if(instant)root.remove();else this.leaving.push({verse:this.verse,since:now});
        }
        this.perch=null;this.verse=new Verse(this.ink,line,index,state,this.region(state,index),this.terrain(state,index));this.verse.root.classList.add('current');
        if(!this.verse.upright)this.settle(state,index);
      }
      this.key=look;
      if(!state.preview)this.verse.root.id='foliaActiveLine';
      this.verse.update(state.lyricRuntime.time,state,{...F.renderHints(line),reduced:state.reduced,dt:state.dt||.016,seek:state.seek});
      this.leaving=this.leaving.filter(item=>{
        const q=instant&&this.last!==index?1:F.clamp((now-item.since)/LEAVE);if(q>=1){item.verse.root.remove();return false;}
        // Old ink simply dissolves where it stands.
        const {style}=item.verse.root;style.opacity=((1-q)**1.6).toFixed(3);style.filter=`blur(${(q*7).toFixed(1)}px)`;
        return true;
      });
      this.line=this.verse.root;this.words=this.verse.words;this.nodes=[this.line];
      this.light.draw(state,this.rabbit(index,state,instant));
      this.last=index;
    }
    strike(set){for(const {node} of set.layers)node.remove();this.sets.delete(set.number);}
    pose({wind,fly},i,state){
      const time=state.reduced?0:state.time;
      return {origin:wind||[.5,.5],x:fly?Math.sin(time*.06+1+i)*state.width*.03:0,y:fly?Math.sin(time*.4+i*1.7)*state.height*.007:0,skew:wind?Math.sin(time*.55+i*1.9)*.55+Math.sin(time*1.3+i)*.16:0};
    }
    // At rest the browser composites the finished layers; a new scene is brushed on through one canvas.
    scenery(state,t){
      const w=state.width,h=state.height,busy=t<1,{painting}=this;
      F.writeVisualStyle(painting.style,'display',busy?'':'none');
      for(const set of [this.set,this.old])set?.layers.forEach((layer,i)=>{
        const {node}=layer,p=this.pose(layer,i,state);F.writeVisualStyle(node.style,'visibility',busy?'hidden':'');
        if(!busy)F.writeVisualStyle(node.style,'transform',`translate(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px) skewX(${p.skew.toFixed(3)}deg)`);
      });
      if(!busy)return;
      const {node}=this.set.layers[0],c=painting.getContext('2d'),d=node.width/w,shore=Math.round((F.LetterScenes.shore(w,h)+h*.008)*d);
      if(painting.width!==node.width||painting.height!==node.height){painting.width=node.width;painting.height=node.height;}else c.clearRect(0,0,painting.width,painting.height);
      const paint=(set,out)=>set?.layers.forEach((layer,i)=>{
        if(!layer.field)this.wash.prepare(layer,w,h,set.number*3+i);
        // The old bank stays until the new one is dry, so the rabbit always has ground beneath it.
        const n=set.layers.length,p=this.pose(layer,i,state),scene=out?F.clamp(t/.42):F.clamp((t-.12-Math.max(0,i-1)*.4/n)/.66);
        if(i)return this.wash.draw(c,layer,scene,out,w,h,d,p);
        // Reflections come and go with the scenery they mirror, not with the bank.
        for(const lake of [false,true]){
          c.save();c.beginPath();c.rect(0,lake?shore:0,painting.width,lake?painting.height:shore);c.clip();
          this.wash.draw(c,layer,lake?scene:out?F.clamp((t-.45)/.4):F.clamp(t/.55),out,w,h,d,p);c.restore();
        }
      });
      paint(this.old,true);paint(this.set,false);
    }
    seat(state,index){
      const {crest,moonOf}=F.LetterScenes,w=state.width,h=state.height,m=moonOf(w,h),k=this.set.scene.k,rand=F.random(this.seed+index*71);rand();
      const spot=this.perch?.index===index?this.perch.spot:[-.42,.38,-.08,.52,-.62,.16][index%6]+(rand()-.5)*.12,x=m.x+spot*m.r,size=m.r*.46;
      return {x,y:crest(x,w,h,k)+h*.006,size,r:m.r};
    }
    // Horizontal lines cannot step around the rabbit, so it sits where the words are not.
    settle(state,index){
      const [ox,oy]=this.verse.geometry.text,family=this.verse.family;let best;
      for(const spot of [-.42,.38,-.08,.62,-.72,.16,.95,-1]){
        this.perch={index,spot};const {x,y,size}=this.seat(state,index);if(x<size||x>state.width-size)continue;let cost=Math.abs(spot)*.002;
        for(const p of this.verse.placed||[]){const rx=inkWidth(p.unit.text,family)*p.size*.5;cost+=Math.max(0,Math.min(p.x+ox+rx,x+size*.55)-Math.max(p.x+ox-rx,x-size*.55))/size*Math.max(0,Math.min(p.y+oy+p.size*.5,y)-Math.max(p.y+oy-p.size*.5,y-size*1.1))/size;}
        if(!best||cost<best.cost)best={spot,cost};
      }
      this.perch=best?{index,spot:best.spot}:null;
    }
    rabbit(index,state,instant){
      const {x,y,size,r}=this.seat(state,index),rest={x,y};
      if(this.last!==index)this.hop=instant||!this.rabbitAt?null:{from:{...this.rabbitAt},since:state.now};
      const from=this.hop?.from,facing=from?(rest.x<from.x?1:-1):this.facing||1;this.facing=facing;
      let result={...rest,size,tilt:0,air:0,facing};
      if(this.hop){
        const t=F.clamp((state.now-this.hop.since)/1000);
        if(t<1){const e=t*t*(3-2*t),air=Math.sin(Math.PI*t);result={...result,x:F.lerp(from.x,rest.x,e),y:F.lerp(from.y,rest.y,e)-air*r*.42,air,tilt:(t-.5)*-.9*facing};}else this.hop=null;
      }
      this.rabbitAt={x:result.x,y:result.y};return result;
    }
    dispose(){this.sets.clear();this.leaving=[];this.base=null;this.root.replaceChildren();this.words=[];this.nodes=[];}
  }
  F.visualizerRenderers.set('letter',Letter);
})();
