'use strict';
/* ---------- The Flying Scotsman: London King's Cross to Edinburgh Waverley, the ten o'clock departure ----------
   Four hundred miles up the East Coast Main Line in eight kilometres. King's Cross's twin arched roofs and brick front beside
   St Pancras, the tunnel straight out of the station, Welwyn's brick viaduct, the hedged fields of the shires, York with
   its curved station roof and the Minster, Durham's cathedral over the Wear seen from the viaduct, the Tyne crossed beside
   the green arch, Newcastle; then the sea: Bamburgh and Lindisfarne castles, the Royal Border Bridge at Berwick, the
   border itself, the Bass Rock, and Edinburgh under its castle. North is up the line: u runs north along it (world -z),
   v east (world x). A turntable at each end, as on the West Highland line. The hours are daycycle.gd's TIMETABLE. */
const FS_PTS=[[-4110,14,0],[-3850,14,0],[-3580,14,0],[-3320,17,16],[-3040,22,46],[-2800,26,30],[-2540,26,-10],[-2200,28,-44],[-1880,22,-26],[-1560,16,0],[-1250,16,0],[-950,16,0],[-620,20,36],[-260,26,54],[40,33,30],[240,36,-10],[440,35,-30],[660,32,-14],[830,31,0],[980,31,0],[1160,31,0],[1330,31,0],
  [1560,28,30],[1840,25,66],[2140,28,44],[2380,34,8],[2520,36,-14],[2760,35,-10],[3060,28,40],[3320,21,24],[3560,17,0],[3850,17,0],[4110,17,0]];
const fsP=(u,v)=>[v,-u];                                    // u north, v east -> world x, z
function fsLine(u){const P=FS_PTS;u=clamp(u,P[0][0],P[P.length-1][0]);let k=0;while(k<P.length-2&&u>P[k+1][0])k++;const t=(u-P[k][0])/(P[k+1][0]-P[k][0]);return[lerp(P[k][1],P[k+1][1],t),lerp(P[k][2],P[k+1][2],t)]}
const fsR=(u,a,b,e=70)=>sstep(a-e,a+e,u)*(1-sstep(b-e,b+e,u));
const FS_VIA={welwyn:[-2790,120],durham:[232,120],border:[2450,150]};   // the viaducts: the middle, half the valley
const FS_STONE=[0xa89a80,0xb4a68a,0x9a8c74,0xaea088];   // Georgian terraces in sandstone
const FS_TYNE=870,FS_CASTLE=[4040,-250],FS_SEAT=[3420,-560],FS_DUR=[330,190],FS_BAM=[1830,330],FS_LIN=[2160,640],FS_BASS=[3060,820];
const fsWear=v=>232+52*Math.sin(v/105);                     // the Wear winding round Durham's hill
const fsCoast=u=>190+34*Math.sin(u/170)+900*(1-fsR(u,1600,3120,150));   // the shore's distance east of the line's course
function fsGround(x,z){const u=-z,v=x,[ty,vl]=fsLine(u),dv=v-vl,d=Math.abs(dv);const town=Math.max(fsR(u,-4400,-3150,90),fsR(u,-1500,-980,80),fsR(u,640,1420,60),fsR(u,3420,4500,80));
  let h=ty-1.4+(1-.8*town)*(fbm(x/420,z/420,3,501)*13*sstep(36,300,d)+fbm(x/90,z/90,2,502)*1.4);
  h+=fsR(u,1200,3300,200)*sstep(120,700,-dv)*(50+60*fbm(x/300,z/300,3,503));                 // the Cheviots and Lammermuirs, inland
  h+=22*Math.exp(-(((u+3440)/85)**2))*sstep(6,30,d)+0;                                      // the hill over Gasworks Tunnel
  for(const k of['welwyn','durham','border']){const[c,w]=FS_VIA[k],q=1-sstep(w*.55,w,Math.abs(u-c));if(q>0)h=lerp(h,Math.min(h,k==='welwyn'?6+fbm(x/80,z/80,2,504)*2:4+Math.abs(u-(k==='durham'?fsWear(v):c))*.09),q)}
  {const[a,b]=FS_DUR,r=Math.hypot(u-a,(v-b)*.8);h=Math.max(h,lerp(h,37,1-sstep(46,96,r)))}                  // Durham's hill in the river's loop
  if(u>60&&u<420)h=lerp(h,-5,1-sstep(15,27,Math.abs(u-fsWear(v))));
  {const q=Math.abs(u-FS_TYNE-14*Math.sin(v/300));h=lerp(h,Math.min(h,5+q*.12),1-sstep(66,122,q));h=lerp(h,-7,1-sstep(48,60,q))}   // the Tyne between its steep banks
  {const q=Math.abs(u-FS_VIA.border[0]-20*Math.sin(v/200));h=lerp(h,-5,1-sstep(34,56,q))}                                     // the Tweed
  if(u>1200&&u<3600){const c=vl+fsCoast(u);const k=sstep(c-34,c+30,v);h=lerp(h,lerp(Math.min(h,ty-3),-9,sstep(.35,1,k)),k)}                // the North Sea, cliffs above it
  const rock=(a,b,r,H,p=2)=>{const q=Math.hypot(u-a,v-b)/r;if(q<1.25)h=Math.max(h,H*Math.pow(Math.max(0,1-Math.pow(q/1.25,p*2)),.55)+fbm(x/26,z/26,2,505)*2*(q<1?1:0)-1)};
  rock(FS_BAM[0],FS_BAM[1],62,27);rock(FS_LIN[0],FS_LIN[1],150,5);rock(FS_LIN[0]+30,FS_LIN[1]-10,34,26);rock(FS_BASS[0],FS_BASS[1],80,62);
  if(u>3000){rock(FS_CASTLE[0],FS_CASTLE[1],92,74,3);{const r=Math.hypot((u-FS_SEAT[0])/1.2,v-FS_SEAT[1]);h+=165*Math.exp(-((r/210)**2))+26*Math.exp(-(((u-FS_SEAT[0]+190)/60)**2+((v-FS_SEAT[1]-150)/200)**2))}
    h+=34*sstep(3500,3960,u)*(1-sstep(4000,4060,u))*Math.exp(-(((v+190)/46)**2));h+=38*Math.exp(-(((u-3560)/80)**2+((v-250)/90)**2))}   // the Royal Mile's ridge, Calton Hill
  return h}
