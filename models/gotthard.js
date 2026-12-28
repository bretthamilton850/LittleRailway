'use strict';
/* ---------- the Gotthard: Zurich to Lugano over the old mountain line, today ----------
   Out of Zurich beside its lake, past Lake Zug and the Rigi, along the cliffs of Lake Lucerne and up the Reuss valley to Wassen,
   where the line climbs in a double loop: twice it turns right round inside the mountain, and so passes the same white church
   three times, below it, level with it and above it. Goschenen, the summit tunnel, and out into Italian Switzerland at Airolo;
   down the Leventina round a spiral tunnel, Bellinzona under its three castles, Monte Ceneri, and Lugano on its lake.
   The train runs south along +x, so here x is south and z west: daycycle.gd SOUTHWARD turns the sun to match and hud.gd
   turns the map. A running clock (daycycle.gd CLOCK). Buffer stops at both ends; the Re 460's train is push-pull. */
const GT_L1=[560,-35],GT_L2=[-120,115],GT_LR=75;   // Wassen's two loops: middles and radius
const GT_SP=[2330,140],GT_SR=120;                  // the spiral in the Leventina
const GT_X=[2260,20];                              // where it comes out under its own line
const GT_RAV=338;                                  // the Meienreuss's ravine, crossed on all three levels
const GT_PTS=[[-3560,12,0],[-3400,12,0],[-3190,12,0],[-2960,12,20],[-2720,12,40],[-2500,14,30],[-2280,13,0],[-2080,12,-20],[-1880,14,-20],[-1700,15,0],[-1520,12,30],[-1320,10,50],[-1120,10,40],[-920,10,20],[-720,11,0],[-540,14,-30],[-360,19,-80],[-180,24,-108],[0,29.5,-112],[200,35.5,-110],[400,41.5,-110],
  ...[0,30,60,90,120,150,180].map(a=>[GT_L1[0]+GT_LR*Math.sin(a*Math.PI/180),46.3+a/30*1.18,GT_L1[1]-GT_LR*Math.cos(a*Math.PI/180)]),[400,58.2,40],[200,64.2,40],[30,69.3,40],
  ...[0,30,60,90,120,150,180].map(a=>[GT_L2[0]-GT_LR*Math.sin(a*Math.PI/180),73.8+a/30*1.18,GT_L2[1]-GT_LR*Math.cos(a*Math.PI/180)]),[30,85.4,190],[200,90.5,190],[400,96.5,190],[600,102,182],[780,106,140],[920,108,80],[1060,108,42],[1180,108,40],[1310,108,40],[1480,109,40],[1700,109,30],[1850,107,20],[2000,103,20],[2180,97.5,20],
  ...[0,30,60,90,120,150,180,210,240,270,300].map((a,k)=>[GT_SP[0]+GT_SR*Math.sin(a*Math.PI/180),92.5-k*2.2,GT_SP[1]-GT_SR*Math.cos(a*Math.PI/180)]),[2260,68,20],[2295,65.6,-39],[2354,62.7,-97],[2450,59,-132],[2586,54,-132],[2740,48.5,-90],[2860,44,-50],[2980,41,-30],[3120,41,-30],[3260,41,-30],[3420,37,0],[3580,31,20],[3720,25,10],[3830,22,0],[3960,22,0],[4120,22,0]];
/* streams high up, where the sea-level water can't reach: lines of [x, z] with a half width; glStreams draws them */
const GT_REUSS=[[-800,-70],[-620,-95],[-420,-160],[-200,-205],[0,-218],[200,-212],[338,-222],[560,-205],[760,-130],[900,10],[1040,-62],[1180,-72],[1330,-70],[1420,-150],[1440,-420]],GT_MEIEN=[[338,-222],[334,-110],[340,40],[336,190],[350,330],[420,560]],
  GT_TIC=[[1830,-260],[1900,-70],[2060,-62],[2200,-120],[2300,-215],[2460,-222],[2620,-215],[2780,-190],[2920,-150],[3120,-128],[3290,-150],[3420,-330],[3480,-900]];
const GT_CHURCH=[196,-34];
function gtGround(x,z){const L=jLine(x,z),d=L.d,lat=L.lat,n=fbm(x/300,z/300,4,901),n2=fbm(x/70,z/70,3,902),R=clR,lift=(a,b,H)=>sstep(a,b,d)*H;let h=L.y-1.4+n2*1.2*sstep(16,50,d);
  /* Zurich and the hills by its lake */
  h+=R(x,-9000,-2620,120)*(sstep(240,760,z)*120*(.7+.6*n)+fbm(x/200,z/200,2,903)*4*sstep(60,200,d));
  if(x<-2560){const a=R(x,-3240,-2620,70),s=-135-22*Math.sin(x/170);h=lerp(h,lerp(-8,h,sstep(s-24,s+24,z)),a*(1-sstep(-640,-820,z)));h+=a*sstep(-760,-1100,z)*110}
  h+=R(x,-2560,-2440,40)*56*(.8+.4*n);                                                                                  // the ridge its tunnel goes under
  /* Lake Zug on the right, the Rigi beyond, and the slope the rocks of Goldau came down on the left */
  {const a=R(x,-2350,-1930,70),s=70+18*Math.sin(x/140);h=lerp(h,lerp(h,-8,sstep(s-22,s+26,z)),a);h+=sstep(560,980,z)*R(x,-2700,-1500,200)*190*(.8+.4*n)}
  h+=330*Math.exp(-(((x+1790)/230)**2+((z-520)/200)**2))*(1+.25*n2)+R(x,-2300,-1500,160)*sstep(120,620,-z)*230*(.65+.6*n);
  /* Lake Lucerne's southern arm: deep water on the right, cliffs on the left and across the lake */
  {const a=R(x,-1560,-790,60);if(a>0){h+=a*((lat<0?sstep(20,250,d)*270*(.6+.55*Math.abs(n)+.25*n):0)+n2*9*sstep(24,80,d));const w=lat>0?d:-d;h=lerp(h,-9,a*sstep(26,62,w)*(1-sstep(430,500,w)));h+=a*sstep(470,860,w)*330*(.65+.7*Math.abs(n))}}
  /* the Reuss valley, narrowing */
  {const a=R(x,-790,1390,90),v=lerp(150,60,sstep(-700,-250,x));h+=a*(lift(v,v+430,310)*(.6+.8*Math.abs(n))+n2*9*sstep(40,130,d))}
  /* Wassen: the hillock with the church on it, the spurs the loops turn in */
  {const q=Math.hypot(x-GT_CHURCH[0],(z-GT_CHURCH[1])*1.1);if(q<90)h=lerp(h,55.6,1-sstep(22,64,q));
   for(const[c,sx,y]of[[GT_L1,1,74],[GT_L2,-1,100]]){const u=(x-c[0])*sx,r=Math.hypot(x-c[0]-sx*46,z-c[1]);h=Math.max(h,lerp(h,y+n2*6+20*Math.exp(-((r/70)**2)),sstep(4,40,u)*(1-sstep(96,210,r))))}}
  /* the Gotthard itself */
  h+=R(x,1420,1780,70)*(250+120*n)*(.35+.65*sstep(10,260,Math.abs(z-30)));
  h+=R(x,1330,1990,130)*lift(70,480,190)*(.7+.6*Math.abs(n));
  /* the Leventina, and the mountain the spiral turns in */
  {const a=R(x,1900,2880,120);h+=a*(lift(74,480,290)*(.6+.8*Math.abs(n))+n2*8*sstep(40,120,d))}
  {const r=Math.hypot(x-GT_SP[0],z-GT_SP[1]-24);if(r<330){const m=92+74*Math.exp(-((r/140)**2))+n2*7;h=lerp(h,Math.max(h,m),(1-sstep(200,330,r))*sstep(46,78,z))}}
  /* Bellinzona's wide valley, its castle rocks */
  h+=R(x,2880,3400,110)*lift(230,640,300)*(.65+.7*Math.abs(n));for(const[a,b,r,H]of GT_ROCKS)h+=H*Math.exp(-((Math.hypot(x-a,z-b)/r)**4));
  /* Monte Ceneri */
  h+=R(x,3410,3560,60)*(78+40*n)+R(x,3380,3640,90)*lift(60,380,150)*(.7+.6*n);
  /* Lugano: the town going down to the lake, Monte Bre and San Salvatore standing over the water */
  if(x>3500){const a=sstep(3600,3740,x);h=lerp(h,lerp(h,3.2,sstep(34,130,-z)),a);h=lerp(h,lerp(h,-9,sstep(138,176,-z+14*Math.sin(x/90))),a);h+=a*lift(90,560,170)*sstep(-20,170,z)*(.7+.6*n);
    h=Math.max(h,-9+275*Math.exp(-(((x-3800)/150)**2+((z+700)/170)**2))*(1+.2*n2),-9+262*Math.exp(-(((x-4500)/120)**2+((z+330)/130)**2))*(1+.2*n2));h+=a*sstep(900,1200,-z)*230*(.7+.6*n);if(x>4560)h=lerp(h,46+70*n,sstep(4620,4900,x)*(1-sstep(90,30,Math.abs(z))*.3))}
  /* the streams' beds */
  h-=16*(1-sstep(9,30,Math.abs(x-GT_RAV-4*Math.sin(z/60))))*sstep(-232,-205,z)*(1-sstep(250,420,z))*(1-sstep(300,360,Math.abs(z)));
  {const q=clD(x,z,GT_REUSS);if(q<70&&x>-860)h-=lerp(8,3.5,sstep(860,1000,x)*(1-sstep(1300,1400,x)))*(1-sstep(8,34,q))}{const q=clD(x,z,GT_TIC);if(q<70)h-=6*(1-sstep(9,34,q))}
  return h}
