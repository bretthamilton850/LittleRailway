'use strict';
/* ---------- Melbourne's trams, outside and in ----------
   Each is one plain loft (rings by distance d back from the end) with skins, pictures and parts laid on it, so every
   colour has a clean edge. The end is one picture (`face`) laid on the loft by height; the sides are patches that
   follow the taper. The W8 and Z3 are the same turned round, so `mtBoth` builds the front end with the left (+x)
   side once and lays it on twice. */
SHAPES.mtw=(x,y)=>{if(y<0||y>1)return false;if(y<=.86)return Math.abs(x)<=1;return Math.pow(Math.abs(x),2.3)+Math.pow((y-.86)/.14,2.3)<=1};          // the W8: upright sides, a low arched roof
SHAPES.mtz=(x,y)=>{if(y<0||y>1)return false;const s=1-.035*Math.max(0,y-.45)/.45;if(y<=.9)return Math.abs(x)<=s;return Math.pow(Math.abs(x)/.965,3)+Math.pow((y-.9)/.1,3)<=1};   // the Z3 and G: a flat roof with rounded edges
/* how far out the side of a ring is at height y */
function mtSide(rg,y){const f=SHAPES[rg.shape],H=rg.top-rg.bot;let a=-1.5708,b=1.5708;for(let k=0;k<18;k++){const m=(a+b)/2;if(rg.bot+(.45+Math.sin(m)*rayR(f,m))*H<y)a=m;else b=m}return Math.cos(a)*rayR(f,a)*rg.w/2}
/* the same shade the paint gets lower down (finishV), so pictures match the paint round them */
const mtShade=y=>{const f=lerp(.7,1,sstep(.35,2.1,y));return[f,f,f*.97]};
/* how far back from the end the surface is at (x,y) */
function mtDepth(ringD,x,y,dm=2.2){if(inRing(ringD(0),x,y))return 0;let a=0,b=dm;for(let k=0;k<20;k++){const m=(a+b)/2;if(inRing(ringD(m),x,y))b=m;else a=m}return b}
/* the end's picture: a grid over x and y laid on the surface, cropped dE behind the foremost point of each row */
function mtFace(D,ringD,zf,hx,ya,yb,R,dE,o={},NU=30,NV=36,lift=.013){const p=[],u=[],c=[],i=[];
  for(let a=0;a<=NV;a++){const y=ya+(yb-ya)*a/NV,d0=mtDepth(ringD,0,y),xl=Math.min(hx,mtSide(ringD(d0+dE),y)-.004);
    for(let b=0;b<=NU;b++){const x=xl*(2*b/NU-1);p.push(x,y,zf-mtDepth(ringD,x,y)+lift);u.push(R[0]+(R[2]-R[0])*(x/hx+1)/2,R[1]+(R[3]-R[1])*a/NV);c.push(...mtShade(y))}}
  for(let a=0;a<NV;a++)for(let b=0;b<NU;b++){const k=a*(NU+1)+b;i.push(k,k+1,k+NU+2,k,k+NU+2,k+NU+1)}
  D.add({p,n:computeNormals(p,i),u,c,m:[].concat(...p.filter((_,k)=>k%3===0).map(()=>[o.r||.28,o.m||.06,o.e||0])),i})}
/* a patch on the side between heights y0 and y1, from za to zb (numbers, or functions of y): one colour, or a picture R */
function mtPatch(G,ringAt,sx,y0,y1,za,zb,o,lift=.006,NU=1,NV=4){const R=o.R,p=[],u=[],c=[],m=[],i=[],A=typeof za==='function'?za:()=>za,B=typeof zb==='function'?zb:()=>zb,lc=R?null:lin(o.c);
  for(let a=0;a<=NV;a++){const y=y0+(y1-y0)*a/NV,z0=A(y),z1=B(y);for(let b=0;b<=NU;b++){const f=b/NU,z=z0+(z1-z0)*f,rg=ringAt(z);p.push(sx*(mtSide(rg,Math.min(y,rg.top-.015))+lift),y,z);
    if(R){u.push(sx>0?R[2]+(R[0]-R[2])*f:R[0]+(R[2]-R[0])*f,R[1]+(R[3]-R[1])*a/NV);c.push(...mtShade(y))}else c.push(...lc);m.push(o.r!==undefined?o.r:.3,o.m||.06,o.e||0)}}
  for(let a=0;a<NV;a++)for(let b=0;b<NU;b++){const k=a*(NU+1)+b;if(sx>0)i.push(k,k+NU+2,k+1,k,k+NU+1,k+NU+2);else i.push(k,k+1,k+NU+2,k,k+NU+2,k+NU+1)}
  const pr={p,n:computeNormals(p,i),c,m,i};if(R)pr.u=u;G.add(pr)}
/* a strip bent round the end, from d1 back on one side to d1 on the other: a bumper, a rail, a gold line */
function mtWrap(G,ringD,zf,y0,y1,d1,out,o,N=12){const pts=[],ym=(y0+y1)/2;for(let k=0;k<=N;k++){const d=d1*Math.pow(1-k/N,1.6);pts.push([mtSide(ringD(d),ym)+out*(d>0?.8:.6),zf-d+out*(1-d/d1*.8)])}
  const P=[...pts,...pts.slice().reverse().map(([x,z])=>[-x,z])];const p=[],i=[];const t=o.t||.05;
  P.forEach(([x,z],k)=>{const a=P[Math.max(0,k-1)],b=P[Math.min(P.length-1,k+1)];let nx=-(b[1]-a[1]),nz=b[0]-a[0];const l=Math.hypot(nx,nz)||1;nx/=-l;nz/=-l;const s=(nz<0&&Math.abs(nx)<.7)||nx*x<0?-1:1;nx*=s;nz*=s;for(const[q,y]of[[0,y0],[0,y1],[-t,y1],[-t,y0]])p.push(x+nx*q,y,z+nz*q)});
  const q=[],n=P.length;const quad=(a,b,c,d)=>{const s=q.length/3;for(const k of[a,b,c,d])q.push(p[k*3],p[k*3+1],p[k*3+2]);i.push(s,s+1,s+2,s,s+2,s+3)};
  for(let k=0;k<n-1;k++){const a=k*4,b=a+4;quad(a,a+1,b+1,b);quad(a+1,a+2,b+2,b+1);quad(a+3,a,b,b+3)}
  const nn=computeNormals(q,i);G.add({p:q,n:nn,i},o)}
/* one end with its left side, laid on twice: as built, and turned round */
function mtBoth(v,build){for(const front of[true,false]){const t=newV(v.len,v.bh);build(t,front);if(!front)flipV(t);
  for(const k of['g','gl','it','dc','fg']){const a=v[k],b=t[k],n=a.P.length/3;for(const q of['P','N','C','M','U'])for(const x of b[q])a[q].push(x);for(const ix of b.I)a.I.push(ix+n)}
  if(front)v.lamps.push(...t.lamps)}}
const mtText=(x,t,w,h,s,font='"DejaVu Sans", Arial, sans-serif',wt=700,dy=.04)=>{x.font=`${wt} ${s}px ${font}`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,w,h+s*dy)};
/* a pane of glass as the street sees it: the far windows' light and the seats showing through, the sky across it */
function mtGlass(x,a,b,w,h,r,o={}){x.save();rrect(x,a,b,w,h,r);x.clip();const g=x.createLinearGradient(0,b,0,b+h);if(o.warm){g.addColorStop(0,'#3c3226');g.addColorStop(.5,'#2a241d');g.addColorStop(1,'#15120f')}else{g.addColorStop(0,'#2c363c');g.addColorStop(.55,'#1a2126');g.addColorStop(1,'#0d1114')}x.fillStyle=g;x.fillRect(a,b,w,h);
  if(o.seat){x.fillStyle=o.warm?'rgba(150,170,170,.30)':'rgba(130,156,170,.26)';x.fillRect(a+w*.12,b+h*.14,w*.76,h*.42);   // the window opposite
    x.fillStyle=o.seatC||'#3a2a18';const n=o.seat;for(let k=0;k<n;k++){const sw=w/n;rrect(x,a+sw*k+sw*.16,b+h*.62,sw*.62,h*.5,sw*.14);x.fill()}
    if(o.pole){x.fillStyle=o.pole;x.fillRect(a+w*.7,b,Math.max(2,w*.018),h)}}
  const s=x.createLinearGradient(a,b,a+w,b+h);s.addColorStop(0,'rgba(190,214,232,.34)');s.addColorStop(.35,'rgba(190,214,232,.12)');s.addColorStop(.36,'rgba(190,214,232,.02)');s.addColorStop(.6,'rgba(190,214,232,.0)');s.addColorStop(.61,'rgba(190,214,232,.13)');s.addColorStop(.74,'rgba(190,214,232,.05)');s.addColorStop(.75,'rgba(0,0,0,0)');x.fillStyle=s;x.fillRect(a,b,w,h);x.restore()}
