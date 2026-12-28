'use strict';
/* ---------- Chicago: the "L" Brown Line, Kimball to the Loop and back ----------
   x east, z south, metres; the origin is the corner of Lake and Wells, the Loop's north-west corner. The Loop and the city
   round it are .62 of real size, the line out to Kimball a quarter of its real length, every turn in its real order.
   One continuous run (SC.closed): out of Kimball on the right-hand track, at street level over the river and two level
   crossings, up the ramp to Western, south and east above the alleys, down the four-track main line past Belmont and
   Fullerton with the Red Line between the Brown Line's two tracks, over the Wells Street bridge, anticlockwise round the
   Loop on the outer track, and back on the other track. At Kimball the line folds back on itself in the one platform
   (SITES.turns with `ends`: the driver changes ends and s is mirrored about the buffers).
   The centre line CHC carries it all: the two tracks lie chH(c) either side of it, c metres from the buffers. */
const CH_G=5,CH_RAIL=12,CH_LOW=5.72;              // the ground, the rails on the structure, the rails at street level
const CH_LOOP=[0,0,400,606];                      // Wells, Lake, Wabash, Van Buren
const CH_NS=[[-154,'Wacker'],[-82,'Franklin'],[0,'Wells'],[77,'LaSalle'],[154,'Clark'],[226,'Dearborn'],[308,'State'],[400,'Wabash'],[487,'Michigan']];
const CH_EW=[[-62,'Wacker'],[0,'Lake'],[83,'Randolph'],[172,'Washington'],[255,'Madison'],[344,'Monroe'],[434,'Adams'],[516,'Jackson'],[606,'Van Buren'],[700,'Ida B. Wells']];
const CH_TIP=[-1730,-2405];
/* the way in, as corners with radii */
const CH_WAY=[[-1730,-2405,0],[-843,-2405,60],[-843,-1780,60],[-387,-1780,60],[-387,-890,60],[-106,-890,60],[-106,-650,120],[-41,-545,120],[-41,-425,110],[0,-345,110],[0,0,0]];
/* corners rounded off with arcs, a point every st metres: [x, z] */
function chRound(W,st=5,closed=false){const o=[],n=W.length;const A=k=>W[(k+n)%n];const cut=[];
  for(let k=0;k<n;k++){const[x,z,r]=W[k];if(!r||(!closed&&(k===0||k===n-1))){cut.push([[x,z],[x,z],null]);continue}const a=A(k-1),b=A(k+1);const u=nrm3([a[0]-x,0,a[1]-z]),v=nrm3([b[0]-x,0,b[1]-z]);const cs=clamp(u[0]*v[0]+u[2]*v[2],-1,1),h=Math.acos(cs)/2,t=r/Math.tan(h),d=r/Math.sin(h),m=nrm3([u[0]+v[0],0,u[2]+v[2]]);
    cut.push([[x+u[0]*t,z+u[2]*t],[x+v[0]*t,z+v[2]*t],[x+m[0]*d,z+m[2]*d,r]])}
  const line=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(L/st));for(let k=0;k<m;k++)o.push([lerp(a[0],b[0],k/m),lerp(a[1],b[1],k/m)])};
  for(let k=0;k<n;k++){const[a,b,c]=cut[k];if(c){const a0=Math.atan2(a[1]-c[1],a[0]-c[0]);let d=Math.atan2(b[1]-c[1],b[0]-c[0])-a0;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;const m=Math.max(4,Math.round(Math.abs(d)*c[2]/2.5));for(let q=0;q<m;q++)o.push([c[0]+Math.cos(a0+d*q/m)*c[2],c[1]+Math.sin(a0+d*q/m)*c[2]])}
    if(k<n-1)line(b,cut[k+1][0]);else if(closed)line(b,cut[0][0]);else o.push(b)}
  return o}
/* a path of its own (not the game's track): points every ~2 m with their directions, for rails and steelwork */
function chPath(pts,closed=false){const P=[];let c=0;const cum=[0];const Q=closed?[...pts,pts[0]]:pts;for(let k=1;k<Q.length;k++)cum.push(c+=Math.hypot(Q[k][0]-Q[k-1][0],Q[k][2]-Q[k-1][2]));const N=Math.round(c/2)+1,ds=c/(N-1);let j=0;
  for(let k=0;k<N;k++){const s=k*ds;while(j<Q.length-2&&cum[j+1]<s)j++;const t=clamp((s-cum[j])/((cum[j+1]-cum[j])||1),0,1);P.push(lerp3(Q[j],Q[j+1],t))}
  const T=P.map((p,k)=>{const a=P[closed&&k===0?N-2:Math.max(0,k-1)],b=P[closed&&k===N-1?1:Math.min(N-1,k+1)];return nrm3(sub3(b,a))});return{P,T,R:T.map(t=>nrm3([-t[2],0,t[0]])),N,ds,L:c,closed}}