const GT_ROCKS=[[3085,112,46,20],[3200,-262,52,34],[3010,-330,56,74]];   // Castelgrande, Montebello, Sasso Corbaro
SCENES.gotthard=sceneGotthard;
function sceneGotthard(){const L=platLen('gotthard'),fl=[[-14,20],[16,22]],sg={sign:'#23409a',signText:'#ffffff'};
  const city=(x,z)=>{let k=0;for(const[a,b,r]of[[-3440,60,460],[3120,60,230],[3960,-20,300]])k=Math.max(k,1-sstep(r*.55,r,Math.hypot((x-a)*.85,z-b)));return k};
  return{id:'gotthard',closed:false,cell:20,margin:1050,flatW:28,water:0,water3:0x1c5468,wshallow:0x4fa0a0,grass:true,ballast:0x7e7a72,sleeper:0x57504a,rockK:.9,bridgeCol:0x8c887e,
  sky:{top:0x3a78cc,hor:0xd2e2f0,sun:[-.4,.62,.5],sunC:0xfff3e4,gnd:0x78906a,cloud:.5,exp:.82,fog:1/3200},
  g:{snowL:232,sandL:-999},tp:{grassA:0x3a6a2a,grassB:0x6c9038,dry:0x8a9050,rock:0x74706a,snow:0xe6ecf3,sand:0x8c8468,grav:0x76777a},
  pts:GT_PTS.map(p=>p.slice()),flatStations:true,nat:gtGround,
  post(x,z,h){const a=x-GT_X[0],b=z-GT_X[1];if(Math.hypot(a,b)<66){const q=Math.abs(a*.866+b*.5),t=-a*.5+b*.866;h=Math.min(h,68-1.7-t*-.035+Math.max(0,q-12)*.86)}return applyFlatSpots(x,z,h)},   // the ground under the crossing belongs to the lower line
  paveF(x,z){return (x<0?.72:x>3500?.5:.12)*city(x,z)},grassK(x,z){return 1-.8*city(x,z)},
  flags(){const at=(x,z)=>nearestS(x,z),arc=(c,r,sx,a)=>at(c[0]+sx*r*Math.sin(a*PI/180),c[1]-r*Math.cos(a*PI/180)),tun=(a,b)=>{flagRange(a,b,F_TUN);return[a,b]};SITES.gt={};
    SITES.gt.ri=tun(at(-2548,32),at(-2440,24));SITES.gt.ax=tun(at(-1690,1),at(-1610,16));SITES.gt.l1=tun(arc(GT_L1,GT_LR,1,16),arc(GT_L1,GT_LR,1,166));SITES.gt.l2=tun(arc(GT_L2,GT_LR,-1,16),arc(GT_L2,GT_LR,-1,166));SITES.gt.top=tun(at(1392,40),at(1806,23));SITES.gt.sp=tun(arc(GT_SP,GT_SR,1,24),arc(GT_SP,GT_SR,1,276));SITES.gt.ce=tun(at(3412,0),at(3556,18));
    /* the bridges: the ravine three times, the Reuss below Goschenen, the spiral's crossing */
    const br=(k,s0,s1)=>{let a=-1,b=-1;for(let s=s0;s<s1;s+=1){const p=trackAt(s);if(gtGround(p[0],p[2])<p[1]-4.4){if(a<0)a=s;b=s}}if(a<0){SITES.gt[k]=null;return}SITES.gt[k]=[a-4,b+4];flagRange(a-4,b+4,F_BRIDGE|F_NOBRIDGE)};
    for(const[k,z]of[['b1',-110],['b2',40],['b3',190]]){const s=at(GT_RAV,z);br(k,s-46,s+46)}{const s=at(905,85);br('b4',s-60,s+60)}
    const s=at(2205,20),e=at(2318,20);SITES.gt.over=[s,Math.min(e,SITES.gt.sp[0]-6)];flagRange(SITES.gt.over[0],SITES.gt.over[1],F_BRIDGE|F_NOBRIDGE)},
  stations:[{name:'Zurich',at:[-3400,0],len:L,style:'terminal',...sg,flat:[[-14,24],[16,26],[40,26]],people0:44},{name:'Goschenen',at:[1180,40],len:L,style:'country',...sg,flat:fl,people0:14},{name:'Bellinzona',at:[3120,-30],len:L,style:'terminal',...sg,flat:fl,people0:24},{name:'Lugano',at:[3960,0],len:L,style:'terminal',...sg,flat:[[-14,18],[16,22]],people0:36}].map(s=>({...s,name:{Zurich:'Z\u00fcrich',Goschenen:'G\u00f6schenen'}[s.name]||s.name})),
  rocks:{n:2600,cols:[0x8a8780,0x76736d,0x9c9890,0x6a6862],size:[.5,3.6],dens:(x,z,h)=>h<1||city(x,z)>.15?0:Math.max(.05+.95*sstep(120,240,h),.9*clR(x,-2050,-1600,60),.4*clR(x,300,380,20))},
  trees:{n:23000,t:[['pine',.8],['round',.12],['bush',.08]],pick:(x,z,h,t,R)=>h>225?'snowpine':x>2850&&t==='pine'?(h>130?t:R()<.75?'round':'bush'):x<-2450&&t==='pine'?(R()<.5?'round':t):t,
    dens(x,z,h,d){if(h<1.5||h>300||d<11)return 0;const f=d<28?.03:1,q=Math.hypot(x-GT_CHURCH[0],z-GT_CHURCH[1]);if(q<120&&z<34&&z>-104)return .015;const w=x>-160&&x<560&&z>-104&&z<184?.1:1,floor=x>-790&&x<2900&&d<62?.16:1;return f*w*floor*(1-.95*city(x,z))*(h>225?.35:1)*(.55+.45*sstep(-.15,.2,fbm(x/220,z/220,3,905)))*(x<-1600||x>2880?.55:1)}},
  decorate(R){for(const[x,z,r]of[[130,20,26],[160,-8,16],[158,-40,14],[100,262,26],[112,228,20],[2182,-62,30],[2215,-30,24]])occupied.push([x,z,r]);gtZurich(R);gtLakes(R);gtWassen(R);gtGoschenen(R);gtLeventina(R);gtBellinzona(R);gtLugano(R);gtStreams();gtCows(R);gtFar();
    jSights([['Lake Zurich','the Alps are at the far end of it',-3080,8],['Lake Zug','and the Rigi, "the Queen of the Mountains"',-2330,6],['Tell\'s Chapel','where William Tell leapt from his captor\'s boat, says the legend',-1330,49],['Lake Lucerne','cliffs on one side, deep water on the other',-1000,28],
      ['Wassen church','the first look: we are below it',250,-110,[130,75,20]],['Wassen church again','the line has turned round in the mountain: now we are level with it',330,40],['Wassen church, a third time','round once more, and now we look down on it',190,190,[100,118,262]],
      ['The Gotthard Tunnel','fifteen kilometres long, and the longest in the world when it opened in 1882',1330,40],['Ticino','the signs are in Italian now',1880,20],['The spiral tunnel','round inside the mountain and out underneath our own line',2170,20,[2182,96,-62]],
      ['Bellinzona','three castles guard the way over the Alps',2900,-44],['Lake Lugano','palm trees, and the Alps behind us',3680,14]])}}}
