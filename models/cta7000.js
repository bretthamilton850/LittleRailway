'use strict';
/* ---------- Chicago "L" 7000-series (CRRC Sifang America, Chicago, 2021), from photos of 7052 at Damen, of a new pair in the
   yard and of a train on the Blue Line ----------
   Short stainless steel cars (48 ft), each with one cab: they run in pairs coupled back to back, so blue ends show all
   down the train (ctaCar() is a car with its cab ahead; every other one is turned round). The end is a bright blue
   moulding, bowed in plan: two tall black panels with the windscreens, a pale oval at the foot of each with a red and a
   white lamp, red and amber markers at the top; between them the end door in its recess under the destination sign, with
   chains across it and a grab rail either side. The sides: smooth steel, ribbed below the windows, two double doors.
   (No operator's badge: it is a trade mark. The disc by the cab is our own, a little elevated train.) */
const CT7={SV:0x9da09f,BL:0x4593ee,RF:0x84898d,BK:0x15171a,len:14.63,Wd:2.84,BOT:.92,TOP:3.66,BZ:5.13,CAP:.62,Y0:.98,Y1:3.3,
  w:d=>d>=.42?2.84:2.84*Math.pow(Math.max(d,1e-4)/.42,.27),top:d=>d>=.5?3.66:3.66-.2*Math.pow(1-d/.5,2.4),
  /* the doors' and windows' places along a car, from its middle, the cab end positive: [middle, width] */
  DOORS:[[3.12,1.32],[-3.12,1.32]],WINS:[[5.5,1.0],[1.72,.86],[.58,.86],[-.58,.86],[-1.72,.86],[-4.68,.9],[-5.86,1.0]]};
