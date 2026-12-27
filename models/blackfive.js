'use strict';
/* ---------- LMS Stanier Class 5 4-6-0 "Black Five" (1934-51), from photos of 45110 and 45407 ----------
   Drawn as 45407, a regular on the Jacobite: gloss black lined in red and cream, the blue number plate on the smokebox
   door. A tapered boiler with a Belpaire firebox (square shoulders), the top feed's casing in front of the dome, a flared
   chimney, the steam pipes sloping out of the smokebox to the cylinders, a high running plate that sweeps down to the
   red buffer beam with a stay either side, 6 ft drivers with Walschaerts gear, the long ejector pipe on the driver's
   (left) side; Stanier's 4,000 gallon tender, its sides curving in over the coal; British Railways Mark 1 coaches in
   maroon. */
const B5={BK:0x36383d,RD:0xd8402f,CR:0xd8d2bc,LR:0xb03a2c,len:12.0,rp:2.0,yc:2.72,DR:.914,dz:[1.0,-1.13,-3.57],bz:[4.71,2.73],zS:4.86,c0:-3.95,c1:-5.8,W:1.32,FONT:'"Gillius ADF No2","Gillius ADF","Gill Sans",Arial,sans-serif'};
/* the Belpaire firebox: upright sides drawn in at the foot, a nearly flat top with rounded shoulders */
SHAPES.belp=(x,y)=>{x=Math.abs(x);if(y<0||y>1)return false;const w=y<.5?.8+.2*Math.sin(y*Math.PI):1;if(y<=.76||x<=.6)return x<=w;return((x-.6)/.4)**2+((y-.76)/.24)**2<=1};
/* the tender's upright sides, curving in over the coal */
SHAPES.stan=(x,y)=>y>=0&&y<=1&&Math.abs(x)<=(y<.66?1:1-.3*Math.pow((y-.66)/.34,2.1));
/* a flat plate in the side plane: a convex outline of [z, y], from x0 to x1 thick */
function slabP(pts,x0,x1){const p=[],i=[],n=[];const N=pts.length;let ar=0;pts.forEach(([z,y],k)=>{const[z2,y2]=pts[(k+1)%N];ar+=z*y2-z2*y});if(ar<0)pts=pts.slice().reverse();
  const lo=Math.min(x0,x1),hi=Math.max(x0,x1);for(const[x,s]of[[hi,1],[lo,-1]]){const b=p.length/3;pts.forEach(([z,y])=>{p.push(x,y,z);n.push(s,0,0)});for(let k=1;k<N-1;k++)s>0?i.push(b,b+k+1,b+k):i.push(b,b+k,b+k+1)}
  for(let k=0;k<N;k++){const[z,y]=pts[k],[z2,y2]=pts[(k+1)%N],l=Math.hypot(z2-z,y2-y)||1,ny=-(z2-z)/l,nz=(y2-y)/l,b=p.length/3;p.push(lo,y,z,hi,y,z,hi,y2,z2,lo,y2,z2);for(let q=0;q<4;q++)n.push(0,ny,nz);i.push(b,b+1,b+2,b,b+2,b+3)}
  return{p,n,i}}
const B5_ATLAS=()=>{const bk=linCss(B5.BK),F=B5.FONT;return atlas({
  num:[256,96,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);x.fillStyle='#e8cf86';x.font=`700 78px ${F}`;x.textAlign='center';x.textBaseline='middle';x.fillText('45407',w/2,h/2+4)}],
  plate:[256,80,(x,w,h)=>{x.fillStyle='#d8dcde';x.fillRect(0,0,w,h);x.fillStyle='#1c4f9c';x.fillRect(5,5,w-10,h-10);x.fillStyle='#eef0f0';x.font=`700 62px ${F}`;x.textAlign='center';x.textBaseline='middle';'45407'.split('').forEach((c,k)=>x.fillText(c,w/2+(k-2)*42,h/2+4))}],
  shed:[96,96,(x,w,h)=>{x.fillStyle=linCss(0x494c52);x.fillRect(0,0,w,h);x.fillStyle='#d8dcde';x.beginPath();x.ellipse(w/2,34,45,31,0,0,7);x.fill();x.fillStyle='#1c4f9c';x.beginPath();x.ellipse(w/2,34,41,27,0,0,7);x.fill();x.fillStyle='#eef0f0';x.textAlign='center';x.textBaseline='middle';x.font=`700 26px ${F}`;x.fillText('45',w/2,25);x.fillText('J',w/2,48);x.fillStyle='#d8cf8a';x.font=`700 26px ${F}`;x.fillText('S C',w/2,83)}],
  cream:[16,16,(x,w,h)=>{x.fillStyle='#cfc8ae';x.fillRect(0,0,w,h)}],red:[16,16,(x,w,h)=>{x.fillStyle='#b8392c';x.fillRect(0,0,w,h)}],
  crest:[512,400,(x,w,h)=>brCrest(x,w,h,bk)],
  rivet:[512,64,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);for(let k=0;k<32;k++)for(const y of[14,50]){x.fillStyle='#07080a';x.beginPath();x.arc(8+k*16,y+1.5,4,0,7);x.fill();x.fillStyle='#34373c';x.beginPath();x.arc(8+k*16,y,3.4,0,7);x.fill()}}]})};