/* ---------- parts ---------- */
/* a chalet: white walls below, dark timber above, a broad roof, a balcony with red geraniums */
function gtChalet(g,x,z,yaw,R,k=1){const P=jAt(x,z,yaw,6);if(P.y<1.5)return;const w=(8+R()*3)*k,d=(8+R()*2)*k,T={c:[0xa07a54,0xb08860,0x90704e][R()*3|0],r:.88,mode:2,R:P.R},W={c:0xe8e2d4,r:.88,mode:3,R:P.R};g.box(w,5.4,d,{...W,at:P(0,.9,0)});g.box(w+.3,3.2,d+.3,{...T,at:P(0,5,0)});g.add(roofP(),{c:[0x57524e,0x6a4a3e,0x4c5056][R()*3|0],r:.75,mode:8,s:[w+3.4,2.7*k,d+3],R:P.R,at:P(0,6.5,0)});
  g.box(w+.6,.2,1.3,{...T,at:P(0,3.5,d/2+.6)});g.box(w+.6,.8,.12,{...T,at:P(0,4,d/2+1.2)});for(let a=-w/2+1;a<w/2;a+=1.5)g.box(.8,.3,.26,{c:0xb05a50,r:.85,R:P.R,at:P(a,4.5,d/2+1.28)});for(const s of[-1,1])for(const a of[-w*.28,w*.28])for(const y of[1.9,5]){g.box(1,1.2,.1,{c:0xffdf9a,e:.16,R:P.R,at:P(a,y,s*(d/2+.2))});for(const e of[-.75,.75])g.box(.42,1.3,.12,{c:0x3f6a4a,r:.7,R:P.R,at:P(a+e,y,s*(d/2+.2))})}occupied.push([x,z,w*.85])}
/* a Ticino house: rough stone or pastel plaster under a stone or tile roof */
function gtCasa(g,x,z,yaw,R,stone){const P=jAt(x,z,yaw,6);if(P.y<1.5)return;const w=8+R()*4,h=stone?6+R()*2:7+(R()*3|0)*3,c=stone?0x8e887c:[0xe8c89a,0xe0b088,0xeadcb8,0xd8a890,0xf0e4cc,0xd4b898][R()*6|0];g.box(w,h+3,9,{c,r:.9,mode:stone?7:3,R:P.R,at:P(0,h/2-1.5,0)});g.add(roofP(),{c:stone?0x86827a:0x9a6a56,r:.8,mode:8,s:[w+1.4,2.6,10.4],R:P.R,at:P(0,h,0)});
  for(const s of[-1,1])for(let a=-w/2+1.8;a<w/2-1;a+=2.7)for(let y=1.8;y<h-.8;y+=3){g.box(1,1.6,.1,{c:0xffdf9a,e:.14,R:P.R,at:P(a,y,s*4.54)});if(!stone)for(const e of[-.76,.76])g.box(.46,1.7,.12,{c:0x4a7058,r:.7,R:P.R,at:P(a+e,y,s*4.55)})}occupied.push([x,z,w*.75])}
const gtTown=(g,R,x0,x1,z0,z1,n,f)=>{let k=0;for(let t=0;t<n*9&&k<n;t++){const x=lerp(x0,x1,R()),z=lerp(z0,z1,R());if(!okPlace(x,z,9)||nearestTrack(x,z)[0]<22)continue;const y=heightAt(x,z);if(y<2||Math.abs(heightAt(x+8,z)-y)>5||Math.abs(heightAt(x,z+8)-y)>5)continue;f(x,z,((R()*4|0)+(R()-.5)*.3)*PI/2);k++}};
/* a tunnel mouth in dressed stone with a name over it, as tall as the hill is there, and solid ground under the line in front */
function gtPortal(g,s,dir,txt){const F=frS(s+dir*1.4,0,0),S={c:0xb4ad9a,r:.93,mode:7,R:F.R},y=trackAt(s)[1];let H=12.6;for(const e of[-5.6,0,5.6]){const q=frS(s-dir*1.5,e,0).at;H=Math.max(H,heightAt(q[0],q[2])-y+1)}H=Math.min(H,34);
  for(const x of[-6.2,6.2])g.box(3.4,H+2,2.2,{...S,at:placeIn(F,[x,H/2-1,0])});g.box(15.8,H-8.2,2.2,{...S,at:placeIn(F,[0,(H+8.2)/2,0])});g.box(16.6,.8,2.8,{...S,c:0xc8c2b2,at:placeIn(F,[0,H+.2,0])});g.box(16.2,.5,2.5,{...S,c:0xc8c2b2,at:placeIn(F,[0,12.5,0])});
  for(let q=0;q<36;q+=2){const p=trackAt(s+dir*(q+1));if(p[1]-heightAt(p[0],p[2])>4.5)break;const B=frS(s+dir*(q+1),0,0);g.box(11.3,3.4,2.1,{c:0x8c8578,r:.95,mode:7,R:B.R,at:[p[0],p[1]-2.9,p[2]]})}
  if(txt){const t=new GB(),tex=textTex(512,96,(c,w,h)=>{c.fillStyle='#a8a292';c.fillRect(0,0,w,h);c.fillStyle='#3a362e';c.font='700 60px Georgia, serif';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,w/2,h/2+4)});t.add(quadP(9,1.7),{c:0xffffff,r:.9,R:dir<0?mulR(F.R,eul([0,PI,0])):F.R,at:placeIn(F,[0,10.4,dir*1.16])});addStatic(t.mesh({tex}))}}
