'use strict';
/* ---------- JR East E5 series "Hayabusa" and E6 series "Komachi", from the user's photos of sets U2, U28 and a coupled pair ----------
   One builder for both (e5Car(S, cab, panto)), S = E5S or E6S: the numbers of each. A car's side is a plain loft in the lower
   colour with clean-edged skins laid on it: the upper colour above `split(d)`, the magenta (E5) or silver (E6) line along the edge.
   The long nose is worked out by distance d back from its tip: P the roof line, W the plan, `q` how much of the "arrow line"
   section it has: the body's sides carried forward low down as broad fenders with a narrower hood standing up between them
   (SHAPES e5_0..e5_48, from the plain coach to that). The canopy is black glass from its rounded front corners (d C0) to an arch
   over the top (C1) with the lamps behind it, and runs back down each side to a point (C2). The great hatch over the coupler is
   drawn as its seam. Plain lettering only: the trains' bird and "Komachi" badges are trade marks, so they aren't drawn. ---------- */
const E5S={id:'e5',UP:0x239e8a,LO:0xb9bec2,SK:0x9ba1a6,LN:0xe0478f,GL:0x0c1013,TOP:3.65,Wd:3.35,BOT:.42,BZ:8.75,cabLen:26.5,midLen:25,NOSE:15,DR:16.1,W0:1.98,W1:2.52,win:19,name:'E5',
  /* the cab (cabs.gd E5_P, E5_WP, E5_Q) copies these points */
  P:[[0,1.15],[.04,1.42],[.15,1.66],[.4,1.88],[.9,2.06],[1.8,2.22],[3,2.36],[4.5,2.5],[5.8,2.63],[6.5,2.74],[7.4,3.02],[8.4,3.32],[9.4,3.5],[11,3.6],[13,3.65],[15,3.65]],
  WP:[[0,.9],[.04,1.45],[.15,2],[.4,2.48],[.9,2.84],[1.8,3.1],[3.2,3.27],[5,3.34],[7,3.35],[15,3.35]],
  Q:[[0,.15],[.5,.5],[1.5,.95],[2.6,1],[5.4,1],[8.6,.62],[13,0],[15,0]],
  C0:6.45,C1:8.75,C2:10.5,
  split:d=>E5S.sp(d),SP:[[0,1.27],[.6,1.27],[1.6,1.24],[3,1.27],[5,1.42],[7.5,1.6],[10,1.7],[12,1.72],[15,1.72]]};
const E6S={id:'e6',UP:0xb0243a,LO:0xc3c6c8,SK:0x9ba1a6,LN:0x8d959c,GL:0x0c1013,TOP:3.65,Wd:2.945,BOT:.42,BZ:7.1,cabLen:23.075,midLen:20.5,NOSE:13,DR:14.1,W0:1.98,W1:2.5,win:15,name:'E6',
  P:[[0,1.12],[.04,1.38],[.15,1.6],[.4,1.8],[.9,1.98],[1.8,2.15],[3,2.32],[4.2,2.5],[5.1,2.65],[5.7,2.78],[6.6,3.08],[7.5,3.36],[8.5,3.53],[10,3.62],[11.5,3.65],[13,3.65]],
  WP:[[0,.85],[.04,1.35],[.15,1.8],[.4,2.2],[.9,2.5],[1.8,2.73],[3.2,2.87],[5,2.94],[7,2.945],[13,2.945]],
  Q:[[0,.15],[.5,.45],[1.5,.85],[2.6,.95],[5,.9],[7.6,.45],[11,0],[13,0]],
  C0:5.65,C1:7.85,C2:9.3,
  split:d=>E6S.sp(d),SP:[[0,1.24],[.6,1.25],[1.6,1.34],[3,1.66],[4.4,2.12],[5.8,2.56],[7.4,2.92],[9,3.08],[11,3.1],[13,3.1]]};
