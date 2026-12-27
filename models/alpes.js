'use strict';
/* ---------- TGV: Paris to the Alps, with the points at the junction for Lyon ----------
   Out of Paris Gare de Lyon's iron-and-glass hall under its clock tower, through the suburbs onto the high-speed
   line (double track, the other road on the left, `ldRoad`), across the open farmland of Burgundy (fields of wheat
   and rapeseed, white Charolais cattle, stone villages with their church towers, wind turbines) past Mâcon-Loché TGV,
   over the Saône and its flood meadows on a long concrete viaduct, to the junction. There the driver sets the points:
   straight on for the Alps (the main line here: Chambéry under the Dent du Chat, Albertville, then single track up
   the Tarentaise through tunnels to Bourg-Saint-Maurice in deep snow under the ski slopes of Les Arcs), or right for
   Lyon (SITES.branch, a dead end: down the Rhône's edge to Lyon Part-Dieu among its towers).
   x runs east along the line, +z (the track's right) is south. */
const TA_PTS=[[-15100,168,0],[-14700,168,0],[-14200,170,10],[-13000,186,90],[-11500,214,190],[-10000,232,170],[-8500,238,60],[-7000,240,-40],[-5500,236,-30],
  [-4000,222,40],[-2700,208,60],[-1500,206,40],[-400,210,0],[700,212,-20],[1700,222,0],[2900,242,50],[4000,262,40],[4800,272,-20],[6000,286,-160],
  [7500,304,-260],[9000,324,-210],[10200,340,-80],[11300,372,40],[12400,430,10],[13400,505,-110],[14500,585,-150],[15500,650,-70],[16300,688,0],[16760,690,10]];
/* the Lyon branch, from the junction (its first point is put on the main line in flags) */
const TA_BRP=[[1750,206,700],[2300,196,1700],[2650,186,2800],[2850,178,3900],[2900,176,4400]];
const TA_SAONE=-1500;                         // the river's line (x) across the valley
const taRiverX=z=>TA_SAONE+60*Math.sin(z/700);
const TA_ST=[['Paris Gare de Lyon',null],['Mâcon-Loché TGV',-6500],['Chambéry',4400],['Albertville',10050],['Bourg-Saint-Maurice',null]];
/* the line's own height and position along x (for the ground) */
function taLine(x){const P=TA_PTS;let k=0;while(k<P.length-2&&x>P[k+1][0])k++;const f=clamp((x-P[k][0])/(P[k+1][0]-P[k][0]),0,1),u=f*f*(3-2*f);return[lerp(P[k][1],P[k+1][1],u),lerp(P[k][2],P[k+1][2],u)]}
/* the branch's own track: points, tangents, its nearest point to anywhere (a coarse grid) */
let TAB=null;
function taBranchTrack(){if(TAB)return TAB;const sp=SITES.taSp;const p0=trackAt(sp),t0=tanAt(sp);
  const pts=[p0,[p0[0]+t0[0]*260,p0[1],p0[2]+t0[2]*260],...TA_BRP];const B=buildTrack(pts,false);TAB=B;return B}
function taBrNear(x,z){const B=TAB;if(!B)return[1e9,-1];const cx=Math.floor(x/32),cz=Math.floor(z/32);let best=1e12,bi=-1;
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const arr=B.grid.get((cx+a+2000)*4000+cz+b+2000);if(!arr)continue;for(const k of arr){const p=B.P[k];const d=(p[0]-x)**2+(p[2]-z)**2;if(d<best){best=d;bi=k}}}
  if(bi<0){let k0=0,bb=1e18;for(let k=0;k<B.N;k+=20){const p=B.P[k];const d=(p[0]-x)**2+(p[2]-z)**2;if(d<bb){bb=d;k0=k}}return[Math.sqrt(bb),k0]}return[Math.sqrt(best),bi]}
/* a frame on the branch at d metres from the points, lat to the right (local +x is the left, as on the main line) */
function bfr(d,lat=0,h=0){const B=TAB;const i=clamp(Math.round(d/B.ds),0,B.N-1);const P=B.P[i],T=B.T[i],Rt=B.Rt[i];return{at:[P[0]+Rt[0]*lat,P[1]+h,P[2]+Rt[2]*lat],R:basis([-Rt[0],0,-Rt[2]],[0,1,0],T)}}
/* the Alps: valley walls rising either side of the line east of Chambéry, kept off the Lyon branch */
const taAlps=x=>sstep(2600,6000,x);
function taGround(x,z){const[ty,zl]=taLine(clamp(x,-15100,16760));let h=ty-1.2+Math.abs(fbm(x/900,z/900,3,301))*16*sstep(60,400,Math.abs(z-zl))+fbm(x/180,z/180,2,302)*1.2;
  // Paris and its suburbs low by the Seine; the farmland plateau rolling
  h=lerp(h,166.5+fbm(x/400,z/400,2,303)*2,1-sstep(-14200,-12800,x));
  // the Saône's valley: flood meadows under the viaduct, the river in them
  const vs=1-sstep(700,1500,Math.abs(x-TA_SAONE));h=lerp(h,170+fbm(x/300,z/300,2,304)*1.5,vs);
  const dr=Math.abs(x-taRiverX(z));if(dr<110)h=lerp(h,158,1-sstep(70,110,dr));
  // the mountains: walls of the valley and the peaks behind, with spurs the line tunnels through
  const a=taAlps(x);if(a>0){const dz=Math.abs(z-zl),wide=lerp(900,420,sstep(10200,12400,x));let m=sstep(wide*.35,wide*3.2,dz)*(700+1300*Math.pow(sstep(0,1,(fbm(x/1500,z/1500,4,305)+1)/2),1.3))+sstep(wide*3,6000,dz)*600+fbm(x/260,z/260,3,308)*40*sstep(wide*.3,wide,dz);
    for(const[sx,w,hh]of TA_SPUR){const u=Math.abs(x-sx)/w;if(u<1)m=Math.max(m,hh*Math.pow(Math.cos(u*PI/2),1.4)+fbm(x/90,z/90,2,309)*12)}
    const[db]=taBrNear(x,z);h+=a*m*sstep(1500,3200,db)}
  // Lyon by the Rhône
  {const[db,k]=taBrNear(x,z);if(db<1200&&TAB){const by=TAB.P[k][1];h=lerp(by-1.5+fbm(x/300,z/300,2,306)*2,h,sstep(300,1200,db))}}
  return h}