/* a tram truck: pressed side frames dipping to the middle, axleboxes, coil springs, track brakes; wheel radius r */
function mtTruck(v,z,wb,r,fx,o={}){const g=v.g,F=v.fg,K={c:o.c||0x3a3d40,r:.6,m:.3},K2={c:0x4a4e52,r:.55,m:.35},SP={c:0x6d7276,r:.4,m:.55},yt=r+.2;
  for(const sx of[-1,1]){const X=sx*fx;g.box(.1,.13,wb+.62,{...K,at:[X,yt,z]});g.box(.12,.2,.66,{...K,at:[X,yt-.14,z]});for(const s of[-1,1])g.box(.1,.12,.42,{...K,rot:[s*.5,0,0],at:[X,yt-.08,z+s*.46]});
    for(const s of[-1,1]){const za=z+s*wb/2;g.box(.16,.26,.26,{...K2,at:[X,r,za]});g.cx(.085,.06,{c:0x8b9094,r:.35,m:.7,at:[X+sx*.09,r,za]},12);
      for(const q of[-.2,.2]){g.cyl(.055,.055,.2,8,{...SP,at:[X,yt-.13,za+q]});for(let k=0;k<3;k++)F.add(torP(.06,.013,10,4),{...SP,at:[X,yt-.2+k*.07,za+q]})}
      F.box(.08,.24,.1,{c:0x2a2520,r:.85,at:[sx*(fx-.2),r,za-s*(r+.06)]});F.tube([sx*(fx-.2),r+.2,za-s*(r+.06)],[sx*(fx-.2),yt+.08,za-s*(r-.1)],.018,.018,K2,5)}
    g.box(.1,.09,wb-2*r-.12,{c:0x5a5148,r:.6,m:.4,at:[sx*.74,.09,z]});for(const s of[-1,1])F.cyl(.035,.035,.24,6,{...K2,at:[sx*.74,.25,z+s*.22]});   // the magnetic track brake between the wheels
    F.cyl(.1,.1,.2,12,{c:0x24262a,r:.8,at:[X,yt+.12,z]});F.tube([X+sx*.06,yt+.02,z-.3],[X+sx*.06,yt+.22,z+.22],.028,.028,SP,6)}
  g.box(2*fx-.1,.14,.34,{...K,at:[0,yt,z]});for(const s of[-1,1])g.cz(.17,.55,{c:0x33363a,r:.55,m:.35,at:[0,r+.02,z+s*.42]},12);wheels(v,[z-wb/2,z+wb/2],r,0,false)}
/* a mirror on its arm at (x,y,z), standing out to the side sx */
function mtMirror(g,x,y,z,sx,h=.34){const K={c:0x1d1f21,r:.45,m:.2};g.tube([x,y+.12,z],[x+sx*.24,y+.1,z+.12],.014,.014,K,6);g.tube([x,y-.1,z],[x+sx*.24,y-.06,z+.12],.014,.014,K,6);g.box(.19,h,.07,{...K,at:[x+sx*.27,y,z+.13]});g.box(.16,h-.04,.01,{c:0xaebcc6,r:.06,m:.9,at:[x+sx*.27,y,z+.092]})}
/* a round lamp in a bright bezel, facing forward at c, radius r */
function mtLamp(g,F,c,r,col,e,bz=0xc6cace){g.cz(r+.018,.05,{c:bz,r:.22,m:.85,at:c},18);g.cz(r,.02,{c:col,e,r:.08,at:[c[0],c[1],c[2]+.032]},18);F.add(torP(r+.008,.011,18,5),{c:bz,r:.2,m:.9,rot:[PI/2,0,0],at:[c[0],c[1],c[2]+.034]})}
/* the diamond pantograph: insulators, base frame, lower arms with their cross brace, thin upper arms, the shoe with horns */
function mtDiamond(v,z,top){const g=v.g,F=v.fg,S={c:0x6a6f73,r:.4,m:.6},I={c:0x7a3a28,r:.35};for(const x of[-.5,.5])for(const s of[-.62,.62])g.lathe([[.07,0],[.045,.03],[.08,.05],[.045,.08],[.075,.1],[0,.13]],{...I,at:[x,top,z+s]},10);
  for(const x of[-.5,.5])g.box(.06,.05,1.5,{...S,at:[x,top+.15,z]});for(const s of[-.62,.62])g.box(1.1,.05,.06,{...S,at:[0,top+.15,z+s]});const H=5.5,mid=top+.17+(H-top-.17)*.5;
  for(const s of[-1,1]){for(const x of[-1,1]){g.tube([x*.42,top+.19,z+s*.18],[x*.36,mid,z+s*.86],.026,.022,S,6);g.tube([x*.36,mid,z+s*.86],[x*.3,H-.07,z+s*.1],.018,.015,S,6)}g.cx(.02,.78,{...S,at:[0,mid,z+s*.86]},6);F.tube([-.4,top+.35,z+s*.27],[.36,mid-.1,z+s*.8],.01,.01,S,4);F.tube([.4,top+.35,z+s*.27],[-.36,mid-.1,z+s*.8],.01,.01,S,4);F.cz(.05,.4,{c:0x9aa0a4,r:.4,m:.6,at:[s*.25,top+.24,z]},8)}
  for(const s of[-.1,.1])g.box(1.1,.035,.05,{c:0x55595c,r:.5,m:.6,at:[0,H,z+s]});for(const x of[-1,1])g.tube([x*.55,H,z],[x*.78,H-.15,z],.018,.014,S,6)}
/* a single-arm pantograph */
function mtArm(v,z,top){const g=v.g,F=v.fg,S={c:0x73787c,r:.4,m:.6},I={c:0xb8b2a4,r:.4};for(const x of[-.42,.42])for(const s of[-.5,.5])g.lathe([[.065,0],[.045,.03],[.08,.05],[.045,.08],[.075,.1],[0,.13]],{...I,at:[x,top,z+s]},10);
  for(const x of[-.42,.42])g.box(.06,.05,1.2,{...S,at:[x,top+.15,z]});for(const s of[-.5,.5])g.box(.9,.05,.06,{...S,at:[0,top+.15,z+s]});const H=5.5,k=[0,top+.2+(H-top)*.46,z-.92],hd=[0,H-.09,z+.12];
  g.cx(.045,.7,{...S,at:[0,top+.24,z+.36]},10);g.tube([0,top+.24,z+.36],k,.05,.036,S,8);for(const x of[-1,1])g.tube([x*.04,k[1],k[2]],[x*.2,hd[1],hd[2]],.02,.016,S,6);g.cx(.045,.16,{...S,at:k},10);F.tube([.1,top+.2,z+.12],[.06,k[1]-.12,k[2]+.02],.012,.012,S,5);F.tube([.3,top+.2,z+.36],[.1,top+.45,z+.1],.03,.03,{c:0x9aa0a4,r:.4,m:.6},8);
  for(const s of[-.14,.14])g.box(1.15,.03,.05,{c:0x4c5054,r:.5,m:.5,at:[0,H,hd[2]+s]});for(const x of[-1,1]){g.box(.03,.05,.34,{...S,at:[x*.3,H-.04,hd[2]]});g.tube([x*.57,H,hd[2]],[x*.8,H-.16,hd[2]],.02,.014,S,6)}}
/* a picture cropped a little all round (so a label's edge doesn't pick up its neighbours) */
const mtIn=(R,k=.05,q=k)=>[R[0]+(R[2]-R[0])*k,R[1]+(R[3]-R[1])*q,R[2]-(R[2]-R[0])*k,R[3]-(R[3]-R[1])*q];
const mtCss=(hx,k=1)=>'rgb('+lin(hx).map(v=>Math.round(v*255*k)).join(',')+')';
/* the network's faceted green: big shards of a few greens, thin pale seams */
function mtShards(x,w,h,n,m,seed){const R=rng(seed),P=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)P.push([(i+(i%n?(R()-.5)*.95:0))*w/n,(j+(j%m?(R()-.5)*.9:0))*h/m]);
  const C=['#073f12','#0c5419','#15691c','#053010','#0f5c1c','#257c1c','#094814'],at=(i,j)=>P[i*(m+1)+j];x.fillStyle=C[1];x.fillRect(0,0,w,h);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);for(const t of R()<.5?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]]){x.fillStyle=C[R()*C.length|0];x.beginPath();x.moveTo(...t[0]);x.lineTo(...t[1]);x.lineTo(...t[2]);x.closePath();x.fill();x.strokeStyle='rgba(170,220,150,.30)';x.lineWidth=1.3;x.stroke()}}}
/* amber LEDs on black */
const mtLed=(t,s,no)=>(x,w,h)=>{x.fillStyle='#0a0b0c';x.fillRect(0,0,w,h);x.fillStyle='#ffa31c';if(no){x.fillStyle='#ffa31c';mtText(x,no,h*.72,h/2,s*1.12);mtText(x,t,(w+h*1.35)/2,h/2,s)}else mtText(x,t,w/2,h/2,s);x.fillStyle='rgba(6,7,8,.34)';for(let k=0;k<w;k+=4)x.fillRect(k,0,1,h);for(let k=0;k<h;k+=4)x.fillRect(0,k,w,1)};

/* ---------- W class (W8 925, City Circle): green below the waist with gold lining, cream round the windows, varnished
   sashes, a stone-coloured canvas roof. Two saloons over the trucks and the low centre section between with its sliding
   doors; the ends drawn in to the dash, with the emblem and headlamp on it and a three-pane windscreen ---------- */
const MW={len:14.2,Wd:2.74,GN:0x2c7a44,CR:0xe6d6a6,GD:0xdcb252,RF:0xa5977c,WD:0x7a4320,WA:1.6,HD:2.7,EV:2.9,CZ:2.78,
  w:d=>d<1.35?2.74-.88*Math.pow(1-d/1.35,3):2.74,top:d=>d<.9?3.3-.26*Math.pow(1-d/.9,3):3.3,bot:d=>d<.5?.95-.07*Math.pow(1-d/.5,2):.95};