SCENES.scotsman=sceneScotsman;
function sceneScotsman(){const L=platLen('scotsman'),sg={sign:'#1d3a2a',signText:'#ffffff'},end=[[-14,22],[16,24],[42,28]],fl=[[-14,20],[16,22]];
  const st=(name,u,o)=>({name,at:fsP(u,fsLine(u)[1]),len:L,style:'terminal',...sg,...o});
  const city=(x,z)=>{const u=-z,v=x;return Math.max(1-sstep(330,560,Math.hypot((u+3800)*.7,v)),1-sstep(130,260,Math.hypot(u-1160,v)),(1-sstep(230,400,Math.hypot((u-3850)*.8,v-90)))*sstep(-130,-60,v))};
  return{id:'scotsman',closed:false,cell:20,margin:1000,flatW:30,water:0,water3:0x1c3f4c,wshallow:0x4f7f82,grass:true,ballast:0x7a746b,ttR:17.6,rockK:.6,
  sky:{top:0x4a80c0,hor:0xc8d8e2,sun:[.4,.6,.4],sunC:0xfff0d8,gnd:0x68764a,cloud:.75,exp:.82,fog:1/2700},
  g:{snowL:999,sandL:.9},tp:{grassA:0x3a5a2a,grassB:0x587630,dry:0x84804e,rock:0x5e584e,snow:0xf2f4f8,sand:0x8e8264,grav:0x8a847a},
  pts:FS_PTS.map(([u,y,v])=>[v,y,-u]),flatStations:true,nat:fsGround,
  post:(x,z,h)=>applyFlatSpots(x,z,h),paveF(x,z){return .5*city(x,z)},grassK(x,z){return 1-.75*city(x,z)},
  flags(){ttFlags();flagRange(nearestS(...fsP(-3515,0)),nearestS(...fsP(-3380,12)),F_TUN);SITES.vias={};
    for(const k in FS_VIA){const[c,w]=FS_VIA[k];let a=-1,b=-1;for(let s=0;s<TR.L;s+=2){const p=trackAt(s);if(Math.abs(-p[2]-c)<w+40&&fsGround(p[0],p[2])<p[1]-5){if(a<0)a=s;b=s}}SITES.vias[k]=[a-6,b+6];flagRange(a-6,b+6,F_BRIDGE|F_NOBRIDGE)}
    {let a=-1,b=-1;for(let s=0;s<TR.L;s+=2){const p=trackAt(s);if(Math.abs(-p[2]-FS_TYNE)<130&&fsGround(p[0],p[2])<p[1]-4){if(a<0)a=s;b=s}}SITES.tyne=[a-4,b+4];flagRange(a-4,b+4,F_BRIDGE|F_NOBRIDGE)}},
  stations:[st("King's Cross",-3850,{flat:end,people0:40}),st('York',-1250,{flat:fl,people0:26}),st('Newcastle',1160,{flat:fl,people0:26}),st('Edinburgh',3850,{flat:end,people0:36})],
  rocks:{n:700,cols:[0x7a746a,0x6a655c,0x8c867a],size:[.4,2.6],dens:(x,z,h)=>h<1||city(x,z)>.2?0:.12+.88*Math.max(fsR(-z,1500,3200,150),sstep(50,110,h))},
  trees:{n:9500,t:[['round',.62],['pine',.16],['bush',.22]],dens(x,z,h,d){const u=-z;if(h<1.4||Math.hypot(u-FS_CASTLE[0],x-FS_CASTLE[1])<110)return 0;const f=d<32?.05:1;return f*(1-.9*city(x,z))*(.16+.5*sstep(0,.3,fbm(x/260,z/260,3,506))+.7*Math.exp(-(((u-250)/210)**2)))*(1-.75*fsR(u,1450,3300,120))*(h>120?.1:1)}},
  decorate(R){SITES.tt=[buildTurntable(false),buildTurntable(true)];const via=(k,c0,c1,cap,n)=>buildGlenfinnanViaduct(R,{range:SITES.vias[k],c0,c1,cap,n});
    via('welwyn',0x86604e,0x7a5444,0xb8a890);via('durham',0x8a7a68,0x7e6e5e,0xa89a84);via('border',0xa09684,0x948a78,0xb0a694,28);
    fsLondon(R);fsShires(R);fsYork(R);fsDurham(R);fsTyne(R);fsCoastline(R);fsEdinburgh(R);
    const at=(u,v)=>fsP(u,v),eye=(u,v,y)=>[v,y,-u];
    jSights([['Welwyn Viaduct','a great wall of brick arches across the valley',...at(-2790,30)],['York Minster','the great medieval cathedral over the city',...at(-1560,0)],['Durham Cathedral','nine hundred years on its hill above the River Wear',...at(120,0)],
      ['The Tyne Bridge','the green steel arch, opened in 1928',...at(790,0)],['Bamburgh Castle','on its crag above the North Sea',...at(1700,50)],['Lindisfarne','the Holy Island, cut off at every high tide',...at(2040,50)],
      ['Royal Border Bridge','twenty-eight stone arches over the Tweed, opened in 1850',...at(2430,0),eye(2385,205,44)],['Scotland!','you have crossed the border',...at(2690,-10)],['The Bass Rock','white with thousands of seabirds',...at(2960,30)],['Edinburgh Castle','on its volcanic rock above the station',...at(3600,0)]])}}}
