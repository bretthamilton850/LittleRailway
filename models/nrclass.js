'use strict';
/* ---------- NR class (A. Goninan & Co / GE Cv40-9i, 1996-98), from photos of NR27 in the Indian Pacific's blue and
   yellow ----------
   A six-axle hood unit: one full-width yellow cab with a flat face leaning back into two raked panes under a brow with
   the number boards and headlights between them; behind it a lower yellow doorway block, then the long blue hood with
   its engine-room doors and handrails along the walkway; a yellow sill all along the frame, a yellow and blue striped
   pilot, two three-axle bogies and the long fuel tank between them. "INDIAN PACIFIC" in blue on the nose and in gold on
   the hood. (No eagle: the train's emblem is a trade mark.) */
const NR={YL:0xf4be30,BL:0x376bac,FR:0x202327,len:22,h:11,DY:1.52,BOT:1.12,TOP:4.25,Wd:2.96,HT:4.1,HW:2.56,CL:3.25,VL:1.05,BZ:6.75,
  /* the cab's front by distance d back: the face to the foot of the glass, the windscreen, the brow, the roof */
  P:[[0,2.7],[.025,2.76],[.42,3.7],[.74,4.06],[.98,4.21],[1.2,4.25]],
  top(d){const P=NR.P;if(d>=1.2)return 4.25;let k=0;while(d>P[k+1][0])k++;return lerp(P[k][1],P[k+1][1],(d-P[k][0])/(P[k+1][0]-P[k][0]))},w:d=>d<.26?2.96-.3*Math.pow(1-d/.26,1.6):2.96};