const MW_ATLAS=()=>{const gn=mtCss(MW.GN),cr=mtCss(MW.CR),gd=mtCss(MW.GD,1.05),wd=mtCss(MW.WD),dk='#0d0b08';
  const lineBox=(x,a,b,w,h,q=12)=>{x.strokeStyle=gd;const path=(e,k)=>{x.beginPath();x.moveTo(a+e+k,b+e);x.lineTo(a+w-e-k,b+e);x.arc(a+w-e,b+e,k,PI,PI/2,true);x.lineTo(a+w-e,b+h-e-k);x.arc(a+w-e,b+h-e,k,-PI/2,PI,true);x.lineTo(a+e+k,b+h-e);x.arc(a+e,b+h-e,k,0,-PI/2,true);x.lineTo(a+e,b+e+k);x.arc(a+e,b+e,k,PI/2,0,true);x.closePath();x.stroke()};x.lineWidth=5;path(0,q);x.lineWidth=1.6;path(8,q)};
  /* a varnished sash: the drop window, and a hopper light over it from y b to b+hh */
  const sash=(x,a,b,w,h,hh,seat)=>{x.fillStyle=dk;x.fillRect(a-3,b-3,w+6,h+6);const g=x.createLinearGradient(a,0,a+w,0);g.addColorStop(0,'rgb(70,24,8)');g.addColorStop(.5,wd);g.addColorStop(1,'rgb(58,20,7)');x.fillStyle=g;x.fillRect(a,b,w,h);if(hh)mtGlass(x,a+9,b+8,w-18,hh-12,3,{warm:1});mtGlass(x,a+9,b+(hh||4)+5,w-18,h-(hh||4)-15,3,{warm:1,seat,seatC:'#3c2410'});x.fillStyle='rgba(255,190,120,.25)';x.fillRect(a,b,w,2)};
  const num=(x,cx,cy,s)=>{x.font=`700 ${s}px Caladea, Georgia, serif`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#160d04';x.fillText('925',cx+2,cy+3);x.fillStyle=gd;x.fillText('925',cx,cy)};
  return atlas({
  /* the end by x -1..1 and y .97..2.9: the lined dash, the emblem, the waist rail, the three-pane windscreen, the letterboard */
  face:[456,440,(x,w,h)=>{const X=v=>(v+1)/2*w,Y=v=>(2.9-v)/1.93*h;x.fillStyle=gn;x.fillRect(0,0,w,h);x.fillStyle=cr;x.fillRect(0,Y(MW.HD),w,Y(MW.WA)-Y(MW.HD));x.fillStyle=gd;x.fillRect(0,Y(MW.WA)-2,w,6);x.fillRect(0,Y(MW.HD)-2,w,4);
    lineBox(x,X(-.8),Y(1.52),X(.8)-X(-.8),Y(1.02)-Y(1.52),14);
    for(const[a,b]of[[-.86,-.43],[-.385,.385],[.43,.86]]){x.fillStyle=dk;rrect(x,X(a)-3,Y(2.6)-3,X(b)-X(a)+6,Y(1.72)-Y(2.6)+6,8);x.fill();x.fillStyle=wd;rrect(x,X(a),Y(2.6),X(b)-X(a),Y(1.72)-Y(2.6),7);x.fill();mtGlass(x,X(a)+8,Y(2.6)+8,X(b)-X(a)-16,Y(1.72)-Y(2.6)-16,4,{warm:1})}
    x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,Y(1.66),w,2)}],
  /* a pair of sliding doors: green below with a gold line, long lights above in varnished frames */
  door:[236,440,(x,w,h)=>{x.fillStyle=cr;x.fillRect(0,0,w,h);x.fillStyle=dk;x.fillRect(12,12,w-24,h-12);for(const s of[0,1]){const a=16+s*(w/2-14),l=w/2-18;x.fillStyle=gn;x.fillRect(a,16,l,h-20);x.fillStyle=wd;x.fillRect(a+9,26,l-18,h*.55);mtGlass(x,a+17,34,l-34,h*.55-16,3,{warm:1});x.strokeStyle=gd;x.lineWidth=2.5;x.strokeRect(a+11,h*.66,l-22,h*.27);x.fillStyle='#d9c27a';x.fillRect(s?a+5:a+l-10,h*.45,5,52)}}],
  emb:[256,256,(x,w,h)=>{x.fillStyle=gn;x.fillRect(0,0,w,h);const c=128;x.fillStyle='#0c0a07';x.beginPath();x.arc(c,c,125,0,7);x.fill();x.fillStyle=gd;x.beginPath();x.arc(c,c,120,0,7);x.fill();x.fillStyle='#0b2a14';x.beginPath();x.arc(c,c,111,0,7);x.fill();x.fillStyle=gd;x.beginPath();x.arc(c,c,67,0,7);x.fill();x.fillStyle=cr;x.beginPath();x.arc(c,c,60,0,7);x.fill();
    x.fillStyle='#0b2a14';mtText(x,'35',c,c,74,'Caladea, Georgia, serif',700,.05);x.fillStyle=gd;x.font='700 34px Carlito, Arial, sans-serif';const arc=(t,r,a0,a1,up)=>{const n=t.length;for(let k=0;k<n;k++){const a=a0+(a1-a0)*(k+.5)/n;x.save();x.translate(c+Math.cos(a)*r,c+Math.sin(a)*r);x.rotate(a+(up?PI/2:-PI/2));x.fillText(t[k],0,0);x.restore()}};arc('CITY CIRCLE',89,-PI*.98,-PI*.02,true);x.font='700 26px Carlito, Arial, sans-serif';arc('MELBOURNE',90,PI*.84,PI*.16,false)}],
  /* two of a saloon's four bays (1.7 m by the cream band) */
  sal:[510,330,(x,w,h)=>{x.fillStyle=cr;x.fillRect(0,0,w,h);for(let k=0;k<2;k++){sash(x,k*w/2+18,16,w/2-36,h-42,84,2);x.fillStyle='rgba(60,40,10,.35)';x.fillRect(k*w/2-1,0,2,h)}x.fillStyle='rgba(40,26,8,.4)';x.fillRect(0,h-14,w,3)}],
  mid:[233,330,(x,w,h)=>{x.fillStyle=cr;x.fillRect(0,0,w,h);sash(x,15,16,w-30,h-42,84,2);x.fillStyle='rgba(40,26,8,.4)';x.fillRect(0,h-14,w,3)}],
  quar:[150,330,(x,w,h)=>{x.fillStyle=cr;x.fillRect(0,0,w,h);sash(x,22,30,w-44,h-62,0,0);x.fillStyle='rgba(40,26,8,.4)';x.fillRect(0,h-14,w,3)}],
  /* the lined green panels under the windows, with the number */
  pan:[620,96,(x,w,h)=>{x.fillStyle=gn;x.fillRect(0,0,w,h);lineBox(x,9,8,w-18,h-16,9);num(x,w/2,h/2+2,56)}],
  pmid:[240,96,(x,w,h)=>{x.fillStyle=gn;x.fillRect(0,0,w,h);lineBox(x,6,6,w-12,h-12,8);x.font='700 26px Caladea, Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#160d04';x.fillText('M · M · T · B',w/2+1,h/2+2);x.fillStyle=gd;x.fillText('M · M · T · B',w/2,h/2+1)}],
  r35:[110,96,(x,w,h)=>{x.fillStyle='#07080a';x.fillRect(0,0,w,h);x.fillStyle='#f6f2e4';mtText(x,'35',w/2,h/2,84,'Carlito, Arial, sans-serif')}],
  board:[1020,60,(x,w,h)=>{x.fillStyle=gn;x.fillRect(0,0,w,h);x.strokeStyle=gd;x.lineWidth=3;x.strokeRect(4,4,w-8,h-8);x.fillStyle=cr;mtText(x,'CITY CIRCLE  ·  FREE TOURIST TRAM',w/2,h/2,42,'Caladea, Georgia, serif')}],
  dest:[512,76,(x,w,h)=>{x.fillStyle='#07080a';x.fillRect(0,0,w,h);x.fillStyle='#f6f2e4';mtText(x,'CITY CIRCLE',w/2,h/2,70,'Carlito, "Arial Narrow", Arial, sans-serif',700,.05)}],
  num:[180,76,(x,w,h)=>{x.fillStyle=gn;x.fillRect(0,0,w,h);num(x,w/2,h/2+2,72)}]})};