/* rows of brick terraces along the streets either side of the line */
function fsTerraces(R,g,u0,u1,v0,v1,W,RF){for(let v=v0;v<=v1;v+=34)for(let u=u0;u<u1;){const n=4+(R()*5|0),L=n*5.2,x=v,z=-(u+L/2);u+=L+9;if(!okPlace(x,z,L*.42)||nearestTrack(x,z)[0]<L*.12+15)continue;const P=jAt(x,z,0,5);if(P.y<1.5)continue;const c=W[R()*W.length|0],rc=RF[R()*RF.length|0];
    g.box(9,7.4,L,{c,r:.9,mode:4,at:P(0,2.9,0)});g.add(roofP(),{c:rc,r:.75,mode:8,s:[9.8,3,L+.4],at:P(0,6.5,0)});for(let k=0;k<n;k++){const q=-L/2+2.6+k*5.2;for(const s of[-1,1]){const Rw=eul([0,s*PI/2,0]);for(const[y,w]of[[1.9,1.5],[5,1.1]]){g.add(quadP(w+.3,1.8),{c:0xf0ece2,r:.6,R:Rw,at:P(s*4.53,y,q+.7)});g.add(quadP(w,1.5),{c:0xffdf9a,r:.3,e:.05,R:Rw,at:P(s*4.56,y,q+.7)})}g.add(quadP(1,2.1),{c:[0x1f3a5a,0x6a1f1c,0x24452e,0x2a2a2c][(k+n)%4],r:.5,R:Rw,at:P(s*4.55,1.1,q-1.3)})}g.box(.9,2.2,1.6,{c,r:.9,mode:4,at:P(0,9.4,q+2.5)})}
    occupied.push([x,z,L*.36],[x,z-L*.3,7],[x,z+L*.3,7])}}
