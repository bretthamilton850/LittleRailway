'use strict';
/* ---------- vehicles ---------- */
const WCACHE={};
function wheelMesh(r,col,spoked){const key=r+'|'+col+'|'+spoked;if(WCACHE[key]&&WCACHE[key].rl===RL)return WCACHE[key].m;const g=new GB(),R=[0,0,Math.PI/2];
  if(spoked){g.add(torP(r*.92,r*.07,26,8),{c:col,r:.45,m:.2,rot:R});g.add(torP(r*.985,r*.045,26,6),{c:0x9aa0a6,r:.3,m:.9,rot:R});
    for(let k=0;k<8;k++)g.box(.07,r*1.84,.08,{c:col,r:.45,m:.2,rot:[k*Math.PI/8,0,0]});g.cx(r*.2,.22,{c:col,r:.45,m:.2},12);g.box(.09,r*.42,r*.62,{c:col,r:.45,m:.2,at:[0,-r*.56,0]});g.cx(.07,.34,{c:0x9aa0a6,r:.3,m:.9,at:[0,r*.46,0]},8)}
  else{g.cx(r,.13,{c:0x2e3033,r:.45,m:.7},20);g.cx(r*1.05,.03,{c:0x2e3033,r:.45,m:.7,at:[-.065,0,0]},20);g.cx(r*.32,.26,{c:0x707479,r:.4,m:.8},10);g.cx(r*.86,.135,{c:0x8f949a,r:.3,m:.9},20)}
  const m=g.mesh();WCACHE[key]={m,rl:RL};return m}
function newV(len,bh){return{g:new GB(),gl:new GB(),it:new GB(),dc:new GB(),fg:new GB(),atlas:null,parts:[],len,bh,smoke:null,cab:null,lamps:[]}}
function wheels(v,zs,r,col,spoked){for(const z of zs)for(const sx of[-1,1])v.parts.push({m:wheelMesh(r,col,spoked),kind:'wheel',x:sx*.72,y:r,z,r})}
function bogie(v,z,wb,r,fx=1){const g=v.g;for(const sx of[-1,1]){g.box(.16,.42,wb+1.1,{c:0x2a2c2f,r:.7,m:.3,at:[sx*fx,r+.05,z]});for(const dz of[-wb/2,wb/2])g.cx(.14,.24,{c:0x3a3d40,m:.5,r:.5,at:[sx*(fx+.13),r,z+dz]},10);g.cyl(.12,.12,.34,8,{c:0x555a60,m:.6,r:.4,at:[sx*fx,r+.42,z]})}
  g.box(2.1,.3,.5,{c:0x2a2c2f,r:.7,at:[0,r+.25,z]});wheels(v,[z-wb/2,z+wb/2],r,0,false)}
function couplers(v,style){const g=v.g,h=v.len/2;for(const s of[1,-1]){if(style==='buffer'){g.box(2.5,.4,.14,{c:0x7a1f18,r:.6,at:[0,1.05,s*(h-.07)]});for(const x of[-.85,.85]){g.cz(.13,.4,{c:0x222222,m:.5,r:.5,at:[x,1.05,s*(h+.18)]},10);g.cz(.2,.05,{c:0x333333,m:.6,r:.4,at:[x,1.05,s*(h+.4)]},14)}}
  else{g.box(.32,.26,.55,{c:0x2b2b2b,m:.5,r:.5,at:[0,.95,s*(h+.2)]})}}}
const PI=Math.PI;
function coachLoft(len,W,H,base,e,colF){const rings=[];const h=len/2;for(const z of[-h,-h*.5,0,h*.5,h])rings.push({z,w:W,h:H,yc:base+H/2,e});return loftP(rings,40,colF,true,true)}
/* an open wagon's body, hollow: walls with a rim along the top, darker inside, a floor and sheets sloping down to it at the
   ends. W by L inside, from the floor y0 to the rim y1; C outside, I inside; sl how far the end sheets reach in */
