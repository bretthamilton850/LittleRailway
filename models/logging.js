'use strict';
/* ---------- the Vancouver Island Log Run: a yard among the firs, the logging camp, the forest, the sea and the dock ----------
   SRY Rail Link's yard inland (the engine shed ours starts from and goes home to, two sidings of empty log cars, storage
   roads with parked trains, the diesel shop, an old timber shed with a steam engine, a sawmill across the line), the
   logging camp a little way up, a long run through the forest over a timber trestle, then along the shore past the village
   to the dock at Nanaimo, where the logs go onto a barge. x runs along the line, +z is its right.
   The yard (jobs.gd `yard`, `shed`): the points at LG_YARD.sp; roads 1 and 3 hold the empties, road 2 is the engine shed. */
const LG_YARD={sp:440,tl:84,sid:[{off:-5,end:150,name:'Log siding'},{off:-19,end:262,name:'Engine shed'},{off:-10,end:150,name:'Far siding'}]},LG_SHED=[272,342],LG_CAMP=560;
const lgSm=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
/* the other roads of the yard, by their place beside the line: B and C run through the diesel shop, D and E are storage;
   a lead from the line's end feeds them all */
const lgLead=s=>-25*lgSm((s-42)/108),lgA=s=>-19*lgSm((LG_YARD.sp-s)/LG_YARD.tl);
const lgB=s=>s<354?lgLead(s):lerp(lgA(s),-25,lgSm((418-s)/64)),lgC=s=>lerp(lgLead(s),-31,lgSm((s-96)/70)),lgD=s=>lerp(lgC(s),-39,lgSm((s-118)/74)),lgE=s=>lerp(lgD(s),-45,lgSm((s-150)/60));
const LG_RAV=z=>277+(z-5)*.54;                       // the creek under the trestle
SCENES.logging=sceneLogging;
function sceneLogging(){const inYard=(s,d)=>s<486&&d<62,inCamp=(s,d)=>s>LG_CAMP-14&&s<LG_CAMP+268&&d<62;
  return{id:'logging',closed:false,cell:18,margin:750,flatW:30,water:0,water3:0x0f3e52,wshallow:0x3b8a8a,grass:true,ballast:0x6f6a62,sleeper:0x4a3c30,
  sky:{top:0x3b7fd4,hor:0xbcdaf0,sun:[.45,.62,.4],sunC:0xfff0d8,gnd:0x5d6a3a,cloud:.7,exp:.82,fog:1/1500},
  g:{snowL:-999,sandL:1.8},tp:{grassA:0x3a5c2a,grassB:0x5c7c33,dry:0x7a7448,rock:0x6e6a64,snow:0xffffff,sand:0xd6c08a,grav:0x74706a},
  pts:[[-1062,34,-60],[-920,34,-60],[-780,34,-60],[-640,34,-60]].concat([[-2300,34,-60],[-2150,34,-55],[-1980,35,-40],[-1700,38,40],[-1400,44,-40],[-1100,48,50],[-760,42,-60],[-420,32,40],[-80,24,-30],[260,16,60],[600,10,150],[920,6,212],[1220,5,232],[1520,5,236],[1820,5,236],[2100,5,236]].map(([x,y,z])=>[x<600?600+(x-600)*.38:x,y,z])),
  nat(x,z){let h=24+fbm(x/320,z/320,4,61)*32+fbm(x/70,z/70,3,62)*4+sstep(400,-2300,x)*45*(.6+.4*fbm(x/400,z/400,2,63))+sstep(200,-900,z)*20;
    const zc=x>1150?246:250+16*Math.sin(x/240);const sea=sstep(600,1000,x);h=lerp(h,-6-Math.max(0,z-zc)*.05,sstep(zc-14,zc+12,z)*sea);
    const q=Math.abs(x-LG_RAV(z)-5*Math.sin(z/40))*.88;return lerp(h,7+Math.abs(z)*.02,(1-sstep(15,40,q))*(1-sstep(150,260,Math.abs(z))))},
  post(x,z,h){if(x>1150&&z>246)h=Math.min(h,-3.5-(z-246)*.08);return applyFlatSpots(x,z,h)},
  paveF(x,z){if(!TR)return 0;const[d,k]=nearestTrack(x,z);if(k<0)return 0;const s=k*TR.ds;if(s<486)return .85*(1-sstep(48,62,d));if(s>LG_CAMP-6&&s<LG_CAMP+265)return .85*(1-sstep(34,50,d));if(s>TR.L-230&&s<TR.L-20)return .7*(1-sstep(14,24,d));return 0},
  flags(){ttFlags();SITES.load={c:LG_CAMP+105,half:30};SITES.unload={c:TR.L-138,half:30};SITES.yard=LG_YARD;SITES.shed=LG_SHED;
    for(let q=0;q<=476;q+=20)for(const lat of[-46,-18,12]){const F=frS(q,lat,0);flatSpot(F,22,trackAt(q)[1]-.45)}for(let q=140;q<=400;q+=26)for(const lat of[42,76]){const F=frS(q,lat,0);flatSpot(F,24,trackAt(q)[1]-.45)}
    for(let q=10;q<=240;q+=20){const F=frS(LG_CAMP+q,-16,0);flatSpot(F,24,trackAt(LG_CAMP+q)[1]-.45)}const F2=frS(LG_CAMP+160,24,0);flatSpot(F2,10,trackAt(LG_CAMP+160)[1]-.45);
    const s=nearestS(277,5);let a=-1,b=-1;for(let q=s-60;q<s+60;q++){const p=trackAt(q);if(SC.nat(p[0],p[2])<p[1]-3.4){if(a<0)a=q;b=q}}SITES.trestle=[a-5,b+5];flagRange(a-5,b+5,F_BRIDGE|F_NOBRIDGE)},
  rocks:{n:500,cols:[0x8a8a84,0x75736c,0x9a978e],size:[.5,2.2],dens:(x,z,h)=>h>2.5?.6:0},
  trees:{n:27000,t:[['pine',.6],['round',.27],['bush',.13]],dens:(x,z,h,d)=>{if(h<2.5)return 0;const k=nearestTrack(x,z)[1],s=k<0?-1:k*TR.ds;if(k>=0&&(inYard(s,d)||inCamp(s,d)))return 0;const M=frS(270,64,0).at;if(Math.hypot((x-M[0])*.75,z-M[2])<108)return .02;if(Math.hypot(x-277,z-5)<60)return d<16?0:.12;
    /* a thick forest: the front row beside the line keeps its old spacing (those are the detailed trees in the Godot game), everything behind it is denser */
    return (d<22?.38:1)*(x<600?1:x<1100?.75:.35)}},
  decorate(R){SITES.tt=[buildTurntable(false),buildTurntable(true)];
    lgMassif(-900,-2700,680,1750);lgYard(R);lgMill(R);lgTrestle();
    buildLoggingCamp(R,LG_CAMP);
    const road=new GB();ribSharp(road,[[-12.5,-.55],[-5.5,-.55]],sI(LG_CAMP+20),Math.round(170/TR.ds),{c:0x7a6a55,r:.95,mode:5});addStatic(road.mesh({cast:false}));
    SITES.loader=makeCrane({look:'loader',s:LG_CAMP+60,lat:-8.5,Ht:7.5,dy:0});
    for(let k=0;k<12;k++)occupied.push([...(()=>{const F=frS(LG_CAMP+20+k*16,-20,0);return[F.at[0],F.at[2]]})(),18]);
    /* dock */const d=new GB();const ds=SITES.unload.c,i0=sI(ds-82),n=Math.round(164/TR.ds);ribSharp(d,[[3,-1.8],[3,.05],[13,.05],[13,-1.8]],i0,n,{c:0x6e5a44,r:.9,mode:2});
    for(let k=0;k<n;k+=4)for(const lat of[4,8.5,12.5]){const F=fr(i0+k,lat,0);d.cyl(.25,.25,8,8,{c:0x4a3a2c,r:.9,mode:2,R:F.R,at:placeIn(F,[0,-3.8,0])})}
    for(const lat of[6.6,11.4])ribSharp(d,[[lat-.06,.05],[lat-.06,.2],[lat+.06,.2],[lat+.06,.05]],i0,n,{c:0x8a8f96,m:.9,r:.3});
    addStatic(d.mesh({ds:true}));buildTimberWharf(R,ds,i0,n);buildSeasideVillage(R,ds);
    SITES.crane=makeCrane({look:'jib',s:ds,lat:9,Ht:15,dy:0});SITES.barge=makeBarge(ds,18);
    addBoats(6,R,[1000,300,2600,900]);
    const lh=new GB();const L0=onGround(frS(TR.L-40,60,0));const[x,y,z]=L0.at;if(heightAt(x,z)>1)for(let k=0;k<4;k++)lh.cyl(2.6-k*.3,2.3-k*.3,4,24,{c:k%2?0xd8262a:0xf7f5f0,r:.6,mode:3,at:[x,y+2+k*4,z]});if(!lh.empty){lh.cyl(1.2,1.2,2,16,{c:0xfff2b0,e:2.2,at:[x,y+17,z]});lh.cyl(1.5,0,1.6,16,{c:0xd8262a,at:[x,y+18.8,z]});addStatic(lh.mesh())}}}}
