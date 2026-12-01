'use strict';
/* ---------- vehicles ---------- */
const WCACHE={};
function wheelMesh(r,col,spoked){const key=r+'|'+col+'|'+spoked;if(WCACHE[key]&&WCACHE[key].rl===RL)return WCACHE[key].m;const g=new GB(),R=[0,0,Math.PI/2];
  if(spoked){g.add(torP(r*.92,r*.07,26,8),{c:col,r:.45,m:.2,rot:R});g.add(torP(r*.985,r*.045,26,6),{c:0x9aa0a6,r:.3,m:.9,rot:R});
    for(let k=0;k<8;k++)g.box(.07,r*1.84,.08,{c:col,r:.45,m:.2,rot:[k*Math.PI/8,0,0]});g.cx(r*.2,.22,{c:col,r:.45,m:.2},12);g.box(.09,r*.42,r*.62,{c:col,r:.45,m:.2,at:[0,-r*.56,0]});g.cx(.07,.34,{c:0x9aa0a6,r:.3,m:.9,at:[0,r*.46,0]},8)}
  else{g.cx(r,.13,{c:0x2e3033,r:.45,m:.7},20);g.cx(r*1.05,.03,{c:0x2e3033,r:.45,m:.7,at:[-.065,0,0]},20);g.cx(r*.32,.26,{c:0x707479,r:.4,m:.8},10);g.cx(r*.86,.135,{c:0x8f949a,r:.3,m:.9},20)}
  const m=g.mesh();WCACHE[key]={m,rl:RL};return m}
function newV(len,bh){return{g:new GB(),gl:new GB(),it:new GB(),parts:[],len,bh,smoke:null,cab:null}}
function wheels(v,zs,r,col,spoked){for(const z of zs)for(const sx of[-1,1])v.parts.push({m:wheelMesh(r,col,spoked),kind:'wheel',x:sx*.72,y:r,z,r})}
function bogie(v,z,wb,r){const g=v.g;for(const sx of[-1,1]){g.box(.16,.42,wb+1.1,{c:0x2a2c2f,r:.7,m:.3,at:[sx*1.0,r+.05,z]});for(const dz of[-wb/2,wb/2])g.cx(.14,.24,{c:0x3a3d40,m:.5,r:.5,at:[sx*1.13,r,z+dz]},10);g.cyl(.12,.12,.34,8,{c:0x555a60,m:.6,r:.4,at:[sx*1.0,r+.42,z]})}
  g.box(2.1,.3,.5,{c:0x2a2c2f,r:.7,at:[0,r+.25,z]});wheels(v,[z-wb/2,z+wb/2],r,0,false)}
function couplers(v,style){const g=v.g,h=v.len/2;for(const s of[1,-1]){if(style==='buffer'){g.box(2.5,.4,.14,{c:0x7a1f18,r:.6,at:[0,1.05,s*(h-.07)]});for(const x of[-.85,.85]){g.cz(.13,.4,{c:0x222222,m:.5,r:.5,at:[x,1.05,s*(h+.18)]},10);g.cz(.2,.05,{c:0x333333,m:.6,r:.4,at:[x,1.05,s*(h+.4)]},14)}}
  else{g.box(.32,.26,.55,{c:0x2b2b2b,m:.5,r:.5,at:[0,.95,s*(h+.2)]})}}}