/* the track the train runs on, as a path from s0 to s1 */
function chTrackPath(s0,s1){const a=Math.round(s0/TR.ds),b=Math.round(s1/TR.ds);const P=[],T=[],R=[];for(let k=a;k<=b;k++){const i=idx(k);P.push(TR.P[i]);T.push(TR.T[i]);R.push(TR.Rt[i])}return{P,T,R,N:P.length,ds:TR.ds,L:(P.length-1)*TR.ds}}
const chF=(p,s,lat,up)=>{const k=clamp(Math.round(s/p.ds),0,p.N-1),P=p.P[k],R=p.R[k],T=p.T[k],l=Math.hypot(T[0],T[2]);return{at:[P[0]+R[0]*lat,P[1]+up,P[2]+R[2]*lat],R:basis([-R[0],0,-R[2]],[0,1,0],[T[0]/l,0,T[2]/l]),T}};
function chRib(g,p,lat,prof,s0,s1,o){const a=Math.max(0,Math.round(s0/p.ds)),b=Math.min(p.N-1,Math.round(s1/p.ds));const L=typeof lat==='function'?lat:()=>lat;
  /* fewer slices where the path runs straight and level */const K=[a];for(let k=a+1;k<=b;k++){const l=K[K.length-1],A=p.T[l],B=p.T[k];if(k===b||A[0]*B[0]+A[1]*B[1]+A[2]*B[2]<.9997||(k-l)*p.ds>=(typeof lat==='function'?10:24))K.push(k)}
  for(let c0=0;c0<K.length-1;c0+=60){const c1=Math.min(K.length-1,c0+60);for(let j=0;j<prof.length-1;j++){const q=[],i=[];for(let m=c0;m<=c1;m++){const k=K[m];const P=p.P[k],R=p.R[k],l=L(k*p.ds);for(const[x,y]of[prof[j],prof[j+1]])q.push(P[0]+R[0]*(l+x),P[1]+y,P[2]+R[2]*(l+x))}
    for(let k=0;k<c1-c0;k++){const m=k*2;i.push(m,m+1,m+2,m+1,m+3,m+2)}g.add({p:q,n:computeNormals(q,i),i},o)}}}

let CHC=null;   // the centre line, with c along it
const chWayPts=()=>chRound(CH_WAY,5);
const chLoopPts=()=>chRound([[0,0,30],[0,606,30],[400,606,30],[400,0,30]],5,true);
/* half the distance between the two tracks, c metres from Kimball's buffers: together in the terminus, 4.2 m apart along the
   line, wide apart for the four tracks of the main line, wider still round the island platforms */
let CH_C={};
function chH(c){const Q=CH_C;let h=2.1*sstep(176,236,c);h=Math.max(h,lerp(2.1,6.3,sstep(Q.z(-1722),Q.z(-1665),c)*(1-sstep(Q.z(-1045),Q.z(-965),c))));for(const k of['bel','ful'])h=Math.max(h,lerp(2.1,10.6,sstep(Q[k]-134,Q[k]-68,c)*(1-sstep(Q[k]+68,Q[k]+134,c))));return h}
const chY=x=>lerp(CH_LOW,CH_RAIL,sstep(-1332,-1152,x));
function chBuildCentre(){const W=chWayPts();let c=0;const C=[0];for(let k=1;k<W.length;k++)C.push(c+=Math.hypot(W[k][0]-W[k-1][0],W[k][1]-W[k-1][1]));
  CH_C.z=z=>{let b=1e9,r=0;W.forEach((p,k)=>{if(Math.abs(p[0]+387)<2&&Math.abs(p[1]-z)<b){b=Math.abs(p[1]-z);r=C[k]}});return r};CH_C.bel=CH_C.z(-1590);CH_C.ful=CH_C.z(-1265);CH_C.end=c;
  CHC=chPath(W.map(([x,z])=>[x,chY(x),z]))}
