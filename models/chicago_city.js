'use strict';
/* ---------- Chicago's city: stations, neighbourhoods, the river and the Loop's towers (the line is chicago.js) ---------- */
const CHS={CREAM:0xc4b98f,ROOF:0x9aa19c,DECK:0x8c7253,EDGE:0x2f78c0,GREY:0x3c4146};
/* a name board as Chicago's are: dark grey, white letters, a bar in the line's brown */
function chSignTex(name,bar='#62361b'){return textTex(512,128,(x,w,h)=>{x.fillStyle='#3a3f44';x.fillRect(0,0,w,h);x.fillStyle=bar;x.fillRect(0,h-26,w,26);x.fillStyle='#fff';let fs=66;x.font=`700 ${fs}px "DejaVu Sans", Arial, sans-serif`;while(x.measureText(name).width>w-36&&fs>22){fs-=3;x.font=`700 ${fs}px "DejaVu Sans", Arial, sans-serif`}x.textAlign='center';x.textBaseline='middle';x.fillText(name,w/2,(h-26)/2+4)})}
/* a station (from a photo of Damen): a deck of planks, the blue strip along its edge, a canopy on cream riveted columns with
   curved brackets, cream railings behind, lamps, boards hanging under the roof, benches; on the main line an island between
   our track and the Red Line's. Below it the station house stands under the tracks. */
function buildEll(st,i0,n){st.i0=i0;st.n=n;st.ps=i0*TR.ds;st.PL=n*TR.ds;st.ic=idx(i0+(n>>1));if(st.ghost)return;   // Kimball's second entry: the same platform seen from the way back
  const g=new GB(),lt=new GB(),sg=new GB();const isl=!!st.isl,sd=st.side||1;const p=chTrackPath(i0*TR.ds,(i0+n)*TR.ds),L=p.L;const wide=st.grade?7.4:isl?6.78:5.6;
  const a=sd>0?1.66:-wide,b=sd>0?wide:-1.66,mid=(a+b)/2,W=b-a;const F=(s,lat,up)=>chF(p,s,lat,up);const CR={c:CHS.CREAM,r:.5,m:.25,mode:6};
  /* the deck: planks across it, the fascia, the blue tactile strip along each edge trains stand at */
  chRib(g,p,0,[[a,.62],[a,1.0],[b,1.0],[b,.62],[a,.62]],0,L,{c:CHS.DECK,r:.9,mode:st.grade?3:2,...(st.grade?{c:0x8a857c}:{})});
  if(!st.grade)for(let s=.4;s<L;s+=.42){const f=F(s,mid,1.004);g.box(W-.08,.012,.03,{c:0x4c3b2a,r:1,R:f.R,at:f.at})}
  const edges=isl||st.grade?[[sd>0?a:b,sd>0?1:-1],[sd>0?b:a,sd>0?-1:1]]:[[a,1]];for(const[e,q]of edges){chRib(g,p,0,q>0?[[e+.02,1.014],[e+.62,1.014]]:[[e-.62,1.014],[e-.02,1.014]],0,L,{c:CHS.EDGE,r:.7});for(let s=.3;s<L;s+=.6){const f=F(s,e+q*.32,1.02);g.box(.5,.014,.06,{c:0x5189b6,r:.6,R:f.R,at:f.at})}}
  /* railings along the back of a side platform, and across the ends */
  const rail=(s0,s1,lat)=>{for(const y of[1.12,2.02])chRib(g,p,lat,[[-.04,y],[-.04,y+.09],[.04,y+.09],[.04,y]],s0,s1,CR);for(let s=s0;s<=s1;s+=2.4){const f=F(s,lat,1.55);g.box(.1,1.1,.1,{...CR,R:f.R,at:f.at})}for(let s=s0+.2;s<s1;s+=.3){const f=F(s,lat,1.57);g.box(.03,.86,.03,{...CR,R:f.R,at:f.at})}};
  if(!isl&&!st.grade)rail(0,L,b-.12);for(const s of[.1,L-.1]){const f=F(s,mid,1.55);g.box(W-1.4,.08,.06,{...CR,R:f.R,at:placeIn(f,[0,.5,0])});for(let x=-W/2+.8;x<=W/2-.7;x+=.5)g.box(.04,1.05,.04,{...CR,R:f.R,at:placeIn(f,[x,0,0])})}
  /* the canopy over the middle: columns, lattice brackets arching out to the roof's edge, a shallow roof */
  const c0=L*.2,c1=L*.8,H=3.35,sp=5.4;const cx=isl||st.grade?mid:b-.55;
  for(let s=c0;s<=c1+.1;s+=sp){const f=F(s,cx,1.0),P=lp=>placeIn(f,lp);for(const e of[-.11,.11])g.box(.05,H,.24,{...CR,R:f.R,at:P([e,H/2,0])});g.box(.2,H,.06,{...CR,R:f.R,at:P([0,H/2,0])});g.box(.4,.3,.4,{...CR,R:f.R,at:P([0,.15,0])});
    const arms=isl||st.grade?[-1,1]:[1];for(const e of arms){const R=isl||st.grade?W/2-.35:W-1.1;let pv=null;for(let k=0;k<=8;k++){const t=k/8*PI/2,q=P([e*R*(1-Math.cos(t))*.98,H-1.25+1.22*Math.sin(t),0]);if(pv)g.seg(pv,q,.09,CR);pv=q}g.box(R+.2,.16,.1,{...CR,R:f.R,at:P([e*(R+.1)/2,H+.02,0])});for(const u of[.3,.6])g.seg(P([e*R*u,H,0]),P([e*R*u*.8,H-1.25+1.22*Math.sin(Math.acos(1-u*.8)),0]),.05,CR)}}
  const rL=isl||st.grade?a+.25:a+.5,rR=isl||st.grade?b-.25:b+.25,ry=isl||st.grade?[[rL,4.62],[mid,4.42],[rR,4.62]]:[[rL,4.72],[rR,4.42]];
  chRib(g,p,0,ry.map(([x,y])=>[x,y+.02]),c0-1.6,c1+1.6,{c:CHS.ROOF,r:.55,m:.4,mode:11});chRib(g,p,0,[...ry].reverse().map(([x,y])=>[x,y-.03]),c0-1.6,c1+1.6,{c:0x98937e,r:.6,m:.1,mode:6});for(const[x,y]of[ry[0],ry[ry.length-1]])chRib(g,p,x,[[-.06,y-.17],[-.06,y+.06],[.06,y+.06],[.06,y-.17],[-.06,y-.17]],c0-1.6,c1+1.6,CR);
  for(let s=c0+sp/2;s<c1;s+=sp){const f=F(s,isl||st.grade?mid+1.2:mid-.2,4.2);g.box(.3,.1,1.5,{c:0x8d9194,r:.5,R:f.R,at:f.at});lt.box(.22,.05,1.4,{c:0xfff1d4,e:.95,R:f.R,at:placeIn(f,[0,-.07,0])})}
  /* lamp posts beyond the canopy, benches, boards */
  for(const s of[5,16,L-16,L-5]){const f=F(s,isl||st.grade?mid:b-.3,1.0),P=lp=>placeIn(f,lp);g.cyl(.06,.08,3.7,8,{...CR,R:f.R,at:P([0,1.85,0])});for(const e of isl||st.grade?[-1,1]:[1]){g.seg(P([0,3.6,0]),P([e*.8,3.8,0]),.05,CR);g.box(.5,.1,.3,{c:0x5a5e62,r:.5,R:f.R,at:P([e*.85,3.82,0])});lt.box(.4,.05,.24,{c:0xfff1d4,e:1.1,R:f.R,at:P([e*.85,3.75,0])})}}
  for(let s=c0+8;s<c1;s+=17){const f=F(s,isl||st.grade?mid:b-.75,1.0),P=lp=>placeIn(f,lp);g.box(.42,.06,2.2,{c:0x7a5a3a,r:.7,mode:2,R:f.R,at:P([0,.46,0])});for(const z of[-.9,0,.9])g.box(.4,.44,.06,{c:0x34383c,m:.4,R:f.R,at:P([0,.22,z])})}
  const tex=chSignTex(st.name);for(const s of[L*.12,L*.36,L*.62,L*.88]){const f=F(s,isl||st.grade?mid:b-.2,3.15);sg.box(.07,.62,2.5,{c:0xc6c6c6,r:.45,R:f.R,at:f.at});if(s<c0||s>c1)for(const z of[-1.1,1.1])g.box(.07,2.3,.07,{...CR,R:f.R,at:placeIn(f,[0,-1.0,z])})}
  /* what holds it up: girders and legs of its own, stairs in a covered way down to the station house under the line */
  if(!st.grade){const ST={c:0x77705f,r:.65,m:.35,mode:6};for(let s=4;s<L;s+=12){const f=F(s,0,0),P=lp=>placeIn(f,lp);g.box(W+.4,.4,.26,{...ST,R:f.R,at:P([-mid,.4,0])});if(!isl){const x=-(b-.4),h=f.at[1]+.2-CH_G;if(!chCrossing(f.at[0],f.at[2])&&!chOnStreet(f.at[0],f.at[2])||Math.abs(f.at[2]+258)<70)g.box(.3,h,.3,{...ST,R:f.R,at:P([x,.2-h/2,0])})}}
    if(isl)for(let s=4;s<L;s+=12){const f=F(s,mid,0);if(chOnStreet(f.at[0],f.at[2]))continue;g.box(.36,f.at[1]-CH_G,.36,{...ST,R:f.R,at:[f.at[0],(f.at[1]+CH_G)/2,f.at[2]]})}
    const f=F(L*.46,isl?mid:b+1.4,0),P=lp=>placeIn(f,lp),y=f.at[1];if(!isl){const G=CH_G+.2;/* the stair, boxed in cream steel and glass, coming down over the pavement */const run=9.5,dr=y+1-G-.4;for(let k=0;k<18;k++){const t=(k+.5)/18;g.box(1.9,.1,run/18+.02,{c:0x6b6f72,r:.7,R:f.R,at:P([0,1-dr*t,-run/2+run*t])})}
        for(const e of[-1,1])for(let k=0;k<6;k++){const t=(k+.5)/6;g.box(.07,2.3,run/6+.02,{...CR,R:f.R,at:P([e*1.0,1.2-dr*t,-run/2+run*t])})}g.seg(P([0,3.4,-run/2-.4]),P([0,3.4-dr,run/2]),.01,CR);{const A=P([0,3.45,-run/2-.4]),B=P([0,3.45-dr,run/2+.3]),d=sub3(B,A),l=Math.hypot(...d),Z=nrm3(d),X=[f.R[0],f.R[1],f.R[2]],Y=cross3(Z,X);g.add(boxP(2.3,.12,l),{c:CHS.ROOF,r:.5,m:.3,R:basis(X,Y,Z),at:lerp3(A,B,.5)})}
        g.box(2.6,.5,.12,{c:0x3a3f44,r:.5,R:f.R,at:P([0,3.1-dr,run/2+.3])})}
    /* the station house: brick and glass, under the tracks */
    if(isl||st.name==='Western'){const h=5.4,c=isl?-(sd>0?-1:1)*10.6:2.1;const q=F(L*.3,isl?-10.6*1:-2.1,0),Q=lp=>placeIn(q,[lp[0],lp[1]+CH_G-q.at[1],lp[2]]);if(!isl||sd<0&&TR.T[st.ic][2]>0||st.name==='Western'&&TR.T[st.ic][0]>0){g.box(isl?17:8.6,h,15,{c:0x9a5a3e,r:.88,mode:4,R:q.R,at:Q([0,h/2,0])});g.box(isl?17.3:8.9,.4,15.3,{c:0xa49b85,r:.8,R:q.R,at:Q([0,h+.1,0])});for(const e of[-1,1]){g.box(isl?14:7,3,.12,{c:0x1d2832,r:.1,m:.4,R:q.R,at:Q([0,1.8,e*7.5])});lt.box(isl?8:4,.5,.05,{c:0xffedc4,e:.9,R:q.R,at:Q([0,3.7,e*7.6])})}}}}
  for(const f of[0,.2,.4,.6,.8,1]){const q=F(L*f,mid,0);occupied.push([q.at[0],q.at[2],7])}
  addStatic(g.mesh());addStatic(lt.mesh({cast:false}));addStatic(sg.mesh({tex}))}