const CT7_ATLAS=()=>{const sv=linCss(CT7.SV),bl=linCss(CT7.BL),bk=linCss(CT7.BK);
  const glass=(x,a,b,w,h,r)=>{x.fillStyle='#24282b';rrect(x,a-2,b-2,w+4,h+4,r+2);x.fill();const g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,'#3c474e');g.addColorStop(.45,'#1c2429');g.addColorStop(1,'#0f1417');x.fillStyle=g;rrect(x,a+1.5,b+1.5,w-3,h-3,r);x.fill();
    x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.moveTo(a+w*.25,b+3);x.lineTo(a+w*.55,b+3);x.lineTo(a+w*.35,b+h-3);x.lineTo(a+w*.05,b+h-3);x.fill()};
  /* a whole side: 14.4 m by 2.32 m; dir 1 where the cab is at the right of the picture */
  const side=dir=>(x,w,h)=>{const kx=w/14.4,ky=h/(CT7.Y1-CT7.Y0),X=z=>w/2+dir*z*kx,Yy=y=>(CT7.Y1-y)*ky;x.fillStyle=sv;x.fillRect(0,0,w,h);
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.12)');g.addColorStop(.35,'rgba(0,0,0,.05)');g.addColorStop(1,'rgba(0,0,0,.2)');x.fillStyle=g;x.fillRect(0,0,w,h);
    /* the ribs: a band of corrugation from the sill to under the windows */
    for(let y=1.06;y<1.98;y+=.074){x.fillStyle='rgba(20,24,28,.62)';x.fillRect(0,Yy(y)-1.5,w,2.0);x.fillStyle='rgba(255,255,255,.55)';x.fillRect(0,Yy(y)-3.6,w,1.5)}
    x.fillStyle='rgba(20,24,28,.4)';x.fillRect(0,Yy(2.02),w,1);x.fillRect(0,Yy(3.16),w,1);
    const win=(z,l,y0=2.12,y1=3.02)=>glass(x,X(z)-l/2*kx,Yy(y1),l*kx,(y1-y0)*ky,6);
    CT7.WINS.forEach(([z,l],k)=>{if(k===0){x.fillStyle=sv;x.fillRect(X(z)-.7*kx,Yy(3.12),1.4*kx,1.1*ky);win(z,l,2.0,3.04)}else{win(z,l);x.fillStyle='#4a5055';x.fillRect(X(z)-l/2*kx+2,Yy(2.78),l*kx-4,1.6)}});
    for(const[z,l]of CT7.DOORS){x.fillStyle='#1a1d20';x.fillRect(X(z)-l/2*kx-2,Yy(3.08),l*kx+4,h-Yy(3.08));for(const s of[-1,1]){const a=X(z)+(s<0?-l/2*kx:1.2),lw=l/2*kx-1.2;x.fillStyle=sv;x.fillRect(a,Yy(3.05),lw,h-Yy(3.05));x.fillStyle='rgba(255,255,255,.1)';x.fillRect(a,Yy(3.05),lw,h);glass(x,a+lw*.2,Yy(2.96),lw*.6,1.02*ky,5);x.fillStyle='rgba(20,24,28,.3)';x.fillRect(a+lw*.1,Yy(1.75),lw*.8,1.2)}
      x.fillStyle='#e8a43a';x.fillRect(X(z)-2,Yy(3.13),4,2.5)}
    /* by the cab: the number over the window, the disc below it, the access signs beside the first door */
    x.textAlign='center';x.textBaseline='middle';x.fillStyle='#23272b';x.font='700 9px "DejaVu Sans", Arial, sans-serif';x.fillText('7052',X(4.35),Yy(3.0));
    {const cx=X(6.42),cy=Yy(1.55),r=.29*ky;x.fillStyle='#e9eef2';x.beginPath();x.arc(cx,cy,r+1.5,0,7);x.fill();x.fillStyle='#1c4fae';x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.fillStyle='#fff';rrect(x,cx-r*.62,cy-r*.42,r*1.24,r*.52,2);x.fill();x.fillStyle='#1c4fae';for(let k=0;k<3;k++)x.fillRect(cx-r*.5+k*r*.36,cy-r*.3,r*.26,r*.22);x.fillStyle='#fff';x.fillRect(cx-r*.8,cy+r*.16,r*1.6,r*.12);for(const u of[-.45,.45])x.fillRect(cx+u*r-1,cy+r*.2,2,r*.48)}
    for(const k of[0,1]){x.fillStyle='#2a63c4';x.fillRect(X(4.35)-4,Yy(2.72)+k*12,8,8);x.fillStyle='#fff';x.fillRect(X(4.35)-1,Yy(2.72)+2+k*12,2,4)}
    {const a=X(4.35)-6,b=Yy(2.3);x.fillStyle='#f2f2f2';x.fillRect(a,b,12,7.5);x.fillStyle='#c0322c';for(let k=0;k<4;k++)x.fillRect(a,b+k*2.1,12,1.05);x.fillStyle='#2b3f7c';x.fillRect(a,b,5.4,4)}};
  return atlas({sideR:[1024,170,side(1)],sideL:[1024,170,side(-1)],
  /* the end, 2.84 m wide from .98 to 3.62 m up */
  face:[486,452,(x,w,h)=>{const k=w/2.84,X=v=>w/2+v*k,Yy=y=>(3.62-y)*h/2.64;x.fillStyle=bl;x.fillRect(0,0,w,h);
    for(const s of[-1,1]){const a=s<0?X(-1.34):X(.44),pw=.9*k;x.fillStyle='#0d0f11';rrect(x,a,Yy(3.3),pw,Yy(1.3)-Yy(3.3),26);x.fill();const wa=s<0?X(-1.24):X(.5);
      glass(x,wa,Yy(3.0),.74*k,Yy(1.98)-Yy(3.0),16);
      const cx=X(s*.9);x.fillStyle='#d9dbdc';rrect(x,cx-.36*k,Yy(1.78),.72*k,.38*k,.19*k);x.fill();x.strokeStyle='#8d9194';x.lineWidth=3;x.stroke();x.fillStyle='#5a5e61';rrect(x,cx-.32*k,Yy(1.74),.64*k,.3*k,.15*k);x.fill();
      x.fillStyle='#0a0b0c';for(const u of[.62,1.12]){x.beginPath();x.arc(X(s*u),Yy(3.14),.085*k,0,7);x.fill()}
      x.fillStyle='rgba(0,0,0,.25)';x.fillRect(X(s*.41)-1.5,Yy(3.12),3,h)}
    /* the door in its recess: its window with a round-cornered seal, the notice on it, the number below */
    x.fillStyle='rgba(6,22,60,.28)';x.fillRect(X(-.4),Yy(3.05),.8*k,h);x.fillStyle=bl;rrect(x,X(-.35),Yy(3.0),.7*k,h,10);x.fill();x.strokeStyle='rgba(4,16,46,.5)';x.lineWidth=2.5;x.stroke();
    glass(x,X(-.24),Yy(2.9),.48*k,.82*k,22);x.fillStyle='#f0f1ef';x.fillRect(X(-.08),Yy(2.42),.16*k,.22*k);x.strokeStyle='#c8281e';x.lineWidth=2.4;x.beginPath();x.arc(X(0),Yy(2.36),.055*k,0,7);x.stroke();
    x.fillStyle='#0f2a58';x.font='700 30px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('7052',X(0),Yy(1.7));x.fillStyle='#b9bdc0';x.fillRect(X(-.33),Yy(1.3),.66*k,h);
    /* the sign's black frame */
    x.fillStyle='#101214';rrect(x,X(-.33),Yy(3.42),.66*k,.24*k,8);x.fill()}],
  sign:[256,72,(x,w,h)=>{x.fillStyle='#07090a';x.fillRect(0,0,w,h);x.font='700 46px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffb648';x.fillText('Loop',w/2,h/2+3);x.fillStyle='rgba(6,7,8,.5)';for(let k=0;k<w;k+=4)x.fillRect(k,0,1.3,h);for(let k=0;k<h;k+=4)x.fillRect(0,k,w,1.3)}],
  box:[230,80,(x,w,h)=>{x.fillStyle='#8a8f92';x.fillRect(0,0,w,h);x.strokeStyle='#3d4144';x.lineWidth=2.5;for(let k=0;k<4;k++)x.strokeRect(4+k*56,4,52,h-8);x.fillStyle='#34383b';for(let y=16;y<h-14;y+=7)x.fillRect(120,y,42,3)}],
  roof:[230,120,(x,w,h)=>{x.fillStyle='#8b9094';x.fillRect(0,0,w,h);x.fillStyle='#34383b';for(const c of[.27,.73]){x.beginPath();x.arc(w*c,h/2,h*.36,0,7);x.fill();x.strokeStyle='#a9aeb1';x.lineWidth=2;for(let r=8;r<h*.36;r+=9){x.beginPath();x.arc(w*c,h/2,r,0,7);x.stroke()}}}]})};