SHAPES.nrc=(x,y)=>{if(y<0||y>1)return false;x=Math.abs(x);return y<=.855?x<=1:y<=.955?x<=1-.2*(y-.855)/.1:x<=.8-.3*(y-.955)/.045};   // upright sides, the roof's edges cut off at an angle
const NR_ATLAS=()=>{const yl=linCss(NR.YL),bl=linCss(NR.BL),dk='#0c0e10',gold='#b8860f';
  const glass=(x,a,b,w,h,r)=>{x.fillStyle=dk;rrect(x,a,b,w,h,r);x.fill();const g=x.createLinearGradient(a,b,a+w*.5,b+h);g.addColorStop(0,'#3f505c');g.addColorStop(.5,'#161e25');g.addColorStop(1,'#1d262d');x.fillStyle=g;rrect(x,a+5,b+5,w-10,h-10,Math.max(1,r-4));x.fill();
    x.fillStyle='rgba(255,255,255,.1)';x.beginPath();x.moveTo(a+w*.2,b+7);x.lineTo(a+w*.4,b+7);x.lineTo(a+w*.22,b+h-7);x.lineTo(a+w*.05,b+h-7);x.fill()};
  const spaced=(x,t,cx,cy,step)=>{const L=t.split('');L.forEach((c,k)=>x.fillText(c,cx+(k-(L.length-1)/2)*step,cy))};
  /* hood: the hood's side, tall doors in frames, louvres; name: the gold lettering; cwin: the cab's side windows;
     face, ws, brow, pilot: the nose from its lettering up and down; the rows just fit the atlas */
  return atlas({
  hood:[1016,190,(x,w,h)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);const n=19,pw=w/n;x.lineWidth=2;for(let k=0;k<n;k++){const a=k*pw;x.fillStyle='rgba(8,14,34,.55)';x.fillRect(a,8,2,h-12);x.fillStyle='rgba(255,255,255,.1)';x.fillRect(a+2,8,1.5,h-12);
      x.fillStyle='rgba(8,14,34,.5)';for(const y of[.24,.5,.8])x.fillRect(a+pw-9,h*y,5,9);x.fillStyle='rgba(255,255,255,.16)';for(const y of[.2,.86])x.fillRect(a+4,h*y,4,7)}
    x.fillStyle='rgba(8,14,34,.55)';x.fillRect(0,h*.15,w,2);x.fillRect(0,h*.92,w,2);
    for(const[k,m]of[[1,2],[4,1],[13,1],[17,2]]){const a=k*pw+6,ww=m*pw-12;x.fillStyle='#0d1424';x.fillRect(a,h*.3,ww,h*.42);x.fillStyle=linCss(0x27447c);for(let y=h*.32;y<h*.7;y+=7)x.fillRect(a+2,y,ww-4,3)}}],
  name:[620,128,(x,w,h)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);x.fillStyle=gold;x.fillRect(8,14,w-16,3.5);x.fillRect(8,h-18,w-16,3.5);x.font='600 66px "DejaVu Serif", Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.save();x.translate(w/2,h/2);x.scale(.9,1);spaced(x,'INDIAN PACIFIC',0,1,49);x.restore()}],
  cwin:[384,160,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle='#14171a';rrect(x,2,2,w-4,h-4,12);x.fill();glass(x,8,10,w*.27,h-20,8);glass(x,w*.31,10,w*.33,h-20,8);glass(x,w*.655,10,w*.33,h-20,8);x.fillStyle='#8f969b';x.fillRect(w*.648,8,3,h-16)}],
  face:[620,120,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle=linCss(0x24478e);x.font='600 58px "DejaVu Sans Condensed", "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';spaced(x,'INDIAN PACIFIC',w/2,h/2+2,42)}],
  num:[256,84,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle=linCss(0x24478e);x.font='700 74px "DejaVu Sans Condensed", "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.save();x.translate(w/2,h/2+4);x.scale(1.02,1);x.fillText('NR27',0,0);x.restore()}],
  door:[112,200,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.strokeStyle='#6e4e08';x.lineWidth=3;rrect(x,8,6,w-16,h-12,8);x.stroke();glass(x,24,18,w-48,56,8);x.fillStyle='#5a4a20';x.fillRect(w-30,h*.52,8,26)}],
  ws:[620,200,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle='#101316';rrect(x,6,6,w-12,h-10,20);x.fill();for(const s of[0,1]){const a=s?w/2+12:20;x.fillStyle='#c3c7c8';rrect(x,a-4,16,w/2-24,h-34,14);x.fill();glass(x,a,20,w/2-32,h-42,11)}}],
  chev:[256,48,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle=linCss(0x24407e);for(let a=-h;a<w;a+=44){x.beginPath();x.moveTo(a,h);x.lineTo(a+20,h);x.lineTo(a+20+h,0);x.lineTo(a+h,0);x.fill()}}],
  brow:[620,104,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);for(const[c,t]of[[.23,'NR'],[.77,'27']]){x.fillStyle='#c3c7c8';rrect(x,c*w-72,14,144,h-28,14);x.fill();x.fillStyle='#0b0d0f';rrect(x,c*w-67,19,134,h-38,11);x.fill();x.fillStyle='#f2f2ea';x.font='700 52px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,c*w,h/2+3)}
    x.fillStyle='#17191b';rrect(x,w*.385,12,w*.23,h-24,30);x.fill()}],
  pilot:[384,142,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle=linCss(0x24407e);for(const s of[-1,1])for(let k=0;k<4;k++){const a=w/2+s*(48+k*78);x.beginPath();x.moveTo(a,h);x.lineTo(a+s*36,h);x.lineTo(a+s*112,0);x.lineTo(a+s*76,0);x.fill()}x.fillStyle='#121416';rrect(x,w/2-46,14,92,80,8);x.fill();x.fillStyle='rgba(40,32,22,.28)';x.fillRect(0,h*.7,w,h*.3)}],
  tank:[620,84,(x,w,h)=>{x.fillStyle='#34373a';x.fillRect(0,0,w,h);x.fillStyle='#26292b';for(let k=1;k<6;k++)x.fillRect(k*w/6,0,3,h);x.fillStyle='rgba(120,96,64,.22)';x.fillRect(0,h*.6,w,h*.4);x.fillStyle='#8b1f16';x.fillRect(26,20,26,16);x.fillStyle='#c8b23a';x.fillRect(w-60,20,30,18)}],
  grl:[256,84,(x,w,h)=>{x.fillStyle='#1a1d20';x.fillRect(0,0,w,h);x.fillStyle=linCss(0x3a4654);for(let a=4;a<w;a+=9)x.fillRect(a,4,3,h-8);x.fillRect(0,h/2-2,w,4)}],
  fan:[84,84,(x,w,h)=>{x.scale(84/128,84/128);w=h=128;x.fillStyle='#22262a';x.fillRect(0,0,w,h);x.strokeStyle='#6f767c';x.lineWidth=3;for(let r=10;r<62;r+=9){x.beginPath();x.arc(64,64,r,0,6.3);x.stroke()}for(let a=0;a<6.28;a+=.63){x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}}]})};