/* a lined panel: cream outside, red just inside it */
function b5Panel(D,x,y,z,w,h,R){panelLines(D,x,y,z,w,h,R.cream);panelLines(D,x+.001,y,z,w-.09,h-.09,R.red)}
/* coal heaped in a bunker */
function b5Coal(g,z0,z1,y,w,hh,seed){const R=rng(seed),zc=(z0+z1)/2,L=(z1-z0)/2;g.box(w*2,.3,L*2,{c:0x161618,r:.7,at:[0,y-.1,zc]});g.add(sphP(1,14,8),{c:0x141416,r:.55,m:.15,s:[w,hh,L],at:[0,y,zc]});
  for(let k=0;k<190;k++){const a=R()*6.283,q=Math.sqrt(R()),x=Math.cos(a)*q*w*.96,z=zc+Math.sin(a)*q*L*.96,sz=.07+R()*.11;g.box(sz,sz*.8,sz*1.1,{c:R()<.5?0x18181b:0x2c2c31,r:.55+R()*.25,m:.05,rot:[R()*3,R()*3,R()*3],at:[x,y+hh*Math.sqrt(Math.max(0,1-q*q)),z]})}}
function buildBlackFive(){const{BK,RD,CR,LR,len,rp,yc,DR,dz,bz,zS,c0,c1,W}=B5,h=len/2,v=newV(len,3.6),g=v.g,G=v.gl,D=v.dc,F=v.fg;const A=B5_ATLAS();v.atlas=A.tex;
  const K={c:BK,r:.26,m:.3},M={c:0x484a4f,r:.62,m:.25},Sm={c:0x505257,r:.72,m:.15},S={c:0xc8caca,r:.34,m:.5},R={c:RD,r:.4,m:.1},Cr={c:CR,r:.45},Lr={c:LR,r:.45},CU={c:0x9a5a36,r:.3,m:.9},B={c:0xb08a3a,r:.25,m:.95},Wh={c:0xdcdcd4,r:.45},bk=lin(BK);
  /* the frames, the running plate high over the wheels, sweeping down at the front to the buffer beam; its valance lined */
  for(const sx of[-1,1])g.box(.05,.95,10.6,{...M,at:[sx*.56,1.12,.1]});g.box(1.1,.3,10.4,{...M,at:[0,.98,.1]});
  g.box(2*W,.05,4.4-c0,{...M,at:[0,rp,(4.4+c0)/2]});
  const cv=[[4.4,rp],[4.58,1.97],[4.72,1.88],[4.8,1.74],[4.83,1.6],[4.88,1.48],[4.98,1.39],[5.14,1.35],[5.62,1.34]];
  for(const sx of[-1,1]){const X=sx*W;g.box(.04,.2,4.4-c0,{...K,at:[X,rp-.1,(4.4+c0)/2]});g.box(.045,.022,4.4-c0,{...Cr,at:[X+sx*.002,rp-.19,(4.4+c0)/2]});g.box(.045,.016,4.4-c0,{...Lr,at:[X+sx*.002,rp-.05,(4.4+c0)/2]});
    for(let k=0;k<cv.length-1;k++){const[a,ya]=cv[k],[b,yb]=cv[k+1],L=Math.hypot(b-a,yb-ya)+.012,an=-Math.atan2(yb-ya,b-a),q=(d)=>[X,(ya+yb)/2-Math.cos(an)*d,(a+b)/2-Math.sin(an)*d];
      g.box(.04,.2,L,{...K,rot:[an,0,0],at:q(.1)});g.box(.045,.022,L,{...Cr,rot:[an,0,0],at:q(.19).map((t,i)=>i?t:t+sx*.002)});g.box(.045,.016,L,{...Lr,rot:[an,0,0],at:q(.05).map((t,i)=>i?t:t+sx*.002)})}}
  /* the front platform, the upright plate across behind it, the stays */
  g.box(2*W-.04,.05,.92,{...M,at:[0,1.34,5.16]});g.box(2*W-.04,.68,.04,{...K,at:[0,1.68,4.72]});g.box(2*W-.04,.05,.36,{...M,at:[0,rp,4.55]});g.box(1.5,.5,.5,{...K,at:[0,1.58,4.96]});g.cx(.06,1.5,{...K,at:[0,1.83,5.2]},14);
  for(const sx of[-1,1]){g.add(slabP([[4.72,rp+.02],[4.86,rp+.02],[5.5,1.36],[4.72,1.36]],sx*.76,sx*.79),K);g.seg([sx*.79,rp+.03,4.84],[sx*.79,1.38,5.5],.03,{c:0x5d6266,r:.4,m:.4});g.box(.3,.03,.12,{...M,at:[sx*1.06,1.72,4.8]})}
  /* the buffer beam, red with rows of rivets; buffers, drawhook, hoses, lamps */
  g.box(2.6,.5,.09,{...R,at:[0,1.1,5.66]});for(const sx of[-1,1]){g.add(slabP([[5.62,1.35],[5.7,1.35],[5.7,.85],[5.62,.85]],sx*1.3,sx*1.33),R);
    g.lathe([[.0,0],[.19,0],[.19,.04],[.15,.07],[.145,.3],[.1,.31],[.09,.42],[.24,.43],[.25,.47],[.2,.5],[0,.51]],{...K,r:.4,rot:[PI/2,0,0],at:[sx*.87,1.08,5.7]},22);g.lathe([[.0,0],[.195,0],[.195,.045],[.155,.075],[.15,.26],[0,.27]],{...R,rot:[PI/2,0,0],at:[sx*.87,1.08,5.702]},22);}
  for(let k=0;k<11;k++)for(const y of[1.29,.92])F.cz(.017,.02,{...R,c:0xb83324,at:[-1.2+k*.24,y,5.71]},6);for(const x of[-.55,-.42,.42,.55,-.18,.18])for(const y of[1.18,1.04])F.cz(.017,.02,{...R,c:0xb83324,at:[x,y,5.71]},6);
  g.box(.13,.24,.05,{...K,at:[0,1.1,5.72]});g.box(.05,.13,.26,{...K,at:[0,1.09,5.84]});for(let k=0;k<3;k++)g.add(torP(.06,.017,12,5),{...S,c:0x55595d,rot:[0,0,k%2?PI/2:0],s:[1,1,1.5],at:[0,.95-k*.14,5.9]});
  railP(g,[[.3,1.34,5.6],[.3,1.72,5.58],[.24,1.77,5.62],[.17,1.72,5.72],[.16,1.3,5.78],[.24,1.02,5.76]],.034,{c:0x1d1e20,r:.75});g.cyl(.045,.045,.1,10,{...R,at:[.3,1.36,5.6]});
  railP(F,[[-.32,.86,5.7],[-.36,.62,5.8],[-.6,.45,5.8],[-.9,.42,5.72]],.03,{c:0x1d1e20,r:.75});railP(F,[[.36,.86,5.7],[.42,.6,5.82],[.36,.42,5.86]],.024,{c:0x1d1e20,r:.75});F.box(.09,.07,.07,{c:0xc89a28,r:.4,m:.4,at:[.36,.84,5.74]});F.cyl(.03,.03,.08,8,{c:0xb02a1c,r:.5,rot:[.6,0,0],at:[-.33,.74,5.76]});
  g.box(.62,.5,.06,{...M,at:[0,.62,5.5]});for(const sx of[-1,1]){g.box(.05,.62,.16,{...M,at:[sx*1.12,.6,5.46]});g.box(.3,.03,.24,{...M,at:[sx*1.16,.32,5.5]});g.box(.3,.03,.2,{...M,at:[sx*1.18,.72,5.5]});
    const x=sx*.96,y=1.37,z=5.42;g.box(.17,.22,.17,{...Wh,at:[x,y+.13,z]});g.lathe([[.1,0],[.1,.03],[.06,.07],[.06,.1],[.03,.13],[0,.14]],{...Wh,at:[x,y+.24,z]},12);F.add(torP(.05,.01,10,4),{...Wh,rot:[PI/2,0,0],at:[x,y+.42,z]});g.cz(.062,.05,{c:0x3a3d40,r:.4,m:.4,at:[x,y+.11,z+.1]},14);g.cz(.05,.03,{c:0xfff3c4,e:.5,r:.1,at:[x,y+.11,z+.125]},14);v.lamps.push([x,y+.11,z+.16,.07])}
  /* the smokebox on its saddle: a flat front ring, the dished door with its straps, dart and rail, the blue number plate */
  const rs=.885;g.cz(rs,1.82,{...Sm,at:[0,yc,zS-.91]},48);g.box(1.24,.9,1.5,{...Sm,at:[0,1.72,3.95]});g.lathe([[rs,-.02],[rs,.03],[rs-.03,.055],[.79,.06],[.785,.045],[.76,.05],[.7,.095],[.45,.135],[0,.15]],{...Sm,c:0x494c52,r:.5,rot:[PI/2,0,0],at:[0,yc,zS]},48);
  for(const y of[.4,-.36]){g.box(.66,.06,.02,{...K,at:[.36,yc+y,zS+.135]});g.box(.1,.09,.06,{...K,at:[.76,yc+y,zS+.09]})}g.cyl(.018,.018,1.0,8,{...K,at:[.78,yc+.02,zS+.12]});g.box(.1,.09,.05,{...K,at:[-.78,yc-.02,zS+.07]});
  g.cz(.065,.06,{...K,at:[0,yc,zS+.17]},14);g.seg([0,yc,zS+.2],[-.24,yc-.17,zS+.21],.026,S);g.seg([0,yc,zS+.19],[-.01,yc-.3,zS+.19],.026,{...K,m:.5});
  g.box(.56,.17,.02,{...K,at:[0,yc+.27,zS+.13]});decal(D,[0,yc+.27,zS+.141],[1,0,0],[0,1,0],.54,.155,insetR(A.R.plate),{r:.35,m:.1});decal(D,[0,yc-.46,zS+.14],[1,0,0],[0,1,0],.2,.2,insetR(A.R.shed),{r:.35,m:.1});
  railP(g,[[-.52,yc+.52,zS+.15],[.52,yc+.52,zS+.15]],.014,{...S,c:0x3a3c40});for(const x of[-.5,.5])g.cz(.02,.1,{...K,at:[x,yc+.52,zS+.11]},8);g.box(.05,.15,.03,{...K,at:[0,yc+.62,zS+.13]});g.box(.1,.03,.03,{...K,at:[0,yc+.56,zS+.14]});
  for(const z of[3.1,zS-.06])for(let k=0;k<40;k++){const a=k/40*2*PI;F.cz(.014,.02,{...Sm,at:[Math.cos(a)*(rs+.004),yc+Math.sin(a)*(rs+.004),z]},5)}
  /* the chimney: a wide foot, a waist, a flared lip */
  g.lathe([[.5,-.1],[.42,-.03],[.33,.05],[.285,.14],[.275,.24],[.29,.31],[.35,.35],[.36,.385],[.33,.41],[.24,.41],[.22,.36],[0,.34]],{...Sm,at:[0,yc+rs-.02,4.05]},32);
  /* the outside steam pipes, sloping from the smokebox to the cylinders */
  for(const sx of[-1,1]){g.tube([sx*.76,2.68,3.92],[sx*1.1,rp-.05,3.78],.09,.17,Sm,18);g.cyl(.2,.2,.04,18,{...K,at:[sx*1.09,rp+.03,3.78]})}
  /* the tapered boiler, its bands lined in red; the firebox; the join rounded over */
  const rr=z=>lerp(.875,.785,clamp((z+1.15)/4.2,0,1));const bring=z=>({z,w:rr(z)*2,bot:yc-.02-rr(z),top:yc-.02+rr(z),shape:'round',round:1});
  const cir=(x,y)=>x*x+((y-.5)/.5)**2<=1;SHAPES.b5c=cir;const br=z=>({...bring(z),shape:'b5c',round:0});
  const fb=(z,w,t,b)=>({z,w,bot:b,top:t,shape:'belp',round:0});
  g.add(profLoftP([br(-1.15),br(-.1),br(1.0),br(2.1),br(3.06)],56,()=>[bk,.2,.35,0],false,false));
  g.add(profLoftP([fb(c0+.02,1.92,3.66,1.75),fb(-1.62,1.92,3.68,1.75),fb(-1.42,1.89,3.67,1.77),fb(-1.27,1.8,3.63,1.82),fb(-1.17,1.66,3.56,1.88)],72,()=>[bk,.2,.35,0],false,true));
  for(const z of[2.96,1.9,.85,-.25]){const r=rr(z);g.add(cylP(r+.008,r+.008,.06,48,false),{...K,rot:[PI/2,0,0],at:[0,yc-.02,z]});for(const d of[-.042,.042])g.add(cylP(r+.01,r+.01,.012,48,false),{...Lr,rot:[PI/2,0,0],at:[0,yc-.02,z+d]})}
  /* on top: the top feed's casing sloping up to the dome, its pipes down either side; safety valves, the whistle */
  const ty=z=>yc-.02+rr(z);{const z0=.62,z1=1.95;g.add(loftP([{z:z0-.12,w:.5,h:.36,yc:ty(z0)+.02,e:4},{z:z0+.1,w:.52,h:.42,yc:ty(z0)+.02,e:4},{z:1.5,w:.52,h:.4,yc:ty(1.5)+.01,e:4},{z:z1,w:.46,h:.16,yc:ty(z1)-.01,e:4}],28,()=>[bk,.24,.3,0],true,true));
    for(const sx of[-1,1])railP(g,[[sx*.2,ty(.95)+.12,.92],[sx*.42,ty(.95)-.05,.92],[sx*.68,yc+.5,.92],[sx*.84,yc+.12,.92],[sx*.84,yc-.25,.92]],.075,K)}
  g.lathe([[.62,-.14],[.5,-.05],[.42,.06],[.38,.16],[.31,.24],[.18,.28],[0,.29]],{...K,r:.2,s:[1,1,1.15],at:[0,ty(.1),.1]},32);
  for(const x of[-.2,.2])g.lathe([[.11,0],[.1,.1],[.12,.12],[.12,.2],[.05,.24],[0,.24]],{...M,at:[x,3.66,-1.85]},16);g.box(.62,.05,.34,{...M,at:[0,3.68,-1.85]});g.lathe([[.03,0],[.03,.12],[.055,.13],[.055,.26],[0,.28]],{...B,at:[.34,3.6,c0+.25]},12);
  for(const z of[-3.5,-3.0,-2.5,-2.0])for(const sx of[-1,1]){F.cx(.03,.03,{...M,at:[sx*.96,2.9,z]},8);F.cyl(.03,.03,.03,8,{...M,at:[sx*.62,3.655,z]})}
  /* rails along both sides; the ejector's exhaust pipe on the driver's side, in lengths with flanges */
  for(const sx of[-1,1]){railP(g,[[sx*.99,3.12,zS-.5],[sx*.99,3.14,3.0],[sx*1.0,3.2,c0]],.018,{...S,c:0x74797f});for(const z of[4.3,3.1,1.7,.3,-1.1,-2.5])g.tube([sx*.76,3.08,z],[sx*.99,3.14+(3.0-z)*.008,z],.012,.012,{...S,c:0x74797f},5)}
  g.tube([.99,2.86,3.35],[.99,2.8,c0],.058,.058,{...K,c:0x33363a},12);g.tube([.99,2.86,3.35],[.78,2.86,3.5],.058,.058,{...K,c:0x33363a},12);for(const z of[3.3,2.1,.6,-.9,-2.4,-3.7])g.cz(.078,.05,{...K,at:[.99,2.8+.06*(z-c0)/7.3,z]},14);
  railP(g,[[1.0,2.76,c0+.12],[1.02,2.5,c0+.1],[1.05,2.1,c0+.2]],.045,{...K,c:0x33363a});
  /* on the running plate: lubricators and a sandbox filler on the right, the reversing rod on the left, a small splasher */
  for(const[z,l]of[[-2.55,.62],[-1.6,.62]]){g.box(.28,.3,l,{...K,at:[-1.12,rp+.17,z]});g.box(.3,.03,l+.02,{...S,c:0x5a5e62,at:[-1.12,rp+.33,z]});for(let k=0;k<6;k++)F.tube([-1.27,rp+.1,z-l*.4+k*l*.16],[-1.24,rp+.24,z-l*.4+k*l*.16],.01,.01,S,5)}
  g.tube([1.12,2.45,c0],[1.12,2.12,.55],.025,.025,{...S,c:0x74797f},8);g.box(.06,.3,.08,{...M,at:[1.12,2.05,.55]});
  for(const sx of[-1,1]){for(const pr of splasherP(1.06,1.2,dz[0],rp,sx>0?.84:-1.02,sx>0?1.02:-.84))g.add(pr,K);for(const z of[2.35,-1.0])F.cyl(.06,.06,.06,10,{...M,at:[sx*1.12,rp+.05,z]})}
  /* the cylinders under their cladding, valve chest above, with a lined panel; covers and drain cocks */
  for(const sx of[-1,1]){const q=profLoftP([{z:3.16,w:.6,bot:.62,top:1.86,shape:'round',round:0},{z:4.3,w:.6,bot:.62,top:1.86,shape:'round',round:0}],40,()=>[bk,.22,.35,0],true,true);for(let k=0;k<q.p.length;k+=3)q.p[k]+=sx*1.05;g.add(q);
    for(const s of[-1,1]){const zf=s>0?4.3:3.16;g.lathe([[.27,0],[.26,.05],[.15,.08],[0,.09]],{...K,m:.5,rot:[s*PI/2,0,0],at:[sx*1.05,1.0,zf]},22);g.lathe([[.17,0],[.16,.09],[.08,.12],[0,.12]],{...K,m:.5,rot:[s*PI/2,0,0],at:[sx*1.05,1.56,zf]},18);for(let k=0;k<10;k++){const a=k/10*2*PI;F.cz(.013,.03,{...S,at:[sx*1.05+Math.cos(a)*.22,1.0+Math.sin(a)*.22,zf+s*.05]},5)}}
    b5Panel(D,1.356,1.24,3.73,.78,.6,A.R);for(const z of[3.3,3.73,4.16])F.tube([sx*1.05,.64,z],[sx*1.1,.42,z+.08],.014,.014,CU,5);F.tube([sx*1.1,.42,3.3],[sx*1.1,.42,4.4],.014,.014,CU,5);
    /* slidebars, the motion bracket, the expansion link and its rods */
    for(const d of[.15,-.15])g.box(.06,.06,1.85,{...S,at:[sx*1.05,1.0+d,2.25]});g.add(slabP([[1.2,rp-.05],[1.55,rp-.05],[1.42,.8],[1.3,.8]],sx*1.1,sx*1.15),M);g.box(.34,.12,.66,{...M,at:[sx*1.1,rp-.12,1.2]});
    g.box(.06,.5,.11,{...S,rot:[.12,0,0],at:[sx*1.12,1.52,.62]});g.seg([sx*1.12,1.58,.62],[sx*1.12,1.56,2.5],.045,S);g.box(.05,.62,.06,{...S,rot:[-.1,0,0],at:[sx*1.12,1.3,2.52]});g.seg([sx*1.1,1.56,2.5],[sx*1.05,1.56,3.16],.04,S);g.box(.3,.07,.34,{...M,at:[sx*1.04,1.82,.62]});
    /* brake gear, sand pipes, injector pipes under the cab */
    for(const z of dz){g.box(.1,.38,.1,{...M,rot:[.12,0,0],at:[sx*.72,.86,z-DR-.07]});F.tube([sx*.72,1.05,z-DR-.05],[sx*.62,1.4,z-DR+.06],.02,.02,M,5);F.tube([sx*.9,1.5,z+DR+.22],[sx*.76,.24,z+DR-.06],.014,.014,M,5)}
    railP(F,[[sx*1.1,1.34,c0-.1],[sx*1.08,.8,c0-.1],[sx*1.0,.62,c0-.6],[sx*.95,.62,c1+.2]],.035,sx>0?CU:M);F.cz(.07,.36,{...B,at:[sx*1.08,.9,c0-.35]},12);
    /* the bogie's frame */
    g.box(.07,.24,2.7,{...M,at:[sx*.5,.62,3.72]});for(const z of bz)g.box(.16,.26,.26,{...M,at:[sx*.52,.5,z]})}
  /* the cab: tall side sheets reaching below the running plate, lined and numbered; two panes and the open rear; the
     front plate either side of the firebox with its shaped windows; the curved roof */
  const cl=c0-c1,cc=(c0+c1)/2,ye=3.5,xr=1.36,ry=x=>ye+.4*(1-Math.pow(Math.abs(x)/xr,2.2));g.box(2*W-.1,.06,cl,{c:0x4a3830,r:.9,mode:2,at:[0,1.58,cc]});g.box(1.9,.035,.55,{c:0x6a6e72,r:.5,m:.6,at:[0,1.6,c1-.24]});for(const sx of[-1,1])g.box(.035,1.1,.36,{...K,at:[sx*1.305,2.3,c1-.19]});
  for(const sx of[-1,1]){const X=sx*W;g.box(.05,1.46,cl,{...K,at:[X,2.08,cc]});g.box(.05,.72,.13,{...K,at:[X,3.16,c0-.065]});g.box(.05,.72,.1,{...K,at:[X,3.16,c1+.05]});g.box(.05,.12,cl,{...K,at:[X,ye-.02,cc]});
    g.box(.05,.72,.05,{...K,at:[X,3.16,c0-.68]});for(const[y]of[[2.83],[3.44]])g.box(.07,.05,1.25,{...K,at:[X,y,c0-.68]});g.box(.08,.64,.035,{...K,at:[X,3.14,c0-1.3]});G.box(.02,.6,.5,{c:0x2a3a42,r:.05,m:.2,at:[X,3.13,c0-.4]});
    b5Panel(D,W+.027,2.1,cc,cl-.28,1.16,A.R);decal(D,[X+sx*.028,2.18,cc],[0,0,-sx],[0,1,0],.98,.36,insetR(A.R.num),{r:.26,m:.3});
    g.box(.045,.022,cl,{...Cr,at:[X+sx*.003,1.39,cc]});g.box(.045,.016,cl,{...Lr,at:[X+sx*.003,1.45,cc]});
    for(const z of[c1+.03])g.tube([sx*(W+.05),1.5,z],[sx*(W+.05),2.8,z],.017,.017,S,6);for(const y of[1.05,.62])g.box(.34,.035,.3,{...M,at:[sx*1.14,y,c1+.22]});g.box(.04,1.0,.3,{...M,at:[sx*1.0,.95,c1+.22]});
    /* the front plate: below, outside and above the window; the pane's upper outer corner cut to the roof */
    g.box(.36,1.1,.05,{...K,at:[sx*1.14,2.15,c0]});g.box(.05,.75,.05,{...K,at:[sx*.98,3.05,c0]});g.box(.06,.75,.05,{...K,at:[sx*1.29,3.05,c0]});G.box(.27,.68,.015,{c:0x2a3a42,r:.05,m:.2,at:[sx*1.13,3.05,c0]});
    F.box(.02,.03,.66,{...S,at:[sx*(W+.04),2.79,c0-.9]});for(let k=0;k<12;k++)F.cx(.012,.014,{...K,at:[sx*(W+.026),1.52,c0-.08-k*.154]},5)}
  /* the plate over the windows and the firebox, up to the roof; the roof in strips, its ribs and ventilator */
  for(let k=0;k<16;k++){const x0=-xr+k*xr/8,x1=x0+xr/8,xm=(x0+x1)/2,y0=ry(x0),y1=ry(x1),yb=Math.abs(xm)<.98?3.55:3.4;if(ry(xm)>yb)g.box(xr/8+.004,ry(xm)-yb,.05,{...K,at:[xm,(ry(xm)+yb)/2-.01,c0]});
    g.box(Math.hypot(x1-x0,y1-y0)+.012,.045,cl+.42,{...Sm,r:.6,rot:[0,0,Math.atan2(y1-y0,x1-x0)],at:[xm,(y0+y1)/2,cc-.1]});for(const z of[c0+.08,cc-.1,c1-.28])g.box(Math.hypot(x1-x0,y1-y0)+.012,.02,.05,{...Sm,rot:[0,0,Math.atan2(y1-y0,x1-x0)],at:[xm,(y0+y1)/2+.03,z]})}
  g.box(.7,.06,.62,{...Sm,at:[0,ry(0)+.05,cc]});
  /* wheels and motion */
  wheels(v,dz,DR,0x6c6f76,true);wheels(v,bz,.503,0x6c6f76,true);
  const mk=(w,hh,l,o)=>{const q=new GB();q.box(w,hh,l,o);return q.mesh()};const crod=mk(.06,.13,4.57,S),conrod=mk(.075,.16,1,S),ecc=mk(.045,.07,1,S),pg=new GB();pg.box(.055,.055,1.5,{c:0xb8bcc0,r:.2,m:1,at:[0,0,.7]});pg.box(.13,.3,.34,{c:0x73777c,r:.35,m:.85});const pist=pg.mesh();
  for(const sx of[-1,1])v.parts.push({m:crod,kind:'crod',side:sx},{m:conrod,kind:'conrod',side:sx},{m:pist,kind:'piston',side:sx},{m:ecc,kind:'ecc',side:sx});
  v.rod={px:.9,cx:1.05,cx2:.99,ex:1.09,wy:DR,rc:.33,erc:.2,wz:dz[1],wmid:(dz[0]+dz[2])/2,cy:1.0,lr:2.9,link:[.56,1.3]};
  /* the backhead's fire glowing through the cab (the game builds the rest) */
  const it=v.it;it.box(1.5,1.5,.06,{c:0x232426,r:.55,m:.4,at:[0,2.5,c0-.05]});it.box(.4,.26,.04,{c:0xff7a20,e:5,r:.6,at:[0,2.3,c0-.1]});
  v.cab=[.93,3.3,-4.95];v.smoke=[0,yc+rs+.42,4.05];v.kind='black5';return v}