/* the whole run: out along the centre line on the right, round the Loop, back on the other side */
function chLine(){chBuildCentre();const out=[],ret=[];const p=CHC,N=p.N;const step=k=>{const s=k*p.ds;return s};
  for(let k=0;k<N;k+=2){const h=chH(step(k)),P=p.P[k],R=p.R[k];out.push([P[0]+R[0]*h,P[1],P[2]+R[2]*h]);ret.push([P[0]-R[0]*h,P[1],P[2]-R[2]*h])}
  const O=out.filter(q=>!(q[2]>-6));   // the last of the way in, then the Loop's outer track: 2.1 m outside the streets' middles
  const L=chRound([[-2.1,-4,0],[-2.1,608.1,32.1],[402.1,608.1,32.1],[402.1,-2.1,32.1],[2.1,-2.1,26],[2.1,-40,0]],5).map(([x,z])=>[x,CH_RAIL,z]);
  const B=ret.filter(q=>q[2]<-46).reverse();B.pop();   // (the buffers' point once)
  return[...O,...L.slice(1),...B]}

/* ---------- the ground ---------- */
const CH_NB=[[-235,-115],[-300,-330],[-470,-640],[-620,-1050],[-760,-1400],[-1010,-1650],[-1130,-1950],[-1300,-2200],[-1385,-2330],[-1385,-2480],[-1420,-2700],[-1400,-3400]];   // the north branch
const chSeg=(x,z,L)=>{let d=1e9;for(let k=0;k<L.length-1;k++){const[a,b]=L[k],[c,e]=L[k+1],u=c-a,v=e-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1);d=Math.min(d,Math.hypot(x-a-u*t,z-b-v*t))}return d};
const CH_SH=[[-3400,-120],[-2400,-50],[-1700,10],[-1200,90],[-900,250],[-620,640],[-360,760],[-160,840],[200,880],[700,900],[1000,820],[1900,760]];   // the shore: z, x
const chShore=z=>{const S=CH_SH;if(z<=S[0][0])return S[0][1];for(let k=0;k<S.length-1;k++)if(z<=S[k+1][0])return lerp(S[k][1],S[k+1][1],sstep(0,1,(z-S[k][0])/(S[k+1][0]-S[k][0])));return S[S.length-1][1]};
const chMain=(x,z)=>z>-162&&z<-68&&x>-250;                       // the main stem (its walls are built over the edges)
const chSouth=(x,z)=>x>-262&&x<-196&&z>-120;                     // the south branch
const chRiver=(x,z)=>chMain(x,z)||chSouth(x,z)||chSeg(x,z,CH_NB)<22;
const chLand=(x,z)=>x<chShore(z)-4&&!chRiver(x,z);
function chNat(x,z){let h=CH_G;const d=chSeg(x,z,CH_NB);if(z<-130)h=lerp(-4,h,sstep(15,30,d));if(chMain(x,z)||chSouth(x,z))h=-5;const q=chShore(z)-x;h=Math.min(h,lerp(-5,CH_G,sstep(-26,22,q)));return h}
const chParkF=(x,z)=>{const q=chShore(z)-x;if(z<-640)return q>0&&q<150;if(x>497&&z>75&&z<900)return q>40;return false};    // Lincoln Park, Millennium and Grant Parks
const CH_FIELD=[-452,-1955,78];   // the old ballpark, north of the turn at Belmont

