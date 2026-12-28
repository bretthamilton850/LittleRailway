'use strict';
/* ---------- the Rocky Mountaineer: Vancouver to Banff in two days, by daylight ----------
   Out of Vancouver beside Burrard Inlet, up the Fraser Canyon past Hell's Gate, over the river on a steel arch into the dry
   Thompson country, a night in Kamloops; next day past Craigellachie, where the last spike was driven, through the snow
   shed and round the Spiral Tunnel (the line turns inside the mountain and comes out over itself, climbing twenty metres),
   Lake Louise and its hotel, Morant's Curve on the Bow River, Castle Mountain, and Banff. x runs east along the line, z
   south. A turntable at each end. The guests sleep in Kamloops: the clock runs through the night while the train stands
   there (daycycle.gd SLEEP). */
/* The numbers in this file are the plan's; RMW draws the country between the stations out to half as long again and leaves the
   cities, the bridge, the spiral, the lake and the curve as they are: rmX(u) is where the plan's x stands in the world, rmU(x)
   the way back (the middle leg is drawn out more, to make up for the spiral, which stays as it is). The ground's shape (rmR, rmLand) is in the plan's x. Vancouver has not moved */
const RMW=jStretch([-3490,-900,1980,3490],[1.5,1.685,1.51],[[-4800,-2960],[-2560,-2330],[-2040,-1620],[-1160,-600],[100,200],[380,1190],[1640,2230],[2400,2660],[3200,4800]]),rmX=RMW.X,rmU=RMW.U;
const RM_C=[rmX(900),170],RM_R=150;   // the spiral: its middle and radius
const RM_PTS=RMW.pts([[-3750,10,0],[-3490,10,0],[-3230,10,0],[-2980,14,30],[-2700,26,70],[-2450,34,30],[-2200,40,-30],[-1950,44,0],[-1700,46,30],[-1430,44,16],[-1160,42,0],[-900,42,0],[-640,42,0],[-380,47,-30],[-100,56,-60],[200,68,-20],[460,80,20],[700,91,20],
  ...[0,30,60,90,120,150,180,210,240,270,300].map((a,k)=>[900+150*Math.sin(a*Math.PI/180),97+k*2.0,170-150*Math.cos(a*Math.PI/180)]),[813,120,20],[856,122,-54],[930,125,-126],[1050,129,-170],[1220,134,-170],[1420,140,-120],[1610,145,-40],[1770,146,0],[1980,146,0],[2190,146,0],[2380,145,40],[2560,143,92],[2740,142,60],[2900,141,0],[3070,141,-18],[3230,141,0],[3490,141,0],[3750,141,0]],30);