/* ---------- everything else ---------- */
function buildChicago(R){chInnerPlatforms();chBridges(R);chKimball(R);chHoods(R);chStreetsN(R);chMart(R);chDowntown(R);chLandmarks(R);chLake(R);chBallpark(R);chBeyond(R);chGates();chTraffic(R)}

/* the river: walls and quays downtown, the double-deck bridge the L crosses on at Wells Street, and the others along it */
function chBridges(R){const g=new GB(),lt=new GB();const Q={c:0x858074,r:.9,mode:3};
  for(const z of[-75,-155]){for(let x=-250;x<760;x+=100)g.box(100,9.4,14,{...Q,at:[x+50,CH_G+.03-4.7,z]})}   // the quays, over the ground's own slope
  for(const x of[-190,-268])for(let z=-60;z<800;z+=100)g.box(14,9.4,100,{...Q,at:[x,CH_G+.03-4.7,z+50]});
  g.box(260,.5,6,{...Q,c:0x979287,at:[120,1.2,-85]});   // the riverwalk along the south bank, trees and lamps on it
  for(let x=0;x<250;x+=14){g.cyl(.06,.08,3.4,6,{c:0x2a3a3a,m:.4,at:[x,3.1,-87]});lt.box(.4,.3,.4,{c:0xfff0d0,e:2.2,at:[x,4.9,-87]})}
  const RD=0x8a3a30;/* the bridges' own dark red */
  const bridge=(x,y,w,L=74,double=false)=>{const z=-115;const S={c:RD,r:.6,m:.35,mode:6};g.box(w,.6,L,{c:0x5a5c5e,r:.85,mode:5,at:[x,y-.25,z]});for(const e of[-1,1]){const X=x+e*(w/2+.3);
      for(let k=0;k<12;k++){const z0=z-L/2+k*L/12,z1=z0+L/12,h=q=>double?6.6:3.0+2.6*Math.pow(Math.abs(q-z)/(L/2),1.7);const y0=double?y-.2:y-.6;g.seg([X,y0,z0],[X,y0,z1],.36,S);g.seg([X,y0+(double?6.6:0)-(double?0:h(z0)-2.2),z0],[X,y0+(double?6.6:0)-(double?0:h(z1)-2.2),z1],.4,S);if(double){g.seg([X,y0,z0],[X,y0+6.6,z0],.28,S);k%2?g.seg([X,y0,z0],[X,y0+6.6,z1],.24,S):g.seg([X,y0+6.6,z0],[X,y0,z1],.24,S)}else g.seg([X,y0,z0],[X,y0-h(z0)+2.2,z0],.24,S)}
      g.box(.08,1,L,{c:0x8f8a7f,r:.6,m:.3,at:[X+e*.1,y+.7,z]})}
    for(const e of[-1,1]){const h=[x+(w/2+3.4)*(e>0?1:-1),0,z+e*(L/2+3)];g.box(4.6,8.5,4.6,{c:0x9d9481,r:.8,mode:7,at:[h[0],CH_G+4.2,h[2]]});g.box(3.8,1.6,.1,{c:0x1d2832,r:.1,m:.4,at:[h[0],CH_G+6.4,h[2]-e*2.33]});g.cyl(3.6,.2,2.6,4,{c:0x4a5a52,r:.6,rot:[0,PI/4,0],at:[h[0],CH_G+9.7,h[2]]})}};
  bridge(0,CH_RAIL-5.7,13,82,true);for(const[x]of CH_NS)if(x!==0&&x>-160&&x<500)bridge(x,CH_G+1.1,15);
  /* boats: a tour boat, a water taxi */
  for(const[x,z,c]of[[120,-122,0xf2f0ea],[330,-108,0xf0c02a],[-120,-112,0xf2f0ea]]){g.add(loftP([{z:-13,w:3,h:1.4,yc:.7,e:3},{z:-8,w:6,h:1.8,yc:.8,e:4},{z:8,w:6,h:1.8,yc:.8,e:4},{z:14,w:.6,h:1.8,yc:1.1,e:3}],20,()=>[lin(c),.4,.1,0],true,true),{rot:[0,PI/2,0],at:[x,0,z]});g.box(16,1.5,4.6,{c:0x22303a,r:.1,m:.4,at:[x-1,2.4,z]});g.box(17,.16,5,{c:0xc1c1c1,r:.5,at:[x-1,3.2,z]});for(let k=-6;k<7;k+=1.6)for(const e of[-1.4,0,1.4])g.box(.5,.6,.5,{c:0x2a62b8,r:.7,at:[x+k,3.6,z+e]})}
  /* the bridge at street level on the way to Kimball: two plate girders on stone abutments */
  {const x=-1385,z=-2405;for(const e of[-1,1]){g.box(48,1.9,.4,{c:0x5a5f58,r:.6,m:.4,mode:6,at:[x,CH_LOW-.4,z+e*4.7]});for(let k=-22;k<=22;k+=3.6)g.box(.14,1.8,.7,{c:0x5a5f58,r:.6,m:.4,at:[x+k,CH_LOW-.4,z+e*4.7]})}g.box(48,.5,9.2,{c:0x4a4c4a,r:.8,at:[x,CH_LOW-1.0,z]});for(const e of[-1,1])g.box(6,7,12,{c:0xa49c8c,r:.9,mode:7,at:[x+e*24,CH_LOW-4.6,z]});g.box(1.6,7,10,{c:0xa49c8c,r:.9,mode:7,at:[x,CH_LOW-4.8,z]})}
  addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}

/* a car of the train itself, standing as scenery: its body and its pictures, no small parts; two drawn, used over and over */
let CHV=null;
function chStand(P,yaw,flip=false){if(!CHV||CHV.rl!==RL){const v=ctaCar(),w=flipV(ctaCar());CHV={rl:RL,a:[v.g.mesh(),v.dc.mesh({tex:v.atlas,cast:false})],b:[w.g.mesh(),w.dc.mesh({tex:w.atlas,cast:false})]}}for(const m of flip?CHV.b:CHV.a)addStatic(m,m4R(eul([0,yaw,0]),P))}
/* Kimball: the terminus at street level, its brick station house across the buffers, the yard and shop beside it */
function chKimball(R){const g=new GB(),lt=new GB();const y=CH_LOW-.75;
  for(const s of[.4]){const F=frS(s,0,0);g.box(2.6,.35,.35,{c:0xb02a1f,r:.5,R:F.R,at:placeIn(F,[0,.95,-.5])});for(const x of[-.9,.9])g.box(.25,1.1,.25,{c:0x2a2a2a,R:F.R,at:placeIn(F,[x,.45,-.7])})}
  g.box(12,6.4,34,{c:0x897558,r:.88,mode:4,at:[-1742,CH_G+3.2,-2400]});g.box(13.4,.7,36,{c:0x6b4a34,r:.7,at:[-1742,CH_G+6.6,-2400]});for(const e of[-1,1])g.box(.12,3,28,{c:0x1d2832,r:.1,m:.4,at:[-1742+e*6.02,CH_G+1.9,-2400]});g.box(.3,1.2,10,{c:0x3a3f44,r:.5,at:[-1748.3,CH_G+5.0,-2400]});lt.box(.1,.5,8,{c:0xffffff,e:.8,at:[-1748.5,CH_G+5.0,-2400]});
  occupied.push([-1742,-2400,20]);
  /* the yard: six roads north of the platform, trains on some of them, the shop across their end */
  for(let k=0;k<6;k++){const z=-2413-k*4.8,p=chPath([[-1722,CH_LOW,z],[-1590+k*6,CH_LOW,z]]);const gg=new GB();chRails(gg,p,0,0,p.L,k%2?1:-1);chRib(gg,p,0,[[-2.4,-.68],[-1.55,-.17],[1.55,-.17],[2.4,-.68]],0,p.L,{c:0x6f6a62,r:.95,mode:1});for(let s=0;s<p.L;s+=.7){const F=chF(p,s,0,-.1);gg.box(2.6,.13,.25,{c:0x5e4e3e,r:.9,mode:2,R:F.R,at:F.at})}addStatic(gg.mesh());
    if(k===0||k===2||k===5)for(let c=0;c<(k?4:6);c++)chStand([-1712+c*15.1,CH_LOW+.12,z],PI/2,c%2===0)}
  g.box(60,9,34,{c:0xa88a62,r:.88,mode:4,at:[-1690,CH_G+4.5,-2462]});g.box(61,.6,35,{c:0x8a8f92,r:.6,m:.3,at:[-1690,CH_G+9.2,-2462]});for(let k=-24;k<=24;k+=8)g.box(5.4,5.2,.2,{c:0x3f5a6a,r:.4,m:.3,at:[-1690+k,CH_G+2.7,-2444.9]});for(let x=-1720;x<-1570;x+=12)for(let z=-2480;z<-2410;z+=14)occupied.push([x,z,9]);
  for(let x=-1716;x<-1580;x+=30){g.cyl(.14,.2,13,8,{c:0x8d9194,m:.5,at:[x,CH_G+6.5,-2443]});lt.box(1.6,.2,.7,{c:0xfff0d0,e:2.6,at:[x,CH_G+13,-2442]})}
  addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}

/* ---------- the neighbourhoods: Albany Park's bungalows, Ravenswood, Lakeview and Lincoln Park's two- and three-flats of
   brick and greystone, back porches of grey timber facing the L over the alleys, corner shops ---------- */
