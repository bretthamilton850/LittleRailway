'use strict';
/* ---------- the Indian Pacific: Perth to Sydney, ocean to ocean ----------
   Four thousand kilometres squeezed into sixteen, in the order the real train meets them. Out of East Perth beside the
   Swan, up through the Darling Scarp into the Wheatbelt, Kalgoorlie (the Super Pit, the headframes, Hannan Street's
   pub balconies), the salmon-gum woodland, then dead straight and dead flat over the Nullarbor to Rawlinna, where dinner
   is laid out beside the train; the ghost town of Cook, the Flinders Ranges, vineyards, Adelaide, the Mount Lofty
   Ranges, Broken Hill under its Line of Lode, the Parkes radio telescope, the Blue Mountains (a sandstone viaduct, the
   Three Sisters, a tunnel) and Sydney, its real skyline round Central Station.
   Ranges stand between the cities so none can be seen from the next. x runs east along the line, z south. A turntable
   at each end (steam engines turn and run round, as on the Highlands line). The hours are daycycle.gd's TIMETABLE. */
/* The numbers in this file are the plan's; IPW draws the country between the stations out to twice its length and leaves the
   cities, the mountains' sights and Cook as they are: ipX(u) is where the plan's x stands in the world, ipU(x) the way back.
   ipR and the ground's shape are in the plan's x. Perth has not moved */
const IPW=jStretch([-3850,-2300,-950,950,2300,3850],2,[[-4600,-3200],[-2650,-2060],[-1220,-700],[-520,-330],[690,1240],[1900,2660],[2700,2800],[2840,3010],[3095,3240],[3330,3490],[3500,4700]]),ipX=IPW.X,ipU=IPW.U;
const IP_PTS=IPW.pts([[-4110,10,0],[-3850,10,0],[-3580,10,0],[-3400,12,14],[-3180,20,40],[-2980,31,20],[-2760,36,-15],[-2520,39,0],[-2300,40,0],[-2100,40,0],[-1880,38,0],
  [-1600,36,0],[-1250,36,0],[-950,36,0],[-600,36,0],[-250,36,0],[-40,36,-6],[180,37,-50],[380,33,-60],[620,22,-20],[780,16,0],[950,14,0],[1120,14,0],[1300,21,30],[1520,31,45],[1760,37,15],
  [2050,40,0],[2300,40,0],[2500,40,0],[2740,42,-10],[2920,44,-40],[3080,44,-50],[3240,41,-20],[3400,31,10],[3560,18,6],[3700,14,0],[3850,14,0],[4110,14,0]],u=>u>-1720&&u<-60?0:42);   // dead straight across the Nullarbor, easy curves elsewhere
const IP_VIA=ipX(2925);                     // the sandstone viaduct in the mountains
const IP_TUN=[ipX(3345),ipX(3475)];              // the last tunnel before Sydney
const IP_PIT=[ipX(-2380),-300,178];         // the Super Pit: x, z, radius
const IP_LODE=[ipX(2300),215];              // Broken Hill's Line of Lode (a long dark hill of mullock)
const IP_SIS=[[ipX(3150),112],[ipX(3176),122],[ipX(3200),130]];   // the Three Sisters
function ipLine(x){const P=IP_PTS;x=clamp(x,P[0][0],P[P.length-1][0]);let k=0;while(k<P.length-2&&x>P[k+1][0])k++;const t=(x-P[k][0])/(P[k+1][0]-P[k][0]);return[lerp(P[k][1],P[k+1][1],t),lerp(P[k][2],P[k+1][2],t)]}
/* how much x is inside the stretch a..b (soft edges) */
const ipR=(x,a,b,e=70)=>sstep(a-e,a+e,x)*(1-sstep(b-e,b+e,x));
const ipDesert=v=>{const x=ipU(v);return Math.max(ipR(x,-2540,60,110),ipR(x,1700,2800,130))};   // (these three take the world's x)
const ipNull=x=>ipR(ipU(x),-1700,-120,130);
const ipBlue=x=>ipR(ipU(x),2860,3500,60);
const ipSwanX=z=>-3478+46*Math.sin(z/260);
const ipLodeK=(x,z)=>(1-sstep(280,335,Math.abs(x-IP_LODE[0])))*(1-sstep(74,96,Math.abs(z-IP_LODE[1])));
/* the Swan: the river across the line, opening into Perth Water south of the city */
function ipSwan(x,z){const r=1-sstep(58,96,Math.abs(x-ipSwanX(z)));const w=1-sstep(.86,1.04,Math.hypot((x+3880)/480,(z-1010)/330));return Math.max(r,w)}
/* X the world's x, x the plan's, xn the x its noise is drawn at (a kept stretch keeps its own ground) */
function ipGround(X,z){const[a,b,t]=IPW.N(X),x=ipU(X);return t<=0?ipLand(X,x,X-a,z):t>=1?ipLand(X,x,X-b,z):lerp(ipLand(X,x,X-a,z),ipLand(X,x,X-b,z),t)}
function ipLand(X,x,xn,z){const[ty,zl]=ipLine(X);const dz=z-zl,d=Math.abs(dz),nu=ipNull(X),bl=ipBlue(X);
  let h=ty-1.4+(1-nu)*(fbm(xn/330,z/330,3,401)*7*sstep(40,240,d)+fbm(xn/80,z/80,2,402)*.8)+nu*fbm(xn/200,z/200,2,403)*.35;
  const ridge=(cx,w,H,n0,n1,seed)=>{const u=(x-cx+34*Math.sin(z/210+cx))/w;return H*Math.exp(-u*u)*sstep(n0,n1,d)*(.72+.5*fbm(xn/130,z/170,3,seed)+.28)};
  h+=ridge(-3010,120,78,34,250,411)+ridge(-2890,70,34,50,260,412);                       // the Darling Scarp
  h+=ridge(150,85,80,30,250,413)+ridge(330,75,64,34,260,414);                           // the Flinders Ranges: two long red ridges
  h+=(ridge(1370,95,84,34,240,415)+ridge(1490,80,52,44,250,416))*sstep(1210,1330,x);                         // Mount Lofty
  h+=ridge(1930,90,26,90,330,417);                                                       // the Barrier Ranges, low
  if(bl>0){   // the Blue Mountains: the line on the edge of the plateau, forest above it, the valley falling away below the cliffs
    const up=sstep(24,240,-dz)*(46+44*fbm(xn/240,z/240,3,421));const floor=6+fbm(xn/170,z/170,3,422)*5+3;
    const cliff=sstep(52,80,dz+9*fbm(xn/60,3,2,423)),far=sstep(560,660,dz+70*fbm(xn/200,7,2,424));
    let b=ty-1.4+up;if(dz>0)b=lerp(lerp(ty-1.4,floor,cliff),ty+22+30*fbm(xn/300,z/300,3,425),far);
    b=lerp(b,Math.min(b,ty-24+Math.max(0,-dz)*.12),1-sstep(34,66,Math.abs(X-IP_VIA)));     // the gully under the viaduct
    const tc=(IP_TUN[0]+IP_TUN[1])/2,tw=(IP_TUN[1]-IP_TUN[0])/2+45,u=Math.abs(X-tc)/tw;     // the spur the tunnel goes through
    if(u<1)b=Math.max(b,ty+44*Math.pow(Math.cos(u*PI/2),.9)*(.85+.3*fbm(xn/70,z/70,2,426))+6*u-6);
    h=lerp(h,b,bl)}
  if(x<-3150){const sw=ipSwan(x,z);h=lerp(lerp(h,8.4+fbm(xn/200,z/200,2,404)*.8,1-sstep(-3420,-3200,x)),-6,sw);
    const kp=Math.hypot((x+4420)/230,(z-560)/260);if(kp<1&&sw<.5)h+=26*Math.pow(1-kp*kp,1.3)}  // Kings Park's hill
  if(x>3480){h=lerp(h,ty-1.4+fbm(xn/300,z/300,2,405)*3,sstep(3480,3600,x));if(z<-700){const hd=harbourDepth(X,z);if(hd>-40)h=lerp(h,-14,sstep(-30,30,hd))}}
  return h}