/* the mountains over the forest (the Beaufort Range and Mount Arrowsmith): ridged, forest below, rock and old snow above */
function lgMassif(cx,cz,H,W){const N=120,M=46,p=[],c=[],i=[],F=lin(0x35502e),K=lin(0x6c6a68),S=lin(0xe6ecf2);const rg=(x,z)=>1-Math.abs(fbm(x/420,z/420,4,77))*1.7;
  const hh=(x,z)=>{const r=Math.hypot((x-cx)/1.5,z-cz)/W;return r>=1?-20:H*Math.pow(1-r,1.25)*(.55+.6*rg(x,z))+40*fbm(x/90,z/90,3,78)*(1-r)-12*r};
  for(let a=0;a<=M;a++)for(let k=0;k<=N;k++){const x=cx+(k/N*2-1)*W*1.5,z=cz+(a/M*2-1)*W,y=hh(x,z),e=20,sl=Math.hypot(hh(x+e,z)-hh(x-e,z),hh(x,z+e)-hh(x,z-e))/(2*e),t=y/H+fbm(x/60,z/60,2,79)*.12;const f=sstep(.4,.54,t),w=sstep(.66,.8,t)*(1-sstep(.7,1.05,sl));p.push(x,y,z);c.push(...[0,1,2].map(q=>lerp(lerp(F[q],K[q],f),S[q],w)))}
  for(let a=0;a<M;a++)for(let k=0;k<N;k++){const q=a*(N+1)+k;i.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}
  const g=new GB();g.add({p,n:computeNormals(p,i),c,i},{r:.95});const m=g.mesh({cast:false});m.far=true;addStatic(m)}