const CH_BR=[0xa4634a,0x94533c,0xb98a5e,0x987c58,0x8a4b38,0x7c4638,0xad7752],CH_GS=[0x938d7f,0x9c9587,0xaaa294];
const chFree=(x,z,r)=>{if(!chLand(x,z)||chParkF(x,z)||Math.hypot(x-CH_FIELD[0],z-CH_FIELD[1])<CH_FIELD[2]+r+16)return false;if(chSeg(x,z,CH_NB)<34+r||chShore(z)-x<160)return false;if(Math.abs(x+387)<9+r&&z<-1700&&z>-2270)return false;const[d]=nearestTrack(x,z);if(d<r+6.5)return false;if(Math.abs(x+387)<13+r&&z>-1800&&z<-950)return false;return okPlace(x,z,r*.7)};
function chHoods(R){const g=new GB(),far=new GB(),lt=new GB();const P0=CH_G;
  const house=(x,z,face,w,near,nw)=>{/* face: +-1 the street it looks at, east or west; w along the street; nw: the bungalow belt */const D=nw?17:20,gs=!nw&&R()<.24,col=gs?CH_GS[R()*3|0]:CH_BR[R()*CH_BR.length|0],fl=nw?1:R()<.55?3:2,H=nw?4.4:fl*3.35+1.5;const side=gs?0xb4916a:col;
    g.box(D,H,w-.9,{c:side,r:.86,mode:nw?3:9,at:[x,P0+H/2,z]});
    if(nw){g.add(roofP(),{c:[0x5a4a42,0x4a4e50,0x6a4038][R()*3|0],r:.8,mode:8,s:[w+.4,3.2,D+1.4],rot:[0,PI/2,0],at:[x,P0+H,z]});g.box(3,2.2,w-2.6,{c:0x2a3238,r:.1,m:.3,at:[x+face*(D/2-1.3),P0+2.9,z]});for(const e of[-1,1])for(const q of[-5,-.5,4])g.box(1.5,1.4,.08,{c:0x1f282e,r:.1,m:.4,at:[x+q,P0+2.7,z+e*(w/2-.43)]});for(const q of[-w/4,w/4])g.box(.08,1.5,1.6,{c:0x1f282e,r:.1,m:.4,at:[x-face*(D/2+.03),P0+2.7,z+q]});g.box(3.4,1.6,3,{c:col,r:.85,mode:3,at:[x,P0+H+2.2,z]})}
    else{g.box(D+.3,.5,w-.6,{c:[0x6a675f,0x77736a,0x5c5a56,0x84796a][R()*4|0],r:.8,at:[x,P0+H+.1,z]});if(near){/* the front: a bay, cornice, stoop */const fx=x+face*(D/2+.45),bz=z-w*.17;g.box(1.3,H-1.2,w*.4,{c:col,r:.85,mode:gs?7:4,at:[fx,P0+(H-1.2)/2,bz]});for(let k=0;k<fl;k++)for(const[dz,l]of[[0,w*.24]])g.box(.08,1.7,l,{c:0x1d2832,r:.1,m:.4,at:[fx+face*.68,P0+2.7+k*3.35,bz+dz]});g.box(1.0,.5,w-.5,{c:gs?0x999385:0xa49b84,r:.75,at:[x+face*(D/2+.25),P0+H-.2,z]});g.box(2.4,1.3,1.6,{c:0xa8a498,r:.9,mode:3,at:[x+face*(D/2+1.2),P0+.65,z+w*.25]})}}
    if(near&&!nw&&R()<.8){/* the porches behind, three storeys of grey timber with stairs crossing */const bx=x-face*(D/2+1.4),T={c:[0x8a8c8a,0x9a8a74,0x7a7e80][R()*3|0],r:.9,mode:2};for(let k=1;k<=fl;k++){g.box(2.7,.16,w-1.8,{...T,at:[bx,P0+k*3.35-2.0,z]});g.box(.07,.09,w-1.8,{...T,at:[bx-face*1.3,P0+k*3.35-.95,z]});for(let q=-w/2+1.2;q<w/2-1;q+=.62)g.box(.05,.95,.05,{...T,at:[bx-face*1.3,P0+k*3.35-1.45,z+q]});if(k<fl)g.seg([bx-face*.9,P0+k*3.35-1.9,z-w*.28],[bx-face*.9,P0+(k+1)*3.35-2.0,z+w*.22],.2,T)}for(const q of[-w/2+1,w/2-1])g.box(.16,fl*3.35+.6,.16,{...T,at:[bx-face*1.3,P0+(fl*3.35+.6)/2,z+q]});g.box(2.9,.12,w-1.6,{...T,c:0x5e6062,at:[bx,P0+fl*3.35+.7,z]})}
    if(near&&R()<.25)g.cyl(.9,.9,1.6,10,{c:0x8a8e90,r:.5,m:.4,at:[x+3,P0+H+1.2,z]})};
  for(let a=0;a<CH_NSN.length-1;a++)for(let b=0;b<CH_EWN.length-1;b++){const x0=CH_NSN[a]+7.5,x1=CH_NSN[a+1]-7.5,z0=CH_EWN[b]+7.5,z1=CH_EWN[b+1]-7.5,cx=(x0+x1)/2,cz=(z0+z1)/2;if(!chNorth(cx,z1-20))continue;const dl=chNearLine(cx,cz);if(dl>330)continue;const nw=cx<-1180;const shop=R();
      for(const f of[-1,1]){/* a row looking at each street, west and east */const x=f<0?x0+13.5:x1-13.5;let z=z0+4;while(z<z1-5){const w=nw?10.5:8+R()*2.4;const zc=z+w/2;z+=w;if(zc+w/2>z1-1)break;if(!chFree(x,zc,11.5))continue;const dd=nearestTrack(x,zc)[0];const near=dd<62;
          if(!near&&dl>150){/* further off: one box for three houses */const w3=w*3;if(zc+w*2.5<z1&&chFree(x,zc+w,17)){const H=nw?5:7.5+R()*4;far.box(20,H,w3-1,{c:CH_BR[R()*CH_BR.length|0],r:.86,mode:nw?3:9,at:[x,P0+H/2,zc+w]});far.box(20.3,.5,w3-.7,{c:nw?0x5a4a42:[0x6a675f,0x77736a,0x5c5a56][R()*3|0],r:.85,at:[x,P0+H+.1,zc+w]});z+=2*w;continue}}
          house(x,zc,f,w,near,nw)}
        /* street trees along the parkway */
        for(let q=z0+6;q<z1;q+=13+R()*5){const tx=f<0?x0+1.5:x1-1.5;if(chFree(tx,q,1.2)&&dl<260)(SC.extraTrees=SC.extraTrees||[]).push([tx,q,'round',CH_G])}}
      /* the corner shop: a flat-roofed brick block with flats over it, awnings */
      if(shop<.45&&!nw){const x=x0+15,z=z1-9;if(chFree(x,z,14)){const H=11+R()*3;g.box(26,H,15,{c:CH_BR[R()*CH_BR.length|0],r:.86,mode:9,at:[x,P0+H/2,z]});g.box(26.6,.7,15.6,{c:0x9d937c,r:.8,at:[x,P0+H,z]});g.box(26.2,2.8,15.2,{c:0x1d2832,r:.1,m:.4,at:[x,P0+1.7,z]});const c=[0xa8322a,0x2f6a4a,0x2c5a94,0xd0a02a][R()*4|0];for(let q=-11;q<12;q+=5.5)g.box(5,.14,1.7,{c,r:.8,rot:[.42,0,0],at:[x+q,P0+3.2,z+8.2]});lt.box(20,.4,.06,{c:0xffe2a4,e:1,at:[x,P0+3.75,z+7.66]})}}
      if(chLand(cx,cz)&&dl<150&&!chParkF(cx,cz)&&chSeg(cx,cz,CH_NB)>60){for(const[x,w]of[[x0-.2,2],[x1+.2,2]])far.box(w,.1,z1-z0,{c:0x8c887f,r:.9,mode:3,at:[x,P0+.06,cz]});for(const z of[z0,z1])far.box(x1-x0,.1,2,{c:0x8c887f,r:.9,mode:3,at:[cx,P0+.06,z]});if(nearestTrack(cx,cz)[0]>3||cx<-1180);far.box(4.6,.08,z1-z0,{c:0x9a968c,r:.92,mode:3,at:[cx,P0+.05,cz]})}}
  addStatic(g.mesh());addStatic(far.mesh());addStatic(lt.mesh({cast:false}))}
/* the streets' asphalt and markings, lamp posts, cars at the kerb */
const CH_CARS=[0x8f9295,0x2a2c30,0x7a1f1c,0x24447a,0xb4b4b1,0x5a5e62,0x3a5a44,0x9c8c6b];
function chParked(g,x,z,ns,c){const r=ns?[0,0,0]:[0,PI/2,0],B=(w,h,d,o,y,dz=0)=>g.box(w,h,d,{...o,rot:r,at:[x+(ns?0:dz),CH_G+y,z+(ns?dz:0)]});B(1.8,.62,4.4,{c,r:.3,m:.3},.62);B(1.6,.52,2.3,{c:0x1a2228,r:.1,m:.4},1.16,-.15);B(1.5,.06,1.8,{c,r:.3,m:.3},1.45,-.15);for(const e of[-1.35,1.35])B(1.84,.58,.6,{c:0x141414,r:.9},.33,e)}
function chStreetsN(R){const g=new GB(),pk=new GB(),lt=new GB();const ok=(x,z)=>!(x>-1764&&x<-1550&&z<-2394&&z>-2486)&&chNearLine(x,z)<330&&chLand(x,z)&&chShore(z)-x>120&&chSeg(x,z,CH_NB)>30&&chNorth(x,z);const AS={c:0x46484b,r:.88,mode:5};
  const clear=(x,z)=>{const[d,k]=nearestTrack(x,z);return k<0||TR.P[k][1]>CH_G+4||d>6};
  const run=(fix,ns,t0,t1)=>{for(let t=t0;t<t1;t+=25){const x=ns?fix:t+12.5,z=ns?t+12.5:fix;if(!ok(x,z))continue;const cross=!clear(x,z);g.box(ns?11:25,.1,ns?25:11,{...AS,at:[x,CH_G+.03+(ns?0:.012),z]});if(!cross)g.box(ns?.14:8,.02,ns?8:.14,{c:0xd8b23a,r:.7,at:[x,CH_G+.1,z]});
        if(chNearLine(x,z)<170){for(const e of[-1,1])for(const q of[-6,1])if(R()<.45&&!cross){const X=ns?x+e*4.4:x+q*1.1,Z=ns?z+q*1.1:z+e*4.4;const on=ns?CH_EWN:CH_NSN;if(on.some(w=>Math.abs(w-(ns?Z:X))<10)||!clear(X,Z)||!clear(X+3,Z+3)||!clear(X-3,Z-3))continue;chParked(pk,X,Z,ns,CH_CARS[R()*8|0])}
          if((t/25|0)%2===0){const X=ns?x+6.4:x,Z=ns?z:z+6.4;if(okPlace(X,Z,.5)&&nearestTrack(X,Z)[0]>5){g.cyl(.07,.11,8,7,{c:0x5a6064,m:.5,r:.5,at:[X,CH_G+4,Z]});const e=ns?[-1.8,0]:[0,-1.8];g.seg([X,CH_G+7.8,Z],[X+e[0],CH_G+8.2,Z+e[1]],.09,{c:0x5a6064,m:.5});lt.box(.5,.14,.5,{c:0xffd79a,e:1.7,at:[X+e[0],CH_G+8.1,Z+e[1]]})}}}}};
  for(const x of CH_NSN)run(x,true,-2660,-330);for(const z of CH_EWN)if(z<-330)run(z,false,-1860,560);
  /* Wells Street and the others down to the river from the grid */
  for(const[x]of CH_NS)if(x>-160)for(let z=-355;z<-150;z+=25)g.box(13,.1,25.1,{...AS,at:[x,CH_G+.05,z+12.5]});for(const z of[-168,-318])g.box(700,.1,12,{...AS,at:[170,CH_G+.06,z]});
  addStatic(g.mesh({cast:false}));addStatic(pk.mesh());addStatic(lt.mesh({cast:false}))}