function sceneChicago(){const L=chLine(),PL=platLen('chicago');
  const st=(name,x,z,o={})=>({name,at:[x,z],len:PL,style:'ell',people0:14,side:1,pl:[2.8,5.0,1.85],...o});const isl={side:-1,pl:[2.6,5.8,1.85],isl:true};
  const stations=[st('Kimball',0,0,{s0:74,people0:16,grade:true}),st('Western',-1080,-2402.9),st('Belmont',-397.6,-1590,{...isl,people0:20}),st('Fullerton',-397.6,-1265,{...isl,people0:20}),st('Merchandise Mart',-2.1,-258,{people0:16}),
    st('Washington/Wells',-2.1,185,{people0:20}),st('Library',205,608.1,{people0:16}),st('Adams/Wabash',402.1,420,{people0:22}),st('Clark/Lake',186,-2.1,{people0:22}),
    st('Merchandise Mart',2.1,-258,{people0:16}),st('Fullerton',-376.4,-1265,{...isl,people0:18}),st('Belmont',-376.4,-1590,{...isl,people0:18}),st('Western',-1080,-2407.1,{people0:12}),st('Kimball',0,0,{s0:-74,people0:0,grade:true,ghost:true,side:-1})];
  return{id:'chicago',closed:true,cell:12,margin:640,extra:[[1080,-300],[300,1050]],flatW:8,water:0,water3:0x1d5a5a,wshallow:0x3f8a80,grass:true,ballast:0x7d776e,sleeper:0x5a4a3c,bed:chBeds,bridgeCol:0x6a6a62,amb:1.2,noWires:true,
  sky:{top:0x4f8ad2,hor:0xd6e2ea,sun:[.45,.7,.5],sunC:0xfff3e0,gnd:0x6f7268,cloud:.5,exp:.86,fog:1/4200},
  g:{snowL:-999,sandL:-999},sandF:(x,z,h)=>chShore(z)-x<60&&h<2.6?1:0,tp:{grassA:0x46702e,grassB:0x64863a,dry:0x8a8a58,rock:0x8a867c,snow:0xffffff,sand:0xd2c096,grav:0x8d8b85},pts:L,
  nat:chNat,paveF:(x,z)=>(z>-330&&x<492&&x>-285&&z<716)?.95:(z>-330&&x>492&&z<70&&chLand(x,z))?.9:0,grassK:(x,z)=>chParkF(x,z)?1:CH_NSN.some(q=>Math.abs(q-x)<17)||CH_EWN.some(q=>Math.abs(q-z)<17)?0:.6,
  flags(){SITES.turns=[{name:'Kimball',c:0,ends:true}];
    for(const q of stations)q.s=q.s0!==undefined?mod(q.s0,TR.L):null;let from=80;
    for(const q of stations){if(q.s!==null)continue;let b=1e9,r=0;for(let s=from;s<TR.L-150;s+=TR.ds){const p=trackAt(s),d=Math.hypot(p[0]-q.at[0],p[2]-q.at[1]);if(d<b){b=d;r=s}}q.s=r;from=r+20}
    /* carried on steel wherever the rails are clear of the street, and on the bridge over the river */
    let a=-1;for(let s=0;s<=TR.L;s+=TR.ds){const p=trackAt(s),up=p[1]>CH_G+1.6||(p[0]>-1412&&p[0]<-1358&&p[2]<-2300);if(up)TR.flag[sI(s)]|=F_BRIDGE|F_NOBRIDGE}},
  stations,
  rocks:{n:30,cols:[0x8a847a],size:[.3,.7],dens:(x,z)=>chParkF(x,z)?.2:0},
  trees:{n:5200,t:[['round',.86],['bush',.14]],dens:(x,z,h,d)=>{if(!chLand(x,z)||h<1.5||d<16)return 0;if(chParkF(x,z))return z>-640?.3:.75;return 0}},
  decorate(R){buildChicago(R)}}}
SCENES.chicago=sceneChicago;

/* ---------- rails ---------- */
const chRails=(g,p,lat,s0,s1,third=1)=>{for(const o of[-.7175,.7175]){chRib(g,p,s=>(typeof lat==='function'?lat(s):lat)+o,[[-.04,-.06],[-.04,.12],[.04,.12],[.04,-.06]],s0,s1,{c:0x5a4a40,r:.6,m:.5,mode:6});chRib(g,p,s=>(typeof lat==='function'?lat(s):lat)+o,[[-.036,.123],[.036,.123]],s0,s1,{c:0xc4c7cb,r:.2,m:1})}
  if(third){const o=third*1.34;chRib(g,p,s=>(typeof lat==='function'?lat(s):lat)+o,[[-.05,.04],[-.05,.2],[.05,.2],[.05,.04]],s0,s1,{c:0x8a8078,r:.35,m:.7})}};
