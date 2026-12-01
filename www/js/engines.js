'use strict';
/* Detailed locomotives: Rosie (4-6-0 steam + tender), Thunder (Co-Co road diesel), Comet (high-speed electric).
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
function atlas(regions){const S=1024,C=document.createElement('canvas');C.width=C.height=S;const x=C.getContext('2d');let px=0,py=0,rh=0;const R={};
  for(const k in regions){const[w,h,f]=regions[k];if(px+w>S){px=0;py+=rh;rh=0}x.save();x.translate(px,py);x.beginPath();x.rect(0,0,w,h);x.clip();f(x,w,h);x.restore();
    R[k]=[(px+.5)/S,1-(py+h-.5)/S,(px+w-.5)/S,1-(py+.5)/S];px+=w+4;rh=Math.max(rh,h+4)}return{tex:makeTex(C),R}}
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

/* ---------- Rosie: 4-6-0 steam locomotive ---------- */
function buildSteam(){const v=newV(12.4,3.7),g=v.g,G=v.gl,D=v.dc;
  const GR=0x1b5634,BK=0x1c1d1f,RD=0x8e231b,BR=0xb8923a,CU=0xb4683a,ST=0x8d9297;
  const P={c:GR,r:.3,m:.25},K={c:BK,r:.55,m:.35},B={c:BR,r:.22,m:.95},C={c:CU,r:.28,m:.95},S={c:ST,r:.3,m:.9},RM={c:RD,r:.4,m:.2};
  const A=atlas({
    name:[512,110,(x,w,h)=>{x.fillStyle=brassFill(x,w,h);x.fillRect(0,0,w,h);x.fillStyle='#7a1a14';x.fillRect(10,10,w-20,h-20);x.fillStyle=brassFill(x,w,h);x.font='700 68px Fredoka, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('ROSIE',w/2,h/2+4)}],
    num:[256,96,(x,w,h)=>{x.fillStyle='#141414';x.fillRect(0,0,w,h);x.strokeStyle=brassFill(x,w,h);x.lineWidth=8;x.strokeRect(4,4,w-8,h-8);x.fillStyle=brassFill(x,w,h);x.font='700 58px Fredoka, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('No. 7',w/2,h/2+3)}],
    line:[16,16,(x,w,h)=>{x.fillStyle='#d6b04a';x.fillRect(0,0,w,h)}],
    let:[512,72,(x,w,h)=>{plateText(x,w,h,'#1b5634','#e0bd55','LITTLE RAILWAY',50)}]});
  v.atlas=A.tex;const by=2.5,br=.88,rp=1.45;
  /* frames, running plate, valances */
  for(const sx of[-1,1])g.box(.05,.85,10.9,{...RM,at:[sx*.58,1.02,.5]});g.box(1.1,.25,10.9,{...K,at:[0,.85,.5]});
  g.box(2.74,.06,7.3,{...K,at:[0,rp,1.05]});g.box(2.74,.06,1.25,{...K,at:[0,1.22,5.5]});g.box(2.74,.06,.45,{...K,rot:[.5,0,0],at:[0,1.34,4.83]});
  for(const sx of[-1,1]){g.box(.05,.2,7.3,{...P,at:[sx*1.36,rp-.11,1.05]});decal(D,[sx*1.385,rp-.11,1.05],[0,0,-sx],[0,1,0],7.1,.025,A.R.line)}
  /* buffer beam, buffers, coupling, lamps */
  g.box(2.74,.5,.16,{...RM,at:[0,1.1,6.15]});
  for(const x of[-.85,.85])g.lathe([[0,0],[.1,0],[.1,.24],[.065,.26],[.065,.46],[.2,.47],[.21,.52],[.16,.54],[0,.55]],{...K,rot:[PI/2,0,0],at:[x,1.1,6.22]},16);
  g.box(.08,.28,.3,{...S,at:[0,1.05,6.32]});for(let k=0;k<3;k++)g.add(torP(.06,.015,10,5),{...S,rot:[0,0,k%2?PI/2:0],at:[0,.85-k*.1,6.45]});
  for(const x of[-.75,.75]){g.lathe([[.13,0],[.13,.26],[.09,.3],[.02,.34],[0,.36]],{c:0xeeeae0,r:.45,at:[x,1.25,5.95]},14);g.cz(.075,.03,{c:0xfff3c4,e:5,r:.1,at:[x,1.38,6.08]},12)}
  /* smokebox, saddle, door, number */
  g.cz(.95,1.5,{...K,r:.7,at:[0,by,5.25]},36);g.box(1.25,.95,1.3,{...K,r:.7,at:[0,1.7,5.2]});
  g.lathe([[.86,0],[.84,.05],[.72,.1],[.4,.135],[0,.145]],{...K,r:.6,rot:[PI/2,0,0],at:[0,by,6.0]},36);
  for(const dy of[.36,-.36])g.box(1.3,.05,.03,{...S,at:[0,by+dy,6.1]});g.cz(.03,.26,{...S,at:[0,by,6.2]},8);g.box(.34,.04,.04,{...S,at:[0,by,6.3]});
  decal(D,[0,by+.55,6.04],[1,0,0],[0,1,0],.6,.22,A.R.num);
  g.cz(.16,.3,{...K,at:[0,by+.98,5.75]},14);g.cz(.12,.03,{c:0xfff3c4,e:5,r:.1,at:[0,by+.98,5.91]},14);
  /* boiler, bands, handrails, pipes */
  g.cz(br,5.3,{...P,at:[0,by,1.85]},36);for(const z of[-.55,.65,1.85,3.05,4.25])g.add(cylP(br+.012,br+.012,.06,36,false),{...B,rot:[PI/2,0,0],at:[0,by,z]});
  for(const sx of[-1,1]){const hx=sx*.74,hy=by+.55;railP(g,[[hx,hy,4.45],[hx,hy,-.7]],.018,S);for(const z of[4.2,2.9,1.6,.3,-.6])g.tube([sx*.6,by+.6,z],[hx,hy,z],.013,.013,S,5);
    railP(g,[[sx*.82,1.7,-2.6],[sx*.92,2.05,-.9],[sx*.9,2.0,3.9],[sx*.62,1.85,4.6]],.035,C);g.tube([sx*.8,2.1,5.0],[sx*1.18,1.35,4.85],.12,.12,K,10)}
  /* firebox (Belpaire style), chimney, dome, safety valves, whistle */
  const fl=lin(GR);g.add(loftP([{z:-2.8,w:1.95,h:1.85,yc:2.55,e:9},{z:-.8,w:1.95,h:1.85,yc:2.55,e:9}],40,()=>[fl,.3,.25,0],true,true));
  const cy=by+br-.1;g.lathe([[.36,0],[.31,.07],[.27,.2],[.26,.55]],{...K,r:.6,at:[0,cy,5.2]},24);g.lathe([[.26,0],[.29,.1],[.36,.17],[.37,.25],[.33,.28],[.29,.3],[.23,.3]],{...C,at:[0,cy+.55,5.2]},24);
  g.lathe([[.55,0],[.53,.08],[.5,.22],[.44,.36],[.32,.48],[.16,.55],[0,.57]],{...B,at:[0,by+br-.16,2.35]},28);
  g.lathe([[.24,0],[.21,.1],[.15,.24],[.17,.31],[.11,.42],[0,.44]],{...B,at:[0,3.45,-1.95]},16);g.lathe([[.05,0],[.05,.25],[.09,.27],[.09,.45],[0,.47]],{...B,at:[-.38,3.45,-2.6]},12);
  /* cylinders, valve chests, slide bars */
  for(const sx of[-1,1]){g.cz(.42,1.3,{...P,at:[sx*1.2,1.0,4.75]},24);g.lathe([[.44,0],[.42,.06],[.3,.1],[0,.12]],{...S,rot:[PI/2,0,0],at:[sx*1.2,1.0,5.4]},20);g.lathe([[.44,0],[.42,.06],[0,.08]],{...S,rot:[-PI/2,0,0],at:[sx*1.2,1.0,4.1]},20);
    g.box(.5,.42,1.1,{...P,at:[sx*1.2,1.55,4.75]});for(const dy of[.17,-.17])g.box(.05,.05,1.05,{...S,at:[sx*1.2,1.0+dy,3.6]});g.box(.06,.6,.06,{...K,at:[sx*1.2,1.05,3.05]})}
  /* driving wheel splashers with brass beading and the name plate */
  const dz=[2.55,.75,-1.05],dr=.86;
  for(const z of dz)for(const sx of[-1,1]){for(const pr of splasherP(dr+.08,dr,z,rp,sx>0?.66:-.86,sx>0?.86:-.66))g.add(pr,P);for(const pr of splasherP(dr+.1,dr,z,rp,sx>0?.86:-.88,sx>0?.88:-.86))g.add(pr,B);
    g.box(.12,.42,.15,{...K,at:[sx*.72,.55,z-.95]})}
  for(const sx of[-1,1]){decal(D,[sx*.885,rp+.42,.75],[0,0,-sx],[0,1,0],1.15,.25,A.R.name);g.box(.3,.28,.4,{...P,at:[sx*.95,rp+.14,1.65]});g.box(.3,.28,.4,{...P,at:[sx*.95,rp+.14,-.15]})}
  /* cab: side sheets with cut-outs, spectacle plate with round windows, arched roof */
  const c0=-2.8,c1=-5.15,cc=(c0+c1)/2,cl=c0-c1;g.box(2.66,.06,cl,{c:0x3e3328,r:.9,mode:2,at:[0,rp+.03,cc]});
  for(const sx of[-1,1]){g.box(.06,1.25,cl,{...P,at:[sx*1.36,rp+.65,cc]});g.box(.06,1.13,.4,{...P,at:[sx*1.36,3.27,c0-.2]});g.box(.06,1.13,.28,{...P,at:[sx*1.36,3.27,c1+.14]});
    panelLines(D,1.36+.025,rp+.65,cc,cl-.25,1.0,A.R.line);decal(D,[sx*1.395,rp+.62,cc],[0,0,-sx],[0,1,0],.95,.36,A.R.num);
    g.tube([sx*1.42,1.6,c1+.05],[sx*1.42,3.1,c1+.05],.02,.02,B,6);g.box(.5,.04,.25,{...K,at:[sx*1.2,1.0,c1+.2]});g.box(.5,.04,.25,{...K,at:[sx*1.2,.6,c1+.2]})}
  const pr0=.3,pw=.95;for(const sx of[-1,1]){g.add(holeP(pw,pr0,.06),{...P,at:[sx*.7,3.62,c0]});g.add(torP(pr0+.01,.025,24,6),{...B,rot:[PI/2,0,0],at:[sx*.7,3.62,c0+.04]});G.cz(pr0,.01,{c:0x223340,r:.05,m:.2,at:[sx*.7,3.62,c0]},20);
    g.box(.2,pw,.06,{...P,at:[sx*1.27,3.62,c0]})}
  g.box(.45,pw,.06,{...P,at:[0,3.62,c0]});g.box(2.74,1.7,.06,{...P,at:[0,rp+.85+.02,c0]});
  const kl=lin(BK);g.add(loftP([{z:c0+.12,w:2.98,h:.42,yc:4.08,e:2.6},{z:c1-.2,w:2.98,h:.42,yc:4.08,e:2.6}],44,()=>[kl,.5,.3,0],true,true));
  /* wheels and motion */
  wheels(v,dz,dr,RD,true);wheels(v,[4.25,5.35],.48,RD,true);for(const sx of[-1,1])g.box(.08,.35,1.9,{...K,at:[sx*.5,.62,4.8]});
  const rg=new GB();rg.box(.07,.14,3.75,{...S});const crod=rg.mesh();const cg=new GB();cg.box(.08,.16,1.25,{...S});const conrod=cg.mesh();
  const pg=new GB();pg.box(.06,.06,1.2,{c:0xb8bcc0,r:.2,m:1,at:[0,0,.45]});pg.box(.16,.3,.3,{c:0x6a6e73,r:.4,m:.8});const pist=pg.mesh();
  for(const sx of[-1,1]){v.parts.push({m:crod,kind:'crod',side:sx},{m:conrod,kind:'conrod',side:sx},{m:pist,kind:'piston',side:sx})}
  v.rod={px:.93,cx:1.2,cx2:1.06,wy:dr,rc:.38,wz:2.55,wmid:.75,cy:1.0,lr:1.15};
  /* cab interior */
  const it=v.it;const bz=c0-.06;it.cz(.9,.06,{c:0x2a2826,r:.55,m:.6,at:[0,by,bz]},28);it.box(1.5,1.0,.08,{c:0x2a2826,r:.55,m:.6,at:[0,1.95,bz]});
  it.box(.62,.44,.05,{c:0x231d19,r:.5,m:.5,at:[0,2.0,bz-.06]});it.box(.5,.32,.04,{c:0xff7a20,e:6,r:.6,at:[0,2.0,bz-.09]});
  for(const x of[-.42,.42]){it.cz(.11,.08,{c:0xf4eee0,r:.35,e:.1,at:[x,3.0,bz-.08]},20);it.add(torP(.11,.022,20,6),{...B,rot:[PI/2,0,0],at:[x,3.0,bz-.12]});it.box(.012,.09,.01,{c:0x111111,at:[x,3.02,bz-.13],rot:[0,0,x*1.6]})}
  it.tube([.15,3.25,bz-.1],[.3,3.32,bz-.3],.025,.025,B);it.box(.04,.05,.18,{...B,at:[.33,3.33,bz-.36]});
  for(const x of[-.7,.7])it.tube([x,2.2,bz-.08],[x,3.2,bz-.08],.035,.035,C);it.tube([-.7,3.2,bz-.08],[.7,3.2,bz-.08],.03,.03,C);
  for(const x of[-.25,.25])it.cz(.06,.12,{...B,at:[x,2.55,bz-.1]},12);it.box(.5,.08,.5,{c:0x6b4a2f,r:.8,mode:2,at:[.85,2.15,cc-.4]});it.box(2.6,.04,2.5,{c:0x3a3530,r:.8,at:[0,4.0,cc]});
  v.cab=[.82,3.58,-3.75];v.smoke=[0,cy+.85,5.2];v.kind='steam';return v}

function buildTender(){const v=newV(7.4,2.3),g=v.g,D=v.dc;const GR=0x1b5634,BK=0x1c1d1f,RD=0x8e231b,BR=0xb8923a;const P={c:GR,r:.3,m:.25},K={c:BK,r:.55,m:.35},B={c:BR,r:.22,m:.95};
  const A=atlas({line:[16,16,(x,w,h)=>{x.fillStyle='#d6b04a';x.fillRect(0,0,w,h)}],let:[512,72,(x,w,h)=>{plateText(x,w,h,'#1b5634','#e0bd55','LITTLE RAILWAY',50)}]});v.atlas=A.tex;
  for(const sx of[-1,1]){g.box(.08,.5,6.9,{...K,at:[sx*1.0,.85,0]});for(const z of[-2.2,0,2.2]){g.box(.22,.32,.36,{...K,at:[sx*1.07,.55,z]});g.box(.12,.09,1.15,{...K,at:[sx*1.07,.8,z]});
      for(const dz of[-.5,.5])g.box(.05,.3,.05,{...K,at:[sx*1.07,.92,z+dz]})}}
  g.box(2.0,.15,6.9,{...K,at:[0,1.18,0]});g.box(2.6,1.55,6.3,{...P,at:[0,2.05,-.2]});
  for(const sx of[-1,1]){g.box(.05,.4,6.3,{...P,rot:[0,0,sx*-.35],at:[sx*1.36,3.0,-.2]});panelLines(D,1.3+.026,2.05,-.2,6.0,1.3,A.R.line);decal(D,[sx*1.326,2.15,-.2],[0,0,-sx],[0,1,0],3.6,.5,A.R.let);
    railP(g,[[sx*1.45,3.2,2.6],[sx*1.45,3.2,-.9]],.02,{c:BK,r:.5,m:.5});g.tube([sx*1.35,1.3,-3.35],[sx*1.35,3.1,-3.35],.02,.02,B,6)}
  const R=rng(5);for(let k=0;k<40;k++)g.add(sphP(.28+R()*.2,7,5),{c:0x18181a,r:.6,m:.1,s:[1,.65,1],at:[(R()-.5)*2.1,2.95+R()*.25,.6+R()*2.3]});g.box(2.4,.3,3,{c:0x18181a,r:.7,at:[0,2.92,1.4]});
  g.box(2.5,.2,2.9,{...P,at:[0,2.9,-1.75]});g.lathe([[.32,0],[.32,.25],[.36,.28],[.36,.33],[0,.35]],{...K,at:[0,3.0,-2.4]},18);
  g.box(2.74,.5,.16,{c:RD,r:.4,at:[0,1.1,-3.6]});for(const x of[-.85,.85])g.lathe([[0,0],[.1,0],[.1,.24],[.065,.26],[.065,.46],[.2,.47],[.21,.52],[.16,.54],[0,.55]],{...K,rot:[-PI/2,0,0],at:[x,1.1,-3.67]},16);
  for(const x of[-.75,.75]){g.lathe([[.13,0],[.13,.26],[.09,.3],[.02,.34],[0,.36]],{c:0xeeeae0,r:.45,at:[x,2.85,-3.45]},14)}
  g.box(1.6,.6,.5,{...P,at:[0,3.1,3.0]});g.lathe([[.05,0],[.05,.9],[.1,.92],[0,.96]],{...B,at:[.8,1.3,3.25]},10);
  wheels(v,[-2.2,0,2.2],.52,RD,true);v.kind='tender';return v}

/* ---------- Thunder: Co-Co road diesel ---------- */
function bogieCoCo(v,z,r){const g=v.g,K={c:0x2b2d30,r:.65,m:.35};for(const sx of[-1,1]){g.box(.2,.28,4.6,{...K,at:[sx*1.1,1.02,z]});
    for(const dz of[-1.8,0,1.8]){g.box(.3,.42,.42,{...K,at:[sx*1.12,r,z+dz]});g.box(.16,.16,.5,{...K,at:[sx*1.1,r+.3,z+dz]})}
    for(const dz of[-.9,.9]){for(const k of[-1,0,1])g.cyl(.07,.07,.4,8,{c:0x3d4044,m:.5,r:.45,at:[sx*1.12,.82,z+dz+k*.17]});g.lathe([[.14,0],[.14,.3],[0,.32]],{...K,rot:[0,0,sx*PI/2],at:[sx*1.25,.72,z+dz]},10)}
    g.tube([sx*1.15,1.0,z-2.25],[sx*1.15,.45,z-2.35],.025,.025,{c:0x333333},5)}
  g.box(2.3,.36,.8,{...K,at:[0,1.05,z]});wheels(v,[z-1.8,z,z+1.8],r,0,false)}
function buildDiesel(){const v=newV(17.6,5.6),g=v.g,G=v.gl,D=v.dc;const Y=0xe2a816,BL=0x1d4690,DG=0x2f3236,WH=0xebebe6,BK=0x18181a;
  const Ym={c:Y,r:.38,m:.15},Dm={c:DG,r:.6,m:.35};
  const A=atlas({
    louvre:[128,128,(x,w,h)=>louvres(x,w,h,'#d9a31a','#3b2f12',9)],
    rad:[256,128,(x,w,h)=>mesh(x,w,h,'#2a2b2d','#5a5d61',9)],
    fan:[128,128,(x,w,h)=>{x.fillStyle='#202224';x.fillRect(0,0,w,h);x.strokeStyle='#5c6064';x.lineWidth=3;for(let r=10;r<62;r+=8){x.beginPath();x.arc(64,64,r,0,6.3);x.stroke()}for(let a=0;a<6.28;a+=.52){x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}}],
    chev:[256,64,(x,w,h)=>{x.fillStyle='#f2c21b';x.fillRect(0,0,w,h);x.fillStyle='#161616';for(let a=-h;a<w+h;a+=36){x.beginPath();x.moveTo(a,0);x.lineTo(a+18,0);x.lineTo(a+18+h,h);x.lineTo(a+h,h);x.fill()}}],
    name:[512,96,(x,w,h)=>plateText(x,w,h,'#e2a816','#1d4690','THUNDER',76)],
    num:[256,64,(x,w,h)=>plateText(x,w,h,'#111111','#f4f4f4','4501',48)],
    cabnum:[256,96,(x,w,h)=>plateText(x,w,h,'#e2a816','#1d4690','4501',72)],
    groove:[8,8,(x,w,h)=>{x.fillStyle='#7d5d0c';x.fillRect(0,0,w,h)}]});v.atlas=A.tex;
  const deck=1.45,ez=8.8;
  /* underframe, sills, ends */
  g.box(2.9,.12,17.5,{...Dm,mode:6,at:[0,deck,0]});g.box(2.95,.42,17.2,{...Ym,at:[0,1.19,0]});
  for(const s of[1,-1]){const z=s*ez;g.box(2.9,.18,.25,{...Dm,at:[0,1.5,z]});g.box(2.9,.7,.08,{...Ym,at:[0,1.02,z]});decal(D,[0,1.02,z+s*.04],[s,0,0],[0,1,0],2.85,.66,A.R.chev);
    g.box(.32,.26,.6,{...Dm,at:[0,.92,z+s*.3]});g.box(.4,.32,.16,{...Dm,at:[0,.92,z+s*.66]});for(const x of[-.55,.55])g.tube([x,.9,z+s*.06],[x+.05,.5,z+s*.3],.04,.04,{c:0x111111,r:.7},6);
    for(const sx of[-1,1]){for(const yy of[.95,.6,.25])g.box(.62,.05,.34,{...Dm,at:[sx*1.15,yy,z-s*.55]});g.box(.05,.95,.34,{...Dm,at:[sx*1.45,.65,z-s*.55]});g.tube([sx*1.45,1.5,z-s*.4],[sx*1.45,2.5,z-s*.4],.022,.022,{c:WH,r:.4},6)}}
  for(const sx of[-1,1]){g.lathe([[.12,0],[.12,.12],[0,.13]],{...Dm,rot:[PI/2,0,0],at:[sx*1.0,1.5,ez+.05]},12);g.cz(.085,.02,{c:0xfffbe6,e:6,r:.1,at:[sx*1.0,1.5,ez+.19]},12)}
  /* long hood: rounded body, band, door grooves, louvres, radiator, fans, dynamic brake blister, exhaust */
  const yl=lin(Y);const hz0=-8.45,hz1=2.95;g.add(loftP([{z:hz0,w:2.05,h:2.3,yc:2.62,e:10},{z:hz1,w:2.05,h:2.3,yc:2.62,e:10}],56,()=>[yl,.38,.15,0],true,true));
  g.box(2.07,.3,hz1-hz0,{c:BL,r:.38,m:.15,at:[0,2.05,(hz0+hz1)/2]});
  for(let z=hz0+.5;z<hz1-.2;z+=1.2)sideDecals(D,1.026,2.72,z,.03,1.95,A.R.groove);
  for(const z of[-1.1,.1,1.3,-5.3])sideDecals(D,1.027,3.15,z+.6,.85,.6,A.R.louvre);
  sideDecals(D,1.028,2.95,-7.2,2.0,1.15,A.R.rad);sideDecals(D,1.028,2.85,-3.4,3.1,.58,A.R.name);
  for(const z of[-7.7,-6.5]){g.lathe([[.58,0],[.58,.12],[.53,.14]],{...Dm,at:[0,3.72,z]},28);decal(D,[0,3.865,z],[1,0,0],[0,0,-1],1.06,1.06,A.R.fan)}
  const bl=lin(Y);g.add(loftP([{z:-5.0,w:2.12,h:.55,yc:3.76,e:4},{z:-2.6,w:2.12,h:.55,yc:3.76,e:4}],32,()=>[bl,.38,.15,0],true,true));decal(D,[0,4.04,-3.8],[1,0,0],[0,0,-1],1.5,2.0,A.R.rad);
  g.lathe([[.2,0],[.2,.28],[.16,.31],[0,.31]],{c:BK,r:.6,s:[1.7,1,1],at:[0,3.72,-.4]},16);
  /* walkway handrails */
  for(const sx of[-1,1]){for(let z=-8.25;z<=2.8;z+=1.38)g.tube([sx*1.39,deck,z],[sx*1.39,2.5,z],.022,.022,{c:WH,r:.4},6);railP(g,[[sx*1.39,2.5,-8.25],[sx*1.39,2.5,2.8]],.024,{c:WH,r:.4});railP(g,[[sx*1.39,2.0,-8.25],[sx*1.39,2.0,2.8]],.02,{c:WH,r:.4})}
  /* cab */
  const z0=2.95,z1=5.65,zc=(z0+z1)/2,cl=z1-z0;
  for(const sx of[-1,1]){g.box(.08,1.35,cl,{...Ym,at:[sx*1.38,2.17,zc]});g.box(.08,1.1,.3,{...Ym,at:[sx*1.38,3.4,z1-.15]});g.box(.08,1.1,.3,{...Ym,at:[sx*1.38,3.4,z0+.15]});g.box(.08,1.1,.12,{...Ym,at:[sx*1.38,3.4,zc]});
    G.box(.03,.95,cl-.66,{c:0x24343e,r:.05,m:.2,at:[sx*1.38,3.38,zc]});g.box(.04,.3,cl,{c:BL,r:.38,at:[sx*1.41,2.05,zc]});decal(D,[sx*1.425,2.5,zc],[0,0,-sx],[0,1,0],1.3,.48,A.R.cabnum);
    for(const zz of[zc-.66,zc+.66]){g.box(.05,.04,1.08,{c:0x222222,at:[sx*1.41,3.86,zz]});g.box(.05,.04,1.08,{c:0x222222,at:[sx*1.41,2.88,zz]})}}
  g.box(2.84,1.35,.08,{...Ym,at:[0,2.17,z1]});g.box(.2,1.1,.08,{...Ym,at:[0,3.4,z1]});for(const sx of[-1,1])g.box(.2,1.1,.08,{...Ym,at:[sx*1.3,3.4,z1]});g.box(2.84,.3,.08,{...Ym,at:[0,4.0,z1]});
  decal(D,[0,4.0,z1+.04],[1,0,0],[0,1,0],.9,.22,A.R.num);
  for(const sx of[-1,1]){G.box(1.0,1.0,.03,{c:0x24343e,r:.05,m:.2,at:[sx*.68,3.38,z1]});g.box(1.08,.03,.38,{c:DG,r:.5,rot:[-.3,0,0],at:[sx*.68,3.95,z1+.2]});g.box(.015,.55,.015,{c:0x111111,rot:[0,0,sx*.6],at:[sx*.45,3.05,z1+.06]})}
  g.box(2.84,2.6,.08,{...Ym,at:[0,2.8,z0]});const wl=lin(WH);g.add(loftP([{z:z0-.15,w:2.96,h:.5,yc:4.0,e:4},{z:z1+.15,w:2.96,h:.5,yc:4.0,e:4}],40,()=>[wl,.45,.1,0],true,true));
  for(const k of[-1,0,1])g.lathe([[.03,0],[.03,.32],[.1,.48],[.06,.48],[0,.45]],{c:0x9a9c9e,m:.8,r:.3,rot:[PI/2*(k?1:-1),0,0],at:[.35+k*.16,4.32,4.3]},10);g.tube([-.5,4.25,3.6],[-.5,4.75,3.6],.012,.012,{c:0x222222},4);
  /* short nose */
  g.add(loftP([{z:z1,w:2.15,h:1.45,yc:2.18,e:9},{z:7.35,w:2.15,h:1.45,yc:2.18,e:9},{z:7.65,w:2.0,h:1.15,yc:2.08,e:6}],48,()=>[yl,.38,.15,0],false,true));
  g.box(2.17,.3,1.72,{c:BL,r:.38,at:[0,2.05,6.5]});
  for(const x of[-.42,.42]){g.lathe([[.16,0],[.16,.06],[.12,.08]],{...Dm,rot:[PI/2,0,0],at:[x,2.55,7.52]},16);g.cz(.12,.05,{c:0xfffbe6,e:6,r:.1,at:[x,2.55,7.6]},16)}
  /* fuel tank, air reservoirs, trucks */
  const fd=lin(DG);g.add(loftP([{z:-3.1,w:2.0,h:1.0,yc:.95,e:3},{z:3.1,w:2.0,h:1.0,yc:.95,e:3}],32,()=>[fd,.6,.35,0],true,true));
  for(const sx of[-1,1])g.cz(.2,5.2,{...Dm,at:[sx*1.2,1.0,0]},14);
  bogieCoCo(v,5.8,.52);bogieCoCo(v,-5.8,.52);
  /* cab interior */
  const it=v.it;it.box(2.6,.3,.6,{c:0x3a3d42,r:.6,m:.2,rot:[-.35,0,0],at:[0,2.55,5.25]});it.box(2.6,1.0,.1,{c:0x2c2f33,r:.7,at:[0,2.0,5.5]});
  for(const x of[.3,.75,1.1])it.cz(.1,.05,{c:0xf2f2f2,e:.25,r:.3,rot:[PI/2-.35,0,0],at:[x,2.72,5.3]},16);it.box(.06,.35,.06,{c:0xdddddd,m:.8,r:.3,at:[.4,2.85,5.0],rot:[-.4,0,0]});it.box(.06,.3,.06,{c:0xd7261e,at:[.9,2.82,5.05],rot:[-.4,0,0]});
  it.box(.6,.1,.6,{c:0x40444a,at:[.7,2.0,3.7]});it.box(.6,.7,.1,{c:0x40444a,at:[.7,2.4,3.4]});it.box(2.76,.06,cl,{c:0x4a4d52,r:.8,at:[0,1.52,zc]});it.box(2.76,.06,cl,{c:0xdcdcd4,r:.8,at:[0,4.0,zc]});
  v.cab=[.62,3.3,4.5];v.smoke=[0,4.05,-.4];v.soot=[0,-.4,3];v.kind='diesel';return v}

/* ---------- Comet: high-speed electric power car ---------- */
function buildElectric(){const v=newV(20,6.8),g=v.g,D=v.dc;const W=2.9,H=3.0,base=.95;const WH=lin(0xf2f3f5),RDc=lin(0xc8202a),GL=lin(0x0c141b),GY=lin(0x7f858c),YL=lin(0xfff8e0),DK=lin(0x22262b);
  const A=atlas({
    logo:[512,128,(x,w,h)=>{x.fillStyle='#f2f3f5';x.fillRect(0,0,w,h);x.fillStyle='#c8202a';x.font='italic 700 92px Fredoka, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('COMET',w/2,h/2+6);x.fillRect(30,h-18,w-60,6)}],
    door:[128,256,(x,w,h)=>{x.fillStyle='#f2f3f5';x.fillRect(0,0,w,h);x.strokeStyle='#5a5f66';x.lineWidth=4;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#1a2129';x.fillRect(26,26,w-52,70);x.fillStyle='#8a9098';x.fillRect(w-34,h/2,8,40)}],
    vent:[256,128,(x,w,h)=>louvres(x,w,h,'#d7dade','#4b5056',10)],
    line:[8,8,(x,w,h)=>{x.fillStyle='#6b7178';x.fillRect(0,0,w,h)}],
    num:[256,64,(x,w,h)=>plateText(x,w,h,'#f2f3f5','#2b2f35','401 001',40)]});v.atlas=A.tex;
  const rings=[];for(const z of[-10,-6,0,4])rings.push({z,w:W,h:H,yc:base+H/2,e:5,t:-1});
  const K=34;for(let k=1;k<=K;k++){const t=k/K;const w=W*(1-.52*Math.pow(t,2.3)),h=H*(1-.76*Math.pow(t,1.2));rings.push({z:4+t*6.2,w,h,yc:base+.12*t+h/2,e:5-1.5*t,t})}
  const colF=(q,rg)=>{const yr=(q[1]-rg.yc)/(rg.h/2),xr=Math.abs(q[0])/(rg.w/2),t=rg.t;
    if(t>=.05&&t<=.36&&yr>.16&&xr<.93)return[GL,.04,.3,0];
    if(t>.58&&t<.74&&yr>-.4&&yr<0&&xr>.25&&xr<.62)return[YL,.1,0,5];
    if(t>.9&&yr<-.2)return[DK,.5,.2,0];
    if(q[1]>1.45&&q[1]<1.85&&(xr>.55||t>.4))return[RDc,.28,.15,0];
    if(t<0&&yr>.82)return[GY,.45,.4,0];return[WH,.2,.12,0]};
  g.add(loftP(rings,64,colF,true,true));
  /* side details: logo, doors, vents, panel seams, number */
  sideDecals(D,1.452,2.55,-2.6,3.4,.85,A.R.logo);sideDecals(D,1.452,2.3,2.9,.8,1.75,A.R.door);sideDecals(D,1.452,2.85,-7.4,2.4,.8,A.R.vent);sideDecals(D,1.452,1.25,-5.5,1.4,.32,A.R.num);
  for(const z of[-9.4,-5.0,.6,3.8])sideDecals(D,1.453,2.45,z,.02,2.6,A.R.line);
  /* skirts, under-body, gangway end */
  g.box(2.7,.55,19,{c:0x2b2e33,r:.6,m:.3,at:[0,.82,-.8]});for(const z of[-3,0,3])g.box(2.2,.5,1.8,{c:0x34383d,r:.6,m:.3,at:[0,.85,z]});g.box(1.2,2.2,.3,{c:0x2b2e33,at:[0,2.3,-10.1]});
  /* roof: fairing, equipment, insulators, cables */
  const gy=lin(0xd9dce0);g.add(loftP([{z:-9.4,w:2.2,h:.45,yc:3.95,e:3},{z:-3.0,w:2.2,h:.45,yc:3.95,e:3}],40,()=>[gy,.35,.3,0],true,true));
  for(const z of[-8.6,-4.4])g.box(1.3,.3,1.4,{c:0x9aa0a6,r:.45,m:.5,mode:6,at:[0,4.25,z]});
  const ins=[[.09,0],[.07,.04],[.12,.06],[.07,.1],[.12,.12],[.07,.16],[.12,.18],[.07,.22],[.09,.26],[0,.27]];
  const pz=-6.6;for(const[x,dz]of[[-.4,-.35],[.4,-.35],[-.4,.35],[.4,.35]])g.lathe(ins,{c:0xc9b79a,r:.35,at:[x,4.15,pz+dz]},12);
  railP(g,[[.3,4.3,pz+.6],[.5,4.3,-4.6],[.5,4.3,-3.4]],.035,{c:0x3a3d42,r:.5});
  /* single-arm pantograph */
  const S={c:0x7d838a,r:.3,m:.85};g.box(1.0,.08,.95,{...S,at:[0,4.46,pz]});g.lathe([[.1,0],[.1,.5],[0,.52]],{...S,rot:[PI/2,0,0],at:[0,4.6,pz-.4]},10);
  const hinge=[0,4.56,pz-.4],knee=[0,5.05,pz+.95],head=[0,5.52,pz-.05];g.tube(hinge,knee,.06,.045,S,8);g.tube(knee,head,.045,.03,S,8);g.tube([0,4.56,pz-.2],[0,4.95,pz+.7],.018,.018,S,5);
  for(const dz of[-.12,.12]){g.box(1.45,.05,.06,{c:0x2a2a2a,r:.7,at:[0,5.56,pz-.05+dz]})}for(const sx of[-1,1])railP(g,[[sx*.72,5.56,pz-.05],[sx*.92,5.52,pz-.05],[sx*1.02,5.4,pz-.05]],.02,S);
  /* bogies */
  bogie(v,6.8,2.6,.46);bogie(v,-6.8,2.6,.46);
  /* cab interior */
  const it=v.it;it.box(2.3,.22,.8,{c:0x3a3d42,r:.6,m:.2,rot:[.25,0,0],at:[0,2.42,5.25]});it.box(2.3,1.0,.1,{c:0x2c2f33,r:.7,at:[0,1.85,4.9]});
  for(const[x,c]of[[.62,0x1c5a86],[.18,0x1d6b4a]]){it.box(.36,.22,.03,{c:0x0b0f14,r:.2,rot:[-.35,0,0],at:[x,2.6,5.36]});it.box(.32,.18,.02,{c,e:1.3,r:.15,rot:[-.35,0,0],at:[x,2.6,5.345]})}
  it.box(.07,.3,.07,{c:0xdddddd,m:.8,r:.3,at:[.9,2.85,4.95],rot:[-.3,0,0]});
  for(const sx of[-1,1]){it.box(.08,1.6,1.6,{c:0xe8e9ea,r:.6,at:[sx*1.3,2.4,3.6]});it.seg([sx*1.05,2.75,5.55],[sx*.75,3.55,4.6],.09,{c:0x2c2f33})}
  it.box(2.4,.06,2.2,{c:0xe8e9ea,r:.7,at:[0,3.78,3.4]});it.box(2.4,.05,2.4,{c:0x50545a,r:.8,at:[0,1.5,3.6]});it.box(.6,.1,.6,{c:0x30343a,at:[.45,2.0,3.3]});
  v.cab=[.45,3.3,4.0];v.kind='electric';return v}
