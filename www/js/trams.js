'use strict';
/* ---------- Melbourne trams ----------
   W class (W8): the MMTB's drop-centre bogie car of 1923-56, 14.2 m x 2.74 m, restored as the W8s for the City Circle
   in green and cream: two saloons over the bogies with drop windows, the low centre section with its doors, a
   three-pane windscreen at each end, the roller destination box, a pantograph.
   Z class (Z3): Comeng's 1979 bogie car, 16.64 m x 2.67 m x 3.41 m, flat-sided, raked windscreens, three doors a side,
   AEG chopper control; in Yarra Trams / PTV white with the green band.
   G class: Alstom's Flexity 2 for Melbourne (2024-), three low-floor sections about 25 m long, a bogie under each,
   the cab ends rounded behind a big curved windscreen; white with the black window band and PTV green. */
SHAPES.tram=(x,y)=>{if(y<0||y>1)return false;const hw=y<.84?1-.03*Math.max(0,y-.5):.97*Math.sqrt(Math.max(0,1-((y-.84)/.16)**2));return Math.abs(x)<=hw};
SHAPES.flex=(x,y)=>{if(y<0||y>1)return false;const hw=y<.88?1-.05*Math.max(0,y-.55):.95*Math.sqrt(Math.max(0,1-((y-.88)/.12)**2));return Math.abs(x)<=hw};

/* the end of a lofted body closed with horizontal strips (a fan from the middle would smear the livery's bands
   across the face) */
function capStrips(rg,N,colF,front){const p=[],c=[],m=[],i=[];const f=SHAPES[rg.shape||'carbody'];
  const pt=k=>{const th=k/N*6.28318;let r=rayR(f,th);if(rg.round)r=lerp(r,rayR(SHAPES.round,th),rg.round);return[Math.cos(th)*r*rg.w/2,rg.bot+(.45+Math.sin(th)*r)*(rg.top-rg.bot),rg.z]};
  const push=q=>{p.push(...q);const r=colF(q,rg);c.push(...r[0]);m.push(r[1],r[2],r[3])};
  const H=N/4;for(let j=-H;j<H;j++){const a=pt((j+N)%N),b=pt((N/2-j+N)%N),a2=pt((j+1+N)%N),b2=pt((N/2-j-1+N)%N);const s=p.length/3;push(a);push(b);push(a2);push(b2);
    if(front)i.push(s,s+2,s+1,s+1,s+2,s+3);else i.push(s,s+1,s+2,s+1,s+3,s+2)}
  return{p,n:computeNormals(p,i),c,m,i}}
/* a small tram bogie: side frames, two axles of small wheels, the motors */
function tramBogie(v,z,wb,r,fx=.92){const g=v.g;for(const sx of[-1,1]){g.box(.14,.36,wb+.7,{c:0x26282a,r:.7,m:.3,at:[sx*fx,r+.04,z]});for(const dz of[-wb/2,wb/2])g.cx(.12,.2,{c:0x3a3d40,m:.5,r:.5,at:[sx*(fx+.1),r,z+dz]},10)}
  g.box(1.7,.24,.42,{c:0x26282a,r:.7,at:[0,r+.2,z]});for(const dz of[-.45,.45])g.cz(.2,.5,{c:0x34373a,r:.6,m:.3,at:[0,r,z+dz]},10);wheels(v,[z-wb/2,z+wb/2],r,0,false);
  for(const sx of[-1,1]){for(const dz of[-wb/2,wb/2]){g.box(.2,.26,.3,{c:0x1e2022,r:.6,m:.4,at:[sx*(fx+.04),r+.02,z+dz]});for(let k=0;k<4;k++)g.add(torP(.07,.015,10,4),{c:0x5a5e62,r:.5,m:.6,at:[sx*(fx+.04),r+.2+k*.045,z+dz]});
      g.box(.1,.26,.12,{c:0x3a2e24,r:.8,at:[sx*(fx-.18),r-.02,z+dz-Math.sign(dz)*(r+.04)]})}
    g.cz(.07,.22,{c:0x2a2c2e,r:.6,m:.4,at:[sx*(fx-.05),r+.3,z]},10);g.box(.18,.22,.24,{c:0x34373a,r:.7,at:[sx*(fx-.1),r+.36,z+wb/2+.35]});g.tube([sx*(fx-.1),r+.25,z+wb/2+.35],[sx*(fx-.1),.06,z+wb/2+.25],.02,.02,{c:0x1a1a1a,r:.6},5)}}