/* the three-axle bogie: a cast side frame over the axleboxes, coil springs in pairs, dampers, brake cylinders */
function nrBogie(v,z){const g=v.g,F=v.fg,K={c:0x2b2a28,r:.75,m:.25},K2={c:0x3a3835,r:.7,m:.3},r=.53,ax=[-1.85,0,1.85];
  for(const sx of[-1,1]){const X=sx*1.06;g.box(.18,.26,4.9,{...K,at:[X,.98,z]});g.box(.16,.14,2.3,{...K,at:[X,.62,z]});
    for(const s of[-1,1]){g.box(.17,.34,.5,{...K,rot:[s*.5,0,0],at:[X,.82,z+s*1.25]});g.box(.17,.34,.42,{...K,rot:[-s*.5,0,0],at:[X,.8,z+s*2.38]})}
    for(const dz of ax){g.box(.26,.32,.4,{...K2,at:[X,r,z+dz]});g.cx(.15,.1,{c:0x6b6660,r:.5,m:.55,at:[sx*1.23,r,z+dz]},14);
      for(const e of[-.3,.3]){g.cyl(.085,.085,.3,10,{c:0x3f3d3a,r:.55,m:.45,at:[X,.8,z+dz+e]});for(let k=0;k<4;k++)F.add(torP(.085,.017,10,4),{c:0x5b5853,r:.5,m:.5,at:[X,.69+k*.07,z+dz+e]})}
      for(const s of[-1,1])F.box(.1,.28,.12,{c:0x1c1b1a,r:.8,at:[sx*.78,r+.02,z+dz+s*.56]})}
    for(const s of[-1,1]){g.cz(.13,.36,{c:0x333230,r:.6,m:.35,at:[sx*1.16,1.06,z+s*.92]},12);F.tube([sx*1.19,.62,z+s*.5],[sx*1.19,1.18,z+s*.72],.035,.035,{c:0x6d6a64,r:.5,m:.5},8);F.tube([sx*1.18,.92,z+s*2.4],[sx*.76,.34,z+s*2.62],.016,.016,{c:0x55514b,r:.6},5)}}
  g.box(1.9,.3,.8,{...K,at:[0,.86,z]});for(const dz of ax){g.cx(.26,1.1,{c:0x3b3937,r:.5,m:.4,at:[0,r,z+dz]},14)}wheels(v,ax.map(d=>z+d),r,0,false)}
