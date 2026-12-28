'use strict';
/* ---------- the road cars, the San Francisco cable car and the shared single-arm pantograph (Melbourne's trams are in
   mel_trams.js) ---------- */
function armPanto(g,z,top,sg=1){const S={c:0x3c3f42,r:.45,m:.65};for(const x of[-.45,.45])for(const dz of[-.4,.4])g.lathe([[.07,0],[.05,.04],[.09,.06],[.05,.1],[0,.11]],{c:0xb9b0a0,r:.4,at:[x,top,z+dz]},10);
  g.box(1.0,.07,.95,{...S,at:[0,top+.14,z]});const H=5.52,knee=[0,(top+H)/2+.2,z-sg*.95],head=[0,H-.05,z+sg*.05];
  g.tube([0,top+.2,z+sg*.4],knee,.05,.04,S,6);g.tube(knee,head,.035,.025,S,6);g.tube([0,top+.2,z+sg*.15],[0,knee[1]-.15,knee[2]+sg*.2],.015,.015,S,4);
  for(const dz of[-.1,.1])g.box(1.3,.05,.06,{c:0x2a2a2a,r:.6,at:[0,H,head[2]+dz]});for(const sx of[-1,1])g.tube([sx*.65,H,head[2]],[sx*.8,H-.12,head[2]],.02,.02,S,4)}
/* ---------- road cars for the City Circle's streets: a sedan, a hatchback, an SUV, a ute and a van, in several colours ---------- */
const CAR_COLS=[0xf2f2f0,0xb8bcc0,0x1d1f22,0x9a1f1f,0x23406e,0x5b6168,0x7a8a6a,0xe8c02a];
function buildRoadCar(kind,ci){const dims={sedan:[4.8,1.82,1.45],hatch:[4.1,1.76,1.48],suv:[4.75,1.9,1.75],ute:[5.3,1.88,1.8],van:[5.2,1.95,2.2]}[kind];const[L,W,H]=dims;const v=newV(L,1.4),g=v.g,G=v.gl;
  const col=lin(CAR_COLS[ci%CAR_COLS.length]),blk=lin(0x16181a);const zr=.22,cl=.34;const h=L/2;
  // body: a lofted lower body, then the glasshouse
  const rg=[];const prof0=kind==='van'?[[-h,.0],[h-.9,.0],[h-.2,.25],[h,.55]]:[[-h,.12],[-h+.5,0],[h-.9,0],[h-.25,.18],[h,.4]];
  const belt=kind==='van'?H*.55:.95;for(const[z,dr]of prof0)rg.push({z,w:W*(1-.04*dr),bot:cl,top:belt-dr*.25,shape:'coach',round:.15});
  g.add(profLoftP(rg,28,()=>[col,.25,.35,0],true,true));
  const cab=kind==='van'?{z0:-h+.2,z1:h-.6,top:H}:kind==='ute'?{z0:-.3,z1:h-1.3,top:H}:kind==='suv'?{z0:-h+.3,z1:h-1.4,top:H}:{z0:-h+.9,z1:h-1.5,top:H};
  const cr=[];for(const[z,t]of[[cab.z0,.2],[cab.z0+.4,0],[cab.z1-.4,0],[cab.z1,.25]])cr.push({z,w:W*(.94-t*.1),bot:belt-.05,top:cab.top-t*.18,shape:'coach',round:.2});
  g.add(profLoftP(cr,24,(q)=>q[1]>cab.top-.12?[col,.25,.35,0]:[lin(0x152028),.05,.5,0],true,true));
  if(kind==='ute'){g.box(W-.1,.5,h-.2+-.3,{c:CAR_COLS[ci%CAR_COLS.length],r:.3,m:.3,at:[0,belt+.05,(-h-.3)/2]});g.box(W-.3,.05,h-.6,{c:0x1a1a1a,r:.8,at:[0,belt-.15,(-h-.3)/2]})}
  for(const s of[1,-1]){for(const x of[-W/2+.3,W/2-.3]){g.box(.36,.14,.06,{c:s>0?0xf4f4ee:0xb01818,e:s>0?.35:.5,r:.2,at:[x,belt-.15,s*(h+.01)]})}g.box(W*.9,.16,.08,{c:0x222222,r:.6,at:[0,cl+.18,s*(h+.02)]});g.box(.5,.12,.02,{c:0xf4f4ee,r:.5,at:[0,cl+.32,s*(h+.03)]})}
  for(const z of[h-.85,-h+.85])for(const sx of[-1,1]){g.cx(zr+.12,.24,{c:0x1a1b1c,r:.85,at:[sx*(W/2-.1),zr+.12,z]},16);g.cx(.2,.26,{c:0x9aa0a6,r:.3,m:.8,at:[sx*(W/2-.08),zr+.12,z]},12)}
  g.box(W-.2,.2,L-.6,{c:0x111213,r:.8,at:[0,cl-.05,0]});v.kind='car';return v}