/* ---------- Zurich ---------- */
function gtZurich(R){const st=STN[0],g=new GB(),out=[],LS={c:0xcfc6b0,r:.82,mode:7};jShed(st,[[-9.5,13,9,9],[14.5,11,9,9]],{iron:0x4e5a58,roof:0x626a6c,roads:[-13,12.5],plats:[[-18.8,3.6],[18.2,3.6]],cars:[[-13,-10,0],[12.5,24,1]]});
  /* the Hauptbahnhof's stone front, its great arch and clock across the end of the tracks */
  {const P=jAt(-3602,4,PI/2,24);clFront(g,P,40,30,22,{c:0xcfc4a8,n:1,aw:17,both:true,clock:true});for(const s of[-1,1]){g.box(42,20,19,{c:0xcfc4a8,r:.72,mode:9,R:P.R,at:P(s*41,9,0)});g.box(43,1.4,20,{...LS,R:P.R,at:P(s*41,19.6,0)});g.box(12,27,21,{c:0xcfc4a8,r:.8,mode:7,R:P.R,at:P(s*62,12,0)});g.cyl(8.8,2,7,4,{c:0x5a6a66,r:.6,R:mulR(P.R,eul([0,PI/4,0])),at:P(s*62,29,0)})}for(let q=-66;q<=66;q+=22)occupied.push([-3602,4+q,17]);out.push([-3602,4,80])}
  /* the old town by the lake: the Grossmunster's twin towers, the Fraumunster's green needle, St Peter's enormous clock */
  const S={c:0xb4a992,r:.88,mode:7},GN={c:0x5f8f80,r:.6,m:.15};
  {const P=jAt(-3270,-118,.3,14);g.box(16,17,40,{...S,R:P.R,at:P(0,7,8)});g.add(roofP(),{c:0x8a5a48,r:.75,mode:8,s:[17.6,7,41],R:P.R,at:P(0,15.4,8)});for(const s of[-1,1]){g.box(8.4,38,8.4,{...S,R:P.R,at:P(s*6.4,18,-14)});g.cyl(5,4.4,6,8,{...S,at:P(s*6.4,40,-14)});g.add(sphP(4.6,14,8),{...GN,s:[1,1.25,1],at:P(s*6.4,43,-14)});g.cyl(.7,.1,5,6,{...GN,at:P(s*6.4,51,-14)})}occupied.push([-3270,-118,30]);out.push([-3270,-118,44])}
  {const P=jAt(-3330,-88,.1,10);g.box(11,14,30,{...S,c:0xc0b8a4,R:P.R,at:P(0,6,0)});g.add(roofP(),{c:0x5a5450,r:.75,mode:8,s:[12.4,7,31],R:P.R,at:P(0,13,0)});g.box(6,28,6,{...S,c:0xc0b8a4,R:P.R,at:P(0,13,-13)});g.cyl(4.2,.1,24,8,{...GN,at:P(0,39,-13)});occupied.push([-3330,-88,20]);out.push([-3330,-88,32])}
  {const P=jAt(-3330,92,.2,10);g.box(13,12,26,{c:0xe4dcc8,r:.85,mode:7,R:P.R,at:P(0,5,0)});g.add(roofP(),{c:0x8a5a48,r:.75,mode:8,s:[14.4,6,27],R:P.R,at:P(0,11,0)});g.box(8,30,8,{...S,R:P.R,at:P(0,14,-14)});g.cyl(5.8,.1,17,4,{c:0x4e5458,r:.7,mode:8,R:mulR(P.R,eul([0,PI/4,0])),at:P(0,37.5,-14)});for(let k=0;k<4;k++){const a=k*PI/2+.2,c=P(0,24.5,-14);g.add(cylP(3.8,3.8,.3,24),{c:0x26406a,r:.5,e:.08,R:mulR(eul([0,a,0]),eul([PI/2,0,0])),at:[c[0]+Math.sin(a)*4.1,c[1],c[2]+Math.cos(a)*4.1]});g.seg([c[0]+Math.sin(a)*4.4,c[1],c[2]+Math.cos(a)*4.4],[c[0]+Math.sin(a)*4.4,c[1]+3,c[2]+Math.cos(a)*4.4],.34,{c:0xf0d070,e:.4})}occupied.push([-3330,92,20]);out.push([-3330,92,32])}
  clTower(g,-3560,250,[[28,28,100]],0x3f7a78,{r:.2,trim:0x4a8a86});out.push([-3560,250,30]);                                   // the green glass tower out by the freight yard
  addStatic(g.mesh());for(const c of[[-3400,-205,150],[-3420,190,190],[-3660,120,150],[-3660,-140,150],[-3180,170,130]])taHaussmann([c[0],0,c[1]],c[2],0,4,[0xe4dcc8,0xd8ccb0,0xe8d8b4,0xd0c4ac]);buildTown(nearestS(-3000,16),60,{spread:420,lat0:30,lat1:260,rightBias:.85,walls:[0xf0e8d8,0xe8d8b8,0xd8ccb8,0xffffff],roofs:[0x7a4a3c,0x5a5450,0x8a5a48]});addBoats(16,R,[-3200,-560,-2660,-190],0xf6f4ee)}
