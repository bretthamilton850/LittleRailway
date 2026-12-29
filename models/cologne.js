'use strict';
/* ---------- the ICE line: Cologne to Frankfurt, today ----------
   Out of Cologne's great shed under the cathedral and straight over the Rhine on the Hohenzollern Bridge, through Deutz and across
   the plain to Siegburg under its abbey; then up over the Westerwald and the Taunus as the real line goes, at gradients up to 1 in
   25 beside the A3 motorway: eight tunnels, six long viaducts, Montabaur under its yellow castle, the Lahn at Limburg with the
   cathedral on its rock, Idstein; down to the airport, over the Main and into Frankfurt Hauptbahnhof under the bank towers.
   x runs along the line (south-east), z to its right. Double track on a concrete bed: the other road is CO_TW to the left; trains come
   the other way on it (SITES.traffic, lanes with `train` and `v`), and cars and lorries run on the motorway, CO_RD to the right. */
const CO_TW=-6.4,CO_RD=78,CO_L=24800;
/* the line: [x, height], [x, z] */
const CO_Y=pchip([[0,10],[900,10],[1300,10.5],[2200,9.5],[3150,12],[3850,12],[4300,15],[4800,28],[5400,50],[6000,72],[6500,84],[7050,86],[7700,101],[8300,121],[8800,134],[9300,138],[9900,143],[10650,146],[11350,146],[11800,140],[12400,119],[12950,101],[13300,94],[14300,94],[15050,95],[15500,103],[16100,123],[16700,145],[17200,156],[17700,153],[18200,138],[18800,116],[19400,94],[19900,75],[20400,56],[20900,38],[21350,22],[21650,15],[22200,14],[22800,12.5],[23500,12],[24100,11],[24400,10],[25200,10]]);
const CO_Z=pchip([[0,0],[1000,0],[1500,14],[2300,26],[3100,0],[3900,0],[5200,70],[6500,-60],[7700,46],[8900,-56],[10000,24],[10700,0],[11300,0],[12300,64],[13300,0],[15000,0],[16000,-74],[17200,44],[18400,-56],[19600,66],[20800,0],[23700,0],[25200,0]]);
/* the hills it goes through: [from, to, how high they stand over the line] */
const CO_TUN=[[4760,5060,30],[5640,6130,44],[7740,8060,36],[9010,9370,38],[13800,14210,34],[15660,15970,34],[17030,17720,56],[18690,19010,36]];
/* the valleys it crosses: [middle, half width, depth] */
const CO_VAL=[[6560,250,38],[8520,210,32],[13400,240,46],[16390,180,28],[18240,240,42],[19860,200,34]];
const CO_RHINE=[430,850],CO_MAIN=[23700,23900];
const coV=(x,z,v)=>v[0]+70*Math.sin((z+v[0])/420)*sstep(60,400,Math.abs(z));   // where a valley's bottom lies at z
const coHill=(x,e=46)=>{let h=0;for(const[a,b,H]of CO_TUN)h=Math.max(h,H*clR(x,a,b,e));return h};
/* the motorway's height: with the line, but over the shoulders of the hills the line goes through */
const coRoadY=x=>CO_Y(x)-.2+.5*coHill(x,190);
const coUp=x=>clR(x,4300,20900,500);            // the hill country
function coGround(x,z){const L=jLine(x,z),d=L.d,n=fbm(x/420,z/420,4,1201),n2=fbm(x/90,z/90,3,1202),up=coUp(x);let h=L.y-1.4;
  h=lerp(h,8.6+n2*.6,(1-up)*sstep(70,190,d)*(1-clR(x,20900,22300,200)));                                               // the plains of the Rhine and the Main
  h+=up*(sstep(50,620,d)*(34+70*n)+n2*3.4*sstep(30,140,d));
  h+=coHill(x)*(.86+.3*n2)*(1+.5*sstep(120,600,d)*n)*(d<8?.96:1);
  for(const v of CO_VAL){const u=Math.abs(x-coV(x,z,v))/v[1];if(u<1.15)h-=v[2]*(1-sstep(.3,1.1,u))*(.8+.2*sstep(500,0,d))+(d>200?n*14*(1-u/1.15):0)}
  /* the Rhine, and the Main */
  {const c=(CO_RHINE[0]+CO_RHINE[1])/2+60*Math.sin(z/900)-Math.sign(z)*0,w=(CO_RHINE[1]-CO_RHINE[0])/2;h=lerp(-9,h,sstep(w-16,w+10,Math.abs(x-c)))}
  {const c=(CO_MAIN[0]+CO_MAIN[1])/2+z*.12,w=(CO_MAIN[1]-CO_MAIN[0])/2;h=lerp(-8,h,sstep(w-14,w+10,Math.abs(x-c)))}
  /* Siegburg's Michaelsberg, Montabaur's castle hill, Limburg's cathedral rock, the Siebengebirge down by the Rhine */
  for(const[a,b,r,H]of CO_ROCK)h+=H*Math.exp(-((Math.hypot(x-a,z-b)/r)**4));
  for(const[a,b,r,H]of[[5250,1080,250,150],[5720,1230,240,128],[4800,1260,210,112],[6150,1010,210,90]])h+=H*Math.exp(-((Math.hypot(x-a,z-b)/r)**2))*(1+.12*n2);
  return h}
const CO_ROCK=[[3560,-235,74,34],[11060,-250,84,38],[13560,-268,66,30]];
SCENES.cologne=sceneCologne;
function sceneCologne(){const L=platLen('cologne'),sg={sign:'#ffffff',signText:'#1c2c5a'},wide=[[-14,34],[18,34],[44,24],[-44,24]],fl=[[-14,24],[18,24]];
  const P=[];for(let x=0;x<=CO_L;x+=200)P.push([x,CO_Y(x),CO_Z(x)]);
  const city=(x,z)=>Math.max(clR(x,-1200,2300,260)*(1-sstep(700,1150,Math.abs(z))),clR(x,23300,26200,200)*(1-sstep(800,1200,Math.abs(z))),.7*(1-sstep(200,420,Math.hypot((x-3500)*.7,z))),.6*(1-sstep(200,380,Math.hypot((x-11000)*.7,z))),.7*(1-sstep(200,400,Math.hypot((x-14650)*.7,z))),.8*clR(x,21700,22300,120)*(1-sstep(120,200,Math.abs(z))));
  const road=(x,z)=>{const q=jLine(x,z);return x>3980&&x<20950?Math.abs(q.lat-CO_RD):1e9};
  return{id:'cologne',closed:false,cell:30,margin:1200,flatW:44,water:0,water3:0x2c5258,wshallow:0x55806f,grass:true,ballast:0xa09d96,sleeper:0x8e8b85,bridgeCol:0x9c9a94,rockK:.35,
  sky:{top:0x3f7ecb,hor:0xd6e2ec,sun:[.35,.62,.45],sunC:0xfff2e0,gnd:0x6d7c58,cloud:.5,exp:.83,fog:1/4600},
  g:{snowL:9999,sandL:-999},tp:{grassA:0x3f6e2c,grassB:0x6f9440,dry:0x8f9a56,rock:0x76706a,snow:0xe8eef4,sand:0x9a8c6c,grav:0x808080},
  pts:P,flatStations:true,slStep(s){return STN.some(st=>Math.abs(s-st.s)<st.len/2+200)?.65:1.3},
  nat:coGround,
  post(x,z,h){const q=jLine(x,z);if(x>3900&&x<21000&&q.lat>14){const k=clR(x,4080,20850,60),r=coRoadY(x)-.55,e=Math.abs(q.lat-CO_RD);if(h>r)h=lerp(h,Math.min(h,r+Math.max(0,e-44)*.8),k);else if(r-h<7)h=lerp(h,r,k*(1-sstep(40,60,e)))}return applyFlatSpots(x,z,h)},
  paveF(x,z){return (.22+.3*sstep(-.1,.2,fbm(x/160,z/160,2,1207)))*city(x,z)},grassK(x,z){return 1-.6*city(x,z)},
  flags(){const at=x=>nearestS(x,CO_Z(x));SITES.co={tun:[],via:[]};
    for(const[a,b]of CO_TUN){const s0=at(a-6),s1=at(b+6);flagRange(s0,s1,F_TUN);SITES.co.tun.push([s0,s1])}
    for(const v of CO_VAL){let a=-1,b=-1;for(let s=at(v[0]-v[1]*1.4);s<at(v[0]+v[1]*1.4);s+=2){const p=trackAt(s);if(coGround(p[0],p[2])<p[1]-4){if(a<0)a=s;b=s}}SITES.co.via.push([a-6,b+6]);flagRange(a-6,b+6,F_BRIDGE|F_NOBRIDGE)}
    SITES.co.rhine=[at(CO_RHINE[0]-14),at(CO_RHINE[1]+14)];SITES.co.main=[at(CO_MAIN[0]-14),at(CO_MAIN[1]+14)];for(const k of['rhine','main'])flagRange(...SITES.co[k],F_BRIDGE|F_NOBRIDGE);
    const A=this.stations[0],B=this.stations[5];A.s=L/2+14;B.s=TR.L-L/2-14;
    SITES.roofs=[];const roof=(st,ext,hw,h)=>{const F=frS(st.s,2,0),T=TR.T[sI(st.s)],u=Math.hypot(T[0],T[2]);SITES.roofs.push([F.at[0],F.at[2],T[0]/u,T[2]/u,st.len/2+ext,hw,trackAt(st.s)[1]+h])};SITES.co.roof=roof},
  stations:[['K\u00f6ln Hbf',null,'terminal',wide,56],['Siegburg/Bonn',3500,'terminal',fl,18],['Montabaur',11000,'terminal',fl,12],['Limburg S\u00fcd',14680,'terminal',fl,12],['Frankfurt Flughafen',21920,'terminal',wide,40],['Frankfurt Hbf',null,'terminal',wide,56]].map(([name,x,style,flat,people0])=>({name,at:x===null?null:[x,CO_Z(x)],len:L,style,flat,people0,...sg})),
  rocks:{n:500,cols:[0x7c7770,0x6c6862,0x8e8a82],size:[.4,1.8],dens:(x,z,h)=>h<2||city(x,z)>.1?0:.05+.9*clR(x,13350,13750,60)},
  trees:{n:44000,t:[['pine',.42],['round',.42],['bush',.16]],pick:(x,z,h,t)=>x<4000||x>21000?(t==='pine'?'round':t):t,
    dens(x,z,h,d){if(h<1.5||d<15)return 0;const r=road(x,z);if(r<27)return 0;const c=city(x,z);const near=d<620?1:.3;if(c>.4)return d<34?0:.1*near;const hill=coHill(x)>9?1:0,f=sstep(-.02,.1,fbm(x/520,z/520,3,1205)),up=coUp(x);
      return (d<24||r<32?.16:1)*(up*Math.max(hill,.95*f)+(1-up)*.09*(1+4*f)+.02)*near*(1-c)}},
  decorate(R){for(let x=4000;x<20940;x+=22){const F=frS(nearestS(x,CO_Z(x)),CO_RD,0);occupied.push([F.at[0],F.at[2],19])}
    coTracks();coCologne(STN[0],R);coDeutz(R);coSiegburg(STN[1],R);coViaducts();coPortals();coMotorway(R);coMontabaur(STN[2],R);coLimburg(STN[3],R);coVillages(R);coIdstein(R);
    jFields(R,2350,3050,CO_CROP,{gap:44,far:560,crop:.85});jFields(R,3950,20900,CO_CROP,{gap:112,far:760,crop:.8,skip:.3});coTurbines(R);coAirport(STN[4],R);coFrankfurt(STN[5],R);coForest(R);coFar();coTraffic();
    jSights([['The Hohenzollern Bridge','more than a thousand trains cross it every day',640,0,[930,34,86]],['Cologne Cathedral','it was once the tallest building in the world',1150,0],['Siegburg abbey','the Benedictines built it on the Michaelsberg',3180,0],['The Siebengebirge','the Seven Hills, with the ruin of Drachenfels on one of them',4520,30],
      ['The A3 motorway','the line was built beside it: watch us overtake the cars',7250,0],['One in twenty-five','so steep that the ICE 3 was built with motors under half its cars to climb it',12150,50],['The Lahn viaduct','Limburg cathedral stands on its rock above the river, red and white',13280,0,[13120,112,-120]],['Montabaur castle','its yellow walls can be seen for miles',10560,0],
      ['Idstein','half-timbered houses round the Witches\u2019 Tower',18560,-40],['The Taunus','the last of the hills between the Rhine and the Main',20500,10],['The bank towers','Frankfurt is nicknamed Mainhattan',23900,0,[23668,22,-36]]])}}}