SCENES.indianpacific=sceneIndianPacific;
function sceneIndianPacific(){SYD_AT=[ipX(3800),-40];
  const L=platLen('indianpacific'),sg={sign:'#1f3f7a',signText:'#ffffff'},end=[[-14,22],[16,24],[42,28]];
  const stations=[{name:'Perth',at:[ipX(-3850),0],len:L,style:'city',flat:end,people0:34},{name:'Kalgoorlie',at:[ipX(-2300),0],len:L,style:'country',people0:20},
    {name:'Rawlinna',at:[ipX(-950),0],len:L,style:'bare',people0:14},{name:'Adelaide',at:[ipX(950),0],len:L,style:'city',people0:28},
    {name:'Broken Hill',at:[ipX(2300),0],len:L,style:'country',people0:18},{name:'Sydney',at:[ipX(3850),0],len:L,style:'city',flat:end,people0:40}].map(s=>({...sg,...s}));
  const city=(x,z)=>Math.max(1-sstep(260,460,Math.hypot(x+4000,z-280)),1-sstep(180,380,Math.hypot(x-ipX(1000),z+330)),sstep(3500,3640,ipU(x))*(1-sstep(380,900,Math.hypot(x-ipX(3850),(z+400)*.7))));
  return{id:'indianpacific',closed:false,cell:20,margin:1150,flatW:32,water:0,water3:0x0f4260,wshallow:0x3a8a96,grass:true,ballast:0x8a7c6c,sleeper:0x8a8880,ttR:17.6,rockK:.8,bridgeCol:0x6a7278,
  extra:[[ipX(3850),-900],[-4000,250]],
  sky:{top:0x2f78cc,hor:0xd6dfe4,sun:[.4,.75,-.4],sunC:0xfff0d8,gnd:0x8a7050,cloud:.3,exp:.74,fog:1/2500},
  g:{snowL:-999,sandL:-999},tp:{grassA:0x55692f,grassB:0x857f40,dry:0xb09a55,rock:0x9a5c3a,snow:0xffffff,sand:0x865220,grav:0x8c8270},
  pts:IP_PTS.map(p=>p.slice()),flatStations:true,nat:ipGround,
  // red earth in the goldfields, the Flinders and round Broken Hill; the Nullarbor paler, limestone showing through (paveF)
  sandF(x,z,h,nz){const k=ipDesert(x),n=ipNull(x);const L=ipLodeK(x,z);return clamp((k*(.74-.42*n)+nz*.3*k)*(1-L),0,.95)},
  paveF(x,z){return Math.max(ipNull(x)*(.5+.3*fbm(x/60,z/60,3,431)),.42*city(x,z),.95*ipLodeK(x,z))},
  grassK(x,z){return(1-.8*ipDesert(x))*(1-.8*city(x,z))},
  post(x,z,h){const[px,pz,pr]=IP_PIT;const d=Math.hypot((x-px)/1.25,z-pz);if(d<pr+14)h=d<pr-24?1.6:lerp(Math.min(h,30),h,sstep(pr-4,pr+14,d));
    {const u=Math.abs(x-IP_LODE[0])/330,v=Math.abs(z-IP_LODE[1])/92;if(u<1&&v<1)h=Math.max(h,39+27*Math.min(1,1.9*(1-u))*Math.min(1,1.8*(1-v))+fbm(x/45,z/45,2,432)*4)}
    return applyFlatSpots(x,z,h)},
  flags(){ttFlags();
    const at=x=>nearestS(x,ipLine(x)[1]);flagRange(at(IP_TUN[0]),at(IP_TUN[1]),F_TUN);
    let a=-1,b=-1;for(let s=0;s<TR.L;s+=2){const p=trackAt(s);if(Math.abs(p[0]-IP_VIA)<75&&ipGround(p[0],p[2])<p[1]-5){if(a<0)a=s;b=s}}
    SITES.viaduct=[a-8,b+8];flagRange(a-8,b+8,F_BRIDGE|F_NOBRIDGE)},
  stations,
  rocks:{n:2900,cols:[0xa0603c,0x8a4a2c,0xb87a50,0xc09468],size:[.3,2.4],dens:(x,z,h)=>h<2||city(x,z)>.2?0:ipNull(x)>.5?.12:.25+.75*Math.max(ipR(ipU(x),40,440),ipBlue(x),ipR(ipU(x),1780,2100))},
  trees:{n:29000,t:[['gum',.62],['round',.2],['bush',.18]],
    pick:(x,z,h,t,R)=>ipNull(x)>.4?(R()<.75?'spin':'bush'):ipDesert(x)>.5?(R()<.5?'spin':R()<.55?'bush':'gum'):ipBlue(x)>.4&&t==='round'?'gum':t,
    dens(x,z,h,d){if(h<1.5)return 0;const[px,pz,pr]=IP_PIT;if(Math.hypot((x-px)/1.25,z-pz)<pr+12)return 0;if(Math.abs(x-IP_LODE[0])<330&&Math.abs(z-IP_LODE[1])<90)return .03;
      const f=d<34?.05:1,c=1-.9*city(x,z);if(ipNull(x)>.5)return f*.34;
      if(ipBlue(x)>.4)return f*1.0;if(ipR(ipU(x),-3160,-2830)>.5||ipR(ipU(x),1190,1530)>.5)return f*.95;       // jarrah forest, the Adelaide Hills
      if(ipR(ipU(x),-2060,-1720)>.4)return f*.8;                                                         // salmon gums
      if(ipR(ipU(x),-2830,-2560)>.5||ipR(ipU(x),480,760)>.5)return f*.1;return f*(ipDesert(x)>.5?.35:.28)*c}},
  decorate(R){SITES.tt=[buildTurntable(false),buildTurntable(true)];
    buildGlenfinnanViaduct(R,{c0:0xc89a66,c1:0xbd8d5a,cap:0xd8b07c});
    ipPerth(R);ipKalgoorlie(R);ipRawlinna(R);ipCook(R);ipAdelaide(R);ipBrokenHill(R);ipDish(R);ipMountains(R);ipSydney(R);ipFarms(R);ipOutback(R);ipLineside(R)}}}

/* a place in the world with its ground height: P(dx,dy,dz), turned by yaw */
function ipAt(x,z,yaw=0,y){const RR=eul([0,yaw,0]);const y0=y===undefined?heightAt(x,z):y;const P=(a,b,c)=>[x+RR[0]*a+RR[6]*c,y0+b,z+RR[2]*a+RR[8]*c];P.R=RR;P.F={at:[x,y0,z],R:RR};return P}
const ipLow=(x,z,r)=>Math.min(...[[-1,-1],[1,-1],[-1,1],[1,1],[0,0]].map(([a,b])=>heightAt(x+a*r,z+b*r)));
const ipTower=(g,x,z,w,h,d,c,o={})=>{const y=ipLow(x,z,Math.max(w,d)/2)-.5;g.box(w,h,d,{c,r:o.r??.16,m:o.m??.35,mode:9,at:[x,y+h/2,z]});g.box(w+.5,1.2,d+.5,{c:o.cap||0xc8ccd0,r:.6,at:[x,y+h+.5,z]});occupied.push([x,z,Math.max(w,d)*.72]);return y+h};
/* a two-storey outback hotel: brick or stone, wide posted verandah and balcony with iron lace, a parapet, an iron roof;
   it faces +z of its frame */
function ipPub(g,F,o={}){const P=lp=>placeIn(F,lp),R=F.R,w=o.w||18,d=o.d||13,c=o.c||0xa85a3c,tr=o.trim||0xf0e8d4,rl=o.rail||0x2f5a46;
  g.box(w,8.6,d,{c,r:.86,mode:4,R,at:P([0,3.8,0])});g.box(w+.3,1.5,.6,{c:tr,r:.8,R,at:P([0,8.7,d/2])});g.box(w*.34,1.5,.7,{c:tr,r:.8,R,at:P([0,9.9,d/2])});
  g.add(roofP(),{c:o.roof||0x9aa3a8,r:.5,m:.4,mode:11,s:[d+.4,2.6,w+.4],R:mulR(R,eul([0,PI/2,0])),at:P([0,7.9,-.6])});
  for(const y of[4.05,7.6])g.box(w+3,.18,3.6,{c:y<5?0x8a6a4a:(o.roof||0x9aa3a8),r:.6,mode:y<5?2:11,R:y<5?R:mulR(R,eul([.13,0,0])),at:P([0,y,d/2+1.8])});
  for(let k=0;k<=Math.round(w/3);k++){const x=-w/2-1.2+(w+2.4)*k/Math.round(w/3);g.box(.16,7.6,.16,{c:tr,r:.6,R,at:P([x,3.8,d/2+3.4])})}
  g.box(w+2.6,.85,.07,{c:rl,r:.6,mode:6,R,at:P([0,4.65,d/2+3.4])});for(const y of[3.6,7.1])g.box(w+2.6,.45,.07,{c:tr,r:.6,mode:6,R,at:P([0,y,d/2+3.4])});
  for(let x=-w/2+1.6;x<w/2-1;x+=2.7)for(const y of[1.7,5.7]){g.add(quadP(1.5,2.3),{c:tr,r:.6,R,at:P([x,y,d/2+.03])});g.add(quadP(1.15,1.95),{c:0xffd890,r:.3,e:.12,R,at:P([x,y,d/2+.05])})}
  if(o.tower){const x=w/2-2.4;g.box(4.4,14,4.4,{c,r:.86,mode:4,R,at:P([x,6.6,d/2-2])});g.box(5,.5,5,{c:tr,r:.8,R,at:P([x,13.7,d/2-2])});g.cyl(3.5,.2,4.6,4,{c:o.roof||0x7a3a2e,r:.5,m:.3,R:mulR(R,eul([0,PI/4,0])),at:P([x,16.2,d/2-2])})}
  occupied.push([F.at[0],F.at[2],w*.6])}