function fsLondon(R){const st=STN[0],g=new GB(),Y=trackAt(st.s)[1];jShed(st,[[-9.5,13,8.5,10],[14.5,11,8.5,10]],{iron:0x4a5c66,roads:[-13,12.5],plats:[[-18.8,3.6],[18.2,3.6]],cars:[[-13,-40,0],[12.5,30,0]]});
  /* the front: two great arches of yellow stock brick, the clock turret between them */
  {const zf=4137,B={c:0xb09c78,r:.88,mode:4},T={c:0xd8c090,r:.85,mode:7};for(const c of[-13,13]){g.box(25,9,5,{...B,at:[c+2,Y+3.5,zf]});for(let k=0;k<14;k++){const a=k/14*PI,b=(k+1)/14*PI;g.seg([c+2-Math.cos(a)*11,Y+8+Math.sin(a)*10,zf+2.6],[c+2-Math.cos(b)*11,Y+8+Math.sin(b)*10,zf+2.6],1.3,T)}for(const q of[1,-1])g.add(arcFanP(21,10,18),{c:0x2c3a44,r:.1,m:.4,rot:[0,q>0?0:PI,0],at:[c+2,Y+8,zf+q*2.6]});g.box(25,13,4,{...B,at:[c+2,Y+14.5,zf-.4]})}
    for(const x of[-26,30]){g.box(1.6,10,142,{...B,at:[x,Y+4,4064]});g.box(2,.7,142.4,{...T,at:[x,Y+9.2,4064]});for(let z=4000;z<4130;z+=9){g.box(2.2,10,1.2,{...B,at:[x,Y+4,z]});for(const q of[-1,1])g.add(quadP(3.4,5),{c:0x26323c,r:.2,m:.3,R:eul([0,q*PI/2,0]),at:[x+q*.84,Y+4.4,z+4.5]})}for(let z=4000;z<4135;z+=16)occupied.push([x,z,9])}
    for(const x of[-25,2,29])g.box(4.6,24,6,{...B,at:[x,Y+11,zf]});g.box(8,12,7,{...B,at:[2,Y+28,zf]});g.box(9,1,8,{...T,at:[2,Y+34,zf]});g.cz(2.4,.3,{c:0xf6f2e4,e:.4,at:[2,Y+29,zf+3.6]},22);g.cyl(5.2,.4,6,4,{c:0x4a4e56,r:.6,rot:[0,PI/4,0],at:[2,Y+37.5,zf]});g.box(60,1.2,6.6,{...T,at:[2,Y+21.6,zf]});occupied.push([2,zf,36])}
  /* St Pancras next door: the red Gothic hotel, its spires and clock tower */
  {const x=-118,z=4080,P=jAt(x,z,0,20),B={c:0x8c5a4a,r:.88,mode:4},T={c:0xd8c4a0,r:.85};g.box(26,26,110,{...B,at:P(0,12,0)});g.add(roofP(),{c:0x4a4e58,r:.7,mode:8,s:[27,12,111],at:P(0,25,0)});for(const[a,b,w,h]of[[12,54,11,58],[12,-54,12,48],[12,20,7,40],[12,-22,7,40]]){g.box(w,h,w,{...B,at:P(a,h/2,b)});g.cyl(w*.74,.1,w*1.9,4,{c:0x4a4e58,r:.6,rot:[0,PI/4,0],at:P(a,h+w*.95,b)});g.box(w+.6,1,w+.6,{...T,at:P(a,h-6,b)})}g.cx(3,.4,{c:0xf6f2e4,e:.4,at:P(17.7,50,54)},20);
    for(let b=-50;b<=50;b+=5)for(const y of[4,10,16,21])g.add(quadP(2.2,3.6),{c:y%4?0xffdc98:0x2a333c,r:.3,e:.08,R:eul([0,PI/2,0]),at:P(13.06,y,b)});occupied.push([x,z,40],[x,z-40,26],[x,z+40,26]);
    /* its train shed: one great pointed span of glass, a hundred feet high */
    const gl=new GB(),x0=-132,W=34,H=33,z1=4020,z2=3830,y=heightAt(x0,3925),f=k=>{const a=k/12*PI;return[x0-Math.cos(a)*W,y+4+Math.pow(Math.sin(a),.8)*H]};for(let k=0;k<12;k++){const[ax,ay]=f(k),[bx,by]=f(k+1),L=Math.hypot(bx-ax,by-ay);(k>2&&k<9?gl:g).box(L,.3,z1-z2,{c:k>2&&k<9?0xa8c8d4:0x4e545c,r:k>2&&k<9?.05:.7,rot:[0,0,Math.atan2(by-ay,bx-ax)],at:[(ax+bx)/2,(ay+by)/2,(z1+z2)/2]});for(let z=z2;z<=z1;z+=15.8)g.seg([ax,ay+.3,z],[bx,by+.3,z],.7,{c:0x5a86a4,r:.5,m:.4})}
    for(const s of[-1,1])g.box(2,9,z1-z2,{...B,at:[x0+s*W,y+3,(z1+z2)/2]});addStatic(gl.mesh({alpha:.5,cast:false,ds:true}));for(let z=z2;z<=z1;z+=38)occupied.push([x0,z,42])}
  fsTerraces(R,g,-3990,-3560,52,390,[0x9c8c70,0x94846a,0x84604e,0xa6967a],[0x4a4e56,0x55585e]);fsTerraces(R,g,-3800,-3560,-150,-60,[0x9c8c70,0x94846a],[0x4a4e56,0x55585e]);fsTerraces(R,g,-3990,-3560,-430,-180,[0x9c8c70,0x94846a,0x84604e],[0x4a4e56,0x55585e]);fsTerraces(R,g,-3340,-3020,-260,300,[0x84604e,0x8e6a56,0x9c8c70],[0x4a4e56,0x5e4a44]);
  addStatic(g.mesh());const zc=3990;buildDistrict(330,zc+30,{radius:170,hmax:70,towers:.5,tree:'round',dense:true});buildDistrict(-360,zc+40,{radius:170,hmax:50,towers:.3,tree:'round',dense:true})}
