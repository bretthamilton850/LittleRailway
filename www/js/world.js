'use strict';
/* ---------- data ---------- */
const LOCS=[
 {id:'valley',name:'Green Valley',blurb:'Farms, woolly sheep, a windmill and a river bridge.',R:430,wob:[[2,.16,.4],[3,.08,1.9],[5,.03,.7]],cx:0,
  ty:a=>10+7*Math.sin(2*a+.5)+3*Math.sin(3*a+1),
  nat:(x,z)=>{const r=Math.hypot(x,z);return 10+fbm(x/260,z/260,4,11)*20+fbm(x/60,z/60,3,5)*2.5+sstep(640,1100,r)*110*(.55+.45*fbm(x/200,z/200,2,7))},
  river:true,water:-1.2,sky:{top:0x3b7fd4,hor:0xbcdaf0,sun:[.5,.62,.35],sunC:0xfff0d8,gnd:0x6d7a45,cloud:.85,exp:.82,fog:1/1600},
  g:{g1:0x3f7a28,g2:0x6f9b38,rock:0x7d7468,snow:0xf4f6fa,sand:0xc9b27c,bed:0x7a6f62,snowL:150,sandL:-.4},
  trees:{n:1500,t:[['round',.5],['pine',.32],['bush',.18]]},grass:true,wshallow:0x4a8a7a,tp:{grassA:0x34532a,grassB:0x56742f,dry:0x8a8256,rock:0x7a736b,snow:0xf2f4f8,sand:0x9c8a66,grav:0x7f776c},houses:22,crossing:.555,stations:[[.03,'Bluebell'],[.37,'Meadowbrook'],[.70,'Old Mill']],water3:0x14404a},
 {id:'peaks',name:'Snowy Peaks',blurb:'Snowy pine forests below tall white mountains.',R:420,wob:[[2,.12,1.1],[3,.1,.2],[4,.04,2]],cx:0,
  ty:a=>30+12*Math.sin(a+.3)+4*Math.sin(3*a),
  nat:(x,z)=>{const r=Math.hypot(x,z);return 30+fbm(x/220,z/220,5,23)*30+sstep(570,1000,r)*300*(.5+.5*Math.abs(fbm(x/150,z/150,3,9)))},
  water:-99,snow:true,sky:{top:0x5a83b8,hor:0xdbe5ef,sun:[-.4,.42,.6],sunC:0xfff1e2,gnd:0xb8c0cc,cloud:.7,exp:.8,fog:1/1900},
  g:{g1:0xe9eef6,g2:0xd3dde9,rock:0x5f5c5c,snow:0xffffff,sand:0xe9eef5,bed:0x7c7873,snowL:-999,sandL:-999},
  trees:{n:1700,t:[['snowpine',.85],['pine',.15]]},grass:false,tp:{grassA:0x56653e,grassB:0x6d7a4c,dry:0x8a8466,rock:0x5f5b58,snow:0xeef2f8,sand:0xd9dde4,grav:0x7a7570},houses:14,crossing:null,stations:[[.05,'Frostbite'],[.40,'Pinecone'],[.72,'Summit']]},
 {id:'coast',name:'Sunny Seaside',blurb:'Sandy beaches, sailing boats and a lighthouse.',R:470,wob:[[2,.14,2.2],[3,.07,.4]],cx:-150,
  ty:a=>6+3*Math.sin(2*a+1.3)+2*Math.sin(a),
  nat:(x,z)=>{const coast=355+55*Math.sin(z/210)+25*Math.sin(z/77);let h=9+fbm(x/240,z/240,4,37)*12+fbm(x/50,z/50,3,3)*2;h-=Math.max(0,x-coast+60)*.13;
    const r=Math.hypot(x+300,z);h+=sstep(650,1050,r)*(x<150?130:0)*(.6+.4*fbm(x/180,z/180,2,4));return h},
  water:0,sky:{top:0x2c7bd6,hor:0xc5e4f7,sun:[.62,.5,-.25],sunC:0xfff0cc,gnd:0x8a8a5a,cloud:.6,exp:.84,fog:1/1500},
  g:{g1:0x4f8a30,g2:0x7ea543,rock:0x8a7e6e,snow:0xffffff,sand:0xe2cc93,bed:0x8f8474,snowL:999,sandL:2.6},
  trees:{n:1100,t:[['round',.4],['palm',.45],['bush',.15]]},grass:true,wshallow:0x3fb5b0,tp:{grassA:0x3c5f2a,grassB:0x5e7d35,dry:0x7f7d4e,rock:0x8a7e6e,snow:0xffffff,sand:0xe3cc98,grav:0x8c8273},houses:26,crossing:.56,stations:[[.02,'Seagull Bay'],[.35,'Sandy Cove'],[.68,'Harbour']],boats:true,water3:0x0c3f66}
];
const ENGINES=[
 {id:'steam',name:'Flying Scotsman',type:'Steam engine',blurb:'LNER A3 No. 4472 in apple green, pulling teak coaches.',vmax:35,acc:.5,brk:1.1,dial:160,sp:70,pw:70},
 {id:'diesel',name:'FT 103',type:'Diesel engine',blurb:'EMD\'s 1939 bulldog-nose diesel in Pullman green and gold.',vmax:33,acc:.75,brk:1.3,dial:160,sp:65,pw:95},
 {id:'electric',name:'Waratah',type:'Electric train',blurb:'Sydney\'s silver and yellow double-decker, with a cab at each end.',vmax:36,acc:1.05,brk:1.5,dial:160,sp:72,pw:85}];
const CARS=[
 {id:'coach',name:'Passenger coach',blurb:'Seats for lots of happy passengers.'},
 {id:'van',name:'Goods van',blurb:'Carries parcels and packages.'},
 {id:'tank',name:'Milk tanker',blurb:'Full of fresh milk from the farm.'},
 {id:'coal',name:'Coal wagon',blurb:'Heaped high with shiny black coal.'},
 {id:'logs',name:'Log wagon',blurb:'Big logs from the forest.'}];
const MAXCARS=6;
function missionsFor(l){const S=l.stations.map(s=>s[1]);return[
 {id:'first',name:'First trip',desc:`Drive to ${S[1]} and stop beside the platform.`,kind:'stops',seq:[1]},
 {id:'tour',name:'Grand tour',desc:`Stop at ${S[1]}, then ${S[2]}, then home to ${S[0]}.`,kind:'stops',seq:[1,2,0]},
 {id:'slow',name:'Slow zone',desc:`Workers on the line! Stay under 40 km/h in the orange zone, then stop at ${S[2]}.`,kind:'stops',seq:[2],zone:true},
 {id:'lap',name:'Speedy lap',desc:'Go all the way round the line before the clock runs out.',kind:'lap'},
 {id:'free',name:'Free ride',desc:'Explore at your own pace. Stop at any station for passengers.',kind:'free'}]}
let SAVE={};try{SAVE=JSON.parse(localStorage.getItem('lr_save')||'{}')||{}}catch(e){SAVE={}}
const saveIt=()=>{try{localStorage.setItem('lr_save',JSON.stringify(SAVE))}catch(e){}};