const rmR=(x,a,b,e=90)=>sstep(a-e,a+e,x)*(1-sstep(b-e,b+e,x));
/* the river: right of the line in the canyon, under it at the arch, left of it past Kamloops */
const rmRiver=x=>lerp(88,-215,sstep(-1960,-1690,x))+10*Math.sin(x/130);
const rmRiverW=x=>lerp(26,58,sstep(-1700,-1100,x));
const rmBow=s=>[52+10*Math.sin(s/70),13];                     // the Bow beside Morant's Curve: its distance right of the line, half width
let RM_BOW=null;
function rmGround(X,z){const[a,b,t]=RMW.N(X),x=rmU(X);return t<=0?rmLand(X,x,X-a,z):t>=1?rmLand(X,x,X-b,z):lerp(rmLand(X,x,X-a,z),rmLand(X,x,X-b,z),t)}
function rmLand(X,x,xn,z){const L=jLine(X,z),d=L.d,lat=L.lat;const van=1-sstep(-3260,-2960,x),can=rmR(x,-2960,-1800),dry=rmR(x,-1860,-330,130),pk=sstep(250,900,x),mid=clamp(1-van-can-dry-pk,0,1);let h=L.y-1.4;const n=fbm(xn/260,z/260,4,601),n2=fbm(xn/70,z/70,3,602);const zl=z;
  const lift=(a,b,H)=>sstep(a,b,d)*H;
  h+=van*(fbm(xn/200,z/200,2,603)*2)+can*(lift(18,420,250)*(.75+.5*n)+n2*7*sstep(16,60,d))+dry*(lift(60,620,110)*(.55+.9*n)+n2*3*sstep(20,90,d))+mid*(lift(40,520,190)*(.7+.6*n)+n2*5*sstep(20,80,d))
    +pk*(lift(44+230*sstep(3020,3260,x),680+260*sstep(3020,3260,x),430)*(.62+.75*Math.abs(fbm(xn/300,z/300,4,604))+.3*n)+n2*8*sstep(24,90,d));
  if(x<-280){const r=lat-rmRiver(x),w=rmRiverW(x);const a=Math.abs(r);h=lerp(h,Math.min(h,6+a*(can>.4?.75:.28)),(1-sstep(w+8,w+(can>.4?56:130),a))*(1-van)*(1-sstep(-520,-300,x)));h=lerp(h,-7,(1-sstep(w*.8,w*1.15,a))*sstep(-3020,-2900,x)*(1-sstep(-470,-330,x)))}
  if(van>0){h=lerp(h,-9,van*sstep(-520,-600,z)*(1-sstep(-820,-900,z)*0));if(z<-860)h=lerp(h,lerp(-9,330*(.7+.6*n),sstep(-880,-1160,z)),van)}
  /* the mountain the spiral turns in: high over the south side, open at the crossing */
  {const r=Math.hypot(X-RM_C[0],z-RM_C[1]-30);if(r<420){const m=128+95*Math.exp(-((r/170)**2))+n2*8;h=lerp(h,Math.max(h,m),(1-sstep(250,420,r))*sstep(34,74,z))}
    if(x>640&&x<1000&&z<74&&z>-70){const lo=97-1.6-(900-x)*.028;h=lerp(h,lo,(1-sstep(24,60,Math.abs(z-20)))*(1-sstep(930,985,x)))}}
  /* the lake at Lake Louise and the glacier wall behind it */
  {const q=MLAKE.q(X,z);if(q<2.6){const bed=MLAKE.y-1.2-9*Math.max(0,1-q*q),rim=MLAKE.y+1.2+Math.max(0,q-1)*14;h=q<1?lerp(bed,rim,sstep(.8,1.02,q)):lerp(Math.max(rim,Math.min(h,rim+3)),h,sstep(1.5,2.6,q))}
    if(z<-300)h+=300*Math.exp(-(((x-1980)/330)**2+((z+760)/230)**2))-120*Math.exp(-(((x-1990)/70)**2+((z+430)/190)**2))}
  /* Castle Mountain: terraces of cliff, a flat battlemented top */
  {const q=Math.max(Math.abs(x-2850)/330,Math.abs(z+640)/170);if(q<1.35){const t=(1-sstep(.62,.8,q))*150+(1-sstep(.86,1.05,q))*130+(1-sstep(1.05,1.35,q))*70;h=Math.max(h,141+t+n2*9)}}
  if(x>2230&&x<3080&&lat>0){const[c,w]=rmBow(L.s),a=Math.abs(lat-c),k=rmR(x,2320,3000,50);h=lerp(h,Math.min(h,L.y-5.2+Math.max(0,a-w)*.3),k*(1-sstep(w+6,w+44,a)));h=lerp(h,L.y-9,k*(1-sstep(w*.7,w*1.1,a)))}
  return h}