/* a lake steamer with its paddle box, a red funnel and the Swiss flag */
function gtSteamer(g,x,z,yaw){const RR=eul([0,yaw,0]),P=(a,b,c)=>[x+RR[0]*a+RR[6]*c,b,z+RR[2]*a+RR[8]*c],W={c:0xf4f0e6,r:.5,R:RR};g.box(7,2.4,44,{...W,at:P(0,1,0)});g.box(5,2.2,6,{...W,at:P(0,1,24)});g.box(13,3.4,9,{...W,at:P(0,2,0)});g.box(8.6,.3,46,{c:0x8a6a44,r:.8,mode:2,R:RR,at:P(0,2.4,0)});g.box(6.6,2.4,30,{...W,at:P(0,3.6,-2)});g.box(8.4,.24,34,{...W,at:P(0,5,-2)});g.box(4,2,5,{...W,at:P(0,6.2,8)});g.cyl(1.1,1,6,12,{c:0xc83028,r:.5,at:P(0,8,1)});g.cyl(1.14,1.14,1,12,{c:0x26282a,r:.6,at:P(0,11,1)});for(const s of[-1,1])for(let q=-15;q<12;q+=2.4)g.box(.1,1.1,1.5,{c:0x2a3a44,r:.1,m:.4,R:RR,at:P(s*3.34,3.7,q)});g.seg(P(0,2,-22),P(0,7,-23),.14,{c:0xe0d8c8});g.box(.1,2,2.2,{c:0xd82a22,r:.7,R:RR,at:P(0,6,-24.2)});g.box(.14,1.3,.4,{c:0xffffff,r:.7,R:RR,at:P(0,6,-24.2)});g.box(.14,.4,1.3,{c:0xffffff,r:.7,R:RR,at:P(0,6,-24.2)})}
/* ---------- Lake Zug, Goldau's fallen rocks, Lake Lucerne ---------- */
function gtLakes(R){const g=new GB();gtSteamer(g,-2160,250,1.2);gtSteamer(g,-1180,270,1.5);gtSteamer(g,-2900,-330,1.4);
  gtTown(g,R,-2400,-1900,-230,-30,26,(x,z,y)=>gtChalet(g,x,z,y,R));gtTown(g,R,-1880,-1720,30,150,14,(x,z,y)=>gtChalet(g,x,z,y,R));jChurch(g,-2090,-110,.3,{c:0xeee8da});
  /* boulders as big as houses, where the mountain came down on Goldau in 1806 */
  for(let k=0;k<46;k++){const x=-1980+R()*340,z=-40-R()*230;if(!okPlace(x,z,7)||nearestTrack(x,z)[0]<22)continue;const r=2+R()*5,y=heightAt(x,z);g.box(r*1.6,r*1.3,r*1.4,{c:[0x8a867e,0x76726a,0x96907e][R()*3|0],r:.96,mode:7,rot:[R()*.8,R()*6,R()*.8],at:[x,y+r*.3,z]});occupied.push([x,z,r+2])}
  /* the galleries over the line under the cliffs: a roof on pillars, open to the lake */
  for(const[x0,x1]of[[-1470,-1392],[-1210,-1130],[-900,-846]]){const s0=nearestS(x0,trackZ(x0)),s1=nearestS(x1,trackZ(x1)),C={c:0xa49e90,r:.92,mode:3};for(let s=s0;s<s1;s+=4){const F=frS(s+2,0,0),P=lp=>placeIn(F,lp),B=o=>({...C,R:F.R,at:o});g.box(12.4,.9,4.05,B(P([0,8.1,0])));g.box(1.1,10,4.05,B(P([5.7,3.2,0])));g.box(13,1.4,4.05,{...B(P([.4,9.1,0])),c:0x6a7a4a,mode:0});if(Math.round((s-s0)/4)%2===0)g.box(1,9.6,1,B(P([-5.6,3,0])));g.box(.9,2.2,4.05,B(P([-5.6,-.6,0])))}}
  /* Tell's chapel on its rock at the water's edge */
  {const F=frS(nearestS(-1270,48),44,0),x=F.at[0],z=F.at[2],y=2.4;g.box(20,7,16,{c:0x8c877c,r:.95,mode:7,rot:[0,.4,0],at:[x,-.8,z]});g.box(8,6,9,{c:0xefe8da,r:.85,mode:3,at:[x,y+3,z]});for(const a of[-2,2])g.add(arcFanP(2.8,1.4,12),{c:0x7a4a34,r:.7,rot:[0,0,0],at:[x+a,y+4.2,z+4.56]});for(const a of[-2,2])g.add(quadP(2.8,3.4),{c:0x7a4a34,r:.7,at:[x+a,y+2.4,z+4.56]});g.add(roofP(),{c:0x8a4a3a,r:.75,mode:8,s:[9.6,3.6,10.6],at:[x,y+6,z]});g.box(1.4,2.2,1.4,{c:0xefe8da,at:[x,y+9.6,z]});g.cyl(1.4,.1,2,4,{c:0x8a4a3a,at:[x,y+11.6,z]});occupied.push([x,z,14])}
  /* Fluelen and Altdorf at the head of the lake */
  gtTown(g,R,-770,-420,-10,130,34,(x,z,y)=>gtChalet(g,x,z,y,R,1.1));gtTown(g,R,-770,-520,-150,-40,12,(x,z,y)=>gtChalet(g,x,z,y,R));jChurch(g,-640,70,.2,{c:0xeee8da});addStatic(g.mesh());addBoats(9,R,[-2330,130,-1960,460],0xf6f4ee);addBoats(12,R,[-1500,130,-830,400],0xf6f4ee)}
/* ---------- Wassen ---------- */
function gtWassen(R){const g=new GB(),[cx,cz]=GT_CHURCH;for(const k of['b1','b2','b3','b4'])if(SITES.gt[k]){const r=SITES.gt[k];buildGlenfinnanViaduct(R,{range:r,c0:0xb0a998,c1:0xa8a190,cap:0xc4bdac,n:Math.max(1,Math.round((r[1]-r[0])/18))})}const y=Math.max(heightAt(cx,cz),54.5)-.4,W={c:0xf4f0e6,r:.8,mode:3},SL={c:0x4e4a48,r:.75,mode:8};
  /* the white church of St Gallus on its hillock, inside a churchyard wall; its tower and pointed helm */
  const P=(a,b,c)=>[cx+a,y+b,cz+c];g.box(24,9,11,{...W,at:P(2,4,0)});g.add(roofP(),{...SL,s:[12.6,6,25.4],rot:[0,PI/2,0],at:P(2,8.4,0)});g.cyl(5.4,5.4,8.6,8,{...W,at:P(14,4,0)});g.cyl(6.2,.2,5,8,{...SL,at:P(14,10.6,0)});g.box(6.2,21,6.2,{...W,at:P(-12.4,10,0)});g.box(6.8,.5,6.8,{c:0xd8d0bc,r:.8,at:P(-12.4,20.6,0)});for(const s of[0,1,2,3]){const a=s*PI/2;g.add(cylP(1.7,1.7,.2,18),{c:0x26282c,r:.5,R:mulR(eul([0,a,0]),eul([PI/2,0,0])),at:P(-12.4+Math.sin(a)*3.16,17.6,Math.cos(a)*3.16)});g.seg(P(-12.4+Math.sin(a)*3.3,17.6,Math.cos(a)*3.3),P(-12.4+Math.sin(a)*3.3,18.8,Math.cos(a)*3.3),.2,{c:0xf0d070,e:.3});g.add(quadP(1.4,2.6),{c:0x3a3632,r:.7,R:eul([0,a,0]),at:P(-12.4+Math.sin(a)*3.14,13.6,Math.cos(a)*3.14)})}
  g.cyl(4.9,2.2,4,4,{...SL,rot:[0,PI/4,0],at:P(-12.4,22.8,0)});g.cyl(2.2,.06,10,4,{...SL,rot:[0,PI/4,0],at:P(-12.4,29.8,0)});g.cyl(.4,.4,.4,8,{c:0xe8c860,m:.7,r:.3,at:P(-12.4,35,0)});g.box(.16,1.8,.16,{c:0xe8c860,m:.7,r:.3,at:P(-12.4,36,0)});g.box(.9,.16,.16,{c:0xe8c860,m:.7,r:.3,at:P(-12.4,36.2,0)});
  for(const a of[-4,1,6])for(const s of[-1,1]){g.add(quadP(1.6,3.8),{c:0x2e3a46,r:.2,m:.3,e:.12,rot:[0,s>0?0:PI,0],at:P(a,4.4,s*5.56)});g.add(arcFanP(1.6,.8,10),{c:0x2e3a46,r:.2,m:.3,e:.12,rot:[0,s>0?0:PI,0],at:P(a,6.3,s*5.56)})}
  for(let k=0;k<28;k++){const a=k/28*6.283,b=(k+1)/28*6.283,f=t=>[cx+Math.cos(t)*25,cz+Math.sin(t)*17],p=f(a),q=f(b),m=[(p[0]+q[0])/2,(p[1]+q[1])/2],h=heightAt(m[0],m[1]);g.box(Math.hypot(q[0]-p[0],q[1]-p[1])+.3,3,.6,{c:0xd8d0c0,r:.9,mode:7,rot:[0,-Math.atan2(q[1]-p[1],q[0]-p[0]),0],at:[m[0],Math.max(h,y-2.5)+.3,m[1]]})}for(let k=0;k<20;k++)g.box(.5,1,.2,{c:0x8a867e,r:.9,at:P(-6+(k%7)*3,.5,(k<10?1:-1)*(9+(k%3)*1.8))});occupied.push([cx,cz,30]);
  /* the village round it and the farms on the slopes between the three levels */
  gtTown(g,R,20,320,-90,16,24,(x,z,y)=>gtChalet(g,x,z,y,R));gtTown(g,R,-40,540,66,164,20,(x,z,y)=>gtChalet(g,x,z,y,R));gtTown(g,R,-440,-140,-70,60,10,(x,z,y)=>gtChalet(g,x,z,y,R));
  for(const k of['ax','ri','ce'])for(const e of[0,1])gtPortal(g,SITES.gt[k][e],e?1:-1);
  /* the loops' four portals */
  for(const[k,a]of[['l1','WATTINGER'],['l2','LEGGISTEIN']]){gtPortal(g,SITES.gt[k][0],-1,a);gtPortal(g,SITES.gt[k][1],1,a)}
  for(const[x,z,a]of[[118,-88,0],[92,20,.1],[250,210,0]]){const b=heightAt(x,z);g.box(3,2.2,5,{c:0x6a4a32,r:.9,mode:2,rot:[0,a,0],at:[x,b+1,z]})}
  addStatic(g.mesh())}
