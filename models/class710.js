'use strict';
/* ---------- London Overground Class 710 "Aventra" (Bombardier, Derby, 2019), from a photo of 710 122 at Chingford ----------
   Four cars: a driving car at each end (class710Car(true)) and two between (class710Car(false, panto)). White below the
   windows, a black window band, a light grey roof, orange double doors, a blue band along the bottom under an orange
   line. The front: an orange face carried up either side of the big raked windscreen as an arch, the white of the side
   sweeping in under it, dark lamp clusters, a blue skirt cut away round the coupler. (No operator's roundel: it is a
   trade mark.) */
const C71={WH:0xd6d8d8,OR:0xf0954e,BL:0x3458cc,RF:0x7b8084,BK:0x111315,DK:0x26282b,len:20.3,BOT:.94,TOP:3.8,Wd:2.8,DZ:4.6,DW:1.5,BZ:7.1,W0:1.97,W1:3.24,SPL:1.23,
  /* by distance d back from the front: the face leaning back a little to the foot of the glass, the windscreen's rake
     rounding over into the roof */
  P:[[0,1.5],[.04,1.7],[.1,1.88],[.45,2.5],[.8,2.99],[1.15,3.37],[1.55,3.63],[2.1,3.8]],
  top:d=>d>=2.1?3.8:C71.ptop(d),
  bot:d=>d<1.25?.42+.06*Math.pow(1-Math.min(1,d/.3),2):d<1.9?.42+.26*(1-Math.cos(Math.PI*(d-1.25)/.65)):.94,   // the skirt, rising again behind the cab door's step
  w:d=>d<1.0?2.8-.86*Math.pow(1-d,2.6):2.8,
  hw:d=>{const a=(d-.12)/1.2;return a<=0||a>=1?0:(1.1-.12*a)*Math.pow(1-Math.pow(Math.abs(2*a-1),7),.4)},   // the windscreen's half width: a rounded trapezium
  /* the orange's back edge along the side, by height: a sweep in at the foot, up the pillar, back over the cab roof */
  edge:y=>y<1.23?.16:y<1.62?.16+.5*Math.sin((y-1.23)/.39*PI/2):y<2?.66+.06*(y-1.62)/.38:.72+.92*Math.pow((y-2)/1.3,1.15)};