const CO_CROP=[0xc8b23c,0xb8a04a,0x6a8a34,0x5e7e30,0x86824a,0x9a8a54,0x7a9a3c,0xc0a850];
/* ---------- parts ---------- */
/* the other road, its concrete bed and its wires; not in the tunnels, where it has a bore of its own */
function coOpen(f){const cuts=[0,...SITES.co.tun.flatMap(([a,b])=>[a,b]),TR.L];for(let k=0;k<cuts.length;k+=2)f(cuts[k]+(k?17:16),cuts[k+1]-(k===cuts.length-2?16:17))}
function coTracks(){coOpen((a,b)=>ldRoad(()=>CO_TW,a,b));const g=new GB(),I={c:0x7d8288,r:.5,m:.7};
  coOpen((a,b)=>{let prev=null;for(let s=a+6;s<b;s+=50){const F=frS(s,CO_TW-3.5,0),cw=frS(s,CO_TW,5.62).at,mw=frS(s,CO_TW,6.5).at;g.box(.28,7.7,.28,{...I,R:F.R,at:placeIn(F,[0,3.15,0])});g.box(3.6,.12,.12,{...I,R:F.R,at:placeIn(F,[-1.7,6,0])});g.seg(cw,mw,.04,{c:0x333333,m:.5});if(prev){g.seg(prev[0],cw,.035,{c:0x3a3022,r:.4,m:.8});g.seg(prev[1],mw,.035,{c:0x3a3022,r:.4,m:.8})}prev=[cw,mw]}});
  /* the concrete strip between the two roads, a cable duct along the edge */
  const c=new GB();coOpen((a,b)=>{for(let s=a;s<b-2;s+=200){const i0=sI(s),n=Math.round((Math.min(b,s+200)-s)/TR.ds)+1;ribSharp(c,[[-4,-.52],[-2.4,-.52]],i0,n,{c:0x8d8a84,r:.95,mode:3});ribSharp(c,[[-10.2,-.7],[-10.2,-.5],[-9.7,-.5],[-9.7,-.7]],i0,n,{c:0xa5a29b,r:.9,mode:3})}});
  addStatic(g.mesh({cast:false}));addStatic(c.mesh({cast:false}))}
/* a standing train: the red double-deckers of the regional lines (0) or a white ICE with its red stripe (1) */
function coTrain(g,s0,lat,n,kind){for(let k=0;k<n;k++){const F=frS(s0+k*26+13,lat,0),P=c=>placeIn(F,c),B=(w,h,l,y,c,o={})=>g.box(w,h,l,{c,r:.35,m:.1,R:F.R,at:P([0,y,0]),...o});
    if(kind){B(2.9,2.5,25.4,2.25,0xb9bcbf);B(2.5,.45,25.4,3.7,0xa8abaf);B(2.93,.86,24.4,2.45,0x11151a,{r:.1,m:.3});B(2.94,.18,25.4,1.6,0xd8322c)}
    else{B(2.8,3.5,25.6,2.35,0x94342e);B(2.4,.4,25.6,4.25,0x8a8c8e);for(const y of[1.75,3.35])B(2.84,.72,23.4,y,0x171c22,{r:.1,m:.3});B(2.83,.2,25.6,2.55,0xd8d8d4)}
    B(2.2,.5,21,.65,0x26282a);for(const z of[-9,9])for(const e of[-1.2,1.2])g.cx(.45,1.7,{c:0x2a2826,r:.6,R:mulR(F.R,eul([0,0,PI/2])),at:P([0,.5,z+e])},10)}}
/* a house: white plaster, or half-timbered (o.fw), under a steep roof of slate or red tile */
function coHouse(g,x,z,yaw,R,o={}){const P=jAt(x,z,yaw,5);if(P.y<2)return false;const w=8+R()*3,d=8+R()*4,h=(o.h||5.4)+R()*1.4,fw=o.fw&&R()<o.fw,W=fw?0xc8beaa:[0xc8c4ba,0xc2baa8,0xbcb8b0,0xc8b898,0xb8a890][R()*5|0];g.box(w,h+2.4,d,{c:W,r:.85,mode:3,R:P.R,at:P(0,h/2-1.2,0)});
  g.add(roofP(),{c:[0x54575c,0x4a4d52,0x7a4a3c,0x6e463a][R()*4|0],r:.75,mode:8,s:[w+1.2,(o.rf||4.4)+R()*1.4,d+1],R:P.R,at:P(0,h,0)});
  for(const s of[-1,1]){for(let a=-w/2+1.6;a<w/2-1;a+=2.5)for(let y=1.6;y<h-.8;y+=2.7)g.box(1.05,1.3,.1,{c:0xffdf9a,e:.14,R:P.R,at:P(a,y,s*(d/2+.02))});for(let c=-d/2+1.8;c<d/2-1;c+=2.9)g.box(.1,1.3,1.05,{c:0x2c3640,r:.15,m:.3,R:P.R,at:P(s*(w/2+.02),1.6,c)});
    if(fw){const T={c:0x4a3224,r:.9};for(const y of[.1,2.9,h-.1])g.box(w+.1,.26,.12,{...T,R:P.R,at:P(0,y,s*(d/2+.05))});for(let a=-w/2+.1;a<=w/2;a+=(w-.2)/4)g.box(.24,h,.12,{...T,R:P.R,at:P(a,h/2,s*(d/2+.05))});for(const e of[-1,1])g.seg(P(e*(w/2-.2),.2,s*(d/2+.07)),P(e*(w/2-w/4),h-.2,s*(d/2+.07)),.2,T)}}
  occupied.push([x,z,w*.8]);return true}
function coVillage(g,cx,cz,n,r,R,o={}){for(let t=0,k=0;t<n*8&&k<n;t++){const a=R()*6.283,q=Math.sqrt(R())*r,x=cx+Math.cos(a)*q*1.3,z=cz+Math.sin(a)*q;if(!okPlace(x,z,8)||nearestTrack(x,z)[0]<26)continue;const y=heightAt(x,z);if(Math.abs(heightAt(x+9,z)-y)>4||Math.abs(heightAt(x,z+9)-y)>4)continue;if(coHouse(g,x,z,((R()*4|0)+(R()-.5)*.35)*PI/2,R,o))k++}}
/* a village church: white or stone, a slate helm or the onion of the Taunus */
function coChurch(g,x,z,R,onion){const P=jAt(x,z,PI/2,8);if(P.y<2)return;const W={c:0xe0d8c6,r:.85,mode:3,R:P.R},SL={c:0x44474e,r:.6,m:.1};g.box(9,8.6,20,{...W,at:P(0,3.4,0)});g.add(roofP(),{...SL,mode:8,s:[10.2,6,20.6],R:P.R,at:P(0,7.6,0)});g.box(6,20,6,{...W,at:P(0,9,-12)});for(const s of[-1,1])for(let c=-6;c<=8;c+=4)g.box(.1,3.4,1.2,{c:0x2a3440,r:.15,m:.3,R:P.R,at:P(s*4.53,4.2,c)});
  for(let k=0;k<4;k++){const a=k*PI/2,c=P(0,16.4,-12);g.add(cylP(1.3,1.3,.2,16),{c:0xe8e4d8,e:.12,R:mulR(eul([0,a,0]),eul([PI/2,0,0])),at:[c[0]+Math.sin(a)*3.05,c[1],c[2]+Math.cos(a)*3.05]})}
  if(onion){g.cyl(3.6,2.4,1.6,8,{...SL,at:P(0,19.8,-12)});g.add(sphP(3,12,8),{...SL,s:[1,.95,1],at:P(0,22.4,-12)});g.cyl(1.2,.8,2.6,8,{...SL,at:P(0,26,-12)});g.cyl(1,.05,4.4,8,{...SL,at:P(0,29.4,-12)})}else g.cyl(4.2,.05,14,8,{...SL,at:P(0,26,-12)});occupied.push([x,z,17])}