/* a rear-view mirror on its arm at a front corner (x the side, +1 left) */
function tramMirror(g,x,y,z,sx){g.tube([x,y,z],[x+sx*.32,y+.08,z+.06],.02,.02,{c:0x1a1a1a,r:.5,m:.4},5);g.box(.06,.34,.2,{c:0x1a1a1a,r:.4,at:[x+sx*.36,y,z+.06]});g.box(.01,.3,.16,{c:0x9fb3c0,r:.05,m:.9,at:[x+sx*.36,y,z-.05+.06]})}
/* a wiper laid on the windscreen outside, at x, from y0 up, on the face at z (sg the end) */
function tramWiper(g,x,y0,z,len,a,sg){const c=[x,y0,z];const e=[x+Math.sin(a)*len,y0+Math.cos(a)*len,z];g.tube(c,e,.012,.012,{c:0x101010,r:.6},4);g.box(.03,len*.75,.02,{c:0x101010,r:.6,rot:[0,0,-a],at:[(c[0]+e[0])/2,(c[1]+e[1])/2,z+sg*.015]})}
/* a door's frame, its grab poles and step light, on side sx at z, w wide, from floor fl to top yt */
function tramDoor(g,sx,X,z,w,fl,yt,col=0x2a2c2e){for(const dz of[-w/2-.04,w/2+.04])g.box(.05,yt-fl,.06,{c:col,r:.5,m:.3,at:[X+sx*.02,(fl+yt)/2,z+dz]});g.box(.05,.06,w+.14,{c:col,r:.5,m:.3,at:[X+sx*.02,yt+.03,z]});
  for(const dz of[-w/2+.12,w/2-.12])g.cyl(.018,.018,yt-fl-.25,8,{c:0xd8c24a,r:.3,m:.8,at:[X-sx*.12,(fl+yt)/2,z+dz]});g.box(.04,.04,.3,{c:0xfff6d8,e:.6,at:[X+sx*.025,yt+.12,z]})}

/* a diamond pantograph (W, Z) or a single arm (G) on the roof at z, raised to the wire 5.5 m above the rail */
function diamondPanto(g,z,top){const S={c:0x2c2e30,r:.5,m:.6};for(const x of[-.55,.55])for(const dz of[-.5,.5])g.lathe([[.07,0],[.05,.04],[.09,.06],[.05,.1],[0,.11]],{c:0x8a3a2a,r:.5,at:[x,top,z+dz]},10);
  g.box(1.3,.06,1.2,{...S,at:[0,top+.14,z]});const H=5.52,mid=(top+.2+H)/2;
  for(const s of[-1,1])for(const x of[-.45,.45]){g.tube([x,top+.18,z+s*.55],[x*.6,mid,z+s*.32],.025,.025,S,5);g.tube([x*.6,mid,z+s*.32],[x*.2,H-.06,z+s*.05],.022,.022,S,5)}
  g.box(1.25,.05,.09,{c:0x9a9fa4,r:.3,m:.8,at:[0,H,z]});for(const sx of[-1,1])g.tube([sx*.62,H,z],[sx*.78,H-.12,z],.02,.02,S,4)}
function armPanto(g,z,top,sg=1){const S={c:0x3c3f42,r:.45,m:.65};for(const x of[-.45,.45])for(const dz of[-.4,.4])g.lathe([[.07,0],[.05,.04],[.09,.06],[.05,.1],[0,.11]],{c:0xb9b0a0,r:.4,at:[x,top,z+dz]},10);
  g.box(1.0,.07,.95,{...S,at:[0,top+.14,z]});const H=5.52,knee=[0,(top+H)/2+.2,z-sg*.95],head=[0,H-.05,z+sg*.05];
  g.tube([0,top+.2,z+sg*.4],knee,.05,.04,S,6);g.tube(knee,head,.035,.025,S,6);g.tube([0,top+.2,z+sg*.15],[0,knee[1]-.15,knee[2]+sg*.2],.015,.015,S,4);
  for(const dz of[-.1,.1])g.box(1.3,.05,.06,{c:0x2a2a2a,r:.6,at:[0,H,head[2]+dz]});for(const sx of[-1,1])g.tube([sx*.65,H,head[2]],[sx*.8,H-.12,head[2]],.02,.02,S,4)}