/* ---------- Goschenen and the tunnel ---------- */
function gtGoschenen(R){const g=new GB();gtPortal(g,SITES.gt.top[0],-1,'GOTTARDO 1882');gtPortal(g,SITES.gt.top[1],1,'S. GOTTARDO');gtTown(g,R,1000,1330,72,170,22,(x,z,y)=>gtChalet(g,x,z,y,R,1.1));gtTown(g,R,1040,1330,-50,8,8,(x,z,y)=>gtChalet(g,x,z,y,R));jChurch(g,1120,116,.2,{c:0xeee8da});
  {const P=jAt(1236,74,PI,10);g.box(34,12,12,{c:0xd8ccb0,r:.8,mode:7,R:P.R,at:P(0,5,0)});g.add(roofP(),{c:0x57524e,r:.75,mode:8,s:[14,4.4,36],R:mulR(P.R,eul([0,PI/2,0])),at:P(0,11,0)});for(const s of[-1,1])for(let a=-14;a<=14;a+=4)for(const y of[2.4,7.4]){g.box(1.5,2.4,.12,{c:0xffdf9a,e:.18,R:P.R,at:P(a,y,s*6.06)});for(const e of[-1.1,1.1])g.box(.6,2.5,.14,{c:0x8a3a30,r:.7,R:P.R,at:P(a+e,y,s*6.07)})}occupied.push([1236,74,20])}
  /* a power line striding up the valley to the pass */
  let pv=null;for(let k=0;k<13;k++){const x=-560+k*150,z=-300+26*Math.sin(k),y=heightAt(x,z),I={c:0x7a8084,r:.6,m:.4};for(const a of[-2,2])for(const b of[-2,2])g.seg([x+a,y-1,z+b],[x+a*.2,y+30,z+b*.2],.28,I);for(let q=0;q<4;q++)g.seg([x-2+q*.45,y+q*7,z-2+q*.45],[x+2-q*.45,y+q*7+7,z-1.6+q*.45],.16,I);const T=[];for(const[q,w]of[[20,6],[26,4.4]]){g.seg([x,y+q,z-w],[x,y+q,z+w],.3,I);T.push([x,y+q-1.4,z-w],[x,y+q-1.4,z+w])}if(pv)T.forEach((t,i)=>{let l=pv[i];for(let u=1;u<=6;u++){const f=u/6,m=[lerp(pv[i][0],t[0],f),lerp(pv[i][1],t[1],f)-9*Math.sin(f*PI)*.7,lerp(pv[i][2],t[2],f)];g.seg(l,m,.07,{c:0x2e3032,r:.5});l=m}});pv=T;occupied.push([x,z,5])}
  addStatic(g.mesh())}
/* ---------- Airolo and the Leventina ---------- */
function gtCampanile(g,x,z,h,yaw=0){const P=jAt(x,z,yaw,8),S={c:0xb8b0a0,r:.94,mode:7,R:P.R};g.box(9,8,20,{...S,at:P(0,3.4,0)});g.add(roofP(),{c:0x6a6660,r:.8,mode:8,s:[10.4,3.6,21],R:P.R,at:P(0,7.2,0)});g.cyl(3.6,3.6,6,10,{...S,at:P(0,2.4,10)});g.box(5,h,5,{...S,at:P(7.6,h/2-1,-6)});for(let q=h-3.4;q>h*.45;q-=4)for(let k=0;k<4;k++){const t=k*PI/2+yaw,c=P(7.6,q,-6);for(const e of[-.8,.8])g.add(quadP(1,2.2),{c:0x2e2a26,r:.8,R:eul([0,t,0]),at:[c[0]+Math.sin(t)*2.54+Math.cos(t)*e,c[1],c[2]+Math.cos(t)*2.54-Math.sin(t)*e]})}g.cyl(4,.1,3.4,4,{c:0x6a6660,r:.8,R:mulR(P.R,eul([0,PI/4,0])),at:P(7.6,h+.6,-6)});occupied.push([x,z,17])}
function gtLeventina(R){const g=new GB();gtTown(g,R,1850,2080,44,150,20,(x,z,y)=>gtCasa(g,x,z,y,R,R()<.4));gtCampanile(g,1940,86,24,.2);gtTown(g,R,2470,2860,-80,60,26,(x,z,y)=>gtCasa(g,x,z,y,R,R()<.65));gtCampanile(g,2640,-40,27,-.2);
  const[s0,s1]=SITES.gt.sp;gtPortal(g,s0,-1,'PIOTTINO');gtPortal(g,s1,1,'PIOTTINO');
  /* the upper line crosses the lower one on a steel deck between stone abutments */
  {const[a,b]=SITES.gt.over,I={c:0x5a6468,r:.55,m:.45};for(let s=a;s<b;s+=2){const F=frS(s+1,0,0),p=trackAt(s+1);g.box(5,.6,2.06,{c:0x8a867c,r:.9,mode:3,R:F.R,at:[p[0],p[1]-.95,p[2]]});for(const x of[-2.2,2.2]){g.box(.4,3.2,2.06,{...I,R:F.R,at:placeIn(F,[x,-2.7,0])});if((s-a|0)%4===0)g.box(.7,3.1,.16,{...I,R:F.R,at:placeIn(F,[x,-2.7,0])});g.box(.07,.07,2.06,{...I,R:F.R,at:placeIn(F,[x*1.25,.6,0])});g.box(.07,1.4,.07,{...I,R:F.R,at:placeIn(F,[x*1.25,-.1,0])})}}
    for(const s of[a+1,lerp(a,b,.27),lerp(a,b,.78),b-1]){const F=frS(s,0,0),p=trackAt(s),y0=heightAt(p[0],p[2])-2,y1=p[1]-4.2;if(y1>y0)g.box(6.4,y1-y0,3,{c:0x98917f,r:.93,mode:7,R:F.R,at:[p[0],(y0+y1)/2,p[2]]})}}
  addStatic(g.mesh());
  /* vines on their pergolas */
  const v=new GB();for(let k=0;k<44;k++){const x=2560+R()*320,z=-20+R()*130;if(!okPlace(x,z,8)||nearestTrack(x,z)[0]<26)continue;const y=heightAt(x,z);for(let q=-2;q<=2;q++){v.box(13,.5,1.1,{c:0x5a7a2e,r:.95,at:[x,y+1.9,z+q*2.6]});for(const e of[-6,0,6])v.box(.16,2,.16,{c:0x8a867e,r:.9,at:[x+e,y+.9,z+q*2.6]})}occupied.push([x,z,9])}addStatic(v.mesh())}