/* ---------- Cologne ---------- */
function coCologne(st,R){const g=new GB(),B={c:0x5e5a52,r:.92,mode:7};SITES.co.roof(st,8,33,22);
  jShed(st,[[1.5,31,8,16],[-45,15.5,6.4,7],[48,15.5,6.4,7]],{iron:0x4a5650,roof:0x5c6468,roads:[CO_TW,-16,-21.4,11.6,22.4,27.8,-40,-52],plats:[[-11.3,5.2],[17,5.6],[-27.6,6],[-46,6],[42,6]]});
  const s=st.s-140;coTrain(g,s+20,-16,5,0);coTrain(g,s+60,-21.4,7,1);coTrain(g,s+10,11.6,8,1);coTrain(g,s+90,22.4,5,0);coTrain(g,s+40,27.8,5,0);coTrain(g,s+30,-52,6,0);
  coDom(g,208,122);
  /* the station's glass front to the square, a hotel, the musical dome's blue tent by the river */
  {const P=jAt(60,76,0,20);g.box(70,14,16,{c:0x93a8b2,r:.28,m:.1,mode:9,R:P.R,at:P(0,6,0)});g.box(74,1.2,20,{c:0xc8ccce,r:.5,R:P.R,at:P(0,13.4,0)});occupied.push([60,76,38])}
  {const y=heightAt(330,-110);g.cyl(26,24,8,28,{c:0x707884,r:.5,at:[330,y+4,-110]});g.add(sphP(26,28,10),{c:0x7c8898,r:.45,s:[1,.62,1],at:[330,y+8,-110]});occupied.push([330,-110,30])}
  /* the old town by the river: narrow gabled houses in every colour, Great St Martin's tower with its four turrets */
  for(const z0 of[210,262,330])for(let k=0;k<9;k++){const x=406-(z0===262?46:z0===330?18:0)-(k%2)*2,z=z0+k*8.4;if(!okPlace(x,z,4))continue;const y=heightAt(x,z)-.4,H=12+R()*6;g.box(11,H,7.8,{c:[0xd8a860,0xc86a4a,0x8aa0a8,0xe0cc9a,0xb0584a,0xd8d0bc,0x7a9a7a,0xe0b878][R()*8|0],r:.8,mode:9,at:[x,y+H/2,z]});g.add(roofP(),{c:0x50535a,r:.7,mode:8,s:[8,5.4,11.4],rot:[0,PI/2,0],at:[x,y+H,z]});occupied.push([x,z,6])}
  {const x=340,z=290,y=heightAt(x,z)-1,S={c:0x8a8272,r:.9,mode:7};g.box(16,40,16,{...S,at:[x,y+20,z]});g.cyl(11,.1,28,8,{c:0x4e5a5c,r:.6,at:[x,y+54,z]});for(const a of[-1,1])for(const b of[-1,1]){g.cyl(2.3,2.3,48,8,{...S,at:[x+a*8.4,y+24,z+b*8.4]});g.cyl(2.8,.05,11,8,{c:0x4e5a5c,r:.6,at:[x+a*8.4,y+53.5,z+b*8.4]})}g.box(40,18,13,{...S,at:[x-22,y+9,z]});g.add(roofP(),{c:0x50585c,r:.7,mode:8,s:[14,8,41],rot:[0,PI/2,0],at:[x-22,y+18,z]});occupied.push([x-10,z,30])}
  /* the museum between the cathedral and the river: rows of curved zinc sheds */
  for(let q=0;q<5;q++){const x=318+q*13,y=heightAt(x,106);g.box(12.6,14,54,{c:0x9a7a64,r:.85,mode:4,at:[x,y+6,106]});g.add(cylP(6.6,6.6,54,18),{c:0x8c979c,r:.45,m:.3,rot:[PI/2,0,0],s:[1,1,.8],at:[x,y+13,106]});occupied.push([x,106,28])}
  coBridge(R);addStatic(g.mesh());
  for(const[x,z,r]of[[110,330,150],[-330,20,260],[-120,-190,120],[250,-300,150],[330,460,110]])buildDistrict(x,z,{radius:r,hmax:26,yaw:.12,towers:.04,park:.08,dense:true,tree:'round'});
  for(const c of[[60,-420,240],[120,600,250],[-300,120,260],[-420,-260,280],[-460,520,300]])taHaussmann([c[0],0,c[1]],c[2],.12,5,[0xd0c8ba,0xc4bcae,0xd8ccb4,0xb8b0a4]);
  /* the television tower */
  {const f=new GB(),x=-900,z=-420,y=6;f.cyl(8,5,166,16,{c:0xb8b6b0,r:.8,at:[x,y+83,z]});f.cyl(12,20,6,24,{c:0xa8a6a0,r:.7,at:[x,y+160,z]});f.cyl(20,20,7,24,{c:0x4a5a66,r:.2,m:.3,at:[x,y+166,z]});f.cyl(14,8,8,20,{c:0xa8a6a0,r:.7,at:[x,y+174,z]});f.cyl(2,1,66,8,{c:0xc83a30,r:.6,at:[x,y+210,z]});const m=f.mesh();m.far=true;addStatic(m)}
  addBoats(10,R,[CO_RHINE[0]+60,-900,CO_RHINE[1]-60,900],0xe8e6e0);coBarges(R)}
/* the cathedral: its long nave runs west to east; twin openwork spires at the west end, a flèche over the crossing, buttresses all round */
function coDom(g,x,z){const P=jAt(x,z,PI/2,30),c=0x77705f,S={c,r:.92,mode:7,e:.95,R:P.R},D={c:0x5e584c,r:.92,mode:7,e:.7,R:P.R},SL={c:0x4a5254,r:.6,m:.15,mode:8},k=.94,q=(a,b,e)=>P(a*k,b*k,e*k);const bx=(w,h,d,a,y,e,m=S)=>g.box(w*k,h*k,d*k,{...m,at:q(a,y,e)});
  const win=(a,y,e,w,h,ry)=>g.add(quadP(w*k,h*k),{c:0x232a38,r:.2,m:.3,e:.1,R:mulR(P.R,eul([0,ry,0])),at:q(a,y,e)}),pin=(a,y,e,h,r=1)=>{g.cyl(r*k,r*.8*k,h*.45*k,4,{...D,R:mulR(P.R,eul([0,PI/4,0])),at:q(a,y+h*.22,e)});g.cyl(r*1.2*k,.05,h*.6*k,4,{...D,R:mulR(P.R,eul([0,PI/4,0])),at:q(a,y+h*.74,e)})};
  bx(15,44,112,0,21,8);g.add(roofP(),{...SL,s:[17*k,17*k,113*k],R:P.R,at:q(0,43,8)});bx(43,19,104,0,9,6);bx(76,43,15,0,21,14);g.add(roofP(),{...SL,s:[17*k,17*k,77*k],R:mulR(P.R,eul([0,PI/2,0])),at:q(0,43,14)});
  g.cyl(22*k,22*k,19*k,14,{...S,at:q(0,9,58)});g.cyl(8*k,8*k,44*k,14,{...S,at:q(0,21,64)});g.cyl(9*k,.1,16*k,14,{...SL,at:q(0,51,64)});
  g.cyl(3*k,2.4*k,8*k,8,{...D,at:q(0,62,14)});g.cyl(2.8*k,.05,40*k,8,{c:0x55605e,r:.6,at:q(0,86,14)});
  for(let e=-38;e<=62;e+=8.4){if(Math.abs(e-14)<9)continue;for(const s of[-1,1]){win(s*7.62,33,e,4.4,15,s*PI/2);win(s*21.62,10,e,4.4,12,s*PI/2);bx(2,24,2.2,s*22.6,11,e+4.2);pin(s*22.6,23,e+4.2,14,1.1);bx(1.6,32,1.8,s*14.6,15,e+4.2);pin(s*14.6,31,e+4.2,12,.9);for(const y of[36,28])g.seg(q(s*14.6,y-6,e+4.2),q(s*7.6,y+4,e+4.2),1.1*k,D);g.seg(q(s*22.6,21,e+4.2),q(s*14.6,30,e+4.2),1.1*k,D);pin(s*7.6,43,e+4.2,9,.8)}}
  for(const s of[-1,1]){win(s*38.1,22,14,8,26,s*PI/2);for(const e of[-1,1]){pin(s*38,43,14+e*7.5,17,1.4);bx(2.4,46,2.4,s*38,22,14+e*7.5)}g.add(roofP(),{...S,s:[15*k,16*k,1.4*k],R:mulR(P.R,eul([0,PI/2,0])),at:q(s*37.6,43,14)})}
  /* the west front: two towers in four storeys, each drawing in, the last an octagon under an open spire of stone tracery */
  win(0,14,-68.1,7,20,PI);bx(12,50,16,0,24,-60);g.add(roofP(),{...S,s:[13*k,14*k,2*k],R:P.R,at:q(0,49,-67.6)});
  for(const s of[-1,1]){const a=s*16.4,e=-59;bx(20,52,20,a,25,e);bx(17,26,17,a,63,e);g.cyl(9*k,8.4*k,26*k,8,{...S,at:q(a,88,e)});
    for(const[y,h,w,o]of[[14,18,5,10.1],[38,20,5,10.1],[63,20,4.6,8.6]])for(const t of[0,1,2,3])for(const b of[-4.2,4.2]){const r=t*PI/2;win(a+Math.sin(r)*o+Math.cos(r)*b,y,e+Math.cos(r)*o-Math.sin(r)*b,w,h,r)}
    for(const i of[-1,1])for(const j of[-1,1]){bx(4,56,4,a+i*9.6,27,e+j*9.6);pin(a+i*9.6,54,e+j*9.6,20,2);bx(3,24,3,a+i*8,64,e+j*8);pin(a+i*8,75,e+j*8,26,1.6)}
    const rg=(t,y)=>{const r=8.2*(1-(y-101)/57)+.25;return q(a+Math.cos(t)*r,y,e+Math.sin(t)*r)};g.cyl(6*k,.1,52*k,8,{c:0x3e3a34,r:.95,at:q(a,127,e)});
    for(let t=0;t<8;t++){const u=t/8*6.283+.39,v=(t+1)/8*6.283+.39;g.seg(rg(u,101),rg(u,156),1.15*k,D);for(let y=103;y<152;y+=6)g.seg(rg(u,y),rg(v,y),.7*k,D);for(let y=103;y<146;y+=12)g.seg(rg(u,y),rg(v,y+6),.45*k,D)}
    g.cyl(1.6*k,.6*k,3*k,8,{...D,at:q(a,157.4,e)})}
  occupied.push([x,z,62],[x-50,z,34],[x+50,z,34])}