function ctaTruck(v,z){const g=v.g,F=v.fg,K={c:0x34373a,r:.7,m:.3},r=.356,wb=1.98;
  for(const sx of[-1,1]){const X=sx*.98;g.box(.13,.2,wb+.5,{...K,at:[X,.5,z]});g.box(.15,.24,.7,{...K,at:[X,.46,z]});g.cyl(.2,.2,.24,14,{c:0x1c1d1e,r:.85,at:[sx*.98,.74,z]});
    for(const d of[-wb/2,wb/2]){g.cx(.13,.16,{c:0x4c5054,r:.5,m:.5,at:[sx*1.03,r,z+d]},12);F.cyl(.07,.07,.16,10,{c:0x6a4a34,r:.6,m:.4,at:[X,.62,z+d*.82]});F.box(.08,.18,.1,{c:0x232527,r:.8,at:[sx*.62,r+.02,z+d*.62]})}
    /* the third-rail shoe on its beam, a wooden plank between the axleboxes */
    g.box(.07,.13,1.5,{c:0x7a4a2c,r:.85,mode:2,at:[sx*1.14,.36,z]});g.box(.2,.05,.22,{c:0x8a4a30,r:.5,m:.5,at:[sx*1.26,.27,z]});F.box(.06,.16,.08,{c:0xa65a34,r:.5,m:.5,at:[sx*1.2,.33,z]});
    F.tube([X+sx*.08,.55,z-.8],[X+sx*.1,.72,z+.5],.03,.03,{c:0xb36a3a,r:.45,m:.5},7)}
  g.box(1.7,.18,.4,{...K,at:[0,.55,z]});for(const d of[-.45,.45])g.cx(.2,1.0,{c:0x3b3e41,r:.5,m:.5,at:[0,.36,z+d]},12);wheels(v,[z-wb/2,z+wb/2],r,0,false)}
