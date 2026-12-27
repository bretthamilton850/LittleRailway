'use strict';
/* ---------- EMD GP40-3 (a GP40 of the 1960s rebuilt), as Rocky Mountaineer's 8021, from photos of 8021 and 8020 ----------
   A road switcher in navy, white and gold: the long hood gold along the top, a white sweep under it, then navy with the
   train's name; a second arc of white and gold rising over the cab's foot. Everything is flat plate with hard edges, as
   on the real one: the cab with its sloping shoulders, the brow over the front windows holding the two number boards in
   a shallow V either side of the headlights, the tall square nose. Gold railings, a mountain shield of our own on the
   front one (the real train's badge is a trade mark: don't draw it), the big black snowplough. It runs alone. */
const RM={NV:0x33447c,WH:0xe4e6e8,GD:0xd6ab68,BK:0x34363a,GY:0x54575c,len:18,DY:1.6,HT:4.2,HW:1.9,NW:1.9,NT:3.3,CZ0:3.5,CZ1:6.05,NZ:8.0,LZ:-8.3,W:1.5,EV:4.0,RX:.92,RY:4.6,BX1:7.55,BXT:2.42,
  FONT:'"Gillius ADF No2","Gillius ADF","Gill Sans",Arial,sans-serif',
  /* the livery's curves, height against z: the gold's lower edge, the white sweep's lower edge, the arc (outside of the
     white, white to gold, inside of the gold) */
  GL:[[-8.4,3.1],[-7,3.34],[-5,3.52],[-2.5,3.6],[1,3.64],[3.5,3.76]],WL:[[-8.4,2.3],[-7.3,2.86],[-5.6,3.2],[-3,3.36],[0,3.43],[3.5,3.44],[4.6,3.42],[5.4,3.28],[6.1,2.98]],
  AO:[[-3.8,1.58],[-2.2,1.72],[0,2.06],[2,2.52],[3.6,2.73],[4.8,2.65],[6.2,2.25],[7.55,1.74]],AG:[[.3,1.58],[1.4,2.04],[2.6,2.38],[3.8,2.52],[4.8,2.46],[6.2,2.12],[7.55,1.73]],AB:[[2.1,1.58],[2.8,2.02],[3.6,2.27],[4.8,2.28],[6.2,2.02],[7.55,1.72]]};
/* the badge, our own: a gold shield, a navy sky with a rising sun, one snow-capped peak, two firs and the line running
   up to it. It fills the shield outline rmShield draws */
function rmBadge(x,w,h){const nv=linCss(0x2a3f80),gd=linCss(0xe8b860),wh='#e6e8ea';const sh=k=>{x.beginPath();const a=w*k,b=w*(1-k),t=h*k,m=h*(1-k*1.1);x.moveTo(a,t+h*.06);x.quadraticCurveTo(w/2,t-h*.04,b,t+h*.06);x.lineTo(b,h*.68-h*k*.4);x.lineTo(w/2,m);x.lineTo(a,h*.68-h*k*.4);x.closePath()};
  x.fillStyle=gd;x.fillRect(0,0,w,h);sh(.06);x.fillStyle=nv;x.fill();sh(.1);x.fillStyle=gd;x.fill();x.save();sh(.13);x.clip();x.fillStyle=nv;x.fillRect(0,0,w,h);
  x.fillStyle=gd;x.beginPath();x.arc(w*.73,h*.27,w*.075,0,7);x.fill();for(let k=0;k<9;k++){const a=k/9*6.283;x.save();x.translate(w*.73,h*.27);x.rotate(a);x.fillRect(w*.095,-w*.01,w*.045,w*.02);x.restore()}
  x.beginPath();x.moveTo(w*.02,h*.72);x.lineTo(w*.42,h*.22);x.lineTo(w*.62,h*.5);x.lineTo(w*.72,h*.44);x.lineTo(w*.98,h*.72);x.closePath();x.fill();
  x.fillStyle=wh;x.beginPath();x.moveTo(w*.42,h*.22);x.lineTo(w*.54,h*.38);x.lineTo(w*.48,h*.36);x.lineTo(w*.43,h*.43);x.lineTo(w*.37,h*.36);x.lineTo(w*.29,h*.385);x.closePath();x.fill();
  x.fillStyle=nv;x.beginPath();x.moveTo(0,h*.66);x.quadraticCurveTo(w*.5,h*.58,w,h*.66);x.lineTo(w,h);x.lineTo(0,h);x.fill();for(const[X,Y,s]of[[.24,.6,.13],[.79,.61,.11]])for(let k=0;k<3;k++){x.beginPath();x.moveTo(w*X,h*(Y-s+k*s*.35));x.lineTo(w*(X+.05+k*.022),h*(Y-s*.45+k*s*.42));x.lineTo(w*(X-.05-k*.022),h*(Y-s*.45+k*s*.42));x.fill()}
  x.strokeStyle=gd;x.lineWidth=w*.022;for(const s of[-1,1]){x.beginPath();x.moveTo(w*(.5+s*.13),h);x.quadraticCurveTo(w*(.48+s*.06),h*.76,w*(.47+s*.012),h*.62);x.stroke()}x.lineWidth=w*.02;for(let k=0;k<6;k++){const t=k/6,y=h*(.94-.3*t),q=w*(.14*(1-t)+.02);x.beginPath();x.moveTo(w*.49-q,y);x.lineTo(w*.49+q,y);x.stroke()}x.restore()}