/* a track on the steel: timber ties on two plate girders, guard timbers outside the rails */
function chDeck(p,lat,s0,s1,o={}){const L=typeof lat==='function'?lat:()=>lat;const ST={c:o.c||0x77705f,r:.65,m:.35,mode:6};
  for(let a=s0;a<s1-1;a+=180){const b=Math.min(s1,a+180);const g=new GB();chRails(g,p,L,a,b,o.third??1);
    for(const e of[-1.02,1.02])chRib(g,p,s=>L(s)+e,[[-.09,-.02],[-.09,.1],[.09,.1],[.09,-.02]],a,b,{c:0x6e5c48,r:.9,mode:2});
    if(!o.noSteel)for(const e of[-.82,.82]){chRib(g,p,s=>L(s)+e,[[-.17,-1.18],[-.17,-1.12],[-.03,-1.12],[-.03,-.3],[-.17,-.3],[-.17,-.24]],a,b,ST);chRib(g,p,s=>L(s)+e,[[.17,-.24],[.17,-.3],[.03,-.3],[.03,-1.12],[.17,-1.12],[.17,-1.18]],a,b,ST);chRib(g,p,s=>L(s)+e,[[.17,-1.18],[-.17,-1.18]],a,b,ST)}
    let k=0;for(let s=a;s<b;s+=.66,k++){const F=chF(p,s,L(s)+(k%8===0?.35*(o.walk||0):0),-.14);g.box(k%8===0?3.4:2.7,.2,.24,{c:k%3?0x6a5743:0x5e4d3c,r:.92,mode:2,R:F.R,at:F.at})}
    addStatic(g.mesh())}}
/* the walkway of planks and its handrail beside a track */
const chWalk=(g,p,lat,s0,s1,rail=true)=>{const L=typeof lat==='function'?lat:()=>lat;chRib(g,p,L,[[-.4,-.02],[.4,-.02]],s0,s1,{c:0x7c6a54,r:.92,mode:2});if(rail){for(const y of[.55,1.05])chRib(g,p,s=>L(s)+.38,[[-.02,y],[.02,y+.05]],s0,s1,{c:0x8a8272,r:.6,m:.4});for(let s=s0;s<s1;s+=3){const F=chF(p,s,L(s)+.38,.5);g.box(.05,1.1,.05,{c:0x8a8272,r:.6,m:.4,R:F.R,at:F.at})}}};
/* cross girders and columns under the tracks: w(s) the deck's half width, legs at +-col(s) */
function chBents(p,s0,s1,w,col,o={}){const S={c:o.c||0x77705f,r:.65,m:.35,mode:6},g=new GB(),sp=o.sp||15,n=Math.max(1,Math.round((s1-s0)/sp));
  for(let k=0;k<=n;k++){const s=s0+(s1-s0)*k/n,F=chF(p,s,0,0),y=F.at[1]-1.18,W=w(s),C=col(s);if(F.at[1]<CH_G+3.4||(o.skip&&o.skip(F.at[0],F.at[2])))continue;const P=lp=>placeIn(F,lp);const G=y-.45-CH_G;
    g.box(2*W,.9,.36,{...S,R:F.R,at:P([0,-1.18-.2,0])});for(const e of[-.55,.15])g.box(2*W,.06,.5,{...S,R:F.R,at:P([0,-1.18-.2+(e>0?.45:-.45),0])});
    for(const x of C>7?[-C,-C*.36,C*.36,C]:[-C,C]){g.box(.12,G,.42,{...S,R:F.R,at:P([x,-1.63-G/2,0])});for(const z of[-.19,.19])g.box(.4,G,.05,{...S,R:F.R,at:P([x,-1.63-G/2,z])});g.box(.8,.7,.8,{c:0xa8a498,r:.9,mode:3,R:F.R,at:P([x,CH_G+.3-F.at[1],0])});
      for(const e of[-1,1])g.seg(P([x,-2.9,0]),P([x+e*1.1*(Math.abs(x+e*1.1)<W?1:0),-1.6,0]),.13,S)}}
  addStatic(g.mesh())}