const PI=Math.PI;
function buildSteam(){const v=newV(11.8,3.6),g=v.g;const GR=0x1b5634,BK=0x1d1e20,RD=0x9c2a20,BR=0xb8923a;const P={c:GR,r:.3,m:.25},BKm={c:BK,r:.55,m:.3},BRm={c:BR,r:.22,m:.95};
  g.box(1.7,.5,10.4,{...BKm,at:[0,1.0,0]});g.box(2.72,.08,8.4,{...BKm,at:[0,1.66,1.0]});g.box(2.74,.2,8.4,{c:RD,r:.35,m:.2,at:[0,1.52,1.0]});
  g.cz(.88,5.6,{...P,at:[0,2.45,1.9]},30);for(const z of[-.8,.9,2.6,4.2])g.add(cylP(.9,.9,.07,30,false),{...BRm,rot:[PI/2,0,0],at:[0,2.45,z]});
  g.cz(.93,1.3,{...BKm,at:[0,2.45,5.25]},30);g.cz(.8,.08,{c:0x2b2b2d,r:.4,m:.4,at:[0,2.45,5.93]},30);g.box(.5,.07,.06,{...BRm,at:[0,2.45,5.99]});
  g.cz(.17,.3,{...BKm,at:[0,3.5,5.75]},14);g.cz(.13,.03,{c:0xfff3c4,e:4,r:.1,at:[0,3.5,5.91]},14);
  g.cyl(.3,.26,.95,18,{...BKm,at:[0,3.72,5.2]});g.cyl(.36,.38,.16,18,{...BKm,at:[0,4.22,5.2]});
  g.add(sphP(.46,18,10),{...BRm,s:[1,.85,1.15],at:[0,3.28,2.4]});g.cyl(.5,.46,.32,18,{...P,at:[0,3.25,2.4]});g.cyl(.12,.14,.4,10,{...BRm,at:[0,3.45,.1]});g.cyl(.06,.06,.5,8,{...BRm,at:[.3,3.62,-1.6]});
  for(const sx of[-1,1]){g.add(sphP(.32,12,8),{...P,s:[1,.7,1.3],at:[0,3.22,.9]});g.cx(.05,1.9,{...BRm,at:[0,3.2,4.0]})}
  g.box(1.9,1.4,1.7,{...P,at:[0,2.25,-1.55]});
  const cz=-3.65,cl=2.6,pz=cz+cl/2;for(const sx of[1,-1]){g.box(.08,1.3,cl,{...P,at:[sx*1.31,2.3,cz]});g.box(.08,1.05,.32,{...P,at:[sx*1.31,3.47,cz+cl/2-.16]});g.box(.08,1.05,.32,{...P,at:[sx*1.31,3.47,cz-cl/2+.16]});
    g.box(.9,1.15,.08,{...P,at:[sx*.88,2.25,pz]});g.box(.9,.33,.08,{...P,at:[sx*.88,3.84,pz]});v.gl.box(.86,.85,.03,{c:0x24343e,r:.05,m:.2,at:[sx*.88,3.25,pz]});
    g.box(.02,.5,1.6,{c:BR,r:.25,m:.9,at:[sx*1.36,2.3,cz]})}
  g.box(.9,2.35,.08,{...P,at:[0,2.85,pz]});g.box(2.9,.12,3.0,{...BKm,at:[0,4.06,cz]});g.box(2.6,.08,cl,{...BKm,at:[0,1.68,cz]});
  for(const sx of[-1,1]){g.cz(.42,1.3,{...P,at:[sx*1.12,.88,4.9]},18);g.cz(.44,.08,{...BKm,at:[sx*1.12,.88,5.58]},18);g.cz(.44,.08,{...BKm,at:[sx*1.12,.88,4.22]},18);g.box(.2,.2,.9,{...BKm,at:[sx*1.12,.88,3.7]})}
  g.box(2.72,.45,.16,{c:RD,r:.35,m:.2,at:[0,1.12,5.95]});for(const x of[-.85,.85]){g.cz(.13,.4,{...BKm,at:[x,1.12,6.2]},10);g.cz(.21,.05,{c:0x333333,m:.6,r:.4,at:[x,1.12,6.42]},14)}
  g.box(1.6,.5,.4,{c:BK,r:.6,at:[0,.62,5.8]});
  wheels(v,[2.75,.95,-.85],.82,0xb52a20,true);wheels(v,[4.6],.45,0xb52a20,true);wheels(v,[-3.3],.5,0xb52a20,true);
  const rg=new GB();rg.box(.07,.14,3.75,{c:0x9aa0a6,r:.25,m:.95});const crod=rg.mesh();const cg=new GB();cg.box(.08,.16,1.05,{c:0x9aa0a6,r:.25,m:.95});const conrod=cg.mesh();
  const pg=new GB();pg.box(.06,.06,1.2,{c:0xb8bcc0,r:.2,m:1,at:[0,0,.45]});pg.box(.16,.26,.3,{c:0x6a6e73,r:.4,m:.8});const pist=pg.mesh();
  for(const sx of[-1,1]){v.parts.push({m:crod,kind:'crod',side:sx});v.parts.push({m:conrod,kind:'conrod',side:sx});v.parts.push({m:pist,kind:'piston',side:sx})}
  /* interior: boiler backhead, firebox door, gauges, pipes */
  const it=v.it;const bz=pz-.06;it.cz(.9,.06,{c:0x2a2826,r:.55,m:.6,at:[0,2.45,bz]},28);it.box(1.5,1.0,.08,{c:0x2a2826,r:.55,m:.6,at:[0,1.95,bz]});
  it.box(.62,.44,.05,{c:0x231d19,r:.5,m:.5,at:[0,2.0,bz-.06]});it.box(.5,.32,.04,{c:0xff7a20,e:6,r:.6,at:[0,2.0,bz-.09]});
  for(const x of[-.42,.42]){it.cz(.11,.08,{c:0xf4eee0,r:.35,e:.1,at:[x,3.0,bz-.08]},20);it.add(torP(.11,.022,20,6),{...BRm,rot:[PI/2,0,0],at:[x,3.0,bz-.12]});it.box(.012,.09,.01,{c:0x111111,at:[x,3.02,bz-.13],rot:[0,0,x*1.6]})}
  it.tube([.2,3.0,bz-.12],[.55,3.45,bz-.5],.03,.03,{...BRm});it.box(.05,.06,.3,{...BRm,at:[.55,3.45,bz-.62]});
  it.tube([-.7,2.2,bz-.08],[-.7,3.2,bz-.08],.035,.035,{c:0xb06a3a,r:.3,m:.95});it.tube([.7,2.2,bz-.08],[.7,3.2,bz-.08],.035,.035,{c:0xb06a3a,r:.3,m:.95});it.tube([-.7,3.2,bz-.08],[.7,3.2,bz-.08],.03,.03,{c:0xb06a3a,r:.3,m:.95});
  for(const x of[-.25,.25])it.cz(.06,.12,{...BRm,at:[x,2.55,bz-.1]},12);
  it.box(2.5,.04,2.5,{c:0x4a3b2c,r:.9,mode:2,at:[0,1.72,cz]});it.box(.5,.08,.5,{c:0x6b4a2f,r:.8,mode:2,at:[.85,2.25,cz-.6]});it.box(2.5,.04,2.8,{c:0x3a3530,r:.8,at:[0,3.98,cz]});
  v.cab=[.9,3.42,-3.95];v.smoke=[0,4.3,5.2];v.kind='steam';couplers(v,'none');return v}
