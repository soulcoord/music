(() => {const F=Folia;
  class SceneAnalyzer {
    constructor(){this.inferred=true;this.reset();}
    reset(){this.frames=[];this.sections=[];this.energy=.2;this.last=-1;this.label='intro';this.candidate='intro';this.candidateAge=0;this.sectionAge=0;this.lastPosition=null;this.targetEnergy=.2;}
    tick(time,duration,lyrics,audio,dt,playing=true){const jumped=this.lastPosition!==null&&Math.abs(time-this.lastPosition)>Math.max(1.5,dt*3);this.lastPosition=time;if(jumped){this.frames=[];this.last=-1;this.candidateAge=0;this.sectionAge=0;}const sec=Math.floor(time);if(sec!==this.last){this.last=sec;this.frames.push({time,rms:audio.rms});if(this.frames.length>45)this.frames.shift();}
      const average=this.frames.reduce((s,f)=>s+f.rms,0)/Math.max(1,this.frames.length),line=lyrics.current;const gap=!line||time-line.start>Math.max(10,(line.end-line.start)*1.2),repeated=(line?.repeats||1)>1,density=line?line.text.length/Math.max(1,line.end-line.start):0,brightness=(audio.spectralCentroid||0)/8000,balance=(audio.bass||0)/Math.max(.05,audio.mid||0);let label='verse',target=.38;
      if(!line&&(!duration||time<duration*.18)){label='intro';target=.2;}else if(duration&&time>duration*.94){label='outro';target=.15;}else if(gap||audio.rms<.004){label='break';target=.2;}else if((repeated&&audio.rms>.004)||(average>.02&&audio.rms>average*1.3&&brightness>.15)){label='chorus';target=.92;}else if(density>5||(audio.rms>average*1.1&&(brightness>.2||balance>1.25))){label='build';target=.64;}else if(duration&&time>duration*.55&&time<duration*.7&&!repeated){label='bridge';target=.35;}
      // Instantaneous RMS is a candidate, never an instruction to recut the poster.
      // A section must persist, and the current section gets a minimum dwell time.
      if(playing||jumped){this.sectionAge+=dt;if(label!==this.candidate){this.candidate=label;this.candidateAge=0;}else this.candidateAge+=dt;
        if(jumped||(label!==this.label&&this.candidateAge>=1.25&&this.sectionAge>=(this.label==='intro'?1.25:5))){this.label=label;this.targetEnergy=target;this.sectionAge=0;this.sections.push({start:time,type:label,inferred:true});if(this.sections.length>256)this.sections.shift();}
      }
      const energyTarget=playing?this.targetEnergy:.2;this.energy+=(energyTarget-this.energy)*(1-Math.exp(-dt/1.8));return {type:this.label,energy:this.energy,inferred:true};
    }
  }
 F.SceneAnalyzer=SceneAnalyzer;
})();