/* a shield-shaped plate facing dir (+-1 along z, or a side) with the badge on it */
function rmShield(D,c,U,w,h,R,back){const O=[];for(let k=0;k<=8;k++){const t=k/8;O.push([-.44+.88*t,.44+.06*(1-(2*t-1)**2)])}O.push([.44,-.18],[0,-.5],[-.44,-.18]);const N=cross3(U,[0,1,0]),p=[],u=[],n=[],i=[];const put=(a,b)=>{p.push(c[0]+U[0]*a*w+N[0]*.006,c[1]+b*h,c[2]+U[2]*a*w+N[2]*.006);n.push(...N);u.push(R[0]+(R[2]-R[0])*(a+.5),R[1]+(R[3]-R[1])*(b+.5))};
  put(0,0);for(const[a,b]of O)put(a,b);for(let k=1;k<=O.length;k++)i.push(0,k%O.length+1,k);D.add({p,n,u,i},{c:[1,1,1],r:.4,m:.1});if(back)back.add({p:p.map((v,k)=>v-N[k%3]*.03),n:n.map(v=>-v),i:i.slice().reverse()},{c:RM.GY,r:.5,m:.4})}
/* paint a stretch of the side: z from zb to zf, y from y0 to y1, seen from side s (the front at the left on the left side) */
function rmSide(x,w,h,zb,zf,y0,y1,s,cab){const{GL,WL,AO,AG,AB}=RM,X=z=>(s>0?zf-z:z-zb)/(zf-zb)*w,Y=y=>(y1-y)/(y1-y0)*h;const nv=linCss(RM.NV),wh=linCss(RM.WH),gd=linCss(RM.GD);
  const area=(c,a,b,za,ze)=>{x.fillStyle=c;x.beginPath();const n=80;for(let k=0;k<=n;k++){const z=za+(ze-za)*k/n;x[k?'lineTo':'moveTo'](X(z),Y(a(z)))}for(let k=n;k>=0;k--){const z=za+(ze-za)*k/n;x.lineTo(X(z),Y(b(z)))}x.fill()};const f=pchip;
  x.fillStyle=nv;x.fillRect(0,0,w,h);if(cab)area(wh,f(WL),()=>y1+.1,zb,Math.min(zf,6.1));else{area(gd,f(GL),()=>y1+.1,zb,zf);area(wh,f(WL),f(GL),zb,zf)}
  area(wh,()=>1.4,f(AO),Math.max(zb,-3.8),Math.min(zf,7.55));area(gd,()=>1.4,f(AG),Math.max(zb,.3),Math.min(zf,7.55));area(nv,()=>1.4,f(AB),Math.max(zb,2.1),Math.min(zf,7.55));return{X,Y,gd,nv,wh}}