const TA_SPUR=[[12500,380,180],[13700,300,160],[14700,260,140]];   // where the line goes through the hills: x, half length, height over the line

function sceneTgvAlpes(){const stations=TA_ST.map(([name,x])=>({name,at:x===null?null:[x,taLine(x)[1]],len:platLen('tgvalpes'),style:'city',flat:[[-14,26],[18,26]],people0:name.startsWith('Paris')?50:22}));
  return{id:'tgvalpes',closed:false,cell:30,margin:1500,flatW:40,water:157,water3:0x2a5a64,wshallow:0x4a8a80,grass:true,ballast:0x8a867e,sleeper:0x6d6a66,bridgeCol:0x9a9a96,
  sky:{top:0x3d7fd0,hor:0xd2e0ec,sun:[.4,.62,.4],sunC:0xfff3e0,gnd:0x6a7a58,cloud:.45,exp:.84,fog:1/5200},
  g:{snowL:1250,sandL:-999},tp:{grassA:0x4f7a32,grassB:0x7a9440,dry:0x9a9a58,rock:0x6e6a66,snow:0xe8eef4,sand:0xb8a882,grav:0x8a8780},
  pts:TA_PTS,flatStations:true,
  // sleepers at their real spacing by the stations, half as many out on the line (at speed nobody counts them)
  slStep(s){return STN.some(st=>!st.br&&Math.abs(s-st.s)<st.len/2+250)?.65:1.3},
  nat:(x,z)=>taGround(x,z),
  post(x,z,h){h=applyFlatSpots(x,z,h);if(TAB){const[d,k]=taBrNear(x,z);if(d<70){const by=TAB.P[k][1]-.65;h=lerp(by,h,sstep(14,70,d))}}return h},
  paveF(x,z){const p=Math.max(1-sstep(400,1300,Math.hypot(x+14700,z-200)),1-sstep(500,1100,Math.hypot(x-4500,z-300)),TAB?1-sstep(500,900,Math.hypot(x-2900,z-4400)):0);return .55*p},
  flags(){
    // stations, the junction, the branch; the Saône viaduct; the tunnels
    for(const st of stations)if(st.at)st.s=nearestS(st.at[0],taLine(st.at[0])[1]);
    {const A=stations[0],B=stations[stations.length-1];A.s=A.len/2+14;B.s=TR.L-B.len/2-14}
    SITES.taSp=nearestS(900,-15);TAB=null;const B=taBranchTrack();SC.extra=B.P.filter((p,k)=>k%20===0).map(p=>[p[0],p[2]]);
    let a=-1;for(let s=0;s<=TR.L;s+=TR.ds){const p=trackAt(s);const up=Math.abs(p[0]-TA_SAONE)<1600&&p[1]-taGround(p[0],p[2])>2.2;if(up&&a<0)a=s;if(!up&&a>=0){SITES.saone=[a-10,s+10];flagRange(a-10,s+10,F_BRIDGE|F_NOBRIDGE);a=-1}}
    {const A=stations[0],F=frS(A.s+8,3.8,0),T=TR.T[sI(A.s)],u=Math.hypot(T[0],T[2]);SITES.roofs=[[F.at[0],F.at[2],T[0]/u,T[2]/u,A.len/2+24,31,trackAt(A.s)[1]+21]]}
    for(const[sx,w]of TA_SPUR){const s0=nearestS(sx-w*.75,taLine(sx-w*.75)[1]),s1=nearestS(sx+w*.75,taLine(sx+w*.75)[1]);flagRange(s0,s1,F_TUN)}
    // the branch for the game: its points, the line, Lyon at its end
    const Lb=B.L;SITES.branch={sp:SITES.taSp,sm:SITES.taSp,Lb,dead:true,name:'Lyon Part-Dieu',labels:['the Alps','Lyon'],near:2600,fast:true,
      pts:B.P.filter((p,k)=>k%3===0||k===B.N-1).flatMap(p=>[+p[0].toFixed(2),+p[1].toFixed(2),+p[2].toFixed(2)])}},
  get stations(){return stations},
  rocks:{n:900,cols:[0x8d8c88,0x7a7a78,0x9c9a94],size:[.5,2.6],dens:(x,z,h)=>taAlps(x)*sstep(40,200,h-taLine(x)[0])},
  trees:{n:17000,t:[['round',.45],['pine',.4],['bush',.15]],pick:(x,z,h,t)=>taAlps(x)>.5&&t!=='bush'?(h>720?'snowpine':'pine'):t,
    dens:(x,z,h,d)=>{if(h<SC.water+1)return 0;if(TAB&&taBrNear(x,z)[0]<18)return 0;const a=taAlps(x);const front=d<22?0:1;
      if(a>.3){const rel=h-taLine(x)[0];return front*a*(rel<60?.25:rel<1300?.85:0)}
      if(Math.abs(x-TA_SAONE)<900)return front*.3;if(x<-12800)return front*.15;
      return front*.05*(.3+sstep(.2,.6,fbm(x/500,z/500,2,307)))*3}},
  decorate(R){const B=taBranchTrack();
    ldRoad(s=>-5,300,1600,true);ldRoad(s=>-5,1600,SITES.taSp+200,false);taWires2();
    taParis(STN[0],R);taSaoneViaduct(R);taJunction(R);taBranchLine(R);taLyon(R);
    for(const st of STN)if(st!==STN[0])taPlatformDetail(st,R);
    taFarmland(R);taAlpsTowns(R);taBSM(STN[STN.length-2],R);taFar()}}}