const TRAM_ATLAS=()=>atlas({
  wdest:[512,96,(x,w,h)=>{x.fillStyle='#0b0b0b';x.fillRect(0,0,w,h);x.fillStyle='#f4f1e6';x.font='700 54px Arial Narrow, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('35  CITY CIRCLE',w/2,h/2+3)}],
  led:[512,96,(x,w,h)=>{x.fillStyle='#090909';x.fillRect(0,0,w,h);x.fillStyle='#ffb21e';x.font='700 50px Arial, sans-serif';x.textBaseline='middle';x.textAlign='left';x.fillText('35',18,h/2+3);x.textAlign='center';x.fillText('City Circle',w*.6,h/2+3)}],
  wroof:[1024,96,(x,w,h)=>{x.fillStyle='#24452f';x.fillRect(0,0,w,h);x.strokeStyle='#d9b45a';x.lineWidth=4;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#f1e2b4';x.font='700 54px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('CITY CIRCLE  ·  FREE TOURIST TRAM',w/2,h/2+3)}],
  wnum:[160,64,(x,w,h)=>{x.fillStyle='#24452f';x.fillRect(0,0,w,h);x.fillStyle='#e2c16e';x.font='700 46px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('1010',w/2,h/2+2)}],
  mmtb:[512,64,(x,w,h)=>{x.fillStyle='#eee2c2';x.fillRect(0,0,w,h);x.strokeStyle='#c9a24a';x.lineWidth=3;x.strokeRect(4,4,w-8,h-8);x.fillStyle='#24452f';x.font='700 30px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('M & M T B',w/2,h/2+2)}],
  znum:[128,64,(x,w,h)=>{x.fillStyle='#f2f2ef';x.fillRect(0,0,w,h);x.fillStyle='#222';x.font='700 44px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('162',w/2,h/2+2)}],
  gnum:[128,64,(x,w,h)=>{x.fillStyle='#f4f4f2';x.fillRect(0,0,w,h);x.fillStyle='#1c1c1c';x.font='700 44px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('7001',w/2,h/2+2)}],
  yt:[512,96,(x,w,h)=>{x.fillStyle='#f2f2ef';x.fillRect(0,0,w,h);x.fillStyle='#78be20';x.beginPath();x.arc(46,48,30,0,7);x.fill();x.fillStyle='#fff';x.font='700 36px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('T',46,50);
    x.fillStyle='#2b2b2b';x.font='700 44px Arial, sans-serif';x.textAlign='left';x.fillText('yarra trams',92,50)}],
  door:[64,192,(x,w,h)=>{x.fillStyle='#2a2c2e';x.fillRect(0,0,w,h);x.fillStyle='#0d1419';x.fillRect(6,8,w-12,h*.72);x.fillStyle='#78be20';x.fillRect(0,h*.86,w,h*.05);x.fillStyle='#d8d8d8';x.fillRect(w/2-2,10,4,h-20)}]});

/* ---------- W class (W8) ---------- */
function buildWClass(){const len=14.2,h=len/2,v=newV(len,4.55),g=v.g,G=v.gl,D=v.dc,I=v.it;const A=TRAM_ATLAS();v.atlas=A.tex;
  const GN=lin(0x2f5a3c),CR=lin(0xe8dab4),RF=lin(0x6f7377),RD=lin(0x6a2420),GLc=lin(0x141b20);const Wd=2.74,TOP=3.28;
  const rings=[];for(const zz of[-1,1]){for(let k=0;k<=8;k++){const t=k/8;const z=zz*(h-1.25+1.25*t);rings.push({z,w:Wd*(1-.28*t*t),bot:.95+.08*t,top:TOP-.16*t*t,shape:'tram',round:.2*t,t,end:zz})}}
  rings.sort((a,b)=>a.z-b.z);const mid=[];for(const z of[-3.25,-3.05,0,3.05,3.25])mid.push({z,w:Wd,bot:Math.abs(z)>3.1?.95:.42,top:TOP,shape:'tram',t:-1});
  const all=[...rings.filter(r=>r.z<0),...mid,...rings.filter(r=>r.z>0)];all.sort((a,b)=>a.z-b.z);
  const wF=(q,rg)=>{const y=q[1];if(rg.t>.5&&rg.t<.97&&y>1.74&&y<2.6&&Math.abs(q[0])<rg.w*.5-.02)return[GLc,.3,.1,0];if(y>2.96)return[RF,.55,.25,0];if(y>2.68)return[GN,.35,.12,0];if(y>1.66)return[CR,.4,.1,0];if(y>1.56)return[lin(0xc9a24a),.3,.7,0];return[GN,.32,.15,0]};g.add(profLoftP(all,56,wF,false,false));g.add(capStrips(all[0],56,wF,false));g.add(capStrips(all[all.length-1],56,wF,true));
  /* the sides: saloon drop windows, the centre doors and windows, gold lining and the fleet number */
  for(const sx of[-1,1]){const X=sx*(Wd/2+.005);
    for(const sg of[-1,1])for(let k=0;k<4;k++){const z=sg*(3.5+k*.88);G.box(.02,.78,.74,{c:0x101820,r:.05,m:.4,at:[X,2.18,z]});g.box(.03,.06,.84,{c:0xc9a24a,r:.3,m:.7,at:[X,2.6,z]});g.box(.03,.05,.84,{c:0x5a3a22,r:.5,at:[X,1.78,z]})}
    for(const z of[-1.95,1.95]){g.box(.04,2.1,1.24,{c:0x6e4524,r:.55,mode:2,at:[sx*(Wd/2-.02),1.47,z]});G.box(.02,.9,.5,{c:0x101820,r:.05,m:.4,at:[X+sx*.02,2.05,z-.3]});G.box(.02,.9,.5,{c:0x101820,r:.05,m:.4,at:[X+sx*.02,2.05,z+.3]});
      for(const y of[.62,.9])g.box(.5,.08,1.0,{c:0x2a2c2e,r:.6,at:[sx*(Wd/2-.25),y-.38,z]})}
    for(const z of[-.6,.6])G.box(.02,.82,.86,{c:0x101820,r:.05,m:.4,at:[X,2.15,z]});
    g.box(.03,.05,len-2.6,{c:0xc9a24a,r:.3,m:.7,at:[X,1.4,0]});g.box(.03,.05,len-2.6,{c:0xc9a24a,r:.3,m:.7,at:[X,.75,0]});
    decal(D,[X+sx*.01,1.12,-4.6*sx],[0,0,-sx],[0,1,0],.8,.32,A.R.wnum);decal(D,[X+sx*.01,2.8,0],[0,0,-sx],[0,1,0],2.4,.3,A.R.mmtb)}
  /* each end: the dash with its headlamp and number, the destination box, the lifeguard tray, the bumper */
  for(const sg of[1,-1]){const fz=sg*(h-.02);g.box(1.0,.36,.14,{c:0x111111,r:.4,at:[0,TOP-.25,sg*(h-.35)]});decal(D,[0,TOP-.25,sg*(h-.27)],[sg,0,0],[0,1,0],.95,.3,A.R.wdest);
    g.cz(.13,.08,{c:0x222222,r:.4,at:[0,1.25,fz+sg*.02]},14);g.cz(.1,.04,{c:0xfffbe6,e:sg>0?.7:.15,r:.1,at:[0,1.25,fz+sg*.06]},12);if(sg>0)v.lamps.push([0,1.25,fz+.1,.1]);
    for(const x of[-.75,.75])g.cz(.05,.04,{c:0xff2a1a,e:sg>0?.15:1.2,at:[x,1.05,fz-sg*.05]},10);decal(D,[0,1.0,fz+sg*.01],[sg,0,0],[0,1,0],.55,.22,A.R.wnum);
    g.box(1.9,.12,.12,{c:0x2a2c2e,r:.5,m:.4,at:[0,.62,fz+sg*.12]});g.box(1.7,.06,.7,{c:0x2a2c2e,r:.6,at:[0,.28,sg*(h-.35)]});for(const x of[-.7,0,.7])g.box(.04,.3,.6,{c:0x2a2c2e,r:.6,at:[x,.42,sg*(h-.35)]});
    G.box(1.5,.84,.03,{c:0x0f1418,r:.05,m:.4,at:[0,2.17,fz+sg*.005]});for(const k of[-1,1])g.box(.06,.86,.05,{c:0xe8dab4,r:.4,at:[k*.38,2.17,fz+sg*.01]})}
  /* the roof: the CITY CIRCLE boards, the resistor grid boxes, the pantograph and the lamp */
  for(const sx of[-1,1])decal(D,[sx*1.05,TOP+.18,0],[0,0,-sx],[0,1,0],5.6,.42,A.R.wroof);for(const sx of[-1,1])g.box(.06,.5,5.8,{c:0x24452f,r:.5,at:[sx*1.02,TOP+.18,0]});
  for(const z of[-3.6,3.6])g.box(1.3,.25,1.8,{c:0x2a2c2e,r:.6,mode:6,at:[0,TOP-.02,z]});diamondPanto(g,0,TOP);
  g.box(2.1,.22,len-3.4,{c:0x2a2c2e,r:.7,at:[0,.58,0]});tramBogie(v,4.55,1.65,.42);tramBogie(v,-4.55,1.65,.42);
  /* inside, seen through the windows: varnished timber, rattan seats, the lamps */
  I.box(Wd-.2,.04,len-.8,{c:0x6b4a2e,r:.7,mode:2,at:[0,1.0,0]});for(const sx of[-1,1])I.box(.04,1.1,len-1.4,{c:0x8a5a32,r:.6,mode:2,at:[sx*(Wd/2-.1),1.55,0]});I.box(Wd-.2,.04,len-.8,{c:0xd8cdb0,r:.7,at:[0,3.0,0]});
  for(const sg of[-1,1])for(let k=0;k<4;k++){const z=sg*(3.5+k*.88);for(const sx of[-1,1]){I.box(.9,.08,.45,{c:0xb08a52,r:.8,at:[sx*.72,1.55,z]});I.box(.9,.55,.06,{c:0xb08a52,r:.8,at:[sx*.72,1.85,z-sg*.2]})}}
  for(let z=-5;z<=5;z+=2)I.sph(.08,{c:0xfff0c8,e:.5,at:[0,2.95,z]},8,6);
  /* the W's finer parts: varnished sash frames round every side window, roof vent louvres over them, the grab rails
     by the doors, the roof boards, conduit and the trolley-pole hook kept from the old days, the wiper outside */
  for(const sx of[-1,1]){const X=sx*(Wd/2+.012);for(const sg2 of[-1,1])for(let k=0;k<4;k++){const z=sg2*(3.5+k*.88);
      for(const dz of[-.4,.4])g.box(.02,.84,.05,{c:0x6e4524,r:.5,mode:2,at:[X,2.18,z+dz]});for(const dy of[-.41,.41])g.box(.02,.05,.84,{c:0x6e4524,r:.5,mode:2,at:[X,2.18+dy,z]});g.box(.02,.04,.76,{c:0x6e4524,r:.5,at:[X,2.1,z]});
      g.box(.05,.16,.72,{c:0x24452f,r:.5,at:[sx*(Wd/2-.01),2.86,z]});for(let q=0;q<5;q++)g.box(.02,.02,.66,{c:0x1a1a1a,r:.5,at:[X+sx*.02,2.81+q*.025,z]})}
    for(const z of[-1.95,1.95])tramDoor(g,sx,sx*(Wd/2),z,1.24,.45,2.55,0x5a3a22)}
  for(const sx of[-.45,.45])g.box(.3,.04,len-3.2,{c:0x5a5048,r:.8,mode:2,at:[sx,TOP+.02,0]});g.cyl(.03,.03,len-3.4,6,{c:0x1a1a1a,r:.6,rot:[PI/2,0,0],at:[.75,TOP+.04,0]});
  for(const sg2 of[1,-1]){g.box(.12,.12,.3,{c:0x2a2c2e,r:.5,at:[0,TOP+.06,sg2*(h-1.4)]});tramWiper(g,0,1.8,sg2*(h+.01),.7,sg2*.6,sg2);g.add(torP(.15,.02,14,4),{c:0xc9a24a,r:.3,m:.8,rot:[PI/2,0,0],at:[0,1.25,sg2*(h+.02)]});
    for(const x of[-1.0,1.0])g.tube([x,.75,sg2*(h-.02)],[x,2.5,sg2*(h-.25)],.018,.018,{c:0xc9a24a,r:.3,m:.8},5)}
  v.cab=[0,2.42,h-.95];v.kind='wclass';return v}

/* ---------- Z class (Z3) ---------- */
function buildZClass(){const len=16.64,h=len/2,v=newV(len,4.05),g=v.g,G=v.gl,D=v.dc,I=v.it;const A=TRAM_ATLAS();v.atlas=A.tex;
  const WH=lin(0xf2f2ef),GY=lin(0x2c2e30),GR=lin(0x78be20),BK=lin(0x17191b),GLc=lin(0x121a20);const Wd=2.67,TOP=3.41,BOT=.72;
  const rings=[];for(const zz of[-1,1])for(let k=0;k<=7;k++){const t=k/7;rings.push({z:zz*(h-1.0+1.0*Math.sin(t*PI/2)),w:Wd*(1-.07*t*t),bot:BOT+.02*t,top:TOP-.22*t*t,shape:'tram',t,end:zz})}
  rings.push({z:0,w:Wd,bot:BOT,top:TOP,shape:'tram',t:-1});rings.sort((a,b)=>a.z-b.z);
  const zF=(q,rg)=>{const y=q[1];if(rg.t>.35&&rg.t<.97&&y>1.62&&y<2.95&&Math.abs(q[0])<rg.w*.46)return[GLc,.3,.1,0];if(y<.98)return[GY,.5,.2,0];if(y>1.06&&y<1.24)return[GR,.35,.1,0];if(y>1.56&&y<2.62)return[BK,.3,.2,0];return[WH,.33,.12,0]};g.add(profLoftP(rings,56,zF,false,false));g.add(capStrips(rings[0],56,zF,false));g.add(capStrips(rings[rings.length-1],56,zF,true));
  for(const sx of[-1,1]){const X=sx*(Wd/2+.004);
    for(let k=0;k<10;k++){const z=-6.9+k*1.53;if([0,4,8].includes(k))continue;G.box(.02,.92,1.3,{c:0x0f1418,r:.05,m:.4,at:[X,2.1,z]})}
    for(const[z,w]of[[6.55,.9],[.0,1.32],[-6.25,1.32]]){decal(D,[X+sx*.006,1.66,z],[0,0,-sx],[0,1,0],w,1.95,A.R.door);for(let k=0;k<3;k++)g.box(.36,.05,w,{c:0x2a2c2e,r:.6,at:[sx*(Wd/2-.18),.32+k*.25,z]})}
    decal(D,[X+sx*.006,2.82,-2.6*sx],[0,0,-sx],[0,1,0],2.2,.42,A.R.yt);decal(D,[X+sx*.006,1.4,4.0*sx],[0,0,-sx],[0,1,0],.6,.3,A.R.znum)}
  for(const sg of[1,-1]){const fz=sg*(h-.03);g.box(1.5,.36,.12,{c:0x0a0a0a,r:.4,at:[0,TOP-.42,sg*(h-.1)]});decal(D,[0,TOP-.42,sg*(h-.03)],[sg,0,0],[0,1,0],1.4,.3,A.R.led);
    for(const x of[-.85,.85]){g.box(.36,.2,.08,{c:0x16181a,r:.4,at:[x,1.32,fz-sg*.03]});g.cz(.07,.04,{c:0xfffbe6,e:sg>0?.65:.12,r:.1,at:[x-.08,1.32,fz]},12);g.cz(.05,.04,{c:0xff2a1a,e:sg>0?.15:1.3,at:[x+.1,1.32,fz]},10);if(sg>0)v.lamps.push([x-.08,1.32,fz+.04,.09])}
    decal(D,[0,1.1,fz+sg*.01],[sg,0,0],[0,1,0],.6,.3,A.R.znum);g.box(2.0,1.18,.03,{c:0x0c1216,r:.15,m:.25,at:[0,2.28,sg*(h+.012)]});for(const x of[-1.01,1.01])g.box(.06,1.24,.04,{c:0x0c0c0c,r:.6,at:[x,2.28,sg*(h+.02)]});g.box(2.08,.06,.04,{c:0x0c0c0c,r:.6,at:[0,1.66,sg*(h+.02)]});g.box(2.3,.2,.14,{c:0x2a2c2e,r:.5,at:[0,.62,fz+sg*.06]});g.box(.04,.62,.04,{c:0x2a2c2e,r:.5,at:[.5,2.2,fz-sg*.06]})}
  for(const z of[-3.8,3.8])g.box(1.5,.32,2.2,{c:0xd8d8d6,r:.5,m:.2,mode:6,at:[0,TOP-.02,z]});diamondPanto(g,0,TOP);
  g.box(2.1,.3,len-4,{c:0x26282b,r:.7,at:[0,.6,0]});tramBogie(v,4.05,1.8,.33);tramBogie(v,-4.05,1.8,.33);
  I.box(Wd-.2,.04,len-.8,{c:0x4a4e52,r:.8,at:[0,.95,0]});I.box(Wd-.2,.04,len-.8,{c:0xe8e6e0,r:.7,at:[0,3.15,0]});for(let z=-6;z<=6;z+=1.1)for(const sx of[-1,1]){if(Math.abs(z)<.9||Math.abs(z-6.55)<.7||Math.abs(z+6.25)<.9)continue;I.box(.85,.1,.44,{c:0x2a5a8a,r:.7,at:[sx*.75,1.5,z]});I.box(.85,.55,.07,{c:0x2a5a8a,r:.7,at:[sx*.75,1.8,z-.2]})}
  for(let z=-6;z<=6;z+=1.5)I.box(1.6,.04,.12,{c:0xfffaf0,e:.5,at:[0,3.12,z]});
  /* the Z3's finer parts: black rubber window surrounds, door frames and grab poles, mirrors and wipers, the roof
     air-conditioning pods with their grilles, the side route number box, the anti-climber */
  for(const sx of[-1,1]){const X=sx*(Wd/2+.008);for(let k=0;k<10;k++){const z=-6.9+k*1.53;if([0,4,8].includes(k))continue;for(const dy of[-.48,.48])g.box(.02,.05,1.36,{c:0x0c0c0c,r:.6,at:[X,2.1+dy,z]});for(const dz of[-.67,.67])g.box(.02,1.0,.05,{c:0x0c0c0c,r:.6,at:[X,2.1,z+dz]})}
    for(const[z,w]of[[6.55,.9],[0,1.32],[-6.25,1.32]])tramDoor(g,sx,sx*(Wd/2),z,w,.7,2.62);g.box(.04,.28,.55,{c:0x0a0a0a,r:.4,at:[X,2.95,sx*3.5]});g.box(.01,.2,.46,{c:0xffb21e,e:.6,at:[X+sx*.02,2.95,sx*3.5]})}
  for(const sg2 of[1,-1]){for(const sx of[-1,1])tramMirror(g,sx*1.3,2.45,sg2*(h-.25),sx);for(const x of[-.55,.55])tramWiper(g,x,1.68,sg2*(h+.005),.95,sg2*x*.6,sg2);g.box(2.0,.1,.12,{c:0x3a3c3e,r:.5,m:.4,at:[0,.78,sg2*(h+.1)]});
    for(const x of[-.95,.95])g.cz(.04,.03,{c:0xffd27a,e:.5,at:[x,3.15,sg2*(h-.18)]},8)}
  for(const z of[-3.8,3.8]){for(let k=0;k<8;k++)g.box(1.3,.02,.06,{c:0x5a5e62,r:.5,at:[0,TOP+.15,z-.9+k*.25]})}g.cyl(.03,.03,len-4,6,{c:0x1a1a1a,r:.6,rot:[PI/2,0,0],at:[.6,TOP+.03,0]});
  v.cab=[0,2.42,h-.95];v.kind='zclass';return v}

/* ---------- G class (Alstom Flexity 2) ---------- three modules: the front cab section, the middle, the rear cab */
function gModule(kind){const cab=kind!=='mid';const len=cab?9.05:6.3,h=len/2,v=newV(len,cab?2.0:.6),g=v.g,G=v.gl,D=v.dc,I=v.it;const A=TRAM_ATLAS();v.atlas=A.tex;
  const WH=lin(0xf4f4f2),BK=lin(0x16181a),GR=lin(0x78be20),GY=lin(0x3a3d40),GLc=lin(0x0f171d);const Wd=2.65,TOP=3.45,BOT=.3;
  const rings=[];if(cab){rings.push({z:-h+.02,w:Wd,bot:BOT,top:TOP,shape:'flex',t:-1});rings.push({z:h-1.9,w:Wd,bot:BOT,top:TOP,shape:'flex',t:-1});
    for(let k=1;k<=12;k++){const t=k/12;rings.push({z:h-1.9+1.9*Math.sin(t*PI/2),w:Wd*(1-.2*Math.pow(t,2.2)),bot:BOT+.12*t*t,top:TOP-.62*Math.pow(t,1.7),shape:'flex',t})}}
  else for(const z of[-h+.02,0,h-.02])rings.push({z,w:Wd,bot:BOT,top:TOP,shape:'flex',t:-1});
  const gF=(q,rg)=>{const y=q[1];if(rg.t>.3&&rg.t<.97&&y>1.15&&y<3.05&&Math.abs(q[0])<rg.w*.47)return[GLc,.3,.1,0];if(rg.t>.3&&y>.86&&y<1.08&&Math.abs(q[0])<rg.w*.42)return[BK,.3,.2,0];if(rg.t>.3&&y>.62&&y<.86)return[GR,.35,.1,0];if(rg.t>.3)return[WH,.3,.12,0];
    if(y<.55)return[GY,.5,.2,0];if(y>.62&&y<.9)return[GR,.35,.1,0];if(y>1.2&&y<2.9)return[BK,.28,.2,0];return[WH,.3,.12,0]};g.add(profLoftP(rings,64,gF,false,false));g.add(capStrips(rings[0],64,gF,false));g.add(capStrips(rings[rings.length-1],64,gF,true));
  /* side windows in the black band, the double plug doors, the number and logo */
  const doors=kind==='mid'?[-1.6,1.6]:[kind==='front'?-1.6:-1.6];
  for(const sx of[-1,1]){const X=sx*(Wd/2+.004);const z0=-h+.4,z1=cab?h-2.1:h-.4;
    for(let z=z0;z<z1-.2;z+=1.45){if(doors.some(d=>Math.abs(z+.7-d)<1.2))continue;G.box(.02,1.45,1.3,{c:0x0d151b,r:.04,m:.45,at:[X,2.1,z+.7]})}
    for(const d of doors){decal(D,[X+sx*.006,1.55,d],[0,0,-sx],[0,1,0],1.36,2.3,A.R.door);g.box(.04,.08,1.45,{c:0x78be20,r:.4,at:[X+sx*.01,2.76,d]})}
    if(cab)decal(D,[X+sx*.006,1.0,-h+1.0],[0,0,-sx],[0,1,0],.6,.3,A.R.gnum);if(kind==='mid')decal(D,[X+sx*.006,3.05,0],[0,0,-sx],[0,1,0],1.7,.32,A.R.yt)}
  /* the articulation: bellows at the inner ends */
  for(const s of cab?[-1]:[-1,1]){for(let k=0;k<5;k++)g.box(2.36,3.0,.05,{c:k%2?0x2a2c2e:0x1a1c1e,r:.8,at:[0,1.85,s*(h+.04+k*.05)]})}
  if(cab){const fz=h-.02;g.box(1.7,1.35,.03,{c:0x0c1216,r:.15,m:.25,at:[0,2.05,h+.012]});g.box(1.5,.34,.1,{c:0x080808,r:.4,at:[0,3.08,h-.42]});decal(D,[0,3.08,h-.36],[1,0,0],[0,1,0],1.42,.28,A.R.led);
    for(const x of[-.86,.86]){g.box(.5,.16,.08,{c:0x16181a,r:.4,at:[x,.98,fz-.12]});g.cz(.06,.04,{c:0xfffbe6,e:.65,r:.1,at:[x-.12,.98,fz-.08]},12);g.cz(.06,.04,{c:0xfffbe6,e:.65,r:.1,at:[x+.02,.98,fz-.08]},12);
      g.cz(.04,.03,{c:0xff2a1a,e:.15,at:[x+.16,.98,fz-.08]},10);v.lamps.push([x-.05,.98,fz-.02,.09])}
    g.box(2.1,.25,.12,{c:0x2a2c2e,r:.5,at:[0,.48,fz-.08]});for(const sx of[-1,1])g.box(.06,.06,.36,{c:0x1a1a1a,r:.5,at:[sx*1.36,2.85,fz-.5]});
    for(const sx of[-1,1])g.box(.24,.16,.05,{c:0x111111,r:.3,at:[sx*1.4,2.85,fz-.3]})}
  /* the roof equipment pods and, on the middle section, the single-arm pantograph */
  if(kind==='mid'){g.box(1.9,.36,4.2,{c:0x9ea2a6,r:.4,m:.3,at:[0,TOP+.12,0]});armPanto(g,0,TOP+.3)}else g.box(1.9,.4,cab?4.6:3,{c:0x9ea2a6,r:.4,m:.3,at:[0,TOP+.12,-h+3]});
  if(cab||kind==='mid')tramBogie(v,cab?-h+3.2:0,1.8,.31,.85);
  I.box(Wd-.2,.04,len-.4,{c:0x3e4246,r:.8,at:[0,.36,0]});I.box(Wd-.2,.04,len-.4,{c:0xe8e6e0,r:.7,at:[0,3.25,0]});for(let z=-h+.8;z<(cab?h-2.4:h-.6);z+=1.0)for(const sx of[-1,1]){if(doors.some(d=>Math.abs(z-d)<1.0))continue;I.box(.82,.1,.45,{c:0x1f6a5a,r:.7,at:[sx*.78,.86,z]});I.box(.82,.6,.07,{c:0x1f6a5a,r:.7,at:[sx*.78,1.2,z-.2]})}
  for(let z=-h+.6;z<h-.6;z+=1.2)I.box(.12,.04,.9,{c:0xfffaf0,e:.5,at:[0,3.22,z]});
  /* the G's finer parts: window frames, door frames with their grab poles, the bellows' outer frames, the roof pods'
     grilles and fairing, the camera arms and the wiper, the side destination display */
  for(const sx of[-1,1]){const X=sx*(Wd/2+.008);for(const d of doors)tramDoor(g,sx,sx*(Wd/2),d,1.36,.36,2.7,0x1a1c1e);g.box(.02,.04,len-(cab?2.2:.6),{c:0x2a2c2e,r:.4,at:[X,2.86,cab?-1.0:0]});g.box(.02,.04,len-(cab?2.2:.6),{c:0x2a2c2e,r:.4,at:[X,1.36,cab?-1.0:0]});
    if(kind==='mid'){g.box(.04,.26,1.1,{c:0x0a0a0a,r:.4,at:[X,3.05,1.9]});g.box(.01,.18,1.0,{c:0xffb21e,e:.6,at:[X+sx*.02,3.05,1.9]})}}
  for(const s2 of cab?[-1]:[-1,1]){g.box(2.5,.08,.08,{c:0x1a1c1e,r:.5,at:[0,3.38,s2*(h+.02)]});for(const sx of[-1,1])g.box(.08,3.0,.08,{c:0x1a1c1e,r:.5,at:[sx*1.25,1.88,s2*(h+.02)]})}
  {const zz=kind==='mid'?0:-h+3;for(let k=0;k<10;k++)for(const sx of[-1,1])g.box(.02,.24,.06,{c:0x5a5e62,r:.5,at:[sx*.96,TOP+.14,zz-1.3+k*.28]});g.box(1.95,.06,1.0,{c:0x9ea2a6,r:.4,m:.3,rot:[.25,0,0],at:[0,TOP+.22,zz+(kind==='mid'?2.4:2.6)]})}
  if(cab){for(const sx of[-1,1]){g.tube([sx*1.2,2.6,h-.9],[sx*1.48,2.7,h-.75],.03,.03,{c:0x1a1a1a,r:.5},5);g.box(.12,.12,.2,{c:0x1a1a1a,r:.4,at:[sx*1.5,2.7,h-.72]});g.cz(.03,.02,{c:0x101820,r:.1,m:.5,at:[sx*1.5,2.7,h-.61]},8)}
    tramWiper(g,.1,1.3,h-.09,1.2,-.5,1);g.box(1.2,.1,.2,{c:0x2a2c2e,r:.5,at:[0,.34,h-.15]})}
  if(cab)v.cab=[0,1.95,h-1.75];v.kind=kind==='mid'?'gmid':'gclass';return v}
function buildGClass(){return gModule('front')}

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