function buildTender(){const v=newV(7.2,2.3),g=v.g;const GR=0x1f6b3d;g.box(2.0,.4,6.8,{c:0x1d1e20,r:.6,m:.3,at:[0,.95,0]});g.box(2.6,1.75,6.3,{c:GR,r:.32,m:.25,at:[0,2.1,-.1]});
  g.box(2.72,.1,6.4,{c:0x1d1e20,r:.5,at:[0,3.0,-.1]});g.box(2.72,.18,6.4,{c:0xb52a20,r:.4,at:[0,1.28,-.1]});
  const R=rng(5);for(let k=0;k<26;k++)g.box(.6+R()*.5,.4,.6+R()*.5,{c:0x141414,r:.55,m:.1,at:[(R()-.5)*1.9,3.08+R()*.25,.4+R()*2.5],rot:[R(),R(),R()]});g.box(2.4,.3,3,{c:0x141414,r:.6,at:[0,3.05,1.4]});
  g.cyl(.3,.3,.3,12,{c:0x1d1e20,at:[0,3.1,-2.3]});couplers(v,'buffer');wheels(v,[-2.2,0,2.2],.5,0xb52a20,true);for(const sx of[-1,1])g.box(.14,.5,6,{c:0x1d1e20,r:.6,at:[sx*1.0,.75,0]});return v}