SCENES.tgvalpes=sceneTgvAlpes;

/* the other road's overhead line, on its own masts to the left */
function taWires2(){const g=new GB();let prev=null;for(let s=320;s<=SITES.taSp+200;s+=50){const F=frS(s,-8.4,0);const cw=frS(s,-5,5.62).at,mw=frS(s,-5,6.5).at;
    g.box(.28,7.7,.28,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[0,3.15,0])});g.box(3.6,.12,.12,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[-1.7,6.0,0])});g.seg(cw,mw,.04,{c:0x333333,m:.5});
    if(prev){g.seg(prev[0],cw,.035,{c:0x3a3022,r:.4,m:.8});g.seg(prev[1],mw,.035,{c:0x3a3022,r:.4,m:.8})}prev=[cw,mw]}
  addStatic(g.mesh({cast:false}))}

/* ---------- Paris Gare de Lyon: the hall of iron and glass over the platform roads, the clock tower on the front ---------- */
function taParis(st,R){const g=new GB(),gl=new GB(),lt=new GB();const sc=st.s;const F0=frS(sc,0,0);F0.at[1]=trackAt(sc)[1]+1.0;
  const P=(lat,y,s)=>placeIn(F0,[-lat,y,s-sc]),RR=F0.R;const IRON={c:0x4e5a62,r:.45,m:.55},STONE={c:0xd8cbb0,r:.82,mode:7};
  ldShed(st,R,{noFront:true,left:s=>-5,right:s=>0,liv:3,yellow:false});const S0=-6;
  // the station building across the buffer end, and its clock tower at the corner, four clock faces under the dome
  {const Fh=frS(sc,3,0);const Q=(x,y,z)=>placeIn({at:[Fh.at[0],F0.at[1]-1,Fh.at[2]],R:RR},[-x,y,z-20-sc]);
    g.box(80,20,22,{...STONE,R:RR,at:Q(0,10,0)});g.add(roofP(),{c:0x4a5a62,r:.6,mode:8,s:[22.4,5,80.4],R:mulR(RR,eul([0,PI/2,0])),at:Q(0,20,0)});
    const T=(x,y,z)=>Q(x-36,y,z-6);g.box(12,52,12,{...STONE,R:RR,at:T(0,26,0)});g.box(13,1.2,13,{...STONE,c:0xe8dcc0,R:RR,at:T(0,52,0)});
    for(let a=0;a<4;a++){const Ra=mulR(RR,eul([0,a*PI/2,0])),dn=[Math.sin(a*PI/2),Math.cos(a*PI/2)];
      lt.add(cylP(3.2,3.2,.2,24),{c:0xf6f2e8,e:.4,R:mulR(Ra,eul([PI/2,0,0])),at:T(-dn[0]*6.1,44,dn[1]*6.1)});g.add(cylP(3.5,3.5,.15,24),{c:0x2a3a3a,R:mulR(Ra,eul([PI/2,0,0])),at:T(-dn[0]*6.05,44,dn[1]*6.05)})}
    g.add(sphP(6.4,16,10),{c:0x4a5a5a,r:.4,m:.4,s:[1,1.4,1],at:T(0,53,0)});g.seg(T(0,61,0),T(0,67,0),.3,{c:0xc8a24a,m:.8});
    for(let x=-36;x<=36;x+=6)gl.add(quadP(2.4,6),{c:0x26323c,r:.1,m:.4,R:mulR(RR,eul([0,PI,0])),at:Q(x,8,-11.1)});
    occupied.push([Fh.at[0],Fh.at[2],60])}
  addStatic(g.mesh());addStatic(gl.mesh({alpha:.42,cast:false,ds:true}));addStatic(lt.mesh({cast:false}));
  // Paris round the station: Haussmann blocks of cream stone under grey roofs, the suburbs beyond
  const T=TR.T[sI(st.s)],yaw=Math.atan2(T[0],T[2]);const avoid=[];for(let s=0;s<1800;s+=30)for(const lat of[-6,10]){const F=frS(s,lat,0);avoid.push([F.at[0],F.at[2],28])}
  taHaussmann(frS(500,-480,0).at,620,yaw+.4,7);taHaussmann(frS(450,520,0).at,620,yaw+.4,7);
  taHaussmann(frS(1700,-560,0).at,560,yaw,5);taHaussmann(frS(1800,600,0).at,560,yaw,5)}