/* the Hohenzollern Bridge: three river spans of green steel arches, three bridges side by side, stone piers, the footway's fence full of padlocks */
function coBridge(R){const g=new GB(),[s0,s1]=SITES.co.rhine,G=0x55736a,y=trackAt(s0)[1],x0=CO_RHINE[0]-6,x1=CO_RHINE[1]+6,sp=[x0,x0+(x1-x0)*.29,x0+(x1-x0)*.71,x1],ST={c:0x8f8570,r:.92,mode:7},I={c:G,r:.55,m:.35,e:.16};
  for(const[z,w]of[[-3.1,8.6],[21,8],[-28,8]]){for(let k=0;k<3;k++)jArch(g,[sp[k]+3,z],[sp[k+1]-3,z],y-2.4,(sp[k+1]-sp[k])*.15+2,y-1.4,w,G,{n:Math.round((sp[k+1]-sp[k])/9),noDeck:true,depth:3});
    for(const e of[-1,1])g.box(x1-x0+20,1.9,.6,{...I,at:[(x0+x1)/2,y-1.7,z+e*w]});g.box(x1-x0+20,.5,w*2,{c:0x7d7c78,r:.9,mode:3,at:[(x0+x1)/2,y-1.1,z]});for(let x=x0;x<x1;x+=6)g.box(.5,1.2,w*2,{...I,at:[x,y-2,z]})}
  for(let k=0;k<4;k++){g.box(9,y+7,72,{...ST,at:[sp[k],(y-10)/2,-3]});g.cyl(4.5,4.5,y+7,12,{...ST,at:[sp[k],(y-10)/2,33]});g.cyl(4.5,4.5,y+7,12,{...ST,at:[sp[k],(y-10)/2,-39]});g.box(10,1,74,{c:0xa89e88,r:.9,at:[sp[k],y-2.6,-3]})}
  /* kings on horseback, on their plinths at the four corners */
  for(const x of[x0-14,x1+14])for(const z of[36,-42]){const b=heightAt(x,z),K={c:0x4e6a60,r:.5,m:.4};g.box(4,10,7,{...ST,at:[x,b+4.4,z]});g.box(1.3,1.6,3.4,{...K,at:[x,b+12.2,z]});for(const a of[-.4,.4])for(const e of[-1.2,1.2])g.box(.3,2,.3,{...K,at:[x+a,b+10.4,z+e]});g.box(.7,1.7,.8,{...K,at:[x,b+13.4,z+1.9]});g.box(.9,1.7,.8,{...K,at:[x,b+13.8,z-.2]});g.add(sphP(.42,8,6),{...K,at:[x,b+15,z-.2]})}
  /* the southern footway and its fence of padlocks */
  g.box(x1-x0+16,.4,4,{c:0x9a968c,r:.9,mode:3,at:[(x0+x1)/2,y-1,31.4]});const tex=textTex(1024,64,(c,w,h)=>{c.fillStyle='#6a7674';c.fillRect(0,0,w,h);const L=['#c8a040','#b8b8b4','#c83a30','#3a6ac0','#d870a0','#e0c860','#4a9a5a','#e8e4d8','#8a5a2a'];const r=rng(8);for(let k=0;k<1500;k++){const a=r()*w,b=r()*h;c.fillStyle=L[r()*9|0];c.fillRect(a,b,5+r()*3,5+r()*4);c.strokeStyle='#9a9a94';c.strokeRect(a+1,b-3,3,4)}});
  const t=new GB();for(let x=x0;x<x1-20;x+=26)for(const s of[0,PI])t.add(quadP(26,1.7),{c:0xffffff,r:.45,m:.3,rot:[0,s,0],at:[x+13,y+.2,29.2+(s?-.03:.03)]});addStatic(t.mesh({tex}));addStatic(g.mesh())}
/* river traffic: long black barges, and the white excursion boats */
function coBarges(R){const g=new GB();for(const[x,z,k]of[[560,-420,0],[700,330,0],[590,760,1],[730,-820,0],[520,190,1]]){const L=k?52:84,P=(a,b,c)=>[x+a,b,z+c];g.box(k?9:10,2.4,L,{c:k?0xe8e6e0:0x26303a,r:.6,at:P(0,.7,0)});g.cyl(5,.4,8,4,{c:k?0xe8e6e0:0x26303a,r:.6,rot:[PI/2,PI/4,0],at:P(0,.8,L/2+3.4)});
    if(k){for(const y of[3,5.4]){g.box(8,2.1,L*.76,{c:0xf0eee8,r:.5,at:P(0,y,-2)});g.box(8.06,1,L*.74,{c:0x24303a,r:.1,m:.3,at:P(0,y+.1,-2)})}g.box(5,2,6,{c:0xf0eee8,r:.5,at:P(0,7.4,9)})}else{for(let c=-28;c<30;c+=11)g.box(8.4,1.2,10,{c:[0x8a5a3a,0x50545a,0x9a8a5a][(c+28)/11%3|0],r:.9,at:P(0,2.2,c+4)});g.box(7,3,9,{c:0xe4e2dc,r:.6,at:P(0,3.2,-L/2+7)});g.box(4,2,4,{c:0xe4e2dc,r:.6,at:P(0,5.6,-L/2+8)})}}addStatic(g.mesh())}
/* ---------- the right bank: the round-cornered glass tower at Deutz, the arena under its white arch, the fair's brick tower ---------- */
function coDeutz(R){const f=new GB();{const x=960,z=112,y=8;for(let k=0;k<3;k++){const a=k*2.094;f.cyl(15,15,103,18,{c:0x7f98a4,r:.28,m:.1,mode:9,at:[x+Math.cos(a)*9,y+51,z+Math.sin(a)*9]})}f.cyl(20,20,3,24,{c:0xd0d4d6,r:.4,at:[x,y+104,z]});occupied.push([x,z,34])}
  {const x=1330,z=330,y=8;f.cyl(66,62,26,40,{c:0x8fa4b0,r:.15,m:.3,mode:9,at:[x,y+13,z]});f.cyl(62,40,8,40,{c:0xc4c8ca,r:.5,m:.2,at:[x,y+30,z]});const N=24;for(let k=0;k<N;k++){const p=t=>[x+Math.cos(PI*t)*94,y+76*Math.sin(PI*t),z];f.seg(p(k/N),p((k+1)/N),3.4,{c:0xe4e6e6,r:.4})}for(let k=4;k<21;k+=2){const t=k/N,a=x+Math.cos(PI*t)*94;f.seg([a,y+76*Math.sin(PI*t),z],[x+(a-x)*.62,y+32,z],.4,{c:0xd8dada,r:.4})}occupied.push([x,z,96])}
  {const x=930,z=-150,y=8;f.box(12,80,12,{c:0x84503c,r:.86,mode:4,at:[x,y+40,z]});f.box(13,4,13,{c:0x5f8576,r:.6,at:[x,y+82,z]});f.cyl(5,.4,16,4,{c:0x5f8576,r:.6,rot:[0,PI/4,0],at:[x,y+92,z]});f.box(150,18,40,{c:0x8a5844,r:.86,mode:9,at:[x+80,y+9,z-30]});occupied.push([x,z,20],[x+80,z-30,84])}
  const m=f.mesh();m.far=true;addStatic(m);buildDistrict(1250,-420,{radius:360,hmax:34,yaw:.1,towers:.12,park:.12,dense:true,tree:'round'});buildDistrict(1350,560,{radius:260,hmax:30,yaw:-.1,towers:.1,park:.14,dense:true,tree:'round'});
  buildTrackside(1000,2300,{gap:34});buildTown(nearestS(2050,24),90,{spread:900,lat0:60,lat1:520,walls:[0xd8d0c0,0xc8c0b0,0xe0dcd0,0xb87a5c],roofs:[0x5a4a44,0x4a4d52,0x8a4a38]})}
/* ---------- Siegburg ---------- */
function coGlassRoof(st,o={}){const g=new GB(),gl=new GB(),i0=sI(st.s-st.len/2+20),n=Math.round((st.len-40)/TR.ds),I={c:0xb4babd,r:.4,m:.5};
  for(const lat of[-13.4,8.6])for(let k=4;k<n;k+=16){const F=frS((i0+k)*TR.ds,lat,0);g.box(.4,6.6,.4,{...I,R:F.R,at:placeIn(F,[0,2.9,0])});const s=lat<0?1:-1;g.seg(placeIn(F,[0,5.2,0]),frS((i0+k)*TR.ds,lat+s*5,7).at,.24,I)}
  ribSharp(gl,[[-15,6.4],[-9,7.2],[-3.4,7.4]],i0,n+1,{c:0x9cc0c8,r:.06,m:.3});ribSharp(gl,[[1.6,7.2],[6,7.1],[10,6.4]],i0,n+1,{c:0x9cc0c8,r:.06,m:.3});for(const e of[[-15,6.35],[-3.4,7.35],[1.6,7.15],[10,6.35]])ribSharp(g,[[e[0]-.14,e[1]+.2],[e[0]+.14,e[1]+.2],[e[0]+.14,e[1]-.1],[e[0]-.14,e[1]-.1],[e[0]-.14,e[1]+.2]],i0,n+1,I);
  const j0=sI(st.s-st.len/2),m=Math.round(st.len/TR.ds);ribSharp(g,[[-13,-.9],[-13,1],[-8.2,1],[-8.2,-.7]],j0,m+1,{c:0xb0aca4,r:.85,mode:3});ribSharp(g,[[-8.7,1.012],[-8.3,1.012]],j0,m+1,{c:0xe8e6e0,r:.7});
  const F=frS(st.s,20,0),P=jAt(F.at[0],F.at[2],Math.atan2(TR.T[sI(st.s)][0],TR.T[sI(st.s)][2]),8);g.box(12,9,46,{c:o.c||0x8ca2ac,r:.28,m:.1,mode:9,R:P.R,at:P(0,4,0)});g.box(15,.7,52,{c:0xd0d3d4,r:.45,R:P.R,at:P(0,8.8,0)});g.box(3,16,3,{c:0xc9342c,r:.5,R:P.R,at:P(4,7.4,30)});occupied.push([F.at[0],F.at[2],30]);
  addStatic(g.mesh());addStatic(gl.mesh({alpha:.4,cast:false,ds:true}));SITES.co.roof(st,-18,14,7.6)}
function coSiegburg(st,R){coGlassRoof(st);const g=new GB();
  {const[x,z]=CO_ROCK[0],y=heightAt(x,z)-1,W={c:0xd8d0bc,r:.85,mode:9},SL={c:0x4a4d54,r:.65,mode:8};for(const[a,b,w,d]of[[0,-22,64,12],[0,22,64,12],[-28,0,12,40],[28,0,12,40]]){g.box(w,16,d,{...W,at:[x+a,y+7,z+b]});g.add(roofP(),{...SL,s:[(w>d?d:w)+1,6,(w>d?w:d)+1],rot:[0,w>d?PI/2:0,0],at:[x+a,y+15,z+b]})}
    g.box(12,16,40,{c:0xcfc6b0,r:.85,mode:7,at:[x+6,y+8,z+2]});g.box(9,36,9,{c:0xcfc6b0,r:.85,mode:7,at:[x+6,y+17,z+24]});g.cyl(6.4,3,4,4,{...SL,rot:[0,PI/4,0],at:[x+6,y+37,z+24]});g.cyl(3,.1,10,8,{...SL,at:[x+6,y+44,z+24]});for(let k=0;k<16;k++){const a=k/16*6.283,r=52,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r*.86;g.box(21,9,2.4,{c:0x9a9284,r:.92,mode:7,rot:[0,-a+PI/2,0],at:[px,Math.min(heightAt(px,pz)+2,y+2),pz]})}occupied.push([x,z,60])}
  coVillage(g,3380,-150,34,170,R,{h:8});coVillage(g,3560,170,46,190,R,{h:7.6});coVillage(g,3800,-190,26,130,R,{h:7});coChurch(g,3420,130,R);addStatic(g.mesh());
  /* the Seven Hills: the ruin on the Drachenfels, the white hotel on the Petersberg */
  const f=new GB(),q=(x,z)=>heightAt(x,z);{const x=5250,z=1080,y=q(x,z);f.box(8,24,8,{c:0x8a8070,r:.95,mode:7,at:[x,y+11,z]});f.box(5,15,16,{c:0x8a8070,r:.95,mode:7,at:[x+9,y+6,z+2]});f.box(3,8,5,{c:0x8a8070,r:.95,mode:7,at:[x-2,y+25,z-2]})}{const x=5720,z=1230,y=q(x,z);f.box(56,17,16,{c:0xdcd6c8,r:.8,mode:9,at:[x,y+7,z]});f.add(roofP(),{c:0x4a4d54,r:.7,mode:8,s:[17,6,57],rot:[0,PI/2,0],at:[x,y+15,z]});f.cyl(3,.1,9,8,{c:0x4a4d54,at:[x,y+25,z]})}addStatic(f.mesh())}