function buildNR(){const{YL,BL,FR,len,h,DY,BOT,TOP,Wd,HT,HW,CL,VL,BZ}=NR,v=newV(len,BZ),g=v.g,D=v.dc,F=v.fg;const A=NR_ATLAS();v.atlas=A.tex;
  const zt=h-.32,zc=zt-CL,zv=zc-VL,z0=-h+.55;const yl=lin(YL),bl=lin(BL),dk=lin(0x24272a);
  const Y={c:YL,r:.38,m:.1},B={c:BL,r:.4,m:.12},Fr={c:FR,r:.65,m:.3},Dk={c:0x26292c,r:.6,m:.35},Ra={c:0xd8d9d4,r:.35,m:.3},Bk={c:0x141618,r:.55,m:.25},S={c:0xa9acae,r:.35,m:.7};
  /* the frame: yellow sill along both edges, tread plate on the walkway */
  g.box(2.8,.4,len-.7,{...Fr,at:[0,DY-.22,-.05]});g.box(Wd-.02,.03,zv-z0+.4,{c:0x2c2e30,r:.9,mode:3,at:[0,DY,(zv+z0)/2-.15]});
  for(const sx of[-1,1])g.box(.05,.32,zc-z0+.35,{...Y,at:[sx*(Wd/2-.03),DY-.16,(zc+z0)/2-.17]});
  /* the cab */
  const ringAt=z=>{const d=Math.max(0,zt-z);return{z,w:NR.w(d),bot:BOT,top:NR.top(d),shape:'nrc',round:0,d}};
  const ds=[0,.012,.024,.026,.06,.1,.15,.2,.26,.34,.415,.425,.5,.58,.66,.735,.745,.86,.975,.985,1.1,1.2,1.6,2.4,CL];const rings=ds.map(d=>ringAt(zt-d)).sort((a,b)=>a.z-b.z);
  g.add(profLoftP(rings,88,(q,rg)=>q[1]<BOT+.02?[dk,.7,.2,0]:[yl,.38,.1,0],true,true));
  /* the doorway block behind it, lower and narrower; the hood, its front top edge sloped */
  const vb=[zv-.02,zc+.05].map(z=>({z,w:2.72,bot:DY,top:4.0,shape:'nrc',round:0}));g.add(profLoftP(vb,60,()=>[yl,.38,.1,0],true,true));
  const hr=[[z0,4.02],[z0+.1,HT],[zv-.3,HT],[zv+.001,3.92]].map(([z,t])=>({z,w:HW,bot:DY,top:t,shape:'hood',round:0}));g.add(profLoftP(hr,72,()=>[bl,.4,.12,0],true,true));
  /* the nose: name, windscreen, brow, pilot */
  decal(D,[0,2.02,zt+.004],[1,0,0],[0,1,0],2.1,.39,insetR(A.R.face,8),{r:.38,m:.1});
  surfDecal(D,ringAt,zt-.42,zt-.03,-1.2,1.2,A.R.ws,.012,18,10,{r:.1,m:.25});
  surfDecal(D,ringAt,zt-.74,zt-.43,-1.05,1.05,A.R.brow,.014,16,8,{r:.35,m:.1});
  for(const x of[-.13,.13]){const d=.58,y=NR.top(d)+.02;g.cz(.1,.16,{...S,at:[x,y-.03,zt-d+.02]},18);g.cz(.082,.02,{c:0xfffbe6,e:.55,r:.1,at:[x,y-.03,zt-d+.11]},18);v.lamps.push([x,y-.03,zt-d+.16,.1])}
  decal(D,[0,.72,zt+.153],[1,0,0],[0,1,0],2.72,.94,A.R.pilot,{r:.45,m:.1});g.box(2.74,.96,.16,{...Y,at:[0,.72,zt+.07]});g.box(2.5,.1,.1,{...Bk,at:[0,.25,zt+.08]});
  g.box(2.9,.09,.3,{...Dk,at:[0,1.2,zt+.08]});                                                                       // the step across the front
  g.box(.3,.28,.5,{c:0x34302b,m:.45,r:.65,at:[0,.92,zt+.32]});g.box(.24,.36,.16,{c:0x34302b,m:.45,r:.65,at:[0,.92,zt+.6]});
  for(const sx of[-1,1]){
    g.box(.24,.2,.05,{...Bk,at:[sx*1.02,1.42,zt+.015]});for(const e of[-.055,.055]){g.cz(.045,.03,{c:0xfff6dc,e:.45,r:.1,at:[sx*1.02+e,1.42,zt+.045]},12)}v.lamps.push([sx*1.02,1.42,zt+.08,.05]);   // ditch lights
    g.box(.18,.14,.03,{...Bk,at:[sx*.62,1.42,zt+.01]});
    /* rails: along the foot of the glass, up the face's corners */
    railP(g,[[sx*.06,2.78,zt+.05],[sx*1.12,2.78,zt+.05],[sx*1.24,2.72,zt-.03]],.016,Ra);for(const x of[.12,.62,1.1])g.tube([sx*x,2.7,zt-.01],[sx*x,2.78,zt+.05],.012,.012,Ra,5);
    railP(g,[[sx*1.3,1.3,zt-.02],[sx*1.36,1.36,zt+.03],[sx*1.36,2.3,zt+.03],[sx*1.3,2.36,zt-.02]],.018,Ra);
    F.tube([sx*.36,1.0,zt+.16],[sx*.46,.5,zt+.26],.03,.03,{c:0x151515,r:.8},6);F.tube([sx*.5,1.0,zt+.16],[sx*.54,.56,zt+.24],.025,.025,{c:0x151515,r:.8},6);F.cz(.045,.08,{...S,at:[sx*.46,.48,zt+.28]},8);
    /* the wipers, hanging from the brow */
    {const p=(x,d)=>[x,NR.top(d)+.035,zt-d+.02];F.tube(p(sx*.5,.45),p(sx*.72,.13),.011,.009,Bk,5);F.tube(p(sx*.66,.3),p(sx*.76,.07),.016,.014,Bk,5)}
    /* the cab's side: windows, the number, a panel line; the doorway block's door */
    const RG=ringAt(zt-2);curvedDecal(D,RG,sx,2.72,3.55,zt-1.62,2.1,sx<0?[A.R.cwin[2],A.R.cwin[1],A.R.cwin[0],A.R.cwin[3]]:A.R.cwin,5,{r:.2,m:.2},.012);
    curvedDecal(D,RG,sx,1.95,2.41,zt-1.62,1.4,insetR(A.R.num,8),3,{r:.38,m:.1},.012);
    for(const d of[.52,2.75])F.box(.012,2.2,.016,{c:0xa47a12,r:.5,at:[sx*(Wd/2+.001),2.3,zt-d]});F.box(.012,.016,CL-.55,{c:0xa47a12,r:.5,at:[sx*(Wd/2+.001),1.52,zt-1.85]});
    g.box(.05,.04,2.2,{...Y,at:[sx*(Wd/2+.01),3.62,zt-1.62]});                                                          // the gutter over the windows
    decal(D,[sx*1.364,2.72,(zc+zv)/2],[0,0,-sx],[0,1,0],.78,2.2,A.R.door,{r:.38,m:.1});
    for(const z of[zc-.06,zv+.06])railP(g,[[sx*1.47,1.7,z],[sx*1.5,1.76,z],[sx*1.5,3.0,z],[sx*1.42,3.06,z]],.018,Ra);
    /* steps: four treads cut in the cab's front corner, a ladder behind the cab, another at the back */
    for(const[z,w]of[[zt-.32,.5],[(zc+zv)/2,.6],[z0+.35,.5]]){g.box(.3,1.0,w+.1,{...Y,at:[sx*1.28,.86,z]});for(let k=0;k<4;k++){g.box(.12,.17,w-.04,{...Bk,at:[sx*1.4,.5+k*.235,z]});g.box(.16,.03,w-.02,{c:0x8d9296,r:.5,m:.5,at:[sx*1.41,.41+k*.235,z]})}}
    /* the hood: doors, grilles, the name in gold; the handrail along the walkway */
    const X=sx*(HW/2+.004),zm=(z0+zv)/2,L=zv-z0;decal(D,[X,(DY+HT)/2-.06,zm-.1],[0,0,-sx],[0,1,0],L-.5,HT-DY-.24,A.R.hood,{r:.42,m:.12});
    decal(D,[X+sx*.004,2.98,z0+5.4],[0,0,-sx],[0,1,0],4.7,.94,A.R.name,{r:.42,m:.12});
    for(const z of[z0+1.25,z0+3.0-.6])decal(D,[X+sx*.004,3.62,z],[0,0,-sx],[0,1,0],1.0,.56,A.R.grl,{r:.6,m:.3});
    const x=sx*1.42;for(const[a,b]of[[z0+.9,z0+7.6],[z0+8.1,zv-1.5]]){const pts=[[x,DY,a],[x,2.48,a],[x,2.56,a+.1],[x,2.56,b-.1],[x,2.48,b],[x,DY,b]];railP(g,pts,.02,Ra);g.tube([x,2.05,a],[x,2.05,b],.015,.015,Ra,6);for(let z=a+1.6;z<b-.6;z+=1.6)g.tube([x,DY,z],[x,2.56,z],.017,.017,Ra,6)}
    railP(g,[[sx*1.42,DY,zv-1.25],[sx*1.42,3.1,zv-1.25],[sx*1.42,3.2,zv-1.15],[sx*1.42,3.2,zv-.55],[sx*1.42,3.1,zv-.45],[sx*1.42,DY,zv-.45]],.02,Ra);   // the tall rail by the hood's first door
    /* the air intake sticking out of the hood's shoulder behind the cab */
    g.box(.5,.42,1.1,{c:0x7c7a72,r:.6,m:.3,rot:[0,0,sx*-.5],at:[sx*1.16,3.9,zv-.95]});decal(D,[sx*1.31,4.01,zv-.95],[0,0,-sx],[-sx*.48,.877,0],1.0,.3,A.R.grl,{r:.6,m:.3})}
  /* the roof: five black horns on the cab, aerials; the exhaust, dynamic brake and radiator fans along the hood */
  g.box(.9,.05,.3,{...Dk,at:[-.35,TOP+.02,zt-1.62]});for(let k=0;k<5;k++){const l=[.34,.44,.3,.5,.38][k],x=-.72+k*.19;g.cyl(.028,.095,l,12,{...Bk,rot:[PI/2-.12,0,0],at:[x,TOP+.16+.05*(k%2),zt-1.6+l/2]});g.cyl(.03,.03,.14,8,{...Dk,at:[x,TOP+.1,zt-1.62]})}
  g.box(.5,.12,.7,{...Y,at:[.55,TOP+.05,zt-2.2]});F.tube([.9,TOP,zt-2.7],[.9,TOP+.4,zt-2.7],.009,.005,{c:0x111111},5);F.cyl(.09,.07,.06,14,{c:0xe8e8e4,r:.5,at:[.2,TOP+.03,zt-2.75]});
  g.box(1.1,.1,1.3,{...B,at:[0,HT+.03,zv-2.6]});g.box(.62,.2,.8,{c:0x1a1b1c,r:.75,at:[0,HT+.12,zv-4.9]});g.box(.46,.02,.62,{c:0x050505,r:1,at:[0,HT+.225,zv-4.9]});
  for(const z of[z0+1.2,z0+2.6,zv-2.6]){g.cyl(.58,.58,.08,26,{...Dk,at:[0,HT+.05+(z>0?.06:0),z]});decal(D,[0,HT+.095+(z>0?.06:0),z],[1,0,0],[0,0,-1],1.06,1.06,A.R.fan)}
  for(let z=z0+3.6;z<zv-3.4;z+=1.5)if(Math.abs(z-(zv-4.9))>.6)F.box(1.7,.03,.05,{c:0x27447c,r:.5,at:[0,HT+.008,z]});
  /* the back end: blue, the striped sill, rails, tail lamps, the coupler */
  g.box(Wd-.08,.44,.12,{...Y,at:[0,DY-.22,-h+.34]});decal(D,[0,DY-.22,-h+.276],[-1,0,0],[0,1,0],2.8,.38,A.R.chev,{r:.45,m:.1});g.box(2.4,.5,.1,{...Bk,at:[0,.84,-h+.42]});
  for(const sx of[-1,1]){railP(g,[[sx*1.4,DY,-h+.42],[sx*1.4,2.5,-h+.42],[sx*.55,2.5,-h+.42],[sx*.55,DY,-h+.42]],.018,Ra);g.cz(.07,.05,{c:0xd01810,e:.2,r:.2,at:[sx*.95,3.72,z0-.02]},12)}
  decal(D,[0,2.9,z0-.006],[-1,0,0],[0,1,0],.9,.7,A.R.grl,{r:.6,m:.3});g.box(.3,.28,.6,{c:0x34302b,m:.45,r:.65,at:[0,.92,-h+.1]});couplers(v,'none');
  /* underneath: the long tank, air reservoirs; the bogies */
  g.add(loftP([{z:-3.45,w:2.72,h:.92,yc:.78,e:5},{z:3.35,w:2.72,h:.92,yc:.78,e:5}],36,()=>[lin(0x34373a),.7,.25,0],true,true));for(const sx of[-1,1]){decal(D,[sx*1.366,.78,-.05],[0,0,-sx],[0,1,0],6.6,.7,A.R.tank,{r:.7,m:.2});F.cz(.13,2.2,{...Dk,at:[sx*1.25,1.12,-2.0]},12)}
  nrBogie(v,BZ);nrBogie(v,-BZ);
  const it=v.it;it.box(2.6,.06,2.6,{c:0x4a4e50,r:.8,at:[0,1.72,zt-1.8]});it.box(2.5,.5,.4,{c:0x3f7fc0,r:.6,at:[0,2.5,zt-.6]});
  v.cab=[.6,3.2,zt-1.62];v.kind='nrclass';v.smoke=[0,HT+.35,zv-4.9];return v}