/* ---------- a tall building out of plain parts ---------- */
/* o: s setbacks [[fraction of height, scale]..], top, ribs (upright piers), cor (a cornice), glass */
function chTower(g,x,z,w,d,H,col,o={}){const y=CH_G+.1,M={c:col,r:o.glass?.14:.66,m:o.glass?.4:.02,mode:9};const S=o.s||[[1,1]];let y0=0;
  S.forEach(([f,k],q)=>{const y1=f*H,W=w*k,D=d*k;g.box(W,y1-y0,D,{...M,at:[x,y+(y0+y1)/2,z]});
    if(o.ribs){const c=o.ribs===true?col:o.ribs;for(const e of[-1,1]){for(let u=-W/2;u<=W/2+.1;u+=Math.max(3.1,W/9))g.box(.7,y1-y0,.5,{c,r:.7,mode:o.stone?7:0,at:[x+u,y+(y0+y1)/2,z+e*(D/2+.15)]});for(let u=-D/2;u<=D/2+.1;u+=Math.max(3.1,D/9))g.box(.5,y1-y0,.7,{c,r:.7,mode:o.stone?7:0,at:[x+e*(W/2+.15),y+(y0+y1)/2,z+u]})}}
    if(o.cor){g.box(W+1.5,1.1,D+1.5,{c:o.cor===true?0xa89f8a:o.cor,r:.75,at:[x,y+y1-.4,z]});g.box(W+.8,.5,D+.8,{c:o.cor===true?0xa89f8a:o.cor,r:.75,at:[x,y+y1-3.6,z]});g.box(W+.7,.3,D+.7,{c:0x605d57,r:.92,at:[x,y+y1+.05,z]})}else g.box(W-.6,1,D-.6,{c:0x5a5e60,r:.8,at:[x,y+y1+.2,z]});y0=y1});
  g.box(w+.2,4.2,d+.2,{c:0x202a32,r:.1,m:.4,at:[x,y+2.1,z]});if(o.belt!==false)g.box(w+.7,.7,d+.7,{c:o.cor&&o.cor!==true?o.cor:0x8f8776,r:.8,at:[x,y+4.6,z]});
  const[f,k]=S[S.length-1];if(!o.bare){g.box(w*k*.45,3.4,d*k*.45,{c:0x7a7c7c,r:.8,at:[x,y+f*H+1.9,z]})}return y+f*H}
function chTank(g,x,y,z){g.cyl(1.7,1.7,3,12,{c:0x7a5c42,r:.9,mode:2,at:[x,y+4.4,z]});g.cyl(1.9,.1,1.3,12,{c:0x5a5450,r:.8,at:[x,y+6.5,z]});for(const a of[-1,1])for(const b of[-1,1])g.box(.16,3,.16,{c:0x4a4640,m:.4,at:[x+a*1.2,y+1.5,z+b*1.2]})}
/* the Merchandise Mart, west of its station: four million square feet of limestone, corner towers, the taller middle */
function chMart(R){const g=new GB(),lt=new GB(),c=0xd2c8ae;const x=-80,z=-240;chTower(g,x,z,118,96,44,c,{ribs:true,stone:true,bare:true});chTower(g,x,z+26,46,40,60,c,{s:[[.86,1],[1,.7]],ribs:true,stone:true});for(const a of[-1,1])for(const b of[-1,1])g.box(14,50,14,{c,r:.7,mode:9,at:[x+a*53,CH_G+25,z+b*42]});lt.box(60,.6,.3,{c:0xffe6b0,e:1.4,at:[x,CH_G+44.6,z+48.4]});occupied.push([x,z,75]);
  /* River North: lofts of brick with water tanks, a few towers */
  const free=(X,Z,r)=>okPlace(X,Z,r*.8)&&nearestTrack(X,Z)[0]>r+7;
  for(const[a,b]of[[0,77],[77,154],[154,226],[226,308],[308,400],[400,487]])for(const[p,q]of[[-318,-168]]){for(const Z of[p+38,q-38]){const X=(a+b)/2,w=b-a-17,d=56;if(!free(X,Z,20)||Math.abs(X-262)<45&&Z>-250||X>350&&Z>-260)continue;const t=R();if(t<.45){const H=20+R()*16;const y=chTower(g,X,Z,w,d,H,CH_BR[R()*7|0],{cor:true});chTank(g,X-w*.2,y,Z+8)}else chTower(g,X,Z,w*.8,d*.7,60+R()*60,[0x8fa3ae,0x9c978c,0x6e8a9a,0x898373][R()*4|0],{glass:R()<.5});occupied.push([X,Z,34])}}
  for(let X=-300;X<=260;X+=74)for(const Z of[-372,-440,-506,-570,-640,-716,-790]){if(!chLand(X,Z)||chSeg(X,Z,CH_NB)<44||!free(X,Z,24))continue;const w=52,d=46;const H=16+R()*18;const y=chTower(g,X,Z,w,d,H,CH_BR[R()*7|0],{cor:R()<.7,belt:false});if(R()<.6)chTank(g,X+10,y,Z-6);occupied.push([X,Z,32])}
  for(const[X,Z]of[[330,-420],[400,-520],[470,-400],[330,-620],[440,-660],[520,-560],[200,-600]]){if(!chLand(X,Z)||!free(X,Z,20))continue;chTower(g,X,Z,30,30,80+R()*70,[0x7c8991,0xa29c8f,0x5a6a74,0x8f8370][R()*4|0],{glass:R()<.6});occupied.push([X,Z,24])}
  addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}

/* ---------- the Loop: every block between the streets filled to the pavement; the landmarks' lots are kept for them ---------- */
const CH_LOTS=[[-103,475,50],[77,560,32],[115,41,38],[115,128,34],[250,300,30],[-122,558,26],[-118,389,24],[205,561,20],[340,650,42],[354,128,36],[318,36,14],[262,-190,34]];
function chDowntown(R){const g=new GB(),rd=new GB(),lt=new GB(),pk=new GB();const AS={c:0x3f4144,r:.88,mode:5},nS=CH_NS.map(q=>q[0]),eS=CH_EW.map(q=>q[0]);
  for(const x of nS){rd.box(16,.1,x===487?860:770,{...AS,at:[x,CH_G+.06,x===487?360:318]});}for(const z of eS)rd.box(660,.1,z===-62?13:16,{...AS,at:[166,CH_G+.075,z]});
  /* lane lines and crosswalks */
  for(const x of nS)for(const z of eS){for(const e of[-1,1])for(let k=-6;k<=6;k+=1.5){rd.box(.6,.02,2.6,{c:0xb3b1aa,r:.7,at:[x+k,CH_G+.135,z+e*9.4]});rd.box(2.6,.02,.6,{c:0xb3b1aa,r:.7,at:[x+e*9.4,CH_G+.135,z+k]})}}
  const lotted=(x,z,r)=>CH_LOTS.some(([a,b,c])=>Math.hypot(a-x,b-z)<c*.78+r*.5);
  for(let a=0;a<nS.length-1;a++)for(let b=0;b<eS.length-1;b++){const x0=nS[a]+8,x1=nS[a+1]-8,z0=eS[b]+8,z1=eS[b+1]-8;const cx=(x0+x1)/2,cz=(z0+z1)/2,W=x1-x0,D=z1-z0;g.box(W,.24,D,{c:0x87837b,r:.9,mode:3,at:[cx,CH_G+.1,cz]});occupied.push([cx,cz,Math.hypot(W,D)*.5]);
    const nu=W>66?2:1,nv=D>50?2:1;for(let u=0;u<nu;u++)for(let v=0;v<nv;v++){const w=(W-6)/nu-.5,d=(D-6)/nv-.5,x=x0+3+(W-6)*(u+.5)/nu,z=z0+3+(D-6)*(v+.5)/nv;if(lotted(x,z,Math.max(w,d)/2))continue;const onL=nearestTrack(x,z)[0]<Math.max(w,d)/2+14,t=R();const mid=1-Math.min(1,Math.hypot(cx-150,cz-330)/420);
      let H,y;if(t<.52){H=onL?26+R()*38:34+R()*50;const st=[0xa59c86,0x988b71,0xaca696,0xa8735a,0x9a5a44,0x948c80,0x9f7b59][R()*7|0];y=chTower(g,x,z,w,d,H,st,{ribs:R()<.6,stone:true,cor:R()<.75});if(R()<.3)chTank(g,x-w*.2,y,z)}
      else if(t<.74){H=54+R()*70+mid*30;y=chTower(g,x,z,w,d,H,[0x9c937c,0xa69e8b,0x938976][R()*3|0],{s:[[.55,1],[.82,.74],[1,.48]],ribs:true,stone:true})}
      else{H=70+R()*95+mid*50;y=chTower(g,x,z,w*.94,d*.94,H,[0x5f7f98,0x3e4a52,0x6e8aa0,0x2f363c,0x86a0a8,0x838c8f,0x4a6a72][R()*7|0],{glass:true,ribs:R()<.4?0x9aa4a8:0})}
      /* shop signs and awnings on the fronts beneath the L */
      if(onL)for(const[ax,az,rot]of[[w/2,0,1],[-w/2,0,-1],[0,d/2,2],[0,-d/2,-2]]){const X=x+ax,Z=z+az;if(nearestTrack(X,Z)[0]>13)continue;const ew=Math.abs(rot)===1,len=(ew?d:w)-3,s=Math.sign(rot);for(let k=-len/2+2;k<len/2;k+=6){const cc=[0xa8322a,0x2f6a4a,0x2c5a94,0xd0a02a,0x4a4a4a,0x7a3a6a][R()*6|0];const q=ew?[X+s*.5,CH_G+4.6,Z+k]:[X+k,CH_G+4.6,Z+s*.5];g.box(ew?.9:5,.8,ew?5:.9,{c:cc,r:.6,at:q});lt.box(ew?.05:4.4,.36,ew?4.4:.05,{c:[0xfff0c8,0xff8a5a,0xa8d8ff][R()*3|0],e:1.3,at:ew?[X+s*.99,CH_G+4.6,Z+k]:[X+k,CH_G+4.6,Z+s*.99]})}
        if(R()<.55){/* a fire escape */const T={c:0x2c2e30,r:.6,m:.4};for(let k=1;k<Math.min(9,H/3.5-1);k++){const yy=CH_G+3.6+k*3.5;const q=ew?[X+s*.8,yy,Z]:[X,yy,Z+s*.8];g.box(ew?1.3:5,.08,ew?5:1.3,{...T,at:q});g.box(ew?.05:5,.9,ew?5:.05,{...T,m:.2,at:ew?[X+s*1.4,yy+.45,Z]:[X,yy+.45,Z+s*1.4]});const a=k%2?1:-1;g.seg(ew?[X+s*.9,yy,Z+a*2]:[X+a*2,yy,Z+s*.9],ew?[X+s*.9,yy+3.5,Z-a*2]:[X-a*2,yy+3.5,Z+s*.9],.14,T)}}}}}
  /* lamp posts on the corners and along the kerbs */
  for(const x of nS)for(let z=-50;z<690;z+=29){if(eS.some(q=>Math.abs(q-z)<11))continue;for(const e of[-1,1]){const X=x+e*8.7;g.cyl(.08,.13,5.4,7,{c:0x2a3a36,m:.4,at:[X,CH_G+2.8,z]});lt.add(sphP(.24,8,6),{c:0xffe6b4,e:1.1,at:[X,CH_G+5.7,z]})}}
  for(const z of eS)for(let x=-140;x<480;x+=33){if(nS.some(q=>Math.abs(q-x)<11)||z===-62)continue;for(const e of[-1,1]){const Z=z+e*8.7;g.cyl(.08,.13,5.4,7,{c:0x2a3a36,m:.4,at:[x,CH_G+2.8,Z]});lt.add(sphP(.24,8,6),{c:0xffe6b4,e:1.1,at:[x,CH_G+5.7,Z]})}}
  /* people on the pavements */
  SC.walkers=SC.walkers||[];for(let k=0;k<150;k++){const ns=R()<.5,s=ns?nS[1+(R()*7|0)]:eS[1+(R()*8|0)],t=ns?R()*600:R()*400,e=R()<.5?-1:1;const X=ns?s+e*(9.6+R()*1.2):t,Z=ns?t:s+e*(9.6+R()*1.2);SC.walkers.push([X,CH_G+.22,Z,R()*6.28])}
  /* and waiting on the inner platforms */
  for(const q of CH_INNER){const f=q.F(q.L*(.2+R()*.1),0,0);for(let k=0;k<9;k++){const h=chF(CH_C.innerP,q.s-q.L/2+R()*q.L,-(2.8+R()*2),1.0);SC.walkers.push([...h.at,R()*6.28])}}
  addStatic(rd.mesh({cast:false}));addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}