/* Stanier's 4,000 gallon tender: outside frames with the springs under the axleboxes, tall sides curving in over the
   coal, dropping to the tank at the back; the crest, the panel lined */
function buildBlackFiveTender(){const v=newV(7.3,2.3),g=v.g,D=v.dc,F=v.fg;const A=B5_ATLAS();v.atlas=A.tex;const{BK,RD}=B5,K={c:BK,r:.26,m:.3},M={c:0x484a4f,r:.62,m:.25},S={c:0xc8caca,r:.34,m:.5},R={c:RD,r:.4,m:.1},bk=lin(BK),az=[2.28,0,-2.28];
  const X=1.29,zf=3.62,zm=-1.75,zb=-3.35;
  g.add(profLoftP([{z:zm,w:2*X,bot:1.3,top:3.42,shape:'stan'},{z:zf,w:2*X,bot:1.3,top:3.42,shape:'stan'}],64,()=>[bk,.26,.3,0],true,true));g.box(2*X,1.52,zm-zb+.02,{...K,at:[0,2.06,(zm+zb)/2]});
  for(const sx of[-1,1]){g.add(slabP([[zm+.02,2.8],[zm+.02,3.1],[zm-.12,2.98],[zm-.26,2.86],[zm-.45,2.81]],sx*(X-.05),sx*(X-.01)),K);
    b5Panel(D,X+.003,2.05,(zf+zm)/2,zf-zm-.2,1.3,A.R);decal(D,[sx*(X+.004),2.1,.75],[0,0,-sx],[0,1,0],.95,.74,insetR(A.R.crest),{r:.26,m:.3});b5Panel(D,X+.003,2.05,(zm+zb)/2,zm-zb-.16,1.3,A.R);
    /* frames: a plate with openings, axleboxes, the leaf springs hung below them */
    g.box(.05,.2,6.7,{...M,at:[sx*1.12,1.2,0]});for(const z of[3.1,1.14,-1.14,-3.1])g.box(.05,.5,Math.abs(z)>3?.5:.62,{...M,at:[sx*1.12,.92,z]});g.box(.05,.1,6.7,{...M,at:[sx*1.12,.66,0]});
    for(const z of az){g.box(.2,.32,.3,{...K,at:[sx*1.16,.64,z]});g.box(.03,.12,.2,{...S,c:0x74797f,at:[sx*1.27,.64,z]});for(let k=0;k<4;k++)g.box(.09,.03,.98-k*.2,{...M,c:0x2b2d30,at:[sx*1.18,.42-k*.035,z]});for(const e of[-.48,.48]){g.cyl(.045,.045,.2,8,{...M,c:0x2e3134,at:[sx*1.18,.52,z+e]});g.box(.06,.2,.08,{...M,at:[sx*1.18,.62,z+e]})}}
    g.box(.06,.08,6.8,{...M,at:[sx*1.27,1.27,0]});for(const y of[1.0,.62])g.box(.32,.035,.28,{...M,at:[sx*1.14,y,3.45]});g.tube([sx*(X+.04),1.45,zf-.02],[sx*(X+.04),2.7,zf-.02],.016,.016,S,6);g.tube([sx*(X+.04),1.45,zb+.1],[sx*(X+.04),2.4,zb+.1],.016,.016,S,6);
    for(let k=0;k<34;k++)F.cx(.011,.012,{...K,at:[sx*(X+.002),1.36,zf-.1-k*.2]},5)}
  b5Coal(g,-1.4,3.4,3.36,.86,.42,11);g.box(1.9,.05,.05,{...M,at:[0,3.45,zm]});
  /* the tank top at the back: the filler, the dome of the water scoop, the fire irons' tunnel; the back plate, its ladder and beam */
  g.cyl(.26,.26,.14,18,{...K,at:[0,2.9,-2.75]});g.box(.5,.03,.08,{...S,c:0x74797f,at:[0,2.98,-2.75]});g.lathe([[.22,0],[.2,.1],[.1,.16],[0,.17]],{...K,at:[-.6,2.82,-2.2]},18);
  for(const x of[.72,1.02])g.tube([x,1.4,zb-.05],[x,2.95,zb-.05],.014,.014,S,6);for(let k=0;k<6;k++)g.box(.3,.02,.03,{...S,at:[.87,1.5+k*.24,zb-.05]});railP(g,[[-1.0,2.82,zb+.05],[-1.0,3.05,zb+.05],[1.0,3.05,zb+.05],[1.0,2.82,zb+.05]],.014,S);
  g.box(2.6,.5,.09,{...R,at:[0,1.1,-3.42]});for(const x of[-.87,.87])g.lathe([[0,0],[.19,0],[.15,.07],[.145,.24],[.24,.25],[.25,.28],[0,.31]],{...K,r:.4,rot:[-PI/2,0,0],at:[x,1.08,-3.46]},20);g.box(1.0,2.3,.3,{c:0x1b1c1e,r:.9,at:[-.0,2.3,-3.5]});
  g.box(2.0,.14,6.6,{...M,at:[0,1.2,0]});wheels(v,az,.648,0x6c6f76,true);v.kind='tender';return v}