for(const S of[E5S,E6S]){S.top=pchip(S.P);S.w=pchip(S.WP);S.q=pchip(S.Q);S.sp=pchip(S.SP);
  S.bot=d=>d<.6?.42+.36*Math.pow(1-d/.6,2):.42;
  /* the canopy's lower edge along the side, and the upper edge of the side windows behind the arch */
  S.ce=d=>{const t=clamp((d-S.C0)/(S.C2-S.C0),0,1);return lerp(S.top(S.C0)-.14,S.top(S.C2)-.62,Math.pow(t,.8))};
  S.cw=d=>{const t=clamp((d-S.C0)/.75,0,1);return S.Wd*.34*Math.pow(1-(1-t)*(1-t),.5)}}
{const cw=y=>y<.8?1-.04*Math.max(0,y-.45):.986*Math.sqrt(Math.max(0,1-((y-.8)/.2)**2)),nw=y=>{const s=sstep(.36,.66,y);return y<=0||y>=1?0:lerp(1,.72,s)*(y>.6?Math.pow(Math.max(0,1-((y-.6)/.4)**2.5),1/2.2):1)*(y<.12?Math.sqrt(1-((.12-y)/.12)**2*.5):1)};
  for(let k=0;k<=48;k++)SHAPES['e5_'+k]=(x,y)=>y>=0&&y<=1&&Math.abs(x)<=lerp(cw(y),nw(y),k/48)}