/* Haussmann's Paris (and old Lyon, and the Savoy towns smaller): perimeter blocks of cream stone flats round
   courtyards, grey zinc mansard roofs, balconies' dark lines, lit windows at night (mode 9); streets between */
function taHaussmann(c,rad,yaw,floors,cols=[0xe6dcc4,0xeae2ce,0xdcd0b4,0xe2d6bc]){const g=new GB(),rd=new GB();const R=rng(Math.round(c[0]*3+c[2]));const BX=86,BZ=64,ST=22,D=13;const RR=eul([0,yaw,0]),co=Math.cos(yaw),sn=Math.sin(yaw);
  const W=(u,v)=>[c[0]+u*co+v*sn,c[2]-u*sn+v*co];
  for(let i=-Math.ceil(rad/(BX+ST));i<=Math.ceil(rad/(BX+ST));i++)for(let j=-Math.ceil(rad/(BZ+ST));j<=Math.ceil(rad/(BZ+ST));j++){const u=i*(BX+ST),v=j*(BZ+ST);if(Math.hypot(u,v)>rad)continue;
    const[x,z]=W(u,v);const pts=[[-1,-1],[1,-1],[-1,1],[1,1],[0,0]].map(([a,b])=>W(u+a*BX/2,v+b*BZ/2));if(!pts.every(([px,pz])=>okPlace(px,pz,4)&&nearestTrack(px,pz)[0]>26&&(!TAB||taBrNear(px,pz)[0]>26)))continue;
    if(R()<.06)continue;const y=Math.min(...pts.map(([px,pz])=>heightAt(px,pz)))-.4;const H=floors*3.3+(R()-.5)*2;const col=cols[R()*4|0];
    const P=lp=>{const q=W(u+lp[0],v+lp[2]);return[q[0],y+lp[1],q[1]]};
    for(const[w,d,lx,lz]of[[BX,D,0,-BZ/2+D/2],[BX,D,0,BZ/2-D/2],[D,BZ-2*D,-BX/2+D/2,0],[D,BZ-2*D,BX/2-D/2,0]]){g.box(w,H,d,{c:col,r:.65,mode:9,R:RR,at:P([lx,H/2,lz])});
      g.box(w+.6,.4,d+.6,{c:0xd8ccb0,r:.7,R:RR,at:P([lx,H-1.2,lz])});const along=w>d;g.add(roofP(),{c:0x5a6470,r:.55,m:.3,mode:8,s:along?[d+.4,3.6,w+.4]:[d+.4,3.6,w+.4],R:along?mulR(RR,eul([0,PI/2,0])):RR,at:P([lx,H,lz])})}
    rd.box(BX+ST,.3,ST,{c:0x55575a,r:.9,mode:5,R:RR,at:(()=>{const q=P([0,0,BZ/2+ST/2]);return[q[0],heightAt(q[0],q[2])-.1,q[2]]})()});
    rd.box(ST,.3,BZ+ST,{c:0x55575a,r:.9,mode:5,R:RR,at:(()=>{const q=P([BX/2+ST/2,0,0]);return[q[0],heightAt(q[0],q[2])-.1,q[2]]})()});
    occupied.push([x,z,Math.hypot(BX,BZ)/2+4])}
  addStatic(g.mesh());addStatic(rd.mesh({cast:false}))}

/* ---------- the Saône viaduct: a concrete box girder on twin columns every 45 m, both roads on it ---------- */
function taSaoneViaduct(R){const[a,b]=SITES.saone||[0,0];if(!(b>a))return;const g=new GB();const C={c:0xc8c6c0,r:.8,mode:7},CD={c:0xb4b2ac,r:.8,mode:7};
  const i0=sI(a),cnt=Math.round((b-a)/TR.ds)+1;ribSharp(g,[[-8.2,-.72],[-8.2,-3.6],[-6,-4.4],[2.6,-4.4],[4.0,-3.6],[4.0,-.72]],i0,cnt,C);ribSharp(g,[[-8.2,-.72],[-8.4,-.72],[-8.4,.6],[-8.2,.6]],i0,cnt,CD);ribSharp(g,[[4.0,.6],[4.2,.6],[4.2,-.72],[4.0,-.72]],i0,cnt,CD);
  ribSharp(g,[[-8.4,.6],[-8.4,.7],[4.2,.7]].slice(0,2),i0,cnt,CD);ribSharp(g,[[-8.2,-.71],[4.0,-.71]],i0,cnt,{c:0x8a867e,r:.95,mode:1});
  for(let s=a+30;s<b-20;s+=45){const F=frS(s,-2.1,0),top=trackAt(s)[1]-4.4;const gy=heightAt(F.at[0],F.at[2])-1;const h=top-gy;
    for(const x of[-2.8,2.8]){g.box(2.2,h,3.2,{...C,R:F.R,at:placeIn({at:[F.at[0],gy+h/2,F.at[2]],R:F.R},[x,0,0])})}g.box(8.6,1.6,3.6,{...CD,R:F.R,at:[F.at[0],top-.8,F.at[2]]});
    if(gy<SC.water)g.box(9,2,5,{c:0x8a8680,r:.9,mode:7,R:F.R,at:[F.at[0],SC.water,F.at[2]]})}
  for(let s=a;s<b;s+=60){const F=frS(s,-6.6,0);g.box(.3,8.2,.3,{c:0x7d8288,m:.6,R:F.R,at:placeIn(F,[0,3.3,0])})}
  // barges on the river and the old stone bridge downstream
  for(let k=0;k<3;k++){const z=-700+k*600,x=taRiverX(z)+(k%2?18:-18);const RR=eul([0,(R()-.5)*.2,0]);g.box(9,2.2,60,{c:[0x2a3a4a,0x5a2a22,0x2f4a3a][k],r:.6,R:RR,at:[x,SC.water+.4,z]});g.box(8,3,7,{c:0xeceae4,R:RR,at:[x,SC.water+2.6,z-24]})}
  {const z=-1600;for(let k=-3;k<=3;k++){const x=taRiverX(z)+k*30;g.box(5,6,12,{c:0xc8b890,r:.85,mode:7,at:[x,SC.water+2,z]})}g.box(220,1.5,11,{c:0xc8b890,r:.85,mode:7,at:[taRiverX(z),SC.water+5.5,z]})}
  addStatic(g.mesh())}