/* a mine's headframe: a lattice tower, two back legs, the winding wheels on top */
function ipHeadframe(g,x,z,h,yaw=0){const P=ipAt(x,z,yaw),C={c:0x6d7276,r:.6,m:.5};lattice(g,P(0,0,0),h,3.4,C);
  for(const s of[-1,1])g.seg(P(s*3,0,h*.62),P(s*1,h*.94,.6),.5,C);for(const s of[-1,1])g.seg(P(s*3,h*.02,h*.6),P(-s*1.6,h*.6,h*.2),.18,C);
  g.box(5.2,.5,5.2,{c:0x5c6064,r:.7,m:.4,R:P.R,at:P(0,h,0)});for(const s of[-1,1]){g.add(torP(2.1,.16,20,5),{c:0x3a3e42,r:.5,m:.6,R:mulR(P.R,eul([0,0,PI/2])),at:P(s*1.1,h+2.4,0)});for(let k=0;k<4;k++){const a=k*PI/4;g.seg(P(s*1.1,h+2.4+Math.sin(a)*2,Math.cos(a)*2),P(s*1.1,h+2.4-Math.sin(a)*2,-Math.cos(a)*2),.08,C)}}
  g.box(.5,.5,.5,{c:0xff3020,e:1.4,at:P(0,h+4.9,0)});g.box(9,6,14,{c:0x9aa1a6,r:.6,m:.3,mode:11,R:P.R,at:P(0,2.6,h*.62+9)});g.add(roofP(),{c:0x8a4a34,r:.6,m:.3,mode:11,s:[9.8,2.4,14.6],R:P.R,at:P(0,5.6,h*.62+9)});occupied.push([x,z,10])}
/* a windpump (the Southern Cross on every station) and its tank */
function ipWindpump(g,x,z,yaw=.6){const P=ipAt(x,z,yaw),C={c:0x9aa0a6,r:.5,m:.5};for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])g.seg(P(a*1.5,0,b*1.5),P(a*.2,10,b*.2),.12,C);for(const y of[3,6])for(const[a,b,c,d]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){const k=1.5-1.3*y/10;g.seg(P(a*k,y,b*k),P(c*k,y,d*k),.07,C)}
  for(let k=0;k<16;k++){const a=k/16*6.283;g.seg(P(Math.cos(a)*.5,10.4+Math.sin(a)*.5,.7),P(Math.cos(a)*2.3,10.4+Math.sin(a)*2.3,.7),.3,{c:0xc4c9cc,r:.4,m:.5})}g.seg(P(0,10.4,.7),P(0,10.4,-2.6),.08,C);g.box(.06,1.3,1.6,{c:0xb03a2a,r:.5,R:P.R,at:P(0,10.5,-3)});
  g.cyl(3.2,3.2,2.2,18,{c:0xa8adb0,r:.5,m:.5,mode:11,at:P(6.5,1,0)});occupied.push([x,z,9])}
/* animals: a kangaroo, a camel, a sheep; small boxes and balls, good at the distance they are seen from */
function ipRoo(g,x,z,yaw){const P=ipAt(x,z,yaw),C={c:0x9a6240,r:.9,R:P.R};g.add(sphP(1,8,6),{...C,s:[.27,.55,.36],at:P(0,.85,0)});g.add(sphP(1,7,5),{...C,s:[.14,.2,.24],at:P(0,1.55,.2)});for(const s of[-1,1]){g.seg(P(s*.07,1.66,.12),P(s*.13,1.95,.08),.07,C);g.seg(P(s*.2,.5,.05),P(s*.22,.06,.1),.15,C);g.box(.1,.08,.5,{...C,at:P(s*.22,.04,.25)});g.seg(P(s*.16,1.1,.25),P(s*.12,.8,.45),.07,C)}g.seg(P(0,.5,-.25),P(0,.06,-1.05),.13,C)}
function ipCamel(g,x,z,yaw){const P=ipAt(x,z,yaw),C={c:0xb88a56,r:.92,R:P.R};g.add(sphP(1,9,6),{...C,s:[.5,.55,1.1],at:P(0,1.65,0)});g.add(sphP(1,8,6),{...C,s:[.33,.42,.42],at:P(0,2.2,-.05)});for(const a of[-.28,.28])for(const b of[-.75,.75])g.seg(P(a,1.4,b),P(a,0,b),.17,C);
  g.seg(P(0,1.75,.95),P(0,1.75,1.5),.3,C);g.seg(P(0,1.72,1.5),P(0,2.55,1.8),.24,C);g.box(.24,.26,.6,{...C,at:P(0,2.6,2.05)})}
function ipSheep(g,x,z,yaw){const P=ipAt(x,z,yaw);g.add(sphP(1,7,5),{c:0xe4dcc8,r:.95,s:[.32,.34,.55],R:P.R,at:P(0,.62,0)});g.box(.2,.24,.3,{c:0x4a3e34,r:.9,R:P.R,at:P(0,.8,.6)});for(const a of[-.16,.16])for(const b of[-.3,.3])g.box(.08,.4,.08,{c:0x4a3e34,r:.9,R:P.R,at:P(a,.2,b)})}
/* an oval stadium: concourse, seating bowl, the playing field, a roof ring on ribs */
function ipStadium(g,x,z,a,b,h,o){const y=ipLow(x,z,a*.7)-.3,S=[1,1,b/a];g.cyl(a,a*1.04,h*.72,40,{c:o.wall,r:.5,m:.3,mode:6,s:S,at:[x,y+h*.36,z]});g.cyl(a*.97,a*.97,.5,40,{c:0x4e7a34,r:.95,s:S,at:[x,y+h*.72,z]});
  const N=40;for(let k=0;k<N;k++){const u=k/N*6.283,v=(k+1)/N*6.283;const q=(t,r,yy)=>[x+Math.cos(t)*a*r,y+yy,z+Math.sin(t)*b*r];const p=[],i=[0,1,2,0,2,3];
    for(const[r0,y0,r1,y1,c]of[[.74,h*.74,1.0,h*.98,o.seat],[.8,h*1.16,1.06,h*1.0,o.roof]]){const pp=[...q(u,r0,y0),...q(v,r0,y0),...q(v,r1,y1),...q(u,r1,y1)];const up=[0,2,1,0,3,2];g.add({p:pp,n:computeNormals(pp,up),i:up},{c,r:.6});const dn=[0,1,2,0,2,3];g.add({p:pp,n:computeNormals(pp,dn),i:dn},{c,r:.6})}
    if(k%2===0)g.seg(q(u,1.02,0),q(u,1.07,h),.7,{c:o.rib,r:.5,m:.4});if(k%5===0)g.box(1.6,.8,1.6,{c:0xfff6dc,e:1.2,at:q(u,.82,h*1.17)})}
  g.cyl(a*.7,a*.7,.3,40,{c:0x5c9a3c,r:.95,s:S,at:[x,y+h*.74,z]});occupied.push([x,z,a+6])}