/* ---------- Bellinzona and its castles ---------- */
/* a run of castle wall between two points, with swallow-tailed merlons */
function gtWall(g,a,b,h){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/6)),yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]),S={c:0xc4bba6,r:.94,mode:7,rot:[0,yaw,0]};for(let k=0;k<n;k++){const u=(k+.5)/n,x=lerp(a[0],b[0],u),z=lerp(a[1],b[1],u),y=heightAt(x,z);g.box(L/n+.4,h+6,1.8,{...S,at:[x,y+h/2-3,z]});for(const e of[-.32,.08]){const dx=Math.cos(yaw)*e*L/n,dz=-Math.sin(yaw)*e*L/n;for(const t of[-.5,.5])g.box(.62,1.9-Math.abs(t)*.2,.7,{...S,at:[x+dx+Math.cos(yaw)*t,y+h+.8,z+dz-Math.sin(yaw)*t]})}}}
function gtTurm(g,x,z,w,h,roof){const y=heightAt(x,z)-2,S={c:0xc4bba6,r:.94,mode:7};g.box(w,h,w,{...S,at:[x,y+h/2,z]});if(roof)g.cyl(w*.8,.1,w*.55,4,{c:0x7a5a48,r:.8,mode:8,rot:[0,PI/4,0],at:[x,y+h+w*.27,z]});else for(let q=-w/2+.6;q<w/2;q+=1.7)for(const s of[-1,1]){g.box(.8,1.7,.6,{...S,at:[x+q,y+h+.8,z+s*(w/2-.3)]});g.box(.6,1.7,.8,{...S,at:[x+s*(w/2-.3),y+h+.8,z+q]})}for(let q=h*.4;q<h-2;q+=6)for(const s of[-1,1])g.box(.6,1.6,w+.1,{c:0x2e2a26,r:.8,at:[x+s*w*.2,y+q,z]});occupied.push([x,z,w])}
function gtBellinzona(R){const g=new GB(),ring=(c,p)=>{for(let k=0;k<p.length;k++){const q=p[(k+1)%p.length];gtWall(g,[c[0]+p[k][0],c[1]+p[k][1]],[c[0]+q[0],c[1]+q[1]],6)}occupied.push([c[0],c[1],40])};
  {const c=GT_ROCKS[0];ring(c,[[-40,-16],[-12,-26],[28,-22],[42,2],[26,24],[-18,26],[-42,12]]);gtTurm(g,c[0]-6,c[1]-4,8,30);gtTurm(g,c[0]+20,c[1]+6,7,25);g.box(26,9,9,{c:0xccc2ac,r:.92,mode:7,at:[c[0]-2,heightAt(c[0],c[1])+3,c[1]+14]});gtWall(g,[c[0]+40,c[1]+2],[c[0]+96,c[1]+34],5)}
  {const c=GT_ROCKS[1];ring(c,[[-28,-20],[24,-24],[34,14],[-6,28],[-34,10]]);gtTurm(g,c[0],c[1],9,24);for(const[a,b]of[[-28,-20],[24,-24],[34,14],[-6,28]])g.cyl(3.6,3.6,13,12,{c:0xc4bba6,r:.94,mode:7,at:[c[0]+a,heightAt(c[0]+a,c[1]+b)+4,c[1]+b]})}
  {const c=GT_ROCKS[2];ring(c,[[-19,-19],[19,-19],[19,19],[-19,19]]);gtTurm(g,c[0]-14,c[1]+14,8,19,true);gtTurm(g,c[0]+15,c[1]-15,7,15)}
  gtCampanile(g,3180,86,32,.1);gtTown(g,R,2950,3330,28,240,54,(x,z,y)=>gtCasa(g,x,z,y,R));gtTown(g,R,2960,3340,-120,-64,16,(x,z,y)=>gtCasa(g,x,z,y,R));gtTown(g,R,3100,3330,-250,-170,10,(x,z,y)=>gtCasa(g,x,z,y,R));addStatic(g.mesh())}