C71.ptop=pchip(C71.P);
const C71_ATLAS=()=>{const bk=linCss(C71.BK),or='rgb('+lin(C71.OR).map(v=>Math.round(v*255*.95)).join(',')+')',wh='rgb('+lin(C71.WH).map(v=>Math.round(v*255*.93)).join(',')+')',bl='rgb('+lin(C71.BL).map(v=>Math.round(v*255*.8)).join(',')+')';
  const glass=(x,a,b,w,h,r)=>{x.fillStyle='#4a4f53';rrect(x,a,b,w,h,r);x.fill();x.fillStyle='#07090a';rrect(x,a+3,b+3,w-6,h-6,r-2);x.fill();const g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,'#46525a');g.addColorStop(.4,'#20292f');g.addColorStop(1,'#12181c');x.fillStyle=g;rrect(x,a+7,b+7,w-14,h-14,Math.max(1,r-5));x.fill();
    x.fillStyle='rgba(255,255,255,.08)';x.beginPath();x.moveTo(a+w*.2,b+8);x.lineTo(a+w*.42,b+8);x.lineTo(a+w*.25,b+h-8);x.lineTo(a+w*.06,b+h-8);x.fill()};
  return atlas({
  /* the windows between the doors: a wide pair with a slim opening light either side; a pair; one */
  win4:[1024,220,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);for(const[a,b]of[[.02,.2],[.215,.49],[.51,.785],[.8,.98]])glass(x,a*w,14,(b-a)*w,h-28,20)}],
  win1:[256,220,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);glass(x,14,14,w-28,h-28,20)}],
  /* a double door: two orange leaves, each with a tall round-ended window; the black seal round and between them; the
     button on the right-hand leaf, a blue sticker under each window */
  door:[256,384,(x,w,h)=>{x.fillStyle='#0d0e10';x.fillRect(0,0,w,h);for(const s of[0,1]){const a=s?w/2+2:6,lw=w/2-8;x.fillStyle=or;x.fillRect(a,6,lw,h-8);x.fillStyle='#0b0d0f';rrect(x,a+24,34,lw-48,206,30);x.fill();const g=x.createLinearGradient(0,34,0,240);g.addColorStop(0,'#3a454c');g.addColorStop(1,'#141a1f');x.fillStyle=g;rrect(x,a+30,40,lw-60,194,25);x.fill();
      x.fillStyle='#2b50b4';x.beginPath();x.arc(a+lw/2,212,15,0,7);x.fill();x.fillStyle='#e8ecf4';x.fillRect(a+lw/2-7,209,14,4)}
    x.fillStyle='#101214';x.fillRect(w/2-12,250,7,40);x.fillStyle='#e8ecec';x.fillRect(6,h-9,w-12,5)}],
  /* the cab door: white below and black above, its window, the outline */
  cdoor:[176,512,(x,w,h)=>{const m=v=>(3.3-v)/2.34*h;x.fillStyle=bk;x.fillRect(0,0,w,h);x.fillStyle=wh;x.fillRect(0,m(C71.W0),w,h);x.fillStyle=or;x.fillRect(0,m(1.23),w,m(1.16)-m(1.23));x.fillStyle=bl;x.fillRect(0,m(1.16),w,h);
    glass(x,30,26,w-60,m(2.06)-32,14);x.strokeStyle='#2a2d30';x.lineWidth=5;rrect(x,10,8,w-20,h-18,12);x.stroke();x.fillStyle='#6d7276';x.fillRect(w-40,m(1.8),18,12)}],
  /* the destination: orange LEDs on the black at the top of the windscreen */
  dest:[512,80,(x,w,h)=>{x.fillStyle='#0c0e10';x.fillRect(0,0,w,h);x.font='600 54px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffa028';x.fillText('Liverpool Street',w/2,h/2+2);x.fillStyle='rgba(8,9,10,.5)';for(let k=0;k<w;k+=5)x.fillRect(k,0,1.6,h);for(let k=0;k<h;k+=5)x.fillRect(0,k,w,1.6)}],
  num:[256,72,(x,w,h)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);x.fillStyle='#f4f6fa';x.font='600 54px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('710 122',w/2,h/2+3)}],
  /* the perforated grille in the middle of the face */
  grille:[256,128,(x,w,h)=>{x.fillStyle=or;x.fillRect(0,0,w,h);x.fillStyle='#3a2414';for(let r=0;r<7;r++)for(let c=0;c<15;c++){x.beginPath();x.arc(14+c*16.3,14+r*16.6,6,0,7);x.fill()}}],
  car:[160,40,(x,w,h)=>{x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle='#303438';x.font='600 28px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('432122',w/2,h/2+2)}],
  vent:[256,128,(x,w,h)=>{x.fillStyle='#7d8286';x.fillRect(0,0,w,h);x.fillStyle='#2b2e31';for(let a=10;a<w-10;a+=14)x.fillRect(a,10,8,h-20)}],
  box:[256,96,(x,w,h)=>{x.fillStyle='#5b5f60';x.fillRect(0,0,w,h);x.strokeStyle='#35383a';x.lineWidth=3;for(let k=0;k<4;k++){x.strokeRect(6+k*62,6,56,h-12);x.fillStyle='#8e9394';x.fillRect(14+k*62,14,8,8);x.fillRect(46+k*62,14,8,8)}}]})};