function buildDiesel(){const v=newV(17.6,5.6),g=v.g;const Y=0xe8ac12,BL=0x1f4a98,DG=0x34373b;const Ym={c:Y,r:.38,m:.15};
  g.box(2.85,.36,17.2,{c:DG,r:.6,m:.3,at:[0,1.32,0]});g.box(2.9,.24,17.2,{c:Y,r:.4,at:[0,1.08,0]});
  {const Yl=lin(Y);g.add(loftP([{z:-7.8,w:2.1,h:2.0,yc:2.5,e:9},{z:2.6,w:2.1,h:2.0,yc:2.5,e:9}],48,()=>[Yl,.38,.15,0],true,true))}g.box(2.14,.28,10.44,{c:BL,r:.35,at:[0,1.85,-2.6]});
  for(let z=-7;z<1.5;z+=1.6)for(const sx of[-1,1])g.box(.03,.9,1.1,{c:0x3d4044,r:.5,m:.4,at:[sx*1.06,2.65,z]});
  for(const z of[-6.2,-4.6])g.cyl(.48,.48,.12,16,{c:0x2a2c2f,r:.5,m:.5,at:[0,3.55,z]});g.box(.32,.28,.55,{c:0x1a1a1a,r:.6,at:[0,3.62,-.4]});
  const z0=2.95,z1=5.65,zc=(z0+z1)/2,cl=z1-z0;
  for(const sx of[-1,1]){g.box(.08,1.35,cl,{...Ym,at:[sx*1.38,2.17,zc]});g.box(.08,1.1,.3,{...Ym,at:[sx*1.38,3.4,z1-.15]});g.box(.08,1.1,.3,{...Ym,at:[sx*1.38,3.4,z0+.15]});g.box(.08,1.0,.1,{...Ym,at:[sx*1.38,3.4,zc]});
    v.gl.box(.03,.95,cl-.6,{c:0x24343e,r:.05,m:.2,at:[sx*1.38,3.38,zc]});g.box(.04,.28,cl,{c:BL,r:.35,at:[sx*1.41,1.85,zc]})}
  g.box(2.84,1.35,.08,{...Ym,at:[0,2.17,z1]});g.box(.2,1.1,.08,{...Ym,at:[0,3.4,z1]});for(const sx of[-1,1])g.box(.2,1.1,.08,{...Ym,at:[sx*1.3,3.4,z1]});g.box(2.84,.2,.08,{...Ym,at:[0,4.0,z1]});
  for(const sx of[-1,1])v.gl.box(1.0,1.0,.03,{c:0x24343e,r:.05,m:.2,at:[sx*.68,3.38,z1]});
  g.box(2.84,2.6,.08,{...Ym,at:[0,2.8,z0]});{const Wl=lin(0xeeeeee);g.add(loftP([{z:z0-.15,w:2.96,h:.5,yc:4.0,e:4},{z:z1+.15,w:2.96,h:.5,yc:4.0,e:4}],40,()=>[Wl,.45,.1,0],true,true))}
  g.box(2.2,1.2,1.5,{...Ym,at:[0,2.1,6.42]});g.box(2.24,.28,1.52,{c:BL,r:.35,at:[0,1.85,6.42]});g.box(2.24,.12,1.54,{c:0x222222,at:[0,2.72,6.42]});
  for(const x of[-.55,.55]){g.cz(.15,.08,{c:0xfffbe6,e:4,r:.1,at:[x,2.35,7.2]},14);g.add(torP(.15,.03,14,6),{c:0x333333,rot:[PI/2,0,0],at:[x,2.35,7.19]})}
  g.cz(.14,.08,{c:0xfffbe6,e:4,r:.1,at:[0,4.0,5.7]},14);
  g.box(2.85,.55,.3,{c:Y,r:.4,at:[0,.95,7.15]});for(let k=-3;k<=3;k++)g.box(.18,.5,.04,{c:0x1a1a1a,at:[k*.38,.95,7.31],rot:[0,0,.6]});g.box(2.85,.4,.25,{c:DG,at:[0,.95,-8.7]});
  for(const sx of[-1,1]){g.box(.04,.04,15,{c:0xf4f4f4,r:.4,m:.3,at:[sx*1.4,2.35,-1]});for(let z=-8;z<7;z+=2)g.box(.04,.9,.04,{c:0xf4f4f4,r:.4,at:[sx*1.4,1.9,z]})}
  g.box(2.2,.95,4.8,{c:DG,r:.5,m:.3,at:[0,.8,0]});for(const sx of[-1,1])g.box(.5,.08,.5,{c:0x222222,at:[sx*1.25,.7,4.6]});
  g.cyl(.07,.1,.45,8,{c:0x777777,m:.8,r:.3,rot:[PI/2,0,0],at:[.4,4.3,4.3]});g.cyl(.07,.1,.45,8,{c:0x777777,m:.8,r:.3,rot:[PI/2,0,0],at:[-.4,4.3,4.3]});
  bogie(v,5.5,2.4,.5);bogie(v,-5.5,2.4,.5);wheels(v,[5.5,-5.5],.5,0,false);
  const it=v.it;it.box(2.6,.3,.6,{c:0x3a3d42,r:.6,m:.2,rot:[-.35,0,0],at:[0,2.55,5.25]});it.box(2.6,1.0,.1,{c:0x2c2f33,r:.7,at:[0,2.0,5.5]});
  for(const x of[.3,.75,1.1]){it.cz(.1,.05,{c:0xf2f2f2,e:.25,r:.3,rot:[PI/2-.35,0,0],at:[x,2.72,5.3]},16)}it.box(.06,.35,.06,{c:0xdddddd,m:.8,r:.3,at:[.4,2.85,5.0],rot:[-.4,0,0]});it.box(.06,.3,.06,{c:0xd7261e,at:[.9,2.82,5.05],rot:[-.4,0,0]});
  it.box(.6,.1,.6,{c:0x40444a,at:[.7,2.0,3.7]});it.box(.6,.7,.1,{c:0x40444a,at:[.7,2.4,3.4]});it.box(2.76,.06,cl,{c:0x4a4d52,r:.8,at:[0,1.52,zc]});it.box(2.76,.06,cl,{c:0xdcdcd4,r:.8,at:[0,4.0,zc]});
  v.cab=[.62,3.22,4.45];v.smoke=[0,3.8,-.4];v.kind='diesel';couplers(v,'none');return v}