/* everything the trains run on (in place of world.js buildTrackBed) */
function chBeds(){const p=CHC,LT=TR.L,loop0=CH_C.end;const c1=p.L-4;
  /* street level: ballast, from Kimball to the ramp, then the ramp and the structure */
  const iG=[];let sR=0;while(p.P[Math.round(sR/p.ds)][1]<CH_G+1.7)sR+=2;const gH=s=>chH(s),bed=(lat,a,b)=>{const g=new GB();chRails(g,p,lat,a,b,lat(b)>0?-1:1);chRib(g,p,lat,[[-2.3,-.7],[-1.5,-.17],[1.5,-.17],[2.3,-.7]],a,b,{c:0x7d776e,r:.95,mode:1});for(let s=a;s<b;s+=.66){const F=chF(p,s,lat(s),-.1);g.box(2.6,.14,.25,{c:0x5e4e3e,r:.9,mode:2,R:F.R,at:F.at})}addStatic(g.mesh())};
  const br0=315,br1=375;   // the river bridge (c)
  for(let a=0;a<sR;a+=150){const b=Math.min(sR,a+150);bed(gH,a,b);if(b>176)bed(s=>-chH(s),Math.max(176,a),b)}
  /* the ramp's sides: concrete walls */
  {const g=new GB();for(const e of[-1,1])chRib(g,p,s=>e*4.6,e<0?[[-.15,-7],[-.15,.3],[.15,.3],[.15,-7]]:[[-.15,-7],[-.15,.3],[.15,.3],[.15,-7]],sR-75,sR+30,{c:0xb4aea2,r:.9,mode:3});addStatic(g.mesh())}
  chDeck(p,s=>chH(s),sR,c1,{third:-1});chDeck(p,s=>-chH(s),sR,c1,{third:1});
  const w=s=>chH(s)+2.1;
  chBents(p,sR+32,c1-34,w,s=>p.P[clamp(Math.round(s/p.ds),0,p.N-1)][2]>-560?6.3:Math.max(2.9,chH(s)+.7),{skip:(x,z)=>(z>-150&&z<-80)||[...CH_NSN,...CH_EWN].length&&chOnStreet(x,z)});
  {const g=new GB();chWalk(g,p,s=>chH(s)+2.0,sR,CH_C.z(-1735));chWalk(g,p,s=>-chH(s)-2.0,sR,CH_C.z(-1735));chWalk(g,p,s=>chH(s)+2.0,CH_C.z(-960),c1-6);chWalk(g,p,s=>-chH(s)-2.0,CH_C.z(-960),c1-30);chRib(g,p,0,[[-.45,-.03],[.45,-.03]],sR,CH_C.z(-1735),{c:0x7c6a54,r:.92,mode:2});addStatic(g.mesh())}
  /* round the Loop: our track (the game's own) and the inner one, 4.2 m inside it */
  const a0=chLoopS0(),a1=chLoopS1();const t=chTrackPath(a0,a1);CH_C.loop=t;chDeck(t,0,0,t.L,{c:0x6f695c,third:-1});
  const IN=chPath(chRound([[2.1,2.1,27.9],[2.1,603.9,27.9],[397.9,603.9,27.9],[397.9,2.1,27.9]],5,true).map(([x,z])=>[x,CH_RAIL,z]),true);CH_C.inner=IN;chDeck(IN,0,0,IN.L,{c:0x6f695c,third:1});
  const mid=chPath(chRound([[0,0,30],[0,606,30],[400,606,30],[400,0,30]],5,true).map(([x,z])=>[x,CH_RAIL,z]),true);CH_C.mid=mid;
  chBents(mid,0,mid.L,()=>6.7,()=>6.3,{c:0x6f695c,sp:13.5,skip:(x,z)=>chCrossing(x,z)});
  {const g=new GB();chRib(g,mid,0,[[-.4,-.03],[.4,-.03]],0,mid.L,{c:0x7c6a54,r:.92,mode:2});chWalk(g,t,2.0,20,t.L-60);chWalk(g,IN,-2.0,0,IN.L,false);addStatic(g.mesh())}
  /* Tower 18: the rails across the corner of Lake and Wells, the stub west along Lake Street, the signal cabin on its legs */
  {const g=new GB();const q=[chPath([[30,CH_RAIL,-2.1],[-120,CH_RAIL,-2.1]].concat([])),chPath([[-120,CH_RAIL,2.1],[30,CH_RAIL,2.1]]),chPath([[-2.1,CH_RAIL,-34],[-2.1,CH_RAIL,-20]])];for(const u of q.slice(0,2))chDeck(u,0,0,u.L,{c:0x6f695c,third:0});const wst=chPath([[-28,CH_RAIL,0],[-120,CH_RAIL,0]]);chBents(wst,0,wst.L,()=>6.7,()=>6.3,{c:0x6f695c,sp:15});
    const o=[17,CH_RAIL,17];for(const x of[-2.2,2.2])for(const z of[-2.2,2.2])g.box(.35,CH_RAIL-CH_G+1.4,.35,{c:0x6f695c,r:.6,m:.4,at:[o[0]+x,(CH_RAIL+CH_G+1.4)/2,o[2]+z]});g.box(6.4,3.0,6.4,{c:0xe8e6de,r:.5,m:.2,at:[o[0],CH_RAIL+2.9,o[2]]});g.box(6.5,1.35,6.5,{c:0x1b252b,r:.08,m:.4,at:[o[0],CH_RAIL+3.3,o[2]]});for(let k=-3;k<=3;k++)for(const e of[-1,1]){g.box(.1,1.4,.08,{c:0xe8e6de,r:.5,at:[o[0]+k*1.07,CH_RAIL+3.3,o[2]+e*3.27]});g.box(.08,1.4,.1,{c:0xe8e6de,r:.5,at:[o[0]+e*3.27,CH_RAIL+3.3,o[2]+k*1.07]})}g.box(7.4,.3,7.4,{c:0x8d2f28,r:.6,at:[o[0],CH_RAIL+4.5,o[2]]});addStatic(g.mesh())}
  /* the main line's middle pair, the Red Line: from north of Belmont, through both stations, down the ramp into the subway */
  const red=e=>chPath(chRedPts(e));for(const e of[-1,1]){const r=red(e),a=r.P.findIndex(q=>q[1]<CH_RAIL-.02)*r.ds||r.L;const cut=r.P.findIndex(q=>q[1]<CH_G+1.6)*r.ds;chDeck(r,0,0,cut,{third:e});const g=new GB();chRails(g,r,0,cut,r.L-70,e);chRib(g,r,0,[[-2.0,-.2],[2.0,-.2]],cut,r.L-70,{c:0x7d776e,r:.95,mode:1});addStatic(g.mesh())}
  const n=chPath([[-387,CH_RAIL,-2240],[-387,CH_RAIL,-1795]]);chBents(n,0,n.L,()=>4.2,()=>2.9,{skip:chOnStreet});
  const m=chPath([[-387,CH_RAIL,-1795],[-387,CH_RAIL,-1725]]);chBents(m,0,m.L,()=>5,()=>4.4,{skip:chOnStreet});
  {const g=new GB(),C={c:0xb0aa9e,r:.9,mode:3};   // the ramp down between the brown tracks, and the mouth of the subway
    for(const e of[-1,1])g.box(.4,3.4,60,{...C,at:[-387+e*4.6,CH_G+1.2,-1085]});g.box(10.6,1.2,26,{...C,at:[-387,CH_G+5.2,-1042]});for(const e of[-1,1])g.box(1.2,6,26,{...C,at:[-387+e*4.7,CH_G+2.6,-1042]});g.box(8.4,4.8,.4,{c:0x060708,r:1,at:[-387,CH_G+2.2,-1034]});g.box(.5,4.7,24,{...C,at:[-387,CH_G+2.2,-1043]});addStatic(g.mesh())}}