const CH_INNER=[];

/* ---------- the landmarks ---------- */
function chLandmarks(R){const g=new GB(),far=new GB(),lt=new GB(),B=CH_G+.1;const F=far;
  /* Willis Tower: nine black tubes bundled together, ending at four heights, two white masts */
  {const x=-103,z=475,w=15.2,H=274,K={c:0x23272b,r:.3,m:.45,mode:9};const h=[[.46,.84,.61],[1,1,.84],[.61,.84,.46]];for(let a=0;a<3;a++)for(let b=0;b<3;b++){const t=h[b][a]*H;F.box(w-.12,t,w-.12,{...K,at:[x+(a-1)*w,B+t/2,z+(b-1)*w]});for(const y of[.29,.46,.61,.84,.985])if(y*H<t+1)F.box(w+.05,4.5,w+.05,{c:0x0c0e10,r:.6,m:.3,at:[x+(a-1)*w,B+y*H-2.4,z+(b-1)*w]})}
    for(const q of[0,-1]){const X=x+q*w;F.cyl(1.6,1.3,26,10,{c:0xb3b4b4,r:.4,at:[X,B+H+13,z]});F.cyl(.8,.3,28,8,{c:0xb3b4b4,r:.4,at:[X,B+H+39,z]});lt.add(sphP(.9,8,6),{c:0xff2a1a,e:3,at:[X,B+H+53,z]})}g.box(50,9,14,{c:0x6a7278,r:.12,m:.4,at:[x,B+4.5,z+29]})}
  /* the Board of Trade at the foot of LaSalle Street: limestone setbacks, the green pyramid and its figure, the clock */
  {const x=77,z=562,c=0xc9bea2;for(const[w,d,h]of[[62,62,34],[44,50,62],[30,38,98]])chTower(g,x,z,w,d,h,c,{ribs:true,stone:true,bare:true});g.cyl(21,1.5,15,4,{c:0x5f8a74,r:.6,m:.2,rot:[0,PI/4,0],s:[.98,1,1.2],at:[x,B+105.6,z]});g.cyl(.8,.5,6,8,{c:0x989b9e,r:.3,m:.7,at:[x,B+116,z]});for(const e of[-1,1])g.box(9,58,5,{c,r:.7,mode:9,at:[x+e*12,B+29+34,z-22]});lt.add(cylP(2.6,2.6,.4,24),{c:0xfff2cc,e:.7,rot:[PI/2,0,0],at:[x,B+58,z-25.3]})}
  /* the glass atrium building at Clark and Lake: a curved, sloping front in blue and salmon */
  {const x=115,z=41;for(let k=0;k<15;k++){const t=k/15,r=30-9*t;g.cyl(r,r-.6,3.3,28,{c:k%2?0x63838f:0x6f8c95,r:.12,m:.4,mode:9,at:[x-2,B+1.7+k*3.3,z-2]});if(k%3===0)g.cyl(r+.1,r+.1,.5,28,{c:0xa87260,r:.4,at:[x-2,B+k*3.3+.2,z-2]})}g.cyl(12,10,9,20,{c:0x78959f,r:.1,m:.4,at:[x,B+54,z]})}
  /* City Hall: granite columns; Chase Tower's sweep; the Monadnock's dark brick */
  {const x=115,z=128;g.box(56,40,66,{c:0x888275,r:.7,mode:9,at:[x,B+20,z]});for(const e of[-1,1])for(let k=-27;k<=27;k+=6)g.cyl(1.3,1.1,24,12,{c:0x968f7f,r:.75,mode:7,at:[x+e*29,B+17,z+k]});g.box(62,3,70,{c:0x968f7f,r:.75,at:[x,B+31,z]})}
  {const x=250,z=300,c=0xd8d2c2;const N=22;for(let k=0;k<N;k++){const t=k/N,d=54*Math.pow(1-t,2.2)+17;g.box(44,160/N+.05,d,{c,r:.55,mode:9,at:[x,B+(k+.5)*160/N,z]});for(const e of[-1,1])g.box(1.6,160/N+.05,d+1.5,{c,r:.55,at:[x+e*22,B+(k+.5)*160/N,z]})}}
  chTower(g,205,561,20,72,41,0x5a4034,{bare:true,cor:0x5a4034});
  /* 311 South Wacker with its lit crown; the twin-spired Franklin Center */
  {const x=-122,z=560;const y=chTower(g,x,z,34,34,146,0xc89a88,{s:[[.7,1],[.88,.82],[1,.7]],glass:true,bare:true});lt.cyl(9,9,20,24,{c:0xfff6dc,e:.6,at:[x,y+10,z]});g.cyl(9.4,9.4,1,24,{c:0xb0aa9e,at:[x,y+20,z]});for(const a of[-1,1])for(const b of[-1,1])lt.cyl(3,3,9,14,{c:0xfff6dc,e:.5,at:[x+a*11,y+4,z+b*11]})}
  {const x=-118,z=389;const y=chTower(g,x,z,36,36,170,0xb8a294,{s:[[.5,1],[.78,.84],[.92,.68],[1,.5]],ribs:0x9e9388,bare:true});for(const e of[-1,1])g.cyl(1.2,.2,26,8,{c:0xa4a7a8,m:.6,r:.3,at:[x+e*6,y+13,z]})}
  /* the Harold Washington Library: red brick, great arched windows, a green roof with owls at the corners */
  {const x=340,z=650;g.box(66,8,62,{c:0xa89e8c,r:.8,mode:7,at:[x,B+4,z]});g.box(64,20,60,{c:0x8e3e30,r:.85,mode:7,at:[x,B+18,z]});for(const[ax,az,ry,n]of[[0,-30.3,PI,5],[0,30.3,0,5],[32.3,0,PI/2,5],[-32.3,0,-PI/2,5]])for(let k=0;k<n;k++){const o=(k-2)*11.4,RR=eul([0,ry,0]);const q=Math.abs(ax)>1?[x+ax,B,z+o]:[x+o,B,z+az];g.box(6.6,13,.3,{c:0x1b252c,r:.1,m:.4,R:RR,at:[q[0],B+15,q[2]]});g.add(arcFanP(6.6,3.3,14),{c:0x1b252c,r:.1,m:.4,R:RR,at:[q[0]+RR[6]*.16,B+21.5,q[2]+RR[8]*.16]})}
    g.box(66,1.6,62,{c:0x988e7c,r:.8,at:[x,B+28.6,z]});g.box(58,9,54,{c:0x4a7a6c,r:.35,m:.4,mode:9,at:[x,B+33.6,z]});g.add(roofP(),{c:0x4f8372,r:.6,m:.2,s:[60,9,56],at:[x,B+38,z]});for(const a of[-1,1])for(const b of[-1,1]){g.add(sphP(2.6,10,8),{c:0x4f8372,r:.6,m:.2,s:[1,1.35,1],at:[x+a*30,B+32.4,z+b*28]});for(const e of[-1,1])g.cyl(.7,.1,2,6,{c:0x4f8372,r:.6,rot:[0,0,-e*.4],at:[x+a*30+e*1.6,B+36,z+b*28]})}}
  /* the great department store on State Street with its corner clock; the theatre and its upright sign */
  chTower(g,354,128,72,74,36,0xb8b0a0,{ribs:true,stone:true,cor:true});for(const e of[-1,1]){const Z=128+e*38;g.box(1,.4,3.6,{c:0x4f7a66,m:.4,r:.5,at:[317,B+7.4,Z]});g.add(sphP(1.4,12,9),{c:0x4f7a66,r:.5,m:.4,s:[.6,1,1],at:[315.6,B+6.4,Z+e*1.4]});for(const s of[-1,1])lt.add(cylP(1.0,1.0,.1,20),{c:0xfff2cc,e:.8,rot:[0,0,PI/2],at:[315.6+s*.86,B+6.4,Z+e*1.4]})}
  {const x=334,z=36;g.box(34,26,40,{c:0xa29b8b,r:.7,mode:7,at:[x+6,B+13,z]});const tex=textTex(128,512,(c,w,h)=>{c.fillStyle='#a81c1c';c.fillRect(0,0,w,h);c.strokeStyle='#ffd060';c.lineWidth=8;c.strokeRect(6,6,w-12,h-12);c.fillStyle='#fff';c.font='700 66px "DejaVu Sans", Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';'CHICAGO'.split('').forEach((q,k)=>c.fillText(q,w/2,44+k*70))});
    const s=new GB();for(const f of[0,PI])s.add(quadP(4.4,17.6),{c:[1,1,1],e:.7,r:.4,rot:[0,f,0],at:[319.6,B+17,z+(f?-.62:.62)]});addStatic(s.mesh({tex}));g.box(4.8,18,1.1,{c:0x8a1a1a,r:.5,at:[319.6,B+17,z]});g.box(7,2.6,17,{c:0xa81c1c,r:.5,at:[319.8,B+6.2,z]});lt.box(.1,1.8,15.6,{c:0xfff0c0,e:1.4,at:[316.2,B+6.2,z]});for(let k=-8;k<=8;k+=1)lt.box(6.6,.12,.3,{c:0xffd890,e:2,at:[319.8,B+4.85,z+k]})}
  /* along the river: the curved green glass at the bend, the twin corncobs, the tall blue tower with its spire, the white
     clock tower and the gothic newspaper tower, the green and gold champagne bottle, three rippling stems by the lake */
  {const x=-108,z=-27;g.box(1,1,1,{at:[x,0,z]});for(let k=0;k<30;k++)g.cyl(27,27,3.05,30,{c:k%2?0x4f7a72:0x5a867c,r:.08,m:.5,s:[1.35,1,.72],at:[x,B+4+k*3.05,z]})}
  for(const x of[243,284]){const z=-192;g.cyl(12,12,36,28,{c:0x8f8b82,r:.85,mode:3,at:[x,B+18,z]});for(let k=0;k<12;k++)g.cyl(13.4,13.4,.7,28,{c:0x99948a,r:.8,at:[x,B+1+k*3,z]});for(let k=0;k<30;k++){const y=B+40+k*2.45;g.cyl(10.6,10.6,1.9,24,{c:0x2a3238,r:.15,m:.3,at:[x,y+1,z]});for(let q=0;q<16;q++){const a=q/16*2*PI;g.cyl(3.1,3.1,.7,8,{c:0x9d988b,r:.8,at:[x+Math.cos(a)*11.4,y,z+Math.sin(a)*11.4]})}}g.cyl(5,5,9,16,{c:0x8b877c,r:.8,at:[x,B+118,z]})}
  {const x=385,z=-205;for(const[w,d,a,b]of[[50,34,0,48],[42,32,48,118],[34,30,118,190]]){g.box(w,b-a,d,{c:0x6c8798,r:.08,m:.5,mode:9,at:[x+(50-w)/2*.6,B+(a+b)/2,z]});g.box(w+.5,1.4,d+.5,{c:0x989fa4,r:.3,m:.6,at:[x+(50-w)/2*.6,B+b,z]})}g.cyl(1.4,.2,46,8,{c:0xa4a8ab,m:.7,r:.25,at:[x+5,B+213,z]})}
  {const x=478,z=-200,c=0xeeeae0;chTower(g,x,z,34,40,40,c,{ribs:true,stone:true,bare:true});g.box(13,30,13,{c,r:.6,mode:9,at:[x,B+54,z]});g.cyl(6,4.4,12,8,{c,r:.6,at:[x,B+74,z]});g.cyl(3,.2,9,8,{c,r:.6,at:[x,B+84,z]});for(let q=0;q<4;q++){const a=q*PI/2;lt.add(cylP(3,3,.2,22),{c:0xfff6dc,e:.8,R:mulR(eul([0,a,0]),eul([PI/2,0,0])),at:[x+Math.sin(a)*6.6,B+62,z+Math.cos(a)*6.6]})}}
  {const x=540,z=-250,c=0xb8ad96;chTower(g,x,z,28,28,66,c,{ribs:true,stone:true,bare:true});g.cyl(9,8,18,8,{c,r:.7,mode:9,at:[x,B+75,z]});for(let q=0;q<8;q++){const a=q/8*2*PI;g.seg([x+Math.cos(a)*15,B+66,z+Math.sin(a)*15],[x+Math.cos(a)*8,B+80,z+Math.sin(a)*8],1.1,{c,r:.7});g.cyl(.9,.1,7,6,{c,r:.7,at:[x+Math.cos(a)*14,B+68,z+Math.sin(a)*14]})}}
  {const x=452,z=-28;const y=chTower(g,x,z,22,30,68,0x2f4a40,{ribs:0x3a5a4c,bare:true,cor:0xc8a24a});g.box(11,22,12,{c:0x2f5a48,r:.4,m:.2,mode:9,at:[x,y+11,z]});g.cyl(6,2.6,8,8,{c:0xd0a83a,r:.35,m:.6,at:[x,y+26,z]});g.cyl(1,.2,8,8,{c:0xd0a83a,r:.35,m:.6,at:[x,y+34,z]})}
  for(const[dx,H,c]of[[-28,150,0x6f9aae],[0,226,0x5a8aa4],[28,186,0x7fb0bc]]){const x=720+dx,z=-34,n=Math.round(H/17);for(let k=0;k<n;k++){const u=k%2,a=u?22:28,b=u?28:22;F.cyl(a*.7,b*.7,H/n+.05,4,{c,r:.08,m:.5,mode:9,rot:[0,PI/4,0],at:[x,B+(k+.5)*H/n,z]})}}
  /* Michigan Avenue: the slanted diamond, the white shaft, the chevroned spire */
  {const x=455,z=126;g.box(34,92,34,{c:0xadaead,r:.4,mode:9,at:[x,B+46,z]});for(let k=0;k<11;k++)g.box(34,2.2,34*(1-k/11),{c:k%2?0xb3b4b3:0x3a4a54,r:.2,m:.3,at:[x,B+93+k*2.1,z-17*(k/11)]})}
  {const x=640,z=30;chTower(F,x,z,38,38,215,0xe6e6e0,{ribs:0xb7b7b3,bare:true,belt:false})}{const x=565,z=30;const y=chTower(F,x,z,34,34,150,0x9a9ea0,{s:[[.8,1],[.9,.8],[1,.55]],ribs:0x8b8e8e,bare:true});F.cyl(10,.3,38,4,{c:0x8a9094,r:.4,m:.3,rot:[0,PI/4,0],at:[x,y+19,z]})}
  chTower(F,820,-40,30,40,120,0x8f8c83,{});chTower(F,790,40,32,32,140,0x6e8a9a,{glass:true});chTower(F,860,50,30,36,105,0xa29c8f,{});chTower(F,620,-40,34,30,130,0x4a565e,{glass:true});chTower(F,560,-38,30,28,95,0x9c9484,{});
  /* up the lake shore: the black tapering tower with its great crosses and two masts */
  {const x=560,z=-560,H=213,K={c:0x26292c,r:.35,m:.4};for(let k=0;k<20;k++){const t=k/20;F.box(48-19*t,H/20+.04,30-10*t,{...K,mode:9,at:[x,B+(k+.5)*H/20,z]})}const X=(t,e,s)=>[x+e*(24.3-9.5*t),B+t*H,z+s*(15.4-5*t)];for(const s of[-1,1])for(let q=0;q<5;q++){const a=q/5,b=(q+1)/5;F.seg(X(a,-1,s),X(b,1,s),1.6,K);F.seg(X(a,1,s),X(b,-1,s),1.6,K);F.box(48-19*b,1.4,.8,{...K,at:[x,B+b*H,z+s*(15.4-5*b)]})}for(const e of[-1,1]){F.cyl(1.2,.5,44,8,{c:0xb0b1b1,at:[x+e*7,B+H+22,z]});lt.add(sphP(.8,8,6),{c:0xff2a1a,e:3,at:[x+e*7,B+H+44,z]})}lt.box(30,1.2,21,{c:0xfff4d8,e:.8,at:[x,B+H-3,z]})}
  addStatic(g.mesh());const m=far.mesh();m.far=true;addStatic(m);addStatic(lt.mesh({cast:false}))}

