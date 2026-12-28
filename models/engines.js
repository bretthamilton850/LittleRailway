'use strict';
/* Detailed locomotives based on LNER A3 4472 Flying Scotsman, EMD FT 103 and the Sydney Trains A set (Waratah).
   Local frame: +z forward, +x = left side, y up from rail top. Painted details (name plates, grilles, numbers)
   come from a per-engine texture atlas drawn on a canvas. */

/* ---------- shape helpers ---------- */
function latheP(prof,seg=24){const p=[],i=[];const m=prof.length;
  for(let j=0;j<m;j++)for(let k=0;k<seg;k++){const a=k/seg*6.28318;p.push(Math.sin(a)*prof[j][0],prof[j][1],Math.cos(a)*prof[j][0])}
  for(let j=0;j<m-1;j++)for(let k=0;k<seg;k++){const a=j*seg+k,b=j*seg+(k+1)%seg,c=a+seg,d=b+seg;i.push(a,b,c,b,d,c)}
  return{p,n:computeNormals(p,i),i}}
GB.prototype.lathe=function(prof,o,seg){return this.add(latheP(prof,seg),o)};
/* splasher: the part of a cylinder (axis x, centre cy/cz, radius r) above height y0, between x0 and x1 */
function splasherP(r,cy,cz,y0,x0,x1,seg=18){const th=Math.acos(clamp((y0-cy)/r,-1,1));const pts=[];for(let k=0;k<=seg;k++){const t=-th+2*th*k/seg;pts.push([cy+r*Math.cos(t),cz+r*Math.sin(t)])}
  const sp=[],si=[];pts.forEach(([y,z])=>sp.push(x0,y,z,x1,y,z));for(let k=0;k<seg;k++){const a=k*2,b=a+1,c=a+2,d=a+3;si.push(a,c,b,b,c,d)}
  const cap=(x,front)=>{const p=[x,y0,cz],i=[];pts.forEach(([y,z])=>p.push(x,y,z));for(let k=0;k<seg;k++){if(front)i.push(0,k+1,k+2);else i.push(0,k+2,k+1)}return{p,n:computeNormals(p,i),i}};
  return[{p:sp,n:computeNormals(sp,si),i:si},cap(x1,true),cap(x0,false)]}
/* flat square panel (side w, thickness t) with a round hole of radius r, facing +z */
function holeP(w,r,t,seg=24){const p=[],n=[],i=[];const h=w/2;
  for(const[zf,nz]of[[t/2,1],[-t/2,-1]]){const b=p.length/3;for(let k=0;k<seg;k++){const a=k/seg*6.28318,c=Math.cos(a),s=Math.sin(a),q=h/Math.max(Math.abs(c),Math.abs(s));p.push(c*r,s*r,zf,c*q,s*q,zf);n.push(0,0,nz,0,0,nz)}
    for(let k=0;k<seg;k++){const I=b+k*2,O=I+1,I2=b+((k+1)%seg)*2,O2=I2+1;if(nz>0)i.push(I,O,I2,O,O2,I2);else i.push(I,I2,O,O,I2,O2)}}
  const b=p.length/3;for(let k=0;k<seg;k++){const a=k/seg*6.28318,c=Math.cos(a),s=Math.sin(a);p.push(c*r,s*r,t/2,c*r,s*r,-t/2);n.push(-c,-s,0,-c,-s,0)}
  for(let k=0;k<seg;k++){const a=b+k*2,c2=b+((k+1)%seg)*2;i.push(a,a+1,c2,a+1,c2+1,c2)}return{p,n,i}}
function atlas(regions){const K=2,S=1024*K,C=document.createElement('canvas');C.width=C.height=S;const x=C.getContext('2d');let px=0,py=0,rh=0;const R={};
  for(const k in regions){const[w0,h0,f]=regions[k];const w=w0*K,h=h0*K;if(px+w>S){px=0;py+=rh;rh=0}if(py+h>S+8)console.error('atlas overflow at '+k);x.save();x.translate(px,py);x.beginPath();x.rect(0,0,w,h);x.clip();x.scale(K,K);f(x,w0,h0);x.restore();
    R[k]=[(px+.5)/S,1-(py+h-.5)/S,(px+w-.5)/S,1-(py+.5)/S];px+=w+8;rh=Math.max(rh,h+8)}return{tex:makeTex(C),R}}
function decal(g,c,U,V,su,sv,rect,o={}){const p=[],u=[];const N=nrm3(cross3(U,V));const off=sc3(N,.004);
  [[-1,-1,rect[0],rect[1]],[1,-1,rect[2],rect[1]],[1,1,rect[2],rect[3]],[-1,1,rect[0],rect[3]]].forEach(([a,b,uu,vv])=>{p.push(...add3(add3(c,off),add3(sc3(U,a*su/2),sc3(V,b*sv/2))));u.push(uu,vv)});
  g.add({p,n:[...N,...N,...N,...N],u,i:[0,1,2,0,2,3]},Object.assign({c:[1,1,1],r:.45},o))}
function sideDecals(g,x,y,z,su,sv,rect,o){for(const s of[1,-1])decal(g,[s*x,y,z],[0,0,-s],[0,1,0],su,sv,rect,o)}
function railP(g,pts,r,o){for(let k=0;k<pts.length-1;k++)g.tube(pts[k],pts[k+1],r,r,o,6)}
function plateText(x,w,h,bg,fg,txt,size,border){x.fillStyle=bg;x.fillRect(0,0,w,h);if(border){x.strokeStyle=border;x.lineWidth=Math.max(4,h*.08);x.strokeRect(x.lineWidth/2,x.lineWidth/2,w-x.lineWidth,h-x.lineWidth)}
  x.fillStyle=fg;x.font=`700 ${size}px Fredoka, Arial, sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+size*.06)}
const brassFill=(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#f1d27a');gr.addColorStop(.5,'#b8892e');gr.addColorStop(1,'#e3be5c');return gr};
const louvres=(x,w,h,base,dark,n)=>{x.fillStyle=base;x.fillRect(0,0,w,h);for(let k=0;k<n;k++){const y=(k+.5)*h/n;x.fillStyle=dark;x.fillRect(4,y-h/n*.32,w-8,h/n*.42);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(4,y+h/n*.12,w-8,h/n*.1)}x.strokeStyle=dark;x.lineWidth=3;x.strokeRect(1.5,1.5,w-3,h-3)};
const mesh=(x,w,h,base,line,step)=>{x.fillStyle=base;x.fillRect(0,0,w,h);x.strokeStyle=line;x.lineWidth=1.5;for(let a=0;a<w+h;a+=step){x.beginPath();x.moveTo(a,0);x.lineTo(a-h,h);x.stroke();x.beginPath();x.moveTo(a-h,0);x.lineTo(a,h);x.stroke()}x.lineWidth=4;x.strokeRect(2,2,w-4,h-4)};
function panelLines(D,x,y,z,w,h,R,o){sideDecals(D,x,y+h/2,z,w,.025,R,o);sideDecals(D,x,y-h/2,z,w,.025,R,o);sideDecals(D,x,y,z+w/2,.025,h,R,o);sideDecals(D,x,y,z-w/2,.025,h,R,o)}

/* ---------- profile lofts: cross-sections from an inside test, so bodies can have flat sides and curved roofs ---------- */
const SHAPES={
  carbody:(x,y)=>y>=0&&y<=1&&(y<=.62?Math.abs(x)<=1:x*x+((y-.62)/.38)**2<=1),
  hood:(x,y)=>y>=0&&y<=1&&Math.abs(x)<=1&&(Math.abs(x)<=.88||y<=.95||((Math.abs(x)-.88)/.12)**2+((y-.95)/.05)**2<=1),   // square, small rounded corners (the DDA40X's long hood)
  round:(x,y)=>Math.abs(x)**2.6+Math.abs((y-.5)/.5)**2.6<=1,
  circ:(x,y)=>x*x+((y-.5)/.5)**2<=1,
  hoodr:(x,y)=>y>=0&&y<=1&&(y<=.45?Math.abs(x)<=1:x*x+((y-.45)/.55)**2<=1),
  re4:(x,y)=>y>=0&&y<=1&&Math.abs(x)<=(y<=.8?1:(1-.13*(y-.8)/.2)*(y>.93?Math.sqrt(Math.max(0,1-((y-.93)/.07)**2)):1)),
  hstep:(x,y)=>y>=0&&y<=1&&(y<=.45?Math.abs(x)<=1:(x/.8)**2+((y-.45)/.55)**2<=1),
  dd:(x,y)=>{if(y<0||y>1)return false;const hw=y<.86?1-.07*Math.max(0,y-.12)/.74:.93*Math.sqrt(Math.max(0,1-((y-.86)/.14)**2));return Math.abs(x)<=hw},
  coach:(x,y)=>{if(y<0||y>1)return false;const hw=y<.8?1-.04*Math.max(0,y-.45):.986*Math.sqrt(Math.max(0,1-((y-.8)/.2)**2));return Math.abs(x)<=hw},
  clere:(x,y)=>y>=0&&((y<=.9&&((y<=.76&&Math.abs(x)<=1)||x*x+((y-.76)/.16)**2<=1))||(y>.88&&y<=1&&Math.abs(x)<=.44))};
function rayR(f,th){const c=[0,.45],d=[Math.cos(th),Math.sin(th)];let t=0;while(t<3&&f(c[0]+d[0]*t,c[1]+d[1]*t))t+=.02;let a=Math.max(0,t-.02),b=t;for(let k=0;k<14;k++){const m=(a+b)/2;if(f(c[0]+d[0]*m,c[1]+d[1]*m))a=m;else b=m}return a}
/* rings: {z,w,bot,top,shape,round,...} ; colF(point,ring)->[linCol,rough,metal,emis] */
function profLoftP(rings,N,colF,capS,capE){const p=[],c=[],m=[],i=[];const cache={};
  const pt=(rg,k)=>{const th=k/N*6.28318;const key=(rg.shape||'carbody')+'|'+k;if(cache[key]===undefined)cache[key]=rayR(SHAPES[rg.shape||'carbody'],th);
    let r=cache[key];if(rg.round){const kk='round|'+k;if(cache[kk]===undefined)cache[kk]=rayR(SHAPES.round,th);r=lerp(r,cache[kk],rg.round)}
    const x=Math.cos(th)*r,y=.45+Math.sin(th)*r;return[x*rg.w/2,rg.bot+y*(rg.top-rg.bot),rg.z]};
  const push=(q,rg)=>{p.push(...q);const r=colF(q,rg);c.push(...r[0]);m.push(r[1],r[2],r[3])};
  rings.forEach(rg=>{for(let k=0;k<N;k++)push(pt(rg,k),rg)});
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<N;j++){const a=k*N+j,b=k*N+(j+1)%N,cc=(k+1)*N+j,d=(k+1)*N+(j+1)%N;i.push(a,b,cc,b,d,cc)}
  const cap=(k,front)=>{const rg=rings[k];const b=p.length/3;push([0,rg.bot+.45*(rg.top-rg.bot),rg.z],rg);for(let j=0;j<N;j++)push(pt(rg,j),rg);for(let j=0;j<N;j++){const x=b+1+j,y=b+1+(j+1)%N;if(front)i.push(b,x,y);else i.push(b,y,x)}};
  if(capS)cap(0,false);if(capE)cap(rings.length-1,true);return{p,n:computeNormals(p,i),c,m,i}}
const LNER_LINE=(x,w,h)=>{x.fillStyle='#f4f2ea';x.fillRect(0,0,w,h);x.fillStyle='#111';x.fillRect(0,h*.22,w,h*.56)};
/* BR express passenger lining: orange, black, orange */
const BR_LINE=(x,w,h)=>{x.fillStyle='#e0892c';x.fillRect(0,0,w,h);x.fillStyle='#111';x.fillRect(0,h*.22,w,h*.56)};
/* the later BR emblem: a lion over a wheel, between two red and cream panels */
/* the tender's crest: a gold lion striding over a spoked wheel on a red bar, drawn on a 256 by 200 grid. The lion faces
   left: a ragged mane round a pale face with a square muzzle, one forepaw raised, the tail curled up to its tuft */
function brCrest(x,w,h,bg){x.save();x.fillStyle=bg;x.fillRect(0,0,w,h);x.scale(w/256,h/200);x.lineJoin='round';x.lineCap='round';
  const CR='#efe2b0',RD='#b8231c',GO='#e6b84a',DK='#8a5a16',MA='#b87a22',cx=128,cy=146,r=43;
  x.fillStyle=RD;x.fillRect(22,132,212,28);x.strokeStyle=CR;x.lineWidth=3;x.strokeRect(22,132,212,28);
  x.fillStyle=CR;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.fillStyle=RD;x.beginPath();x.arc(cx,cy,r*.82,0,7);x.fill();
  x.lineWidth=4;for(let k=0;k<8;k++){const t=k/8*Math.PI*2;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(t)*r*.82,cy+Math.sin(t)*r*.82);x.stroke()}x.fillStyle=CR;x.beginPath();x.arc(cx,cy,8,0,7);x.fill();
  const shape=(f,fill)=>{x.beginPath();f();x.closePath();x.fillStyle=fill;x.fill();x.strokeStyle=DK;x.lineWidth=1.8;x.stroke()};
  const leg=(pts,w0,fill)=>{for(const[c,l]of[[DK,w0+3.4],[fill,w0]]){x.strokeStyle=c;x.lineWidth=l;x.beginPath();x.moveTo(...pts[0]);for(let k=1;k<pts.length;k++)x.lineTo(...pts[k]);x.stroke()}};
  // the tail, the far legs (darker), the body, the near legs
  for(const[c,l]of[[DK,8],[GO,4.6]]){x.strokeStyle=c;x.lineWidth=l;x.beginPath();x.moveTo(176,56);x.bezierCurveTo(206,62,214,40,200,26);x.stroke()}
  shape(()=>{x.moveTo(203,31);x.bezierCurveTo(192,28,184,18,188,4);x.bezierCurveTo(193,11,197,8,199,2);x.bezierCurveTo(203,9,206,8,211,6);x.bezierCurveTo(212,16,212,26,203,31)},MA);
  leg([[156,66],[150,80],[156,91],[149,98]],9,MA);leg([[112,68],[118,82],[116,97],[109,98]],8,MA);
  shape(()=>{x.moveTo(92,46);x.bezierCurveTo(108,36,132,46,150,42);x.bezierCurveTo(172,37,186,50,182,66);x.bezierCurveTo(179,78,164,78,154,70);x.bezierCurveTo(138,72,126,74,114,80);x.bezierCurveTo(98,84,86,68,92,46)},GO);
  leg([[171,64],[168,79],[176,89],[169,98],[163,98]],10,GO);x.fillStyle=GO;x.beginPath();x.ellipse(168,60,12,15,.1,0,7);x.fill();
  leg([[100,72],[86,80],[70,74],[62,80]],9,GO);
  // claws, the haunch
  x.strokeStyle=DK;x.lineWidth=1.6;for(const[a,b]of[[59,77],[62,84],[159,101],[163,102],[105,101],[109,102]]){x.beginPath();x.moveTo(a,b);x.lineTo(a-3,b+2.5);x.stroke()}
  x.beginPath();x.arc(166,60,14,2.2,4.3);x.stroke();
  // the mane: two rings of locks, then the ear, the face in profile, the eye, nose and mouth
  const locks=(mx,my,ra,rb,n,fill)=>shape(()=>{for(let k=0;k<n*2;k++){const t=k/(n*2)*Math.PI*2+.15,q=k%2?ra:rb;x[k?'lineTo':'moveTo'](mx+Math.cos(t+(k%2?0:.12))*q,my+Math.sin(t+(k%2?0:.12))*q*1.08)}},fill);
  locks(92,46,23,31,13,MA);locks(88,43,16,23,11,'#d39a32');
  shape(()=>{x.moveTo(90,28);x.lineTo(97,19);x.lineTo(101,31)},GO);
  shape(()=>{x.moveTo(94,30);x.bezierCurveTo(86,24,77,26,74,33);x.lineTo(61,38);x.bezierCurveTo(56,40,57,46,61,47);x.lineTo(60,53);x.bezierCurveTo(64,59,74,59,80,57);x.bezierCurveTo(94,56,100,42,94,30)},GO);
  x.fillStyle='#2a1a08';x.beginPath();x.ellipse(61,41,4.2,3,.4,0,7);x.fill();x.beginPath();x.arc(77,36.5,2.4,0,7);x.fill();x.strokeStyle='#2a1a08';x.lineWidth=2;x.beginPath();x.moveTo(61,47.5);x.quadraticCurveTo(69,51,75,47);x.stroke();x.beginPath();x.moveTo(72,32);x.lineTo(80,31);x.stroke();x.restore()}
function goldText(x,w,h,bg,txt,size,font){x.fillStyle=bg;x.fillRect(0,0,w,h);x.font=`700 ${size}px ${font||'Georgia, "Times New Roman", serif'}`;x.textAlign='center';x.textBaseline='middle';
  x.fillStyle='#7a1a14';x.fillText(txt,w/2+size*.05,h/2+size*.08);x.fillStyle=brassFill(x,w,h);x.fillText(txt,w/2,h/2)}

/* ---------- LNER A3 Flying Scotsman (4-6-2), as BR No. 60103 ---------- */
function buildSteam(){const v=newV(13.4,4.1),g=v.g,G=v.gl,D=v.dc;
  /* as preserved and photographed: BR No. 60103 in Brunswick green with orange and black lining, German-style smoke
     deflectors and the double Kylchap chimney */
  const AG=0x2f5e38,BK=0x151617,RD=0x9a2318,ST=0x8d9297,BR=0xb8923a,CU=0xb4683a;
  const P={c:AG,r:.26,m:.25},K={c:BK,r:.5,m:.35},S={c:ST,r:.28,m:.9},B={c:BR,r:.22,m:.95},C={c:CU,r:.28,m:.95},RM={c:RD,r:.4,m:.2},W={c:0xf2f0e8,r:.4,m:.1};
  const A=atlas({
    name:[640,90,(x,w,h)=>{x.fillStyle=brassFill(x,w,h);x.fillRect(0,0,w,h);x.fillStyle='#141414';x.fillRect(8,8,w-16,h-16);x.fillStyle=brassFill(x,w,h);x.font='700 50px Georgia, "Times New Roman", serif';x.textAlign='center';x.textBaseline='middle';x.fillText('FLYING SCOTSMAN',w/2,h/2+3)}],
    line:[32,32,BR_LINE],
    num:[256,110,(x,w,h)=>{x.fillStyle=linCss(0x2f5e38);x.fillRect(0,0,w,h);x.fillStyle='#efe6c8';x.font='700 84px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('60103',w/2,h/2+4)}],
    beam:[128,64,(x,w,h)=>{x.fillStyle='#9a2318';x.fillRect(0,0,w,h);x.fillStyle='#f2eee4';x.font='700 40px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('A3',w/2,h/2+2)}],
    plate:[220,90,(x,w,h)=>{x.fillStyle='#111';x.fillRect(0,0,w,h);x.strokeStyle='#d8d4c8';x.lineWidth=5;x.strokeRect(5,5,w-10,h-10);x.fillStyle='#e8e4d8';x.font='700 56px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('60103',w/2,h/2+3)}],
    shed:[64,40,(x,w,h)=>{x.fillStyle='#111';x.fillRect(0,0,w,h);x.fillStyle='#e8e4d8';x.font='700 24px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('34A',w/2,h/2+2)}],
    hole:[64,40,(x,w,h)=>{x.fillStyle='#151617';x.fillRect(0,0,w,h);x.fillStyle='#050505';x.beginPath();x.ellipse(w/2,h/2,w*.4,h*.32,0,0,7);x.fill()}]});
  v.atlas=A.tex;const rp=1.66,top=3.76;
  /* frames and running plate (dips down in front over the cylinders) */
  for(const sx of[-1,1])g.box(.05,1.0,12.4,{...K,at:[sx*.58,1.05,.1]});g.box(1.1,.3,12.4,{...K,at:[0,.85,.1]});
  g.box(2.76,.06,7.9,{...K,at:[0,rp,.0]});
  const curve=[[3.95,rp],[4.3,rp-.04],[4.6,rp-.16],[4.85,rp-.32],[5.05,1.32],[6.55,1.32]];
  for(let k=0;k<curve.length-1;k++){const[a,ya]=curve[k],[b,yb]=curve[k+1];const L=Math.hypot(b-a,yb-ya);g.box(2.76,.06,L+.02,{...K,rot:[-Math.atan2(yb-ya,b-a),0,0],at:[0,(ya+yb)/2,(a+b)/2]});
    for(const sx of[-1,1])g.box(.05,.24,L+.02,{...K,rot:[-Math.atan2(yb-ya,b-a),0,0],at:[sx*1.37,(ya+yb)/2-.12,(a+b)/2]})}
  for(const sx of[-1,1])g.box(.05,.24,7.9,{...K,at:[sx*1.37,rp-.12,0]});
  /* buffer beam, buffers, coupling, lamps */
  g.box(2.76,.52,.16,{...RM,at:[0,1.12,6.6]});decal(D,[-1.0,1.12,6.685],[1,0,0],[0,1,0],.32,.16,A.R.beam);
  for(const x of[-.88,.88])g.lathe([[0,0],[.1,0],[.1,.24],[.065,.26],[.065,.46],[.21,.47],[.22,.52],[.17,.54],[0,.55]],{...K,rot:[PI/2,0,0],at:[x,1.12,6.68]},16);
  g.box(.08,.28,.3,{...S,at:[0,1.05,6.8]});for(let k=0;k<3;k++)g.add(torP(.06,.015,10,5),{...S,rot:[0,0,k%2?PI/2:0],at:[0,.85-k*.1,6.93]});
  for(const x of[-.8,0,.8]){const y=x?1.42:2.05,z=x?6.35:5.55;g.lathe([[.13,0],[.13,.26],[.09,.3],[.02,.34],[0,.36]],{...W,at:[x,y,z]},14);g.cz(.075,.03,{c:0xfff3c4,e:.5,r:.1,at:[x,y+.13,z+.13]},12);if(x)v.lamps.push([x,y+.13,z+.16,.08])}
  /* smokebox, door, chimney */
  const sy=top-.9;g.cz(.9,1.75,{...K,r:.65,at:[0,sy,4.45]},40);g.box(1.3,1.0,1.5,{...K,r:.7,at:[0,1.7,4.6]});
  g.lathe([[.84,0],[.82,.05],[.7,.1],[.38,.135],[0,.145]],{...K,r:.6,rot:[PI/2,0,0],at:[0,sy,5.32]},40);
  for(const dy of[.34,-.34])g.box(1.25,.05,.03,{...S,at:[0,sy+dy,5.42]});decal(D,[0,sy+.47,5.47],[1,0,0],[0,1,0],.46,.19,A.R.plate);decal(D,[0,sy-.62,5.43],[1,0,0],[0,1,0],.16,.1,A.R.shed);g.cz(.03,.26,{...S,at:[0,sy,5.52]},8);g.box(.34,.04,.04,{...S,at:[0,sy,5.62]});
  for(const sx of[-1,1])railP(g,[[sx*.6,sy+.58,5.3],[sx*.25,sy+.78,5.35],[-sx*.0,sy+.8,5.36]],.016,S);
  /* double Kylchap chimney: two liners in one oval casing, lipped top */
  for(const dz of[-.24,.24])g.lathe([[.3,0],[.26,.05],[.23,.14],[.22,.3],[.24,.36],[.29,.4],[.3,.44],[.26,.46],[.2,.465]],{...K,r:.55,at:[0,top-.06,4.55+dz]},24);
  g.box(.44,.38,.48,{...K,r:.55,at:[0,top+.13,4.55]});g.box(.6,.06,.96,{...K,r:.5,at:[0,top+.33,4.55]});
  /* German-style smoke deflectors either side of the smokebox, with a hand hole */
  for(const sx of[-1,1]){const dx=sx*1.33;g.box(.035,1.55,2.05,{...K,r:.45,rot:[0,0,sx*-.06],at:[dx,rp+.78,4.45]});
    g.box(.035,.42,.5,{...K,r:.45,rot:[-.75,0,sx*-.06],at:[dx,rp+.12,5.62]});
    for(const yy of[rp+.25,rp+1.3])g.box(.05,.05,.05,{...K,at:[dx-sx*.12,yy,4.0]});decal(D,[dx+sx*.025,rp+1.15,3.65],[0,0,-sx],[0,1,0],.28,.16,A.R.hole)}
  /* taper boiler with black-and-white lined bands, banjo dome, handrails, washout plugs */
  const pl=lin(AG);const bring=(z,r)=>({z,w:r*2,bot:top-2*r,top,shape:'round',round:1});
  const bodyR=[bring(-2.05,.98),bring(.6,.96),bring(3.58,.88)];const rr=z=>z<.6?.98-(.02*(z+2.05)/2.65):.96-(.08*(z-.6)/2.98);
  g.add(profLoftP(bodyR,48,()=>[pl,.26,.25,0],false,false));
  for(const z of[-1.5,-.2,1.1,2.4]){const r=rr(z);const yc=top-r;g.add(cylP(r+.012,r+.012,.07,40,false),{...K,rot:[PI/2,0,0],at:[0,yc,z]});for(const dz of[-.045,.045])g.add(cylP(r+.014,r+.014,.012,40,false),{c:0xe0892c,r:.4,rot:[PI/2,0,0],at:[0,yc,z+dz]})}
  g.lathe([[.5,0],[.48,.06],[.42,.15],[.3,.23],[0,.26]],{...P,s:[1,1,2.4],at:[0,top-.08,1.0]},28);
  for(const sx of[-1,1]){const hx=sx*.76,hy=top-.36;railP(g,[[hx,hy,3.3],[hx,hy-.04,-1.9]],.018,S);for(const z of[3.1,1.8,.5,-.8,-1.8])g.tube([sx*.62,hy-.08,z],[hx,hy,z],.013,.013,S,5);
    railP(g,[[sx*.9,1.95,-3.5],[sx*.97,2.3,-2.0],[sx*.93,2.25,2.9],[sx*.7,2.0,3.7]],.035,C)}
  /* round-top firebox over the trailing wheels, Ross pop safety valves, whistle */
  const fbs=z=>({z,w:2.2,bot:1.95,top:top-.02,shape:'round',round:.75});g.add(profLoftP([fbs(-4.05),fbs(-2.05)],48,()=>[pl,.26,.25,0],false,false));
  for(const x of[-.22,.22])g.lathe([[.1,0],[.1,.18],[.13,.2],[.13,.26],[0,.28]],{...B,at:[x,top-.06,-2.5]},14);g.lathe([[.05,0],[.05,.3],[.08,.32],[.08,.5],[0,.52]],{...B,at:[-.35,top-.1,-3.7]},12);
  /* cylinders, valve gear guides */
  for(const sx of[-1,1]){g.cz(.43,1.3,{...P,at:[sx*1.26,1.1,4.55]},28);g.lathe([[.45,0],[.43,.06],[.3,.1],[0,.12]],{...S,rot:[PI/2,0,0],at:[sx*1.26,1.1,5.2]},20);g.lathe([[.45,0],[.43,.06],[0,.08]],{...S,rot:[-PI/2,0,0],at:[sx*1.26,1.1,3.9]},20);
    for(const dy of[.17,-.17])g.box(.05,.05,1.2,{...S,at:[sx*1.26,1.1+dy,3.3]});g.box(.07,.55,.07,{...K,at:[sx*1.26,1.1,2.68]});
    g.box(.08,.4,.16,{...K,at:[sx*1.15,1.55,1.05]})}
  /* splashers over the 80-inch driving wheels, with the nameplate on the middle one */
  const dz=[2.1,-.15,-2.4],dr=1.016;
  for(const z of dz)for(const sx of[-1,1]){for(const pr of splasherP(dr+.07,dr,z,rp,sx>0?.68:-.88,sx>0?.88:-.68))g.add(pr,P);for(const pr of splasherP(dr+.09,dr,z,rp,sx>0?.88:-.9,sx>0?.9:-.88))g.add(pr,K);
    g.box(.12,.45,.16,{...K,at:[sx*.72,.62,z-1.1]})}
  for(const sx of[-1,1])decal(D,[sx*.905,rp+.2,-.15],[0,0,-sx],[0,1,0],1.3,.18,A.R.name);
  /* cab: side windows, cut-out, arched roof, front windows beside the firebox */
  const c0=-4.0,c1=-6.45,cc=(c0+c1)/2,cl=c0-c1;g.box(2.66,.06,cl,{c:0x3e3328,r:.9,mode:2,at:[0,rp+.03,cc]});
  for(const sx of[-1,1]){g.box(.06,1.25,cl,{...P,at:[sx*1.37,rp+.63,cc]});g.box(.06,1.0,.25,{...P,at:[sx*1.37,3.45,c0-.12]});g.box(.06,1.0,.12,{...P,at:[sx*1.37,3.45,c0-.95]});g.box(.06,1.0,.2,{...P,at:[sx*1.37,3.45,c1+.1]});
    g.box(.06,.2,cl,{...P,at:[sx*1.37,4.03,cc]});G.box(.02,.75,.68,{c:0x203038,r:.05,m:.2,at:[sx*1.37,3.4,c0-.55]});
    for(const yy of[2.97,3.82])g.box(.07,.04,.72,{...K,at:[sx*1.37,yy,c0-.55]});
    panelLines(D,1.37+.026,rp+.6,cc,cl-.3,1.0,A.R.line);decal(D,[sx*1.397,rp+.55,cc],[0,0,-sx],[0,1,0],1.1,.47,A.R.num,{r:.26,m:.25});
    g.tube([sx*1.42,1.75,c1+.05],[sx*1.42,3.2,c1+.05],.02,.02,B,6);g.box(.5,.04,.25,{...K,at:[sx*1.2,1.05,c1+.2]});g.box(.5,.04,.25,{...K,at:[sx*1.2,.62,c1+.2]})}
  for(const sx of[-1,1]){g.box(.12,2.45,.06,{...P,at:[sx*1.31,2.9,c0]});G.box(.68,.48,.02,{c:0x203038,r:.05,m:.2,at:[sx*.9,3.68,c0]});g.box(.72,.05,.07,{...K,at:[sx*.9,3.94,c0]})}
  g.box(1.1,.62,.06,{...P,at:[0,3.85,c0]});g.box(2.7,1.7,.06,{...P,at:[0,rp+.85,c0]});g.box(2.7,.18,.06,{...P,at:[0,4.05,c0]});
  const kl=lin(BK);g.add(loftP([{z:c0+.1,w:3.0,h:.42,yc:4.12,e:2.6},{z:c1-.25,w:3.0,h:.42,yc:4.12,e:2.6}],44,()=>[kl,.5,.3,0],true,true));
  /* wheels and Walschaerts motion (the outside cylinders drive the middle axle) */
  wheels(v,dz,dr,AG,true);wheels(v,[5.25,3.75],.48,AG,true);wheels(v,[-4.95],.56,AG,true);for(const sx of[-1,1]){g.box(.1,.35,2.2,{...K,at:[sx*.5,.62,4.5]});g.box(.08,.4,.4,{...K,at:[sx*.95,.6,-4.95]})}
  const mk=(w,h,l,o)=>{const q=new GB();q.box(w,h,l,o);return q.mesh()};
  const crod=mk(.07,.15,4.75,S),conrod=mk(.085,.17,1,S),ecc=mk(.05,.08,1,S);const pg=new GB();pg.box(.06,.06,1.0,{c:0xb8bcc0,r:.2,m:1,at:[0,0,.45]});pg.box(.16,.32,.32,{c:0x6a6e73,r:.4,m:.8});const pist=pg.mesh();
  for(const sx of[-1,1])v.parts.push({m:crod,kind:'crod',side:sx},{m:conrod,kind:'conrod',side:sx},{m:pist,kind:'piston',side:sx},{m:ecc,kind:'ecc',side:sx});
  v.rod={px:.94,cx:1.26,cx2:1.1,ex:1.15,wy:dr,rc:.34,erc:.24,wz:-.15,wmid:-.15,cy:1.1,lr:3.4,link:[1.05,1.55]};
  /* cab interior */
  const it=v.it;const bz=c0-.06;it.cz(.95,.06,{c:0x2a2826,r:.55,m:.6,at:[0,top-.98,bz]},28);it.box(1.6,1.0,.08,{c:0x2a2826,r:.55,m:.6,at:[0,2.15,bz]});
  it.box(.62,.44,.05,{c:0x231d19,r:.5,m:.5,at:[0,2.2,bz-.06]});it.box(.5,.32,.04,{c:0xff7a20,e:6,r:.6,at:[0,2.2,bz-.09]});
  for(const x of[-.42,.42]){it.cz(.11,.08,{c:0xf4eee0,r:.35,e:.1,at:[x,3.2,bz-.08]},20);it.add(torP(.11,.022,20,6),{...B,rot:[PI/2,0,0],at:[x,3.2,bz-.12]});it.box(.012,.09,.01,{c:0x111111,at:[x,3.22,bz-.13],rot:[0,0,x*1.6]})}
  it.tube([.15,3.45,bz-.1],[.3,3.52,bz-.3],.025,.025,B);it.box(.04,.05,.18,{...B,at:[.33,3.53,bz-.36]});
  for(const x of[-.7,.7])it.tube([x,2.4,bz-.08],[x,3.4,bz-.08],.035,.035,C);it.tube([-.7,3.4,bz-.08],[.7,3.4,bz-.08],.03,.03,C);
  it.box(.5,.08,.5,{c:0x6b4a2f,r:.8,mode:2,at:[.85,2.35,cc-.3]});it.box(2.6,.04,2.5,{c:0x3a3530,r:.8,at:[0,4.05,cc]});
  a3Fine(v,{rp,top,sy,dr,dz,c0,c1});v.cab=[.9,3.72,-4.85];v.smoke=[0,top+.45,4.55];v.kind='steam';return v}

/* the A3's fine detail, drawn on Medium and High (v.fg), from photos of 60103: rivet rings and lamp irons on the
   smokebox, the reversing reach rod along the driver's side, lubricators and sandbox fillers on the running plate,
   sand pipes, brake shoes and hangers on the drivers, cylinder bands and drain cocks, clack valves and washout plugs,
   the injector and its pipes under the cab, front steps, the vacuum standpipe and screw coupling, the AWS battery box */
function a3Fine(v,o){const f=v.fg,{rp,top,sy,dr,dz,c0,c1}=o;const K={c:0x151617,r:.5,m:.35},K2={c:0x202123,r:.55,m:.3},S={c:0x8d9297,r:.28,m:.9},B={c:0xb8923a,r:.22,m:.95},CU={c:0xb4683a,r:.28,m:.95};
  for(const z of[3.66,5.24])for(let k=0;k<36;k++){const a=k/36*2*PI;f.cz(.022,.04,{...K,at:[Math.cos(a)*.915,sy+Math.sin(a)*.915,z]},5)}
  for(const[x,y,z]of[[0,top+.02,5.25],[-.75,1.82,6.5],[.75,1.82,6.5],[0,1.82,6.55]])f.box(.06,.14,.05,{...K,at:[x,y,z]});
  for(const sx of[-1,1]){
    // brake shoes and hangers on the coupled wheels
    for(const z of dz){f.box(.12,.4,.11,{...K2,rot:[.15,0,0],at:[sx*.72,dr*.95,z-dr-.06]});f.tube([sx*.72,dr+.2,z-dr-.05],[sx*.66,1.45,z-dr+.1],.022,.022,K,5)}
    // sand pipes ahead of the leading and middle drivers, sandbox fillers on the running plate
    for(const z of[dz[0],dz[1]]){f.tube([sx*.98,rp-.05,z+dr+.35],[sx*.8,.25,z+dr+.1],.016,.016,K,5);f.cyl(.05,.05,.06,8,{...K,at:[sx*1.1,rp+.06,z+dr+.35]})}
    // cylinder cladding bands, drain cocks
    for(const d of[-.4,.4])f.cz(.445,.04,{...K,at:[sx*1.26,1.1,4.55+d]},26);for(const d of[-.45,.45])f.tube([sx*1.26,.68,4.55+d],[sx*1.3,.42,4.62+d],.016,.016,S,5);
    // clack valves on the boiler and washout plugs on the firebox
    f.cyl(.06,.07,.14,10,{...B,at:[sx*.62,top-.14,3.1]});f.tube([sx*.62,top-.2,3.1],[sx*.86,2.3,3.0],.02,.02,CU,6);
    for(const z of[-3.8,-3.2,-2.6])for(const y of[2.5,3.1])f.cx(.035,.05,{...B,at:[sx*1.11,y,z]},8);
    // front steps under the smokebox and the cab steps' stirrups
    f.box(.36,.04,.24,{...K,at:[sx*1.25,.75,5.9]});f.tube([sx*1.32,.75,5.8],[sx*1.36,rp-.3,5.8],.018,.018,K,5);
    for(const y of[.62,1.05])f.tube([sx*1.42,y,c1+.06],[sx*1.42,y,c1+.34],.015,.015,K,5)}
  // the reversing reach rod: from the cab along the driver's side above the running plate to the reversing arm
  f.tube([1.3,2.05,c0-.1],[1.3,1.95,-1.2],.022,.022,K,6);f.tube([1.3,1.95,-1.2],[1.28,1.6,.3],.022,.022,K,6);f.box(.06,.3,.06,{...K,at:[1.28,1.48,.35]});
  // mechanical lubricators on the running plate in front of the splashers, the AWS battery box ahead of the cab
  for(const sx of[-1,1]){f.box(.26,.3,.42,{...K,at:[sx*1.14,rp+.18,3.35]});f.box(.27,.03,.43,{...S,at:[sx*1.14,rp+.34,3.35]});f.tube([sx*1.2,rp+.1,3.1],[sx*1.24,1.25,4.0],.012,.012,S,5)}
  f.box(.45,.35,.55,{...K,at:[-1.1,rp+.2,-3.55]});f.box(.47,.03,.57,{...K2,at:[-1.1,rp+.38,-3.55]});
  // the injector and its pipes under the cab on the fireman's side
  f.cz(.08,.35,{...B,at:[-1.0,1.0,-4.2]},10);f.tube([-1.0,1.0,-4.0],[-.95,1.4,-2.2],.03,.03,CU,6);f.tube([-1.0,1.0,-4.4],[-1.0,.7,-5.3],.03,.03,K,6);
  // the buffer beam: vacuum standpipe with its hose, the screw coupling's links, lamp brackets
  f.tube([.38,1.0,6.7],[.38,1.5,6.72],.035,.035,K,6);f.tube([.38,1.5,6.72],[.3,.85,6.95],.04,.04,K2,6);f.cyl(.06,.06,.05,8,{...S,at:[.3,.83,6.96]});
  f.box(.34,.07,.07,{...S,at:[0,.96,6.86]});for(const x of[-.82,.82])f.box(.07,.16,.05,{...K,at:[x,1.42,6.48]});
  // the cab: roof ventilator runners and a gutter, sunshade rails over the side windows
  for(const sx of[-1,1]){f.box(.05,.05,c0-c1,{...K,at:[sx*1.47,4.08,(c0+c1)/2]});f.box(.04,.04,.75,{...K,at:[sx*1.41,3.86,c0-.55]})}
  f.box(.06,.04,1.2,{...K,at:[-.28,4.36,(c0+c1)/2]});f.box(.06,.04,1.2,{...K,at:[.28,4.36,(c0+c1)/2]})}
/* the tender's fine detail: rivet rows, the ladder and grab rails at the back, steps, the water filler, coal rails,
   lamp irons, the vacuum hose, spring hangers on the axleboxes */
function a3TenderFine(v){const f=v.fg,K={c:0x151617,r:.5,m:.35},K2={c:0x202123,r:.55,m:.3},S={c:0x8d9297,r:.28,m:.9},B={c:0xb8923a,r:.22,m:.95};
  for(const sx of[-1,1]){for(const y of[1.42,3.2])for(let k=0;k<38;k++)f.cx(.016,.018,{...K2,at:[sx*1.36,y,-3.75+k*.2]},5);
    for(const z of[-3.8,3.6])for(let y=1.5;y<3.2;y+=.26)f.cx(.016,.018,{...K2,at:[sx*1.36,y,z]},5);
    f.box(.36,.04,.24,{...K,at:[sx*1.22,.78,3.55]});f.box(.36,.04,.24,{...K,at:[sx*1.22,.78,-3.65]});
    f.tube([sx*1.3,3.55,3.4],[sx*1.3,3.55,-3.4],.016,.016,K,5)}
  for(let k=0;k<6;k++)f.box(.42,.03,.03,{...S,at:[.95,1.55+k*.3,-3.97]});for(const x of[.75,1.15])f.tube([x,1.45,-3.97],[x,3.35,-3.97],.016,.016,S,5);
  f.cyl(.24,.24,.18,16,{...K,at:[0,3.5,-3.2]});f.cyl(.27,.27,.04,16,{...K2,at:[0,3.6,-3.2]});
  for(const x of[-.85,0,.85])f.box(.06,.14,.05,{...K,at:[x,1.45,-4.05]});f.tube([.38,1.0,-4.02],[.3,.85,-4.25],.04,.04,K2,6)}
/* LNER corridor tender: eight wheels, gangway at the back, lined panels and gold "L N E R" */
function buildTender(){const v=newV(8.0,2.85),g=v.g,G=v.gl,D=v.dc;const AG=0x2f5e38,BK=0x151617,RD=0x9a2318;const P={c:AG,r:.26,m:.25},K={c:BK,r:.5,m:.35},W={c:0xf2f0e8,r:.4};
  const A=atlas({line:[32,32,BR_LINE],crest:[512,400,(x,w,h)=>brCrest(x,w,h,linCss(0x2f5e38))]});v.atlas=A.tex;
  for(const sx of[-1,1]){g.box(.08,.55,7.6,{...K,at:[sx*1.02,.92,0]});for(const z of[-2.85,-.95,.95,2.85]){g.box(.24,.34,.38,{...K,at:[sx*1.08,.63,z]});g.box(.12,.09,1.2,{...K,at:[sx*1.08,.9,z]});for(const dz of[-.52,.52])g.box(.05,.3,.05,{...K,at:[sx*1.08,1.02,z+dz]})}}
  g.box(2.1,.16,7.6,{...K,at:[0,1.26,0]});g.box(2.7,1.9,7.5,{...P,at:[0,2.3,-.1]});
  for(const sx of[-1,1]){g.box(.05,.42,7.5,{...P,rot:[0,0,sx*-.3],at:[sx*1.38,3.42,-.1]});panelLines(D,1.35+.026,2.25,-.1,7.1,1.55,A.R.line);decal(D,[sx*1.376,2.35,-.1],[0,0,-sx],[0,1,0],1.15,.9,A.R.crest,{r:.26,m:.25})}
  const R=rng(5);g.add(sphP(1,14,8),{c:0x141416,r:.55,m:.15,s:[1.22,.42,1.75],at:[0,3.25,2.0]});g.box(2.5,.3,3.4,{c:0x18181a,r:.7,at:[0,3.25,2.0]});
  for(let k=0;k<170;k++){const a=R()*6.283,rr=Math.sqrt(R());const x=Math.cos(a)*rr*1.12,z=2.0+Math.sin(a)*rr*1.6;const y=3.25+.42*Math.sqrt(Math.max(0,1-rr*rr));const sz=.07+R()*.1;
    g.box(sz,sz*.8,sz*1.1,{c:R()<.5?0x0d0d0f:0x202024,r:.25+R()*.3,m:.25,rot:[R()*3,R()*3,R()*3],at:[x,y,z]})}
  g.box(2.6,.25,4.0,{...P,at:[0,3.3,-1.75]});g.box(.9,2.4,.35,{c:0x222222,r:.9,at:[-.55,2.55,-3.95]});g.box(.7,1.7,.05,{...P,at:[-.55,2.4,-3.86]});
  g.box(2.76,.52,.16,{...RM_(RD),at:[0,1.12,-3.95]});for(const x of[-.88,.88])g.lathe([[0,0],[.1,0],[.1,.24],[.065,.26],[.065,.46],[.21,.47],[.22,.52],[.17,.54],[0,.55]],{...K,rot:[-PI/2,0,0],at:[x,1.12,-4.02]},16);
  for(const x of[.55,.9])g.lathe([[.13,0],[.13,.26],[.09,.3],[.02,.34],[0,.36]],{...W,at:[x,3.1,-3.88]},14);
  for(const sx of[-1,1])g.tube([sx*1.38,1.4,-3.75],[sx*1.38,3.2,-3.75],.02,.02,{c:0xb8923a,r:.22,m:.95},6);
  wheels(v,[-2.85,-.95,.95,2.85],.635,AG,true);a3TenderFine(v);v.kind='tender';return v}
function RM_(c){return{c,r:.4,m:.2}}

/* ---------- EMD FT 103 A-unit (1939 demonstrator, Pullman green and imitation gold) ---------- */
function blomberg(v,z,r){const g=v.g,K={c:0x26282a,r:.65,m:.35},wb=2.74;for(const sx of[-1,1]){g.box(.22,.34,3.5,{...K,at:[sx*1.1,.98,z]});
    for(const dz of[-wb/2,wb/2]){g.box(.3,.44,.44,{...K,at:[sx*1.12,r,z+dz]});g.box(.06,.6,.08,{...K,at:[sx*1.24,.85,z+dz*1.25]})}
    for(const dz of[-.32,.32])for(const k of[0,1])g.cyl(.09,.09,.42,10,{c:0x3d4044,m:.5,r:.45,at:[sx*1.14,.88,z+dz+k*.14-.07]});
    g.box(.16,.1,1.6,{...K,at:[sx*1.2,.7,z]});g.lathe([[.15,0],[.15,.32],[0,.34]],{...K,rot:[0,0,sx*PI/2],at:[sx*1.2,1.02,z+.95]},10)}
  g.box(2.3,.36,.8,{...K,at:[0,1.05,z]});wheels(v,[z-wb/2,z+wb/2],r,0,false)}
/* ---------- EMD FT 103 (1939): the four-unit FT demonstrator that toured the US and sold the diesel to the freight
   railroads, as preserved: dark blue-black with a broad yellow band split by a black stripe, "ELECTRO-MOTIVE" on the
   side, the yellow wings sweeping up the bulldog nose to the GM shield, the round headlight on top of the nose, the
   number boards beside it, chrome bars round the bottom of the nose, portholes and louvres along the upper side. */
function buildDiesel(){const v=newV(14.8,4.35),g=v.g,G=v.gl,D=v.dc,F=v.fg;const NV=0x2b5a48,YL=0xe6b85a,WH=0xdcdcd4,LY=2.36,DG=0x16181f,BK=0x111216;const Nm={c:NV,r:.32,m:.2},Dm={c:DG,r:.6,m:.35},CH={c:0xd4d8dc,r:.18,m:.9};
  const nvs=linCss(NV),yls=linCss(YL),whs=linCss(WH);
  const A=atlas({
    side:[1024,96,(x,w,h)=>{const Y=yy=>(3.0-yy)/1.05*h;x.fillStyle=nvs;x.fillRect(0,0,w,h);x.fillStyle=whs;x.fillRect(0,Y(LY),w,h);x.fillStyle=yls;x.fillRect(0,Y(LY+.028),w,Y(LY-.028)-Y(LY+.028));
      x.fillStyle='#ffd27a';x.font=`700 ${Math.round(h*.42)}px Georgia, "Times New Roman", serif`;x.textBaseline='middle';x.textAlign='left';const txt='SOUTHERN',sp=h*.24;let tw=-sp;for(const ch of txt)tw+=x.measureText(ch).width+sp;let px=w*.5-tw/2;for(const ch of txt){x.fillText(ch,px,Y(2.66));px+=x.measureText(ch).width+sp}}],
    line:[256,8,(x,w,h)=>{x.fillStyle=yls;x.fillRect(0,0,w,h)}],
    grille:[256,96,(x,w,h)=>louvres(x,w,h,nvs,'#07080c',8)],
    fan:[128,128,(x,w,h)=>{x.fillStyle='#14161c';x.fillRect(0,0,w,h);x.strokeStyle='#4a4f58';x.lineWidth=3;for(let r=10;r<62;r+=8){x.beginPath();x.arc(64,64,r,0,6.3);x.stroke()}for(let a=0;a<6.28;a+=.52){x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}}],
    port:[128,128,(x,w,h)=>{x.fillStyle=nvs;x.fillRect(0,0,w,h);x.fillStyle='#9ca2a8';x.beginPath();x.arc(64,64,58,0,6.3);x.fill();x.fillStyle='#0c1014';x.beginPath();x.arc(64,64,47,0,6.3);x.fill();x.fillStyle='rgba(255,255,255,.22)';x.beginPath();x.ellipse(48,46,18,10,-.6,0,6.3);x.fill()}],
    cabwin:[192,128,(x,w,h)=>{x.fillStyle=nvs;x.fillRect(0,0,w,h);x.fillStyle='#b4b8bc';x.fillRect(8,10,w-16,h-20);x.fillStyle='#0f1418';x.fillRect(16,18,w/2-22,h-36);x.fillRect(w/2+6,18,w/2-22,h-36)}],
    /* the badge: a gold disc with a dogwood flower between two rings (our own: the railway's is a trade mark); the number under it */
    badge:[160,224,(x,w,h)=>{x.fillStyle=whs;x.fillRect(0,0,w,h);const c=w/2,cy=c,gr=nvs;const O=(r,f)=>{x.fillStyle=f;x.beginPath();x.arc(c,cy,r,0,6.3);x.fill()};O(78,gr);O(74,yls);O(56,gr);O(52,yls);x.fillStyle='#f4f2e8';x.strokeStyle=gr;x.lineWidth=3;for(let k=0;k<4;k++){x.save();x.translate(c,cy);x.rotate(k*PI/2+PI/4);x.beginPath();x.moveTo(0,-4);x.bezierCurveTo(-26,-14,-24,-44,-6,-44);x.quadraticCurveTo(0,-36,6,-44);x.bezierCurveTo(24,-44,26,-14,0,-4);x.fill();x.stroke();x.restore()}O(8,gr);
      for(let k=0;k<24;k++){const a=k/24*6.283;x.fillStyle=gr;x.beginPath();x.arc(c+Math.cos(a)*65,cy+Math.sin(a)*65,2.6,0,6.3);x.fill()}
      x.fillStyle='#17191a';x.fillRect(12,h-56,w-24,48);x.fillStyle='#e8e8e0';x.font='700 38px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('6100',c,h-31)}],
    nb:[192,64,(x,w,h)=>plateText(x,w,h,'#101114','#f4f4f0','6100',40)]});v.atlas=A.tex;
  const BOT=1.3,TOP=4.55,W=3.2,gl_=lin(0x0f171d),nv=lin(NV),yl=lin(YL),dk=lin(0x111216);
  const rings=[];for(const z of[-7.3,-7.0,0,4.5,4.55,4.6,4.65,4.7,4.75])rings.push({z,w:W,bot:BOT,top:TOP,shape:'carbody',round:z<-7.1?.25:0,t:-1});
  for(let k=1;k<=36;k++){const t=k/36;rings.push({z:4.75+t*.75,w:W*(1-.03*t),bot:BOT,top:TOP-(TOP-3.5)*t,shape:'carbody',round:.15*t,t:0,ws:t})}
  for(let k=1;k<=90;k++){const t=k/90;rings.push({z:5.5+t*1.65,w:W*(.97-.36*Math.pow(t,2.4)),bot:BOT-.18*t,top:3.5-1.25*Math.pow(t,1.9),shape:'carbody',round:.15+.85*t,t})}
  /* the paint, from a photo of Southern 4134: green over white, a gold line between them; on the nose the white covers the
     whole front, with a green lobe running forward from each side round the number board (its tip at zf), and a white point
     running back over the lobe to the cab */
  const wh=lin(WH),z0=5.3,zf=6.4,LU=3.02,cy=(LY+LU)/2,ry=(LU-LY)/2;const cap=z=>LU+.62*clamp((z-4.55)/.95,0,1)**1.5;
  const colF=(q,rg)=>{const hw=rg.w/2,xr=Math.abs(q[0])/hw,z=rg.z,y=q[1];
    if(rg.ws!==undefined&&rg.ws>.08&&rg.ws<.96&&y>3.62&&xr<.82&&Math.abs(q[0])>.05)return[gl_,.04,.3,0];
    if(y<BOT+.1)return[dk,.6,.2,0];const GR=[nv,.32,.2,0],WT=[wh,.36,.12,0];
    if(y<LY)return WT;if(z<=4.55)return GR;
    if(z<=z0?y<LU:xr>.5&&((z-z0)/(zf-z0))**2+((y-cy)/ry)**2<1)return GR;
    return rg.t>0||y<cap(z)?WT:GR};
  g.add(profLoftP(rings,300,colF,true,true));
  /* the gold line: along the side, round the lobe's tip and back over it to the cab, and round the white point */
  {const RG=z=>{let k=0;while(k<rings.length-2&&rings[k+1].z<z)k++;const a=rings[k],c=rings[k+1],u=clamp((z-a.z)/(c.z-a.z),0,1),m=p=>lerp(a[p],c[p],u);return{w:m('w'),bot:m('bot'),top:m('top'),shape:'carbody',round:lerp(a.round||0,c.round||0,u)}};
    const L=[];for(let k=0;k<=8;k++)L.push([4.7+(z0-4.7)*k/8,LY]);for(let k=1;k<28;k++){const a=-PI/2+PI*k/28;L.push([z0+(zf-z0)*Math.cos(a),cy+ry*Math.sin(a)])}for(let k=0;k<=8;k++)L.push([z0+(4.55-z0)*k/8,LU]);
    for(const sx of[1,-1])railP(g,L.map(([z,y])=>[sx*(ringSideX(RG(z),y)+.004),y,z]),.016,{c:YL,r:.35,m:.2})}
  /* the sides: the green and white with the lettering, portholes, louvres, cab window */
  for(const sx of[1,-1]){decal(D,[sx*1.6,2.475,-1.2],[0,0,-sx],[0,1,0],11.9,1.05,A.R.side,{r:.32,m:.2});
    for(const z of[-6.1,-4.9,-3.7,-2.5])decal(D,[sx*1.6,3.35,z],[0,0,-sx],[0,1,0],.66,.66,A.R.port,{r:.32,m:.2});
    for(const z of[-6.3,-4.45,-1.95,.6,2.5])decal(D,[sx*1.6,3.95,z],[0,0,-sx],[0,1,0],1.5,.42,A.R.grille,{r:.32,m:.2});
    decal(D,[sx*1.6,3.6,4.1],[0,0,-sx],[0,1,0],1.05,.7,A.R.cabwin,{r:.32,m:.2});
    g.tube([sx*1.62,1.4,5.0],[sx*1.62,2.8,5.0],.02,.02,CH,6)}
  /* roof: fans, exhaust stacks, horn */
  for(const z of[-5.8,-4.3,-1.0]){g.lathe([[.56,0],[.56,.1],[.5,.12]],{...Dm,at:[0,TOP-.06,z]},28);decal(D,[0,TOP+.065,z],[1,0,0],[0,0,-1],1.02,1.02,A.R.fan)}
  for(const z of[-2.9,-2.3])g.lathe([[.14,0],[.14,.22],[.12,.24],[0,.24]],{c:BK,r:.6,s:[1.8,1,1],at:[0,TOP-.04,z]},14);
  g.lathe([[.03,0],[.03,.3],[.1,.46],[.06,.46],[0,.43]],{c:0x9a9c9e,m:.8,r:.3,rot:[PI/2,0,0],at:[.0,TOP+.05,3.9]},10);
  /* the round headlight on top of the nose, in its white drum with a chrome rim; the number boards and marker lamps beside it */
  g.lathe([[.34,-.12],[.36,0],[.36,.3],[.33,.34]],{...Nm,c:WH,rot:[PI/2-.12,0,0],at:[0,3.43,5.78]},28);g.lathe([[.34,0],[.35,.03],[.3,.05]],{...CH,rot:[PI/2-.12,0,0],at:[0,3.47,6.12]},28);
  g.lathe([[.3,0],[.28,.04],[0,.07]],{c:0xfffbe6,e:.6,r:.1,rot:[PI/2-.12,0,0],at:[0,3.47,6.13]},28);v.lamps.push([0,3.48,6.2,.24]);
  for(const sx of[-1,1]){{const a=sx*1.02,n=[Math.sin(a),0,Math.cos(a)],c=[sx*1.42,2.7,5.86];g.box(.74,.34,.3,{c:NV,r:.4,rot:[0,a,0],at:c});g.box(.66,.27,.32,{c:BK,rot:[0,a,0],at:c});decal(D,add3(c,sc3(n,.162)),[Math.cos(a),0,-Math.sin(a)],[0,1,0],.62,.23,A.R.nb)}const ry=sx*.62;
    g.lathe([[.07,0],[.07,.06],[.05,.08]],{...Nm,rot:[PI/2,ry,0],at:[sx*1.34,3.28,5.92]},12);g.lathe([[.05,0],[0,.03]],{c:0xf2f0e6,e:.3,r:.1,rot:[PI/2,ry,0],at:[sx*1.37,3.28,5.97]},12)}
  /* the badge on the nose, and the number under it */
  {const th=.66,vv=[0,Math.cos(th),-Math.sin(th)],nn=[0,Math.sin(th),Math.cos(th)],c=[0,2.62,6.88];decal(D,add3(c,sc3(nn,.035)),[1,0,0],vv,.62,.868,A.R.badge,{r:.32,m:.2})}
  /* chrome bars round the bottom of the nose */
  {const pts=[];for(let k=0;k<=12;k++){const t=.42+.58*k/12;pts.push([W*(.97-.36*Math.pow(t,2.4))/2+.02,5.5+t*1.65])}
    for(const y of[1.5,1.62,1.74])for(const sx of[-1,1]){const P=pts.map(([x,z])=>[sx*x*(y<1.55?.96:1),y,z+.03]);railP(g,P,.032,CH)}
    for(const y of[1.5,1.62,1.74]){const xe=pts[12][0];g.tube([-xe,y,7.18],[xe,y,7.18],.032,.032,CH,8)}}
  /* pilot, coupler */
  g.box(2.6,.8,.12,{...Dm,rot:[-.45,0,0],at:[0,.78,7.12]});for(let k=-5;k<=5;k++)g.box(.04,.78,.05,{c:0x0c0c0e,rot:[-.45,0,0],at:[k*.22,.78,7.19]});
  g.box(.34,.26,.5,{...Dm,at:[0,.98,7.2]});g.box(.4,.3,.14,{...Dm,at:[0,.98,7.48]});
  /* rear end with diaphragm (couples to the B unit), underframe, Blomberg trucks */
  g.box(1.3,2.4,.3,{c:0x0c0c0e,r:.9,at:[0,2.6,-7.42]});g.box(2.9,.3,.25,{...Dm,at:[0,1.15,-7.35]});
  g.box(3.0,.3,14.2,{c:BK,r:.6,m:.3,at:[0,1.2,0]});const fd=lin(DG);g.add(loftP([{z:-2.4,w:2.2,h:.95,yc:.95,e:3},{z:1.9,w:2.2,h:.95,yc:.95,e:3}],32,()=>[fd,.6,.35,0],true,true));
  for(const sx of[-1,1]){g.cz(.2,3.6,{...Dm,at:[sx*1.25,.95,-.25]},14);for(const z of[-6.9,6.4])for(const yy of[.95,.6])g.box(.6,.05,.32,{...Dm,at:[sx*1.15,yy,z]})}
  blomberg(v,4.25,.51);blomberg(v,-4.25,.51);
  /* fine detail (Medium and High): grab irons by the cab doors, rain gutters, wipers, the step wells, the
     engine-room doors and their handles, sand fillers, MU and air hoses, cut levers, fuel fillers, tank straps */
  for(const sx of[-1,1]){const X=sx*1.615;
    for(const y of[2.0,2.6,3.2])F.tube([X,y,4.45],[X+sx*.06,y,4.45],.015,.015,CH,5),F.tube([X+sx*.06,y,4.45],[X+sx*.06,y+.4,4.45],.015,.015,CH,5);
    F.tube([X,4.05,3.5],[X,4.05,4.75],.018,.018,Nm,6);
    for(const z of[-3.2,1.2])for(const[y0,y1]of[[1.45,2.28]]){const Wm={c:0xb4b4ae,r:.5,m:.1};F.box(.02,y1-y0,.03,{...Wm,at:[X,(y0+y1)/2,z-.45]});F.box(.02,y1-y0,.03,{...Wm,at:[X,(y0+y1)/2,z+.45]});F.box(.02,.03,.9,{...Wm,at:[X,y1,z]});F.cz(.025,.06,{...CH,rot:[0,0,PI/2],at:[X+sx*.03,1.9,z+.3]},8)}
    for(const y of[.95,1.2])F.box(.5,.04,.25,{...Dm,at:[sx*1.25,y,5.25]});F.tube([sx*1.5,.85,5.05],[sx*1.5,1.45,5.05],.015,.015,CH,5);
    for(const z of[-6.6,3.0])F.cz(.06,.05,{...Dm,at:[sx*1.45,TOP-.25,z]},10);
    F.cz(.07,.08,{...Dm,rot:[0,0,PI/2],at:[sx*1.12,1.0,-.25]},10);for(const z of[-1.4,.9])F.box(.03,.42,.08,{...Dm,at:[sx*1.4,.95,z]});
    F.tube([sx*.35,.95,7.3],[sx*.55,.6,7.4],.03,.03,{c:0x111111,r:.8},6);F.tube([sx*.6,1.12,7.3],[sx*1.1,1.12,7.3],.012,.012,{c:0x8a8c8e,m:.7,r:.35},5);
    F.tube([sx*.35,.95,-7.45],[sx*.5,.6,-7.5],.03,.03,{c:0x111111,r:.8},6)}
  for(const sx of[-1,1]){F.tube([sx*.08,3.98,5.62],[sx*.55,3.75,5.66],.012,.012,{c:0x111111,r:.6},5)}
  /* cab interior (engineer on the right) */
  const it=v.it;it.box(2.8,.3,.6,{c:0x8c968a,r:.6,m:.2,rot:[-.4,0,0],at:[0,3.3,4.85]});it.box(2.8,1.4,.1,{c:0x9aa294,r:.7,at:[0,2.55,5.05]});
  for(const x of[-.4,-.8,-1.1])it.cz(.1,.05,{c:0xf2f2f2,e:.25,r:.3,rot:[PI/2-.4,0,0],at:[x,3.48,4.9]},16);it.box(.06,.35,.06,{c:0xdddddd,m:.8,r:.3,at:[-.4,3.6,4.6],rot:[-.4,0,0]});
  it.box(.6,.1,.6,{c:0xb4442a,at:[-.75,2.65,3.4]});it.box(.6,.7,.1,{c:0xb4442a,at:[-.75,3.0,3.1]});it.box(3.0,.06,2.0,{c:0x6a3a2a,r:.8,at:[0,2.3,3.9]});it.box(3.0,.06,1.6,{c:0xd8dad2,r:.8,at:[0,4.45,3.9]});
  for(const sx of[-1,1]){it.box(.08,1.0,1.6,{c:0xaab3a4,r:.8,at:[sx*1.5,2.85,3.9]});it.box(.08,.35,1.6,{c:0xaab3a4,r:.8,at:[sx*1.5,4.3,3.9]});it.box(.08,.8,.25,{c:0xaab3a4,r:.8,at:[sx*1.5,3.75,4.6]});it.box(.08,.8,.25,{c:0xaab3a4,r:.8,at:[sx*1.5,3.75,3.2]});it.seg([sx*1.38,3.6,5.38],[sx*1.42,4.45,4.8],.1,{c:0x28493c})}
  it.box(2.8,.14,.14,{c:0x28493c,at:[0,4.42,4.8]});it.box(2.8,.16,.16,{c:0x28493c,at:[0,3.56,5.4]});it.seg([0,3.58,5.4],[0,4.42,4.8],.06,{c:0x28493c});
  v.cab=[-.75,4.0,4.25];v.smoke=[0,TOP+.3,-2.6];v.soot=[0,-2.6,2.4];v.kind='diesel';return v}

/* ---------- Sydney Trains A set "Waratah" (Downer/CRRC, 2011-14), from photos of A65 and A71 and of a cab. Aluminium
   double-deck cars in mid grey under a silver roof: yellow doors over the bogies, the lower deck dropping between them
   with its own long windows, the upper deck's windows under the tumblehome, a mezzanine window at each end; a thin
   orange line along the bottom edge, dropping with the lower deck. The driving car's yellow nose: three windscreen
   panes (the widest in front of the driver, on the left) under the black destination band with its orange LEDs and
   a white marker lamp at each end, raked back and rounding into a yellow cap over the cab roof; a cluster of three
   lamps on each corner, the black anti-climber band, grey buffer blocks (the set number on one), the Scharfenberg
   coupler in a black recess between round headlamps low in the yellow skirt; orange cab sides with the tall cab-door
   window. Air-conditioning pods on the roof at the ends, a single-arm pantograph on the motor cars. ---------- */
SHAPES.wr=(x,y)=>{if(y<0||y>1)return false;if(y<=.55)return Math.abs(x)<=1;if(y<=.87)return Math.abs(x)<=1-.055*Math.pow((y-.55)/.32,1.3);
  return Math.pow(Math.abs(x)/.945,2.6)+Math.pow((y-.87)/.13,2.4)<=1};   // flat sides, a little tumblehome, a broad roof
const WR={GY:0xa3a3a0,RF:0xa9adb0,YL:0xf8c81c,OR:0xf4a248,LN:0xf6b42a,BK:0x141516,len:20.3,BOT:1.0,TOP:4.41,Wd:3.04,NOSE:1.4,DZ:7.0,DW:1.4,ORE:2.2,
  /* the nose by distance d back from its front: the lower face upright to the anti-climber, leaning back a little to
     the windscreen, then the windscreen and the destination band raked back and rounding over into the roof */
  top:d=>d<.08?1.62+.78*d/.08:d<1.4?4.41-2.01*Math.pow((1.4-d)/1.32,3.4):4.41,
  bot:d=>d<.35?.55:d<.95?.55+.225*(1-Math.cos(Math.PI*(d-.35)/.6)):1.0,   // the skirt, curving back up under the cab
  w:d=>d<.22?3.04-.44*(1-Math.sqrt(Math.max(0,1-Math.pow(1-d/.22,2)))):3.04,   // round corners in plan
  cap:d=>3.55+.52*Math.pow(Math.min(1,Math.max(0,(d-.62)/.9)),.7),   // the yellow cap's lower edge along the cab side
  well:az=>az<5.25?.42:az<5.6?.42+.29*(1-Math.cos(Math.PI*(az-5.25)/.35)):1.0};   // the bottom of the body: the lower deck between the bogies
const wrGrey=(k=1)=>{const c=lin(WR.GY);return y=>'rgb('+c.map(v=>Math.round(v*255*k*lerp(.7,1,sstep(.35,2.1,y)))).join(',')+')'};   // the body grey as finishV darkens it low down
const WARATAH_ATLAS=()=>{const gy=wrGrey(.95),yl='rgb('+lin(WR.YL).map(v=>Math.round(v*255*.95)).join(',')+')',ylc=linCss(WR.YL);
  /* fill rows with the body grey for heights y0 (top) to y1 (bottom) */
  const gfill=(x,w,h,y0,y1)=>{for(let r=0;r<h;r+=2){x.fillStyle=gy(y0+(y1-y0)*(r+1)/h);x.fillRect(0,r,w,2)}};
  const glass=(x,a,b,w,h,r)=>{x.fillStyle='#0b0d0e';rrect(x,a,b,w,h,r);x.fill();const g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,'#3d474e');g.addColorStop(.35,'#1d2429');g.addColorStop(1,'#141a1e');x.fillStyle=g;rrect(x,a+3,b+3,w-6,h-6,Math.max(1,r-3));x.fill();
    x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.moveTo(a+w*.12,b+4);x.lineTo(a+w*.3,b+4);x.lineTo(a+w*.2,b+h-4);x.lineTo(a+w*.02,b+h-4);x.fill()};
  return atlas({
  /* the windscreen and destination band, laid on the rake from its top (d .6) down to the bottom of the glass (d .08):
     rows are even in d, so the band is the top third and the panes the rest */
  ws:[1024,400,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);const m=w/2.64,X=v=>(v+1.32)*m,hb=.346*h,ht=.404*h,mid=hb*.5;   // pixels per metre across; the band's bottom, the panes' top
    x.fillStyle='#08090a';rrect(x,6,3,w-12,h+30,48);x.fill();
    const g=x.createLinearGradient(0,0,0,hb);g.addColorStop(0,'#2a3136');g.addColorStop(1,'#15191c');x.fillStyle=g;rrect(x,14,9,w-28,hb-12,42);x.fill();   // the band's dark glass
    for(const cx of[X(-1.08),X(1.08)]){x.fillStyle='#d9dcd8';x.beginPath();x.arc(cx,mid,18,0,7);x.fill();x.fillStyle='#fffef6';x.beginPath();x.arc(cx,mid,13,0,7);x.fill()}   // the marker lamps
    x.font='700 66px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ff9b1e';x.fillText('Hornsby',X(.18),mid);
    x.fillStyle='rgba(8,9,10,.55)';for(let k=X(-.8);k<X(1.0);k+=5)x.fillRect(k,mid-40,2,80);for(let k=mid-40;k<mid+40;k+=5)x.fillRect(X(-.8),k,X(1.0)-X(-.8),2);   // LED dots
    const p=[[X(-1.26),X(-.66)],[X(-.6),X(.1)],[X(.16),X(1.26)]];
    for(const[a,b]of p){const t=ht,bt=h-10;x.fillStyle='#0b0d0e';x.fillRect(a,t,b-a,bt-t);const gg=x.createLinearGradient(0,t,0,bt);gg.addColorStop(0,'#55636c');gg.addColorStop(.45,'#2b353c');gg.addColorStop(1,'#182026');x.fillStyle=gg;x.fillRect(a+5,t+5,b-a-10,bt-t-10);
      x.fillStyle='rgba(255,255,255,.08)';x.beginPath();x.moveTo(a+(b-a)*.15,t+5);x.lineTo(a+(b-a)*.4,t+5);x.lineTo(a+(b-a)*.28,bt-5);x.lineTo(a+(b-a)*.03,bt-5);x.fill()}
    x.fillStyle='#1d2124';for(const k of[0,1])x.fillRect(p[k][1],ht,p[k+1][0]-p[k][1],h-ht-8);x.fillRect(14,(hb+ht)/2-3,w-28,6)}],
  /* the window bands: dark glass in black rubber, slim grey pillars between */
  uwin:[1024,96,(x,w,h)=>{gfill(x,w,h,3.86,2.70);const n=4,g=10;for(let k=0;k<n;k++){const a=g+k*(w-2*g)/n;glass(x,a+5,6,(w-2*g)/n-10,h-12,8)}}],
  lwin:[1024,104,(x,w,h)=>{gfill(x,w,h,2.0,.95);const n=4,g=10;for(let k=0;k<n;k++){const a=g+k*(w-2*g)/n;glass(x,a+5,6,(w-2*g)/n-10,h-12,8)}}],
  /* a double door: two yellow leaves with tall windows, the black seal between them and round the opening */
  door:[140,208,(x,w,h)=>{x.fillStyle='#101213';x.fillRect(0,0,w,h);for(const s of[0,1]){const a=s?w/2+3:5,lw=w/2-8;x.fillStyle=yl;x.fillRect(a,5,lw,h-10);glass(x,a+12,22,lw-24,h*.6,6);
      x.fillStyle='#2b2e30';x.fillRect(a+(s?4:lw-10),h*.7,6,18)}}],
  mwin:[112,136,(x,w,h)=>{gfill(x,w,h,2.95,1.75);glass(x,8,8,w-16,h-16,8)}],
  /* the Transport for NSW mark: an orange peak with a white sweep, "Transport" and "Sydney Trains" */
  logo:[384,160,(x,w,h)=>{gfill(x,w,h,2.53,2.13);x.fillStyle='#f07d1e';x.beginPath();x.moveTo(20,128);x.lineTo(70,22);x.lineTo(120,128);x.lineTo(98,128);x.lineTo(70,66);x.lineTo(42,128);x.fill();
    x.strokeStyle='#f4f4f0';x.lineWidth=7;x.beginPath();x.moveTo(30,108);x.quadraticCurveTo(80,70,118,88);x.stroke();
    x.textAlign='left';x.textBaseline='alphabetic';x.fillStyle='#f4f4f0';x.font='500 50px "DejaVu Sans", Arial, sans-serif';x.fillText('Transport',134,90);x.fillStyle='#f07d1e';x.font='500 28px "DejaVu Sans", Arial, sans-serif';x.fillText('Sydney Trains',140,132)}],
  num:[192,48,(x,w,h)=>{gfill(x,w,h,2.95,2.75);x.fillStyle='#16181a';x.font='500 36px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('D6142',w/2,h/2+2)}],
  nnum:[192,48,(x,w,h)=>{gfill(x,w,h,2.95,2.75);x.fillStyle='#16181a';x.font='500 36px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('N5142',w/2,h/2+2)}],
  wc:[48,96,(x,w,h)=>{x.fillStyle='#f4f4f0';x.fillRect(0,0,w,h);for(const s of[0,1]){const b=s*h/2;x.fillStyle='#1f5fb4';x.fillRect(4,b+4,w-8,h/2-8);x.strokeStyle='#f4f4f0';x.lineWidth=4;x.beginPath();x.arc(w/2+2,b+h/4+4,10,.3,3.6);x.stroke();x.fillStyle='#f4f4f0';x.beginPath();x.arc(w/2,b+14,4,0,7);x.fill()}}],
  /* the set number on the buffer block */
  setno:[128,128,(x,w,h)=>{x.fillStyle=linCss(0xb2b5b7);x.fillRect(0,0,w,h);x.fillStyle='#111';x.font='500 50px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('A',w/2,h*.28);x.fillText('42',w/2,h*.72)}],
  /* the air-conditioning pods' grilles: a perforated panel in a frame */
  grille:[256,160,(x,w,h)=>{x.fillStyle='#8f9395';x.fillRect(0,0,w,h);x.fillStyle='#2a2d2f';x.fillRect(10,10,w-20,h-20);x.fillStyle='#6f7477';for(let a=16;a<w-14;a+=9)for(let b=16;b<h-14;b+=9)x.fillRect(a,b,5,5)}],
  louv:[256,48,(x,w,h)=>{x.fillStyle='#b4b7b9';x.fillRect(0,0,w,h);x.fillStyle='#3a3e41';for(let a=8;a<w-8;a+=12)x.fillRect(a,8,6,h-16)}],
  grey:[8,8,(x,w,h)=>{x.fillStyle=gy(2.4);x.fillRect(0,0,w,h)}]})};
/* a Waratah bogie: outside frames dipping between the axleboxes, coil springs over them, the air spring under the
   body, yaw dampers, disc brakes; traction motors on the motor cars. 860 mm wheels on 2.3 m. */
function wrBogie(v,z,motor){const g=v.g,F=v.fg,K={c:0x2a2c2f,r:.6,m:.35},K2={c:0x3a3d41,r:.55,m:.35},r=.43,wb=2.3,az=[-wb/2,wb/2];
  for(const sx of[-1,1]){const X=sx*1.0;
    g.box(.16,.2,wb+.6,{...K,at:[X,.7,z]});g.box(.18,.14,.9,{...K,at:[X,.58,z]});for(const s of[-1,1])g.box(.16,.24,.32,{...K,rot:[s*.5,0,0],at:[X,.63,z+s*.6]});
    for(const dz of az){g.box(.22,.28,.34,{...K2,at:[sx*1.0,r,z+dz]});g.cx(.11,.08,{c:0x8d9195,r:.35,m:.7,at:[sx*1.13,r,z+dz]},12);
      g.cyl(.12,.12,.16,12,{c:0x3a3d40,r:.5,m:.5,at:[X,.68,z+dz]});for(let k=0;k<3;k++)F.add(torP(.12,.02,12,5),{c:0x55595d,r:.4,m:.6,at:[X,.6+k*.06,z+dz]})}
    g.cyl(.21,.21,.2,16,{c:0x1c1d1e,r:.85,at:[X,.9,z]});   // air spring
    g.tube([X+sx*.09,.7,z-1.05],[X+sx*.12,.88,z+.75],.045,.045,{c:0x3a3e42,r:.5,m:.5},8);g.tube([X+sx*.09,.7,z-1.05],[X+sx*.1,.76,z-.4],.06,.06,{c:0x6a6e72,r:.4,m:.6},8);   // yaw damper
    for(const dz of az){F.box(.08,.22,.14,{c:0x2a2b2c,r:.7,at:[sx*.62,r+.06,z+dz-.36]});F.tube([sx*.95,.62,z+dz+.24],[sx*.95,.12,z+dz+.28],.014,.014,{c:0x1a1a1a,r:.8},5)}   // brake calipers, earth cables
    F.tube([X,.84,z-.3],[X,.6,z-.3],.03,.03,{c:0x6a6e72,r:.4,m:.6},8)}
  g.box(1.9,.2,.42,{...K,at:[0,.66,z]});for(const dz of az)g.cx(.26,1.1,{c:0x3d4044,r:.4,m:.6,at:[0,r,z+dz]},16);
  if(motor)for(const dz of az){g.cx(.24,.62,{c:0x34373a,r:.55,m:.4,at:[.12,r+.02,z+dz*.45]},16);g.box(.3,.2,.3,{...K2,at:[-.32,r,z+dz*.4]})}   // traction motors and gearboxes
  wheels(v,az.map(d=>z+d),r,0,false)}
/* an air-conditioning pod on the roof from z0 to z1: a low rounded box, a perforated grille at each end of its top */
function wrPod(v,A,z0,z1){const g=v.g,D=v.dc,F=v.fg,T=WR.TOP,L=z1-z0;
  g.add(loftP([{z:z0,w:1.7,h:.2,yc:T-.05,e:4},{z:z0+.12,w:2.18,h:.42,yc:T-.03,e:5},{z:z0+.4,w:2.3,h:.52,yc:T-.01,e:5.5},{z:z1-.4,w:2.3,h:.52,yc:T-.01,e:5.5},{z:z1-.12,w:2.18,h:.42,yc:T-.03,e:5},{z:z1,w:1.7,h:.2,yc:T-.05,e:4}],40,()=>[lin(0x9a9ea1),.5,.3,0],true,true));
  for(const zc of L>2.6?[z0+.95,z1-.95]:[(z0+z1)/2])decal(D,[0,T+.252,zc],[1,0,0],[0,0,-1],1.55,1.0,A.R.grille,{r:.5,m:.3});
  for(const sx of[-1,1]){decal(D,[sx*1.152,T+.12,(z0+z1)/2],[0,0,-sx],[0,1,0],Math.min(1.6,L-1),.16,A.R.louv,{r:.5,m:.3});F.box(2.32,.02,.03,{c:0x8f9294,r:.5,m:.4,at:[0,T+.2,z0+.4]});F.box(2.32,.02,.03,{c:0x8f9294,r:.5,m:.4,at:[0,T+.2,z1-.4]})}}
function waratahCar(cab,panto){const{len,BOT,TOP,Wd,NOSE,DZ,DW,ORE}=WR,h=len/2,v=newV(len,DZ),g=v.g,G=v.gl,D=v.dc,F=v.fg;const A=WARATAH_ATLAS();v.atlas=A.tex;
  const zt=h-.06,D_=z=>zt-z;   // the front of the nose (the cab car), and the distance back from it
  const RG={w:Wd,bot:BOT,top:TOP,shape:'wr'};
  const ringAt=z=>{const d=cab?D_(z):99;if(d>=NOSE)return{z,w:Wd,bot:BOT,top:TOP,shape:'wr',t:-1,d};return{z,w:WR.w(d),bot:WR.bot(d),top:WR.top(d),shape:'wr',t:d,d}};
  const zs=[-h,-h+.04];const zb=cab?zt-2.6:h-.04;const nb=Math.ceil((zb-(-h+.6))/1.0);for(let k=0;k<=nb;k++)zs.push(-h+.6+(zb-(-h+.6))*k/nb);
  if(cab){for(const d of[2.5,2.4,2.3,ORE+.005,ORE-.005,2.1,2.0,1.9,1.8,1.7,1.6,1.5,1.45,1.4,1.33,1.25,1.17,1.1,1.02,.95,.88,.8,.72,.66,.625,.615,.58,.54,.5,.46,.42,.38,.34,.3,.26,.22,.19,.16,.13,.11,.09,.08,.07,.06,.05,.04,.03,.02,.012,.006,.002,0])zs.push(zt-d)}
  else zs.push(h);
  const rings=zs.map(ringAt);
  const GYc=lin(WR.GY),YLc=lin(WR.YL),ORc=lin(WR.OR),DKc=lin(0x202224);
  g.add(profLoftP(rings,88,(q,rg)=>{const d=rg.d;if(q[1]<rg.bot+.02&&d>.9)return[DKc,.7,.2,0];if(d<.62)return[YLc,.32,.1,0];if(d<ORE)return[ORc,.32,.1,0];return[GYc,.45,.08,0]},true,true));
  /* the silver roof from just above the tumblehome, and on the cab the yellow cap over it, its edge sweeping up the cab
     side and back across the roof */
  g.add(topSkin(rings.filter(rg=>rg.d>=1.5),(rg,atY)=>atY(rg,4.03),WR.RF,{r:.45,m:.35,M:36}));
  if(cab)g.add(topSkin(rings.filter(rg=>rg.d>=.6&&rg.d<=1.9),(rg,atY)=>{const d=rg.d;let t=atY(rg,Math.min(WR.cap(d),rg.top-.01));if(d>1.5)t+=(1.5708-t)*Math.pow(Math.min(1,(d-1.5)/.4),.6);return t},WR.YL,{r:.32,m:.1,M:36,off:.02}));
  /* the lower deck between the bogies: the sides carry straight down, the bottom rising to the vestibules */
  {const wr=[];for(const az of[5.6,5.55,5.5,5.45,5.4,5.35,5.3,5.25,4,0])wr.push(az);const zz=[...wr.map(a=>-a),...wr.slice(0,-1).reverse()];
    g.add(profLoftP(zz.map(z=>({z,w:Wd,bot:WR.well(Math.abs(z)),top:1.16,shape:'hood'})),48,(q,rg)=>q[1]<rg.bot+.02?[DKc,.7,.2,0]:[GYc,.45,.08,0],true,true))}
  /* the thin orange line along the bottom edge */
  for(const sx of[-1,1]){const z0=-h+.08,z1=cab?zt-ORE:h-.08,N=60;let pa=null;
    const pts=[];for(let k=0;k<=N;k++){const z=z0+(z1-z0)*k/N;pts.push(z)}for(const a of[5.25,5.3,5.35,5.4,5.45,5.5,5.55,5.6])for(const s of[-1,1])pts.push(s*a);pts.sort((a,b)=>a-b);
    for(const z of pts){if(z<z0||z>z1)continue;const p=[z,WR.well(Math.abs(z))+.085];if(pa&&z-pa[0]>.001){const L=Math.hypot(z-pa[0],p[1]-pa[1]);g.box(.012,.055,L+.004,{c:WR.LN,r:.35,m:.1,rot:[-Math.atan2(p[1]-pa[1],z-pa[0]),0,0],at:[sx*(Wd/2+.004),(p[1]+pa[1])/2,(z+pa[0])/2]})}pa=p}}
  /* windows, doors and lettering */
  const ends=cab?[-1]:[-1,1];
  for(const sx of[1,-1]){
    curvedDecal(D,RG,sx,2.70,3.86,0,11.9,A.R.uwin,6,{r:.45,m:.08});decal(D,[sx*(Wd/2+.005),1.475,0],[0,0,-sx],[0,1,0],9.9,1.05,A.R.lwin,{r:.45,m:.08});
    for(const s of[-1,1])curvedDecal(D,RG,sx,1.12,3.2,s*DZ,DW,A.R.door,8,{r:.34,m:.1},.012);
    for(const s of ends)decal(D,[sx*(Wd/2+.005),2.35,s*(h-1.15)],[0,0,-sx],[0,1,0],.95,1.2,A.R.mwin,{r:.45,m:.08});
    decal(D,[sx*(Wd/2+.005),2.33,2.6],[0,0,-sx],[0,1,0],1.15,.48,A.R.logo,{r:.45,m:.08});
    decal(D,[sx*(Wd/2+.005),2.85,-(DZ-DW/2-.42)],[0,0,-sx],[0,1,0],.5,.125,cab?A.R.num:A.R.nnum,{r:.45,m:.08});
    for(const s of[-1,1])decal(D,[sx*(Wd/2+.007),2.55,s*(DZ-DW/2-.14)],[0,0,-sx],[0,1,0],.09,.18,A.R.wc,{r:.4,m:.1})}
  /* gangways, couplings between the cars */
  for(const s of ends){g.box(1.15,2.15,.18,{c:0x161718,r:.9,at:[0,2.5,s*(h+.02)]});for(let k=0;k<5;k++)F.box(1.2,.03,.2,{c:0x0c0c0c,r:.9,at:[0,1.5+k*.5,s*(h+.02)]});
    g.box(.36,.26,.4,{c:0x2b2c2e,m:.4,r:.5,at:[0,.92,s*(h-.05)]});g.box(2.2,.35,.25,{c:0x2a2c2f,r:.6,m:.3,at:[0,1.05,s*(h-.2)]})}
  /* roof: air-conditioning pods at the ends; the pantograph on the motor cars; gutters and seams */
  if(cab){wrPod(v,A,zt-4.75,zt-1.85);wrPod(v,A,-h+.35,-h+3.15)}
  else if(panto){armPanto(g,-h+1.55,TOP-.02,1);g.box(1.5,.05,1.6,{c:0x9a9ea2,r:.5,m:.4,at:[0,TOP-.005,-h+1.55]});wrPod(v,A,-h+3.0,-h+5.4);wrPod(v,A,h-3.15,h-.35)}
  else{wrPod(v,A,-h+.35,-h+3.15);wrPod(v,A,h-3.15,h-.35)}
  const gx=ringSideX(RG,4.0);for(const sx of[-1,1]){F.box(.03,.035,(cab?zt-ORE:h)+h-.3,{c:0x6a6e71,r:.5,m:.4,at:[sx*(gx+.012),4.0,((cab?zt-ORE:h)-h)/2]});
    for(const x of[.42,.84]){const y=ringTopY(RG,x);F.box(.02,.012,len-1.2,{c:0xa9acae,r:.5,m:.4,at:[sx*x,y+.006,cab?-.6:0]})}}
  /* bogies and the underframe: tanks and boxes under the vestibules, the lower deck's floor */
  wrBogie(v,DZ,panto||cab);wrBogie(v,-DZ,panto);
  for(const s of ends)g.box(2.3,.28,.5,{c:0x26282a,r:.7,at:[0,.86,s*(h-.65)]});
  for(const sx of[-1,1]){F.box(.02,.06,9.6,{c:0x2a2c2e,r:.7,at:[sx*(Wd/2+.004),.475,0]});   // the lower deck's bottom rubbing strip
    for(const s of[-1,1]){for(const k of[0,1])F.box(.012,.1,.16,{c:0x111214,r:.6,at:[sx*(Wd/2+.006),1.22,s*(DZ+.95+k*.35)]});F.box(.012,.06,.22,{c:0xeeeeea,r:.5,at:[sx*(Wd/2+.006),1.25,s*(DZ-1.3)]})}
    for(const s of[-1,1])for(const e of[-1,1]){const z=s*DZ+e*(DW/2+.05);F.tube([sx*(Wd/2+.035),1.45,z],[sx*(Wd/2+.035),2.65,z],.013,.013,{c:0xc4c8cb,r:.25,m:.8},6);for(const y of[1.45,2.65])F.tube([sx*Wd/2,y,z],[sx*(Wd/2+.035),y,z],.01,.01,{c:0xc4c8cb,r:.25,m:.8},5)}}
  if(cab){
    /* the windscreen and destination band on the rake; the marker lamps at the ends of the band */
    surfDecal(D,ringAt,zt-.6,zt-.08,-1.32,1.32,A.R.ws,.012,26,18,{r:.08,m:.2});
    for(const sx of[-1,1]){const d=.51,rg=ringAt(zt-d),y=ringTopY(rg,1.08),n=nrm3([0,1,2.06]),p=[sx*1.08,y+.012,zt-d];g.tube(p,add3(p,sc3(n,.012)),.042,.042,{c:0xfffef4,e:.45,r:.1},14)}
    /* the lamp clusters on the corners: three lamps in a clear teardrop housing, a red tail lamp under them */
    for(const sx of[-1,1]){const a=sx*.62,n=[Math.sin(a),0,Math.cos(a)],c=[sx*1.335,2.0,zt-.075];
      g.add(sphP(1,18,12),{c:0x9aa3a8,r:.08,m:.6,s:[.11,.34,.09],rot:[0,a,0],at:c});
      [[1.8,.06],[1.99,.065],[2.18,.06]].forEach(([y,r],k)=>{const p=add3([c[0]+sx*.02*(1-k),y,c[2]],sc3(n,.075));F.add(torP(r,.012,16,5),{c:0xc9ced2,m:.8,r:.2,R:basis([Math.cos(a),0,-Math.sin(a)],n,[0,1,0]),at:p});
        g.tube(sub3(p,sc3(n,.01)),add3(p,sc3(n,.012)),r*.86,r*.86,{c:0xfffbe8,e:.5,r:.1},16);if(k===1)v.lamps.push([p[0],y,p[2]+.03,r])});
      g.tube(add3([c[0],1.66,c[2]+.02],sc3(n,.03)),add3([c[0],1.66,c[2]+.02],sc3(n,.05)),.03,.03,{c:0xb0141a,e:.25,r:.2},10)}
    /* the anti-climber band, the grey buffer blocks, the black recesses: the coupler's between the lower headlamps' */
    g.box(2.66,.12,.08,{c:0x111213,r:.6,at:[0,1.555,zt-.01]});for(let x=-1.2;x<1.21;x+=.1)F.box(.012,.06,.01,{c:0x2a2c2e,r:.6,at:[x,1.555,zt+.032]});
    for(const sx of[-1,1]){g.box(.7,.31,.22,{c:0xb2b5b7,r:.45,m:.15,at:[sx*.97,1.335,zt+.08]});g.box(.7,.1,.2,{c:0xa4a7a9,r:.45,m:.15,rot:[.6,0,0],at:[sx*.97,1.175,zt+.04]});
      g.box(.6,.36,.03,{c:0x0d0e0f,r:.6,at:[sx*.95,.91,zt+.006]});g.add(torP(.088,.014,18,5),{c:0x2a2c2e,r:.4,m:.5,rot:[PI/2,0,0],at:[sx*1.03,.91,zt+.025]});
      g.tube([sx*1.03,.91,zt+.01],[sx*1.03,.91,zt+.03],.078,.078,{c:0xfffbe8,e:.55,r:.1},18);v.lamps.push([sx*1.03,.91,zt+.06,.08]);
      F.box(.08,.045,.006,{c:0xeeeeea,r:.5,at:[sx*.75,.98,zt+.024]});F.box(.08,.045,.006,{c:0xeeeeea,r:.5,at:[sx*.75,.9,zt+.024]})}
    decal(D,[1.07,1.34,zt+.192],[1,0,0],[0,1,0],.26,.26,insetR(A.R.setno),{r:.45,m:.15});
    g.box(1.2,.76,.03,{c:0x0d0e0f,r:.6,at:[0,1.1,zt+.006]});
    g.cz(.07,.36,{c:0x3a3d40,r:.5,m:.5,at:[0,1.08,zt+.1]},12);g.box(.34,.3,.09,{c:0x8a8d90,r:.4,m:.5,at:[0,1.1,zt+.3]});g.cz(.11,.04,{c:0x26282a,r:.5,m:.4,at:[.05,1.1,zt+.36]},16);g.cz(.035,.1,{c:0xa8acaf,r:.3,m:.7,at:[-.08,1.12,zt+.38]},10);
    g.box(.3,.12,.22,{c:0x4a4d50,r:.5,m:.4,at:[0,.9,zt+.18]});F.tube([.12,.98,zt+.3],[.42,.66,zt+.5],.018,.018,{c:0x111111,r:.8},6);for(const x of[-.3,-.42])F.tube([x,1.0,zt+.02],[x*.9,.78,zt+.12],.025,.025,{c:0x161616,r:.8},6);
    /* seams on the yellow face, the hatch, the wipers on the glass */
    const lean=-Math.atan2(.08,.78),fz=y=>zt-.08*(y-1.62)/.78+.004;
    for(const x of[-.44,.44])F.box(.008,.76,.004,{c:0x8a5a08,r:.5,rot:[lean,0,0],at:[x,2.0,fz(2.0)]});
    for(const[x,y,w,hh]of[[-.22,1.95,.22,.3]]){for(const yy of[y-hh/2,y+hh/2])F.box(w,.008,.004,{c:0x8a5a08,r:.5,rot:[lean,0,0],at:[x,yy,fz(yy)]});for(const xx of[x-w/2,x+w/2])F.box(.008,hh,.004,{c:0x8a5a08,r:.5,rot:[lean,0,0],at:[xx,y,fz(y)]})}
    const K={c:0x111214,r:.6,m:.3};for(const x0 of[-.84,.07,.99]){const a=[x0,WR.top(.1)+.03,zt-.1],b=[x0+.1,WR.top(.33)+.03,zt-.33];F.tube(a,b,.011,.011,K,5);F.tube(add3(a,[.03,.1,-.025]),add3(b,[.03,.02,-.005]),.008,.008,K,5);F.cz(.025,.04,{...K,at:[x0,a[1]-.01,a[2]+.01]},8)}
    /* the cab sides: orange, the tall cab-door window, its outline, handles and the steps under it; the horn */
    for(const sx of[-1,1]){
      sidePatch(g,ringAt,sx,[[zt-2.08,2.46],[zt-.98,2.46],[zt-1.18,3.9],[zt-2.08,3.9]],{c:0x0b0c0d,r:.5},null,.009);
      sidePatch(G,ringAt,sx,[[zt-2.04,2.5],[zt-1.03,2.5],[zt-1.21,3.86],[zt-2.04,3.86]],{c:0x161d22,r:.05,m:.3},null,.014);
      sidePatch(g,ringAt,sx,[[zt-1.56,2.5],[zt-1.52,2.5],[zt-1.52,3.86],[zt-1.56,3.86]],{c:0x0b0c0d,r:.5},null,.016);
      for(const[a,b,y0,y1]of[[2.1,2.12,1.08,3.96],[.94,.96,1.08,2.4]])sidePatch(F,ringAt,sx,[[zt-b,y0],[zt-a,y0],[zt-a,y1],[zt-b,y1]],{c:0x6a2a0c,r:.5},null,.012);
      F.box(.03,.12,.04,{c:0xc4c8cb,r:.25,m:.8,at:[sx*(Wd/2+.03),2.1,zt-1.95]});F.tube([sx*(Wd/2+.04),1.3,zt-2.16],[sx*(Wd/2+.04),2.3,zt-2.16],.014,.014,{c:0xc4c8cb,r:.25,m:.8},6);
      g.box(.42,.36,.3,{c:0x151617,r:.7,at:[sx*(Wd/2-.2),.86,zt-1.5]});for(const y of[.72,.98])g.box(.42,.03,.32,{c:WR.YL,r:.4,at:[sx*(Wd/2-.2),y,zt-1.5]});
      F.box(.012,.09,.12,{c:0xeeeeea,r:.5,at:[sx*(Wd/2+.007),1.2,zt-1.0]})}
    F.tube([.6,TOP+.01,zt-3.0],[.6,TOP+.4,zt-3.0],.01,.005,{c:0x111111},5);F.box(.14,.03,.14,{c:0x1a1b1c,r:.6,at:[.6,TOP,zt-3.0]});
    g.box(2.4,.5,1.5,{c:0x232527,r:.7,at:[0,.82,zt-2.4]});   // equipment under the cab
    v.cab=[.6,2.92,zt-1.25]}
  v.kind=cab?'electric':'waratah';return v}
function buildElectric(){return waratahCar(true,false)}

/* ---------- InterCity 125: BR Class 43 power car W43002 "Sir Kenneth Grange" and Mark 3 coaches in the original 1976
   InterCity 125 livery, from photos of W43002 at the National Railway Museum. The power car: rail blue upper body over a
   broad yellow band from the nose back to the cooler group, the yellow nose and the yellow cap over the cab roof; the
   wedge nose (a raked windscreen wrapping round its corners, a sharp crease at the front, the chin falling back under
   it to a deep skirt), the lamp clusters in a black lozenge either side; the cab side window and door with two white
   grab rails; "Inter-City 125" in white outline beside the BR double arrow, the red "Sir Kenneth Grange" nameplate,
   W43002 on the yellow; the long louvre band under the cantrail, the big radiator grille at the back, a grey roof.
   The coaches: rail blue below, light grey round the windows, a grey roof. A power car at each end. ---------- */
SHAPES.c43=(x,y)=>{if(y<0||y>1)return false;if(y<=.86)return Math.abs(x)<=1-.025*Math.max(0,y-.5)/.36;return Math.pow(Math.abs(x)/.975,3)+Math.pow((y-.86)/.14,3)<=1};   // flat sides, a near-flat roof with rounded edges
const C43={BL:0x245a8e,YL:0xf6c21c,RF:0x5a5f66,DK:0x1d1f22,LG:0xc7c9c4,WH:0xf4f4f0,RD:0xc8102e,len:17.79,BOT:1.17,TOP:3.88,Wd:2.74,SPLIT:2.18,CAP:3.5,NOSE:3.25,YEND:14.0,
  /* the nose, by distance d back from the crease at its front: the windscreen's 48 degree rake rounding over into the
     roof; the chin falling back from the crease to the skirt, which rises again behind the cab door */
  top:d=>{if(d>=2.45)return 3.88;if(d>=1.62){const u=(d-1.62)/.83;return(2*u**3-3*u*u+1)*3.56+(u**3-2*u*u+u)*.943+(-2*u**3+3*u*u)*3.88}return 1.72+1.136*d},
  bot:d=>{if(d>=2.05)return 1.17;if(d>=1.45)return .67+.5*(1-Math.cos(Math.PI*(d-1.45)/.6));if(d>=.92)return .67;return .67+.95*Math.pow(1-d/.92,1.6)},
  w:d=>d>=1?2.74:2.74*(1-.16*Math.pow(1-d,2.2)),round:d=>d>=1?0:.55*Math.pow(1-d,1.5)};
const insetR=(R,px=3)=>[R[0]+px/2048,R[1]+px/2048,R[2]-px/2048,R[3]-px/2048];
const C43_ATLAS=()=>{const bl=linCss(C43.BL),yl='rgb('+lin(C43.YL).map(v=>Math.round(v*255*.95)).join(',')+')',ylN='rgb('+lin(C43.YL).map(v=>Math.round(v*255*.92)).join(',')+')',rd=linCss(C43.RD),wh='#f6f6f2';return atlas({
  /* "Inter-City 125" in white outline, the BR double arrow before it, the nameplate under "Inter-City" */
  brand:[1024,152,(x,w,h)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);const m=w/6.2;   // m: pixels per metre
    brArrow(x,.6*m,h*.36,1.18*m,h*.66,wh);
    x.font=`300 ${Math.round(h*.58)}px Poppins, "TeX Gyre Adventor", "DM Sans", Arial, sans-serif`;x.textBaseline='middle';x.textAlign='left';x.lineWidth=2.2;x.strokeStyle=wh;x.strokeText('Inter-City 125',1.45*m,h*.36);
    x.fillStyle=rd;x.fillRect(1.66*m,h*.74,2.0*m,h*.26);x.fillStyle=wh;x.font=`600 ${Math.round(h*.16)}px Arial, "Liberation Sans", sans-serif`;x.textAlign='center';x.fillText('Sir Kenneth Grange',2.66*m,h*.875)}],
  num:[256,40,(x,w,h)=>{x.fillStyle=ylN;x.fillRect(0,0,w,h);x.fillStyle='#101112';x.font=`500 ${h*.8}px Arial, "Liberation Sans", sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('W43002',w/2,h/2+1)}],
  set:[256,48,(x,w,h)=>{x.fillStyle=ylN;x.fillRect(0,0,w,h);x.fillStyle='#101112';x.font=`700 ${h*.78}px Arial, "Liberation Sans", sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('253 001',w/2,h/2+1)}],
  /* the cantrail louvres: panels of dark horizontal slats in grey frames, about 1.2 m apart */
  louv:[1024,40,(x,w,h)=>{x.fillStyle='#596068';x.fillRect(0,0,w,h);const n=12;for(let k=0;k<n;k++){const x0=k*w/n+3,x1=(k+1)*w/n-3;x.fillStyle='#14171a';x.fillRect(x0,4,x1-x0,h-8);for(let j=0;j<6;j++){const y=6+j*(h-12)/6;x.fillStyle='#6f767e';x.fillRect(x0,y,x1-x0,2)}}}],
  /* the radiator air intake at the back: fine louvres behind two diagonal braces, in a blue frame */
  grille:[512,256,(x,w,h)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);x.fillStyle='#131a22';x.fillRect(8,8,w-16,h-16);x.fillStyle='#3a5878';for(let y=12;y<h-10;y+=7)x.fillRect(10,y,w-20,2.5);
    x.strokeStyle='#27415e';x.lineWidth=7;for(const x0 of[.18,.62]){x.beginPath();x.moveTo(w*x0,10);x.lineTo(w*(x0+.28),h-10);x.stroke()}for(const x0 of[1/3,2/3]){x.fillStyle='#27415e';x.fillRect(w*x0-3,8,6,h-16)}}],
  /* the windscreen: dark glass in black rubber, wrapping round the corners; rail blue round it */
  ws:[512,160,(x,w,h)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);x.fillStyle='#08090a';rrect(x,4,8,w-8,h-14,46);x.fill();const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#33424e');gr.addColorStop(.55,'#121a21');gr.addColorStop(1,'#1d2832');x.fillStyle=gr;rrect(x,12,15,w-24,h-28,40);x.fill();
    x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.moveTo(w*.18,15);x.lineTo(w*.30,15);x.lineTo(w*.22,h-13);x.lineTo(w*.10,h-13);x.fill();x.beginPath();x.moveTo(w*.62,15);x.lineTo(w*.67,15);x.lineTo(w*.61,h-13);x.lineTo(w*.56,h-13);x.fill()}],
  /* the lamp clusters: a black lozenge either side, the grille at its inner end (the lamps themselves are modelled) */
  lamps:[512,64,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);for(const s of[0,1]){const x0=s?w*.535:w*.035,x1=s?w*.965:w*.465;x.fillStyle='#0b0c0d';x.beginPath();x.ellipse(x0+h*.55,h/2,h*.55,h*.44,0,0,6.3);x.ellipse(x1-h*.3,h/2,h*.3,h*.44,0,0,6.3);x.fill();x.fillRect(x0+h*.55,h*.06,x1-x0-h*.85,h*.88);
    const g0=s?x0+h*.1:x1-w*.17,g1=s?x0+w*.17:x1-h*.1;x.fillStyle='#2a2d30';for(let y=h*.2;y<h*.82;y+=5)x.fillRect(Math.min(g0,g1),y,Math.abs(g1-g0),2.4)}}],
  /* the cab door: its edge, a drop light in a black frame, the lock; yellow below the band line, blue above */
  door:[128,320,(x,w,h)=>{const sp=h*(3.54-2.18)/(3.54-1.70);x.fillStyle=bl;x.fillRect(0,0,w,sp);x.fillStyle=yl;x.fillRect(0,sp,w,h-sp);x.strokeStyle='#0c0d0e';x.lineWidth=3;rrect(x,3,3,w-6,h-6,10);x.stroke();
    x.fillStyle='#0b0c0d';rrect(x,18,14,w-36,h*.37,8);x.fill();x.fillStyle='#1b232b';rrect(x,24,20,w-48,h*.37-12,6);x.fill();x.fillStyle='rgba(255,255,255,.12)';x.fillRect(30,24,10,h*.33);
    x.fillStyle='#9a6a12';x.fillRect(20,h*.66,28,22);x.fillStyle='#c0c4c6';x.fillRect(22,h*.535,6,22)}],
  warn:[64,64,(x,w,h)=>{x.fillStyle='#f0c418';x.fillRect(0,0,w,h);x.strokeStyle='#111';x.lineWidth=5;x.beginPath();x.moveTo(w/2,8);x.lineTo(w-8,h-10);x.lineTo(8,h-10);x.closePath();x.stroke();x.fillStyle='#111';x.beginPath();x.moveTo(w*.55,18);x.lineTo(w*.4,h*.6);x.lineTo(w*.52,h*.6);x.lineTo(w*.45,h-16);x.lineTo(w*.62,h*.5);x.lineTo(w*.5,h*.5);x.closePath();x.fill()}],
  /* Mark 3 coach sides: the window band with its long rounded windows, the end doors with their drop lights */
  mk3win:[1024,64,(x,w,h)=>{x.fillStyle=linCss(C43.LG);x.fillRect(0,0,w,h);const n=8;for(let k=0;k<n;k++){const x0=8+k*(w-16)/n;x.fillStyle='#0b0d0f';rrect(x,x0+5,7,(w-16)/n-10,h-14,12);x.fill();x.fillStyle='#18212a';rrect(x,x0+8,10,(w-16)/n-16,h-20,10);x.fill();x.fillStyle='rgba(255,255,255,.12)';x.fillRect(x0+14,12,12,h-24)}}],
  mk3door:[128,288,(x,w,h)=>{const sp=h*(3.05-2.02)/(3.05-.98);x.fillStyle=linCss(C43.LG);x.fillRect(0,0,w,sp);x.fillStyle=bl;x.fillRect(0,sp,w,h-sp);x.strokeStyle='#0c0d0e';x.lineWidth=3;rrect(x,3,3,w-6,h-6,8);x.stroke();
    x.fillStyle='#0b0d0f';rrect(x,20,16,w-40,h*.3,8);x.fill();x.fillStyle='#18212a';rrect(x,25,21,w-50,h*.3-10,6);x.fill();x.fillStyle='#c0c4c6';x.fillRect(w-28,h*.46,7,24)}],
  first:[256,48,(x,w,h)=>{x.fillStyle=linCss(C43.LG);x.fillRect(0,0,w,h);x.fillStyle='#f2c200';x.fillRect(0,0,w,7);x.fillStyle='#1a1c1e';x.font='700 26px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('1',w/2,h/2+4)}],
  mk3num:[256,40,(x,w,h)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);x.fillStyle=wh;x.font=`500 ${h*.7}px Arial, sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('W41003',w/2,h/2+1)}]})};
/* the BR double arrow: two arrowheads on three bars, in a box w by h centred at cx, cy */
function brArrow(x,cx,cy,w,h,col){x.fillStyle=col;const t=h*.13,L=cx-w/2,R=cx+w/2,T=cy-h/2;
  x.fillRect(L,T+h*.25-t/2,w,t);x.fillRect(L,T+h*.75-t/2,w,t);x.fillRect(L+w*.18,T+h*.5-t/2,w*.64,t);
  const ar=(x0,dir)=>{x.beginPath();x.moveTo(x0,cy-h/2);x.lineTo(x0+dir*w*.12,cy-h/2);x.lineTo(x0+dir*w*.12+dir*w*.32,cy);x.lineTo(x0+dir*w*.12,cy+h/2);x.lineTo(x0,cy+h/2);x.lineTo(x0+dir*w*.32,cy);x.closePath();x.fill()};
  ar(L+w*.36,1);ar(R-w*.36,-1)}
/* a patch lying on the side of a lofted body: corners [[z,y],...] in order (rear-bottom, front-bottom, front-top,
   rear-top as seen with the front to the left), filled solid or with an atlas rect, `lift` proud of the skin */
function sidePatch(G,ringAt,sx,Q,o,R,lift=.008,NU=6,NV=6){const p=[],u=[],i=[];const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  for(let a=0;a<=NV;a++)for(let b=0;b<=NU;b++){const fu=b/NU,fv=a/NV,q=lerp2(lerp2(Q[0],Q[1],fu),lerp2(Q[3],Q[2],fu),fv);const rg=ringAt(q[0]),y=Math.min(q[1],rg.top-.02),x=ringSideX(rg,y)+lift;p.push(sx*x,y,q[0]);
    if(R)u.push(sx>0?R[2]+(R[0]-R[2])*fu:R[0]+(R[2]-R[0])*fu,R[1]+(R[3]-R[1])*fv)}
  for(let a=0;a<NV;a++)for(let b=0;b<NU;b++){const k=a*(NU+1)+b;if(sx<0)i.push(k,k+1,k+NU+2,k,k+NU+2,k+NU+1);else i.push(k,k+NU+2,k+1,k,k+NU+1,k+NU+2)}
  const pr={p,n:computeNormals(p,i),i};if(R)pr.u=u;G.add(pr,R?Object.assign({c:[1,1,1],r:.4},o):o)}
/* Class 43 bogie (BP16): outside frames, a big coil spring over each axlebox, the bolster on air springs, yaw dampers
   along the frame; disc brakes inside the wheels. 1,020 mm wheels on a 2.6 m wheelbase. */
function c43Bogie(v,z){const g=v.g,F=v.fg,K={c:0x1e2022,r:.6,m:.35},K2={c:0x2c2f32,r:.55,m:.35},r=.51,wb=2.6,az=[-wb/2,wb/2];
  for(const sx of[-1,1]){const X=sx*1.0;
    g.box(.16,.26,wb+.5,{...K,at:[X,.78,z]});g.box(.18,.12,.9,{...K,at:[X,.66,z]});for(const s of[-1,1])g.box(.16,.3,.36,{...K,rot:[s*.45,0,0],at:[X,.72,z+s*.68]});   // the side frame, dipping between the springs
    for(const dz of az){g.box(.24,.34,.38,{...K2,at:[sx*1.02,r,z+dz]});g.cx(.14,.1,{c:0x8d9195,r:.35,m:.7,at:[sx*1.17,r,z+dz]},14);   // axleboxes and their covers
      g.cyl(.15,.15,.34,14,{c:0x3a3d40,r:.5,m:.5,at:[X,.88,z+dz]});for(let k=0;k<4;k++)F.add(torP(.15,.022,14,5),{c:0x55595d,r:.4,m:.6,at:[X,.75+k*.085,z+dz]})}   // primary coil springs
    g.cyl(.2,.2,.26,16,{c:0x2a2b2d,r:.8,at:[X,1.03,z]});   // air spring under the body
    g.tube([X+sx*.08,.86,z-1.15],[X+sx*.12,1.05,z+.9],.05,.05,{c:0x3a3e42,r:.5,m:.5},8);g.tube([X+sx*.08,.86,z-1.15],[X+sx*.1,.93,z-.45],.07,.07,{c:0x6a6e72,r:.4,m:.6},8);   // yaw damper
    for(const dz of az){F.box(.06,.26,.12,{c:0x2a2b2c,r:.7,at:[sx*.6,r+.08,z+dz-.4]});F.tube([sx*.95,.68,z+dz+.25],[sx*.95,.1,z+dz+.3],.016,.016,{c:0x1a1a1a,r:.8},5)}   // brake calipers, sand pipe
    F.tube([X,1.0,z-.35],[X,.6,z-.35],.035,.035,{c:0x6a6e72,r:.4,m:.6},8);for(let k=-4;k<=4;k++)F.cx(.022,.03,{c:0x6a6e70,r:.5,m:.5,at:[sx*1.085,.86,z+k*.3]},6)}
  g.box(2.0,.22,.5,{...K,at:[0,.8,z]});g.box(1.6,.18,.34,{...K2,at:[0,.98,z]});for(const dz of az)g.cx(.3,1.2,{c:0x3d4044,r:.4,m:.6,at:[0,r,z+dz]},16);   // the bolster, brake discs on the axles
  wheels(v,az.map(d=>z+d),r,0,false)}
function hstPowerCar(){const{len,BOT,TOP,Wd,SPLIT,CAP,NOSE,YEND}=C43,h=len/2,v=newV(len,5.1),g=v.g,G=v.gl,D=v.dc,F=v.fg;const A=C43_ATLAS();v.atlas=A.tex;
  const zt=h-.02,D_=z=>zt-z;   // the crease at the front, and the distance back from it
  const ringAt=z=>{const d=D_(z);if(d>NOSE)return{z,w:Wd,bot:BOT,top:TOP,shape:'c43',t:-1};return{z,w:C43.w(d),bot:C43.bot(d),top:C43.top(d),shape:'c43',round:C43.round(d),t:d}};
  const zs=[-h,-h+.08];for(let k=1;k<=9;k++)zs.push(-h+.08+(zt-NOSE-(-h+.08))*k/9);
  const dk=[3.25,3.1,2.9,2.7,2.55,2.45,2.35,2.25,2.15,2.05,1.95,1.85,1.75,1.66,1.62,1.57,1.565,1.5,1.4,1.3,1.2,1.1,1.0,.92,.85,.8,.75,.7,.685,.675,.6,.5,.44,.42,.405,.39,.32,.25,.18,.12,.07,.04,.02];
  for(const d of dk.slice(1))zs.push(zt-d);
  const rings=zs.map(ringAt);
  const bl=lin(C43.BL),dk_=lin(C43.DK);
  const yl=lin(C43.YL);g.add(profLoftP(rings,80,(q,rg)=>rg.t>=0&&(q[1]<SPLIT-.12||rg.top<SPLIT+.04)?[yl,.32,.1,0]:q[1]<rg.bot+.03&&rg.t<0?[dk_,.7,.2,0]:[bl,.32,.1,0],true,true));
  /* the yellow: below the band line from the cooler group forward, the whole nose below it, the cap over the cab roof */
  g.add(lowerSkin(rings.filter(rg=>D_(rg.z)<=YEND&&rg.top>SPLIT+.04),()=>SPLIT,C43.YL,C43.YL,0,{r:.32,m:.1,M:22}));
  g.add(topSkin(rings.filter(rg=>rg.t>=0&&rg.t<=3.1&&rg.top>CAP+.02),(rg,atY)=>atY(rg,CAP),C43.YL,{r:.32,m:.1,M:30}));
  g.add(topSkin(rings.filter(rg=>rg.t<0||rg.t>=3.1),(rg,atY)=>atY(rg,3.74),C43.RF,{r:.55,m:.25,M:30}));
  /* the windscreen on the rake, the lamp clusters just above the crease */
  surfDecal(D,ringAt,zt-1.565,zt-.675,-1.31,1.31,A.R.ws,.014,16,10);
  surfDecal(D,ringAt,zt-.3,zt-.045,-1.1,1.1,A.R.lamps,.014,16,4);
  const slopeAt=(x,d)=>{const rg=ringAt(zt-d);const y=ringTopY(rg,Math.abs(x));return y===null?rg.top:y};
  const N_=[0,.661,.751];   // the rake's outward normal
  for(const sx of[-1,1]){for(const[x,r]of[[sx*.93,.1],[sx*.73,.085]]){const d=.17,y=slopeAt(x,d),z=zt-d;
      g.add(sphP(r,16,10),{c:0xfffbe6,e:.5,r:.08,s:[1,.8,.55],R:basis([1,0,0],[0,.751,-.661],N_),at:[x,y+.005,z+.006]});v.lamps.push([x,y+.03,z+.03,r])}
    /* lamps' chrome rims, the red tail lamps inside them */
    F.add(torP(.103,.012,18,5),{c:0xb9bec4,m:.8,r:.25,R:basis([1,0,0],N_,[0,.751,-.661]),at:[sx*.93,slopeAt(sx*.93,.17)+.012,zt-.17+.012]});
    g.box(.07,.07,.02,{c:0xff2a1a,e:1.2,r:.2,rot:[-.85,0,0],at:[sx*.62,slopeAt(sx*.62,.15)+.016,zt-.15]})}
  /* "253 001" on the chin, both sides of the front */
  for(const sx of[-1,1])decal(D,[sx*.7,1.2,zt-.27],[1,0,0],nrm3([0,.65,.76]),.6,.12,insetR(A.R.set),{r:.32,m:.1});
  /* the cab sides: the side window raked like the windscreen, the door, its grab rails, the red marker lamp */
  for(const sx of[-1,1]){
    sidePatch(g,ringAt,sx,[[zt-1.87,2.42],[zt-1.2,2.42],[zt-1.68,3.40],[zt-1.87,3.40]],{c:0x0b0c0d,r:.5},null,.009);
    sidePatch(G,ringAt,sx,[[zt-1.84,2.45],[zt-1.245,2.45],[zt-1.70,3.37],[zt-1.84,3.37]],{c:0x1a232b,r:.05,m:.3},null,.014);
    sidePatch(D,ringAt,sx,[[zt-3.06,1.70],[zt-2.34,1.70],[zt-2.34,3.54],[zt-3.06,3.54]],{r:.32,m:.1},A.R.door,.018,2,8);
    for(const d of[2.19,3.01]){const X=sx*(Wd/2+.07);g.tube([X,1.72,zt-d],[X,3.27,zt-d],.018,.018,{c:0xf2f2ee,r:.3},8);for(const y of[1.72,3.27])g.tube([sx*(Wd/2),y,zt-d],[X,y,zt-d],.012,.012,{c:0xf2f2ee,r:.3},6)}
    g.box(.03,.09,.11,{c:0xb0141a,e:.25,r:.25,at:[sx*(ringSideX(ringAt(zt-1.49),1.66)+.015),1.66,zt-1.49]});
    decal(D,[sx*(Wd/2+.019),1.95,zt-3.95],[0,0,-sx],[0,1,0],.78,.13,insetR(A.R.num),{r:.32,m:.1});
    decal(D,[sx*(Wd/2+.008),3.42,zt-3.16],[0,0,-sx],[0,1,0],.1,.1,insetR(A.R.warn),{r:.32,m:.1})}
  /* the bodyside: lettering, louvres under the cantrail, the radiator grille at the back */
  const RG={w:Wd,bot:BOT,top:TOP,shape:'c43'};
  sideDecals(D,Wd/2+.005,2.73,zt-7.2,6.2,.92,A.R.brand,{r:.32,m:.1});
  for(const sx of[1,-1])curvedDecal(D,RG,sx,3.35,3.74,(zt-3.2-h+.06)/2,zt-3.2+h-.06,A.R.louv,3,{r:.5,m:.2});
  sideDecals(D,Wd/2+.005,2.25,zt-15.95,3.3,1.72,A.R.grille,{r:.45,m:.2});
  /* roof: the raised cooler-group hatch, the radiator fan and the exhaust */
  {const z0=zt-14.2,z1=zt-7.0;g.box(Wd-.9,.12,z1-z0,{c:0x4e535a,r:.6,m:.25,at:[0,TOP+.04,(z0+z1)/2]});for(let z=z0+.6;z<z1;z+=1.2)F.box(Wd-.88,.02,.04,{c:0x3a3e44,r:.6,at:[0,TOP+.105,z]})}
  g.cyl(.62,.58,.1,28,{c:0x2b2e32,r:.6,m:.3,at:[0,TOP+.03,zt-15.9]});decal(D,[0,TOP+.085,zt-15.9],[1,0,0],[0,0,-1],1.12,1.12,A.R.louv,{r:.6});
  g.box(.5,.16,.7,{c:0x26282b,r:.7,at:[0,TOP+.06,zt-10.3]});g.cyl(.13,.13,.16,12,{c:0x141516,r:.8,s:[1.6,1,1],at:[0,TOP+.18,zt-10.3]});
  /* the underframe: solebar, fuel tank, air reservoirs, battery boxes, the compressor; buffers and coupling at the back */
  g.box(Wd-.2,.2,len-4.0,{c:C43.DK,r:.7,m:.3,at:[0,1.08,-1.6]});
  g.add(loftP([{z:-2.6,w:2.3,h:.62,yc:.72,e:3},{z:1.8,w:2.3,h:.62,yc:.72,e:3}],32,()=>[lin(0x2a2d30),.6,.3,0],true,true));
  for(const sx of[-1,1]){g.cz(.17,3.0,{c:0x3e4246,r:.5,m:.4,at:[sx*1.0,.86,-5.8]},14);g.box(.55,.5,1.4,{c:0x222426,r:.7,at:[sx*.95,.8,zt-6.6]});
    for(const z of[-2.2,-.4,1.4])F.box(.03,.66,.06,{c:0x45494d,r:.6,m:.4,at:[sx*1.16,.72,z]});F.tube([sx*1.2,.98,-7.2],[sx*1.2,.98,2.6],.02,.02,{c:0x5a5e62,r:.5,m:.5},6);F.tube([sx*1.18,.92,-7.2],[sx*1.18,.92,2.6],.015,.015,{c:0x7a3a1a,r:.6},5)}
  g.box(.9,.55,1.0,{c:0xa6aaae,r:.4,m:.5,at:[-.55,.82,zt-8.4]});g.cx(.22,.9,{c:0x8e9296,r:.4,m:.6,at:[-.55,.82,zt-7.7]},14);
  g.box(Wd-.04,1.1,.08,{c:C43.BL,r:.35,at:[0,1.62,-h+.02]});for(const x of[-.88,.88]){g.cz(.12,.42,{c:0x222222,m:.5,r:.5,at:[x,1.05,-h-.18]},12);g.cz(.19,.05,{c:0x333333,m:.6,r:.4,at:[x,1.05,-h-.4]},16)}
  g.box(.32,.26,.55,{c:0x2b2b2b,m:.5,r:.5,at:[0,.95,-h-.2]});for(const x of[-.4,.4])F.tube([x,1.3,-h-.02],[x*1.1,.75,-h-.2],.03,.03,{c:0x111111,r:.8},6);
  c43Bogie(v,5.1);c43Bogie(v,-5.1);
  hstFine(v,{zt,ringAt,slopeAt,Wd,TOP,h});
  v.cab=[.62,3.0,zt-2.35];v.smoke=[0,TOP+.3,zt-10.3];v.kind='hst';return v}
/* small parts on Medium and High: the bolt rows round the nose moulding, door handles, wipers, the horn grilles,
   grab handles, lifting points */
function hstFine(v,o){const F=v.fg,{zt,ringAt,slopeAt,Wd,TOP,h}=o,S={c:0xb9bcbe,r:.3,m:.75},K={c:0x141516,r:.6,m:.3};
  for(const sx of[-1,1]){
    for(let d=.35;d<3.25;d+=.25){const y=1.53;F.box(.012,.025,.025,{c:0xd9a614,r:.4,at:[sx*(ringSideX(ringAt(zt-d),y)+.016),y,zt-d]})}   // the moulding's bolt row
    F.box(.006,.012,3.0,{c:0x9a7410,r:.5,at:[sx*(ringSideX(ringAt(zt-1.7),1.56)+.014),1.56,zt-1.75]});
    F.box(.03,.1,.04,{...S,at:[sx*(Wd/2+.03),2.56,zt-2.43]});F.box(.03,.05,.08,{...S,at:[sx*(Wd/2+.03),2.2,zt-2.43]});   // door handles
    for(let z=-h+1.2;z<zt-4;z+=2.3)F.box(.06,.05,.12,{...K,at:[sx*(Wd/2-.02),1.12,z]});   // jacking points
    F.box(.04,.04,13.6,{c:0x3e4349,r:.5,at:[sx*(Wd/2-.04),3.77,zt-10.4]})}   // the gutter over the louvres
  /* two wipers on the windscreen, parked along its bottom edge */
  for(const sx of[-1,1]){const x0=sx*.15,d0=.74,y0=slopeAt(x0,d0)+.03;const x1=sx*.95,d1=.78,y1=slopeAt(x1,d1)+.03;F.tube([x0,y0,zt-d0],[x1,y1,zt-d1],.012,.012,K,5);F.tube([x0,y0+.01,zt-d0+.01],[x0+sx*.5,y0+.03,zt-d0-.02],.008,.008,K,5);F.cz(.03,.04,{...K,at:[x0,y0-.01,zt-d0]},8)}
  /* the horn grilles on the cab roof, the radio aerial */
  for(const sx of[-1,1])F.box(.32,.03,.18,{c:0x24272a,r:.6,at:[sx*.45,o.slopeAt(sx*.45,2.3)+.012,zt-2.3]});
  F.tube([.5,TOP+.02,zt-4.6],[.5,TOP+.45,zt-4.6],.01,.005,{c:0x111111},5);F.box(.12,.03,.12,{...K,at:[.5,TOP+.015,zt-4.6]})}
function mk3Coach(idx){const len=22.4,v=newV(len,8.0),g=v.g,D=v.dc;const A=C43_ATLAS();v.atlas=A.tex;const BOT=.98,TOP=3.85,Wd=2.74,h=len/2;
  const rings=[];for(const z of[-h,-h+.12,-h+.4,-h/2,0,h/2,h-.4,h-.12,h])rings.push({z,w:Wd,bot:BOT,top:TOP,shape:'coach',round:Math.abs(z)>h-.2?.12:0});
  g.add(profLoftP(rings,64,()=>[lin(C43.LG),.34,.1,0],true,true));
  g.add(lowerSkin(rings,()=>2.02,C43.BL,C43.BL,0,{r:.34,m:.1,M:18}));g.add(topSkin(rings,(rg,atY)=>atY(rg,3.36),C43.RF,{r:.55,m:.25,M:24}));
  for(const sx of[1,-1]){decal(D,[sx*(Wd/2-.01),2.55,0],[0,0,-sx],[0,1,0],len-4.4,.7,A.R.mk3win,{r:.34,m:.1});for(const z of[-h+1.05,h-1.05])decal(D,[sx*(Wd/2-.005),2.015,z],[0,0,-sx],[0,1,0],.86,2.07,A.R.mk3door,{r:.34,m:.1});
    decal(D,[sx*(Wd/2-.005),1.45,-h+2.6],[0,0,-sx],[0,1,0],.72,.11,A.R.mk3num,{r:.32,m:.1});if(idx===0)decal(D,[sx*(Wd/2-.005),3.07,0],[0,0,-sx],[0,1,0],1.4,.26,A.R.first,{r:.34,m:.1})}
  for(const s of[1,-1]){g.box(1.2,2.3,.3,{c:0x1b1b1b,r:.9,at:[0,2.35,s*(h+.1)]});for(const x of[-.85,.85])g.cz(.12,.3,{c:0x222222,m:.5,r:.5,at:[x,1.05,s*(h+.12)]},12)}
  g.box(2.2,.4,len-6,{c:0x232527,r:.7,at:[0,.78,0]});for(const sx of[-1,1])g.cz(.16,4,{c:0x3e4246,r:.5,m:.4,at:[sx*.85,.78,-1.5]},12);
  bogie(v,8.0,2.6,.46);bogie(v,-8.0,2.6,.46);couplers(v,'none');v.kind='coach';return v}

/* ---------- Union Pacific Big Boy 4014: a 4-8-8-4 articulated freight giant. Two engine units of eight drivers
   each under one huge boiler, a four-wheel leading truck, a four-wheel trailing truck under the wide firebox, a
   graphite smokebox with a centre headlight and number boards, a double stack, air pumps on the pilot deck, and a
   long seven-axle tender lettered UNION PACIFIC. (Compressed in length so the engine and tender still fit the
   turntables, like the other engines.) ---------- */
function buildBigBoy(){const v=newV(16.4,4.6),g=v.g,G=v.gl,D=v.dc;
  const BK=0x17181a,GR=0x56595c,ST=0x8d9297,WH=0xeeeeea,RD=0xb02a1e;const K={c:BK,r:.45,m:.35},Gp={c:GR,r:.5,m:.45},S={c:ST,r:.28,m:.9},W={c:WH,r:.4,m:.1};
  const A=atlas({num:[256,110,(x,w,h)=>{x.fillStyle='#17181a';x.fillRect(0,0,w,h);x.fillStyle='#eeeeea';x.font='700 90px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('4014',w/2,h/2+4)}],
    board:[200,80,(x,w,h)=>{x.fillStyle='#111';x.fillRect(0,0,w,h);x.fillStyle='#fff7d8';x.font='700 56px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('4014',w/2,h/2+3)}],
    plate:[160,160,(x,w,h)=>{x.fillStyle='#17181a';x.fillRect(0,0,w,h);x.strokeStyle='#eeeeea';x.lineWidth=8;x.beginPath();x.arc(w/2,h/2,w*.42,0,7);x.stroke();x.fillStyle='#eeeeea';x.font='700 44px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('4014',w/2,h/2+2)}],
    xnum:[256,72,(x,w,h)=>{x.fillStyle='#141516';x.fillRect(0,0,w,h);x.fillStyle='#eeeeea';x.font='700 58px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('X4014',w/2,h/2+3)}]});
  v.atlas=A.tex;const rp=1.78,top=4.45,br=1.16;
  // frames, running boards, pilot deck
  for(const sx of[-1,1]){g.box(.06,1.0,15.2,{...K,at:[sx*.62,1.05,.4]});g.box(.5,.06,12.2,{...K,at:[sx*1.3,rp,.6]});g.box(.05,.22,12.2,{...K,at:[sx*1.55,rp-.11,.6]})}
  g.box(1.2,.32,15.2,{...K,at:[0,.84,.4]});
  /* the front end, as on 4014: a long, high pilot deck reaching well out ahead of the smokebox over the leading truck,
     a lip round its edge; at its front a tall housing with two louvred grilles, the headlight on top between the
     number board and the Union Pacific shield, handrails round it; the two cross-compound air pumps on the deck behind
     it; under the deck the end beam, the knuckle coupler and a cast pilot of upright bars sloping down to the rail,
     with footboards at the corners */
  const dy=1.78,dz0=6.85,dz1=10.3;g.box(3.1,.08,dz1-dz0,{...K,at:[0,dy-.04,(dz0+dz1)/2]});
  for(const sx of[-1,1])g.box(.06,.14,dz1-dz0,{...K,at:[sx*1.57,dy-.02,(dz0+dz1)/2]});
  g.box(3.1,.62,.24,{...K,at:[0,dy-.4,dz1-.08]});g.box(2.6,.06,.04,{c:0x2a2b2d,r:.4,m:.4,at:[0,dy-.2,dz1+.05]});
  g.box(.42,.32,.42,{c:0x222326,r:.45,m:.4,at:[0,1.0,dz1+.22]});g.box(.3,.26,.14,{c:0x222326,r:.45,m:.4,at:[-.06,1.0,dz1+.48]});g.box(.16,.3,.16,{c:0x222326,r:.45,m:.4,at:[.12,1.0,dz1+.5]});
  {const ty=1.2,by=.2,tz=dz1+.02,bz=dz1+.7,L=Math.hypot(ty-by,bz-tz),ang=Math.atan2(bz-tz,ty-by);
    for(let k=0;k<11;k++){const x=-1.25+k*.25,w=lerp(1,.82,Math.abs(x)/1.25);g.box(.09,L,.14,{...K,rot:[ang,0,0],at:[x*w,(ty+by)/2,(tz+bz)/2]})}
    for(const y of[.5,.9])g.box(2.7,.06,.06,{...K,at:[0,y,lerp(bz,tz,(y-by)/(ty-by))-.05]});
    for(const sx of[-1,1]){g.box(.1,L,.7,{...K,rot:[ang,0,0],at:[sx*1.35,(ty+by)/2,(tz+bz)/2-.25]});g.box(.55,.05,.32,{...K,at:[sx*1.3,.45,dz1+.6]})}}
  // the housing at the front of the deck, its two louvred grilles, a cap
  const hz=dz1-.52,hh=1.15;g.box(2.7,hh,.95,{...K,at:[0,dy+hh/2,hz]});g.box(2.78,.06,1.02,{...K,at:[0,dy+hh+.03,hz]});
  for(const sx of[-1,1]){g.box(.86,.72,.03,{c:0x0c0c0d,r:.6,at:[sx*.6,dy+.62,dz1-.035]});for(let k=0;k<9;k++)g.box(.82,.035,.07,{...K,rot:[-.5,0,0],at:[sx*.6,dy+.32+k*.075,dz1-.02]});
    g.box(.94,.05,.05,{...K,at:[sx*.6,dy+.99,dz1-.02]});g.box(.94,.05,.05,{...K,at:[sx*.6,dy+.25,dz1-.02]})}
  // the headlight on top, the number board beside it, the shield on the other side
  const hy=dy+hh+.34;g.box(.5,.1,.45,{...K,at:[0,dy+hh+.11,dz1-.4]});g.cz(.3,.48,{...K,at:[0,hy,dz1-.4]},22);g.cz(.34,.06,{...K,at:[0,hy,dz1-.14]},22);g.cz(.27,.03,{c:0xfff6d8,e:.6,r:.1,at:[0,hy,dz1-.12]},22);
  g.box(.7,.06,.3,{...K,at:[0,hy+.36,dz1-.3]});v.lamps.push([0,hy,dz1-.1,.26]);
  g.box(.5,.24,.12,{...K,at:[.62,hy-.02,dz1-.32]});decal(D,[.62,hy-.02,dz1-.255],[1,0,0],[0,1,0],.44,.18,A.R.board);
  g.box(.4,.42,.06,{...K,at:[-.62,hy+.02,dz1-.3]});decal(D,[-.62,hy+.02,dz1-.267],[1,0,0],[0,1,0],.36,.36,A.R.plate);
  // the air pumps on the deck behind the housing: steam cylinder over air cylinder, a valve chest between, caps and bands
  const apz=dz1-1.75;for(const sx of[-1,1]){const ap=[sx*.92,0,apz];
    g.cyl(.2,.2,.55,16,{...K,at:[ap[0],dy+.32,ap[2]]});g.cyl(.17,.17,.5,16,{...K,at:[ap[0],dy+.98,ap[2]]});g.box(.3,.22,.3,{...K,at:[ap[0],dy+.66,ap[2]]});
    g.cyl(.22,.22,.05,16,{...K,at:[ap[0],dy+.6,ap[2]]});g.cyl(.19,.19,.06,16,{...K,at:[ap[0],dy+1.25,ap[2]]});g.cyl(.22,.22,.06,16,{...K,at:[ap[0],dy+.06,ap[2]]});
    // handrails: up at the front corners and across over the housing, back along the deck, and up to the smokebox
    g.tube([sx*1.47,dy,dz1-.05],[sx*1.47,dy+1.55,dz1-.05],.025,.025,S,6);g.tube([sx*1.47,dy+1.55,dz1-.05],[sx*1.47,dy+1.55,dz1-1.3],.022,.022,S,6);
    g.tube([sx*1.47,dy+1.55,dz1-1.3],[sx*1.47,dy,dz1-1.3],.022,.022,S,6);g.tube([sx*1.47,dy,dz0+.25],[sx*1.47,dy+1.05,dz0+.25],.025,.025,S,6);
    g.tube([sx*1.47,dy+1.05,dz0+.25],[sx*.98,top-br+.72,7.25],.025,.025,S,6)}
  g.tube([-1.47,dy+1.55,dz1-.05],[1.47,dy+1.55,dz1-.05],.022,.022,S,6);
  // smokebox (graphite), door, headlight, number boards, double stack
  const sy=top-br;g.cz(br+.02,2.2,{...Gp,at:[0,sy,6.55]},40);g.lathe([[br-.02,0],[br-.04,.05],[.95,.1],[.5,.14],[0,.16]],{...Gp,rot:[PI/2,0,0],at:[0,sy,7.64]},40);
  // the smokebox door: a flat ring round a domed door, two hinge straps, the round number plate
  g.cz(1.0,.06,{...Gp,at:[0,sy,7.7]},36);for(const y of[.38,-.38])g.box(1.5,.09,.05,{c:0x3e4144,r:.45,m:.5,at:[0,sy+y,7.76]});g.cz(.1,.1,{...S,at:[0,sy,7.8]},12);
  decal(D,[0,sy-.1,7.765],[1,0,0],[0,1,0],.5,.5,A.R.plate);
  // the bell on top of the smokebox, just behind the X4014 plate
  g.lathe([[.2,0],[.19,.05],[.14,.18],[.1,.28],[0,.3]],{c:0x2a2b2d,r:.35,m:.6,rot:[PI,0,0],at:[0,top+.5,7.05]},16);g.box(.5,.05,.05,{...K,at:[0,top+.52,7.05]});for(const sx of[-1,1])g.box(.04,.5,.04,{...K,at:[sx*.24,top+.27,7.05]});
  for(const dz of[-.42,.42])g.lathe([[.3,0],[.27,.06],[.25,.3],[.27,.36],[.3,.42],[.26,.44]],{...K,at:[0,top-.05,6.4+dz]},20);g.box(.66,.22,1.5,{...K,at:[0,top+.03,6.4]});
  // the boiler: long, fat, black, with sand and steam domes, a whistle, handrails, and the wide firebox at the back
  const bring=(z,r)=>({z,w:r*2,bot:top-2*r,top,shape:'round',round:1});const bl=lin(BK);
  g.add(profLoftP([bring(-4.6,br),bring(1.0,br),bring(5.45,br-.04)],52,()=>[bl,.42,.35,0],false,false));
  for(const z of[-3,-1,1,3])g.add(cylP(br+.015,br+.015,.08,44,false),{...K,r:.3,rot:[PI/2,0,0],at:[0,top-br,z]});
  for(const[z,l,h]of[[3.9,1.6,.4],[.2,2.2,.45],[-2.6,1.2,.38]])g.lathe([[.48,0],[.46,.08],[.38,.2],[.2,h],[0,h+.04]],{...K,s:[1,1,l],at:[0,top-.1,z]},24);
  g.lathe([[.06,0],[.06,.4],[.1,.42],[.1,.62],[0,.64]],{c:0xb8923a,r:.25,m:.95,at:[.3,top-.08,-1.5]},12);
  for(const sx of[-1,1])railP(g,[[sx*.95,top-.35,5.3],[sx*.95,top-.38,-4.2]],.02,S);
  const fb=z=>({z,w:3.0,bot:2.05,top:top-.04,shape:'round',round:.65});g.add(profLoftP([fb(-6.0),fb(-4.5)],48,()=>[lin(GR),.5,.45,0],false,false));
  // air pumps on the pilot deck, piping, feedwater heater over the smokebox
  g.box(1.1,.35,.6,{...K,at:[0,top+.08,5.1]});
  for(const sx of[-1,1])g.tube([sx*1.32,2.0,6.6],[sx*1.32,2.0,-4],.05,.05,K,6);
  // two engine units: cylinders, eight drivers each (white-walled), Walschaerts motion on both
  const dr=.8;const front=[5.0,3.68,2.36,1.04],rear=[-.75,-2.07,-3.39,-4.71];
  for(const[zc]of[[6.55],[.55]])for(const sx of[-1,1]){g.cz(.46,1.4,{...K,at:[sx*1.36,1.2,zc]},26);for(const e of[-1,1])g.lathe([[.48,0],[.46,.06],[0,.1]],{...S,rot:[e*PI/2,0,0],at:[sx*1.36,1.2,zc+e*.7]},20);
    g.box(.06,.06,1.3,{...S,at:[sx*1.36,1.38,zc-1.3]});g.box(.06,.06,1.3,{...S,at:[sx*1.36,1.02,zc-1.3]})}
  wheels(v,front,dr,0x1c1c1e,true);wheels(v,rear,dr,0x1c1c1e,true);wheels(v,[8.75,6.7],.56,0x1c1c1e,true);
  /* the four-wheel leading truck, reaching out under the pilot deck well ahead of the smokebox as on 4014: big spoked
     wheels, outside frames over the wheel tops with pedestal straps down to silver axle caps, a leaf spring over each
     axle, and the bolster across under the deck */
  const lz=(8.75+6.7)/2;for(const sx of[-1,1]){const x=sx*.86;g.box(.11,.18,2.75,{...K,at:[x,1.2,lz]});g.box(.08,.08,1.5,{...K,at:[x,1.32,lz]});
    for(const z of[8.75,6.7]){for(const dz of[-.18,.18])g.box(.07,.62,.07,{...K,at:[sx*.84,.88,z+dz]});g.box(.1,.09,.45,{...K,at:[sx*.84,.58,z]});g.cx(.08,.08,{...S,at:[sx*.84,.56,z]},12);
      for(let k=0;k<3;k++)g.box(.12,.035,.56-k*.13,{...K,at:[x,1.31+k*.04,z]})}}
  g.box(1.8,.22,.4,{...K,at:[0,1.25,lz]});g.cyl(.16,.16,.35,12,{...K,at:[0,1.5,lz]});wheels(v,[-5.7,-6.65],.55,0x1c1c1e,true);
  for(const sx of[-1,1])for(const z of[...front,...rear])g.add(cylP(dr+.005,dr+.005,.04,32,false),{c:WH,r:.5,rot:[0,0,PI/2],at:[sx*.89,dr,z]});
  const mk=(w,h,l,o)=>{const q=new GB();q.box(w,h,l,o);return q.mesh()};
  const crod=mk(.08,.16,4.3,S),conrod=mk(.09,.18,1,S),ecc=mk(.05,.08,1,S);const pg=new GB();pg.box(.06,.06,1.0,{c:0xb8bcc0,r:.2,m:1,at:[0,0,.45]});pg.box(.18,.34,.34,{c:0x6a6e73,r:.4,m:.8});const pist=pg.mesh();
  const U=front[2]-rear[2];for(const[dz,ph]of[[0,0],[U,.8]])for(const sx of[-1,1])v.parts.push({m:crod,kind:'crod',side:sx,dz,ph},{m:conrod,kind:'conrod',side:sx,dz,ph},{m:pist,kind:'piston',side:sx,dz,ph},{m:ecc,kind:'ecc',side:sx,dz,ph});
  v.rod={px:1.0,cx:1.36,cx2:1.18,ex:1.2,wy:dr,rc:.36,erc:.24,wz:rear[2],wmid:(rear[0]+rear[3])/2,cy:1.2,lr:3.05,link:[rear[0]+.5,1.7]};
  // cab: big all-steel cab with two side windows, roof vents, number on the side
  const c0=-5.1,c1=-7.95,cc=(c0+c1)/2,cl=c0-c1;g.box(3.1,.06,cl,{c:0x3e3328,r:.9,mode:2,at:[0,rp+.25,cc]});
  for(const sx of[-1,1]){g.box(.06,1.15,cl,{...K,at:[sx*1.55,rp+.8,cc]});g.box(.06,.9,.3,{...K,at:[sx*1.55,3.4,c0-.15]});g.box(.06,.9,.25,{...K,at:[sx*1.55,3.4,cc]});g.box(.06,.9,.2,{...K,at:[sx*1.55,3.4,c1+.1]});
    g.box(.06,.25,cl,{...K,at:[sx*1.55,3.97,cc]});for(const z of[c0-.75,cc-.65])G.box(.02,.7,.62,{c:0x203038,r:.05,m:.2,at:[sx*1.55,3.38,z]});decal(D,[sx*1.585,2.55,cc],[0,0,-sx],[0,1,0],1.3,.56,A.R.num)}
  g.box(3.1,1.65,.06,{...K,at:[0,2.625,c0]});g.box(3.1,.15,.06,{...K,at:[0,4.125,c0]});g.box(1.72,.6,.06,{...K,at:[0,3.75,c0]});for(const sx of[-1,1])g.box(.17,.6,.06,{...K,at:[sx*1.465,3.75,c0]});
  for(const sx of[-1,1])G.box(.52,.6,.02,{c:0x203038,r:.05,m:.2,at:[sx*1.12,3.75,c0+.04]});
  g.add(loftP([{z:c0+.15,w:3.4,h:.46,yc:4.18,e:2.6},{z:c1-.3,w:3.4,h:.46,yc:4.18,e:2.6}],44,()=>[lin(BK),.45,.35,0],true,true));
  // cab interior (the generic steam cab is built in the game; this backhead shows through the windows)
  const it=v.it;const bz=c0-.06;it.cz(1.1,.06,{c:0x2a2826,r:.55,m:.6,at:[0,top-1.15,bz]},28);it.box(.6,.42,.05,{c:0x231d19,r:.5,m:.5,at:[0,2.3,bz-.06]});it.box(.5,.3,.04,{c:0xff7a20,e:6,r:.6,at:[0,2.3,bz-.09]});
  bigBoyFine(v,{rp,top,br,sy,dr,front,rear,c0,c1,dy,dz0,dz1});g.box(.82,.24,.05,{c:0x141516,r:.5,m:.3,at:[0,top+.14,7.42]});decal(D,[0,top+.14,7.447],[1,0,0],[0,1,0],.78,.21,A.R.xnum);
  v.cab=[-1.0,3.6,-6.15];v.smoke=[0,top+.45,6.4];v.kind='bigboy';
  /* the long front end makes the engine 2.2 m longer: everything moves back 1.1 m so the cab end still meets the tender */
  shiftV(v,-1.1);return v}
/* move a whole vehicle along its length (geometry, wheels and rods, cab, smoke, lamps) and lengthen it to match */
function shiftV(v,dz){for(const g of[v.g,v.gl,v.it,v.dc,v.fg]){if(!g)continue;for(let k=2;k<g.P.length;k+=3)g.P[k]+=dz}
  for(const p of v.parts)p.z=(p.z||0)+dz;if(v.cab)v.cab[2]+=dz;if(v.smoke)v.smoke[2]+=dz;for(const l of v.lamps)l[2]+=dz;
  if(v.rod){v.rod.wz+=dz;v.rod.wmid+=dz;if(v.rod.link)v.rod.link=[v.rod.link[0]+dz,v.rod.link[1]]}v.len+=Math.abs(dz)*2}
/* the Big Boy's fine detail, drawn on Medium and High (v.fg): the big steam and exhaust pipes along the boiler,
   handrail stanchions, rivet rings and door dogs on the smokebox, the bell, class lamps and front steps, cut levers
   and the knuckle coupler, cylinder head studs and drain cocks, mechanical lubricators, air reservoirs under the
   running boards, sand pipes to the rails, brake shoes on every driver, truck side frames, the turbo-generator, safety
   valves, the grey panel on the fireman's side of the firebox, grab irons and steps at the cab */
function bigBoyFine(v,o){const f=v.fg;const{rp,top,br,sy,dr,front,rear,c0,c1,dy,dz0,dz1}=o;
  const K={c:0x17181a,r:.4,m:.35},K2={c:0x1f2022,r:.55,m:.3},S={c:0x8d9297,r:.28,m:.9},GY={c:0x8b8f92,r:.45,m:.5},BR={c:0x3a3226,r:.6,m:.5};
  const path=(pts,r,mat)=>{for(let k=0;k<pts.length-1;k++){f.tube(pts[k],pts[k+1],r,r,mat,10);if(k)f.add(sphP(r,10,6),{...mat,at:pts[k]})}};
  for(const sx of[-1,1]){
    // the big pipes: the rear engine's exhaust forward to the smokebox, the dry pipes from the dome to both engines
    path([[sx*1.36,1.62,1.15],[sx*1.3,2.3,1.6],[sx*1.18,2.42,2.4],[sx*1.18,2.42,5.2],[sx*1.0,2.6,5.7]],.15,K2);
    path([[sx*.5,top-.05,.5],[sx*.98,3.6,1.3],[sx*1.17,2.95,2.6],[sx*1.2,2.85,4.9],[sx*1.3,1.95,6.1],[sx*1.36,1.7,6.4]],.12,K2);
    path([[sx*.62,top-.12,-.1],[sx*1.0,3.4,.1],[sx*1.22,2.3,.35],[sx*1.36,1.72,.5]],.11,K2);
    for(const z of[2.1,3.4,4.6])f.cyl(.135,.135,.04,12,{...S,rot:[PI/2,0,0],at:[sx*1.18,2.42,z]});
    // handrail stanchions along the boiler
    for(let z=-4.1;z<=5.2;z+=.92)f.tube([sx*.87,top-.4,z],[sx*.95,top-.35,z],.016,.016,S,5);
    // washout plugs on the firebox, the grey panel and pipes on the fireman's side
    for(const z of[-5.8,-5.2,-4.7])for(const y of[2.6,3.3])f.cx(.045,.06,{...K,at:[sx*1.51,y,z]},8);
    if(sx>0){f.box(.08,.75,1.05,{...GY,at:[1.53,2.75,-4.95]});f.box(.09,.06,1.12,{...K,at:[1.535,3.15,-4.95]});f.box(.09,.06,1.12,{...K,at:[1.535,2.36,-4.95]});
      for(const k of[0,1,2])f.cx(.035,.05,{...S,at:[1.58,2.5+k*.25,-5.35]},8)}
    // air reservoirs under the running boards
    f.cz(.2,2.8,{...K,at:[sx*1.28,1.52,-2.6]},16);for(const z of[-3.95,-1.25])f.add(sphP(.2,12,6),{...K,s:[1,1,.5],at:[sx*1.28,1.52,z]});
    for(const z of[-3.6,-1.6])f.box(.08,.3,.08,{...K,at:[sx*1.28,1.65,z]});
    // mechanical lubricators on the running boards over the cylinders, with their drive rods
    for(const z of[6.0,-.1]){f.box(.3,.34,.5,{...K,at:[sx*1.3,rp+.2,z]});f.box(.32,.04,.52,{...S,at:[sx*1.3,rp+.38,z]});f.tube([sx*1.42,rp+.1,z-.25],[sx*1.5,1.2,z-1.4],.015,.015,S,5)}
    // cylinders: head studs round both ends, cladding bands, drain cocks
    for(const zc of[6.55,.55]){for(const e of[-1,1])for(let k=0;k<14;k++){const a=k/14*2*PI;f.cz(.022,.05,{...S,at:[sx*1.36+Math.cos(a)*.4,1.2+Math.sin(a)*.4,zc+e*.73]},6)}
      for(const dz of[-.35,.35])f.cz(.475,.05,{...K,at:[sx*1.36,1.2,zc+dz]},26);
      for(const dz of[-.5,0,.5])f.tube([sx*1.36,.74,zc+dz],[sx*1.4,.45,zc+dz+.1],.018,.018,S,5)}
    // sand pipes from the domes down to the rail ahead of the drivers
    for(const[zd,zs]of[[3.9,[5.0,3.68]],[3.9,[2.36]],[-2.6,[-.75,-2.07]],[-2.6,[-3.39]]])for(const zw of zs){const zt=zw+dr+.12;
      path([[sx*.42,top-.15,zd],[sx*1.02,3.0,(zd+zt)/2],[sx*1.08,1.82,zt],[sx*.8,.35,zt]],.018,K)}
    // brake shoes and hangers on every driver
    for(const z of[...front,...rear]){f.box(.13,.42,.12,{...K2,rot:[.12,0,0],at:[sx*.72,dr,z-dr-.07]});f.tube([sx*.72,dr+.2,z-dr-.06],[sx*.68,1.15,z-dr+.05],.025,.025,K,5)}
    // leading and trailing truck side frames with journal boxes
    for(const[z0,z1,y,r]of[[-6.65,-5.7,.55,.55]]){f.box(.1,.22,z1-z0+.8,{...K,at:[sx*.93,y+.05,(z0+z1)/2]});
      for(const z of[z0,z1]){f.box(.18,.3,.3,{...K2,at:[sx*.95,y,z]});f.cx(.08,.08,{...S,at:[sx*1.06,y,z]},10)}}
    // steps: at the front of the running board, at the cab, and grab irons beside the cab door
    for(const z of[dz0+.3,c1+.45]){f.box(.4,.04,.25,{...K,at:[sx*1.45,.75,z]});f.tube([sx*1.32,.75,z-.1],[sx*1.42,rp,z-.1],.02,.02,K,5);f.tube([sx*1.32,.75,z+.1],[sx*1.42,rp,z+.1],.02,.02,K,5)}
    for(const z of[c1+.12,c0-.12])f.tube([sx*1.62,2.2,z],[sx*1.62,3.6,z],.018,.018,S,5);
    // class lamps on the pilot deck corners
    f.box(.16,.22,.16,{...K,at:[sx*1.15,dy+1.3,dz1-.25]});f.box(.1,.1,.02,{c:0x2a6a3a,r:.2,e:.3,at:[sx*1.15,dy+1.32,dz1-.16]})}
  // the front: rivet rings and door dogs on the smokebox, the handrail across the door, the bell, the cut levers and
  // the knuckle coupler, the air pumps' banding and piping
  for(const z of[5.55,7.5])for(let k=0;k<40;k++){const a=k/40*2*PI;f.cz(.025,.04,{...K,at:[Math.cos(a)*(br+.03),sy+Math.sin(a)*(br+.03),z]},5)}
  for(let k=0;k<12;k++){const a=k/12*2*PI+.26;f.box(.06,.12,.08,{...K,rot:[0,0,a],at:[Math.cos(a)*1.02,sy+Math.sin(a)*1.02,7.72]})}
  // the cut levers along the end beam, the brake and signal hoses
  
  path([[-1.35,1.5,dz1+.06],[-.25,1.5,dz1+.06],[-.2,1.2,dz1+.28]],.018,S);path([[1.35,1.5,dz1+.06],[.25,1.5,dz1+.06],[.2,1.2,dz1+.28]],.018,S);
  for(const sx of[-1,1]){path([[sx*.5,1.3,dz1+.05],[sx*.55,1.05,dz1+.3],[sx*.6,.95,dz1+.42]],.03,K);f.box(.08,.08,.1,{...S,at:[sx*.6,.95,dz1+.45]})}
  const apz=dz1-1.75;for(const sx of[-1,1]){for(const y of[dy+.12,dy+.86])f.cyl(.215,.215,.03,14,{...S,at:[sx*.92,y,apz]});path([[sx*.92,dy+1.05,apz-.17],[sx*.85,dy+1.2,apz-.6],[sx*.7,sy+.2,7.4]],.04,K);path([[sx*.78,dy+.3,apz-.15],[sx*.6,dy+.1,apz-.6],[sx*.6,dy+.05,6.95]],.04,K)}
  // on top: the turbo-generator behind the stack, safety valves ahead of the cab, a steam turret
  f.cx(.15,.55,{...K,at:[.42,top+.12,5.45]},14);f.tube([.7,top+.12,5.45],[.75,top+.45,5.4],.04,.04,K,6);
  for(const x of[-.3,-.1,.1,.3])f.lathe([[.08,0],[.08,.18],[.11,.2],[.07,.3],[0,.32]],{...BR,at:[x,top-.12,-4.3]},10);
  f.box(.5,.25,.35,{...K,at:[0,top+.05,-3.7]});for(const sx of[-1,1])f.tube([sx*.2,top+.1,-3.7],[sx*1.0,3.9,-4.6],.035,.035,K,6);
  // the cab: a roof vent hatch, window sunshade rails and arm rests
  f.box(.9,.12,.8,{...K,at:[0,4.33,(c0+c1)/2]});for(const sx of[-1,1]){f.box(.1,.05,1.6,{...K,at:[sx*1.6,3.75,(c0+c1)/2-.2]});f.box(.08,.08,1.3,{...K,at:[sx*1.6,3.05,(c0+c1)/2-.2]})}}
function buildBigBoyTender(){const v=newV(8.6,3.0),g=v.g,D=v.dc;const BK=0x17181a;const K={c:BK,r:.45,m:.35};
  const A=atlas({name:[1024,96,(x,w,h)=>{x.fillStyle='#17181a';x.fillRect(0,0,w,h);x.fillStyle='#eeeeea';x.font='700 78px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('UNION   PACIFIC',w/2,h/2+4)}]});v.atlas=A.tex;
  const rings=[];for(const z of[-4.3,-4.1,4.1,4.3])rings.push({z,w:3.1,bot:1.25,top:4.15,shape:'carbody',round:.15});g.add(profLoftP(rings,48,()=>[lin(BK),.42,.35,0],true,true));
  g.box(2.9,.1,3.2,{c:0x0d0d0f,r:.8,at:[0,4.1,2.2]});for(let k=0;k<60;k++){const x=(k%6-2.5)*.42,z=1.0+Math.floor(k/6)*.25;g.box(.3,.22,.3,{c:k%3?0x0d0d0f:0x202024,r:.3,m:.2,rot:[k,k*2,k*3],at:[x,4.18,z]})}
  for(const sx of[-1,1])decal(D,[sx*1.555,3.15,-.2],[0,0,-sx],[0,1,0],6.8,.62,A.R.name);
  g.box(2.0,.3,8.2,{...K,at:[0,1.1,0]});for(const sx of[-1,1])g.box(.08,.5,8.0,{...K,at:[sx*.95,.85,0]});
  wheels(v,[3.4,2.45,1.45,.45,-.55,-1.55,-2.55,-3.5].slice(0,7).map(z=>z),.42,0x1c1c1e,false);
  g.box(2.8,.5,.16,{...K,at:[0,1.15,-4.35]});g.box(.32,.26,.5,{c:0x2b2b2b,m:.5,r:.5,at:[0,.98,-4.55]});
  // fine detail (Medium and High): truck side frames and journal boxes, rivet rows, the ladder and grab irons at the
  // back, the handrail along the top, the water hatch, steps, air hoses
  {const f=v.fg,K2={c:0x202123,r:.5,m:.35},S={c:0x8d9297,r:.28,m:.9};const ws=[3.4,2.45,1.45,.45,-.55,-1.55,-2.55];
    for(const sx of[-1,1]){for(const[z0,z1]of[[1.45,3.4],[-2.55,.45]]){f.box(.1,.3,z1-z0+.9,{...K2,at:[sx*.95,.5,(z0+z1)/2]});f.box(.12,.12,z1-z0+.5,{...K2,at:[sx*.97,.75,(z0+z1)/2]})}
      for(const z of ws){f.box(.2,.28,.3,{...K2,at:[sx*.98,.42,z]});f.cx(.08,.08,{...S,at:[sx*1.1,.42,z]},10)}
      for(const y of[1.4,4.05])for(let k=0;k<44;k++)f.cx(.018,.02,{...K2,at:[sx*1.56,y,-4.2+k*.195]},5);
      for(const z of[-4.0,4.0])for(const y of[1.45,2.3,3.15,4.0])f.cx(.016,.02,{...K2,at:[sx*1.56,y,z]},5);
      f.tube([sx*1.45,4.25,-4.1],[sx*1.45,4.25,1.0],.018,.018,S,5);for(let z=-4.0;z<=1.0;z+=1.25)f.tube([sx*1.45,4.15,z],[sx*1.45,4.25,z],.015,.015,S,4);
      f.box(.4,.04,.25,{c:0x17181a,r:.45,at:[sx*1.4,.85,-4.0]});f.tube([sx*1.5,.85,-4.25],[sx*1.55,1.3,-4.25],.02,.02,K2,5);
      f.tube([sx*.4,1.0,-4.4],[sx*.45,.75,-4.65],.03,.03,K2,6)}
    for(let k=0;k<8;k++)f.box(.5,.03,.03,{...S,at:[.9,1.5+k*.33,-4.37]});for(const x of[.65,1.15])f.tube([x,1.4,-4.37],[x,4.25,-4.37],.018,.018,S,5);
    f.cyl(.38,.38,.12,18,{c:0x17181a,r:.45,at:[0,4.15,-2.2]});f.cyl(.4,.4,.04,18,{...K2,at:[0,4.22,-2.2]})}
  v.kind='tender';return v}

/* ---------- China Railways QJ "Qianjin" (前进, "forward"), Datong 1956-88: a 2-10-2 heavy freight engine, 4,700 built.
   1,500 mm drivers, a 920 mm leading pony, a 1,120 mm trailing truck under the wide firebox, a big boiler pitched high
   over the wheels, tall smoke deflectors either side of the smokebox, twin headlights stacked on the smokebox door
   over a red number plate, a red buffer beam with the people's-railway emblem and a red stepped pilot, red wheels,
   an enclosed cab, and a long six-axle tender with a red line along its sill. (Driver's cab on the left.) ---------- */
const QJ={BK:0x161718,GR:0x3c3f42,RD:0xb3231c,WH:0xeeeeea};
function crEmblem(x,cx,cy,r,col){x.strokeStyle=col;x.fillStyle=col;x.lineWidth=r*.12;x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();
  x.fillRect(cx-r*.55,cy-r*.08,r*1.1,r*.16);x.fillRect(cx-r*.09,cy-r*.08,r*.18,r*.62);x.fillRect(cx-r*.42,cy+r*.48,r*.84,r*.14);   // the rail in section
  x.beginPath();x.moveTo(cx-r*.5,cy-r*.12);x.lineTo(cx,cy-r*.68);x.lineTo(cx+r*.5,cy-r*.12);x.lineTo(cx+r*.3,cy-r*.12);x.lineTo(cx,cy-r*.44);x.lineTo(cx-r*.3,cy-r*.12);x.fill()}   // 人 over it
function buildQJ(){const v=newV(16.0,4.4),g=v.g,G=v.gl,D=v.dc;
  const{BK,GR,RD,WH}=QJ;const K={c:BK,r:.45,m:.35},Gp={c:GR,r:.5,m:.45},S={c:0x8d9297,r:.28,m:.9},R={c:RD,r:.4,m:.15},W={c:WH,r:.4,m:.1},BD={c:0xaeb2b5,r:.3,m:.85};
  const CJK='"WenQuanYi Zen Hei","Noto Sans CJK SC",sans-serif';
  const A=atlas({plate:[256,96,(x,w,h)=>{x.fillStyle='#b3231c';x.fillRect(0,0,w,h);x.strokeStyle='#eeeeea';x.lineWidth=5;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#eeeeea';x.font='700 66px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('6814',w/2,h/2+3)}],
    num:[256,96,(x,w,h)=>{x.fillStyle='#161718';x.fillRect(0,0,w,h);x.fillStyle='#e6e2d6';x.font='700 66px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('6814',w/2,h/2+3)}],
    qjp:[256,72,(x,w,h)=>{x.fillStyle='#161718';x.fillRect(0,0,w,h);x.strokeStyle='#c9c4b4';x.lineWidth=4;x.strokeRect(4,4,w-8,h-8);x.fillStyle='#d8d4c8';x.font='700 46px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('QJ 6814',w/2,h/2+2)}],
    beam:[600,124,(x,w,h)=>{x.fillStyle='#b3231c';x.fillRect(0,0,w,h);x.fillStyle='#f2f0ea';x.fillRect(0,4,w,3);x.fillRect(0,h-7,w,3);crEmblem(x,w*.43,h/2,40,'#f2f0ea');
      x.fillStyle='#f2f0ea';x.textBaseline='middle';x.textAlign='center';x.font=`700 54px ${CJK}`;x.fillText('前进',w*.24,h/2+2);x.font='700 60px Arial, sans-serif';x.fillText('6814',w*.66,h/2+3)}],
    slogan:[256,64,(x,w,h)=>{x.fillStyle='#b3231c';x.fillRect(0,0,w,h);x.fillStyle='#f6e7b0';x.font=`700 40px ${CJK}`;x.textAlign='center';x.textBaseline='middle';x.fillText('安全正点',w/2,h/2+2)}]});
  v.atlas=A.tex;const rp=2.05,yb=3.2,br=1.0,top=yb+br;
  /* frames, the high running boards (white edged) from the cab to the smokebox, the drop to the front deck */
  for(const sx of[-1,1]){g.box(.08,1.0,14.6,{...K,at:[sx*.6,1.25,0]});g.box(.55,.06,11.3,{...K,at:[sx*1.32,rp,.7]});g.box(.04,.14,11.3,{...K,at:[sx*1.6,rp-.05,.7]});g.box(.045,.03,11.3,{...W,at:[sx*1.625,rp-.08,.7]})}
  g.box(1.1,.35,14.6,{...K,at:[0,.95,0]});
  {const L=Math.hypot(.7,.43),a=Math.atan2(.43,.7);g.box(3.2,.06,L,{...K,rot:[a,0,0],at:[0,1.835,6.65]});for(const sx of[-1,1]){g.box(.04,.14,L,{...K,rot:[a,0,0],at:[sx*1.6,1.79,6.65]});g.box(.045,.03,L,{...W,rot:[a,0,0],at:[sx*1.625,1.76,6.65]})}}
  g.box(3.2,.06,.8,{...K,at:[0,1.6,7.4]});
  /* the red buffer beam, 前进 and the number either side of the people's-railway emblem; a slatted red pilot, footboards, the knuckle coupler */
  g.box(3.0,.62,.22,{...R,at:[0,1.28,7.85]});decal(D,[0,1.28,7.965],[1,0,0],[0,1,0],2.9,.6,A.R.beam);
  {const ty=.96,by=.16,tz=7.96,bz=8.32,L=Math.hypot(ty-by,bz-tz),ang=Math.atan2(bz-tz,ty-by);
    for(let k=0;k<11;k++){const x=-1.2+k*.24;g.box(.08,L,.12,{...R,rot:[ang,0,0],at:[x*lerp(1,.8,Math.abs(x)/1.2),(ty+by)/2,(tz+bz)/2]})}
    for(const y of[.42,.75])g.box(2.5,.06,.06,{...R,at:[0,y,lerp(bz,tz,(y-by)/(ty-by))-.04]});
    for(const sx of[-1,1]){g.box(.1,L,.6,{...R,rot:[ang,0,0],at:[sx*1.25,(ty+by)/2,(tz+bz)/2-.22]});g.box(.5,.05,.34,{...R,at:[sx*1.25,.5,8.0]});g.box(.5,.02,.03,{...W,at:[sx*1.25,.53,8.17]});
      g.tube([sx*1.0,.5,7.9],[sx*1.0,.97,7.9],.025,.025,R,6);g.tube([sx*1.5,.5,7.9],[sx*1.5,.97,7.9],.025,.025,R,6)}}
  g.box(.36,.3,.5,{c:0x2a2b2d,r:.45,m:.5,at:[0,1.0,8.12]});g.box(.3,.34,.18,{c:0x2a2b2d,r:.45,m:.5,at:[-.05,1.0,8.42]});g.box(.14,.34,.16,{c:0x2a2b2d,r:.45,m:.5,at:[.13,1.0,8.46]});
  /* white handrails up the front corners of the deck */
  for(const sx of[-1,1]){g.tube([sx*1.5,1.63,7.72],[sx*1.5,2.62,7.72],.024,.024,W,6);g.tube([sx*1.5,2.62,7.72],[sx*1.5,2.62,7.2],.022,.022,W,6)}
  /* the smokebox and its saddle, the door ring, the dished door with hinge straps and dart, two headlights stacked over the red number plate, the QJ plate */
  g.box(1.3,1.0,1.4,{...K,at:[0,1.7,5.3]});
  g.cz(br+.04,2.3,{...Gp,at:[0,yb,6.15]},40);g.cz(br+.07,.1,{...Gp,at:[0,yb,7.28]},40);
  g.lathe([[br-.04,0],[br-.06,.05],[.85,.1],[.45,.13],[0,.14]],{...Gp,rot:[PI/2,0,0],at:[0,yb,7.3]},40);
  for(const y of[.42,-.42])g.box(1.55,.08,.05,{c:0x2e3033,r:.45,m:.5,at:[.08,yb+y,7.42]});
  g.cz(.09,.12,{...S,at:[0,yb,7.48]},12);g.box(.5,.05,.05,{...S,rot:[0,0,.6],at:[0,yb,7.54]});
  for(const[y,r]of[[yb+.6,.2],[yb+.17,.2]]){const lx=-.36;g.cz(r+.04,.34,{...K,at:[lx,y,7.52]},22);g.cz(r+.07,.04,{...K,at:[lx,y,7.69]},22);g.cz(r,.03,{c:0xfff6d8,e:.45,r:.1,at:[lx,y,7.7]},22);
    g.box(.5,.04,.26,{...K,rot:[-.2,0,0],at:[lx,y+r+.07,7.62]});g.box(.08,.18,.2,{...K,at:[lx,y-r-.06,7.42]});v.lamps.push([lx,y,7.74,r*.9])}
  g.box(.52,.21,.02,{c:0xeeeeea,r:.4,at:[-.36,yb-.3,7.43]});decal(D,[-.36,yb-.3,7.445],[1,0,0],[0,1,0],.48,.18,A.R.plate);
  g.box(.62,.19,.03,{...K,at:[0,yb+.82,7.36]});decal(D,[0,yb+.82,7.378],[1,0,0],[0,1,0],.6,.17,A.R.qjp);
  /* the chimney, a cast lip round the top */
  g.lathe([[.38,0],[.36,.05],[.33,.12],[.31,.42],[.34,.5],[.39,.55],[.4,.6],[.36,.62]],{...K,at:[0,top-.06,6.6]},22);g.cyl(.4,.4,.08,22,{...K,at:[0,top-.04,6.6]});
  /* the tall smoke deflectors: ribbed plates following the drop of the deck, the top front corner rounded, the top turned in */
  {const z0=4.72,zF=7.12,yT=4.4,rc=.6,st=.08;const zf=y=>y>yT-rc?zF-rc+Math.sqrt(Math.max(0,rc*rc-(y-(yT-rc))**2)):zF;const zs=y=>y<2.07?6.3+(2.07-y)/.45*.7:z0;
    for(let k=0,y=1.62;y<yT-.01;k++,y+=st){const ym=y+st/2,a=zs(ym),b=zf(ym);if(b-a<.04)continue;
      for(const sx of[-1,1]){g.box(.035,st+.004,b-a,{...K,at:[sx*1.585,ym,(a+b)/2]});if(k%2===0&&ym>1.9)g.box(.03,.035,b-a-.04,{c:0x24262a,r:.3,m:.45,at:[sx*1.615,ym,(a+b)/2-.02]})}}
    for(const sx of[-1,1]){g.box(.035,.3,zF-rc-z0,{...K,rot:[0,0,sx*.75],at:[sx*1.49,yT+.08,(z0+zF-rc)/2]});
      for(const[z,y]of[[5.2,2.6],[6.4,3.9],[5.4,3.95]])g.tube([sx*1.57,y,z],[sx*1.0,yb+(y-yb)*.7,z],.025,.025,K,6)}}
  /* the boiler: black with bright bands, sand and steam domes, the whistle and safety valves ahead of the cab, a red slogan board, handrails, the big pipes */
  const bring=(z,r)=>({z,w:r*2,bot:yb-r,top:yb+r,shape:'round',round:1});
  g.add(profLoftP([bring(-4.0,br),bring(1.0,br),bring(5.0,br)],52,()=>[lin(BK),.42,.35,0],false,false));
  for(const z of[-3.5,-2.0,-.9,.6,1.8,3.4,4.95])g.add(cylP(br+.012,br+.012,.06,44,false),{...BD,rot:[PI/2,0,0],at:[0,yb,z]});
  for(const[z,l,hh]of[[2.6,1.9,.44],[-.2,1.2,.54]])g.lathe([[.46,0],[.44,.08],[.36,.2],[.18,hh],[0,hh+.04]],{...K,s:[1,1,l],at:[0,top-.1,z]},24);
  g.box(.42,.3,1.1,{...K,at:[0,top+.08,-1.6]});g.lathe([[.065,0],[.065,.4],[.11,.42],[.11,.66],[.07,.7],[0,.71]],{c:0xb8923a,r:.25,m:.95,at:[.35,top-.08,-3.0]},12);
  for(const x of[-.22,0,.22])g.lathe([[.07,0],[.07,.16],[.1,.18],[.06,.28],[0,.3]],{c:0x3a3226,r:.5,m:.6,at:[x,top-.06,-3.55]},10);
  g.box(.05,.34,.9,{...R,at:[0,top+.42,-2.4]});for(const sx of[-1,1])decal(D,[sx*.027,top+.42,-2.4],[0,0,-sx],[0,1,0],.88,.22,A.R.slogan);g.box(.04,.22,.04,{...K,at:[0,top+.17,-2.0]});g.box(.04,.22,.04,{...K,at:[0,top+.17,-2.8]});
  for(const sx of[-1,1]){railP(g,[[sx*.98,yb+.45,5.1],[sx*.98,yb+.42,-4.0]],.02,W);
    g.tube([sx*1.3,rp+.38,4.6],[sx*1.3,rp+.38,-3.2],.15,.15,K,12);for(const z of[3.6,-2.0])g.add(cylP(.16,.16,.08,14,false),{...BD,rot:[PI/2,0,0],at:[sx*1.3,rp+.38,z]});
    g.cz(.24,3.4,{...K,at:[sx*1.18,1.72,-2.2]},16);for(const z of[-3.9,-.5])g.add(sphP(.24,12,6),{...K,s:[1,1,.5],at:[sx*1.18,1.72,z]})}
  /* the air pump on the fireman's side, the feed pump on the driver's, the turbo-generator on top */
  g.cyl(.2,.2,.62,14,{...K,at:[-1.33,rp+.35,4.3]});g.cyl(.17,.17,.5,14,{...K,at:[-1.33,rp+.95,4.3]});g.box(.28,.2,.28,{...K,at:[-1.33,rp+.68,4.3]});
  g.cyl(.19,.19,.95,14,{...K,at:[1.33,rp+.5,3.0]});g.cyl(.12,.12,.3,12,{...K,at:[1.33,rp+1.12,3.0]});
  g.cx(.15,.5,{...K,at:[-.45,top+.08,4.4]},14);g.tube([-.18,top+.08,4.4],[-.12,top+.45,4.4],.04,.04,K,6);
  /* the wide firebox over the trailing truck, the ash pan under it */
  const fb=z=>({z,w:2.9,bot:2.15,top:top-.02,shape:'round',round:.6});g.add(profLoftP([fb(-5.5),fb(-3.95)],48,()=>[lin(BK),.45,.35,0],false,false));
  g.box(2.2,.55,1.5,{...K,at:[0,1.75,-4.7]});
  /* cylinders with their valve chests, five red drivers with white tyres, red pony and trailing wheels in outside frames, Walschaerts motion */
  const dr=.75,drv=[3.4,1.8,.2,-1.4,-3.0];
  for(const sx of[-1,1]){g.cz(.43,1.2,{...K,at:[sx*1.32,1.15,5.3]},26);for(const e of[-1,1])g.lathe([[.45,0],[.43,.06],[.2,.1],[0,.12]],{...Gp,rot:[e*PI/2,0,0],at:[sx*1.32,1.15,5.3+e*.6]},22);
    g.cz(.25,1.3,{...K,at:[sx*1.3,1.78,5.3]},16);for(const e of[-1,1])g.cz(.27,.05,{...Gp,at:[sx*1.3,1.78,5.3+e*.66]},16);
    g.box(.06,.06,1.25,{...S,at:[sx*1.32,1.34,4.08]});g.box(.06,.06,1.25,{...S,at:[sx*1.32,.98,4.08]});g.box(.3,.5,.12,{...K,at:[sx*1.25,1.15,3.42]})}
  wheels(v,drv,dr,RD,true);wheels(v,[6.05],.46,RD,true);wheels(v,[-4.55],.56,RD,true);
  for(const sx of[-1,1]){for(const z of drv)g.add(cylP(dr+.006,dr+.006,.035,32,false),{c:0xeeeeea,r:.45,rot:[0,0,PI/2],at:[sx*.86,dr,z]});
    for(const[z,r]of[[6.05,.46],[-4.55,.56]])g.add(cylP(r+.006,r+.006,.03,26,false),{c:0xeeeeea,r:.45,rot:[0,0,PI/2],at:[sx*.86,r,z]})}
  for(const sx of[-1,1]){g.box(.1,.16,1.0,{...K,at:[sx*.9,.62,6.05]});g.box(.16,.26,.28,{...K,at:[sx*.92,.46,6.05]});
    g.box(.12,.22,1.6,{...K,at:[sx*.98,.74,-4.55]});g.box(.2,.34,.36,{...K,at:[sx*1.0,.56,-4.55]});for(let k=0;k<3;k++)g.box(.13,.035,.62-k*.15,{...K,at:[sx*.98,.9+k*.045,-4.55]})}
  g.box(1.7,.2,.36,{...K,at:[0,.78,6.05]});
  const mk=(w,hh,l,o)=>{const q=new GB();q.box(w,hh,l,o);return q.mesh()};
  const crod=mk(.08,.16,drv[0]-drv[4]+.3,S),conrod=mk(.09,.18,1,S),ecc=mk(.05,.08,1,S);const pg=new GB();pg.box(.06,.06,1.0,{c:0xb8bcc0,r:.2,m:1,at:[0,0,.45]});pg.box(.18,.34,.34,{c:0x6a6e73,r:.4,m:.8});const pist=pg.mesh();
  for(const sx of[-1,1])v.parts.push({m:crod,kind:'crod',side:sx,dz:0,ph:0},{m:conrod,kind:'conrod',side:sx,dz:0,ph:0},{m:pist,kind:'piston',side:sx,dz:0,ph:0},{m:ecc,kind:'ecc',side:sx,dz:0,ph:0});
  v.rod={px:.96,cx:1.32,cx2:1.14,ex:1.2,wy:dr,rc:.36,erc:.22,wz:drv[2],wmid:(drv[0]+drv[4])/2,cy:1.15,lr:3.6,link:[3.9,1.75]};
  /* the cab: enclosed, two framed side windows with drip rails, the number under them, a red sill, a red ladder at the back and a red step plate at the front */
  const c0=-5.45,c1=-8.0,cc=(c0+c1)/2,cl=c0-c1,ro=4.72;g.box(3.1,.06,cl,{c:0x3e3328,r:.9,mode:2,at:[0,rp+.2,cc]});
  for(const sx of[-1,1]){g.box(.06,1.15,cl,{...K,at:[sx*1.55,rp+.78,cc]});g.box(.07,.12,cl,{...R,at:[sx*1.565,rp+.12,cc]});g.box(.075,.025,cl,{...W,at:[sx*1.57,rp+.2,cc]});
    for(const[z,w]of[[c0-.12,.24],[cc+.05,.22],[c1+.1,.2]])g.box(.06,.95,w,{...K,at:[sx*1.55,3.83,z]});g.box(.06,.45,cl,{...K,at:[sx*1.55,4.53,cc]});
    for(const z of[c0-.68,cc-.62]){G.box(.02,.75,.62,{c:0x203038,r:.05,m:.2,at:[sx*1.55,3.83,z]});
      for(const[dy,hz]of[[.4,.7],[-.4,.7]])g.box(.04,.04,hz,{...K,at:[sx*1.58,3.83+dy,z]});for(const dz of[-.33,.33])g.box(.04,.84,.04,{...K,at:[sx*1.58,3.83,z+dz]});
      g.box(.16,.03,.74,{...K,at:[sx*1.63,4.3,z]})}
    decal(D,[sx*1.585,2.78,cc+.25],[0,0,-sx],[0,1,0],.8,.3,A.R.num);
    g.box(.06,.5,.5,{...R,at:[sx*1.5,1.75,c0+.15]});g.box(.065,.025,.5,{...W,at:[sx*1.535,1.99,c0+.15]});
    for(const dz of[-.2,.2])g.box(.05,1.5,.05,{...R,at:[sx*1.52,1.3,c1+.45+dz]});for(let k=0;k<5;k++)g.box(.36,.04,.06,{...R,at:[sx*1.45,.62+k*.3,c1+.45]})}
  g.box(3.1,1.85,.06,{...K,at:[0,rp+.93,c0]});g.box(3.1,.4,.06,{...K,at:[0,ro-.2,c0]});for(const sx of[-1,1]){g.box(.17,.7,.06,{...K,at:[sx*1.465,3.97,c0]});G.box(.5,.62,.02,{c:0x203038,r:.05,m:.2,at:[sx*1.12,3.97,c0+.04]})}
  g.add(loftP([{z:c0+.2,w:3.35,h:.42,yc:ro+.02,e:2.6},{z:c1-.25,w:3.35,h:.42,yc:ro+.02,e:2.6}],44,()=>[lin(BK),.45,.35,0],true,true));g.box(.8,.12,1.0,{...K,at:[0,ro+.24,cc]});
  for(const sx of[-1,1])g.box(.06,.05,cl+.4,{...K,at:[sx*1.66,ro-.04,cc]});
  const it=v.it;const bz=c0-.06;it.cz(1.05,.06,{c:0x2a2826,r:.55,m:.6,at:[0,top-1.1,bz]},28);it.box(.6,.42,.05,{c:0x231d19,r:.5,m:.5,at:[0,2.5,bz-.06]});it.box(.5,.3,.04,{c:0xff7a20,e:6,r:.6,at:[0,2.5,bz-.09]});
  for(const sx of[-1,1])it.box(.04,1.8,cl-.2,{c:0x8a2a22,r:.6,at:[sx*1.5,3.5,cc]});
  qjFine(v,{rp,yb,br,top,dr,drv,c0,c1});
  v.cab=[.85,3.82,-6.55];v.smoke=[0,top+.62,6.6];v.kind='qj';return v}
/* the QJ's fine detail (Medium and High): rivet rings and dogs on the smokebox, the handrail over the door, stanchions
   along the boiler, check valves and delivery pipes, washout plugs, sand pipes to the rail, brake shoes on every driver,
   cylinder head studs and drain cocks, lubricators, injectors under the cab, grab irons, hoses and cut levers */
function qjFine(v,o){const f=v.fg,{rp,yb,br,top,dr,drv,c0,c1}=o;
  const K={c:0x161718,r:.45,m:.35},K2={c:0x202123,r:.55,m:.3},S={c:0x8d9297,r:.28,m:.9},W={c:0xeeeeea,r:.4,m:.1},R={c:0xb3231c,r:.4,m:.15},B={c:0xb8923a,r:.25,m:.95};
  const path=(pts,r,mat)=>{for(let k=0;k<pts.length-1;k++){f.tube(pts[k],pts[k+1],r,r,mat,8);if(k)f.add(sphP(r,8,5),{...mat,at:pts[k]})}};
  for(const z of[5.05,7.22])for(let k=0;k<36;k++){const a=k/36*2*PI;f.cz(.022,.04,{...K,at:[Math.cos(a)*(br+.05),yb+Math.sin(a)*(br+.05),z]},5)}
  for(let k=0;k<10;k++){const a=k/10*2*PI+.3;f.box(.06,.11,.08,{...K,rot:[0,0,a],at:[Math.cos(a)*.98,yb+Math.sin(a)*.98,7.36]})}
  {const pts=[];for(let k=0;k<=10;k++){const a=.35+k/10*(PI-.7);pts.push([Math.cos(a)*.9,yb+Math.sin(a)*.9,7.46])}path(pts,.018,W)}
  for(const sx of[-1,1]){
    for(let z=-3.9;z<=5.0;z+=.9)f.tube([sx*.9,yb+.42,z],[sx*.98,yb+.44,z],.014,.014,S,5);
    f.box(.14,.16,.2,{...K2,at:[sx*.86,yb+.55,4.6]});path([[sx*.88,yb+.5,4.5],[sx*1.15,rp+.7,3.9],[sx*1.33,rp+.18,3.0]],.035,K2);
    for(const z of[-5.3,-4.8,-4.3])for(const y of[2.7,3.4])f.cx(.04,.06,{...K,at:[sx*1.46,y,z]},8);
    for(const z of drv){const zt=z+dr+.1;path([[sx*.3,top+.2,2.6],[sx*.98,3.3,(2.6+zt)/2],[sx*1.12,rp-.05,zt],[sx*.78,.3,zt]],.016,K)}
    for(const z of drv){f.box(.12,.4,.12,{...K2,rot:[.12,0,0],at:[sx*.72,dr,z-dr-.07]});f.tube([sx*.72,dr+.2,z-dr-.06],[sx*.66,1.2,z-dr+.06],.024,.024,K,5)}
    for(const e of[-1,1])for(let k=0;k<14;k++){const a=k/14*2*PI;f.cz(.02,.05,{...S,at:[sx*1.32+Math.cos(a)*.37,1.15+Math.sin(a)*.37,5.3+e*.73]},6)}
    for(const dz of[-.4,0,.4])f.tube([sx*1.32,.74,5.3+dz],[sx*1.36,.42,5.4+dz],.016,.016,S,5);
    f.box(.3,.34,.45,{...K,at:[sx*1.3,rp+.2,5.6]});f.box(.32,.04,.47,{...S,at:[sx*1.3,rp+.38,5.6]});f.tube([sx*1.45,rp+.08,5.4],[sx*1.5,1.2,4.6],.014,.014,S,5);
    path([[sx*1.1,2.25,-5.4],[sx*1.32,1.85,-5.0],[sx*1.32,1.6,-3.6]],.04,K2);f.cyl(.09,.09,.35,10,{...B,at:[sx*1.32,1.75,-5.15]});
    for(const z of[c1+.12,c0-.12])f.tube([sx*1.62,2.3,z],[sx*1.62,3.6,z],.018,.018,W,5);
    f.tube([sx*1.0,.62,7.98],[sx*1.0,.97,7.98],.012,.012,S,4);path([[sx*.55,1.2,7.97],[sx*.6,.95,8.15],[sx*.62,.85,8.3]],.03,K);f.box(.08,.08,.1,{...S,at:[sx*.62,.85,8.34]});
    f.box(.18,.24,.14,{...K,at:[sx*1.25,1.78,7.7]});f.box(.12,.12,.02,{c:0xd8d0b8,r:.2,e:.2,at:[sx*1.25,1.8,7.775]})}
  path([[-1.3,1.52,7.97],[-.25,1.52,7.97],[-.2,1.2,8.15]],.016,S);path([[1.3,1.52,7.97],[.25,1.52,7.97],[.2,1.2,8.15]],.016,S);
  f.box(.9,.12,.8,{...K,at:[0,4.98,(c0+c1)/2]});for(const x of[-.5,.5])f.tube([x,top+.05,-3.1],[x*1.6,3.9,-4.6],.03,.03,K2,6)}
function buildQJTender(){const v=newV(12.6,4.2),g=v.g,D=v.dc;const{BK,RD}=QJ;const K={c:BK,r:.45,m:.35},R={c:RD,r:.4,m:.15},W={c:0xeeeeea,r:.4,m:.1},S={c:0x8d9297,r:.28,m:.9};
  const A=atlas({emb:[128,128,(x,w,h)=>{x.fillStyle='#161718';x.fillRect(0,0,w,h);crEmblem(x,64,64,44,'#e6e2d6')}]});v.atlas=A.tex;
  /* the tank: tall smooth sides, the top edge rolled in; the coal space at the front with raised sides, the water filler behind */
  const rings=[];for(const z of[-6.25,-6.1,6.05,6.25])rings.push({z,w:3.1,bot:1.5,top:4.1,shape:'carbody',round:.22});g.add(profLoftP(rings,48,()=>[lin(BK),.42,.35,0],true,true));
  for(const sx of[-1,1]){g.box(.07,.13,12.5,{...R,at:[sx*1.565,1.56,0]});decal(D,[sx*1.562,3.35,4.6],[0,0,-sx],[0,1,0],.55,.55,A.R.emb);
    g.box(.08,.5,4.9,{...K,rot:[0,0,sx*.12],at:[sx*1.47,4.35,3.7]});g.tube([sx*1.52,1.6,6.3],[sx*1.52,4.3,6.3],.024,.024,W,6)}
  g.box(2.9,.5,.08,{...K,at:[0,4.36,6.2]});g.box(2.9,.5,.08,{...K,at:[0,4.36,1.22]});
  g.box(2.9,.1,4.8,{c:0x0d0d0f,r:.8,at:[0,4.12,3.7]});for(let k=0;k<78;k++){const x=(k%6-2.5)*.42,z=1.5+Math.floor(k/6)*.36;g.box(.3,.22,.3,{c:k%3?0x0d0d0f:0x202024,r:.3,m:.2,rot:[k,k*2,k*3],at:[x,4.22+.1*Math.sin(k),z]})}
  g.box(1.4,.9,.5,{...K,at:[0,2.3,6.45]});for(const sx of[-1,1])g.box(.5,.6,.3,{...K,at:[sx*1.0,2.2,6.42]});
  g.cyl(.42,.42,.18,18,{...K,at:[0,4.18,-3.6]});g.cyl(.45,.45,.04,18,{...S,at:[0,4.28,-3.6]});g.box(.8,.3,.6,{...K,at:[-.85,4.25,-1.4]});
  /* the back: a ladder, a lamp, a red beam with the coupler */
  for(const sx of[-1,1])g.tube([sx*.95,1.7,-6.32],[sx*.95,4.15,-6.32],.02,.02,S,5);for(let k=0;k<7;k++)g.box(.36,.03,.04,{...S,at:[1.15,1.9+k*.33,-6.34]});
  g.cz(.18,.25,{...K,at:[-.7,3.6,-6.35]},16);g.cz(.15,.03,{c:0xfff6d8,e:.3,r:.1,at:[-.7,3.6,-6.48]},16);
  g.box(2.9,.48,.18,{...R,at:[0,1.25,-6.35]});g.box(.32,.26,.5,{c:0x2b2b2b,m:.5,r:.5,at:[0,1.0,-6.6]});
  /* frame and two three-axle bogies with cast side frames, axle boxes and springs */
  g.box(2.6,.35,12.2,{...K,at:[0,1.3,0]});
  for(const zc of[3.9,-3.9]){for(const sx of[-1,1]){g.box(.12,.3,3.6,{...K,at:[sx*.98,.8,zc]});g.box(.1,.14,3.2,{...K,at:[sx*.98,.52,zc]});
      for(const dz of[-1.4,0,1.4]){g.box(.2,.32,.3,{...K,at:[sx*1.0,.5,zc+dz]});g.cx(.07,.06,{...S,at:[sx*1.12,.5,zc+dz]},10)}
      for(const dz of[-.7,.7])for(let k=0;k<3;k++)g.box(.14,.04,.5-k*.12,{...K,at:[sx*.98,.98+k*.05,zc+dz]})}
    g.box(2.2,.25,.5,{...K,at:[0,1.05,zc]});wheels(v,[zc-1.4,zc,zc+1.4],.5,0,false)}
  qjTenderFine(v);v.kind='tender';return v}
function qjTenderFine(v){const f=v.fg,K={c:0x161718,r:.45,m:.35},K2={c:0x202123,r:.55,m:.3},S={c:0x8d9297,r:.28,m:.9},W={c:0xeeeeea,r:.4,m:.1};
  for(const sx of[-1,1]){for(const y of[1.7,4.0])for(let k=0;k<62;k++)f.cx(.016,.02,{...K2,at:[sx*1.555,y,-6.1+k*.2]},5);
    for(const z of[-6.1,-3.0,0,3.0,6.05])for(let k=0;k<12;k++)f.cx(.016,.02,{...K2,at:[sx*1.555,1.8+k*.18,z]},5);
    f.tube([sx*1.42,4.4,-5.8],[sx*1.42,4.4,1.0],.018,.018,S,5);for(let z=-5.8;z<=1.0;z+=1.36)f.tube([sx*1.42,4.1,z],[sx*1.42,4.4,z],.014,.014,S,4);
    for(const z of[6.0,-6.0]){f.box(.42,.04,.25,{...K,at:[sx*1.42,.78,z]});f.tube([sx*1.3,.78,z-.1],[sx*1.4,1.5,z-.1],.018,.018,K,5);f.tube([sx*1.3,.78,z+.1],[sx*1.4,1.5,z+.1],.018,.018,K,5)}
    for(const zc of[3.9,-3.9])for(const dz of[-1.4,0,1.4]){f.box(.1,.36,.1,{...K2,rot:[.12,0,0],at:[sx*.72,.5,zc+dz+.55]})}
    f.tube([sx*.5,1.12,-6.45],[sx*.55,.9,-6.7],.03,.03,K,6)}
  f.box(.5,.08,.4,{...K,at:[0,4.12,-5.2]});for(let k=0;k<6;k++)f.box(.5,.02,.03,{...S,at:[0,4.17,-5.38+k*.07]})}

/* ---------- New York Central J-3a "Dreyfuss Hudson" (ALCO 1938, Nos. 5450-5454): a 4-6-4 under Henry Dreyfuss's
   streamlined shroud. A half-dome over the smokebox front with a fin running over it down to the headlight, the shroud
   carried straight back to the cab with a grille on top behind the dome, the lower front swept down to the rail;
   three pairs of 79-inch (2.0 m) disc drivers left bare with the rods, polished cylinder heads, a four-wheel leading
   truck and a booster-fitted trailing truck under the cab. Blue-grey all over, aluminium trim, the NYC System oval on
   the front; the long tender carries the blue band edged in white with NEW YORK CENTRAL on it. Driver on the right. ---------- */
const NYC={GY:0xa2a9af,DG:0x5e656b,LG:0x8f9aa4,AL:0xd8dcdf,BK:0x1b1c1e,BL:0x22409a};
const nycBg=()=>'rgb('+lin(NYC.GY).map(v=>Math.round(v*255*.9)).join(',')+')';
function nycHerald(x,w,h){x.fillStyle=nycBg();x.fillRect(0,0,w,h);x.fillStyle='#22409a';x.beginPath();x.ellipse(w/2,h/2,w*.47,h*.45,0,0,7);x.fill();
  x.strokeStyle='#eeeeea';x.lineWidth=h*.05;x.beginPath();x.ellipse(w/2,h/2,w*.43,h*.39,0,0,7);x.stroke();x.fillStyle='#eeeeea';x.textAlign='center';x.textBaseline='middle';
  x.font=`700 ${h*.15|0}px Arial, sans-serif`;x.fillText('NEW YORK',w/2,h*.27);x.fillText('SYSTEM',w/2,h*.74);x.font=`700 italic ${h*.27|0}px Arial, sans-serif`;x.fillText('CENTRAL',w/2,h*.5)}
function nycBand(x,w,h,txt,bg){x.fillStyle=bg;x.fillRect(0,0,w,h);const b0=h*.3,b1=h*.7;x.fillStyle='#22409a';x.fillRect(0,b0,w,b1-b0);x.fillStyle='#eeeeea';
  for(let k=0;k<2;k++){x.fillRect(0,b0-h*(.08+k*.09),w,h*.045);x.fillRect(0,b1+h*(.035+k*.09),w,h*.045)}
  if(txt){x.save();x.scale(.85,1);x.fillStyle='#ffffff';x.font=`italic 700 ${h*.3|0}px Arial, sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w*.42/.85,h*.51);x.restore()}}
const NYC_ATLAS=()=>atlas({
  num:[256,96,(x,w,h)=>{x.fillStyle=nycBg();x.fillRect(0,0,w,h);x.fillStyle='#22409a';x.font='700 60px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('5450',w/2,h/2+3)}],
  herald:[192,128,nycHerald],
  grille:[128,128,(x,w,h)=>{x.fillStyle='#2a2d30';x.fillRect(0,0,w,h);for(let k=0;k<9;k++){x.fillStyle='#8a9094';x.fillRect(4+k*13.6,4,6,h-8);x.fillStyle='#0e0f10';x.fillRect(10+k*13.6,4,3,h-8)}}],
  tband:[1024,96,(x,w,h)=>nycBand(x,w,h,'NEW  YORK  CENTRAL',nycBg())],
  slot:[64,32,(x,w,h)=>{x.fillStyle=nycBg();x.fillRect(0,0,w,h);x.fillStyle='#101112';rrect(x,6,8,w-12,h-16,4);x.fill()}],
  plate:[96,48,(x,w,h)=>{x.fillStyle='#c9ccce';x.fillRect(0,0,w,h);x.strokeStyle='#4a4e52';x.lineWidth=3;x.strokeRect(3,3,w-6,h-6);x.fillStyle='#30343a';x.font='700 13px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('ALCO',w/2,h*.34);x.font='600 10px Arial, sans-serif';x.fillText('1938',w/2,h*.7)}]});
function hudsonWheel(r){const g=new GB(),R=[0,0,Math.PI/2];g.cx(r,.14,{c:0x3a3c3e,r:.4,m:.75},28);g.cx(r*1.05,.03,{c:0x3a3c3e,r:.4,m:.75,at:[-.07,0,0]},28);
  g.cx(r*.9,.17,{c:0xd4d7d8,r:.45,m:.25},28);g.cx(r*.97,.15,{c:0xeceeec,r:.35,m:.2},28);for(let k=0;k<6;k++){const a=k/6*6.283+.3;g.cx(r*.14,.175,{c:0x2a2c2e,r:.6,at:[0,Math.sin(a)*r*.56,Math.cos(a)*r*.56]},14)}
  g.cx(r*.26,.24,{c:0xb8bcc0,r:.3,m:.8},14);g.cx(r*.12,.3,{c:0x707479,r:.3,m:.8},10);return g.mesh()}
function buildHudson(){const v=newV(19.4,4.6),g=v.g,G=v.gl,D=v.dc,F=v.fg;const{GY,DG,AL,BK}=NYC;
  const P={c:GY,r:.42,m:.12},Dk={c:DG,r:.5,m:.2},S={c:AL,r:.18,m:.92},K={c:BK,r:.5,m:.3};const A=NYC_ATLAS();v.atlas=A.tex;
  const yb=3.2,top=4.4,rb=2.2,dx=1.5;
  /* frames under the shroud */
  for(const sx of[-1,1])g.box(.08,1.0,14.6,{...K,at:[sx*.6,1.35,-.8]});g.box(1.1,.35,14.6,{...K,at:[0,1.0,-.8]});
  /* the shroud over the boiler: a round top over short straight sides, the dome's own width; it steps out to the cab's
     full flat-sided width only just ahead of the cab. The running board ledge along its foot. */
  const zn=6.2,dr0=1.2;
  const wide=z=>({z,w:dx*2,bot:rb,top,shape:'hstep'}),narrow=z=>({z,w:dr0*2,bot:rb,top,shape:'hoodr'});
  g.add(profLoftP([wide(-6.35),wide(-5.75),narrow(-4.7),narrow(0),narrow(zn)],56,()=>[lin(GY),.42,.12,0],true,true));
  for(const sx of[-1,1]){g.box(.24,.07,12.3,{...Dk,at:[sx*1.48,rb+.02,-.15]});g.box(.03,.05,12.3,{...S,at:[sx*1.61,rb+.06,-.15]})}
  /* the deep skirt behind the drivers: from the cab forward, its front edge an arc over the rear driver */
  const sk=z=>{const R=1.18,c=-1.0;if(z<c-R+.25)return 1.35;const q=R*R-(z-c)**2;return q>0?Math.max(1.35,1.0+Math.sqrt(q)):1.35};
  for(let z=-6.35;z<-.95;z+=.1){const z1=Math.min(z+.1,-.95),yb0=sk((z+z1)/2);if(yb0>=rb-.03)continue;for(const sx of[-1,1])g.box(.06,rb-yb0,z1-z+.003,{...P,at:[sx*1.5,(rb+yb0)/2,(z+z1)/2]})}
  for(const sx of[-1,1]){g.box(.07,.05,4.4,{...Dk,at:[sx*1.51,1.36,-4.15]});const arc=[];for(let k=0;k<=10;k++){const t=k/10*1.5;arc.push([sx*1.53,1.0+1.18*Math.sin(.32+t*.83),-1.0-1.18*Math.cos(.32+t*.83)])}railP(g,arc,.03,Dk)}
  /* the dome over the smokebox front */
  g.add(sphP(1,40,24),{...P,s:[dr0,dr0,dr0],at:[0,yb,zn]});
  /* the fin: a broad polished band over the dome from behind its crown, down its face and under it, carrying the
     headlight; the grille on the shroud just behind it */
  {const fa=[];for(let k=0;k<=34;k++){const a=PI/2+.55-k/34*(PI/2+.55+.95);fa.push(a)}
    for(let k=0;k<fa.length-1;k++){const a=(fa[k]+fa[k+1])/2,da=Math.abs(fa[k]-fa[k+1]),R=dr0+.05;g.box(.26,.13,R*da+.01,{c:0xe4e7e9,r:.28,m:.55,rot:[-a+PI/2,0,0],at:[0,yb+R*Math.sin(a),zn+R*Math.cos(a)]});
      g.box(.2,.05,R*da+.01,{...P,rot:[-a+PI/2,0,0],at:[0,yb+(R-.04)*Math.sin(a),zn+(R-.04)*Math.cos(a)]})}}
  const hy=yb+.26,hz=zn+Math.sqrt(dr0*dr0-.26*.26);
  g.lathe([[.27,0],[.25,.14],[.22,.3],[.2,.38]],{...S,rot:[PI/2,0,0],at:[0,hy,hz-.02]},28);g.cz(.21,.03,{...S,at:[0,hy,hz+.37]},28);
  g.cz(.18,.03,{c:0xfff3cc,e:.5,r:.1,at:[0,hy,hz+.385]},24);v.lamps.push([0,hy,hz+.42,.17]);
  g.box(1.05,.24,1.0,{...P,at:[0,top-.02,4.75]});decal(D,[0,top+.105,4.75],[1,0,0],[0,0,-1],.95,.9,A.R.grille);
  /* the pilot: a blunt bathtub under the dome, its front nearly upright and rounded in plan, raking a little forward
     to its foot just over the rails; the NYC System oval on each side, three slots stacked on each front corner */
  const ap=[[zn-.35,2.45,.3,2.95,.25],[zn+.4,2.32,.28,2.95,.28],[zn+1.1,2.15,.27,2.9,.33],[zn+1.7,1.9,.26,2.8,.4],[zn+2.25,1.55,.24,2.65,.48],[zn+2.7,1.1,.22,2.45,.58],[zn+3.0,.66,.2,2.25,.66],[zn+3.15,.34,.18,2.0,.74]]
    .map(([z,t,b,w,r])=>({z,w,bot:b,top:t,shape:'carbody',round:r}));
  g.add(profLoftP(ap,56,()=>[lin(GY),.42,.12,0],true,true));
  const apAt=z=>{let i=0;while(i<ap.length-2&&ap[i+1].z<z)i++;const p=ap[i],q=ap[i+1],t=Math.max(0,Math.min(1,(z-p.z)/(q.z-p.z)));return{z,w:p.w+(q.w-p.w)*t,bot:p.bot+(q.bot-p.bot)*t,top:p.top+(q.top-p.top)*t,shape:'carbody',round:p.round+(q.round-p.round)*t}};
  for(const sx of[-1,1]){sidePatch(D,apAt,sx,[[zn+.42,1.28],[zn+1.22,1.28],[zn+1.22,1.82],[zn+.42,1.82]],{r:.42,m:.12},A.R.herald,.012,8,6);
    for(const[y,dz]of[[1.62,2.32],[1.18,2.68],[.74,2.95]]){const z=zn+dz,ax=Math.min(1.2,ringSideX(ap.reduce((p,q)=>Math.abs(q.z-z)<Math.abs(p.z-z)?q:p),y))*.8;decal(D,[sx*ax,y,z+.05],[.866,0,-sx*.5],[0,1,0],.22,.1,A.R.slot,{r:.4,m:.25})}}
  /* the steps up from the pilot to the running board, a handrail sweeping down beside them, another down the pilot's
     front corner */
  for(const sx of[-1,1]){for(let k=0;k<4;k++){const y=.75+k*.36,z=zn-.62+k*.13;g.box(.34,.04,.26,{...Dk,at:[sx*1.36,y,z]});g.box(.03,.3,.3,{...P,at:[sx*1.53,y-.13,z]})}
    g.tube([sx*1.55,2.2,zn-.3],[sx*1.55,.62,zn-.75],.035,.035,P,8);
    railP(g,[[sx*1.3,3.45,-6.0],[sx*1.3,3.45,zn-1.1],[sx*1.42,3.3,zn-.7],[sx*1.62,2.25,zn-.42],[sx*1.66,1.1,zn-.6]],.024,S);
    railP(g,[[sx*1.1,2.75,zn+.75],[sx*1.42,2.15,zn+1.3],[sx*1.34,1.0,zn+2.55]],.022,S);
    for(const z of[-4,-1.5,1,3.5])g.box(.08,.03,.03,{...S,at:[sx*1.25,3.45,z]});
    /* a lower rail along the shroud, the builder's plate */
    railP(g,[[sx*1.22,2.75,-4.4],[sx*1.22,2.75,4.6]],.02,S);decal(D,[sx*1.225,3.1,3.9],[0,0,-sx],[0,1,0],.26,.14,A.R.plate,{r:.35,m:.3})}
  /* cylinders with polished heads and valve chests above them, the polished steam pipe up into the shroud, slide bars */
  for(const sx of[-1,1]){g.cz(.45,1.2,{...P,at:[sx*1.32,1.25,5.9]},28);g.cz(.3,1.1,{...P,at:[sx*1.3,1.92,5.85]},20);
    for(const[y,r,z]of[[1.25,.45,6.5],[1.92,.3,6.4],[1.25,.45,5.3]])g.lathe([[r+.02,0],[r,.05],[r*.6,.1],[0,.12]],{...S,rot:[z>6?PI/2:-PI/2,0,0],at:[sx*1.32,y,z]},24);
    g.cyl(.17,.17,.45,16,{...S,at:[sx*1.18,2.35,5.4]});
    g.box(.06,.06,1.1,{...S,at:[sx*1.32,1.42,4.75]});g.box(.06,.06,1.1,{...S,at:[sx*1.32,1.08,4.75]})}
  /* running gear: three 79-inch disc drivers, a disc-wheeled leading truck, the booster truck under the cab */
  const dr=1.0,drv=[3.3,1.15,-1.0],wm=hudsonWheel(dr),wl=hudsonWheel(.46),wt=hudsonWheel(.55),wb=hudsonWheel(.65);
  const W=(zs,m,r)=>{for(const z of zs)for(const sx of[-1,1])v.parts.push({m,kind:'wheel',x:sx*.72,y:r,z,r})};W(drv,wm,dr);W([7.85,6.0],wl,.46);W([-4.6],wt,.55);W([-6.15],wb,.65);
  for(const sx of[-1,1]){g.box(.14,.4,2.6,{...K,at:[sx*1.0,.55,6.9]});g.box(.16,.45,2.3,{...K,at:[sx*1.02,.75,-5.4]})}
  g.box(1.4,.6,1.0,{...K,at:[0,.75,-6.15]});
  const mk=(w,hh,l,o)=>{const q=new GB();q.box(w,hh,l,o);return q.mesh()};
  const crod=mk(.08,.17,drv[0]-drv[2]+.3,S),conrod=mk(.09,.19,1,S),ecc=mk(.05,.08,1,S);const pg=new GB();pg.box(.06,.06,1.0,{c:0xd0d4d8,r:.2,m:1,at:[0,0,.45]});pg.box(.18,.34,.34,{c:0x9aa0a6,r:.3,m:.85});const pist=pg.mesh();
  for(const sx of[-1,1])v.parts.push({m:crod,kind:'crod',side:sx,dz:0,ph:0},{m:conrod,kind:'conrod',side:sx,dz:0,ph:0},{m:pist,kind:'piston',side:sx,dz:0,ph:0},{m:ecc,kind:'ecc',side:sx,dz:0,ph:0});
  v.rod={px:.96,cx:1.32,cx2:1.14,ex:1.22,wy:dr,rc:.355,erc:.22,wz:drv[1],wmid:(drv[0]+drv[2])/2,cy:1.25,lr:3.35,link:[3.75,2.02]};
  /* the Baker valve gear's frame hung from the running board over the leading driver, the reverse shaft across */
  for(const sx of[-1,1]){g.box(.12,.55,.5,{...Dk,at:[sx*1.3,1.9,3.75]});g.box(.08,.08,.8,{...Dk,at:[sx*1.3,1.62,3.75]});F.box(.05,.4,.06,{...S,at:[sx*1.38,1.85,3.55]});F.cx(.05,.12,{...S,at:[sx*1.4,1.95,3.95]},10)}
  g.cx(.06,2.4,{...Dk,at:[0,1.95,3.75]},10);
  /* the cab: the shroud's line carried back, two side windows, front windows over the shroud shoulders, 5450 under
     the window; its sides drop to the skirt */
  const c0=-6.35,c1=-9.65,cc=(c0+c1)/2,cl=c0-c1;g.box(3.1,.06,cl,{c:0x3e3328,r:.9,mode:2,at:[0,2.2,cc]});
  for(const sx of[-1,1]){g.box(.06,1.85,cl,{...P,at:[sx*1.52,2.27,cc]});g.box(.07,.05,cl,{...S,at:[sx*1.53,3.2,cc]});
    for(const[z,w]of[[c0-.12,.24],[cc+.2,.3],[c1+.12,.24]])g.box(.06,1.08,w,{...P,at:[sx*1.52,3.8,z]});g.box(.06,.2,cl,{...P,at:[sx*1.52,4.42,cc]});
    for(const z of[c0-.75,cc-.55]){G.box(.02,.96,.75,{c:0x203038,r:.05,m:.2,at:[sx*1.52,3.8,z]});for(const dy of[-.49,.49])g.box(.07,.03,.79,{...S,at:[sx*1.53,3.8+dy,z]})}
    decal(D,[sx*1.555,2.9,cc-.55],[0,0,-sx],[0,1,0],.95,.36,A.R.num,{r:.4,m:.25});
    for(const z of[c1+.15])for(let k=0;k<4;k++)g.box(.4,.04,.22,{...K,at:[sx*1.42,.95+k*.3,c1+.35]});
    g.tube([sx*1.6,1.5,c1+.06],[sx*1.6,3.6,c1+.06],.02,.02,S,6)}
  g.box(3.1,.16,.06,{...P,at:[0,4.44,c0]});g.box(1.48,.9,.06,{...P,at:[0,3.95,c0]});g.box(3.1,.5,.06,{...P,at:[0,3.37,c0]});for(const sx of[-1,1]){g.box(.17,.9,.06,{...P,at:[sx*1.465,3.95,c0]});G.box(.64,.74,.02,{c:0x203038,r:.05,m:.2,at:[sx*1.06,3.99,c0+.04]})}
  g.add(profLoftP([{z:c0,w:3.06,bot:4.3,top:4.68,shape:'carbody',round:.28},{z:c1-.1,w:3.06,bot:4.3,top:4.6,shape:'carbody',round:.28}],44,()=>[lin(GY),.42,.12,0],false,true));
  g.box(3.06,1.2,.06,{...P,at:[0,3.9,c1]});
  /* the backhead seen through the windows (the full cab is built in the game) */
  const it=v.it;const bz=c0-.06;it.cz(.75,.06,{c:0x5c615e,r:.55,m:.3,at:[0,3.6,bz]},28);it.box(.6,.42,.05,{c:0x3a3e3c,r:.5,m:.4,at:[0,2.75,bz-.06]});
  g.box(2.7,.5,.2,{...K,at:[0,1.2,-9.75]});g.box(.32,.26,.5,{c:0x2b2b2b,m:.5,r:.5,at:[0,1.0,-9.95]});
  hudsonFine(v,{zn,dr0,yb,top,rb});
  v.cab=[-1.0,4.02,-7.6];v.smoke=[0,top+.15,4.75];v.kind='hudson';return v}
/* small parts on Medium and High: seams and rivets on the shroud, lubricators and sand pipes, brake shoes on the
   drivers, the air reservoirs, cylinder drain cocks, the whistle and the dome's lifting eyes */
function hudsonFine(v,o){const F=v.fg,{zn,dr0,yb,top,rb}=o,S={c:NYC.AL,r:.2,m:.9},K={c:NYC.BK,r:.5,m:.3},Dk={c:NYC.DG,r:.5,m:.2},P={c:NYC.GY,r:.42,m:.25};
  for(const z of[-3.6,-1.2,1.2,3.4]){F.box(2.42,.012,.02,{...P,c:0x8c939a,at:[0,top+.002,z]});for(const sx of[-1,1])F.box(.012,1.0,.02,{...P,c:0x8c939a,at:[sx*1.205,2.75,z]})}
  for(const sx of[-1,1]){for(let z=-4.6;z<4.6;z+=.3)F.box(.015,.02,.02,{...S,at:[sx*1.215,2.3,z]});
    F.box(.18,.22,.4,{...Dk,at:[sx*1.42,2.36,2.4]});F.box(.12,.12,.1,{...S,at:[sx*1.42,2.52,2.4]});   // mechanical lubricator on the running board
    for(const z of[3.3,1.15,-1.0]){F.box(.06,.32,.16,{...K,at:[sx*.9,.6,z+.98]});F.tube([sx*.9,1.95,z+.6],[sx*.9,.15,z+1.05],.014,.014,K,5)}   // brake shoes, sand pipes
    F.cz(.17,1.5,{...K,at:[sx*1.1,1.62,-2.6]},12);   // air reservoir under the skirt
    for(const z of[5.35,6.45])F.tube([sx*1.32,.8,z],[sx*1.32,.55,z],.018,.018,S,5)}
  F.lathe([[.06,0],[.05,.22],[.03,.3]],{...S,at:[0,top+.04,2.6]},12);F.cyl(.05,.05,.25,10,{...S,at:[-.25,top+.08,1.8]});
  for(const sx of[-1,1])F.add(torP(.05,.012,10,4),{...S,rot:[0,0,PI/2],at:[sx*.5,yb+dr0*.88,zn-.4]})}
function buildHudsonTender(){const v=newV(14.2,4.4),g=v.g,D=v.dc;const{GY,DG,AL,BK}=NYC;const P={c:GY,r:.5,m:.12},K={c:BK,r:.5,m:.3},S={c:AL,r:.2,m:.92};
  const A=NYC_ATLAS();v.atlas=A.tex;const h=7.1;
  const rings=[[-h,4.3,3.0],[-h+.2,4.45,3.1],[h-1.0,4.45,3.1],[h-.3,4.15,3.1],[h,3.75,3.0]].map(([z,t,w])=>({z,w,bot:1.35,top:t,shape:'carbody',round:.3}));
  g.add(profLoftP(rings,52,q=>q[1]<1.5?[lin(DG),.5,.3,0]:[lin(GY),.5,.12,0],true,true));
  for(const sx of[-1,1])curvedDecal(D,rings[2],sx,2.15,3.15,-.4,12.6,A.R.tband,2);
  for(const sx of[-1,1])g.box(.03,.05,13.8,{...S,at:[sx*1.56,1.42,0]});
  g.box(2.6,.35,13.8,{...K,at:[0,1.2,0]});
  /* two six-wheel trucks, the water scoop, steps */
  for(const zc of[4.3,-4.3]){for(const sx of[-1,1]){g.box(.14,.42,3.6,{...K,at:[sx*1.02,.72,zc]});for(const dz of[-1.4,0,1.4])g.cx(.13,.24,{c:0x3a3d40,m:.5,r:.5,at:[sx*1.12,.46,zc+dz]},10)}
    wheels(v,[zc-1.4,zc,zc+1.4],.46,0,false)}
  for(const sx of[-1,1])for(let k=0;k<3;k++)g.box(.4,.04,.22,{...K,at:[sx*1.42,.95+k*.3,h-.4]});
  g.box(2.8,.5,.16,{...K,at:[0,1.25,-h-.05]});g.box(.32,.26,.5,{c:0x2b2b2b,m:.5,r:.5,at:[0,1.0,-h-.25]});v.kind='tender';return v}
/* the 20th Century Limited cars (Dreyfuss, 1938): light grey with a dark grey band through the windows edged in white,
   the blue line below, a dark roof; six-wheel trucks */
const NYCC_ATLAS=()=>atlas({
  wband:[1024,64,(x,w,h)=>{x.fillStyle='#46505a';x.fillRect(0,0,w,h);x.fillStyle='#eeeeea';x.fillRect(0,0,w,h*.06);x.fillRect(0,h*.94,w,h*.06);
    const n=11;for(let k=0;k<n;k++){const cx=w*(.06+.88*k/(n-1));x.fillStyle='#8a9094';rrect(x,cx-30,h*.16,60,h*.68,6);x.fill();x.fillStyle='#141b21';rrect(x,cx-27,h*.2,54,h*.6,5);x.fill();x.fillStyle='rgba(255,255,255,.12)';x.fillRect(cx-22,h*.23,6,h*.54)}}],
  blue:[1024,32,(x,w,h)=>{x.fillStyle='#8f9aa4';x.fillRect(0,0,w,h);x.fillStyle='#22409a';x.fillRect(0,h*.25,w,h*.5);x.fillStyle='#eeeeea';x.fillRect(0,h*.12,w,h*.08);x.fillRect(0,h*.8,w,h*.08)}],
  name:[512,64,(x,w,h)=>{x.fillStyle='#8f9aa4';x.fillRect(0,0,w,h);x.fillStyle='#22409a';x.font='700 40px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('NEW YORK CENTRAL',w/2,h/2+2)}]});
function nycCoach(idx){const len=21.5,h=len/2,v=newV(len,7.6),g=v.g,D=v.dc;const A=NYCC_ATLAS();v.atlas=A.tex;
  const BOT=1.0,TOP=4.08,Wd=3.06,lg=lin(NYC.LG),dg=lin(0x46505a),dk=lin(0x232528);
  const rings=[];for(const z of[-h+.05,-h+.5,0,h-.5,h-.05])rings.push({z,w:Wd,bot:BOT,top:TOP,shape:'coach'});
  g.add(profLoftP(rings,56,q=>q[1]<BOT+.1?[dk,.6,.2,0]:q[1]>3.72?[dg,.5,.15,0]:[lg,.48,.1,0],true,true));
  const b0=-h+1.6,b1=h-1.6;
  for(const sx of[-1,1]){curvedDecal(D,rings[2],sx,2.35,3.3,0,b1-b0,A.R.wband,3);curvedDecal(D,rings[2],sx,1.95,2.1,0,b1-b0,A.R.blue,1);curvedDecal(D,rings[2],sx,3.42,3.62,0,5.2,A.R.name,1);
    for(const zc of[-h+.85,h-.85]){g.box(.02,1.9,.72,{c:0x9aa0a4,r:.4,m:.4,at:[sx*(Wd/2+.008),2.15,zc]});g.box(.02,.38,.3,{c:0x141b21,r:.05,m:.3,at:[sx*(Wd/2+.012),2.7,zc]});
      for(let k=0;k<3;k++)g.box(.5,.05,.4,{c:0x2a2c2f,r:.6,at:[sx*1.35,.45+k*.25,zc]})}}
  for(const s of[1,-1])g.box(1.3,2.3,.25,{c:0x1b1b1b,r:.9,at:[0,2.35,s*(h+.05)]});
  g.box(2.4,.4,len-7,{c:0x26282b,r:.7,at:[0,.85,0]});for(const sx of[-1,1])g.cz(.2,3.0,{c:0x2a2c2f,r:.6,at:[sx*.7,.75,-1.5]},12);
  a1aTruck(v,7.6,3.35,.46);a1aTruck(v,-7.6,3.35,.46);couplers(v,'none');v.kind='coach';return v}

/* ---------- SBB Re 460 (SLM/ABB, 1991-96, Lok 2000): a 6,100 kW Bo'Bo' for 200 km/h, styled by Pininfarina; from photos
   of 460 022-7 and 460 074-8. SBB red from the anthracite band low down (a deep skirt over the bogies) up to the waist,
   where the upper sides slope in, dark grey, the light grey louvre panels along the slope; a dark grey roof. The side is
   ribbed from behind the cab doors: the SBB mark (a double arrow through a cross) drawn in white along the ribs near one
   end, "SBB CFF FFS" on them near the other. A blunt nose at each end: the grey roof sloping down to a thin red brow
   over the big windscreen, which leans back a little and wraps into the cab side windows; the red face below with the
   small mark and the number, a lamp pair in a black housing at each lower corner and one up in the roof's slope; the
   anthracite bumper with big buffers, the screw coupling and the plough. The cab door under the side window. Two
   single-arm pantographs. The driver sits in the middle of the cab. Its trains: EW IV InterCity coaches, a Bt driving
   trailer at the far end. ---------- */
SHAPES.r46=(x,y)=>{if(y<0||y>1)return false;if(y<=.735)return Math.abs(x)<=1;if(y<=.9)return Math.abs(x)<=1-.1*(y-.735)/.165;
  return Math.pow(Math.abs(x)/.9,3)+Math.pow((y-.9)/.1,2.5)<=1};   // upright to the waist, the upper sides sloping in, a flat roof
/* a monotone cubic through points [[x,y],...]: smooth, and it never overshoots */
function pchip(P){const n=P.length,X=P.map(p=>p[0]),Y=P.map(p=>p[1]),H=[],S=[];for(let i=0;i<n-1;i++){H.push(X[i+1]-X[i]);S.push((Y[i+1]-Y[i])/H[i])}
  const M=new Array(n);M[0]=S[0];M[n-1]=S[n-2];for(let i=1;i<n-1;i++){if(S[i-1]*S[i]<=0)M[i]=0;else{const a=2*H[i]+H[i-1],b=H[i]+2*H[i-1];M[i]=(a+b)/(a/S[i-1]+b/S[i])}}
  return t=>{if(t<=X[0])return Y[0];if(t>=X[n-1])return Y[n-1];let i=0;while(t>X[i+1])i++;const s=(t-X[i])/H[i],s2=s*s,s3=s2*s;return(2*s3-3*s2+1)*Y[i]+(s3-2*s2+s)*H[i]*M[i]+(-2*s3+3*s2)*Y[i+1]+(s3-s2)*H[i]*M[i+1]}}
/* the nose's roof line by distance d back from the front: the face leaning back to the windscreen (d .25 to .78), the
   red brow over it, then the grey roof sloping up to the top. The cab (cabs.gd _re460) copies these points. */
const R4_TOP=[[0,1.3],[.03,1.75],[.12,2.1],[.25,2.42],[.78,3.2],[.9,3.33],[1.4,3.86],[2.0,4.24],[2.3,4.33],[2.45,4.33]];
const R4={RD:0xf8705e,GY:0x5d6165,BK:0x2a2c2e,LV:0xa9adb0,GL:0x0d1418,TOP:4.33,BOT:.55,Wd:2.96,NOSE:2.45,KNEE:3.33,BAND:1.1,RIB:5.7,
  top:pchip(R4_TOP),w:d=>d<.32?2.96-.64*(1-Math.sqrt(Math.max(0,1-Math.pow(1-d/.32,2)))):2.96};   // round corners in plan
/* the SBB mark: a double arrow (a horizontal bar with an open arrowhead at each end) crossed by a vertical bar in the
   middle; the path in a box w by h centred at cx, cy */
function sbbPath(x,cx,cy,w,h){const A=w/2,B=h/2,c=.28*A,vb=.12*A,hb=.19*B;x.beginPath();
  for(const s of[-1,1]){const tx=cx+s*A;x.moveTo(tx,cy);x.lineTo(tx-s*B,cy-B);x.lineTo(tx-s*(B+c),cy-B);x.lineTo(tx-s*c,cy);x.lineTo(tx-s*(B+c),cy+B);x.lineTo(tx-s*B,cy+B);x.closePath()}
  x.rect(cx-A+c*.5,cy-hb,2*A-c,2*hb);x.rect(cx-vb,cy-B,2*vb,2*B)}
const R4_ATLAS=()=>{const rd='rgb('+lin(R4.RD).map(v=>Math.round(v*255*.95)).join(',')+')',rdD='rgb('+lin(R4.RD).map(v=>Math.round(v*255*.6)).join(',')+')',rdL='rgb('+lin(R4.RD).map(v=>Math.round(Math.min(255,v*255*1.25))).join(',')+')';
  const RY0=1.15,RY1=3.28,RP=(RY1-RY0)/15;   // the ribs: 15 between the band and the waist
  /* rows of ribs for heights y0 (top) to y1 (bottom), so every decal on them lines up */
  const ribs=(x,w,h,y0,y1,white)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);const py=h/(y0-y1);for(let k=0;k<=15;k++){const y=RY0+k*RP;if(y>y0+.01||y<y1-.01)continue;const r=(y0-y)*py;
      x.fillStyle=rdD;x.fillRect(0,r-RP*py*.18,w,RP*py*.16);x.fillStyle=rdL;x.fillRect(0,r,w,RP*py*.08)}
    if(white){x.save();white();x.clip();x.fillStyle='#f4f4f2';for(let k=0;k<15;k++){const y=RY0+(k+.5)*RP;const r=(y0-y)*py;x.fillRect(0,r-RP*py*.27,w,RP*py*.45)}x.restore()}};
  return atlas({
  rib:[1024,192,(x,w,h)=>ribs(x,w,h,RY1,RY0)],
  /* the mark along the ribs, 3.6 m by 1.84 m (1.26 to 3.1 m up), on ribs from 1.15 to 3.28 */
  logo:[512,304,(x,w,h)=>ribs(x,w,h,RY1,RY0,()=>{const py=h/(RY1-RY0);sbbPath(x,w/2,(RY1-2.18)*py,w*.98,1.84*py)})],
  /* "SBB CFF FFS" on the ribs, 1.23 to 1.53 m up */
  name:[512,64,(x,w,h)=>{ribs(x,w,h,1.6,1.16);x.fillStyle='#f4f4f2';x.font='700 44px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SBB CFF FFS',w/2,h*.55)}],
  /* the small white mark on the nose, the number */
  mark:[128,64,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);x.fillStyle='#f4f4f2';sbbPath(x,w/2,h/2,w*.9,h*.8);x.fill()}],
  num:[256,48,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);x.fillStyle='#f4f4f2';x.font='700 34px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('460 074-8',w/2,h/2+2)}],
  /* the small lettering on the band */
  plate:[512,48,(x,w,h)=>{x.fillStyle=linCss(R4.BK);x.fillRect(0,0,w,h);x.fillStyle='#d8d8d4';x.font='500 15px "DejaVu Sans", Arial, sans-serif';x.textAlign='left';x.textBaseline='middle';x.fillText('Re 460',8,h*.3);x.fillText('91 85 4 460 074-8 CH-SBB',8,h*.72);
    x.fillText('LÜ',300,h*.55);x.fillStyle='#d8d8d4';x.fillRect(330,h*.4,40,h*.3);x.fillRect(390,h*.4,70,h*.3)}],
  /* the louvre panels on the upper side: light grey frames, fine vertical slats */
  louv:[1024,64,(x,w,h)=>{x.fillStyle='#7d8286';x.fillRect(0,0,w,h);const n=6;for(let k=0;k<n;k++){const a=k*w/n+4,b=(k+1)*w/n-4;x.fillStyle='#a4a8ab';x.fillRect(a,4,b-a,h-8);x.fillStyle='#878c90';for(let s=a+3;s<b-3;s+=4)x.fillRect(s,8,1.5,h-16)}}],
  /* the windscreen on the face: dark glass in a rounded trapezoid, red round it (rows even in d, from .78 down to .25) */
  ws:[512,160,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);x.fillStyle='#0b0d0e';x.beginPath();x.moveTo(w*.08,6);x.lineTo(w*.92,6);x.quadraticCurveTo(w*.99,6,w*.995,40);x.lineTo(w*.995,h-30);x.quadraticCurveTo(w*.995,h-4,w*.95,h-4);x.lineTo(w*.05,h-4);x.quadraticCurveTo(w*.005,h-4,w*.005,h-30);x.lineTo(w*.005,40);x.quadraticCurveTo(w*.01,6,w*.08,6);x.fill();
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#59646c');g.addColorStop(.3,'#2c363d');g.addColorStop(1,'#141b20');x.fillStyle=g;x.fillRect(w*.03,14,w*.94,h-26);
    x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.moveTo(w*.2,14);x.lineTo(w*.32,14);x.lineTo(w*.25,h-12);x.lineTo(w*.13,h-12);x.fill()}],
  door:[64,64,(x,w,h)=>{x.fillStyle='#555';x.fillRect(0,0,w,h)}]})};
function re4Pantograph(g,z,up,TOP){const S={c:0x7d838a,r:.3,m:.85};const ins=[[.09,0],[.07,.04],[.12,.06],[.07,.1],[.12,.12],[.07,.16],[.12,.18],[.07,.22],[.09,.26],[0,.27]];
  for(const[x,dz]of[[-.45,-.4],[.45,-.4],[-.45,.4],[.45,.4]])g.lathe(ins,{c:0xc9b79a,r:.35,at:[x,TOP-.06,z+dz]},12);g.box(1.1,.08,1.0,{...S,at:[0,TOP+.26,z]});
  const sg=Math.sign(z)||1;const hinge=[0,TOP+.36,z+sg*.45];
  const knee=up?[0,4.95,z-sg*1.0]:[0,TOP+.52,z-sg*1.25],head=up?[0,5.55,z+sg*.05]:[0,TOP+.62,z+sg*.15];
  g.tube(hinge,knee,.065,.05,S,8);g.tube(knee,head,.045,.03,S,8);g.tube([0,TOP+.36,z+sg*.25],[knee[0],knee[1]-.12,knee[2]+sg*.2],.018,.018,S,5);
  for(const dz of[-.12,.12])g.box(1.55,.05,.07,{c:0x2a2a2a,r:.7,at:[0,head[1]+.04,head[2]+dz]});for(const sx of[-1,1])railP(g,[[sx*.77,head[1]+.04,head[2]],[sx*.98,head[1],head[2]],[sx*1.08,head[1]-.12,head[2]]],.02,S)}
/* an Re 460 bogie: dark grey frames, two flexicoil springs over each axlebox, the body's secondary springs, yaw and
   vertical dampers, disc brakes, the traction rods; 1.1 m wheels on 2.8 m */
function r4Bogie(v,z){const g=v.g,F=v.fg,K={c:0x26282b,r:.6,m:.35},K2={c:0x34373b,r:.55,m:.35},r=.55,wb=2.8,az=[-wb/2,wb/2];
  for(const sx of[-1,1]){const X=sx*1.02;
    g.box(.18,.26,wb+.9,{...K,at:[X,.82,z]});g.box(.2,.2,1.0,{...K,at:[X,.68,z]});
    for(const dz of az){g.box(.26,.32,.4,{...K2,at:[X,r,z+dz]});g.cx(.13,.1,{c:0x8d9195,r:.35,m:.7,at:[sx*1.18,r,z+dz]},12);
      for(const e of[-1,1]){g.cyl(.1,.1,.22,10,{c:0x3a3d40,r:.5,m:.5,at:[X,.83,z+dz+e*.2]});for(let k=0;k<3;k++)F.add(torP(.1,.018,12,5),{c:0x5a5e62,r:.4,m:.6,at:[X,.75+k*.07,z+dz+e*.2]})}}
    for(const e of[-1,1]){g.cyl(.16,.16,.22,12,{c:0x3a3d40,r:.5,m:.5,at:[X,1.03,z+e*.35]});for(let k=0;k<3;k++)F.add(torP(.16,.022,14,5),{c:0x5a5e62,r:.4,m:.6,at:[X,.95+k*.07,z+e*.35]})}
    g.tube([X+sx*.1,.78,z-1.0],[X+sx*.13,1.02,z+.7],.045,.045,{c:0x3a3e42,r:.5,m:.5},8);F.tube([X+sx*.12,.8,z+.9],[X+sx*.12,1.05,z+.9],.035,.035,{c:0x6a6e72,r:.4,m:.6},8);
    for(const dz of az)F.box(.1,.24,.16,{c:0x2a2b2c,r:.7,at:[sx*.62,r+.1,z+dz-.42]})}
  g.box(2.0,.22,.5,{...K,at:[0,.78,z]});for(const dz of az)g.cx(.3,1.15,{c:0x3d4044,r:.4,m:.6,at:[0,r,z+dz]},16);
  for(const dz of az)g.cx(.3,.7,{c:0x303336,r:.55,m:.4,at:[0,r+.05,z+dz*.45]},16);F.tube([0,.7,z],[0,.9,z+(z>0?-1.6:1.6)],.05,.05,K,8);
  wheels(v,az.map(d=>z+d),r,0,false)}
function buildRe460(){const{TOP,BOT,Wd,NOSE,KNEE,BAND,RIB}=R4,len=18.5,h=len/2,v=newV(len,5.5),g=v.g,G=v.gl,D=v.dc,F=v.fg;const A=R4_ATLAS();v.atlas=A.tex;
  const zt=h-.02;   // the front of the nose (d 0); the nose at the back is the same turned round
  const ringAt=z=>{const d=zt-Math.abs(z),s=Math.sign(z)||1;if(d>=NOSE)return{z,w:Wd,bot:BOT,top:TOP,shape:'r46',t:-1,d,s};return{z,w:R4.w(Math.max(0,d)),bot:BOT,top:R4.top(Math.max(0,d)),shape:'r46',t:d,d,s}};
  const ds=[0,.005,.012,.02,.03,.045,.06,.08,.1,.12,.15,.18,.22,.25,.3,.36,.42,.5,.6,.7,.78,.84,.9,.96,1.05,1.15,1.3,1.45,1.6,1.8,2.0,2.15,2.3,2.45];
  const zs=[];for(const d of ds)zs.push(-(zt-d));for(let k=1;k<10;k++)zs.push(-(zt-NOSE)+2*(zt-NOSE)*k/10);for(const d of ds.slice().reverse())zs.push(zt-d);
  zs.sort((a,b)=>a-b);const rings=zs.map(ringAt);
  const rd=lin(R4.RD),bk=lin(R4.BK);
  g.add(profLoftP(rings,88,(q,rg)=>q[1]<rg.bot+.02?[bk,.7,.2,0]:[rd,.32,.12,0],true,true));
  /* the anthracite band low down, all round; the grey roof and upper sides from the waist, coming down the nose to the
     red brow over the windscreen */
  g.add(lowerSkin(rings,()=>BAND,R4.BK,R4.BK,0,{r:.55,m:.2,M:16}));
  g.add(topSkin(rings.filter(rg=>rg.top>KNEE+.03),(rg,atY)=>atY(rg,KNEE),R4.GY,{r:.5,m:.25,M:36}));
  /* the windscreens, the cab side windows wrapping back from them over the doors, the door outlines, handles, grab
     rails and steps: drawn on the front nose, and the same turned round for the back one */
  const both=(G0,fn)=>{const T=new GB();fn(T);if(!T.P.length)return;const q={c:T.C,m:T.M,u:T.U,i:T.I};
    G0.add({...q,p:T.P,n:T.N});G0.add({...q,p:T.P.map((v,k)=>k%3===1?v:-v),n:T.N.map((v,k)=>k%3===1?v:-v)})};
  both(D,T=>surfDecal(T,ringAt,zt-.79,zt-.24,-1.2,1.2,A.R.ws,.012,16,10,{r:.06,m:.25}));
  both(g,T=>{for(const sx of[-1,1]){sidePatch(T,ringAt,sx,[[zt-2.3,2.38],[zt-.42,2.38],[zt-.8,3.13],[zt-2.3,3.13]],{c:0x0b0c0d,r:.5},null,.009);
    for(const d of[1.42])sidePatch(T,ringAt,sx,[[zt-d-.05,2.38],[zt-d,2.38],[zt-d,3.13],[zt-d-.05,3.13]],{c:R4.RD,r:.32,m:.12},null,.018);   // the pillar between the panes
    for(const y of[.68,.92])T.box(.34,.04,.5,{c:0x141516,r:.7,at:[sx*(Wd/2-.12),y,zt-1.88]})}});
  both(G,T=>{for(const sx of[-1,1])sidePatch(T,ringAt,sx,[[zt-2.26,2.42],[zt-.48,2.42],[zt-.83,3.09],[zt-2.26,3.09]],{c:0x161d22,r:.05,m:.3},null,.014)});
  both(F,T=>{for(const sx of[-1,1]){for(const[a,b,y0,y1]of[[1.44,1.46,1.12,2.38],[2.3,2.32,1.12,2.38]])sidePatch(T,ringAt,sx,[[zt-b,y0],[zt-a,y0],[zt-a,y1],[zt-b,y1]],{c:0x7a120e,r:.5},null,.012);
    const X=sx*(Wd/2),z=zt-1.88;T.box(.03,.1,.05,{c:0xc8ccd0,r:.3,m:.8,at:[X+sx*.02,1.75,z+.3]});for(const dz of[-.47,.47])T.tube([X+sx*.05,1.25,z+dz],[X+sx*.05,2.25,z+dz],.016,.016,{c:0xb4b8bb,r:.3,m:.7},6);
    for(const dz of[-.47,.47])for(const y of[1.25,2.25])T.tube([X,y,z+dz],[X+sx*.05,y,z+dz],.012,.012,{c:0xb4b8bb,r:.3,m:.7},5)}});
  /* the side: the ribbed panel, the mark on it near one end, "SBB CFF FFS" near the other, the louvres on the slope */
  for(const sx of[-1,1]){const X=sx*(Wd/2+.006);
    decal(D,[X,(1.15+3.28)/2,0],[0,0,-sx],[0,1,0],2*RIB,2.13,A.R.rib,{r:.32,m:.12});
    decal(D,[X+sx*.004,(1.15+3.28)/2,h-5.55],[0,0,-sx],[0,1,0],3.6,2.13,A.R.logo,{r:.32,m:.12});
    decal(D,[X+sx*.004,1.38,-(h-5.15)],[0,0,-sx],[0,1,0],2.75,.44,A.R.name,{r:.32,m:.12});
    decal(D,[X,.82,-(h-4.6)],[0,0,-sx],[0,1,0],3.2,.3,A.R.plate,{r:.55,m:.2});
    curvedDecal(D,{w:Wd,bot:BOT,top:TOP,shape:'r46'},sx,3.38,3.9,0,2*RIB,A.R.louv,3,{r:.45,m:.3},.022)}
  /* each nose: the lamp pairs in black housings at the lower corners and one in the roof's slope; the small mark and the
     number on the face; the bumper with the big buffers, the screw coupling, the hoses and the plough; wipers */
  for(const s of[1,-1]){const Z=d=>s*(zt-d),lit=s>0;
    for(const sx of[-1,1]){const d=.035,y=1.58,x=sx*.92;g.box(.5,.17,.1,{c:0x101112,r:.4,rot:[-s*.2,0,0],at:[x,y,Z(d-.01)]});
      for(const dx of[-.1,.1]){g.cz(.06,.04,{c:0xfff6dc,e:lit?.6:.15,r:.1,at:[x+dx,y,Z(d-.05)]},14);F.add(torP(.065,.01,14,4),{c:0xb9bec4,m:.8,r:.25,rot:[PI/2,0,0],at:[x+dx,y,Z(d-.06)]})}
      g.cz(.035,.04,{c:0xff2a1a,e:lit?.15:1.4,at:[x+sx*.2,y,Z(d-.05)]},10);if(lit)v.lamps.push([x,y,Z(-.02),.12])}
    {const d=1.25,y=R4.top(d);const th=Math.atan2(R4.top(1.35)-R4.top(1.15),.2);g.box(.36,.14,.18,{c:0x101112,r:.4,rot:[s*-(Math.PI/2-th)*0,0,0],at:[0,y+.02,Z(d)]});g.cz(.05,.06,{c:0xfff6dc,e:lit?.6:.15,r:.1,at:[0,y+.03,Z(d-.09)]},12);if(lit)v.lamps.push([0,y+.04,Z(d-.12),.08])}
    {const d=.095,y=2.0,n=nrm3([0,1,2.6]);decal(D,[0,y,Z(d-.012)],[s,0,0],[0,n[2],-s*n[1]].map(v=>v),.44,.22,insetR(A.R.mark),{r:.32,m:.12});decal(D,[s*-.62,1.85,Z(.06)],[s,0,0],[0,.93,-s*.36],.5,.09,insetR(A.R.num),{r:.32,m:.12})}
    g.box(2.7,.5,.4,{c:R4.BK,r:.6,at:[0,.88,Z(.1)]});g.box(2.4,.3,.2,{c:R4.BK,r:.6,at:[0,1.2,Z(-.05)]});
    for(const x of[-.88,.88]){g.cz(.11,.32,{c:0x222324,m:.5,r:.5,at:[x,1.03,Z(-.28)]},12);g.box(.46,.34,.06,{c:0x1a1b1c,m:.4,r:.5,at:[x,1.03,Z(-.46)]})}
    g.box(.24,.18,.32,{c:0x2b2b2b,m:.5,r:.5,at:[0,1.0,Z(-.2)]});F.tube([0,1.0,Z(-.36)],[0,.82,Z(-.42)],.03,.03,{c:0x3a3a3a,m:.6,r:.4},6);for(const x of[-.35,.35,-.55,.55])F.tube([x,1.0,Z(-.15)],[x*1.1,.6,Z(-.32)],.035,.035,{c:x*s>0?0x8a1a14:0x1a1a1a,r:.8},6);
    g.box(2.5,.34,.12,{c:R4.BK,r:.6,rot:[s*.3,0,0],at:[0,.32,Z(.08)]});for(let k=-4;k<=4;k++)F.box(.04,.3,.06,{c:0x141516,r:.6,rot:[s*.3,0,0],at:[k*.28,.32,Z(.04)]});
    const K={c:0x111214,r:.6,m:.3};for(const sx of[-1,1]){const a=[sx*.32,R4.top(.28)+.02,Z(.28)],b=[sx*.95,R4.top(.62)+.02,Z(.62)];F.tube(a,b,.012,.012,K,5);F.tube(add3(a,[sx*.05,.03,-s*.03]),add3(b,[0,0,0]),.008,.008,K,5);F.cz(.03,.04,{...K,at:a},8)}}
  /* under the body: the transformer between the bogies; two bogies */
  g.box(2.2,.5,6.0,{c:0x1d1f21,r:.6,at:[0,.62,0]});r4Bogie(v,5.5);r4Bogie(v,-5.5);
  /* the roof: two single-arm pantographs (the rear one up), the main breaker and insulators, the roof line, the brake
     resistor box; gutters along the waist */
  re4Pantograph(g,-4.1,true,TOP);re4Pantograph(g,4.1,false,TOP);
  g.box(.9,.35,1.6,{c:0x3a3d40,r:.5,m:.3,at:[0,TOP+.1,0]});for(const z of[-1.2,1.2])g.lathe([[.08,0],[.06,.05],[.11,.07],[.06,.12],[.11,.14],[.06,.19],[0,.2]],{c:0xc9b79a,r:.35,at:[0,TOP+.25,z]},10);
  g.tube([0,TOP+.45,-1.2],[0,TOP+.45,1.2],.03,.03,{c:0xb08a5a,m:.8,r:.3},6);g.box(1.5,.22,2.0,{c:0x45494d,r:.5,m:.3,mode:6,at:[0,TOP+.02,2.6]});
  for(const sx of[-1,1]){F.box(.025,.03,2*(zt-1.0),{c:0x3c3f42,r:.5,at:[sx*(Wd/2+.012),KNEE,0]});F.box(.02,.02,2*RIB,{c:0x8a8e91,r:.5,m:.3,at:[sx*(ringSideX({w:Wd,bot:BOT,top:TOP,shape:'r46'},3.93)+.01),3.93,0]})}
  v.cab=[0,2.85,zt-1.2];v.kind='re460';return v}
/* the EW IV coaches (1981-): 26.4 m, white with the black window band, red door panels at the ends, a grey roof;
   the Bt driving trailer has a flat-fronted cab at one end: red below, the windscreen in a black band, white above */
const EW={WH:0xeceae4,BK:0x1d1f21,RD:0xc8231f,RF:0x6e7276,BOT:1.0,TOP:4.02,Wd:2.82};
const EW_ATLAS=()=>atlas({
  band:[1024,64,(x,w,h)=>{x.fillStyle='#1d1f21';x.fillRect(0,0,w,h);const n=12;for(let k=0;k<n;k++){const cx=w*(.05+.9*k/(n-1));x.fillStyle='#2e3236';x.fillRect(cx-34,h*.1,68,h*.8);x.fillStyle='#0c1216';x.fillRect(cx-31,h*.14,62,h*.72);x.fillStyle='rgba(255,255,255,.1)';x.fillRect(cx-26,h*.18,6,h*.64)}}],
  door:[64,192,(x,w,h)=>{x.fillStyle='#c8231f';x.fillRect(0,0,w,h);x.fillStyle='#ffffff';x.fillRect(0,h*.86,w,h*.05);x.fillStyle='#111619';x.fillRect(10,h*.12,w-20,h*.34);x.strokeStyle='#5a0d0b';x.lineWidth=3;x.strokeRect(2,2,w-4,h-4);x.beginPath();x.moveTo(w/2,4);x.lineTo(w/2,h-4);x.stroke()}],
  cls:[64,64,(x,w,h)=>{x.fillStyle='#eceae4';x.fillRect(0,0,w,h);x.fillStyle='#1d1f21';x.font='700 48px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('2',w/2,h/2+3)}],
  front:[256,128,(x,w,h)=>{x.fillStyle='#c8231f';x.fillRect(0,0,w,h);x.fillStyle='#f4f4f2';x.font='italic 700 30px Arial Narrow, Arial, sans-serif';x.textAlign='center';x.fillText('SBB CFF FFS',w/2,h*.7)}]});
function ewCoach(idx,cab){const len=26.4,h=len/2,v=newV(len,7.8),g=v.g,D=v.dc,G=v.gl;const A=EW_ATLAS();v.atlas=A.tex;
  const{BOT,TOP,Wd}=EW,wh=lin(EW.WH),bk=lin(EW.BK),rf=lin(EW.RF),rd=lin(EW.RD),gl=lin(0x0d1418);
  const rings=[];const zE=cab?h-1.1:h-.05;for(const z of[-h+.05,-h+.5,0,zE])rings.push({z,w:Wd,bot:BOT,top:TOP,shape:'coach',t:-1});
  if(cab)for(let k=1;k<=8;k++){const t=k/8;rings.push({z:zE+1.05*t,w:Wd*(1-.06*t*t),bot:BOT+.05*t,top:TOP-.3*Math.pow(t,1.6),shape:'coach',round:.3*t,t})}
  g.add(profLoftP(rings,56,(q,rg)=>{if(rg.t>=0&&rg.t>.55){if(q[1]>2.45&&q[1]<3.35)return Math.abs(q[0])<rg.w*.4?[gl,.04,.3,0]:[bk,.5,.2,0];if(q[1]<2.45)return[rd,.32,.15,0]}
    return q[1]<BOT+.12?[bk,.6,.2,0]:q[1]>3.72?[rf,.5,.3,0]:[wh,.35,.12,0]},true,true));
  const b0=-h+2.1,b1=h-(cab?3.0:2.1);
  for(const sx of[-1,1]){curvedDecal(D,rings[2],sx,2.38,3.32,(b0+b1)/2,b1-b0,A.R.band,3);
    for(const zc of(cab?[-h+1.05,h-2.15]:[-h+1.05,h-1.05])){decal(D,[sx*(Wd/2+.008),2.05,zc],[0,0,-sx],[0,1,0],.95,2.0,A.R.door);for(let k=0;k<3;k++)g.box(.5,.05,.4,{c:0x2a2c2f,r:.6,at:[sx*1.25,.45+k*.25,zc]})}
    decal(D,[sx*(Wd/2+.008),3.55,-h+2.6],[0,0,-sx],[0,1,0],.32,.32,A.R.cls)}
  if(!cab)for(const s of[1,-1])g.box(1.3,2.3,.25,{c:0x1b1b1b,r:.9,at:[0,2.35,s*(h+.05)]});else g.box(1.3,2.3,.25,{c:0x1b1b1b,r:.9,at:[0,2.35,-(h+.05)]});
  g.box(2.3,.4,len-8,{c:0x26282b,r:.7,at:[0,.82,0]});for(const sx of[-1,1])g.cz(.2,3.0,{c:0x2a2c2f,r:.6,at:[sx*.7,.75,-1.5]},12);
  bogie(v,9.5,2.5,.46);bogie(v,-9.5,2.5,.46);
  if(cab){const fz=h-.02;decal(D,[0,1.75,fz+.01],[1,0,0],[0,1,0],1.0,.5,A.R.front);
    for(const sx of[-1,1]){const lx=sx*.92;g.box(.42,.18,.08,{c:0x16181a,r:.4,at:[lx,1.55,fz-.04]});g.cz(.065,.04,{c:0xfffbe6,e:.15,r:.1,at:[lx,1.55,fz]},12);g.cz(.05,.04,{c:0xff2a1a,e:1.6,at:[lx+sx*.16,1.55,fz]},10)}
    g.box(.5,.15,.08,{c:0x16181a,r:.4,at:[0,3.62,fz-.22]});g.cz(.055,.04,{c:0xfffbe6,e:.15,r:.1,at:[0,3.62,fz-.17]},12);
    g.box(2.6,.5,.2,{c:0x1d1f21,r:.6,at:[0,1.1,h+.05]});for(const x of[-.88,.88]){g.cz(.16,.42,{c:0x222222,m:.5,r:.5,at:[x,1.1,h+.36]},12);g.cz(.24,.06,{c:0x333333,m:.6,r:.4,at:[x,1.1,h+.58]},16)}
    g.box(2.5,.38,.16,{c:0x1d1f21,r:.6,rot:[.45,0,0],at:[0,.45,h-.2]});couplers(v,'none')}else couplers(v,'none');
  v.kind=cab?'re460':'coach';return v}

/* ---------- EMD DDA40X "Centennial" (Union Pacific 6936, 1969-71): the longest and most powerful single-unit diesel,
   98 ft 5 in over the couplers, two turbocharged 16-645E3A engines (6,600 hp) on one frame, riding on two four-axle
   Flexicoil trucks. Drawn from photos of 6936: from the cab back, the electrical cabinet, engine 1, the dynamic brake
   blister on the roof in the middle, engine 2, and at the rear the radiators, flared out wider at the top with big
   grilles on the slopes and three fans. The wide cab with "6936" boards on its brow, the FP45-style cowl nose with the
   twin headlights one over the other, "UNION PACIFIC" across it and the winged shield below. Armour Yellow, Harbor
   Mist Gray roof, a red line under the roof and another along the sill over the dark grey frame; silver-grey trucks,
   fuel tank and air reservoirs; silver handrails; big spaced "UNION PACIFIC" lettering on the hood with the shield at
   the end of it. Fine detail (Medium and High) in ddFine. ---------- */
function ddShield(x,cx,cy,w,h){const s=new Path2D(),l=cx-w/2,t=cy-h/2;s.moveTo(l,t);s.lineTo(l+w,t);s.lineTo(l+w,t+h*.55);s.quadraticCurveTo(l+w*.97,t+h*.88,cx,t+h);s.quadraticCurveTo(l+w*.03,t+h*.88,l,t+h*.55);s.closePath();
  x.fillStyle='#f4f2ea';x.fill(s);x.save();x.clip(s);x.fillStyle='#1d3f8f';x.fillRect(l,t,w,h*.36);x.fillStyle='#c8102e';const n=6;for(let k=0;k<n;k++)x.fillRect(l+w*(.04+k*.16),t+h*.42,w*.08,h);x.restore();
  x.lineWidth=Math.max(1.5,w*.04);x.strokeStyle='#161616';x.stroke(s);x.fillStyle='#f4f2ea';x.textAlign='center';x.textBaseline='middle';x.font=`700 ${Math.max(5,h*.12)}px Arial, sans-serif`;x.fillText('UNION',cx,t+h*.12);x.fillText('PACIFIC',cx,t+h*.27)}
function ddWings(x,cx,cy,w,h){x.fillStyle='#1d3f8f';for(const s of[-1,1]){x.beginPath();x.moveTo(cx+s*w*.08,cy-h*.3);x.lineTo(cx+s*w*.5,cy-h*.42);x.lineTo(cx+s*w*.44,cy-h*.12);x.lineTo(cx+s*w*.36,cy+h*.05);x.lineTo(cx+s*w*.26,cy+h*.2);x.lineTo(cx+s*w*.08,cy+h*.28);x.closePath();x.fill();
    x.strokeStyle='#f4f2ea';x.lineWidth=Math.max(1,h*.05);for(let k=1;k<4;k++){const f=k/4;x.beginPath();x.moveTo(cx+s*w*.1,cy-h*.25+f*h*.4);x.lineTo(cx+s*w*(.5-.2*f),cy-h*.4+f*h*.45);x.stroke()}}
  ddShield(x,cx,cy,w*.2,h*.95)}
function ddLetters(x,txt,cx,cy,span,size){x.font=`900 ${size}px "Arial Black", Arial, sans-serif`;x.textBaseline='middle';x.textAlign='center';const n=txt.length;for(let k=0;k<n;k++)if(txt[k]!==' ')x.fillText(txt[k],cx-span/2+span*(k+.5)/n,cy)}
function ddTruck(v,z){const g=v.g,F=v.fg,K={c:0x8e9295,r:.5,m:.45},K2={c:0x6e7275,r:.55,m:.4},r=.508,az=[-2.605,-.868,.868,2.605];
  for(const sx of[-1,1]){const X=sx*1.12;
    g.box(.2,.36,6.0,{...K,at:[X,.9,z]});g.box(.24,.1,6.1,{...K,at:[X,1.12,z]});g.box(.24,.08,5.4,{...K,at:[X,.7,z]});            // side frame: top and bottom chords
    for(const dz of az){g.box(.3,.46,.44,{...K2,at:[sx*1.14,r,z+dz]});g.cx(.15,.08,{c:0xb9bcbe,r:.35,m:.7,at:[sx*1.3,r,z+dz]},14)}       // journal boxes, axle caps
    for(const dz of[-1.736,0,1.736]){g.box(.28,.52,.4,{...K2,at:[sx*1.02,.95,z+dz]});for(const dx of[-.08,.08])g.cyl(.07,.07,.36,8,{c:0x3a3c3e,m:.4,r:.5,at:[sx*1.02+dx,.95,z+dz]})}   // equalisers and coil springs
    for(const dz of[-1.736,1.736])g.cx(.14,.34,{...K2,at:[sx*1.3,.8,z+dz]},12);                                                   // brake cylinders
    for(const dz of[-2.2,2.2])g.box(.12,.3,.12,{...K2,at:[sx*1.25,1.0,z+dz]})}
  g.box(2.3,.32,1.0,{...K,at:[0,1.2,z-.87]});g.box(2.3,.32,1.0,{...K,at:[0,1.2,z+.87]});g.box(1.0,.36,5.2,{...K2,at:[0,1.18,z]});wheels(v,az.map(d=>z+d),r,0,false);
  /* fine: brake shoes at the wheels, hangers, sand pipes down to the rail, speed-recorder cable and bolt heads on the frame */
  for(const sx of[-1,1]){for(const dz of az){for(const s of[-1,1])F.box(.12,.3,.08,{c:0x2a2b2c,r:.7,at:[sx*.8,r+.05,z+dz+s*.56]});F.box(.05,.05,.95,{...K2,at:[sx*1.0,r+.24,z+dz]})}
    for(const dz of[-2.95,2.95])F.tube([sx*1.0,1.05,z+dz],[sx*.75,.15,z+dz*1.03],.02,.02,{c:0x1a1a1a,r:.8},5);
    for(let k=-6;k<=6;k++)F.cx(.025,.03,{c:0x6a6e70,r:.5,m:.5,at:[sx*1.23,1.12,z+k*.42]},6)}}
function ddFine(v,o){const F=v.fg,{h,DY,HT,HW,RW,YL,HR}=o;const Dk={c:0x2f3133,r:.6,m:.35},BKr={c:0x121212,r:.8},S={c:0xb9bcbe,r:.3,m:.75},Y={c:YL,r:.36,m:.12},GYm={c:0xa3a49e,r:.45,m:.15};
  for(const sx of[-1,1]){const X=sx*(HW/2+.012);
    /* the hood doors' latch handles and hinges, the lift lugs along the roof edge */
    for(let z=-7.7;z<9.8;z+=.92){F.box(.03,.12,.04,{...S,at:[X+sx*.012,2.45,z+.3]});for(const y of[1.95,3.05])F.box(.02,.08,.03,{...Dk,at:[X+sx*.01,y,z-.36]})}
    for(const z of[-6.5,-.5,4.2,8.8])F.box(.1,.12,.04,{...Dk,at:[sx*(HW/2-.12),HT+.04,z]});
    /* grab irons up the cab side and the nose, the step wells' handholds */
    for(const y of[1.95,2.35,2.75,3.15])F.tube([sx*1.575,y,10.2],[sx*1.61,y,10.2],.014,.014,S,5),F.tube([sx*1.61,y,10.2],[sx*1.61,y,10.45],.014,.014,S,5);
    for(const z of[-h+.45,h-.65]){F.tube([sx*1.55,.62,z-.2],[sx*1.55,1.62,z-.2],.016,.016,S,5);F.tube([sx*1.55,.62,z+.2],[sx*1.55,1.62,z+.2],.016,.016,S,5)}
    /* rain gutter over the cab side window, sand filler hatches on the deck, fuel filler and sight glass, tank straps */
    F.box(.04,.04,2.1,{...Y,at:[sx*1.58,4.18,11.45]});for(const z of[-14.0,13.25])F.cyl(.09,.09,.06,12,{...Dk,at:[sx*1.15,DY+.03,z]});
    F.cyl(.08,.08,.12,10,{...Dk,rot:[0,0,PI/2],at:[sx*1.38,1.15,.8]});F.box(.02,.2,.1,{c:0xd8dcd4,r:.1,at:[sx*1.36,.88,-.6]});for(const z of[-4.5,-.5,3.5])F.box(.03,.85,.08,{...Dk,at:[sx*1.36,.88,z]});
    /* the radiator flare's stiffeners over its grilles */
    for(let z=-13.9;z<=-8.3;z+=.93)F.box(.04,.72,.05,{...GYm,at:[sx*(RW/2+.02),3.82,z]})}
  /* both ends: MU and air hoses, cut levers across the end sill, the knuckle coupler's lift pin */
  for(const s of[-1,1]){const zz=s*(h-.12);for(const sx of[-1,1]){F.tube([sx*.4,1.0,zz],[sx*.55,.55,zz+s*.12],.032,.032,BKr,6);F.tube([sx*.75,1.05,zz],[sx*.85,.6,zz+s*.1],.025,.025,{c:0x8a1414,r:.7},6);F.cz(.05,.08,{...S,at:[sx*.75,1.08,zz]},8);F.box(.16,.12,.06,{...Dk,at:[sx*1.1,1.28,zz+s*.04]})}
    F.tube([-1.2,1.15,zz+s*.08],[-.12,1.15,zz+s*.08],.012,.012,S,5);F.tube([-1.2,1.15,zz+s*.08],[-1.2,1.3,zz+s*.08],.012,.012,S,5);F.cyl(.02,.02,.2,6,{...S,at:[0,1.16,zz+s*.3]})}
  /* outside wipers on the windshields, the cab roof's radio aerial, warning beacon and the horn's air pipe */
  for(const sx of[-1,1]){const x=sx*.73-.48;F.cz(.03,.05,{...BKr,at:[x,3.26,12.91]},8);F.tube([x,3.26,12.92],[x+.02,4.0,12.92],.012,.012,BKr,5);F.tube([x+.045,3.36,12.95],[x+.045,4.12,12.95],.014,.014,BKr,5)}
  F.cyl(.1,.09,.16,14,{c:0xd88a1a,e:.15,r:.2,at:[0,4.95,10.4]});F.cyl(.11,.11,.04,14,{...Dk,at:[0,4.87,10.4]});F.tube([.7,4.85,11.0],[.7,5.4,11.0],.012,.006,{c:0x111111},5);F.box(.12,.04,.12,{...Dk,at:[.7,4.86,11.0]});
  F.tube([-.35,4.86,10.9],[-.35,4.86,11.1],.02,.02,Dk,5)}
function buildDDA40X(){const len=30.0,h=len/2,v=newV(len,9.91),g=v.g,G=v.gl,D=v.dc;
  const YL=0xf6c12e,GY=0xa3a49e,RD=0xb3141c,DK=0x2f3133,BK=0x161718,FR=0x3c3e40,SV=0x9a9ea1;const Y={c:YL,r:.36,m:.12},Gy={c:GY,r:.45,m:.15},Dk={c:DK,r:.6,m:.35},Rd={c:RD,r:.4,m:.1},HR={c:0xd3d6d4,r:.3,m:.6};
  const yls='#f2b51e',rds='#b3141c';
  const A=atlas({
    hood:[1024,91,(x,w,h)=>{x.fillStyle=yls;x.fillRect(0,0,w,h);const m=w/18.05;
      x.strokeStyle='#a87a10';x.lineWidth=1.4;for(let z=.15;z<18;z+=.92){x.beginPath();x.moveTo(z*m,h*.05);x.lineTo(z*m,h*.97);x.stroke()}x.beginPath();x.moveTo(0,h*.04);x.lineTo(w,h*.04);x.stroke();
      x.fillStyle=rds;ddLetters(x,'UNION PACIFIC',8.9*m,h*.44,13.4*m,64);ddShield(x,16.95*m,h*.47,.95*m,1.2*h/1.6)}],
    num:[256,96,(x,w,h)=>{x.fillStyle=yls;x.fillRect(0,0,w,h);x.fillStyle=rds;x.font='900 74px "Arial Black", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('6936',w/2,h/2+3)}],
    model:[256,48,(x,w,h)=>{x.fillStyle=yls;x.fillRect(0,0,w,h);x.fillStyle=rds;x.font='700 26px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('DDA40X',w/2,h/2+2)}],
    cshield:[96,112,(x,w,h)=>{x.fillStyle=yls;x.fillRect(0,0,w,h);ddShield(x,w/2,h/2,w*.84,h*.86)}],
    nb:[192,64,(x,w,h)=>plateText(x,w,h,'#101112','#f4f4ee','6936',46)],
    nose:[256,110,(x,w,h)=>{x.fillStyle=yls;x.fillRect(0,0,w,h);x.strokeStyle='#a87a10';x.lineWidth=2;x.strokeRect(w*.38,h*.04,w*.24,h*1.2);x.fillStyle='#6a4c0c';x.fillRect(w*.58,h*.62,5,9);
      x.fillStyle=rds;x.font='900 25px "Arial Black", Arial, sans-serif';x.textBaseline='middle';x.textAlign='center';x.fillText('UNION',w*.2,h*.2);x.fillText('PACIFIC',w*.8,h*.2);ddWings(x,w/2,h*.7,w*.78,h*.5)}],
    grille:[256,96,(x,w,h)=>louvres(x,w,h,'#d9a218','#2a2112',10)],
    rad:[512,128,(x,w,h)=>{x.fillStyle='#55585a';x.fillRect(0,0,w,h);x.fillStyle='#1a1c1d';x.fillRect(4,6,w-8,h-12);x.strokeStyle='#3e4143';x.lineWidth=2;for(let k=8;k<w-6;k+=5){x.beginPath();x.moveTo(k,8);x.lineTo(k,h-8);x.stroke()}for(let k=10;k<h-8;k+=9){x.beginPath();x.moveTo(6,k);x.lineTo(w-6,k);x.stroke()}}],
    dbg:[512,64,(x,w,h)=>louvres(x,w,h,'#8f908b','#1f2021',14)],
    fan:[128,128,(x,w,h)=>{x.fillStyle='#2a2c2e';x.fillRect(0,0,w,h);x.strokeStyle='#7c7f80';x.lineWidth=3;for(let r=10;r<62;r+=8){x.beginPath();x.arc(64,64,r,0,6.3);x.stroke()}for(let a=0;a<6.28;a+=.52){x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}}],
    wsh:[128,112,(x,w,h)=>{const gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#2c3b44');gr.addColorStop(.5,'#121a20');gr.addColorStop(1,'#1c262c');x.fillStyle=gr;x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.14)';x.beginPath();x.moveTo(10,0);x.lineTo(34,0);x.lineTo(4,h);x.lineTo(0,h);x.lineTo(0,30);x.fill()}],
    win:[192,128,(x,w,h)=>{x.fillStyle=yls;x.fillRect(0,0,w,h);x.fillStyle='#8d8f8c';x.fillRect(6,8,w-12,h-16);x.fillStyle='#121a20';x.fillRect(12,14,w/2-16,h-28);x.fillRect(w/2+4,14,w/2-16,h-28);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(16,18,10,h-36);x.fillStyle='#6e706d';x.fillRect(w/2-4,10,8,h-20)}]});v.atlas=A.tex;
  const DY=1.66,HT=4.42,HW=2.04,yl=lin(YL),gy=lin(GY),rd=lin(RD);
  const liv=(y,top)=>y>top-.17?[gy,.45,.15,0]:Math.abs(y-(top-.2))<.03?[rd,.4,.1,0]:[yl,.36,.12,0];   // gray roof, a red line, yellow below
  /* frame: dark grey, the red line along the sill under the walkway's edge, the tread plate */
  g.box(3.06,.4,29.2,{c:FR,r:.6,m:.3,at:[0,1.36,0]});for(const sx of[-1,1])g.box(.03,.08,29.2,{...Rd,at:[sx*1.545,1.6,0]});g.box(3.1,.04,29.2,{c:0x5a5a56,r:.9,mode:3,at:[0,DY,0]});
  /* the long hood, square with small rounded corners along the roof */
  const hood=[];for(const z of[-14.35,-14.22,0,10.05])hood.push({z,w:HW,bot:DY,top:HT,shape:'hood',round:z<-14.3?.12:0,t:-1});
  g.add(profLoftP(hood,64,(q,rg)=>liv(q[1],HT),true,true));
  /* the radiators at the rear, flared out wider at the top: big grilles on the sloping sides, a gray roof, three fans */
  const RW=2.96,rz0=-14.22,rz1=-8.1,rzc=(rz0+rz1)/2,rl=rz1-rz0,ry0=3.3;g.box(RW,HT-ry0,rl,{...Y,at:[0,(HT+ry0)/2,rzc]});g.box(RW+.01,.17,rl,{...Gy,at:[0,HT-.085,rzc]});g.box(RW+.012,.05,rl,{...Rd,at:[0,HT-.2,rzc]});
  for(const sx of[-1,1]){g.box(.58,.07,rl,{...Y,rot:[0,0,sx*.5],at:[sx*1.25,ry0-.12,rzc]});decal(D,[sx*(RW/2+.006),3.78,rzc],[0,0,-sx],[0,1,0],rl-.25,.78,A.R.rad)}
  g.box(RW,.08,.06,{...Y,at:[0,ry0+.5,rz1+.03]});g.box(RW,.08,.06,{...Y,at:[0,ry0+.5,rz0-.03]});
  for(const z of[-12.95,-11.15,-9.35]){g.cyl(.66,.6,.1,28,{...Dk,at:[0,HT+.04,z]});decal(D,[0,HT+.095,z],[1,0,0],[0,0,-1],1.18,1.18,A.R.fan)}
  /* the dynamic brake blister on the roof between the engines: gray, louvred sides, two fans */
  {const bz0=-1.9,bz1=2.1,bl=bz1-bz0,bc=(bz0+bz1)/2;g.box(HW-.06,.34,bl,{...Gy,at:[0,HT+.15,bc]});for(const sx of[-1,1])decal(D,[sx*((HW-.06)/2+.006),HT+.15,bc],[0,0,-sx],[0,1,0],bl-.2,.28,A.R.dbg);
    for(const dz of[-1,1]){g.cyl(.6,.55,.08,24,{...Dk,at:[0,HT+.34,bc+dz]});decal(D,[0,HT+.385,bc+dz],[1,0,0],[0,0,-1],1.06,1.06,A.R.fan)}}
  /* the hood sides: doors, the big lettering and the shield; engine-room air intakes up high; exhaust stacks and the
     engines' roof hatches; a smaller grille over the electrical cabinet behind the cab */
  sideDecals(D,HW/2+.004,2.52,.975,18.05,1.6,A.R.hood);
  for(const sx of[-1,1])for(const[z0,z1]of[[2.4,8.1],[-7.9,-2.1],[8.5,9.8]])decal(D,[sx*(HW/2+.008),3.74,(z0+z1)/2],[0,0,-sx],[0,1,0],z1-z0,.48,A.R.grille);
  for(const z of[5.2,-5.0]){g.box(1.5,.1,2.6,{...Gy,at:[0,HT+.03,z]});g.cyl(.22,.19,.34,16,{c:BK,r:.6,s:[2.2,1,1],at:[0,HT+.2,z]});g.cyl(.24,.24,.04,16,{c:0x26282a,r:.6,s:[2.2,1,1],at:[0,HT+.37,z]})}
  for(const z of[8.4,-7.3])g.box(1.3,.07,1.0,{...Gy,at:[0,HT+.02,z]});
  /* sandboxes at both ends of the deck; the fuel tank between the trucks with the air reservoirs along it */
  for(const sx of[-1,1]){g.box(.5,.85,1.5,{...Y,at:[sx*1.3,DY+.43,-12.9]});g.box(.4,.55,.9,{...Y,at:[sx*1.32,DY+.28,9.3]})}
  g.add(loftP([{z:-6.6,w:2.6,h:.8,yc:.9,e:3},{z:6.6,w:2.6,h:.8,yc:.9,e:3}],32,()=>[lin(0x75797c),.55,.35,0],true,true));
  for(const sx of[-1,1]){g.cz(.2,7.2,{c:SV,r:.35,m:.6,at:[sx*1.36,1.05,-1.6]},14);for(const z of[-5.2,2.0])g.cyl(.21,.21,.02,14,{c:0x6e7275,r:.5,m:.4,rot:[PI/2,0,0],at:[sx*1.36,1.05,z]})}
  /* walkway handrails, silver, both sides; steps at the four corners */
  for(const sx of[-1,1]){const x=sx*1.5;g.tube([x,2.62,-14.2],[x,2.62,9.95],.022,.022,HR,6);g.tube([x,2.2,-14.2],[x,2.2,9.95],.016,.016,HR,6);
    for(let z=-14.2;z<=10;z+=2.03)g.tube([x,DY,z],[x,2.64,z],.02,.02,HR,6);
    for(const z of[-h+.45,h-.65]){for(const y of[1.0,.65])g.box(.5,.05,.38,{...Dk,at:[sx*1.3,y,z]});g.box(.05,.95,.04,{...Y,at:[sx*1.55,1.12,z-.2]});g.box(.05,.95,.04,{...Y,at:[sx*1.55,1.12,z+.2]})}}
  /* the ends: the end sill with the red line carried round, a dark grey pilot, couplers, ditch lights at the front */
  for(const s of[-1,1]){g.box(3.06,.4,.14,{c:FR,r:.6,m:.3,at:[0,1.36,s*(h-.07)]});g.box(3.07,.08,.15,{...Rd,at:[0,1.6,s*(h-.07)]});g.box(3.0,.62,.14,{c:FR,r:.6,m:.3,rot:[s*.18,0,0],at:[0,.82,s*(h-.28)]});for(const x of[-.9,0,.9])g.box(.36,.12,.12,{...Dk,at:[x,1.05,s*(h-.15)]})}
  for(const sx of[-1,1]){g.box(.3,.22,.14,{...Dk,at:[sx*1.15,1.2,h+.02]});g.cz(.075,.05,{c:0xfffbe6,e:.5,r:.1,at:[sx*1.15,1.2,h+.1]},14);v.lamps.push([sx*1.15,1.2,h+.13,.07])}
  couplers(v,'none');
  /* front and rear end platforms' railings, silver: corner posts, a top rail and a mid rail each side of the nose / hood end */
  for(const s of[-1,1])for(const sx of[-1,1]){const z=s>0?14.55:-14.62,x0=sx*1.5,x1=sx*(s>0?1.0:1.1);g.tube([x0,DY,z],[x0,2.75,z],.022,.022,HR,6);g.tube([x0,2.72,z],[x1,2.72,z],.02,.02,HR,6);g.tube([x0,2.2,z],[x1,2.2,z],.016,.016,HR,6);g.tube([x1,DY,z],[x1,2.72,z],.02,.02,HR,6);
    g.tube([x0,2.72,z],[x0,2.72,s>0?12.9:-14.2],.02,.02,HR,6)}
  /* the wide cab: full width, rounded roof, a sliding side window each side */
  const cab=[{z:10.05,w:3.12,bot:DY,top:4.85,shape:'carbody',round:.28,t:-1},{z:12.85,w:3.12,bot:DY,top:4.85,shape:'carbody',round:.28,t:-1}];
  g.add(profLoftP(cab,60,(q,rg)=>liv(q[1],4.85),true,true));
  for(const sx of[-1,1]){decal(D,[sx*1.566,3.72,11.45],[0,0,-sx],[0,1,0],1.95,.86,A.R.win);decal(D,[sx*1.566,2.75,11.3],[0,0,-sx],[0,1,0],1.5,.56,A.R.num);decal(D,[sx*1.566,2.32,11.3],[0,0,-sx],[0,1,0],.7,.13,A.R.model);decal(D,[sx*1.566,2.0,12.3],[0,0,-sx],[0,1,0],.3,.35,A.R.cshield)}
  /* front windshields, a centre post; the "6936" boards angled on the cab's brow */
  for(const sx of[-1,1]){decal(D,[sx*.73,3.72,12.858],[1,0,0],[0,1,0],1.05,1.02,A.R.wsh);G.box(1.05,1.02,.02,{c:0x203038,r:.05,m:.2,at:[sx*.73,3.72,12.87]});g.box(1.15,.06,.08,{...Dk,at:[sx*.73,4.25,12.88]});g.box(1.15,.06,.08,{...Dk,at:[sx*.73,3.19,12.88]});g.box(.06,1.1,.08,{...Dk,at:[sx*1.28,3.72,12.88]})
    const ry=sx*.3;g.box(.66,.26,.1,{c:BK,rot:[0,ry,0],at:[sx*.82,4.52,12.88]});decal(D,[sx*.82+Math.sin(ry)*.055,4.52,12.88+Math.cos(ry)*.055],[Math.cos(ry),0,-Math.sin(ry)],[0,1,0],.6,.2,A.R.nb)}
  g.box(.12,1.1,.08,{...Dk,at:[0,3.72,12.88]});g.box(2.4,.1,.16,{...Gy,at:[0,4.36,12.9]});
  /* the FP45-style cowl nose: full width, top sloping and rounding down to the front; "UNION PACIFIC" and the winged
     shield on its face, the twin sealed-beam headlights one over the other */
  const nose=[];for(let k=0;k<=10;k++){const t=k/10;nose.push({z:12.85+t*1.52,w:3.12-.18*t*t,bot:DY-.02,top:3.14-.2*Math.pow(t,1.4)-.18*Math.pow(t,8),shape:'carbody',round:.12+.5*Math.pow(t,4),t:-1})}
  g.add(profLoftP(nose,60,(q,rg)=>[yl,.36,.12,0],false,true));
  decal(D,[0,2.22,14.385],[1,0,0],[0,1,0],2.1,.9,A.R.nose);
  g.box(.3,.52,.1,{...Dk,at:[0,2.42,14.38]});for(const y of[2.55,2.29]){g.cz(.1,.05,{c:0x9a9c9e,m:.8,r:.3,at:[0,y,14.43]},16);g.cz(.085,.03,{c:0xfffbe6,e:.5,r:.1,at:[0,y,14.46]},16);v.lamps.push([0,y,14.48,.09])}
  /* Leslie S3LR three-chime horn on the cab roof; the rear: twin lights and number boards on the hood end */
  g.box(.12,.12,.5,{...Dk,at:[-.35,4.92,11.3]});for(const[dz,l]of[[.18,.36],[-.12,.28],[.06,.44]]){const o={c:0x9a9c9e,m:.8,r:.3,rot:[PI/2,0,0]},x=-.35+dz*.6,z0=11.3+(dz>0?.05:-.05);g.cyl(.03,.03,l*.7,8,{...o,at:[x,5.0,z0+l*.35]});g.cyl(.04,.09,l*.3,10,{...o,at:[x,5.0,z0+l*.85]})};
  g.box(.62,.26,.12,{...Dk,at:[0,3.95,-14.36]});for(const sx of[-1,1]){g.cz(.1,.05,{c:0xfff3d0,e:.4,r:.1,rot:[0,PI,0],at:[sx*.16,3.95,-14.43]},16);g.box(.5,.2,.08,{c:BK,at:[sx*.66,4.2,-14.38]});decal(D,[sx*.66,4.2,-14.425],[-1,0,0],[0,1,0],.46,.16,A.R.nb)}
  ddTruck(v,9.91);ddTruck(v,-9.91);ddFine(v,{h,DY,HT,HW,RW,YL,HR});
  /* cab interior for the web version (the Godot cab is built in cabs.gd) */
  const it=v.it;it.box(.5,1.1,.8,{c:0x2c3440,r:.6,at:[-.35,2.4,11.9]});it.box(3.0,.06,2.6,{c:0x4a4d52,r:.8,at:[0,1.82,11.45]});
  v.cab=[-.85,3.75,11.6];v.smoke=[0,HT+.4,5.2];v.soot=[0,5.2,2.0];v.kind='dda40x';return v}

/* ---------- EMC EA/EB, Baltimore & Ohio 51 and 51X (1937): the first streamlined diesel passenger units. Each unit
   had two 900 hp Winton 201-A V12s (1,800 hp), A1A-A1A trucks with 36-inch wheels, and was 69 ft 1 in (21.06 m) long.
   The EA carried the elevated cab behind a long, rakishly sloped nose; the EB booster behind it had no cab. Royal
   blue, medium grey and pale gold, with a black band lined in gold, stainless trim round the nose, doors and windows,
   the B&O's Capitol dome herald on the nose and a cowled pilot over the coupler. ---------- */
const BO={BL:0x1b2a5e,GY:0xaab4a9,GD:0xd8b25a,BK:0x131416,SS:0xc5cbd1};
const linCss=hx=>'rgb('+lin(hx).map(v=>Math.round(v*255)).join(',')+')';
/* (the atlas is used as linear colour, so the blue fills that meet the vertex-coloured paint are written in linear) */
const BO_ATLAS=()=>atlas({
  band:[1024,64,(x,w,h)=>boBand(x,w,h,[])],
  bandA:[1024,64,(x,w,h)=>boBand(x,w,h,[.2,.46,.72])],
  bandB:[1024,64,(x,w,h)=>boBand(x,w,h,[.12,.37,.63,.88])],
  cband:[1024,64,(x,w,h)=>boBand(x,w,h,null)],
  ws:[128,96,(x,w,h)=>{const gr=x.createLinearGradient(0,0,w*.6,h);gr.addColorStop(0,'#3a4a55');gr.addColorStop(.55,'#141c22');gr.addColorStop(1,'#1e282f');x.fillStyle='#c5cbd1';x.fillRect(0,0,w,h);x.fillStyle=gr;x.fillRect(5,5,w-10,h-10);
    x.fillStyle='rgba(255,255,255,.13)';x.beginPath();x.moveTo(20,5);x.lineTo(44,5);x.lineTo(14,h-5);x.lineTo(5,h-5);x.lineTo(5,40);x.fill()}],
  cabw:[128,80,(x,w,h)=>{x.fillStyle=linCss(BO.BL);x.fillRect(0,0,w,h);x.fillStyle='#c5cbd1';rrect(x,4,4,w-8,h-8,14);x.fill();x.fillStyle='#121a20';rrect(x,10,10,w-20,h-20,10);x.fill();x.fillStyle='rgba(255,255,255,.15)';x.fillRect(18,14,8,h-28)}],
  herald:[128,128,(x,w,h)=>{x.fillStyle=linCss(BO.BL);x.fillRect(0,0,w,h);x.strokeStyle='#d8b25a';x.lineWidth=6;x.beginPath();x.arc(64,64,56,0,7);x.stroke();x.lineWidth=2;x.beginPath();x.arc(64,64,47,0,7);x.stroke();
    x.fillStyle='#d8b25a';x.beginPath();x.arc(64,66,20,Math.PI,0);x.fill();x.fillRect(40,66,48,10);x.fillRect(61,34,6,14);x.fillRect(34,76,60,4);for(let k=0;k<6;k++)x.fillRect(44+k*8,58,3,18);
    x.font='700 13px Georgia, serif';x.textAlign='center';x.fillText('B & O',64,98)}],
  name:[1024,72,(x,w,h)=>{x.fillStyle=linCss(BO.BL);x.fillRect(0,0,w,h);x.fillStyle='#d8b25a';x.font='700 50px Georgia, "Times New Roman", serif';x.textAlign='center';x.textBaseline='middle';x.fillText('B A L T I M O R E   &   O H I O',w/2,h/2+3)}],
  lb:[1024,48,(x,w,h)=>{x.fillStyle=linCss(BO.BL);x.fillRect(0,0,w,h);x.fillStyle='#d8b25a';x.font='700 32px Georgia, "Times New Roman", serif';x.textAlign='center';x.textBaseline='middle';x.fillText('B A L T I M O R E   A N D   O H I O',w/2,h/2+2)}],
  n51:[160,96,(x,w,h)=>{x.fillStyle=linCss(BO.BL);x.fillRect(0,0,w,h);x.fillStyle='#d8b25a';x.font='700 70px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('51',w/2,h/2+4)}],
  n51x:[200,96,(x,w,h)=>{x.fillStyle=linCss(BO.BL);x.fillRect(0,0,w,h);x.fillStyle='#d8b25a';x.font='700 70px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('51X',w/2,h/2+4)}],
  tri:[192,64,(x,w,h)=>{x.fillStyle=linCss(BO.GY);x.fillRect(0,0,w,h);x.fillStyle='#c5cbd1';rrect(x,4,6,w-8,h-12,22);x.fill();x.fillStyle='#141b21';for(let k=0;k<3;k++){rrect(x,12+k*(w-24)/3,12,(w-24)/3-6,h-24,k===1?3:16);x.fill()}x.fillStyle='rgba(255,255,255,.13)';x.fillRect(20,15,6,h-30)}],
  grl:[512,64,(x,w,h)=>{x.fillStyle=linCss(BO.GY);x.fillRect(0,0,w,h);x.fillStyle='#2c3034';x.fillRect(4,4,w-8,h-8);x.strokeStyle='#5a6066';x.lineWidth=2;for(let k=8;k<w-8;k+=7){x.beginPath();x.moveTo(k,6);x.lineTo(k,h-6);x.stroke()}}],
  cw:[128,80,(x,w,h)=>{x.fillStyle=linCss(BO.BL);x.fillRect(0,0,w,h);x.fillStyle='#c5cbd1';rrect(x,4,4,w-8,h-8,16);x.fill();x.fillStyle='#121a20';rrect(x,10,10,w-20,h-20,11);x.fill();x.fillStyle='rgba(255,255,255,.15)';x.fillRect(18,14,8,h-28)}],
  nb:[160,64,(x,w,h)=>plateText(x,w,h,'#111','#f4efd8','51',44)],
  grille:[256,128,(x,w,h)=>louvres(x,w,h,'#2a3a66','#0c1222',12)],
  fan:[128,128,(x,w,h)=>{x.fillStyle='#22262c';x.fillRect(0,0,w,h);x.strokeStyle='#8a9096';x.lineWidth=3;for(let r=10;r<62;r+=9){x.beginPath();x.arc(64,64,r,0,6.3);x.stroke()}for(let a=0;a<6.28;a+=.63){x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}}]});
function rrect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
/* the side band: gold line, the grey band (with portholes, or the coaches' windows), gold, the black band, gold */
function boBand(x,w,h,ports){x.fillStyle='#6c7075';x.fillRect(0,0,w,h);x.fillStyle='#131416';x.fillRect(0,h*.76,w,h*.17);x.fillStyle='#dcbc62';for(const y of[0,h*.72,h*.93])x.fillRect(0,y,w,h*.045);
  if(ports===null){const n=13;for(let k=0;k<n;k++){const cx=w*(.06+.88*k/(n-1));x.fillStyle='#c5cbd1';rrect(x,cx-25,h*.12,50,h*.5,6);x.fill();x.fillStyle='#141b21';rrect(x,cx-22,h*.15,44,h*.44,5);x.fill();x.fillStyle='rgba(255,255,255,.12)';x.fillRect(cx-18,h*.17,6,h*.4)}return}
  for(const f of ports){const cx=w*f,cy=h*.37,r=h*.27;x.fillStyle='#c5cbd1';x.beginPath();x.ellipse(cx,cy,r*1.08,r,0,0,7);x.fill();x.fillStyle='#141b21';x.beginPath();x.ellipse(cx,cy,r*.84,r*.78,0,0,7);x.fill();x.fillStyle='rgba(255,255,255,.14)';x.beginPath();x.ellipse(cx-r*.3,cy-r*.2,r*.18,r*.3,0,0,7);x.fill()}}
/* A1A truck: three axles on 14 ft 1 in, the middle one an idler, 36-inch wheels */
function a1aTruck(v,z,wb=4.29,r=.457){const g=v.g,K={c:0x232528,r:.65,m:.35},az=[-wb/2,0,wb/2];
  for(const sx of[-1,1]){g.box(.2,.48,wb+1.3,{...K,at:[sx*1.1,.82,z]});g.box(.12,.14,wb+1.0,{...K,at:[sx*1.19,1.1,z]});
    for(const dz of az)g.cx(.15,.28,{c:0x3a3d41,m:.5,r:.45,at:[sx*1.15,r,z+dz]},10);
    for(const dz of[-wb/4,wb/4])g.box(.24,.42,.3,{c:0x303336,r:.6,m:.3,at:[sx*1.02,.85,z+dz]})}
  g.box(2.3,.3,1.0,{...K,at:[0,1.12,z]});wheels(v,az.map(d=>z+d),r,0,false)}
/* the carbody shared by A and B units: a rounded roof, the sides tucked in a little under the band */
function boBody(rings,colF){return profLoftP(rings,56,colF,true,true)}
/* ---------- B&O 51 and 51X as restored (photos of 51 at the B&O Railroad Museum, and of the pair in 1937). The nose:
   the windshield's two panes on a short rake under the grey cap's visor, a long nose falling gently to a broad rounded
   front that leans back over the anti-climber; the grey cap over the nose to the headlight, a blue blade along its
   edge; the two gold lines running forward round the nose to the herald on the front, the black band between them;
   a ribbed stainless anti-climber round the front, the pale grey pilot with three blue stripes. The body: pale grey
   above 3.15 m, royal blue below with the window groups just under the grey, the black band with
   "B A L T I M O R E  &  O H I O" in gold, the stainless sill strip; two big louvred grilles high in the grey. ---------- */
const EA={len:21.06,BOT:.95,TOP:4.22,Wd:3.18,B:3.15,GT:2.68,GB:2.0,BL:0x22367e,GY:0xc4d0c2,GD:0xd6a842,BK:0x141618,SS:0xc5cbd1,zA:9.75,
  sm:t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},
  /* the roof line down the windshield and along the nose; the front leans back from the anti-climber (zA) */
  top(z){if(z<=6.0)return 4.22;if(z<=6.2){const s=(z-6)/.2;return 4.22-.1*s*s}if(z<=6.95)return 4.12-.5*(z-6.2)/.75;if(z<=8.6)return 3.62-.14*(z-6.95)/1.65;
    if(z<=9.08){const s=(z-8.6)/.48;return 3.48-.16*s*s}const d=Math.min(.67,9.75-z);let a=0,b=1;for(let k=0;k<30;k++){const m=(a+b)/2;if(.42*m+.25*m**4<d)a=m;else b=m}return 1.58+1.74*(a+b)/2},
  w:z=>z<=8.55?3.18:3.18-2*(1.2-Math.sqrt(Math.max(0,1.44-(z-8.55)**2))),
  round(z){return .35*this.sm((z-8.8)/.95)},
  capY(z){return 3.15-.15*this.sm((z-8.4)/.7)},gT(z){return 2.68-.52*this.sm((z-7.6)/2.05)},gB(z){return 2.0-.43*this.sm((z-7.9)/1.8)}};
const EA_ATLAS=(booster)=>{const k95=hx=>'rgb('+lin(hx).map(v=>Math.round(v*255*.95)).join(',')+')';const gy=k95(EA.GY),bl=k95(EA.BL),gd=linCss(EA.GD),ss='#c8ced4',gl='#121a21';
  const glass=(x,a,b,w,h,r)=>{x.fillStyle='#0c0f12';rrect(x,a,b,w,h,r);x.fill();const gr=x.createLinearGradient(a,b,a+w*.7,b+h);gr.addColorStop(0,'#3d4c58');gr.addColorStop(.5,'#141c23');gr.addColorStop(1,'#202a32');x.fillStyle=gr;rrect(x,a+3,b+3,w-6,h-6,Math.max(1,r-3));x.fill();
    x.fillStyle='rgba(255,255,255,.12)';x.fillRect(a+w*.18,b+5,w*.07,h-10)};
  const panes=(x,w,h,n,door)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);x.fillStyle=ss;rrect(x,2,3,w-4,h-6,h*.42);x.fill();const pw=(w-12)/n;for(let k=0;k<n;k++){const a=6+k*pw,r=(k===0||k===n-1)?h*.36:5;glass(x,a+2,8,pw-4,h-16,r)}
    if(door!==undefined){x.fillStyle=bl;x.fillRect(6+door*pw,0,pw,h);x.fillStyle=ss;x.fillRect(6+door*pw+2,0,3,h);x.fillRect(6+(door+1)*pw-5,0,3,h);glass(x,6+door*pw+10,8,pw-20,h-16,6)}};
  return atlas({
  ws:[160,96,(x,w,h)=>{x.fillStyle=gy;x.fillRect(0,0,w,h);x.fillStyle='#8f9692';rrect(x,3,4,w-6,h-8,18);x.fill();glass(x,9,10,w-18,h-20,14)}],
  cw:[160,112,(x,w,h)=>{x.fillStyle=gy;x.fillRect(0,0,w,h);x.fillStyle=ss;rrect(x,4,6,w-8,h-12,12);x.fill();glass(x,10,12,w-20,h-24,8)}],
  dw:[176,112,(x,w,h)=>{x.fillStyle=gy;x.fillRect(0,0,w,h);x.fillStyle=ss;x.beginPath();x.moveTo(6,8);x.lineTo(w-h/2,8);x.arc(w-h/2,h/2,h/2-8,-Math.PI/2,Math.PI/2);x.lineTo(6,h-8);x.closePath();x.fill();
    x.fillStyle='#0c0f12';x.beginPath();x.moveTo(12,14);x.lineTo(w-h/2,14);x.arc(w-h/2,h/2,h/2-14,-Math.PI/2,Math.PI/2);x.lineTo(12,h-14);x.closePath();x.fill();x.fillStyle='rgba(255,255,255,.12)';x.fillRect(30,18,12,h-36)}],
  doorw:[96,112,(x,w,h)=>{x.fillStyle=gy;x.fillRect(0,0,w,h);x.fillStyle=ss;rrect(x,6,4,w-12,h-8,20);x.fill();glass(x,12,10,w-24,h-20,15)}],
  win3:[512,96,(x,w,h)=>panes(x,w,h,3)],win2:[352,96,(x,w,h)=>panes(x,w,h,2)],win2d:[512,96,(x,w,h)=>panes(x,w,h,3,1)],
  grl:[512,128,(x,w,h)=>{x.fillStyle=gy;x.fillRect(0,0,w,h);x.fillStyle='#9fa9a0';x.fillRect(4,4,w-8,h-8);x.fillStyle='#2a302e';x.fillRect(10,10,w-20,h-20);for(let k=14;k<w-12;k+=8){x.fillStyle='#b9c3b8';x.fillRect(k,12,3,h-24);x.fillStyle='#5f6862';x.fillRect(k+3,12,1.5,h-24)}}],
  name:[1024,48,(x,w,h)=>{x.fillStyle="#141618";x.fillRect(0,0,w,h);x.fillStyle=gd;x.font=`700 ${Math.round(h*.66)}px "DejaVu Sans", "Liberation Sans", Arial, sans-serif`;x.textBaseline='middle';const L='BALTIMORE & OHIO'.split('');
    for(let k=0;k<L.length;k++){if(L[k]===' ')continue;x.textAlign='center';x.fillText(L[k],w*(.04+.92*k/(L.length-1)),h/2+2)}}],
  num:[200,96,(x,w,h)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);x.fillStyle=gd;x.font=`700 ${Math.round(h*.62)}px "DejaVu Serif", Georgia, serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(booster?'51X':'51',w/2,h*.42);x.font=`600 ${Math.round(h*.16)}px Arial, sans-serif`;x.fillText(booster?'':'1937',w/2,h*.85)}],
  nb:[160,80,(x,w,h)=>{x.fillStyle=gy;x.fillRect(0,0,w,h);x.fillStyle='#16191c';x.beginPath();x.ellipse(w/2,h/2,w*.44,h*.4,0,0,7);x.fill();x.fillStyle='#f2efe2';x.font=`700 ${Math.round(h*.5)}px "DejaVu Sans", Arial, sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('51',w/2,h/2+2)}],
  /* the herald on the black band at the front: a gold ring round the Capitol dome over "B & O" */
  herald:[192,192,(x,w,h)=>{x.fillStyle='#141618';x.fillRect(0,0,w,h);const c=w/2;x.strokeStyle=gd;x.lineWidth=9;x.beginPath();x.arc(c,c,c-8,0,7);x.stroke();x.lineWidth=2.5;x.beginPath();x.arc(c,c,c-20,0,7);x.stroke();
    x.fillStyle=gd;x.beginPath();x.arc(c,c+6,30,Math.PI,0);x.fill();x.fillRect(c-38,c+6,76,13);x.fillRect(c-4,c-44,8,20);x.beginPath();x.arc(c,c-46,5,0,7);x.fill();for(let k=0;k<7;k++)x.fillRect(c-33+k*11,c-4,4,22);x.fillRect(c-46,c+21,92,6);
    x.font='700 21px "DejaVu Serif", Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('B & O',c,c+46)}],
  fan:[128,128,(x,w,h)=>{x.fillStyle='#22262c';x.fillRect(0,0,w,h);x.strokeStyle='#8a9096';x.lineWidth=3;for(let r=10;r<62;r+=9){x.beginPath();x.arc(64,64,r,0,6.3);x.stroke()}for(let a=0;a<6.28;a+=.63){x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}}]})};
function buildEA(booster){const{len,BOT,TOP,Wd,B,zA}=EA,h=len/2,v=newV(len,6.55),g=v.g,D=v.dc,F=v.fg;const A=EA_ATLAS(booster);v.atlas=A.tex;
  const ringAt=z=>booster||z<=6.0?{z,w:Wd,bot:BOT,top:TOP,shape:'c43'}:{z,w:EA.w(z),bot:BOT,top:EA.top(z),shape:'c43',round:EA.round(z),n:1};
  const zs=[-h+.05,-h+.45];const zEnd=booster?h-.45:6.0;for(let k=0;k<=10;k++)zs.push(-h+.45+(zEnd+h-.45)*k/10);
  if(booster)zs.push(h-.05);else{for(let z=6.05;z<8.6;z+=.1)zs.push(z);for(let z=8.6;z<zA-.001;z+=.04)zs.push(z);zs.push(zA)}
  const rings=[...new Set(zs.map(z=>+z.toFixed(4)))].sort((a,b)=>a-b).map(ringAt);
  const bl=lin(EA.BL);g.add(profLoftP(rings,64,(q,rg)=>q[1]<BOT+.08?[lin(0x15171a),.6,.2,0]:[bl,.32,.12,0],true,true));
  /* pale grey over the roof and the cap; the black band and its two gold lines laid over the blue as clean-edged skins */
  const cap=rg=>booster?B:EA.capY(rg.z),gT=rg=>booster?EA.GT:EA.gT(rg.z),gB=rg=>booster?EA.GB:EA.gB(rg.z);
  g.add(topSkin(rings.filter(rg=>rg.top>cap(rg)+.03),(rg,atY)=>atY(rg,cap(rg)),EA.GY,{r:.36,m:.1,M:36}));
  g.add(lowerSkin(rings,gT,EA.BK,EA.GD,.035,{r:.3,m:.15,M:30}));
  g.add(lowerSkin(rings,gB,EA.BL,EA.GD,.035,{r:.32,m:.12,M:30,off:.018}));
  /* the stainless sill strip, the window groups, the grilles, the lettering and the number */
  const RG={w:Wd,bot:BOT,top:TOP,shape:'c43'},SS={c:EA.SS,r:.2,m:.9},zSill0=-h+.25,zSill1=booster?h-.25:7.45;
  for(const sx of[-1,1]){g.box(.025,.08,zSill1-zSill0,{...SS,at:[sx*(Wd/2+.022),1.34,(zSill0+zSill1)/2]});
    const W=booster?[[A.R.win2,-9.1,1.05],[A.R.win2d,-3.6,2.1],[A.R.win3,2.3,1.9],[A.R.win2,7.4,1.05]]:[[A.R.win2,-9.1,1.05],[A.R.win2d,-5.0,2.1],[A.R.win3,-.1,1.9]];
    for(const[R,z,l]of W)decal(D,[sx*(Wd/2+.022),2.94,z],[0,0,-sx],[0,1,0],l,.38,R,{r:.3,m:.12});
    for(const[z,l]of booster?[[-9.1,1.9],[-2.8,2.6],[7.4,1.9]]:[[-9.1,1.9],[-3.9,2.6]])curvedDecal(D,RG,sx,3.24,4.0,z,l,A.R.grl,4,{r:.36,m:.1},.016);
    decal(D,[sx*(Wd/2+.022),2.33,booster?0:-3.4],[0,0,-sx],[0,1,0],booster?16.0:12.4,.5,A.R.name,{r:.3,m:.15});
    decal(D,[sx*(Wd/2+.022),1.68,booster?-4.2:-4.4],[0,0,-sx],[0,1,0],booster?.6:.5,.3,A.R.num,{r:.32,m:.12});
    /* the engine-room door: a stainless outline down through the bands */
    const zd=booster?-3.6:-5.0;for(const dz of[-.33,.33])g.box(.02,1.7,.03,{...SS,at:[sx*(Wd/2+.03),2.27,zd+dz]});g.box(.02,.03,.69,{...SS,at:[sx*(Wd/2+.03),3.12,zd]});F.box(.03,.04,.1,{...SS,at:[sx*(Wd/2+.04),2.1,zd-.25]});
    for(let k=0;k<3;k++)g.box(.06,.04,.5,{...SS,at:[sx*(Wd/2-.02),.62+k*.26,zd]});F.box(.03,.8,.03,{...SS,at:[sx*(Wd/2-.02),.9,zd-.27]});F.box(.03,.8,.03,{...SS,at:[sx*(Wd/2-.02),.9,zd+.27]});
    g.add(sphP(.045,8,6),{c:0xd8201a,e:.3,r:.3,at:[sx*(Wd/2+.03),1.52,booster?-h+.6:-h+.6]})}
  /* roof: the radiator fans, the exhaust stacks, hatch seams */
  for(const z of(booster?[-9.0,-7.4,7.4]:[-9.0,-7.4])){g.cyl(.62,.62,.1,24,{c:0x2c2f33,r:.5,m:.4,at:[0,TOP+.04,z]});decal(D,[0,TOP+.1,z],[1,0,0],[0,0,-1],1.18,1.18,A.R.fan)}
  for(const z of(booster?[-4.6,-1.0,2.6]:[-4.6,-1.0])){g.cyl(.17,.15,.2,12,{c:0x141414,r:.7,at:[0,TOP+.05,z]});F.cyl(.2,.2,.03,12,{c:0x2a2c2e,r:.6,at:[0,TOP+.0,z]})}
  for(let z=-h+1.6;z<(booster?h-1:5.6);z+=2.2)F.box(2.0,.015,.03,{c:0x9aa49a,r:.5,at:[0,TOP+.003,z]});
  if(!booster){
    /* the cab: the windshield panes in the grey visor, the side window, the door and the D-shaped window behind it */
    surfDecal(D,ringAt,6.24,6.92,.06,1.2,A.R.ws,.012,8,8,{r:.08,m:.25});surfDecal(D,ringAt,6.24,6.92,-1.2,-.06,A.R.ws,.012,8,8,{r:.08,m:.25});
    g.box(.1,.08,.78,{c:EA.GY,r:.36,m:.1,rot:[-.59,0,0],at:[0,EA.top(6.58)+.03,6.58]});   // the centre post
    for(const sx of[-1,1]){
      curvedDecal(D,RG,sx,3.22,3.76,5.65,.72,A.R.cw,4,{r:.3,m:.12},.016);curvedDecal(D,RG,sx,3.22,3.76,3.72,.78,A.R.dw,4,{r:.3,m:.12},.016);curvedDecal(D,RG,sx,3.24,3.74,4.62,.5,A.R.doorw,4,{r:.3,m:.12},.016);
      for(const z of[4.28,4.96])g.box(.02,2.42,.03,{...SS,at:[sx*(Wd/2+.03),2.57,z]});g.box(.02,.03,.71,{...SS,at:[sx*(Wd/2+.03),3.78,4.62]});
      for(const z of[4.15,5.09])g.box(.03,1.5,.03,{...SS,at:[sx*(Wd/2+.07),2.6,z]});   // grab irons beside the door
      for(const z of[4.32,4.92])g.box(.03,1.0,.035,{...SS,at:[sx*(Wd/2-.01),.92,z]});for(let k=0;k<4;k++)g.box(.04,.035,.6,{...SS,at:[sx*(Wd/2-.01),.5+k*.27,4.62]});   // the ladder under it
      F.add(sphP(.05,10,6),{c:0xf2f0e0,e:.15,r:.2,at:[sx*(Wd/2-.05),3.55,6.12]});F.cz(.06,.03,{...SS,at:[sx*(Wd/2-.05),3.55,6.08]},12);
      /* the blue blade along the cap's edge on the nose */
      g.add(loftP([{z:7.35,w:.001,h:.001,yc:EA.capY(7.35)-.02,e:2},{z:7.9,w:.05,h:.06,yc:EA.capY(7.9)-.02,e:2},{z:8.7,w:.03,h:.04,yc:EA.capY(8.7)-.02,e:2}].map(r=>({...r,x:sx*(EA.w(r.z)/2+.0)})),8,()=>[bl,.25,.2,0],true,true))}
    /* the headlight in the cap at the top of the front, the "51" board on the nose behind it */
    const yL=3.2,zL=EA.zA-.62;g.cz(.2,.32,{c:EA.GY,r:.36,m:.1,at:[0,yL,zL]},24);g.cz(.23,.04,{...SS,at:[0,yL,zL+.17]},24);g.cz(.17,.03,{c:0xfffbe6,e:.5,r:.1,at:[0,yL,zL+.19]},24);v.lamps.push([0,yL,zL+.22,.17]);
    surfDecal(D,ringAt,8.3,8.62,-.25,.25,A.R.nb,.013,6,4,{r:.32,m:.1});
    /* the herald on the front, where the gold lines meet */
    surfDecal(D,ringAt,9.585,9.73,-.29,.29,A.R.herald,.014,10,10,{r:.3,m:.15});
    /* the ribbed stainless anti-climber round the front, carrying the sill strip forward */
    for(let r=0;r<5;r++){const y=1.33+r*.06;let pv=null;for(let z=7.45;z<=zA+1e-6;z+=.08){const p=[EA.w(z)/2+.045+.012*Math.sin(r*1.4),y,z];if(pv)for(const sx of[-1,1])g.tube([sx*pv[0],pv[1],pv[2]],[sx*p[0],p[1],p[2]],.022,.022,SS,6);pv=p}
      g.tube([-pv[0],y,zA+.045],[pv[0],y,zA+.045],.022,.022,SS,6);for(const sx of[-1,1])g.tube([sx*pv[0],y,zA],[sx*pv[0]*.95,y,zA+.045],.022,.022,SS,6)}
    g.add(loftP([{z:7.4,w:Wd+.04,h:.3,yc:1.45,e:6},{z:8.55,w:Wd+.04,h:.3,yc:1.45,e:6},{z:9.2,w:EA.w(9.2)+.06,h:.3,yc:1.45,e:4},{z:9.55,w:EA.w(9.55)+.06,h:.3,yc:1.45,e:3},{z:zA+.03,w:EA.w(zA)+.06,h:.3,yc:1.45,e:2.4}],32,()=>[lin(0x8e959b),.4,.6,0],true,true));
    /* the pilot: a pale grey scoop following the nose round in plan, raking forward to just above the rails; three
       blue stripes across it */
    eaPilot(g,h);
    for(const sx of[-1,1])g.add(sphP(.05,8,5),{c:0xff2a1a,e:.4,at:[sx*.55,1.66,9.62]});
    g.box(.3,.2,.4,{c:0x1a1a1a,r:.6,at:[0,.85,zA+.1]});
    /* roof over the cab: the air horn, the bell hatch */
    g.cyl(.08,.08,.2,10,{c:0x2a2c2f,r:.5,m:.4,at:[0,TOP+.08,5.0]});for(const dz of[-.18,.18])g.cyl(.05,.14,.5,12,{c:0x9aa0a6,m:.85,r:.3,rot:[PI/2,0,0],at:[0,TOP+.2,5.0+dz+(dz>0?.2:-.2)]});
    F.box(.8,.02,.6,{c:0x9aa49a,r:.5,at:[0,TOP+.01,4.0]})}
  else g.box(1.3,2.3,.25,{c:0x1b1b1b,r:.9,at:[0,2.35,h+.05]});
  g.box(1.3,2.3,.25,{c:0x1b1b1b,r:.9,at:[0,2.35,-h-.05]});
  /* underneath: the frame, the fuel and water tanks, battery boxes and air reservoirs between the trucks */
  g.box(Wd-.3,.18,len-1.2,{c:0x141516,r:.6,m:.3,at:[0,.86,booster?0:-.3]});
  g.add(loftP([{z:-3.6,w:2.5,h:.66,yc:.82,e:3},{z:3.0,w:2.5,h:.66,yc:.82,e:3}],32,()=>[lin(0x1c1e21),.6,.3,0],true,true));
  for(const sx of[-1,1]){g.box(.36,.4,1.6,{c:0x26282b,r:.6,at:[sx*1.2,.92,-.3]});F.cz(.16,2.2,{c:0x2e3135,r:.5,m:.4,at:[sx*.95,.62,-1.8]},12);
    for(const z of[-3.2,-1.2,.8,2.6])F.box(.03,.7,.05,{c:0x2c2f33,r:.5,m:.4,at:[sx*1.26,.82,z]});F.tube([sx*1.3,.98,-8.2],[sx*1.3,.98,8.2],.02,.02,{c:0x4a4e52,r:.5,m:.5},6)}
  a1aTruck(v,6.55);a1aTruck(v,-6.55);eaTruckFine(v,6.55);eaTruckFine(v,-6.55);if(booster)couplers(v,'none');else g.box(.32,.26,.55,{c:0x2b2b2b,m:.5,r:.5,at:[0,.95,-h-.2]});
  if(!booster){const it=v.it;it.box(2.8,.06,2.2,{c:0x6a6e6a,r:.8,at:[0,2.65,5.2]});it.box(.5,.9,.6,{c:0x8a8e8a,r:.6,at:[-.2,3.1,6.0]});v.cab=[-.62,3.8,5.95];v.kind='ea'}else v.kind='eb';
  v.smoke=[0,TOP+.2,-4.6];return v}
/* the pilot: rows round the nose's plan outline at the anti-climber, each lower row pushed out ahead of it (most at
   the front, less at the sides, flaring a little wider), so it juts well forward to just over the rails; its stripes are rows coloured blue */
function eaPilot(g,h){const{zA,Wd}=EA,yT=1.27,yB=.14,ext=h+.27-zA;   // the bottom edge juts about 1 m ahead of the anti-climber
  const out=[];for(let z=7.6;z<zA;z+=.12)out.push([EA.w(z)/2+.05,z]);out.push([EA.w(zA)/2+.05,zA]);
  const pl=[];for(const q of out)pl.push([-q[0],q[1]]);pl.push([0,zA+.05]);for(let k=out.length-1;k>=0;k--)pl.push(out[k]);
  const nrm=pl.map((q,k)=>{const a=pl[Math.max(0,k-1)],b=pl[Math.min(pl.length-1,k+1)];const tx=b[0]-a[0],tz=b[1]-a[1],l=Math.hypot(tx,tz)||1;return[-tz/l,tx/l]});   // outward
  const vs=[0,.2,.27,.36,.43,.52,.59,.68,.75,1],blue=[2,4,6],p=[],G=lin(EA.GY),B=lin(EA.BL);
  for(let a=0;a<vs.length;a++){const v=vs[a],y=yT+(yB-yT)*v;for(let k=0;k<pl.length;k++){const n=nrm[k],fwd=Math.max(0,n[1]);const d=v*.2,dz=v*ext*(.2+.8*Math.pow(fwd,.8));
      p.push(pl[k][0]+n[0]*d,y,pl[k][1]+n[1]*d+dz)}}
  /* blue stripes: the bands between rows 2-3, 4-5, 6-7 */
  const N=pl.length;
  const P=[],C=[],M=[],I=[];for(let a=0;a<vs.length-1;a++){const isB=blue.includes(a);for(let k=0;k<N-1;k++){const q=a*N+k,base=P.length/3;for(const j of[q,q+1,q+N+1,q+N]){P.push(p[j*3],p[j*3+1],p[j*3+2]);C.push(...(isB?B:G));M.push(isB?.32:.36,.1,0)}I.push(base,base+3,base+1,base+1,base+3,base+2)}}
  g.add({p:P,c:C,m:M,n:computeNormals(P,I),i:I},{});
  g.box(.3,.2,.4,{c:0x1a1a1a,r:.6,at:[0,.85,zA+.05]})}
/* the A1A trucks' small parts on Medium and High: equalizers, coil and leaf springs, brake cylinders and rigging,
   journal box lids, sand pipes */
function eaTruckFine(v,z){const F=v.fg,K={c:0x2a2d30,r:.6,m:.35},S={c:0x6a6f74,r:.4,m:.6},wb=4.29,r=.457;
  for(const sx of[-1,1]){F.box(.08,.1,wb+.4,{...K,at:[sx*1.24,.98,z]});for(const dz of[-wb/2,0,wb/2]){F.box(.06,.2,.26,{c:0x34373a,r:.5,m:.4,at:[sx*1.25,r+.02,z+dz]});F.box(.02,.12,.14,{...S,at:[sx*1.29,r+.03,z+dz]})}
    for(const dz of[-wb/4,wb/4]){for(let k=0;k<4;k++)F.cyl(.09,.09,.03,10,{...S,at:[sx*1.22,.66+k*.07,z+dz]});F.box(.1,.05,.6,{...K,at:[sx*1.22,1.0,z+dz]})}
    for(const dz of[-wb/2-.3,wb/2+.3])F.tube([sx*1.0,.7,z+dz*.9],[sx*1.0,.12,z+dz],.016,.016,{c:0x1a1a1a,r:.8},5);
    F.cz(.09,.3,{...K,at:[sx*.9,.95,z-.9]},10);F.cz(.09,.3,{...K,at:[sx*.9,.95,z+.9]},10);F.tube([sx*.9,.95,z-.75],[sx*.9,.75,z-wb/2+.25],.018,.018,S,5)}}
/* the Royal Blue's cars: streamlined heavyweights, royal blue with the grey window band lined in gold, skirts,
   rounded roofs and six-wheel trucks */
function boCoach(idx){const len=21.5,h=len/2,v=newV(len,7.6),g=v.g,D=v.dc;const A=BO_ATLAS();v.atlas=A.tex;
  const BOT=1.0,TOP=4.08,Wd=3.06,bl=lin(BO.BL),dk=lin(0x232528);
  const rings=[];for(const z of[-h+.05,-h+.5,0,h-.5,h-.05])rings.push({z,w:Wd,bot:BOT,top:TOP,shape:'coach'});
  g.add(profLoftP(rings,56,q=>q[1]<BOT+.1?[dk,.6,.2,0]:[bl,.34,.14,0],true,true));
  const b0=-h+1.5,b1=h-1.5;
  for(const sx of[-1,1]){curvedDecal(D,rings[2],sx,2.2,3.2,0,b1-b0,A.R.cband,3);curvedDecal(D,rings[2],sx,3.34,3.56,0,9.5,A.R.lb,1);
    for(const zc of[-h+.85,h-.85]){const S={c:BO.SS,r:.22,m:.9};for(const dz of[-.38,.38])g.box(.03,2.0,.04,{...S,at:[sx*(Wd/2+.01),2.1,zc+dz]});g.box(.03,.04,.76,{...S,at:[sx*(Wd/2+.01),3.1,zc]});
      g.box(.02,.38,.32,{c:0x141b21,r:.05,m:.3,at:[sx*(Wd/2+.012),2.65,zc]});for(let k=0;k<3;k++)g.box(.5,.05,.4,{c:0x2a2c2f,r:.6,at:[sx*1.35,.45+k*.25,zc]})}}
  for(const s of[1,-1])g.box(1.3,2.3,.25,{c:0x1b1b1b,r:.9,at:[0,2.35,s*(h+.05)]});
  g.box(2.4,.4,len-7,{c:0x26282b,r:.7,at:[0,.85,0]});for(const sx of[-1,1])g.cz(.2,3.0,{c:0x2a2c2f,r:.6,at:[sx*.7,.75,-1.5]},12);
  a1aTruck(v,7.6,3.35,.46);a1aTruck(v,-7.6,3.35,.46);couplers(v,'none');v.kind='coach';return v}

/* ---------- Shinkansen 0 series (1964): the first bullet train, the "dango-bana" (dumpling nose). Ivory with a blue
   band through the windows and a blue skirt below; the round nose has a translucent cap at the tip (lit from inside),
   two round headlights low on either side of it, and a raked two-pane windscreen in a blue surround. 25.15 m end
   cars, 25 m intermediate cars, 3.38 m wide; diamond PS200 pantographs; small square windows. ---------- */
const ZR={IV:0xf0ead6,BL:0x1f3f8f,TOP:4.0,Wd:3.38,BOT:1.0,SPLIT:1.62,NOSE:6.2,
  /* the dango: the nose stays high and full-width almost to the end, then curves over into a broad round dome */
  top:t=>t<.3?ZR.TOP-.85*Math.pow(t/.3,1.25):3.15-1.2*Math.pow((t-.3)/.7,2.6),
  w:t=>{const u=Math.max(0,(t-.3)/.7);return ZR.Wd*Math.max(.3,Math.sqrt(Math.max(0,1-Math.pow(u,3.5))))},
  bot:t=>ZR.BOT+.3*Math.pow(Math.max(0,(t-.75)/.25),2),round:t=>.35+.65*Math.pow(t,.8),
  split:t=>ZR.SPLIT-.12*Math.pow(Math.max(0,(t-.3)/.7),2)};
const ZR_ATLAS=()=>atlas({
  win:[1024,64,(x,w,h)=>{x.fillStyle=linCssZ(ZR.BL);x.fillRect(0,0,w,h);const n=16;for(let k=0;k<n;k++){const cx=w*(k+.5)/n;x.fillStyle='#c7ccd2';x.fillRect(cx-19,8,38,h-16);x.fillStyle='#141b21';x.fillRect(cx-16,11,32,h-22);x.fillStyle='rgba(255,255,255,.14)';x.fillRect(cx-13,13,6,h-26)}}],
  door:[64,256,(x,w,h)=>{x.fillStyle=linCssZ(ZR.IV);x.fillRect(0,0,w,h);x.strokeStyle='#8f8a7c';x.lineWidth=3;x.strokeRect(4,4,w-8,h-8);x.fillStyle='#141b21';x.fillRect(14,24,w-28,56);x.fillStyle='#6a6a66';x.fillRect(w-16,h/2,6,22)}],
  ws:[256,128,(x,w,h)=>{x.fillStyle=linCssZ(ZR.BL);x.fillRect(0,0,w,h);for(const x0 of[10,w/2+6]){const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#3d4c58');gr.addColorStop(1,'#10171d');x.fillStyle='#b8bec4';x.fillRect(x0-3,9,w/2-10,h-18);x.fillStyle=gr;x.fillRect(x0,12,w/2-16,h-24);x.fillStyle='rgba(255,255,255,.14)';x.beginPath();x.moveTo(x0+18,12);x.lineTo(x0+36,12);x.lineTo(x0+10,h-12);x.lineTo(x0,h-12);x.fill()}}],
  jnr:[256,64,(x,w,h)=>{x.fillStyle=linCssZ(ZR.IV);x.fillRect(0,0,w,h);x.fillStyle='#1f3f8f';x.font='700 40px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('JNR',w/2,h/2+2)}],
  num:[192,48,(x,w,h)=>plateText(x,w,h,linCssZ(ZR.IV),'#2a3440','21-1',28)],
  fan:[64,64,(x,w,h)=>{x.fillStyle='#4a4f55';x.fillRect(0,0,w,h);x.strokeStyle='#22262a';x.lineWidth=3;for(let k=6;k<w;k+=8){x.beginPath();x.moveTo(k,4);x.lineTo(k,h-4);x.stroke()}}]});
const linCssZ=hx=>'rgb('+lin(hx).map(v=>Math.round(v*255)).join(',')+')';
/* the height of a lofted ring's surface above x (the top half), so decals can lie on a curved roof */
function ringTopY(rg,x){let pa=null;for(let k=0;k<=120;k++){const th=1.5708-k/120*1.5708;let r=rayR(SHAPES[rg.shape],th);if(rg.round)r=lerp(r,rayR(SHAPES.round,th),rg.round);
  const q=[Math.cos(th)*r*rg.w/2,rg.bot+(.45+Math.sin(th)*r)*(rg.top-rg.bot)];if(pa&&(pa[0]-x)*(q[0]-x)<=0)return pa[1]+(q[1]-pa[1])*(x-pa[0])/((q[0]-pa[0])||1e-6);pa=q}return null}
/* a decal laid on the surface as a fine grid between two along-track positions, x from xa to xb */
function surfDecal(D,ringAt,za,zb,xa,xb,R,lift=.012,NU=8,NV=8,o={r:.06,m:.25}){const p=[],u=[],i=[];
  for(let a=0;a<=NV;a++){const z=za+(zb-za)*a/NV,rg=ringAt(z);for(let b=0;b<=NU;b++){const x=xa+(xb-xa)*b/NU;const y=ringTopY(rg,Math.abs(x));p.push(x,(y===null?rg.top:y)+lift,z);u.push(R[0]+(R[2]-R[0])*b/NU,R[3]-(R[3]-R[1])*a/NV)}}
  for(let a=0;a<NV;a++)for(let b=0;b<NU;b++){const k=a*(NU+1)+b;i.push(k,k+NU+2,k+1,k,k+NU+1,k+NU+2)}
  D.add({p,n:computeNormals(p,i),u,i},Object.assign({c:[1,1,1]},o))}
function zeroCar(cab,panto,idx=0){const len=cab?25.15:25,h=len/2,v=newV(len,8.75),g=v.g,D=v.dc;const A=ZR_ATLAS();v.atlas=A.tex;
  const{TOP,Wd,BOT,SPLIT,NOSE}=ZR,IV=lin(ZR.IV),BL=lin(ZR.BL);const zN=cab?h-NOSE:h-.05;
  const ringAt=z=>{if(!cab||z<=zN)return{z,w:Wd,bot:BOT,top:TOP,shape:'coach',round:.35,t:-1};const t=Math.min(1,(z-zN)/(NOSE-.02));return{z,w:ZR.w(t),bot:ZR.bot(t),top:ZR.top(t),shape:'coach',round:ZR.round(t),t}};
  const zs=[-h+.05];const nb=Math.ceil((zN+h-1.2)/1.2);for(let k=0;k<=nb;k++)zs.push(-h+1.2+(zN+h-1.2)*k/nb);
  if(cab)for(let k=1;k<=40;k++)zs.push(zN+(NOSE-.02)*Math.pow(k/40,.9));
  const rings=zs.map(ringAt);
  g.add(profLoftP(rings,cab?84:56,()=>[IV,.36,.08,0],true,true));
  // the blue skirt below a clean line, rising a little round the nose (no zig-zag: a separate skin)
  g.add(lowerSkin(rings.filter(rg=>!(rg.t>.995)),rg=>rg.t>0?ZR.split(rg.t):SPLIT,ZR.BL,ZR.BL,0,{r:.34,m:.1,M:24}));
  // the blue window band along the sides, square windows in it; doors at each end (one at the cab car's rear)
  const RG={w:Wd,bot:BOT,top:TOP,shape:'coach',round:.35};const wz0=-h+2.2,wz1=cab?zN-.9:h-2.2;
  for(const sx of[1,-1]){curvedDecal(D,RG,sx,2.32,2.98,(wz0+wz1)/2,wz1-wz0,A.R.win,3);
    for(const z of cab?[-h+1.25]:[-h+1.25,h-1.25])curvedDecal(D,RG,sx,1.3,3.25,z,.95,A.R.door,8,{r:.3,m:.1},.016);
    curvedDecal(D,RG,sx,3.2,3.42,-h+3.4,.75,A.R.num,2);if(cab)curvedDecal(D,RG,sx,3.25,3.55,zN-2.4,1.1,A.R.jnr,2)}
  for(const s of cab?[-1]:[1,-1])g.box(2.2,2.6,.3,{c:0x2a2d31,r:.9,at:[0,2.4,s*(h+.08)]});
  // underfloor equipment, skirts in blue, roof vents
  g.box(Wd-.6,.5,len-7,{c:0x2a2e34,r:.7,at:[0,.75,0]});for(const sx of[-1,1])g.box(.05,.4,cab?zN+h+2.5:len-1,{c:ZR.BL,r:.35,at:[sx*(Wd/2-.1),.88,cab?(zN+2.5-h)/2:0]});
  for(let z=-h+3;z<(cab?zN-1:h-3);z+=4.2)decal(D,[0,TOP+.012,z],[1,0,0],[0,0,-1],.7,1.1,A.R.fan);
  // the diamond PS200 pantograph: base frame, lower and upper arms, the pan head
  if(panto){const pz=-5,S={c:0x8a9098,r:.3,m:.8},Y=TOP+.05;g.box(1.6,.12,1.4,{c:0x5a5f66,r:.5,m:.4,at:[0,Y+.04,pz]});
    for(const sx of[-1,1])for(const sz of[-1,1]){g.seg([sx*.55,Y+.12,pz+sz*.5],[sx*.25,Y+.75,pz],.05,S);g.seg([sx*.25,Y+.75,pz],[sx*.5,Y+1.35,pz+sz*.3],.04,S)}
    g.box(1.7,.05,.12,{...S,at:[0,Y+1.4,pz]});g.box(1.1,.05,.1,{c:0x2a2a2a,r:.7,at:[0,Y+1.44,pz]});for(const sx of[-1,1])g.seg([sx*.85,Y+1.4,pz],[sx*1.05,Y+1.3,pz],.04,S);
    for(const sx of[-1,1])g.cyl(.08,.08,.25,8,{c:0xc8b8a0,r:.4,at:[sx*.6,Y,pz-.6]})}
  if(cab){
    // the windscreen: two panes in a blue surround, laid on the raked front of the roof
    const zA=zN+.04*NOSE,zB=zN+.28*NOSE;surfDecal(D,ringAt,zA,zB,-1.2,1.2,A.R.ws,.012,12,8);
    // the nose cap: a translucent ivory dome at the tip, glowing faintly; the two round headlights below it either side
    const tip=ringAt(zN+NOSE-.02),ty=(tip.top+tip.bot)/2+.04;   // the cap: a big flush dome, about a metre across, closing the nose
    g.add(sphP(.55,20,12),{c:0xfbf6e6,e:.3,r:.12,s:[1,.62,.5],at:[0,ty,zN+NOSE-.2]});g.add(torP(.55,.035,28,6),{c:0xb9bec4,m:.8,r:.25,s:[1,1,.62],rot:[PI/2,0,0],at:[0,ty,zN+NOSE-.2]});
    for(const sx of[-1,1]){const t=.9,rg=ringAt(zN+t*NOSE),yl=1.5,x=ringSideX(rg,yl)-.06,a=sx*.75;   // the round headlights, low either side of the cap
      g.cz(.24,.2,{c:0x1a1c1f,r:.3,m:.4,rot:[0,a,0],at:[sx*x,yl,zN+t*NOSE]},18);g.add(torP(.24,.025,20,5),{c:0xb9bec4,m:.8,r:.25,rot:[PI/2,a,0],at:[sx*(x+.07),yl,zN+t*NOSE+.06]});
      g.cz(.19,.03,{c:0xfff8e0,e:.6,r:.1,rot:[0,a,0],at:[sx*(x+.08),yl,zN+t*NOSE+.07]},18);v.lamps.push([sx*(x+.1),yl,zN+t*NOSE+.1,.18])}
    // the skirt/snowplough under the nose
    {const sk=[];for(let k=0;k<=24;k++){const t=-.4+1.38*k/24,tt=Math.max(0,t);sk.push({z:zN+t*NOSE,w:(t<0?Wd:ZR.w(Math.min(1,tt)))*.97,h:.46+.1*Math.pow(Math.max(0,(tt-.75)/.25),2),yc:.92+.16*Math.pow(Math.max(0,(tt-.75)/.25),2),e:3.2})}
      g.add(loftP(sk,36,()=>[BL,.34,.1,0],false,true))}   // the blue skirt, one smooth piece following the nose round
    const it=v.it;it.box(2.0,.3,1.0,{c:0x5e6b66,r:.6,at:[0,2.45,zN+.6]});v.cab=[.55,3.42,zN+.1]}
  for(const z of[8.75,-8.75])bogie(v,z,2.5,.455);if(cab)g.box(.32,.26,.55,{c:0x2b2b2b,m:.5,r:.5,at:[0,.95,-h-.2]});else couplers(v,'none');   // the nose hides its coupler
  v.kind=cab?'zero':'coach';return v}

/* how far out the side of a profile ring is at height y (right-hand side), so decals can follow a curved body */
function ringSideX(rg,y){const pts=[];for(let k=0;k<180;k++){const th=-1.5708+k/179*3.14159;let r=rayR(SHAPES[rg.shape],th);if(rg.round)r=lerp(r,rayR(SHAPES.round,th),rg.round);
    pts.push([Math.cos(th)*r*rg.w/2,rg.bot+(.45+Math.sin(th)*r)*(rg.top-rg.bot)])}
  for(let k=0;k<pts.length-1;k++){const[a,b]=[pts[k],pts[k+1]];if((a[1]-y)*(b[1]-y)<=0&&a[1]!==b[1])return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])}return rg.w/2}
/* a second skin over the lower part of a lofted body, cut exactly at a height: a two-tone livery with a clean edge
   (vertex colours alone would blur the edge into a saw-tooth across each ring). splitF(ring)->height; the top
   `band` metres are drawn in bandCol (a thin lining). */
function lowerSkin(rings,splitF,col,bandCol,band,o={}){const p=[],c=[],m=[],i=[];const M=o.M||18;
  const pt=(rg,th)=>{let r=rayR(SHAPES[rg.shape||'carbody'],th);if(rg.round)r=lerp(r,rayR(SHAPES.round,th),rg.round);const cy=rg.bot+.45*(rg.top-rg.bot),x=Math.cos(th)*r*rg.w/2,y=Math.sin(th)*r*(rg.top-rg.bot),f=1+(o.off||.012)/Math.max(Math.hypot(x,y),.05);   // 12 mm proud of the body
    return[x*f,cy+y*f,rg.z]};
  const cross=(rg,y)=>{let a=-1.5708,b=1.5708;for(let k=0;k<22;k++){const mm=(a+b)/2;if(pt(rg,mm)[1]<y)a=mm;else b=mm}return a};   // right-hand side, y rises with the angle
  const lc=lin(col),lb=lin(bandCol);
  rings.forEach(rg=>{const y=splitF(rg),t0=cross(rg,y),t1=cross(rg,y-band);const ths=[t0,t1,t1-.002];for(let k=1;k<=M;k++)ths.push(t1-.002+(-1.5708-(t1-.002))*k/M);
    const right=ths.map((th,k)=>[pt(rg,th),k<2]);const left=right.slice(0,-1).reverse().map(([q,b])=>[[-q[0],q[1],q[2]],b]);
    for(const[q,b]of[...right,...left]){p.push(...q);c.push(...(b?lb:lc));m.push(o.r||.45,o.m||.05,0)}});
  const R=(ths=>ths)(2*(M+3)-1);
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<R-1;j++){const a=k*R+j,b=a+1,cc=a+R,d=cc+1;i.push(a,cc,b,b,cc,d)}
  return{p,n:computeNormals(p,i),c,m,i}}
/* the upper counterpart of lowerSkin: a skin over the top of the rings from startF(rg, x->angle) on the right, over the
   roof, down to the same height on the left (used for black roofs and windscreen frames that must have a clean edge) */
function topSkin(rings,startF,col,o={}){const p=[],c=[],m=[],i=[];const M=o.M||24;
  const pt=(rg,th)=>{let r=rayR(SHAPES[rg.shape||'carbody'],th);if(rg.round)r=lerp(r,rayR(SHAPES.round,th),rg.round);const cy=rg.bot+.45*(rg.top-rg.bot),x=Math.cos(th)*r*rg.w/2,y=Math.sin(th)*r*(rg.top-rg.bot),f=1+(o.off||.012)/Math.max(Math.hypot(x,y),.05);
    return[x*f,cy+y*f,rg.z]};
  const atY=(rg,y)=>{let a=-1.5708,b=1.5708;for(let k=0;k<22;k++){const mm=(a+b)/2;if(pt(rg,mm)[1]<y)a=mm;else b=mm}return a};
  const atX=(rg,x)=>{let a=0,b=1.5708;for(let k=0;k<22;k++){const mm=(a+b)/2;if(pt(rg,mm)[0]>x)a=mm;else b=mm}return a};
  const lc=lin(col||0);
  rings.forEach(rg=>{const t0=startF(rg,atY,atX),cc=o.cfl?o.cfl(rg):lc;for(let k=0;k<=M;k++){p.push(...pt(rg,t0+(Math.PI-2*t0)*k/M));c.push(...cc);m.push(o.r||.45,o.m||.1,o.e||0)}});   // o.cfl(rg): a colour per ring
  const R=M+1;for(let k=0;k<rings.length-1;k++)for(let j=0;j<R-1;j++){const a=k*R+j,b=a+1,cc=a+R,d=cc+1;i.push(a,b,cc,b,d,cc)}
  return{p,n:computeNormals(p,i),c,m,i}}
/* a side decal bent round a curved body in horizontal slices */
function curvedDecal(D,rg,sx,y0,y1,zc,len,R,n=4,o={r:.28,m:.15},dx=.006){for(let k=0;k<n;k++){const ya=y0+(y1-y0)*k/n,yb=y0+(y1-y0)*(k+1)/n,xa=ringSideX(rg,ya)+dx,xb=ringSideX(rg,yb)+dx;
    const V=[sx*(xb-xa),yb-ya,0],l=Math.hypot(V[0],V[1]);const r=[R[0],R[1]+(R[3]-R[1])*k/n,R[2],R[1]+(R[3]-R[1])*(k+1)/n];
    decal(D,[sx*(xa+xb)/2,(ya+yb)/2,zc],[0,0,-sx],[V[0]/l,V[1]/l,0],len,l,r,o)}}
/* ---------- Shinkansen 500 series (JR West, 1997): the kingfisher; from photos of W1, V9 and others. A round body for the
   tunnels, silver all over, the window band dark with a thin blue stripe under it, the lower body a darker silver;
   a blue-grey band along the roof. The 15 m nose (`SHK.top/w/bot`, by t from its root to the tip): the roof line easing
   down over the long fighter-jet canopy, falling away ahead of it and flattening into a broad duck-bill tip. The blue
   shield over the top of the beak with the canopy set into it, silver cheeks either side; the headlights in the dark
   foot of the canopy. Plug doors with rounded corners, "JR500 WEST JAPAN" by the cab car's door, the T-shaped "wing"
   pantographs behind tall side shields, skirts and a fairing over the front bogie. End cars 27 m, the rest 25 m. ---------- */
const SHK_GU='#c2c7cf',SHK_GD='#3d4858',SHK_BL='#2a62b8';
const SHK={TOP:3.69,Wd:3.38,BOT:.55,NOSE:15,SV:0xb2b8c0,LO:0x969ca5,BL:0x4a68d0,NB:0x7c8ad2,RB:0x98a1c6,WB:0x2a3038,
  P:[[0,3.69],[.15,3.65],[.3,3.56],[.42,3.43],[.55,3.1],[.67,2.52],[.78,1.92],[.88,1.42],[.95,1.15],[1,1.02]],
  tip:t=>t>.95?Math.sqrt(Math.max(.0025,1-Math.pow((t-.95)/.05,2))):1,   // the tip rounds off in plan and in profile
  bot0:t=>SHK.BOT+.2*Math.pow(Math.max(0,(t-.75)/.25),1.5),
  top:t=>{const m=.9,y=SHK.ptop(t),k=SHK.tip(t);return m+(y-m)*k},bot:t=>{const m=.9,y=SHK.bot0(t),k=SHK.tip(t);return m-(m-y)*k},
  w:t=>SHK.Wd*(1-.55*Math.pow(t,2.5))*SHK.tip(t),
  cw:t=>{const u=(t-.41)/.25;return Math.abs(u)>=1?0:1.22*Math.pow(1-u*u,.5)},   // the canopy's half width: it wraps down the sides
  bw:t=>.75+Math.max(0,t-.45)*1.6,   // the blue band's half width over the top
  yb:t=>t<.62?99:2.35-(2.35-.82)*Math.pow((t-.62)/.36,.9)};   // the blue's lower edge down the front of the beak
SHK.ptop=pchip(SHK.P);
const SHINK_ATLAS=()=>{const sv='rgb('+lin(SHK.SV).map(v=>Math.round(v*255*.9)).join(',')+')',svc=sv,nb='rgb('+lin(SHK.NB).map(v=>Math.round(v*255*.9)).join(',')+')';
  return atlas({
  /* the window band: dark grey, the windows darker in rubber, a highlight down each */
  win:[1024,64,(x,w,h)=>{x.fillStyle=linCss(SHK.WB);x.fillRect(0,0,w,h);const n=16;for(let k=0;k<n;k++){const x0=8+k*(w-16)/n;x.fillStyle='#07090b';rrect(x,x0+6,8,(w-16)/n-12,h-16,10);x.fill();x.fillStyle='#141b22';rrect(x,x0+9,11,(w-16)/n-18,h-22,8);x.fill();
    x.fillStyle='rgba(255,255,255,.1)';x.fillRect(x0+12,13,6,h-26)}}],
  /* a plug door: its rounded outline, the small window high up */
  door:[96,256,(x,w,h)=>{x.fillStyle=sv;x.fillRect(0,0,w,h);x.strokeStyle='#5a6068';x.lineWidth=4;rrect(x,8,6,w-16,h-12,28);x.stroke();x.fillStyle='#0c1014';rrect(x,30,24,w-60,58,16);x.fill();x.fillStyle='#8a9098';x.fillRect(w-22,h*.52,6,26)}],
  /* the logo: "JR500" in blue italic over "WEST JAPAN" */
  logo:[256,96,(x,w,h)=>{x.fillStyle=sv;x.fillRect(0,0,w,h);x.fillStyle='#2846a8';x.textAlign='left';x.textBaseline='alphabetic';x.font='italic 700 52px "DejaVu Sans", Arial, sans-serif';x.fillText('JR',16,58);x.font='italic 800 56px "DejaVu Sans", Arial, sans-serif';x.fillText('500',86,58);
    x.font='italic 600 17px "DejaVu Sans", Arial, sans-serif';x.fillText('WEST JAPAN',100,82)}],
  num:[128,40,(x,w,h)=>plateText(x,w,h,sv,'#2a3440','521-1',26)],
  /* the canopy, seen from above (rows even in t, from its back at the top to its front): dark glass in a black frame, a
     frame across, the pillar in the front pane, the dark band at its foot with the headlight windows; blue round it */
  canopy:[256,640,(x,w,h)=>{const cx=w/2,T=t=>(t-.16)/.5*h,CW=t=>SHK.cw(t)/1.3*w/2;x.fillStyle=svc;x.fillRect(0,0,w,h);   // silver, the blue band and shield round the canopy
    x.fillStyle=nb;for(let r=0;r<h;r+=2){const t=.16+.5*r/h,hw=t>.6?w/2:Math.min(w/2,Math.max(SHK.bw(t)/1.3*w/2,CW(t)+w*.05));x.fillRect(cx-hw,r,2*hw,2)}
    const path=(sh)=>{x.beginPath();for(let k=0;k<=60;k++){const t=.16+.5*k/60;x.lineTo(cx+CW(t)+sh,T(t))}for(let k=60;k>=0;k--){const t=.16+.5*k/60;x.lineTo(cx-CW(t)-sh,T(t))}x.closePath()};
    x.fillStyle='#0b0d10';path(0);x.fill();x.save();path(-6);x.clip();
    const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#1b2530');g.addColorStop(.35,'#3a4856');g.addColorStop(.55,'#24303c');g.addColorStop(1,'#141b23');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.ellipse(cx-w*.12,h*.4,w*.08,h*.25,0,0,7);x.fill();
    x.fillStyle='#0b0d10';x.fillRect(0,T(.47)-5,w,10);x.fillRect(cx-3,T(.47),6,T(.6)-T(.47));x.fillRect(0,T(.6),w,h);x.fillRect(cx-w*.15,0,w*.3,T(.47));x.restore();   // the solid strip over the top behind the front pane
    for(const s of[-1,1]){x.fillStyle='#e8e2cc';const lx=cx+s*.49/1.3*w/2,lw=.42/1.3*w/2;rrect(x,lx-lw/2,T(.615),lw,T(.655)-T(.615),8);x.fill()}}]})};
function shinkansenCar(cab,panto,idx=0){const len=cab?27:25,v=newV(len,8.75),g=v.g,G=v.gl,D=v.dc,F=v.fg;const A=SHINK_ATLAS();v.atlas=A.tex;
  const{TOP,Wd,BOT,NOSE}=SHK,h=len/2,SV=lin(SHK.SV),DK=lin(0x30353c);
  const zEnd=cab?h-NOSE:h-.05,tOf=z=>(z-zEnd)/NOSE,zOf=t=>zEnd+t*NOSE;
  const ringAt=z=>{const t=cab?tOf(z):-1;if(t<=0)return{z,w:Wd,bot:BOT,top:TOP,shape:'coach',round:.6,t:-1};const tt=Math.min(t,1);return{z,w:SHK.w(tt),bot:SHK.bot(tt),top:SHK.top(tt),shape:'coach',round:.6+.4*Math.pow(tt,.7),t:tt}};
  const zs=[-h+.05];const nb=Math.ceil((zEnd+h-1.2)/1.2);for(let k=0;k<=nb;k++)zs.push(-h+1.2+(zEnd+h-1.2)*k/nb);
  if(cab){const ts=[];for(let k=1;k<=60;k++)ts.push(k/60);for(let k=1;k<=8;k++)ts.push(.95+.05*k/8-.001);ts.push(.9995,1);for(const t of[...new Set(ts)].sort((a,b)=>a-b))zs.push(zOf(t))}
  else zs.push(h-.05);
  const rings=zs.map(ringAt);
  g.add(profLoftP(rings,cab?96:60,(q,rg)=>q[1]<rg.bot+.03?[DK,.6,.2,0]:[SV,.28,.45,0],true,true));
  /* the darker lower body under the blue stripe, all round the car and back along the nose */
  g.add(lowerSkin(rings.filter(rg=>rg.t<=0),()=>1.85,SHK.LO,SHK.LO,0,{r:.32,m:.4}));
  /* the blue: a band along the roof, widening over the nose into the shield that covers the top and front of the beak */
  g.add(topSkin(rings,(rg,atY,atX)=>{const t=rg.t>0?rg.t:0;const ax=atX(rg,Math.min(SHK.bw(t),rg.w/2-.01));const yb=SHK.yb(t);return yb<rg.top?Math.min(ax,atY(rg,Math.max(yb,rg.bot+.02))):ax},
    0,{r:.3,m:.35,M:30,off:.014,cfl:rg=>{const a=lin(SHK.RB),b=lin(SHK.NB),f=sstep(.2,.5,rg.t>0?rg.t:0);return a.map((v,k)=>v+(b[k]-v)*f)}}));
  /* windows, doors and lettering */
  const RG={w:Wd,bot:BOT,top:TOP,shape:'coach',round:.6};
  const wz0=-h+2.6,wz1=cab?zEnd-3.2:h-2.6,doors=cab?[-h+1.35,zEnd-.9]:[-h+1.35,h-1.35];
  for(const sx of[1,-1]){curvedDecal(D,RG,sx,1.98,2.6,(wz0+wz1)/2,wz1-wz0,A.R.win,3,{r:.2,m:.3});
    for(const z of doors)curvedDecal(D,RG,sx,.95,2.92,z,.9,A.R.door,8,{r:.28,m:.45},.02);
    if(cab)curvedDecal(D,RG,sx,2.3,2.75,zEnd-2.2,1.2,A.R.logo,3,{r:.28,m:.45},.02);curvedDecal(D,RG,sx,2.92,3.08,-h+3.0,.5,A.R.num,2,{r:.28,m:.45},.02)}
  /* the blue stripe under the windows, its own thin band */
  {const za=-h+.3,zb=cab?zEnd-.1:h-.3;for(const sx of[-1,1]){const y=1.91,x=ringSideX(RG,y)+.016;g.box(.012,.1,zb-za,{c:SHK.BL,r:.3,m:.3,at:[sx*x,y,(za+zb)/2]})}}
  /* gangway bellows at the inner ends, underfloor equipment, skirts over the bogies */
  for(const s of cab?[-1]:[1,-1])g.box(2.2,2.7,.3,{c:0x2a2d31,r:.9,at:[0,2.1,s*(h+.08)]});
  g.box(Wd-.6,.4,len-8,{c:0x30353c,r:.7,at:[0,.5,0]});
  for(const sx of[-1,1]){g.box(.05,.3,(cab?zEnd+h:len)-1,{c:SHK.LO,r:.32,m:.4,at:[sx*(Wd/2-.28),.6,cab?(zEnd-h)/2:0]});F.box(.02,.02,(cab?zEnd+h:len)-1,{c:0x5a6068,r:.4,at:[sx*(Wd/2-.25),.76,cab?(zEnd-h)/2:0]})}
  /* the T-shaped "wing" current collector behind its tall side shields */
  if(panto){const pz=-2,S={c:0x8a9098,r:.3,m:.8};g.add(sphP(.5,12,8),{c:SHK.SV,r:.25,m:.4,s:[1.4,.5,4.2],at:[0,TOP+.12,pz]});
    g.box(.12,1.25,.32,{...S,rot:[-.12,0,0],at:[0,TOP+.85,pz+.05]});g.box(1.55,.06,.26,{...S,at:[0,TOP+1.48,pz+.12]});
    for(const sx of[-1,1])g.box(.05,.14,.22,{...S,at:[sx*.78,TOP+1.44,pz+.12]});g.box(1.1,.04,.12,{c:0x2a2a2a,r:.7,at:[0,TOP+1.52,pz+.12]});
    for(const sx of[-1,1]){g.add(loftP([{z:pz-2.6,w:.08,h:.1,yc:TOP-.02,e:4},{z:pz-1.8,w:.1,h:.75,yc:TOP+.3,e:4},{z:pz+1.8,w:.1,h:.75,yc:TOP+.3,e:4},{z:pz+2.6,w:.08,h:.1,yc:TOP-.02,e:4}].map(r=>({...r,x:sx*1.15})),12,()=>[lin(SHK.SV),.28,.45,0],true,true))}}
  /* the nose: the canopy on top, the headlights in its foot, tail lamps beside them; a fairing over the front bogie,
     the coupler cover's seam at the tip */
  if(cab){surfDecal(D,ringAt,zOf(.16),zOf(.66),-1.3,1.3,A.R.canopy,.018,14,40,{r:.06,m:.3});
    /* the canopy's glass wraps down the sides to the sill (2.55 m), in slices along the nose */
    {const N=12,t0=.17,t1=.6,ytop=t=>Math.max(2.62,SHK.top(t)-.18);for(const sx of[-1,1])for(let k=0;k<N;k++){const ta=t0+(t1-t0)*k/N,tb=t0+(t1-t0)*(k+1)/N;
      sidePatch(g,ringAt,sx,[[zOf(ta),2.55],[zOf(tb),2.55],[zOf(tb),ytop(tb)],[zOf(ta),ytop(ta)]],{c:0x0d1116,r:.06,m:.3},null,.02)}}
    {const t=.635,sl=Math.atan2(SHK.top(t-.01)-SHK.top(t+.01),.3),rg=ringAt(zOf(t)),rg2=ringAt(zOf(.62));for(const sx of[-1,1]){const x=sx*.49,y=ringTopY(rg,.49)+.022;
      g.box(.42,.02,.5,{c:0xfffbe6,e:.55,r:.1,rot:[sl,0,0],at:[x,y,zOf(t)]});v.lamps.push([x,y,zOf(t)+.3,.14]);
      const y2=ringTopY(rg2,.82)+.02;g.box(.1,.02,.22,{c:0xff2a1a,e:.2,r:.1,rot:[sl,0,0],at:[sx*.82,y2,zOf(.62)]})}}
    for(const sx of[-1,1])g.add(loftP([{z:zEnd+.6,w:.12,h:.2,yc:.62,e:3},{z:zEnd+1.2,w:.3,h:.5,yc:.66,e:3},{z:zEnd+4.2,w:.3,h:.5,yc:.66,e:3},{z:zEnd+5.2,w:.12,h:.2,yc:.68,e:3}].map(r=>({...r,x:sx*(Wd/2-.32)})),10,()=>[lin(SHK.LO),.3,.4,0],true,true));
    for(const t of[.96])F.box(1.0,.01,.01,{c:0x5a6068,r:.4,at:[0,SHK.top(t)-.02,zOf(t)]});
    v.cab=[0,3.05,zOf(.3)]}
  for(const z of[8.75,-8.75])bogie(v,z,2.5,.43,cab&&z>0?.8:1);
  if(!cab)couplers(v,'none');   // the nose hides its coupler
  v.smooth=true;v.kind=cab?'shinkansen':'coach';return v}
/* ---------- carriages that match each engine ---------- */
function teakCoach(){const len=17.6,v=newV(len,len/2-2.4),g=v.g,D=v.dc;
  const A=atlas({side:[1024,150,(x,w,h)=>{const R=rng(41);x.fillStyle='#6b3f1f';x.fillRect(0,0,w,h);for(let k=0;k<400;k++){x.fillStyle=`rgba(${60+R()*50|0},${30+R()*25|0},${10+R()*12|0},${.15+R()*.2})`;x.fillRect(R()*w,R()*h,40+R()*160,1+R()*2)}
      const nw=11;for(let k=0;k<nw;k++){const x0=18+k*(w-36)/nw,ww=(w-36)/nw-14;x.strokeStyle='rgba(240,200,120,.6)';x.lineWidth=2;x.strokeRect(x0-4,10,ww+8,h-20);x.fillStyle='#111a1e';x.fillRect(x0,26,ww,58);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(x0+3,29,ww*.3,52);x.strokeStyle='rgba(240,200,120,.5)';x.strokeRect(x0,96,ww,h-110)}
      x.fillStyle='#e8c05a';x.font='700 18px Georgia, serif';x.textAlign='center';x.fillText('L N E R',w/2,h-12)}],
    board:[512,48,(x,w,h)=>plateText(x,w,h,'#f4efe2','#202020','FLYING SCOTSMAN',30)]});v.atlas=A.tex;
  const TK=lin(0x6b3f1f),RF=lin(0xd9d6cf),BKc=lin(0x18191a);const rings=[];for(const z of[-len/2,-len/2+.4,len/2-.4,len/2])rings.push({z,w:2.78,bot:1.1,top:3.95,shape:'coach'});
  g.add(profLoftP(rings,56,q=>q[1]>3.62?[RF,.6,.1,0]:q[1]<1.25?[BKc,.6,.2,0]:[TK,.38,.05,0],true,true));
  for(const sx of[1,-1]){decal(D,[sx*1.385,2.35,0],[0,0,-sx],[0,1,0],len-.6,2.2,A.R.side);decal(D,[sx*1.0,3.98,0],[0,0,-sx],[sx*.3,.95,0],4.0,.36,A.R.board)}
  for(const s of[1,-1])g.box(1.2,2.2,.3,{c:0x1b1b1b,r:.9,at:[0,2.35,s*(len/2+.1)]});g.box(2.0,.3,len-.4,{c:0x18191a,r:.6,at:[0,1.05,0]});for(const z of[-5,-1.5,2,5.5])g.box(.12,.12,.12,{c:0x666666,at:[0,4.0,z]});
  bogie(v,len/2-2.4,2.6,.46);bogie(v,-(len/2-2.4),2.6,.46);couplers(v,'buffer');return v}
function pullmanCoach(){const len=18,v=newV(len,len/2-2.5),g=v.g,D=v.dc;
  const A=atlas({side:[1024,128,(x,w,h)=>{x.fillStyle='#25352a';x.fillRect(0,0,w,h);x.fillStyle='#c9a13b';x.fillRect(0,10,w,3);x.fillRect(0,h-16,w,3);
      for(let k=0;k<12;k++){const x0=40+k*(w-80)/12;for(const dx of[0,30]){x.fillStyle='#b8bcc0';x.fillRect(x0+dx-2,34,28,46);x.fillStyle='#10171d';x.fillRect(x0+dx,36,24,42)}}
      x.fillStyle='#c9a13b';x.font='700 20px Georgia, serif';x.textAlign='center';x.fillText('LIMITED',w/2,h-26)}]});v.atlas=A.tex;
  const GN=lin(0x25352a),RF=lin(0x2b2d2e),BKc=lin(0x161718);const rings=[];for(const z of[-len/2,-len/2+.3,len/2-.3,len/2])rings.push({z,w:3.0,bot:1.05,top:4.2,shape:'clere'});
  g.add(profLoftP(rings,72,q=>q[1]>3.55?[RF,.55,.2,0]:q[1]<1.2?[BKc,.6,.2,0]:[GN,.34,.2,0],true,true));
  for(const sx of[1,-1]){decal(D,[sx*1.505,2.4,0],[0,0,-sx],[0,1,0],len-.8,1.9,A.R.side);g.box(.06,.5,len-4,{c:0x161718,r:.6,at:[sx*1.3,.9,0]})}
  for(const s of[1,-1])g.box(1.2,2.3,.3,{c:0x1b1b1b,r:.9,at:[0,2.4,s*(len/2+.1)]});
  for(const z of[len/2-2.5,-(len/2-2.5)]){for(const sx of[-1,1])g.box(.18,.4,3.6,{c:0x26282a,r:.65,m:.35,at:[sx*1.0,.75,z]});g.box(2.1,.3,.6,{c:0x26282a,at:[0,.95,z]});wheels(v,[z-1.4,z,z+1.4],.46,0,false)}
  couplers(v,'none');return v}

/* ---------- EMD GP9 "Geep": the 1,750 hp general-purpose road switcher, drawn as SRY Rail Link 128, a rebuilt GP9 with a
   low ("chopped") nose that works on Vancouver Island, from a photo of it at the head of tank cars: deep blue, the roofs and
   the cab from the window sills up in grey, white stripes climbing to a point on the nose round the stacked headlights, a
   white stripe along the frame, "Rail Link" in white along the hood with a red disc beside it, "SRY 128" under the cab's
   window; black walkway railings, white grab rails curving down beside the steps, ditch lights and a snowplough.
   The fir in the disc is our own drawing: the railway's real badge is a trade mark. ---------- */
const GP9={RD:0x3a4b86,BK:0x3a4b86,GY:0x74787e,CS:3.06,HC:3.74,YL:0xe8e8e2,WH:0xe2e2da,FR:0x18191a,len:17.12,DY:1.55,HT:3.95,HW:2.0,NW:1.9,NT:3.0,CT:4.57,CZ0:3.45,CZ1:5.7,SZ1:7.7,LZ0:-7.75,RE:-6.9,CM:4.72,
  WY0:3.1,WY1:3.98,WX0:.34,WX1:1.3};   // the cab's front windows: from WX0 to WX1 either side, WY0 to WY1 high
/* the red disc with a white fir standing on a pair of rails */
function sryDisc(x,cx,cy,r){x.fillStyle='#e8e8e2';x.beginPath();x.arc(cx,cy,r,0,6.3);x.fill();x.fillStyle=linCss(0xe2483c);x.beginPath();x.arc(cx,cy,r*.9,0,6.3);x.fill();x.fillStyle='#f4f4ee';
  for(const[y,w,h]of[[-.66,.3,.36],[-.4,.46,.42],[-.1,.62,.46]]){x.beginPath();x.moveTo(cx,cy+y*r);x.lineTo(cx+w*r,cy+(y+h)*r);x.lineTo(cx-w*r,cy+(y+h)*r);x.fill()}x.fillRect(cx-r*.07,cy+r*.3,r*.14,r*.2);for(const y of[.48,.62])x.fillRect(cx-r*.6,cy+y*r,r*1.2,r*.07)}
/* worn paint: faint blotches and streaks over a flat colour */
function gpWear(x,w,h,seed,k=.06){let s=seed;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<w*h/900;i++){x.fillStyle=`rgba(${R()<.5?'0,0,0':'255,255,255'},${k*R()})`;x.beginPath();x.ellipse(R()*w,R()*h,4+R()*20,2+R()*8,R()*3,0,6.3);x.fill()}
  for(let i=0;i<w/24;i++){x.fillStyle=`rgba(0,0,0,${k*.8*R()})`;x.fillRect(R()*w,R()*h*.4,1+R()*2,h*(.3+R()*.6))}}
const GP9_ATLAS=()=>{const bk=linCss(GP9.BK),rd=linCss(GP9.RD),gy=linCss(GP9.GY),seam='#0c1330',hi='rgba(255,255,255,.13)',latch='#6a6d70';
  const glass=(x,X,Y,W,H,r)=>{x.fillStyle='#0a0b0c';rrect(x,X,Y,W,H,r);x.fill();const g=x.createLinearGradient(X,Y,X+W,Y+H);g.addColorStop(0,'#46596a');g.addColorStop(.45,'#17212a');g.addColorStop(1,'#22303a');x.fillStyle=g;rrect(x,X+6,Y+6,W-12,H-12,Math.max(2,r-5));x.fill();
    x.fillStyle='rgba(255,255,255,.13)';x.beginPath();x.moveTo(X+W*.12,Y+8);x.lineTo(X+W*.36,Y+8);x.lineTo(X+W*.1,Y+H-8);x.lineTo(X+8,Y+H-8);x.fill()};
  const doorLine=(x,X0,Y0,X1,Y1)=>{x.fillStyle=seam;x.fillRect(X0,Y0,X1-X0,3);x.fillRect(X0,Y1-3,X1-X0,3);x.fillRect(X0,Y0,3,Y1-Y0);x.fillRect(X1-3,Y0,3,Y1-Y0);x.fillStyle=hi;x.fillRect(X0+3,Y0+3,X1-X0-6,1.5);x.fillRect(X0+3,Y0+3,1.5,Y1-Y0-6)};
  return atlas({
  /* the long hood's side from the cab to its end (10.35 m by 2.4 m): engine-room doors in two tiers, their
     latches, a louvre in every other lower door; symmetric, since one picture serves both sides */
  doors:[1024,238,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);gpWear(x,w,h,11,.05);const m=w/10.35,Z=[0,.75,1.7,2.65,3.6,4.55,5.8,6.75,7.7,8.65,9.6,10.35];
    for(let k=0;k<Z.length-1;k++){const a=Z[k]*m+3,b=Z[k+1]*m-3;doorLine(x,a,h*.04,b,h*.5);doorLine(x,a,h*.52,b,h*.97);
      for(const y of[.27,.74]){x.fillStyle=latch;x.fillRect(b-14,h*y-6,6,14);x.fillStyle='#2a2c2e';x.fillRect(b-16,h*y+9,10,3)}
      for(const y of[.1,.44,.58,.9]){x.fillStyle='#0b0c0d';x.fillRect(a+3,h*y-5,5,10)}
      if(k%2===1){const lx=a+(b-a)*.2,lw=(b-a)*.6;x.fillStyle='#0a0b0c';x.fillRect(lx,h*.62,lw,h*.26);for(let r=0;r<8;r++){x.fillStyle='#2b2d30';x.fillRect(lx+3,h*.635+r*h*.03,lw-6,h*.012)}}}}],
  /* the louvres in the hood's upper doors behind the cab: vertical slats */
  lv:[256,128,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);for(let k=0;k<22;k++){const X=8+k*11;x.fillStyle='#08090a';x.fillRect(X,8,6,h-16);x.fillStyle='rgba(255,255,255,.16)';x.fillRect(X+6,8,2,h-16)}x.strokeStyle=seam;x.lineWidth=4;x.strokeRect(2,2,w-4,h-4)}],
  /* the radiator intakes at the back: a frame round a deep grille */
  rad:[256,112,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);for(const X of[6,132]){x.fillStyle='#2a2c2f';x.fillRect(X,8,118,h-16);x.fillStyle='#060607';x.fillRect(X+6,14,106,h-28);x.strokeStyle='#1f2124';x.lineWidth=2;for(let k=X+10;k<X+112;k+=7){x.beginPath();x.moveTo(k,14);x.lineTo(k,h-14);x.stroke()}for(let k=18;k<h-14;k+=7){x.beginPath();x.moveTo(X+6,k);x.lineTo(X+112,k);x.stroke()}}}],
  /* the lattice on the raised intake behind the cab */
  lat:[256,64,(x,w,h)=>{x.fillStyle='#08090a';x.fillRect(0,0,w,h);x.strokeStyle='#4a4d52';x.lineWidth=2.2;for(let a=-h;a<w+h;a+=11){x.beginPath();x.moveTo(a,0);x.lineTo(a+h,h);x.stroke();x.beginPath();x.moveTo(a+h,0);x.lineTo(a,h);x.stroke()}x.strokeStyle=bk;x.lineWidth=8;x.strokeRect(0,0,w,h)}],
  /* "Rail Link" and the red disc along the hood */
  rail:[640,150,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);gpWear(x,w,h,3,.05);sryDisc(x,h*.5,h*.5,h*.44);x.fillStyle='#f0f0ea';x.font='700 112px "DejaVu Sans Condensed", "DejaVu Sans", Arial, sans-serif';x.textAlign='left';x.textBaseline='middle';x.fillText('Rail Link',h*1.12,h*.55,w-h*1.2)}],
  /* the nose: white stripes climbing from both sides to a point behind the headlights, the disc under them */
  nose:[256,160,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);gpWear(x,w,h,5,.05);x.fillStyle='#ecece6';const t=h*.17,sl=.95;for(let k=-1;k<7;k++){const y=h*1.18+w/2*sl-h*.02-k*t*2;for(const m of[0,1]){const X=a=>m?w-a:a;x.beginPath();x.moveTo(X(0),y);x.lineTo(X(w/2),y-w/2*sl);x.lineTo(X(w/2),y-w/2*sl-t);x.lineTo(X(0),y-t);x.fill()}}
    x.fillStyle=bk;x.fillRect(w*.42,0,w*.16,h);sryDisc(x,w/2,h*.62,h*.2)}],
  num:[192,128,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);x.fillStyle='#efefe8';x.font='700 50px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SRY',w/2,h*.28);x.fillText('128',w/2,h*.74)}],
  nb:[160,52,(x,w,h)=>{x.fillStyle='#0c0d0e';x.fillRect(0,0,w,h);x.fillStyle='#e8e8e0';x.font='700 38px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('128',w/2,h*.54);x.strokeStyle='#3a3c3f';x.lineWidth=4;x.strokeRect(2,2,w-4,h-4)}],
  fan:[128,128,(x,w,h)=>{x.fillStyle='#1e1f21';x.fillRect(0,0,w,h);x.strokeStyle='#5d6064';x.lineWidth=3;for(let r=10;r<62;r+=8){x.beginPath();x.arc(64,64,r,0,6.3);x.stroke()}for(let a=0;a<6.28;a+=.52){x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}x.fillStyle='#3a3c3f';x.beginPath();x.arc(64,64,9,0,6.3);x.fill()}],
  /* the cab's windows: the sliding side window in a bright frame, the front windows and the door's window with big round corners */
  win:[160,128,(x,w,h)=>{x.fillStyle=gy;x.fillRect(0,0,w,h);x.fillStyle='#c9ccce';x.fillRect(4,4,w-8,h-8);glass(x,12,12,w-24,h-24,4);x.fillStyle='#c9ccce';x.fillRect(w/2-4,8,8,h-16)}],
  wf:[192,160,(x,w,h)=>{x.fillStyle=gy;x.fillRect(0,0,w,h);glass(x,0,0,w,h,34)}],
  wfb:[96,128,(x,w,h)=>{x.fillStyle=gy;x.fillRect(0,0,w,h);glass(x,0,0,w,h,22)}],
  /* the cab door (blue below, grey above): its outline, the tall window, the handle and the step's grab iron */
  cdoor:[128,384,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);x.fillStyle=gy;x.fillRect(0,0,w,h*(4.16-GP9.CS)/2.54);gpWear(x,w,h,7,.05);doorLine(x,8,6,w-8,h-4);glass(x,22,28,w-44,h*.34,22);x.fillStyle='#202224';x.fillRect(w-30,h*.52,10,34);x.fillStyle='#9a9da0';x.fillRect(w-28,h*.52+12,18,8)}],
  /* a louvre panel (the cab's lower side, the nose) */
  lvr:[96,112,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);x.fillStyle='#0f1838';x.fillRect(6,6,w-12,h-12);for(let k=0;k<11;k++){x.fillStyle=rd;x.fillRect(8,10+k*9,w-16,5)}}],
  /* the plates on the steps and the end sills: worn black */
chev:[128,32,(x,w,h)=>{x.fillStyle='#232427';x.fillRect(0,0,w,h);gpWear(x,w,h,21,.12)}],
  /* the hood's rear end: its door outline and number boards around the headlight */
  rend:[192,224,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);gpWear(x,w,h,9,.05);doorLine(x,36,70,w-36,h-6);x.fillStyle=latch;x.fillRect(w-52,h*.62,8,18)}]})};
/* a Blomberg B truck: the side frame high over the journal boxes and dipping under the bolster, coil springs on the
   boxes, the bolster's leaf and coil springs in its opening, swing hangers, brake cylinders out at the ends; 40-inch
   wheels on 2.74 m */
function gpTruck(v,z,K={c:0x232425,r:.6,m:.35},K2={c:0x2e3032,r:.55,m:.35}){const g=v.g,F=v.fg,r=.508,wb=2.74,az=[-wb/2,wb/2];
  for(const sx of[-1,1]){const X=sx*1.08;
    g.box(.14,.14,wb+.5,{...K,at:[X,.92,z]});g.box(.14,.13,1.1,{...K,at:[X,.42,z]});
    for(const s of[-1,1]){g.box(.13,.13,.95,{...K,rot:[s*-.55,0,0],at:[X,.66,z+s*.88]});g.box(.13,.5,.12,{...K,at:[X,.67,z+s*.5]})}
    for(const dz of az){g.box(.28,.3,.36,{...K2,at:[X,r,z+dz]});g.cx(.11,.08,{c:0x5d6063,r:.4,m:.6,at:[sx*1.25,r,z+dz]},12);
      for(const e of[-.09,.09]){g.cyl(.07,.07,.2,8,{c:0x34363a,r:.5,m:.5,at:[X,.75,z+dz+e]});for(let k=0;k<3;k++)F.add(torP(.07,.014,10,4),{c:0x4a4c50,r:.45,m:.55,at:[X,.68+k*.06,z+dz+e]})}}
    for(let k=0;k<5;k++)g.box(.2,.03,.62-k*.08,{c:0x3a3c3f,r:.5,m:.5,at:[X,.6+k*.035,z]});for(const e of[-.17,.17])g.cyl(.08,.08,.2,8,{c:0x34363a,r:.5,m:.5,at:[X,.82,z+e]});
    for(const s of[-1,1]){F.box(.04,.42,.05,{...K2,at:[sx*1.17,.68,z+s*.36]});g.cz(.11,.28,{c:0x2a2c2e,r:.5,m:.4,at:[sx*1.0,.88,z+s*(wb/2+.42)]},12)}
    for(const dz of az)for(const s of[-1,1])F.box(.1,.26,.12,{c:0x1a1b1c,r:.7,at:[sx*.78,r+.02,z+dz+s*.5]})}
  g.box(2.0,.24,.5,{...K,at:[0,.74,z]});for(const dz of az)g.cx(.24,1.1,{c:0x3a3c3f,r:.4,m:.55,at:[0,r,z+dz]},14);for(const dz of az)g.cx(.28,.6,{c:0x2c2e30,r:.55,m:.4,at:[.15,r+.04,z+dz*.42]},14);
  wheels(v,az.map(d=>z+d),r,0,false)}
function buildGP9(){const{len,DY,HT,HW,NW,NT,CT,CZ0,CZ1,SZ1,LZ0,RE,CM,RD,BK,GY,CS,HC,YL,WH,FR,WY0,WY1,WX0,WX1}=GP9,h=len/2,v=newV(len,4.72),g=v.g,D=v.dc,F=v.fg;const A=GP9_ATLAS();v.atlas=A.tex;
  const rd=lin(RD),bk=lin(BK),Rd={c:RD,r:.4,m:.12},Bk={c:BK,r:.45,m:.2},Gy={c:GY,r:.5,m:.15},Y={c:YL,r:.38,m:.12},Wh={c:WH,r:.35,m:.2},Fr={c:FR,r:.6,m:.3},Dk={c:0x26282a,r:.6,m:.35},Rl={c:0x161718,r:.45,m:.35},S={c:0xa9acae,r:.35,m:.7};
  const paint=(f)=>(q,rg)=>q[1]<rg.bot+.01?[lin(FR),.6,.3,0]:f(q,rg);
  /* the frame: black, the white stripe along its sill under the walkway's edge, tread plate on the walkway */
  g.box(3.06,.36,len-.3,{...Fr,at:[0,DY-.18,0]});for(const sx of[-1,1])g.box(.02,.15,len-.4,{...Y,at:[sx*1.532,DY-.1,0]});g.box(3.08,.03,len-.3,{c:0x2a2b2d,r:.9,mode:3,at:[0,DY+.005,0]});
  /* the long hood: square, small rounded corners; blue, its roof and the top of its sides grey */
  const lh=[];for(const z of[LZ0,LZ0+.07,RE-.005,RE+.005,CZ0])lh.push({z,w:HW,bot:DY,top:HT,shape:'hood',round:z<LZ0+.01?.12:0,t:-1});
  g.add(profLoftP(lh,64,paint((q,rg)=>[bk,.42,.15,0]),true,true));g.add(topSkin(lh,(rg,atY)=>atY(rg,HC),GY,{r:.5,m:.15}));
  /* the low short hood, blue, its top easing down to a rounded front edge */
  const sh=[];for(const[z,t]of[[CZ1-.02,NT+.03],[SZ1-.42,NT],[SZ1-.24,NT-.03],[SZ1-.12,NT-.09],[SZ1-.045,NT-.17],[SZ1,NT-.27]])sh.push({z,w:NW,bot:DY,top:t,shape:'hood',t:-1});
  g.add(profLoftP(sh,64,paint(()=>[rd,.4,.12,0]),true,true));
  /* the cab: full width, a rounded roof; grey, blue below the window sills */
  const CR={w:3.0,bot:DY,top:CT,shape:'carbody',round:.3};const cab=[];for(const z of[CZ0,CM-.005,CM+.005,CZ1])cab.push({...CR,z,t:-1});
  g.add(profLoftP(cab,60,paint(()=>[lin(GY),.5,.15,0]),true,true));g.add(lowerSkin(cab,()=>CS,RD,YL,.001,{r:.42,m:.12}));
  for(const sx of[-1,1]){g.box(.54,CS-DY,.02,{...Rd,at:[sx*1.215,(CS+DY)/2,CZ1+.004]});g.box(.5,CS-DY,.02,{...Rd,at:[sx*1.235,(CS+DY)/2,CZ0-.004]})}
  for(const sx of[-1,1])g.box(.04,.04,CZ1-CZ0+.04,{...Dk,at:[sx*1.47,CT-.45,(CZ0+CZ1)/2]});   // the drip rails
  /* the cab's front: two windows over the short hood, number boards on its brow, class lamps; the back: a window over
     each walkway; the sides: the door with its tall window, the sliding window, the number */
  for(const sx of[-1,1]){decal(D,[sx*(WX0+WX1)/2,(WY0+WY1)/2,CZ1+.006],[1,0,0],[0,1,0],WX1-WX0,WY1-WY0,A.R.wf);
    g.box(.5,.17,.1,{c:0x0c0d0e,r:.5,at:[sx*.82,4.2,CZ1+.04]});decal(D,[sx*.82,4.2,CZ1+.092],[1,0,0],[0,1,0],.46,.14,insetR(A.R.nb));
    for(const dx of[-.07,.07])g.cz(.035,.04,{c:0xeae2c0,e:.08,r:.2,at:[sx*.32+dx,4.24,CZ1+.02]},10);
    decal(D,[sx*1.22,3.62,CZ0-.006],[-1,0,0],[0,1,0],.4,.56,A.R.wfb);
    curvedDecal(D,CR,sx,1.62,4.16,5.12,.62,A.R.cdoor,8,{r:.4,m:.12},.018);
    curvedDecal(D,CR,sx,3.28,3.98,4.1,.84,A.R.win,4,{r:.3,m:.3});
    decal(D,[sx*1.516,2.62,4.1],[0,0,-sx],[0,1,0],.9,.6,A.R.num,{r:.45,m:.2});
    decal(D,[sx*1.516,2.05,5.56],[0,0,-sx],[0,1,0],.2,.3,A.R.lvr,{r:.45,m:.2})}
  /* the long hood's sides: doors and louvres, the lettering, the louvres behind the cab and the radiator intakes at the back */
  for(const sx of[-1,1]){const X=sx*(HW/2+.004);
    decal(D,[X,(DY+HT)/2,(RE+CZ0)/2],[0,0,-sx],[0,1,0],CZ0-RE,HT-DY-.02,A.R.doors,{r:.45,m:.2});
    decal(D,[X+sx*.003,2.95,-.35],[0,0,-sx],[0,1,0],4.1,.96,A.R.rail,{r:.45,m:.2});
    decal(D,[X+sx*.003,3.42,2.4],[0,0,-sx],[0,1,0],1.5,.72,A.R.lv,{r:.5,m:.2});
    decal(D,[X+sx*.003,3.42,-5.55],[0,0,-sx],[0,1,0],2.1,.9,A.R.rad,{r:.5,m:.3});
    g.box(.03,.12,.07,{c:0xc01810,e:.05,r:.3,at:[sx*(HW/2+.015),2.4,-4.3]})}   // the red reflector
  /* the hood's rear end, its headlights and number boards */
  decal(D,[0,(DY+HT)/2-.02,LZ0-.006],[-1,0,0],[0,1,0],HW-.34,HT-DY-.1,A.R.rend,{r:.4,m:.12});
  g.box(.7,.3,.12,{...Bk,at:[0,HT-.3,LZ0-.04]});for(const x of[-.16,.16]){g.cz(.1,.05,{c:0xfffbe6,e:.12,r:.1,at:[x,HT-.3,LZ0-.1]},16);F.add(torP(.11,.014,16,4),{...S,rot:[PI/2,0,0],at:[x,HT-.3,LZ0-.11]})}
  for(const sx of[-1,1]){g.box(.4,.15,.1,{c:0x0c0d0e,r:.5,at:[sx*.62,HT-.3,LZ0-.04]});decal(D,[sx*.62,HT-.3,LZ0-.092],[-1,0,0],[0,1,0],.36,.12,insetR(A.R.nb))}
  /* the nose: twin headlights stacked in a black housing, the stripes and the disc round them, louvres on its sides, a grab iron on top */
  {const zf=SZ1;g.box(.34,.56,.1,{c:0x151617,r:.5,m:.3,at:[0,2.5,zf+.04]});for(const y of[2.63,2.37]){g.cz(.11,.05,{c:0xfffbe6,e:.55,r:.1,at:[0,y,zf+.1]},16);F.add(torP(.115,.014,16,4),{...S,rot:[PI/2,0,0],at:[0,y,zf+.11]});v.lamps.push([0,y,zf+.14,.12])}
    decal(D,[0,DY+.6,zf+.006],[1,0,0],[0,1,0],NW-.02,1.16,A.R.nose,{r:.4,m:.12});
    for(const sx of[-1,1])decal(D,[sx*(NW/2+.004),2.25,6.15],[0,0,-sx],[0,1,0],.3,.36,A.R.lvr,{r:.45,m:.2});
    F.tube([-.25,NT-.1,zf-.32],[-.25,NT+.02,zf-.32],.014,.014,Wh,5);F.tube([.25,NT-.1,zf-.32],[.25,NT+.02,zf-.32],.014,.014,Wh,5);F.tube([-.25,NT+.02,zf-.32],[.25,NT+.02,zf-.32],.014,.014,Wh,5);
    g.box(.36,.05,.3,{...Rd,at:[-.45,NT+.02,6.4]});g.cyl(.08,.1,.12,12,{c:0x9a7a32,r:.3,m:.8,at:[.42,NT+.08,6.3]})}
  /* on top: the raised intake behind the cab with its lattice, the exhaust stacks, the radiator fans; engine-room
     hatches and lifting lugs */
  {const z0=1.0,z1=3.05,zc=(z0+z1)/2;g.box(1.6,.36,z1-z0,{...Gy,at:[0,HT+.16,zc]});g.box(1.66,.04,z1-z0+.06,{...Gy,at:[0,HT+.35,zc]});
    for(const sx of[-1,1])decal(D,[sx*.806,HT+.16,zc],[0,0,-sx],[0,1,0],z1-z0-.16,.28,A.R.lat);decal(D,[0,HT+.16,z1+.006],[1,0,0],[0,1,0],1.5,.28,A.R.lat)}
  for(const z of[-.85,-2.0]){g.box(.56,.1,.62,{...Gy,at:[0,HT+.04,z]});g.cyl(.15,.13,.3,14,{c:0x121314,r:.65,s:[1.9,1,1],at:[0,HT+.24,z]});g.cyl(.165,.165,.04,14,{c:0x2a2b2d,r:.6,s:[1.9,1,1],at:[0,HT+.4,z]});g.cyl(.1,.1,.02,10,{c:0x050505,r:1,s:[1.9,1,1],at:[0,HT+.42,z]})}
  for(const z of[-5.15,-6.3]){g.cyl(.6,.6,.07,28,{...Dk,at:[0,HT+.035,z]});decal(D,[0,HT+.075,z],[1,0,0],[0,0,-1],1.1,1.1,A.R.fan)}
  for(const z of[-3.9,-3.1,.2])g.box(1.5,.05,.6,{...Gy,at:[0,HT+.02,z]});
  /* walkway railings: black, along both sides and round the ends; white grab rails curving down beside the steps */
  const post=(x,z)=>g.tube([x,DY,z],[x,2.58,z],.022,.022,Rl,6);
  for(const sx of[-1,1]){const x=sx*1.48;for(const y of[2.56,2.12]){g.tube([x,y,LZ0+.12],[x,y,CZ0-.06],.02,.02,Rl,6);g.tube([x,y,CZ1+.06],[x,y,h-.9],.02,.02,Rl,6)}
    for(let z=LZ0+.12;z<CZ0;z+=1.68)post(x,z);post(x,CZ0-.06);post(x,6.6);
    for(const[zr,s]of[[h-.85,1],[-h+.85,-1]]){railP(g,[[x,2.56,zr-s*.3],[x,2.6,zr],[sx*1.52,2.25,zr+s*.08],[sx*1.53,.5,zr+s*.1]],.021,Wh);railP(g,[[sx*1.42,2.56,s*(h-.16)],[sx*1.5,2.4,s*(h-.16)],[sx*1.53,.5,s*(h-.16)]],.021,Wh)}
    for(const s of[-1,1]){const zc=s*(h-.45);for(const y of[1.08,.74,.4]){g.box(.46,.04,.5,{...Fr,at:[sx*1.27,y,zc]});g.box(.46,.02,.04,{...Y,at:[sx*1.27,y+.02,zc+s*.24]})}
      g.box(.04,1.15,.5,{...Fr,at:[sx*1.52,.95,zc]});decal(D,[sx*1.545,1.38,zc],[0,0,-sx],[0,1,0],.5,.14,A.R.chev,{r:.4,m:.2})}}
  for(const s of[-1,1]){const z=s*(h-.16);g.tube([-1.42,2.56,z],[-.55,2.56,z],.02,.02,Rl,6);g.tube([.55,2.56,z],[1.42,2.56,z],.02,.02,Rl,6);g.tube([-1.42,2.12,z],[-.55,2.12,z],.02,.02,Rl,6);g.tube([.55,2.12,z],[1.42,2.12,z],.02,.02,Rl,6);for(const x of[-.55,.55])post(x,z)}
  /* the ends: the sill with the striped plate, the pilot, the coupler; the snowplough and ditch lights at the front,
     red MU cables and air hoses at both */
  for(const s of[-1,1]){const z=s*(h-.08);g.box(3.06,.42,.16,{...Fr,at:[0,DY-.21,z]});decal(D,[0,DY-.22,z+s*.085],[s,0,0],[0,1,0],2.4,.26,A.R.chev,{r:.4,m:.2});
    g.box(2.3,.52,.1,{...Fr,rot:[s*.22,0,0],at:[0,.84,s*(h-.2)]});
    g.box(.34,.28,.5,{c:0x3a2a22,m:.5,r:.6,at:[0,1.0,s*(h+.05)]});g.box(.22,.32,.16,{c:0x3a2a22,m:.5,r:.6,at:[0,1.0,s*(h+.33)]});
    for(const sx of[-1,1]){g.box(.2,.2,.12,{...Dk,at:[sx*.95,1.3,s*(h+.02)]});railP(F,[[sx*.95,1.22,s*(h+.08)],[sx*1.0,.9,s*(h+.2)],[sx*.8,.66,s*(h+.24)],[sx*.55,.78,s*(h+.18)],[sx*.48,1.1,s*(h+.08)]],.034,{c:0xb01c12,r:.55});
      F.tube([sx*.38,1.12,s*(h+.02)],[sx*.42,.62,s*(h+.16)],.03,.03,{c:0x141414,r:.8},6);F.cz(.045,.08,{...S,at:[sx*.42,.6,s*(h+.18)]},8);
      F.tube([sx*.72,1.12,s*(h+.02)],[sx*.68,.66,s*(h+.14)],.026,.026,{c:0x141414,r:.8},6)}
    F.tube([-1.25,1.2,s*(h+.04)],[-.15,1.2,s*(h+.04)],.013,.013,S,5);F.tube([-1.25,1.2,s*(h+.04)],[-1.25,1.36,s*(h+.04)],.013,.013,S,5)}
  {const z=h-.1;for(const sx of[-1,1]){g.box(1.62,.66,.05,{c:0x1a1b1d,r:.6,m:.3,rot:[-.3,sx*.62,0],at:[sx*.66,.55,z+.3]});g.box(1.62,.06,.08,{c:0x1a1b1d,r:.6,m:.3,rot:[0,sx*.62,0],at:[sx*.66,.87,z+.22]})}
    g.box(.08,.66,.1,{c:0x1a1b1d,r:.6,m:.3,rot:[-.3,0,0],at:[0,.55,z+.76]});
    for(const sx of[-1,1]){g.box(.22,.22,.16,{...Fr,at:[sx*1.3,1.72,z+.02]});g.cz(.075,.04,{c:0xfffbe6,e:.5,r:.1,at:[sx*1.3,1.72,z+.11]},14);F.add(torP(.08,.012,14,4),{...S,rot:[PI/2,0,0],at:[sx*1.3,1.72,z+.12]});v.lamps.push([sx*1.3,1.72,z+.15,.07])}}
  couplers(v,'none');
  /* under the frame: the fuel tank between the trucks, air reservoirs along it; the trucks */
  g.add(loftP([{z:-2.75,w:2.4,h:.86,yc:.9,e:3},{z:2.75,w:2.4,h:.86,yc:.9,e:3}],32,()=>[lin(0x1b1c1e),.55,.35,0],true,true));
  for(const sx of[-1,1]){g.cz(.18,4.4,{c:0x202123,r:.45,m:.5,at:[sx*1.3,1.12,-.1]},14);for(const z of[-2.0,1.8])F.box(.04,.42,.06,{...Fr,at:[sx*1.3,1.2,z]});F.cyl(.07,.07,.1,10,{...Dk,rot:[0,0,PI/2],at:[sx*1.24,1.12,2.2]});F.box(.02,.18,.08,{c:0xd8dcd4,r:.1,at:[sx*1.22,.82,-1.2]})}
  gpTruck(v,4.72);gpTruck(v,-4.72);
  /* fine detail: the hood doors' latch handles and hinges, the lifting lugs, grab irons on the roof and by the cab door,
     gutters over the windows, the horn, bell and aerial, wipers, sand fillers, sander pipes */
  const Z=[0,.75,1.7,2.65,3.6,4.55,5.8,6.75,7.7,8.65,9.6,10.35];
  for(const sx of[-1,1]){const X=sx*(HW/2+.012);
    for(let k=0;k<Z.length-1;k++){const at=Z[k+1]-.1,z=sx>0?CZ0-at:RE+at,zh=sx>0?CZ0-Z[k]-.08:RE+Z[k]+.08;for(const y of[2.2,3.31])F.box(.025,.13,.035,{...S,at:[X+sx*.01,y,z]});for(const y of[1.78,2.62,2.88,3.78])F.box(.02,.08,.05,{...Dk,at:[X+sx*.006,y,zh]})}
    for(const z of[-6.6,-3.4,-.3,2.8])F.box(.08,.1,.05,{...Dk,at:[sx*(HW/2-.1),HT+.04,z]});
    for(const z of[-4.6,-2.6])F.tube([sx*.75,HT,z],[sx*.75,HT+.08,z],.012,.012,Wh,5),F.tube([sx*.75,HT+.08,z],[sx*.75,HT+.08,z+.4],.012,.012,Wh,5),F.tube([sx*.75,HT,z+.4],[sx*.75,HT+.08,z+.4],.012,.012,Wh,5);
    for(const z of[4.8,5.44])F.tube([sx*1.515,2.0,z],[sx*1.515,3.6,z],.014,.014,Wh,6);
    F.box(.05,.04,.74,{...Dk,at:[sx*1.47,4.2,5.12]});F.box(.05,.04,.95,{...Dk,at:[sx*1.46,4.08,4.1]});
    F.cyl(.06,.06,.05,10,{...Dk,at:[sx*.7,NT+.02,7.0]});for(const z of[-7.3,-6.0])F.cyl(.06,.06,.05,10,{...Dk,at:[sx*.7,HT+.02,z]});
    for(const zt of[4.72,-4.72])for(const s of[-1,1])F.tube([sx*1.18,DY-.36,zt+s*1.2],[sx*.72,.58,zt+s*1.5],.012,.012,Dk,5);
    const wx=sx*(WX0+WX1)/2;F.cz(.03,.05,{c:0x111214,r:.6,at:[wx,WY1+.06,CZ1+.03]},8);F.tube([wx,WY1+.06,CZ1+.04],[wx+sx*.24,WY0+.18,CZ1+.04],.01,.01,{c:0x111214,r:.6},5);F.tube([wx+sx*.2,WY0+.22,CZ1+.05],[wx+sx*.3,WY0+.08,CZ1+.05],.014,.014,{c:0x111214,r:.6},5)}
  g.box(.16,.1,.4,{...Dk,at:[-.55,CT+.01,4.0]});for(const[dz,l]of[[-.1,.34],[0,.46],[.1,.28]])g.cyl(.04,.075,l,10,{c:0x5a5c5e,r:.35,m:.7,rot:[PI/2,0,0],at:[-.55+dz,CT+.13,4.0+l/2]});
  F.tube([.62,CT-.02,4.0],[.62,CT+.55,4.0],.01,.005,{c:0x111111},5);F.box(.12,.04,.12,{...Dk,at:[.62,CT-.01,4.0]});F.box(.3,.06,.2,{...Dk,at:[.1,CT+.01,3.9]});
  v.cab=[-.95,3.42,4.3];v.kind='gp9';return v}

/* ---------- EMD F7A (1949-53) in the Santa Fe's "Warbonnet", from photos of ATSF 315 and of an A-B-B set: the bulldog
   nose of EMD's F units, the two flat windshield panes over it, the upper headlight on the nose top and the lower one
   in the nose door; red over the nose, the cab and its roof, sweeping back along the sides in a rounded "bonnet" that
   comes down into a red stripe along the bottom of the body, lined in yellow; silver behind it and on the roof. On the
   nose: a yellow stripe down from the upper headlight round the lower one to the yellow "cigar band" with SANTA FE and
   the cross in a circle, three yellow stripes running from it round the nose's sides and back along the body. The
   number boards on the nose's shoulders, red and white class lamps at its corners, grab irons, the red five-chime horn
   on the cab roof; the chicken-wire grilles high along the sides, portholes, the cab door, four radiator fans and the
   dynamic brake fan on the roof, two exhaust stacks; a silver pilot and trucks, Blomberg B trucks. ---------- */
const F7={len:15.44,BOT:1.25,TOP:4.5,Wd:3.2,zA:7.5,zF:3.3,zE:.2,YS:2.28,RD:0xe63a3a,YL:0xf8c81c,SV:0xb6bbbf,BK:0x121314,
  sm:t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},
  /* the roof line: the cab roof easing down to the windshield, the windshield's rake, the nose top falling gently,
     then rolling over into the front */
  top(z){if(z<=3.95)return 4.5;if(z<=4.45){const s=(z-3.95)/.5;return 4.5-.18*s*s}if(z<=5.0)return 4.32-.7*(z-4.45)/.55;if(z<=6.5)return 3.62-.24*(z-5.0)/1.5;
    const s=Math.min(1,(z-6.5)/(F7.zA-6.5));return 1.4+1.98*Math.sqrt(Math.max(0,1-s*s*s))},
  w:z=>z<=6.2?F7.Wd:F7.Wd-2*(1.7-Math.sqrt(Math.max(0,2.89-(z-6.2)**2))),
  round(z){return .2+.25*this.sm((z-5.4)/1.6)},
  /* the bonnet's rear edge: a quarter ellipse from the stripe (zE) up to the roof (zF) */
  split(z){if(z<=F7.zE)return F7.YS;const u=(F7.zF-z)/(F7.zF-F7.zE);return F7.YS+(F7.TOP+.05-F7.YS)*Math.sqrt(Math.max(0,1-u*u))}};
const f7Ring=z=>z<=3.9?{z,w:F7.Wd,bot:F7.BOT,top:F7.TOP,shape:'c43',round:.2}:{z,w:F7.w(z),bot:F7.BOT,top:F7.top(z),shape:'c43',round:F7.round(z)};
/* is (x,y) inside the ring? (the loft's own mapping, as ringTopY) */
function inRing(rg,x,y){const H=rg.top-rg.bot,cy=rg.bot+.45*H,nx=x/(rg.w/2),ny=(y-cy)/H,th=Math.atan2(ny,nx);let r=rayR(SHAPES[rg.shape],th);if(rg.round)r=lerp(r,rayR(SHAPES.round,th),rg.round);return Math.hypot(nx,ny)<=r}
/* where the nose's surface is at (x,y), looking back along the track */
function f7NoseZ(x,y){let a=4.6,b=F7.zA+.001;if(!inRing(f7Ring(a),x,y))return null;for(let k=0;k<30;k++){const m=(a+b)/2;if(inRing(f7Ring(m),x,y))a=m;else b=m}return a}
/* a decal on the nose's front, laid by height (rows even in y, columns even in x) */
function faceDecal(D,xa,xb,ya,yb,R,lift=.03,NU=24,NV=24,o={r:.38,m:.12}){const p=[],u=[],i=[];
  for(let a=0;a<=NV;a++){const y=yb+(ya-yb)*a/NV;for(let b=0;b<=NU;b++){const x=xa+(xb-xa)*b/NU,z=f7NoseZ(x,y);p.push(x,y,(z===null?F7.zA:z)+lift);u.push(R[0]+(R[2]-R[0])*b/NU,R[3]-(R[3]-R[1])*a/NV)}}
  for(let a=0;a<NV;a++)for(let b=0;b<NU;b++){const k=a*(NU+1)+b;if(xa>xb)i.push(k,k+1,k+NU+1,k+1,k+NU+2,k+NU+1);else i.push(k,k+NU+1,k+1,k+1,k+NU+1,k+NU+2)}
  D.add({p,n:computeNormals(p,i),u,i},Object.assign({c:[1,1,1]},o))}
/* the ATSF cross in a circle */
function atsfCross(x,cx,cy,r,col,bg){x.fillStyle=col;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.fillStyle=bg;x.beginPath();x.arc(cx,cy,r*.8,0,7);x.fill();x.fillStyle=col;
  x.fillRect(cx-r*.8,cy-r*.13,r*1.6,r*.26);x.fillRect(cx-r*.13,cy-r*.8,r*.26,r*1.6);x.fillStyle=bg;x.fillRect(cx-r*.42,cy-r*.42,r*.84,r*.84);x.fillStyle=col;x.fillRect(cx-r*.13,cy-r*.42,r*.26,r*.84);x.fillRect(cx-r*.42,cy-r*.13,r*.84,r*.26)}
const F7_ATLAS=()=>{const rd=linCss(F7.RD),yl=linCss(F7.YL),sv=linCss(F7.SV),bk='#111213';
  const glass=(x,a,b,w,h,r)=>{x.fillStyle='#0b0d0f';rrect(x,a,b,w,h,r);x.fill();const gr=x.createLinearGradient(a,b,a+w*.7,b+h);gr.addColorStop(0,'#46586a');gr.addColorStop(.5,'#151d24');gr.addColorStop(1,'#202a32');x.fillStyle=gr;rrect(x,a+4,b+4,w-8,h-8,Math.max(1,r-4));x.fill();
    x.fillStyle='rgba(255,255,255,.13)';x.beginPath();x.moveTo(a+w*.15,b+6);x.lineTo(a+w*.3,b+6);x.lineTo(a+w*.12,b+h-6);x.lineTo(a+w*.05,b+h-6);x.fill()};
  return atlas({
  /* the nose's front by height (x -1.0..1.0 over y 1.4..3.3): the yellow stripe with its black pinstripes from the
     top down round the lower headlight to the cigar band; the band's lens of yellow outlined in black, SANTA FE and the
     cross; the three stripes running out to the sides */
  face:[512,486,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);const X=v=>(v+1)/2*w,Y=v=>(3.3-v)/1.9*h;
    const sY=v=>Y(v);
    for(const[y0,y1]of[[2.2,2.28],[2.06,2.14],[1.92,2.0]]){x.fillStyle=yl;x.fillRect(0,Y(y1),w,Y(y0)-Y(y1))}
    x.fillStyle=yl;x.fillRect(X(-.31),0,X(.31)-X(-.31),Y(2.3));x.fillStyle=bk;for(const v of[-.1,.1])x.fillRect(X(v)-2,Y(3.05),4,Y(2.3)-Y(3.05));
    x.fillStyle=yl;x.beginPath();x.arc(X(0),Y(2.75),(X(.24)-X(0)),0,7);x.fill();x.strokeStyle=bk;x.lineWidth=4;x.beginPath();x.arc(X(0),Y(2.75),(X(.24)-X(0)),0,7);x.stroke();
    /* the cigar band */
    const bx0=X(-.93),bx1=X(.93),byT=Y(2.48),byB=Y(1.78),cx=(bx0+bx1)/2,cy=(byT+byB)/2;
    x.fillStyle=bk;x.beginPath();x.ellipse(cx,cy,(bx1-bx0)/2+5,(byB-byT)/2+5,0,0,7);x.fill();x.fillStyle=yl;x.beginPath();x.ellipse(cx,cy,(bx1-bx0)/2,(byB-byT)/2,0,0,7);x.fill();
    x.fillStyle=rd;x.beginPath();x.ellipse(cx,cy,(bx1-bx0)/2*.9,(byB-byT)/2*.72,0,0,7);x.fill();x.fillStyle=yl;x.beginPath();x.ellipse(cx,cy,(bx1-bx0)/2*.86,(byB-byT)/2*.62,0,0,7);x.fill();
    x.fillStyle=bk;x.font=`700 ${Math.round((byB-byT)*.34)}px "DejaVu Serif", Georgia, serif`;x.textAlign='center';x.textBaseline='middle';const L='SANTA FE'.split('');
    for(let k=0;k<L.length;k++)if(L[k]!==' ')x.fillText(L[k],cx+(k-(L.length-1)/2)*(bx1-bx0)*.095,cy+(byB-byT)*.1);
    atsfCross(x,cx,cy-(byB-byT)*.26,(byB-byT)*.11,bk,yl);
    x.fillStyle=yl;x.fillRect(X(-.22),Y(1.62),X(.22)-X(-.22),Y(1.55)-Y(1.62));x.fillStyle=bk;for(const v of[-.08,.08])x.fillRect(X(v)-2,Y(1.62),4,Y(1.55)-Y(1.62))}],
  /* the nose top (z 5.05..7.0, x -.5..5): the stripe and the yellow round the upper headlight */
  top:[256,512,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);const X=v=>(v+.5)*w,Z=z=>(7.0-z)/1.95*h;x.fillStyle=yl;x.fillRect(X(-.31),0,X(.31)-X(-.31),h);
    x.beginPath();x.arc(X(0),Z(5.32),X(.33)-X(0),0,7);x.fill();x.fillStyle=bk;for(const v of[-.1,.1])x.fillRect(X(v)-2,0,4,Z(5.62));x.strokeStyle=bk;x.lineWidth=4;x.beginPath();x.arc(X(0),Z(5.32),X(.33)-X(0),.4,2.74);x.stroke()}],
  ws:[192,128,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);glass(x,6,8,w-12,h-16,22)}],
  cw:[128,112,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);x.fillStyle='#c9cdd1';rrect(x,4,6,w-8,h-12,14);x.fill();glass(x,10,12,w-20,h-24,10);x.fillStyle='#c9cdd1';x.fillRect(w/2-3,12,6,h-24)}],
  door:[96,256,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);x.strokeStyle='#5a0d0d';x.lineWidth=4;x.strokeRect(6,4,w-12,h-8);glass(x,18,16,w-36,h*.36,12);x.fillStyle='#c9cdd1';x.fillRect(w-26,h*.56,8,26)}],
  phr:[96,96,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);x.fillStyle='#c9cdd1';x.beginPath();x.arc(48,48,40,0,7);x.fill();x.fillStyle='#0b0d0f';x.beginPath();x.arc(48,48,32,0,7);x.fill();x.fillStyle='rgba(255,255,255,.14)';x.beginPath();x.arc(40,40,12,0,7);x.fill()}],
  phs:[96,96,(x,w,h)=>{x.fillStyle=sv;x.fillRect(0,0,w,h);x.fillStyle='#d4d8dc';x.beginPath();x.arc(48,48,40,0,7);x.fill();x.fillStyle='#0b0d0f';x.beginPath();x.arc(48,48,32,0,7);x.fill();x.fillStyle='rgba(255,255,255,.14)';x.beginPath();x.arc(40,40,12,0,7);x.fill()}],
  /* the chicken-wire grilles high along the side: five panels in frames */
  grl:[1024,96,(x,w,h)=>{x.fillStyle=sv;x.fillRect(0,0,w,h);const n=5,pw=w/n;for(let k=0;k<n;k++){const a=k*pw+8;x.fillStyle='#8d9296';x.fillRect(a,6,pw-16,h-12);x.fillStyle='#1d2124';x.fillRect(a+5,11,pw-26,h-22);
      x.strokeStyle='#6c7276';x.lineWidth=1.6;for(let t=-h;t<pw;t+=7){x.beginPath();x.moveTo(a+5+t,11);x.lineTo(a+5+t+h-22,h-11);x.stroke();x.beginPath();x.moveTo(a+5+t+h-22,11);x.lineTo(a+5+t,h-11);x.stroke()}x.fillStyle=sv;x.fillRect(a+pw-21,6,8,h-12)}}],
  nb:[160,56,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);x.fillStyle='#f2f0e6';x.font='700 40px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('315',w/2,h*.54);x.strokeStyle='#3a3c3f';x.lineWidth=4;x.strokeRect(2,2,w-4,h-4)}],
  fan:[128,128,(x,w,h)=>{x.fillStyle='#2a2e32';x.fillRect(0,0,w,h);x.strokeStyle='#8a9096';x.lineWidth=3;for(let r=10;r<62;r+=9){x.beginPath();x.arc(64,64,r,0,6.3);x.stroke()}for(let a=0;a<6.28;a+=.63){x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}}],
  /* small lettering on the red under the cab window */
  let:[256,48,(x,w,h)=>{x.fillStyle=rd;x.fillRect(0,0,w,h);x.fillStyle=yl;x.font='700 26px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('315',w/2,h/2)}]})};
/* the pilot: rows round the nose's plan just under the anti-climber, each lower row pushed out ahead, silver with dark
   grooves, a slot for the coupler */
function f7Pilot(g){const{zA}=F7,yT=1.3,yB=.18,ext=.32;
  const out=[];for(let z=6.0;z<zA;z+=.1)out.push([F7.w(z)/2+.03,z]);out.push([F7.w(zA)/2+.03,zA]);
  const pl=[];for(const q of out)pl.push([-q[0],q[1]]);pl.push([0,zA+.04]);for(let k=out.length-1;k>=0;k--)pl.push(out[k]);
  const nrm=pl.map((q,k)=>{const a=pl[Math.max(0,k-1)],b=pl[Math.min(pl.length-1,k+1)];const tx=b[0]-a[0],tz=b[1]-a[1],l=Math.hypot(tx,tz)||1;return[-tz/l,tx/l]});
  const vs=[0,.08,.12,.3,.34,.52,.56,.74,.78,1],dark=[1,3,5,7],p=[],S=lin(0xc4c8cc),K=lin(0x6f7478);
  for(let a=0;a<vs.length;a++){const v=vs[a],y=yT+(yB-yT)*v;for(let k=0;k<pl.length;k++){const n=nrm[k],fwd=Math.max(0,n[1]);const d=v*.08,dz=v*ext*(.25+.75*Math.pow(fwd,.8));p.push(pl[k][0]+n[0]*d,y,pl[k][1]+n[1]*d+dz)}}
  const N=pl.length,P=[],C=[],M=[],I=[];for(let a=0;a<vs.length-1;a++){const isD=dark.includes(a);for(let k=0;k<N-1;k++){const q=a*N+k,base=P.length/3;for(const j of[q,q+1,q+N+1,q+N]){P.push(p[j*3],p[j*3+1],p[j*3+2]);C.push(...(isD?K:S));M.push(.35,.5,0)}I.push(base,base+3,base+1,base+1,base+3,base+2)}}
  g.add({p:P,c:C,m:M,n:computeNormals(P,I),i:I},{})}
function buildF7(){const{len,BOT,TOP,Wd,zA,zF,zE,YS,RD,YL,SV}=F7,h=len/2,v=newV(len,4.57),g=v.g,D=v.dc,F=v.fg;const A=F7_ATLAS();v.atlas=A.tex;
  const rd=lin(RD),sv=lin(SV),Rd={c:RD,r:.34,m:.12},Sv={c:SV,r:.32,m:.7},Ss={c:0xc8ccd0,r:.22,m:.85},Dk={c:0x26292c,r:.6,m:.35};
  /* the body: silver behind zF, red ahead (the cab, its roof and the nose) */
  const zs=[-h+.05,-h+.4];for(let k=0;k<=8;k++)zs.push(-h+.4+(zF-.001+h-.4)*k/8);zs.push(zF+.001);for(let z=zF+.1;z<3.9;z+=.2)zs.push(z);for(let z=3.9;z<6.5;z+=.05)zs.push(z);for(let z=6.5;z<zA-.0001;z+=.025)zs.push(z);zs.push(zA);
  const rings=[...new Set(zs.map(z=>+z.toFixed(4)))].sort((a,b)=>a-b).map(f7Ring);
  g.add(profLoftP(rings,72,(q,rg)=>q[1]<BOT+.06?[lin(0x1a1b1d),.6,.3,0]:rg.z>zF?[rd,.34,.12,0]:[sv,.32,.7,0],true,true));
  /* the bonnet: red under its rounded rear edge, lined in yellow, carried back as the stripe along the bottom; then the
     three yellow stripes from the nose back to where the edge comes down */
  const bz=[-h+.05,-h+.4];for(let z=-h+.4;z<zE;z+=1.2)bz.push(z);for(let z=zE;z<=zF+1e-6;z+=.06)bz.push(z);
  const brings=[...new Set(bz.map(z=>+z.toFixed(4)))].sort((a,b)=>a-b).map(z=>({...f7Ring(z),z}));
  g.add(lowerSkin(brings,rg=>Math.min(F7.split(rg.z),TOP+.2),RD,YL,.07,{r:.34,m:.12,M:28,off:.012}));
  const sr=rings.filter(rg=>rg.z>=zE&&rg.top>1.5);const srz=[...new Set([...bz.filter(z=>z>=zE),...sr.map(r=>r.z)].map(z=>+z.toFixed(4)))].sort((a,b)=>a-b).map(f7Ring);
  for(const[y,off]of[[2.28,.016],[2.14,.02],[2.0,.024]])g.add(lowerSkin(srz,()=>y,RD,YL,.08,{r:.34,m:.12,M:28,off}));
  /* the nose's front and top: the stripes, the headlights' yellow, the cigar band */
  faceDecal(D,-1.0,1.0,1.4,3.3,A.R.face,.035,40,40);
  surfDecal(D,f7Ring,5.05,7.0,-.5,.5,A.R.top,.03,10,24,{r:.34,m:.12});
  /* the windshield: two flat panes, the centre post between them */
  surfDecal(D,f7Ring,4.46,4.99,.07,1.25,A.R.ws,.02,10,8,{r:.08,m:.25});surfDecal(D,f7Ring,4.46,4.99,-1.25,-.07,A.R.ws,.02,10,8,{r:.08,m:.25});
  g.box(.12,.07,.74,{...Rd,rot:[-.9,0,0],at:[0,F7.top(4.72)+.03,4.72]});
  /* the cab's sides: the side window behind the windshield, the door, a porthole, the number boards on the nose's
     shoulders; the grilles and a porthole on the silver */
  const RG={w:Wd,bot:BOT,top:TOP,shape:'c43',round:.2};
  for(const sx of[-1,1]){curvedDecal(D,RG,sx,3.55,4.12,4.22,.62,A.R.cw,4,{r:.3,m:.12},.016);
    curvedDecal(D,RG,sx,2.38,4.06,3.2,.62,A.R.door,6,{r:.34,m:.12},.03);
    curvedDecal(D,RG,sx,3.0,3.42,1.55,.42,A.R.phr,3,{r:.34,m:.12},.03);curvedDecal(D,RG,sx,3.0,3.42,-2.6,.42,A.R.phs,3,{r:.32,m:.7},.012);
    curvedDecal(D,RG,sx,3.5,4.05,-3.35,6.6,A.R.grl,4,{r:.32,m:.6},.012);
    {const xb=sx*(F7.w(5.3)/2+.02),n=[sx*Math.cos(.35),0,Math.sin(.35)];g.box(.12,.2,.5,{c:0x111213,r:.5,rot:[0,-sx*.35,0],at:[xb,3.05,5.3]});decal(D,[xb+n[0]*.062,3.05,5.3+n[2]*.062],[n[2],0,-n[0]],[0,1,0],.44,.15,insetR(A.R.nb),{r:.4,m:.1})}
    /* the steps up to the cab door, recessed in the side, and grab irons beside it */
    for(let k=0;k<4;k++)g.box(.3,.04,.5,{c:0x2a2c2f,r:.6,at:[sx*(Wd/2-.18),.55+k*.42,3.2]});for(const z of[2.86,3.54])F.tube([sx*(Wd/2+.05),1.5,z],[sx*(Wd/2+.05),3.6,z],.016,.016,Ss,6);
    /* the class lamps at the nose's corners, red over white */
    const lx=sx*.98,lz=f7NoseZ(lx*.97,2.05)||7.1;g.cz(.09,.08,{c:0x1a1a1a,r:.5,at:[lx,2.05,lz]},12);F.add(sphP(.06,10,6),{c:0xfff3d8,e:.4,r:.2,at:[lx,2.05,lz+.05]});
    const lz2=f7NoseZ(lx*.97,2.38)||7.0;F.add(sphP(.05,10,6),{c:0xd8201a,e:.35,r:.2,at:[lx,2.38,lz2+.04]});
    /* grab irons on the nose either side of the lower headlight */
    const gz0=f7NoseZ(sx*.4,2.5),gz1=f7NoseZ(sx*.4,3.05);if(gz0&&gz1){F.tube([sx*.4,2.5,gz0+.08],[sx*.4,3.05,gz1+.08],.016,.016,Ss,6);F.tube([sx*.4,2.5,gz0],[sx*.4,2.5,gz0+.08],.016,.016,Ss,5);F.tube([sx*.4,3.05,gz1],[sx*.4,3.05,gz1+.08],.016,.016,Ss,5)}}
  /* the headlights: the upper in its housing on the nose top, the lower in the nose door */
  {const zU=5.32,yU=F7.top(zU)+.08;g.cz(.17,.34,{...Rd,at:[0,yU,zU]},24);g.cz(.19,.04,{...Ss,at:[0,yU,zU+.18]},24);g.cz(.14,.03,{c:0xfffbe6,e:.5,r:.1,at:[0,yU,zU+.2]},24);v.lamps.push([0,yU,zU+.23,.14]);
    const yL=2.75,zL=f7NoseZ(0,yL);g.cz(.17,.04,{...Ss,at:[0,yL,zL+.03]},20);g.cz(.13,.03,{c:0xfffbe6,e:.5,r:.1,at:[0,yL,zL+.05]},20);v.lamps.push([0,yL,zL+.08,.13])}
  /* the red five-chime horn on the cab roof, the radio aerial */
  g.box(.3,.08,.3,{...Dk,at:[0,TOP+.03,4.0]});for(let k=0;k<5;k++){const a=-.9+k*.45;g.cyl(.035,.075,.32+.06*(k%2),10,{...Rd,rot:[PI/2-.15,0,a*.25],at:[Math.sin(a)*.14,TOP+.2,4.08+Math.cos(a)*.06]})}
  g.cyl(.02,.02,.2,6,{...Dk,at:[0,TOP+.12,4.0]});F.tube([.5,TOP,3.6],[.5,TOP+.35,3.6],.008,.005,{c:0x111111},5);
  /* the roof: four radiator fans at the back, the dynamic brake fan, two exhaust stacks, hatches */
  for(const z of[-6.55,-5.45,-4.35,-3.25]){g.cyl(.5,.5,.08,22,{...Dk,at:[0,TOP-.0,z]});decal(D,[0,TOP+.045,z],[1,0,0],[0,0,-1],.94,.94,A.R.fan)}
  g.cyl(.55,.55,.1,22,{...Dk,at:[0,TOP,-.2]});decal(D,[0,TOP+.055,-.2],[1,0,0],[0,0,-1],1.04,1.04,A.R.fan);
  for(const z of[-1.6,-2.3]){g.cyl(.14,.12,.35,12,{c:0x161718,r:.7,at:[0,TOP+.15,z]});F.cyl(.17,.17,.03,12,{...Dk,at:[0,TOP+.01,z]})}
  for(let z=-h+1.0;z<zF;z+=1.1)F.box(1.8,.012,.025,{c:0x8f9498,r:.4,m:.6,at:[0,TOP+.004,z]});
  /* the rear end: the diaphragm and door, the end railing's grabs */
  g.box(1.3,2.4,.25,{c:0x1b1b1b,r:.9,at:[0,2.5,-h-.05]});for(const sx of[-1,1])F.tube([sx*.8,1.6,-h-.02],[sx*.8,3.6,-h-.02],.016,.016,Ss,6);
  /* the anti-climber round the nose's foot and the pilot under it; the coupler in its slot */
  for(let r=0;r<2;r++){const y=1.3+r*.08;let pv=null;for(let z=5.8;z<=zA+1e-6;z+=.08){const p=[F7.w(z)/2+.035,y,z];if(pv)for(const sx of[-1,1])g.tube([sx*pv[0],pv[1],pv[2]],[sx*p[0],p[1],p[2]],.025,.025,Ss,6);pv=p}g.tube([-pv[0],y,zA+.03],[pv[0],y,zA+.03],.025,.025,Ss,6)}
  f7Pilot(g);g.box(.34,.26,.5,{c:0x2b2b2b,m:.5,r:.5,at:[0,.85,zA+.1]});g.box(.22,.3,.16,{c:0x2b2b2b,m:.5,r:.5,at:[0,.85,zA+.38]});
  for(const sx of[-1,1]){F.tube([sx*.45,1.05,zA+.12],[sx*.5,.55,zA+.3],.028,.028,{c:0x141414,r:.8},6);F.cz(.04,.08,{...Ss,at:[sx*.5,.53,zA+.32]},8)}
  /* underneath: the frame, the silver fuel tank, the battery boxes and air reservoirs */
  g.box(Wd-.3,.2,len-1.4,{c:0x161718,r:.6,m:.3,at:[0,1.12,-.2]});
  g.add(loftP([{z:-2.7,w:2.5,h:.72,yc:.95,e:3},{z:2.4,w:2.5,h:.72,yc:.95,e:3}],32,()=>[lin(0xaeb3b7),.35,.65,0],true,true));
  for(const sx of[-1,1]){g.cz(.17,3.6,{c:0x9ea3a7,r:.4,m:.6,at:[sx*1.3,1.0,-.15]},14);for(const z of[-1.6,1.3])F.box(.04,.4,.06,{...Dk,at:[sx*1.3,1.05,z]});F.box(.36,.4,1.0,{c:0x2a2c2f,r:.6,at:[sx*1.2,1.0,-6.2]})}
  gpTruck(v,4.57,{c:0x8f9498,r:.45,m:.55},{c:0x9ea3a7,r:.45,m:.55});gpTruck(v,-4.57,{c:0x8f9498,r:.45,m:.55},{c:0x9ea3a7,r:.45,m:.55});
  couplers(v,'none');
  const it=v.it;it.box(2.9,.06,2.0,{c:0x6a7570,r:.8,at:[0,2.62,4.0]});it.box(2.9,.7,.2,{c:0x8a948e,r:.7,at:[0,3.25,4.95]});
  v.cab=[-.62,3.82,4.15];v.kind='f7';v.smoke=[0,TOP+.3,-1.95];return v}
/* the Santa Fe's streamlined stainless cars (Budd): fluted sides below and above the window band, "SANTA FE" on the
   letterboard, fluted skirts, the roof in plain stainless; four-wheel trucks */
const ATSFC_ATLAS=()=>{const ss='#80858a',sd='#565a5f';const flutes=(x,w,h,n)=>{x.fillStyle=ss;x.fillRect(0,0,w,h);for(let k=0;k<n;k++){const y=(k+.5)*h/n;x.fillStyle=sd;x.fillRect(0,y-1.5,w,2);x.fillStyle='#989da1';x.fillRect(0,y+.5,w,1.5)}};
  return atlas({
  low:[1024,96,(x,w,h)=>flutes(x,w,h,12)],up:[1024,48,(x,w,h)=>flutes(x,w,h,5)],
  win:[1024,96,(x,w,h)=>{x.fillStyle=ss;x.fillRect(0,0,w,h);const n=12;for(let k=0;k<n;k++){const a=k*w/n+8,ww=w/n-16;x.fillStyle='#7c8185';rrect(x,a,8,ww,h-16,10);x.fill();x.fillStyle='#10161b';rrect(x,a+4,12,ww-8,h-24,8);x.fill();x.fillStyle='rgba(255,255,255,.12)';x.fillRect(a+12,16,8,h-32)}}],
  name:[512,48,(x,w,h)=>{x.fillStyle=ss;x.fillRect(0,0,w,h);x.fillStyle='#16181a';x.font='700 34px "DejaVu Serif", Georgia, serif';x.textAlign='center';x.textBaseline='middle';const L='SANTA FE'.split('');for(let k=0;k<L.length;k++)if(L[k]!==' ')x.fillText(L[k],w*(.06+.88*k/(L.length-1)),h/2+2)}],
  door:[96,224,(x,w,h)=>{x.fillStyle=ss;x.fillRect(0,0,w,h);x.strokeStyle='#6d7276';x.lineWidth=4;x.strokeRect(6,4,w-12,h-8);x.fillStyle='#10161b';rrect(x,22,22,w-44,h*.3,10);x.fill();x.fillStyle='#8a8f93';x.fillRect(w-26,h*.55,6,22)}]})};
function atsfCoach(idx){const len=21.5,h=len/2,v=newV(len,7.6),g=v.g,D=v.dc;const A=ATSFC_ATLAS();v.atlas=A.tex;
  const BOT=1.1,TOP=4.5,Wd=3.1,ss=lin(0x9a9fa4),dk=lin(0x232528);
  const rings=[];for(const z of[-h+.05,-h+.5,0,h-.5,h-.05])rings.push({z,w:Wd,bot:BOT,top:TOP,shape:'coach'});
  g.add(profLoftP(rings,56,q=>q[1]<BOT+.08?[dk,.6,.2,0]:[ss,.36,.55,0],true,true));
  const b0=-h+1.6,b1=h-1.6;
  for(const sx of[-1,1]){curvedDecal(D,rings[2],sx,1.15,2.5,0,b1-b0,A.R.low,3,{r:.36,m:.5});curvedDecal(D,rings[2],sx,2.55,3.4,0,b1-b0,A.R.win,3,{r:.36,m:.45});
    curvedDecal(D,rings[2],sx,3.45,3.8,0,b1-b0,A.R.up,2,{r:.36,m:.5});if(idx%2===0)curvedDecal(D,rings[2],sx,3.83,4.04,0,5.0,A.R.name,1,{r:.36,m:.5});
    for(const zc of[-h+.85,h-.85]){curvedDecal(D,rings[2],sx,1.2,3.7,zc,.72,A.R.door,4,{r:.36,m:.5});for(let k=0;k<3;k++)g.box(.5,.05,.4,{c:0x2a2c2f,r:.6,at:[sx*1.35,.45+k*.25,zc]})}
    g.box(.02,.3,b1-b0,{c:0x9ea3a8,r:.36,m:.5,at:[sx*(Wd/2-.04),.95,0]})}
  for(const s of[1,-1])g.box(1.3,2.6,.25,{c:0x1b1b1b,r:.9,at:[0,2.6,s*(h+.05)]});
  g.box(2.4,.4,len-7,{c:0x26282b,r:.7,at:[0,.85,0]});for(const sx of[-1,1])g.cz(.2,3.0,{c:0x2a2c2f,r:.6,at:[sx*.7,.75,-1.5]},12);
  bogie(v,7.6,2.6,.46);bogie(v,-7.6,2.6,.46);wheels(v,[7.6-1.3,7.6+1.3,-7.6-1.3,-7.6+1.3],.46,0,false);couplers(v,'none');v.kind='coach';return v}

/* ---------- Alsthom TGV Sud-Est (1981), from photos of sets 16, 82 and others in the original orange: a power car at
   each end and articulated trailers between, sharing a bogie at each joint. The power car's long nose falls gently
   from the raked windscreen to a rounded brow over the front, the two lozenge headlights either side of a little
   grille just above the crease, under it the bumper band with "SNCF" on its dark grille; the windscreen's two panes
   and the side windows in black under the light grey visor that runs back as the roof; a white stripe along the
   side; the cab door with its number; behind it the big grey panel with "TGV"; the roof fairing and two single-arm
   pantographs. ---------- */
const TGV={OR:0xf49a3c,GY:0xb9c0c7,WH:0xf2f2ee,BD:0x7f868d,len:22.15,TOP:4.0,Wd:2.81,NOSE:7.2,
  P:pchip([[0,1.42],[.08,1.5],[.2,1.62],[.4,1.8],[1.0,2.05],[2.0,2.35],[3.0,2.6],[3.9,2.82],[5.0,3.5],[5.5,3.78],[6.2,3.96],[6.8,4.0],[7.2,4.0]]),
  B:pchip([[0,.55],[.4,.56],[1.4,.62],[2.4,1.0],[7.2,1.0]]),
  W:pchip([[0,2.52],[.15,2.66],[.5,2.75],[1.2,2.79],[2.5,2.81],[7.2,2.81]]),
  R:pchip([[0,.38],[.4,.34],[1.2,.28],[2.5,.22],[7.2,.22]])};
const TGV_ATLAS=()=>{const or=linCss(TGV.OR),bd=linCss(TGV.BD),wh=linCss(TGV.WH),bk='#0d0f11';
  const glass=(x,a,b,w,h,r)=>{x.fillStyle=bk;rrect(x,a,b,w,h,r);x.fill();const gr=x.createLinearGradient(a,b,a+w*.6,b+h);gr.addColorStop(0,'#4a5b6b');gr.addColorStop(.5,'#141b22');gr.addColorStop(1,'#1e2830');x.fillStyle=gr;rrect(x,a+5,b+5,w-10,h-10,Math.max(1,r-4));x.fill();
    x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.moveTo(a+w*.12,b+7);x.lineTo(a+w*.24,b+7);x.lineTo(a+w*.1,b+h-7);x.lineTo(a+w*.04,b+h-7);x.fill()};
  return atlas({
  /* the windscreen (x -1.15..1.15 over d 3.95..4.95): two panes in a black frame, a thin bar between */
  ws:[512,224,(x,w,h)=>{x.fillStyle=or;x.fillRect(0,0,w,h);x.fillStyle=bk;rrect(x,4,6,w-8,h-12,18);x.fill();glass(x,12,14,w/2-16,h-28,12);glass(x,w/2+4,14,w/2-16,h-28,12)}],
  /* the headlights on the brow (x -1.15..1.15, d .12..0.55): two lozenge lenses, the little grille between */
  lamps:[512,128,(x,w,h)=>{x.fillStyle=or;x.fillRect(0,0,w,h);const X=v=>(v+1.15)/2.3*w;
    for(const s of[-1,1]){const a=X(s*.22),b=X(s*.98),l=Math.min(a,b),r=Math.max(a,b);x.fillStyle='#22262a';x.beginPath();x.moveTo(l+10,h*.18);x.lineTo(r-4,h*.18);x.quadraticCurveTo(r+6,h*.5,r-4,h*.82);x.lineTo(l+10,h*.82);x.quadraticCurveTo(l-6,h*.5,l+10,h*.18);x.fill();
      x.fillStyle='#d8dde2';x.beginPath();x.moveTo(l+14,h*.24);x.lineTo(r-8,h*.24);x.quadraticCurveTo(r,h*.5,r-8,h*.76);x.lineTo(l+14,h*.76);x.quadraticCurveTo(l+2,h*.5,l+14,h*.24);x.fill()}
    x.fillStyle='#3a2e22';x.fillRect(X(-.18),h*.22,X(.18)-X(-.18),h*.56);x.fillStyle=or;for(let k=0;k<7;k++)x.fillRect(X(-.16)+k*(X(.16)-X(-.16))/7,h*.26,5,h*.48)}],
  /* the dark grille across the bumper with SNCF */
  sncf:[512,112,(x,w,h)=>{x.fillStyle='#3e4246';rrect(x,0,0,w,h,10);x.fill();for(let k=0;k<6;k++){x.fillStyle='#24272a';x.fillRect(10,10+k*16,w-20,8)}
    x.fillStyle='#c9ced2';x.font='italic 900 78px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SNCF',w/2,h*.56)}],
  /* the cab door: its outline, the number, a handle */
  door:[128,320,(x,w,h)=>{x.fillStyle=or;x.fillRect(0,0,w,h);x.strokeStyle='#8a4a12';x.lineWidth=3;x.beginPath();x.moveTo(14,h-8);x.lineTo(14,30);x.quadraticCurveTo(14,8,40,8);x.lineTo(w-14,8);x.lineTo(w-14,h-8);x.stroke();
    x.fillStyle='#ffffff';x.font='700 44px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.fillText('82',w/2+6,h*.33);x.fillStyle='#8a4a12';x.fillRect(w-34,h*.46,10,30)}],
  /* the big grey panel along the power car's side, edged in white */
  gp:[1024,128,(x,w,h)=>{x.fillStyle=or;x.fillRect(0,0,w,h);x.fillStyle=wh;rrect(x,2,2,w-4,h-4,8);x.fill();x.fillStyle=bd;rrect(x,7,7,w-14,h-14,6);x.fill();x.fillStyle='rgba(255,255,255,.06)';for(let k=0;k<w;k+=64)x.fillRect(k,8,2,h-16)}],
  tgv:[256,128,(x,w,h)=>{x.fillStyle=bd;x.fillRect(0,0,w,h);x.fillStyle='#f4f4f0';x.font='italic 900 88px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('TGV',w/2,h/2+4)}],
  /* the roof fairing's grilles */
  grl:[512,64,(x,w,h)=>{x.fillStyle='#5e646a';x.fillRect(0,0,w,h);for(let k=6;k<w-6;k+=9){x.fillStyle='#1e2124';x.fillRect(k,8,5,h-16)}}],
  num:[192,40,(x,w,h)=>{x.fillStyle=or;x.fillRect(0,0,w,h);x.fillStyle='#5a3410';x.font='600 15px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('TGV 23164',w/2,h*.32);x.fillText('PSE  ·  SNCF',w/2,h*.75)}]})};
function tgvPowerCar(joint){const{TOP,Wd,NOSE,len}=TGV,h=len/2,v=newV(len,7.0),g=v.g,G=v.gl,D=v.dc,F=v.fg;const A=TGV_ATLAS();v.atlas=A.tex;
  const zt=h-.02,or=lin(TGV.OR),dk=lin(0x26292c);
  const ringAt=z=>{const d=zt-z;if(d>=NOSE)return{z,w:Wd,bot:1.0,top:TOP,shape:'c43',round:.22,t:-1,d};const dd=Math.max(0,d);return{z,w:TGV.W(dd),bot:TGV.B(dd),top:TGV.P(dd),shape:'c43',round:TGV.R(dd),t:dd,d}};
  const ds=[0,.01,.025,.05,.08,.12,.16,.2,.25,.3,.36,.44,.52,.6,.7,.8,.9,1.0,1.15,1.3,1.5,1.7,2.0,2.3,2.6,3.0,3.4,3.7,3.9,4.1,4.3,4.5,4.7,4.9,5.0,5.15,5.3,5.5,5.75,6.0,6.3,6.6,6.9,7.2];
  const zs=ds.map(d=>zt-d);for(let k=1;k<=10;k++)zs.push(zt-NOSE-(zt-NOSE+h)*k/10);zs.push(-h+.01);
  const rings=[...new Set(zs.map(z=>+z.toFixed(4)))].sort((a,b)=>a-b).map(ringAt);
  g.add(profLoftP(rings,84,(q,rg)=>q[1]<rg.bot+.02?[dk,.7,.2,0]:[or,.34,.1,0],true,true));
  /* the white stripe along the side, back from the nose; the light grey visor over the cab and the roof */
  g.add(lowerSkin(rings.filter(rg=>rg.d>=.95),()=>1.62,TGV.OR,TGV.WH,.26,{r:.34,m:.1,M:20,off:.012}));
  g.add(topSkin(rings.filter(rg=>rg.top>3.74),(rg,atY)=>atY(rg,3.72),TGV.GY,{r:.4,m:.35,M:36}));
  /* the windscreen, the headlights on the brow; the side windows; the SNCF grille on the bumper */
  surfDecal(D,ringAt,zt-4.95,zt-3.95,-1.15,1.15,A.R.ws,.012,16,10,{r:.1,m:.25});
  surfDecal(D,ringAt,zt-.55,zt-.12,-1.15,1.15,A.R.lamps,.014,20,8,{r:.3,m:.15});
  for(const sx of[-1,1]){sidePatch(g,ringAt,sx,[[zt-5.4,2.95],[zt-4.35,2.95],[zt-4.95,3.38],[zt-5.4,3.38]],{c:0x0c0e10,r:.1,m:.3},null,.012);
    sidePatch(g,ringAt,sx,[[zt-6.15,2.95],[zt-5.62,2.95],[zt-5.62,3.42],[zt-6.15,3.42]],{c:0x0c0e10,r:.1,m:.3},null,.012);
    for(const[a,b]of[[5.42,5.6],[6.17,6.25]])sidePatch(g,ringAt,sx,[[zt-b,2.92],[zt-a,2.92],[zt-a,3.44],[zt-b,3.44]],{c:0x9aa1a8,r:.3,m:.6},null,.016)}
  decal(D,[0,.98,zt+.006],[1,0,0],[0,1,0],1.55,.34,A.R.sncf,{r:.4,m:.5});
  for(const sx of[-1,1]){g.cz(.08,.03,{c:0xfff6dc,e:.6,r:.1,at:[sx*.62,TGV.P(.3)+.02,zt-.26]},12);v.lamps.push([sx*.62,TGV.P(.3),zt-.2,.1])}
  /* the cab door, its number, steps and grab rails; the grey panel with TGV; small lettering */
  const RG={w:Wd,bot:1.0,top:TOP,shape:'c43',round:.22};
  for(const sx of[-1,1]){curvedDecal(D,RG,sx,1.66,3.5,zt-6.85,.72,A.R.door,6,{r:.34,m:.1},.014);
    curvedDecal(D,RG,sx,1.85,3.42,(zt-7.9+(-h+.7))/2,(zt-7.9)-(-h+.7),A.R.gp,4,{r:.34,m:.2},.014);
    curvedDecal(D,RG,sx,2.3,2.95,zt-9.1,1.3,A.R.tgv,3,{r:.34,m:.2},.02);
    decal(D,[sx*(Wd/2+.012),1.2,zt-6.85],[0,0,-sx],[0,1,0],.8,.17,A.R.num,{r:.34,m:.1});
    for(const y of[.55,.85])g.box(.4,.04,.36,{c:0x202326,r:.7,at:[sx*(Wd/2-.18),y,zt-6.85]});
    for(const dz of[-.42,.42])F.tube([sx*(Wd/2+.05),1.2,zt-6.85+dz],[sx*(Wd/2+.05),2.6,zt-6.85+dz],.015,.015,{c:0xb8bcc0,r:.3,m:.7},6)}
  /* the roof: the fairing over the equipment with grilles along its sides, two single-arm pantographs at the back */
  {const z0=-h+1.2,z1=zt-7.4,zc=(z0+z1)/2,L=z1-z0;g.box(2.2,.22,L,{c:TGV.GY,r:.4,m:.35,at:[0,TOP+.1,zc]});for(const sx of[-1,1])decal(D,[sx*1.106,TOP+.1,zc],[0,0,-sx],[0,1,0],L-.4,.16,A.R.grl,{r:.5,m:.3});
    g.box(1.4,.04,3.0,{c:0x7c838a,r:.4,m:.5,at:[0,TOP+.23,zc+2.5]})}
  re4Pantograph(g,-h+3.6,false,TOP+.22);re4Pantograph(g,-h+6.2,true,TOP+.22);
  /* the bumper's dark skirt and plough; the bogies; the joint bogie behind for the first trailer */
  g.add(loftP([{z:zt-1.5,w:2.4,h:.3,yc:.42,e:3},{z:zt-.3,w:2.0,h:.28,yc:.4,e:3},{z:zt+.04,w:1.0,h:.22,yc:.36,e:3}],16,()=>[lin(0x2a2d30),.6,.3,0],true,true));
  r4Bogie(v,7.0);r4Bogie(v,-7.0);if(joint)r4Bogie(v,-(h+.25));
  g.box(1.6,2.2,.3,{c:0x1b1c1d,r:.9,at:[0,2.2,-h-.05]});
  F.box(.04,.25,.7,{c:0x9aa1a8,r:.3,m:.6,at:[Wd/2,2.1,zt-6.2]});
  v.cab=[0,3.08,zt-5.75];v.kind='tgv';return v}
/* the TGV's articulated trailers: shorter cars on a bogie shared at each joint (their pivots at the joints); orange
   below, the white stripe, the grey window band, orange over it under the light grey roof; a door at one end, the
   bellows between cars */
const TGVC_ATLAS=()=>{const or=linCss(TGV.OR),bd=linCss(TGV.BD),wh=linCss(TGV.WH);return atlas({
  band:[1024,96,(x,w,h)=>{x.fillStyle=bd;x.fillRect(0,0,w,h);const n=9;for(let k=0;k<n;k++){const a=k*w/n+10,ww=w/n-20;x.fillStyle='#4b5157';rrect(x,a-3,12,ww+6,h-24,12);x.fill();x.fillStyle='#141a20';rrect(x,a,15,ww,h-30,10);x.fill();x.fillStyle='rgba(255,255,255,.1)';x.fillRect(a+10,19,10,h-38)}}],
  door:[128,320,(x,w,h)=>{x.fillStyle=or;x.fillRect(0,0,w,h);const Y=v=>(3.1-v)/2.15*h;x.fillStyle=wh;x.fillRect(0,Y(1.62),w,Y(1.36)-Y(1.62));x.strokeStyle='#8a4a12';x.lineWidth=3;x.strokeRect(14,Y(3.05),w-28,Y(1.0)-Y(3.05));
    x.fillStyle='#141a20';rrect(x,30,Y(2.9),w-60,Y(2.2)-Y(2.9),10);x.fill();x.fillStyle='#8a4a12';x.fillRect(w-34,Y(1.95),10,26)}]})};
function tgvCoach(idx){const len=18.2,h=len/2,v=newV(len,h+.25),g=v.g,D=v.dc;const A=TGVC_ATLAS();v.atlas=A.tex;
  const TOP=4.0,BOT=.95,Wd=2.81,or=lin(TGV.OR),dk=lin(0x26292c);
  const rings=[];for(const z of[-h+.02,-h+.4,0,h-.4,h-.02])rings.push({z,w:Wd,bot:BOT,top:TOP,shape:'c43',round:.3});
  g.add(profLoftP(rings,56,q=>q[1]<BOT+.04?[dk,.7,.2,0]:[or,.34,.1,0],true,true));
  g.add(lowerSkin(rings,()=>1.62,TGV.OR,TGV.WH,.26,{r:.34,m:.1,M:16,off:.012}));
  g.add(topSkin(rings,(rg,atY)=>atY(rg,3.7),TGV.GY,{r:.4,m:.35,M:30}));
  const RG=rings[2];
  for(const sx of[-1,1]){curvedDecal(D,RG,sx,1.8,3.08,-.55,len-2.3,A.R.band,4,{r:.3,m:.3},.016);curvedDecal(D,RG,sx,1.0,3.1,h-.82,.95,A.R.door,6,{r:.34,m:.1},.016);
    for(let k=0;k<2;k++)g.box(.36,.04,.5,{c:0x202326,r:.7,at:[sx*(Wd/2-.16),.5+k*.25,h-.82]});g.box(.02,.25,len-1.0,{c:0x2a2d30,r:.6,at:[sx*(Wd/2-.03),.86,0]})}
  for(const s of[1,-1])g.box(1.7,2.8,.3,{c:0x1b1c1d,r:.9,at:[0,2.3,s*(h+.1)]});
  for(const z of[-3,3])g.box(1.4,.05,1.0,{c:0x8f969c,r:.4,m:.5,at:[0,TOP+.01,z]});
  r4Bogie(v,-(h+.25));v.kind='coach';return v}
