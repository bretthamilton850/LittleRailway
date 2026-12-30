'use strict';
/* ---------- DB Class 403 "ICE 3" (Siemens and Bombardier, 2000), from the user's photo and from its cab ----------
   Eight cars, every other one motored: a driving car at each end (ice3Car(true)), six between them (ice3Car(false, panto)).
   Smooth pale grey-white, one red stripe low along the side, a black window band. The nose is worked out by distance d back
   from its tip (`ICE.top/bot/w`): a round bonnet with a deep chin, the big egg-shaped windscreen lying back into the roof
   (`cw` its half width), the glass over the driver's head behind an arch; the side window a black sail rising from a point
   by the windscreen, the stripe running forward under it to the lamps. (Plain "ICE" lettering only: the railway's red
   badge on the nose is a trade mark, so it isn't drawn.) ---------- */
const ICE={WH:0xb9bcbf,LO:0x9a9ea3,RD:0xd8322c,BK:0x101214,TOP:3.89,Wd:2.95,BOT:.98,BZ:8.6,W0:2.0,W1:2.9,SY:1.6,SH:.1,cabLen:25.8,midLen:24.8,NOSE:6.6,DR:8.0,
  /* the roof line; the cab (cabs.gd ICE_P) copies these points */
  P:[[0,1.2],[.05,1.42],[.18,1.62],[.45,1.83],[.85,2.01],[1.25,2.17],[1.6,2.37],[2.2,2.77],[3.0,3.22],[3.8,3.54],[4.8,3.78],[5.8,3.87],[6.6,3.89]],
  WP:[[0,.7],[.05,1.05],[.18,1.45],[.45,1.86],[.9,2.24],[1.6,2.58],[2.6,2.83],[3.8,2.93],[5,2.95]],
  bot:d=>d<2.5?.36+.28*Math.pow(1-Math.min(1,d/.55),2):d<3.05?.36+.31*(1-Math.cos(PI_*(d-2.5)/.55)):.98,   // the chin and skirt, rising ahead of the front bogie
  /* the windscreen's half width: an egg, widest a third of the way up */
  D0:1.15,D1:4.5,cw:d=>{const u=(d-1.15)/3.35;return u<=0||u>=1?0:1.27*Math.pow(1-Math.pow(Math.abs(2*Math.pow(u,.8)-1),2.35),.52)},
  /* the side window's front edge by height: a point low down, sweeping up and back */
  sail:y=>3.0+2.3*Math.pow(Math.max(0,(y-2.0)/.9),1.75)};