/* ---------- the lake front: Millennium Park's mirrored bean and steel ribbons, the museum, the fountain, the pier and its
   wheel, Lake Shore Drive ---------- */
function chLake(R){const g=new GB(),lt=new GB(),B=CH_G;const AS={c:0x46484b,r:.88,mode:5};
  g.add(sphP(1,40,24),{c:0x98a1a7,r:.04,m:.95,s:[10,6.4,6.2],at:[545,B+6.4,175]});g.add(sphP(1,24,14),{c:0x9aa6ae,r:.05,m:.9,s:[5.4,3,6.4],at:[545,B+1.6,175]});g.box(46,.2,40,{c:0x989388,r:.85,mode:3,at:[545,B+.1,175]});
  for(let k=0;k<11;k++){const a=(k/10-.5)*2.5,x=660+Math.sin(a)*24,z=170;const p=[];for(let q=0;q<=8;q++){const t=q/8;p.push([x+Math.sin(a)*t*12,B+6+14*Math.sin(t*2.4)*(1-.3*Math.abs(a)),z-6+t*(12+4*Math.cos(k*1.7))])}for(let q=0;q<8;q++)g.seg(p[q],p[q+1],k%2?2.6:3.4,{c:0x989ea2,r:.12,m:.85})}g.box(44,9,6,{c:0x8a6a4a,r:.7,mode:2,at:[660,B+4.5,160]});
  for(let k=-3;k<=3;k++)g.seg([660+k*16,B,195],[660+k*16*.8,B+16,240],.3,{c:0x8f9497,m:.6});
  {const x=520,z=434;g.box(26,14,84,{c:0x968e7e,r:.75,mode:7,at:[x,B+7,z]});g.add(roofP(),{c:0x5e7a70,r:.6,s:[27,5,30],at:[x,B+14,z]});for(let k=-2;k<=2;k++)g.add(arcFanP(4,3,12),{c:0x1d2832,r:.1,m:.4,rot:[0,-PI/2,0],at:[x-13.1,B+6,z+k*5.4]});for(const e of[-1,1]){g.box(4,2,2,{c:0x857f6d,r:.8,at:[x-18,B+1,z+e*13]});g.add(sphP(1,10,8),{c:0x4f7a66,r:.5,m:.4,s:[1.8,1,.8],at:[x-18,B+3,z+e*13]});g.add(sphP(.8,8,6),{c:0x4f7a66,r:.5,m:.4,at:[x-19.6,B+3.8,z+e*13]})}occupied.push([x,z,46])}
  {const x=690,z=640;g.cyl(26,26,1,40,{c:0x9c8373,r:.7,at:[x,B+.5,z]});for(const[r,y]of[[15,2.2],[9,4.6],[4.6,7]]){g.cyl(r,r*.96,.7,32,{c:0x9c786a,r:.6,at:[x,B+y,z]});g.cyl(r*.3,r*.3,2.4,16,{c:0x9c786a,r:.6,at:[x,B+y-1.2,z]})}for(let k=0;k<20;k++){const a=k/20*2*PI;g.tube([x+Math.cos(a)*20,B+1,z+Math.sin(a)*20],[x+Math.cos(a)*9,B+7,z+Math.sin(a)*9],.14,.22,{c:0xb4bcbf,r:.2},5)}g.tube([x,B+7,z],[x,B+24,z],.8,.2,{c:0xb6bec1,r:.2},8);occupied.push([x,z,32])}
  for(let x=510;x<840;x+=26)for(const z of[100,250,330,520,720])if(chLand(x,z)&&okPlace(x,z,3))(SC.extraTrees=SC.extraTrees||[]).push([x+R()*8,z+R()*16,'round',CH_G]);
  /* the pier: a long shed on piles, the wheel, a lighthouse off its end */
  {const z=-215,x0=850,x1=1190;g.box(x1-x0,1.4,44,{c:0x88847b,r:.9,mode:3,at:[(x0+x1)/2,2.4,z]});for(let x=x0;x<x1;x+=16)for(const e of[-1,1])g.cyl(.6,.6,8,8,{c:0x6a6660,r:.9,at:[x,-1,z+e*20]});g.box(210,9,26,{c:0xb06a52,r:.85,mode:9,at:[1000,7.6,z]});g.add(roofP(),{c:0x5a8a7a,r:.6,s:[27,6,212],rot:[0,PI/2,0],at:[1000,12,z]});for(const x of[1160,1180])for(const e of[-1,1]){g.box(7,22,7,{c:0xb06a52,r:.85,mode:4,at:[x,14,z+e*13]});g.cyl(4.6,.2,7,8,{c:0x5a8a7a,r:.6,at:[x,28.5,z+e*13]})}g.cyl(16,16,9,28,{c:0xb06a52,r:.85,mode:4,at:[1170,7.6,z]});g.add(sphP(16,24,10),{c:0x6a9a8a,r:.5,s:[1,.5,1],at:[1170,12,z]});
    const cx=905,cy=39,rr=30;for(const e of[-2.6,2.6]){for(let k=0;k<40;k++){const a=k/40*2*PI,b=(k+1)/40*2*PI;for(const r of[rr,rr-3])g.seg([cx+Math.cos(a)*r,cy+Math.sin(a)*r,z+e],[cx+Math.cos(b)*r,cy+Math.sin(b)*r,z+e],.4,{c:0x2f5a94,r:.4,m:.4});if(k%2===0)g.seg([cx,cy,z+e],[cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,z+e],.16,{c:0xa4a7a8,m:.5});if(k%4===0)lt.box(.5,.5,.2,{c:0xbfe0ff,e:2.4,at:[cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,z+e*1.1]})}for(const s of[-1,1])g.seg([cx,cy,z+e*1.6],[cx+s*17,3,z+e*2.6],1,{c:0x2f5a94,r:.4,m:.4})}for(let k=0;k<20;k++){const a=(k+.5)/20*2*PI;g.box(2.8,3,3.6,{c:0x2a4a7a,r:.2,m:.4,at:[cx+Math.cos(a)*rr,cy+Math.sin(a)*rr-1.4,z]})}
    g.cyl(3.4,2.6,16,14,{c:0xb9b7b3,r:.5,at:[1330,9,-300]});g.cyl(2.2,2.2,3,12,{c:0x2a3238,r:.1,m:.3,at:[1330,18.5,-300]});g.cyl(2.8,.2,2.4,12,{c:0xa82a22,r:.5,at:[1330,21.2,-300]});g.cyl(9,10,5,16,{c:0x8a857a,r:.95,mode:7,at:[1330,.5,-300]})}
  /* sailing boats, and the towers of flats along the park further north */
  for(let k=0;k<22;k++){const z=-2300+R()*2600,x=chShore(z)+120+R()*420;const a=R()*6;g.box(1.8,1,6.5,{c:0xbebebb,r:.4,rot:[0,a,0],at:[x,.4,z]});g.add({p:[0,1.5,.3,0,11,.3,0,1.5,-3.6, 0,1.8,.7,0,9.5,.5,0,1.8,3.2],n:[1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0],i:[0,1,2,0,2,1,3,4,5,3,5,4]},{c:0xc3c3bf,r:.8,rot:[0,a,0],at:[x,0,z]})}
  for(let z=-2240;z<-660;z+=48){const x=chShore(z)-176-R()*18;if(x<-330||!chFreeT(x,z,17)||R()<.25)continue;const H=34+R()*56;chTower(g,x,z,24,26,H,[0x9c927e,0xb07a5e,0xa8a398,0x8fa3ae,0xa89a86][R()*5|0],{cor:R()<.4,belt:false});occupied.push([x,z,18])}
  addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}