function buildWClass(){const{len,Wd,GN,CR,GD,RF,WA,HD,EV,CZ}=MW,h=len/2,v=newV(len,4.55),zf=h-.06,TOP=3.3;v.smooth=true;const A=MW_ATLAS();v.atlas=A.tex;const I=v.it;
  const ringD=d=>({w:MW.w(d),bot:MW.bot(d),top:MW.top(d),shape:'mtw'}),ringAt=z=>({...ringD(Math.max(0,zf-Math.abs(z))),z});
  const zs=[];for(const d of[0,.02,.05,.1,.17,.25,.35,.46,.58,.72,.9,1.1,1.35])zs.push(zf-d);const Z=[...zs.map(z=>-z),0,...zs.reverse()];
  v.g.add(profLoftP(Z.map(ringAt),64,(q,rg)=>q[1]<rg.bot+.02?[lin(0x26282a),.8,.1,0]:[lin(RF),.8,.02,0],true,true));
  mtBoth(v,(t,front)=>{const g=t.g,F=t.fg,D=t.dc,P=(gb,...a)=>mtPatch(gb,ringAt,1,...a),X=Wd/2,GOLD={c:GD,r:.3,m:.55},GRN={c:GN,r:.26,m:.08},zc=zf-1.35,zE=zf-.055,ST={c:0xc8b06a,r:.3,m:.75};
    /* the paint: green, a gold line, cream, a gold line, the green letterboard */
    for(const[a,b,NU]of[[-zc,zc,1],[zc,zE,12],[-zE,-zc,12]]){P(g,.955,WA,a,b,{c:GN,r:.26,m:.08},.006,NU);P(g,WA,HD,a,b,{c:CR,r:.32},.006,NU);P(g,HD,EV,a,b,{c:GN,r:.26,m:.08},.006,NU,5);P(g,WA-.012,WA+.016,a,b,GOLD,.017,NU,1);P(g,HD-.008,HD+.01,a,b,GOLD,.014,NU,1);
      P(g,EV-.012,EV+.022,a,b,{c:0x5c5442,r:.6},.03,NU,2);P(F,WA-.05,WA-.02,a,b,{c:0x1c5a30,r:.4},.02,NU,1)}
    /* the windows, the lined panels */
    for(const s of[-1,1]){const z0=s>0?CZ+.06:-CZ-3.46;for(const q of[0,1.7])P(D,WA+.02,HD-.01,z0+q,z0+q+1.7,{R:A.R.sal,r:.16,m:.06},.013,10,2);P(D,1.02,1.52,z0+.05,z0+3.35,{R:A.R.pan},.013,14,2);const q=s>0?[z0+3.42,zE-.02]:[-zE+.02,z0-.02];P(D,WA+.02,HD-.01,q[0],q[1],{R:A.R.quar,r:.16},.013,8,3);
      for(let k=0;k<=4;k++)F.box(.03,HD-WA-.03,.05,{c:CR,r:.35,at:[mtSide(ringAt(z0+k*.85),2.1)+.012,(WA+HD)/2,z0+k*.85]});for(let k=0;k<4;k++)F.box(.045,.025,.72,{c:0x6b3a1c,r:.4,at:[mtSide(ringAt(z0+.42+k*.85),1.7)+.012,WA+.075,z0+.425+k*.85]})}
    /* the low centre section: its side down to the step, the doors, three windows between */
    g.box(X+.012,1.18,2*CZ,{...GRN,at:[(X+.012)/2,1.01,0]});g.box(.03,.05,2*CZ,{c:0x26282a,r:.7,at:[X,.43,0]});
    for(const s of[-1,1]){const z=s*2.02;decal(D,[X+.022,1.575,z],[0,0,-1],[0,1,0],1.36,2.24,A.R.door,{r:.22,m:.05,c:mtShade(1.5)});g.box(.05,.05,1.42,{c:CR,r:.35,at:[X+.02,2.71,z]});for(const q of[-.7,.7])g.box(.045,2.2,.05,{c:CR,r:.35,at:[X+.02,1.58,z+q]});
      g.box(.3,.045,1.36,{c:0x54483a,r:.8,mode:2,at:[X-.04,.33,z]});F.box(.02,.05,1.38,{...GOLD,at:[X+.12,.33,z]});for(const q of[-.6,.6])F.box(.04,.16,.04,{c:0x26282a,r:.6,at:[X-.05,.4,z+q]});for(const q of[-.78,.78]){g.tube([X+.07,1.0,z+q],[X+.07,2.1,z+q],.014,.014,ST,6);for(const y of[1.0,2.1])F.tube([X,y,z+q],[X+.07,y,z+q],.01,.01,ST,5)}}
    for(const q of[-1.2,-.4,.4])P(D,WA+.02,HD-.01,q,q+.8,{R:A.R.mid,r:.16,m:.06},.022,1,2);decal(D,[X+.018,1.03,0],[0,0,-1],[0,1,0],2.3,.92,A.R.pmid,{r:.26,m:.06,c:mtShade(1.03)});
    F.cx(.05,.03,{c:0xd01a14,e:front?.3:.3,r:.2,at:[X+.02,2.8,3.0]},12);F.cx(.045,.03,{c:0xffa41c,e:.35,r:.2,at:[mtSide(ringAt(zf-.6),1.55)+.015,1.56,zf-.6]},12);
    /* the end: the picture, the bumper bent round it, the apron */
    mtFace(D,ringD,zf,1,.97,EV,A.R.face,.06,{r:.2,m:.06},20,30);mtWrap(g,ringD,zf,.8,.96,1.1,.075,{c:0x33363a,r:.45,m:.4,t:.09},9);mtWrap(F,ringD,zf,.865,.895,1.1,.085,{c:0x7d8286,r:.35,m:.6,t:.02},9);mtWrap(g,ringD,zf,.58,.82,.9,-.05,{c:0x24272a,r:.7,t:.05},8);mtWrap(g,ringD,zf,EV-.01,EV+.03,1.35,.03,{c:0x5c5442,r:.6,t:.05},10);
    decal(D,[.1,1.27,zf+.016],[1,0,0],[0,1,0],.5,.5,A.R.emb,{r:.25,m:.1,c:mtShade(1.3)});F.add(torP(.247,.012,30,5),{...GOLD,rot:[PI/2,0,0],at:[.1,1.27,zf+.02]});decal(D,[.56,1.27,zf+.016],[1,0,0],[0,1,0],.32,.135,mtIn(A.R.num,.04),{r:.25,c:mtShade(1.27)});
    const lx=-.45;g.cz(.165,.12,{c:0x1f2123,r:.35,m:.4,at:[lx,1.27,zf+.05]},22);mtLamp(g,F,[lx,1.27,zf+.11],.135,0xfffae6,front?.8:.12);if(front)t.lamps.push([lx,1.27,zf+.16,.13]);
    for(const x of[-.74,.74]){mtLamp(g,F,[x,1.4,zf+.03],.04,front?0xfff3d8:0xff2414,front?.35:1);mtLamp(g,F,[x,1.14,zf+.03],.04,0xffa41c,.3)}
    /* the windscreen's rails and pillars standing proud, the wiper, handrails at the corners */
    g.box(1.8,.045,.05,{c:CR,r:.35,at:[0,1.665,zf+.02]});for(const x of[-.408,.408])F.box(.035,.92,.035,{c:CR,r:.35,at:[x,2.16,zf+.022]});g.cz(.022,.05,{c:0x1b1d1f,r:.5,at:[0,2.56,zf+.035]},8);g.tube([0,2.56,zf+.055],[.2,2.08,zf+.045],.008,.008,{c:0x1b1d1f,r:.5},5);F.box(.016,.5,.014,{c:0x101112,r:.7,rot:[0,0,.12],at:[.2,2.05,zf+.032]});
    for(const s of[-1,1]){const x=s*(mtSide(ringD(.16),1.7)+.06),z=zf-.12;g.tube([x,1.08,z],[x,2.3,z],.015,.015,ST,6);for(const y of[1.08,2.3])F.tube([x-s*.07,y,z-.02],[x,y,z],.012,.012,ST,5);mtMirror(g,s*(mtSide(ringD(.4),2.3)),2.3,zf-.4,s,.3)}
    /* the lifeguard: a slatted tray hung under the end; the drawbar's pocket */
    for(let k=0;k<5;k++)g.box(1.72,.03,.05,{c:0x6a5236,r:.85,mode:2,at:[0,.2-k*.012,zf-.62+k*.12]});for(const x of[-.8,-.27,.27,.8]){g.box(.035,.035,.62,{c:0x2a2c2e,r:.6,m:.3,rot:[.1,0,0],at:[x,.17,zf-.38]});g.tube([x,.2,zf-.1],[x,.62,zf-.06],.014,.014,{c:0x2a2c2e,r:.6,m:.3},5)}for(let k=0;k<4;k++)F.box(1.66,.018,.018,{c:0x2a2c2e,r:.6,m:.3,at:[0,.27+k*.085,zf-.09+k*.01]});
    g.box(.3,.13,.2,{c:0x1c1e20,r:.6,m:.3,at:[0,.72,zf+.04]});g.cz(.045,.1,{c:0x7a7f83,r:.4,m:.6,at:[0,.72,zf+.16]},10);
    /* on the roof: the destination box, the number box on its post */
    g.add(loftP([{z:zf-.52,w:1.34,h:.3,yc:3.2,e:6},{z:zf-.44,w:1.42,h:.4,yc:3.2,e:7},{z:zf-.1,w:1.42,h:.4,yc:3.2,e:7},{z:zf-.085,w:1.38,h:.36,yc:3.2,e:7}],24,()=>[lin(GN),.26,.08,0],true,true));decal(D,[0,3.2,zf-.08],[1,0,0],[0,1,0],1.2,.24,A.R.dest,{r:.15,e:.35});for(const y of[-.14,.14])g.box(1.26,.018,.02,{...GOLD,at:[0,3.2+y,zf-.08]});for(const x of[-.62,.62])g.box(.018,.29,.02,{...GOLD,at:[x,3.2,zf-.08]});F.box(1.44,.03,.12,{c:GN,r:.3,at:[0,3.41,zf-.06]});
    for(const x of[.5,.74])g.tube([x,3.2,zf-.75],[x,3.62,zf-.75],.016,.016,{c:0x2a2c2e,r:.5,m:.3},6);g.box(.46,.42,.17,{...GRN,at:[.62,3.8,zf-.75]});decal(D,[.62,3.8,zf-.66],[1,0,0],[0,1,0],.38,.345,A.R.r35,{r:.15,e:.35});F.box(.5,.025,.21,{...GOLD,at:[.62,4.01,zf-.75]});
    /* the advertising board along the roof edge, the walkway, ventilators, a resistor case */
    g.box(.05,.44,5.5,{...GRN,at:[1.0,3.42,0]});decal(D,[1.028,3.42,0],[0,0,-1],[0,1,0],5.4,.42,A.R.board,{r:.3,c:[1,1,1]});for(let z=-2.5;z<=2.5;z+=1.25)F.tube([.96,3.55,z],[.72,3.26,z],.014,.014,{c:0x3a3c3e,r:.5,m:.3},5);
    for(const x of[.16,.34])g.box(.13,.035,len-3.3,{c:0x7d6a50,r:.9,mode:2,at:[x,TOP+.035,0]});for(let z=-5;z<=5;z+=1.25)F.box(.44,.03,.05,{c:0x6a5a44,r:.9,at:[.25,TOP+.01,z]});for(const z of[1.9,3.1,4.3]){g.add(sphP(1,14,8),{c:0x8d8168,r:.75,s:[.16,.1,.2],at:[.66,3.24,z]})}
    g.box(1.1,.2,1.3,{c:0x6d6f6e,r:.55,m:.3,at:[0,TOP+.12,-3.7]});for(let k=0;k<9;k++)F.box(1.12,.13,.03,{c:0x3a3c3d,r:.7,at:[0,TOP+.12,-4.25+k*.137]});
    /* under the floor of the saloon: sand boxes and pipes */
    g.box(.34,.26,.36,{c:0x33363a,r:.65,at:[.95,.78,3.05]});F.tube([.9,.68,3.2],[.78,.14,3.42],.018,.018,{c:0x1d1f21,r:.7},5)});
  const g=v.g;mtDiamond(v,0,TOP+.02);g.box(2.2,.18,len-2.6,{c:0x26282a,r:.75,at:[0,.88,0]});mtTruck(v,4.55,1.65,.42,.96,{c:0x3b3f3d});mtTruck(v,-4.55,1.65,.42,.96,{c:0x3b3f3d});
  I.box(Wd-.2,.04,len-.8,{c:0x6b4a2e,r:.7,mode:2,at:[0,1.0,0]});v.cab=[0,2.42,h-.95];v.kind='wclass';return v}