SCENES.mountain=sceneRockies;
function sceneRockies(){MLAKE.x=rmX(1980);MLAKE.z=-158;MLAKE.a=185;MLAKE.b=88;MLAKE.y=141.5;
  const L=platLen('mountain'),fl=[[-14,20],[16,20]],sg={sign:'#1f3f66',signText:'#ffffff'};
  const city=(x,z)=>1-sstep(300,560,Math.hypot((x+3520)*.75,z)),kam=(x,z)=>1-sstep(140,330,Math.hypot(x-rmX(-900),z-60)),dry=x=>rmR(rmU(x),-2050,-330,170);
  return{id:'mountain',closed:false,cell:20,margin:1080,flatW:32,water:0,water3:0x1a4a56,wshallow:0x4f8f90,grass:true,ttR:17.6,rockK:.85,bridgeCol:0x4a4f54,
  sky:{top:0x3e78c4,hor:0xd2e2f0,sun:[-.4,.62,.5],sunC:0xfff3e4,gnd:0x7a8a70,cloud:.55,exp:.82,fog:1/3000},
  g:{snowL:262,sandL:-999},tp:{grassA:0x34552a,grassB:0x5f7c38,dry:0x8e8a58,rock:0x77716a,snow:0xe2e8f0,sand:0x857a50,grav:0x8a8276},
  pts:RM_PTS.map(p=>p.slice()),flatStations:true,nat:rmGround,
  sandF(x,z,h,nz){return clamp(dry(x)*(.4+nz*.3),0,.66)},paveF(x,z){return Math.max(.5*city(x,z),.4*kam(x,z))},grassK(x,z){return(1-.7*city(x,z))*(1-.55*dry(x))*sstep(1,1.12,MLAKE.q(x,z))},
  post(x,z,h,d,k){  // where the line crosses over itself the ground belongs to the lower road
    if(Math.hypot(x-rmX(813),z-20)<46){const lo=97-1.55-(rmX(900)-x)*.028;h=Math.min(h,lo+Math.max(0,Math.abs(z-20)-13)*.8)}return applyFlatSpots(x,z,h)},
  flags(){ttFlags();const th=a=>{const p=[rmX(900)+150*Math.sin(a*PI/180),170-150*Math.cos(a*PI/180)];return nearestS(p[0],p[1])};const s0=th(20),s1=th(276);SITES.spiral=[s0,s1];flagRange(s0,s1,F_TUN);
    const x0=s1+48;let a=-1,b=-1;for(let s=s1;s<s1+260;s+=2){const p=trackAt(s);if(Math.abs(p[2]-20)<40){if(a<0)a=s;b=s}}SITES.over=[a,b];flagRange(a,b,F_BRIDGE|F_NOBRIDGE);
    a=b=-1;for(let s=0;s<TR.L;s+=2){const p=trackAt(s);if(p[0]>rmX(-2050)&&p[0]<rmX(-1600)&&rmGround(p[0],p[2])<p[1]-5){if(a<0)a=s;b=s}}SITES.cisco=[a-4,b+4];flagRange(a-4,b+4,F_BRIDGE|F_NOBRIDGE)},
  stations:[{name:'Vancouver',at:[-3490,0],len:L,style:'terminal',flat:[[-14,22],[16,24],[42,28]],people0:36},{name:'Kamloops',at:[rmX(-900),0],len:L,style:'country',...sg,flat:fl,people0:20},{name:'Lake Louise',at:[rmX(1980),0],len:L,style:'chalet',flat:[[-14,20],[16,20],[50,30]],people0:18},{name:'Banff',at:[rmX(3490),0],len:L,style:'chalet',flat:[[-14,20],[16,20],[50,30],[85,32],[118,28]],people0:26}],
  rocks:{n:3000,cols:[0x8d8c88,0x7a7a78,0x9c9a94,0x8a7a62],size:[.5,3.2],dens:(x,z,h)=>h<1||MLAKE.q(x,z)<1.08||city(x,z)>.2?0:.2+.8*Math.max(sstep(200,420,h),rmR(rmU(x),-2960,-1700))},
  trees:{n:35000,t:[['pine',.84],['round',.08],['bush',.08]],pick:(x,z,h,t)=>h>265?'snowpine':dry(x)>.5?(t==='pine'?'bush':t):x<-3000&&t==='pine'?'round':t,
    dens:(x,z,h,d)=>{if(h<1.5||h>430||MLAKE.q(x,z)<1.12)return 0;if(x>rmX(2230)&&x<rmX(3090)){const L=jLine(x,z),[c,w]=rmBow(L.s);if(Math.abs(L.lat-c)<w*1.4+5)return 0}const f=d<30?.04:1;const up=h<250?1:h<330?.4:.12;return f*up*(1-.92*city(x,z))*(1-.86*dry(x))*(1-.8*kam(x,z))*(.72+.28*sstep(-.2,.2,fbm(x/260,z/260,3,605)))}},
  decorate(R){SITES.tt=[buildTurntable(false),buildTurntable(true)];const v=STN[0],kl=STN[1],ll=STN[2],bf=STN[3];
    buildTerminal(v);buildCityLandmarks(R,v);buildDistrict(-3480,320,{radius:250,hmax:130,tree:'round',park:.05,dense:true});buildDistrict(-3300,-340,{radius:170,hmax:110,tree:'round',dense:true});addBoats(8,R,[-3900,-800,-3050,-620],0xf2f0e8);
    rmCanyon(R);rmKamloops(R,kl);rmSelkirks(R);buildChalet(ll);buildMountainLake(R,ll);rmBowValley(R);rmWilds(R);buildBanff(bf,R);
    jSights([['Hell\'s Gate','the Fraser squeezes through a gap thirty-five metres wide',rmX(-2440),jZ(rmX(-2440))],['Thompson River country','dry hills and sagebrush, in the shelter of the Coast Mountains',rmX(-1500),jZ(rmX(-1500))],['Craigellachie','the last spike of the Canadian Pacific was driven here in 1885',rmX(150),jZ(rmX(150))],
      ['Spiral Tunnel','the line turns right round inside the mountain, and comes out over itself',rmX(760),jZ(rmX(760)),[rmX(770),150,-90]],['Lake Louise','a glacier lake under the Victoria Glacier',rmX(1720),jZ(rmX(1720))],['Morant\'s Curve','the most photographed bend in the Rockies',rmX(2480),jZ(rmX(2480)),[rmX(2570),165,196]],['Castle Mountain','a wall of cliffs like a fortress',rmX(2800),jZ(rmX(2800))]])}}}