/* ---------- Perth: the towers of St Georges Terrace above Perth Water, the Bell Tower, the stadium over the river ---------- */
function ipPerth(R){const g=new GB();const HS=.6,out=[];const T=(x,z,w,h,d,c,o)=>{const t=ipTower(g,x,z,w,h*HS,d,c,o);out.push([x,z,Math.max(w,d)*.75]);return t};
  let t=T(-4030,330,26,249,26,0x9fb2c0);g.box(14,14,14,{c:0xb8c8d2,r:.2,m:.3,mode:9,at:[-4030,t+7,330]});g.cyl(.7,.2,26,8,{c:0xe0e0dc,r:.4,m:.5,at:[-4030,t+27,330]});                 // Central Park
  t=T(-3965,355,25,190,25,0x54707f);for(const[a,b]of[[-1,-1],[1,1]])g.seg([-3965+a*12,t,355+b*12],[-3965,t+20,355],1.4,{c:0xc8a878,r:.4,m:.4});                                             // 108 St Georges Terrace
  T(-4095,350,30,234,24,0x3f5f7a);T(-4150,320,22,163,40,0x8a9aa6);T(-3905,335,22,146,22,0x9a8878,{r:.5,m:.1});T(-3990,415,34,60,16,0xe4e0d4,{r:.5,m:.1});T(-4075,425,24,120,20,0x6c8fa2);T(-4170,400,20,110,20,0xb8b2a4,{r:.5,m:.1});
  {const x=-3950,z=640,y=Math.max(2.5,heightAt(x,z));g.cyl(9,10,3,20,{c:0xc8b48a,r:.8,mode:3,at:[x,y+1,z]});g.cyl(3.4,2.6,24,12,{c:0x8fb8bc,r:.1,m:.5,mode:9,at:[x,y+13,z]});g.cyl(1.6,.1,26,8,{c:0xb8c4c8,r:.3,m:.7,at:[x,y+38,z]});   // the Bell Tower between its copper sails
    for(const s of[-1,1])for(let k=0;k<7;k++){const a=k/7,b=(k+1)/7;g.seg([x+s*(10-6*a*a),y+3+20*a,z-3+a*3],[x+s*(10-6*b*b),y+3+20*b,z-3+b*3],3.6-2.6*a,{c:0x4f8a72,r:.5,m:.3})}occupied.push([x,z,13])}
  ipStadium(g,-3265,265,74,62,26,{wall:0x7a5a40,seat:0x3a4a5a,roof:0xe8eaec,rib:0xb08050});
  addStatic(g.mesh());
  buildDistrict(-4010,350,{radius:280,hmax:62,avoid:out,yaw:.02,tree:'round',park:.08,dense:true});
  buildDistrict(-3990,-250,{radius:170,hmax:34,yaw:.02,towers:.2,tree:'gum',park:.1});buildSuburb(-3690,-260,{radius:150});buildSuburb(-3640,250,{radius:120});buildSuburb(-3290,-210,{radius:140});
  buildTrackside(20,420,{gap:44,hk:.8,towers:.4});buildSuburb(-3560,-420,{radius:130});
  addBoats(9,R,[-4150,760,-3650,1100],0xf4f2ec)}

/* ---------- Kalgoorlie: the Super Pit, headframes, and Hannan Street's gold-rush hotels ---------- */
function ipKalgoorlie(R){const g=new GB(),rd=new GB();const st=STN[1],x0=ipX(-2300);
  // Hannan Street, along the station side
  const sz=122;for(let x=x0-230;x<x0+230;x+=10)rd.box(10.3,.8,17,{c:0x4e4a46,r:.88,mode:5,at:[x+5,heightAt(x+5,sz)-.3,sz]});
  const pc=[[0xa85a3c,0xf0e8d4,0x2f5a46],[0xe6d2a4,0x7a3a2e,0x7a3a2e],[0xb86a48,0xf4f0e4,0x2a4a6a],[0xd8b888,0xf4f0e4,0x5a2a22]];let q=0;
  for(const side of[-1,1])for(let x=x0-205;x<x0+215;x+=27){q++;if(side<0&&Math.abs(x-x0)<30)continue;const c=pc[(q*3+(side>0?1:0))%4];const F=ipAt(x,sz+side*19,side>0?PI:0).F;if(!okPlace(F.at[0],F.at[2],9))continue;ipPub(g,F,{w:17+R()*5,c:c[0],trim:c[1],rail:c[2],tower:q%5===2,roof:q%3?0x9aa3a8:0x8a3a2a})}
  {const P=ipAt(x0+4,sz+24,0);g.box(20,11,14,{c:0xe8dcc0,r:.8,mode:4,at:P(0,5,0)});g.box(6,22,6,{c:0xe8dcc0,r:.8,mode:4,at:P(0,11,-6)});g.cyl(3.6,.4,7,8,{c:0x7a3a2e,r:.5,m:.3,at:P(0,25.4,-6)});   // the Town Hall's clock
    for(const s of[-1,1])g.cz(1.5,.15,{c:0xf6f2e4,e:.5,at:P(0,18.4,-6+s*3.05)},18);occupied.push([x0+4,sz+24,13])}
  // the Super Pit: benches stepping down round it (their own mesh over the hole in the ground), a haul road, trucks, a shovel
  const[px,pz,pr]=IP_PIT;{const N=64,NB=7,y0=39.4,dy=5.1,CB=[0xa8683c,0x9a5a34,0x8a5a3c,0x7e6250,0x74645a,0x6c625c,0x645e5a];const q=(a,r,y)=>{const w=r*(1+.035*Math.sin(a*3+1)+.02*Math.sin(a*7));return[px+Math.cos(a)*w*1.25,y,pz+Math.sin(a)*w]};
    const ring=(r0,y0_,r1,y1,c)=>{const p=[],i=[];for(let k=0;k<=N;k++){const a=k/N*6.2832;p.push(...q(a,r0,y0_),...q(a,r1,y1))}for(let k=0;k<N;k++){const a=k*2;i.push(a,a+1,a+2,a+1,a+3,a+2)}g.add({p,n:computeNormals(p,i),i},{c,r:.95,mode:7})};
    ring(pr+17,y0-1.4,pr,y0,0xa06a44);let r=pr,y=y0;for(let b=0;b<NB;b++){ring(r,y,r-5,y-dy,CB[b]);r-=5;y-=dy;const w=b===NB-1?r-.5:13.5;ring(r,y,r-w,y,b%2?0x9a7050:0xa87a54);
      if(b<NB-1)for(let k=0;k<2;k++){const a=b*1.9+k*2.6,t=q(a,r-7,y);haulTruck(g,{at:t,R:eul([0,-a,0])},1.15);if(k===0){const l=q(a+1.1,r-10,y);g.box(.3,8,.3,{c:0xe8b52a,r:.5,at:[l[0],y+4,l[2]]});g.box(2.4,1,.5,{c:0xfff4d8,e:1.0,at:[l[0],y+8,l[2]]})}}r-=w}
    const f=q(.4,12,y);g.box(5,5,6,{c:0xd8632a,r:.6,at:[f[0],y+4,f[2]]});g.box(6,1.6,7,{c:0x2a2a28,r:.7,at:[f[0],y+.8,f[2]]});g.seg([f[0]+2,y+5,f[2]],[f[0]+9,y+8,f[2]],1.2,{c:0xd8632a,r:.6});g.seg([f[0]+9,y+8,f[2]],[f[0]+11,y+2,f[2]],1.0,{c:0x3a3a38,r:.6})}
  for(const[x,z,h]of[[px+290,pz+120,30],[px-275,pz+130,26],[px+350,pz-90,34],[x0+330,190,24]])if(okPlace(x,z,10))ipHeadframe(g,x,z,h,.4);
  for(let k=0;k<26;k++){const a=k/26*6.283,x=px+Math.cos(a)*(pr+18)*1.25,z=pz+Math.sin(a)*(pr+18);if(nearestTrack(x,z)[0]<40)continue;const y=heightAt(x,z);g.box(3.4,1.6,2.4,{c:0xa8623c,r:.95,mode:7,rot:[0,a,0],at:[x,y+.5,z]});if(k%5===0){g.box(.3,11,.3,{c:0xe8b52a,r:.5,at:[x,y+5.5,z]});g.box(2.6,1.1,.5,{c:0xfff4d8,e:1.0,at:[x,y+11,z]})}}
  occupied.push([px,pz,pr+24],[px-120,pz,pr],[px+120,pz,pr]);
  addStatic(rd.mesh({cast:false}));addStatic(g.mesh());
  buildTown(st.s+10,70,{spread:640,lat0:172,lat1:220,rightBias:1,walls:[0xe6dcc2,0xd8cdb4,0xc9a37a,0xb7614a,0xc4ccc4],roofs:[0x9aa3a8,0x8a3a2a,0xa8b0b4]})}

/* ---------- Rawlinna: a siding on the longest straight in the world. Dinner under the stars: long tables with
   lanterns and a fire beside the train; the stationmaster's house, the fettlers' cottages, a windpump ---------- */