/* ---------- Z class (Z3 162): flat sides drawn in toward the ends, white over a grey skirt, the faceted green behind the
   cab and along the roof line, yellow folding doors; the raked black windscreen under its overhanging destination box,
   headlamps in black surrounds, the ribbed bumper; black air-conditioning pods and a single-arm pantograph ---------- */
const MZ={len:16.64,Wd:2.67,WH:0xdcdfe0,GY:0x6d7378,BK:0x1b1d1f,YL:0xf0de48,LM:0xb4d62a,SK:1.0,G0:2.98,TOP:3.41,
  P:[[0,1.5],[.02,1.62],[.17,2.3],[.3,2.92],[.36,3.12],[.55,3.31],[1.0,3.41]],
  w:d=>(d<2.2?2.67-.36*Math.pow(1-d/2.2,2.2):2.67)-(d<.22?.2*Math.pow(1-d/.22,2.4):0),top:d=>d>=1?3.41:MZ.pt(d),bot:d=>d<.3?.72+.05*Math.pow(1-d/.3,2):.72,
  doors:[[5.3,1.5],[-.75,1.3],[-5.95,1.3]]};
MZ.pt=pchip(MZ.P);
const MZ_ATLAS=()=>{const wh=mtCss(MZ.WH),gy=mtCss(MZ.GY),yl=mtCss(MZ.YL),lm=mtCss(MZ.LM),bk='#0b0c0d';
  const pane=(x,a,b,w,h,o)=>{x.fillStyle='#7d8488';rrect(x,a-3,b-3,w+6,h+6,15);x.fill();x.fillStyle=bk;rrect(x,a,b,w,h,13);x.fill();mtGlass(x,a+8,b+8,w-16,h-16,8,o);if(o.hop){x.fillStyle=bk;x.fillRect(a,b+h*.27,w,6);x.fillRect(a+w/2-2,b,4,h*.28)}};
  const S={seat:2,seatC:'#173450',pole:'#b79a1a',hop:1};
  return atlas({
  /* the end by x -1.2..1.2, y .75..2.95 */
  face:[540,495,(x,w,h)=>{const X=v=>(v+1.2)/2.4*w,Y=v=>(2.95-v)/2.2*h;x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle=gy;x.fillRect(0,Y(MZ.SK),w,h);
    x.fillStyle=bk;x.beginPath();x.moveTo(X(-1.2),Y(2.96));x.lineTo(X(1.2),Y(2.96));x.lineTo(X(1.2),Y(1.75));x.quadraticCurveTo(X(1.06),Y(1.6),X(.95),Y(1.6));x.lineTo(X(-.95),Y(1.6));x.quadraticCurveTo(X(-1.06),Y(1.6),X(-1.2),Y(1.75));x.closePath();x.fill();
    mtGlass(x,X(-.93),Y(2.88),X(.93)-X(-.93),Y(1.67)-Y(2.88),14,{});x.fillStyle='rgba(20,24,28,.75)';rrect(x,X(-.75),Y(2.0),X(.1)-X(-.75),Y(1.67)-Y(2.0),10);x.fill();
    x.fillStyle=lm;x.fillRect(X(-1.2),Y(1.5),w,Y(1.455)-Y(1.5));
    for(const s of[-1,1]){x.fillStyle=bk;rrect(x,X(s*.78)-50,Y(1.38),100,Y(1.04)-Y(1.38),12);x.fill()}
    x.fillStyle='#15171a';mtText(x,'162',w/2,Y(1.31),40);x.fillStyle='#3b4044';mtText(x,'yarra trams',w/2,Y(1.14),21,'"DejaVu Sans", Arial, sans-serif',600);
    x.strokeStyle='rgba(60,66,70,.55)';x.lineWidth=2;x.strokeRect(X(-.48),Y(1.41),X(.48)-X(-.48),Y(1.04)-Y(1.41))}],
  /* a pair of folding doors: yellow, black rubber between the leaves, a long light over a short one in each */
  door:[256,440,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);const n=4,l=(w-16)/n;for(let k=0;k<n;k++){const a=8+k*l;x.fillStyle=yl;x.fillRect(a+1.5,8,l-3,h-12);x.fillStyle=bk;rrect(x,a+9,22,l-18,h*.6,9);x.fill();mtGlass(x,a+12,25,l-24,h*.6-6,7,{});x.fillStyle=bk;rrect(x,a+9,h*.71,l-18,h*.2,8);x.fill();mtGlass(x,a+12,h*.71+3,l-24,h*.2-6,6,{})}x.fillStyle=bk;x.fillRect(w/2-4,0,8,h)}],
  col:[200,440,(x,w,h)=>{mtShards(x,w,h,3,5,23)}],
  win:[300,262,(x,w,h)=>{x.fillStyle=wh;x.fillRect(0,0,w,h);pane(x,8,8,w-16,h-16,S)}],
  gwin:[300,262,(x,w,h)=>{mtShards(x,w,h,4,3,11);pane(x,8,8,w-16,h-16,S)}],
  cwin:[210,262,(x,w,h)=>{x.fillStyle=wh;x.fillRect(0,0,w,h);pane(x,8,8,w-16,h-16,{})}],
  num:[160,60,(x,w,h)=>{x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle='#15171a';mtText(x,'Z3.162',w/2,h/2,38)}],
  led:[512,84,mtLed('City Circle',58,'35')],
  r35:[120,84,mtLed('35',70)],
  grl:[256,84,(x,w,h)=>{x.fillStyle='#3a3e41';x.fillRect(0,0,w,h);x.fillStyle='#0e1011';for(let k=8;k<h-8;k+=13)x.fillRect(8,k,w-16,7)}],
  strip:[1020,40,(x,w,h)=>{mtShards(x,w,h,34,1,17)}],
  yt:[300,60,(x,w,h)=>{x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle='#2a2f33';mtText(x,'yarra trams',w/2,h/2,44)}]})};