const PI_=Math.PI;ICE.top=pchip(ICE.P);ICE.w=pchip(ICE.WP);
const ICE_ATLAS=()=>{const wh='rgb('+lin(ICE.WH).map(v=>Math.round(Math.min(255,v*255*1.04))).join(',')+')',rd='rgb('+lin(ICE.RD).map(v=>Math.round(v*255*.92)).join(',')+')',bk='#0a0c0e';
  const pane=(x,a,b,w,h,r)=>{const g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,'#3c474f');g.addColorStop(.45,'#1c242a');g.addColorStop(1,'#10161a');x.fillStyle=g;rrect(x,a,b,w,h,r);x.fill();x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.moveTo(a+w*.22,b+3);x.lineTo(a+w*.42,b+3);x.lineTo(a+w*.24,b+h-3);x.lineTo(a+w*.05,b+h-3);x.fill()};
  return atlas({
  /* the window band: one black ribbon, the panes hardly showing in it, seats behind them */
  win:[1024,96,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);const n=9;for(let k=0;k<n;k++){const a=k*w/n+7,b=w/n-14;pane(x,a,12,b,h-24,9);x.fillStyle='rgba(60,78,112,.5)';for(const s of[.22,.68]){rrect(x,a+b*s,h*.56,b*.13,h*.3,4);x.fill()}}}],
  /* a plug door: white with the stripe across it, a slim round-ended window, the button and its yellow ring */
  door:[128,384,(x,w,h)=>{const m=v=>(3.12-v)/2.14*h;x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle=rd;x.fillRect(0,m(ICE.SY+ICE.SH),w,m(ICE.SY-ICE.SH)-m(ICE.SY+ICE.SH));x.strokeStyle='#3c4146';x.lineWidth=5;rrect(x,9,7,w-18,h-14,16);x.stroke();
    x.fillStyle=bk;rrect(x,36,m(2.88),w-72,m(1.92)-m(2.88),27);x.fill();pane(x,42,m(2.84),w-84,m(1.96)-m(2.84),21);x.fillStyle='#c8a83a';x.beginPath();x.arc(w-26,m(1.86),7,0,7);x.fill();x.fillStyle='#2a2e30';x.beginPath();x.arc(w-26,m(1.86),4,0,7);x.fill()}],
  /* "ICE" in grey, the stripe broken round it */
  ice:[256,128,(x,w,h)=>{x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle='#34383c';x.font='italic 700 116px "Liberation Sans Narrow", "DejaVu Sans Condensed", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('ICE',w/2,h/2+6)}],
  num:[256,48,(x,w,h)=>{x.fillStyle=wh;x.fillRect(0,0,w,h);x.fillStyle='#5a5f64';x.font='600 32px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('403 011-2',w/2,h/2+2)}],
  /* the class figure and the train's display by the doors, on black */
  cls:[128,96,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);x.fillStyle='#eceeee';x.font='700 64px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('2',w*.28,h/2+3);x.fillStyle='#ffa028';x.font='600 17px "DejaVu Sans", Arial, sans-serif';x.fillText('ICE 71',w*.72,h*.35);x.fillText('Frankfurt',w*.72,h*.65)}],
  lamp:[128,128,(x,w,h)=>{x.fillStyle='#24282b';x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#565d63');g.addColorStop(1,'#1c1f22');x.fillStyle=g;rrect(x,6,6,w-12,h-12,18);x.fill();x.strokeStyle='#23272a';x.lineWidth=2;for(let k=14;k<h;k+=9){x.beginPath();x.moveTo(8,k);x.lineTo(w-8,k);x.stroke()}}],
  vent:[256,128,(x,w,h)=>{x.fillStyle='#8d9296';x.fillRect(0,0,w,h);x.fillStyle='#3a3e42';for(let a=10;a<w-10;a+=14)x.fillRect(a,10,8,h-20)}],
  skirt:[512,64,(x,w,h)=>{x.fillStyle='rgb('+lin(ICE.LO).map(v=>Math.round(v*255*.86)).join(',')+')';x.fillRect(0,0,w,h);x.strokeStyle='#5d6266';x.lineWidth=2.5;for(let k=0;k<8;k++){x.strokeRect(k*64+2,3,60,h-6);if(k%3===1){x.fillStyle='#4a4f53';for(let q=0;q<7;q++)x.fillRect(k*64+10+q*7,14,4,h-28)}}}]})};
let ICE_A=null;   // one picture for every car (the exporter clears it)
function ice3Car(cab,panto=false){const len=cab?ICE.cabLen:ICE.midLen,h=len/2,{BOT,TOP,Wd,BZ,W0,W1,SY,SH}=ICE,v=newV(len,BZ),g=v.g,D=v.dc,F=v.fg;v.smooth=true;const A=ICE_A||(ICE_A=ICE_ATLAS());v.atlas=A.tex;
  const zt=h-.02,RG={w:Wd,bot:BOT,top:TOP,shape:'coach',round:.22};
  const ringAt=z=>{const d=cab?Math.max(0,zt-z):99;if(d>=ICE.NOSE)return{z,...RG,d};return{z,w:ICE.w(d),bot:ICE.bot(d),top:ICE.top(d),shape:'coach',round:.22+.5*Math.pow(1-d/ICE.NOSE,1.5),d}};
  const zs=[-h+.02,-h+.06],zb=cab?zt-ICE.NOSE:h-.06,nb=14;for(let k=0;k<=nb;k++)zs.push(-h+.5+(zb-(-h+.5))*k/nb);
  if(cab){for(let d=ICE.NOSE-.15;d>1.2;d-=.12)zs.push(zt-d);for(let d=1.2;d>.2;d-=.06)zs.push(zt-d);for(const d of[.2,.16,.12,.09,.06,.04,.02,.008,0])zs.push(zt-d)}else zs.push(h-.02);
  const rings=zs.map(ringAt),WH=lin(ICE.WH),DK=lin(0x2a2d30);
  g.add(profLoftP(rings,cab?112:64,(q,rg)=>q[1]<rg.bot+.03?[DK,.7,.2,0]:[WH,.24,.12,0],true,true));
  const patch=(gb,sx,y0,y1,za,zb_,col,lift,o={},NU=14,NV=12)=>{const p=[],i=[];for(let a=0;a<=NV;a++){const y=y0+(y1-y0)*a/NV,A0=za(y),B0=zb_(y);for(let b=0;b<=NU;b++){const z=A0+(B0-A0)*b/NU,rg=ringAt(z);p.push(sx*(ringSideX(rg,Math.min(y,rg.top-.02))+lift),y,z)}}
    for(let a=0;a<NV;a++)for(let b=0;b<NU;b++){const k=a*(NU+1)+b;if(sx>0)i.push(k,k+NU+2,k+1,k,k+NU+1,k+NU+2);else i.push(k,k+1,k+NU+2,k,k+NU+2,k+NU+1)}gb.add({p,n:computeNormals(p,i),i},{c:col,r:.1,m:.2,...o})};
  /* a stripe along the side whose middle and half height change with d */
  const stripe=(sx,za,zb_,yc,hh,col,NU)=>{const p=[],i=[];for(let b=0;b<=NU;b++){const z=za+(zb_-za)*b/NU,rg=ringAt(z),d=rg.d;for(let a=0;a<=2;a++){const y=yc(d)+hh(d)*(a-1);p.push(sx*(ringSideX(rg,y)+.008),y,z)}}
    for(let b=0;b<NU;b++)for(let a=0;a<2;a++){const k=b*3+a;if(sx>0)i.push(k,k+1,k+4,k,k+4,k+3);else i.push(k,k+4,k+1,k,k+3,k+4)}g.add({p,n:computeNormals(p,i),i},{c:col,r:.28,m:.08})};
  const doors=cab?[-h+1.5,zt-ICE.DR]:[-h+1.5,h-1.5],dw=1.06;
  for(const sx of[1,-1]){
    const z0=doors[0]+dw/2+.12,z1=doors[1]-dw/2-.12;
    curvedDecal(D,RG,sx,W0,W1,(z0+z1)/2,z1-z0,A.R.win,6,{r:.1,m:.2},.01);
    for(const z of doors)curvedDecal(D,RG,sx,.98,3.12,z,dw,A.R.door,9,{r:.24,m:.1},.02);
    const ls=cab?z1-1.6:99;   // the stripe, broken for the lettering on the driving cars
    if(cab){stripe(sx,-h+.03,ls-.72,()=>SY,()=>SH,ICE.RD,8);stripe(sx,ls+.72,zt-ICE.NOSE,()=>SY,()=>SH,ICE.RD,6);
      stripe(sx,zt-ICE.NOSE,zt-1.15,d=>SY-.1*Math.pow(1-d/ICE.NOSE,2),d=>SH*Math.min(1,.12+(d-1.15)/2.6),ICE.RD,44);
      curvedDecal(D,RG,sx,1.3,1.9,ls,1.3,A.R.ice,3,{r:.24,m:.1},.012);sidePatch(D,ringAt,sx,[[zt-6.6,1.18],[zt-5.75,1.18],[zt-5.75,1.33],[zt-6.6,1.33]],{r:.24,m:.1},A.R.num,.012,4,2)}
    else stripe(sx,-h+.03,h-.03,()=>SY,()=>SH,ICE.RD,10);
    for(const z of cab?[doors[0]]:doors){const s=Math.sign(z);curvedDecal(D,RG,sx,2.32,2.78,z-s*(dw/2+.55),.62,A.R.cls,3,{r:.1,m:.2},.014)}
    for(const z of doors){F.box(.03,.05,dw-.1,{c:0x8e9397,r:.4,m:.4,at:[sx*(Wd/2-.01),.97,z]});F.box(.02,.05,.08,{c:0xff8a20,e:.25,r:.3,at:[sx*(ringSideX(RG,3.2)+.015),3.2,z]})}
    if(cab){   /* the side window: a black sail, three panes in it */
      const zr=()=>zt-ICE.DR+dw/2+.2;patch(g,sx,W0-.03,W1+.02,zr,y=>zt-ICE.sail(Math.max(W0,y)),ICE.BK,.01,{},30,16);
      const pn=(a,b)=>patch(g,sx,W0+.06,W1-.07,()=>zt-a,y=>zt-Math.min(a-.02,Math.max(b,ICE.sail(y)+.22)),0x38454e,.015,{r:.05,m:.3},16,12);pn(7.2,6.15);pn(6.05,4.95);pn(4.85,3.2)}
    /* the skirts between the bogies, panelled, and at the ends; dark behind the wheels */
    const sb=(a,b)=>{g.box(.05,.56,b-a,{c:ICE.LO,r:.4,m:.15,at:[sx*(Wd/2-.1),.74,(a+b)/2]});decal(D,[sx*(Wd/2-.072),.72,(a+b)/2],[0,0,-sx],[0,1,0],b-a-.04,.5,A.R.skirt,{r:.4,m:.15});F.box(.02,.03,b-a,{c:0x4e5357,r:.5,at:[sx*(Wd/2-.08),.985,(a+b)/2]})};
    sb(-BZ+1.95,BZ-1.95);sb(-h+.1,-BZ-1.95);if(!cab)sb(BZ+1.95,h-.1)}
  /* the roof: flush covers, the air conditioning's grilles, seams; the pantograph in its well between low fairings */
  const pod=(z0,z1)=>{g.add(loftP([{z:z0,w:1.2,h:.06,yc:TOP-.03,e:4},{z:z0+.6,w:1.7,h:.2,yc:TOP-.03,e:5},{z:z1-.6,w:1.7,h:.2,yc:TOP-.03,e:5},{z:z1,w:1.2,h:.06,yc:TOP-.03,e:4}],32,()=>[lin(0xaeb2b6),.4,.2,0],true,true));decal(D,[0,TOP+.075,(z0+z1)/2],[1,0,0],[0,0,-1],1.0,Math.min(2.2,z1-z0-1.4),A.R.vent,{r:.5,m:.3})};
  if(panto){const pz=-h+4.4;g.box(1.9,.05,3.6,{c:0x6c7175,r:.6,m:.3,at:[0,TOP-.01,pz]});armPanto(g,pz,TOP,1);
    for(const sx of[-1,1])g.add(loftP([{z:pz-2.5,w:.1,h:.04,yc:TOP-.08,e:4},{z:pz-1.6,w:.1,h:.5,yc:TOP+.02,e:4},{z:pz+1.6,w:.1,h:.5,yc:TOP+.02,e:4},{z:pz+2.5,w:.1,h:.04,yc:TOP-.08,e:4}].map(r=>({...r,x:sx*1.02})),14,()=>[WH,.3,.12,0],true,true));
    for(const z of[pz+2.9,pz+3.5])g.lathe([[.06,0],[.09,.05],[.05,.08],[.09,.13],[.05,.16],[.08,.21],[0,.24]],{c:0x9a5a3a,r:.4,at:[.4,TOP-.02,z]},10);g.tube([.4,TOP+.2,pz+.4],[.4,TOP+.2,pz+3.5],.02,.02,{c:0x8d9296,r:.4,m:.7},6);pod(-1,3.4);pod(5,9.4)}
  else if(cab){pod(-9.8,-5.4);pod(-3.2,1.2)}else{pod(-9.6,-5.2);pod(-2.2,2.2);pod(5.2,9.6)}
  for(let z=-h+1.2;z<(cab?zt-7.4:h-.8);z+=3.1)F.box(2.0,.01,.025,{c:0x8d9296,r:.5,at:[0,TOP-.07,z]});if(cab){F.box(.14,.09,.34,{c:0xc8cacc,r:.4,at:[0,TOP+.03,zt-7.1]});F.cyl(.1,.07,.05,14,{c:0xe4e6e6,r:.4,at:[0,TOP+.01,zt-7.9]})}
  /* between the cars: the bellows and the close coupler */
  for(const s of cab?[-1]:[-1,1]){g.box(2.2,2.6,.26,{c:0x23262a,r:.9,at:[0,2.25,s*(h+.05)]});for(let k=0;k<4;k++)F.box(2.26,2.66,.02,{c:0x383c40,r:.9,at:[0,2.25,s*(h-.02+k*.06)]});g.box(.3,.22,.4,{c:0x2b2c2e,m:.4,r:.5,at:[0,.8,s*(h-.02)]})}
  c43Bogie(v,-BZ);c43Bogie(v,BZ);g.box(2.3,.24,len-(cab?7:1.4),{c:0x25282b,r:.8,at:[0,.93,cab?-2.7:0]});g.box(2.5,.44,2*BZ-4.1,{c:0x3a3e42,r:.7,m:.2,at:[0,.62,0]});
  if(cab){
    const topAt=(x,d)=>{const rg=ringAt(zt-d),y=ringTopY(rg,Math.abs(x));return y===null?rg.top-.3:y};
    /* the windscreen: the black surround, the glass inside it, the roof glass behind the arch, a paler sky in it */
    const scr=(k,a,b,col,lift,o={})=>{const rs=[],n=52;for(let q=0;q<=n;q++){const e=(1-Math.cos(q/n*PI))/2;rs.push(ringAt(zt-(a+(b-a)*e)))}rs.sort((p,q)=>p.z-q.z);g.add(topSkin(rs,(rg,atY,atX)=>atX(rg,Math.max(.004,Math.min(rg.w/2-.03,ICE.cw(rg.d)-k))),col,{M:30,r:.05,m:.3,off:lift,...o}))};
    scr(0,ICE.D0,ICE.D1,ICE.BK,.014,{r:.14,m:.2});scr(.075,ICE.D0+.04,2.98,0x3a4a54,.02);scr(.085,3.16,ICE.D1-.07,0x587c86,.02);
    /* the lamps: a grey cluster on each cheek under the corner of the glass */
    for(const sx of[-1,1]){const a=.42,b=.94,q=(x,d,l)=>[sx*x,topAt(x,d)+l,zt-d];surfDecal(D,ringAt,zt-b,zt-a,sx>0?.5:-.86,sx>0?.86:-.5,A.R.lamp,.012,6,8,{r:.2,m:.4});
      for(const[x,d,r,e]of[[.6,.55,.075,.55],[.7,.72,.085,.55],[.76,.88,.05,.2]]){const n=nrm3([sx*.28,1,.55]);g.add(sphP(r,16,10),{c:0xfffbe8,e,r:.08,s:[1,.38,1],R:basis(nrm3(cross3(n,[0,0,1])),n,nrm3(cross3(nrm3(cross3(n,[0,0,1])),n))),at:q(x,d,.012)})}
      v.lamps.push([...q(.7,.66,.05),.12]);const t=q(.82,.5,.01);g.add(sphP(.035,10,6),{c:0xff2a1a,e:.15,r:.1,at:t})}
    g.add(sphP(.07,14,8),{c:0xfff6dc,e:.4,r:.1,s:[1,.4,1],at:[0,topAt(0,3.04)+.03,zt-3.04]});   // the third lamp, in the arch
    /* two wipers, parked upright from the foot of the glass */
    for(const sx of[-1,1]){const K={c:0x3a3f43,r:.4,m:.5},p=(x,d,l)=>[x,topAt(x,d)+l,zt-d+l*.5];g.tube(p(sx*.42,1.3,.05),p(sx*.62,1.92,.07),.02,.014,K,6);g.tube(p(sx*.5,1.62,.04),p(sx*.76,2.36,.04),.012,.012,K,6);g.tube(p(sx*.5,1.32,.05),p(sx*.62,1.92,.08),.01,.01,K,6);g.add(sphP(.045,10,6),{...K,at:p(sx*.42,1.28,.03)})}
    /* seams: the coupler's hatch, the joint over the chin, the service flap */
    const SE={c:0x7d8286,r:.5},seam=(P,r=.006)=>{for(let k=0;k<P.length-1;k++)F.tube(P[k],P[k+1],r,r,SE,5)};
    const lipD=(x)=>{let a=0,b=2.4;for(let k=0;k<22;k++){const m=(a+b)/2,rg=ringAt(zt-m);if(ringSideX(rg,.98)<Math.abs(x))a=m;else b=m}return b};{const P=[];for(let k=-14;k<=14;k++){const x=1.25*Math.sin(k/14*PI/2);P.push([x,.98,zt-lipD(x)+.006])}seam(P,.009)}
    {const P=[];for(let k=0;k<=10;k++){const d=.02+k/10*1.1;P.push([0,topAt(0,d)+.004,zt-d])}seam(P);seam([[0,.7,zt+.004],[0,1.2,zt+.004]])}
    g.box(1.9,.3,1.6,{c:0x232527,r:.8,at:[0,.62,zt-2.0]});v.cab=[0,2.62,zt-3.75]}
  v.kind=cab?'ice3':'coach';return v}