const chFreeT=(x,z,r)=>chLand(x,z)&&okPlace(x,z,r)&&nearestTrack(x,z)[0]>r+20;

/* the old ballpark by the turn at Belmont: ivy on the wall, the hand-worked scoreboard, the red marquee */
function chBallpark(R){const[cx,cz,r]=CH_FIELD,g=new GB(),lt=new GB(),B=CH_G;const RR=eul([0,.5,0]),P=(x,y,z)=>[cx+RR[0]*x+RR[6]*z,B+y,cz+RR[2]*x+RR[8]*z];
  g.cyl(r-8,r-8,.3,48,{c:0x4f8a34,r:.95,at:[cx,B+.1,cz]});g.add(boxP(26,.2,26),{c:0xb07a4a,r:.95,R:mulR(RR,eul([0,PI/4,0])),at:P(0,.22,30)});g.add(boxP(17,.24,17),{c:0x57943a,r:.95,R:mulR(RR,eul([0,PI/4,0])),at:P(0,.24,31)});
  for(let k=0;k<30;k++){const a=PI*.02+k/29*PI*.96+0,x=Math.cos(a),z=Math.sin(a);const ry=Math.atan2(-z,x)+PI/2;const Rk=mulR(RR,eul([0,PI/2-a,0]));for(let t=0;t<6;t++)g.box(8.4,.9,2.8,{c:t%2?0x3f6a4a:0x4a7a56,r:.8,R:Rk,at:P(x*(r-24+t*2.8),1.2+t*1.5,z*(r-24+t*2.8))});g.box(8.8,.5,15,{c:0x3a4a42,r:.6,m:.2,R:Rk,at:P(x*(r-9),17,z*(r-9))});g.box(8.8,9,.6,{c:0xa49f93,r:.7,mode:9,R:Rk,at:P(x*(r-1),5,z*(r-1))});if(k%3===0)g.box(.5,17,.5,{c:0x3a5a48,r:.5,m:.3,R:Rk,at:P(x*(r-14),8.5,z*(r-14))})}
  for(let k=0;k<20;k++){const a=PI*1.04+k/19*PI*.92,x=Math.cos(a),z=Math.sin(a),Rk=mulR(RR,eul([0,PI/2-a,0]));g.box(11.5,3.6,1,{c:0x35682e,r:.95,mode:1,R:Rk,at:P(x*(r-10),1.8,z*(r-10))});for(let t=0;t<4;t++)g.box(11.5,.8,2.4,{c:0x4a7a56,r:.8,R:Rk,at:P(x*(r-8+t*2.2),4+t*1.1,z*(r-8+t*2.2))})}
  g.box(24,9,2,{c:0x2f5a42,r:.6,R:RR,at:P(0,14,-r+4)});for(let k=-4;k<=4;k++)for(const y of[12,14,16])g.box(1.6,1.1,.1,{c:0xb4b8a8,r:.6,R:RR,at:P(k*2.4,y,-r+5.05)});for(const x of[-9,9])g.box(.6,10,.6,{c:0x2f5a42,R:RR,at:P(x,5,-r+4)});
  for(const a of[.25,.9,1.57,2.2,2.9]){const x=Math.cos(a)*(r-6),z=Math.sin(a)*(r-6);for(const e of[-3,3])g.seg(P(x+e,16,z),P(x+e,31,z),.4,{c:0x4a5a52,m:.4});g.box(11,4.6,.6,{c:0x4a5a52,m:.3,R:mulR(RR,eul([0,PI/2-a,0])),at:P(x,31,z)});for(let q=-4;q<=4;q+=2)lt.box(1.2,1.2,.3,{c:0xfff8e0,e:2.4,at:P(x-Math.cos(a)*.6+q*Math.sin(a),31,z-Math.sin(a)*.6-q*Math.cos(a))})}
  {const p=P(0,0,r+4);g.box(15,4.4,1.6,{c:0xc02420,r:.45,R:RR,at:[p[0],B+9,p[2]]});lt.box(12,1.1,.1,{c:0xfff2d8,e:1.3,R:RR,at:P(0,9.6,r+4.86)})}
  occupied.push([cx,cz,r+6]);addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}

/* ---------- level crossings: Kedzie and Francisco, their gates moved by godot/scripts/gates.gd ---------- */
function chGates(){const out=[],g=new GB();const xs=CH_NSN.filter(x=>x<-1410&&x>-1580);for(const x of xs){const z=-2405;g.box(12,.12,12,{c:0x5a5c5e,r:.9,mode:5,at:[x,CH_LOW+.02,z]});for(const e of[-1,1])g.box(12,.7,14,{c:0x46484b,r:.88,mode:5,rot:[e*.055,0,0],at:[x,CH_LOW-.7,z+e*12.8]});for(let k=-5;k<=5;k+=2)for(const e of[-1,1])g.box(1.2,.03,.5,{c:0xb3b1a9,r:.7,at:[x+k,CH_LOW-.1,z+e*7.4]});
    const s=[];let on=false,a=0;for(let q=0;q<TR.L;q+=TR.ds){const p=trackAt(q),i=Math.abs(p[0]-x)<9&&Math.abs(p[2]-z)<8;if(i&&!on){a=q;on=true}if(!i&&on){s.push([a,q]);on=false}}
    out.push({s,arms:[-1,1].map(e=>({p:[x-e*6.6,CH_LOW-.15,z+e*8.4],yaw:e>0?0:PI,len:7.4}))})}
  addStatic(g.mesh({cast:false}));SITES.gates=out}

/* ---------- the traffic: cars round the Loop under the tracks and across it with lights at every corner, Lake Shore Drive,
   trains on the inner track and on the Red Line (godot/scripts/traffic.gd; nothing here can hit our train, `ell`) ---------- */