function buildZClass(){const{len,Wd,WH,GY,BK,YL,LM,SK,G0,TOP,doors}=MZ,h=len/2,v=newV(len,4.05),zf=h-.1;v.smooth=true;const A=MZ_ATLAS();v.atlas=A.tex;const I=v.it;
  const ringD=d=>({w:MZ.w(d),bot:MZ.bot(d),top:MZ.top(d),shape:'mtz'}),ringAt=z=>({...ringD(Math.max(0,zf-Math.abs(z))),z});
  const ds=[0,.008,.02,.04,.06,.08,.1,.12,.14,.16,.18,.2,.22,.245,.27,.3,.33,.36,.39,.42,.46,.5,.56,.62,.8,1.0,1.3,1.7,2.2],Z=[...ds.map(d=>-(zf-d)),0,...ds.map(d=>zf-d).reverse()],W0=1.64,W1=2.66,YD=[.76,2.86];
  v.g.add(profLoftP(Z.map(ringAt),64,(q,rg)=>q[1]<rg.bot+.02?[lin(0x26282a),.8,.1,0]:[lin(WH),.3,.06,0],true,true));
  const dE=.12,d0=y=>y<1.5?0:mtDepth(ringD,0,y),fr=y=>zf-d0(y)-dE+.01,bk=y=>-fr(y);
  mtBoth(v,(t,front)=>{const g=t.g,F=t.fg,D=t.dc,P=(gb,...a)=>mtPatch(gb,ringAt,1,...a),BL={c:BK,r:.45,m:.15},zc=zf-2.2;
    P(g,.725,SK,-zc,zc,{c:GY,r:.45,m:.15},.006,1,2);P(g,.725,SK,zc,fr,{c:GY,r:.45,m:.15},.006,10,2);P(g,.725,SK,bk,-zc,{c:GY,r:.45,m:.15},.006,10,2);
    /* the green: the strip along the roof line, the panel behind the cab, the tail */
    P(D,G0,3.2,-zc,zc,{R:A.R.strip,r:.3},.01,1,3);{const S=A.R.strip,w=(S[2]-S[0])*.135;P(D,G0,3.2,zc,zf-.62,{R:[S[0],S[1],S[0]+w,S[3]],r:.3},.012,8,3);P(D,G0,3.2,-zf+.62,-zc,{R:[S[2]-w,S[1],S[2],S[3]],r:.3},.012,8,3)}
    P(D,SK,G0+.01,2.95,4.5,{R:A.R.col,r:.3},.01,1,4);P(D,SK,G0+.01,-7.75,-6.66,{R:A.R.col,r:.3},.01,5,4);
    for(const y of[1.18,1.36])for(const[a,b]of[[-5.25,-1.45],[-.05,2.92]])F.box(.012,.02,b-a,{c:0xb4b9bc,r:.4,m:.2,at:[mtSide(ringAt(0),y)+.004,y,(a+b)/2]});
    /* windows between the doors; the driver's window */
    for(const z of[-4.65,-3.35,-2.05])P(D,W0,W1,z-.59,z+.59,{R:A.R.win,r:.1,m:.1},.014,1,3);for(const z of[.62,1.92])P(D,W0,W1,z-.59,z+.59,{R:A.R.win,r:.1,m:.1},.014,1,3);P(D,W0,W1,3.13,4.31,{R:A.R.gwin,r:.1,m:.1},.016,1,3);
    P(D,W0,W1,6.4,7.45,{R:A.R.cwin,r:.1,m:.1},.014,6,3);P(D,W0,W1,-7.45,-6.75,{R:A.R.cwin,r:.1,m:.1},.016,5,3);
    P(D,2.7,2.92,3.2,4.25,{R:A.R.led,r:.2,e:.35},.018,1,1);P(D,1.12,1.27,-3.0,-2.25,{R:mtIn(A.R.yt,.03,.1)},.016,1,1);P(D,1.12,1.3,6.5,7.0,{R:mtIn(A.R.num,.03,.1)},.014,3,1);
    /* the doors, in black frames, with steps and grab rails */
    for(const[z,w]of doors){P(D,YD[0],YD[1],z-w/2,z+w/2,{R:A.R.door,r:.2,m:.05},.02,2,4);const x=mtSide(ringAt(z),1.8);for(const q of[-1,1])g.box(.05,YD[1]-YD[0],.05,{c:0x2c2f31,r:.5,at:[mtSide(ringAt(z+q*(w/2+.02)),1.8)+.012,1.81,z+q*(w/2+.02)]});g.box(.06,.05,w+.1,{c:0x2c2f31,r:.5,at:[x+.01,YD[1]+.02,z]});
      g.box(.34,.05,w,{c:0x53585c,r:.6,m:.2,at:[x-.12,.42,z]});F.box(.02,.052,w,{c:YL,r:.4,at:[x+.056,.42,z]});for(const q of[-1,1])F.box(.04,.32,.04,{c:0x2c2f31,r:.6,at:[x-.1,.57,z+q*(w/2-.06)]});F.box(.03,.05,.14,{c:0xffa41c,e:.35,r:.3,at:[x-.01,YD[1]+.09,z]})}
    for(const z of[4.55,-.0,-5.2])F.tube([mtSide(ringAt(z),1.8)+.05,1.25,z-.03],[mtSide(ringAt(z),1.8)+.05,2.2,z-.03],.014,.014,{c:YL,r:.35},6);
    /* the end */
    mtFace(D,ringD,zf,1.2,.75,2.95,A.R.face,dE,{r:.16,m:.06},24,30);P(g,1.6,2.95,y=>zf-d0(y)-.2,fr,{c:0x101213,r:.15,m:.1},.018,8,30);mtPatch(g,ringAt,-1,1.6,2.95,y=>zf-d0(y)-.2,fr,{c:0x101213,r:.15,m:.1},.018,8,30);P(g,1.455,1.5,zf-1.5,fr,{c:LM,r:.3},.016,14,1);mtPatch(g,ringAt,-1,1.455,1.5,zf-1.5,fr,{c:LM,r:.3},.02,14,1);
    /* the destination box: black, hung out over the windscreen */
    const zb=zf-.3;g.add(loftP([{z:zb-.85,w:1.9,h:.1,yc:3.22,e:5},{z:zb-.35,w:2.16,h:.42,yc:3.13,e:7},{z:zb+.28,w:2.2,h:.46,yc:3.12,e:8},{z:zb+.31,w:2.12,h:.38,yc:3.12,e:8}],28,()=>[lin(BK),.4,.12,0],true,true));decal(D,[0,3.12,zb+.312],[1,0,0],[0,1,0],1.86,.3,A.R.led,{r:.12,e:.55});F.box(2.0,.012,.06,{c:0x33373a,r:.5,at:[0,2.88,zb+.2]});
    for(const s of[-1,1]){const x=s*.78,z=zf+.012;g.box(.4,.27,.03,{...BL,at:[x,1.21,z]});mtLamp(g,F,[x+s*.08,1.21,z+.03],.085,0xfffbe8,front?.75:.1);mtLamp(g,F,[x-s*.1,1.265,z+.02],.042,0xffa41c,.35,0x3a3e41);mtLamp(g,F,[x-s*.1,1.155,z+.02],.042,0xff2414,front?.12:1,0x3a3e41);if(front)t.lamps.push([x+s*.08,1.21,z+.09,.1]);
      mtMirror(g,s*(mtSide(ringD(.5),2.3)),2.35,zf-.5,s,.42);g.tube([s*.18,1.6,zf+.03],[s*.42,2.12,zf-mtDepth(ringD,s*.42,2.12)+.05],.01,.01,{c:0x15171a,r:.5},5);F.tube([s*.42,1.78,zf-mtDepth(ringD,s*.42,1.78)+.03],[s*.44,2.5,zf-mtDepth(ringD,s*.44,2.5)+.03],.011,.011,{c:0x101112,r:.7},5);
      F.tube([s*1.02,1.62,zf-.02],[s*1.02,2.5,zf-.2],.013,.013,{c:0xb9bec2,r:.3,m:.7},5)}
    /* the bumper: a black ribbed beam bent round the end, the coupler's cover, the lifeguard */
    mtWrap(g,ringD,zf,.6,.86,1.0,.1,{c:0x25282a,r:.6,t:.1},10);for(let k=0;k<4;k++)mtWrap(F,ringD,zf,.625+k*.06,.65+k*.06,1.0,.115,{c:0x3b3f42,r:.55,t:.02},8);mtWrap(g,ringD,zf,.36,.62,.8,-.06,{c:0x3b3f42,r:.65,t:.05},8);g.box(.42,.2,.12,{c:0x54595d,r:.5,m:.2,at:[0,.74,zf+.11]});g.box(1.9,.05,.4,{c:0x26282a,r:.7,at:[0,.26,zf-.4]});for(const x of[-.8,0,.8])g.box(.05,.2,.05,{c:0x26282a,r:.7,at:[x,.36,zf-.3]});
    /* the roof: an air-conditioning pod with its louvres and fans, the number box, cable ducts */
    const pz=3.5;g.add(loftP([{z:pz-1.25,w:1.5,h:.2,yc:TOP+.08,e:5},{z:pz-1.05,w:1.86,h:.46,yc:TOP+.16,e:6},{z:pz+1.05,w:1.86,h:.46,yc:TOP+.16,e:6},{z:pz+1.25,w:1.5,h:.2,yc:TOP+.08,e:5}],24,()=>[lin(0x33373a),.5,.15,0],true,true));
    for(const s of[-1,1])for(const q of[-.5,.5])decal(D,[s*.936,TOP+.17,pz+q],[0,0,-s],[0,1,0],.86,.24,A.R.grl,{r:.5});for(const q of[-.55,.55]){g.cyl(.32,.32,.03,20,{c:0x1d2022,r:.6,at:[0,TOP+.395,pz+q]});for(let k=0;k<3;k++)F.add(torP(.1+k*.09,.008,20,4),{c:0x7d8286,r:.4,m:.6,at:[0,TOP+.415,pz+q]});F.box(.62,.012,.016,{c:0x7d8286,r:.4,m:.6,at:[0,TOP+.418,pz+q]})}
    g.box(.72,.38,.3,{...BL,at:[0,TOP+.19,zf-1.35]});decal(D,[0,TOP+.2,zf-1.196],[1,0,0],[0,1,0],.58,.28,A.R.r35,{r:.12,e:.55});g.box(.16,.06,6.5,{c:0x9da2a5,r:.5,m:.2,at:[.72,TOP+.01,0]});for(let z=-2.6;z<=2.6;z+=1.3)F.box(.2,.075,.05,{c:0x7f8588,r:.5,m:.3,at:[.72,TOP+.012,z]});
    g.box(.5,.4,2.1,{c:0x474c50,r:.65,m:.15,at:[.92,.52,1.35]});for(let k=0;k<3;k++)F.box(.02,.3,.6,{c:0x5c6266,r:.6,m:.2,at:[1.175,.52,.65+k*.7]});g.cz(.17,.9,{c:0x5c6266,r:.5,m:.3,at:[.95,.5,-1.9]},14)});
  const g=v.g;mtArm(v,-.4,TOP);g.box(1.2,.05,1.5,{c:0xa9aeb1,r:.6,at:[0,TOP+.01,-.4]});g.box(2.2,.18,len-2.4,{c:0x26282a,r:.75,at:[0,.68,0]});mtTruck(v,4.05,1.8,.33,.95);mtTruck(v,-4.05,1.8,.33,.95);
  I.box(Wd-.2,.04,len-.8,{c:0x4a4e52,r:.8,at:[0,.95,0]});v.cab=[0,2.42,h-.95];v.kind='zclass';return v}