const rmText=(x,t,cx,cy,W,H,c)=>{x.save();x.fillStyle=c;x.font=`700 100px ${RM.FONT}`;x.textAlign='center';x.textBaseline='alphabetic';const m=x.measureText(t).width;x.translate(cx,cy+H*.5);x.scale(W/m,H/70);x.fillText(t,0,0);x.restore()};
const rmGrille=(x,w,h,n)=>{x.fillStyle='#191a1c';x.fillRect(0,0,w,h);for(let k=0;k<n;k++){const X=4+k*(w-8)/n;x.fillStyle='#4a4d52';x.fillRect(X,4,(w-8)/n*.4,h-8)}x.strokeStyle='#5b5f64';x.lineWidth=5;x.strokeRect(2,2,w-4,h-4);for(let k=1;k<4;k++){x.fillStyle='#34373b';x.fillRect(0,h*k/4-1,w,2)}};
const GP40_ATLAS=()=>{const R=RM,gl=(x,a,b,w,h,r)=>{x.fillStyle='#08090a';rrect(x,a,b,w,h,r);x.fill();const g=x.createLinearGradient(a,b,a+w,b+h);g.addColorStop(0,'#46596a');g.addColorStop(.45,'#17212a');g.addColorStop(1,'#22303a');x.fillStyle=g;rrect(x,a+4,b+4,w-8,h-8,Math.max(2,r-4));x.fill();x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.moveTo(a+w*.2,b+5);x.lineTo(a+w*.42,b+5);x.lineTo(a+w*.18,b+h-5);x.lineTo(a+6,b+h-5);x.fill()};
  const hood=s=>(x,w,h)=>{const q=rmSide(x,w,h,R.LZ,R.CZ0,R.DY,R.HT-.06,s);x.fillStyle='rgba(10,14,40,.4)';for(let z=-7.9;z<3.4;z+=.92)x.fillRect(q.X(z),q.Y(3.5),1.5,h);x.fillStyle='rgba(255,255,255,.08)';for(let z=-7.9;z<3.4;z+=.92)x.fillRect(q.X(z)+1.5,q.Y(3.5),1,h);x.fillStyle='rgba(10,14,40,.4)';x.fillRect(0,q.Y(3.5),w,1.5);x.fillStyle='rgba(10,12,30,.5)';for(let z=-7.9;z<3.4;z+=.92)for(const y of[1.95,2.5,3.1])x.fillRect(q.X(z+.1),q.Y(y),3,7);
    rmText(x,'ROCKY MOUNTAINEER',q.X(-2.1),q.Y(2.84),Math.abs(q.X(.75)-q.X(-4.95)),q.Y(2.62)-q.Y(3.04),linCss(0xe2b45e))};
  const cab=s=>(x,w,h)=>{const q=rmSide(x,w,h,R.CZ0,R.BX1,R.DY,R.EV,s,true);const a=Math.min(q.X(4.0),q.X(5.12)),ww=Math.abs(q.X(5.12)-q.X(4.0));x.fillStyle='#a9adb0';x.fillRect(a-3,q.Y(3.82)-3,ww+6,q.Y(3.1)-q.Y(3.82)+6);gl(x,a,q.Y(3.82),ww/2-1,q.Y(3.1)-q.Y(3.82),3);gl(x,a+ww/2+1,q.Y(3.82),ww/2-1,q.Y(3.1)-q.Y(3.82),3);
    rmText(x,'ROCKY MOUNTAINEER',q.X(4.85),q.Y(1.98),Math.abs(q.X(5.85)-q.X(3.85)),q.Y(1.92)-q.Y(2.08),linCss(0xe2b45e));rmText(x,'RMRX 8021',q.X(7.05),q.Y(1.69),Math.abs(q.X(7.35)-q.X(6.8)),q.Y(1.66)-q.Y(1.73),'#e8e8e4')};
  return atlas({hoodL:[1016,220,hood(1)],hoodR:[1016,220,hood(-1)],cabL:[400,236,cab(1)],cabR:[400,236,cab(-1)],shield:[200,236,rmBadge],
    nb:[230,96,(x,w,h)=>{x.fillStyle=linCss(R.WH);x.fillRect(0,0,w,h);x.fillStyle='#101214';rrect(x,3,5,w-6,h-10,26);x.fill();x.fillStyle='#eceeee';rrect(x,8,10,w-16,h-20,21);x.fill();x.fillStyle='#101214';x.font='700 62px "DejaVu Sans",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('8021',w/2,h/2+4)}],
    wf:[230,132,(x,w,h)=>{x.fillStyle=linCss(R.WH);x.fillRect(0,0,w,h);gl(x,3,3,w-6,h-6,18)}],wd:[110,236,(x,w,h)=>{x.fillStyle=linCss(R.WH);x.fillRect(0,0,w,h);gl(x,4,4,w-8,h-8,22)}],
    rad:[400,96,(x,w,h)=>rmGrille(x,w,h,64)],int:[230,110,(x,w,h)=>rmGrille(x,w,h,30)],
    fan:[128,128,(x,w,h)=>{x.fillStyle='#232528';x.fillRect(0,0,w,h);x.strokeStyle='#6a6e73';x.lineWidth=3;for(let r=10;r<62;r+=8){x.beginPath();x.arc(64,64,r,0,6.3);x.stroke()}for(let a=0;a<6.28;a+=.52){x.beginPath();x.moveTo(64,64);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}}]})};
function buildGP40(){const{NV,WH,GD,BK,GY,len,DY,HT,HW,NW,NT,CZ0,CZ1,NZ,LZ,W,EV,RX,RY,BX1,BXT}=RM,h=len/2,v=newV(len,5.0),g=v.g,D=v.dc,F=v.fg;v.smooth=true;const A=GP40_ATLAS(),R=A.R;v.atlas=A.tex;
  const Nv={c:NV,r:.3,m:.12},Wh={c:WH,r:.32,m:.08},Gd={c:GD,r:.34,m:.12},Bk={c:BK,r:.55,m:.2},Dk={c:0x3f4246,r:.6,m:.25},Fr={c:0x3a3c41,r:.65,m:.2},Rl={c:0xceA562,r:.36,m:.25},S={c:0xb4b8bb,r:.35,m:.6},Rd={c:0xd8382a,r:.4};
  /* a flat plate, its normal turned to face out */
  const plate=(p,o,out)=>{let n=nrm3(cross3(sub3(p[1],p[0]),sub3(p[2],p[0])));if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0){p=p.slice().reverse();n=n.map(a=>-a)}const i=[];for(let k=1;k<p.length-1;k++)i.push(0,k,k+1);g.add({p:p.flat(),n:p.flatMap(()=>n),i},o)};
  /* the frame: the sill navy with the white line along its top, the walkway */
  g.box(3.0,.4,len-1.1,{...Fr,at:[0,DY-.24,0]});for(const sx of[-1,1]){g.box(.03,.3,len-1.5,{...Nv,at:[sx*1.51,DY-.2,0]});g.box(.034,.11,len-1.5,{...Wh,at:[sx*1.512,DY-.05,0]})}g.box(3.04,.03,len-.3,{c:0x4a4d52,r:.9,mode:3,at:[0,DY,0]});
  /* the long hood: gold plate, a small chamfer along the top; its livery on the sides */
  {const c=.1,a=HW/2;for(const sx of[-1,1]){plate([[sx*a,DY,LZ],[sx*a,DY,CZ0],[sx*a,HT-c,CZ0],[sx*a,HT-c,LZ]],Gd,[sx,0,0]);plate([[sx*a,HT-c,LZ],[sx*a,HT-c,CZ0],[sx*(a-c),HT,CZ0],[sx*(a-c),HT,LZ]],Gd,[sx,1,0])}
    plate([[-a+c,HT,LZ],[a-c,HT,LZ],[a-c,HT,CZ0],[-a+c,HT,CZ0]],Gd,[0,1,0]);plate([[-a,DY,LZ],[a,DY,LZ],[a,2.5,LZ],[-a,2.5,LZ]],Nv,[0,0,-1]);plate([[-a,2.5,LZ],[a,2.5,LZ],[a,3.1,LZ],[-a,3.1,LZ]],Wh,[0,0,-1]);plate([[-a,3.1,LZ],[a,3.1,LZ],[a,HT-c,LZ],[a-c,HT,LZ],[-a+c,HT,LZ],[-a,HT-c,LZ]],Gd,[0,0,-1])}
  for(const sx of[-1,1])decal(D,[sx*(HW/2),(DY+HT-.06)/2,(LZ+CZ0)/2],[0,0,-sx],[0,1,0],CZ0-LZ,HT-.06-DY-.04,sx>0?R.hoodL:R.hoodR,{r:.32,m:.1});
  /* on the hood: the radiators at the back, the flared dynamic brake housing with its grilles, the air intakes behind
     the cab, five fans, the stack, the horn */
  for(const sx of[-1,1]){const X=sx*1.0;g.box(.07,.72,3.2,{...Bk,at:[sx*.965,3.74,-6.55]});decal(D,[X,3.74,-6.55],[0,0,-sx],[0,1,0],3.2,.72,R.rad,{r:.6,m:.2});
    g.box(.1,.92,2.05,{...Bk,at:[sx*.98,3.92,2.38]});decal(D,[sx*1.03,3.92,2.38],[0,0,-sx],[0,1,0],2.05,.92,R.int,{r:.6,m:.2});
    const b=[[-4.2,.95],[-3.9,1.16],[-.6,1.16],[.95,.95]];for(let k=0;k<3;k++){const[za,xa]=b[k],[zb,xb]=b[k+1];plate([[sx*xa,3.78,za],[sx*xb,3.78,zb],[sx*xb,4.16,zb],[sx*xa,4.16,za]],Gd,[sx,0,0]);plate([[sx*xa,4.16,za],[sx*xb,4.16,zb],[sx*.8,4.24,zb],[sx*.8,4.24,za]],Gd,[0,1,0]);plate([[sx*xa,3.78,za],[sx*xb,3.78,zb],[sx*.95,3.62,zb],[sx*.95,3.62,za]],Gd,[sx*.3,-1,0])}
    decal(D,[sx*1.161,3.97,-2.85],[0,0,-sx],[0,1,0],1.9,.3,R.rad,{r:.6,m:.2})}
  g.box(1.96,.2,2.05,{...Dk,at:[0,HT+.1,2.38]});g.box(1.5,.06,3.2,{...Gd,at:[0,HT+.03,-2.2]});
  for(const z of[-7.6,-6.5,-5.4,-3.1,-1.9]){g.cyl(.52,.55,.17,26,{...Dk,at:[0,HT+.12,z]});decal(D,[0,HT+.21,z],[1,0,0],[0,0,-1],1.0,1.0,R.fan)}
  g.box(.5,.14,.95,{...Dk,at:[0,HT+.09,.45]});g.box(.3,.04,.75,{c:0x0a0a0b,r:1,at:[0,HT+.165,.45]});
  g.box(.12,.12,.3,{...Dk,at:[.45,HT+.1,-4.5]});for(const[dx,l,s]of[[-.12,.4,1],[0,.5,1],[.12,.36,-1]])g.cyl(.04,.085,l,12,{c:0x3a3c40,r:.4,m:.5,rot:[s*PI/2,0,0],at:[.45+dx,HT+.24,-4.5+s*l/2]});
  /* the cab: upright sides carrying the livery, gold shoulders sloping in to a flat top, white across the front */
  const cs=[[W,DY],[W,EV],[RX,RY]];
  for(const sx of[-1,1]){plate([[sx*W,DY,CZ0],[sx*W,DY,CZ1],[sx*W,EV,CZ1],[sx*W,EV,CZ0]],Wh,[sx,0,0]);plate([[sx*W,EV,CZ0],[sx*W,EV,CZ1],[sx*RX,RY,CZ1],[sx*RX,RY,CZ0]],Gd,[sx,1,0]);
    const r=sx>0?R.cabL:R.cabR,fr=(CZ1-CZ0)/(BX1-CZ0),cabR=sx>0?[r[2]-(r[2]-r[0])*fr,r[1],r[2],r[3]]:[r[0],r[1],r[0]+(r[2]-r[0])*fr,r[3]],vt=(BXT-DY)/(EV-DY),boxR=sx>0?[r[0],r[1],r[2]-(r[2]-r[0])*fr,r[1]+(r[3]-r[1])*vt]:[r[0]+(r[2]-r[0])*fr,r[1],r[2],r[1]+(r[3]-r[1])*vt];
    decal(D,[sx*W,(DY+EV)/2,(CZ0+CZ1)/2],[0,0,-sx],[0,1,0],CZ1-CZ0,EV-DY,cabR,{r:.32,m:.1});rmShield(D,[sx*(W+.004),2.8,4.56],[0,0,-sx],.46,.54,R.shield);
    /* the battery boxes beside the nose carry the arc on forward */
    g.box(.5,BXT-DY,BX1-CZ1,{...Nv,at:[sx*(W-.25),(DY+BXT)/2,(CZ1+BX1)/2]});decal(D,[sx*W,(DY+BXT)/2,(CZ1+BX1)/2],[0,0,-sx],[0,1,0],BX1-CZ1,BXT-DY,boxR,{r:.32,m:.1});
    /* the sunshade over the side window, the oval vent on the shoulder, the mirror and grab irons */
    plate([[sx*W,3.99,3.85],[sx*W,3.99,5.4],[sx*1.74,3.87,5.3],[sx*1.74,3.87,3.85]],Gd,[0,1,0]);plate([[sx*W,3.96,3.85],[sx*W,3.96,5.4],[sx*1.74,3.85,5.3],[sx*1.74,3.85,3.85]],Dk,[0,-1,0]);
    {const q=Math.atan2(RY-EV,W-RX);g.cyl(.17,.17,.05,20,{...Dk,s:[1,1,1.7],rot:[0,0,-sx*(PI/2-q)],at:[sx*(W+RX)/2,(EV+RY)/2+.02,5.45]})}
    g.box(.03,.3,.02,{...Dk,at:[sx*1.62,3.42,5.2]});F.tube([sx*1.5,3.42,5.2],[sx*1.62,3.42,5.2],.01,.01,Dk,5);F.tube([sx*1.54,2.0,CZ0+.12],[sx*1.54,3.3,CZ0+.12],.014,.014,Rl,6)}
  plate([[-RX,RY,CZ0],[RX,RY,CZ0],[RX,RY,CZ1],[-RX,RY,CZ1]],Gd,[0,1,0]);
  for(const[z,o,s]of[[CZ0,Gd,-1],[CZ1,Wh,1]])plate([[-W,3.0,z],[W,3.0,z],[W,EV,z],[RX,RY,z],[-RX,RY,z],[-W,EV,z]],o,[0,0,s]);plate([[-W,DY,CZ1],[W,DY,CZ1],[W,3.0,CZ1],[-W,3.0,CZ1]],Nv,[0,0,1]);plate([[-W,DY,CZ0],[W,DY,CZ0],[W,3.0,CZ0],[-W,3.0,CZ0]],Nv,[0,0,-1]);
  for(const sx of[-1,1]){decal(D,[sx*.46,3.66,CZ1],[1,0,0],[0,1,0],.78,.48,R.wf);decal(D,[sx*1.2,3.42,CZ1],[1,0,0],[0,1,0],.4,.92,R.wd);decal(D,[sx*1.22,3.5,CZ0],[-1,0,0],[0,1,0],.36,.7,R.wd)}
  /* the brow: two faces in a shallow V, a number board on each, the headlights one over the other between them */
  {const y0=4.0,y1=4.58,zm=6.5,zo=6.2,xo=1.02;for(const sx of[-1,1]){const a=[0,y0,zm],b=[sx*xo,y0,zo],c=[sx*(xo-.12),y1,zo-.03],d=[0,y1,zm-.05];plate([a,b,c,d],Wh,[0,0,1]);plate([b,[sx*xo,y0,CZ1],[sx*(xo-.12),y1,CZ1],c],Wh,[sx,0,0]);plate([a,b,[sx*xo,y0,CZ1],[0,y0,CZ1]],Dk,[0,-1,0]);plate([d,c,[sx*(xo-.12),y1,CZ1],[0,y1,CZ1]],Bk,[0,1,0]);
      const U=nrm3([xo,0,-sx*(zm-zo)]),mx=sx*.56,t=.56/xo;decal(D,[mx,4.29,zm-(zm-zo)*t-.015],U,nrm3([0,1,-.075]),.72,.32,R.nb,{r:.4,m:.05})}
    g.box(.24,.5,.08,{...Wh,at:[0,4.29,zm-.02]});for(const y of[4.42,4.17]){g.cz(.1,.06,{...S,at:[0,y,zm+.04]},18);g.cz(.082,.03,{c:0xfff6d8,e:.55,r:.1,at:[0,y,zm+.065]},18);v.lamps.push([0,y,zm+.1,.1])}
    F.tube([0,3.44,CZ1+.02],[0,3.95,CZ1+.02],.016,.016,Wh,5);for(const sx of[-1,1]){F.tube([sx*.5,3.92,CZ1+.03],[sx*.28,3.46,CZ1+.03],.01,.01,{c:0x18191b,r:.6},5)}}
  /* on the cab's roof: the air conditioner, the aerials */
  g.box(1.2,.22,1.3,{...Dk,at:[0,RY+.11,4.7]});g.box(1.26,.04,1.36,{...Bk,at:[0,RY+.23,4.7]});for(let k=0;k<7;k++)F.box(.02,.14,1.1,{c:0x202224,r:.7,at:[-.45+k*.15,RY+.13,4.72]});g.cyl(.012,.02,.42,6,{c:0x202224,r:.5,at:[.5,RY+.2,5.75]});g.box(.2,.05,.2,{...Dk,at:[-.5,RY+.03,5.75]});
  /* the nose: tall, square, its front corners cut off at an angle, the top falling a touch to the front */
  {const a=NW/2,c=.2,y=NT,yf=NT-.05,z0=CZ1;for(const sx of[-1,1]){plate([[sx*a,DY,z0],[sx*a,DY,NZ-c],[sx*a,yf,NZ-c],[sx*a,y,z0]],Nv,[sx,0,0]);plate([[sx*a,DY,NZ-c],[sx*(a-c),DY,NZ],[sx*(a-c),yf,NZ],[sx*a,yf,NZ-c]],Nv,[sx,0,1]);
      F.tube([sx*(a+.05),2.95,6.7],[sx*(a+.05),2.95,7.3],.012,.012,Wh,5);for(const yy of[1.9,2.3,2.7,3.1])F.box(.03,.05,.09,{...Dk,at:[sx*(a+.01),yy,6.5]});F.box(.02,.34,.24,{...Dk,at:[sx*(a+.008),2.7,7.45]});g.box(.01,yf-DY-.1,.012,{c:0x26335e,r:.5,at:[sx*(a+.003),(DY+yf)/2,6.45]})}
    plate([[-a+c,DY,NZ],[a-c,DY,NZ],[a-c,yf,NZ],[-a+c,yf,NZ]],Nv,[0,0,1]);plate([[-a,y,z0],[a,y,z0],[a,yf,NZ-c],[a-c,yf,NZ],[-a+c,yf,NZ],[-a,yf,NZ-c]],Nv,[0,1,0]);
    g.box(.62,1.4,.012,{c:0x26335e,r:.5,at:[.05,2.35,NZ+.004]});g.box(.59,1.37,.014,{...Nv,at:[.05,2.35,NZ+.006]});g.cz(.09,.05,{...Rd,e:.12,at:[-.5,2.05,NZ+.03]},16);F.tube([-.3,yf+.05,NZ-.3],[.3,yf+.05,NZ-.3],.012,.012,Wh,5);for(const x of[-.3,.3])F.tube([x,yf-.02,NZ-.3],[x,yf+.05,NZ-.3],.012,.012,Wh,5);g.cyl(.09,.11,.14,12,{c:0xb0a070,r:.35,m:.6,at:[.55,NT+.06,6.6]})}
  /* gold railings: along the hood and up to the cab, round the ends; the steps with white edges in their navy sides */
  const rx=1.47,ry=2.64,post=(x,z,y=ry)=>g.tube([x,DY-.1,z],[x,y,z],.024,.024,Rl,6);
  for(const sx of[-1,1]){const x=sx*rx;g.tube([x,ry,LZ+.05],[x,ry,2.3],.021,.021,Rl,6);railP(g,[[x,ry,2.3],[x,3.15,3.25],[x,3.15,3.42]],.021,Rl);for(let k=0;k<=8;k++)post(x,LZ+.05+k*(2.3-LZ-.05)/8);F.tube([x,2.14,LZ+.05],[x,2.14,2.3],.008,.008,{c:0x9a8a60,r:.5},5);
    /* the front: the tall post by the steps, its rail back to the cab front; the grab irons beside the steps */
    railP(g,[[x,DY,BX1+.02],[x,3.1,BX1+.02],[x,3.16,BX1-.06],[x,3.16,CZ1+.1],[sx*1.42,3.16,CZ1+.02]],.022,Rl);
    railP(g,[[sx*1.49,.62,7.72],[sx*1.49,2.2,7.72],[sx*1.42,2.95,7.66],[sx*1.2,3.0,7.66]],.021,Rl);railP(g,[[sx*1.47,.62,h-.14],[sx*1.47,1.7,h-.14],[sx*1.2,2.6,h-.22],[sx*.62,2.62,h-.22],[sx*.62,DY,h-.22]],.021,Rl);
    railP(g,[[sx*1.49,.62,-h+1.0],[sx*1.49,2.3,-h+1.0],[x,ry,LZ+.05]],.021,Rl);railP(g,[[sx*1.47,.62,-h+.14],[sx*1.47,1.7,-h+.14],[sx*1.2,2.6,-h+.22],[sx*.62,2.62,-h+.22],[sx*.62,DY,-h+.22]],.021,Rl);
    for(const s of[-1,1]){const zc=s*(h-.62);for(const y of[1.18,.82,.46]){g.box(.46,.035,.72,{...Fr,at:[sx*1.27,y,zc]});g.box(.03,.05,.7,{...Wh,at:[sx*1.5,y+.01,zc]});g.box(.42,.34,.03,{...Nv,at:[sx*1.27,y+.16,zc-s*.33]})}
      g.box(.05,1.35,.12,{...Nv,at:[sx*1.49,1.0,zc-s*.38]});g.box(.05,1.2,.05,{...Nv,at:[sx*1.49,1.05,zc+s*.36]})}}
  /* the shield on the front railing */
  g.tube([-.62,2.62,h-.22],[.62,2.62,h-.22],.02,.02,Rl,6);rmShield(D,[0,2.38,h-.16],[1,0,0],1.02,1.2,R.shield,g);
  /* the ends: the black end plate, ditch lights, coupler, hoses and MU cables; the snowplough at the front */
  for(const s of[-1,1]){const z=s*(h-.1);g.box(2.5,.62,.14,{...Fr,at:[0,DY-.3,z]});g.box(.34,.28,.5,{c:0x6a5548,m:.3,r:.65,at:[0,1.0,s*(h+.05)]});g.box(.24,.34,.18,{c:0x6a5548,m:.3,r:.65,at:[-.05,1.0,s*(h+.34)]});g.box(.1,.34,.16,{c:0x6a5548,m:.3,r:.65,at:[.13,1.0,s*(h+.36)]});
    for(const sx of[-1,1]){for(let k=0;k<3;k++){F.tube([sx*(.42+k*.1),1.2,s*(h+.02)],[sx*(.44+k*.1),.62,s*(h+.16)],.02,.02,{c:0x5a5d60,r:.6},6);F.cz(.03,.06,{...S,at:[sx*(.44+k*.1),.6,s*(h+.18)]},8)}g.box(.2,.18,.12,{...Dk,at:[sx*1.0,1.2,s*(h+.02)]});
      railP(F,[[sx*1.0,1.14,s*(h+.08)],[sx*1.02,.86,s*(h+.2)],[sx*.8,.72,s*(h+.24)],[sx*.6,.9,s*(h+.16)]],.03,{c:0x26282b,r:.75});g.box(.3,.26,.14,{...Bk,at:[sx*.98,1.5,s*(h+.02)]});if(s>0){g.cz(.1,.06,{...S,at:[sx*.98,1.5,h+.1]},16);g.cz(.082,.03,{c:0xfff6d8,e:.5,r:.1,at:[sx*.98,1.5,h+.125]},16);v.lamps.push([sx*.98,1.5,h+.16,.08])}}
    F.tube([-1.3,1.16,s*(h+.05)],[-.15,1.12,s*(h+.05)],.013,.013,Rl,5);F.tube([.15,1.12,s*(h+.05)],[1.3,1.16,s*(h+.05)],.013,.013,Rl,5)}
  {const z=h+.02;for(const sx of[-1,1]){plate([[0,.98,z+.42],[sx*1.42,.98,z-.02],[sx*1.5,.18,z+.1],[0,.16,z+.78]].map(p=>p),{c:0x4a4c50,r:.5,m:.3},[0,0,1]);plate([[0,.98,z+.42],[sx*1.42,.98,z-.02],[sx*1.42,.98,z-.2],[0,.98,z-.2]],Fr,[0,1,0]);plate([[sx*1.42,.98,z-.02],[sx*1.5,.18,z+.1],[sx*1.5,.18,z-.15],[sx*1.42,.98,z-.2]],Fr,[sx,0,0]);plate([[0,.98,z+.4],[sx*1.42,.98,z-.04],[sx*1.5,.18,z+.08],[0,.16,z+.76]],Fr,[0,0,-1])}}
  g.box(2.4,.5,.1,{...Fr,at:[0,.78,-h+.16]});couplers(v,'none');
  /* under the frame: the big tank with its bevelled foot, the long air reservoir over it, the filler caps; the trucks */
  {const T={c:GY,r:.55,m:.25},z0=-2.7,z1=2.7;for(const sx of[-1,1]){plate([[sx*1.36,.72,z0],[sx*1.36,.72,z1],[sx*1.36,1.18,z1],[sx*1.36,1.18,z0]],T,[sx,0,0]);plate([[sx*1.36,.72,z0],[sx*1.36,.72,z1],[sx*.95,.38,z1],[sx*.95,.38,z0]],T,[sx,-1,0]);g.cz(.13,5.0,{c:0x4a4c50,r:.45,m:.35,at:[sx*1.36,1.32,.1]},14);g.cx(.06,.1,{...Rd,at:[sx*1.4,1.06,.2]},10);g.box(.06,.2,.06,{...Rd,at:[sx*1.44,1.14,2.5]})}
    plate([[-.95,.38,z0],[.95,.38,z0],[.95,.38,z1],[-.95,.38,z1]],T,[0,-1,0]);for(const[z,s]of[[z0,-1],[z1,1]])plate([[-1.36,1.18,z],[1.36,1.18,z],[1.36,.72,z],[.95,.38,z],[-.95,.38,z],[-1.36,.72,z]],T,[0,0,s])}
  const K={c:0x5a5c60,r:.6,m:.25},K2={c:0x66696d,r:.55,m:.3};gpTruck(v,4.95,K,K2);gpTruck(v,-4.95,K,K2);
  for(const sx of[-1,1])for(const z of[-7.9,-6.98,-6.06,-5.14,-4.22,-3.3,-2.38,-1.46,-.54,.38,1.3,2.22,3.14])for(const y of[1.95,2.5,3.1])F.box(.02,.1,.03,{...Dk,at:[sx*(HW/2+.012),y,z-.1]});
  v.cab=[-1.1,3.52,4.4];v.kind='gp40';return v}
/* the Rocky Mountaineer's dome coaches, from the photo of the train: navy below, a white wave running the length of the
   car, gold over the windows, tall panes right along the side and a second row of glass curving up into the roof */
const RMC={len:21.4,BOT:1.08,TOP:4.66,Wd:3.1};
const RMC_ATLAS=()=>{const nv=linCss(RM.NV),wh=linCss(RM.WH),gd=linCss(RM.GD);const Y=(y,h)=>(3.42-y)/2.24*h;
  const side=k=>(x,w,h)=>{x.fillStyle=nv;x.fillRect(0,0,w,h);const f=t=>k?1.55+1.5*Math.pow(Math.abs(t-.62)/.62,1.7):1.5+1.6*Math.pow(Math.abs(t-.34)/.66,1.7),th=t=>.16+.2*Math.sin(Math.PI*Math.min(1,Math.max(0,t)));
    const area=(c,a,b)=>{x.fillStyle=c;x.beginPath();for(let q=0;q<=60;q++)x[q?'lineTo':'moveTo'](q/60*w,Y(a(q/60),h));for(let q=60;q>=0;q--)x.lineTo(q/60*w,Y(b(q/60),h));x.fill()};area(gd,t=>f(t)+th(t)-.02,()=>3.6);area(wh,f,t=>f(t)+th(t));
    const n=9,L=w*.88,x0=w*.06;for(let q=0;q<n;q++){const a=x0+q*L/n+2,ww=L/n-4;x.fillStyle='#0b0e12';rrect(x,a,Y(3.24,h),ww,Y(2.2,h)-Y(3.24,h),5);x.fill();const g=x.createLinearGradient(a,0,a+ww,h*.6);g.addColorStop(0,'#5a7086');g.addColorStop(.5,'#1e2a35');g.addColorStop(1,'#2c3b48');x.fillStyle=g;rrect(x,a+2.5,Y(3.24,h)+2.5,ww-5,Y(2.2,h)-Y(3.24,h)-5,4);x.fill();x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.moveTo(a+ww*.2,Y(3.2,h));x.lineTo(a+ww*.36,Y(3.2,h));x.lineTo(a+ww*.16,Y(2.24,h));x.lineTo(a+4,Y(2.24,h));x.fill()}
    rmText(x,'ROCKY MOUNTAINEER',w*(k?.2:.76),Y(1.42,h),w*.2,Y(1.34,h)-Y(1.5,h),linCss(0xe2b45e));for(const a of[.022,.978]){x.strokeStyle='rgba(8,12,34,.7)';x.lineWidth=2;x.strokeRect(w*a-15,Y(3.3,h),30,h);x.fillStyle='#17202a';rrect(x,w*a-9,Y(3.1,h),18,Y(2.3,h)-Y(3.1,h),4);x.fill()}};
  return atlas({s0:[1016,190,side(0)],s1:[1016,190,side(1)],dome:[1016,96,(x,w,h)=>{x.fillStyle=gd;x.fillRect(0,0,w,h);const n=9;for(let q=0;q<n;q++){const a=q*w/n+3,ww=w/n-6,g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#7f97ac');g.addColorStop(.6,'#2e4052');g.addColorStop(1,'#1a2530');x.fillStyle=g;rrect(x,a,5,ww,h-10,5);x.fill()}}]})};
function rmCoach(idx){const{len,BOT,TOP,Wd}=RMC,h=len/2,v=newV(len,7.6),g=v.g,D=v.dc,F=v.fg;v.smooth=true;const A=RMC_ATLAS();v.atlas=A.tex;const nv=lin(RM.NV),dk=lin(0x3a3c41),Un={c:0x4a4c50,r:.75,m:.15};
  const rings=[-h+.05,-h+.4,0,h-.4,h-.05].map(z=>({z,w:Wd,bot:BOT,top:TOP,shape:'coach'})),RG=rings[2];g.add(profLoftP(rings,64,q=>q[1]<BOT+.05?[dk,.7,.1,0]:[nv,.32,.1,0],true,true));g.add(topSkin(rings,(rg,atY)=>atY(rg,3.4),RM.GD,{r:.36,m:.12,M:28}));g.add(topSkin(rings.map(r=>({...r,top:r.top+.012})),(rg,atY)=>atY(rg,4.38),0x7a7e84,{r:.55,m:.2,M:20}));
  for(const sx of[-1,1]){curvedDecal(D,RG,sx,1.18,3.42,0,len-.1,idx%2?A.R.s1:A.R.s0,10,{r:.24,m:.12});curvedDecal(D,RG,sx,3.5,4.3,0,(len-.1)*.88,A.R.dome,7,{r:.14,m:.2},.02);for(const s of[-1,1])for(let k=0;k<3;k++)g.box(.36,.04,.6,{...Un,at:[sx*1.28,.44+k*.26,s*(h-.5)]})}
  for(const s of[-1,1]){g.box(1.2,2.5,.3,{c:0x2a2b2d,r:.9,at:[0,2.45,s*(h+.05)]});g.box(1.5,.16,2.0,{c:0x6c7076,r:.55,m:.2,at:[0,TOP+.02,s*(h-1.6)]});for(let k=0;k<3;k++)F.box(1.3,2.6,.02,{c:0x3a3c3f,r:.9,at:[0,2.45,s*(h+.02+k*.07)]})}
  g.box(2.5,.46,6.6,{...Un,at:[0,.8,0]});for(const z of[-4.6,4.6])g.box(2.2,.4,1.4,{...Un,c:0x404246,at:[0,.84,z]});bogie(v,7.6,2.5,.46);bogie(v,-7.6,2.5,.46);couplers(v,'none');v.kind='coach';return v}