/* ---------- the viaducts: a slender concrete box on tall piers, wind screens along the edge ---------- */
function coViaducts(){for(const[a,b]of[...SITES.co.via,SITES.co.main]){const g=new GB(),i0=sI(a),n=Math.round((b-a)/TR.ds)+1,C={c:0xaaa69c,r:.85,mode:3},main=a>SITES.co.main[0]-1;ribSharp(g,[[4.4,-.7],[4.4,-1.3],[1.4,-1.8],[.6,-4.8],[-7,-4.8],[-7.8,-1.8],[-10.8,-1.3],[-10.8,-.7]],i0,n,C);ribSharp(g,[[-10.8,-.72],[4.4,-.72]],i0,n,{c:0x9c9992,r:.95,mode:3});
    for(const s of[-1,1]){const e=s>0?4.4:-10.8;ribSharp(g,s>0?[[e-.25,-.7],[e-.25,.5],[e,.5],[e,-1.3]]:[[e,-1.3],[e,.5],[e+.25,.5],[e+.25,-.7]],i0,n,{...C,c:0xb6b2a8});ribSharp(g,[[e-s*.1,1.05],[e-s*.1,1.12]],i0,n,{c:0x6a7074,r:.5,m:.4})}
    const m=Math.max(2,Math.round((b-a)/46));for(let k=1;k<m;k++){const s=lerp(a,b,k/m),F=frS(s,-3.2,0),gy=Math.min(heightAt(F.at[0],F.at[2]),main?-6:1e9)-2,top=F.at[1]-4.8,h=top-gy;if(h<2)continue;g.box(5.6,h,2.8,{...C,R:F.R,at:[F.at[0],gy+h/2,F.at[2]]});g.box(7.4,1.4,3.4,{...C,R:F.R,at:[F.at[0],top-.5,F.at[2]]});g.box(8.6,3,5,{...C,c:0x9c9888,R:F.R,at:[F.at[0],Math.max(gy+2,main?-.4:-99)+.6,F.at[2]]})}addStatic(g.mesh())}}
/* the tunnel mouths: a clean concrete portal with a bore for each road, wings cut back into the hill */
function coPortals(){const g=new GB(),C={c:0x9c988e,r:.9,mode:3},D=18;for(const r of SITES.co.tun)for(const e of[0,1]){const s=r[e],dir=e?1:-1,sf=s+dir*D,F=frS(sf,0,0),o={...C,R:F.R},y=trackAt(sf)[1];let H=11.5;for(const l of[-14,-6,0,6]){const q=frS(s-dir*3,l,0).at;H=Math.max(H,heightAt(q[0],q[2])-y+1.2)}H=Math.min(H,24);const at=(a,b,c=0)=>placeIn(F,[a,b,c]);   // (local +x is the left)
    /* the face, standing D ahead of the hill */
    g.box(2.2,H+2,2.2,{...o,at:at(-5.9,H/2-1)});g.box(1.5,10,2.2,{...o,at:at(3.75,4)});g.box(4.6,H+2,2.2,{...o,at:at(13.4,H/2-1)});g.box(22.6,H-8,2.2,{...o,at:at(4.4,(H+8)/2)});g.box(23.6,.9,2.9,{...o,c:0xb2aea4,at:at(4.4,H+.3)});
    /* the concrete box behind it, back into the hill: walls, the roof with earth on it; a floor under our road */
    for(const[x,w]of[[-5.4,1],[3.75,1.5],[11.6,1]])g.box(w,10,D+3,{...o,at:at(x,4,-dir*(D+3)/2)});g.box(18,1.2,D+3,{...o,at:at(3.1,8.6,-dir*(D+3)/2)});for(let k=0;k<3;k++)g.box(19+k*2,1.6,D-3-k*4,{c:0x5c7c3c,r:.97,R:F.R,at:at(3.1,9.6+k*1.3,-dir*(D/2+4+k*2))});
    /* the other bore: dark, its corners rounded over */
    g.add(quadP(6.8,8.6),{c:0x050506,r:1,R:dir<0?mulR(F.R,eul([0,PI,0])):F.R,at:at(7.8,3.6,dir*.3)});for(const x of[-4.6,2.9,4.6,11])g.box(1.2,2.4,.5,{...o,R:mulR(F.R,eul([0,0,(x===-4.6||x===4.6?1:-1)*.72])),at:at(x,7.6,dir*.9)});
    for(const x of[-7,15.7])for(let k=0;k<6;k++){const h=Math.max(1.5,(H-1)*(1-k/6));g.box(.7,h+2,3.1,{...o,at:at(x+Math.sign(x)*k*.7,h/2-1,dir*(1.6+k*3))})}}
  addStatic(g.mesh())}
/* ---------- the A3: two carriageways, a barrier between them, bridges beside ours over the valleys, blue signs ---------- */
function coMotorway(R){const X0=4060,X1=20880,ST=20;const Q=[];for(let x=X0;x<=X1;x+=ST){const F=frS(nearestS(x,CO_Z(x)),CO_RD,0);Q.push([F.at[0],coRoadY(F.at[0]),F.at[2]])}SITES.co.road=Q;
  const N=Q.map((p,k)=>{const a=Q[Math.max(0,k-1)],b=Q[Math.min(Q.length-1,k+1)],l=Math.hypot(b[0]-a[0],b[2]-a[2]);return[-(b[2]-a[2])/l,(b[0]-a[0])/l]});SITES.co.roadN=N;
  const strip=(g,a,b,y,o,k0,k1)=>{const p=[],n=[],i=[];for(let k=k0;k<=k1;k++){for(const e of[a,b]){p.push(Q[k][0]+N[k][0]*e,Q[k][1]+y,Q[k][2]+N[k][1]*e);n.push(0,1,0)}if(k>k0){const m=(k-k0)*2;i.push(m-2,m,m-1,m-1,m,m+1)}}g.add({p,n,i},o)};
  const wall=(g,e,y0,y1,o,k0,k1)=>{for(const s of[-1,1]){const p=[],n=[],i=[];for(let k=k0;k<=k1;k++){for(const y of[y0,y1]){p.push(Q[k][0]+N[k][0]*(e+s*.12),Q[k][1]+y,Q[k][2]+N[k][1]*(e+s*.12));n.push(N[k][0]*s,0,N[k][1]*s)}if(k>k0){const m=(k-k0)*2;i.push(m-2,m-1,m,m,m-1,m+1)}}g.add({p,n,i},o)}};
  for(let k0=0;k0<Q.length-1;k0+=24){const k1=Math.min(Q.length-1,k0+24),g=new GB(),W={c:0xe4e4e0,r:.7};strip(g,-14.6,14.6,0,{c:0x4c4e51,r:.92,mode:5},k0,k1);strip(g,-1.6,1.6,.05,{c:0x8a887e,r:.95,mode:3},k0,k1);for(const e of[-10.8,-2.2,2,10.6])strip(g,e,e+.22,.03,W,k0,k1);wall(g,0,0,.95,{c:0xb0ada4,r:.85,mode:3},k0,k1);for(const e of[-14.4,14.4])wall(g,e,.45,.8,{c:0x9aa0a4,r:.4,m:.6},k0,k1);
    for(let k=k0;k<k1;k++){const ry=Math.atan2(N[k][1],-N[k][0])+0,t=[Q[k+1][0]-Q[k][0],Q[k+1][2]-Q[k][2]],yaw=Math.atan2(t[0],t[1]),sl=-Math.atan2(Q[k+1][1]-Q[k][1],ST),RR=mulR(eul([0,yaw,0]),eul([sl,0,0]));for(const e of[-6.6,6.6])g.box(.2,.05,6,{...W,R:RR,at:[lerp(Q[k][0],Q[k+1][0],.5)+N[k][0]*e,lerp(Q[k][1],Q[k+1][1],.5)+.02,lerp(Q[k][2],Q[k+1][2],.5)+N[k][1]*e]});
      const gy=heightAt(Q[k][0],Q[k][2]);if(Q[k][1]-gy>2.2){const C={c:0x9e9a90,r:.88,mode:3};g.box(30,2.2,ST+.6,{...C,R:RR,at:[(Q[k][0]+Q[k+1][0])/2,(Q[k][1]+Q[k+1][1])/2-1.25,(Q[k][2]+Q[k+1][2])/2]});if(k%2===0&&Q[k][1]-gy>5)for(const e of[-8,8]){const h=Q[k][1]-2.2-gy+3;g.box(4,h,2.4,{...C,R:eul([0,yaw,0]),at:[Q[k][0]+N[k][0]*e,gy-3+h/2,Q[k][2]+N[k][1]*e]})}}}
    addStatic(g.mesh({cast:false}))}
  /* the signs: white on blue, on gantries */
  const g=new GB();const sign=(k,txt,back)=>{const p=Q[k],n=N[k],t=[Q[k+1][0]-Q[k][0],Q[k+1][2]-Q[k][2]],yaw=Math.atan2(t[0],t[1])+(back?0:PI),s=back?-1:1,I={c:0x8a9094,r:.5,m:.5};const at=e=>[p[0]+n[0]*e,p[1],p[2]+n[1]*e];const a=at(s*1),b=at(s*15.6);g.seg(b,[b[0],b[1]+8.4,b[2]],.4,I);g.seg([a[0],a[1]+7.4,a[2]],[b[0],b[1]+7.4,b[2]],.35,I);g.seg(a,[a[0],a[1]+7.4,a[2]],.4,I);
    const tex=textTex(512,256,(x,w,h)=>{x.fillStyle='#e8ecf0';x.fillRect(0,0,w,h);x.fillStyle='#1c4a9a';rrect(x,8,8,w-16,h-16,18);x.fill();x.fillStyle='#fff';x.textBaseline='middle';x.font='700 44px "DejaVu Sans", Arial, sans-serif';x.textAlign='left';txt.forEach((q,i)=>{x.fillText(q,120,54+i*66)});x.lineWidth=5;x.strokeStyle='#fff';rrect(x,24,28,76,52,12);x.stroke();x.textAlign='center';x.font='700 32px "DejaVu Sans", Arial, sans-serif';x.fillText('A 3',62,56)});
    const m=at(s*8.2),q=new GB();q.add(quadP(9,4.5),{c:0xffffff,r:.6,e:.06,R:eul([0,yaw,0]),at:[m[0]+Math.sin(yaw)*.25,m[1]+7.3,m[2]+Math.cos(yaw)*.25]});addStatic(q.mesh({tex}));g.box(9.1,4.6,.2,{c:0x7a8084,r:.6,R:eul([0,yaw,0]),at:[m[0],m[1]+7.3,m[2]]})};
  const K=x=>Math.round((x-X0)/ST);for(const[x,t]of[[4460,['Frankfurt','Limburg','Montabaur']],[7300,['Frankfurt','Limburg','Montabaur']],[11900,['Frankfurt','Wiesbaden','Limburg']],[15350,['Frankfurt','Wiesbaden','Idstein']],[20200,['Frankfurt','Flughafen','W\u00fcrzburg']]])sign(K(x),t,false);for(const[x,t]of[[19500,['K\u00f6ln','Limburg','Idstein']],[15100,['K\u00f6ln','Montabaur','Limburg']],[10300,['K\u00f6ln','Bonn','Siegburg']],[5320,['K\u00f6ln','Bonn','Siegburg']]])sign(K(x),t,true);addStatic(g.mesh())}