function ipRawlinna(R){const g=new GB(),lt=new GB();const st=STN[2],s=st.s;const W={c:0xf4f0e8,r:.7},LW={c:0x8a6242,r:.8,mode:2};
  const F=frS(s,0,0),Y=trackAt(s)[1],P=(a,b,c)=>[F.at[0]+a,Y+b,F.at[2]+c];   // the line runs due east here: a along it, c to its right
  g.box(11,3.4,5,{c:0xe8dcbc,r:.85,mode:2,at:P(0,2.6,9.2)});g.add(roofP(),{c:0x9aa3a8,r:.5,m:.4,mode:11,s:[6.6,1.8,12.4],rot:[0,PI/2,0],at:P(0,4.3,9.2)});g.box(12,.14,2.4,{c:0x9aa3a8,r:.5,m:.4,mode:11,at:P(0,4.1,5.8)});g.box(11.4,1.2,5.2,{c:0x8a7a66,r:.9,mode:7,at:P(0,.3,9.2)});
  for(const a of[-3.4,3.4]){g.add(quadP(1.3,1.4),{c:0xffe2a0,e:.5,rot:[0,PI,0],at:P(a,2.7,6.67)})}g.add(quadP(1.1,2.1),{c:0x6a3a2a,r:.7,rot:[0,PI,0],at:P(0,2.0,6.67)});occupied.push([P(0,0,9)[0],P(0,0,9)[2],8]);
  // the tables, white cloths, lanterns down the middle; strings of lights on posts over them
  const gy=(a,c)=>heightAt(F.at[0]+a,F.at[2]+c)-Y;for(let r=0;r<3;r++)for(let k=0;k<5;k++){const a=-74+k*13.5,c=17+r*7;const y=gy(a,c);g.box(10.5,.1,1.5,{...W,at:P(a,y+.95,c)});g.box(10.5,.5,.04,{...W,at:P(a,y+.72,c-.75)});g.box(10.5,.5,.04,{...W,at:P(a,y+.72,c+.75)});
      for(const e of[-1.25,1.25]){g.box(10,.08,.4,{...LW,at:P(a,y+.55,c+e)});for(const q of[-4.4,4.4])g.box(.1,.55,.4,{...LW,at:P(a+q,y+.27,c+e)})}for(const q of[-3.6,0,3.6])lt.box(.2,.34,.2,{c:0xffc870,e:4,at:P(a+q,y+1.2,c)})}
  for(const c of[13.6,20.5,27.5,34.4]){let pv=null;for(let k=0;k<=5;k++){const a=-81+k*13.5,y=gy(a,c);g.cyl(.07,.07,4.6,6,{c:0x4a3a2a,r:.8,at:P(a,y+2.3,c)});if(pv!==null)for(let q=1;q<8;q++){const u=q/8;lt.box(.13,.13,.13,{c:0xffd890,e:4.5,at:P(pv+(a-pv)*u,y+4.5-1.1*Math.sin(u*PI),c)})}pv=a}}
  {const a=8,c=27,y=gy(a,c);for(let k=0;k<9;k++){const t=k*.7;g.add(sphP(.3,6,4),{c:0x7a6a5a,r:.95,at:P(a+Math.cos(t)*1.3,y+.15,c+Math.sin(t)*1.3)})}for(let k=0;k<5;k++){const t=k*1.25;g.seg(P(a+Math.cos(t)*.9,y+.1,c+Math.sin(t)*.9),P(a,y+.8,c),.2,LW);lt.cyl(.42,.02,1.5+k*.2,6,{c:k%2?0xff7a20:0xffb040,e:5,at:P(a+Math.cos(t)*.25,y+1.0,c+Math.sin(t)*.25)})}
    for(let k=0;k<8;k++){const t=k*.785+.2;g.seg(P(a+Math.cos(t)*3.8-.8*Math.sin(t),y+.35,c+Math.sin(t)*3.8+.8*Math.cos(t)),P(a+Math.cos(t)*3.8+.8*Math.sin(t),y+.35,c+Math.sin(t)*3.8-.8*Math.cos(t)),.4,LW)}}
  occupied.push([F.at[0]-46,F.at[2]+24,44],[F.at[0]+8,F.at[2]+27,8]);
  const wk=[];for(let k=0;k<34;k++){const a=-80+R()*68,c=17+((R()*3)|0)*7+(R()<.5?-1.9:1.9);wk.push([F.at[0]+a,Y+gy(a,c),F.at[2]+c,R()*6.28])}for(let k=0;k<7;k++){const t=k*.9;wk.push([F.at[0]+8+Math.cos(t)*5,Y+gy(8,27),F.at[2]+27+Math.sin(t)*5,Math.atan2(-Math.cos(t),-Math.sin(t))])}SC.walkers=(SC.walkers||[]).concat(wk);
  // the settlement: cottages, a tank on its stand, the lime works' white heaps, a windpump
  for(const[a,c]of[[60,48],[92,52],[126,46],[158,54]]){const x=F.at[0]+a,z=F.at[2]+c;const Q=ipAt(x,z,.05);g.box(11,3.2,8,{c:a%4?0xe6dcc2:0xd8c8a8,r:.85,mode:2,R:Q.R,at:Q(0,1.5,0)});g.add(roofP(),{c:a%3?0x9aa3a8:0x8a4a34,r:.5,m:.4,mode:11,s:[9.4,2,12],R:mulR(Q.R,eul([0,PI/2,0])),at:Q(0,3.1,0)});g.box(11,.12,2.4,{c:0x9aa3a8,r:.5,m:.4,mode:11,R:Q.R,at:Q(0,2.7,-5)});
    for(const e of[-5,0,5])g.box(.12,2.7,.12,{c:0xf2eee4,R:Q.R,at:Q(e,1.35,-6)});for(const e of[-3,3])g.add(quadP(1.2,1.2),{c:0xffd890,e:.35,R:mulR(Q.R,eul([0,PI,0])),at:Q(e,1.7,-4.03)});occupied.push([x,z,9])}
  {const Q=ipAt(F.at[0]+38,F.at[2]+40);for(const a of[-2,2])for(const b of[-2,2])g.box(.3,6,.3,{c:0x6a5a48,r:.8,at:Q(a,3,b)});g.cyl(3,3,3.4,16,{c:0xa8adb0,r:.5,m:.5,mode:11,at:Q(0,7.7,0)});occupied.push([F.at[0]+38,F.at[2]+40,5])}
  ipWindpump(g,F.at[0]+190,F.at[2]-60);ipWindpump(g,F.at[0]-260,F.at[2]+90,1.2);
  for(const[a,c,r]of[[250,120,16],[285,135,12],[225,140,10]]){const Q=ipAt(F.at[0]+a,F.at[2]+c);g.cyl(r,.6,r*.55,16,{c:0xe8e2d4,r:.95,mode:7,at:Q(0,r*.26,0)});occupied.push([F.at[0]+a,F.at[2]+c,r])}
  addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}

/* ---------- out on the plain: the ghost town of Cook, camels and kangaroos, the telegraph line ---------- */
function ipCook(R){const g=new GB();const x0=ipX(-420),z0=52;
  for(const[a,c,w]of[[0,0,14],[26,8,11],[52,-2,12],[-28,6,10],[80,10,9]]){const P=ipAt(x0+a,z0+c,R()*.1);const rust=[0x8a5a40,0xa8a49c,0x9a7258][R()*3|0];g.box(w,3.1,7.5,{c:[0xd0c4a8,0xb8ac94,0xc8b490][R()*3|0],r:.92,mode:2,R:P.R,at:P(0,1.5,0)});g.add(roofP(),{c:rust,r:.75,m:.2,mode:11,s:[8.6,1.7,w+.8],R:mulR(P.R,eul([0,PI/2,0])),at:P(0,3,0)});for(const e of[-3,2.6])g.add(quadP(1.2,1.2),{c:0x1c1c1e,r:.9,R:mulR(P.R,eul([0,PI,0])),at:P(e,1.6,-3.78)});occupied.push([x0+a,z0+c,w*.7])}
  for(const a of[-6,-1]){const P=ipAt(x0+a,30);g.box(2.4,2.6,2.6,{c:0x9aa1a6,r:.6,m:.3,mode:11,at:P(0,1.3,0)});g.box(2.6,.12,2.8,{c:0x8a5a40,r:.7,at:P(0,2.65,0)});g.add(quadP(.8,1.9),{c:0x4a3a30,r:.8,rot:[0,PI,0],at:P(0,1,-1.32)})}   // Cook's two tin gaol cells
  for(let k=0;k<13;k++){const a=k*1.3;ipCamel(g,ipX(-190)+Math.cos(a)*(8+k*2.4),-74+Math.sin(a)*(6+k*1.6),k*.8)}
  for(const[x,z]of[[-1560,38],[-1340,-44],[-660,-36],[-300,40],[1880,-42],[2040,44],[2620,38]])for(let k=0;k<5;k++)ipRoo(g,ipX(x)+R()*26,z+(R()-.5)*22,R()*6.28);
  addStatic(g.mesh())}