function tub(g,W,L,y0,y1,C,I,o={}){const F=o.F,B=(w,h,d,c,x,y,z,q={})=>F?g.box(w,h,d,{c,r:.75,m:.2,R:F.R,at:placeIn(F,[x,y,z]),...q}):g.box(w,h,d,{c,r:.75,m:.2,at:[x,y,z],...q}),H=y1-y0,t=o.t||.08,m=(y0+y1)/2,sl=o.sl||0;
  for(const s of[-1,1]){B(t,H,L+2*t,C,s*(W/2+t/2),m,0,{mode:6});B(.02,H-.05,L,I,s*(W/2-.01),m,0,{r:.95,m:0});B(W,H,t,C,0,m,s*(L/2+t/2),{mode:6});B(W,H-.05,.02,I,0,m,s*(L/2-.01),{r:.95,m:0});B(.16,.13,L+2*t+.08,C,s*(W/2+t/2+.02),y1,0);B(W+.1,.13,.16,C,0,y1,s*(L/2+t/2+.02));
    if(sl){const l=Math.hypot(sl,H*.7),a=Math.atan2(H*.7,sl),RR=eul([s*(a-0),0,0]);g.box(W-.04,.03,l,{c:I,r:.95,R:F?mulR(F.R,eul([-s*a,0,0])):eul([-s*a,0,0]),at:F?placeIn(F,[0,y0+H*.35,s*(L/2-sl/2)]):[0,y0+H*.35,s*(L/2-sl/2)]})}}
  B(W,.06,L,I,0,y0+.02,0,{r:.97,m:0});if(o.tie)for(const z of o.tie)B(W,.09,.09,C,0,y1-.32,z)}
