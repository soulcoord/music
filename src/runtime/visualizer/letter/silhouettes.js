/* Full-bleed shadow theatre: four night scenes cut out against one great moon. */
(() => {
  const F=Folia,tau=Math.PI*2,NEAR='#040916';
  const moonOf=(w,h)=>w<h?{x:w*.55,y:h*.335,r:Math.min(w*.41,h*.2)}:{x:w*.62,y:h*.385,r:Math.min(h*.315,w*.21)};
  const ribbon=(c,points,color)=>{ // tapered brush stroke: [x,y,width]
    const a=[],b=[];
    points.forEach(([x,y,s],i)=>{
      const p=points[Math.max(0,i-1)],q=points[Math.min(points.length-1,i+1)],d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;
      const nx=-(q[1]-p[1])/d*s/2,ny=(q[0]-p[0])/d*s/2;a.push([x+nx,y+ny]);b.unshift([x-nx,y-ny]);
    });
    c.fillStyle=color;c.beginPath();for(const p of [...a,...b])c.lineTo(...p);c.closePath();c.fill();
  };
  const leaf=(c,x,y,angle,len,wide,color)=>{
    c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=color;
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(len*.25,-wide,len*.65,-wide*.6,len,0);c.bezierCurveTo(len*.6,wide*.55,len*.25,wide*.7,0,0);c.fill();c.restore();
  };
  function crane(c,x,y,s,a,t,flat){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s/100,s/100);
    const white=flat||'#fffaf0',ink=flat||'#28242a';
    ribbon(c,[[34,6,5],[70,16,3],[104,20,1]],ink);ribbon(c,[[34,2,4],[70,8,3],[100,8,1]],ink); // legs
    ribbon(c,[[10,0,20],[36,-46,30],[66,-88,17],[98,-112,2]],ink);ribbon(c,[[4,0,22],[26,-46,28],[52,-86,13],[78,-108,2]],white);
    ribbon(c,[[4,4,18],[-2,44,25],[20,78,14],[46,98,2]],ink);ribbon(c,[[2,2,18],[-10,40,21],[4,72,10],[24,92,2]],white);
    ribbon(c,[[-34,-6,9],[-14,-2,22],[16,3,25],[44,7,9]],white);
    ribbon(c,[[-24,-4,11],[-52,-14,6],[-78,-8,6]],white);ribbon(c,[[-36,-8,4],[-56,-12,4],[-72,-8,3]],ink);
    ribbon(c,[[-78,-8,6],[-102,-4,.8]],ink);if(!flat){c.fillStyle='#d2382c';c.beginPath();c.arc(-77,-11,4,0,tau);c.fill();}
    c.restore();
  }
  // The crest passes just inside the lower limb, where the rabbit stands.
  const crest=(x,w,h,k=0)=>{const m=moonOf(w,h),d=(x-m.x)/w;return m.y+m.r*.9+h*(.012*Math.sin(x/w*17+k)+.006*Math.sin(x/w*41+k*2)-.07*Math.min(1,Math.abs(d)*1.5)**1.6);};
  const shore=(w,h)=>{const m=moonOf(w,h);return m.y+m.r*.9+h*.062;};
  // The lake is seen at a low angle: one squash for everything mirrored in it.
  const squash=(w,h)=>Math.min(.6,(h-shore(w,h))*.92/(moonOf(w,h).r*2));
  function mirror(c,w,h,node,rand){
    const s=shore(w,h),k=squash(w,h),u=Math.min(w,h),d=node.width/w;let y=s+h*.006;
    c.save();
    while(y<h){
      const q=(y-s)/(h-s),step=u*(.003+q*.004),from=s-(y-s)/k,tall=step/k;if(from-tall<0)break;
      const shift=u*(.001+q*.011)*(Math.sin(Math.sqrt(q)*41)+.7*(rand()*2-1));
      c.globalAlpha=.62*(1-q*.6)*Math.min(1,from/s*1.6);c.drawImage(node,0,(from-tall)*d,w*d,tall*d,shift,y,w,step*.9);
      y+=step;
    }
    c.restore();
  }
  function range(c,w,h,rand,base,peak,color,foot){
    const m=moonOf(w,h),a=rand()*9,b=rand()*9,g=c.createLinearGradient(0,base-peak,0,base+h*.12);
    g.addColorStop(0,color);g.addColorStop(1,foot);c.fillStyle=g;c.beginPath();c.moveTo(-9,h);
    for(let i=0;i<=320;i++){
      const u=i/320,x=u*w,open=1-.62*Math.exp(-(((x-m.x)/(m.r*1.15))**2));
      const n=Math.abs(Math.sin(u*7.3+a))**1.4*.66+Math.abs(Math.sin(u*17+b))*.24+Math.abs(Math.sin(u*53+a))*.06+rand()*.012;
      c.lineTo(x,base-peak*n*open);
    }
    c.lineTo(w+9,h);c.fill();
  }
  function far(c,w,h,rand){
    const y=crest(w/2,w,h);
    range(c,w,h,rand,y+h*.03,h*.27,'#23426f','#34598a');range(c,w,h,rand,y+h*.05,h*.17,'#122a50','#1f3f6b');
    // Lake: the hills fade into it, the live glitter is drawn over it.
    const s=shore(w,h),water=c.createLinearGradient(0,s,0,h);water.addColorStop(0,'#27497a');water.addColorStop(.12,'#17315a');water.addColorStop(.6,'#0a1836');water.addColorStop(1,'#050c1f');c.fillStyle=water;c.fillRect(-9,s,w+18,h);
  }
  function ground(c,w,h,rand,k,grass=1){
    c.fillStyle=NEAR;c.beginPath();c.moveTo(-9,h+9);for(let i=0;i<=240;i++){const x=i/240*(w+18)-9;c.lineTo(x,crest(x,w,h,k)+rand()*h*.002);}
    const s=shore(w,h);for(let i=240;i>=0;i--){const x=i/240*(w+18)-9;c.lineTo(x,s+h*(.004*Math.sin(x/w*23+k)+.0035*Math.sin(x/w*61))+rand()*h*.0015);}c.fill();
    const u=Math.min(w,h);
    // Its own reflection breaks up on the water.
    for(let i=0;i<150;i++){const q=rand()**1.7,l=u*(.03+rand()*.13)*(1-q*.5);c.fillStyle=`rgba(4,9,22,${.5*(1-q)})`;c.fillRect(rand()*w-l/2,s+q*h*.075,l,1+rand()*h*.003);}
    for(let i=0;i<150*grass;i++){
      const x=(Math.floor(rand()*17)+rand()**2*.8)/17*w,y=crest(x,w,h,k)+u*.004,lean=(rand()-.5)*1.1,len=u*(.012+rand()**2*.06);
      ribbon(c,[[x,y,u*.0028],[x+lean*len*.3,y-len*.6,u*.0022],[x+lean*len,y-len,.3]],NEAR);
      if(i%19===0)leaf(c,x+lean*len,y-len,-1.4+lean,u*.016,u*.0035,NEAR);
    }
  }
  function flower(c,x,y,s,rand,color){
    const a=rand()*tau,flat=.72+rand()*.28;c.save();c.translate(x,y);c.rotate(a);c.scale(1,flat);c.fillStyle=color;
    for(let i=0;i<5;i++){c.beginPath();c.arc(Math.cos(i*tau/5)*s*.55,Math.sin(i*tau/5)*s*.55,s*.47,0,tau);c.fill();}
    c.fillStyle=color===NEAR?'#24406a':'#ffe2ae';for(let i=0;i<5;i++){c.beginPath();c.arc(Math.cos(i*tau/5+.6)*s*.3,Math.sin(i*tau/5+.6)*s*.3,s*.055,0,tau);c.fill();}
    c.restore();
  }
  function bough(c,w,h,rand,x,y,angle,len,width,depth,turn,out,free){
    const points=[[x,y,width]],n=9;
    for(let i=1;i<=n;i++){
      angle+=turn/n+(rand()-.5)*.44;x+=Math.cos(angle)*len/n;y+=Math.sin(angle)*len/n;
      if(free&&!free(x,y))break;
      points.push([x,y,width*(1-i/n*.7)*(.8+rand()*.4)]);
      if(depth<3&&i>2&&rand()<.52)bough(c,w,h,rand,x,y,angle+(rand()<.5?-1:1)*(.45+rand()*.6),len*(.34+rand()*.2),width*(.34+rand()*.12),depth+1,(rand()-.5)*.8,out,free);
      if(depth>0&&rand()<.4)out.push([x+(rand()-.5)*len*.08,y+(rand()-.5)*len*.08]);
    }
    ribbon(c,points,NEAR);
  }
  function plumSide(c,w,h,rand){
    const u=Math.min(w,h),flowers=[],tall=w<h;
    const foot=shore(w,h)-h*.02;
    bough(c,w,h,rand,w*(tall?1.01:.955),foot,-1.42,tall?u*.78:h*.6,u*.06,0,tall?-.1:-.35,flowers);
    if(!tall)bough(c,w,h,rand,w*1.01,foot-h*.27,-2.3,u*.27,u*.022,1,-.3,flowers);
    flowers.forEach(([x,y],i)=>flower(c,x,y,u*(.009+rand()*.0125),rand,i%4===1?'#c5524c':i%4===3?'#8e2f38':NEAR));
  }
  function plumCorner(c,w,h,rand){
    const u=Math.min(w,h),flowers=[];
    bough(c,w,h,rand,-w*.02,h*.02,.12,u*(w<h?.36:.52),u*.028,0,.12,flowers);bough(c,w,h,rand,-w*.02,h*.17,.35,u*.2,u*.016,1,.3,flowers);
    flowers.forEach(([x,y],i)=>flower(c,x,y,u*(.008+rand()*.011),rand,i%4===1?'#c5524c':NEAR));
  }
  function stalks(c,w,h,rand,list){
    const u=Math.min(w,h),tall=w<h,foot=shore(w,h)-h*.015;
    for(const [x0,width,lean0] of tall?list.slice(0,2):list){
      const thick=u*width,joint=u*(.1+rand()*.035),lean=lean0*(tall?.25:.8);let x=w*x0,y=foot;
      for(let i=0;y>-h*.05;i++){
        const nx=x+lean*joint*(.4+i*.12),ny=y-joint;
        ribbon(c,[[x,y,thick*1.13],[(x+nx)/2,(y+ny)/2,thick*.9],[nx,ny+u*.003,thick*1.13]],NEAR);
        if(i>2&&rand()<.8){
          const side=rand()<.5?-1:1,len=u*(.07+rand()*.1),ex=nx+side*len,ey=ny-len*(.35+rand()*.4);ribbon(c,[[nx,ny,thick*.2],[(nx+ex)/2,(ny+ey)/2-len*.1,thick*.14],[ex,ey,.6]],NEAR);
          for(let k=0;k<9;k++){const q=.35+rand()*.65;leaf(c,nx+(ex-nx)*q,ny+(ey-ny)*q,Math.PI/2-side*(.1+rand()*1.1),u*(.055+rand()*.075),u*.0085,NEAR);}
        }
        x=nx;y=ny;
      }
    }
  }
  const bambooLeft=(c,w,h,rand)=>stalks(c,w,h,rand,[[.015,.034,.05],[.085,.022,.07],[.135,.027,.02],[.185,.012,.12]]);
  const bambooRight=(c,w,h,rand)=>stalks(c,w,h,rand,[[.985,.036,-.06],[.93,.02,-.08],[.89,.027,-.02],[.855,.011,-.08]]);
  function pine(c,w,h,rand){
    const u=Math.min(w,h),tall=w<h,tuft=(x,y,s)=>{
      for(let i=0;i<46;i++){const a=Math.PI+(i/45)*Math.PI+(rand()-.5)*.12,l=s*(.72+rand()*.34);ribbon(c,[[x,y,s*.05],[x+Math.cos(a)*l,y+Math.sin(a)*l*.62,.4]],NEAR);}
      c.fillStyle=NEAR;c.beginPath();c.ellipse(x,y-s*.08,s*.74,s*.2,0,0,tau);c.fill();
    };
    const limb=(points,width,s)=>{
      const path=[];for(let i=0;i<=22;i++){const q=i/22,p=1-q,[a,b,d]=points;path.push([(p*p*a[0]+2*p*q*b[0]+q*q*d[0])*w+(rand()-.5)*u*.008,(p*p*a[1]+2*p*q*b[1]+q*q*d[1])*h+(rand()-.5)*u*.01,u*width*(1-q*.8)]);}
      ribbon(c,path,NEAR);for(let i=7;i<=22;i+=3)tuft(path[i][0]+(rand()-.5)*u*.05,path[i][1]-u*.012,u*s*(.7+rand()*.55));
    };
    const y=(shore(w,h)/h-.01)/.98;
    limb([[1.03,.98*y],[.88,.62*y],[.955,.1*y]],.075,.07);
    limb([[.945,.46*y],[.88,.36*y],[.8,.4*y]],.024,.066);limb([[.95,.27*y],[.84,.15*y],[.7,.13*y]],.028,.07);limb([[.955,.14*y],[.9,.03],[.82,.045]],.018,.062);limb([[.94,.6*y],[1,.5*y],[1.04,.53*y]],.02,.06);
  }
  function cranes(c,w,h){
    const m=moonOf(w,h),u=Math.min(w,h);
    for(const [dx,dy,s,a] of w<h?[[-.72,-1.16,.16,-.25],[.02,-1.3,.12,-.38],[-1.02,-.86,.09,-.2]]:[[-.95,-.8,.135,-.25],[-1.5,-.6,.095,-.12],[-.42,-1.02,.09,-.38],[-1.95,-.78,.07,-.2]])crane(c,m.x+dx*m.r,m.y+dy*m.r,u*s,a,null,NEAR);
  }
  function strands(c,w,h,rand,from,to){
    const u=Math.min(w,h);ribbon(c,[[from*w,-u*.02,u*.03],[(from+to)/2*w,u*.022,u*.022],[to*w,u*.012,u*.005]],NEAR);
    for(let i=0;i<30;i++){
      const q=i/29,x=(from+(to-from)*q)*w+(rand()-.5)*u*.02,len=h*(.1+rand()**1.4*(w<h?.2:.34))*(1-q*.6),bend=u*(rand()-.35)*.07,path=[];
      for(let j=0;j<=24;j++){const p=j/24;path.push([x+bend*Math.sin(p*2.3),u*.012+p*len,u*.0032*(1-p*.6)]);}ribbon(c,path,NEAR);
      for(let j=2;j<=24;j++)for(const side of [-1,1])if(rand()<.74)leaf(c,path[j][0],path[j][1],Math.PI/2+side*(.25+rand()*.5),u*(.024+rand()*.022),u*.0042,NEAR);
    }
  }
  function pavilion(c,w,h){
    const u=Math.min(w,h),s=u*(w<h?.2:.2),x=w*(w<h?.17:.115),y=crest(x,w,h,3)+u*.012;
    c.save();c.translate(x,y);c.scale(s/100,s/100);
    const light=c.createRadialGradient(0,-38,2,0,-38,74);light.addColorStop(0,'#ffb45aaa');light.addColorStop(1,'#ff9a3a00');c.fillStyle=light;c.fillRect(-90,-120,180,150);
    c.fillStyle='#ffc26e';c.fillRect(-34,-56,68,44);
    c.fillStyle=NEAR;c.fillRect(-60,-10,120,16);c.fillRect(-52,-15,104,6);
    for(const p of [-42,-15,12,38])c.fillRect(p,-62,4.4,52);for(let i=-40;i<40;i+=7)c.fillRect(i,-25,1.5,12);c.fillRect(-42,-26,84,2.4);c.fillRect(-42,-58,84,5);
    const roof=(y0,half,height,neck)=>{c.beginPath();c.moveTo(-half-9,y0-9);c.quadraticCurveTo(-half*.86,y0+3,-half*.5,y0+2);c.lineTo(half*.5,y0+2);c.quadraticCurveTo(half*.86,y0+3,half+9,y0-9);c.quadraticCurveTo(half*.62,y0-height*.35,neck,y0-height);c.lineTo(-neck,y0-height);c.quadraticCurveTo(-half*.62,y0-height*.35,-half-9,y0-9);c.fill();};
    roof(-60,60,27,24);c.fillRect(-23,-98,46,14);c.fillStyle='#ffb45a';for(const p of [-17,-5,7])c.fillRect(p,-95,9,8);c.fillStyle=NEAR;roof(-97,40,36,3);
    ribbon(c,[[0,-131,6],[0,-138,9],[0,-150,.6]],NEAR);
    for(const p of [-64,64]){c.fillRect(p-.5,-70,1,12);c.fillStyle='#e2522f';c.beginPath();c.ellipse(p,-54,4.6,5.6,0,0,tau);c.fill();c.fillStyle=NEAR;}
    c.restore();
  }
  function lake(c,w,h,rand){
    ground(c,w,h,rand,3,.7);pavilion(c,w,h);
    const m=moonOf(w,h),u=Math.min(w,h);
    const x=m.x-m.r*1.25,y=shore(w,h)+h*.075,s=u*.075;
    c.save();c.shadowColor='#7da5d8';c.shadowBlur=u*.012;
    ribbon(c,[[x-s,y-s*.24,.6],[x-s*.4,y,s*.2],[x+s*.5,y,s*.2],[x+s*1.2,y-s*.3,.6]],'#0a1730');ribbon(c,[[x+s*.2,y,s*.28],[x+s*.2,y-s*.42,s*.15],[x+s*.18,y-s*.52,.5]],'#0a1730');ribbon(c,[[x-s*.12,y-s*.42,.5],[x+s*.2,y-s*.58,s*.1],[x+s*.52,y-s*.42,.5]],'#0a1730');c.restore();
  }
  // Lotus: tall leaves and blossoms growing out of the near water.
  function lotusPad(c,x,y,rx,tilt,rand){
    const ry=rx*(.26+rand()*.12);c.save();c.translate(x,y);c.rotate(tilt);
    const edge=[];for(let i=0;i<40;i++){const a=i/40*tau;edge.push([Math.cos(a)*rx*(1+.035*Math.sin(a*7+x)),Math.sin(a)*ry*(1+.13*Math.sin(a*5+y))+(Math.sin(a)>0?ry*.5*Math.sin(a):0)]);}
    const g=c.createLinearGradient(0,-ry,0,ry*1.6);g.addColorStop(0,'#13294e');g.addColorStop(.6,'#0a1731');g.addColorStop(1,NEAR);
    c.fillStyle=g;c.beginPath();for(const p of edge)c.lineTo(...p);c.closePath();c.fill();
    c.strokeStyle='rgba(126,164,214,.5)';c.lineWidth=Math.max(.7,rx*.012);c.beginPath();for(let i=20;i<=40;i++)c.lineTo(...edge[i%40]);c.stroke();
    c.strokeStyle='rgba(126,164,214,.16)';for(let i=0;i<11;i++){const p=edge[Math.round(i/11*40)];c.beginPath();c.moveTo(0,-ry*.1);c.quadraticCurveTo(p[0]*.5,p[1]*.4,p[0]*.94,p[1]*.94);c.stroke();}
    c.restore();
  }
  function lotusBloom(c,x,y,s,open,rand){
    c.save();c.translate(x,y);c.rotate((rand()-.5)*.35);
    const tones=['#8f3a4c','#c4606c','#e59a98','#f6cdbf'];
    for(let ring=0;ring<3;ring++){const n=7-ring*2;for(let i=0;i<n;i++){const q=n>1?i/(n-1)-.5:0;leaf(c,0,0,-Math.PI/2+q*open*(1.9-ring*.5),s*(.8+ring*.12-Math.abs(q)*.16),s*.3,tones[ring+(i%2)]);}}
    c.restore();
  }
  const lotus=(plants)=>(c,w,h,rand)=>{
    const u=Math.min(w,h),tall=w<h,s=tall?.72:1;
    for(const [x0,y0,size,kind] of plants){
      const x=w*x0,y=h*(tall?.6+(y0-.5)*.72:y0),root=x+(rand()-.5)*u*.1;
      ribbon(c,[[root,h*1.03,u*.0075],[(root+x)/2+(rand()-.5)*u*.05,(h+y)/2,u*.006],[x,y,u*.0045]],'#071126');
      if(kind)lotusBloom(c,x,y,u*size*s*.62,kind,rand);else lotusPad(c,x,y,u*size*s,(rand()-.5)*.3,rand);
    }
  };
  const lotusLeft=lotus([[.03,.6,.1],[.105,.5,.13,1.1],[.16,.7,.12],[.06,.8,.15],[.235,.63,.1,.9],[.25,.86,.13],[.135,.93,.16],[.31,.78,.075,.35],[.345,.95,.1]]);
  const lotusRight=lotus([[.97,.55,.11],[.905,.64,.09,1],[.93,.8,.15],[.855,.9,.12],[.99,.93,.15],[.8,.82,.065,.4]]);
  // Reeds on the bank and a skein of geese crossing the moon.
  const reeds=(from,to,count)=>(c,w,h,rand)=>{
    const u=Math.min(w,h);
    for(let i=0;i<count;i++){
      const x=w*(from+(to-from)*rand()),y=shore(w,h)-h*.02,len=h*(w<h?.12+rand()*.18:.22+rand()*.32),lean=(.1+rand()*.32)*(from<.5?1:-1),path=[];
      for(let j=0;j<=10;j++){const q=j/10;path.push([x+lean*len*q*q,y-len*q,u*.005*(1-q*.6)]);}ribbon(c,path,NEAR);
      for(let k=0;k<3;k++){const q=.15+rand()*.4;leaf(c,x+lean*len*q*q,y-len*q,-Math.PI/2+lean+(rand()-.5)*1.1,len*(.3+rand()*.25),u*.006,NEAR);}
      // Feathery head, silvered where it faces the moon.
      const [tx,ty]=path[10],plume=u*(.05+rand()*.045);
      for(let k=0;k<44;k++){const q=rand(),a=-Math.PI/2+lean*2.4+(rand()-.5)*1.1,l=plume*(.28+rand()*.3);const px=tx-lean*plume*(1-q)*.6+lean*plume*q*1.1,py=ty+plume*(.5-q*1.15);ribbon(c,[[px,py,u*.0028],[px+Math.cos(a)*l,py+Math.sin(a)*l+l*.24*Math.abs(lean)*3,.3]],k%6?NEAR:'#6f86ad');}
    }
  };
  function geese(c,w,h){
    const m=moonOf(w,h),u=Math.min(w,h),tall=w<h,x0=m.x-m.r*(tall?.1:.35),y0=m.y-m.r*(tall?1.12:.62);
    for(let i=0;i<9;i++){
      const arm=i%2?1:-1,n=Math.ceil(i/2),x=x0-n*u*.075-(arm>0?u*.012:0),y=y0+arm*n*u*.034-n*u*.012,s=u*(.034-n*.0024),flap=Math.sin(i*2.1)*.35;
      ribbon(c,[[x-s*.95,y+s*.1,.4],[x-s*.3,y+s*.02,s*.2],[x+s*.4,y-s*.02,s*.17],[x+s*1.05,y-s*.12,.8]],NEAR);
      for(const side of [-1,1])ribbon(c,[[x+s*.08,y,s*.3],[x-s*.2+side*s*.12,y-s*(.55+flap*side*.4),s*.22],[x-s*.62+side*s*.3,y-s*(.92+flap*side),.4]],NEAR);
    }
  }
  // Autumn maple over a stone arch bridge.
  function maple(c,w,h,rand){
    const u=Math.min(w,h),tall=w<h,tips=[];
    // Neither twig nor leaf may hang into the part of the sky kept for words.
    const free=(x,y,r=0)=>tall?y+r<h*.172:x-r>w*.735||y+r<h*.097;
    bough(c,w,h,rand,w*1.02,h*(tall?.02:.07),Math.PI-.02,u*(tall?.42:.4),u*.028,0,tall?-.05:-.25,tips,free);bough(c,w,h,rand,w*1.02,h*(tall?.075:.25),Math.PI+.12,u*(tall?.2:.26),u*.018,0,-.4,tips,free);if(!tall)bough(c,w,h,rand,w*1.02,h*.01,Math.PI-.25,u*.28,u*.015,1,.2,tips,free);
    const colors=['#c4452c','#e2793a','#8d2a24',NEAR,'#d95f34'];
    tips.forEach(([x,y],i)=>{for(let k=0;k<2;k++){
      const s=u*(.011+rand()*.012),px=x+(rand()-.5)*u*.045,py=y+(rand()-.3)*u*.045;if(!free(px,py,s*1.15))continue;c.save();c.translate(px,py);c.rotate(rand()*tau);c.fillStyle=colors[(i+k*3)%5];c.beginPath();
      for(let j=0;j<5;j++){const a=-Math.PI/2+(j-2)*.86,l=s*[.66,.95,1.15,.95,.66][j];c.lineTo(Math.cos(a-.4)*s*.34,Math.sin(a-.4)*s*.34);c.lineTo(Math.cos(a-.13)*l*.64,Math.sin(a-.13)*l*.64);c.lineTo(Math.cos(a)*l,Math.sin(a)*l);c.lineTo(Math.cos(a+.13)*l*.64,Math.sin(a+.13)*l*.64);}
      c.lineTo(s*.05,s*.75);c.lineTo(-s*.05,s*.75);c.closePath();c.fill();c.restore();}});
  }
  function bridge(c,w,h,rand){
    ground(c,w,h,rand,5,.8);
    const u=Math.min(w,h),tall=w<h,x=w*(tall?.2:.17),y=shore(w,h)+h*.004,R=u*(tall?.115:.125),half=u*(tall?.33:.36),deck=q=>y-R*1.42*Math.cos(q*Math.PI/2)**1.25-u*.012;
    c.fillStyle=NEAR;c.beginPath();c.moveTo(x-half,y);for(let i=0;i<=60;i++){const q=i/30-1;c.lineTo(x+q*half,deck(q));}c.lineTo(x+half,y);c.closePath();c.fill();
    c.globalCompositeOperation='destination-out';c.beginPath();c.arc(x,y,R,Math.PI,0);c.lineTo(x+R,y+h*.02);c.lineTo(x-R,y+h*.02);c.fill();c.globalCompositeOperation='source-over';
    c.strokeStyle='rgba(120,156,206,.34)';c.lineWidth=u*.0016;c.beginPath();c.arc(x,y,R*1.05,Math.PI*1.02,-Math.PI*.02);c.stroke();
    for(let i=0;i<13;i++){const a=Math.PI+(i+.5)/13*Math.PI;c.beginPath();c.moveTo(x+Math.cos(a)*R*1.05,y+Math.sin(a)*R*1.05);c.lineTo(x+Math.cos(a)*R*1.2,y+Math.sin(a)*R*1.2);c.stroke();}
    c.strokeStyle=NEAR;c.lineWidth=u*.0055;c.beginPath();for(let i=0;i<=60;i++){const q=(i/30-1)*.96;c.lineTo(x+q*half,deck(q)-u*.034);}c.stroke();
    c.fillStyle=NEAR;for(let i=0;i<=12;i++){const q=(i/6-1)*.96;c.fillRect(x+q*half-u*.003,deck(q)-u*.046,u*.006,u*.05);c.beginPath();c.arc(x+q*half,deck(q)-u*.049,u*.0056,0,tau);c.fill();}
  }
  // A hill pagoda on the night of the sky lanterns.
  function pagoda(c,w,h,rand){
    ground(c,w,h,rand,7,.8);
    const u=Math.min(w,h),tall=w<h,x=w*(tall?.15:.13),y=crest(x,w,h,7)+u*.012,s=(tall?h*.3:h*.47)/100;
    c.save();c.translate(x,y);c.scale(s,s);
    const g=c.createRadialGradient(0,-40,4,0,-40,60);g.addColorStop(0,'#ffb45a55');g.addColorStop(1,'#ff9a3a00');c.fillStyle=g;c.fillRect(-60,-100,120,120);
    c.fillStyle=NEAR;c.fillRect(-19,-3,38,6);c.fillRect(-16,-5,32,3);
    let base=-5;for(let i=0;i<6;i++){
      const half=11.5-i*1.35,tier=12.4-i*.7;c.fillStyle=NEAR;c.fillRect(-half,base-tier,half*2,tier);
      c.fillStyle='#ffc26e';for(const p of i<4?[-.62,0,.62]:[-.4,.4]){c.beginPath();c.roundRect(p*half-1.35,base-tier*.72,2.7,tier*.5,[1.3,1.3,0,0]);c.fill();}
      c.fillStyle=NEAR;const e=half+6.2,t=base-tier;c.beginPath();c.moveTo(-e,t-1.6);c.quadraticCurveTo(-half*.9,t+1.5,-half*.3,t+1.3);c.lineTo(half*.3,t+1.3);c.quadraticCurveTo(half*.9,t+1.5,e,t-1.6);c.quadraticCurveTo(half*.95,t-1.5,half*.82,t-4.2);c.lineTo(-half*.82,t-4.2);c.quadraticCurveTo(-half*.95,t-1.5,-e,t-1.6);c.fill();
      c.fillRect(-e+.6,t-1.4,.4,2.6);c.fillRect(e-1,t-1.4,.4,2.6);base=t-3.2;
    }
    ribbon(c,[[0,base+1,5],[0,base-3,2.4],[0,base-5,3.2],[0,base-7,1.6],[0,base-9,2.2],[0,base-16,.3]],NEAR);c.restore();
  }
  const lanterns=(list)=>(c,w,h)=>{
    const u=Math.min(w,h);
    for(const [x0,y0,s0,lean] of list){
      const s=u*s0;c.save();c.translate(w*x0,h*y0);c.rotate(lean);
      const halo=c.createRadialGradient(0,s*.2,0,0,s*.2,s*2.6);halo.addColorStop(0,'rgba(255,170,80,.42)');halo.addColorStop(1,'rgba(255,140,60,0)');c.fillStyle=halo;c.fillRect(-s*2.6,-s*2.4,s*5.2,s*5.2);
      const g=c.createLinearGradient(0,-s*.75,0,s*.7);g.addColorStop(0,'#b8412a');g.addColorStop(.55,'#ee8a3c');g.addColorStop(1,'#ffe3a0');c.fillStyle=g;
      c.beginPath();c.moveTo(-s*.36,s*.66);c.bezierCurveTo(-s*.62,s*.1,-s*.66,-s*.74,0,-s*.8);c.bezierCurveTo(s*.66,-s*.74,s*.62,s*.1,s*.36,s*.66);c.closePath();c.fill();
      c.fillStyle='#fff3c4';c.beginPath();c.ellipse(0,s*.62,s*.33,s*.07,0,0,tau);c.fill();c.restore();
    }
  };
  // Looking out through a lattice window, plantains beyond it.
  function plantain(c,w,h,rand){
    const u=Math.min(w,h),tall=w<h,foot=[w*(tall?.1:.17),shore(w,h)-h*.01];
    for(const [angle,len,bend] of [[-2.05,.5,-.5],[-1.72,.66,-.22],[-1.42,.7,.42],[-1.12,.6,.75],[-.8,.44,.8]]){
      const L=(tall?h*.36:h*.86)*len,n=26,spine=[];let a=angle,x=foot[0],y=foot[1];
      for(let i=0;i<=n;i++){spine.push([x,y,a]);a+=bend/n*(1+i/n*1.6);x+=Math.cos(a)*L/n;y+=Math.sin(a)*L/n;}
      const wide=q=>q<.2?u*.006:L*.135*Math.sin(Math.PI*((q-.2)/.8)**.62);
      // Each half is torn into strips along the veins.
      for(const side of [-1,1])for(let i=5;i<n;i++){
        if(rand()<.1)continue;const p=spine[i],q=spine[i+1],s0=wide(i/n),s1=wide((i+1)/n)*(.86+rand()*.2),drop=.42;
        const off=(v,s,k)=>[v[0]+Math.cos(v[2]+side*(Math.PI/2-drop))*s*k,v[1]+Math.sin(v[2]+side*(Math.PI/2-drop))*s*k];
        c.fillStyle=NEAR;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(...off(p,s0,1));c.lineTo(...off(q,s1,1.02));c.lineTo(q[0],q[1]);c.fill();
      }
      ribbon(c,spine.map(([px,py],i)=>[px,py,u*.013*(1-i/n*.85)]),NEAR);
      c.strokeStyle='rgba(110,148,204,.42)';c.lineWidth=u*.0016;c.beginPath();for(const p of spine.slice(4))c.lineTo(p[0],p[1]);c.stroke();
    }
  }
  function casement(c,w,h){
    const u=Math.min(w,h),tall=w<h,bar=u*.0085,panel=(x,wide,flip)=>{
      c.save();c.translate(x,0);if(flip)c.scale(-1,1);
      const cols=tall?1:2,cell=wide/cols,rows=Math.ceil(h/cell);c.strokeStyle=NEAR;c.lineWidth=bar;
      // Stepped 步步錦 lattice.
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const px=i*cell,py=j*cell;c.strokeRect(px+cell*.27,py+cell*.27,cell*.46,cell*.46);
        c.beginPath();for(const [a,b,d,e] of [[.5,0,.5,.27],[.5,.73,.5,1],[0,.5,.27,.5],[.73,.5,1,.5]]){c.moveTo(px+cell*a,py+cell*b);c.lineTo(px+cell*d,py+cell*e);}c.stroke();
        c.strokeRect(px,py,cell,cell);
      }
      c.fillStyle=NEAR;c.fillRect(-u*.012,0,u*.024,h);c.fillRect(wide-u*.013,0,u*.026,h);
      c.fillStyle='rgba(126,164,214,.3)';c.fillRect(wide+u*.0115,0,Math.max(1,u*.0014),h);c.restore();
    };
    const side=w*(tall?.1:.1);panel(0,side,false);panel(w,side,true);
    c.fillStyle=NEAR;c.fillRect(0,0,w,h*.028);c.fillRect(0,h*(tall?.975:.965),w,h);c.fillRect(0,h*.045,w,u*.006);
    for(let x=side;x<w-side;x+=u*.075)c.fillRect(x,h*.02,u*.006,h*.03);
    // Carved brackets soften the corners.
    for(const s of [-1,1]){c.save();c.translate(s<0?side:w-side,h*.045);c.scale(-s*u*.13,u*.13);c.beginPath();c.moveTo(0,0);c.lineTo(1.5,0);c.bezierCurveTo(1.25,.3,.95,.08,.8,.34);c.bezierCurveTo(.66,.6,.36,.4,.3,.75);c.quadraticCurveTo(.24,1.05,0,1.15);c.closePath();c.fill();c.restore();}
  }
  function palaceLantern(c,w,h){
    const u=Math.min(w,h),tall=w<h,x=w*(tall?.24:.225),y=h*(tall?.13:.2),s=u*(tall?.062:.05);
    c.fillStyle=NEAR;c.fillRect(x-u*.0012,h*.04,u*.0024,y-s-h*.04);
    const halo=c.createRadialGradient(x,y,0,x,y,s*4.2);halo.addColorStop(0,'rgba(255,120,60,.42)');halo.addColorStop(1,'rgba(255,110,50,0)');c.fillStyle=halo;c.fillRect(x-s*4.2,y-s*4.2,s*8.4,s*8.4);
    const g=c.createRadialGradient(x,y,0,x,y,s*1.2);g.addColorStop(0,'#ffc77a');g.addColorStop(.5,'#dd4a2c');g.addColorStop(1,'#83201f');c.fillStyle=g;c.beginPath();c.ellipse(x,y,s*1.12,s*.86,0,0,tau);c.fill();
    c.strokeStyle='rgba(70,10,14,.6)';c.lineWidth=u*.0014;for(const k of [.3,.65,.94]){c.beginPath();c.ellipse(x,y,s*1.12*k,s*.86,0,0,tau);c.stroke();}
    c.fillStyle=NEAR;c.fillRect(x-s*.5,y-s*.98,s,s*.18);c.fillRect(x-s*.5,y+s*.8,s,s*.18);
    for(let i=-4;i<=4;i++)ribbon(c,[[x+i*s*.09,y+s*.95,u*.002],[x+i*s*.1,y+s*1.6,u*.0018],[x+i*s*.12,y+s*2.25,.4]],'#a3302a');
  }
  // ink: where the brush first touches, as fractions. wind: the rooted corner. near: too close to be mirrored.
  // clear: share of the frame words leave free, on the right when wide and on top when tall.
  const bank=(k,grass=1)=>({paint:(c,w,h,r)=>ground(c,w,h,r,k,grass),ink:[.1,.75]});
  const scenes=[
    {name:'plum',k:0,layers:[bank(0),{paint:plumSide,ink:[.96,.72],wind:[1,1]},{paint:plumCorner,ink:[0,.05],wind:[0,0]}]},
    {name:'bridge',k:5,clear:[.22,.1],layers:[{paint:bridge,ink:[.05,.72]},{paint:maple,ink:[1,.12],wind:[1,0]}]},
    {name:'bamboo',k:1,layers:[bank(1,1.6),{paint:bambooLeft,ink:[.08,.8],wind:[0,1]},{paint:bambooRight,ink:[.94,.8],wind:[1,1]}]},
    {name:'lantern',k:7,layers:[{paint:pagoda,ink:[.12,.74]},{paint:lanterns([[.33,.13,.034,.08],[.24,.33,.022,-.1],[.47,.07,.02,.05],[.9,.3,.03,-.06],[.83,.1,.022,.1]]),ink:[.3,.2],fly:true},{paint:lanterns([[.4,.27,.015,-.08],[.29,.05,.016,.1],[.96,.12,.036,.06],[.88,.5,.016,.05],[.06,.12,.026,-.05]]),ink:[.9,.3],fly:true}]},
    {name:'pine',k:2,layers:[bank(2),{paint:pine,ink:[.97,.7],wind:[1,1]},{paint:cranes,ink:[.3,.2],fly:true}]},
    {name:'lotus',k:4,layers:[bank(4,.6),{paint:lotusLeft,ink:[.08,1],wind:[0,1],near:true},{paint:lotusRight,ink:[.95,1],wind:[1,1],near:true}]},
    {name:'willow',k:3,layers:[{paint:lake,ink:[.1,.72]},{paint:(c,w,h,r)=>strands(c,w,h,r,1.02,w<h?.74:.79),ink:[.92,0],wind:[.5,0]},{paint:(c,w,h,r)=>strands(c,w,h,r,-.02,w<h?.24:.25),ink:[.08,0],wind:[.5,0]}]},
    {name:'reeds',k:6,layers:[bank(6,1.4),{paint:reeds(-.02,.27,30),ink:[.05,.75],wind:[0,.74]},{paint:reeds(.88,1.02,17),ink:[.97,.75],wind:[1,.74]},{paint:geese,ink:[.7,.1],fly:true}]},
    {name:'window',k:8,layers:[bank(8),{paint:plantain,ink:[.15,.74],wind:[.15,.74]},{paint:casement,ink:[0,0],near:true},{paint:palaceLantern,ink:[.22,.1],wind:[.225,.04],near:true}]}
  ];
  F.LetterScenes={scenes,far,mirror,squash,crest,shore,moonOf};
})();