/* ---------- world state ---------- */
let LOC=null,TR=null,HF=null,TS=2400,TSEG=isTouch?200:240,TST=0;
const STATIC=[];      // {m,M}
let TERRAIN=null,HFTEX=null,HFI=[0,0,1],GRASSW=null,DTF=null,WATER=null,TREES=[],STN=[],CROSS=null,ZONE=null,WINDMILL=null,BOATS=[],SNOW=null,PEOPLE=null,WIRES=false;
const occupied=[];

function trackAt(s){const f=mod(s,TR.L)/TR.ds;const i=Math.floor(f)%TR.NS,j=(i+1)%TR.NS,t=f-Math.floor(f);return lerp3(TR.P[i],TR.P[j],t)}
function tanAt(s){const i=Math.round(mod(s,TR.L)/TR.ds)%TR.NS;return TR.T[i]}
function buildTrack(L){const N=24,pts=[];for(let k=0;k<N;k++){const a=k/N*Math.PI*2;let r=1;for(const[kk,amp,ph]of L.wob)r+=amp*Math.sin(kk*a+ph);r*=L.R;pts.push([L.cx+r*Math.cos(a),L.ty(a),r*Math.sin(a)])}
  // centripetal catmull-rom, dense sampling then arc-length resample
  const cr=(p0,p1,p2,p3,t)=>{const al=.5;const d=(a,b)=>Math.pow(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),al)||1e-4;const t0=0,t1=d(p0,p1),t2=t1+d(p1,p2),t3=t2+d(p2,p3);const u=lerp(t1,t2,t);
    const L1=(A,B,ta,tb)=>lerp3(A,B,(u-ta)/(tb-ta));const A1=L1(p0,p1,t0,t1),A2=L1(p1,p2,t1,t2),A3=L1(p2,p3,t2,t3);const B1=L1(A1,A2,t0,t2),B2=L1(A2,A3,t1,t3);return L1(B1,B2,t1,t2)};
  const dense=[];const SUB=200;for(let k=0;k<N;k++){const p0=pts[(k-1+N)%N],p1=pts[k],p2=pts[(k+1)%N],p3=pts[(k+2)%N];for(let j=0;j<SUB;j++)dense.push(cr(p0,p1,p2,p3,j/SUB))}
  const cum=[0];for(let k=1;k<=dense.length;k++){const a=dense[k-1],b=dense[k%dense.length];cum.push(cum[k-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))}
  const Ltot=cum[dense.length],NS=Math.round(Ltot/2),ds=Ltot/NS;const P=[];let j=0;
  for(let k=0;k<NS;k++){const s=k*ds;while(cum[j+1]<s)j++;const t=(s-cum[j])/(cum[j+1]-cum[j]);P.push(lerp3(dense[j],dense[(j+1)%dense.length],t))}
  const T=[],Rt=[];for(let k=0;k<NS;k++){const t=nrm3(sub3(P[(k+1)%NS],P[(k-1+NS)%NS]));T.push(t);Rt.push(nrm3([-t[2],0,t[0]]))}
  const grid=new Map();P.forEach((p,k)=>{const key=(Math.floor(p[0]/32)+500)*1000+Math.floor(p[2]/32)+500;let a=grid.get(key);if(!a)grid.set(key,a=[]);a.push(k)});
  return{L:Ltot,NS,ds,P,T,Rt,grid}}
function nearestTrack(x,z){const cx=Math.floor(x/32),cz=Math.floor(z/32);let best=1e12,bi=-1;
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const arr=TR.grid.get((cx+a+500)*1000+cz+b+500);if(!arr)continue;for(const k of arr){const p=TR.P[k];const d=(p[0]-x)**2+(p[2]-z)**2;if(d<best){best=d;bi=k}}}
  return[Math.sqrt(best),bi]}
const riverX=z=>60+50*Math.sin(z/130);
function heightAt(x,z){const g=(x+TS/2)/TST,h=(z+TS/2)/TST;const S=TSEG;const gx=clamp(g,0,S-.001),gz=clamp(h,0,S-.001);const i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j;
  const a=HF[j*(S+1)+i],b=HF[j*(S+1)+i+1],c=HF[(j+1)*(S+1)+i],d=HF[(j+1)*(S+1)+i+1];return lerp(lerp(a,b,fx),lerp(c,d,fx),fz)}

function addStatic(m,M=I4){STATIC.push({m,M})}
const fr=(i,lat,up)=>{const P=TR.P[i],R=TR.Rt[i],T=TR.T[i];return{at:[P[0]+R[0]*lat,P[1]+up,P[2]+R[2]*lat],R:basis([-R[0],0,-R[2]],[0,1,0],T)}};
const placeIn=(F,lp)=>{const R=F.R;return[F.at[0]+R[0]*lp[0]+R[3]*lp[1]+R[6]*lp[2],F.at[1]+R[1]*lp[0]+R[4]*lp[1]+R[7]*lp[2],F.at[2]+R[2]*lp[0]+R[5]*lp[1]+R[8]*lp[2]]};
const mulR=(A,B)=>{const o=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*3+r]=A[r]*B[c*3]+A[3+r]*B[c*3+1]+A[6+r]*B[c*3+2];return o};
function ribP(prof,i0,cnt,closed){const p=[],i=[];const m=prof.length;
  for(let k=0;k<cnt;k++){const s=(i0+k)%TR.NS;const P=TR.P[s],R=TR.Rt[s];for(const[a,b]of prof)p.push(P[0]+R[0]*a,P[1]+b,P[2]+R[2]*a)}
  const segs=closed?cnt:cnt-1;for(let k=0;k<segs;k++){const k2=(k+1)%cnt;for(let j=0;j<m-1;j++){const a=k*m+j,b=k*m+j+1,c=k2*m+j,d=k2*m+j+1;i.push(a,b,c,b,d,c)}}
  return{p,n:computeNormals(p,i),i}}
function ribSharp(gb,prof,i0,cnt,o){for(let j=0;j<prof.length-1;j++)gb.add(ribP([prof[j],prof[j+1]],i0,cnt,false),o)}