function fsShires(R){const EN=[0xa8903e,0x5f7a34,0x7a8a3c,0x6a4c30,0xc2a632,0x4e6e2c],s=u=>nearestS(...fsP(u,fsLine(u)[1]));const g=new GB();
  const vil=(u,v,n)=>{const[x,z]=fsP(u,v);jChurch(g,x,z,R()*6,{c:0xa89c84,spire:R()<.6});buildTown(s(u),n,{spread:260,lat0:Math.max(40,Math.abs(v)-90),lat1:150,rightBias:v>0?1:0,walls:[0x8c6654,0xd8ccb0,0xb8a888,0xe8e0cc,0x846050],roofs:[0x6e4a3a,0x5a5d62,0x8a5a3e]})};
  vil(-2480,170,18);vil(-2080,-190,18);vil(-700,210,16);vil(-330,-150,14);addStatic(g.mesh());
  jFields(R,s(-2980),s(-1600),EN,{hedge:true,far:760,skip:.12});jFields(R,s(-930),s(-10),EN,{hedge:true,far:760,skip:.12});jFields(R,s(1420),s(2300),[0x5f7a34,0xa8903e,0x4e6e2c],{hedge:true,far:520,skip:.3});jFields(R,s(2740),s(3280),[0xa8903e,0x5f7a34,0xb89c40],{far:520,skip:.25});
  const an=new GB();for(const[u,v]of[[-2620,70],[-1820,-70],[-640,-40],[-150,130],[1500,-40],[1960,-20],[2820,-70],[3000,-40]])for(let k=0;k<16;k++){const x=v+(R()-.5)*54,z=-(u+(R()-.5)*60);if(okPlace(x,z,1)&&nearestTrack(x,z)[0]>12)ipSheep(an,x,z,R()*6.28)}addStatic(an.mesh())}
function fsYork(R){const st=STN[1],g=new GB();jShed(st,[[-9.5,12,8,8],[13.5,11,8,8]],{iron:0x6a5a48,roof:0x6a6e70,roads:[-13,12],plats:[[-17.8,2.8],[17.6,3]],cars:[[12,-60,0]]});const ST=[0xd8ccb0,0x8c6654,0xb8a888,0xe8e0cc,0x846050],RF=[0x6e4a3a,0x7a4a34,0x5a5d62];
  jMinster(g,215,1390,PI/2,{c:0xdccfae,tower:54,west:50});
  /* the city walls: a white limestone parapet on a grass bank, a bar (gatehouse) in it */
  const W=[];for(let k=0;k<=26;k++){const a=PI*.62+k/26*PI*1.05;W.push([190+Math.cos(a)*140,1330-Math.sin(a)*190])}for(let k=0;k<26;k++){const[a,b]=[W[k],W[k+1]],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(nearestTrack(x,z)[0]<34||!okPlace(x,z,3))continue;const L=Math.hypot(b[0]-a[0],b[1]-a[1]),y=heightAt(x,z),ry=-Math.atan2(b[1]-a[1],b[0]-a[0]),S={c:0xcfc4a8,r:.95,mode:7,rot:[0,ry,0]};g.box(L+.6,4,9,{c:0x54722f,r:.95,rot:[0,ry,0],at:[x,y+.4,z]});g.box(L+.6,4.4,1.6,{...S,at:[x,y+4.4,z]});for(let m=-L/2;m<L/2;m+=2.4)g.box(1.2,1,1.6,{...S,at:[x+Math.cos(ry)*m,y+7,z-Math.sin(ry)*m]});if(k===12){g.box(10,14,9,{...S,at:[x,y+7,z]});for(const s of[-1,1])g.cyl(2,2,17,10,{...S,at:[x+Math.cos(ry)*s*5,y+8,z-Math.sin(ry)*s*5]})}occupied.push([x,z,7])}
  jChurch(g,120,1140,.3,{c:0xcfc4a8});jChurch(g,-150,1290,1.2,{c:0xcfc4a8,spire:false});addStatic(g.mesh());
  buildTown(st.s+20,64,{spread:460,lat0:40,lat1:300,rightBias:.72,walls:ST,roofs:RF,w:7,h:5,hv:3});buildTrackside(st.s-190,st.s+190,{gap:44,hk:.55,towers:0})}