/* the Fraser Canyon: Hell's Gate's footbridge and red airtram, the road's galleries; the steel arch that takes us over */
function rmCanyon(R){const g=new GB();const at=(x,lat)=>{const F=frS(nearestS(x,jZ(x)),lat,0);return F.at};
  {const a=at(rmX(-2440),34),b=at(rmX(-2440),150);const ya=Math.max(heightAt(a[0],a[2]),16)+7,yb=Math.max(heightAt(b[0],b[2]),16)+9;const A=[a[0],ya,a[2]],B=[b[0],yb,b[2]];for(const s of[-1,1]){let p=null;for(let k=0;k<=14;k++){const u=k/14,q=[lerp(A[0],B[0],u)+s*1.4,lerp(ya,yb,u)-5*Math.sin(u*PI),lerp(A[2],B[2],u)];if(p)g.seg(p,q,.12,{c:0x2a2c2e,r:.5});p=q}}
    for(const u of[.3,.72]){const q=[lerp(A[0],B[0],u),lerp(ya,yb,u)-5*Math.sin(u*PI)-3.4,lerp(A[2],B[2],u)];g.box(4,3,6,{c:0xc8241c,r:.4,at:q});g.box(4.1,1.2,6.1,{c:0x24323c,r:.1,m:.4,at:[q[0],q[1]+.5,q[2]]});g.seg([q[0],q[1]+1.5,q[2]],[q[0],q[1]+3.4,q[2]],.2,{c:0x3a3c3e,r:.5})}
    for(const q of[A,B]){g.box(9,6,9,{c:0xc8b48a,r:.8,mode:2,at:[q[0],q[1]-4,q[2]]});g.box(10,.6,10,{c:0xa02a20,r:.6,at:[q[0],q[1]-.7,q[2]]});occupied.push([q[0],q[2],9])}
    const y=22,c=at(rmX(-2390),52),d=at(rmX(-2390),124);for(const s of[-1,1]){g.seg([c[0]+s,y,c[2]],[d[0]+s,y,d[2]],.3,{c:0x5a6064,r:.5,m:.5});for(const q of[c,d])g.box(.5,12,.5,{c:0x5a6064,r:.5,m:.5,at:[q[0]+s*1.4,y+3,q[2]]});let p=null;for(let k=0;k<=12;k++){const u=k/12,w=[lerp(c[0],d[0],u)+s*1.4,y+9-7.5*Math.sin(u*PI),lerp(c[2],d[2],u)];if(p)g.seg(p,w,.16,{c:0x5a6064,r:.5});p=w}}g.box(2,.2,Math.abs(d[2]-c[2]),{c:0x7a5a3a,r:.8,mode:2,at:[(c[0]+d[0])/2,y,(c[2]+d[2])/2]})}
  {const[s0,s1]=SITES.cisco,a=trackAt(s0),b=trackAt(s1),N=Math.round((s1-s0)/2);const IR={c:0x4e5458,r:.55,m:.45};for(let k=0;k<N;k++){const F=frS(s0+k*2+1,0,0),p=trackAt(s0+k*2+1);g.box(5,.9,2.06,{...IR,R:F.R,at:[p[0],p[1]-1.15,p[2]]});if(k%2===0)for(const lat of[-2.7,2.7]){const q=frS(s0+k*2+1,lat,.3);g.box(.12,1.4,.12,{...IR,R:q.R,at:q.at})}}for(const lat of[-2.7,2.7])for(let k=0;k<N;k+=4)g.seg(frS(s0+k*2,lat,1).at,frS(Math.min(s1,s0+k*2+8),lat,1).at,.12,IR);
    const m=[(a[0]+b[0])/2,(a[2]+b[2])/2],h=.36;const A=[lerp(m[0],a[0],h*2),lerp(m[1],a[2],h*2)],B=[lerp(m[0],b[0],h*2),lerp(m[1],b[2],h*2)];jArch(g,A,B,9,a[1]-14,a[1]-1.6,3,0x4e5458,{n:16,noDeck:true,depth:3.4});for(const q of[A,B]){const y=heightAt(q[0],q[1])-3;g.box(11,14,11,{c:0x9a948a,r:.92,mode:7,at:[q[0],Math.max(y,2)+3,q[1]]})}for(const u of[.06,.94]){const p=trackAt(lerp(s0,s1,u)),y=heightAt(p[0],p[2])-2,F=frS(lerp(s0,s1,u),0,0);if(p[1]-1.6-y>1)g.box(5,p[1]-1.6-y,3,{c:0x9a948a,r:.92,mode:7,R:F.R,at:[p[0],(p[1]-1.6+y)/2,p[2]]})}}
  addStatic(g.mesh())}