/* ---------- Lugano ---------- */
function gtLugano(R){const g=new GB(),E=TR.L;
  {const P=jAt(3960,46,PI,10);clFront(g,P,40,13,13,{c:0xe8cc9a,n:3,aw:6,both:true,clock:true});occupied.push([3960,46,24])}
  /* San Lorenzo's white front below the station, the arcaded town, the lakeside promenade with its palms */
  {const P=jAt(3900,-60,PI,8);g.box(16,15,30,{c:0xeae2d2,r:.85,mode:3,R:P.R,at:P(0,6,0)});g.add(roofP(),{c:0x9a5a44,r:.78,mode:8,s:[17.6,5,31],R:P.R,at:P(0,13.4,0)});g.box(17.4,17,1.4,{c:0xf4eee0,r:.8,mode:3,R:P.R,at:P(0,7.4,15)});g.box(6,27,6,{c:0xe4dac6,r:.85,mode:3,R:P.R,at:P(-10.6,12,-9)});g.cyl(3.6,3,4,8,{c:0xe4dac6,at:P(-10.6,27.4,-9)});g.add(sphP(3.1,12,8),{c:0x6a8a78,r:.5,s:[1,1.2,1],at:P(-10.6,29.4,-9)});g.cz(2,.3,{c:0x3a4c5c,r:.2,m:.3,e:.1,R:P.R,at:P(0,10.6,15.8)},18);for(const a of[-5,0,5])g.box(2.4,4.6,.3,{c:0x6a4a34,r:.7,R:P.R,at:P(a,2.2,15.8)});occupied.push([3900,-60,20])}
  gtTown(g,R,3700,4230,-134,-26,62,(x,z,y)=>gtCasa(g,x,z,y,R));gtTown(g,R,3740,4260,60,330,54,(x,z,y)=>gtCasa(g,x,z,y,R));gtCampanile(g,4080,-96,25,.1);
  for(let x=3690;x<4260;x+=13){const z=-140+14*Math.sin(x/90)*-1;let q=z;while(q<-60&&heightAt(x,q)<1.6)q+=3;if(heightAt(x,q)<6)(SC.extraTrees=SC.extraTrees||[]).push([x,q+3,'palm']);occupied.push([x,q+3,4])}for(const s of[-1,1])for(let x=3850;x<4080;x+=19)(SC.extraTrees=SC.extraTrees||[]).push([x,s>0?30:-20,'palm']);
  /* the fountain out in the lake */
  {const x=3960,z=-250;g.cyl(.9,.25,34,10,{c:0xe8f2f6,r:.2,e:.05,at:[x,17,z]});for(let k=0;k<12;k++){const a=k/12*6.283,f=t=>[x+Math.cos(a)*7*t,34-30*t*t+3*t,z+Math.sin(a)*7*t];for(let q=0;q<4;q++)g.seg(f(q/4),f((q+1)/4),.5*(1-q*.18),{c:0xe8f2f6,r:.25})}}
  /* San Salvatore's chapel and its funicular, red cars passing halfway */
  {const c=[4500,-330],y=heightAt(c[0],c[1]);g.box(8,6,12,{c:0xefe8da,r:.85,mode:3,at:[c[0],y+2,c[1]]});g.add(roofP(),{c:0x8a5a48,r:.8,mode:8,s:[9.4,3,13.4],at:[c[0],y+5,c[1]]});g.box(3,10,3,{c:0xefe8da,at:[c[0],y+4,c[1]-7]});const p=t=>{const x=lerp(4300,4492,t),z=lerp(-190,-322,t);return[x,heightAt(x,z)+1.2,z]};for(let k=0;k<20;k++){const a=p(k/20),b=p((k+1)/20);for(const e of[-.8,.8])g.seg([a[0],a[1],a[2]+e],[b[0],b[1],b[2]+e],.2,{c:0x5a5a58,m:.5,r:.5});g.seg([a[0],a[1]-5,a[2]],[a[0],a[1]-.2,a[2]],.6,{c:0x9a9488,r:.9})}for(const t of[.36,.64]){const q=p(t);g.box(6,3,2.6,{c:0xc83028,r:.5,rot:[0,.6,.6],at:[q[0],q[1]+2,q[2]]});g.box(5,1,2.7,{c:0x2a3a44,r:.1,m:.4,rot:[0,.6,.6],at:[q[0],q[1]+2.6,q[2]]})}}
  gtSteamer(g,3760,-330,.5);addStatic(g.mesh());addBoats(16,R,[3700,-520,4300,-200],0xf6f4ee)}
/* ---------- the streams, laid as ribbons of water a little over their beds ---------- */
function gtStreams(L=[[GT_REUSS,5.2],[GT_MEIEN,3],[GT_TIC,6.4]]){for(const[P,w]of L){const Q=[];for(let k=0;k<P.length-1;k++){const n=Math.ceil(Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1])/8);for(let q=0;q<n;q++)Q.push([lerp(P[k][0],P[k+1][0],q/n),lerp(P[k][1],P[k+1][1],q/n)])}
    const y=Q.map(([x,z])=>{let m=1e9;for(const[a,b]of[[0,0],[5,0],[-5,0],[0,5],[0,-5]])m=Math.min(m,heightAt(x+a,z+b));return m+.9});for(let r=0;r<4;r++)for(let k=1;k<y.length-1;k++)y[k]=(y[k-1]+y[k]*2+y[k+1])/4;const p=[],n=[],i=[];Q.forEach(([x,z],k)=>{const a=Q[Math.max(0,k-1)],b=Q[Math.min(Q.length-1,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;for(const s of[-1,1]){p.push(x+nx*s*w,y[k],z+nz*s*w);n.push(0,1,0)}if(k){const o=k*2;i.push(o-2,o-1,o,o,o-1,o+1)}});
    const g=new GB();g.add({p,n,i},{});addStatic(g.mesh({water:true,cast:false,col:lin(0x3a7a82),sh:lin(0x9ad0cc)}));
    /* white water and stones */const f=new GB(),R=rng(P.length*31);for(let k=2;k<Q.length-2;k+=2){const[x,z]=Q[k];f.box(1.2+R()*2.4,.8,1+R()*2,{c:0x9a968c,r:.95,mode:7,rot:[R(),R()*6,R()],at:[x+(R()-.5)*w*1.8,y[k]+.1,z+(R()-.5)*w*1.8]});if(k%4===0)f.box(w*1.1,.1,.7,{c:0xeaf4f4,r:.4,rot:[0,R()*3,0],at:[x,y[k]+.08,z]})}addStatic(f.mesh())}}
/* brown cows with bells, on the meadows by the line */
function gtCows(R){const g=new GB();for(const[x0,x1,z0,z1,n]of[[-2380,-1900,-130,-30,16],[-700,-200,-90,100,26],[0,520,56,176,20],[1000,1320,-40,10,8],[1860,2160,-40,-6,10],[2480,2840,-80,-10,12]])for(let k=0;k<n;k++){const x=lerp(x0,x1,R()),z=lerp(z0,z1,R());if(okPlace(x,z,3)&&nearestTrack(x,z)[0]>13&&heightAt(x,z)>2)scCow(g,x,z,R()*6.28,[0x8a7058,0x7a6250,0x9a8468][R()*3|0])}addStatic(g.mesh())}
/* the Alps beyond the edge of the ground: rows of peaks, snow above, and low country at either end */
function gtFar(){const g=new GB(),r=rng(41),x0=GX0,x1=GX0+GNX*TST,z0=GZ0,z1=GZ0+GNZ*TST;const q=(a,b,c,d,y,col)=>g.add({p:[a,y,b,c,y,b,c,y,d,a,y,d],n:[0,1,0,0,1,0,0,1,0,0,1,0],i:[0,2,1,0,3,2]},{c:col,r:.97});const B=15000;q(-B,-B,x0+30,B,4,0x5c7440);q(x1-30,-B,B,B,4,0x5c7440);q(x0,-B,x1,z0+30,14,0x54683c);q(x0,z1-30,x1,B,14,0x54683c);
  const peak=(x,z,w,h)=>{const n=13,p=[],c=[],i=[],G=lin(0x4e6040),K=lin(0x7a7872),S=lin(0xe8eef4),rows=[[1,0,G],[.66,.3,G],[.42,.52,K],[.25,.7,S],[.1,.86,S],[0,1,S]];rows.forEach(([a,b,col],k)=>{for(let j=0;j<n;j++){const t=j/n*6.283,m=1+(r()-.5)*.5*(k&&k<5?1:.2);p.push(x+Math.cos(t)*w*a*m,b*h*(k===5?1:1+(r()-.5)*.12),z+Math.sin(t)*w*a*m);c.push(...(k===3&&r()<.4||k===4&&r()<.2?K:col))}});for(let k=0;k<5;k++)for(let j=0;j<n;j++){const a=k*n+j,b=k*n+(j+1)%n;i.push(a,a+n,b,b,a+n,b+n)}g.add({p,n:computeNormals(p,i),c,i},{r:.95})};
  for(let x=-2600;x<3700;x+=330)for(const s of[-1,1]){const k=clR(x,-1500,3000,700);peak(x+r()*200,s>0?z1+260+r()*900:z0-260-r()*900,420+r()*260,(180+430*k)*(.75+r()*.6))}
  for(let k=0;k<9;k++)peak(4700+r()*1500,-1700+k*420+r()*200,480+r()*200,170+r()*160);const m=g.mesh({cast:false});m.far=true;addStatic(m)}