function fsDurham(R){const g=new GB();const[a,b]=FS_DUR;jMinster(g,b,-a,PI/2,{c:0xc0a884,tower:58,west:40,k:.82});addStatic(g.mesh());const c=new GB();jCastle(c,b-20,-(a+92)+18,24,{c:0xb8a07c,b:[[0,0,14,14,20,.3],[6,-6,11,20,11,0]]});addStatic(c.mesh());
  buildTown(nearestS(...fsP(420,-30)),46,{spread:420,lat0:28,lat1:180,rightBias:.45,walls:[0x8c6654,0xc8b898,0x846050,0xe0d6c0],roofs:[0x5a5d62,0x6e4a3a],w:7,h:5,hv:2})}
function fsTyne(R){const st=STN[2],g=new GB();jShed(st,[[-9.5,11,8,8],[12.5,11,8,8]],{iron:0x5a5e58,roads:[12],plats:[[17.4,3]],cars:[[12,40,0]]});
  /* our own crossing: the High Level Bridge, iron bowstrings on tall stone piers */
  {const[s0,s1]=SITES.tyne,n=4,ST={c:0x9a8a70,r:.92,mode:7},IR={c:0x5a6468,r:.55,m:.4};for(let k=0;k<=n;k++){const s=s0+(s1-s0)*k/n,F=frS(s,0,0),p=trackAt(s),gy=heightAt(p[0],p[2])-3;g.box(9,p[1]-1.6-gy,4,{...ST,R:F.R,at:[p[0],(p[1]-1.6+gy)/2,p[2]]});g.box(10,1,5,{...ST,R:F.R,at:[p[0],p[1]-1.9,p[2]]})}
    for(let s=s0;s<s1;s+=2){const F=frS(s+1,0,0),p=trackAt(s+1);g.box(8.6,.8,2.05,{...IR,R:F.R,at:[p[0],p[1]-1.1,p[2]]})}
    for(let k=0;k<n;k++){const a=s0+(s1-s0)*k/n,b=s0+(s1-s0)*(k+1)/n,N=10;for(const lat of[-4,4])for(let q=0;q<N;q++){const u=q/N,v=(q+1)/N,h=w=>7*(1-(2*w-1)**2);g.seg(frS(lerp(a,b,u),lat,h(u)-.4).at,frS(lerp(a,b,v),lat,h(v)-.4).at,.6,IR);g.seg(frS(lerp(a,b,u),lat,-.6).at,frS(lerp(a,b,u),lat,h(u)-.4).at,.25,IR)}for(const lat of[-4,4])g.seg(frS(a,lat,1.1).at,frS(b,lat,1.1).at,.14,IR)}}
  /* the Tyne Bridge downstream, a green arch between granite towers; the Swing Bridge low on the water */
  const u0=FS_TYNE-74,u1=FS_TYNE+74,X=235,GR=0x4a7a5a;jArch(g,fsP(u0,X),fsP(u1,X),5,56,30,8,GR,{n:20,deck:0x586860,over:1.9});for(const u of[u0-6,u1+6])for(const s of[-1,1]){const[x,z]=fsP(u,X+s*12);const y=Math.min(heightAt(x,z),4)-2;g.box(9,44-y,12,{c:0xb8b0a0,r:.9,mode:7,at:[x,(44+y)/2,z]})}
  {const[x,z]=fsP(FS_TYNE,120);g.box(8,1,116,{c:0xa04a40,r:.6,at:[x,5,z]});g.box(12,6,8,{c:0x9a8a70,r:.9,mode:7,at:[x,1.5,z]});g.box(5,8,5,{c:0xf0ece2,r:.6,at:[x,9,z]});for(const s of[-1,1])for(let k=0;k<8;k++){const q=v=>9*(1-(v)**2)+5;const a=-1+k/4,b=a+.25;g.seg([x+s*4,q(a),z+a*44],[x+s*4,q(b),z+b*44],.5,{c:0xa04a40,r:.6})}}
  /* the castle keep and the cathedral's lantern spire */
  {const P=jAt(66,-1000,0,8),S={c:0x8a7a64,r:.95,mode:7};g.box(17,22,19,{...S,at:P(0,10,0)});for(const a of[-1,1])for(const b of[-1,1])g.box(4,26,4,{...S,at:P(a*8,12,b*9)});occupied.push([66,-1000,14]);const Q=jAt(-70,-1240,0,8);jChurch(g,-70,-1240,0,{c:0x9a8a70,spire:false});g.cyl(3.4,3.2,8,8,{...S,at:Q(0,21,-13.5)});g.cyl(2.6,.1,16,8,{...S,at:Q(0,33,-13.5)})}
  ipStadium(g,-330,-1230,72,60,34,{wall:0xd8dce0,seat:0x2a2c30,roof:0xf0f2f4,rib:0xe8eaec});addStatic(g.mesh());
  taHaussmann([210,0,-1190],150,0,4,FS_STONE);taHaussmann([-190,0,-1130],95,0,4,FS_STONE);buildTown(nearestS(...fsP(700,-14)),44,{spread:260,lat0:30,lat1:300,walls:[0x86604e,0x785446,0x96705c],roofs:[0x4a4e56,0x55585e],w:7,h:5});addBoats(5,R,[60,-FS_TYNE-26,700,-FS_TYNE+26],0xc8a050)}
