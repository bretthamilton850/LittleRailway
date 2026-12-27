'use strict';
/* ---------- NR class (A. Goninan & Co / GE Cv40-9i, 1996-98), from photos of NR27 in the Indian Pacific's blue and
   yellow ----------
   A six-axle hood unit: one full-width yellow cab with made of flat plates with hard edges: an upright nose panel, a ledge, two raked
   panes in a slate band that runs round the sides, an angular brow overhanging them; behind it a lower yellow doorway block, then the long blue hood with
   its engine-room doors and handrails along the walkway; a yellow sill all along the frame, a yellow and blue striped
   pilot, two three-axle bogies and the long fuel tank between them. "INDIAN PACIFIC" in blue on the nose and in gold on
   the hood. The eagle is our own, not the train's emblem, which is a trade mark. */
const NR={YL:0xf4be30,BL:0x376bac,FR:0x202327,SL:0x46525e,len:22,h:11,DY:1.52,BOT:1.12,TOP:4.22,Wd:2.96,HT:4.1,HW:2.56,CL:3.25,VL:1.05,BZ:6.75};
/* our own eagle, soaring with its wings spread, seen from below: broad wings with fingered tips, a wedge tail. (cx, cy)
   its middle, s its half span in pixels */
function nrEagle(x,cx,cy,s,col){const W=[[.05,-.2],[.2,-.3],[.42,-.34],[.62,-.3],[.8,-.36],[.98,-.3],[.86,-.25],[1,-.17],[.85,-.16],[.95,-.05],[.8,-.08],[.85,.04],[.7,-.01],[.52,.06],[.3,.06],[.12,.1],[.09,.24],[.17,.4],[.08,.47],[0,.54]];
  x.fillStyle=col;x.beginPath();x.moveTo(cx,cy-.36*s);W.forEach(([a,b])=>x.lineTo(cx+a*s,cy+b*s));W.slice().reverse().forEach(([a,b])=>x.lineTo(cx-a*s,cy+b*s));x.closePath();x.fill();
  x.beginPath();x.ellipse(cx,cy-.33*s,.052*s,.085*s,0,0,7);x.fill();x.beginPath();x.moveTo(cx-.03*s,cy-.39*s);x.lineTo(cx,cy-.47*s);x.lineTo(cx+.03*s,cy-.39*s);x.fill()}