/* the lanes for the game: four of traffic, and the other road with trains on it from Frankfurt to Cologne */
function coTraffic(){const Q=SITES.co.road,N=SITES.co.roadN,w=v=>+v.toFixed(2),lanes=[];for(const[e,back,v]of[[4.3,0,37],[8.7,0,27],[-4.2,1,37],[-8.6,1,27]]){let p=Q.filter((q,k)=>k%2===0||k===Q.length-1).map((q,j)=>{const k=Math.min(j*2,Q.length-1);return[Q[k][0]+N[k][0]*e,Q[k][1]+.03,Q[k][2]+N[k][1]*e]});if(back)p=p.reverse();lanes.push({p:p.flat().map(w),loop:false,xs:[],join:null,gap:v>30?300:230,v})}
  const p=[];for(let s=TR.L-30;s>24;s-=24)p.push(...frS(s,CO_TW,.02).at.map(w));lanes.push({p,loop:false,xs:[],join:null,tram:true,train:true,next:4,stops:[],v:78});
  SITES.traffic={ell:true,pitch:true,cyc:48,green:[0,24],amber:[24,27],cgreen:[29,44],camber:[44,47],xings:[],lanes,heads:[],train_keys:['ice3','coach|ice3|1','coach|ice3|0','coach|ice3|0','coach|ice3|0','coach|ice3|0','coach|ice3|1','rearcab_ice3']}}
/* ---------- Montabaur: the yellow castle over the town ---------- */
function coMontabaur(st,R){coGlassRoof(st,{c:0x9aa6a0});const g=new GB(),[x,z]=CO_ROCK[1],y=heightAt(x,z)-1,Y={c:0xc4a55e,r:.8,mode:9},SL={c:0x43464e,r:.65,mode:8};
  for(const[a,b,w,d]of[[0,-22,50,13],[0,22,50,13],[-24,0,13,44],[24,0,13,44]]){g.box(w,19,d,{...Y,at:[x+a,y+9,z+b]});g.add(roofP(),{...SL,s:[(w>d?d:w)+1.2,8,(w>d?w:d)+1],rot:[0,w>d?PI/2:0,0],at:[x+a,y+18.4,z+b]})}
  for(const a of[-1,1])for(const b of[-1,1]){g.cyl(6.4,6.4,25,18,{...Y,at:[x+a*28,y+12,z+b*26]});g.cyl(7.2,3,6,18,{c:0x43464e,r:.6,at:[x+a*28,y+27.4,z+b*26]});g.cyl(3,2.4,3,12,{c:0x43464e,r:.6,at:[x+a*28,y+31.6,z+b*26]});g.cyl(2.8,.05,6,12,{c:0x43464e,r:.6,at:[x+a*28,y+36,z+b*26]})}
  g.cyl(6,6,38,18,{c:0xb8a888,r:.88,mode:7,at:[x+3,y+19,z]});g.cyl(6.8,.1,13,18,{c:0x43464e,r:.6,at:[x+3,y+44,z]});occupied.push([x,z,58]);
  coVillage(g,11200,-190,34,140,R,{fw:.5,h:6.6});coVillage(g,10860,-170,30,130,R,{fw:.4,h:6.4});coVillage(g,11060,200,22,120,R,{h:6});coChurch(g,11190,-120,R);addStatic(g.mesh())}
/* ---------- Limburg: the seven-towered cathedral on its rock over the Lahn, the castle beside it ---------- */
function coLimburg(st,R){coGlassRoof(st,{c:0xa09a8c});const g=new GB(),[x,z]=CO_ROCK[2],y=heightAt(x,z)-1,W={c:0xe4dccb,r:.82,mode:3},O=0xb8583a,SL={c:0x4c5058,r:.65};
  const tw=(a,b,w,h,sp)=>{g.box(w,h,w,{...W,at:[x+a,y+h/2,z+b]});for(let q=6;q<h;q+=6.4)g.box(w+.3,.9,w+.3,{c:O,r:.8,at:[x+a,y+q,z+b]});for(const i of[-1,1])for(const j of[-1,1])g.box(1,h,1,{c:O,r:.8,at:[x+a+i*w/2,y+h/2,z+b+j*w/2]});for(let q=9;q<h-2;q+=6.4)for(const t of[0,1,2,3])for(const e of[-w*.2,w*.2]){const r=t*PI/2;g.add(quadP(w*.17,3),{c:0x26262c,r:.6,rot:[0,r,0],at:[x+a+Math.sin(r)*(w/2+.06)+Math.cos(r)*e,y+q,z+b+Math.cos(r)*(w/2+.06)-Math.sin(r)*e]})}g.cyl(w*.74,.05,sp,4,{...SL,mode:8,rot:[0,PI/4,0],at:[x+a,y+h+sp/2,z+b]})};
  for(const s of[-1,1])tw(-19,s*7.4,9,37,12);tw(4,0,11,40,24);for(const s of[-1,1])for(const e of[-5,13])tw(e,s*15,5,27,9);
  g.box(46,19,12,{...W,at:[x+4,y+9,z]});g.add(roofP(),{...SL,mode:8,s:[13,7,46],rot:[0,PI/2,0],at:[x+4,y+19,z]});g.box(44,10,22,{...W,at:[x+4,y+5,z]});g.box(13,19,34,{...W,at:[x+4,y+9,z]});g.add(roofP(),{...SL,mode:8,s:[14,7,35],at:[x+4,y+19,z]});for(const q of[9.6,18.6])g.box(46.4,.8,12.4,{c:O,r:.8,at:[x+4,y+q,z]});occupied.push([x,z,38]);
  {const a=x+44,b=z-12,h=heightAt(a,b)-2;g.box(26,14,11,{c:0xa8a08e,r:.92,mode:7,at:[a,h+7,b]});g.add(roofP(),{...SL,mode:8,s:[12,7,27],rot:[0,PI/2,0],at:[a,h+14,b]});g.box(9,22,9,{c:0xa8a08e,r:.92,mode:7,at:[a+16,h+11,b+6]});g.cyl(6.4,.1,8,4,{...SL,rot:[0,PI/4,0],at:[a+16,h+26,b+6]});occupied.push([a+6,b,24])}
  coVillage(g,13740,-190,34,120,R,{fw:.75,h:7});coVillage(g,14060,-300,20,110,R,{fw:.5});coVillage(g,14560,-200,34,160,R,{h:6.4});coVillage(g,14860,210,26,130,R);coChurch(g,14700,-150,R);
  /* the old bridge over the Lahn below the cathedral */
  const v=CO_VAL[2],L=[];for(let q=-1180;q<=1180;q+=60)L.push([coV(0,q,v),q]);{const bz=-205,bx=coV(0,bz,v);let b=1e9;for(const e of[-8,0,8])b=Math.min(b,heightAt(bx+e,bz));for(let k=-3;k<=3;k++)g.box(4,8,8,{c:0x968c78,r:.94,mode:7,at:[bx+k*13,b+2.4,bz]});g.box(96,2,7.4,{c:0xa09682,r:.94,mode:7,at:[bx,b+7.4,bz]});for(const e of[-1,1])g.box(5,13,5,{c:0x968c78,r:.94,mode:7,at:[bx+e*46,b+10,bz]})}addStatic(g.mesh());
  gtStreams([[L,11],...[0,1,3,4,5].map(k=>{const P=[];for(let q=-1180;q<=1180;q+=60)P.push([coV(0,q,CO_VAL[k]),q]);return[P,2.6]})])}
/* ---------- the country between ---------- */
function coVillages(R){const g=new GB();for(const[x,z,n,fw,on]of[[2700,-330,26,0,0],[2650,420,24,0,0],[4400,-330,24,.2,0],[5400,-420,20,.3,0],[7150,330,24,.4,0],[7300,-300,22,.4,0],[8950,320,20,.4,0],[9800,-330,24,.4,1],[12100,330,24,.5,0],[12500,-330,22,.5,1],[15300,330,24,.5,1],[16850,-330,20,.5,1],[19300,-340,22,.5,1],[20300,330,24,.4,0],[20800,-300,26,.2,0]]){coVillage(g,x,z,n,120,R,{fw});coChurch(g,x+10,z+(z>0?70:-70),R,on)}addStatic(g.mesh())}
/* Idstein under the Taunus: the Witches' Tower, tight half-timbered houses, the castle */
function coIdstein(R){const g=new GB(),x=18520,z=-250;{const y=heightAt(x,z)-1;g.cyl(6,5.6,25,18,{c:0xb0a890,r:.92,mode:7,at:[x,y+12,z]});g.cyl(6.6,6.6,1.6,18,{c:0xb0a890,r:.92,mode:7,at:[x,y+25,z]});g.cyl(4.6,4.4,8,16,{c:0xb0a890,r:.92,mode:7,at:[x,y+29,z]});g.cyl(5.2,.05,13,16,{c:0x44474e,r:.6,at:[x,y+39,z]});occupied.push([x,z,12]);const a=x+42,b=z-14,h=heightAt(a,b)-2;g.box(34,17,13,{c:0xd4c8b0,r:.85,mode:9,at:[a,h+8,b]});g.add(roofP(),{c:0x44474e,r:.65,mode:8,s:[14,8,35],rot:[0,PI/2,0],at:[a,h+16,b]});occupied.push([a,b,22])}
  coVillage(g,18510,-185,60,120,R,{fw:.95,h:7.4});coVillage(g,18600,-330,26,110,R,{fw:.7});coChurch(g,18420,-190,R);addStatic(g.mesh())}