/* the 710's FLEXX Eco bogie: frames inside the wheels, so the wheel faces show; coil springs, air springs, dampers */
function c71Bogie(v,z){const g=v.g,F=v.fg,K={c:0x2b2d30,r:.6,m:.35},K2={c:0x3c3f43,r:.55,m:.35},r=.42,wb=2.25,az=[-wb/2,wb/2];
  for(const sx of[-1,1]){const X=sx*.92;g.box(.12,.18,wb+.2,{...K,at:[X,.62,z]});g.box(.14,.22,.8,{...K,at:[X,.56,z]});g.cyl(.24,.24,.2,16,{c:0x1b1c1d,r:.85,at:[sx*.95,.82,z]});
    for(const dz of az){g.cx(.12,.12,{...K2,at:[X,r,z+dz]},14);g.cx(.07,.05,{c:0x9aa0a4,r:.35,m:.7,at:[sx*1.0,r,z+dz]},12);F.cyl(.09,.09,.2,10,{c:0x4a4e52,r:.5,m:.5,at:[X,.72,z+dz]});for(let k=0;k<3;k++)F.add(torP(.09,.016,12,5),{c:0x62676b,r:.4,m:.6,at:[X,.65+k*.06,z+dz]});
      F.box(.05,.05,.3,{c:0xe8c23a,r:.5,at:[X+sx*.08,.24,z+dz*1.32]});F.box(.07,.2,.12,{c:0x2a2b2c,r:.7,at:[sx*.6,r+.05,z+dz*.68]})}
    g.tube([X+sx*.1,.66,z-.95],[X+sx*.13,.82,z+.7],.04,.04,{c:0x3a3e42,r:.5,m:.5},8);F.tube([X+sx*.1,.66,z-.95],[X+sx*.11,.72,z-.35],.055,.055,{c:0x74797d,r:.4,m:.6},8);F.tube([X,.8,z+.32],[X,.5,z+.32],.03,.03,{c:0x74797d,r:.4,m:.6},8)}
  g.box(1.8,.16,.4,{...K,at:[0,.62,z]});for(const dz of az)g.cx(.24,1.0,{c:0x3d4044,r:.4,m:.6,at:[0,r,z+dz]},16);wheels(v,az.map(d=>z+d),r,0,false)}