/* ---------- parked trains ---------- */
function lgWheels(g,F,z,r=.46){for(const dz of[-.9,.9])wheelset(g,F,z+dz,r);g.box(2.3,.42,2.6,{c:0x232425,r:.6,m:.3,R:F.R,at:placeIn(F,[0,.66,z])})}
/* one of SRY's other Geeps: the same blue, grey and white as ours, drawn plainly */
function lgGeep(g,F,o={}){const P=lp=>placeIn(F,lp),B=(c,q={})=>({c,r:.45,m:.15,R:F.R,...q}),BL=o.c||0x3a4b86,GY=o.g||0x74787e,WH=0xe6e6e0;g.box(3.04,.4,16.8,B(0x1b1c1e,{at:P([0,1.35,0])}));for(const s of[-1,1])g.box(.03,.16,16.6,B(WH,{at:P([s*1.53,1.44,0])}));
  g.box(2,2.2,11.1,B(BL,{at:P([0,2.65,-2.2])}));g.box(2.02,.24,11.12,B(GY,{at:P([0,3.84,-2.2])}));g.box(1.9,1.45,2.1,B(BL,{at:P([0,2.27,6.7])}));g.box(3,1.5,2.25,B(BL,{at:P([0,2.3,4.57])}));g.box(3.01,1.35,2.27,B(GY,{at:P([0,3.72,4.57])}));g.box(2.6,.2,2.3,B(GY,{at:P([0,4.47,4.57])}));
  for(const s of[-1,1]){g.box(.04,.72,1.0,B(0x18222b,{r:.1,m:.4,at:P([s*1.51,3.6,4.1])}));g.box(.9,.8,.04,B(0x18222b,{r:.1,m:.4,at:P([s*.8,3.62,5.72])}));for(let k=0;k<3;k++)g.box(1.15,.16,.03,{c:WH,r:.45,R:mulR(F.R,eul([0,0,-s*.76])),at:P([s*.52,1.85+k*.38,7.77])});for(const y of[2.5,2.05])g.tube(P([s*1.48,y,-7.6]),P([s*1.48,y,3.4]),.022,.022,{c:0x161718,r:.5},5);for(let z=-7.6;z<3.5;z+=2.2)g.tube(P([s*1.48,1.55,z]),P([s*1.48,2.5,z]),.022,.022,{c:0x161718,r:.5},5);g.tube(P([s*1.5,.6,8.3]),P([s*1.45,2.5,8.3]),.024,.024,{c:WH,r:.4},5);
    for(let z=-7;z<3;z+=.95)g.box(.03,1.9,.05,B(0x1e2a50,{at:P([s*1.005,2.6,z])}))}
  g.box(.3,.56,.1,B(0x151617,{at:P([0,2.6,7.8])}));for(const y of[2.72,2.47])g.box(.18,.18,.06,B(0xfff4d8,{e:.4,at:P([0,y,7.86])}));for(const z of[-6.2,-5,-3])g.cyl(.55,.55,.12,16,B(0x232527,{at:P([0,4.0,z])}));for(const z of[-1,-2])g.box(.6,.35,.5,B(0x151617,{at:P([0,4.1,z])}));
  g.box(2.5,.75,4.6,B(0x1b1c1e,{at:P([0,.85,0])}));g.box(2.9,.6,.3,B(0x1b1c1e,{at:P([0,.75,8.6])}));lgWheels(g,F,4.7,.5);lgWheels(g,F,-4.7,.5)}