/* thick woods over the hills the tunnels go through, and in patches beside the line between them */
function coForest(R){const X=SC.extraTrees=SC.extraTrees||[],put=(cx,cz,rx,rz,n)=>{for(let k=0;k<n;k++){const x=cx+(R()+R()-1)*rx,z=cz+(R()*2-1)*rz,[d]=nearestTrack(x,z);if(!okPlace(x,z,3))continue;const q=jLine(x,z);if(Math.abs(q.lat-CO_RD)<34)continue;if(d<24&&(coHill(x,8)<14))continue;X.push([x,z,R()<.62?'pine':'round'])}};
  for(const[a,b]of CO_TUN)put((a+b)/2,CO_Z((a+b)/2),(b-a)*.62,420,Math.round(520+(b-a)*1.1));
  for(let x=4300;x<20700;x+=430)for(const s of[-1,1]){if(R()<.35)continue;const cx=x+R()*260,l=s>0?170+R()*240:60+R()*260;put(cx,CO_Z(cx)+s*(l+60),70+R()*70,50+R()*40,70)}}
/* wind turbines on the ridges */
function coTurbines(R){const g=new GB();for(const[x,z]of[[7000,-640],[7280,-760],[7560,-660],[9700,620],[9960,740],[10240,640],[12000,-700],[12300,-800],[15500,760],[15800,660],[16080,780]]){if(!okPlace(x,z,6))continue;const y=heightAt(x,z),W={c:0xdedfdd,r:.45};g.cyl(2,1.1,76,12,{...W,at:[x,y+37,z]});g.box(5,2.8,2.8,{...W,at:[x-1,y+76,z]});const a0=R()*2;for(let k=0;k<3;k++){const a=a0+k*2.094;g.seg([x-4,y+76,z],[x-4,y+76+Math.cos(a)*19,z+Math.sin(a)*19],1.4,W);g.seg([x-4,y+76+Math.cos(a)*18,z+Math.sin(a)*18],[x-4,y+76+Math.cos(a)*36,z+Math.sin(a)*36],.8,W)}for(const q of[16,70])g.cyl(1.5,1.5,3,12,{c:0xc8342c,r:.5,at:[x,y+q,z]});occupied.push([x,z,8])}addStatic(g.mesh())}
/* ---------- the airport: the long glass building on legs over the platforms, terminals, the tower, airliners on the apron ---------- */
function coJet(g,x,z,yaw,c,k=1){const y=heightAt(x,z),RR=eul([0,yaw,0]),P=(a,b,e)=>[x+(RR[0]*a+RR[6]*e)*k,y+b*k,z+(RR[2]*a+RR[8]*e)*k],W={c:0xe6e8ea,r:.3,m:.1};const V=(p,q,r,s,o)=>g.add({p:[...p,...q,...r,...s],n:[0,1,0,0,1,0,0,1,0,0,1,0],i:[0,1,2,0,2,3,0,2,1,0,3,2]},o);
  g.cyl(2.9*k,2.9*k,46*k,18,{...W,R:mulR(RR,eul([PI/2,0,0])),at:P(0,5,0)});g.add(sphP(2.9*k,16,10),{...W,s:[1,1,2],R:RR,at:P(0,5,23)});g.cyl(2.9*k,.6*k,14*k,16,{...W,R:mulR(RR,eul([-PI/2,0,0])),at:P(0,5.6,-30)});g.box(5.86*k,.5*k,42*k,{c:0x2a3440,r:.2,R:RR,at:P(0,5.8,2)});
  for(const s of[-1,1]){V(P(s*2,3.9,8),P(s*27,5.6,-9),P(s*27,5.6,-13),P(s*2,3.9,-6),{c:0xb8bcc0,r:.4,m:.3});V(P(s*1,6.8,-29),P(s*10,7.4,-36),P(s*10,7.4,-39),P(s*1,6.8,-35),{c:0xb8bcc0,r:.4,m:.3});g.cyl(1.7*k,1.4*k,6*k,14,{c:0xd8dadc,r:.35,m:.3,R:mulR(RR,eul([PI/2,0,0])),at:P(s*9,2.8,4)});for(const e of[-2,12])if(e<0||s>0)g.cyl(.8*k,.8*k,.7*k,12,{c:0x1a1a1a,r:.8,R:mulR(RR,eul([0,0,PI/2])),at:P(e<0?s*3.4:0,.8,e<0?-4:19)})}
  const T=[P(0,7.4,-24),P(0,17,-35),P(0,17,-39),P(0,7.4,-35)];g.add({p:T.flat(),n:[RR[0],0,RR[2],RR[0],0,RR[2],RR[0],0,RR[2],RR[0],0,RR[2]],i:[0,1,2,0,2,3,0,2,1,0,3,2]},{c,r:.35});occupied.push([x,z,26*k])}
function coAirport(st,R){const g=new GB(),gl=new GB(),F=frS(st.s,0,0),z0=F.at[2],x0=F.at[0],y=F.at[1],LEG={c:0xa8a6a0,r:.8,mode:3},I={c:0x9aa2a8,r:.4,m:.5};SITES.co.roof(st,14,30,12);
  /* the platforms' other side and a train standing at it; the building over them, long and round-ended, on slanting legs */
  {const j0=sI(st.s-st.len/2),m=Math.round(st.len/TR.ds);ribSharp(g,[[-13.4,-.9],[-13.4,1],[-8.2,1],[-8.2,-.7]],j0,m+1,{c:0xb0aca4,r:.85,mode:3});ldRoad(()=>-16.4,st.s-250,st.s+250);ldRoad(()=>12.4,st.s-250,st.s+250);coTrain(g,st.s-110,12.4,8,1);coTrain(g,st.s-60,-16.4,5,0)}
  const Lh=300,S=[{q:-Lh,w:20,h:12},{q:-Lh+30,w:44,h:27},{q:-60,w:52,h:32},{q:150,w:52,h:32},{q:Lh-30,w:44,h:27},{q:Lh,w:20,h:12}];g.add(loftP(S.map(s=>({z:s.q,w:s.w,h:s.h,yc:11+s.h/2,e:3.4})),48,()=>[lin(0x7d929e),.12,.4,0],true,true),{R:F.R,at:[x0,y,z0]});
  for(let k=0;k<6;k++)g.add(loftP(S.map(s=>({z:s.q*1.002,w:s.w+.5,h:.5,yc:14+k*4.4,e:12})),32,()=>[lin(0xc4cacc),.4,.3,0],true,true),{R:F.R,at:[x0,y,z0]});
  for(let q=-Lh+30;q<=Lh-30;q+=30)for(const s of[-1,1]){const a=placeIn(F,[s*21,-1,q]),b=placeIn(F,[s*15,12,q+8]),c=placeIn(F,[s*15,12,q-8]);g.seg(a,b,1.5,LEG);g.seg(a,c,1.5,LEG)}g.box(42,1,600,{c:0x8c8f90,r:.7,mode:3,R:F.R,at:placeIn(F,[0,11.2,0])});for(let q=-280;q<=280;q+=14)for(const l of[-11,3.6])gl.box(.4,.2,5,{c:0xfff4d8,e:.95,R:F.R,at:placeIn(F,[l,10.5,q])});
  for(let q=-300;q<=300;q+=24)occupied.push([x0+q,z0,34]);
  /* terminals and piers across the apron, the control tower, the aircraft */
  const f=new GB(),b=heightAt(22000,330);f.box(560,20,60,{c:0x8fa0a8,r:.18,m:.3,mode:9,at:[22000,b+10,300]});f.box(580,2,70,{c:0xc4c8c8,r:.5,at:[22000,b+21,300]});for(const x of[21800,22000,22200]){f.box(24,12,150,{c:0x9aa8ae,r:.2,m:.3,mode:9,at:[x,b+6,400]});occupied.push([x,400,70],[x,340,40])}for(let x=21730;x<=22270;x+=50)occupied.push([x,300,44]);
  {const x=22420,z=300;f.cyl(6,4.6,58,16,{c:0xb4b2aa,r:.8,mode:3,at:[x,b+29,z]});f.cyl(6,11,6,16,{c:0xb4b2aa,r:.8,at:[x,b+60,z]});f.cyl(11,10,5,16,{c:0x3a5260,r:.1,m:.4,at:[x,b+65.4,z]});f.cyl(10.6,8,2,16,{c:0xd8d8d4,r:.6,at:[x,b+69,z]});f.seg([x,b+70,z],[x,b+80,z],.3,{c:0xc8342c});occupied.push([x,z,14])}
  [[21746,430,1.3,0x2a4a9a],[21858,440,-1.3,0xd8a020],[21946,436,1.35,0xc83a34],[22056,440,-1.3,0x2a4a9a],[22146,430,1.3,0x2f7a5a],[22256,440,-1.35,0xd8a020],[21650,520,.2,0xc83a34],[22420,500,2.6,0x2a4a9a]].forEach(([x,z,a,c])=>coJet(f,x,z,a,c));
  f.box(1000,.3,190,{c:0x7c7c7a,r:.95,mode:5,at:[22020,b+.16,470]});f.box(1500,.3,46,{c:0x4e5052,r:.95,mode:5,at:[22020,b+.2,640]});for(let x=21320;x<22740;x+=50)f.box(24,.06,1,{c:0xe8e8e4,r:.8,at:[x,b+.38,640]});for(let x=21320;x<22760;x+=60)for(let z=390;z<680;z+=60)occupied.push([x,z,42]);coJet(f,21500,640,PI/2,0x2a4a9a,1.1);
  /* the hotel's ring of offices on the other side */
  for(const[x,z,h]of[[21760,-120,40],[21900,-150,58],[22060,-130,46],[22200,-160,36]]){f.box(46,h,30,{c:0x7d929c,r:.28,m:.1,mode:9,at:[x,heightAt(x,z)+h/2,z]});occupied.push([x,z,32])}addStatic(g.mesh());addStatic(gl.mesh({cast:false}));addStatic(f.mesh())}