function rmKamloops(R,st){const g=new GB();buildTown(st.s+10,62,{spread:560,lat0:44,lat1:230,rightBias:.85,walls:[0xe8e0cc,0xc8b494,0x8c6654,0xd8d0bc,0x8a9a9a],roofs:[0x5a5d62,0x7a5a44,0x8a3a2a],w:8,h:4,hv:3});buildTrackside(st.s-150,st.s+150,{gap:46,hk:.5,towers:0});
  /* the hotel where the guests spend the night, its windows lit */
  {const F=onGround(frS(st.s-40,74,0),-.5),P=q=>placeIn(F,q);if(okPlace(F.at[0],F.at[2],16)||1){g.box(18,24,46,{c:0x8a6a56,r:.88,mode:9,R:F.R,at:P([0,12,0])});g.box(19,1.2,47,{c:0xe8dcc0,r:.8,R:F.R,at:P([0,24.4,0])});g.box(5,3.6,12,{c:0xe8dcc0,r:.8,R:F.R,at:P([11,1.8,0])});g.box(.4,2,16,{c:0xffd890,e:1.1,R:F.R,at:P([9.2,26.6,0])})}}
  /* hoodoos: pillars of silt with a cap stone, along the dry benches */
  for(let k=0;k<60;k++){const s=nearestS(rmX(-1650+R()*1300),0),F=onGround(frS(s,(R()<.5?-1:1)*(70+R()*190),0),-1);if(nearestTrack(F.at[0],F.at[2])[0]<44||!okPlace(F.at[0],F.at[2],4)||F.at[1]<14)continue;const h=6+R()*10;g.cyl(2.6,1.1,h,8,{c:0xc4a878,r:.95,mode:7,at:[F.at[0],F.at[1]+h/2,F.at[2]]});g.add(sphP(1.7,7,5),{c:0x8a7458,r:.95,s:[1,.5,1],at:[F.at[0],F.at[1]+h+.3,F.at[2]]})}
  addStatic(g.mesh())}