function class710Car(cab,panto=false){const{len,BOT,TOP,Wd,DZ,DW,BZ,W0,W1,SPL}=C71,h=len/2,v=newV(len,BZ),g=v.g,G=v.gl,D=v.dc,F=v.fg;v.smooth=true;const A=C71_ATLAS();v.atlas=A.tex;
  const zt=h-.04,RG={w:Wd,bot:BOT,top:TOP,shape:'coach'};
  const ringAt=z=>{const d=cab?Math.max(0,zt-z):99;return d>=2.1?{z,...RG,d}:{z,w:C71.w(d),bot:C71.bot(d),top:C71.top(d),shape:'coach',d}};
  const zs=[-h+.02,-h+.06];const zb=cab?zt-2.7:h-.06,nb=16;for(let k=0;k<=nb;k++)zs.push(-h+.5+(zb-(-h+.5))*k/nb);
  if(cab){for(let d=2.6;d>1.3;d-=.1)zs.push(zt-d);for(let d=1.3;d>.16;d-=.03)zs.push(zt-d);for(const d of[.16,.15,.142,.13,.115,.1,.08,.06,.04,.02,.01,0])zs.push(zt-d)}else zs.push(h-.02);
  const rings=zs.map(ringAt),side=rings.filter(rg=>rg.d>=2.0);
  const WH=lin(C71.WH),OR=lin(C71.OR),DK=lin(C71.DK);
  g.add(profLoftP(rings,88,(q,rg)=>q[1]<rg.bot+.02?[DK,.7,.2,0]:rg.d<1.95&&q[1]<1.19?[lin(C71.BL),.32,.08,0]:rg.d<1.95?[OR,.3,.08,0]:[WH,.32,.06,0],true,true));
  /* skins, each with a clean edge: the blue with its orange line, the black window band, the white cantrail, the roof */
  g.add(lowerSkin(rings,()=>SPL,C71.BL,C71.OR,.07,{r:.32,m:.08,M:20}));
  /* a patch of one colour on the side between two heights, from d0(y) to d1(y) behind the front (or by z) */
  const patch=(gb,sx,y0,y1,za,zb_,col,lift,o={},NU=14,NV=20)=>{const p=[],i=[];for(let a=0;a<=NV;a++){const y=y0+(y1-y0)*a/NV,A0=za(y),B0=zb_(y);for(let b=0;b<=NU;b++){const z=A0+(B0-A0)*b/NU,rg=ringAt(z);p.push(sx*(ringSideX(rg,Math.min(y,rg.top-.02))+lift),y,z)}}
    for(let a=0;a<NV;a++)for(let b=0;b<NU;b++){const k=a*(NU+1)+b;if(sx>0)i.push(k,k+NU+2,k+1,k,k+NU+1,k+NU+2);else i.push(k,k+1,k+NU+2,k,k+NU+2,k+NU+1)}gb.add({p,n:computeNormals(p,i),i},{c:col,r:.3,m:.06,...o})};
  const zBack=()=>-h+.03,zFront=cab?y=>zt-C71.edge(y):()=>h-.03;
  for(const sx of[1,-1]){
    if(cab)patch(g,sx,SPL,W0+.01,()=>zt-2.1,zFront,C71.WH,.006,{r:.32},24,24);                                  // the white sweeping in under the orange
    patch(g,sx,W0,W1,zBack,cab?()=>zt-1.9:zFront,C71.BK,.008,{r:.12,m:.15},40,10);if(cab){patch(g,sx,W0,W1,()=>zt-1.9,y=>zt-C71.edge(y)-.05,C71.BK,.008,{r:.12,m:.15},26,26);
      patch(G,sx,W0+.07,W1-.1,()=>zt-1.86,y=>zt-C71.edge(y)-.13,0x182026,.013,{r:.05,m:.3},20,20)}}                  // the cab's quarter light
  if(cab)g.add(topSkin(rings.filter(rg=>rg.d>=1.4),(rg,atY)=>{const a=atY(rg,Math.min(W1+.04,rg.top-.02));return a+(1.5-a)*Math.pow(Math.max(0,1-(rg.d-1.38)/.6),1.4)},C71.RF,{r:.45,m:.2,M:32,off:.016}));
  else g.add(topSkin(rings,(rg,atY)=>atY(rg,W1+.04),C71.RF,{r:.45,m:.2,M:32,off:.014}));
  /* windows and doors */
  const db=DZ-DW/2;for(const sx of[1,-1]){
    for(const s of[-1,1])curvedDecal(D,RG,sx,1.0,3.3,s*DZ,DW,A.R.door,8,{r:.32,m:.08},.018);
    curvedDecal(D,RG,sx,W0+.05,W1-.05,0,2*db-.3,A.R.win4,6,{r:.12,m:.12},.012);
    for(const s of cab?[-1]:[-1,1])for(const k of[0,1])curvedDecal(D,RG,sx,W0+.05,W1-.05,s*(DZ+DW/2+.75+k*1.35),1.25,A.R.win1,6,{r:.12,m:.12},.012);
    if(cab)curvedDecal(D,RG,sx,W0+.05,W1-.05,DZ+DW/2+.72,1.15,A.R.win1,6,{r:.12,m:.12},.012);
    decal(D,[sx*(ringSideX(RG,1.4)+.012),1.4,-(DZ-DW/2-.5)],[0,0,-sx],[0,1,0],.4,.1,A.R.car,{r:.35,m:.06});
    for(const s of[-1,1]){F.box(.03,.05,DW-.1,{c:0xd8dadb,r:.4,m:.4,at:[sx*(Wd/2+.02),.98,s*DZ]});F.box(.02,.05,.1,{c:0xff8a20,e:.25,r:.3,at:[sx*(ringSideX(RG,3.36)+.02),3.36,s*DZ]})}
    if(cab){curvedDecal(D,RG,sx,.96,3.3,zt-2.36,.8,A.R.cdoor,9,{r:.3,m:.08},.018);
      for(const e of[-.47,.47]){const z=zt-2.36+e,x=Wd/2+.05;g.tube([sx*x,1.35,z],[sx*x,2.35,z],.016,.016,{c:0xc8ccce,r:.25,m:.8},8);for(const y of[1.35,2.35])g.tube([sx*(Wd/2-.01),y,z],[sx*x,y,z],.012,.012,{c:0xc8ccce,r:.25,m:.8},6)}
      for(const y of[.55,.78])g.box(.12,.03,.4,{c:0xe8c23a,r:.5,at:[sx*(Wd/2-.1),y,zt-2.36]});
      const rg=ringAt(zt-.95);decal(D,[sx*(ringSideX(rg,.82)+.02),.82,zt-1.02],[0,0,-sx],[0,1,0],.56,.16,A.R.num,{r:.35,m:.06})}}
  /* the roof: long low air-conditioning units, seams, the aerials; the pantograph in its well */
  const pod=(z0,z1)=>{g.add(loftP([{z:z0,w:1.3,h:.1,yc:TOP-.02,e:4},{z:z0+.15,w:1.66,h:.24,yc:TOP-.02,e:5},{z:z1-.15,w:1.66,h:.24,yc:TOP-.02,e:5},{z:z1,w:1.3,h:.1,yc:TOP-.02,e:4}],32,()=>[lin(0x94999d),.5,.25,0],true,true));decal(D,[0,TOP+.105,(z0+z1)/2],[1,0,0],[0,0,-1],1.1,z1-z0-.7,A.R.vent,{r:.55,m:.3})};
  if(panto){armPanto(g,-h+3.2,TOP-.02,1);g.box(1.5,.05,2.0,{c:0x80858a,r:.5,m:.4,at:[0,TOP,-h+3.2]});pod(1.2,5.2)}else{pod(-6.6,-2.8);if(!cab)pod(2.8,6.6);else pod(1.4,4.6)}
  for(let z=-h+1;z<(cab?zt-2.6:h-.6);z+=2.4)F.box(2.0,.012,.03,{c:0x7a7f83,r:.5,at:[0,TOP-.06,z]});if(cab){F.box(.16,.05,.3,{c:0x222426,r:.6,at:[.4,TOP+.01,zt-3.0]});F.cyl(.09,.07,.05,14,{c:0xe8e8e4,r:.5,at:[-.35,TOP+.01,zt-3.1]})}
  /* the ends between the cars: a wide open gangway in dark bellows, the inter-car coupling */
  for(const s of cab?[-1]:[-1,1]){g.box(1.75,2.35,.24,{c:0x202225,r:.9,at:[0,2.2,s*(h+.04)]});for(let k=0;k<4;k++)F.box(1.8,2.4,.02,{c:0x34373a,r:.9,at:[0,2.2,s*(h-.04+k*.06)]});g.box(.3,.22,.4,{c:0x2b2c2e,m:.4,r:.5,at:[0,.78,s*(h-.02)]});F.tube([.7,.9,s*(h-.1)],[.7,.85,s*(h+.2)],.03,.03,{c:0x151515,r:.8},6)}
  /* bogies, and the equipment cases between them */
  c71Bogie(v,-BZ);c71Bogie(v,BZ);const bc=BZ-1.9;g.box(2.1,.2,len-1.6,{c:0x232527,r:.8,at:[0,.88,cab?-.6:0]});
  for(const[z,l,x]of[[-3.4,3.0,1],[0,2.8,1],[3.4,3.0,1]]){g.box(2.5,.55,l,{c:0x54585a,r:.7,m:.2,at:[0,.6,z]});for(const sx of[-1,1])decal(D,[sx*1.256,.6,z],[0,0,-sx],[0,1,0],l-.06,.52,A.R.box,{r:.6,m:.2});F.box(.5,.18,.3,{c:0x2a2c2e,r:.7,at:[.9,.4,z+l/2+.16]})}
  if(cab){
    const topAt=(x,d)=>{const rg=ringAt(zt-d),y=ringTopY(rg,Math.abs(x));return y===null?rg.top:y},faceD=y=>{let a=0,b=2;for(let k=0;k<24;k++){const m=(a+b)/2;if(C71.top(m)<y)a=m;else b=m}return b};
    /* the windscreen: a black surround and the glass inside it, both cut to shape round the rake */
    const scr=(k,sh,col,o)=>{const rs=[];for(let q=0;q<=64;q++){const a=(1-Math.cos(q/64*PI))/2,d=.122+sh+(1.196-2*sh)*a;rs.push(ringAt(zt-d))}rs.sort((a,b)=>a.z-b.z);g.add(topSkin(rs,(rg,atY,atX)=>{const dd=(rg.d-.12-sh)/(1-2*sh/1.2)+.12;return atX(rg,Math.max(.004,C71.hw(dd)*k))},col,{M:28,...o}))};
    scr(1,0,0x0b0d0e,{r:.25,m:.1,off:.014});scr(.93,.05,0x56636b,{r:.05,m:.3,off:.02});
    surfDecal(D,ringAt,zt-1.2,zt-1.05,-.45,.45,A.R.dest,.026,10,4,{r:.3,m:.05,e:.6});
    F.box(.16,.05,.1,{c:0x1a1c1e,r:.4,at:[0,topAt(0,1.46)+.02,zt-1.46]});g.add(sphP(.075,12,8),{c:0xfff6dc,e:.4,r:.1,s:[1,.5,1],at:[0,topAt(0,1.54)+.015,zt-1.54]});   // the top marker light
    /* the wiper: one long arm from the foot of the glass, lying up the left side */
    {const K={c:0x101214,r:.6,m:.3},p=(x,d,l)=>[x,topAt(x,d)+l,zt-d+l*.6];g.tube(p(.28,.13,.05),p(.62,.62,.05),.018,.012,K,6);g.tube(p(.35,.13,.05),p(.62,.62,.06),.01,.01,K,6);g.tube(p(.42,.32,.035),p(.8,.86,.035),.012,.012,K,6);g.cz(.04,.06,{...K,at:p(.3,.12,.03)},10)}
    /* the lamp clusters: a dark rounded housing leaning with the face, two lamps one over the other */
    for(const sx of[-1,1]){const x=.78,y=1.53,d=faceD(1.6),n=nrm3([sx*.34,.2,1]),u=nrm3(cross3([0,1,0],n)),w=cross3(n,u),c=[sx*x,y,zt-.035];const at=(a,b,o)=>[c[0]+u[0]*a+w[0]*b+n[0]*o,c[1]+u[1]*a+w[1]*b+n[1]*o,c[2]+u[2]*a+w[2]*b+n[2]*o];
      g.add(sphP(1,20,14),{c:0x0f1113,r:.12,m:.3,s:[.155,.3,.075],R:basis(u,w,n),at:at(0,0,-.005)});
      for(const[b,r,e]of[[-.09,.098,.55],[.125,.075,.18]]){g.tube(at(0,b,.05),at(0,b,.074),r,r*.95,{c:0xfffbe8,e,r:.1},18);F.add(torP(r+.006,.012,20,5),{c:0xb9bec2,m:.8,r:.2,R:basis(u,n,w),at:at(0,b,.07)})}
      v.lamps.push([...at(0,-.09,.1),.1]);g.tube(at(-sx*0,.235,.03),at(0,.235,.05),.03,.03,{c:0xc01418,e:.3,r:.2},10)}
    /* the face: the hatch's seams, the grille; the blue skirt either side of the coupler's recess */
    const fz=y=>zt-faceD(Math.max(1.501,y))+.008,SE={c:0x9a4a18,r:.5};
    for(const x of[-.42,.42])F.box(.008,.62,.006,{...SE,rot:[-.1,0,0],at:[x,1.5,zt+.004]});for(const[w,y]of[[.84,1.79],[.84,1.66]])F.box(w,.008,.006,{...SE,at:[0,y,fz(y)]});
    decal(D,[0,1.4,zt+.008],[1,0,0],[0,1,0],.52,.25,A.R.grille,{r:.4,m:.1});
    for(const sx of[-1,1]){g.box(.5,.68,.03,{c:C71.BL,r:.32,m:.08,at:[sx*.7,.84,zt+.004]});g.box(.1,.16,.03,{c:C71.BL,r:.32,at:[sx*.42,1.1,zt+.004]})}
    g.box(.9,.12,.03,{c:C71.BL,r:.32,m:.08,at:[0,1.13,zt+.004]});g.box(.92,.6,.03,{c:0x0b0c0d,r:.8,at:[0,.78,zt+.006]});g.box(1.94,.05,.03,{c:C71.OR,r:.3,at:[0,1.205,zt+.004]});
    /* the coupler */
    g.cz(.09,.5,{c:0x3a3d40,r:.5,m:.5,at:[0,.84,zt+.1]},14);g.box(.36,.3,.12,{c:0x777c80,r:.4,m:.6,at:[0,.84,zt+.36]});g.cz(.12,.05,{c:0x26282a,r:.5,m:.4,at:[.06,.85,zt+.44]},16);g.cz(.045,.12,{c:0xb4b8bb,r:.3,m:.7,at:[-.1,.86,zt+.46]},12);g.box(.42,.14,.26,{c:0x9a9d9c,r:.5,m:.3,at:[0,.6,zt+.28]});
    for(const x of[-.32,.32])F.tube([x,1.0,zt+.02],[x*.8,.66,zt+.2],.022,.022,{c:0x141414,r:.8},6);F.tube([.4,1.2,zt+.02],[.4,.95,zt+.05],.014,.014,{c:0x141414,r:.7},6);
    g.box(2.2,.4,1.2,{c:0x232527,r:.8,at:[0,.75,zt-1.4]});v.cab=[.34,2.46,zt-1.75]}
  v.kind=cab?'class710':'coach';return v}