function fsCoastline(R){const g=new GB();const at=(u,v)=>[v,-u];
  jCastle(g,...at(...FS_BAM),54,{c:0x94806c,b:[[0,0,20,24,20,.1],[-26,6,13,13,26,1.4],[26,4,14,15,24,1.5],[4,-22,12,11,18,.3]]});jCastle(g,...at(FS_LIN[0]+30,FS_LIN[1]-10),17,{c:0x9a8a74,b:[[0,0,12,9,16,.4],[5,-4,8,13,8,0]]});
  /* lighthouse on the Bass Rock, white on its ledges; the fishing village under the cliffs; the border sign */
  {const[x,z]=at(...FS_BASS);const y=heightAt(x+28,z);g.cyl(2.4,1.9,12,12,{c:0xf4f2ea,r:.6,at:[x+28,y+5,z]});g.cyl(1.6,1.6,2,10,{c:0xfff0b0,e:1,at:[x+28,y+12,z]});for(let k=0;k<70;k++){const a=R()*6.28,r=R()*76,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r,yy=heightAt(xx,zz);if(yy>6)g.add(sphP(1,5,3),{c:0xf2f0e8,r:.9,s:[2.6,.5,2.2],at:[xx,yy+.1,zz]})}}
  {const u=2690,[ty,vl]=fsLine(u);for(const s of[-1,1]){const x=vl+s*8.5,z=-u,y=heightAt(x,z);for(const q of[-2.6,2.6])g.box(.2,4.6,.2,{c:0xe8e8e4,r:.6,at:[x+q*.8,y+2.2,z]});g.box(5,2.6,.16,{c:s>0?0x1f4fa0:0xf4f2ec,r:.6,at:[x,y+3.6,z]});const C={c:s>0?0xf4f2ec:0xc8202a,r:.6};for(const f of[-1,1]){if(s>0)for(const m of[-1,1])g.box(5.2,.42,.03,{...C,rot:[0,0,m*.48],at:[x,y+3.6,z+f*.1]});else{g.box(5,.5,.03,{...C,at:[x,y+3.6,z+f*.1]});g.box(.5,2.6,.03,{...C,at:[x,y+3.6,z+f*.1]})}}}}
  addStatic(g.mesh());const s=u=>nearestS(...fsP(u,fsLine(u)[1])),W=[0xe8e0cc,0xc8b494,0xb09a7c,0xf0ece0],RF=[0x9a6048,0x8c5a46,0x5a5d62];
  buildTown(s(1960),24,{spread:240,lat0:90,lat1:90,rightBias:1,walls:W,roofs:RF});buildTown(s(2640),52,{spread:260,lat0:30,lat1:180,rightBias:.65,walls:W,roofs:RF,w:7,h:5});buildTown(s(3140),18,{spread:240,lat0:70,lat1:110,rightBias:1,walls:W,roofs:RF});addBoats(9,R,[330,-3000,900,-1500],0xf2efe6)}