function lgTank(g,F,c=0x26282a){const P=lp=>placeIn(F,lp),A=mulR(F.R,eul([PI/2,0,0]));g.box(1.2,.4,14.2,{c:0x1c1d1f,r:.6,m:.3,R:F.R,at:P([0,1.05,0])});g.cyl(1.4,1.4,12.4,20,{c,r:.4,m:.25,R:A,at:P([0,2.55,0])});for(const s of[-1,1])g.add(sphP(1.4,16,8),{c,r:.4,m:.25,s:[1,1,.35],R:F.R,at:P([0,2.55,s*6.2])});g.cyl(.5,.5,.5,12,{c,r:.5,at:P([0,4.1,0])});g.box(1.5,.08,2.4,{c:0x8a8d90,m:.5,r:.5,R:F.R,at:P([0,4.02,0])});for(const s of[-1,1]){g.box(.05,.5,1.6,{c:0xe8e4d8,r:.6,R:F.R,at:P([s*1.4,2.7,3.6])});g.tube(P([s*.9,1.2,.8]),P([s*.9,4.1,.4]),.03,.03,{c:0xd8c040,r:.5},5)}lgWheels(g,F,-5.2);lgWheels(g,F,5.2)}
/* a centre-beam flat with its load of wrapped lumber */
function lgBeam(g,F,R){const P=lp=>placeIn(F,lp);g.box(2.8,.5,18,{c:0x7a5a3a,r:.7,R:F.R,at:P([0,1.15,0])});g.box(.3,3,18,{c:0x7a5a3a,r:.7,R:F.R,at:P([0,2.9,0])});for(const z of[-8.9,8.9])g.box(2.7,3.2,.2,{c:0x7a5a3a,r:.7,R:F.R,at:P([0,2.9,z])});for(const s of[-1,1])for(let k=0;k<4;k++)for(let j=0;j<3;j++)if(R()<.9)g.box(1.12,.86,4.1,{c:[0xe8e4d8,0xd8b078,0xe0dccc,0xc89a62][R()*4|0],r:.8,mode:2,R:F.R,at:P([s*.74,1.9+j*.9,-6.5+k*4.32])});lgWheels(g,F,-6.8);lgWheels(g,F,6.8)}
function lgBox(g,F,c){const P=lp=>placeIn(F,lp);g.box(2.8,.35,15.4,{c:0x1e1f21,m:.3,R:F.R,at:P([0,1.05,0])});g.box(2.9,3,15.2,{c,r:.8,mode:CORR,R:F.R,at:P([0,2.7,0])});g.box(2.7,.14,15.4,{c:0x8a8d8e,r:.6,m:.3,R:F.R,at:P([0,4.27,0])});for(const s of[-1,1])g.box(.08,2.5,3,{c:laShade(c,.8),r:.7,R:F.R,at:P([s*1.47,2.6,0])});lgWheels(g,F,-5.6);lgWheels(g,F,5.6)}
function lgCaboose(g,F){const P=lp=>placeIn(F,lp),C={c:0xc4603a,r:.65,mode:2,R:F.R};g.box(2.5,.35,10.6,{c:0x1e1f21,R:F.R,at:P([0,1.05,0])});g.box(2.7,2.3,8.4,{...C,at:P([0,2.35,0])});g.box(2.9,.18,10.2,{c:0x33363a,r:.7,R:F.R,at:P([0,3.6,0])});g.box(2.3,1,2.2,{...C,at:P([0,4.1,.6])});g.box(2.5,.14,2.5,{c:0x33363a,R:F.R,at:P([0,4.66,.6])});for(const s of[-1,1]){for(const z of[-2.6,2.6])g.box(.05,.8,.8,{c:0x26323c,m:.4,r:.1,R:F.R,at:P([s*1.36,2.6,z])});g.box(.05,.5,1.6,{c:0x26323c,m:.4,r:.1,R:F.R,at:P([s*1.17,4.15,.6])});for(const z of[-5,5])g.tube(P([s*1.2,1.2,z]),P([s*1.2,2.3,z]),.03,.03,{c:0xe8c040},5)}lgWheels(g,F,-3.2);lgWheels(g,F,3.2)}
/* ---------- the yard ---------- */
/* a road's frame at s: on the rails, turned with the road; rev faces it the other way */
function lgOn(f,s,rev){const F=frS(s,f(s),0),t=TR.T[sI(s)],r=TR.Rt[sI(s)],k=(f(s+1)-f(s-1))/2,d=nrm3([t[0]+r[0]*k,0,t[2]+r[2]*k]),e=rev?-1:1;return{at:F.at,R:basis([d[2]*e,0,-d[0]*e],[0,1,0],[d[0]*e,0,d[2]*e])}}
function lgYard(R){const g=new GB();ldRoad(lgLead,42,150);ldRoad(lgB,150,418);ldRoad(lgC,98,366);ldRoad(lgD,120,372);ldRoad(lgE,152,346);
  for(const[f,s]of[[lgC,366],[lgD,372],[lgE,346]]){const F=lgOn(f,s),P=lp=>placeIn(F,lp);g.box(2.6,.45,.35,{c:0xb8352a,r:.7,R:F.R,at:P([0,.85,0])});for(const x of[-.75,.75])g.box(.2,1,1.2,{c:0x2f3133,m:.4,R:F.R,at:P([x,.45,.5])})}
  /* the diesel shop over the shed road and two more: a steel frame, corrugated cladding, doors open at both ends */
  {const s0=LG_SHED[0],s1=LG_SHED[1],L=s1-s0,F=frS((s0+s1)/2,-25,0),P=lp=>placeIn(F,lp),W=21.4,H=8.2,Wc={c:0xb8bcb8,r:.6,m:.2,mode:CORR,R:F.R},Fr={c:0x2f4a98,r:.5,m:.25,R:F.R};F.at[1]=trackAt(s0)[1]-.45;
    for(const x of[-1,1]){g.box(.25,2.2,L,{c:0x8e8a82,r:.9,mode:3,R:F.R,at:P([x*W/2,1.1,0])});g.box(.22,H-2.2,L,{...Wc,at:P([x*W/2,(H+2.2)/2,0])});g.box(.3,1.3,L-3,{c:0x26323c,r:.1,m:.4,e:.05,R:F.R,at:P([x*W/2,5.6,0])});for(let z=-L/2;z<=L/2+.1;z+=10)g.box(.45,H,.45,{...Fr,at:P([x*(W/2+.12),H/2,z])})}
    for(const z of[-L/2,L/2]){for(const x of[-W/2+.6,-3,3,W/2-.6])g.box(x*x>16?1.2:1.3,H,.4,{...Wc,at:P([x,H/2,z])});g.box(W,2.3,.42,{...Wc,at:P([0,H-1.15,z])});g.box(W+.2,.35,.5,{...Fr,at:P([0,5.95,z])});g.add({p:[-W/2,0,0,W/2,0,0,0,2.6,0],n:[0,0,1,0,0,1,0,0,1],i:[0,1,2,0,2,1]},{...Wc,at:P([0,H,z])})}
    const rl=Math.hypot(W/2+.6,2.6);for(const x of[-1,1])g.box(rl,.14,L+1.4,{c:0x6e7478,r:.55,m:.35,mode:CORR,R:mulR(F.R,eul([0,0,-x*Math.atan2(2.6,W/2+.6)])),at:P([x*(W/4+.3),H+1.32,0])});for(let z=-L/2+8;z<L/2;z+=14)for(const x of[-6,0,6])g.cyl(.55,.55,1.3,12,{c:0x8a8d90,m:.4,r:.5,at:P([x,H+3-Math.abs(x)*.24,z])});
    for(let z=-L/2+5;z<L/2;z+=10)for(const x of[-6,0,6])g.box(.35,.14,2.6,{c:0xfff2d0,e:2,R:F.R,at:P([x,7.6,z])});g.box(W-.4,.12,L-.4,{c:0x5a5854,r:.9,mode:3,R:F.R,at:P([0,.26,0])});
    for(const z of[-24,-8,12,26])g.box(1.2,1,3,{c:[0x3a5a8a,0xc89a2a,0x7a3a30,0x4a4e52][(z+24)/12&3],r:.6,m:.2,R:F.R,at:P([W/2-1.2,.8,z])});
    const T=new GB(),tex=textTex(1024,128,(c,w,h)=>{c.fillStyle='#2f4a98';c.fillRect(0,0,w,h);c.fillStyle='#f4f4ee';c.font='700 56px "DejaVu Sans", Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('SRY RAIL LINK  ·  DIESEL SHOP',w/2,h/2+4)});T.add(quadP(13,1.6),{c:0xffffff,r:.7,R:F.R,at:P([0,7.2,L/2+.24])});addStatic(T.mesh({tex}));occupied.push([F.at[0],F.at[2],38])}
  /* the old timber shed over road E: a steam engine kept in it, her nose out in the light */
  {const F=frS(312,-45,0),P=lp=>placeIn(F,lp),T={c:0x8a6448,r:.92,mode:2,R:F.R},L=36;F.at[1]=trackAt(312)[1]-.45;for(const x of[-3.5,3.5]){g.box(.3,6,L,{...T,at:P([x,3,0])});for(let z=-14;z<16;z+=7)g.box(.36,1.7,2,{c:0x26323c,r:.15,m:.3,R:F.R,at:P([x,3.6,z])})}g.box(7.3,6,.3,{...T,at:P([0,3,L/2])});for(const x of[-2.95,2.95])g.box(1.2,6,.35,{...T,at:P([x,3,-L/2])});g.box(7.3,1,.35,{...T,at:P([0,5.6,-L/2])});g.add(roofP(),{c:0x5c4a40,r:.85,mode:8,s:[8.4,2.8,L+1],R:F.R,at:P([0,6,0])});for(const z of[-10,8])g.box(1,1.6,2,{c:0x4a3c34,mode:2,R:F.R,at:P([0,8.6,z])});occupied.push([F.at[0],F.at[2],22]);
    steamLoco(g,lgOn(lgE,297,true));lgCaboose(g,lgOn(lgE,272))}
  /* the trains standing on the other roads */
  lgGeep(g,lgOn(lgC,322));lgGeep(g,lgOn(lgC,268,true));lgGeep(g,lgOn(lgB,316,true),{c:0xb84a3a,g:0x4a4c50});
  for(let k=0;k<4;k++)lgBox(g,lgOn(lgB,212+k*17),[0x8a4a34,0x3a6a4a,0x8a4a34,0x5a6a78][k]);for(let k=0;k<3;k++)lgBox(g,lgOn(lgC,210+k*17-3),[0x8a4a34,0xc8a040,0x8a4a34][k]);
  for(let k=0;k<11;k++)lgTank(g,lgOn(lgD,196+k*15.6),k%4===2?0xd8d6cc:0x26282a);for(let k=0;k<3;k++)lgBeam(g,lgOn(lgE,214+k*19.4),R);
  /* the fuel stand, sand tower and tank outside the shop, the yard office with its pickups, lights, a fence */
  {const F=frS(390,-33,0);F.at[1]=trackAt(390)[1]-.45;const P=lp=>placeIn(F,lp),M={c:0xb0b4b6,m:.35,r:.5,R:F.R};g.cyl(1.5,1.5,8,18,{...M,R:mulR(F.R,eul([PI/2,0,0])),at:P([5,2.2,4])});for(const z of[1.5,6.5])g.box(2.6,1,.5,{c:0x6a6e72,R:F.R,at:P([5,.5,z])});for(const x of[-1,1])for(const z of[-1,1])g.box(.2,7,.2,{...M,at:P([x,3.5,z-8])});g.cyl(1.5,1.5,3.4,16,{...M,at:P([0,8.6,-8])});g.cyl(.3,1.5,1.4,16,{...M,at:P([0,6.3,-8])});g.box(.8,1.5,.6,{c:0xc83a30,r:.5,R:F.R,at:P([-1.5,.9,1])});g.tube(P([-1.5,2,1]),P([-4.5,3.2,1]),.08,.08,{c:0x2a2c2e},6);occupied.push([F.at[0],F.at[2],13])}
  {const F=onGround(frS(456,26,0)),P=lp=>placeIn(F,lp);g.box(9,4.4,20,{c:0xe4e0d4,r:.8,mode:2,R:F.R,at:P([0,2.2,0])});g.add(roofP(),{c:0x3c4c78,r:.6,mode:CORR,s:[10.6,2.4,21.4],R:F.R,at:P([0,4.4,0])});for(let z=-7.5;z<=8;z+=3.75)for(const x of[-4.53,4.53])g.box(.08,1.3,1.7,{c:0xffe2a0,e:.25,r:.2,R:F.R,at:P([x,2.5,z])});
    for(let k=0;k<6;k++){const q=P([10+(k%2)*.6,0,-8+k*3.4]),c=[0xe8e6e0,0x2f4a98,0xb8382c,0x2a2c30,0x8a9096,0xe8e6e0][k],Q=lp=>placeIn({at:[q[0],heightAt(q[0],q[2]),q[2]],R:mulR(F.R,eul([0,PI/2,0]))},lp),RR=mulR(F.R,eul([0,PI/2,0]));g.box(1.9,.75,5.2,{c,r:.35,m:.3,R:RR,at:Q([0,.8,0])});g.box(1.7,.7,1.9,{c:0x1c262e,r:.1,m:.4,R:RR,at:Q([0,1.5,.5])});for(const x of[-.85,.85])for(const z of[-1.7,1.7])g.cx(.38,.24,{c:0x18191a,r:.9,R:mulR(RR,eul([0,0,PI/2])),at:Q([x,.4,z])},10)}occupied.push([F.at[0],F.at[2],18])}
  for(let s=70;s<470;s+=78)for(const lat of[-52,15]){const F=onGround(frS(s,lat,0));g.cyl(.18,.26,15,8,{c:0x8a8c8e,m:.5,r:.4,at:[F.at[0],F.at[1]+7.5,F.at[2]]});const sd=lat<0?-1:1,Q=lp=>placeIn(F,lp);g.box(2.6,.16,.2,{c:0x8a8c8e,m:.5,R:F.R,at:Q([sd*1.2,15,0])});g.box(.9,.2,.5,{c:0xfff2d0,e:2,R:F.R,at:Q([sd*2.2,14.85,0])});occupied.push([F.at[0],F.at[2],3])}
  {const pts=[30,110,190,270,350,430,484].map(s=>frS(s,-57,0).at);for(let k=0;k<pts.length-1;k++)fence(g,pts[k],pts[k+1])}
  /* spare wheelsets, sleepers and rails by the shop's west end */
  for(let k=0;k<7;k++){const F=onGround(frS(160+k*2,-53,0));wheelset(g,F,0,.46);g.cx(.08,1.5,{c:0x3a3c3e,m:.5,R:mulR(F.R,eul([0,0,PI/2])),at:placeIn(F,[0,.58,0])},8)}for(let k=0;k<5;k++){const F=onGround(frS(185+k*3.4,-53,0));for(let j=0;j<5;j++)g.box(2.5,.16,2.2,{c:0x5a4636,r:.9,mode:2,R:F.R,at:placeIn(F,[0,.1+j*.18,0])})}
  addStatic(g.mesh({ds:true}));for(let s=0;s<486;s+=14)for(const lat of[-52,-38,-22,-6,10]){const F=frS(s,lat,0);occupied.push([F.at[0],F.at[2],9])}}
/* ---------- the sawmill across the line ---------- */
function lgMill(R){const g=new GB();const at=(s,l)=>onGround(frS(s,l,0));tinShed(g,at(270,70),30,76,11,{door:-1,c:0x9aa6a2});tinShed(g,at(355,62),20,34,8,{door:-1,c:0xa8a08e,roof:0x7a4a3a});tinShed(g,at(190,78),18,30,7,{door:-1,c:0x8e9a8a});
  /* the old beehive burner, rusty, with its mesh dome; the boiler house's stack */
  {const F=at(330,98),[x,y,z]=F.at;g.cyl(7,3.4,14,28,{c:0x8a5638,r:.85,m:.2,mode:CORR,at:[x,y+7,z]});g.add(sphP(3.4,20,8),{c:0x5a4438,r:.8,m:.3,at:[x,y+14,z]});g.box(3,3.4,1,{c:0x2a221e,R:F.R,at:placeIn(F,[-6.6,1.7,0])});for(let q=3;q<14;q+=3.6)g.cyl(7.1-q*.257,7.05-q*.257,.2,28,{c:0x5a3a28,r:.8,at:[x,y+q,z]})}{const F=at(222,96),[x,y,z]=F.at;g.cyl(1.3,.9,26,16,{c:0x9a9690,r:.8,mode:3,at:[x,y+13,z]});g.cyl(1.05,1.05,1.4,16,{c:0xb8382c,at:[x,y+23,z]})}
  /* a conveyor up from the log deck, decks of logs, packs of sawn lumber, trucks */
  g.seg(placeIn(at(300,52),[0,1.5,0]),placeIn(at(286,64),[0,9,0]),1.4,{c:0x5a6468,m:.3,r:.6});for(let k=0;k<6;k++)logDeck(g,onGround(frS(214+k*15,40,0),-.15),11,6+(k%2),{seed:40+k});
  for(let a=0;a<9;a++)for(let b=0;b<2;b++){const F=at(336+a*6.4,34+b*7);for(let j=0;j<3+((a+b)%2);j++)g.box(1.6+.02*j,.95,5,{c:[0xd8b078,0xe6e2d6,0xc89a62][(a+b+j)%3],r:.85,mode:2,R:mulR(F.R,eul([0,PI/2,0])),at:placeIn(F,[0,.6+j*1.02,0])})}
  logTruck(g,at(200,52),{seed:15});logTruck(g,at(396,54),{c:0x2f6a9a,seed:19});addStatic(g.mesh({ds:true}));for(let s=150;s<410;s+=20)for(const l of[36,54,74,96]){const F=frS(s,l,0);occupied.push([F.at[0],F.at[2],13])}}
/* ---------- the timber trestle over the creek: bents of round posts, sills and caps, sway braces, stringers ---------- */
function lgTrestle(o,cw=0x7a5e46,cd=0x65503c){const[s0,s1]=o||SITES.trestle,g=new GB(),W={c:cw,r:.92,mode:2},D={c:cd,r:.92,mode:2};for(let s=s0;s<=s1;s+=4.5){const F=frS(s,0,0),p=trackAt(s),P=(a,y)=>{const q=placeIn(F,[a,0,0]);return[q[0],y,q[2]]},top=p[1]-1.25,lo=heightAt(p[0],p[2]);g.box(4.6,.42,.42,{...W,R:F.R,at:P(0,top)});if(top-lo<1)continue;const H=top-lo,bt=.16;for(const a of[-1.9,-.7,.7,1.9]){const b=a+Math.sign(a)*(Math.abs(a)>1?H*bt:H*.05),q=P(b,0),y=Math.min(heightAt(q[0],q[2]),top-1)-.8;g.seg(P(a,top),[q[0],y,q[2]],.36,W)}
      for(let y=top-.6;y>lo+3;y-=5.2){const a=1.9+(top-y)*bt,c=1.9+(top-y+4.6)*bt,yb=Math.max(lo+.4,y-4.6);g.box(a*2+.8,.3,.22,{...D,R:F.R,at:P(0,y)});g.seg(P(-a,y),P(c,yb),.18,D);g.seg(P(a,y),P(-c,yb),.18,D)}}
  for(let s=s0;s<s1;s+=1.5){const F=frS(s+.75,0,0),p=trackAt(s+.75);for(const a of[-1.2,-.72,.72,1.2])g.box(.3,.5,1.54,{...W,R:F.R,at:placeIn(F,[a,-.86,0])});g.box(4.4,.14,1.5,{...D,R:F.R,at:placeIn(F,[0,-.56,0])});for(const e of[-2.3,2.3])g.box(.24,.24,1.54,{...W,R:F.R,at:placeIn(F,[e,-.4,0])});if(Math.round((s-s0)/1.5)%2===0)for(const e of[-2.3,2.3])g.box(.1,1.2,.1,{...W,R:F.R,at:placeIn(F,[e,.2,0])});for(const e of[-2.3,2.3])for(const y of[.35,.78])g.box(.07,.09,1.54,{...W,R:F.R,at:placeIn(F,[e,y,0])})}
  addStatic(g.mesh());if(o)return;const P=[];for(let z=-190;z<=190;z+=20)P.push([LG_RAV(z)+5*Math.sin(z/40),z]);gtStreams([[P,3.6]])}