/* the Indian Pacific's stainless steel cars (Commonwealth Engineering, 1970): fluted below the windows, plain round
   them, small paired windows for the sleeping cabins (idx even) or long ones for the lounges (idx odd), the name on
   the letterboard; as tall as the engine */
const NRC={SS:0x969a9d,len:22.9,TOP:4.25,BOT:1.05,Wd:2.98};
const NRC_ATLAS=()=>{const ss=linCss(NRC.SS),lo=linCss(0x6b6f73),hi=linCss(0xb4b8bb);const plain=(x,w,h)=>{x.fillStyle=ss;x.fillRect(0,0,w,h)},flutes=(x,w,h,n)=>{plain(x,w,h);for(let k=0;k<n;k++){const y=(k+.5)*h/n;x.fillStyle=lo;x.fillRect(0,y-1.6,w,2.4);x.fillStyle=hi;x.fillRect(0,y+.9,w,1.6)}};
  const win=(x,a,y,w,h)=>{x.fillStyle=lo;rrect(x,a-3,y-3,w+6,h+6,9);x.fill();x.fillStyle='#0d1216';rrect(x,a,y,w,h,7);x.fill();x.fillStyle='rgba(255,255,255,.1)';x.fillRect(a+4,y+4,w*.25,h-8)};
  return atlas({low:[1016,130,(x,w,h)=>flutes(x,w,h,13)],
  sleep:[1016,100,(x,w,h)=>{plain(x,w,h);for(let k=0;k<9;k++){const a=30+k*w/9;win(x,a,20,34,h-40);win(x,a+46,20,24,h-40)}}],
  lounge:[1016,100,(x,w,h)=>{plain(x,w,h);for(let k=0;k<8;k++)win(x,16+k*w/8,14,w/8-32,h-28)}],
  name:[512,48,(x,w,h)=>{plain(x,w,h);x.fillStyle=linCss(0x26365a);x.font='600 34px "DejaVu Serif", Georgia, serif';x.textAlign='center';x.textBaseline='middle';'INDIAN PACIFIC'.split('').forEach((c,k)=>x.fillText(c,w/2+(k-6.5)*34,h/2+2))}],
  door:[112,300,(x,w,h)=>{plain(x,w,h);x.strokeStyle=lo;x.lineWidth=4;x.strokeRect(6,4,w-12,h-8);win(x,28,26,w-56,86);x.fillStyle=lo;x.fillRect(w-28,h*.55,6,24)}]})};