/* the drawn-out country: something to see every few hundred metres. Homesteads under pepper trees, bores and their tanks, sheep
   and kangaroos, silos in the wheat, a road train on the highway, a crossing loop's sign */
function ipOutback(R){const g=new GB();let k=0;for(let x=ipX(-3850);x<ipX(3850);x+=300+R()*170){if(!IPW.out(x)||ipBlue(x)>.3||TR.flag[sI(nearestS(x,ipLine(x)[1]))]&(F_TUN|F_BRIDGE))continue;const zl=ipLine(x)[1],e=R()<.5?-1:1,nul=ipNull(x)>.4,q=k++%6,z=zl+e*(38+R()*46);if(!okPlace(x,z,14)||heightAt(x,z)<3)continue;
    if(q===0){ipWindpump(g,x,z,R()*6);const y=heightAt(x+9,z);g.cyl(3.4,3.4,2.2,16,{c:0xa8adb0,r:.5,m:.4,mode:11,at:[x+9,y+1,z]});for(let j=0;j<12;j++)(nul?ipCamel:ipSheep)(g,x+14+R()*26*(nul?1.4:1),z+(R()-.5)*22,R()*6.28)}
    else if(q===1||q===4)for(let j=0;j<7;j++)ipRoo(g,x+R()*34,z+(R()-.5)*26,R()*6.28);
    else if(q===2&&!nul){const P=ipAt(x,z,(R()-.5)*.5);g.box(15,3.3,9,{c:0xe6dcc2,r:.85,mode:2,R:P.R,at:P(0,1.5,0)});g.add(roofP(),{c:R()<.5?0x9aa3a8:0x8a4a34,r:.5,m:.4,mode:11,s:[12.6,2.8,18],R:mulR(P.R,eul([0,PI/2,0])),at:P(0,3.2,0)});for(const w of[-4.6,0,4.6])g.add(quadP(1.3,1.3),{c:0xffd890,e:.5,R:e>0?mulR(P.R,eul([0,PI,0])):P.R,at:P(w,1.8,-e*4.54)});g.box(9,4,12,{c:0x9aa3a8,r:.6,m:.3,mode:11,R:P.R,at:P(26,2,6*e)});g.add(roofP(),{c:0x9aa3a8,r:.6,m:.3,mode:11,s:[10,2.2,12.6],R:P.R,at:P(26,4,6*e)});g.cyl(.1,.12,6,6,{c:0x4a4e50,at:P(12,3,0)});g.box(.4,.3,.4,{c:0xfff0c8,e:2,at:P(12,6.1,0)});for(let j=0;j<5;j++)(SC.extraTrees=SC.extraTrees||[]).push([x-20+R()*50,z+e*(12+R()*12),R()<.5?'round':'gum']);occupied.push([x+8,z,26])}
    else if(q===3&&ipDesert(x)<.4){const y=heightAt(x,z)-.5;for(let j=0;j<4;j++){g.cyl(3.8,3.8,20,18,{c:0xd8d4c8,r:.75,at:[x+j*8,y+10,z]});g.cyl(3.9,.5,2.2,18,{c:0xb8bcbe,r:.5,m:.3,at:[x+j*8,y+21,z]})}g.box(4,26,5,{c:0xc8c4b8,r:.75,at:[x-7,y+13,z]});g.box(.4,.4,.4,{c:0xfff0c8,e:2,at:[x-7,y+26.4,z]});occupied.push([x+12,z,20])}
    else for(let j=0;j<18;j++)(nul?ipRoo:ipSheep)(g,x+R()*46,z+(R()-.5)*30,R()*6.28)}
  /* the highway beside the line across the plain, and the road trains on it */
  let n=0;for(const[u0,u1]of[[-1980,-1240],[-660,-540],[-300,20],[1300,1840]])for(let x=ipX(u0);x<ipX(u1);x+=10){const lat=ipLine(x)[1]-64,y=heightAt(x,lat);if(!okPlace(x,lat,4))continue;const yaw=Math.atan2(10,(ipLine(x+10)[1]-ipLine(x)[1]));g.box(8,.5,10.6,{c:0x5a544e,r:.93,mode:5,rot:[0,yaw,0],at:[x,y-.05,lat]});if(n++%70===20){const C=[0xb8322a,0x2a5a9a,0xe8e4d8][n%3],P=ipAt(x,lat+2,yaw,y+.2);g.box(2.5,2.6,3,{c:C,r:.4,m:.2,R:P.R,at:P(0,2,14)});g.box(2.4,1.3,1.8,{c:C,r:.4,m:.2,R:P.R,at:P(0,1.4,16.2)});g.box(2.3,.9,.1,{c:0x1c262e,r:.1,m:.4,R:P.R,at:P(0,2.6,15.52)});for(const s of[-.9,.9])g.box(.34,.26,.1,{c:0xfff4d8,e:1.4,R:P.R,at:P(s,1.1,17.12)});for(const q of[6,-5,-16]){g.box(2.5,2.7,10,{c:q===-5?0xd8d4c8:0xc8ccd0,r:.5,m:.3,mode:6,R:P.R,at:P(0,2.4,q)});for(const w of[-3.4,-2.2,3.2])for(const s of[-1,1])g.cx(.5,.4,{c:0x1c1c1c,r:.9,R:mulR(P.R,eul([0,0,PI/2])),at:P(s*1.05,.5,q+w)},10)}}}
  addStatic(g.mesh())}
function ipLineside(R){const g=new GB();const W={c:0x7a6248,r:.9,mode:2};let pv=null;
  for(let x=ipX(-2000);x<ipX(-60);x+=52){const z=ipLine(x)[1]-15,y=heightAt(x,z);if(Math.abs(x-ipX(-950))<150||!okPlace(x,z,1)){pv=null;continue}g.cyl(.13,.16,8,6,{...W,at:[x,y+4,z]});for(const h of[7.4,6.7])g.box(.12,.12,1.9,{...W,at:[x,y+h,z]});const p=[x,y+7.5,z];if(pv)for(const e of[-.8,.8])g.seg([pv[0],pv[1],pv[2]+e],[p[0],p[1],p[2]+e],.03,{c:0x3a3632,r:.6});pv=p}
  addStatic(g.mesh({cast:false}))}

/* ---------- Adelaide: the city in its ring of parklands, the Oval and St Peter's Cathedral, the Hills behind ---------- */
function ipAdelaide(R){const g=new GB(),out=[];const T=(x,z,w,h,d,c,o)=>{ipTower(g,x,z,w,h,d,c,o);out.push([x,z,Math.max(w,d)*.75])};
  T(ipX(1030),-330,24,96,24,0x9aa8b0,{r:.4,m:.2});T(ipX(1085),-370,20,86,22,0x4a6a80);T(ipX(985),-385,22,74,20,0xb8a890,{r:.5,m:.1});T(ipX(1050),-430,22,102,18,0x6f94a4);T(ipX(1120),-300,18,60,24,0x8fa6b0);
  ipStadium(g,ipX(790),-250,58,50,17,{wall:0xc8b090,seat:0x3a5a7a,roof:0xf4f4f0,rib:0xe8e6de});
  {const P=ipAt(ipX(890),-215,PI/2),S={c:0xc8b08a,r:.85,mode:7,R:P.R};g.box(12,12,34,{...S,at:P(0,6,0)});g.add(roofP(),{c:0x4a4e58,r:.7,mode:8,s:[13.4,8,34.6],R:P.R,at:P(0,12,0)});for(const s of[-1,1]){g.box(6,26,6,{...S,at:P(s*6.4,13,18)});g.cyl(3.7,.1,18,8,{c:0x5a5e68,r:.6,at:P(s*6.4,35,18)})}g.cz(2.6,.3,{c:0x6a4a8a,e:.25,R:P.R,at:P(0,13,17.2)},18);occupied.push([ipX(890),-215,22])}
  for(const[a,b,s]of[[0,0,1],[24,-10,.8],[-22,-8,.7]]){const x=ipX(950)+a,z=-255+b,y=heightAt(x,z);g.cyl(15*s,1,15*s,8,{c:0xf4f4f2,r:.4,rot:[0,.4,0],at:[x,y+7*s,z]})}occupied.push([ipX(950),-258,32]);   // the Festival Centre's white roofs
  addStatic(g.mesh());buildDistrict(ipX(1010),-375,{radius:195,hmax:55,avoid:out,towers:.7,yaw:.03,tree:'round',park:.08,dense:true});
  buildSuburb(ipX(860),230,{radius:170,walls:[0xc8b08a,0xd8c29a,0xb89a70,0xa85a3c]});buildSuburb(ipX(1090),190,{radius:130,walls:[0xc8b08a,0xd8c29a,0xb89a70]});for(let k=0;k<150;k++){const x=ipX(740)+R()*440,z=-(60+R()*120);if(okPlace(x,z,4))(SC.extraTrees=SC.extraTrees||[]).push([x,z,R()<.6?'round':'gum'])}}