function buildWorld(L,engId,mis){
  freeRL(RL);RL={b:[],v:[],t:[]};STATIC.length=0;TREES=[];TERRAIN=null;STN=[];CROSS=null;ZONE=null;WINDMILL=null;BOATS=[];SNOW=null;WATER=null;occupied.length=0;
  LOC=L;TR=buildTrack(L);FOGB=Math.min(...TR.P.map(p=>p[1]))-8;GRASSM=L.grass?grassMesh():null;const R=rng(L.id.length*977+13);
  /* terrain */
  const S=TSEG;TST=TS/S;HF=new Float32Array((S+1)*(S+1));const DT=new Float32Array((S+1)*(S+1));
  for(let r=0;r<=S;r++)for(let c=0;c<=S;c++){const x=-TS/2+c*TST,z=-TS/2+r*TST;let h=L.nat(x,z);const[d,k]=nearestTrack(x,z);
    if(k>=0){const ty=TR.P[k][1]-.6;h=lerp(ty,h,sstep(5.5,40,d))}
    if(L.river){const rd=Math.abs(x-riverX(z));if(rd<36)h=lerp(h,-3.6,1-sstep(10,36,rd))}
    HF[r*(S+1)+c]=h;DT[r*(S+1)+c]=k>=0?d:999}
  {const n=(S+1)*(S+1),p=new Float32Array(n*3),nn=new Float32Array(n*3),c=new Float32Array(n*3),m=new Float32Array(n*3),u=new Float32Array(n*2);const G=L.g;
    GRASSW=new Float32Array(n);
    const H=(r,cc)=>HF[clamp(r,0,S)*(S+1)+clamp(cc,0,S)];
    for(let r=0;r<=S;r++)for(let cc=0;cc<=S;cc++){const k=r*(S+1)+cc,x=-TS/2+cc*TST,z=-TS/2+r*TST,h=HF[k];p.set([x,h,z],k*3);
      const N=nrm3([H(r,cc-1)-H(r,cc+1),2*TST,H(r-1,cc)-H(r+1,cc)]);nn.set(N,k*3);const nz=fbm(x/45,z/45,2,99),slope=1-N[1];
      let wgv=1-sstep(2.6,6.5,DT[k]+nz*1.5);
      let wr=sstep(.2,.42,slope+nz*.05);
      let ws=G.snowL>-900?sstep(G.snowL-10,G.snowL+10,h+nz*30)*(1-sstep(.35,.55,slope)):0;if(L.snow)ws=Math.max(ws,(1-sstep(.28,.5,slope))*.95);
      let wsa=G.sandL>-900?1-sstep(G.sandL-.5,G.sandL+.9,h-nz*1.2):0;if(h<L.water+.2)wsa=1;
      let rem=1-wgv;wr*=rem;rem-=wr;ws*=rem;rem-=ws;wsa*=rem;const wg=Math.max(rem-wsa,0);
      let avg=0;for(const[dr,dc]of[[-2,0],[2,0],[0,-2],[0,2],[-2,-2],[2,2],[-2,2],[2,-2]])avg+=H(r+dr,cc+dc);avg/=8;
      const ao=clamp(1-Math.max(avg-h,0)*.09,.5,1);
      c.set([wg,wr,ws],k*3);m.set([wsa,wgv,ao],k*3);u.set([cc/S,r/S],k*2);GRASSW[k]=wg}
    const idx=new Uint32Array(S*S*6);let q=0;for(let r=0;r<S;r++)for(let cc=0;cc<S;cc++){const a=r*(S+1)+cc,b=a+1,c2=a+S+1,d=c2+1;idx[q++]=a;idx[q++]=c2;idx[q++]=b;idx[q++]=b;idx[q++]=c2;idx[q++]=d}
    TERRAIN=mkMesh(upGeo({p,n:nn,c,m,u,i:idx}),{cast:false,terrain:true});DTF=DT}
  /* water */
  if(L.water>-20){const g=new GB();g.add({p:[-5000,0,-5000,5000,0,-5000,5000,0,5000,-5000,0,5000],n:[0,1,0,0,1,0,0,1,0,0,1,0],i:[0,2,1,0,3,2]},{at:[0,L.water,0]});WATER=g.mesh({water:true,cast:false,col:lin(L.water3),sh:lin(L.wshallow)})}
  /* track chunks */
  const CH=100,ballast=[[-2.4,-.68],[-1.55,-.17],[1.55,-.17],[2.4,-.68]];const rail=o=>[[o-.04,-.17],[o-.04,.12],[o+.04,.12],[o+.04,-.17]];
  for(let c0=0;c0<TR.NS;c0+=CH){const cnt=Math.min(CH,TR.NS-c0)+1;const g=new GB();
    ribSharp(g,ballast,c0,cnt,{c:0x7a746b,r:.95,mode:1});
    for(const o of[-.7175,.7175]){ribSharp(g,rail(o),c0,cnt,{c:0x5a4a40,r:.6,m:.5,mode:6});ribSharp(g,[[o-.036,.123],[o+.036,.123]],c0,cnt,{c:0xc4c7cb,r:.2,m:1})}
    for(let s=c0*TR.ds;s<(c0+cnt-1)*TR.ds;s+=.65){const p=trackAt(s),t=tanAt(s);g.box(2.6,.13,.26,{c:0x5a4a3c,r:.9,mode:2,R:basis([t[2],0,-t[0]],[0,1,0],t),at:[p[0],p[1]-.1,p[2]]})}
    addStatic(g.mesh())}
  /* bridges */
  {const g=new GB();let run=[];const flush=()=>{if(run.length<2){run=[];return}const i0=(run[0]-3+TR.NS)%TR.NS,cnt=run.length+6;
      ribSharp(g,[[-2.2,-1.6],[-2.2,-.66],[2.2,-.66],[2.2,-1.6],[-2.2,-1.6]],i0,cnt,{c:0x7a756e,r:.85,mode:7});
      for(const sx of[-1,1]){const a=sx*2.35,b=sx*2.2;ribSharp(g,sx<0?[[a,-.66],[a,.75],[b,.75],[b,-.66]]:[[b,-.66],[b,.75],[a,.75],[a,-.66]],i0,cnt,{c:0x7c3426,r:.5,m:.4,mode:6})}
      for(let k=0;k<cnt;k+=5){const i=(i0+k)%TR.NS,P=TR.P[i],gy=heightAt(P[0],P[2]);if(gy<P[1]-2.5){const F=fr(i,0,0);const h=P[1]-1.6-(gy-1.5);g.box(4.2,h,1.6,{c:0x948e86,r:.9,mode:7,R:F.R,at:[P[0],P[1]-1.6-h/2,P[2]]})}}
      run=[]};
    for(let k=0;k<TR.NS;k++){const P=TR.P[k];if(heightAt(P[0],P[2])<P[1]-2.2)run.push(k);else flush()}flush();if(!g.empty)addStatic(g.mesh())}
  /* stations */
  const PLN=75;
  L.stations.forEach(([f,name],si)=>{const i0=Math.round(f*TR.NS)%TR.NS,ic=(i0+PLN/2|0)%TR.NS;const g=new GB();const sg=new GB();
    ribSharp(g,[[1.72,-.7],[1.72,1.0],[5.8,1.0],[5.8,-.9]],i0,PLN+1,{c:0xb3ada2,r:.85,mode:3});
    ribSharp(g,[[1.76,1.012],[2.2,1.012]],i0,PLN+1,{c:0xf2c21b,r:.6});
    for(const e of[i0,(i0+PLN)%TR.NS]){const F=fr(e,3.76,.15);g.box(4.08,1.7,.3,{c:0xa59f94,r:.9,mode:7,R:F.R,at:F.at})}
    const Fc=fr(ic,4.4,1.0);const P=(lp)=>placeIn(Fc,lp);
    for(const z of[-6,-2,2,6])for(const x of[-1.1,1.1])g.cyl(.08,.08,2.6,8,{c:0x2d5a3d,r:.45,m:.3,mode:6,R:Fc.R,at:P([x,1.3,z])});
    g.box(3.4,.16,14,{c:0xa52e27,r:.5,m:.2,mode:6,R:mulR(Fc.R,eul([0,0,-.08])),at:P([0,2.7,0])});
    g.box(.1,2.2,8,{c:0x2d5a3d,r:.4,R:Fc.R,at:P([-1.2,1.1,0])});
    for(const z of[-3.5,3.5]){g.box(.5,.08,2.2,{c:0x7a5233,r:.8,mode:2,R:Fc.R,at:P([-.7,.48,z])});g.box(.08,.5,2.2,{c:0x7a5233,r:.8,mode:2,R:Fc.R,at:P([-.96,.75,z])})}
    for(let k=6;k<PLN;k+=12){const F=fr((i0+k)%TR.NS,5.3,1.0);g.cyl(.06,.07,3.4,8,{c:0x2d5a3d,r:.5,m:.4,R:F.R,at:placeIn(F,[0,1.7,0])});g.box(.4,.18,.4,{c:0x2d5a3d,R:F.R,at:placeIn(F,[.12,3.45,0])});g.box(.3,.04,.3,{c:0xfff1c0,e:2.5,R:F.R,at:placeIn(F,[.12,3.35,0])})}
    for(const k of[10,PLN-10]){const F=fr((i0+k)%TR.NS,4.9,1.0);for(const z of[-1.5,1.5])g.cyl(.05,.05,2.5,8,{c:0x223047,r:.5,m:.4,R:F.R,at:placeIn(F,[0,1.25,z])});sg.box(.08,.8,3.6,{c:0xffffff,r:.5,R:F.R,at:placeIn(F,[0,2.3,0])})}
    /* building */
    const Fb=fr(ic,18,0);const by=heightAt(Fb.at[0],Fb.at[2]);Fb.at[1]=Math.min(by,TR.P[ic][1]+1)-.3;const B=lp=>placeIn(Fb,lp);
    g.box(6,6.5,14,{c:0xa25a40,r:.9,mode:4,R:Fb.R,at:B([0,1.6,0])});g.add(roofP(),{c:0x4a4c53,r:.7,mode:8,s:[7.2,2.4,15],R:Fb.R,at:B([0,4.85,0])});
    for(const z of[-4.5,-1.5,4.5])g.box(.1,1.4,1.1,{c:0x22303a,r:.1,m:.3,R:Fb.R,at:B([3.02,3.2,z])});g.box(.1,2.2,1.4,{c:0x4a2c1c,r:.6,R:Fb.R,at:B([3.02,2.2,1.5])});
    g.box(1,1.6,.8,{c:0x8a4632,r:.9,mode:4,R:Fb.R,at:B([-1,7,4])});occupied.push([Fb.at[0],Fb.at[2],12],[Fc.at[0],Fc.at[2],8]);
    if(L.id==='valley'&&si===2)WINDMILL=buildWindmill(fr((ic+40)%TR.NS,-34,0));
    const tex=textTex(512,128,(x,w,h)=>{x.fillStyle='#173a7a';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(8,8,w-16,h-16);x.fillStyle='#173a7a';x.font='700 64px Fredoka, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(name,w/2,h/2+4)});
    addStatic(g.mesh());addStatic(sg.mesh({tex,cast:true}));
    STN.push({name,i0,ps:i0*TR.ds,PL:PLN*TR.ds,ic,people:[],last:-1})});
  /* houses */
  {const g=new GB();const WC=[0xf1ead8,0xe9e2c8,0xf3d9a4,0xd6e4ee,0xe8c8b0,0xffffff,0xb7614a],RC=[0xa8402e,0x5a5d66,0x7a4b32,0x9c3a2c];let placed=0,tries=0;
    while(placed<L.houses&&tries<3000){tries++;let x,z;if(placed<L.houses*.7){const st=STN[placed%STN.length];const k=(st.ic+((R()*90-45)/TR.ds|0)+TR.NS)%TR.NS;const side=R()<.5?1:-1;const lat=side*(22+R()*70);const F=fr(k,lat,0);x=F.at[0];z=F.at[2]}else{x=(R()*2-1)*800;z=(R()*2-1)*800}
      const w=6+R()*3,d=6+R()*3,hh=3.2+R()*2;if(!okPlace(x,z,Math.max(w,d)*.75+2))continue;const[dd,k]=nearestTrack(x,z);if(dd<16)continue;
      const ys=[[-w/2,-d/2],[w/2,-d/2],[-w/2,d/2],[w/2,d/2]].map(([a,b])=>heightAt(x+a,z+b));const y0=Math.min(...ys),y1=Math.max(...ys);if(y1-y0>4||y0<L.water+.6)continue;
      const t=k>=0?TR.T[k]:[Math.sin(x),0,Math.cos(x)];const yaw=Math.atan2(t[0],t[2])+(R()<.5?0:Math.PI/2);const RR=eul([0,yaw,0]);const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],y0+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
      const wc=WC[R()*WC.length|0];g.box(w,hh+2,d,{c:wc,r:.9,mode:wc===0xb7614a?4:3,R:RR,at:P([0,hh/2-1,0])});g.add(roofP(),{c:RC[R()*RC.length|0],r:.75,mode:8,s:[w+.8,2+R()*1.2,d+.8],R:RR,at:P([0,hh-.02+(y1-y0),0])});
      for(const sz of[-1,1])for(let xx=-w/2+1.4;xx<w/2-.8;xx+=2.2){g.box(1,1.1,.08,{c:0x26343f,r:.1,m:.3,R:RR,at:P([xx,hh*.55+(y1-y0),sz*(d/2+.02)])})}
      g.box(1.1,2,.1,{c:0x5a3422,r:.6,R:RR,at:P([w/4,1+(y1-y0),d/2+.03])});g.box(.7,1.6,.7,{c:0x8a4632,r:.9,mode:4,R:RR,at:P([-w/4,hh+1.6+(y1-y0),0])});
      occupied.push([x,z,Math.max(w,d)*.8]);placed++}
    if(!g.empty)addStatic(g.mesh())}
  /* crossing */
  if(L.crossing){const i=Math.round(L.crossing*TR.NS),P0=TR.P[i],Rt=TR.Rt[i],T=TR.T[i];const g=new GB();const pts=[];
    for(let j=-70;j<=70;j+=2){const q=[P0[0]+Rt[0]*j,0,P0[2]+Rt[2]*j];const hT=heightAt(q[0],q[2])+.07;const yy=Math.abs(j)<3.4?P0[1]+.1:Math.max(lerp(P0[1]+.1,hT,sstep(3.4,14,Math.abs(j))),hT);pts.push([q[0],yy,q[2]])}
    const p=[],idx=[];pts.forEach(q=>{p.push(q[0]-T[0]*3.5,q[1],q[2]-T[2]*3.5,q[0]+T[0]*3.5,q[1],q[2]+T[2]*3.5)});for(let k=0;k<pts.length-1;k++){const a=k*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
    const pr={p,n:computeNormals(p,idx),i:idx};let nn=0;for(let k=1;k<pr.n.length;k+=3)nn+=pr.n[k];if(nn<0){for(let k=0;k<idx.length;k+=3){const t2=idx[k+1];idx[k+1]=idx[k+2];idx[k+2]=t2}pr.n=computeNormals(p,idx)}
    g.add(pr,{c:0x45474b,r:.85,mode:5});
    const gates=[];for(const sd of[1,-1]){const F=fr(i,sd*5.2,0);F.at[1]=Math.max(heightAt(F.at[0],F.at[2]),P0[1]-.4);const pos=placeIn(F,[0,0,-sd*4.2]);
      g.cyl(.12,.14,3.4,10,{c:0xf2f2f2,r:.5,R:F.R,at:[pos[0],pos[1]+1.7,pos[2]]});g.box(.5,.5,.3,{c:0x222222,R:F.R,at:[pos[0],pos[1]+2.6,pos[2]]});
      for(const a of[.7,-.7])g.box(.08,.25,1.6,{c:0xffffff,r:.5,R:mulR(F.R,eul([a,0,0])),at:[pos[0],pos[1]+3.6,pos[2]]});
      const R2=sd>0?F.R:mulR(F.R,eul([0,Math.PI,0]));gates.push({at:[pos[0],pos[1]+1.15,pos[2]],R:R2,lights:[placeIn({at:pos,R:F.R},[0,2.6,-.17]),placeIn({at:pos,R:F.R},[0,2.6,.17])]})}
    addStatic(g.mesh());
    const ag=new GB();for(let k=0;k<6;k++)ag.box(.14,.14,.62,{c:k%2?0xffffff:0xd7261e,r:.5,at:[0,0,.31+k*.62]});const arm=ag.mesh();
    const lg=new GB();lg.cz(.13,.06,{c:0xff2a1a,e:1.5,r:.3});const lmp=lg.mesh({cast:false});
    CROSS={i,s:i*TR.ds,gates,arm,lmp,ang:1.4,on:false,bellT:0};occupied.push([P0[0],P0[2],14])}
  /* slow zone */
  if(mis&&mis.zone){const st=STN[2];const z0=st.ps-700,z1=st.ps-60;ZONE={a:z0,b:z1};const g=new GB(),sg=new GB(),eg=new GB();
    const sign=(s,gb,lat)=>{const i=Math.round(mod(s,TR.L)/TR.ds)%TR.NS;const F=fr(i,lat,0);F.at[1]=Math.max(heightAt(F.at[0],F.at[2]),TR.P[i][1]-.5);g.cyl(.05,.05,2.6,8,{c:0x888888,m:.6,r:.4,R:F.R,at:placeIn(F,[0,1.3,0])});gb.box(.06,1,1,{c:0xffffff,r:.5,R:F.R,at:placeIn(F,[.05,2.6,0])})};
    sign(z0,sg,-3.2);sign(z0,sg,3.2);sign(z1,eg,-3.2);
    for(let s=z0+40;s<z1-20;s+=26){const i=Math.round(mod(s,TR.L)/TR.ds)%TR.NS;const F=fr(i,-3.3,0);F.at[1]=Math.max(heightAt(F.at[0],F.at[2]),TR.P[i][1]-.55);g.cyl(.2,0,.65,10,{c:0xff7a1a,r:.6,R:F.R,at:placeIn(F,[0,.32,0])});g.box(.36,.05,.36,{c:0xff7a1a,R:F.R,at:placeIn(F,[0,.02,0])})}
    addStatic(g.mesh());
    addStatic(sg.mesh({tex:textTex(256,256,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.beginPath();x.arc(w/2,h/2,112,0,7);x.fillStyle='#e0261d';x.fill();x.beginPath();x.arc(w/2,h/2,84,0,7);x.fillStyle='#fff';x.fill();x.fillStyle='#111';x.font='700 96px Fredoka, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('40',w/2,h/2+6)})}));
    addStatic(eg.mesh({tex:textTex(256,256,(x,w,h)=>{x.fillStyle='#ff8a1e';x.fillRect(0,0,w,h);x.fillStyle='#111';x.font='700 76px Fredoka, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('END',w/2,h/2+6)})}))}
  /* catenary for electric */
  WIRES=engId==='electric';
  if(WIRES){const g=new GB();const step=25;let prev=null;for(let k=0;k<=TR.NS;k+=step){const i=k%TR.NS;const F=fr(i,-3.4,-.7);const top=placeIn(F,[0,7,0]);
      g.box(.28,7.7,.28,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[0,3.85,0])});g.box(3.6,.12,.12,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[1.7,6.7,0])});
      const cw=placeIn(fr(i,0,0),[0,5.62,0]),mw=placeIn(fr(i,0,0),[0,6.5,0]);g.seg(cw,mw,.04,{c:0x333333,m:.5});
      if(prev){g.seg(prev[0],cw,.035,{c:0x3a3022,r:.4,m:.8});g.seg(prev[1],mw,.035,{c:0x3a3022,r:.4,m:.8})}prev=[cw,mw]}
    addStatic(g.mesh({cast:false}))}
  /* trees */
  buildTrees(L,R);if(CROSS)clearGrassAlong(TR.P[CROSS.i],TR.Rt[CROSS.i],72,4.5);for(const o of occupied)clearGrassDisc(o[0],o[1],o[2]*.7);
  /* sheep and cows */
  if(L.id==='valley'){const g=new GB();let n=0,t=0;const fields=[[-260,180],[220,-260],[-120,-330],[300,260]];
    while(n<48&&t<800){t++;const f=fields[n%4];const x=f[0]+(R()-.5)*120,z=f[1]+(R()-.5)*120;if(!okPlace(x,z,3))continue;const[d]=nearestTrack(x,z);if(d<15)continue;const y=heightAt(x,z);if(y<L.water+.5)continue;
      const RR=eul([0,R()*6.28,0]);const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
      if(n%6){g.add(sphP(1,10,7),{c:0xf0ece2,r:1,s:[.48,.42,.7],R:RR,at:P([0,.75,0])});g.box(.26,.3,.36,{c:0x2b2522,r:.8,R:RR,at:P([0,.95,.72])});for(const[a,b]of[[.2,.35],[-.2,.35],[.2,-.35],[-.2,-.35]])g.box(.1,.5,.1,{c:0x2b2522,R:RR,at:P([a,.25,b])})}
      else{g.box(.9,.85,2,{c:0xf4f2ee,r:.8,R:RR,at:P([0,1.15,0])});g.box(.92,.5,.7,{c:0x1f1d1c,r:.8,R:RR,at:P([0,1.3,.3])});g.box(.45,.5,.6,{c:0xf4f2ee,R:RR,at:P([0,1.35,1.2])});g.box(.3,.2,.2,{c:0xe8a6a0,R:RR,at:P([0,1.2,1.5])});for(const[a,b]of[[.3,.7],[-.3,.7],[.3,-.7],[-.3,-.7]])g.box(.15,.75,.15,{c:0x2b2522,R:RR,at:P([a,.38,b])})}
      n++}
    addStatic(g.mesh())}
  /* lighthouse and boats */
  if(L.boats){let lh=null;for(let z=-420;z<-200&&!lh;z+=10)for(let x=600;x>200;x-=4){const h=heightAt(x,z);if(h>3.2){const[d]=nearestTrack(x,z);if(d>40)lh=[x,h,z];break}}
    if(lh){const g=new GB();const[x,y,z]=lh;for(let k=0;k<4;k++)g.cyl(2.6-k*.3,2.3-k*.3,4,24,{c:k%2?0xd8262a:0xf7f5f0,r:.6,at:[x,y+2+k*4,z]});
      g.cyl(2.2,2.2,.25,24,{c:0x222222,at:[x,y+16.1,z]});g.cyl(1.2,1.2,2,16,{c:0xfff2b0,e:2.2,r:.1,at:[x,y+17.2,z]});g.cyl(1.5,0,1.6,16,{c:0xd8262a,r:.5,at:[x,y+19,z]});
      g.box(5,3,4,{c:0xf7f5f0,r:.8,at:[x+4,y+1.2,z+3]});g.add(roofP(),{c:0xd8262a,s:[5.6,1.6,4.6],at:[x+4,y+2.7,z+3]});addStatic(g.mesh());occupied.push([x,z,9])}
    const bg=new GB();bg.box(2.2,.9,6,{c:0xf7f7f2,r:.5,at:[0,.3,0]});bg.cyl(.01,1.1,1.6,4,{c:0xf7f7f2,r:.5,rot:[Math.PI/2,Math.PI/4,0],s:[1,1,.9],at:[0,.3,3.6]});bg.box(2.25,.2,6.05,{c:0x1d5fa8,at:[0,.15,0]});
    bg.cyl(.06,.06,6,6,{c:0x8a6a45,at:[0,3.6,.3]});bg.box(.04,4.6,2.6,{c:0xfffdf6,r:.9,at:[0,3.8,-.9]});bg.box(1.2,.7,1.6,{c:0xf7f7f2,at:[0,1.1,-1.4]});const bm=bg.mesh();
    let n=0;for(let t=0;t<300&&n<6;t++){const x=420+R()*500,z=(R()*2-1)*700;if(heightAt(x,z)<-3){BOATS.push({m:bm,x,z,yaw:R()*6.28,ph:R()*6.28});n++}}}
  /* snow */
  if(L.snow){const N=isTouch?1100:1800;const pos=new Float32Array(N*3);for(let k=0;k<N*3;k++)pos[k]=(Math.random()*2-1)*60;const vao=gl.createVertexArray();RL.v.push(vao);gl.bindVertexArray(vao);const b=gl.createBuffer();RL.b.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindVertexArray(null);SNOW={N,pos,base:pos.slice(),vao,b,draw:new Float32Array(N*3)}}
  buildPeople(R);
  const hd=new Float32Array((S+1)*(S+1)*4);for(let k=0;k<(S+1)*(S+1);k++){hd[k*4]=HF[k];hd[k*4+1]=GRASSW[k];hd[k*4+2]=DT[k];hd[k*4+3]=0}
  HFTEX=dataTex(S+1,S+1,hd);HFI=[-TS/2,-TS/2,TST];
}
function clearGrassDisc(x,z,r){const S=TSEG;for(let rr=0;rr<=S;rr++)for(let cc=0;cc<=S;cc++){const vx=-TS/2+cc*TST,vz=-TS/2+rr*TST;if((vx-x)**2+(vz-z)**2<r*r)GRASSW[rr*(S+1)+cc]=0}}
function clearGrassAlong(P,Rt,len,w){const S=TSEG;for(let rr=0;rr<=S;rr++)for(let cc=0;cc<=S;cc++){const vx=-TS/2+cc*TST-P[0],vz=-TS/2+rr*TST-P[2];const al=vx*Rt[0]+vz*Rt[2],ac=Math.abs(vx*Rt[2]-vz*Rt[0]);if(Math.abs(al)<len&&ac<w+TST)GRASSW[rr*(S+1)+cc]=0}}
function okPlace(x,z,r){for(const o of occupied)if((o[0]-x)**2+(o[1]-z)**2<(o[2]+r)**2)return false;return Math.abs(x)<TS/2-20&&Math.abs(z)<TS/2-20}
function buildWindmill(F){F.at[1]=heightAt(F.at[0],F.at[2])-.5;const g=new GB();g.cyl(2.6,4,12,16,{c:0xe6dcc6,r:.9,mode:3,R:F.R,at:placeIn(F,[0,6,0])});g.cyl(3,0,3,16,{c:0x4a4c53,r:.7,mode:8,R:F.R,at:placeIn(F,[0,13.4,0])});g.box(1.4,2.2,.2,{c:0x5a3422,R:F.R,at:placeIn(F,[2.6,1.1,0])});
  addStatic(g.mesh());const sg=new GB();for(let k=0;k<4;k++){const a=k*Math.PI/2;sg.box(.25,8,.12,{c:0x6b4a2f,r:.8,rot:[0,0,a],at:[Math.sin(-a)*4,Math.cos(a)*4,0]});sg.box(1.5,6,.05,{c:0xf2efe6,r:.95,rot:[0,0,a],at:[Math.sin(-a)*4.6+Math.cos(a)*.9,Math.cos(a)*4.6+Math.sin(a)*.9,0]})}
  sg.cz(.5,.8,{c:0x3d3f46});occupied.push([F.at[0],F.at[2],8]);
  const hub=placeIn(F,[0,12,0]);const Rz=F.R;const Rot=mulR(Rz,eul([0,Math.PI/2,0]));const pos=add3(hub,[Rot[6]*3.3,0,Rot[8]*3.3]);return{m:sg.mesh(),R:Rot,at:pos,a:0}}
/* trees: leaf-card models, tiled instancing so off-screen tiles are culled */
function leafTex(kind){return alphaTex(256,(x,S)=>{const R=rng(kind.length*31+7);
  if(kind==='broad'){x.lineCap='round';x.strokeStyle='#3e3022';
    const cl=[];for(let k=0;k<9;k++){const a=R()*6.28,rr=25+R()*70;cl.push([128+Math.cos(a)*rr,128+Math.sin(a)*rr,22+R()*22])}
    for(const[cx,cy]of cl){x.lineWidth=3;x.beginPath();x.moveTo(128,128);x.lineTo(cx,cy);x.stroke()}
    for(const[cx,cy,cr]of cl)for(let k=0;k<55;k++){const a=R()*6.283,rr=Math.sqrt(R())*cr;const px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;const l=6+R()*5,wd=3+R()*2;
      const g=80+R()*80|0,sh=(R()-.5)*20;x.fillStyle=`rgb(${g*.55+sh|0},${g*.88|0},${g*.36|0})`;x.save();x.translate(px,py);x.rotate(R()*6.28);x.beginPath();x.ellipse(0,0,l,wd,0,0,6.283);x.fill();
      x.fillStyle=`rgba(255,255,230,${.12+R()*.1})`;x.beginPath();x.ellipse(-l*.2,-wd*.3,l*.5,wd*.35,0,0,6.283);x.fill();x.restore()}}
  else if(kind==='pine'||kind==='snowpine'){x.lineCap='round';x.strokeStyle='#4a3626';x.lineWidth=5;x.beginPath();x.moveTo(0,128);x.lineTo(250,128);x.stroke();
    for(let k=0;k<1500;k++){const t=R();const px=t*248;const side=R()<.5?-1:1;const len=(1-t*.55)*(30+R()*40);const ang=side*(.35+R()*1.0);const py=128+(R()-.5)*6;
      const g=60+R()*55|0;x.strokeStyle=`rgb(${g*.38|0},${g},${g*.45|0})`;x.lineWidth=1.6+R();x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(ang)*len*.55+len*.2,py+Math.sin(ang)*len);x.stroke()}
    if(kind==='snowpine'){for(let k=0;k<170;k++){const t=R();x.fillStyle=`rgba(${240+R()*15|0},${245+R()*10|0},255,1)`;x.beginPath();x.ellipse(t*235+8,128-R()*34*(1-t*.5)+4,7+R()*10,4+R()*6,0,0,6.283);x.fill()}}}
  else{x.lineCap='round';x.strokeStyle='#6b7a2f';x.lineWidth=6;x.beginPath();x.moveTo(0,128);x.lineTo(254,128);x.stroke();
    for(let k=0;k<110;k++){const t=k/110;const px=t*250;for(const side of[-1,1]){const len=(1-t*.6)*(85+R()*20);const g=90+R()*70|0;x.strokeStyle=`rgb(${g*.45|0},${g},${g*.3|0})`;x.lineWidth=3.5*(1-t*.5)+1;
      x.beginPath();x.moveTo(px,128);x.quadraticCurveTo(px+len*.3,128+side*len*.5,px+len*.55,128+side*len*.95);x.stroke()}}}})}
function cardBT(g,b,t,side,w0,w1,nrm,o,u0=0,u1=1){const p=[],n=[],u=[];const q=[sub3(b,sc3(side,w0/2)),add3(b,sc3(side,w0/2)),add3(t,sc3(side,w1/2)),sub3(t,sc3(side,w1/2))];const uv=[[u0,0],[u0,1],[u1,1],[u1,0]];
  q.forEach((v,k)=>{p.push(...v);n.push(...(typeof nrm==='function'?nrm(v):nrm));u.push(...uv[k])});g.add({p,n,u,i:[0,1,2,0,2,3]},o)}
function crown(l,R,C,RX,RY,cnt,s0,s1,o){for(let k=0;k<cnt;k++){const d=nrm3([R()*2-1,(R()*2-1)*.9,R()*2-1]);const r=.5+.5*Math.sqrt(R());const pos=[C[0]+d[0]*RX*r,C[1]+d[1]*RY*r,C[2]+d[2]*RX*r];
    const nn=nrm3([R()*2-1,R()*2-1,R()*2-1]);let U=cross3(nn,[0,1,0]);if(Math.hypot(...U)<.1)U=[1,0,0];U=nrm3(U);const V=cross3(nn,U);const sz=s0+R()*(s1-s0);
    const v=.85+R()*.3;cardBT(l,sub3(pos,sc3(V,sz/2)),add3(pos,sc3(V,sz/2)),U,sz,sz,q=>nrm3(lerp3(nrm3(sub3(q,C)),[0,1,0],.25)),Object.assign({c:[v,v,v*.95]},o))}}
function treeGeos(){const out={};let R;
  {R=rng(11);const t=new GB(),l=new GB();t.add(cylP(.2,.36,5.2,8),{c:0x55432f,r:.95,mode:2,at:[0,2.6,0]});
    for(let k=0;k<6;k++){const a=k*1.05+R(),y=2.7+k*.45;t.tube([0,y,0],[Math.cos(a)*2,y+1.3+R()*.6,Math.sin(a)*2],.12,.05,{c:0x55432f,r:.95,mode:2})}
    crown(l,R,[0,5.5,0],2.9,2.4,70,1.5,2.4,{r:.7});out.round={t:t.geo(),l:l.geo(),tex:'broad'}}
  {R=rng(12);const l=new GB();crown(l,R,[0,.95,0],1.5,.95,30,.9,1.4,{r:.75});out.bush={t:null,l:l.geo(),tex:'broad'}}
  for(const kind of['pine','snowpine']){R=rng(13);const t=new GB(),l=new GB();t.add(cylP(.14,.32,10.5,8),{c:0x4b3a2b,r:.95,mode:2,at:[0,5.25,0]});
    for(let k=0;k<11;k++){const y=1.2+k*.85,Rr=3.0*(1-k/11.5)+.3;for(const[nb,dr,sc]of[[7,.3,1],[5,.65,.75]]){for(let j=0;j<nb;j++){const a=j/nb*6.283+k*.7+R()*.35+dr;const dir=[Math.cos(a),0,Math.sin(a)];const side=[-Math.sin(a),0,Math.cos(a)];
      const L=Rr*sc;cardBT(l,[dir[0]*.12,y,dir[2]*.12],[dir[0]*L,y-L*dr+R()*.2,dir[2]*L],side,.45,1.0+L*.38,nrm3(lerp3(dir,[0,1,0],.65)),{c:[1,1,1],r:.8})}}}
    const yt=1.2+11*.85;for(const sd of[[1,0,0],[0,0,1]])cardBT(l,[0,yt-.6,0],[0,yt+1.3,0],sd,.9,.25,[0,1,0],{c:[1,1,1],r:.8},0,1);
    out[kind]={t:t.geo(),l:l.geo(),tex:kind}}
  {R=rng(14);const t=new GB(),l=new GB();let pp=[0,0,0];for(let k=0;k<8;k++){const np=[k*k*.045+k*.05,(k+1)*1.2,0];t.tube(pp,np,.27-.012*k,.26-.012*k,{c:0x8a6f4f,r:.95,mode:2});pp=np}
    for(let j=0;j<11;j++){const a=j/11*6.283+R()*.25;const dir=[Math.cos(a),0,Math.sin(a)],side=[-Math.sin(a),.15,Math.cos(a)];const up=.35+R()*.4;
      const p1=add3(pp,[dir[0]*1.7,.5+up,dir[2]*1.7]),p2=add3(pp,[dir[0]*3.3,-.2+up,dir[2]*3.3]),p3=add3(pp,[dir[0]*4.1,-1.5+up,dir[2]*4.1]);const nr=nrm3([dir[0]*.3,1,dir[2]*.3]);
      cardBT(l,pp,p1,side,.5,1.3,nr,{c:[1,1,1],r:.75},0,.42);cardBT(l,p1,p2,side,1.3,1.1,nr,{c:[1,1,1],r:.75},.42,.8);cardBT(l,p2,p3,side,1.1,.25,nr,{c:[1,1,1],r:.75},.8,1)}
    for(let k=0;k<4;k++)t.sph(.2,{c:0x5a3d22,r:.6,at:add3(pp,[Math.cos(k*1.6)*.35,-.35,Math.sin(k*1.6)*.35])},8,6);out.palm={t:t.geo(),l:l.geo(),tex:'palm'}}
  return out}
function buildTrees(L,R){const TG=treeGeos();const TEX={};const TILE=300;const lists={};const n=Math.round(L.trees.n*(isTouch?.8:1));let placed=0,tries=0;
  while(placed<n&&tries<n*8){tries++;const x=(R()*2-1)*(TS/2-30),z=(R()*2-1)*(TS/2-30);const dens=fbm(x/280,z/280,3,51);if(dens<-.15&&R()<.85)continue;
    const h=heightAt(x,z);if(h<L.water+.9)continue;const[d]=nearestTrack(x,z);let r=R(),type=L.trees.t[0][0];for(const[t,p]of L.trees.t){if(r<p){type=t;break}r-=p}
    if(L.boats){type=h<9&&x>120?'palm':(R()<.18?'palm':R()<.2?'bush':'round');if(h>30)type='round'}
    if(d<(type==='bush'?6.5:10))continue;if(!okPlace(x,z,type==='bush'?1.5:2.5))continue;
    const s=(type==='bush'?.7:.75)+R()*.6,yaw=R()*6.28;const key=type+'|'+Math.floor((x+TS/2)/TILE)+'|'+Math.floor((z+TS/2)/TILE);(lists[key]=lists[key]||[]).push([x,h-.15,z,s,yaw]);placed++}
  for(const key in lists){const[type]=key.split('|');const arr=lists[key];const tg=TG[type];const mats=new Float32Array(arr.length*16),cols=new Float32Array(arr.length*3);
    arr.forEach(([x,y,z,s,yaw],k)=>{const c=Math.cos(yaw)*s,sn=Math.sin(yaw)*s,sy=s*(.9+hash2(k,3,9)*.25);mats.set([c,0,-sn,0,0,sy,0,0,sn,0,c,0,x,y,z,1],k*16);const v=.8+hash2(k,1,1)*.35;cols.set([v*(.92+hash2(k,2,2)*.14),v,v*(.85+hash2(k,4,4)*.2)],k*3)});
    if(!TEX[tg.tex])TEX[tg.tex]=leafTex(tg.tex);
    if(tg.t)TREES.push(mkMesh(tg.t,{inst:{mats,cols,n:arr.length},wind:1}));
    TREES.push(mkMesh(tg.l,{inst:{mats,cols,n:arr.length},tex:TEX[tg.tex],ds:true,at:.42,leaf:1,wind:1}))}}
/* people */
function personGeos(){const a=new GB();a.cyl(.21,.25,.72,10,{c:0xffffff,r:.8,at:[0,1.12,0]});a.box(.12,.62,.14,{c:0xffffff,r:.8,at:[.3,1.15,0],rot:[0,0,.12]});a.box(.12,.62,.14,{c:0xffffff,r:.8,at:[-.3,1.15,0],rot:[0,0,-.12]});
  const b=new GB();b.sph(.17,{c:0xe0b090,r:.7,at:[0,1.68,0]},10,8);b.sph(.18,{c:0x3a2a1e,r:.9,s:[1,.6,1],at:[0,1.78,-.02]},10,6);b.box(.15,.78,.17,{c:0x2c3a5a,r:.8,at:[.1,.39,0]});b.box(.15,.78,.17,{c:0x2c3a5a,r:.8,at:[-.1,.39,0]});return[a.geo(),b.geo()]}
function buildPeople(R){const list=[];const CL=[0xe5392b,0x2f7fd8,0xffc93c,0x2c9c4a,0x9b59b6,0xff8a1e,0xf3f3f3,0x1abc9c,0xe84393];
  for(const st of STN){for(let k=0;k<8;k++){const kk=(st.i0+8+(R()*(75-16)|0))%TR.NS;const lat=3+R()*2.2;const F=fr(kk,lat,1.0);const E=fr(kk,1.95,1.0);
    const p={x:F.at[0],y:F.at[1],z:F.at[2],hx:F.at[0],hz:F.at[2],ex:E.at[0],ez:E.at[2],yaw:Math.atan2(-TR.Rt[kk][0],-TR.Rt[kk][2])+(R()-.5)*1.5,s:(R()<.25?.72:1),s0:0,col:lin(CL[R()*CL.length|0]),state:'idle',ph:R()*6};p.s0=p.s;list.push(p);st.people.push(p)}}
  if(ZONE){for(let s=ZONE.a+70;s<ZONE.b-30;s+=95){const i=Math.round(mod(s,TR.L)/TR.ds)%TR.NS;const F=fr(i,-4.2,0);const y=Math.max(heightAt(F.at[0],F.at[2]),TR.P[i][1]-.55);list.push({x:F.at[0],y,z:F.at[2],yaw:Math.atan2(TR.Rt[i][0],TR.Rt[i][2]),s:1,s0:1,col:lin(0xff7a1a),state:'work',ph:R()*6})}}
  const[ga,gb]=personGeos();const n=list.length;const mats=new Float32Array(n*16),cols=new Float32Array(n*3),cols2=new Float32Array(n*3);list.forEach((p,k)=>{cols.set(p.col,k*3);const v=.75+hash2(k,5,5)*.5;cols2.set([v,v*.95,v*.9],k*3)});
  PEOPLE={list,mats,a:mkMesh(ga,{inst:{mats,cols,n,dyn:true},c:[0,0,0],r:1e5}),b:mkMesh(gb,{inst:{mats,cols:cols2,n,dyn:true},c:[0,0,0],r:1e5})};updatePeople(0)}
function updatePeople(dt){if(!PEOPLE)return;const M=PEOPLE.mats;PEOPLE.list.forEach((p,k)=>{p.ph+=dt;
  if(p.state==='board'){const dx=p.ex-p.x,dz=p.ez-p.z,d=Math.hypot(dx,dz);if(d>.25){p.x+=dx/d*Math.min(d,dt*1.6);p.z+=dz/d*Math.min(d,dt*1.6);p.yaw=Math.atan2(dx,dz)}else{p.s-=dt*2.5;if(p.s<=0){p.s=0;p.state='gone'}}}
  else if(p.state==='back'){p.s=Math.min(p.s0,p.s+dt*2);if(p.s>=p.s0)p.state='idle'}
  const bob=p.state==='board'?Math.abs(Math.sin(p.ph*9))*.06:(p.state==='work'?Math.abs(Math.sin(p.ph*3))*.08:0);
  const c=Math.cos(p.yaw)*p.s,sn=Math.sin(p.yaw)*p.s;M.set([c,0,-sn,0,0,p.s,0,0,sn,0,c,0,p.x,p.y+bob,p.z,1],k*16)});
  for(const m of[PEOPLE.a,PEOPLE.b]){gl.bindBuffer(gl.ARRAY_BUFFER,m.ibuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,M)}}