const NR_ATLAS=()=>{const yl=linCss(NR.YL),bl=linCss(NR.BL),SL=linCss(NR.SL),dk='#0c0e10',gold='#b8860f';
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
  cwin:[384,160,(x,w,h)=>{x.fillStyle=SL;x.fillRect(0,0,w,h);const pane=q=>{const path=k=>{x.beginPath();q.forEach(([a,b],n)=>{const cx=q.reduce((t,v)=>t+v[0],0)/q.length,cy=q.reduce((t,v)=>t+v[1],0)/q.length;const X=a+Math.sign(cx-a)*k,Y=b+Math.sign(cy-b)*k;n?x.lineTo(X,Y):x.moveTo(X,Y)});x.closePath()};path(0);x.fillStyle='#0b0e11';x.fill();path(5);const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5a7080');g.addColorStop(.5,'#2a3842');g.addColorStop(1,'#1c262d');x.fillStyle=g;x.fill()};
      pane([[24,18],[128,18],[128,140],[6,140]]);pane([[146,18],[258,18],[258,140],[146,140]]);pane([[276,18],[374,18],[374,104],[348,140],[276,140]]);x.fillStyle='#10151a';x.fillRect(199,18,6,122)}],
  face:[620,200,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);const b=linCss(0x24478e);nrEagle(x,w/2,64,104,b);x.fillStyle=b;x.font='600 56px "DejaVu Sans Condensed", "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';spaced(x,'INDIAN PACIFIC',w/2,h-36,42)}],
  num:[256,84,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle=linCss(0x24478e);x.font='700 74px "DejaVu Sans Condensed", "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.save();x.translate(w/2,h/2+4);x.scale(1.02,1);x.fillText('NR27',0,0);x.restore()}],
  door:[112,200,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.strokeStyle='#6e4e08';x.lineWidth=3;rrect(x,8,6,w-16,h-12,8);x.stroke();glass(x,24,18,w-48,56,8);x.fillStyle='#5a4a20';x.fillRect(w-30,h*.52,8,26)}],
  ws:[256,160,(x,w,h)=>{x.fillStyle=SL;x.fillRect(0,0,w,h);x.fillStyle='#0a0d10';rrect(x,3,3,w-6,h-6,6);x.fill();const g=x.createLinearGradient(0,0,w*.4,h);g.addColorStop(0,'#5d7688');g.addColorStop(.45,'#2b3943');g.addColorStop(1,'#1b242b');x.fillStyle=g;x.fillRect(9,9,w-18,h-18);x.fillStyle='rgba(255,255,255,.09)';x.beginPath();x.moveTo(60,9);x.lineTo(118,9);x.lineTo(66,h-9);x.lineTo(14,h-9);x.fill()}],
  eagle:[280,160,(x,w,h)=>{x.fillStyle=bl;x.fillRect(0,0,w,h);nrEagle(x,w/2,h*.47,132,gold)}],
  chev:[256,48,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle=linCss(0x24407e);for(let a=-h;a<w;a+=44){x.beginPath();x.moveTo(a,h);x.lineTo(a+20,h);x.lineTo(a+20+h,0);x.lineTo(a+h,0);x.fill()}}],
  brow:[620,104,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);for(const[c,t]of[[.31,'NR'],[.69,'27']]){x.fillStyle='#b9bdbd';rrect(x,c*w-52,h/2-33,104,66,33);x.fill();x.fillStyle='#0b0d0f';rrect(x,c*w-47,h/2-28,94,56,28);x.fill();x.fillStyle='#f2f2ea';x.font='700 38px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,c*w,h/2+2)}
    x.fillStyle='#4a3508';for(const c of[.055,.125,.875,.945]){x.beginPath();x.arc(c*w,h/2+6,16,0,7);x.fill()}}],
  pilot:[384,142,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle=linCss(0x24407e);for(const s of[-1,1])for(const a of[74,150,226]){x.beginPath();x.moveTo(w/2+s*a,h);x.lineTo(w/2+s*(a+34),h);x.lineTo(w/2+s*(a-62),0);x.lineTo(w/2+s*(a-96),0);x.fill()}
    for(const s of[-1,1]){x.fillStyle=yl;x.beginPath();x.arc(w/2+s*150,44,19,0,7);x.fill();x.fillStyle='#3a2a08';for(let k=-2;k<3;k++)x.fillRect(w/2+s*150-13,42+k*7,26,3.5)}x.fillStyle='rgba(40,32,22,.25)';x.fillRect(0,h*.75,w,h*.25)}],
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
function buildNR(){const{YL,BL,FR,len,h,DY,BOT,TOP,Wd,HT,HW,CL,VL,BZ}=NR,v=newV(len,BZ),g=v.g,D=v.dc,F=v.fg;const A=NR_ATLAS();v.atlas=A.tex;v.smooth=true;   // no paint wear, so the lettering's panels don't show
  const zt=h-.32,zc=zt-CL,zv=zc-VL,z0=-h+.55;const yl=lin(YL),bl=lin(BL),dk=lin(0x24272a);
  const Y={c:YL,r:.38,m:.1},B={c:BL,r:.4,m:.12},Fr={c:FR,r:.65,m:.3},Dk={c:0x26292c,r:.6,m:.35},Ra={c:0xd8d9d4,r:.35,m:.3},Bk={c:0x141618,r:.55,m:.25},S={c:0xa9acae,r:.35,m:.7};
  /* the frame: yellow sill along both edges, tread plate on the walkway */
  g.box(2.8,.4,len-.7,{...Fr,at:[0,DY-.22,-.05]});g.box(Wd-.02,.03,zv-z0+.4,{c:0x2c2e30,r:.9,mode:3,at:[0,DY,(zv+z0)/2-.15]});
  for(const sx of[-1,1])g.box(.05,.32,zc-z0+.35,{...Y,at:[sx*(Wd/2-.03),DY-.16,(zc+z0)/2-.17]});
  /* the cab: flat plates with hard edges. pl(points [x, y, d back from the front], colour) lays one, facing outward */
  const LC=CL+VL,RT=4.22,mid=[0,2.7,1.9];
  const pl=(q,o,ref=mid)=>{const p=q.map(([x,y,d])=>[x,y,zt-d]),e=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];let n=nrm3(cross3(e(p[1],p[0]),e(p[2],p[0])));const out=(p[0][0]-ref[0])*n[0]+(p[0][1]-ref[1])*n[1]+(p[0][2]-(zt-ref[2]))*n[2];if(out<0){p.reverse();n=n.map(v=>-v)}
    const i=[];for(let k=1;k<p.length-1;k++)i.push(0,k,k+1);g.add({p:p.flat(),n:p.flatMap(()=>n),i},o)};
  const Sl={c:0x3a444e,r:.32,m:.15},W=Wd/2,W2=1.42,y0=1.68,y1=2.72,y2=3.58,y3=3.68,c=.06,dl=y=>.2+(y-y2)*.62,X1=.98;
  pl([[-W+c,y0,0],[W-c,y0,0],[W-c,y1,0],[-W+c,y1,0]],Y);pl([[-W,y1,c],[-W+c,y1,0],[W-c,y1,0],[W,y1,c],[W,y1,LC],[-W,y1,LC]],Y);                       // the nose panel and the ledge on top of it
  pl([[-W2,y1,.17],[W2,y1,.17],[W2,y2+.04,.42],[-W2,y2+.04,.42]],Sl);                                                                     // the band the windscreen's panes are set in
  pl([[-1.5,y2,dl(y2)],[1.5,y2,dl(y2)],[1.5,y3,dl(y3)],[X1,RT,dl(RT)],[-X1,RT,dl(RT)],[-1.5,y3,dl(y3)]],Y);                             // the brow
  pl([[-X1,RT,dl(RT)],[X1,RT,dl(RT)],[X1,RT,LC],[-X1,RT,LC]],Y);pl([[-1.5,y2,dl(y2)],[1.5,y2,dl(y2)],[1.5,y2,.5],[-1.5,y2,.5]],{...Y,c:0xb98f1c},[0,4,.4]);   // the roof, the brow's underside
  pl([[-W,y0,LC],[W,y0,LC],[W,y1,LC],[W2,y1,LC],[W2,y2,LC],[1.5,y2,LC],[1.5,y3,LC],[X1,RT,LC],[-X1,RT,LC],[-1.5,y3,LC],[-1.5,y2,LC],[-W2,y2,LC],[-W2,y1,LC],[-W,y1,LC]],Y);
  for(const s of[-1,1]){pl([[s*(W-c),y0,0],[s*W,y0,c],[s*W,y1,c],[s*(W-c),y1,0]],Y);pl([[s*W,y0,c],[s*W,y0,LC],[s*W,y1,LC],[s*W,y1,c]],Y);
    pl([[s*W2,y1,.17],[s*W2,y1,CL],[s*W2,y2+.04,CL],[s*W2,y2+.04,.42]],Sl);pl([[s*W2,y1,CL],[s*W2,y1,LC],[s*W2,y2+.04,LC],[s*W2,y2+.04,CL]],Y);
    pl([[s*1.5,y2,dl(y2)],[s*1.5,y2,LC],[s*1.5,y3,LC],[s*1.5,y3,dl(y3)]],Y);pl([[s*1.5,y3,dl(y3)],[s*1.5,y3,LC],[s*X1,RT,LC],[s*X1,RT,dl(RT)]],Y);pl([[s*W2,y2,.4],[s*1.5,y2,.4],[s*1.5,y2,LC],[s*W2,y2,LC]],{...Y,c:0xb98f1c},[0,4,1.9]);
    /* the panel joints: the roof's seam, the cab's back edge, along the ledge */
    for(const d of[CL])railP(g,[[s*(W+.002),y0,zt-d],[s*(W+.002),y1,zt-d]],.008,{c:0x6a4e0c,r:.6});railP(g,[[s*1.502,y2,zt-CL+.25],[s*1.502,y3,zt-CL+.25],[s*(X1+.002),RT+.002,zt-CL+.25],[0,RT+.002,zt-CL+.25]],.011,{c:0x4a380c,r:.6});
    railP(g,[[s*(W-c),y0,zt+.002],[s*(W-c),y1,zt+.002]],.006,{c:0xa47a12,r:.5});
    /* the deck under the cab */
    g.box(.06,.36,LC-.1,{...Y,at:[s*(W-.03),1.5,zt-LC/2-.05]})}
  g.box(2.8,.34,LC-.2,{...Fr,at:[0,1.5,zt-LC/2-.1]});
  const hr=[[z0,4.02],[z0+.1,HT],[zv-.3,HT],[zv+.001,3.92]].map(([z,t])=>({z,w:HW,bot:DY,top:t,shape:'hood',round:0}));g.add(profLoftP(hr,72,()=>[bl,.4,.12,0],true,true));
  /* the nose: eagle and name, the two panes, the brow's boards and lamps */
  const gu=[0,y2+.04-y1,-.25],gl=Math.hypot(gu[1],gu[2]),gV=gu.map(v=>v/gl),GP=(x,t,l=0)=>[x,y1+gu[1]*t+l*.27,zt-.17+gu[2]*t+l*.96];      // on the glass: x, t from its foot to its top, l out from it
  decal(D,[0,2.2,zt+.002],[1,0,0],[0,1,0],2.3,.74,insetR(A.R.face,8),{r:.38,m:.1});
  for(const s of[-1,1])decal(D,GP(s*.68,.5,.006),[1,0,0],gV,1.2,.78,A.R.ws,{r:.1,m:.25});
  const bV=[0,1,-.62].map(v=>v/Math.hypot(1,.62)),BP=(x,y,l=0)=>[x,y+l*.527,zt-dl(y)+l*.85];decal(D,BP(0,3.92,.002),[1,0,0],bV,2.24,.38,A.R.brow,{r:.36,m:.1});
  const lampAt=(x,y,r,e)=>{const p=BP(x,y,.004);g.cyl(r*1.25,r*1.25,.05,18,{c:0x7d8184,r:.35,m:.5,rot:[PI/2-.555,0,0],at:p});g.cyl(r,r,.02,18,{c:0xfffbe6,e,r:.1,rot:[PI/2-.555,0,0],at:BP(x,y,.026)});v.lamps.push([...BP(x,y,.07),r*1.1])};
  for(const x of[-.125,.125])lampAt(x,3.92,.095,.55);for(const x of[-.99,-.84,.84,.99])lampAt(x,3.9,.04,.4);
  /* below the panel: a shelf, the ribbed anti-climber with its red marker lamps, the striped pilot, the coupler in its box */
  g.box(3.02,.04,.26,{...Y,at:[0,1.69,zt+.1]});for(let k=0;k<4;k++)g.box(2.86,.062,.09,{...Y,at:[0,1.62-k*.088,zt+.06+.03*(k%2)]});g.box(2.86,.36,.08,{...Y,c:0xb98f1c,at:[0,1.49,zt+.02]});
  decal(D,[0,.76,zt+.143],[1,0,0],[0,1,0],2.42,1.04,insetR(A.R.pilot),{r:.45,m:.1});g.box(2.44,1.06,.14,{...Y,at:[0,.76,zt+.068]});g.box(2.3,.1,.1,{...Bk,at:[0,.2,zt+.06]});
  g.box(.84,.07,.22,{...Y,at:[0,1.09,zt+.2]});g.box(.84,.07,.22,{...Y,at:[0,.58,zt+.2]});for(const s of[-1,1])g.box(.07,.58,.22,{...Y,at:[s*.4,.835,zt+.2]});g.box(.74,.46,.02,{c:0x0e1012,r:.9,at:[0,.835,zt+.15]});
  g.box(.3,.28,.5,{c:0x34302b,m:.45,r:.65,at:[.02,.85,zt+.34]});g.box(.26,.38,.18,{c:0x34302b,m:.45,r:.65,at:[.02,.85,zt+.62]});
  for(const sx of[-1,1]){
    g.box(.17,.19,.07,{c:0x5a1410,r:.4,at:[sx*.66,1.52,zt+.13]});g.box(.12,.13,.02,{c:0xb0261a,e:.12,r:.2,at:[sx*.66,1.52,zt+.17]});   // the red marker lamps
    /* white rails: along the ledge's edge and round its corners, up the anti-climber's ends, the grab under each side of the brow */
    railP(g,[[0,2.83,zt+.04],[sx*1.4,2.83,zt+.04],[sx*1.5,2.83,zt-.05],[sx*1.5,2.76,zt-.12]],.017,Ra);for(const x of[.02,.48,.94,1.38])g.tube([sx*x,2.72,zt-.02],[sx*x,2.83,zt+.04],.012,.012,Ra,5);
    railP(g,[[sx*1.42,1.72,zt+.2],[sx*1.46,1.66,zt+.24],[sx*1.46,1.36,zt+.24],[sx*1.42,1.3,zt+.2]],.015,Ra);railP(g,[[sx*1.24,1.14,zt+.14],[sx*1.24,1.1,zt+.2],[sx*1.24,.68,zt+.2],[sx*1.24,.64,zt+.14]],.015,Ra);
    railP(g,[[sx*.36,3.6,zt-.2],[sx*.38,3.52,zt-.14],[sx*.84,3.52,zt-.14],[sx*.86,3.6,zt-.2]],.013,Ra);
    railP(g,[[sx*1.48,2.6,zt-.3],[sx*1.53,2.56,zt-.3],[sx*1.53,1.94,zt-.3],[sx*1.48,1.9,zt-.3]],.016,Ra);
    F.tube([sx*.52,1.2,zt+.16],[sx*.6,.5,zt+.3],.032,.032,{c:0x151515,r:.8},6);F.tube([sx*.72,1.24,zt+.16],[sx*.7,.62,zt+.28],.026,.026,{c:sx>0?0x4a1f18:0x151515,r:.8},6);F.cz(.045,.08,{...S,at:[sx*.6,.48,zt+.32]},8);
    /* the wipers, hanging from under the brow */
    F.tube(GP(sx*.5,.98,.04),GP(sx*.82,.42,.03),.012,.009,Bk,5);F.tube(GP(sx*.72,.66,.03),GP(sx*.9,.2,.03),.016,.014,Bk,5);
    /* the cab's side: the windows in the band, the number, the vestibule's window and panel */
    const U=[0,0,-sx],wr=sx<0?[A.R.cwin[2],A.R.cwin[1],A.R.cwin[0],A.R.cwin[3]]:A.R.cwin;decal(D,[sx*(W2+.003),3.165,zt-1.76],U,[0,1,0],2.72,.84,wr,{r:.15,m:.2});
    decal(D,[sx*(W+.002),2.2,zt-1.5],U,[0,1,0],1.62,.54,insetR(A.R.num,8),{r:.38,m:.1});
    g.box(.02,.7,.42,{c:0x10161c,r:.12,m:.3,at:[sx*(W2+.004),3.16,zt-CL-.72]});g.box(.03,.04,.5,{...Sl,at:[sx*(W2+.01),2.79,zt-CL-.72]});
    for(const z of[zc-.06,zv+.06])railP(g,[[sx*1.48,1.8,z],[sx*1.53,1.84,z],[sx*1.53,2.6,z],[sx*1.48,2.64,z]],.018,Ra);
    /* steps: four treads cut in the cab's front corner, a ladder behind the cab, another at the back */
    for(const[z,w]of[[zt-.2,.62],[(zc+zv)/2,.6],[z0+.35,.5]]){g.box(.3,1.0,w+.1,{...Y,at:[sx*1.28,.86,z]});for(let k=0;k<4;k++){g.box(.12,.17,w-.04,{...Bk,at:[sx*1.4,.5+k*.235,z]});g.box(.16,.03,w-.02,{c:0x8d9296,r:.5,m:.5,at:[sx*1.41,.41+k*.235,z]})}}
    /* the hood: doors, grilles, the name in gold; the handrail along the walkway */
    const X=sx*(HW/2+.004),zm=(z0+zv)/2,L=zv-z0;decal(D,[X,(DY+HT)/2-.06,zm-.1],[0,0,-sx],[0,1,0],L-.5,HT-DY-.24,A.R.hood,{r:.42,m:.12});
    decal(D,[X+sx*.004,2.72,z0+5.4],[0,0,-sx],[0,1,0],4.5,.9,insetR(A.R.name),{r:.42,m:.12});decal(D,[X+sx*.004,3.52,z0+5.4],[0,0,-sx],[0,1,0],1.26,.72,insetR(A.R.eagle),{r:.42,m:.12});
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