/* ---------- the junction: the branch's points and its own road down to Lyon ---------- */
function taBranchRoad(g,d0,d1){const B=TAB;const i0=Math.round(d0/B.ds),i1=Math.min(B.N-1,Math.round(d1/B.ds));
  const rib=(prof,o)=>{for(let j=0;j<prof.length-1;j++){const p=[],i=[];for(let k=i0;k<=i1;k++){const P=B.P[k],Rt=B.Rt[k];for(const[a,b]of[prof[j],prof[j+1]])p.push(P[0]+Rt[0]*a,P[1]+b,P[2]+Rt[2]*a)}
      for(let k=0;k<i1-i0;k++){const a=k*2;i.push(a,a+1,a+2,a+1,a+3,a+2)}g.add({p,n:computeNormals(p,i),i},o)}};
  rib([[-2.4,-.68],[-1.55,-.17],[1.55,-.17],[2.4,-.68]],{c:SC.ballast,r:.95,mode:1});
  for(const o of[-.7175,.7175]){rib([[o-.04,-.17],[o-.04,.12],[o+.04,.12],[o+.04,-.17]],{c:0x5a4a40,r:.6,m:.5,mode:6});rib([[o-.036,.123],[o+.036,.123]],{c:0xc4c7cb,r:.2,m:1})}
  for(let d=d0;d<d1;d+=(d>TAB.L-600?.65:1.3)){const F=bfr(d);const T=TAB.T[clamp(Math.round(d/TAB.ds),0,TAB.N-1)];g.box(2.6,.13,.26,{c:SC.sleeper,r:.9,mode:3,R:basis([T[2],0,-T[0]],[0,1,0],T),at:[F.at[0],F.at[1]-.1,F.at[2]]})}}
function taBranchLine(R){const B=TAB;for(let d=0;d<B.L-1;d+=200){const g=new GB();taBranchRoad(g,d,Math.min(B.L-.5,d+200));addStatic(g.mesh())}
  const g=new GB();let prev=null;for(let d=40;d<B.L-20;d+=50){const F=bfr(d,-3.4);const cw=bfr(d,0,5.62).at,mw=bfr(d,0,6.5).at;g.box(.28,7.7,.28,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[0,3.15,0])});
    g.box(3.6,.12,.12,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[1.7,6.0,0])});g.seg(cw,mw,.04,{c:0x333333,m:.5});if(prev){g.seg(prev[0],cw,.035,{c:0x3a3022,r:.4,m:.8});g.seg(prev[1],mw,.035,{c:0x3a3022,r:.4,m:.8})}prev=[cw,mw]}
  {const F=bfr(B.L-.6);g.box(2.6,.35,.35,{c:0xb02a1f,r:.5,R:F.R,at:placeIn(F,[0,.95,0])});for(const x of[-.9,.9])g.box(.25,1.1,.25,{c:0x2a2a2a,R:F.R,at:placeIn(F,[x,.45,0])})}
  addStatic(g.mesh({cast:false}));for(let d=0;d<B.L;d+=14){const F=bfr(d);occupied.push([F.at[0],F.at[2],10])}}
/* the junction's lamp board and a lineside cabin; the points themselves are the two roads drawing apart */
function taJunction(R){const g=new GB(),lt=new GB();const sp=SITES.taSp;const F=frS(sp-60,-11,0),P=lp=>placeIn(F,lp);g.box(4,3,6,{c:0xd8cfb8,r:.85,mode:7,R:F.R,at:P([0,1.5,0])});g.add(roofP(),{c:0xa8502e,r:.7,mode:8,s:[5,1.6,7],R:F.R,at:P([0,3,0])});
  addStatic(g.mesh())}