/* Craigellachie's cairn, the snow shed, the mouths of the Spiral Tunnel and the girder over the lower road */
function rmSelkirks(R){const g=new GB();{const F=onGround(frS(nearestS(rmX(150),jZ(rmX(150))),11,0),-.2),P=q=>placeIn(F,q);for(let k=0;k<6;k++)g.box(3.4-k*.4,.9,3.4-k*.4,{c:0x8c8274,r:.95,mode:7,R:F.R,at:P([0,.45+k*.9,0])});g.box(5,1.6,.2,{c:0x6a2a20,r:.7,R:mulR(F.R,eul([0,-PI/2,0])),at:P([2.4,2.2,5])});g.cyl(.05,.05,7,6,{c:0xe0e0dc,r:.4,at:P([0,3.5,-5])});g.box(.05,1.2,2.2,{c:0xc8202a,r:.6,R:F.R,at:P([0,6.2,-3.8])});occupied.push([F.at[0],F.at[2],7])}
  {const s0=nearestS(rmX(400),10),n=22,W={c:0x6a4c34,r:.88,mode:2};for(let k=0;k<n;k++){const s=s0+k*4;for(const lat of[-3.6,3.6]){const F=frS(s,lat,0);g.box(.45,6.4,.45,{...W,R:F.R,at:placeIn(F,[0,3,0])})}const F=frS(s+2,0,0);g.box(9.4,.35,4.05,{...W,c:0x5a4230,R:mulR(F.R,eul([0,0,.13])),at:placeIn(F,[0,6.6,0])});g.box(.25,5.4,4.05,{...W,R:F.R,at:placeIn(F,[3.8,2.7,0])});g.box(9.6,.5,4.05,{c:0xe8eef4,r:.85,R:mulR(F.R,eul([0,0,.13])),at:placeIn(F,[0,7,0])})}
    const F=frS(s0+44,0,0),T=TR.T[sI(s0+44)],u=Math.hypot(T[0],T[2]);(SITES.roofs=SITES.roofs||[]).push([F.at[0],F.at[2],T[0]/u,T[2]/u,46,4.4,trackAt(s0+44)[1]+7])}
  {const[a,b]=SITES.over,IR={c:0x3e4448,r:.55,m:.5};for(let s=a;s<b;s+=2){const F=frS(s+1,0,0),p=trackAt(s+1);g.box(4.6,.6,2.06,{...IR,R:F.R,at:[p[0],p[1]-1.0,p[2]]});for(const x of[-2.2,2.2]){g.box(.4,3,2.06,{...IR,R:F.R,at:placeIn(F,[x,-2.2,0])});if((s-a|0)%4===0)g.box(.12,1.3,.12,{...IR,R:F.R,at:placeIn(F,[x*1.1,.3,0])})}}
    for(const s of[a+3,b-3]){const p=trackAt(s),F=frS(s,0,0),y=heightAt(p[0],p[2])-3;g.box(6.4,p[1]-3.6-y,4,{c:0x9a948a,r:.92,mode:7,R:F.R,at:[p[0],(p[1]-3.6+y)/2,p[2]]})}}
  for(const[s,d]of[[SITES.spiral[0],-1],[SITES.spiral[1],1]]){const F=frS(s+d*1.5,0,0),S={c:0x8a857c,r:.93,mode:7};for(const x of[-6.4,6.4])g.box(3.6,11,2.4,{...S,R:F.R,at:placeIn(F,[x,4,0])});g.box(16.4,4.6,2.4,{...S,R:F.R,at:placeIn(F,[0,10.6,0])});g.box(17,.8,3,{...S,c:0xa8a298,R:F.R,at:placeIn(F,[0,13,0])})}
  addStatic(g.mesh())}