/* ---------- Broken Hill: the Line of Lode over the town, headframes, the Miners' Memorial, the Silver City's pubs ---------- */
function ipBrokenHill(R){const g=new GB(),rd=new GB();const x0=IP_LODE[0],lz=IP_LODE[1];
  for(const[a,b,h]of[[-170,0,30],[60,8,36],[205,-4,26]])ipHeadframe(g,x0+a,lz+b,h,PI);
  {const P=ipAt(x0-60,lz-16,0);g.box(46,.6,9,{c:0x8a8a86,r:.8,mode:3,at:P(0,.4,0)});for(let k=0;k<12;k++){const u=k/11;g.box(3.6,3+6*u,.6,{c:0x9a4a24,r:.75,m:.3,rot:[0,0,.05],at:P(-20+k*3.6,2+3*u,(k%2?1:-1)*1.8)})}g.box(16,4,8,{c:0xb8bcbe,r:.3,m:.4,mode:9,at:P(36,2,0)});g.box(20,.4,12,{c:0x9a4a24,r:.7,m:.3,rot:[0,0,.1],at:P(36,4.6,0)})}
  const sz=-104;for(let x=x0-200;x<x0+200;x+=10)rd.box(10.3,.8,17,{c:0x4e4a46,r:.88,mode:5,at:[x+5,heightAt(x+5,sz)-.3,sz]});
  const pc=[[0xb8a488,0xf0e8d4,0x2f5a46],[0xa85a3c,0xf4f0e4,0x7a3a2e],[0xe0c898,0x7a3a2e,0x2a4a6a]];let q=1;for(const side of[-1,1])for(let x=x0-180;x<x0+190;x+=28){q++;const c=pc[q%3];const F=ipAt(x,sz+side*19,side>0?PI:0).F;if(okPlace(F.at[0],F.at[2],9))ipPub(g,F,{w:17+R()*5,c:c[0],trim:c[1],rail:c[2],tower:q%6===3,roof:q%2?0x9aa3a8:0x8a3a2a})}
  // the wind farm out by Silverton, and the solar farm
  for(let k=0;k<8;k++){const x=ipX(1960)+k*85,z=-620-(k%3)*90;if(!okPlace(x,z,8))continue;const y=heightAt(x,z);g.cyl(2,1.2,62,10,{c:0xf2f3f1,r:.4,at:[x,y+31,z]});g.box(2.2,2.2,6,{c:0xf2f3f1,r:.4,at:[x,y+63,z+1]});const ph=R()*2;for(let b=0;b<3;b++){const a=ph+b*2.094;g.box(.6,30,1.3,{c:0xf2f3f1,r:.4,rot:[0,0,a],at:[x-Math.sin(a)*15,y+63+Math.cos(a)*15,z+4.4]})}occupied.push([x,z,6])}
  for(let i=0;i<9;i++)for(let k=0;k<7;k++){const x=ipX(2530)+i*13,z=70+k*10;if(!okPlace(x,z,5))continue;const y=heightAt(x,z);g.box(12,.12,3.4,{c:0x1c2e54,r:.12,m:.5,rot:[-.45,0,0],at:[x,y+1.7,z]});g.box(.2,1.7,.2,{c:0x8a8f94,m:.5,at:[x,y+.8,z]})}occupied.push([ipX(2582),100,62]);
  addStatic(rd.mesh({cast:false}));addStatic(g.mesh());
  buildTown(STN[4].s,64,{spread:620,lat0:148,lat1:200,rightBias:0,walls:[0xe6dcc2,0xd8cdb4,0xa8b0b4,0xb7614a,0xc4ccc4],roofs:[0x9aa3a8,0x8a3a2a,0xa8b0b4]})}

/* ---------- the Parkes radio telescope, "The Dish": lit up in the paddocks beside the line ---------- */
function ipDish(R){const g=new GB();const x=ipX(2755),z=-125,y=heightAt(x,z),WH={c:0xf2f2ee,r:.5,e:.1};for(const[r,h,yy]of[[9,4,2],[8,4,6],[7,4,10]])g.cyl(r,r-.4,h,12,{c:0xd8cbb0,r:.8,mode:9,at:[x,y+yy,z]});g.cyl(7.6,7.6,.4,12,{...WH,at:[x,y+12.2,z]});g.cyl(3.4,2.8,4,12,{...WH,at:[x,y+14,z]});
  const tilt=.62,RR=mulR(eul([0,.35,0]),eul([tilt,0,0])),C=[x,y+18,z],Q=(a,b,c)=>[C[0]+RR[0]*a+RR[3]*b+RR[6]*c,C[1]+RR[1]*a+RR[4]*b+RR[7]*c,C[2]+RR[2]*a+RR[5]*b+RR[8]*c];const N=36,M=7,Rd=25,dp=r=>2+r*r/62;
  for(const flip of[0,1]){const p=[],i=[];for(let m=0;m<=M;m++)for(let k=0;k<=N;k++){const r=Rd*m/M,a=k/N*6.283;p.push(...Q(Math.cos(a)*r,dp(r)-(flip?.25:0),Math.sin(a)*r))}for(let m=0;m<M;m++)for(let k=0;k<N;k++){const a=m*(N+1)+k,b=a+1,c=a+N+1,d=c+1;flip?i.push(a,b,c,b,d,c):i.push(a,c,b,b,c,d)}g.add({p,n:computeNormals(p,i),i},{c:flip?0xc4c8ca:0xf0f0ec,r:.5,m:.1,e:.12})}
  for(let k=0;k<18;k++){const a=k/18*6.283;g.seg(Q(Math.cos(a)*3,-1,Math.sin(a)*3),Q(Math.cos(a)*24,dp(24)-.4,Math.sin(a)*24),.3,WH);const b=(k+1)/18*6.283;g.seg(Q(Math.cos(a)*14,dp(14)-1.6,Math.sin(a)*14),Q(Math.cos(b)*14,dp(14)-1.6,Math.sin(b)*14),.2,WH)}
  for(let k=0;k<3;k++){const a=k*2.094;g.seg(Q(Math.cos(a)*15,dp(15),Math.sin(a)*15),Q(0,27,0),.4,WH)}g.box(3,3,3,{...WH,R:RR,at:Q(0,27.5,0)});g.box(.5,.5,.5,{c:0xff3020,e:2,at:Q(0,29.6,0)});g.cyl(3.4,3.4,3,12,{...WH,R:RR,at:Q(0,.4,0)});
  g.box(14,3.4,8,{c:0xb0603c,r:.85,mode:4,at:[x+34,heightAt(x+34,z)+1.7,z]});occupied.push([x,z,26],[x+34,z,10]);
  for(let k=0;k<30;k++)ipSheep(g,x-60+R()*70,z+34+R()*46,R()*6.28);addStatic(g.mesh())}