/* British Railways Mark 1 coaches in maroon: the waist and cantrail lined in black and gold, tall windows with sliding
   lights along the top, a grey roof with ventilators. idx even: an open second (eight big windows); odd: a corridor
   brake with doors to the compartments */
const MK1={MR:0x8a3238,RF:0x5b5e61,len:19.7,TOP:3.9,BOT:.98,Wd:2.82};
const MK1_ATLAS=()=>{const mr=linCss(MK1.MR),fr='#a9adae';const bg=(x,w,h)=>{x.fillStyle=mr;x.fillRect(0,0,w,h)},Y=(v,h)=>(3.32-v)/2.22*h;
  const lin2=(x,w,h)=>{for(const[y,t]of[[1.9,3],[1.86,5],[3.24,3]]){x.fillStyle=t===5?'#0c0b0b':'#c9a24a';x.fillRect(0,Y(y,h),w,t*1.1)}x.fillStyle='#c9a24a';x.fillRect(0,Y(1.835,h),w,2.6)};
  const win=(x,a,w,h,top=true)=>{const y0=Y(3.1,h),y1=Y(2.08,h);x.fillStyle=fr;rrect(x,a-2.5,y0-2.5,w+5,y1-y0+5,6);x.fill();const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#39454c');g.addColorStop(1,'#141a1e');x.fillStyle=g;rrect(x,a,y0,w,y1-y0,4);x.fill();if(top){x.fillStyle=fr;x.fillRect(a,y0+(y1-y0)*.26,w,2.5);x.fillRect(a+w/2-1,y0,2.5,(y1-y0)*.26);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(a+3,y0+3,w/2-6,(y1-y0)*.26-5)}x.fillStyle='rgba(255,255,255,.07)';x.fillRect(a+w*.16,y0+(y1-y0)*.3,w*.16,(y1-y0)*.66)};
  const door=(x,a,h)=>{x.strokeStyle='#3c1216';x.lineWidth=2;x.strokeRect(a,Y(3.2,h),34,Y(1.14,h)-Y(3.2,h));win(x,a+8,18,h,false);x.fillStyle='#c9a24a';x.fillRect(a+27,Y(1.98,h),5,3)};
  const txt=(x,t,a,h)=>{x.fillStyle='#d8b85e';x.font=`600 15px ${B5.FONT}`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,a,Y(1.72,h))};
  return atlas({tso:[1016,200,(x,w,h)=>{bg(x,w,h);lin2(x,w,h);for(let k=0;k<4;k++){win(x,92+k*97,66,h);win(x,w-92-66-k*97,66,h)}for(const a of[22,w/2-17,w-56])door(x,a,h);txt(x,'M 4954',150,h)}],
    bsk:[1016,200,(x,w,h)=>{bg(x,w,h);lin2(x,w,h);for(let k=0;k<4;k++){win(x,84+k*116,62,h);door(x,154+k*116-1,h)}for(const a of[590,626])door(x,a,h);win(x,690,30,h,false);for(const a of[780,816])door(x,a,h);win(x,880,40,h,false);door(x,22,h);door(x,w-56,h);txt(x,'M 35461',740,h)}]})};
