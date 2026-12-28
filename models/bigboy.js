'use strict';
/* ---------- Union Pacific Big Boy 4014 (ALCO, 1941): a 4-8-8-4 articulated ----------
   Two engine units of eight drivers under one boiler, the graphite smokebox with its double stack, a long pilot deck
   with the pumps and the tall louvred housing that carries the headlight, a high running board with the pipes slung
   under it, the all-steel cab over the trailing truck, and the 14-wheel "centipede" tender. Compressed in length, so the
   engine and tender still fit the turntables. The blacks are set far paler than they look (as on the Black Five): the
   game's light crushes a true black to a silhouette.
   Built about its own middle, then moved back 1.1 m (shiftV) so the long front end leaves the cab at the tender. */
const BB={BK:0x494d53,GF:0x868b90,FR:0x5a5e63,ST:0xb9bdc0,WH:0xe4e4de,top:4.43,r:1.2,rp:2.36,dr:.8,front:[5.0,3.68,2.36,1.04],rear:[-.75,-2.07,-3.39,-4.71],c0:-5.1,c1:-7.95,dy:1.78,dz0:6.85,dz1:10.3,FONT:'"Liberation Sans", Arial, sans-serif'};
SHAPES.bbt=(x,y)=>{x=Math.abs(x);if(y<0||y>1)return false;if(y<.06)return x<=.9+.1*Math.sqrt(1-Math.pow((.06-y)/.06,2));return x<=(y<.74?1:1-.2*Math.pow((y-.74)/.26,2.2))};   // the tender: upright welded sides, rounded in at the top
const BB_ATLAS=()=>{const bk=linCss(BB.BK),F=BB.FONT,T=(x,t,w,h,s,c='#f2f2ec')=>{x.fillStyle=c;x.font=`700 ${s}px ${F}`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,w,h+s*.04)};return{
  num:[330,220,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);T(x,'4014',w/2,82,128);T(x,'4884-1  68  23¾ 23¾  540 MB',w/2,184,19)}],
  board:[240,96,(x,w,h)=>{x.fillStyle='#0b0b0c';x.fillRect(0,0,w,h);x.strokeStyle='#8d9094';x.lineWidth=5;x.strokeRect(3,3,w-6,h-6);T(x,'4014',w/2,h/2,76,'#fff6d6')}],
  xnum:[330,96,(x,w,h)=>{x.fillStyle='#0b0b0c';x.fillRect(0,0,w,h);x.strokeStyle='#8d9094';x.lineWidth=5;x.strokeRect(3,3,w-6,h-6);T(x,'X4014',w/2,h/2,78,'#fff6d6')}],
  disc:[180,180,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);x.fillStyle='#b9bcbe';x.beginPath();x.arc(90,90,86,0,7);x.fill();x.fillStyle='#121315';x.beginPath();x.arc(90,90,76,0,7);x.fill();T(x,'4014',90,90,60)}],
  /* one of the housing's two louvred grilles */
  grl:[300,250,(x,w,h)=>{x.fillStyle='#08090a';x.fillRect(0,0,w,h);const n=13;for(let k=0;k<n;k++){const y=8+k*(h-16)/n,g=x.createLinearGradient(0,y,0,y+(h-16)/n*.72);g.addColorStop(0,'#3e4247');g.addColorStop(.5,'#1a1c1f');g.addColorStop(1,'#0a0b0c');x.fillStyle=g;x.fillRect(10,y,w-20,(h-16)/n*.72)}x.strokeStyle='#34383c';x.lineWidth=12;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#5a5f64';for(let a=16;a<w;a+=33)for(const y of[6,h-6]){x.beginPath();x.arc(a,y,2.6,0,7);x.fill()}}],
  /* the builder's plate */
  alco:[130,130,(x,w,h)=>{x.fillStyle=linCss(BB.GF);x.fillRect(0,0,w,h);x.fillStyle='#b48a3c';x.beginPath();x.arc(65,65,62,0,7);x.fill();x.fillStyle='#2a1d10';x.beginPath();x.arc(65,65,55,0,7);x.fill();T(x,'AMERICAN',65,38,17,'#dcb45c');T(x,'LOCOMOTIVE',65,58,15,'#dcb45c');T(x,'1941',65,80,20,'#dcb45c')}],
  glass:[160,160,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#6d8290');g.addColorStop(.45,'#27323a');g.addColorStop(.46,'#141b20');g.addColorStop(.7,'#141b20');g.addColorStop(.71,'#33424c');g.addColorStop(1,'#1c252b');x.fillStyle=g;x.fillRect(0,0,w,h)}]}};
/* a pipe through points, with round elbows */
function bbPipe(G,pts,r,m,seg=10){for(let k=0;k<pts.length-1;k++){G.tube(pts[k],pts[k+1],r,r,m,seg);if(k)G.add(sphP(r*1.01,seg,6),{...m,at:pts[k]})}}
/* a spoked wheel: 16 tapering spokes, the rim, a bright tyre with its white edge, the hub, a crescent counterweight
   opposite the crankpin (main: the heavier one on the main driver) */
function bbWheel(r,n,o={}){const g=new GB(),R=[0,0,PI/2],C={c:0x4b4e53,r:.55,m:.2},T={c:0xaeb2b5,r:.3,m:.7};
  g.add(torP(r*.86,r*.06,30,8),{...C,rot:R,s:[1,1,1]});g.add(cylP(r*.985,r*.985,.13,34),{c:0x3a3d41,r:.55,m:.3,rot:R,s:[1,1,1],at:[0,0,0]});
  g.add(cylP(r,r,.1,34,false),{...T,rot:R});g.add(cylP(r*1.05,r*1.05,.028,34),{...T,rot:R,at:[-.062,0,0]});
  for(const s of[-1,1]){const x=s*.068;g.add(torP(r*.955,r*.022,34,5),{c:o.white===false?0x9a9ea1:BB.WH,r:.5,rot:R,at:[x,0,0]});g.add(torP(r*.86,r*.045,30,6),{...C,rot:R,at:[x*.9,0,0]});g.cx(r*.8,.012,{c:0x1b1c1e,r:.9,at:[x*.86,0,0]},26);
    for(let k=0;k<n;k++){const a=k/n*2*PI+.1,c=Math.cos(a),q=Math.sin(a);g.seg([x*1.02,c*r*.16,q*r*.16],[x*.98,c*r*.86,q*r*.86],r*.075,C)}
    if(o.pin){const N=12,a0=PI-.72*(o.main?1.25:1),a1=PI+.72*(o.main?1.25:1),p=[],i=[],xs=x*1.45;for(let k=0;k<=N;k++){const a=lerp(a0,a1,k/N),ri=(o.main?.42:.55)*r+.12*r*Math.pow(Math.abs(2*k/N-1),2);p.push(xs,Math.cos(a)*ri,Math.sin(a)*ri,xs,Math.cos(a)*r*.88,Math.sin(a)*r*.88)}for(let k=0;k<N;k++){const a=k*2;s>0?i.push(a,a+3,a+1,a,a+2,a+3):i.push(a,a+1,a+3,a,a+3,a+2)}g.add({p,n:p.map((_,k)=>k%3?0:s),i},C);
      g.cx(r*.17,.16,{...C,at:[x*.6,r*.45,0]},14);g.box(.05,r*.45,r*.24,{...C,at:[x*1.15,r*.24,0]})}}
  g.cx(r*.2,.24,C,16);g.cx(r*.12,.27,T,12);return g.mesh()}
function bbWheels(v,zs,m,r,x=.72){for(const z of zs)for(const sx of[-1,1])v.parts.push({m,kind:'wheel',x:sx*x,y:r,z,r})}
/* a cast frame side with openings: a deep bar top and bottom with posts between */
function bbBed(g,x,z0,z1,y0,y1,posts,m){g.box(.12,.16,z1-z0,{...m,at:[x,y1-.08,(z0+z1)/2]});g.box(.1,.12,z1-z0,{...m,at:[x,y0+.06,(z0+z1)/2]});for(const z of posts){g.box(.11,y1-y0,.2,{...m,at:[x,(y0+y1)/2,z]});for(const s of[-1,1])g.box(.1,.1,.2,{...m,rot:[s*.78,0,0],at:[x,y1-.2,z+s*.14]})}}
function buildBigBoy(){const v=newV(16.4,4.6),g=v.g,G=v.gl,D=v.dc,F=v.fg;const{BK,GF,FR,ST,top,r:br,rp,dr,front,rear,c0,c1,dy,dz0,dz1}=BB;v.smooth=true;const A=atlas(BB_ATLAS());v.atlas=A.tex;
  const K={c:BK,r:.34,m:.12},M={c:FR,r:.6,m:.15},GP={c:GF,r:.6,m:.2},S={c:ST,r:.28,m:.75},P={c:0x555a5f,r:.45,m:.18},DK={c:0x1d1f22,r:.8},BR={c:0xa8843c,r:.28,m:.85},RD={c:0xa03a2c,r:.5},sy=top-br,W=1.6;
  /* ---- the boiler: smokebox, two courses growing toward the back, the wide firebox; its jacket's bands ---- */
  const cr=(z,r)=>({z,w:r*2,bot:top-2*r,top,shape:'circ'}),fb=(z,w,b)=>({z,w,bot:b,top:top-.01,shape:'circ',round:.72});
  g.add(profLoftP([cr(-1.3,br),cr(1.2,br),cr(3.0,1.15),cr(5.5,1.13)],56,()=>[lin(BK),.32,.12,0],false,false));
  g.add(profLoftP([fb(-5.12,2.86,1.98),fb(-2.1,2.84,1.98),fb(-1.75,2.7,2.02),cr(-1.28,br)],56,()=>[lin(BK),.32,.12,0],false,false));
  const band=(z,r)=>g.add(cylP(r,r,.07,52,false),{c:0x5b5f64,r:.3,m:.45,rot:[PI/2,0,0],at:[0,top-r+.006,z]});for(const z of[4.7,3.75,2.8])band(z,1.158);for(const z of[1.9,1.0,.1,-.8])band(z,br+.01);
  for(const z of[-2.3,-3.2,-4.1,-4.95])g.add(profLoftP([{...fb(z-.035,2.885,1.97),top:top+.004},{...fb(z+.035,2.885,1.97),top:top+.004}],52,()=>[lin(0x5b5f64),.3,.45,0],false,false));
  g.box(2.5,.36,3.4,{...M,at:[0,1.86,-3.5]});for(const sx of[-1,1])g.box(.5,.3,3.3,{c:0x3a3d41,r:.7,rot:[0,0,sx*.5],at:[sx*1.1,1.68,-3.55]});   // the ashpan
  /* the smokebox: graphite, its wrapper's rivets, the front ring and the domed door with its dogs, hinges and rail */
  g.cz(1.165,2.2,{...GP,at:[0,sy+.035,6.54]},52);g.cz(1.19,.1,{...GP,at:[0,sy+.035,7.6]},52);g.cz(1.18,.07,{...GP,at:[0,sy+.035,5.5]},52);const fz=7.65,cy=sy+.035;
  g.lathe([[1.13,0],[1.11,.04],[1.0,.06],[.99,.03]],{...GP,rot:[PI/2,0,0],at:[0,cy,fz]},52);g.lathe([[.86,0],[.855,.06],[.8,.09],[.6,.15],[.32,.19],[0,.2]],{...GP,rot:[PI/2,0,0],at:[0,cy,fz+.03]},48);g.cz(1.12,.05,{...GP,at:[0,cy,fz+.01]},52);
  for(let k=0;k<20;k++){const a=k/20*2*PI+.16;g.box(.07,.15,.06,{c:0x5a5e62,r:.5,m:.4,rot:[0,0,a-PI/2],at:[Math.cos(a)*.9,cy+Math.sin(a)*.9,fz+.075]});F.cz(.026,.05,{...S,at:[Math.cos(a)*.93,cy+Math.sin(a)*.93,fz+.11]},6)}
  for(const y of[-.36,.36]){g.box(1.0,.1,.05,{c:0x5a5e62,r:.5,m:.4,at:[.42,cy+y,fz+.165]});g.cyl(.06,.06,.24,10,{c:0x5a5e62,r:.5,m:.4,at:[1.0,cy+y,fz+.12]})}
  decal(D,[0,cy,fz+.235],[1,0,0],[0,1,0],.52,.52,A.R.disc,{r:.3});g.cz(.285,.02,{c:0x9da1a4,r:.3,m:.7,at:[0,cy,fz+.222]},30);
  for(const z of[5.62,7.46])for(let k=0;k<44;k++){const a=k/44*2*PI;F.add(sphP(.024,6,4),{...GP,at:[Math.cos(a)*1.17,cy+Math.sin(a)*1.17,z]})}for(let z=5.75;z<7.4;z+=.16)for(const s of[-1,1])F.add(sphP(.022,6,4),{...GP,at:[s*1.128,cy-.34,z]});
  {const pts=[];for(let k=0;k<=10;k++){const a=PI*.2+k/10*PI*.6;pts.push([Math.cos(a)*1.06,cy+Math.sin(a)*1.06,fz+.2])}bbPipe(F,pts,.018,S,6);for(const k of[0,5,10])F.tube(pts[k],[pts[k][0],pts[k][1],fz+.02],.014,.014,S,5)}
  for(const s of[-1,1])decal(D,[s*1.176,cy-.02,6.1],[0,0,-s],[0,1,0],.34,.34,A.R.alco,{r:.35,m:.4});
  /* the double stack in its oblong casing, the number board and bell ahead of it */
  g.add(loftP([{z:5.72,w:.5,h:.5,yc:top+.02,e:3},{z:5.82,w:.86,h:.72,yc:top+.02,e:4},{z:6.98,w:.86,h:.72,yc:top+.02,e:4},{z:7.08,w:.5,h:.5,yc:top+.02,e:3}],28,()=>[lin(0x54585d),.6,.15,0],true,true));
  for(const z of[6.1,6.7]){g.lathe([[.3,0],[.285,.1],[.285,.26],[.325,.32],[.325,.37],[.25,.37],[.24,.2]],{...P,at:[0,top+.28,z]},24);g.cyl(.25,.25,.02,20,{c:0x050505,r:1,at:[0,top+.6,z]})}
  g.box(1.0,.32,.07,{...K,at:[0,top+.2,7.44]});decal(D,[0,top+.2,7.48],[1,0,0],[0,1,0],.94,.27,A.R.xnum,{r:.25,e:.12});for(const s of[-1,1])g.box(.05,.3,.05,{...K,at:[s*.4,top-.04,7.42]});
  g.lathe([[0,.34],[.07,.33],[.11,.24],[.13,.12],[.19,.02],[.2,0],[.17,0]],{...BR,at:[0,top+.34,7.18]},18);for(const s of[-1,1])g.box(.04,.42,.06,{...K,at:[s*.25,top+.26,7.18]});g.box(.56,.05,.06,{...K,at:[0,top+.7,7.18]});g.cx(.03,.62,{...S,at:[0,top+.62,7.18]},8);
  /* the domes: a sand box, the steam dome, a second sand box, all low against the tunnels; the turret, safety valves, whistle */
  const dome=(z,l,w,hh)=>{const R=[],n=7;for(let k=0;k<=n;k++){const a=k/n*PI,q=Math.pow(Math.sin(a),.42);R.push({z:z-l/2*Math.cos(a),w:Math.max(.05,w*q),h:Math.max(.05,2*(hh+.3)*q),yc:top-.3,e:3})}g.add(loftP(R,28,()=>[lin(BK),.3,.12,0],true,true));};
  dome(4.0,1.7,1.05,.36);dome(1.35,1.15,.95,.32);dome(-1.0,1.7,1.05,.36);for(const z of[3.6,4.4,-1.4,-.6]){g.cyl(.17,.17,.05,18,{...P,at:[0,top+.36,z]});F.cyl(.03,.03,.06,8,{...S,at:[0,top+.41,z]})}
  for(const z of[2.35,2.7])F.lathe([[.09,0],[.09,.14],[.12,.16],[.12,.2],[.07,.22],[.07,.34],[.03,.38],[0,.38]],{...BR,at:[z>2.5?.22:-.22,top-.03,z]},12);
  for(const x of[-.34,0,.34])g.lathe([[.1,0],[.1,.12],[.13,.14],[.13,.2],[.08,.22],[.08,.36],[0,.38]],{...BR,at:[x,top-.06,-3.1]},12);g.box(1.25,.24,.5,{...P,at:[0,top+.03,-4.6]});for(const x of[-.45,-.15,.15,.45]){F.tube([x,top+.15,-4.6],[x,top+.36,-4.6],.02,.02,S,6);F.add(torP(.07,.014,12,5),{...RD,at:[x,top+.36,-4.6]})}
  g.lathe([[.045,0],[.045,.12],[.1,.14],[.1,.42],[.05,.46],[0,.47]],{...BR,at:[-.62,top-.12,5.1]},12);g.cx(.17,.5,{...P,at:[.36,top+.13,-2.35]},16);g.cx(.1,.62,{...P,at:[.36,top+.13,-2.35]},12);F.tube([.36,top+.28,-2.35],[.36,top+.5,-2.35],.035,.035,P,8);
  /* the handrails on their stanchions, washout plugs and staybolt caps along the firebox */
  for(const sx of[-1,1]){const hx=z=>z>1.2?1.15:z>-1.4?1.2:1.42,q=[[5.45,1.17],[1.6,1.22],[-1.2,1.25],[-1.9,1.43],[-5.0,1.46]].map(([z,x])=>[sx*x,3.66,z]);bbPipe(g,q,.02,S,6);for(let z=5.2;z>-5;z-=.93){const x=z>1.6?lerp(1.22,1.17,(z-1.6)/3.85):z>-1.2?1.235:1.45;F.tube([sx*(x-.12),3.62,z],[sx*x,3.66,z],.015,.015,S,5);F.add(sphP(.032,8,6),{...S,at:[sx*x,3.66,z]})}
    for(let a=0;a<9;a++)for(const y of[2.72,3.12]){const z=-2.15-a*.33;F.cx(.04,.05,{...P,at:[sx*(y<3?1.425:1.42),y,z]},8)}for(let a=0;a<4;a++)g.cx(.07,.05,{...BR,at:[sx*1.3,3.86-.0,-2.5-a*.8]},10)}
  /* ---- the running board, high along the boiler, its lip, brackets, the steps down to the pilot deck ---- */
  for(const sx of[-1,1]){const x0=1.06,z0=5.85,z1=c0,L=z0-z1;g.box(W-x0,.045,L,{c:0x55595e,r:.7,m:.15,at:[sx*(W+x0)/2,rp,(z0+z1)/2]});g.box(.05,.13,L,{...K,at:[sx*W,rp-.035,(z0+z1)/2]});g.box(.056,.022,L,{c:0xc9ccce,r:.45,m:.2,at:[sx*W,rp+.022,(z0+z1)/2]});
    for(let z=5.5;z>-5;z-=1.32)F.box(.44,.05,.05,{...P,rot:[0,0,sx*.35],at:[sx*1.33,rp-.12,z]});
    for(let k=0;k<3;k++)g.box(.42,.035,.22,{c:0x55595e,r:.7,m:.15,at:[sx*1.38,rp-.16-k*.17,z0+.14+k*.23]});for(const x of[1.17,1.59])g.seg([sx*x,rp-.02,z0+.02],[sx*x,dy+.02,z0+.82],.045,K);bbPipe(g,[[sx*1.57,dy+.02,6.75],[sx*1.57,dy+.98,6.72],[sx*1.57,rp+.95,5.7],[sx*1.3,rp+1.25,5.3]],.019,S,6)}
  /* the pipes: exhaust from the rear cylinders forward under the running board to the smokebox, steam from the smokebox down to
     the front cylinders and along the boiler to the rear ones; lagged, with bright bands at the joints */
  for(const sx of[-1,1]){const x=sx*1.36;bbPipe(g,[[x,1.85,1.12],[x,2.02,1.6],[x,2.02,4.95],[x*.93,2.25,5.5],[sx*1.02,2.75,5.95]],.17,P,14);for(const z of[1.8,2.7,3.6,4.5])g.add(cylP(.182,.182,.045,14,false),{...S,rot:[PI/2,0,0],at:[x,2.02,z]});g.cz(.215,.1,{...P,at:[x,2.02,3.15]},14);
    bbPipe(g,[[sx*1.05,3.1,6.35],[sx*1.33,2.75,6.45],[sx*1.38,2.2,6.52],[x,1.9,6.55]],.19,GP,14);g.cyl(.25,.25,.06,16,{...P,at:[sx*1.38,2.16,6.53]});
    bbPipe(g,[[sx*.98,3.92,1.0],[sx*1.24,3.4,.75],[sx*1.32,2.75,.6],[sx*1.38,2.45,.55],[x,1.9,.55]],.13,P,12);
    bbPipe(g,[[sx*1.08,3.98,4.9],[sx*1.14,3.86,3.6],[sx*1.17,3.86,1.0]],.035,P,6);bbPipe(F,[[sx*1.2,2.7,5.2],[sx*1.24,2.72,1.5],[sx*1.27,2.72,-1.3],[sx*1.47,2.6,-2.1],[sx*1.47,2.6,-5.0]],.04,P,6);bbPipe(F,[[sx*1.2,2.56,5.2],[sx*1.24,2.58,1.5],[sx*1.27,2.58,-1.3],[sx*1.48,2.49,-2.1],[sx*1.48,2.49,-5.0]],.022,{c:0x9a6a42,r:.4,m:.7},6);
    /* air reservoirs, the cooling coils over them, the lubricators on the board, the injector and the feedwater pump */
    g.cz(.2,2.5,{...K,at:[sx*1.3,2.02,-2.75]},18);for(const e of[-1.25,1.25])g.add(sphP(.2,16,8),{...K,s:[1,1,.55],at:[sx*1.3,2.02,-2.75+e]});for(const e of[-.8,0,.8])g.add(cylP(.21,.21,.05,18,false),{...S,rot:[PI/2,0,0],at:[sx*1.3,2.02,-2.75+e]});
    for(const y of[1.78,1.7])F.tube([sx*1.5,y,-1.4],[sx*1.5,y,-4.2],.022,.022,P,6);
    for(const z of[5.2,-.55]){g.box(.26,.32,.46,{...P,at:[sx*1.42,rp+.19,z]});g.box(.28,.04,.48,{...S,at:[sx*1.42,rp+.36,z]});for(let k=0;k<5;k++)F.tube([sx*1.54,rp+.1,z-.16+k*.08],[sx*1.4,rp-.1,z-.5+k*.1],.008,.008,{c:0x9a6a42,r:.4,m:.7},4);F.box(.03,.4,.03,{...S,at:[sx*1.57,rp-.05,z-.3]})}
    const jz=-4.55;g.cz(.13,.55,{...(sx>0?BR:P),at:[sx*1.42,1.9,jz]},12);g.cyl(.09,.09,.3,10,{...P,at:[sx*1.42,2.1,jz+.1]});bbPipe(g,[[sx*1.42,1.9,jz-.2],[sx*1.44,1.45,jz-.6],[sx*1.3,1.1,jz-1.6],[sx*1.1,1.05,c1+.2]],.06,P,8)}
  /* ---- the engine beds, the two units' cylinders, valve chests, guides and gear ---- */
  for(const sx of[-1,1]){bbBed(g,sx*.56,.2,7.4,.74,1.42,[6.9,5.95,4.34,3.02,1.7,.4],M);bbBed(g,sx*.56,-7.5,.1,.74,1.42,[-.1,-1.41,-2.73,-4.05,-5.1,-6.15,-7.2],M)}g.box(1.05,.4,14.2,{c:0x2a2c2f,r:.85,at:[0,1.12,-.1]});
  for(const zc of[6.55,.55])for(const sx of[-1,1]){const x=sx*1.36;g.cz(.43,1.2,{...K,at:[x,1.2,zc]},32);g.box(.62,.62,1.05,{...K,at:[sx*1.14,1.5,zc]});g.cz(.265,1.5,{...K,at:[sx*1.38,1.86,zc]},22);for(const e of[-.66,.66]){g.cz(.475,.09,{...P,at:[x,1.2,zc+e]},32);g.cz(.29,.08,{...P,at:[sx*1.38,1.86,zc+e*1.12]},22)}
    g.lathe([[.4,0],[.38,.05],[.2,.09],[.1,.13],[0,.13]],{...S,m:.6,rot:[PI/2,0,0],at:[x,1.2,zc+.7]},28);g.lathe([[.22,0],[.2,.05],[.08,.1],[0,.1]],{...S,m:.6,rot:[PI/2,0,0],at:[sx*1.38,1.86,zc+.78]},20);g.cz(.12,.3,{...P,at:[x,1.2,zc-.85]},14);
    for(let k=0;k<16;k++){const a=k/16*2*PI;F.cz(.024,.05,{...S,at:[x+Math.cos(a)*.43,1.2+Math.sin(a)*.43,zc+.715]},6);if(k%2)F.cz(.018,.05,{...S,at:[sx*1.38+Math.cos(a)*.255,1.86+Math.sin(a)*.255,zc+.785]},6)}
    for(const e of[-.42,.42])g.add(cylP(.44,.44,.04,32,false),{...S,rot:[PI/2,0,0],at:[x,1.2,zc+e]});for(const e of[-.5,0,.5])F.tube([x,.78,zc+e],[sx*1.42,.46,zc+e+.1],.018,.018,S,5);F.cyl(.05,.05,.16,8,{...BR,at:[sx*1.5,1.62,zc+.35]});
    /* the crosshead guides, the yoke that holds them, the reverse link in its bracket, the valve rods */
    for(const y of[1.45,.97])g.box(.12,.06,1.5,{...S,at:[x,y,zc-1.45]});g.box(.7,.9,.12,{...M,at:[sx*1.15,1.5,zc-2.25]});g.box(.16,.7,.08,{...P,at:[sx*1.32,1.2,zc-2.2]});g.box(.1,.62,.34,{...M,at:[sx*1.1,1.86,zc-1.0]});g.box(.05,.56,.13,{...S,at:[sx*1.2,1.8,zc-.96]});F.tube([sx*1.24,1.9,zc-1.0],[sx*1.38,1.88,zc-.72],.028,.028,S,6);F.tube([sx*1.42,1.86,zc-.8],[sx*1.42,1.26,zc-1.05],.028,.028,S,6)}
  /* the drivers, brake shoes, sand pipes; the rods */
  const wm=bbWheel(dr,16,{pin:1}),wM=bbWheel(dr,16,{pin:1,main:1}),tw=bbWheel(.56,12,{white:false}),tt=bbWheel(.55,12,{white:false});
  bbWheels(v,front.filter((_,k)=>k!==2),wm,dr);bbWheels(v,[front[2]],wM,dr);bbWheels(v,rear.filter((_,k)=>k!==2),wm,dr);bbWheels(v,[rear[2]],wM,dr);bbWheels(v,[8.75,6.7],tw,.56);bbWheels(v,[-5.7,-6.95],tt,.55);
  for(const sx of[-1,1]){for(const z of[...front,...rear]){F.box(.12,.46,.1,{c:0x2c2826,r:.85,rot:[.12,0,0],at:[sx*.73,dr+.05,z-dr*.82]});F.tube([sx*.62,1.35,z-dr*.7],[sx*.66,.72,z-dr*.86],.028,.028,P,5)}
    for(const[zd,zs]of[[4.0,[5.0,3.68]],[4.0,[2.36]],[-1.0,[-.75,-2.07]],[-1.0,[-3.39]]])for(const zw of zs){const zt=zw+.66;bbPipe(F,[[sx*.5,top-.05,zd],[sx*1.1,3.75,(zd+zt)/2],[sx*1.25,2.7,zt],[sx*1.0,1.7,zt],[sx*.78,.2,zt+.05]],.018,P,5)}}
  const mk=f=>{const q=new GB();f(q);return q.mesh()};const RO={c:0xc4c8ca,r:.24,m:.75},RI={c:0x7c8185,r:.4,m:.6};
  const crod=mk(q=>{q.box(.07,.15,3.96,RO);q.box(.078,.07,3.7,RI);for(const z of[-1.98,-.66,.66,1.98]){q.cx(.15,.1,RO,18);q.I.length;q.cx(.15,.1,{...RO,at:[0,0,z]},18);q.cx(.075,.14,{...RI,at:[0,0,z]},12)}for(const z of[-1.35,1.35])q.cx(.05,.1,{...RI,at:[0,0,z]},10)});
  const conrod=mk(q=>{q.box(.07,.19,1,RO);q.box(.08,.09,.86,RI)}),ecc=mk(q=>q.box(.05,.09,1,RO)),pist=mk(q=>{q.cz(.05,1.1,{...RO,at:[0,0,.5]},12);q.box(.16,.4,.36,{c:0x8d9296,r:.35,m:.6});q.box(.2,.09,.5,{...RO,at:[0,.22,0]});q.box(.2,.09,.5,{...RO,at:[0,-.2,0]});q.cx(.08,.3,{...RO,at:[0,0,0]},12)});
  const U=front[2]-rear[2];for(const[dz,ph]of[[0,0],[U,.8]])for(const sx of[-1,1])v.parts.push({m:crod,kind:'crod',side:sx,dz,ph},{m:conrod,kind:'conrod',side:sx,dz,ph},{m:pist,kind:'piston',side:sx,dz,ph},{m:ecc,kind:'ecc',side:sx,dz,ph});
  v.rod={px:1.0,cx:1.36,cx2:1.18,ex:1.2,wy:dr,rc:.36,erc:.24,wz:rear[2],wmid:(rear[0]+rear[3])/2,cy:1.2,lr:3.05,link:[rear[0]+.5,1.7]};
  /* ---- the leading truck under the pilot deck; the trailing truck under the cab ---- */
  const truck=(za,zb,r,yt,x)=>{const zm=(za+zb)/2,L=Math.abs(za-zb);for(const sx of[-1,1]){const X=sx*x;g.box(.13,.2,L+.75,{...M,at:[X,yt,zm]});g.box(.13,.16,L-.9,{...M,at:[X,yt-.4,zm]});for(const s of[-1,1])g.box(.12,.16,.62,{...M,rot:[s*.72,0,0],at:[X,yt-.2,zm+s*(L/2-.5)]});
      for(const z of[za,zb]){g.box(.17,.42,.36,{...P,at:[X,r+.04,z]});g.cx(.13,.09,{...S,at:[X+sx*.1,r,z]},18);F.cx(.05,.13,{...RI,at:[X+sx*.1,r,z]},8);for(let k=0;k<4;k++){const q=k/4*2*PI+.78;F.cx(.016,.12,{...RI,at:[X+sx*.1,r+Math.cos(q)*.09,z+Math.sin(q)*.09]},6)}}
      for(let k=0;k<4;k++)g.box(.13,.032,L*.8-k*.24,{...P,at:[X,yt+.13+k*.036,zm]})}g.box(2*x,.2,.4,{...M,at:[0,yt,zm]})};
  truck(8.75,6.7,.56,1.26,.92);g.cyl(.18,.18,.4,14,{...M,at:[0,1.5,7.75]});truck(-5.7,-6.95,.55,1.24,.95);
  /* ---- the front end: the pilot deck, the end beam, the pumps, the housing with its grilles, the headlight and boards ---- */
  g.box(3.1,.07,dz1-dz0+.1,{c:0x55595e,r:.7,m:.15,at:[0,dy-.035,(dz0+dz1)/2-.05]});for(const sx of[-1,1]){g.box(.07,.2,dz1-dz0,{...K,at:[sx*1.55,dy-.07,(dz0+dz1)/2]});g.box(.076,.022,dz1-dz0,{c:0xc9ccce,r:.45,m:.2,at:[sx*1.55,dy+.022,(dz0+dz1)/2]});g.box(.12,.4,dz1-7.4,{...M,at:[sx*.56,1.5,(dz1+7.4)/2]});for(const z of[7.6,8.7,9.7])F.seg([sx*1.5,dy-.1,z],[sx*.6,1.4,z],.06,M)}
  g.box(3.1,.5,.18,{...K,at:[0,dy-.27,dz1-.07]});g.box(3.12,.03,.2,{c:0xc9ccce,r:.45,m:.2,at:[0,dy-.02,dz1-.07]});for(let k=0;k<12;k++)F.add(sphP(.022,6,4),{...P,at:[-1.4+k*.2545,dy-.42,dz1+.03]});
  const hh=1.12,hz=dz1-.6,hf=dz1-.12;g.add(loftP([{z:hz-.46,w:2.62,h:hh,yc:dy+hh/2,e:14},{z:hf-.05,w:2.62,h:hh,yc:dy+hh/2,e:14},{z:hf,w:2.54,h:hh-.08,yc:dy+hh/2,e:14}],40,()=>[lin(BK),.34,.12,0],true,true));g.box(2.72,.05,1.06,{...P,at:[0,dy+hh+.02,hz-.0]});
  for(const s of[-1,1]){decal(D,[s*.62,dy+hh/2,hf+.012],[1,0,0],[0,1,0],1.06,.88,A.R.grl,{r:.45,m:.15});for(let k=0;k<9;k++)F.box(.94,.018,.05,{...P,rot:[-.6,0,0],at:[s*.62,dy+.2+k*.09,hf+.028]});decal(D,[s*1.318,dy+hh/2,hz-.05],[0,0,-s],[0,1,0],.62,.7,A.R.grl,{r:.45,m:.15})}
  g.box(.07,hh-.1,.03,{...P,at:[0,dy+hh/2,hf+.01]});
  const hy=dy+hh+.4,lz=hf-.02;g.box(.56,.1,.62,{...K,at:[0,dy+hh+.08,lz-.3]});g.cz(.33,.52,{...K,at:[0,hy,lz-.3]},30);g.lathe([[.33,0],[.2,.12],[0,.15]],{...K,rot:[-PI/2,0,0],at:[0,hy,lz-.56]},24);g.add(torP(.325,.03,32,8),{c:0xc9ccce,r:.22,m:.8,rot:[PI/2,0,0],at:[0,hy,lz-.03]});g.cz(.3,.02,{c:0xfff6dc,e:.55,r:.08,at:[0,hy,lz-.05]},28);
  F.add(torP(.17,.01,20,5),{c:0xd8d4c0,r:.3,rot:[PI/2,0,0],at:[0,hy,lz-.03]});g.box(.74,.035,.34,{...K,at:[0,hy+.365,lz-.12]});v.lamps.push([0,hy,lz,.27]);
  g.box(.62,.28,.12,{...K,at:[.76,hy-.08,lz-.16]});decal(D,[.76,hy-.08,lz-.095],[1,0,0],[0,1,0],.58,.24,A.R.board,{r:.25,e:.15});g.box(.05,.24,.06,{...K,at:[.76,dy+hh+.14,lz-.2]});g.cz(.25,.05,{...K,at:[-.74,hy-.04,lz-.13]},26);decal(D,[-.74,hy-.04,lz-.1],[1,0,0],[0,1,0],.44,.44,A.R.disc,{r:.3});g.box(.05,.24,.06,{...K,at:[-.74,dy+hh+.12,lz-.2]});
  /* the two air pumps behind it: ribbed steam cylinders over air cylinders */
  for(const sx of[-1,1]){const px=sx*.9,pz=dz1-1.85;g.cyl(.23,.23,.5,20,{...P,at:[px,dy+.33,pz]});g.cyl(.2,.2,.46,20,{...P,at:[px,dy+1.0,pz]});g.cyl(.12,.12,.22,14,{...S,at:[px,dy+.67,pz]});for(const y of[.06,.6,.78,1.24])g.cyl(.255,.255,.05,20,{...K,at:[px,dy+y,pz]});g.lathe([[.2,0],[.16,.06],[0,.1]],{...K,at:[px,dy+1.26,pz]},18);for(let k=0;k<5;k++)F.cyl(.245,.245,.016,20,{c:0x7c8185,r:.45,m:.4,at:[px,dy+.15+k*.09,pz]});
    bbPipe(g,[[px,dy+1.05,pz-.18],[sx*.95,dy+1.15,pz-.5],[sx*.9,sy+.3,7.55]],.05,P,8);bbPipe(g,[[px,dy+.3,pz-.2],[sx*1.15,dy+.22,pz-.5],[sx*1.3,dy+.2,7.2]],.045,P,8);
    /* handrails round the deck, the class lamps, the steps */
    const X=sx*1.5;bbPipe(g,[[X,dy,dz1-.12],[X,dy+1.02,dz1-.12],[X,dy+1.02,7.1],[X,dy,7.1]],.02,S,6);for(const z of[dz1-1.1,dz1-2.1])g.tube([X,dy,z],[X,dy+1.02,z],.016,.016,S,6);F.tube([X,dy+.52,dz1-.12],[X,dy+.52,7.1],.013,.013,S,5);
    g.box(.15,.2,.15,{...K,at:[sx*1.2,dy+hh+.16,lz-.2]});mtLamp(g,F,[sx*1.2,dy+hh+.17,lz-.12],.05,0xe8f0e0,.25,0x9a9ea1);
    for(let k=0;k<3;k++)g.box(.36,.035,.24,{c:0x55595e,r:.7,m:.15,at:[sx*1.42,.55+k*.36,8.05]});for(const e of[-.13,.13])g.box(.03,1.25,.03,{...K,at:[sx*1.55,1.12,8.05+e]});
    g.box(.5,.05,.3,{c:0x55595e,r:.7,m:.15,at:[sx*1.25,.42,dz1+.12]});for(const x of[1.05,1.45])F.tube([sx*x,.42,dz1+.12],[sx*x,1.3,dz1],.018,.018,K,5)}
  /* the pilot: cast bars between a beam and a sill, drawn to a shallow point; a dark plate behind; the coupler and hoses */
  {const N=8,pt=(x,y)=>{const u=(1.3-y)/1.08,a=Math.abs(x)/1.42;return[x,y,dz1+.02+u*(.74-.52*Math.pow(a,1.7))]};for(let k=-N;k<N;k++){const x0=k/N*1.42,x1=(k+1)/N*1.42;g.seg(pt(x0,1.24),pt(x1,1.24),.13,K);g.seg(pt(x0,.26),pt(x1,.26),.13,K);const xm=(x0+x1)/2,a=pt(xm,.26),b=pt(xm,1.24),d=sub3(b,a),L=Math.hypot(...d),Y=nrm3(d),X=[1,0,0],Z=cross3(X,Y);g.add(boxP(.085,L,.1),{...K,R:basis(X,Y,Z),at:lerp3(a,b,.5)});
      const q=[[x0,.26],[x1,.26],[x1,1.24],[x0,1.24]].map(([x,y])=>{const p=pt(x,y);return[p[0],p[1],p[2]-.12]});g.add({p:[].concat(...q),n:computeNormals([].concat(...q),[0,1,2,0,2,3]),i:[0,1,2,0,2,3]},DK)}}
  g.box(.5,.34,.4,{...P,at:[0,1.06,dz1+.3]});g.box(.3,.3,.26,{...M,at:[0,1.04,dz1+.6]});g.box(.17,.34,.3,{c:0x6a6e72,r:.5,m:.4,at:[-.12,1.04,dz1+.82]});g.box(.1,.3,.2,{c:0x6a6e72,r:.5,m:.4,rot:[0,.5,0],at:[.14,1.04,dz1+.8]});F.cyl(.03,.03,.44,8,{...S,at:[.12,1.04,dz1+.72]});
  for(const s of[-1,1]){bbPipe(F,[[s*1.4,1.5,dz1+.06],[s*.3,1.5,dz1+.1],[s*.12,1.24,dz1+.6]],.018,S,5);bbPipe(F,[[s*.48,1.36,dz1+.05],[s*.5,1.12,dz1+.34],[s*.56,.8,dz1+.62]],.035,{c:0x26282a,r:.85},7);F.box(.07,.07,.1,{...S,at:[s*.56,.77,dz1+.64]})}
  /* ---- the cab ---- */
  const cc=(c0+c1)/2,cl=c0-c1,fl=2.03;g.box(3.1,.06,cl,{c:0x4a4034,r:.9,mode:2,at:[0,fl,cc]});
  for(const sx of[-1,1]){const X=sx*1.55;g.box(.06,1.0,cl,{...K,at:[X,2.52,cc]});for(const[a,b]of[[c0,-5.54],[-6.16,-6.865],[-7.485,c1]])g.box(.06,.76,a-b,{...K,at:[X,3.38,(a+b)/2]});g.box(.06,.36,cl,{...K,at:[X,3.92,cc]});g.box(.07,.12,cl+.04,{...P,at:[X,1.99,cc]});
    for(const z of[-5.85,-7.175]){decal(G,[X-sx*.01,3.38,z],[0,0,-sx],[0,1,0],.62,.72,[0,0,0,0],{c:0x55707e,r:.05,m:.3});for(const e of[-.33,.33])g.box(.085,.76,.045,{c:0x8d9195,r:.4,m:.4,at:[X,3.38,z+e]});for(const y of[3.02,3.74])g.box(.085,.045,.7,{c:0x8d9195,r:.4,m:.4,at:[X,y,z]});F.box(.085,.7,.03,{c:0x8d9195,r:.4,m:.4,at:[X,3.38,z+.03]});g.box(.2,.03,.78,{...K,rot:[0,0,-sx*.35],at:[X+sx*.1,3.86,z]})}
    decal(D,[sx*1.583,2.55,cc],[0,0,-sx],[0,1,0],1.38,.92,A.R.num,{r:.32,m:.05});g.box(.1,.07,2.2,{c:0x5c4a38,r:.7,at:[X+sx*.05,3.0,cc]});
    for(let k=0;k<24;k++)for(const y of[2.1,4.04])F.add(sphP(.016,6,4),{...K,at:[sx*1.583,y,c1+.08+k*.1175]});for(const z of[c0-.06,c1+.06])for(let k=0;k<14;k++)F.add(sphP(.016,6,4),{...K,at:[sx*1.583,2.14+k*.14,z]});
    for(const z of[c1-.06,c1+.48])g.tube([sx*1.63,1.5,z],[sx*1.63,3.5,z],.02,.02,S,7);for(let k=0;k<4;k++){g.box(.34,.035,.46,{c:0x55595e,r:.7,m:.15,at:[sx*1.45,.55+k*.36,c1+.21]})}for(const e of[-.02,.44])g.box(.03,1.5,.05,{...K,at:[sx*1.6,1.25,c1+e]});
    g.box(.17,.6,.06,{...K,at:[sx*1.465,3.75,c0]});decal(G,[sx*1.12,3.75,c0+.04],[1,0,0],[0,1,0],.52,.6,[0,0,0,0],{c:0x55707e,r:.05,m:.3});for(const y of[3.45,4.05])g.box(.58,.04,.09,{c:0x8d9195,r:.4,m:.4,at:[sx*1.12,y,c0+.02]});for(const x of[.86,1.38])g.box(.04,.62,.09,{c:0x8d9195,r:.4,m:.4,at:[sx*x,3.75,c0+.02]})}
  g.box(3.1,1.45,.06,{...K,at:[0,2.725,c0]});g.box(3.1,.12,.06,{...K,at:[0,4.12,c0]});g.box(1.72,.6,.06,{...K,at:[0,3.75,c0]});
  {const p=[],i=[],N=14,z0=c0+.2,z1=c1-.42;for(let k=0;k<=N;k++){const a=-1+2*k/N,x=a*1.68,y=4.4-.36*Math.pow(Math.abs(a),2.6);p.push(x,y,z0,x,y,z1)}for(let k=0;k<N;k++){const a=k*2;i.push(a,a+2,a+1,a+1,a+2,a+3);i.push(a,a+1,a+2,a+1,a+3,a+2)}const top_=[];const q=[],j=[];for(let k=0;k<N;k++){const a=k*6,b=(k+1)*6,s=q.length/3;q.push(p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2],p[b+3],p[b+4],p[b+5],p[a+3],p[a+4],p[a+5]);j.push(s,s+1,s+2,s,s+2,s+3);const s2=q.length/3;q.push(p[a],p[a+1]-.05,p[a+2],p[b],p[b+1]-.05,p[b+2],p[b+3],p[b+4]-.05,p[b+5],p[a+3],p[a+4]-.05,p[a+5]);j.push(s2,s2+2,s2+1,s2,s2+3,s2+2)}g.add({p:q,n:computeNormals(q,j),i:j},K);
    for(const z of[z0,z1])for(let k=0;k<N;k++){const a=-1+2*k/N,b=-1+2*(k+1)/N,f=u=>[u*1.68,4.375-.36*Math.pow(Math.abs(u),2.6),z];g.seg(f(a),f(b),.055,P)}for(const z of[-5.9,-6.9,-7.7])for(let k=1;k<N-1;k++){const a=-1+2*k/N,b=-1+2*(k+1)/N,f=u=>[u*1.68,4.405-.36*Math.pow(Math.abs(u),2.6),z];F.seg(f(a),f(b),.02,P)}
    g.box(.95,.1,.85,{...P,at:[0,4.44,-6.4]});F.box(.8,.03,.02,{...S,at:[0,4.5,-6.0]})}
  const it=v.it,bz=c0-.06;it.cz(1.1,.06,{c:0x2a2826,r:.55,m:.6,at:[0,top-1.15,bz]},28);it.box(.6,.42,.05,{c:0x231d19,r:.5,m:.5,at:[0,2.3,bz-.06]});it.box(.5,.3,.04,{c:0xff7a20,e:6,r:.6,at:[0,2.3,bz-.09]});
  v.cab=[-1.0,3.6,-6.15];v.smoke=[0,top+.62,6.4];v.kind='bigboy';shiftV(v,-1.1);return v}
/* move a whole vehicle along its length (geometry, wheels and rods, cab, smoke, lamps) and lengthen it to match */
function shiftV(v,dz){for(const g of[v.g,v.gl,v.it,v.dc,v.fg]){if(!g)continue;for(let k=2;k<g.P.length;k+=3)g.P[k]+=dz}
  for(const p of v.parts)p.z=(p.z||0)+dz;if(v.cab)v.cab[2]+=dz;if(v.smoke)v.smoke[2]+=dz;for(const l of v.lamps)l[2]+=dz;
  if(v.rod){v.rod.wz+=dz;v.rod.wmid+=dz;if(v.rod.link)v.rod.link=[v.rod.link[0]+dz,v.rod.link[1]]}v.len+=Math.abs(dz)*2}
/* the tender: a 4-wheel truck in front and five axles in one cast bed behind (the "centipede"), the long welded tank
   with UNION PACIFIC along it, the coal bunker's raised sides, the deck with its hatches, the ladder and back-up light */
function buildBigBoyTender(){const L=11.2,h=L/2,v=newV(L,3.9),g=v.g,D=v.dc,F=v.fg;v.smooth=true;const{BK,FR}=BB;
  const T=(x,t,w,hh,s)=>{x.fillStyle='#f2f2ec';x.font=`700 ${s}px ${BB.FONT}`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,w,hh+s*.04)},bk=linCss(BK);
  const A=atlas({name:[1020,92,(x,w,hh)=>{x.fillStyle=bk;x.fillRect(0,0,w,hh);const t='UNION PACIFIC';x.fillStyle='#f2f2ec';x.font=`700 84px ${BB.FONT}`;x.textAlign='center';x.textBaseline='middle';const st=[...t],ws=st.map(c=>x.measureText(c).width),sum=ws.reduce((a,b)=>a+b),gap=(w-40-sum)/(st.length-1);let p=20;st.forEach((c,k)=>{x.fillText(c,p+ws[k]/2,hh/2+4);p+=ws[k]+gap})}],
    num:[240,90,(x,w,hh)=>{x.fillStyle=bk;x.fillRect(0,0,w,hh);T(x,'4014',w/2,hh/2,80)}]});v.atlas=A.tex;
  const K={c:BK,r:.34,m:.12},M={c:FR,r:.6,m:.15},P={c:0x555a5f,r:.45,m:.18},S={c:BB.ST,r:.28,m:.75},RI={c:0x7c8185,r:.4,m:.6},ring=(z,t,w=3.12)=>({z,w,bot:1.22,top:t,shape:'bbt'}),col=()=>[lin(BK),.32,.12,0],Y=4.02,YB=4.5,zb=.7;
  g.add(profLoftP([ring(-h+.12,Y-.06,3.02),ring(-h+.2,Y),ring(zb,Y),ring(zb+.02,YB),ring(h-.2,YB),ring(h-.12,YB-.06,3.02)],56,col,true,true));
  /* the coal, heaped inside the bunker's sides; the deck behind, its two water hatches, the vents */
  b5Coal(g,zb+.35,h-.45,YB-.05,1.12,.34,5);for(const s of[-1,1])g.box(.06,.16,h-zb-.3,{...K,at:[s*1.27,YB+.03,(zb+h)/2]});for(const z of[zb+.15,h-.25])g.box(2.5,.16,.06,{...K,at:[0,YB+.03,z]});
  for(const z of[-1.3,-3.3]){g.box(.95,.14,1.15,{...P,at:[0,Y+.05,z]});g.box(1.0,.04,1.2,{...K,at:[0,Y+.14,z]});F.box(.06,.06,1.0,{...S,at:[-.42,Y+.18,z]});F.tube([.2,Y+.18,z-.2],[.2,Y+.18,z+.2],.015,.015,S,5)}for(const x of[-.75,.75])g.cyl(.07,.07,.24,10,{...P,at:[x,Y+.1,-4.5]});g.box(2.0,.03,h+zb-.6,{c:0x55595e,r:.75,m:.1,at:[0,Y+.012,(zb-h)/2]});
  for(const sx of[-1,1]){const X=sx*1.56;decal(D,[X+sx*.004,2.72,-.15],[0,0,-sx],[0,1,0],8.3,.66,A.R.name,{r:.32,m:.05});
    /* the tank's welded seams and the lap along the bunker; handrails */
    for(const z of[-3.6,-1.5,.7,2.9])F.box(.012,2.1,.03,{c:0x4a4e53,r:.4,m:.2,at:[X,2.35,z]});g.box(.03,.05,L-.5,{c:0x5b5f64,r:.35,m:.4,at:[X+sx*.004,1.42,0]});g.box(.05,.03,L-.4,{c:0xc9ccce,r:.45,m:.2,at:[X-sx*.03,1.27,0]});
    bbPipe(g,[[sx*1.38,Y-.12,-h+.3],[sx*1.38,Y+.32,-h+.35],[sx*1.38,Y+.32,zb-.1],[sx*1.38,Y-.05,zb-.1]],.02,S,6);for(let z=-4.2;z<zb-.4;z+=1.1)F.tube([sx*1.38,Y-.12,z],[sx*1.38,Y+.32,z],.015,.015,S,5);
    for(const z of[h-.28,-h+.28])g.tube([X+sx*.06,1.4,z],[X+sx*.06,3.3,z],.018,.018,S,6);for(const z of[h-.35,-h+.4])for(let k=0;k<3;k++)g.box(.3,.035,.4,{c:0x55595e,r:.7,m:.15,at:[sx*1.42,.5+k*.33,z]});
    /* the front truck, the cast bed over the five fixed axles with its equalisers and roller bearing boxes */
    const x=sx*.98;g.box(.13,.2,2.15,{...M,at:[x,.92,3.62]});g.box(.13,.24,.62,{...M,at:[x,.62,3.62]});for(const s of[-1,1])g.box(.12,.15,.5,{...M,rot:[s*.7,0,0],at:[x,.78,3.62+s*.42]});for(const s of[-.16,.16])g.cyl(.09,.09,.24,10,{...P,at:[x,.84,3.62+s]});
    g.box(.13,.26,6.5,{...M,at:[x,1.02,-1.2]});for(let k=0;k<4;k++){const z=.725-k*1.28;g.box(.12,.16,.7,{...M,at:[x,.56,z]});for(const s of[-1,1])g.box(.11,.13,.5,{...M,rot:[s*.75,0,0],at:[x,.74,z+s*.36]});F.cyl(.07,.07,.3,10,{...P,at:[x,.78,z]})}
    for(const z of[4.28,2.96,1.36,.08,-1.2,-2.48,-3.76]){g.box(.18,.36,.32,{...P,at:[x,.54,z]});g.cx(.13,.1,{...S,at:[x+sx*.11,.5,z]},18);F.cx(.05,.14,{...RI,at:[x+sx*.11,.5,z]},8);for(let k=0;k<4;k++){const q=k/4*2*PI+.78;F.cx(.015,.13,{...RI,at:[x+sx*.11,.5+Math.cos(q)*.09,z+Math.sin(q)*.09]},6)}F.box(.12,.32,.1,{c:0x2c2826,r:.85,at:[sx*.72,.5,z+.53]})}
    bbPipe(F,[[sx*1.25,1.12,4.9],[sx*1.25,1.12,-4.9]],.03,P,6)}
  bbWheels(v,[4.28,2.96,1.36,.08,-1.2,-2.48,-3.76],bbWheel(.5,10,{white:false}),.5);g.box(1.9,.34,L-.6,{c:0x26282b,r:.85,at:[0,1.05,0]});
  /* the back: the end beam and coupler, ladder, number, back-up light; the front: the apron to the cab */
  g.box(2.9,.36,.14,{...K,at:[0,1.05,-h+.1]});g.box(.32,.28,.5,{...M,at:[0,.98,-h-.1]});g.box(.2,.32,.24,{c:0x6a6e72,r:.5,m:.4,at:[-.08,.98,-h-.38]});for(let k=0;k<9;k++)g.box(.46,.028,.035,{...S,at:[1.05,1.35+k*.3,-h+.04]});for(const x of[.82,1.28])g.tube([x,1.2,-h+.03],[x,4.3,-h+.03],.018,.018,S,6);
  decal(D,[-.15,2.9,-h+.118],[-1,0,0],[0,1,0],1.15,.43,A.R.num,{r:.32,m:.05});g.cz(.17,.24,{...K,at:[0,3.72,-h+.06]},20);g.add(torP(.165,.018,22,6),{...S,rot:[PI/2,0,0],at:[0,3.72,-h-.06]});g.cz(.15,.02,{c:0xfff6dc,e:.2,r:.1,at:[0,3.72,-h-.06]},18);
  for(const s of[-1,1])bbPipe(F,[[s*.45,1.1,-h+.02],[s*.48,.95,-h-.2],[s*.52,.68,-h-.34]],.034,{c:0x26282a,r:.85},7);bbPipe(F,[[-1.35,1.28,-h],[-.3,1.28,-h-.02],[-.14,1.14,-h-.3]],.016,S,5);g.box(2.6,.05,.6,{c:0x55595e,r:.7,m:.15,at:[0,2.0,h+.05]});
  v.kind='tender';return v}