/* ---------- San Francisco cable car, Powell-Hyde car 19 (a Muni "Powell" type: single-ended, turned on the
   turntables). 8.4 m long, 2.44 m wide, 3.2 m to the clerestory. At the front (the grip end) the open section: the dash
   with the headlamp, the car's number and the route plaques, three windows over it, outward-facing benches along both
   sides with their backs to the gripman's aisle, varnished roof posts and white grab poles, the running boards; the
   grip lever stands in the middle of the aisle (drawn by the Godot game so it moves: train.gd, cabs.gd `cc_lever`).
   Behind it the closed cabin: maroon panels lined in gold, cream sashes with arched-top windows, and the open rear
   platform with its own dash. A clerestory roof with little vent windows, the maroon letterboard "POWELL & HYDE Sts."
   along both sides, the light blue sill lettered "SAN FRANCISCO MUNICIPAL RAILWAY", the brass bell hung under the
   roof over the gripman. Two four-wheel trucks on the 3 ft 6 in gauge with wooden track-brake shoes between the
   wheels; the grip hangs through the slot. Fine detail (Medium and High): bench slats, hinges and handles, lamp
   brackets, lining, bolts, the fenders' chains. ---------- */
const CC={MR:0x6e1f2a,CR:0xefe5c8,BL:0x9cc7dc,GD:0xd4a64a,VN:0x8e5a2c,RF:0xd6ccb0,BK:0x1c1c1c,WH:0xf2f0ea};
const CC_ATLAS=()=>atlas({
  lboard:[1024,64,(x,w,h)=>{x.fillStyle='#6e1f2a';x.fillRect(0,0,w,h);x.strokeStyle='#d4a64a';x.lineWidth=3;x.strokeRect(5,5,w-10,h-10);x.fillStyle='#e8c25a';x.strokeStyle='#3a1208';x.lineWidth=2;
    x.font='italic 700 44px Georgia, "Times New Roman", serif';x.textAlign='center';x.textBaseline='middle';x.strokeText('POWELL  &  HYDE  Sts.',w/2,h/2+2);x.fillText('POWELL  &  HYDE  Sts.',w/2,h/2+2)}],
  sill:[1024,48,(x,w,h)=>{x.fillStyle='#9cc7dc';x.fillRect(0,0,w,h);x.fillStyle='#d4a64a';x.fillRect(0,2,w,3);x.fillRect(0,h-5,w,3);x.fillStyle='#4a1a20';x.font='italic 700 30px Georgia, "Times New Roman", serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SAN  FRANCISCO  MUNICIPAL  RAILWAY',w/2,h/2+2)}],
  num:[128,96,(x,w,h)=>{x.fillStyle='#6e1f2a';x.fillRect(0,0,w,h);x.fillStyle='#e8c25a';x.strokeStyle='#2a0a06';x.lineWidth=3;x.font='700 70px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.strokeText('19',w/2,h/2+4);x.fillText('19',w/2,h/2+4)}],
  dnum:[128,96,(x,w,h)=>{x.fillStyle='#efe5c8';x.fillRect(0,0,w,h);x.fillStyle='#7a1f2a';x.strokeStyle='#d4a64a';x.lineWidth=2;x.font='700 74px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('19',w/2,h/2+4);x.strokeText('19',w/2,h/2+4)}],
  plqA:[160,192,(x,w,h)=>{x.fillStyle='#efe5c8';x.fillRect(0,0,w,h);x.fillStyle='#b0182a';x.fillRect(10,10,w-20,h-20);x.strokeStyle='#f4ecd2';x.lineWidth=4;x.strokeRect(16,16,w-32,h-32);x.fillStyle='#f4ecd2';x.textAlign='center';x.textBaseline='middle';
    x.font='700 24px Georgia, serif';x.fillText('POWELL',w/2,40);x.font='700 14px Georgia, serif';x.fillText('AND',w/2,60);x.font='700 24px Georgia, serif';x.fillText('MARKET',w/2,80);
    x.fillStyle='#f6c64a';x.font='700 20px Georgia, serif';x.fillText('HYDE & BEACH',w/2,118);x.font='700 15px Georgia, serif';x.fillText('FISHERMANS',w/2,142);x.fillText('WHARF',w/2,160)}],
  plqB:[160,192,(x,w,h)=>{x.fillStyle='#efe5c8';x.fillRect(0,0,w,h);x.fillStyle='#7a1f2a';x.beginPath();x.ellipse(w/2,h/2,w/2-12,h/2-14,0,0,7);x.fill();x.strokeStyle='#d4a64a';x.lineWidth=5;x.stroke();x.lineWidth=2;x.beginPath();x.ellipse(w/2,h/2,w/2-22,h/2-24,0,0,7);x.stroke();
    x.fillStyle='#f4e2a8';x.textAlign='center';x.textBaseline='middle';x.font='700 15px Georgia, serif';x.fillText('HYDE ST PIER',w/2,62);x.font='700 19px Georgia, serif';x.fillText('AQUATIC',w/2,92);x.fillText('PARK',w/2,114);x.font='700 12px Georgia, serif';x.fillText('MARITIME MUSEUM',w/2,140)}],
  cabw:[512,128,(x,w,h)=>{x.fillStyle='#efe5c8';x.fillRect(0,0,w,h);const n=4,cw=w/n;for(let k=0;k<n;k++){const x0=k*cw+12,x1=(k+1)*cw-12,r=(x1-x0)/2;x.fillStyle='#8e5a2c';x.beginPath();x.moveTo(x0-5,h-8);x.lineTo(x0-5,30);x.arc((x0+x1)/2,30,r+5,PI,0);x.lineTo(x1+5,h-8);x.closePath();x.fill();
    const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#3a4a52');gr.addColorStop(1,'#11181c');x.fillStyle=gr;x.beginPath();x.moveTo(x0,h-12);x.lineTo(x0,30);x.arc((x0+x1)/2,30,r,PI,0);x.lineTo(x1,h-12);x.closePath();x.fill();
    x.fillStyle='rgba(255,255,255,.16)';x.fillRect(x0+8,30,8,h-46);x.fillStyle='#8e5a2c';x.fillRect(x0,h*.62,x1-x0,5)}}],
  clere:[512,32,(x,w,h)=>{x.fillStyle='#efe5c8';x.fillRect(0,0,w,h);for(let k=0;k<16;k++){const x0=6+k*w/16;x.fillStyle='#8e5a2c';x.fillRect(x0,4,w/16-12,h-8);x.fillStyle='#1c2a30';x.fillRect(x0+3,7,w/16-18,h-14)}}],
  panel:[256,96,(x,w,h)=>{x.fillStyle='#6e1f2a';x.fillRect(0,0,w,h);x.strokeStyle='#d4a64a';x.lineWidth=3;x.strokeRect(10,10,w-20,h-20);x.lineWidth=1.5;x.strokeRect(17,17,w-34,h-34);for(const[cx,cy]of[[10,10],[w-10,10],[10,h-10],[w-10,h-10]]){x.beginPath();x.arc(cx,cy,5,0,7);x.stroke()}}]});
function ccTruck(v,z){const g=v.g,F=v.fg,K={c:0x1e1f20,r:.6,m:.35},WD={c:0x6a4526,r:.85,mode:2},r=.27,wb=1.37,G2=.5335;
  for(const sx of[-1,1]){g.box(.12,.26,wb+.5,{...K,at:[sx*.78,.42,z]});for(const dz of[-wb/2,wb/2]){g.box(.18,.2,.24,{...K,at:[sx*.8,r,z+dz]});g.cx(.07,.06,{c:0x8a8c8e,r:.4,m:.7,at:[sx*.9,r,z+dz]},10)}
    g.box(.1,.12,.62,{...WD,at:[sx*G2,.1,z]});g.box(.06,.2,.5,{...K,at:[sx*G2,.24,z]});                   // the wooden track-brake shoe between the wheels, on its hanger
    for(const dz of[-.35,.35])g.cyl(.05,.05,.2,8,{c:0x3a3c3e,r:.5,m:.4,at:[sx*.78,.62,z+dz]})}               // springs
  g.box(1.7,.12,.3,{...K,at:[0,.6,z]});for(const dz of[-wb/2,wb/2]){g.cx(.05,1.07,{c:0x3a3c3e,r:.5,m:.5,at:[0,r,z+dz]},8);for(const sx of[-1,1])v.parts.push({m:wheelMesh(r,0,false),kind:'wheel',x:sx*G2,y:r,z:z+dz,r})}
  for(const sx of[-1,1])for(const dz of[-wb/2,wb/2])for(const s of[-1,1])F.box(.08,.18,.06,{c:0x2a2b2c,r:.7,at:[sx*G2,r+.06,z+dz+s*.3]})}
function buildCableCar(){const len=8.38,h=len/2,v=newV(len,2.45),g=v.g,G=v.gl,D=v.dc,F=v.fg;const A=CC_ATLAS();v.atlas=A.tex;
  const{MR,CR,BL,GD,VN,RF,BK,WH}=CC;const Mr={c:MR,r:.38,m:.1},Cr={c:CR,r:.45},Bl={c:BL,r:.45},Gd={c:GD,r:.3,m:.65},Vn={c:VN,r:.45,mode:2},Wh={c:WH,r:.3,m:.2},Bk={c:BK,r:.6,m:.3},Gl={c:0x16222a,r:.05,m:.3};
  const FL=.82,EV=2.86,HW=1.22,z0=.35,zc0=-3.55,zf=h;   // floor, eaves, half width; the cabin from zc0 to z0, the open section ahead of it
  /* underframe, the light blue sill and its lettering, the floor */
  g.box(2.2,.22,len-.3,{...Bk,at:[0,.62,0]});g.box(HW*2,.22,len,{...Bl,at:[0,FL-.11,0]});g.box(HW*2+.02,.03,len,{...Gd,at:[0,FL-.005,0]});g.box(HW*2+.02,.025,len,{...Gd,at:[0,FL-.215,0]});
  sideDecals(D,HW+.003,FL-.11,-1.6,3.9,.2,A.R.sill);g.box(HW*2-.04,.05,len-.02,{c:0x7a5434,r:.8,mode:2,at:[0,FL+.02,0]});
  /* the running boards along the open section, white-edged; a lower step at the cabin's ends */
  for(const sx of[-1,1]){g.box(.3,.05,z0-zc0+3.55,{c:0x5e4a36,r:.85,mode:2,at:[sx*(HW+.14),.47,(z0+3.9)/2]});g.box(.03,.06,3.55,{...Wh,at:[sx*(HW+.29),.47,(z0+3.9)/2]});for(const z of[z0+.3,2.0,3.6])g.box(.04,.36,.06,{...Bk,at:[sx*(HW+.12),.66,z]})}
  /* the open section: benches facing outward with their maroon fronts, backs to the gripman's aisle; roof posts and grab poles */
  const ozc=(z0+3.75)/2,ol=3.75-z0;
  for(const sx of[-1,1]){g.box(.04,.38,ol,{...Mr,at:[sx*(HW-.02),FL+.19,ozc]});decal(D,[sx*(HW+.002),FL+.19,ozc],[0,0,-sx],[0,1,0],ol-.1,.36,A.R.panel);decal(D,[sx*(HW+.006),FL+.19,3.2],[0,0,-sx],[0,1,0],.4,.3,A.R.num);
    g.box(.46,.07,ol,{...Vn,at:[sx*(HW-.23),FL+.42,ozc]});g.box(.07,.5,ol,{...Vn,at:[sx*(HW-.48),FL+.72,ozc]});g.box(.1,.05,ol,{...Vn,at:[sx*(HW-.48),FL+.98,ozc]});g.box(.04,.4,ol,{...Mr,at:[sx*(HW-.5),FL+.2,ozc]});
    for(const z of[z0+.06,1.25,2.15,3.0,3.72])g.box(.07,EV-FL-.38,.07,{...Vn,at:[sx*(HW-.03),(FL+.38+EV)/2,z]});
    for(const z of[.8,1.7,2.6,3.4])g.tube([sx*(HW+.2),.5,z],[sx*(HW+.2),EV-.05,z],.022,.022,Wh,8);
    g.tube([sx*(HW+.04),EV-.12,z0],[sx*(HW+.04),EV-.12,3.75],.02,.02,Wh,6)}
  /* the front: the cream dash with the headlamp, the number and the route plaques; three windows over it; glazed corners */
  g.box(HW*2,1.73-FL,.06,{...Cr,at:[0,(FL+1.73)/2,zf-.03]});
  decal(D,[0,1.42,zf+.002],[1,0,0],[0,1,0],.46,.34,A.R.dnum);decal(D,[-.68,1.25,zf+.002],[1,0,0],[0,1,0],.5,.6,A.R.plqA);decal(D,[.68,1.25,zf+.002],[1,0,0],[0,1,0],.5,.6,A.R.plqB);
  g.cz(.13,.08,{...Bk,at:[0,1.08,zf+.03]},16);g.add(torP(.12,.02,16,6),{c:0xc9cdd2,r:.2,m:.9,rot:[PI/2,0,0],at:[0,1.08,zf+.07]});g.cz(.1,.03,{c:0xfffbe6,e:.7,r:.05,at:[0,1.08,zf+.08]},14);v.lamps.push([0,1.08,zf+.1,.1]);
  for(const dy of[-.36,.36])g.box(HW*2,.03,.02,{...Gd,at:[0,1.25+dy,zf+.005]});
  for(const k of[-1,0,1]){const x=k*.8;G.box(.7,.72,.02,{...Gl,at:[x,2.12,zf-.02]})}
  for(const x of[-1.2,-.4,.4,1.2])g.box(.08,.82,.07,{...Vn,at:[x,2.12,zf-.01]});g.box(HW*2,.07,.08,{...Vn,at:[0,1.73,zf-.01]});g.box(HW*2,.1,.08,{...Cr,at:[0,2.56,zf-.01]});
  for(const sx of[-1,1]){g.box(.06,EV-.25-FL,.42,{...Cr,at:[sx*(HW-.03),(FL+EV-.25)/2,zf-.24]});G.box(.02,.66,.34,{...Gl,at:[sx*(HW-.005),2.12,zf-.24]});g.box(.07,.07,.42,{...Vn,at:[sx*(HW-.02),1.76,zf-.24]})}
  /* the closed cabin: maroon panels lined in gold, the cream sash with its arched windows, the bulkheads with their doors */
  const czc=(z0+zc0)/2,cl=z0-zc0;
  for(const sx of[-1,1]){const X=sx*HW;g.box(.06,.75,cl,{...Mr,at:[X-sx*.03,FL+.375,czc]});decal(D,[X+sx*.002,FL+.38,czc],[0,0,-sx],[0,1,0],cl-.1,.66,A.R.panel);
    g.box(.06,EV-FL-.75,cl,{...Cr,at:[X-sx*.03,(FL+.75+EV)/2,czc]});decal(D,[X+sx*.002,FL+1.25,czc],[0,0,-sx],[0,1,0],cl-.12,.98,A.R.cabw);G.box(.02,.85,cl-.3,{...Gl,at:[X-sx*.05,FL+1.22,czc]});
    g.box(.07,.04,cl,{...Gd,at:[X,FL+.75,czc]});g.box(.07,.16,cl,{...Mr,at:[X-sx*.02,EV-.12,czc]})}
  for(const z of[z0,zc0]){g.box(HW*2,EV-FL,.06,{...Cr,at:[0,(FL+EV)/2,z]});g.box(.7,1.85,.07,{...Vn,at:[0,FL+.93,z]});G.box(.5,.7,.075,{...Gl,at:[0,FL+1.4,z]});for(const sx of[-1,1]){G.box(.55,.7,.075,{...Gl,at:[sx*.75,FL+1.4,z]});g.box(.6,.05,.075,{...Vn,at:[sx*.75,FL+1.02,z]})}
    g.box(HW*2,.5,.065,{...Mr,at:[0,FL+.5,z]})}
  /* the rear platform: the rear dash with its number and tail lamps, an open platform with grab poles */
  g.box(HW*2,.85,.06,{...Cr,at:[0,FL+.43,-h+.03]});decal(D,[.0,FL+.5,-h-.002],[-1,0,0],[0,1,0],.46,.34,A.R.dnum);decal(D,[.68,FL+.45,-h-.002],[-1,0,0],[0,1,0],.42,.5,A.R.plqA);decal(D,[-.68,FL+.45,-h-.002],[-1,0,0],[0,1,0],.42,.5,A.R.plqB);
  for(const sx of[-1,1]){g.cz(.06,.06,{...Bk,at:[sx*.95,FL+.95,-h-.02]},12);g.cz(.045,.03,{c:0xff2a1a,e:.9,r:.1,at:[sx*.95,FL+.95,-h-.05]},12);for(const z of[-h+.05,zc0-.05])g.tube([sx*(HW-.02),FL+.85,z],[sx*(HW-.02),EV-.05,z],.022,.022,Wh,8)}
  /* the clerestory roof: the cream eaves overhanging the ends, the raised deck with its vents, the letterboard */
  g.box(HW*2+.2,.07,len+.24,{c:RF,r:.7,at:[0,EV+.035,0]});g.box(HW*2+.22,.05,len+.26,{...Cr,at:[0,EV-.005,0]});
  for(const sx of[-1,1]){g.box(.9,.06,len+.1,{c:RF,r:.7,rot:[0,0,sx*.14],at:[sx*.85,EV+.1,0]});g.box(.04,.2,len-.4,{...Cr,at:[sx*.62,EV+.25,0]});decal(D,[sx*.645,EV+.25,0],[0,0,-sx],[0,1,0],len-.6,.17,A.R.clere);
    g.box(.06,.2,len-.2,{...Mr,at:[sx*(HW+.1),EV-.12,0]});decal(D,[sx*(HW+.132),EV-.12,1.9],[0,0,-sx],[0,1,0],3.7,.19,A.R.lboard)}
  g.box(1.3,.06,len-.3,{c:RF,r:.7,at:[0,EV+.36,0]});g.box(1.1,.04,len-.4,{c:0xcfc4a6,r:.75,at:[0,EV+.4,0]});
  for(const s of[-1,1])g.box(HW*2+.2,.12,.1,{...Cr,rot:[s*.5,0,0],at:[0,EV+.02,s*(h+.12)]});
  /* the brass bell hung under the roof over the gripman, its rope; the lamp brackets */
  g.lathe([[0,0],[.1,0],[.11,.02],[.085,.07],[.06,.14],[.025,.17],[0,.18]],{c:0xc8a24a,r:.25,m:.9,at:[0,EV-.24,3.9]},18);g.cyl(.02,.02,.08,6,{...Bk,at:[0,EV-.03,3.9]});
  ccTruck(v,2.45);ccTruck(v,-2.45);
  /* the grip shank down through the slot, under the open section; fenders at both ends */
  g.box(.12,.5,.3,{...Bk,at:[0,.32,2.95]});g.box(.05,.25,.6,{c:0x4a4c4e,r:.5,m:.6,at:[0,.06,2.95]});
  for(const s of[-1,1]){g.box(HW*2-.2,.1,.12,{...Bk,at:[0,.42,s*(h+.08)]});g.box(HW*2-.4,.04,.3,{c:0x5e4a36,r:.85,at:[0,.34,s*(h+.2)]})}
  /* fine detail: bench slats, the dash's handles, hinges and bolts, the gold lining on the dash, lamp brackets, chains */
  for(const sx of[-1,1]){for(let k=0;k<4;k++)F.box(.44,.01,ol,{c:0x6e4420,r:.6,mode:2,at:[sx*(HW-.23),FL+.456,ozc+(k-1.5)*.0]}),F.box(.012,.01,ol,{c:0x4a2c14,r:.7,at:[sx*(HW-.07-k*.1),FL+.458,ozc]});
    for(const z of[zf-.05,-h+.05])F.tube([sx*(HW+.02),FL+.4,z],[sx*(HW+.02),FL+1.4,z],.018,.018,{c:0xc9a24a,r:.25,m:.9},6);
    for(const y of[FL+.15,FL+.6])F.box(.02,.08,.03,{c:0x3a3a3a,r:.5,m:.6,at:[sx*(HW+.004),y,z0-.08]});
    for(const z of[-3.2,-2.2,-1.2,-.2])F.cyl(.012,.012,.02,6,{c:0xc9a24a,r:.3,m:.8,rot:[0,0,PI/2],at:[sx*(HW+.012),FL+.05,z]});
    F.tube([sx*.9,.42,h+.12],[sx*.6,.3,h+.3],.008,.008,{c:0x5a5a5a,r:.5,m:.7},4)}
  for(const s of[-1,1])F.box(.5,.05,.04,{c:0x8a8c8e,r:.3,m:.8,at:[0,FL+.9,s*(h+.01)]});
  v.cab=[-.25,2.42,1.95];v.kind='cablecar';return v}