/* ---------- Lyon Part-Dieu at the end of the branch: the platform, its canopy, the towers ---------- */
function taLyon(R){const B=TAB,len=platLen('tgvalpes');const d1=B.L-14,d0=d1-len;const g=new GB(),sg=new GB();
  const rib=(prof,o)=>{const i0=Math.round(d0/B.ds),i1=Math.round(d1/B.ds);for(let j=0;j<prof.length-1;j++){const p=[],i=[];for(let k=i0;k<=i1;k++){const P=B.P[k],Rt=B.Rt[k];for(const[a,b]of[prof[j],prof[j+1]])p.push(P[0]+Rt[0]*a,P[1]+b,P[2]+Rt[2]*a)}
      for(let k=0;k<i1-i0;k++){const a=k*2;i.push(a,a+1,a+2,a+1,a+3,a+2)}g.add({p,n:computeNormals(p,i),i},o)}};
  rib([[1.72,-.7],[1.72,1.0],[5.8,1.0],[5.8,-.9]],{c:0xb3ada2,r:.85,mode:3});rib([[1.76,1.012],[2.2,1.012]],{c:0xf2c21b,r:.6});
  for(let d=d0+6;d<d1-4;d+=8){const F=bfr(d,3.8,1.0);g.cyl(.1,.1,3.4,8,{c:0x2a3a4a,m:.5,r:.4,R:F.R,at:placeIn(F,[0,1.7,0])});g.box(5.6,.18,8.4,{c:0x6d7378,r:.45,m:.4,mode:6,R:mulR(F.R,eul([0,0,.06])),at:placeIn(F,[0,3.4,0])})}
  const tex=textTex(512,128,(x,w,h)=>{x.fillStyle='#1e2f5c';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='700 52px Fredoka, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('Lyon Part-Dieu',w/2,h/2+4)});
  for(const d of[d0+60,d0+160,d0+260]){const F=bfr(d,4.9,1.0);for(const z of[-1.5,1.5])g.cyl(.05,.05,2.5,8,{c:0x223047,r:.5,m:.4,R:F.R,at:placeIn(F,[0,1.25,z])});sg.box(.08,.8,3.6,{c:0xffffff,r:.5,R:F.R,at:placeIn(F,[0,2.3,0])})}
  addStatic(g.mesh());addStatic(sg.mesh({tex,cast:true}));
  const ps=SITES.taSp+d0;STN.push({name:'Lyon Part-Dieu',s:SITES.taSp+(d0+d1)/2,ps,PL:len,i0:0,n:Math.round(len/TR.ds),len,style:'city',br:true,people0:0,people:[]});
  for(let d=d0;d<=d1;d+=20){const F=bfr(d,4);occupied.push([F.at[0],F.at[2],8])}
  // the Part-Dieu towers: the "Crayon" with its pyramid top, Incity, the station's long low hall beside the line
  const t=new GB();const c=bfr(B.L-200,-120).at,y=heightAt(c[0],c[2]);
  t.cyl(17,17,142,24,{c:0xb86a4a,r:.6,mode:9,at:[c[0],y+71,c[2]]});t.cyl(.5,17,22,4,{c:0x6a4a3a,r:.5,rot:[0,PI/4,0],at:[c[0],y+153,c[2]]});
  t.box(42,200,42,{c:0x9ab0c0,r:.16,m:.4,mode:9,at:[c[0]-110,y+100,c[2]+70]});t.box(30,120,40,{c:0x6e8aa0,r:.18,m:.35,mode:9,at:[c[0]+80,y+60,c[2]-60]});
  {const F=bfr(B.L-150,26);t.box(36,14,260,{c:0xd8d2c4,r:.5,mode:9,R:F.R,at:placeIn(F,[0,7,0])})}
  const m=t.mesh();m.far=true;addStatic(m);
  const p=bfr(B.L-700,-480).at;taHaussmann(p,560,.3,6);const p2=bfr(B.L-900,520).at;taHaussmann(p2,520,.3,6);
  const p3=bfr(B.L-200,-140).at;buildDistrict(p3[0],p3[2],{radius:220,hmax:60,yaw:.3,towers:.9,park:.03,dense:true,tree:'round'})}

/* ---------- the stations along the way: a big LGV station building beside the platform ---------- */
function taPlatformDetail(st,R){if(st.br)return;const g=new GB();const Fb=onGround(frS(st.s,22,0)),Q=lp=>placeIn(Fb,lp);
  const alp=taAlps(Fb.at[0])>.3;g.box(14,alp?9:8,alp?40:60,{c:alp?0xe6dcc6:0xd8dcdf,r:.5,m:.1,mode:9,R:Fb.R,at:Q([0,(alp?9:8)/2,0])});
  if(alp)g.add(roofP(),{c:0x5a5e64,r:.7,mode:8,s:[15,4,41],R:Fb.R,at:Q([0,9,0])});else g.box(16,.6,62,{c:0xf2f3f1,r:.4,R:Fb.R,at:Q([0,8.3,0])});
  occupied.push([Fb.at[0],Fb.at[2],34]);addStatic(g.mesh())}

/* ---------- Burgundy: the farmland patchwork, white cattle, stone villages with their churches, wind turbines ---------- */
function taFarmland(R){const g=new GB(),fg=new GB();const COL=[0xd8c040,0xb8a048,0x6a8a34,0x5a7a2e,0x8a7a4a,0x9a8a5a,0x7a9a3a,0xc8b850];
  for(let x=-12400;x<-3000;x+=TST*4)for(const side of[-1,1])for(let off=40;off<1500;off+=TST*3){if(R()<.08)continue;const[,zl]=taLine(x);const nx=4,nz=3;
    const x0=Math.round((x-GX0)/TST)*TST+GX0,z0=Math.round((zl+side*(off+nz*TST/2)-nz*TST/2-GZ0)/TST)*TST+GZ0;if(!fieldOk(x0,z0,nx-1,nz-1))continue;
    if(cropField(fg,x0,z0,nx-1,nz-1,COL[R()*COL.length|0]))for(let r=0;r<nz;r++)for(let c=0;c<nx;c++)occupied.push([x0+c*TST,z0+r*TST,TST*.55])}
  // white Charolais cattle in the meadows by the Saône and on the pastures
  for(let k=0;k<26;k++){const x=TA_SAONE+(R()-.5)*1600,z=(R()-.5)*1800;if(Math.abs(x-taRiverX(z))<130||nearestTrack(x,z)[0]<40)continue;const y=heightAt(x,z);
    for(let c=0;c<5;c++){const cx=x+(R()-.5)*30,cz=z+(R()-.5)*30,yaw=R()*6.28,RR=eul([0,yaw,0]);const P=lp=>[cx+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],cz+RR[2]*lp[0]+RR[8]*lp[2]];
      g.box(.9,.9,1.9,{c:0xf0ebdf,r:.8,R:RR,at:P([0,1.1,0])});g.box(.5,.55,.6,{c:0xe8e2d4,r:.8,R:RR,at:P([0,1.35,1.15])});for(const lx of[-.3,.3])for(const lz of[-.7,.7])g.box(.16,.7,.16,{c:0xe0d8c8,r:.8,R:RR,at:P([lx,.35,lz])})}}
  // villages: houses of pale stone under red-brown tiles, round a church with its square tower
  for(const vx of[-11500,-9800,-8200,-4800,-3600,2200]){const[,zl]=taLine(vx);const vz=zl+(vx%3?-380:420);if(!okPlace(vx,vz,40))continue;
    for(let k=0;k<24;k++){const a=R()*6.28,r=20+R()*90,x=vx+Math.cos(a)*r,z=vz+Math.sin(a)*r;if(!okPlace(x,z,7))continue;const y=heightAt(x,z),RR=eul([0,R()*.5,0]);
      g.box(9,5,7,{c:[0xe0d4b8,0xd8c8a4,0xcbb894,0xe8dcc4][R()*4|0],r:.85,mode:7,R:RR,at:[x,y+2.3,z]});g.add(roofP(),{c:[0xa8502e,0x9a4a32,0x8a5a3a,0x6a5a52][R()*4|0],r:.75,mode:8,s:[10,3,8],R:RR,at:[x,y+4.8,z]});occupied.push([x,z,7])}
    const y=heightAt(vx,vz);g.box(10,9,22,{c:0xd8c8a4,r:.85,mode:7,at:[vx,y+4.5,vz]});g.add(roofP(),{c:0x5a5e64,r:.7,mode:8,s:[11,4,23],at:[vx,y+9,vz]});
    g.box(6,20,6,{c:0xd8c8a4,r:.85,mode:7,at:[vx,y+10,vz-13]});g.add(roofP(),{c:0x5a5e64,r:.7,mode:8,s:[6.4,7,6.4],at:[vx,y+20,vz-13]});occupied.push([vx,vz,20])}
  // wind turbines along a ridge
  for(let k=0;k<9;k++){const x=-10600+k*330,z=-900-(k%2)*120;if(!okPlace(x,z,8))continue;const y=heightAt(x,z);g.cyl(1.6,2.4,80,12,{c:0xf2f3f1,r:.4,at:[x,y+40,z]});g.box(2.6,2.6,7,{c:0xf2f3f1,r:.4,at:[x,y+81,z+1]});
    const ph=R()*2;for(let b=0;b<3;b++){const a=ph+b*2.094;g.box(.6,38,1.6,{c:0xf2f3f1,r:.4,rot:[0,0,a],at:[x+Math.sin(a)*-19,y+81+Math.cos(a)*19,z-2.8]})}occupied.push([x,z,8])}
  addStatic(fg.mesh({cast:false}));addStatic(g.mesh())}

/* ---------- the Alps: Chambéry and Albertville, chalets up the valley ---------- */
function taAlpsTowns(R){const g=new GB();const T=s=>{const t=TR.T[sI(s)];return Math.atan2(t[0],t[2])};
  for(const st of STN)if(!st.br&&(st.name==='Chambéry'||st.name==='Albertville')){const avoid=[];for(let s=st.s-600;s<st.s+600;s+=30)for(const lat of[-6,10]){const F=frS(s,lat,0);avoid.push([F.at[0],F.at[2],26])}
    for(const lat of[-200,220]){const F=frS(st.s,lat,0);taHaussmann(F.at,st.name==='Chambéry'?260:190,T(st.s),4)}}
  // chalets: dark timber upper storey over white walls, broad low roofs, in clusters on the valley floor and slopes
  for(let k=0;k<70;k++){const s=SITES.taSp+2000+R()*(TR.L-SITES.taSp-2200),lat=(R()<.5?-1:1)*(60+R()*420);const F=frS(s,lat,0);const x=F.at[0],z=F.at[2];if(!okPlace(x,z,9))continue;
    const y=heightAt(x,z);if(Math.abs(y-trackAt(s)[1])>140)continue;const RR=eul([0,R()*.6,0]);
    g.box(10,3.2,9,{c:0xece6da,r:.85,mode:7,R:RR,at:[x,y+1.4,z]});g.box(10.2,3,9.2,{c:0x6a4a32,r:.85,mode:2,R:RR,at:[x,y+4.4,z]});g.add(roofP(),{c:0x4a4e56,r:.7,mode:8,s:[13,2.6,12],R:RR,at:[x,y+5.9,z]});
    g.box(10.6,.25,1.4,{c:0x6a4a32,r:.8,R:RR,at:[x,y+3.1,z+5]});occupied.push([x,z,9])}
  addStatic(g.mesh())}

/* ---------- Bourg-Saint-Maurice: the funicular up to Les Arcs, a chairlift, ski slopes above the town ---------- */
function taBSM(st,R){const g=new GB();const T=TR.T[sI(st.s)],yaw=Math.atan2(T[0],T[2]);const avoid=[];for(let s=st.s-400;s<TR.L;s+=30)for(const lat of[-6,10]){const F=frS(s,lat,0);avoid.push([F.at[0],F.at[2],24])}
  {const F=frS(st.s,-150,0);taHaussmann(F.at,150,yaw,3)}
  // the funicular: its station by the railway, the track climbing straight up the mountainside
  const a=onGround(frS(st.s+40,40,0)).at,ang=yaw+PI/2+.2;const dir=[Math.sin(ang),0,Math.cos(ang)];let prev=null;
  for(let d=0;d<1600;d+=20){const x=a[0]+dir[0]*d,z=a[2]+dir[2]*d,y=heightAt(x,z)+.8;if(prev)g.seg(prev,[x,y,z],.9,{c:0x8a8680,r:.8});prev=[x,y,z];occupied.push([x,z,6])}
  g.box(14,8,20,{c:0xe8e2d4,r:.6,R:eul([0,ang,0]),at:[a[0],a[1]+4,a[2]]});g.box(3,3.2,12,{c:0xd8302a,r:.4,m:.2,R:eul([0,ang,0]),at:[a[0]+dir[0]*300,heightAt(a[0]+dir[0]*300,a[2]+dir[2]*300)+2.6,a[2]+dir[2]*300]});
  // a chairlift up a slope, pylons and cable
  {const b=onGround(frS(st.s-300,-500,0)).at;const d2=[Math.sin(yaw-PI/2),0,Math.cos(yaw-PI/2)];let pv=null;for(let d=0;d<1400;d+=140){const x=b[0]+d2[0]*d,z=b[2]+d2[2]*d,y=heightAt(x,z);
      g.cyl(.4,.5,12,8,{c:0x7a7e84,m:.5,at:[x,y+6,z]});g.box(4,.4,.4,{c:0x7a7e84,m:.5,rot:[0,yaw,0],at:[x,y+12,z]});const tp=[x,y+12,z];if(pv)g.seg(pv,tp,.05,{c:0x2a2a2a});pv=tp;occupied.push([x,z,4])}}
  addStatic(g.mesh())}

/* ---------- beyond: Mont Blanc and the high Alps east, the Eiffel Tower and La Défense behind Paris ---------- */
function taFar(){const g=new GB();
  {const cx=26000,cz=-6000,N=60,M=30,p=[],c=[],i=[];for(let a=0;a<=M;a++)for(let k=0;k<=N;k++){const u=k/N*2-1,v=a/M*2-1;const r=Math.hypot(u,v*1.4);const h=Math.max(0,4200*(1-r)*(.75+.25*fbm(u*3,v*3,3,311)));
      p.push(cx+u*9000,h-200,cz+v*9000);c.push(...lin(h>2000?0xf4f6f8:h>1200?0xdde4ea:0x6a7078))}
    for(let a=0;a<M;a++)for(let k=0;k<N;k++){const q=a*(N+1)+k;i.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}g.add({p,n:computeNormals(p,i),c,i},{r:.9})}
  {const x=-19500,z=-1200,y=30;const leg=(sx,sz)=>{for(let k=0;k<10;k++){const t=k/10,t2=(k+1)/10;const w=a=>62*(1-a)**2.2+3;g.seg([x+sx*w(t),y+t*300,z+sz*w(t)],[x+sx*w(t2),y+t2*300,z+sz*w(t2)],2.2-1.8*t,{c:0x7a5a3a,r:.6,m:.3})}};
    for(const sx of[-1,1])for(const sz of[-1,1])leg(sx,sz);for(const[h,w]of[[57,46],[115,22],[276,6]])g.box(w,4,w,{c:0x7a5a3a,r:.6,m:.3,at:[x,y+h,z]});g.seg([x,y+290,z],[x,y+320,z],.8,{c:0x7a5a3a})}
  for(const[dx,dz,h,w]of[[0,0,180,46],[80,40,160,40],[-60,60,200,36],[40,-80,140,44],[-110,-30,120,38]])g.box(w,h,w,{c:0x7d97a8,r:.16,m:.4,mode:9,at:[-22500+dx,h/2+30,-2600+dz]});
  const m=g.mesh({cast:false});m.far=true;addStatic(m)}