/* ---------- Frankfurt ---------- */
function coFrankfurt(st,R){const g=new GB();SITES.co.roof(st,8,33,22);jShed(st,[[1.5,27,9,17],[-41,15.5,7,9],[44,15.5,7,9]],{iron:0x4c5852,roof:0x5e6668,roads:[CO_TW,-16,-21.4,11.6,22,-36,-47,49],plats:[[-11.3,5.2],[17,5.4],[-41.5,5.6],[43,6]]});
  const s=st.s-140;coTrain(g,s+30,-16,8,1);coTrain(g,s+80,11.6,7,0);coTrain(g,s+20,22,8,1);coTrain(g,s+60,-36,5,0);coTrain(g,s+90,49,6,0);
  /* the old stone front, three great arched windows, Atlas on the gable with the world on his shoulders */
  {const x=TR.P[TR.N-1][0]+34,z=TR.P[TR.N-1][2],P=jAt(x,z,PI/2,24),C=0xb8a888,S={c:C,r:.85,mode:7,R:P.R};clFront(g,P,64,32,20,{c:C,n:1,aw:26,both:true,clock:true});for(const e of[-1,1]){g.box(70,19,18,{c:C,r:.75,mode:9,R:P.R,at:P(e*66,8,0)});g.box(72,1.4,19.6,{...S,at:P(e*66,18.4,0)});g.box(12,31,21,{...S,at:P(e*35,14,0)});g.box(14,24,21,{...S,at:P(e*100,11,0)});g.cyl(10.5,3,7,4,{c:0x4e6a62,r:.6,R:mulR(P.R,eul([0,PI/4,0])),at:P(e*100,26,0)})}
    const K={c:0x567a6e,r:.5,m:.4};g.box(4,3,4,{...S,at:P(0,34,6)});g.box(1.7,3,1.2,{...K,R:P.R,at:P(0,38.6,6)});for(const e of[-1,1]){g.seg(P(e*.6,37.4,6),P(e*.9,35.4,6),.8,K);g.seg(P(e*.9,39.8,6),P(e*1.7,42,6),.55,K)}g.add(sphP(.7,10,8),{...K,at:P(0,40.7,6.2)});g.add(sphP(2.4,16,12),{...K,at:P(0,43.6,6)});for(let q=-110;q<=110;q+=22)occupied.push([x,z+q,20])}
  addStatic(g.mesh());
  /* the towers, about two thirds of their real height, in their real order from the south-west */
  const f=new GB(),T=(x,z,w,d,h,c,o={})=>{const y=heightAt(x,z)-1;f.box(w,h,d,{c,r:o.r??.3,m:.1,mode:9,rot:[0,o.a||0,0],at:[x,y+h/2,z]});f.box(w+.8,1.2,d+.8,{c:o.t||0xb8bcbe,r:.5,rot:[0,o.a||0,0],at:[x,y+h,z]});occupied.push([x,z,Math.hypot(w,d)/2+3]);return y+h};const e0=CO_L+90;
  {const x=e0+520,z=130,y=heightAt(x,z);for(const[a,h]of[[0,176],[2.094,168],[4.189,172]])f.cyl(13,13,h,16,{c:0xc4c4bc,r:.3,m:.2,mode:9,at:[x+Math.cos(a)*15,y+h/2,z+Math.sin(a)*15]});f.cyl(17,17,160,3,{c:0xa4b4ba,r:.28,m:.1,mode:9,at:[x,y+80,z]});f.cyl(4,3,14,8,{c:0xb8bcbe,at:[x,y+183,z]});f.cyl(1,.3,36,8,{c:0xd8a820,r:.5,at:[x,y+206,z]});occupied.push([x,z,34])}   // the Commerzbank tower
  {const x=CO_L-520,z=-430,y=T(x,z,29,29,120,0x9a5c4a,{r:.5,t:0x9a5c4a});f.cyl(14,14,34,28,{c:0x90a6b0,r:.28,m:.1,mode:9,at:[x,y+17,z]});f.cyl(19.6,.1,25,4,{c:0x74868c,r:.3,m:.3,mode:9,rot:[0,PI/4,0],at:[x,y+46,z]});}   // the Messeturm, a sharpened pencil
  {const x=e0+440,z=-20;const y=heightAt(x,z);f.cyl(15.5,15.5,136,28,{c:0x9cb8c4,r:.28,m:.1,mode:9,at:[x,y+68,z]});f.box(24,116,24,{c:0x9aa8ac,r:.2,m:.3,mode:9,at:[x+20,y+58,z+6]});f.cyl(1.4,.3,28,8,{c:0xd8d8d4,at:[x,y+150,z]});occupied.push([x,z,30])}   // the Main Tower
  for(const q of[-1,1]){const x=e0+320+q*21,z=-190;T(x,z,24,30,q>0?106:104,0x86a0ac,{a:.3*q,t:0x86a0ac});f.box(16,q>0?98:96,36,{c:0x90a8b4,r:.28,m:.1,mode:9,rot:[0,.3*q,0],at:[x,heightAt(x,z)+49,z]})}                 // the two leaning on one another
  {const x=e0+250,z=-330,y=T(x,z,26,26,134,0xa8aaa4,{r:.3});for(let k=0;k<9;k++){const a=-1.2+k*.3;f.seg([x+Math.cos(a)*12,y-6,z+Math.sin(a)*12],[x+Math.cos(a)*22,y+7,z+Math.sin(a)*22],1,{c:0xc0c4c4,r:.4,m:.3})}f.cyl(13,13,130,20,{c:0xb0bec4,r:.28,m:.1,mode:9,at:[x+10,heightAt(x,z)+65,z]})}   // the Westend tower and its crown
  {const x=e0+470,z=-120,y=heightAt(x,z);for(const[y0,h,o]of[[0,58,0],[58,9,3],[67,9,6],[76,9,8],[85,9,6],[94,9,3],[103,28,0]])f.box(26,h,26,{c:0x9aa6a6,r:.28,m:.1,mode:9,at:[x+o,y+y0+h/2,z-o*.5]});occupied.push([x,z,26])}   // the Omniturm with its swinging hips
  T(e0+400,90,26,26,100,0x9cb0b8);T(e0+580,-60,30,22,94,0xb0aca0,{r:.35});T(e0+620,60,24,24,112,0x90a8b4);T(e0+350,190,30,20,84,0xa09a8c,{r:.4});T(e0+200,-140,22,34,72,0x88989e);T(e0+240,210,24,24,78,0x8a8f90);T(e0+130,-240,24,24,92,0x94aeb8);T(CO_L-420,-520,26,40,86,0x9cb2bc);
  {const x=e0+700,z=560,y=heightAt(x,z);for(const[q,h,a]of[[-15,122,.25],[17,110,-.2]]){f.box(22,h,32,{c:0xa4bcc2,r:.28,m:.1,mode:9,rot:[0,a,q>0?-.04:.04],at:[x+q,y+h/2,z]})}f.box(20,30,14,{c:0x9ab0b4,r:.28,m:.1,mode:9,at:[x,y+58,z]});occupied.push([x,z,40])}   // the central bank by the river
  {const x=e0+120,z=-960,y=8;f.cyl(9,6,190,16,{c:0xb4b2aa,r:.8,at:[x,y+95,z]});f.cyl(12,24,7,24,{c:0xa8a69e,r:.7,at:[x,y+176,z]});f.cyl(24,24,9,24,{c:0x4a5a66,r:.15,m:.3,at:[x,y+184,z]});f.cyl(20,10,9,24,{c:0xa8a69e,r:.7,at:[x,y+193,z]});f.cyl(2.4,1,60,8,{c:0xc8342c,r:.6,at:[x,y+226,z]})}   // the television tower
  const m=f.mesh();m.far=true;addStatic(m);
  buildDistrict(e0+470,20,{radius:330,hmax:46,yaw:.18,towers:.25,park:.05,dense:true,tree:'round'});for(const c of[[24560,-300,230],[24500,330,250],[25100,470,240],[25160,-560,230],[24020,-420,240]])taHaussmann([c[0],0,c[1]],c[2],.14,5,[0xcabfae,0xbfb5a4,0xd0c2a8,0xb4aca0]);for(const[x,z,q]of[[24180,340,190],[24180,-280,170],[24420,560,170],[23300,330,220],[23260,-330,220]])buildDistrict(x,z,{radius:q,hmax:28,yaw:.12,towers:.06,park:.12,dense:true,tree:'round'});buildTrackside(nearestS(22900,0),nearestS(23640,0),{gap:34});buildTown(nearestS(23250,0),70,{spread:700,lat0:80,lat1:620,walls:[0xd8d0c0,0xc8c0b0,0xe0dcd0],roofs:[0x5a4a44,0x4a4d52,0x8a4a38]});addBoats(8,R,[CO_MAIN[0]+50,-700,CO_MAIN[1]-50,700],0xe8e6e0)}
/* the country beyond the edges: the plains at either end, blue ridges either side of the hills, the Feldberg with its masts */
function coFar(){const g=new GB(),r=rng(77),x0=GX0,x1=GX0+GNX*TST,z0=GZ0,z1=GZ0+GNZ*TST,B=16000;const q=(a,b,c,d,y,col)=>g.add({p:[a,y,b,c,y,b,c,y,d,a,y,d],n:[0,1,0,0,1,0,0,1,0,0,1,0],i:[0,2,1,0,3,2]},{c:col,r:.97});q(-B,-B,x0+30,B,6,0x5a7240);q(x1-30,-B,x1+B,B,6,0x5a7240);q(x0,-B,x1,z0+30,7,0x54683c);q(x0,z1-30,x1,B,7,0x54683c);
  const ridge=(x,z,w,h)=>{const n=16,p=[],i=[],R=[[1,0],[.72,.42],[.4,.82],[0,1]];R.forEach(([a,b])=>{for(let j=0;j<n;j++){const t=j/n*6.283,m=1+(r()-.5)*.3*a;p.push(x+Math.cos(t)*w*1.9*a*m,b*h,z+Math.sin(t)*w*a*m)}});for(let k=0;k<3;k++)for(let j=0;j<n;j++){const a=k*n+j,b=k*n+(j+1)%n;i.push(a,a+n,b,b,a+n,b+n)}g.add({p,n:computeNormals(p,i),i},{c:[0x46603a,0x4e6640,0x3e5836][r()*3|0],r:.96})};
  for(let x=3600;x<21200;x+=520)for(const s of[-1,1]){const y=CO_Y(clamp(x,0,CO_L));ridge(x+r()*300,s>0?z1+150+r()*500:z0-150-r()*500,560+r()*240,y+60+r()*90);if(r()<.6)ridge(x+r()*400,s>0?z1+1500+r()*900:z0-1500-r()*900,900,y+130+r()*90)}
  {const x=19300,z=z0-1500;ridge(x,z,1200,360);for(const e of[-40,0,46]){g.cyl(5,3,e?44:70,10,{c:0xc8c4ba,at:[x+e,360+(e?18:30),z]});g.cyl(.8,.4,26,6,{c:0xc8342c,at:[x+e,360+(e?52:78),z]})}}
  for(let k=0;k<26;k++)ridge(-2600-r()*6000,-9000+k*760,900,20+r()*40);for(let k=0;k<20;k++)ridge(x1+3200+r()*4000,-8000+k*860,1000,40+r()*90);const m=g.mesh({cast:false});m.far=true;addStatic(m)}