function chTraffic(R){const lanes=[],xings=[],heads=[],g=new GB();const y=CH_G+.13;const NS=CH_NS.filter(([x])=>x>10&&x<390),EW=CH_EW.filter(([z])=>z>10&&z<600&&z!==344);   // (Monroe left quiet)
  const X=(x,z,n)=>{xings.push({name:n,s0:0,s1:0,stop:0,sc:0,off:Math.round((x*.11+z*.07)%48),pseudo:true,br:true});const k=xings.length-1;for(const[dx,dz,nx,nz,gr]of[[9.3,-9.3,0,1,'c'],[-9.3,9.3,0,-1,'c'],[9.3,9.3,-1,0,'m'],[-9.3,-9.3,1,0,'m']]){heads.push({k,g:gr,p:[x+dx,CH_G+4,z+dz],n:[nx,nz]});g.cyl(.07,.09,4.6,6,{c:0x3a3e40,m:.4,at:[x+dx,CH_G+2.3,z+dz]});g.box(nx?.3:.36,1.16,nx?.36:.3,{c:0x1c1e20,r:.6,at:[x+dx,CH_G+4,z+dz]})}return k};
  const at={};for(const[x,a]of[[0,'Wells'],...NS,[400,'Wabash']])for(const[z,b]of[[0,'Lake'],...EW,[606,'Van Buren']]){const cx=x===0||x===400,cz=z===0||z===606;if(cx&&cz)continue;at[x+','+z]=X(x,z,a+' & '+b)}
  const w=v=>+v.toFixed(2);const add=(pts,loop,o={})=>{const p=[];pts.forEach(q=>p.push(w(q[0]),w(q.length>2?q[1]:y),w(q.length>2?q[2]:q[1])));let c=0;const cum=[0];for(let k=1;k<pts.length;k++){const a=pts[k-1],b=pts[k],i=a.length>2?2:1;cum.push(c+=Math.hypot(b[0]-a[0],b[i]-a[i]))}lanes.push({p,loop,xs:[],join:null,...o});return[lanes[lanes.length-1],cum,pts]};
  const stopsFor=([l,cum,pts])=>{for(const k in at){const[x,z]=k.split(',').map(Number);for(let i=0;i<pts.length-1;i++){const[a,b]=pts[i],[c,d]=pts[i+1];const L=Math.hypot(c-a,d-b);if(L<.5)continue;const u=[(c-a)/L,(d-b)/L],t=(x-a)*u[0]+(z-b)*u[1],o=Math.abs(-(x-a)*u[1]+(z-b)*u[0]);if(o<7&&t-12>0-1e-6&&t-12<=L){l.xs.push([at[k],w(cum[i]+t-12),Math.abs(u[0])>.7?'m':'c',-1,-1])}}}l.xs.sort((p,q)=>p[1]-q[1])};
  /* round the Loop's own four streets, both ways, between the L's columns */
  stopsFor(add(chRound([[-2.6,-2.6,9],[-2.6,608.6,9],[402.6,608.6,9],[402.6,-2.6,9]],14,true),true));stopsFor(add(chRound([[2.6,2.6,6],[397.4,2.6,6],[397.4,603.4,6],[2.6,603.4,6]],14,true),true));
  let q=0;for(const[x]of NS){const up=q++%2;for(const o of[-3.2,1.2]){const a=[x+o,up?700:-52],b=[x+o,up?-52:700];const pts=[];for(let k=0;k<=50;k++)pts.push([lerp(a[0],b[0],k/50),lerp(a[1],b[1],k/50)]);stopsFor(add(pts,false))}}
  for(const[z]of EW){const up=q++%2;for(const o of[-3.2,1.2]){const a=[up?480:-150,z+o],b=[up?-150:480,z+o];const pts=[];for(let k=0;k<=44;k++)pts.push([lerp(a[0],b[0],k/44),lerp(a[1],b[1],k/44)]);stopsFor(add(pts,false))}}
  /* Lake Shore Drive, along the water */
  {const rd=new GB();const mk=o=>{const p=[];for(let z=-2300;z<=880;z+=20)p.push([chShore(z)-32+o,z]);return p};for(const o of[2,5.4])add(mk(o).reverse(),false,{gap:95});for(const o of[-9,-5.6])add(mk(o),false,{gap:95});const c=mk(-1.8);for(let k=1;k<c.length;k++){const a=c[k-1],b=c[k];rd.add(boxP(20,.12,Math.hypot(b[0]-a[0],b[1]-a[1])+1.4),{c:0x4a4c4f,r:.88,mode:5,rot:[0,Math.atan2(b[0]-a[0],b[1]-a[1]),0],at:[(a[0]+b[0])/2,CH_G+.05,(a[1]+b[1])/2]});rd.add(boxP(1.6,.5,20.4),{c:0x5a7a44,r:.95,rot:[0,Math.atan2(b[0]-a[0],b[1]-a[1]),0],at:[(a[0]+b[0])/2,CH_G+.2,(a[1]+b[1])/2]})}addStatic(rd.mesh({cast:false}))}
  /* the trains: clockwise round the inner track, calling at the platforms inside ours; the Red Line up and down the middle */
  const rail=.14;{const I=CH_C.innerP,p=[];for(let k=I.N-1;k>0;k-=2)p.push([I.P[k][0],CH_RAIL+rail,I.P[k][2]]);const[l,cum,pts]=add(p,true,{tram:true,train:true});const stop=(x,z)=>{let b=1e9,r=0;pts.forEach((q,k)=>{const d=Math.hypot(q[0]-x,q[2]-z);if(d<b){b=d;r=cum[k]}});return w((r+30)%(cum[cum.length-1]))};l.stops=CH_INNER.map(q=>stop(q.at[0],q.at[1])).sort((a,b)=>a-b)}
  const n=lanes.length;for(const e of[-1,1]){let p=chRedPts(e).map(q=>[q[0],q[1]+rail,q[2]]);if(e>0)p=p.reverse();const[l,cum,pts]=add(p,false,{tram:true,train:true,next:n+(e<0?1:0)});l.stops=[-1590,-1265].map(z=>{let b=1e9,r=0;pts.forEach((q,k)=>{const d=Math.abs(q[2]-z);if(d<b){b=d;r=cum[k]}});return w(r+44)}).sort((a,b)=>a-b)}
  addStatic(g.mesh());SITES.traffic={ell:true,cyc:48,green:[0,22],amber:[22,25],cgreen:[27,43],camber:[43,46],xings,lanes,heads,train_keys:['cta7000','coach|cta7000|0','coach|cta7000|1','rearcab_cta7000']}}

/* the platforms on the inner side of the Loop, seen across the tracks: the same deck and canopy, trimmed */
function chInnerPlatforms(){const I=chPath(chRound([[2.1,2.1,27.9],[2.1,603.9,27.9],[397.9,603.9,27.9],[397.9,2.1,27.9]],5,true).map(([x,z])=>[x,CH_RAIL,z]),true);CH_C.innerP=I;CH_INNER.length=0;const g=new GB(),lt=new GB(),CR={c:CHS.CREAM,r:.5,m:.25,mode:6};
  for(const[x,z]of[[2.1,185],[205,603.9],[397.9,420],[186,2.1]]){let b=1e9,s=0;for(let k=0;k<I.N;k++){const d=Math.hypot(I.P[k][0]-x,I.P[k][2]-z);if(d<b){b=d;s=k*I.ds}}const L=110,s0=s-L/2,s1=s+L/2,a=-5.6,e=-1.66;CH_INNER.push({at:[x,z],s,L,F:(q,l,u)=>chF(I,s0+q,l,u)});
    chRib(g,I,0,[[a,.62],[a,1],[e,1],[e,.62],[a,.62]],s0,s1,{c:CHS.DECK,r:.9,mode:2});chRib(g,I,0,[[e-.62,1.014],[e-.02,1.014]],s0,s1,{c:CHS.EDGE,r:.7});for(const y of[1.12,2.02])chRib(g,I,a+.12,[[-.04,y],[-.04,y+.09],[.04,y+.09],[.04,y]],s0,s1,CR);for(let q=s0;q<s1;q+=1.2){const f=chF(I,q,a+.12,1.55);g.box(.07,1.0,.07,{...CR,R:f.R,at:f.at})}
    for(let q=s0+20;q<=s1-20;q+=6){const f=chF(I,q,a+.55,1),P=lp=>placeIn(f,lp);g.box(.22,3.35,.22,{...CR,R:f.R,at:P([0,1.7,0])});g.seg(P([0,2.2,0]),P([-2.4,3.4,0]),.1,CR);const h=chF(I,q+3,-3.6,4.2);lt.box(.24,.06,1.4,{c:0xfff1d4,e:.95,R:h.R,at:h.at})}
    chRib(g,I,0,[[a-.2,4.44],[e-.5,4.74]],s0+18,s1-18,{c:CHS.ROOF,r:.55,m:.4,mode:11});chRib(g,I,0,[[e-.5,4.7],[a-.2,4.4]],s0+18,s1-18,{c:0x98937e,r:.6,mode:6})}
  addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}

/* the city going on to the horizon: plain rows on the same grid, the streets between them, sheds and lofts west of the river */
function chBeyond(R){const g=new GB(),rd=new GB(),x0=GX0+30,x1=GX0+GNX*TST-30,z0=GZ0+30,z1=GZ0+GNZ*TST-30,PX=91.2,PZ=125,sx=-387+45.6,sz=-1780+62.5;
  const near=(x,z)=>chNorth(x,z)&&chNearLine(x,z)<318,down=(x,z)=>x>-276&&x<900&&z>-345&&z<716;
  for(let a=Math.ceil((x0-sx)/PX);sx+(a+1)*PX<x1;a++)for(let b=Math.ceil((z0-sz)/PZ);sz+(b+1)*PZ<z1;b++){const X=sx+a*PX,Z=sz+b*PZ,cx=X+PX/2,cz=Z+PZ/2;if(!chLand(cx,cz)||chShore(cz)-cx<230)continue;
    if(!near(X,cz)&&!(X>-1764&&X<-1550&&cz<-2390&&cz>-2490)&&!down(X,cz)&&chSeg(X,cz,CH_NB)>34&&!chSouth(X-20,cz)&&!chSouth(X+20,cz))rd.box(11,.1,PZ,{c:0x46484b,r:.88,mode:5,at:[X,CH_G+.03,cz]});if(!near(cx,Z)&&!down(cx,Z)&&chSeg(cx,Z,CH_NB)>58&&!(cx>-330&&cx<-150&&Z>-160))rd.box(PX,.1,11,{c:0x46484b,r:.88,mode:5,at:[cx,CH_G+.042,Z]});
    if(near(cx,cz)||down(cx,cz)||chSeg(cx,cz,CH_NB)<74||cx>-330&&cx<-140&&cz>-190)continue;const west=cz>-700,loft=west&&R()<.7,nw=cx<-1180;if(R()<.05)continue;if(!okPlace(cx,cz,30))continue;
    for(const e of[-1,1]){if(loft){const w=30,d=44;for(const q of[-1,1]){if(R()<.18)continue;const H=9+Math.pow(R(),2)*34;g.box(w,H,d,{c:[...CH_BR,0x8f8a7c,0x9a9486][R()*9|0],r:.86,mode:9,at:[cx+e*20,CH_G+H/2,cz+q*27]});g.box(w-1,.4,d-1,{c:0x6a675f,r:.9,at:[cx+e*20,CH_G+H+.1,cz+q*27]})}}
      else for(let q=-46;q<46;q+=23){if(R()<.08)continue;const H=nw?5:6.5+R()*5,c=CH_BR[R()*7|0];g.box(19,H,21.6,{c,r:.86,mode:nw?3:9,at:[cx+e*24,CH_G+H/2,cz+q+11.5]});if(nw)g.add(roofP(),{c:0x5a4c44,r:.8,mode:8,s:[20.4,3,21.6],at:[cx+e*24,CH_G+H,cz+q+11.5]});else g.box(18.6,.4,21.2,{c:[0x6a675f,0x77736a,0x5c5a56][R()*3|0],r:.9,at:[cx+e*24,CH_G+H+.1,cz+q+11.5]})}}
    if(R()<.6)for(let k=0;k<3;k++)(SC.extraTrees=SC.extraTrees||[]).push([X+7+(k%2)*(PX-14),Z+15+R()*95,'round',CH_G])}
  addStatic(g.mesh());addStatic(rd.mesh({cast:false}))}