function buildCar(id,eng,idx=0){let v;
  if(id==='box')return ovBoxcar(idx);if(id==='hop')return ovHopper();if(id==='stock')return ovStockcar(idx);   // the Overland Route's mixed freight (overland.js)
  if(id==='coach'){v=eng==='steam'?teakCoach():eng==='diesel'?pullmanCoach():eng==='shinkansen'?shinkansenCar(false,idx%3===1,idx):eng==='zero'?zeroCar(false,idx%2===1,idx):eng==='hst'?mk3Coach(idx):eng==='ea'?boCoach(idx):eng==='hudson'?nycCoach(idx):eng==='re460'?ewCoach(idx,false):eng==='f7'?atsfCoach(idx):eng==='tgv'?tgvCoach(idx):eng==='class710'?class710Car(false,idx%2===0):eng==='cta7000'?(idx%2===0?flipV(ctaCar()):ctaCar()):eng==='nrclass'?nrCoach(idx):eng==='black5'?mk1Coach(idx):eng==='gp40'?rmCoach(idx):eng==='jupiter'?jvCar(idx):eng==='ice3'?ice3Car(false,idx===1):eng==='e5'?e5Car(E5S,false,idx===1):eng==='e6'?e5Car(E6S,false,idx===1):waratahCar(false,idx%2===0);v.kind='coach';return v}
  if(id==='logcar'){v=newV(14,4.6);const g=v.g;g.box(2.7,.3,13.6,{c:0x5a4636,r:.85,mode:2,at:[0,1.4,0]});g.box(2.2,.35,13.6,{c:0x2a2c2f,at:[0,1.1,0]});
    for(let z=-6;z<=6;z+=3)for(const sx of[-1,1])g.box(.14,2.0,.14,{c:0x2a2c2f,m:.4,at:[sx*1.3,2.5,z]});for(const s of[1,-1])g.box(2.7,1.6,.15,{c:0x3a2c20,mode:2,at:[0,2.3,s*6.7]});
    bogie(v,4.6,2.0,.46);bogie(v,-4.6,2.0,.46);couplers(v,'buffer');const lg=new GB();logBundle(lg,12.6,{rows:[[-.9,0],[-.3,0],[.3,0],[.9,0],[-.6,.55],[0,.55],[.6,.55],[-.3,1.1],[.3,1.1]]});
    v.parts.push({m:lg.mesh(),kind:'load',x:0,y:1.55,z:0});v.load=0;v.kind='logcar';return v}
  if(id==='flat'){   /* a steel flatcar of the forties: a planked deck on side sills with stake pockets, a hand brake at one end; its load
       by idx (rhLoad in rathole.js), a part of its own */
    v=newV(14,4.6);const g=v.g,fg=v.fg;const BR={c:0x7a4a3a,r:.8,m:.15},DK={c:0x2a2c2f,r:.7,m:.3};
    g.box(.8,.55,13.2,{...BR,at:[0,.95,0]});for(const sx of[-1,1]){g.box(.16,.5,13.7,{...BR,at:[sx*1.36,1.22,0]});for(let z=-6;z<=6;z+=1.5)g.box(.1,.28,.2,{...DK,at:[sx*1.47,1.26,z]})}
    for(let z=-6;z<=6;z+=2)g.box(2.6,.2,.2,{...BR,at:[0,1.15,z]});for(const z of[-6.8,6.8])g.box(2.86,.55,.2,{...BR,at:[0,1.2,z]});g.box(2.84,.12,13.8,{c:0x8a745a,r:.94,mode:2,at:[0,1.5,0]});for(let z=-6.6;z<6.8;z+=.6)fg.box(2.85,.02,.03,{c:0x4a3c2e,r:1,at:[0,1.565,z]});
    bogie(v,4.6,1.68,.42);bogie(v,-4.6,1.68,.42);couplers(v,'none');for(const sx of[-1,1])g.box(.02,.26,2.6,{c:0xdedcd2,r:.7,at:[sx*1.445,1.24,sx*2.2]});
    g.cyl(.03,.03,.9,6,{...DK,at:[1.1,1.95,-6.72]});fg.cyl(.26,.26,.04,14,{...DK,at:[1.1,2.4,-6.72]});for(const z of[-6.9,6.9]){for(const sx of[-1,1])fg.box(.5,.04,.04,{c:0xdedcd2,at:[sx*1.0,1.05,z]});fg.cz(.05,.6,{c:0x1a1a1a,at:[.4,.8,z]},6)}
    const lg=new GB();rhLoad(lg,I3,[0,0,0],idx%6);v.parts.push({m:lg.mesh(),kind:'load',x:0,y:1.56,z:0});v.load=0;v.kind='flat';return v}
  if(id==='coal'){   // a steel coal hopper: black, with the heaped coal as the load part (it works like the ore hopper)
    v=newV(10.5,3.1);const g=v.g;const K={c:0x2a2b2d,r:.6,m:.45,mode:6};tub(g,2.72,9.5,1.62,3.72,0x2e2f32,0x35322f,{sl:1.1,tie:[-1.6,1.6]});
    for(let z=-4;z<=4;z+=1.6)for(const sx of[-1,1])g.box(.08,2.3,.14,{c:0x1c1d1f,m:.5,at:[sx*1.48,2.65,z]});
    for(const sx of[-1,1])g.box(.04,.5,1.2,{c:0xe8e4d8,r:.6,at:[sx*1.475,2.3,0]});
    for(const z of[-2.4,2.4]){g.cyl(1.4,.35,1.4,4,{...K,rot:[0,PI/4,0],s:[1,1,1.2],at:[0,1.05,z]});g.box(.8,.12,.9,{c:0x333333,at:[0,.38,z]})}g.box(2.4,.3,10,{c:0x2a2c2f,at:[0,1.5,0]});
    bogie(v,3.1,1.9,.46);bogie(v,-3.1,1.9,.46);couplers(v,'none');const hg=new GB(),CO={c:0x141416,r:.4,m:.25};hg.box(2.66,.2,9.4,CO);const R=rng(9);
    for(let k=0;k<34;k++)hg.add(sphP(.38+R()*.25,6,4),{...CO,s:[1,.55,1],at:[(R()-.5)*2.2,.2+R()*.3,(R()-.5)*8.4]});
    hg.lathe([[1.25,0],[1.1,.35],[.6,.75],[0,.9]],{...CO,s:[1,1,3.4]},14);v.parts.push({m:hg.mesh(),kind:'load',x:0,y:3.6,z:0,scale:1});v.load=0;v.kind='ore';return v}
  if(id==='ore'){   // an ore wagon of the Pilbara, from a photo of Fortescue's: a tan steel tub stained red, a heavy rim, ribs framing two big panels; the ore is the load part
    v=newV(10.5,3.1);const g=v.g,C=0xa39b92,DK=0x867c72;tub(g,2.72,9.5,1.55,3.66,C,0x7a6052,{sl:1.2,tie:[0]});
    for(const s of[-1,1]){for(const z of[-4.7,-2.4,0,2.4,4.7])g.box(.09,1.95,.2,{c:C,r:.8,m:.15,at:[s*1.485,2.62,z]});g.box(.07,.2,9.6,{c:C,r:.8,m:.15,at:[s*1.48,1.72,0]});for(const z of[-3.55,-1.2,1.2,3.55]){g.box(.03,.95,1.9,{c:DK,r:.85,m:.1,at:[s*1.452,2.75,z]});for(const e of[-.5,.5])g.box(.06,1.0,.1,{c:C,r:.8,m:.15,at:[s*1.475,2.75,z+e]})}g.box(.02,.42,.66,{c:0xe2dcd0,r:.7,at:[s*1.532,2.95,-3.55]});g.box(.5,.1,.06,{c:DK,at:[s*1.0,2.2,4.87]});for(let y=1.9;y<3.6;y+=.34)v.fg.box(.4,.03,.03,{c:DK,r:.6,at:[s*1.1,y,s*4.92]})}
    g.box(1.1,.42,9.7,{c:0x4e4038,r:.8,m:.2,at:[0,1.28,0]});g.box(2.5,.16,9.9,{c:0x4e4038,r:.8,m:.2,at:[0,1.46,0]});
    bogie(v,3.1,1.9,.46);bogie(v,-3.1,1.9,.46);couplers(v,'none');const hg=new GB();hg.box(2.66,.2,9.4,{c:0x8a3b1f,r:.95});const R=rng(4);for(let k=0;k<30;k++)hg.add(sphP(.42+R()*.25,7,5),{c:0x8a3b1f,r:.95,s:[1,.55,1],at:[(R()-.5)*2.2,.2+R()*.3,(R()-.5)*8.4]});
    hg.lathe([[1.25,0],[1.1,.35],[.6,.75],[0,.9]],{c:0x8a3b1f,r:.95,s:[1,1,3.4]},14);v.parts.push({m:hg.mesh(),kind:'load',x:0,y:3.6,z:0,scale:1});v.load=0;v.kind='ore';return v}
  if(id==='coach'){const len=eng==='electric'?17:15.5;v=newV(len,len/2-2.6);const g=v.g;const st=eng==='steam'?{a:0x6b1f24,b:0xefe3c2,r:0x4d4f52,e:6,W:2.75,H:2.75}:eng==='diesel'?{a:0xc8ccd2,b:0xc8ccd2,s:0x1f4fa8,r:0x8c9198,e:7,W:2.8,H:2.85,m:.65}:{a:0xf4f5f7,b:0xf4f5f7,s:0xd0202a,r:0x8c9198,e:4.5,W:2.9,H:2.95};
    const A=lin(st.a),Bc=lin(st.b),Rf=lin(st.r),S=st.s?lin(st.s):null;
    g.add(coachLoft(len,st.W,st.H,1.0,st.e,(q,rg)=>{const yr=(q[1]-rg.yc)/(rg.h/2);if(yr>.78)return[Rf,.5,.3,0];if(S&&q[1]>1.45&&q[1]<1.8)return[S,.3,.1,0];if(yr>.02)return[Bc,.3,st.m||.1,0];return[A,.3,st.m||.1,0]}));
    const nw=Math.floor((len-3)/1.9);for(const sx of[-1,1]){for(let k=0;k<nw;k++){const z=-len/2+2+(k+.5)*((len-4)/nw);g.box(.04,.78,1.25,{c:0x18232b,r:.06,m:.4,at:[sx*(st.W/2+.005),2.85,z]})}
      for(const z of[-len/2+1,len/2-1])g.box(.05,1.95,.85,{c:st.s?st.s:0x4a1418,r:.4,at:[sx*(st.W/2+.01),2.25,z]})}
    for(const s of[1,-1])g.box(1.2,2.2,.3,{c:0x222222,r:.9,at:[0,2.3,s*(len/2+.1)]});
    bogie(v,len/2-2.6,2.4,.46);bogie(v,-(len/2-2.6),2.4,.46);couplers(v,eng==='steam'?'buffer':'none')}
  else if(id==='van'){v=newV(12,3.6);const g=v.g;g.box(2.7,2.6,11.4,{c:0x7b4a2e,r:.85,at:[0,2.5,0]});for(let z=-5.4;z<=5.4;z+=.9)for(const sx of[-1,1])g.box(.04,2.5,.06,{c:0x5e3720,r:.9,at:[sx*1.36,2.5,z]});
    g.add(cylP(1.6,1.6,11.5,24,true),{c:0x6f7377,r:.6,m:.3,rot:[PI/2,0,0],s:[.88,1,.28],at:[0,3.78,0]});g.box(2.74,.5,11.44,{c:0x7b4a2e,r:.85,at:[0,3.55,0]});
    for(const sx of[-1,1]){g.box(.06,2.2,2.6,{c:0x6a3d24,r:.85,at:[sx*1.39,2.45,0]});g.box(.08,.08,4,{c:0x333333,m:.6,at:[sx*1.42,3.6,0]});for(const dz of[-1.3,0,1.3])g.box(.07,2.2,.08,{c:0x333333,m:.5,at:[sx*1.43,2.45,dz]})}
    g.box(2.2,.35,11.4,{c:0x2a2c2f,r:.7,at:[0,1.1,0]});bogie(v,3.6,2.0,.46);bogie(v,-3.6,2.0,.46);couplers(v,'buffer')}
  else if(id==='tank'){v=newV(12,3.6);const g=v.g;g.cz(1.3,10.2,{c:0xf2f3f5,r:.25,m:.35,at:[0,2.55,0]},30);for(const s of[1,-1])g.add(sphP(1.3,24,12),{c:0xf2f3f5,r:.25,m:.35,s:[1,1,.32],at:[0,2.55,s*5.1]});
    g.cz(1.32,1.2,{c:0x2f7fd8,r:.3,m:.2,at:[0,2.55,0]},30);g.cyl(.45,.45,.5,16,{c:0xd9dbde,m:.5,r:.3,at:[0,3.95,0]});g.box(2.2,.35,11,{c:0x2a2c2f,r:.7,at:[0,1.1,0]});
    for(const z of[-3,3])g.box(2.4,.7,.3,{c:0x2a2c2f,at:[0,1.4,z]});for(const sx of[-1,1])g.box(.05,.05,9,{c:0x444444,m:.6,at:[sx*1.05,3.6,0]});
    bogie(v,3.6,2.0,.46);bogie(v,-3.6,2.0,.46);couplers(v,'buffer')}
  else if(id==='coal'){v=newV(11,3.2);const g=v.g;const C={c:0x5b4a3d,r:.8,m:.2};g.box(2.7,.2,10.4,{...C,at:[0,1.45,0]});for(const sx of[-1,1])g.box(.12,1.8,10.4,{...C,at:[sx*1.3,2.35,0]});for(const s of[1,-1])g.box(2.7,1.8,.12,{...C,at:[0,2.35,s*5.15]});
    for(let z=-4.5;z<=4.5;z+=1.5)for(const sx of[-1,1])g.box(.08,1.8,.14,{c:0x3d322a,r:.7,at:[sx*1.38,2.35,z]});
    const R=rng(9);for(let k=0;k<70;k++)g.add(sphP(.3+R()*.25,7,5),{c:0x1b1b1d,r:.7,m:.05,s:[1,.6,1],at:[(R()-.5)*2,3.0+R()*.35,(R()-.5)*9.4]});g.box(2.5,.4,10,{c:0x1b1b1d,r:.7,at:[0,3.0,0]});
    for(const s of[-1,1])g.cyl(1.1,.4,.9,4,{c:0x3d322a,rot:[0,PI/4,0],at:[0,1.0,s*2.4]});bogie(v,3.2,2.0,.46);bogie(v,-3.2,2.0,.46);couplers(v,'buffer')}
  else{v=newV(14,4.6);const g=v.g;g.box(2.7,.3,13.6,{c:0x6a4a33,r:.85,at:[0,1.4,0]});g.box(2.2,.35,13.6,{c:0x2a2c2f,at:[0,1.1,0]});
    for(let z=-6;z<=6;z+=3)for(const sx of[-1,1])g.box(.14,2.1,.14,{c:0x2a2c2f,m:.4,at:[sx*1.3,2.55,z]});
    const R=rng(3);const rows=[[-.9,-.3,.3,.9],[-.6,0,.6],[-.3,.3]];rows.forEach((row,ri)=>row.forEach(x=>{const r=.3+R()*.06,y=1.55+.3+ri*.55;g.cz(r,12.4+R()*.6,{c:0x6e4a2b,r:.95,at:[x,y,0]},12);for(const s of[1,-1])g.cz(r*.92,.03,{c:0xc89b62,r:.9,at:[x,y,s*(6.25+R()*.2)]},12)}));
    bogie(v,4.6,2.0,.46);bogie(v,-4.6,2.0,.46);couplers(v,'buffer')}
  v.kind=id;return v}