function buildElectric(){const v=newV(20,6.8),g=v.g;const W=2.9,H=3.0,base=.95;const WH=lin(0xf4f5f7),RDc=lin(0xd0202a),GL=lin(0x0f1820),GY=lin(0x8c9198),YL=lin(0xfff8e0);
  const rings=[];for(const z of[-10,-6,0,4])rings.push({z,w:W,h:H,yc:base+H/2,e:5,t:-1});
  const K=30;for(let k=1;k<=K;k++){const t=k/K;const w=W*(1-.52*Math.pow(t,2.3)),h=H*(1-.76*Math.pow(t,1.2));rings.push({z:4+t*6.2,w,h,yc:base+.12*t+h/2,e:5-1.5*t,t})}
  const colF=(q,rg)=>{const yr=(q[1]-rg.yc)/(rg.h/2),xr=Math.abs(q[0])/(rg.w/2),t=rg.t;
    if(t>=.05&&t<=.36&&yr>.16&&xr<.93)return[GL,.05,.3,0];
    if(t>.58&&t<.74&&yr>-.4&&yr<0&&xr>.25&&xr<.62)return[YL,.1,0,4];
    if(q[1]>1.5&&q[1]<1.95&&(xr>.55||t>.4))return[RDc,.3,.15,0];
    if(t<0&&yr>.82)return[GY,.5,.3,0];return[WH,.22,.12,0]};
  g.add(loftP(rings,56,colF,true,true));
  g.box(2.7,.55,19,{c:0x2b2e33,r:.6,m:.3,at:[0,.82,-.8]});g.box(1.2,2.2,.3,{c:0x2b2e33,at:[0,2.3,-10.1]});
  for(const z of[-8,-4,-2])g.box(1.6,.35,1.6,{c:0x9aa0a6,r:.5,m:.5,at:[0,4.1,z]});
  const pz=-6.8,pb=[0,4.0,pz];g.box(1.2,.15,.9,{c:0x555a60,m:.6,r:.4,at:add3(pb,[0,.15,0])});for(const x of[-.45,.45])g.cyl(.08,.08,.35,8,{c:0xd8d0b8,r:.4,at:add3(pb,[x,.35,.25])});
  g.seg(add3(pb,[0,.4,.3]),[0,5.0,pz-1.0],.08,{c:0x777c82,m:.8,r:.3});g.seg([0,5.0,pz-1.0],[0,5.52,pz+.1],.07,{c:0x777c82,m:.8,r:.3});g.box(1.9,.06,.14,{c:0x333333,m:.6,r:.3,at:[0,5.56,pz+.1]});
  bogie(v,6.8,2.6,.46);bogie(v,-6.8,2.6,.46);
  const it=v.it;it.box(2.3,.22,.8,{c:0x3a3d42,r:.6,m:.2,rot:[.25,0,0],at:[0,2.42,5.25]});it.box(2.3,1.0,.1,{c:0x2c2f33,r:.7,at:[0,1.85,4.9]});
  for(const[x,c]of[[.62,0x1c5a86],[.18,0x1d6b4a]]){it.box(.36,.22,.03,{c:0x0b0f14,r:.2,rot:[-.35,0,0],at:[x,2.6,5.36]});it.box(.32,.18,.02,{c,e:1.3,r:.15,rot:[-.35,0,0],at:[x,2.6,5.345]})}
  it.box(.07,.3,.07,{c:0xdddddd,m:.8,r:.3,at:[.9,2.85,4.95],rot:[-.3,0,0]});
  for(const sx of[-1,1]){it.box(.08,1.6,1.6,{c:0xe8e9ea,r:.6,at:[sx*1.3,2.4,3.6]});it.seg([sx*1.05,2.75,5.55],[sx*.75,3.55,4.6],.09,{c:0x2c2f33})}
  it.box(2.4,.06,2.2,{c:0xe8e9ea,r:.7,at:[0,3.78,3.4]});it.box(2.4,.05,2.4,{c:0x50545a,r:.8,at:[0,1.5,3.6]});it.box(.6,.1,.6,{c:0x30343a,at:[.45,2.0,3.3]});
  v.cab=[.45,3.3,4.0];v.kind='electric';couplers(v,'none');return v}
function coachLoft(len,W,H,base,e,colF){const rings=[];const h=len/2;for(const z of[-h,-h*.5,0,h*.5,h])rings.push({z,w:W,h:H,yc:base+H/2,e});return loftP(rings,40,colF,true,true)}
function buildCar(id,eng){let v;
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
function finishV(v){const g=v.g;for(let k=0;k<g.P.length/3;k++){const y=g.P[k*3+1],f=lerp(.7,1,sstep(.35,2.1,y))*(.95+.1*hash2(k,7,7));g.C[k*3]*=f;g.C[k*3+1]*=f;g.C[k*3+2]*=f*.97;if(g.M[k*3]<2&&g.M[k*3+2]<.5)g.M[k*3]+=12}
  v.body=v.g.mesh();v.glass=v.gl.empty?null:v.gl.mesh({alpha:.42,cast:false});v.inter=v.it.empty?null:v.it.mesh({cast:false});v.wa=0;delete v.g;delete v.gl;delete v.it;return v}
function buildEngineV(id){return id==='steam'?buildSteam():id==='diesel'?buildDiesel():buildElectric()}
