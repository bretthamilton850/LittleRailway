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
let TRAM_ATL=null;
const TRAM_ATLAS=()=>(atlas({
  /* the W8's City Circle emblem: a cream ring lettered round a black disc with the route number, on the green dash */
  wemb:[256,256,(x,w,h)=>{x.fillStyle='#1d6b35';x.fillRect(0,0,w,h);x.fillStyle='#e9cf7a';x.beginPath();x.arc(128,128,122,0,7);x.fill();x.strokeStyle='#6a4a12';x.lineWidth=4;x.beginPath();x.arc(128,128,119,0,7);x.stroke();
    x.fillStyle='#141414';x.beginPath();x.arc(128,128,66,0,7);x.fill();x.strokeStyle='#e9cf7a';x.lineWidth=3;x.beginPath();x.arc(128,128,58,0,7);x.stroke();
    x.fillStyle='#f4ecd6';x.font='700 64px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('35',128,132);
    x.fillStyle='#2a1c08';x.font='700 25px Georgia, serif';const arc=(t,r,a0,a1,up)=>{const n=t.length;for(let k=0;k<n;k++){const a=a0+(a1-a0)*(k+.5)/n;x.save();x.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);x.rotate(a+(up?PI/2:-PI/2));x.fillText(t[k],0,0);x.restore()}};
    arc('CITY CIRCLE TRAM',94,-PI*1.08,PI*.08,true);x.font='700 17px Georgia, serif';arc('MELBOURNE',95,PI*.78,PI*.22,false)}],
  wnum:[192,72,(x,w,h)=>{x.fillStyle='#1d6b35';x.fillRect(0,0,w,h);x.fillStyle='#e8c860';x.strokeStyle='#5a3a0a';x.lineWidth=2;x.font='700 60px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('925',w/2,h/2+3);x.strokeText('925',w/2,h/2+3)}],
  wdest:[512,96,(x,w,h)=>{x.fillStyle='#1b2433';x.fillRect(0,0,w,h);x.fillStyle='#f4f1e6';x.font='700 56px Arial Narrow, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('CITY CIRCLE',w/2,h/2+3)}],
  w35:[96,96,(x,w,h)=>{x.fillStyle='#101010';x.fillRect(0,0,w,h);x.fillStyle='#f4f1e6';x.font='700 64px Arial Narrow, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('35',w/2,h/2+4)}],
  wroof:[1024,96,(x,w,h)=>{x.fillStyle='#1d6b35';x.fillRect(0,0,w,h);x.strokeStyle='#e8c860';x.lineWidth=4;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#f1e2b4';x.font='700 54px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('CITY CIRCLE  ·  FREE TOURIST TRAM',w/2,h/2+3)}],
  wline:[256,128,(x,w,h)=>{x.fillStyle='#1d6b35';x.fillRect(0,0,w,h);x.strokeStyle='#e8c860';x.lineWidth=5;x.strokeRect(14,14,w-28,h-28);x.lineWidth=2;x.strokeRect(24,24,w-48,h-48)}],
  /* PTV's geometric green: triangles of greens with white seams and node dots */
  tri:[512,512,(x,w,h)=>{const R=rng(9);x.fillStyle='#1b6a26';x.fillRect(0,0,w,h);const P=[];for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)P.push([i*w/6+(i%6?(R()-.5)*60:0),j*h/6+(j%6?(R()-.5)*60:0)]);
    const C=['#0f5a22','#24782a','#3a8f2a','#0a4419','#1b6a26','#4f9a2c','#2f8028'];const at=(i,j)=>P[i*7+j];
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){for(const tri of[[at(i,j),at(i+1,j),at(i+1,j+1)],[at(i,j),at(i+1,j+1),at(i,j+1)]]){x.fillStyle=C[R()*C.length|0];x.beginPath();x.moveTo(...tri[0]);x.lineTo(...tri[1]);x.lineTo(...tri[2]);x.closePath();x.fill();x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.5;x.stroke()}}
    x.fillStyle='#fff';for(const q of P){if(R()<.35){x.beginPath();x.arc(q[0],q[1],5,0,7);x.fill()}}}],
  zdoor:[128,256,(x,w,h)=>{x.fillStyle='#e9d21e';x.fillRect(0,0,w,h);x.fillStyle='#16191c';for(const a of[8,70])x.fillRect(a,10,50,h*.62);x.fillStyle='#16191c';for(const a of[14,76])x.fillRect(a,h*.8,38,h*.1);
    x.fillStyle='#b8e23a';x.fillRect(62,0,4,h);x.fillStyle='#2a2a2a';x.fillRect(63,0,2,h)}],
  gdoor:[128,256,(x,w,h)=>{x.fillStyle='#e2d21a';x.fillRect(0,0,w,h);x.fillStyle='#111417';x.fillRect(7,7,53,h-14);x.fillRect(68,7,53,h-14);x.fillStyle='#e2d21a';x.fillRect(62,0,4,h);
    x.fillStyle='#222';x.fillRect(16,h*.45,34,20);x.fillRect(78,h*.45,34,20)}],
  pt:[256,96,(x,w,h)=>{x.fillStyle='#ffffff';x.fillRect(0,0,w,h);x.fillStyle='#111';x.font='700 70px Arial, sans-serif';x.textBaseline='middle';x.fillText('PT',12,h/2+4);x.strokeStyle='#e0262b';x.lineWidth=12;x.beginPath();x.moveTo(132,22);x.lineTo(172,48);x.lineTo(132,74);x.stroke()}],
  led:[512,96,(x,w,h)=>{x.fillStyle='#090909';x.fillRect(0,0,w,h);x.fillStyle='#ffb21e';x.font='700 50px Arial, sans-serif';x.textBaseline='middle';x.textAlign='left';x.fillText('35',18,h/2+3);x.textAlign='center';x.fillText('City Circle',w*.6,h/2+3)}],
  led35:[128,96,(x,w,h)=>{x.fillStyle='#090909';x.fillRect(0,0,w,h);x.fillStyle='#ffb21e';x.font='700 60px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('35',w/2,h/2+3)}],
  znum:[160,64,(x,w,h)=>{x.fillStyle='#f2f2f0';x.fillRect(0,0,w,h);x.fillStyle='#1a1a1a';x.font='700 50px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('162',w/2,h/2+2)}],
  gnum:[192,64,(x,w,h)=>{x.fillStyle='#f4f4f2';x.fillRect(0,0,w,h);x.fillStyle='#1c1c1c';x.font='700 48px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('7001',w/2,h/2+2)}],
  yt:[384,96,(x,w,h)=>{x.fillStyle='#f2f2ef';x.fillRect(0,0,w,h);x.fillStyle='#4fae3a';x.fillRect(10,24,140,48);x.fillStyle='#fff';x.font='italic 700 34px Arial';x.textBaseline='middle';x.fillText('yarra',18,49);x.fillStyle='#2a2a2a';x.fillText('trams',160,49)}],
  stop:[96,96,(x,w,h)=>{x.fillStyle='#d8262b';x.beginPath();for(let k=0;k<8;k++){const a=k/8*2*PI+PI/8;x.lineTo(48+Math.cos(a)*44,48+Math.sin(a)*44)}x.fill();x.fillStyle='#fff';x.font='700 28px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('STOP',48,50)}]}));
/* a pane of glass with a frame round it, on side sx at (y,z), w x h, with rounded corners suggested by corner fillets */
function sideWin(g,G,sx,X,y,z,w,h,frame,glass=0x0f161b,fw=.05){G.box(.02,h,w,{c:glass,r:.06,m:.4,at:[X,y,z]});for(const dy of[-h/2,h/2])g.box(.03,fw,w+fw,{...frame,at:[X+sx*.008,y+dy,z]});for(const dz of[-w/2,w/2])g.box(.03,h+fw,fw,{...frame,at:[X+sx*.008,y,z+dz]})}

/* ---------- W class (W8), as on the City Circle: bright green with gold lining, cream-yellow window frames and
   pillars, a tan canvas roof; the green dash with its City Circle emblem, the headlamp and the marker lamps, the
   destination box over the windscreen and the route number box on its post ---------- */
function buildWClass(){const len=14.2,h=len/2,v=newV(len,4.55),g=v.g,G=v.gl,D=v.dc,I=v.it;const A=TRAM_ATLAS();v.atlas=A.tex;
  const GN=lin(0x1d6b35),CR=lin(0xe6c35e),RF=lin(0xc8915a),GLc=lin(0x141b20);const Wd=2.74,TOP=3.28;const CRM={c:0xe6c35e,r:.4},GRN={c:0x1d6b35,r:.32,m:.12},GOLD={c:0xe8c860,r:.3,m:.6};
  const rings=[];for(const zz of[-1,1]){for(let k=0;k<=8;k++){const t=k/8;rings.push({z:zz*(h-1.25+1.25*Math.sin(t*PI/2)),w:Wd*(1-.26*t*t),bot:.95+.08*t,top:TOP-.16*t*t,shape:'tram',t,end:zz})}}
  const mid=[];for(const z of[-3.25,-3.06,0,3.06,3.25])mid.push({z,w:Wd,bot:Math.abs(z)>3.1?.95:.42,top:TOP,shape:'tram',t:-1});
  const all=[...rings.filter(r=>r.z<0),...mid,...rings.filter(r=>r.z>0)];all.sort((a,b)=>a.z-b.z);
  const wF=(q,rg)=>{const y=q[1];if(rg.t>.5&&rg.t<.97&&y>1.76&&y<2.6)return[GLc,.3,.1,0];if(y>2.92)return[RF,.75,.0,0];if(y>2.74)return[GN,.32,.12,0];if(y>1.66)return[CR,.4,.1,0];if(y>1.58)return[lin(0xe8c860),.3,.6,0];return[GN,.32,.12,0]};
  g.add(profLoftP(all,56,wF,false,false));g.add(capStrips(all[0],56,wF,false));g.add(capStrips(all[all.length-1],56,wF,true));
  for(const sx of[-1,1]){const X=sx*(Wd/2+.006);
    /* saloon windows: a big drop sash and a small hopper light above, varnished frames, cream pillars */
    for(const sg of[-1,1])for(let k=0;k<4;k++){const z=sg*(3.5+k*.88);sideWin(g,G,sx,X,2.08,z,.72,.62,{c:0x7a4a22,r:.5,mode:2},0x101820,.04);sideWin(g,G,sx,X,2.53,z,.72,.2,{c:0x7a4a22,r:.5,mode:2},0x1a2228,.03);
      g.box(.03,.05,.84,{...GOLD,at:[X,1.6,z]})}
    /* the drop-centre doors: cream frames, green panels below, glass above; the centre windows; the steps */
    for(const z of[-1.95,1.95]){g.box(.03,2.14,1.34,{...CRM,at:[X,1.5,z]});g.box(.035,.95,1.12,{...GRN,at:[X+sx*.004,.98,z]});G.box(.02,.92,1.1,{c:0x101820,r:.06,m:.4,at:[X+sx*.01,2.02,z]});
      g.box(.04,.02,1.1,{...GOLD,at:[X+sx*.008,1.47,z]});for(const y of[.62,.9])g.box(.5,.06,1.1,{c:0x2a2c2e,r:.6,at:[sx*(Wd/2-.22),y-.38,z]});g.box(.04,.04,1.26,{c:0xe8c860,r:.3,m:.6,at:[sx*(Wd/2+.05),.28,z]})}
    for(const z of[-.6,.6]){sideWin(g,G,sx,X,2.12,z,.84,.74,{c:0x7a4a22,r:.5,mode:2},0x101820,.04);sideWin(g,G,sx,X,2.53,z,.84,.18,{c:0x7a4a22,r:.5,mode:2},0x1a2228,.03)}
    /* the gold lining: a panel outline on each green section, and the waist line */
    for(const[z0,z1,y0,y1]of[[3.3,5.75,1.0,1.5],[-5.75,-3.3,1.0,1.5],[-1.25,1.25,.5,1.5]]){const zc=(z0+z1)/2,w=z1-z0,hh=y1-y0;for(const dy of[-hh/2,hh/2])g.box(.03,.025,w,{...GOLD,at:[X,(y0+y1)/2+dy,zc]});for(const dz of[-w/2,w/2])g.box(.03,hh,.025,{...GOLD,at:[X,(y0+y1)/2,zc+dz]})}
    decal(D,[X+sx*.012,1.24,-4.5*sx],[0,0,-sx],[0,1,0],.66,.25,A.R.wnum);g.box(.05,.14,len-2.8,{...GRN,at:[sx*(Wd/2-.01),2.8,0]})}
  /* each end: the green dash with its lined panel, emblem, headlamp, marker lamps and number; the windscreen with its
     cream pillars; the destination box on the roof and the route number box on its post; the mirror; the lifeguard */
  for(const sg of[1,-1]){const fz=sg*(h+.012);const S=sg;
    decal(D,[.12*S,1.12,fz+sg*.005],[sg,0,0],[0,1,0],.52,.52,A.R.wemb);
    for(const dy of[-.3,.3])g.box(1.5,.025,.02,{...GOLD,at:[0,1.12+dy,fz]});for(const dx of[-.75,.75])g.box(.025,.62,.02,{...GOLD,at:[dx,1.12,fz]});
    const hx=-.5*S;g.cz(.15,.1,{c:0x1a1a1a,r:.3,m:.6,at:[hx,1.12,fz]},16);g.add(torP(.13,.022,16,6),{c:0xc9cdd2,r:.2,m:.9,rot:[PI/2,0,0],at:[hx,1.12,fz+sg*.05]});g.cz(.11,.03,{c:0xfffbe6,e:sg>0?.8:.15,r:.05,at:[hx,1.12,fz+sg*.06]},14);if(sg>0)v.lamps.push([hx,1.12,fz+.1,.11]);
    for(const[mx,my,mc]of[[.78*S,1.34,0xffa41c],[.78*S,1.15,0xff2a1a],[-.95*S,.95,0xfff6e0],[-.95*S,.8,0xff2a1a],[.95*S,.95,0xfff6e0],[.95*S,.8,0xff2a1a]]){g.cz(.055,.06,{c:0x1a1a1a,r:.4,at:[mx,my,fz]},12);g.cz(.042,.03,{c:mc,e:mc===0xff2a1a?(sg>0?.15:1.1):.4,r:.1,at:[mx,my,fz+sg*.04]},12)}
    decal(D,[-.32*S,.82,fz+sg*.005],[sg,0,0],[0,1,0],.5,.19,A.R.wnum);
    G.box(1.55,.82,.03,{c:0x101820,r:.06,m:.4,at:[0,2.17,sg*(h+.004)]});for(const k of[-1,1])g.box(.08,.9,.05,{...CRM,at:[k*.4,2.17,sg*(h+.01)]});g.box(1.6,.08,.05,{...CRM,at:[0,1.74,sg*(h+.012)]});g.box(1.6,.08,.05,{...CRM,at:[0,2.6,sg*(h+.012)]});
    g.box(1.3,.44,.34,{...GRN,at:[0,TOP+.06,sg*(h-.42)]});decal(D,[0,TOP+.06,sg*(h-.245)],[sg,0,0],[0,1,0],1.1,.3,A.R.wdest);for(const dy of[-.2,.2])g.box(1.32,.03,.02,{...GOLD,at:[0,TOP+.06+dy,sg*(h-.24)]});
    const px=.62*S;g.cyl(.025,.025,.5,8,{c:0x1d6b35,r:.4,at:[px,TOP+.35,sg*(h-.55)]});g.box(.46,.42,.12,{...GRN,at:[px,TOP+.75,sg*(h-.55)]});decal(D,[px,TOP+.75,sg*(h-.485)],[sg,0,0],[0,1,0],.38,.34,A.R.w35);
    tramMirror(g,1.32,2.2,sg*(h-.55),1);
    g.box(1.9,.12,.12,{c:0x1a1a1a,r:.5,m:.4,at:[0,.62,sg*(h+.13)]});g.box(1.7,.06,.7,{c:0x2a2c2e,r:.6,at:[0,.24,sg*(h+.05)]});for(const x of[-.75,-.25,.25,.75])g.box(.04,.36,.04,{c:0x2a2c2e,r:.6,at:[x,.42,sg*(h+.38)]});g.box(1.7,.05,.05,{c:0x2a2c2e,r:.6,at:[0,.42,sg*(h+.4)]});
    tramWiper(g,0,1.8,sg*(h+.02),.7,sg*.6,sg);for(const x of[-1.0,1.0])g.tube([x,.75,sg*(h-.02)],[x,2.5,sg*(h-.25)],.018,.018,{c:0xe8c860,r:.3,m:.8},5)}
  /* the roof: tan canvas, the green CITY CIRCLE boards, the walkway boards, the resistor grids, the pantograph */
  for(const sx of[-1,1]){g.box(.06,.48,5.6,{...GRN,at:[sx*1.0,TOP+.16,-.6]});decal(D,[sx*1.035,TOP+.16,-.6],[0,0,-sx],[0,1,0],5.4,.4,A.R.wroof)}
  for(const sx of[-.42,.42])g.box(.32,.04,len-3.4,{c:0x6a5440,r:.85,mode:2,at:[sx,TOP+.03,0]});for(const z of[-3.8,3.6])g.box(1.3,.26,1.7,{c:0x2a2c2e,r:.6,mode:6,at:[0,TOP+.02,z]});diamondPanto(g,.6,TOP);
  g.cyl(.03,.03,len-3.4,6,{c:0x1a1a1a,r:.6,rot:[PI/2,0,0],at:[.75,TOP+.06,0]});g.box(2.1,.22,len-3.4,{c:0x1a1a1a,r:.7,at:[0,.58,0]});tramBogie(v,4.55,1.65,.42);tramBogie(v,-4.55,1.65,.42);
  /* inside: varnished timber, rattan cross seats, the lamps */
  I.box(Wd-.2,.04,len-.8,{c:0x6b4a2e,r:.7,mode:2,at:[0,1.0,0]});for(const sx of[-1,1])I.box(.04,1.1,len-1.4,{c:0x8a5a32,r:.6,mode:2,at:[sx*(Wd/2-.1),1.55,0]});I.box(Wd-.2,.04,len-.8,{c:0xd8cdb0,r:.7,at:[0,3.0,0]});
  for(const sg of[-1,1])for(let k=0;k<4;k++){const z=sg*(3.5+k*.88);for(const sx of[-1,1]){I.box(.9,.08,.45,{c:0xb08a52,r:.8,at:[sx*.72,1.55,z]});I.box(.9,.55,.06,{c:0xb08a52,r:.8,at:[sx*.72,1.85,z-sg*.2]})}}
  for(let z=-5;z<=5;z+=2)I.sph(.08,{c:0xfff0c8,e:.5,at:[0,2.95,z]},8,6);
  v.cab=[0,2.42,h-.95];v.kind='wclass';return v}

/* ---------- Z class (Z3), in the PTV livery: white, the geometric green near the ends and along the roof line,
   yellow doors, the grey skirt; the front with its overhanging destination box, the black headlamp pods, the PT logo
   and lime stripe, the anti-climber; black air-conditioning pods and a single-arm pantograph on the roof ---------- */
function buildZClass(){const len=16.64,h=len/2,v=newV(len,4.05),g=v.g,G=v.gl,D=v.dc,I=v.it;const A=TRAM_ATLAS();v.atlas=A.tex;
  const WH=lin(0xf1f1ef),GY=lin(0x6a6e72),GR=lin(0x4fae3a),GLc=lin(0x121a20);const Wd=2.67,TOP=3.41,BOT=.72;const SIL={c:0xb8bcc0,r:.3,m:.7},BLK={c:0x16181a,r:.5,m:.2};
  const rings=[];for(const zz of[-1,1])for(let k=0;k<=7;k++){const t=k/7;rings.push({z:zz*(h-1.0+1.0*Math.sin(t*PI/2)),w:Wd*(1-.07*t*t),bot:BOT+.02*t,top:TOP-.2*t*t,shape:'tram',t,end:zz})}
  rings.push({z:0,w:Wd,bot:BOT,top:TOP,shape:'tram',t:-1});rings.sort((a,b)=>a.z-b.z);
  const zF=(q,rg)=>{const y=q[1];if(y<.98)return[GY,.55,.2,0];if(y>3.18)return[rg.t>.3?GR:WH,.35,.12,0];return[WH,.33,.12,0]};
  g.add(profLoftP(rings,56,zF,false,false));g.add(capStrips(rings[0],56,zF,false));g.add(capStrips(rings[rings.length-1],56,zF,true));
  const doors=[[5.35,1.62],[-1.0,1.32],[-6.2,1.32]];
  for(const sx of[-1,1]){const X=sx*(Wd/2+.006);
    /* the geometric green: a panel behind each cab and along the roof line */
    for(const[z0,z1,y0,y1]of[[3.0*sx>0?3.0:3.0,4.45,.98,3.2],[-7.95,-6.95,.98,3.2],[-8.2,8.2,2.98,3.2]]){texPanel(D,[X+sx*.002,(y0+y1)/2,(z0+z1)/2],[0,0,-sx],[0,1,0],z1-z0,y1-y0,A.R.tri,1.6)}
    /* windows in silver frames between the doors, the side destination display over the first */
    for(const z of[3.62,2.0,.45,-2.55,-3.8,-4.95,6.75]){g.box(.02,.98,z===6.75?.9:1.15,{c:0x141a1f,r:.2,m:.3,at:[X-sx*.004,2.15,z]});sideWin(g,G,sx,X,2.15,z,z===6.75?.9:1.15,.98,SIL,0x111a20,.06)}
    decal(D,[X+sx*.012,2.86,3.62],[0,0,-sx],[0,1,0],1.0,.24,A.R.led);
    for(const[z,w]of doors){decal(D,[X+sx*.01,1.72,z],[0,0,-sx],[0,1,0],w,2.0,A.R.zdoor);tramDoor(g,sx,sx*(Wd/2),z,w,.72,2.73,0x2a2c2e);g.box(.4,.05,w,{c:0x2a2c2e,r:.6,at:[sx*(Wd/2-.2),.4,z]})}
    for(const y of[1.12,1.32])g.box(.02,.025,len-1.2,{c:0xd8dadc,r:.4,at:[X,y,0]});decal(D,[X+sx*.01,1.5,-3.9*sx],[0,0,-sx],[0,1,0],.8,.3,A.R.yt);decal(D,[X+sx*.01,1.5,-.3*sx],[0,0,-sx],[0,1,0],.42,.16,A.R.pt);
    g.box(.04,.34,.26,{...BLK,at:[X,2.1,-7.6]});g.box(.06,.08,.08,{c:0xffa41c,e:.6,at:[X,2.6,6.1]})}
  for(const sg of[1,-1]){const fz=sg*(h+.01);const S=sg;
    g.box(2.0,1.2,.03,{c:0x0c1216,r:.15,m:.25,at:[0,2.3,sg*(h+.012)]});for(const x of[-1.01,1.01])g.box(.07,1.26,.05,{c:0x0c0c0c,r:.6,at:[x,2.3,sg*(h+.02)]});g.box(2.08,.07,.05,{c:0x0c0c0c,r:.6,at:[0,1.66,sg*(h+.02)]});
    g.box(2.25,.42,.5,{...BLK,at:[0,3.1,sg*(h+.12)]});g.box(2.1,.3,.02,{c:0x0a0a0a,r:.3,at:[0,3.1,sg*(h+.375)]});decal(D,[0,3.1,sg*(h+.38)],[sg,0,0],[0,1,0],1.8,.24,A.R.led);
    for(const x of[-.78,.78]){g.box(.34,.4,.1,{...BLK,at:[x*S,1.0,fz]});g.cz(.09,.04,{c:0xfffbe6,e:sg>0?.75:.12,r:.05,at:[x*S,1.08,fz+sg*.05]},14);g.box(.18,.1,.04,{c:0xffa41c,e:.45,at:[x*S,.88,fz+sg*.05]});if(sg>0)v.lamps.push([x*S,1.08,fz+.08,.1])}
    decal(D,[-.05*S,1.0,fz+sg*.005],[sg,0,0],[0,1,0],.62,.24,A.R.pt);g.box(1.0,.07,.02,{c:0xd6ef22,r:.3,e:.15,at:[.75*S,1.24,fz]});decal(D,[-.5*S,1.5,fz+sg*.005],[sg,0,0],[0,1,0],.5,.2,A.R.znum);
    g.box(2.2,.24,.16,{...BLK,at:[0,.6,sg*(h+.09)]});for(let k=0;k<5;k++)g.box(2.18,.02,.17,{c:0x2a2c2e,r:.6,at:[0,.5+k*.05,sg*(h+.1)]});g.box(1.2,.3,.12,{c:0x3a3c3e,r:.6,at:[0,.3,sg*(h+.04)]});
    for(const sx of[-1,1])tramMirror(g,sx*1.3,2.45,sg*(h-.25),sx);for(const x of[-.5,.5])tramWiper(g,x,1.72,sg*(h+.03),.9,sg*x*.7,sg);g.cz(.03,.02,{c:0xffd27a,e:.5,at:[.6*S,3.3,sg*(h+.36)]},8)}
  /* the roof: two air-conditioning pods, the route number box, conduit, the pantograph */
  for(const z of[-4.1,3.4]){g.box(1.75,.46,2.0,{c:0x2a2d30,r:.5,m:.2,at:[0,TOP+.18,z]});g.box(1.5,.12,1.7,{c:0x1c1e20,r:.5,at:[0,TOP+.47,z]});for(let k=0;k<6;k++)for(const sx of[-1,1])g.box(.02,.3,.18,{c:0x111,r:.6,at:[sx*.88,TOP+.18,z-.8+k*.32]})}
  g.box(.8,.46,.42,{...BLK,at:[0,TOP+.22,h-1.0]});decal(D,[0,TOP+.22,h-.785],[1,0,0],[0,1,0],.6,.32,A.R.led35);armPanto(g,-.6,TOP+.05);g.box(1.3,.12,1.2,{c:0x3a3c3e,r:.5,at:[0,TOP+.06,-.6]});
  g.cyl(.03,.03,len-4,6,{c:0x1a1a1a,r:.6,rot:[PI/2,0,0],at:[.6,TOP+.03,0]});g.box(2.1,.3,len-4,{c:0x26282b,r:.7,at:[0,.6,0]});tramBogie(v,4.05,1.8,.33);tramBogie(v,-4.05,1.8,.33);
  I.box(Wd-.2,.04,len-.8,{c:0x4a4e52,r:.8,at:[0,.95,0]});I.box(Wd-.2,.04,len-.8,{c:0xe8e6e0,r:.7,at:[0,3.15,0]});for(let z=-6;z<=6;z+=1.1)for(const sx of[-1,1]){if(doors.some(([d,w])=>Math.abs(z-d)<w/2+.3))continue;I.box(.85,.1,.44,{c:0x2a5a8a,r:.7,at:[sx*.75,1.5,z]});I.box(.85,.55,.07,{c:0x2a5a8a,r:.7,at:[sx*.75,1.8,z-.2]})}
  for(let z=-6;z<=6;z+=1.5)I.box(1.6,.04,.12,{c:0xfffaf0,e:.5,at:[0,3.12,z]});for(let z=-6;z<=6;z+=2)I.cyl(.02,.02,2.1,6,{c:0xd8c24a,m:.8,r:.3,at:[.55,2.05,z]});
  v.cab=[0,2.42,h-.95];v.kind='zclass';return v}

/* ---------- G class (Alstom Flexity 2): three sections. White, the geometric green over the end sections' upper sides
   and roof edges, black window bands, black doors outlined in yellow; the front a tall black windscreen with the
   destination display along its top, the white nose below with the headlamps and number ---------- */
function gModule(kind){const cab=kind!=='mid';const len=cab?9.05:6.3,h=len/2,v=newV(len,cab?2.0:.6),g=v.g,G=v.gl,D=v.dc,I=v.it;const A=TRAM_ATLAS();v.atlas=A.tex;
  const WH=lin(0xf4f4f2),GY=lin(0xd8dadc),GLc=lin(0x0f171d);const Wd=2.65,TOP=3.45,BOT=.3;const BLK={c:0x111417,r:.3,m:.2};
  const rings=[];if(cab){rings.push({z:-h+.02,w:Wd,bot:BOT,top:TOP,shape:'flex',t:-1});rings.push({z:h-1.9,w:Wd,bot:BOT,top:TOP,shape:'flex',t:-1});
    for(let k=1;k<=12;k++){const t=k/12;rings.push({z:h-1.9+1.9*Math.sin(t*PI/2),w:Wd*(1-.16*Math.pow(t,2.2)),bot:BOT+.1*t*t,top:TOP-.28*Math.pow(t,1.7),shape:'flex',t})}}
  else for(const z of[-h+.02,0,h-.02])rings.push({z,w:Wd,bot:BOT,top:TOP,shape:'flex',t:-1});
  const gF=(q,rg)=>{const y=q[1];if(rg.t>.25&&y>1.12&&y<3.12&&Math.abs(q[0])<rg.w*.485)return[GLc,.18,.04,0];if(y<.42)return[GY,.5,.2,0];return[WH,.3,.12,0]};
  g.add(profLoftP(rings,64,gF,false,false));g.add(capStrips(rings[0],64,gF,false));g.add(capStrips(rings[rings.length-1],64,gF,true));
  const doors=kind==='mid'?[]:[kind==='front'?-1.7:-1.7];const zw0=-h+.35,zw1=cab?h-2.05:h-.35;
  for(const sx of[-1,1]){const X=sx*(Wd/2+.006);
    /* the green: a band above the windows the length of the section, and the whole corner behind the cab, from
       the skirt line up over the roof edge (the cab sections only; the middle one is white) */
    if(cab){texPanel(D,[X+sx*.002,3.2,(zw0+zw1)/2],[0,0,-sx],[0,1,0],zw1-zw0,.5,A.R.tri,1.2);
      texPanel(D,[X+sx*.003,2.05,zw1-.75],[0,0,-sx],[0,1,0],1.5,2.3,A.R.tri,1.2);
      texPanel(D,[X+sx*.003,1.0,(zw0+zw1)/2-.8],[0,0,-sx],[0,1,0],zw1-zw0-1.6,.12,A.R.tri,.4)}
    /* the windows: one black band between the doors, the glass split by slim dark pillars */
    const segs=[];let a=zw0+.15;const wEnd=cab?zw1-1.55:zw1-.15;for(const d of[...doors].sort((p,q)=>p-q)){if(d-.8>a)segs.push([a,d-.8]);a=d+.8}if(wEnd>a)segs.push([a,wEnd]);
    for(const[z0,z1]of segs){const zm=(z0+z1)/2,zl=z1-z0;g.box(.02,1.78,zl,{...BLK,at:[X+sx*.004,2.07,zm]});G.box(.02,1.66,zl-.1,{c:0x0b1116,r:.05,m:.5,at:[X+sx*.01,2.09,zm]});
      const np=Math.max(1,Math.round(zl/1.45));for(let k=1;k<np;k++)g.box(.03,1.7,.07,{c:0x2a2e32,r:.4,m:.3,at:[X+sx*.014,2.08,z0+zl*k/np]});
      g.box(.02,.05,zl,{c:0x9aa0a6,r:.3,m:.7,at:[X+sx*.012,1.18,zm]})}
    for(const d of doors){decal(D,[X+sx*.012,1.55,d],[0,0,-sx],[0,1,0],1.36,2.45,A.R.gdoor);tramDoor(g,sx,sx*(Wd/2),d,1.36,.36,2.8,0xe2d21a);g.box(.06,.06,.06,{c:0x4fae3a,e:.6,at:[X+sx*.02,2.95,d+.75]})}
    if(cab){decal(D,[X+sx*.012,.7,-h+.9],[0,0,-sx],[0,1,0],.6,.2,A.R.gnum);decal(D,[X+sx*.012,3.05,zw1-.8],[0,0,-sx],[0,1,0],.9,.22,A.R.led35)}
    else decal(D,[X+sx*.012,3.02,0],[0,0,-sx],[0,1,0],1.6,.4,A.R.yt)}
  /* the articulation: bellows and their frames at the inner ends */
  for(const s2 of cab?[-1]:[-1,1]){for(let k=0;k<5;k++)g.box(2.36,3.0,.05,{c:k%2?0x2a2c2e:0x1a1c1e,r:.8,at:[0,1.85,s2*(h+.04+k*.05)]});g.box(2.5,.08,.08,{c:0x1a1c1e,r:.5,at:[0,3.38,s2*(h+.02)]});for(const sx of[-1,1])g.box(.08,3.0,.08,{c:0x1a1c1e,r:.5,at:[sx*1.25,1.88,s2*(h+.02)]})}
  if(cab){const fz=h+.01;
    /* the windscreen: black glass from the nose to the roof, the destination display along its top, the wiper */
    g.box(1.9,.28,.04,{c:0x050505,r:.3,at:[0,2.95,fz+.02]});decal(D,[0,2.95,fz+.045],[1,0,0],[0,1,0],1.75,.24,A.R.led);
    tramWiper(g,.1,1.25,fz+.04,1.25,-.5,1);
    /* the nose: headlamp clusters, number, the green over the roof's front edge */
    for(const sx of[-1,1]){g.box(.42,.14,.06,{...BLK,at:[sx*.72,.85,fz-.02]});for(const dx of[-.1,.06])g.cz(.045,.03,{c:0xfffbe6,e:.7,r:.05,at:[sx*.72+dx,.85,fz+.02]},12);g.box(.08,.06,.03,{c:0xff2a1a,e:.15,at:[sx*.72+.17,.85,fz+.02]});v.lamps.push([sx*.72,.85,fz+.05,.08])}
    decal(D,[-.55,1.0,fz+.006],[1,0,0],[0,1,0],.5,.17,A.R.gnum);g.box(2.0,.26,.04,{c:0x111417,r:.25,m:.3,at:[0,.85,fz+.012]});g.box(2.12,1.98,.02,{c:0x0b1116,r:.15,m:.05,at:[0,2.12,fz+.004]});   /* the windscreen across the nose face; the loft's own black glass carries it round the corners */   /* the black lamp band */texPanel(D,[0,3.28,fz-.1],[1,0,0],[0,1,0],2.1,.3,A.R.tri,1.0);g.box(2.2,.2,.14,{c:0xd8dadc,r:.5,at:[0,.4,fz-.06]});
    for(const sx of[-1,1]){g.tube([sx*1.2,2.6,h-.9],[sx*1.48,2.7,h-.75],.03,.03,{c:0x1a1a1a,r:.5},5);g.box(.12,.14,.22,{c:0x1a1a1a,r:.4,at:[sx*1.5,2.7,h-.72]})}}
  /* the roof: equipment fairings, the pantograph on the middle section */
  if(kind==='mid'){g.box(1.9,.36,4.2,{c:0xe8eaec,r:.4,m:.2,at:[0,TOP+.12,0]});armPanto(g,0,TOP+.3)}else{g.box(1.95,.42,4.4,{c:0xe8eaec,r:.4,m:.2,at:[0,TOP+.13,-h+3]});texPanel(D,[1.0,TOP+.13,-h+3],[0,0,-1],[0,1,0],4.4,.42,A.R.tri,1.2);texPanel(D,[-1.0,TOP+.13,-h+3],[0,0,1],[0,1,0],4.4,.42,A.R.tri,1.2)}
  for(let k=0;k<10;k++)for(const sx of[-1,1])g.box(.02,.24,.06,{c:0x5a5e62,r:.5,at:[sx*.98,TOP+.14,(kind==='mid'?0:-h+3)-1.3+k*.28]});
  if(cab||kind==='mid')tramBogie(v,cab?-h+3.2:0,1.8,.31,.85);
  I.box(Wd-.2,.04,len-.4,{c:0x3e4246,r:.8,at:[0,.36,0]});I.box(Wd-.2,.04,len-.4,{c:0xe8e6e0,r:.7,at:[0,3.25,0]});for(let z=-h+.8;z<(cab?h-2.4:h-.6);z+=1.0)for(const sx of[-1,1]){if(doors.some(d=>Math.abs(z-d)<1.0))continue;I.box(.82,.1,.45,{c:0x2a6a8a,r:.7,at:[sx*.78,.86,z]});I.box(.82,.6,.07,{c:0x2a6a8a,r:.7,at:[sx*.78,1.2,z-.2]})}
  for(let z=-h+.6;z<h-.6;z+=1.2)I.box(.12,.04,.9,{c:0xfffaf0,e:.5,at:[0,3.22,z]});for(let z=-h+.5;z<h-.5;z+=1.6)I.cyl(.02,.02,2.6,6,{c:0xd8c24a,m:.8,r:.3,at:[.5,1.85,z]});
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