const E5_ATLAS=S=>{const css=(c,k=1)=>'rgb('+lin(c).map(v=>Math.round(Math.min(255,v*255*k))).join(',')+')',up=css(S.UP),lo=css(S.LO),bk='#0c1013',e6=S.id==='e6',BG=e6?lo:up;
  const pane=(x,a,b,w,h,r)=>{x.fillStyle=e6?'#6d757b':'#1c6a5a';rrect(x,a-3,b-3,w+6,h+6,r+3);x.fill();const g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,'#46525a');g.addColorStop(.5,'#1b2329');g.addColorStop(1,'#11171b');x.fillStyle=g;rrect(x,a,b,w,h,r);x.fill();x.fillStyle='rgba(255,255,255,.12)';x.fillRect(a+w*.18,b+3,w*.16,h-6)};
  return atlas({
  win:[1024,64,(x,w,h)=>{x.fillStyle=BG;x.fillRect(0,0,w,h);for(let k=0;k<S.win;k++){const p=w/S.win;pane(x,k*p+p*.2,9,p*.6,h-18,8)}}],
  door:[96,384,(x,w,h)=>{const m=v=>(3.0-v)/2.35*h,s=S.sp(15);x.fillStyle=lo;x.fillRect(0,0,w,h);x.fillStyle=up;if(!e6)x.fillRect(0,0,w,m(s));x.fillStyle=css(S.LN);if(!e6)x.fillRect(0,m(s+.06),w,m(s-.08)-m(s+.06));
    x.strokeStyle=e6?'#5d656b':'#15584b';x.lineWidth=5;rrect(x,8,6,w-16,h-12,14);x.stroke();pane(x,w/2-15,m(2.66),30,m(1.98)-m(2.66),9);x.fillStyle='#d8dcde';x.fillRect(w-22,m(1.95),6,34)}],
  num:[256,48,(x,w,h)=>{x.fillStyle=lo;x.fillRect(0,0,w,h);x.fillStyle='#4c5358';x.font='600 34px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e6?'E611-28':'E523-28',w/2,h/2+2)}],
  /* the display beside the door: where the train is going, in orange */
  led:[256,72,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);x.fillStyle='#ffa030';x.font='600 26px "WenQuanYi Zen Hei", "DejaVu Sans", sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e6?'\u3053\u307e\u3061 5':'\u306f\u3084\u3076\u3055 5',w/2,20);x.fillText(e6?'\u79cb\u7530':'\u65b0\u51fd\u9928\u5317\u6597',w/2,52)}],
  set:[96,40,(x,w,h)=>{x.fillStyle=bk;x.fillRect(0,0,w,h);x.fillStyle='#a8d8c8';x.font='700 30px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e6?'Z 28':'U 28',w/2,h/2+2)}],
  skirt:[512,48,(x,w,h)=>{x.fillStyle=css(S.SK,.9);x.fillRect(0,0,w,h);x.strokeStyle='#6a7176';x.lineWidth=2.5;for(let k=0;k<6;k++){x.strokeRect(k*85+2,3,81,h-6);if(k%2)for(let q=0;q<8;q++){x.fillStyle='#596065';x.fillRect(k*85+12+q*8,12,4,h-24)}}}],
  vent:[256,128,(x,w,h)=>{x.fillStyle='#8d9498';x.fillRect(0,0,w,h);x.fillStyle='#3a4044';for(let a=10;a<w-10;a+=14)x.fillRect(a,10,8,h-20)}]})};
const E5_A={};   // one picture for every car of a set (the exporter clears it)
function e5Car(S,cab,panto=false){const len=cab?S.cabLen:S.midLen,h=len/2,{TOP,Wd,BOT,W0,W1}=S,BZ=cab?S.BZ:S.BZ,v=newV(len,BZ),g=v.g,D=v.dc,F=v.fg;v.smooth=true;const A=E5_A[S.id]||(E5_A[S.id]=E5_ATLAS(S));v.atlas=A.tex;
  const zt=h-.02,e6=S.id==='e6',RG={w:Wd,bot:BOT,top:TOP,shape:'e5_0',round:.12,d:99};
  const ringAt=z=>{const d=cab?Math.max(0,zt-z):99;if(d>=S.NOSE)return{z,...RG,d};return{z,w:S.w(d),bot:S.bot(d),top:S.top(d),shape:'e5_'+Math.round(48*S.q(d)),round:.12+.5*Math.pow(Math.max(0,1-d/1.6),1.5),d}};
  const zs=[-h+.02,-h+.06],zb=cab?zt-S.NOSE:h-.06,nb=cab?7:10;for(let k=0;k<=nb;k++)zs.push(-h+.5+(zb-(-h+.5))*k/nb);
  if(cab){for(let d=S.NOSE-.3;d>10.8;d-=.4)zs.push(zt-d);for(let d=10.8;d>1.2;d-=.16)zs.push(zt-d);for(let d=1.2;d>.2;d-=.08)zs.push(zt-d);for(const d of[.2,.15,.11,.08,.055,.035,.018,.007,0])zs.push(zt-d)}else zs.push(h-.02);
  const rings=zs.map(ringAt),LO=lin(S.LO),SK=lin(S.SK),UN=lin(0x3a3f43);
  g.add(profLoftP(rings,cab?104:64,(q,rg)=>q[1]<rg.bot+.02?[UN,.8,.1,0]:[LO,.22,.18,0],true,true));
  /* the upper colour over the top, the grey sill along the bottom */
  const sp=rg=>Math.min(S.split(rg.d),rg.top-.02);g.add(topSkin(rings.filter(r=>r.top>S.split(r.d)+.03),(rg,atY)=>atY(rg,sp(rg)),S.UP,{M:cab?40:28,r:.16,m:.22,off:.009}));
  g.add(lowerSkin(rings.filter(r=>r.d>.25),rg=>.84,S.SK,S.SK,0,{r:.34,m:.2,M:8,off:.006}));
  /* a strip along the side between two heights given by z's distance d */
  const band=(gb,sx,za,zb_,yl,yh,col,lift,o={},NU=30,NV=2)=>{const p=[],i=[];for(let b=0;b<=NU;b++){const z=za+(zb_-za)*b/NU,rg=ringAt(z),a=yl(rg.d),c=yh(rg.d);for(let q=0;q<=NV;q++){const y=Math.min(lerp(a,c,q/NV),rg.top-.015);p.push(sx*(ringSideX(rg,y)+lift),y,z)}}
    for(let b=0;b<NU;b++)for(let a=0;a<NV;a++){const k=b*(NV+1)+a,m=k+NV+1;if(sx>0)i.push(k,k+1,m+1,k,m+1,m);else i.push(k,m+1,k+1,k,m,m+1)}gb.add({p,n:computeNormals(p,i),i},{c:col,r:.18,m:.2,...o})};
  const doors=cab?[-h+1.45,zt-S.DR]:[-h+1.45,h-1.45],dw=1.0,z0=doors[0]+dw/2+.35,z1=doors[1]-dw/2-.35;
  for(const sx of[1,-1]){
    const e=d=>S.split(d);
    if(cab){band(g,sx,-h+.03,zt-S.NOSE,d=>e(15)-.08,d=>e(15)+.06,S.LN,.013,{},4);
      if(e6)band(g,sx,zt-S.NOSE,zt-.9,d=>e(d)-.08*Math.min(1,.25+d/6),d=>e(d)+.06*Math.min(1,.2+d/6),S.LN,.013,{},70);
      else band(g,sx,zt-S.NOSE,zt-4.6,d=>e(d)-.08*sstep(4.4,11,d),d=>e(d)+.06*sstep(4.4,11,d),S.LN,.013,{},50)}
    else band(g,sx,-h+.03,h-.03,d=>e(15)-.08,d=>e(15)+.06,S.LN,.013,{},6);
    curvedDecal(D,RG,sx,W0,W1,(z0+z1)/2,z1-z0,A.R.win,4,{r:.14,m:.2},.014);
    for(const z of doors){curvedDecal(D,RG,sx,.65,3.0,z,dw,A.R.door,9,{r:.2,m:.18},.017);const s=cab?1:-Math.sign(z);if(z===doors[0]||!cab)curvedDecal(D,RG,sx,2.6,2.82,z+s*1.25,.95,A.R.led,2,{r:.1,m:.2,e:.12},.018);F.box(.03,.04,dw-.1,{c:0x787f84,r:.4,m:.4,at:[sx*(Wd/2+.0),.63,z]})}
    curvedDecal(D,RG,sx,1.2,1.34,-h+3.2,.75,A.R.num,2,{r:.2,m:.18},.014);
    /* the covers over the bogies and between them: panels along the sill */
    for(const[a,b]of cab?[[-h+.2,-BZ+1.9],[-BZ+2,BZ-3.6]]:[[-h+.2,-BZ+1.9],[-BZ+2,BZ-2],[BZ-1.9,h-.2]]){decal(D,[sx*(ringSideX(RG,.66)+.012),.66,(a+b)/2],[0,0,-sx],[0,1,0],b-a,.34,A.R.skirt,{r:.34,m:.2})}}
  /* the roof: flush air-conditioning covers, seams; the pantograph low between its sound screens */
  const pod=(za,zc)=>{g.add(loftP([{z:za,w:1.3,h:.04,yc:TOP-.02,e:4},{z:za+.7,w:1.9,h:.15,yc:TOP-.02,e:5},{z:zc-.7,w:1.9,h:.15,yc:TOP-.02,e:5},{z:zc,w:1.3,h:.04,yc:TOP-.02,e:4}],28,()=>[lin(e6?0xc4c8ca:0x9aa3a6),.4,.2,0],true,true));decal(D,[0,TOP+.06,(za+zc)/2],[1,0,0],[0,0,-1],1.0,Math.min(2,zc-za-1.5),A.R.vent,{r:.5,m:.3})};
  if(panto){const pz=-h+5;g.box(2.1,.04,3.6,{c:0x6c7175,r:.6,m:.3,at:[0,TOP+.0,pz]});armPanto(g,pz,TOP,1);
    for(const sx of[-1,1])g.add(loftP([{z:pz-3.4,w:.08,h:.04,yc:TOP-.1,e:4},{z:pz-1.9,w:.1,h:.74,yc:TOP+.12,e:4},{z:pz+1.9,w:.1,h:.74,yc:TOP+.12,e:4},{z:pz+3.4,w:.08,h:.04,yc:TOP-.1,e:4}].map(r=>({...r,x:sx*(Wd/2-.42)})),14,()=>[lin(S.UP),.25,.2,0],true,true));
    for(const z of[pz+2.6,pz+3.2])g.lathe([[.06,0],[.09,.05],[.05,.08],[.09,.13],[.05,.16],[.08,.21],[0,.24]],{c:0xb8b4aa,r:.4,at:[.45,TOP,z]},10);pod(0,4.6);pod(5.6,h-1.4)}
  else if(cab){pod(-h+1.6,-h+5.4);if(!e6)pod(-h+6.2,-h+9.6)}else{pod(-h+1.4,-h+5.6);pod(-2.1,2.1);pod(h-5.6,h-1.4)}
  for(let z=-h+1.1;z<(cab?zt-S.NOSE:h-.8);z+=2.8)F.box(1.9,.008,.02,{c:0x7d868a,r:.5,at:[0,TOP-.045,z]});
  /* between the cars: smooth covers, dark bellows */
  for(const s of cab?[-1]:[-1,1]){g.box(Wd-.5,2.65,.24,{c:0x23262a,r:.9,at:[0,2.1,s*(h+.06)]});g.box(Wd-.3,2.2,.1,{c:S.SK,r:.5,m:.1,at:[0,1.85,s*(h+.02)]});g.box(.3,.22,.4,{c:0x2b2c2e,m:.4,r:.5,at:[0,.8,s*(h-.02)]})}
  bogie(v,-BZ,2.5,.43);bogie(v,cab?BZ-1.35:BZ,2.5,.43);v.bh=BZ;
  if(cab){
    const topAt=(x,d)=>{const rg=ringAt(zt-d),y=ringTopY(rg,Math.abs(x));return y===null?rg.top-.3:y},{C0,C1,C2}=S;
    /* the canopy: a black surround, the glass in it, the arch over the top with the lamps in its corners, the side windows */
    const scr=(k,a,b,col,lift,o={})=>{const rs=[],n=40;for(let q=0;q<=n;q++){const e=(1-Math.cos(q/n*PI))/2;rs.push(ringAt(zt-(a+(b-a)*e)))}rs.sort((p,q)=>p.z-q.z);
      g.add(topSkin(rs,(rg,atY,atX)=>{const yk=Math.min(S.ce(rg.d)+k,rg.top-.012),w=Math.max(.01,S.cw(rg.d-k)-k*.6);return Math.max(atY(rg,yk),atX(rg,rg.d<C0+.8?w:9))},col,{M:28,r:.05,m:.3,off:lift,...o}))};
    scr(0,C0,C1+.32,S.GL,.02,{r:.14,m:.2});scr(.07,C0+.07,C1-.24,0x36464e,.027);
    for(const sx of[-1,1]){const yu=d=>lerp(S.top(C1)-.1,S.ce(C2)+.01,Math.pow(clamp((d-C1)/(C2-C1),0,1),1.5));
      band(g,sx,zt-C2,zt-C1-.1,d=>S.ce(d)-.0,d=>Math.max(S.ce(d)+.01,yu(d)),S.GL,.022,{r:.14,m:.2},26,8);
      band(g,sx,zt-C2+.3,zt-C1-.42,d=>S.ce(d)+.06,d=>Math.max(S.ce(d)+.07,yu(d)-.07),0x36464e,.029,{r:.05,m:.3},20,6)}
    /* the glass's bars: one down the middle of the windscreen's top edge, the two pillars */
    const onTop=(x,d,l)=>[x,topAt(x,d)+l,zt-d];
    for(const sx of[-1,1]){const P=[];for(let k=0;k<=8;k++){const d=C0+1.1+(C1-C0-1.3)*k/8,x=lerp(.62,.86,k/8)*Wd/3.35;P.push(onTop(sx*x,d,.03))}for(let k=0;k<8;k++)g.tube(P[k],P[k+1],.022,.022,{c:0x0c0e10,r:.4},5)}
    decal(D,onTop(0,C1-.42,.036),[1,0,0],nrm3(sub3(onTop(0,C1-.2,0),onTop(0,C1-.6,0))),.34,.14,A.R.set,{r:.2,m:.2,e:.1});
    /* E5: the lamps shine out through the top corners of the canopy; E6: slim upright lamps beside it, in the white */
    for(const sx of[-1,1]){
      if(!e6){const x=.52,d=C1+.06,p=onTop(sx*x,d,.02),q=onTop(sx*(x+.2),d,.02),n=nrm3([sx*.12,.55,.85]);
        for(const[c,e,rr,o]of[[p,.6,.1,0xfffbe8],[q,.18,.075,0xff3020]])g.add(sphP(rr,16,10),{c:o,e,r:.08,s:[1.15,.7,.4],R:basis([1,0,0],nrm3(cross3([0,.3,1],[1,0,0])),[0,.3,1]),at:[c[0],c[1]-.02,c[2]+.02]});v.lamps.push([p[0],p[1]+.02,p[2]+.1,.13])}
      else{const P=[];for(let k=0;k<=8;k++){const d=5.0+k*.16,y=S.split(d)-.18-.012*k,rg=ringAt(zt-d);P.push([sx*(ringSideX(rg,y)+.012),y,zt-d])}band(g,sx,zt-6.4,zt-4.9,d=>S.split(d)-.34-.05*(d-4.9),d=>S.split(d)-.08,0x1a1e21,.012,{r:.14,m:.3},12,3);
        for(const k of[1,3,5])g.add(sphP(.068,12,8),{c:k===5?0xff3020:0xfffbe8,e:k===5?.18:.6,r:.08,s:[.5,1,1.1],at:P[k]});v.lamps.push([P[2][0]*1.02,P[2][1],P[2][2]+.1,.12])}}
    /* two wipers standing up the glass from its foot */
    for(const sx of[-1,1]){const K={c:0x15181a,r:.4,m:.5},f=onTop(sx*.62*Wd/3.35,C0+.12,.06),t=onTop(sx*.7*Wd/3.35,C0+1.05,.07);g.tube(f,t,.022,.012,K,6);const a=onTop(sx*.6*Wd/3.35,C0+.42,.045),b=onTop(sx*.76*Wd/3.35,C0+1.42,.045);g.tube(a,b,.014,.012,K,6);g.add(sphP(.05,10,6),{...K,at:onTop(sx*.62*Wd/3.35,C0+.1,.03)})}
    /* the seam of the great hatch over the coupler, a smaller one behind it; the panel lines along the nose */
    const SE={c:e6?0x5a2a30:0x24584c,r:.6},seam=(P,r=.008,G=g,o=SE)=>{for(let k=0;k<P.length-1;k++)G.tube(P[k],P[k+1],r,r,o,5)};
    const lip=(x,y)=>{let a=0,b=4;for(let k=0;k<24;k++){const m=(a+b)/2;if(ringSideX(ringAt(zt-m),y)<Math.abs(x)||ringAt(zt-m).bot>y)a=m;else b=m}return b};
    const hx=1.13*Wd/3.35,hy=1.4,hd=e6?1.5:1.75;for(const sx of[-1,1]){const P=[];for(let k=0;k<=8;k++){const x=hx*Math.sin(k/8*PI/2)*.9,y=.66+.1*(k/8)**2;P.push([sx*x,y,zt-lip(x,y)+.004])}for(let k=1;k<=8;k++){const x=hx*(.9+.1*Math.sin(k/8*PI/2)),y=lerp(.76,hy,k/8);P.push([sx*x,y,zt-lip(x,y)+.004])}
      const dl=lip(hx,hy);for(let k=1;k<=14;k++){const a=k/14*PI/2,x=hx*Math.cos(a),d=dl+(hd-dl)*Math.sin(a);P.push([sx*x,Math.max(hy,topAt(x,d))+.004,zt-d])}seam(P,.0095)}
    {const P=[];for(let k=0;k<=20;k++){const y=.64+(k<12?k/12*.9:.9),d=k<12?lip(0.001,y):.03+(k-12)/8*(hd-.03);P.push(k<12?[0,y,zt-lip(.001,y)+.003]:[0,topAt(0,d)+.003,zt-d])}seam(P,.005,F)}
    for(const d of e6?[3.4,11]:[3.9,12.6]){const rg=ringAt(zt-d),P=[];for(let k=0;k<=20;k++){const x=(k/20-.5)*2*rg.w/2*.72;P.push([x,topAt(x,d)+.012,zt-d])}seam(P,.005,F)}
    /* the snow plough and the skirt under the chin */
    g.box(Wd-.9,.3,3.4,{c:0x2a2d30,r:.8,at:[0,.42,zt-2.5]});for(const sx of[-1,1])g.box(.12,.34,1.5,{c:0x3a3f43,r:.7,rot:[0,-sx*.62,0],at:[sx*.55,.34,zt-.95]});
    v.cab=[.26,3.0,zt-(e6?8.4:9.35)]}
  g.box(Wd-.7,.16,len-(cab?8:1.2),{c:0x25282b,r:.8,at:[0,.42,cab?-3.2:0]});
  v.kind=cab?S.id:'coach';return v}