function rmBowValley(R){const g=new GB();/* the Bow, green with glacier flour, beside the curve */
  const w=new GB(),p=[],n=[],ix=[];let q=0;const s0=nearestS(rmX(2260),jZ(rmX(2260))),s1=nearestS(rmX(3060),jZ(rmX(3060)));for(let s=s0;s<=s1;s+=8){const[c,hw]=rmBow(s);for(const e of[-1.35,1.35]){const a=frS(s,c+e*hw,0).at;p.push(a[0],trackAt(s)[1]-6.1,a[2]);n.push(0,1,0)}if(q)ix.push(q*2-2,q*2-1,q*2,q*2-1,q*2+1,q*2);q++}
  {const b=ix.slice();const A=[p[0],p[2]],B=[p[3],p[5]],C=[p[6],p[8]];if((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0)for(let k=0;k<ix.length;k+=3)[ix[k+1],ix[k+2]]=[b[k+2],b[k+1]]}
  w.add({p,n,i:ix},{});addStatic(w.mesh({water:true,cast:false,col:lin(0x1f6f76),sh:lin(0x7fcac0)}));
  /* elk by the water, a photographers' lookout on the bank above the curve */
  for(let k=0;k<11;k++){const F=onGround(frS(nearestS(rmX(2480)+k*26,60),(k%3?24:30)+R()*6,0)),y=R()*6.28,P=jAt(F.at[0],F.at[2],y,.5),C={c:0x7a5638,r:.92,R:P.R};g.box(.7,.85,1.9,{...C,at:P(0,1.35,0)});g.box(.42,.9,.5,{c:0x4a3222,r:.92,R:P.R,at:P(0,1.9,1)});g.box(.3,.34,.7,{...C,at:P(0,2.3,1.4)});for(const a of[-.24,.24])for(const b of[-.7,.7])g.box(.14,1,.14,{c:0x4a3222,r:.9,R:P.R,at:P(a,.5,b)});if(k%2)for(const a of[-1,1]){g.seg(P(a*.1,2.45,1.2),P(a*.6,3.3,.9),.06,{c:0xc8b08a,r:.8});g.seg(P(a*.4,2.95,1),P(a*.35,3.4,1.4),.05,{c:0xc8b08a,r:.8})}}
  {const F=onGround(frS(nearestS(rmX(2560),92),-15,0));g.box(6,.4,10,{c:0x7a5a3a,r:.85,mode:2,R:F.R,at:placeIn(F,[0,.5,0])});for(let k=-4;k<=4;k+=2)g.box(.12,1.1,.12,{c:0x5a4028,r:.85,R:F.R,at:placeIn(F,[-2.9,1.2,k])});g.box(.1,.1,10,{c:0x5a4028,r:.85,R:F.R,at:placeIn(F,[-2.9,1.75,0])});for(let k=0;k<5;k++){const q=placeIn(F,[0,.7,-3.6+k*1.8]);(SC.walkers=SC.walkers||[]).push([q[0],q[1],q[2],Math.atan2(-F.R[0],-F.R[2])+PI])}occupied.push([F.at[0],F.at[2],8])}
  addStatic(g.mesh())}

/* the drawn-out country: log cabins and barns in the clearings, elk and bears, a waterfall now and then down the wall, a road */
function rmWilds(R){const g=new GB(),wt=[];let k=0;for(let x=rmX(-2900);x<rmX(3200);x+=230+R()*150){if(!RMW.out(x))continue;const s=nearestS(x,jZ(x));if(TR.flag[sI(s)]&(F_TUN|F_BRIDGE))continue;const e=R()<.5?-1:1,F=frS(s,e*(26+R()*20),0),a=F.at,q=k++%4;if(!okPlace(a[0],a[2],9)||heightAt(a[0],a[2])<4)continue;const Y=[[-6,-6],[6,-6],[-6,6],[6,6]].map(([p,r])=>heightAt(a[0]+p,a[2]+r));
    if(q===0&&Math.max(...Y)-Math.min(...Y)<4){const P=jAt(a[0],a[2],Math.atan2(F.R[6],F.R[8])+(e>0?PI/2:-PI/2),5),L={c:0x7a5638,r:.95,mode:2,R:P.R};g.box(9,5.4,7,{...L,at:P(0,1.6,0)});g.add(roofP(),{c:0x4a4e4a,r:.8,mode:8,s:[9,3.4,11],R:mulR(P.R,eul([0,PI/2,0])),at:P(0,4.2,0)});for(const w of[-2.6,2.6])g.box(1.3,1.2,.1,{c:0xffd890,e:.6,r:.2,R:P.R,at:P(w,2.6,-3.55)});g.box(1.2,2.2,.12,{c:0x4a3222,r:.9,R:P.R,at:P(0,1.9,-3.56)});g.box(1.1,7,1.1,{c:0x8c8274,r:.95,mode:7,R:P.R,at:P(4.9,3.2,1)});g.box(.3,.35,.3,{c:0xffe2a8,e:2,at:P(.95,3.1,-3.75)});for(let j=0;j<6;j++)g.cx(.3,2.4,{c:0x8a6242,r:.95,R:mulR(P.R,eul([0,0,PI/2])),at:P(-6.4,.3+(j/3|0)*.5,-1+(j%3)*.62)},8);occupied.push([a[0],a[2],9])}
    else if(q===1||q===3)for(let j=0;j<5;j++){const x1=a[0]+(R()-.5)*22,z1=a[2]+(R()-.5)*12;if(nearestTrack(x1,z1)[0]<11)continue;const P=jAt(x1,z1,R()*6.28,.5),B=q===3,C={c:B?0x2e2622:0x7a5638,r:.94,R:P.R};if(B&&j>2)break;g.add(sphP(1,8,6),{...C,s:B?[.48,.55,1]:[.4,.46,.95],at:P(0,B?.85:1.35,0)});g.add(sphP(B?.34:.24,7,5),{...C,at:P(0,B?1.1:2.2,B?1.15:1.4)});if(!B)g.seg(P(0,1.5,.8),P(0,2.15,1.3),.3,{c:0x4a3222,r:.94});for(const u of[-.24,.24])for(const v of[-.6,.6])g.box(B?.24:.13,B?.7:1,B?.24:.13,{...C,at:P(u,B?.3:.5,v)});if(!B&&j%2)for(const u of[-1,1]){g.seg(P(u*.1,2.4,1.3),P(u*.6,3.2,1),.06,{c:0xc8b08a});g.seg(P(u*.4,2.9,1.1),P(u*.35,3.3,1.5),.05,{c:0xc8b08a})}}
    else{/* a fall: a white ribbon laid down the steepest way from high on the wall */let p=frS(s,e*170,0).at,y=heightAt(p[0],p[2]);const foot=heightAt(...[0,2].map(i=>frS(s,e*60,0).at[i]));if(y-foot<38)continue;let pv=null;for(let j=0;j<=22;j++){const c=frS(s+4*Math.sin(j*.7),e*lerp(170,58,j/22),0).at,q1=[c[0],heightAt(c[0],c[2])+.6,c[2]];if(pv)g.seg(pv,q1,1.7+j*.05,{c:j%3?0xe4eef2:0xf6fafc,r:.35});pv=q1}for(let j=0;j<7;j++)g.add(sphP(1.2+R()*1.3,6,4),{c:0x7a7a78,r:.95,mode:7,s:[1,.6,1],at:[pv[0]+(R()-.5)*8,pv[1]-.4,pv[2]+(R()-.5)*8]})}}
  addStatic(g.mesh())}