/* ---------- the Blue Mountains: the Three Sisters off the cliff edge, the lookout, a mountain village ---------- */
function ipMountains(R){const g=new GB();const base=6;
  IP_SIS.forEach(([x,z],k)=>{const top=[50,46,42][k];   // jointed sandstone: a bundle of worn columns of different heights leaning together, on a skirt of fallen rock
    for(let q=0;q<11;q++){const a=q*2.4+k,rr=q?2.2+q*.42:0,u=q?1-.05*q-.12*hash2(q,k,7):1,h=(top-base)*u,w=(q?3.3:4.6)*(1-.05*k)*(.85+.4*hash2(q,k,3));const X=x+Math.cos(a)*rr,Z=z+Math.sin(a)*rr*.85,c=[0xb07a4a,0xa06a3e,0xbd8a58,0x94603a][(q+k)%4];
      g.add(cylP(w*1.35,w*.78,h,8),{c,r:.95,mode:7,rot:[.03*Math.sin(a),q,.03*Math.cos(a)],at:[X,base-2+h/2,Z]});g.add(sphP(1,8,6),{c,r:.95,mode:7,s:[w*.8,w*.62,w*.8],at:[X,base-2+h,Z]});}
    for(let q=0;q<12;q++){const a=q*.524;g.add(sphP(1,7,5),{c:0xa87a50,r:.95,mode:7,s:[4+q%3,2.6,3.6],rot:[0,a,.2],at:[x+Math.cos(a)*11,base+.6,z+Math.sin(a)*10]})}occupied.push([x,z,13])});
  // Echo Point's lookout on the cliff edge
  {const P=ipAt(ipX(3128),ipLine(ipX(3128))[1]+40);g.box(18,.6,10,{c:0xb8a888,r:.85,mode:3,at:P(0,.4,0)});for(let k=0;k<=9;k++)g.box(.1,1.1,.1,{c:0x4a5a4a,m:.4,at:P(-9+k*2,1.2,5)});g.box(18,.1,.1,{c:0x4a5a4a,m:.4,at:P(0,1.7,5)});for(let k=0;k<9;k++)(SC.walkers=SC.walkers||[]).push([ipX(3120)+k*1.9,P(0,0,0)[1]+.7,P(0,0,0)[2]+3.4,R()*.6-.3]);occupied.push([ipX(3128),P(0,0,0)[2],12])}
  addStatic(g.mesh());const s=nearestS(ipX(3050),ipLine(ipX(3050))[1]);buildTown(s,16,{spread:210,lat0:26,lat1:70,rightBias:0,w:7,h:3.6,roofs:[0x8a3a2a,0x4a5a4a,0x5a5d66]})}

/* ---------- Sydney: terraces and suburbs down from the mountains, Central, the real skyline, the Harbour Bridge ---------- */
function ipSydney(R){buildCentral(STN[5]);const sky=buildSydneySkyline();buildOperaHouse();
  buildDistrict(ipX(3850),-330,{radius:330,hmax:78,avoid:sky,yaw:-.06,tree:'round',park:.04,dense:true});buildDistrict(ipX(3830),-820,{radius:290,hmax:86,avoid:sky,yaw:-.12,tree:'round',park:.03,dense:true});buildDistrict(ipX(3900),300,{radius:200,hmax:40,towers:.35,park:.06,dense:true});
  buildTrackside(TR.L-640,TR.L-20,{gap:46,hk:1.1,towers:.5});buildDistrict(ipX(4060),-60,{radius:150,hmax:60,towers:.6,park:.05,dense:true});
  buildDistrict(ipX(4290),-640,{radius:230,hmax:45,towers:.3,park:.1,dense:true});buildSuburb(ipX(4260),240,{radius:230});buildSuburb(ipX(4270),-270,{radius:130});
  buildSuburb(ipX(3620),-190,{radius:120});buildSuburb(ipX(3610),210,{radius:150});
  // the Harbour Bridge where it stands, seen down the city: the arch on its pylons, the deck hung from it
  const g=new GB();const[x,z]=sydXY(-33.8523,151.2106),H=113,GY={c:0x6f777c,r:.55,m:.5},GR={c:0xc2b49a,r:.9,mode:7},Sp=H,N=22,dk=26,W=9;const lo=u=>6+58*(1-u*u),up=u=>16+58*(1-u*u)-9*(1-Math.abs(u)*0)*0+9*u*u;
  for(const s of[-1,1])for(let k=0;k<N;k++){const u=k/N*2-1,v=(k+1)/N*2-1,X=x+s*W;g.seg([X,lo(u),z+u*Sp],[X,lo(v),z+v*Sp],2.6,GY);g.seg([X,up(u)+4,z+u*Sp],[X,up(v)+4,z+v*Sp],2.0,GY);g.seg([X,lo(u),z+u*Sp],[X,up(u)+4,z+u*Sp],.9,GY);g.seg([X,k<N/2?lo(u):up(u)+4,z+u*Sp],[X,k<N/2?up(v)+4:lo(v),z+v*Sp],.8,GY);if(Math.abs(lo(u)-dk)>2)g.seg([X,lo(u),z+u*Sp],[X,dk,z+u*Sp],.5,GY)}
  g.box(22,1.6,Sp*2+150,{c:0x5d6266,r:.6,m:.4,at:[x,dk,z]});for(const e of[-1,1])for(const s of[-1,1])g.box(9,46,12,{...GR,at:[x+s*(W+3),22,z+e*(Sp+7)]});
  const m=g.mesh();m.far=true;addStatic(m);addBoats(10,R,[x-420,z-90,x+420,z+110],0x2f6b3a)}

/* ---------- the farms: wheat and canola in the Wheatbelt and the mid-north, silos, sheep, vines before Adelaide ---------- */
function ipFarms(R){const g=new GB(),fg=new GB();const WH=[0xa8863a,0x9c7a34,0xb08f42,0x927038,0x7a5e3a];
  for(const[xa,xb,cols]of[[-2800,-2580,WH],[500,640,WH],[1560,1720,[0xb8a024,0xa8863a,0x5f7034,0xb8a024]],[2640,2850,WH]])for(let x=ipX(xa);x<ipX(xb);x+=TST*4)for(const side of[-1,1])for(let off=34;off<900;off+=TST*4){if(R()<(IPW.out(x)?.42:.06))continue;const zl=ipLine(x)[1],nx=4,nz=4;
    const x0=Math.round((x-GX0)/TST)*TST+GX0,z0=Math.round((zl+side*(off+nz*TST/2)-nz*TST/2-GZ0)/TST)*TST+GZ0;if(!fieldOk(x0,z0,nx-1,nz-1))continue;if(cropField(fg,x0,z0,nx-1,nz-1,cols[R()*cols.length|0]))for(let r=0;r<nz;r++)for(let c=0;c<nx;c++)occupied.push([x0+c*TST,z0+r*TST,TST*.55])}
  // vines in rows on the slopes down to Adelaide
  for(let i=0;i<3;i++)for(const side of[-1,1])for(let r=0;r<16;r++){const x=ipX(655)+i*42,zl=ipLine(x)[1],z=zl+side*(36+r*5);for(let k=0;k<3;k++){const xx=x+k*12;if(!okPlace(xx,z,1))continue;g.box(11,1.3,.8,{c:r%2?0x5a7a34:0x67873c,r:.95,at:[xx,heightAt(xx,z)+.9,z]})}}
  for(const side of[-1,1])occupied.push([ipX(655)+45,ipLine(ipX(700))[1]+side*76,48]);
  // the grain silos by the line, a row of white concrete cylinders with a painted mural band
  for(const[sx,sz]of[[-2690,30],[560,-36],[1640,32]].map(q=>[ipX(q[0]),q[1]])){const zl=ipLine(sx)[1];const cols=[0x3a8aa8,0xe08a3a,0xc8503a,0x4a9a5a,0xe8c040];for(let k=0;k<5;k++){const x=sx+k*8.4,z=zl+sz,y=heightAt(x,z)-.5;g.cyl(4,4,25,20,{c:0xe8e4d8,r:.7,at:[x,y+12.5,z]});g.cyl(4.06,4.06,9,20,{c:cols[k],r:.7,at:[x,y+11+(k%2)*3,z]});g.cyl(4.1,.6,2.4,20,{c:0xb8bcbe,r:.5,m:.3,at:[x,y+26.2,z]})}g.box(5,33,6,{c:0xd8d4c8,r:.7,at:[sx-7.4,heightAt(sx-7,zl+sz)+16,zl+sz]});g.box(40,2.4,2.4,{c:0xb8bcbe,r:.5,m:.3,at:[sx+14,heightAt(sx,zl+sz)+28.6,zl+sz]});occupied.push([sx+14,zl+sz,24])}
  // stone ruins past Goyder's Line, sheep on the plains
  for(const[x,z]of[[1770,60],[1830,-70],[430,58]].map(q=>[ipX(q[0]),q[1]])){const P=ipAt(x,z,R());const S={c:0xb8906a,r:.95,mode:7,R:P.R};g.box(.6,3.4,7,{...S,at:P(-5,1.5,0)});g.box(.6,2.2,7,{...S,at:P(5,.9,0)});g.box(4,2.8,.6,{...S,at:P(-3.2,1.2,3.4)});g.box(10,1.4,.6,{...S,at:P(0,.5,-3.4)});g.box(1.6,6,1.4,{...S,at:P(-5,2.8,0)});occupied.push([x,z,8])}
  for(const[x,z]of[[1590,-54],[1700,70],[2690,60],[-2560,-52]])for(let k=0;k<22;k++)ipSheep(g,ipX(x)+(R()-.5)*50,z+(R()-.5)*24,R()*6.28);
  addStatic(fg.mesh({cast:false}));addStatic(g.mesh())}