function fsEdinburgh(R){const st=STN[3],g=new GB(),S={c:0x8a7c68,r:.92,mode:7},SL={c:0x4a4e56,r:.7,mode:8};jShed(st,[[-9.5,12,7.5,5.5],[13.5,11,7.5,5.5]],{iron:0x5a6468,roof:0x6e7274,roads:[-13,12],plats:[[-17.8,2.8],[17.6,3]],cars:[[-13,30,0],[12,-50,0]]});const at=(u,v)=>[v,-u];
  jCastle(g,...at(...FS_CASTLE),68,{c:0x857868,b:[[0,0,18,32,40,.25],[-34,8,15,25,28,1.3],[34,-6,18,30,26,-.5],[6,-30,14,22,28,1.5],[-6,30,13,42,13,0]]});
  /* the Scott Monument: a blackened Gothic spire on four legs, the statue under it */
  {const P=jAt(...at(3905,74),0,6),B={c:0x5e5548,r:.95,mode:7};for(const a of[-1,1])for(const b of[-1,1]){g.box(3,20,3,{...B,at:P(a*6,10,b*6)});g.cyl(1.5,.05,8,4,{...B,at:P(a*8,22,b*8)});g.seg(P(a*9,2,b*9),P(a*5,19,b*5),1.4,B)}g.box(14,3,14,{...B,at:P(0,21,0)});for(const[w,h,y]of[[9,14,29],[6,12,41]]){g.box(w,h,w,{...B,at:P(0,y,0)});for(const a of[-1,1])for(const b of[-1,1])g.cyl(.9,.05,7,4,{...B,at:P(a*w/2,y+h/2+2.5,b*w/2)})}g.cyl(3.4,.05,18,8,{...B,at:P(0,55,0)});g.box(2,3,2,{c:0xe8e4da,r:.6,at:P(0,3,0)});occupied.push([...at(3905,74),14])}
  /* the Balmoral's clock tower at the end of Princes Street; the monuments on Calton Hill */
  {const P=jAt(...at(3745,78),0,16);g.box(38,26,40,{c:0xb09a7a,r:.88,mode:9,at:P(0,12,0)});g.box(40,1.4,42,{c:0xc4b090,r:.85,at:P(0,25,0)});g.add(roofP(),{...SL,s:[39,8,41],at:P(0,25.6,0)});g.box(10,52,10,{c:0xb09a7a,r:.88,mode:7,at:P(-14,25,0)});for(let k=0;k<4;k++){const a=k*PI/2;g.add(cylP(3,3,.3,22),{c:0xf6f2e4,e:.45,R:mulR(eul([0,a,0]),eul([PI/2,0,0])),at:P(-14+Math.sin(a)*5.1,44,Math.cos(a)*5.1)})}g.add(sphP(5.4,14,8),{...SL,s:[1,1.1,1],at:P(-14,51,0)});g.cyl(1.4,.1,8,8,{...SL,at:P(-14,59,0)});occupied.push([...at(3745,78),28])}
  {const[x,z]=at(3560,250),y=heightAt(x,z);for(let k=0;k<12;k++){const a=k<8?[k*3-10.5,0]:[k%2?-10.5:10.5,-3-3*((k-8)>>1)];g.cyl(.9,.8,10,10,{c:0xa89a84,r:.9,at:[x+a[0],y+6,z+a[1]]})}g.box(25,2,3,{c:0xa89a84,r:.9,at:[x,y+12,z]});g.box(26,1.6,12,{c:0x9a8c76,r:.9,mode:7,at:[x,y+.6,z-4]});g.cyl(3.4,2.4,28,12,{c:0x9a8c76,r:.9,mode:7,at:[x+34,heightAt(x+34,z+10)+13,z+10]});occupied.push([x,z,24],[x+34,z+10,8])}
  /* the Old Town: tall stone tenements stepping down the ridge from the castle, St Giles' crown among them */
  for(let u=3530;u<3950;u+=15)for(const row of[0,1,2]){const v=-150-row*30-R()*4,[x,z]=at(u,v);if(!okPlace(x,z,8)||nearestTrack(x,z)[0]<40)continue;const P=jAt(x,z,0,6),h=18+R()*12;g.box(15,h+4,14.4,{c:[0x9a8a72,0x8a7c68,0xa89878,0x7c7060][R()*4|0],r:.92,mode:9,at:P(0,h/2-2,0)});g.add(roofP(),{...SL,s:[15.6,7,14.8],at:P(0,h,0)});g.box(2,6,3,{...S,at:P(0,h+5,6)});occupied.push([x,z,7])}
  jChurch(g,...at(3720,-262),PI/2,{c:0x857868,spire:false});g.cyl(4,.6,11,8,{...S,at:[-262-13.5,heightAt(-262,-3720)+24,-3720]});addStatic(g.mesh());
  taHaussmann([260,0,-3900],190,0,4,FS_STONE);taHaussmann([190,0,-3640],90,0,4,FS_STONE);taHaussmann([-330,0,-3790],70,0,4,FS_STONE);buildTown(nearestS(...fsP(3380,20)),50,{spread:320,lat0:30,lat1:260,rightBias:.55,walls:[0xa89878,0x9a8a72,0xc8b898],roofs:[0x4a4e56,0x55585e],w:8,h:7,hv:4});
  for(let k=0;k<44;k++){const[x,z]=at(3700+R()*330,-40-R()*70);if(okPlace(x,z,3)&&nearestTrack(x,z)[0]>30)(SC.extraTrees=SC.extraTrees||[]).push([x,z,'round'])}}