function flipV(v){const fl=gb=>{for(let k=0;k<gb.P.length;k+=3){gb.P[k]*=-1;gb.P[k+2]*=-1;gb.N[k]*=-1;gb.N[k+2]*=-1}};for(const gb of[v.g,v.gl,v.it,v.dc,v.fg])fl(gb);for(const p of v.parts){p.x=-p.x;p.z=-p.z;p.r=-p.r}v.cab=null;return v}
/* the fine detail (v.fg): small parts drawn only on Medium and High (exported as `fine`) */
function finishV(v){for(const g of[v.g,v.fg]){if(!g)continue;for(let k=0;k<g.P.length/3;k++){const y=g.P[k*3+1],f=lerp(.7,1,sstep(.35,2.1,y))*(v.smooth?1:.95+.1*hash2(k,7,7));g.C[k*3]*=f;g.C[k*3+1]*=f;g.C[k*3+2]*=f*.97;if(!v.smooth&&g.M[k*3]<2&&g.M[k*3+2]<.5)g.M[k*3]+=12}}   // v.smooth: polished paint, no wear
  const g=v.g;
  if(v.soot){const[sx,sz,sr]=v.soot;for(let k=0;k<g.P.length/3;k++){if(g.P[k*3+1]<3.4)continue;const d=Math.hypot(g.P[k*3]-sx,g.P[k*3+2]-sz);const f=lerp(.45,1,sstep(.3,sr,d));g.C[k*3]*=f;g.C[k*3+1]*=f;g.C[k*3+2]*=f}}
  v.dec=v.dc.empty||!v.atlas?null:v.dc.mesh({tex:v.atlas,cast:false});delete v.dc;
  v.fine=v.fg&&!v.fg.empty?v.fg.mesh():null;delete v.fg;v.body=v.g.mesh();v.glass=v.gl.empty?null:v.gl.mesh({alpha:.42,cast:false});v.inter=v.it.empty?null:v.it.mesh({cast:false});v.wa=0;delete v.g;delete v.gl;delete v.it;return v}
function buildEngineV(id){return id==='steam'?buildSteam():id==='diesel'?buildDiesel():id==='shinkansen'?shinkansenCar(true,false):id==='bigboy'?buildBigBoy():id==='hst'?hstPowerCar():id==='dda40x'?buildDDA40X():id==='gp9'?buildGP9():id==='fortescue'?buildFortescue():id==='f7'?buildF7():id==='nrclass'?buildNR():id==='black5'?buildBlackFive():id==='gp40'?buildGP40():id==='tgv'?tgvPowerCar(true):id==='ea'?buildEA(false):id==='qj'?buildQJ():id==='hudson'?buildHudson():id==='re460'?buildRe460():id==='zero'?zeroCar(true,false):id==='wclass'?buildWClass():id==='zclass'?buildZClass():id==='gclass'?buildGClass():id==='cablecar'?buildCableCar():id==='remodelado'?buildRemodelado():id==='class710'?class710Car(true):id==='cta7000'?ctaCar():id==='ice3'?ice3Car(true):buildElectric()}