/* ---------- G class (Alstom, 7001): three sections joined by bellows. A rounded nose, the black windscreen raked back over
   it with the destination along its top; white with one black window band; on the end sections the faceted green over the
   windows and the corner behind the cab; a single door behind the cab and a double one by the bellows, edged in yellow ---------- */
const MG={Wd:2.65,TOP:3.42,BOT:.24,WH:0xdee1e1,BK:0x101316,YL:0xf0de48,W0:1.12,W1:2.78,R1:3.2,
  P:[[0,.92],[.04,1.12],[.2,1.62],[.55,2.3],[.95,2.86],[1.25,3.14],[1.6,3.33],[2.2,3.42]],
  w:d=>{const u=Math.min(1,d/1.7);return 1.3+1.35*Math.pow(1-Math.pow(1-u,2.2),.5)},top:d=>d>=2.2?3.42:MG.pt(d),bot:d=>d<.5?.24+.1*Math.pow(1-d/.5,2):.24};
MG.pt=pchip(MG.P);
const MG_ATLAS=()=>{const wh=mtCss(MG.WH),yl=mtCss(MG.YL),bk=mtCss(MG.BK);
  const leaf=(x,a,b,w,h)=>{x.fillStyle=yl;rrect(x,a,b,w,h,12);x.fill();x.fillStyle='#090b0d';rrect(x,a+7,b+7,w-14,h-14,8);x.fill();mtGlass(x,a+11,b+11,w-22,h-22,6,{});};
  return atlas({
  /* the end by x -1.25..1.25, y .3..3.12: the white nose with its slim lamps, the black glass above */
  face:[520,586,(x,w,h)=>{const X=v=>(v+1.25)/2.5*w,Y=v=>(3.12-v)/2.82*h;x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle='#070809';x.beginPath();x.moveTo(0,0);x.lineTo(w,0);x.lineTo(w,Y(1.2));x.bezierCurveTo(X(.9),Y(1.14),X(.6),Y(1.08),X(0),Y(1.08));x.bezierCurveTo(X(-.6),Y(1.08),X(-.9),Y(1.14),0,Y(1.2));x.closePath();x.fill();
    x.save();x.beginPath();x.moveTo(X(-1.02),Y(2.72));x.lineTo(X(1.02),Y(2.72));x.lineTo(X(1.0),Y(1.32));x.bezierCurveTo(X(.6),Y(1.2),X(-.6),Y(1.2),X(-1.0),Y(1.32));x.closePath();x.clip();mtGlass(x,X(-1.05),Y(2.74),X(1.05)-X(-1.05),Y(1.18)-Y(2.74),4,{});x.fillStyle='rgba(14,17,20,.8)';x.fillRect(X(-.7),Y(1.62),X(.7)-X(-.7),60);x.restore();
    x.fillStyle='#090b0c';x.beginPath();x.moveTo(X(-1.25),Y(1.0));x.bezierCurveTo(X(-.9),Y(.93),X(-.6),Y(.86),X(-.36),Y(.8));x.lineTo(X(-.36),Y(.68));x.bezierCurveTo(X(-.6),Y(.68),X(-.95),Y(.72),X(-1.25),Y(.8));x.closePath();x.fill();x.beginPath();x.moveTo(X(1.25),Y(1.0));x.bezierCurveTo(X(.9),Y(.93),X(.6),Y(.86),X(.36),Y(.8));x.lineTo(X(.36),Y(.68));x.bezierCurveTo(X(.6),Y(.68),X(.95),Y(.72),X(1.25),Y(.8));x.closePath();x.fill();
    x.fillStyle='#202427';mtText(x,'7001',w/2,Y(.96),34);x.strokeStyle='rgba(60,66,70,.6)';x.lineWidth=2;x.beginPath();x.moveTo(0,Y(.56));x.lineTo(w,Y(.56));x.stroke();x.strokeRect(X(-.3),Y(.54),X(.3)-X(-.3),Y(.36)-Y(.54))}],
  door2:[300,480,(x,w,h)=>{x.fillStyle='#07090a';x.fillRect(0,0,w,h);for(const s of[0,1]){const a=s?w/2+2:6,l=w/2-8;leaf(x,a,6,l,h-12);x.fillStyle='#dfe4e6';x.beginPath();x.arc(s?a+24:a+l-24,h*.56,9,0,7);x.fill();x.fillStyle='#2f9c38';x.beginPath();x.arc(s?a+24:a+l-24,h*.56,6,0,7);x.fill()}}],
  door1:[180,480,(x,w,h)=>{x.fillStyle='#07090a';x.fillRect(0,0,w,h);leaf(x,6,6,w-12,h-12);x.fillStyle='#dfe4e6';x.beginPath();x.arc(w-36,h*.56,9,0,7);x.fill();x.fillStyle='#2f9c38';x.beginPath();x.arc(w-36,h*.56,6,0,7);x.fill()}],
  /* the window band: two long panes with a slim opening light over each */
  win:[560,250,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);for(const s of[0,1]){const a=6+s*w/2,l=w/2-12;x.fillStyle='#2a3034';rrect(x,a-1,9,l+2,h-18,9);x.fill();mtGlass(x,a+1,11,l-2,h-22,8,{seat:2,seatC:'#1b3b48',pole:'#a99a1e'});x.fillStyle='rgba(6,8,10,.9)';x.fillRect(a,h*.24,l,4)}}],
  cor:[128,250,(x,w,h)=>{mtShards(x,w,h,4,5,57)}],
  grl:[150,60,(x,w,h)=>{x.fillStyle='#8f9699';x.fillRect(0,0,w,h);x.fillStyle='#262a2c';for(let k=6;k<w-6;k+=11)x.fillRect(k,6,6,h-12)}],
  num:[170,60,(x,w,h)=>{x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle='#202427';mtText(x,'7001',w/2,h/2,46)}],
  top:[1020,96,(x,w,h)=>{mtShards(x,w,h,17,2,41)}],
  led:[512,76,mtLed('City Circle',60,'35')],
  sled:[256,64,mtLed('35 City',42)],
  yt:[240,60,(x,w,h)=>{x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle='#2a2f33';mtText(x,'yarra trams',w/2,h/2,33)}]})};