function nrCoach(idx){const{len,TOP,BOT,Wd,SS}=NRC,h=len/2,v=newV(len,8.0),g=v.g,D=v.dc,F=v.fg;const A=NRC_ATLAS();v.atlas=A.tex;const ss=lin(SS),dk=lin(0x26282b);
  const rings=[-h+.05,-h+.5,0,h-.5,h-.05].map(z=>({z,w:Wd,bot:BOT,top:TOP,shape:'coach'})),RG=rings[2],o={r:.36,m:.5};
  g.add(profLoftP(rings,60,q=>q[1]<BOT+.06?[dk,.6,.2,0]:[ss,.36,.55,0],true,true));
  const L=len-3.4;for(const sx of[-1,1]){curvedDecal(D,RG,sx,1.12,2.36,0,L,A.R.low,3,o);curvedDecal(D,RG,sx,2.4,3.3,0,L,idx%2?A.R.lounge:A.R.sleep,3,{r:.3,m:.4});curvedDecal(D,RG,sx,3.38,3.64,0,4.2,A.R.name,2,o);
    for(const s of[-1,1]){const z=s*(h-.95);curvedDecal(D,RG,sx,1.12,3.42,z,.82,A.R.door,6,o,.012);for(let k=0;k<3;k++)g.box(.36,.04,.6,{c:0x2a2c2f,r:.7,at:[sx*1.26,.42+k*.26,z]});F.tube([sx*(Wd/2+.04),1.3,z-s*.5],[sx*(Wd/2+.04),2.6,z-s*.5],.014,.014,{c:0xb8bcc0,r:.3,m:.7},6)}}
  /* the roof's flutes, vents and the air-conditioning pods at the ends */
  for(const x of[-.75,-.5,-.25,0,.25,.5,.75])g.box(.03,.03,len-1.2,{c:0x7b7f83,r:.4,m:.5,at:[x,ringTopY(RG,Math.abs(x))+.006,0]});for(const s of[-1,1])g.box(1.3,.12,2.2,{c:0x85898d,r:.45,m:.45,at:[0,TOP+.03,s*(h-3.2)]});
  for(const s of[-1,1]){g.box(1.2,2.5,.3,{c:0x1b1c1d,r:.9,at:[0,2.4,s*(h+.05)]});for(let k=0;k<3;k++)F.box(1.3,2.6,.02,{c:0x2e3032,r:.9,at:[0,2.4,s*(h+.02+k*.07)]})}
  g.box(2.5,.5,7.2,{c:0x3b3e41,r:.7,m:.2,at:[0,.78,0]});for(const[z,l]of[[-5.0,1.4],[4.9,1.6]])g.box(2.3,.44,l,{c:0x2c2f31,r:.7,at:[0,.82,z]});for(const sx of[-1,1])F.cz(.17,2.4,{c:0x2a2c2f,r:.6,at:[sx*1.05,.66,-4.2]},12);
  bogie(v,8.0,2.5,.46);bogie(v,-8.0,2.5,.46);couplers(v,'none');v.kind='coach';return v}