function ctaCar(){const{len,Wd,BOT,TOP,BZ,CAP,Y0,Y1}=CT7,h=len/2,v=newV(len,BZ),g=v.g,D=v.dc,F=v.fg;v.smooth=true;const A=CT7_ATLAS();v.atlas=A.tex;
  const zt=h-.02,RG={w:Wd,bot:BOT,top:TOP,shape:'coach'},ringAt=z=>{const d=Math.max(0,zt-z);return{z,w:CT7.w(d),bot:BOT,top:CT7.top(d),shape:'coach',d}};
  const body=[];for(let k=0;k<=12;k++)body.push({z:-h+.04+(zt-CAP+h-.04)*k/12,...RG});
  g.add(profLoftP(body,72,()=>[lin(CT7.SV),.34,.42,0],true,true));
  g.add(topSkin(body,(rg,atY)=>atY(rg,3.32),CT7.RF,{r:.5,m:.35,M:24,off:.012}));
  /* the blue end: its own piece, a hair prouder than the steel, so the edge between them is clean */
  const cap=[];for(const d of[CAP+.02,.55,.48,.42,.36,.3,.24,.18,.13,.09,.06,.035,.018,.008,.003,.0008])cap.push({...ringAt(zt-d),w:CT7.w(d)+.02,top:CT7.top(d)+.012,bot:BOT-.02});
  g.add(profLoftP(cap,88,()=>[lin(CT7.BL),.3,.06,0],true,true));
  /* the end's picture laid on the bowed face: the depth where the moulding holds the point (x, y) */
  const depth=(x,y)=>{let a=0,b=.62;for(let k=0;k<22;k++){const m=(a+b)/2,w=CT7.w(m)+.02,t=CT7.top(m)+.012;if(SHAPES.coach(Math.abs(x)/(w/2),(y-BOT+.02)/(t-BOT+.02)))b=m;else a=m}return b};
  const topOf=x=>{let a=2,b=3.7;for(let k=0;k<18;k++){const m=(a+b)/2;if(SHAPES.coach(Math.abs(x)/(2.86/2),(m-BOT+.02)/(3.672-BOT+.02)))a=m;else b=m}return a-.03};
  {const NU=40,NV=26,R=A.R.face,p=[],u=[],i=[];for(let b=0;b<=NV;b++)for(let a=0;a<=NU;a++){const q=a/NU*2-1,x=1.405*Math.sign(q)*(1-Math.pow(1-Math.abs(q),1.5)),y0=.98+(3.585-.98)*b/NV,y=Math.min(y0,topOf(x));p.push(x,y,zt-depth(x,y)+.008);u.push(R[0]+(R[2]-R[0])*(x/2.84+.5),R[1]+(R[3]-R[1])*(y-.98)/2.64)}
    for(let b=0;b<NV;b++)for(let a=0;a<NU;a++){const k=b*(NU+1)+a;i.push(k,k+1,k+NU+2,k,k+NU+2,k+NU+1)}D.add({p,n:computeNormals(p,i),u,i},{c:[1,1,1],r:.24,m:.1})}
  const fz=(x,y,o=0)=>[x,y,zt-depth(x,y)+o];
  /* the sides, ribs and all */
  for(const sx of[1,-1])curvedDecal(D,RG,sx,Y0,Y1,-(CAP+.02)/2+.0,len-CAP-.1,(()=>{const R=sx>0?A.R.sideL:A.R.sideR,c=(CAP+.1)/14.4*.5,f=(R[2]-R[0]);const mid=-(CAP+.02)/2,hw=(len-CAP-.1)/2,dir=sx>0?-1:1,a=.5+dir*(mid-dir*hw)/14.4,b=.5+dir*(mid+dir*hw)/14.4;return[R[0]+f*Math.min(a,b),R[1],R[0]+f*Math.max(a,b),R[3]]})(),12,{r:.3,m:.4},.012);
  for(const sx of[1,-1]){for(const[z,l]of CT7.DOORS){g.box(.06,.05,l+.1,{c:0xc9cdd0,r:.4,m:.6,at:[sx*(Wd/2+.01),.97,z]});F.box(.03,.05,l+.2,{c:0x6a6f73,r:.4,m:.5,at:[sx*(ringSideX(RG,3.12)+.02),3.13,z]})}
    g.box(.05,.1,len-1.4,{c:0x6f7478,r:.5,m:.4,at:[sx*(Wd/2-.05),.92,-.2]})}
  /* the lamps: red and amber markers in the tops of the black panels, a red and a white lamp in each oval */
  const lamp=(x,y,r,c,e,gb=g)=>{const q=fz(x,y,.0),n=nrm3([x*.28,.02,1]);gb.tube([q[0]-n[0]*.02,q[1],q[2]-n[2]*.02],[q[0]+n[0]*.025,q[1],q[2]+n[2]*.025],r,r*.92,{c,e,r:.12},16);F.add(torP(r+.004,.009,18,5),{c:0x9da2a5,m:.7,r:.3,R:basis(nrm3(cross3([0,1,0],n)),n,[0,1,0]),at:[q[0]+n[0]*.02,q[1],q[2]+n[2]*.02]});return q};
  for(const s of[-1,1]){lamp(s*1.02,1.59,.1,0xc01a18,.35);const q=lamp(s*.76,1.59,.105,0xfff6da,.55);v.lamps.push([q[0],q[1],q[2]+.08,.11]);lamp(s*1.12,3.14,.055,0x8a1216,.25);lamp(s*.62,3.14,.06,0xffa030,.7);}
  /* the destination sign, lit; the door's grab rails, the corner handrails, the chains across the door */
  {const q=fz(0,3.3,.014);decal(D,q,[1,0,0],nrm3([0,1,-.12]),.58,.17,A.R.sign,{r:.3,e:.75})}
  const ST={c:0xc8cccf,r:.25,m:.8};for(const s of[-1,1]){const a=fz(s*.42,2.35,.06),b=fz(s*.42,1.45,.06);g.box(.07,1.25,.05,{c:0xb4b8bb,r:.3,m:.7,at:[s*.42,1.9,zt+.01]});F.tube(a,b,.014,.014,ST,7);
    g.tube([s*1.445,1.15,zt-.34],[s*1.455,2.75,zt-.34],.022,.022,ST,8);for(const y of[1.15,2.75])g.tube([s*1.36,y,zt-.36],[s*1.45,y,zt-.34],.016,.016,ST,6)}
  for(const[y0,sag]of[[2.42,.42],[2.05,.34],[1.68,.24],[2.42,.7]])for(let k=0;k<14;k++){const t=k/14,t2=(k+1)/14,P=t=>[-.4+.8*t,y0-sag*4*t*(1-t),zt+.075];g.tube(P(t),P(t2),k%2?.016:.01,k%2?.016:.01,{c:0xdfe2e3,r:.3,m:.7},5)}
  /* one wiper on the driver's glass (the right-hand side), its motor over it */
  {const K={c:0x0c0d0e,r:.6,m:.3};g.tube(fz(-.92,2.98,.04),fz(-.78,2.25,.045),.012,.01,K,6);F.box(.1,.05,.05,{...K,at:fz(-.92,3.02,.03)})}
  /* below: the black anti-climber, the frame, the coupler, the pilot plate, steps at the corners */
  {const DK={c:0x1d1f21,r:.75,m:.2};g.box(2.62,.16,.6,{...DK,at:[0,.86,zt-.28]});g.box(2.2,.1,.2,{...DK,at:[0,.84,zt+.05]});for(let k=0;k<3;k++)F.box(2.3,.02,.24,{c:0x33363a,r:.6,at:[0,.8+k*.045,zt+.06]});
    g.box(.34,.26,.46,{c:0x3d4043,r:.6,m:.5,at:[0,.58,zt+.14]});g.box(.22,.34,.1,{c:0x55595c,r:.5,m:.6,at:[0,.58,zt+.38]});for(const s of[-1,1])F.cz(.035,.1,{c:0x8d9194,r:.4,m:.7,at:[s*.06,.62+s*.07,zt+.44]},10);
    g.box(2.3,.26,.05,{c:0x8d9091,r:.7,m:.3,rot:[.18,0,0],at:[0,.27,zt-.12]});for(const s of[-1,1])g.box(.08,.4,.08,{...DK,at:[s*.85,.5,zt-.2]});g.box(.34,.15,.03,{c:0xd8e84a,r:.7,at:[.32,.38,zt+.02]});
    for(const s of[-1,1]){for(const x of[-.14,.14])F.tube([s*1.18+x,.84,zt-.1],[s*1.18+x,.36,zt-.06],.012,.012,DK,5);for(const y of[.38,.6])F.box(.3,.02,.1,{...DK,at:[s*1.18,y,zt-.08]});F.tube([s*.4,.82,zt+.04],[s*.32,.42,zt+.24],.02,.02,{c:0x101112,r:.8},6)}}
  /* the plain end behind: the door, its diaphragm springs and the inter-car barrier */
  g.box(.86,2.0,.06,{c:0x8d9296,r:.45,m:.4,at:[0,2.05,-h+.01]});g.box(.5,.75,.07,{c:0x1c2429,r:.1,m:.3,at:[0,2.45,-h+.0]});for(const s of[-1,1]){g.box(.7,.8,.06,{c:0x1c2429,r:.1,m:.3,at:[s*.9,2.5,-h+.01]});for(let k=0;k<4;k++)F.tube([s*(.55+k*.2),1.05,-h+.02],[s*(.55+k*.2),2.0,-h-.16],.012,.012,{c:0x1a1c1e,r:.7},5)}
  g.box(.3,.24,.5,{c:0x2c2e30,r:.6,m:.4,at:[0,.6,-h-.02]});
  /* the roof: two air-conditioning units let into it, seams, the aerials */
  for(const z of[-3.9,2.9]){g.box(1.7,.12,2.5,{c:0x83888c,r:.55,m:.3,at:[0,TOP+.0,z]});decal(D,[0,TOP+.065,z],[1,0,0],[0,0,-1],1.5,2.3,A.R.roof,{r:.55,m:.3})}for(let z=-h+.8;z<zt-1;z+=1.6)F.box(2.0,.012,.03,{c:0x6d7276,r:.5,at:[0,TOP-.07,z]});
  g.box(.12,.05,.26,{c:0x222426,r:.6,at:[.35,TOP+.01,zt-1.3]});
  /* trucks, and the equipment hung between them */
  ctaTruck(v,-BZ);ctaTruck(v,BZ);g.box(2.3,.14,len-1.2,{c:0x26282a,r:.8,at:[0,.88,-.1]});
  for(const[z,l,c]of[[-2.6,1.5,0],[-.6,2.1,1],[1.7,2.0,0]]){g.box(2.42,.5,l,{c:c?0x85898c:0x6c7073,r:.6,m:.25,at:[0,.58,z]});for(const s of[-1,1])decal(D,[s*1.216,.58,z],[0,0,-s],[0,1,0],l-.05,.46,A.R.box,{r:.6,m:.25});F.box(.4,.16,.24,{c:0x2a2c2e,r:.7,at:[.8,.4,z+l/2+.12]})}
  v.cab=[-.78,2.42,zt-1.12];v.kind='cta7000';return v}