function gModule(kind){const cab=kind!=='mid',{Wd,TOP,BOT,WH,BK,YL,W0,W1,R1}=MG,len=cab?9.05:6.3,h=len/2,v=newV(len,cab?2.0:.6),g=v.g,F=v.fg,D=v.dc,I=v.it,zf=h-.02;v.smooth=true;const A=MG_ATLAS();v.atlas=A.tex;
  const RG={w:Wd,bot:BOT,top:TOP,shape:'mtz'},ringD=d=>({w:MG.w(d),bot:MG.bot(d),top:MG.top(d),shape:'mtz'}),ringAt=z=>{const d=cab?zf-z:9;return d>=2.2?{...RG,z}:{...ringD(Math.max(0,d)),z}};
  const zb=-h+.12,zs=[zb];if(cab)for(const d of[2.2,1.9,1.7,1.5,1.35,1.2,1.05,.92,.8,.68,.56,.45,.36,.28,.21,.15,.1,.065,.04,.02,.008,0])zs.push(zf-d);else zs.push(h-.12);
  g.add(profLoftP(zs.map(ringAt),72,(q,rg)=>q[1]<rg.bot+.015?[lin(0x26282a),.8,.1,0]:cab&&rg.z>zf-1.6&&q[1]>1.3&&q[1]<2.96?[lin(0x0b0d0f),.12,.1,0]:[lin(WH),.26,.06,0],true,true));
  const dE=.3,d0=y=>y<.92?0:mtDepth(ringD,0,y),fr=y=>zf-d0(y)-dE+.012,zc=cab?zf-1.75:h-.12;
  const HF=[A.R.win[0],A.R.win[1],(A.R.win[0]+A.R.win[2])/2,A.R.win[3]];   // one pane of the pair
  const DB=-2.62,DS=1.98;   // the double door by the bellows, the single one behind the cab
  for(const sx of[-1,1]){const P=(gb,...a)=>mtPatch(gb,ringAt,sx,...a),X=Wd/2;
    P(g,W0,W1,zb,zc,{c:BK,r:.12,m:.12},.006,1,3);
    if(cab){/* the black glass carried round the corner to the cab's side window, its back edge raked; the lamp's tail */
      P(g,W0,3.02,y=>zc-.35+(y-W0)*.12,fr,{c:0x0b0d0f,r:.08,m:.14},.01,18,14);P(v.gl,1.45,2.68,y=>zc-.18+(y-W0)*.12,y=>fr(y)-.1,{c:0x35424a,r:.05,m:.3},.016,14,8);
      P(D,W0-.02,R1,2.5,y=>zc-.33+(y-W0)*.12,{R:A.R.cor,r:.28},.013,4,6);P(D,W1,R1,zb,2.52,{R:A.R.top,r:.28},.012,1,4);P(D,W0-.07,W0,zb,zc-.33,{R:A.R.top,r:.28},.012,2,1);P(g,.8,1.0,y=>zf-1.15-(1-y)*2,fr,{c:0x0b0d0f,r:.15,m:.1},.01,14,2);
      for(const[a,b]of[[DB+.82,-.02],[-.02,DS-.55]])P(D,W0+.02,W1-.02,a,b,{R:A.R.win,r:.08,m:.14},.014,1,3);P(D,W0+.02,W1-.02,zb+.1,DB-.8,{R:HF,r:.08,m:.14},.014,1,3);
      P(D,.4,2.82,DB-.76,DB+.76,{R:A.R.door2,r:.1,m:.1},.02,1,4);P(D,.4,2.82,DS-.48,DS+.48,{R:A.R.door1,r:.1,m:.1},.02,1,4);
      for(const[z,w]of[[DB,1.56],[DS,1.0]]){g.box(.05,.05,w+.06,{c:YL,r:.35,at:[sx*(mtSide(RG,2.84)+.005),2.85,z]});for(const q of[-1,1])g.box(.035,2.46,.035,{c:0x1b1e20,r:.4,at:[sx*(X-.012),1.62,z+q*(w/2+.005)]});F.box(.03,.03,w,{c:0xc9ced1,r:.35,m:.5,at:[sx*(X+.005),.385,z]});F.box(.03,.05,.16,{c:0x49d05a,e:.3,r:.3,at:[sx*(mtSide(RG,2.92)+.005),2.92,z]})}
      P(D,2.88,3.1,DB+1.0,DB+1.95,{R:A.R.sled,r:.12,e:.45},.018,1,1);P(D,.66,.82,DB+1.05,DB+1.5,{R:mtIn(A.R.num,.03,.1)},.012,1,1);
      mtMirror(g,sx*(mtSide(ringAt(zc),2.7)-.02),2.62,zc+.02,sx,.24)}
    else{for(let k=0;k<4;k++)P(D,W0+.02,W1-.02,zb+.04+k*(2*h-.32)/4,zb+.04+(k+1)*(2*h-.32)/4,{R:A.R.win,r:.08,m:.14},.014,1,3);P(D,.74,.92,-.75,.75,{R:mtIn(A.R.yt,.03,.1)},.012,1,1);P(D,2.9,3.1,-.55,.55,{R:A.R.sled,r:.12,e:.45},.014,1,1)}
    /* the skirt: panel seams, the truck's cover with its slots */
    P(F,.56,.572,zb,cab?zf-1.6:h-.12,{c:0x7f8588,r:.6},.008,cab?6:1,1);const bz=cab?.2:0;for(const q of[-1.35,1.35])P(F,BOT+.03,1.02,bz+q-.006,bz+q+.006,{c:0x7f8588,r:.6},.008,1,1);for(let k=0;k<7;k++)P(F,.36,.5,bz-1.02+k*.32,bz-.86+k*.32,{c:0x2f3437,r:.6},.009,1,1);P(F,.985,.997,bz-1.35,bz+1.35,{c:0x7f8588,r:.6},.008,1,1);
    g.box(.05,.05,(cab?zf-2.2:h-.12)-zb,{c:0xa9afb2,r:.5,m:.2,at:[sx*(mtSide(RG,3.3)-.01),3.3,((cab?zf-2.2:h-.12)+zb)/2]})}
  /* the bellows: a rubber concertina in a dark frame */
  for(const s of cab?[-1]:[-1,1]){const R=[];for(let k=0;k<=10;k++){const o=k%2?0:.09;R.push({z:s*(h-.12+k*.032),w:2.46-o*2,h:2.98-o*2,yc:1.83,e:9})}if(s<0)R.reverse();g.add(loftP(R,28,()=>[lin(0x2a2d30),.85,.02,0],true,true));
    g.add(loftP([{z:s*(h-.15)-.03,w:2.56,h:3.06,yc:1.83,e:10},{z:s*(h-.15)+.03,w:2.56,h:3.06,yc:1.83,e:10}],28,()=>[lin(0x1b1e20),.5,.1,0],true,true))}
  /* the roof: long fairings with louvres; the pantograph on the middle section */
  const fair=(a,b,w,H)=>{g.add(loftP([{z:a,w:w-.4,h:H*.5,yc:TOP+.02,e:5},{z:a+.3,w,h:H*2-.1,yc:TOP,e:6},{z:b-.45,w,h:H*2-.1,yc:TOP,e:6},{z:b,w:w-.5,h:H*.4,yc:TOP,e:5}],28,()=>[lin(0xc6cbcd),.4,.12,0],true,true));for(const s of[-1,1])for(let z=a+.9;z<b-.8;z+=1.25)decal(D,[s*(w/2+.004),TOP+H*.42,z],[0,0,-s],[0,1,0],.95,H*.5,A.R.grl,{r:.45,m:.2});for(let z=a+.9;z<b-.6;z+=1.25)F.box(w-.3,.012,.02,{c:0x868c8f,r:.5,at:[0,TOP+H-.045,z+.62]})};
  if(cab){fair(zb+.15,zf-2.5,2.05,.36);for(const z of[-1.5,-.2]){g.cyl(.3,.3,.02,20,{c:0x2b2f32,r:.6,at:[0,TOP+.315,z]});for(let k=0;k<3;k++)F.add(torP(.09+k*.09,.008,20,4),{c:0x868c8f,r:.4,m:.6,at:[0,TOP+.33,z]})}
    mtFace(D,ringD,zf,1.25,.3,3.12,A.R.face,dE,{r:.12,m:.08},28,40);
    /* the destination along the top of the glass */
    {const p=[],u=[],i=[],R=A.R.led,NU=10,NV=3;for(let a=0;a<=NV;a++)for(let b=0;b<=NU;b++){const y=2.79+.22*a/NV,x=-.82+1.64*b/NU;p.push(x,y+.012,zf-mtDepth(ringD,x,y)+.022);u.push(R[0]+(R[2]-R[0])*b/NU,R[1]+(R[3]-R[1])*a/NV)}for(let a=0;a<NV;a++)for(let b=0;b<NU;b++){const k=a*(NU+1)+b;i.push(k,k+1,k+NU+2,k,k+NU+2,k+NU+1)}D.add({p,n:computeNormals(p,i),u,i},{c:[1,1,1],r:.12,e:.55})}
    const on=(x,y,l)=>[x,y,zf-mtDepth(ringD,x,y)+l];for(const s of[-1,1]){for(const[x,y,r,c,e]of[[.52,.76,.05,0xfffbec,.8],[.66,.78,.05,0xfffbec,.8],[.8,.81,.035,0xffa41c,.3]])g.add(sphP(r,12,8),{c,e,r:.08,s:[1,.8,.6],at:on(s*x,y,.012)});g.tube(on(s*.44,.845,.02),on(s*.98,.94,.02),.011,.011,{c:0xf4fbff,e:.8,r:.1},6);v.lamps.push([...on(s*.59,.77,.06),.09])}
    const K={c:0x131517,r:.55,m:.2};g.cz(.035,.05,{...K,at:on(0,1.13,.03)},10);g.tube(on(0,1.13,.05),on(-.36,1.75,.05),.016,.012,K,6);g.tube(on(-.36,1.3,.03),on(-.38,2.3,.03),.011,.011,K,5);
    mtWrap(g,ringD,zf,.3,.44,1.2,.03,{c:0x4a4f53,r:.55,m:.1,t:.05},12);F.box(.1,.05,.06,{c:0x2a2d30,r:.5,at:[0,3.2,zf-1.33]})}
  else{fair(zb+.15,-.95,2.05,.3);fair(.95,h-.27,2.05,.3);g.box(1.5,.05,1.8,{c:0x9da3a6,r:.6,at:[0,TOP+.005,0]});mtArm(v,0,TOP+.02)}
  const bz=cab?.2:0;g.box(1.9,.2,2.6,{c:0x24272a,r:.7,at:[0,.34,bz]});wheels(v,[bz-.9,bz+.9],.31,0,false);I.box(Wd-.2,.04,len-.4,{c:0x3e4246,r:.8,at:[0,.36,0]});
  if(cab)v.cab=[0,1.95,h-1.75];v.kind=kind==='mid'?'gmid':'gclass';return v}
function buildGClass(){return gModule('front')}