function mk1Coach(idx){const{MR,RF,len,TOP,BOT,Wd}=MK1,h=len/2,v=newV(len,7.0),g=v.g,D=v.dc,F=v.fg;const A=MK1_ATLAS();v.atlas=A.tex;const mr=lin(MR),dk=lin(0x232425),M={c:0x33302d,r:.8,m:.15};
  const rings=[-h+.04,-h+.3,0,h-.3,h-.04].map(z=>({z,w:Wd,bot:BOT,top:TOP,shape:'coach'})),RG=rings[2];g.add(profLoftP(rings,64,q=>q[1]<BOT+.05?[dk,.7,.1,0]:[mr,.3,.1,0],true,true));g.add(topSkin(rings,(rg,atY)=>atY(rg,3.34),RF,{r:.62,m:.15,M:26}));
  for(const sx of[-1,1]){curvedDecal(D,RG,sx,1.1,3.32,0,len-.1,idx%2?A.R.bsk:A.R.tso,8,{r:.3,m:.1});g.box(.05,.05,len-.1,{...M,at:[sx*(Wd/2-.03),1.0,0]});for(const z of[-h+.75,h-.75,0])g.box(.3,.03,1.0,{...M,at:[sx*1.3,.78,z]});F.box(.03,.03,len-.3,{c:0x4a4d50,r:.6,at:[sx*ringSideX(RG,3.36),3.36,0]})}
  for(let k=0;k<10;k++)g.lathe([[.1,0],[.09,.05],[.13,.06],[.12,.1],[0,.12]],{c:0x6a6d70,r:.6,m:.2,at:[(k%2?.38:-.38),TOP-.05,-h+1.4+k*(len-2.8)/9]},12);
  for(const s of[-1,1]){g.box(1.1,2.35,.3,{c:0x1b1b1b,r:.9,at:[0,2.3,s*(h+.05)]});for(let k=0;k<3;k++)F.box(1.18,2.42,.02,{c:0x2c2c2c,r:.95,at:[0,2.3,s*(h+.02+k*.08)]});for(const x of[-.87,.87])g.cz(.17,.24,{c:0x242526,r:.5,m:.4,at:[x,1.06,s*(h+.08)]},14);railP(F,[[.6,1.3,s*(h+.05)],[.62,.8,s*(h+.18)],[.5,.7,s*(h+.2)]],.03,{c:0x1a1a1a,r:.8})}
  /* underneath: the truss, battery boxes, vacuum cylinders, the dynamo */
  g.box(2.3,.16,len-.6,{...M,at:[0,.94,0]});for(const sx of[-1,1]){g.box(.07,.09,8.6,{...M,at:[sx*.95,.52,0]});for(const s of[-1,1])g.seg([sx*.95,.52,s*4.3],[sx*.95,.88,s*5.2],.08,M);for(const z of[-3,-1,1,3])g.box(.06,.36,.06,{...M,at:[sx*.95,.7,z]});g.box(.7,.42,1.5,{c:0x3a3733,r:.8,at:[sx*.9,.66,-2.0]});g.box(.6,.36,1.0,{c:0x3a3733,r:.8,at:[sx*.95,.68,1.7]})}
  g.cyl(.26,.26,.42,16,{...M,at:[.2,.62,3.3]});g.cyl(.26,.26,.42,16,{...M,at:[-.2,.62,-3.6]});
  bogie(v,7.0,2.6,.457);bogie(v,-7.0,2.6,.457);for(const s of[-7,7])for(const sx of[-1,1])for(const e of[-.42,.42])for(let k=0;k<3;k++)F.add(torP(.1,.02,12,5),{c:0x5a5650,r:.6,m:.4,at:[sx*1.1,.42+k*.07,s+e]});couplers(v,'none');v.kind='coach';return v}