const chRedPts=e=>{const o=[];const x=-387+e*2.1;for(let z=-2240;z<=-960;z+=6)o.push([x,z<-1185?CH_RAIL:Math.max(-3,lerp(CH_RAIL,CH_G+.1,(z+1185)/125)),z]);return o};
function chLoopS0(){let s=0;for(s=TR.L*.3;s<TR.L*.7;s+=TR.ds){const p=trackAt(s);if(p[2]>-8)return s}return s}
function chLoopS1(){let s=0;for(s=TR.L*.75;s>TR.L*.3;s-=TR.ds){const p=trackAt(s);if(p[2]>-30)return s}return s}

/* ---------- the streets beyond downtown: a block every 91.2 by 125 m, set so the L runs up the alleys ---------- */
const CH_NSN=[],CH_EWN=[];for(let k=-16;k<=8;k++)CH_NSN.push(-387+45.6+91.2*k);for(let k=-7;k<=11;k++)CH_EWN.push(-1780+62.5+125*k);
const chOnStreet=(x,z)=>CH_NSN.some(q=>Math.abs(q-x)<7.5)||CH_EWN.some(q=>Math.abs(q-z)<7.5);
const chCrossing=(x,z)=>(Math.abs(x)<9||Math.abs(x-400)<9)&&CH_EW.some(([q])=>q>10&&q<600&&Math.abs(q-z)<9)||(Math.abs(z)<9||Math.abs(z-606)<9)&&CH_NS.some(([q])=>q>10&&q<390&&Math.abs(q-x)<9);
const chNorth=(x,z)=>z<-330;                 // where the neighbourhoods' grid runs
const chNearLine=(x,z)=>{let b=1e9;const C=CHC.P;for(let k=0;k<C.length;k+=12)b=Math.min(b,(C[k][0]-x)**2+(C[k][2]-z)**2);return Math.sqrt(b)};
