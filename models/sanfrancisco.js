'use strict';
/* ---------- scene: San Francisco's Powell-Hyde cable car (Godot-only) ----------
   Real scale, on the real ground (sf_dem.js: USGS elevations). The streets north of Market St are the 50-vara grid,
   turned 9 degrees: in grid coordinates u runs east along the cross streets from Powell St and v runs north up Powell
   St from Ellis St. A block is 412.5 x 275 ft between the building lines and every street 68.75 ft wide, so the
   north-south streets are 146.7 m apart (Powell 0, Mason -146.7 ... Hyde -733.5) and the east-west ones 104.78 m
   (Ellis 0, O'Farrell 104.8 ... Jackson 1152.6 ... Lombard 1990.9 ... Beach 2514.9).
   The line is the real one, run as a loop: out from the Powell & Market turntable up Powell St over Nob Hill (the east
   track, cars keep right), left along Jackson St, right up Hyde St over Russian Hill and down to the turntable at Hyde
   & Beach by Aquatic Park; back down Hyde St (the west track), left along Washington St past the Cable Car Barn and
   right down Powell St to Market. At each end both tracks close in to one over the turntable: the car stops on it,
   everyone gets off, the turntable swings it round and it leaves on the other track. The track's centre line turns
   back on itself at the far edge of each turntable (`SF_TURN`, SITES.turns): a car never runs through that point,
   the game turns it there.
   No overhead: the cars grip a cable running in a slot between the rails (3 ft 6 in gauge, SC.gauge). */
const SFC=Math.cos(9*PI/180),SFS=Math.sin(9*PI/180);
const sw=(u,v)=>[u*SFC-v*SFS,-u*SFS-v*SFC];            // grid -> world x,z (x east, z south)
const sl=(x,z)=>[x*SFC-z*SFS,-x*SFS-z*SFC];            // world -> grid (the same matrix)
const SR=basis([SFC,0,-SFS],[0,1,0],[SFS,0,SFC]);      // local x along u, local z along -v (south)
const SRy=a=>mulR(SR,eul([0,a,0]));
const SF_BLK=104.78,SF_COL=146.7;
const SF={NS:[['Van Ness',-1173.6],['Polk',-1026.9],['Larkin',-880.2],['Hyde',-733.5],['Leavenworth',-586.8],['Jones',-440.1],['Taylor',-293.4],['Mason',-146.7],
    ['Powell',0],['Stockton',146.7],['Grant',293.4],['Kearny',440.1],['Montgomery',586.8],['Sansome',733.5],['Battery',880.2],['Front',1026.9]],
  EW:['Golden Gate','Turk','Eddy','Ellis',"O'Farrell",'Geary','Post','Sutter','Bush','Pine','California','Sacramento','Clay','Washington','Jackson','Pacific','Broadway',
    'Vallejo','Green','Union','Filbert','Greenwich','Lombard','Chestnut','Francisco','Bay','North Point','Beach'].map((n,k)=>[n,(k-3)*SF_BLK]),
  HW:10.48,KB:6.95,TO:1.7,R:14,
  P:0,H:-733.5,J:11*SF_BLK,W:10*SF_BLK,CA:7*SF_BLK,LO:19*SF_BLK,BE:24*SF_BLK,
  TP:[0,-95],TB:[-733.5,2545],TTR:4.6,STUB:4.4};
const sfV=n=>SF.EW.find(e=>e[0]===n)[1],sfU=n=>SF.NS.find(e=>e[0]===n)[1];
/* Market St: 120 ft wide, running north-east across the grid; the streets north of it end on it */
const SF_MKT={u0:0,v0:-125,d:[Math.sin(62*PI/180),Math.cos(62*PI/180)],hw:18.3};
const sfMkt=u=>SF_MKT.v0+(u-SF_MKT.u0)*SF_MKT.d[1]/SF_MKT.d[0];   // Market's centre line: v at u
const northOfMkt=(u,v,m=0)=>v>sfMkt(u)+(SF_MKT.hw+m)/SF_MKT.d[0];

/* ---------- the ground: the baked elevations, bilinear ---------- */
let SFH=null;
function sfDem(){if(SFH)return SFH;const b=atob(SF_DEM.b64),u8=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u8[k]=b.charCodeAt(k);SFH=new Int16Array(u8.buffer);return SFH}
function demH(x,z){const H=sfDem(),D=SF_DEM;const e=x,n=-z;const fi=(e-D.e0)/D.st,fj=(n-D.n0)/D.st;
  if(fi<0||fj<0||fi>D.ne-1||fj>D.nn-1){return fj>D.nn-1?-12:fi<0&&fj>(2900-D.n0)/D.st?-12:6}   // beyond: the bay to the north and north-west, the city otherwise
  const i=Math.min(D.ne-2,Math.floor(fi)),j=Math.min(D.nn-2,Math.floor(fj)),a=fi-i,c=fj-j;const k=j*D.ne+i;
  return((H[k]*(1-a)+H[k+1]*a)*(1-c)+(H[k+D.ne]*(1-a)+H[k+D.ne+1]*a)*c)/100}
/* street level at grid u,v; a few streets are levelled where the real ground has steps (the piers, the park) */
function sfRoad(u,v){const[x,z]=sw(u,v);return demH(x,z)}
const sfG=(u,v,dy=0)=>{const[x,z]=sw(u,v);return[x,sfRoad(u,v)+dy,z]};
const sfP=(u,v,y)=>{const[x,z]=sw(u,v);return[x,y,z]};
const sgvec=(du,dv)=>[du*SFC-dv*SFS,0,-du*SFS-dv*SFC];

/* ---------- the line ---------- */
function sfRoute(){const o=SF.TO,r=SF.R,{J,W,H}=SF;const[,vT]=SF.TP,[,vB]=SF.TB;const pts=[];
  const line=(a,b,st=3)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/st));for(let k=0;k<n;k++){const t=k/n;pts.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}};
  const arc=(cu,cv,a0,a1)=>{const n=Math.max(6,Math.round(Math.abs(a1-a0)*r/2));for(let k=0;k<n;k++){const a=lerp(a0,a1,k/n);pts.push([cu+Math.cos(a)*r,cv+Math.sin(a)*r])}};
  /* an S between two parallel tracks along v: from lateral a to b while v runs v0 -> v1 */
  const ess=(uc,a,b,v0,v1)=>{const n=Math.max(4,Math.round(Math.abs(v1-v0)/2));for(let k=0;k<n;k++){const t=k/n;const v=lerp(v0,v1,t);pts.push([uc+lerp(a,b,sstep(0,1,t)),v])}};
  const tipP=vT-SF.STUB,tipB=vB+SF.STUB;
  // out: from the far edge of the Powell & Market turntable, up Powell St's east track
  line([0,tipP],[0,vT+8],2);ess(0,0,o,vT+8,vT+24);line([o,vT+24],[o,J-r]);arc(o-r,J-r,0,PI/2);
  // left along Jackson St, right up Hyde St's east track, onto the one track over Beach St to the turntable
  line([o-r,J],[H+o+r,J]);arc(H+o+r,J+r,-PI/2,-PI);line([H+o,J+r],[H+o,vB-55]);ess(H,o,0,vB-55,vB-37);line([H,vB-37],[H,tipB],2);
  // back: Hyde St's west track, left along Washington St, right down Powell St's west track to the turntable
  line([H,tipB],[H,vB-37],2);ess(H,0,-o,vB-37,vB-55);line([H-o,vB-55],[H-o,W+r]);arc(H-o+r,W+r,PI,1.5*PI);line([H-o+r,W],[-o-r,W]);arc(-o-r,W-r,PI/2,0);
  line([-o,W-r],[-o,vT+24]);ess(0,-o,0,vT+24,vT+8);line([0,vT+8],[0,tipP],2);
  return pts}
/* where the line turns back (the far edge of each turntable) and the turntables' centres */
function sfTurns(){if(SITES.__sfT)return SITES.__sfT;const out=[];for(const[name,T,dir]of[['Powell & Market',SF.TP,-1],['Hyde & Beach',SF.TB,1]]){
    const tip=[T[0],T[1]+dir*SF.STUB];const[tx,tz]=sw(...tip);let best=1e18,bi=0;TR.P.forEach((p,k)=>{const d=(p[0]-tx)**2+(p[2]-tz)**2;if(d<best){best=d;bi=k}});
    const[cx,cz]=sw(...T);out.push({name,c:bi*TR.ds,C:[cx,sfRoad(...T),cz],T,dir,r:SF.TTR})}
  SITES.__sfT=out;return out}

function sceneSanFrancisco(){const G2=sfRoute();const pts=G2.map(([u,v])=>{const[x,z]=sw(u,v);return[x,sfRoad(u,v)-.12,z]});
  const o=SF.TO,{J,W,H}=SF;
  /* cable car stops: a sign on a pole at the kerb, the boarding area painted beside the track (people wait on the
     pavement to the right, cars keep right) */
  const stop=(name,u,v,x={})=>{const[px,pz]=sw(u,v);return Object.assign({name,at:[px,pz],len:platLen('sanfrancisco'),style:'cable',side:1,ph:.32,pl:[5.6,7.6,1.6],people0:10},x)};
  const stations=[stop('Powell & Market',o,-46,{people0:22}),stop('Union Square',o,268,{people0:16}),stop('Nob Hill',o,775),stop('Cable Car Museum',-205,J),
    stop('Hyde & Green',H+o,1620),stop('Lombard Street',H+o,2022,{people0:14}),stop("Fisherman's Wharf",H+o,2462,{term:true,people0:0}),
    stop('Hyde & Beach',H-o,2462,{people0:24}),stop('Hyde & Union',H-o,1706),stop('Washington & Jones',-411,W),stop('Powell & Clay',-o,972),
    stop('Powell & Post',-o,343,{people0:12}),stop('Market Street',-o,-38,{term:true,people0:0})];
  return{id:'sanfrancisco',closed:true,cell:10,margin:820,extra:[sw(1400,1100),sw(1350,-300),sw(-1500,3150),sw(400,3150)],
  flatW:3,water:0,water3:0x1d4656,wshallow:0x3f7680,grass:true,street:true,gauge:1.067,slot:true,amb:1.45,
  sky:{top:0x4a86d4,hor:0xd4e2ee,sun:[-.3,.74,.6],sunC:0xfff3e2,gnd:0x7a7a70,cloud:.5,exp:.86,fog:1/3600},
  g:{snowL:-999,sandL:1.2},tp:{grassA:0x4f6e34,grassB:0x77883e,dry:0x8f8a60,rock:0x8a8478,snow:0xffffff,sand:0xc9b88f,grav:0x8a8780},pts,
  paveF(x,z){const[u,v]=sl(x,z);return sfPark(u,v)?0:sfBeach(u,v)?0:.94},grassK(x,z){const[u,v]=sl(x,z);return sfPark(u,v)?1:0},
  nat(x,z){const[u,v]=sl(x,z);let h=demH(x,z)-.32;if(sfBeach(u,v))h=Math.min(h,lerp(2.2,-2.5,sstep(2560,2600,v)));if(sfPierZone(u,v))h=Math.min(h,-6);if(sfHall(u,v))h=sfRoad(30,-80)-6.5;return h},
  flags(){},
  stations,
  trees:{n:2600,t:[['round',.7],['bush',.3]],dens:(x,z,h)=>{const[u,v]=sl(x,z);if(h<1.2)return 0;return sfPark(u,v)?.9:0}},
  decorate(R){buildSanFrancisco(R)}}}
SCENES.sanfrancisco=sceneSanFrancisco;
/* parks and squares (grid rectangles u0,u1,v0,v1): Union Square, Huntington Park, Victorian Park at Hyde & Beach, the
   lawns of Aquatic Park, the Alice Marble courts' gardens, Washington Square */
const SF_PARKS=[[-283,-205,744,828],[-870,-744,2525,2575],[-1020,-870,2525,2560],[-866,-745,1896,1980],[10.5,136,1687,1771],[400,540,1760,1860]];
const sfPark=(u,v)=>SF_PARKS.some(([a,b,c,d])=>u>a&&u<b&&v>c&&v<d);
/* Aquatic Park's beach: the sand from Beach St's sea wall down to the water, Hyde St to Van Ness */
const sfPierZone=(u,v)=>v>2628&&u>-770&&u<700;   // north of the Jefferson St wharf the piers stand over the water
const sfHall=(u,v)=>u>12.5&&u<69.5&&v>-127&&v<-36.5;   // Hallidie Plaza, sunk below the street
const sfBeach=(u,v)=>u>-1150&&u<-760&&v>2560&&v<2640;

/* ---------- intersections, lights and the traffic lanes ----------
   Every street corner the line goes through. Where the line crosses a street on both its tracks (Powell and Hyde St)
   the car passes it twice a lap, out and back: one crossing (k) for each pass, sharing the lights. Downtown and on the
   busy cross streets of Russian Hill there are lights (`sig`); at the rest the cars give way to the cable car (no
   lights, the cars wait while it is coming through). The cross streets keep their real one-way directions. */
const SF_ONEWAY={'Ellis':-1,"O'Farrell":1,'Geary':-1,'Post':1,'Sutter':-1,'Bush':1,'Pine':-1,'Jackson':-1,'Washington':1,'Mason':0,'Taylor':0,'Jones':0,'Leavenworth':0};
const SF_SIG=['Ellis',"O'Farrell",'Geary','Post','Sutter','Bush','Pine','California','Broadway','Union','Bay','North Point'];
function sfXings(){if(SITES.__sfX)return SITES.__sfX;const KB=SF.KB,out=[];const cyc=48;
  // the intersections: [route street, cross street, grid centre]
  const L=[];for(const n of SF.EW.map(e=>e[0])){const v=sfV(n);if(v>=0&&v<SF.W-1)L.push(['Powell',n,[0,v]])}
  L.push(['Powell','Washington',[0,SF.W]],['Powell','Jackson',[0,SF.J]]);
  for(const n of['Mason','Taylor','Jones','Leavenworth']){L.push(['Jackson',n,[sfU(n),SF.J]],['Washington',n,[sfU(n),SF.W]])}
  L.push(['Hyde','Washington',[SF.H,SF.W]],['Hyde','Jackson',[SF.H,SF.J]]);for(const n of SF.EW.map(e=>e[0])){const v=sfV(n);if(v>SF.J+1)L.push(['Hyde',n,[SF.H,v]])}
  let gi=0;
  for(const[route,cross,c]of L){const sig=SF_SIG.includes(cross)&&(route==='Powell'||route==='Hyde');
    // the passes: runs of track points inside the box
    const inBox=k=>{const p=TR.P[k];const[u,v]=sl(p[0],p[2]);return Math.abs(u-c[0])<KB+.5&&Math.abs(v-c[1])<KB+.5};const runs=[];let a=-1;
    for(let k=0;k<TR.N;k++){if(inBox(k)){if(a<0)a=k}else if(a>=0){runs.push([a,k-1]);a=-1}}if(a>=0)runs.push([a,TR.N-1]);
    if(!runs.length)continue;const off=(gi++*17.3)%cyc;const grp=[];
    for(const[r0,r1]of runs){const s0=r0*TR.ds-2.5,s1=r1*TR.ds+2.5;
      // a pass that turns back on itself at a turntable (Beach St) is one pass each way, out and back
      grp.push({k:out.length,route,cross,c,sig,s0,s1,sc:(s0+s1)/2,stop:s0-2,off,cyc,i0:r0,i1:r1});out.push(grp[grp.length-1])}
    for(const x of grp)x.grp=grp.map(y=>y.k)}
  SITES.__sfX=out;return out}
/* is grid point q within d of the track inside pass x? */
function sfNearPass(x,q,d){for(let k=x.i0;k<=x.i1;k++){const p=TR.P[k];const[u,v]=sl(p[0],p[2]);if((u-q[0])**2+(v-q[1])**2<d*d)return true}return false}
function sfTraffic(){const X=sfXings();const KB=SF.KB,o=SF.TO;const lanes=[],heads=[];
  const byCross={};for(const x of X)(byCross[x.route+'|'+x.cross]=byCross[x.route+'|'+x.cross]||[]).push(x);
  const groups=Object.values(byCross);
  /* a lane: grid polyline g (every ~3 m); its stop lines at each intersection it goes through (`m` the route street's
     lights, `c` the cross street's, `n` none) and where it crosses the line's track */
  const mkLane=(a,b,kindAt)=>{const g=[];const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/3));for(let k=0;k<=n;k++)g.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)]);
    const cum=cumG(g);const d=[(b[0]-a[0])/L,(b[1]-a[1])/L];const xs=[];
    for(const grp of groups){const c=grp[0].c;
      // where the lane enters the intersection: the first point inside its box
      let ent=-1;for(let k=0;k<g.length;k++){if(Math.abs(g[k][0]-c[0])<KB+.3&&Math.abs(g[k][1]-c[1])<KB+.3){ent=k;break}}if(ent<0)continue;
      const kind=kindAt(grp[0]);if(!kind)continue;
      for(const x of grp){let b0=-1,b1=-1;g.forEach((q,k)=>{if(sfNearPass(x,q,2.9)){if(b0<0)b0=cum[k];b1=cum[k]}});
        if(b0<0&&x!==grp[0])continue;xs.push([x.k,Math.max(0,cum[ent]-2.5),x.sig?kind:'n',b0,b1])}}
    xs.sort((p,q)=>p[1]-q[1]);return{g,cum,xs,loop:false,join:null}};
  const isRoute=(x,street)=>x.route===street;
  /* the route streets' own lanes (cars keep right, beside the tracks); Powell St is closed to cars south of Ellis St */
  const LO=4.9;
  lanes.push(mkLane([LO,12],[LO,SF.J+160],x=>x.route==='Powell'?'m':null));
  lanes.push(mkLane([-LO,SF.J+160],[-LO,12],x=>x.route==='Powell'?'m':null));
  lanes.push(mkLane([SF.H+LO,SF.W-150],[SF.H+LO,SF.BE-12],x=>x.route==='Hyde'?'m':null));
  lanes.push(mkLane([SF.H-LO,SF.BE-12],[SF.H-LO,SF.W-150],x=>x.route==='Hyde'?'m':null));
  lanes.push(mkLane([250,SF.J+3.6],[-900,SF.J+3.6],x=>x.route==='Jackson'||x.cross==='Jackson'?'m':null));    // Jackson St, one way west
  lanes.push(mkLane([-900,SF.W-3.6],[250,SF.W-3.6],x=>x.route==='Washington'||x.cross==='Washington'?'m':null));// Washington St, one way east
  /* the cross streets: real one-way streets get two lanes, two-way ones one each way */
  const done=new Set();
  for(const grp of groups){const x=grp[0];const key=x.cross;if(done.has(key+'|'+x.route))continue;done.add(key+'|'+x.route);
    if(x.cross==='Washington'||x.cross==='Jackson')continue;   // (route streets themselves)
    const ew=x.route==='Powell'||x.route==='Hyde';             // the cross street runs east-west
    const ow=SF_ONEWAY[x.cross]??0;const c=x.c;
    const along=ew?[1,0]:[0,1];
    // the span: past every intersection of this cross street with the line, and 110 m beyond
    const cs=X.filter(y=>y.cross===x.cross&&(ew?(y.route==='Powell'||y.route==='Hyde'):(y.route==='Jackson'||y.route==='Washington'))).map(y=>ew?y.c[0]:y.c[1]);
    const lo=Math.min(...cs)-110,hi=Math.max(...cs)+110;const fix=ew?c[1]:c[0];
    const P=(t,lat)=>ew?[t,fix+lat]:[fix+lat,t];
    const dirs=ow?[ow]:[1,-1];
    for(const dr of dirs)for(const lat of ow?[1.9,5.0]:[3.3]){
      // keep right: heading +u the right is -v; heading +v the right is +u
      const lt=ew?-dr*lat:dr*lat;const a=dr>0?P(lo,lt):P(hi,lt),b=dr>0?P(hi,lt):P(lo,lt);
      lanes.push(mkLane(a,b,y=>y.cross===x.cross?'c':null))}}
  /* the lights: a pole at each corner, a head facing each way in */
  for(const x of X){if(!x.sig||x!==X.find(y=>y.grp.includes(x.k)&&y.k===x.grp[0]))continue;const c=x.c;const q=KB+1.0;
    const ew=x.route==='Powell'||x.route==='Hyde';
    const add=(pt,f,gp,y=3.2)=>{const[xx,zz]=sw(pt[0],pt[1]);const n=sgvec(f[0],f[1]);heads.push({k:x.k,g:gp,p:[xx,sfRoad(pt[0],pt[1])+y,zz],n:[n[0],n[2]],gu:pt,f})};
    // the route street's heads face along v (both ways), the cross street's along u
    if(ew){add([c[0]+q,c[1]-q],[0,-1],'m');add([c[0]-q,c[1]+q],[0,1],'m');add([c[0]-q,c[1]-q],[-1,0],'c',2.8);add([c[0]+q,c[1]+q],[1,0],'c',2.8)}
    else{add([c[0]+q,c[1]+q],[1,0],'m');add([c[0]-q,c[1]-q],[-1,0],'m');add([c[0]-q,c[1]+q],[0,1],'c',2.8);add([c[0]+q,c[1]-q],[0,-1],'c',2.8)}}
  const toW=L=>{const w=[];for(const q of L.g){const[xx,zz]=sw(q[0],q[1]);w.push(+xx.toFixed(2),+(sfRoad(q[0],q[1])+.02).toFixed(2),+zz.toFixed(2))}return w};
  const nm=x=>x.cross+(x.route==='Powell'||x.route==='Hyde'?' & '+x.route+' St':' & '+x.route+' St');
  SITES.traffic={cyc:48,green:[0,24],amber:[24,27],cgreen:[29,44],camber:[44,47],pitch:true,
    xings:X.map(x=>({name:x.route==='Powell'||x.route==='Hyde'?`${x.route} & ${x.cross}`:`${x.route} & ${x.cross}`,s0:+x.s0.toFixed(2),s1:+x.s1.toFixed(2),stop:+x.stop.toFixed(2),sc:+x.sc.toFixed(2),off:x.off,pseudo:!x.sig})),
    lanes:lanes.map(L=>({p:toW(L),loop:false,xs:L.xs,join:null})),
    heads:heads.map(h=>({k:h.k,g:h.g,p:h.p.map(v=>+v.toFixed(3)),n:h.n.map(v=>+v.toFixed(4))}))};
  const T=sfTurns();SITES.turns=T.map(t=>({name:t.name,c:+t.c.toFixed(2),C:t.C.map(v=>+v.toFixed(2)),r:t.r}));
  return{X,lanes,heads}}

/* ---------- geometry helpers in grid coordinates (as Melbourne's, on San Francisco's grid and ground) ---------- */
function sfPatch(g,u0,v0,u1,v1,dy,o,st=8,yf,want=[0,1,0]){const nu=Math.max(1,Math.ceil(Math.abs(u1-u0)/st)),nv=Math.max(1,Math.ceil(Math.abs(v1-v0)/st));const p=[],n=[],uv=[],i=[];
  for(let b=0;b<=nv;b++)for(let a=0;a<=nu;a++){const uu=lerp(u0,u1,a/nu),vv=lerp(v0,v1,b/nv);const[x,z]=sw(uu,vv);p.push(x,(yf?yf(uu,vv):sfRoad(uu,vv))+dy,z);n.push(...want);uv.push(uu/6,vv/6)}
  for(let b=0;b<nv;b++)for(let a=0;a<nu;a++){const k=b*(nu+1)+a;i.push(k,k+nu+1,k+1,k+1,k+nu+1,k+nu+2)}
  upFace(p,i,want);g.add({p,n,u:uv,i},o)}
function sfWall(g,a,b,y0,y1,out,o,st=8,abs=false){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/st));const p=[],nn=[],uv=[],i=[];const N=sgvec(out[0],out[1]);
  for(let k=0;k<=n;k++){const u=lerp(a[0],b[0],k/n),v=lerp(a[1],b[1],k/n);const[x,z]=sw(u,v);const h=abs?0:sfRoad(u,v);const t=k/n*L;
    p.push(x,h+y0,z,x,h+y1,z);nn.push(...N,...N);uv.push(t/3,y0/3,t/3,y1/3)}
  for(let k=0;k<n;k++){const q=k*2;i.push(q,q+2,q+1,q+1,q+2,q+3)}upFace(p,i,N);g.add({p,n:nn,u:uv,i},o)}
/* a flat strip from grid a to b, width w, dy above the street */
function sfStrip(g,a,b,w,dy,o,st=6){const d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d);if(L<.01)return;const n=[-d[1]/L*w/2,d[0]/L*w/2];const m=Math.max(1,Math.ceil(L/st));const p=[],nn=[],i=[];
  for(let k=0;k<=m;k++){const t=k/m,u=a[0]+d[0]*t,v=a[1]+d[1]*t;for(const s of[-1,1]){const uu=u+n[0]*s,vv=v+n[1]*s;const[x,z]=sw(uu,vv);p.push(x,sfRoad(uu,vv)+dy,z);nn.push(0,1,0)}}
  for(let k=0;k<m;k++){const q=k*2;i.push(q,q+2,q+1,q+1,q+2,q+3)}upFace(p,i,[0,1,0]);g.add({p,n:nn,i},o)}
/* a box on the ground (base at the lowest corner, sunk to the lowest ground under it), grid-aligned */
function sfBoxOn(g,u,v,su,sv,h,o,rot=0,lift=0){let y=1e9,yl=1e9;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1],[0,0]]){const r=sfRoad(u+a*su/2,v+b*sv/2);y=Math.min(y,r)}
  g.box(su,h+1.2,sv,Object.assign({R:rot?SRy(rot):SR,at:sfP(u,v,y+lift+(h-1.2)/2)},o));return y+lift}
const sBox=(g,u,v,y,su,sv,h,o,rot=0)=>g.box(su,h,sv,Object.assign({R:rot?SRy(rot):SR,at:sfP(u,v,y+h/2)},o));
const sCyl=(g,u,v,y,r0,r1,h,n,o)=>g.cyl(r0,r1,h,n,Object.assign({at:sfP(u,v,y+h/2)},o));
function sfFace(u,v,out,y0){const N=sgvec(out[0],out[1]);const X=cross3([0,1,0],N);const R=basis(X,[0,1,0],N);const[x,z]=sw(u,v);const o=[x,y0,z];
  return{R,o,X,N,P:(a,h,d)=>[o[0]+X[0]*a+N[0]*d,o[1]+h,o[2]+X[2]*a+N[2]*d],Ry:t=>mulR(R,eul([0,t,0]))}}

/* ---------- streets ---------- */
const SF_M={ROAD:{c:0x3b3d41,r:.9,mode:5},TRK:{c:0x6f6d68,r:.85,mode:3},FOOT:{c:0xa19e97,r:.85,mode:3},KERB:{c:0x7a7874,r:.8,mode:7},BRICK:{c:0x9a5a44,r:.88,mode:4},
  WL:{c:0xe9e7df,r:.55},YL:{c:0xe3bf2c,r:.55},RAIL:{c:0xc2c6cc,r:.22,m:.95},GRV:{c:0x18191a,r:.9},SLOT:{c:0x0e0f10,r:.9}};
/* the part of the city with its streets drawn in full (the rest is the terrain's paving, seen from afar) */
const SF_AREA={u0:-1180,u1:450,v0:-420,v1:SF.BE};
function sfStreets(){const rd=new GB(),fp=new GB(),mk=new GB();const{ROAD,FOOT,KERB,WL,YL,RAIL,GRV,SLOT}=SF_M;const KB=SF.KB,HW=SF.HW,A=SF_AREA;
  const NS=SF.NS.map(a=>a[1]).filter(u=>u>=A.u0-30&&u<=A.u1+30),EW=SF.EW.map(a=>a[1]);
  const land=(u,v)=>sfRoad(u,v)>.8;
  const vStart=u=>Math.max(A.v0,sfMkt(u)+SF_MKT.hw/SF_MKT.d[0]-2);
  /* the north-south streets whole (intersections included), the east-west ones between them, in pieces on dry land */
  for(const u of NS){const top=u===SF.H?SF.BE+40:u<SF.H-100?SF.BE+12:SF.BE+KB;const v0=vStart(u);for(let v=v0;v<top;v+=40){const v1=Math.min(top,v+40);if(land(u,(v+v1)/2))sfPatch(rd,u-KB,v,u+KB,v1,0,ROAD,7)}}
  for(const v of EW){if(v<A.v0-20)continue;for(let i=0;i+1<NS.length;i++){const a=NS[i]+KB,b=NS[i+1]-KB;if(!northOfMkt((a+b)/2,v,-4)||!land((a+b)/2,v))continue;if(v===SF.LO&&a>SF.H&&b<-580)continue;const ua=northOfMkt(a,v)?a:a;sfPatch(rd,ua,v-KB,b,v+KB,0,ROAD,8)}}
  /* Market St: a wide asphalt road past the foot of Powell St, the streetcar tracks down the middle, brick footpaths */
  {const d=SF_MKT.d,n=[-d[1],d[0]];const at=(t,lat)=>[SF_MKT.u0+d[0]*t+n[0]*lat,SF_MKT.v0+d[1]*t+n[1]*lat];
    const quadStrip=(g,t0,t1,l0,l1,dy,o)=>{const p=[],nn=[],i=[];const m=Math.ceil((t1-t0)/8);for(let k=0;k<=m;k++){const t=lerp(t0,t1,k/m);for(const l of[l0,l1]){const q=at(t,l);const[x,z]=sw(...q);p.push(x,sfRoad(...q)+dy,z);nn.push(0,1,0)}}
      for(let k=0;k<m;k++){const q=k*2;i.push(q,q+2,q+1,q+1,q+2,q+3)}upFace(p,i,[0,1,0]);g.add({p,n:nn,i},o)};
    quadStrip(rd,-520,620,-13.4,13.4,0,ROAD);for(const s of[-1,1]){quadStrip(fp,-520,620,s*13.4,s*18.5,.15,SF_M.BRICK)}
    for(const lat of[-1.75,1.75])for(const o of[-.7175,.7175])quadStrip(mk,-520,620,lat+o-.036,lat+o+.036,.035,RAIL);
    for(const s of[-1,1])quadStrip(mk,-520,620,s*13.4-.06,s*13.4+.06,.16,KERB)}
  /* footpaths round every block in the drawn area, with granite kerbs */
  const foot=(u0,v0,u1,v1)=>{if(!land((u0+u1)/2,(v0+v1)/2))return;sfPatch(fp,u0,v0,u1,v1,.15,FOOT,8)};
  for(let i=0;i+1<NS.length;i++)for(let j=0;j+1<EW.length;j++){const u0=NS[i]+KB,u1=NS[i+1]-KB,v0=EW[j]+KB,v1=EW[j+1]-KB;if(v1<A.v0)continue;
    if(!northOfMkt(u0,v1)&&!northOfMkt(u1,v1))continue;
    const w=HW-KB,cl=(a,b)=>[Math.max(a,vStart((u0+u1)/2)),b];
    // the four sides (the corners belong to the east-west sides)
    for(const[a,b]of[[v0,v0+w],[v1-w,v1]]){if(!northOfMkt((u0+u1)/2,a))continue;foot(u0,a,u1,b)}
    const[s0]=cl(v0+w,0);if(v1-w>s0){foot(u0,s0,u0+w,v1-w);foot(u1-w,s0,u1,v1-w)}
    for(const[a,b,o]of[[[u0,v0],[u1,v0],[0,-1]],[[u1,v0],[u1,v1],[1,0]],[[u1,v1],[u0,v1],[0,1]],[[u0,v1],[u0,v0],[-1,0]]]){const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      if(land(...m)&&northOfMkt(Math.min(a[0],b[0]),Math.min(a[1],b[1])))sfWall(fp,a,b,-.05,.15,o,KERB)}}
  /* the beach front: Beach St's north footpath and the sea wall west of Hyde St */
  /* the tracks the line doesn't run on: the California St line (both tracks, crossing Powell St at Nob Hill), the
     Powell-Mason line's tracks up Mason St from Jackson St and its one track down Mason to Washington St */
  const rails=(a,b,lat)=>{const d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d),n=[-d[1]/L,d[0]/L];const G=SC.gauge/2;
    const off=q=>[[a[0]+n[0]*q,a[1]+n[1]*q],[b[0]+n[0]*q,b[1]+n[1]*q]];
    sfStrip(mk,...off(lat),2.3,.028,SF_M.TRK);
    for(const o of[-G,G]){sfStrip(mk,...off(lat+o),.072,.035,RAIL);sfStrip(mk,...off(lat+o+(o>0?-.06:.06)),.04,.033,GRV)}
    for(const o of[-.03,.03])sfStrip(mk,...off(lat+o),.05,.034,RAIL);sfStrip(mk,...off(lat),.018,.036,SLOT)};
  for(const lat of[-1.7,1.7]){rails([-1250,SF.CA],[-10,SF.CA],lat);rails([10,SF.CA],[1000,SF.CA],lat)}
  const MS=sfU('Mason');for(const lat of[-1.7,1.7])rails([MS,SF.J+10],[MS,1800],lat);rails([MS,SF.W+10],[MS,SF.J-10],-1.7);
  /* the line's own track: the light concrete band it is laid in (the rails themselves are SC.street's track bed) */
  {const cnt=TR.N+1;ribSharp(mk,[[-1.25,.146],[1.25,.146]],0,cnt,SF_M.TRK)}
  /* stop lines and the crosswalks: two white lines across each way in at the lights, a ladder of bars on Powell St */
  for(const x of sfXings()){if(x.k!==x.grp[0])continue;const c=x.c;const ew=x.route==='Powell'||x.route==='Hyde';
    const P=(a,b)=>ew?[c[0]+b,c[1]+a]:[c[0]+a,c[1]+b];   // a along the route street, b across
    for(const s of[-1,1]){if(x.sig&&x.route==='Powell'){for(let b=-KB+.6;b<KB-.4;b+=1.2)sfStrip(mk,P(s*(KB+.6),b),P(s*(KB+3.4),b),.55,.03,WL)}
      else for(const a of[KB+.5,KB+3.5])sfStrip(mk,P(s*a,-KB+.3),P(s*a,KB-.3),.3,.03,WL);
      if(x.sig)sfStrip(mk,P(s*(KB+4.4),s>0?-KB+.3:.2),P(s*(KB+4.4),s>0?-.2:KB-.3),.45,.03,WL)}
    // the cross street's crosswalks
    for(const s of[-1,1])for(const b of[KB+.5,KB+3.5])sfStrip(mk,P(-KB+.3,s*b),P(KB-.3,s*b),.3,.03,WL)}
  /* "CABLE CAR" and the double yellow down the middle of the two-way cross streets */
  for(const[n,v]of SF.EW){if(v<0||SF_ONEWAY[n]!==undefined)continue;for(let i=0;i+1<NS.length;i++){const a=NS[i]+KB+5,b=NS[i+1]-KB-5;if(!land((a+b)/2,v))continue;for(const o of[-.12,.12])sfStrip(mk,[a,v+o],[b,v+o],.1,.03,YL)}}
  addStatic(rd.mesh({cast:false}));addStatic(fp.mesh({cast:false}));addStatic(mk.mesh({cast:false}))}

/* ---------- the turntables: a timber deck flush with the street in a steel ring, rails across it, set in brick ---------- */
function sfTurntables(){const g=new GB();for(const t of sfTurns()){const[u,v]=t.T;const y=sfRoad(u,v)+.03;const C=sfP(u,v,y);const r=t.r;
    g.add(cylP(r+2.2,r+2.2,.16,48),{...SF_M.BRICK,at:[C[0],y-.06,C[2]]});
    g.add(torP(r+.08,.09,64,6),{c:0x5d6066,m:.7,r:.4,s:[1,.4,1],at:[C[0],y+.02,C[2]]});g.add(cylP(r,r,.12,48),{c:0x6a5440,r:.88,mode:2,R:SRy(PI/2),at:[C[0],y-.02,C[2]]});
    // the deck's planks run across the rails; the rails and the cable slot over the deck
    for(const o of[-SC.gauge/2,SC.gauge/2])g.box(.072,.06,2*r-.2,{...SF_M.RAIL,R:SR,at:[C[0]+SR[0]*o,y+.03,C[2]+SR[2]*o]});
    g.box(.03,.02,2*r-.4,{...SF_M.SLOT,R:SR,at:[C[0],y+.045,C[2]]});
    for(const a of[0,PI/2,PI,1.5*PI])g.box(.5,.03,.5,{c:0x55585c,m:.7,r:.4,R:SRy(a),at:add3(C,[Math.cos(a)*(r-.5),.04,Math.sin(a)*(r-.5)])});
    g.add(cylP(.45,.45,.06,16),{c:0x55585c,m:.7,r:.4,at:[C[0],y+.04,C[2]]});
    occupied.push([C[0],C[2],r+2])}
  addStatic(g.mesh({cast:false}))}

/* ---------- signs and shop names ---------- */
const SF_SHOPS=['CAFE','BOOKS','DELI','SOURDOUGH','CHOCOLATES','GIFTS','DIM SUM','BAR','SHOES','BANK','CAMERAS','FLORIST','NOODLES','PIZZA','JEWELERS','HATS','ESPRESSO',
  'RECORDS','BAKERY','OUTFITTERS','OPTICIAN','SOUVENIRS','BISTRO','SUSHI','HOTEL','TAILOR','PHARMACY','BARBER','GROCERY','WINE','TACOS','DINER','LAUNDRY','LIQUORS','MARKET','ART GALLERY'];
let SF_ATL=null;
function sfAtlas(){if(SF_ATL)return SF_ATL;const reg={};const BG=['#1f3b2c','#6a1e22','#1c2a44','#e8dcc0','#222222','#7a5a1e','#2c4c5a','#f2f0ea','#8a1a1a','#0f4a5a'];
  const txt=(t,bg,fg,font,bd)=>(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;let fs=parseInt(font);x.font=font;while(x.measureText(t).width>w-24&&fs>12){fs-=2;x.font=font.replace(/\d+px/,fs+'px')}
    x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h/2+2);if(bd){x.strokeStyle=bd;x.lineWidth=3;x.strokeRect(5,5,w-10,h-10)}};
  SF_SHOPS.forEach((n,k)=>{const bg=BG[k%BG.length],light=bg==='#e8dcc0'||bg==='#f2f0ea';reg['s'+k]=[320,56,txt(n,bg,light?'#2a2a2a':(k%3?'#f1e3b5':'#ffffff'),`700 ${k%2?34:30}px ${k%2?'Georgia, serif':'Arial, sans-serif'}`,light?'#555':'#c9a75a')]});
  /* the cable car stop sign: white, a maroon border, the little car and the words */
  reg.stop=[256,320,(x,w,h)=>{x.fillStyle='#f4f1ea';x.fillRect(0,0,w,h);x.strokeStyle='#6d1f1a';x.lineWidth=12;x.strokeRect(8,8,w-16,h-16);x.fillStyle='#6d1f1a';
    x.fillRect(48,70,160,64);x.fillRect(38,62,180,12);x.fillStyle='#f4f1ea';for(let k=0;k<4;k++)x.fillRect(58+k*38,80,26,28);x.fillStyle='#6d1f1a';x.beginPath();x.arc(80,142,11,0,7);x.arc(176,142,11,0,7);x.fill();
    x.fillRect(126,30,4,34);x.font='700 46px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('CABLE',w/2,196);x.fillText('CAR STOP',w/2,250)}];
  reg.street=[256,48,(x,w,h)=>{x.fillStyle='#1f6b3a';x.fillRect(0,0,w,h)}];
  reg.flood=[512,64,txt('FLOOD BUILDING','#d9cfb8','#4a3c28','700 34px Georgia, serif')];
  reg.stfrancis=[512,96,txt('THE WESTIN ST. FRANCIS','#2b2620','#e8d29a','700 40px Georgia, serif')];
  reg.drake=[512,128,(x,w,h)=>{x.fillStyle='#121212';x.fillRect(0,0,w,h);x.fillStyle='#ff4a3a';x.font='700 56px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('Sir Francis',w/2,40);x.fillText('DRAKE',w/2,96)}];
  reg.fairmont=[512,64,txt('THE FAIRMONT','#efe6d2','#3c3424','700 38px Georgia, serif')];
  reg.mark=[512,64,txt('MARK HOPKINS','#d8cfbf','#3a2a1a','700 36px Georgia, serif')];
  reg.barn=[1024,96,txt('CABLE CAR BARN & MUSEUM','#efe7cf','#6d1f1a','700 66px Georgia, serif')];
  reg.muni=[512,96,txt('SAN FRANCISCO MUNICIPAL RAILWAY','#6d1f1a','#f1e3b5','700 30px Georgia, serif')];
  reg.ghir=[1024,128,txt('GHIRARDELLI','#00000000','#f6f2e6','700 110px Georgia, serif')];
  reg.ghirn=[1024,128,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#ff5a3c';x.font='700 110px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('GHIRARDELLI',w/2,h/2+4)}];
  reg.bv=[512,96,txt('THE BUENA VISTA','#1c3a2a','#f2e6c0','700 44px Georgia, serif','#c9a75a')];
  reg.wharf=[512,512,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#1d3f76';x.beginPath();x.arc(256,256,240,0,7);x.fill();x.fillStyle='#f6f0e0';x.beginPath();x.arc(256,256,200,0,7);x.fill();
    x.fillStyle='#c8432a';x.beginPath();x.ellipse(256,270,110,70,0,0,7);x.fill();for(const s of[-1,1]){x.beginPath();x.ellipse(256+s*150,200,46,26,s*.6,0,7);x.fill();x.fillRect(256+s*100-8,215,16,40)}
    x.fillStyle='#1d3f76';x.font='700 44px Georgia, serif';x.textAlign='center';x.fillText("FISHERMAN'S",256,110);x.fillText('WHARF',256,400);x.font='700 30px Georgia, serif';x.fillText('OF SAN FRANCISCO',256,445)}];
  reg.maritime=[512,64,txt('MARITIME MUSEUM','#f2f0ea','#2a4a6a','700 34px Arial, sans-serif')];
  reg.cannery=[512,64,txt('THE CANNERY','#8a3b2a','#f1e3b5','700 38px Georgia, serif')];
  reg.macys=[256,64,txt("macy's",'#d8d2c8','#c8102e','700 48px Georgia, serif')];
  reg.china=[256,64,txt('JADE GARDEN','#b0201a','#f6d24a','700 34px Georgia, serif')];
  reg.chinab=[256,64,txt('GOLDEN DRAGON','#1a5a2a','#f6d24a','700 30px Georgia, serif')];
  reg.bart=[256,64,txt('BART · MUNI','#0a2a5a','#ffffff','700 36px Arial, sans-serif')];
  reg.coit=[64,64,(x,w,h)=>{x.fillStyle='#eeeae0';x.fillRect(0,0,w,h)}];
  SF_ATL=atlas(reg);return SF_ATL}

/* ---------- cable car stops: the sign on a pole at the kerb (a yellow band round the pole), the stop's name under it,
   now and then a bench; a white line on the road marks where the car stops ---------- */
function buildCableStop(st,i0,n){const g=new GB(),sg=new GB();const A=sfAtlas();const ph=st.ph;
  const k=idx(i0+n-3);const F=fr(k,5.5,ph);
  g.cyl(.045,.045,3.1,8,{c:0x7d8288,r:.4,m:.7,R:F.R,at:placeIn(F,[0,1.55,0])});g.cyl(.05,.05,.35,8,{c:0xf2c21b,r:.5,R:F.R,at:placeIn(F,[0,1.9,0])});
  for(const s of[-1,1])decal(sg,placeIn(F,[0,2.62,s*.03]),sc3([F.R[0],F.R[1],F.R[2]],s),[0,1,0],.42,.52,A.R.stop);g.box(.44,.54,.05,{c:0xf4f1ea,r:.5,R:F.R,at:placeIn(F,[0,2.62,0])});
  const tex=textTex(512,80,(x,w,h)=>{x.fillStyle='#6d1f1a';x.fillRect(0,0,w,h);x.fillStyle='#f4ead2';let fs=44;x.font=`700 ${fs}px Arial, sans-serif`;while(x.measureText(st.name).width>w-24&&fs>18){fs-=2;x.font=`700 ${fs}px Arial, sans-serif`}
    x.textAlign='center';x.textBaseline='middle';x.fillText(st.name,w/2,h/2+2)});
  const nm=new GB();for(const s of[-1,1])nm.box(.9,.15,.02,{c:[1,1,1],r:.5,R:mulR(F.R,eul([0,s>0?0:PI,0])),at:placeIn(F,[0,2.25,s*.03])});addStatic(nm.mesh({tex,cast:false}));
  if(st.people0>12){const Fb=fr(idx(i0+Math.round(n*.45)),7.6,ph);g.box(.45,.06,2.4,{c:0x2f4a3a,r:.6,m:.3,R:Fb.R,at:placeIn(Fb,[0,.46,0])});for(const z of[-1,1])g.box(.4,.46,.06,{c:0x2b2d2f,r:.5,m:.5,R:Fb.R,at:placeIn(Fb,[0,.23,z])})}
  // the car's stopping place: white lines across the boarding side, short of the stop's end
  const Fs=fr(idx(i0+n-1),2.6,.155);g.box(2.4,.01,.22,{c:0xe9e7df,r:.6,R:Fs.R,at:Fs.at});
  addStatic(g.mesh());addStatic(sg.mesh({tex:A.tex,cast:false}));occupied.push([F.at[0],F.at[2],.8])}

/* ---------- buildings ----------
   San Francisco's street fronts: on the hills, rows of Victorian and Edwardian houses and flats, wood-sided or
   stuccoed and painted, each with its bay windows over a garage and a flight of steps to the door, a bracketed
   cornice or a gabled front, stepping up and down the slopes; 1920s apartment blocks with fire escapes and bays;
   downtown, Beaux-Arts commercial buildings and hotels in light stone and terracotta over shopfronts with awnings,
   blade signs; Chinatown's painted brick with balconies, tiled eaves and lanterns; glass and concrete towers.
   A lot: A the grid point where it starts on the building line, D along the frontage, O out to the street, W wide,
   Dp deep. */
const SF_GL={c:0x1d2832,r:.07,m:.55},SF_GLB={c:0x2c4250,r:.06,m:.6};
const SF_PAINT=[0xe8d6b0,0xb8cfd8,0xd8b8c8,0xc8d8b0,0xf0e0c8,0x9ab8c8,0xe8c8a0,0xd0c0e0,0xf2efe6,0xc9b48c,0x8fb0a0,0xe0b090,0xa8b8d0,0xf0d890,0xd8a8a0,0x9a8aa8,0x6f8f8a];
const SF_STUC=[0xe8e0cc,0xf2ece0,0xd8ccb0,0xe6dccb,0xcfc6b4,0xf4efe4,0xe2d2b8,0xd6d2c6];
const SF_STONE=[0xe3d6b8,0xd9cdb2,0xcfc4ac,0xe8e0cc,0xc9b89a,0xd4c8b0,0xbfb3a0];
function sfLot(g,sg,A,D,O,W,Dp,kind,R,o={}){const cu=A[0]+D[0]*W/2,cv=A[1]+D[1]*W/2;const B=[A[0]+D[0]*W,A[1]+D[1]*W];
  const rA=sfRoad(A[0],A[1]),rB=sfRoad(B[0],B[1]);const y0=Math.max(rA,rB)+.15;const F=sfFace(cu,cv,O,y0);const P=F.P,RF=F.R;
  const box=(w,h,d,a,y,dd,oo,gg=g)=>gg.box(w,h,d,Object.assign({R:RF,at:P(a,y,dd)},oo));
  const quad=(w,h,a,y,dd,oo,gg=g)=>gg.add(quadP(w,h),Object.assign({R:RF,at:P(a,y,dd)},oo));
  const lo=Math.min(rA,rB,sfRoad(cu-O[0]*Dp,cv-O[1]*Dp))+.15-y0-1.2;   // down to the lowest ground under it
  const body=(h,oo,w=W,d=Dp,dd=-Dp/2)=>box(w,h-lo,d,0,(h+lo)/2,dd,oo);
  const pick=a=>a[R()*a.length|0];const gAt=a=>{const t=(a+W/2)/W;return sfRoad(lerp(A[0],B[0],t),lerp(A[1],B[1],t))+.15-y0};   // the footpath's level at a, from the lot's base
  const sign=(a,y,w,h)=>{if(sg){const k=R()*SF_SHOPS.length|0;decal(sg,P(a,y,.07),F.X,[0,1,0],w,h,sfAtlas().R['s'+k])}};
  if(kind==='vict'||kind==='edw'){const nF=o.floors||(kind==='edw'?3:2+(R()<.4?1:0)),gh=2.9,fh=3.4,H=gh+nF*fh;const col=pick(SF_PAINT),trim=R()<.7?0xf6f3ea:pick(SF_PAINT);
    const wood=kind==='vict'&&R()<.7;body(H,{c:col,r:.85,mode:wood?2:3});
    box(W+.02,Math.max(.2,-lo+.4),.06,0,(lo+.4)/2,.02,{c:0x8a8580,r:.9,mode:3});   // the stuccoed foundation where the street falls away
    // the garage at the low end, the door and its steps at the other
    const lowA=rA<rB;const ga=(lowA?-1:1)*(W/2-1.6),gy=gAt(ga);quad(2.5,2.3,ga,gy+1.15,.03,{c:pick([0xf2efe6,0x5a4a3a,0x2f3e4a,0x8a2a22,0x3a4a3a]),r:.6,mode:2});box(2.8,.18,.12,ga,gy+2.4,.05,{c:trim,r:.7});
    const da=-ga*.78,dy=gAt(da);const ns=5,yd=dy+ns*.2;quad(1.0,2.2,da,yd+1.1,.04,{c:pick([0x5a2a1a,0x1f2a3a,0x3a2a1a,0x2c4a3a]),r:.5,mode:2});box(1.5,.25,.5,da,yd+2.4,.2,{c:trim,r:.7});
    // a solid stoop of five steps out onto the footpath, a low wall each side
    for(let k=0;k<ns;k++){const h0=dy-.3,h1=dy+(k+1)*.2,dp=1.35-k*.25;box(1.3,h1-h0,dp,da,(h0+h1)/2,dp/2,{c:0x9a958c,r:.85,mode:3})}
    for(const s2 of[-1,1])box(.14,.9,1.35,da+s2*.72,dy+.45+.25,.68,{c:trim,r:.7});
    // the bay: three sides (the angled ones on the old houses, square on Edwardian flats) on every floor above the garage
    const ba=-da*.6,bw=kind==='edw'?2.6:2.2,bp=.85,ang=kind==='edw'?0:PI/4;
    for(let f=0;f<nF;f++){const yb=gh+f*fh,yc=yb+fh/2+.15;
      box(bw,fh,bp,ba,yb+fh/2,bp/2,{c:col,r:.85,mode:wood?2:3});quad(bw-.7,1.9,ba,yc,bp+.01,SF_GL);box(bw-.5,.12,.12,ba,yc-1.0,bp+.05,{c:trim,r:.7});
      for(const s of[-1,1]){const Rs=mulR(RF,eul([0,-s*(PI/2-ang),0]));const sa=ba+s*(bw/2+.02);
        if(ang){g.box(.08,fh,bp*1.41,{c:col,r:.85,R:mulR(RF,eul([0,s*ang,0])),at:P(sa-s*bp*.5,yb+fh/2,bp/2)});g.add(quadP(.6,1.7),Object.assign({R:mulR(RF,eul([0,s*ang,0])),at:P(sa-s*bp*.5+s*.05,yc,bp/2+.03)},SF_GL))}
        else quad(.5,1.7,sa+s*0,yc,bp/2+.02,SF_GL)}
      for(const s of[-1,1])box(.12,fh,.12,ba+s*(bw/2-.05),yb+fh/2,bp+.02,{c:trim,r:.7});
      box(bw+.3,.18,bp+.2,ba,yb+fh,bp/2,{c:trim,r:.7});
      // a flat window over the door
      quad(1.0,1.9,da,yc,.02,SF_GL);box(1.3,2.25,.06,da,yc,.01,{c:trim,r:.7});box(1.4,.25,.14,da,yc+1.15,.06,{c:trim,r:.7})}
    // the cornice with its brackets, or a gabled front (Queen Anne), now and then a little turret
    box(W+.3,.55,.6,0,H+.1,.25,{c:trim,r:.75});for(let a=-W/2+.4;a<=W/2;a+=1.2)box(.16,.5,.4,a,H-.35,.2,{c:trim,r:.75});
    if(kind==='vict'&&R()<.35){g.add(roofP(),{c:trim,r:.8,s:[W*.5,1.8,.4],R:RF,at:P(0,H+.35,.1)});g.add(roofP(),{c:0x4a4846,r:.8,s:[W*.5,1.8,Dp*.5],R:RF,at:P(0,H+.3,-Dp*.5)})}
    else box(W,1.0,.25,0,H+.85,.0,{c:col,r:.85,mode:3});
    return H}
  if(kind==='apt'){const nF=o.floors||4+(R()*5|0),gh=3.6,fh=3.05,H=gh+nF*fh;const col=pick(SF_STUC);
    body(H,{c:col,r:.72,mode:9});box(W+.02,gh,.06,0,gh/2,.02,{c:lerp3hex(col,0x8a8278,.35),r:.8,mode:3});
    quad(1.8,2.6,0,1.4,.05,{c:0x3a2a1a,r:.4,mode:2});box(2.6,.15,1.4,0,2.9,.7,{c:0x2a2c2e,r:.5,m:.3});
    if(R()<.4)sign(-W/2+2.5,2.2,Math.min(3.6,W/2-1.5),.4);
    // bays up the front, the fire escape between them
    const nb=W>14?2:1;for(let b=0;b<nb;b++){const a=nb===1?W*.18:(b?1:-1)*W*.28;box(2.8,H-gh-.4,.8,a,gh+(H-gh-.4)/2,.4,{c:col,r:.72,mode:9})}
    if(R()<.7){const a=nb===1?-W*.25:0;for(let f=1;f<=nF;f++){const yb=gh+(f-1)*fh+.1;box(2.6,.06,1.0,a,yb,.5,{c:0x1c1d1f,r:.6,m:.5});box(2.6,.9,.04,a,yb+.45,1.0,{c:0x1c1d1f,r:.6,m:.5,s:[1,1,1]});
        if(f<nF)g.tube(P(a-1.0,yb,.75),P(a+1.0,yb+fh,.75),.03,.03,{c:0x1c1d1f,m:.5,r:.6},4)}}
    box(W+.4,.5,.55,0,H+.1,.22,{c:0xf2ede0,r:.75,mode:7});box(W,1.0,.25,0,H+.7,.0,{c:col,r:.8,mode:3});
    return H}
  if(kind==='com'||kind==='hotel'){const nF=o.floors||6+(R()*8|0),gh=5.0,fh=3.7,H=gh+nF*fh;const col=pick(SF_STONE);
    body(H,{c:col,r:.55,mode:9});quad(W-.8,3.6,0,2.2,.03,SF_GL);box(W+.02,gh,.08,0,gh/2,.02,{c:lerp3hex(col,0x6a6258,.3),r:.75,mode:7});quad(W-.8,3.4,0,2.1,.07,SF_GL);
    for(let a=-W/2+.4;a<W/2;a+=Math.max(3,W/Math.round(W/5)))box(.5,gh,.18,a,gh/2,.1,{c:lerp3hex(col,0x6a6258,.3),r:.75,mode:7});
    if(R()<.7){const ac=pick([0x7a1f1a,0x1f3a5a,0x2a4a2a,0x1a1a1a,0x6a4a1a]);g.add(roofP(),{c:ac,r:.6,s:[W/2-.3,.5,.5],R:mulR(RF,eul([-.45,0,0])),at:P(0,3.65,.95)});}
    sign(0,4.4,Math.min(W-1.5,4.8),.45);
    box(W+.6,.7,.9,0,H-.2,.35,{c:0xf2ede0,r:.7,mode:7});box(W+.2,.25,.4,0,gh+.15,.15,{c:0xf2ede0,r:.7,mode:7});box(W,1.4,.3,0,H+.7,0,{c:col,r:.7,mode:3});
    if(kind==='hotel'||R()<.15){const a=-W/2+1.2;box(.25,Math.min(9,H-7),1.3,a,gh+1+Math.min(9,H-7)/2,.75,{c:0x7a1f1a,r:.4,e:.15});
      const tex=sfAtlas();decal(sg,P(a+.13,gh+1+Math.min(9,H-7)/2,.75),[F.N[0],0,F.N[2]],[0,1,0],1.1,.25,tex.R['s24'])}
    return H}
  if(kind==='china'){const nF=o.floors||3+(R()*3|0),gh=4.2,fh=3.3,H=gh+nF*fh;const col=pick([0xc9b89a,0xe8dcc0,0x9a4a32,0xd8c8a8,0xb8a890,0xe6d6b6]);
    body(H,{c:col,r:.72,mode:9});quad(W-.6,3.2,0,1.9,.03,SF_GL);
    if(sg){decal(sg,P(0,3.75,.08),F.X,[0,1,0],Math.min(W-1,4),.9,sfAtlas().R[R()<.5?'china':'chinab'])}
    for(let f=1;f<nF;f++){const yb=gh+f*fh;box(W-1,.12,.9,0,yb,.45,{c:0x6a6a6a,r:.8});box(W-1,.8,.05,0,yb+.45,.9,{c:pick([0x2a6a3a,0x8a1a1a]),r:.5,m:.3})}
    g.add(roofP(),{c:0x2f7a4a,r:.5,s:[W/2+.4,.9,1.0],R:RF,at:P(0,H-.2,.2)});box(W,.5,.4,0,H-.6,.2,{c:0x9a1a1a,r:.5});
    for(let a=-W/2+1;a<W/2;a+=2.2)g.sph(.22,{c:0xd8281a,r:.5,e:.4,at:P(a,gh-.3,1.2)},10,8);
    return H}
  if(kind==='modern'||kind==='tower'){const H=o.h||(kind==='tower'?40+R()*50:14+R()*20);const col=pick([0xa8a49c,0xbdb8ae,0x8f969c,0xc9c2b4,0x9aa0a4,0xd8d4ca,0x7f8a90]);
    body(H,{c:col,r:kind==='tower'?.45:.5,m:.1,mode:9});box(W+.1,4.0,.1,0,2.0,.05,SF_GL);box(W+.4,.6,Dp+.4,0,H+.3,-Dp/2,{c:0x8a8f94,r:.6});
    if(R()<.6)box(W*.35,3,Dp*.3,(R()-.5)*W*.3,H+1.5,-Dp*.5,{c:0x9aa0a6,r:.6,mode:6});return H}
  return 0}
/* a colour part way to another (hex in, hex out) */
function lerp3hex(a,b,t){const A=[(a>>16)&255,(a>>8)&255,a&255],B=[(b>>16)&255,(b>>8)&255,b&255];return(Math.round(lerp(A[0],B[0],t))<<16)|(Math.round(lerp(A[1],B[1],t))<<8)|Math.round(lerp(A[2],B[2],t))}

/* places the landmarks take (grid rectangles u0,u1,v0,v1): the street fronts and the block fill keep clear of them */
const SF_RES=[[10.5,136,220,304],[10.5,75,-140,-30],[-70,-10.5,-110,-10.5],[-136,-10.5,220,304],[-50,-10.5,428,474],[10.5,136,115,199],[157,225,325,400],
  [-136,-10.5,744,828],[-283,-157,640,723],[-210,-157,744,828],[-283,-205,744,828],[-430,-303,744,828],[157,280,744,828],[-232,-157,1058,1142],
  [-723,-597,1975,2007],[-866,-745,1896,1980],[30,90,1782,1850],[-723,-692,2478,2504],[-1016,-890,2420,2504],[-577,-450,2525,2600],[-760,-705,2560,2990],[-1080,-960,2526,2575],
  [-1180,-744,2504,2700],[10.5,136,1687,1771],[400,540,1760,1860],[-723,-640,2525,2600]];
const sfFree=(u0,u1,v0,v1)=>{const a=Math.min(u0,u1),b=Math.max(u0,u1),c=Math.min(v0,v1),d=Math.max(v0,v1);return!SF_RES.some(r=>a<r[1]&&b>r[0]&&c<r[3]&&d>r[2])};
/* what stands where */
function sfZone(u,v){
  if(v>2290)return{mix:[['apt',.35],['com',.2],['edw',.3],['modern',.15]],w:[9,22],dp:24,h:[8,22]};
  if(v<480&&u>-160&&u<460)return{mix:[['com',.55],['hotel',.2],['apt',.12],['modern',.13]],w:[14,32],dp:30,h:[22,60]};
  if(v<640&&u<=-160)return{mix:[['apt',.6],['com',.22],['hotel',.18]],w:[12,26],dp:26,h:[16,34]};
  if(u>10&&u<300&&v>=600&&v<1320)return{mix:[['china',.8],['apt',.2]],w:[7,14],dp:22,h:[12,20]};
  if(u>=300&&v<1150)return{mix:[['com',.5],['modern',.3],['tower',.2]],w:[18,36],dp:30,h:[30,90]};
  if(u>=300)return{mix:[['apt',.4],['edw',.3],['vict',.15],['china',.15]],w:[7,16],dp:22,h:[9,18]};
  if(v<1100)return{mix:[['apt',.62],['edw',.14],['hotel',.08],['modern',.16]],w:[10,24],dp:26,h:[16,40]};
  return{mix:[['vict',.34],['edw',.3],['apt',.3],['tower',.06]],w:[7.6,15],dp:22,h:[9,18]}}
/* how far a grid point is from the line's streets */
const SF_SEGS=()=>[[[0,-100],[0,SF.J]],[[0,SF.J],[SF.H,SF.J]],[[0,SF.W],[SF.H,SF.W]],[[SF.H,SF.W],[SF.H,SF.BE+40]]];
function sfDistRoute(u,v){let d=1e9;for(const[a,b]of SF_SEGS()){const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;const t=clamp(((u-a[0])*dx+(v-a[1])*dy)/L2,0,1);d=Math.min(d,Math.hypot(u-a[0]-t*dx,v-a[1]-t*dy))}return d}
/* a plain building for the blocks away from the line: a box with its facade's windows, a cornice */
const SF_BRICK=[0x9a4a36,0x8a3e30,0xa8583e,0x7e4a3a,0xb07050];
function sfPlain(g,u,v,su,sv,h,R,style,rot=0){const q=R();const col=style==='res'?SF_PAINT[R()*SF_PAINT.length|0]:style==='stuc'?(q<.4?SF_PAINT[R()*SF_PAINT.length|0]:q<.55?SF_BRICK[R()*SF_BRICK.length|0]:SF_STUC[R()*SF_STUC.length|0])
    :style==='stone'&&q<.3?SF_BRICK[R()*SF_BRICK.length|0]:SF_STONE[R()*SF_STONE.length|0];
  const y=sfBoxOn(g,u,v,su,sv,h,{c:col,r:style==='glass'?.2:style==='res'?.78:.55,mode:9},rot);
  if(h>7)g.box(su+.5,.45,sv+.5,{c:R()<.5?0xf0ebe0:lerp3hex(col,0x403a34,.35),r:.7,R:rot?SRy(rot):SR,at:sfP(u,v,y+h-.1)})}
function sfBlocks(R){const g=new GB(),sg=new GB(),gf=new GB();const NS=SF.NS.map(a=>a[1]),EW=SF.EW.map(a=>a[1]),HW=SF.HW;
  const land=(u,v)=>sfRoad(u,v)>1.2;
  const pickK=(mix)=>{let r=R(),k=mix[0][0];for(const[kk,p]of mix){if(r<p){k=kk;break}r-=p}return k};
  /* a run of lots along a street front from a to b (grid), facing out */
  const front=(a,b,O,detail)=>{const D=[Math.sign(b[0]-a[0]),Math.sign(b[1]-a[1])],L=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);let t=0;
    while(t<L-3){const m=[a[0]+D[0]*(t+5),a[1]+D[1]*(t+5)];const Z=sfZone(...m);let w=Math.min(Z.w[0]+R()*(Z.w[1]-Z.w[0]),L-t);if(L-t-w<Z.w[0]*.7)w=L-t;
      const A=[a[0]+D[0]*t,a[1]+D[1]*t],B=[A[0]+D[0]*w,A[1]+D[1]*w];const dp=Z.dp;const back=[B[0]-O[0]*dp,B[1]-O[1]*dp];
      const mid=[(A[0]+B[0])/2,(A[1]+B[1])/2];
      if(sfFree(A[0],back[0],A[1],back[1])&&land(...mid)&&northOfMkt(mid[0],mid[1],4)){
        if(detail){let k=pickK(Z.mix);if((k==='vict'||k==='edw')&&w>10){let tt=0;while(tt<w-3){const ww=Math.min(7.6,w-tt);sfLot(g,sg,[A[0]+D[0]*tt,A[1]+D[1]*tt],D,O,ww,dp,k,R);tt+=ww;k=pickK(Z.mix);if(k!=='vict'&&k!=='edw')k='edw'}}
          else sfLot(g,sg,A,D,O,w,dp,k,R,k==='tower'?{h:Z.h[1]*2+R()*30}:{})}
        else{const h=Z.h[0]+R()*(Z.h[1]-Z.h[0]);const st=Z.mix[0][0]==='vict'||Z.mix[0][0]==='china'?'res':Z.mix[0][0]==='apt'?'stuc':Z.mix[0][0]==='com'?'stone':'glass';
          const c=[mid[0]-O[0]*dp/2,mid[1]-O[1]*dp/2];sfPlain(gf,c[0],c[1],D[0]?w-.3:dp,D[0]?dp:w-.3,h*(.75+R()*.5),R,st)}}
      t+=w}};
  for(let i=0;i+1<NS.length;i++)for(let j=0;j+1<EW.length;j++){const u0=NS[i]+HW,u1=NS[i+1]-HW,v0=EW[j]+HW,v1=EW[j+1]-HW;
    const mc=[(u0+u1)/2,(v0+v1)/2];if(!northOfMkt(u0,v1)&&!northOfMkt(u1,v1))continue;
    const dr=sfDistRoute(...mc);if(dr>1300)continue;
    const onR=(p,q)=>sfDistRoute((p[0]+q[0])/2,(p[1]+q[1])/2)<HW+2;   // this front faces the line's street
    const near=(p,q)=>Math.min(sfDistRoute(...p),sfDistRoute(...q))<HW+60;
    const Z=sfZone(...mc);const dp=Z.dp;
    // the long sides (facing the east-west streets), then the short sides between them
    const S=[[[u0,v0],[u1,v0],[0,-1]],[[u1,v1],[u0,v1],[0,1]],[[u1,v0+dp],[u1,v1-dp],[1,0]],[[u0,v1-dp],[u0,v0+dp],[-1,0]]];
    for(const[a,b,O]of S){const det=dr<420&&(onR(a,b)||near(a,b));if(dr>420&&R()<.08)continue;front(a,b,O,det)}
    // downtown and the Financial District build over the whole block
    if((Z.mix[0][0]==='com'||u0>300&&v1<1150)&&v1-v0-2*dp>6){const iv0=v0+dp+1,iv1=v1-dp-1;const nc=Math.max(1,Math.round((u1-u0-2*dp)/30));
      for(let c=0;c<nc;c++){const a=lerp(u0+dp,u1-dp,c/nc)+1,b=lerp(u0+dp,u1-dp,(c+1)/nc)-1;if(!sfFree(a,b,iv0,iv1)||!land((a+b)/2,(iv0+iv1)/2))continue;
        const fi=u0>300;const h=fi?(R()<.5?60+R()*120:25+R()*40):(18+R()*40);sfPlain(gf,(a+b)/2,(iv0+iv1)/2,b-a,iv1-iv0,h,R,fi&&R()<.6?'glass':'stone')}}}
  /* south of Market: SoMa's blocks on their own grid, square to Market St */
  {const a=28*PI/180,ca=Math.cos(a),sa=Math.sin(a);for(let p=-900;p<1300;p+=42)for(let q=-560;q<-40;q+=42){const u=SF_MKT.u0+p*ca+q*sa,v=SF_MKT.v0+p*sa-q*ca;   // q<0: south-east of Market
      if(northOfMkt(u,v,-10)||!land(u,v)||R()<.12)continue;const far=Math.hypot(u-100,v+300)>700;const h=far?12+R()*30:20+R()*(R()<.2?140:45);
      sfPlain(gf,u,v,26+R()*10,26+R()*10,h,R,h>60?'glass':'stone',a)}}
  addStatic(g.mesh());addStatic(gf.mesh());if(!sg.empty)addStatic(sg.mesh({tex:sfAtlas().tex,cast:false}))}

/* ---------- the whole city ---------- */
function buildSanFrancisco(R){SC.railSkip=sfRailSkip();const T=sfTraffic();sfStreets();sfTurntables();
  if(typeof sfFurniture==='function')sfFurniture(R,T.heads);if(typeof sfLandmarks==='function')sfLandmarks(R);sfBlocks(R);if(typeof sfPedestrians==='function')sfPedestrians(R)}
/* the stubs over the turntables are run twice (in and back out): their rails are drawn once */
function sfRailSkip(){const T=sfTurns();const rng2=[];for(const t of T){// the stub: from the tip back to where the two tracks part
    const half=t.dir<0?12.4:41.4;if(t.c<1)rng2.push([TR.L-half,TR.L+1]);else rng2.push([t.c,t.c+half])}
  return s=>rng2.some(([a,b])=>s>=a&&s<b)}

/* ---------- landmarks ---------- */
const sfLow=(u0,u1,v0,v1)=>Math.min(sfRoad(u0,v0),sfRoad(u1,v0),sfRoad(u0,v1),sfRoad(u1,v1),sfRoad((u0+u1)/2,(v0+v1)/2));
const sfHigh=(u0,u1,v0,v1)=>Math.max(sfRoad(u0,v0),sfRoad(u1,v0),sfRoad(u0,v1),sfRoad(u1,v1));
/* a block of a building over a grid rectangle, from below the lowest ground to h above the highest street corner */
function sfMass(g,u0,u1,v0,v1,h,o,base){const lo=sfLow(u0,u1,v0,v1)-1.5,top=(base??sfHigh(u0,u1,v0,v1))+h;sBox(g,(u0+u1)/2,(v0+v1)/2,lo,u1-u0,v1-v0,top-lo,o);return top}
function sfSignOn(sg,u,v,y,out,w,h,rect,d=.08){const N=sgvec(out[0],out[1]);const X=cross3([0,1,0],N);const p=sfP(u+out[0]*d,v+out[1]*d,y);decal(sg,p,X,[0,1,0],w,h,rect)}
function sfLandmarks(R){const g=new GB(),sg=new GB(),gl=new GB();const A=sfAtlas();
  const STONE={c:0xe3d8c0,r:.6,mode:9},CRN={c:0xf2ede0,r:.7,mode:7},COPPER={c:0x5f9a84,r:.5,m:.4},BRASS={c:0xb89040,r:.35,m:.85},IRON={c:0x1f2421,r:.5,m:.5};
  /* the Flood Building (1904) on the corner of Powell and Market: twelve storeys of light stone, its rounded corner on
     the turntable, a heavy cornice */
  {const u0=-68,u1=-10.5,v1=-12;const v0=sfMkt(-40)+SF_MKT.hw/SF_MKT.d[0]+1;const y=sfRoad(-30,-60);const top=sfMass(g,u0,u1,v0,v1,48,{c:0xd9cdb2,r:.55,mode:9},y);
    sCyl(g,-14,v0+4,y-1,7,7,49,20,{c:0xd9cdb2,r:.55,mode:9});sBox(g,(u0+u1)/2,(v0+v1)/2,top-1,u1-u0+1.2,v1-v0+1.2,1.4,CRN);sCyl(g,-14,v0+4,y+47.2,7.6,7.6,1.4,20,CRN);
    sBox(g,(u0+u1)/2,(v0+v1)/2,y,u1-u0+.3,v1-v0+.3,5.2,{c:0x26303a,r:.12,m:.45});sfSignOn(sg,-10.5,(v0+v1)/2,y+6.2,[1,0],7,.9,A.R.flood,.4)}
  /* Hallidie Plaza beside the turntable: sunk below the street, granite steps and walls down to the BART and Muni
     station's doors, the glass-roofed entrance */
  {const u0=12,u1=70,v1=-36,v0=-128,yb=sfRoad(30,-80)-6.2;sfPatch(g,u0,v0,u1,v1,0,{c:0x9a948a,r:.8,mode:7},6,()=>yb);
    for(const[a,b,o]of[[[u0,v1],[u1,v1],[0,-1]],[[u0,v0],[u0,v1],[1,0]],[[u1,v0],[u1,v1],[-1,0]]])sfWall(g,a,b,yb-.1-sfRoad(...a),0,o,{c:0x8f8a80,r:.8,mode:7},6);
    for(let k=0;k<20;k++){const y=yb+k*.31;sBox(g,u0+6+k*.38,(v0+v1)/2,y-1,.8,40,1.31,{c:0xa8a298,r:.8,mode:7})}
    sBox(g,48,-60,yb,16,8,3.6,{c:0x2c4250,r:.1,m:.5});sBox(g,48,-60,yb+3.6,17,9,.3,{c:0x7a8088,m:.6,r:.4});sfSignOn(sg,48,-56,yb+2.8,[0,1],3.2,.8,A.R.bart,.05);
    for(let u=u0+1;u<u1;u+=2.2){const p=sfG(u,v1+.4);g.box(.05,1.1,.05,{...IRON,at:[p[0],p[1]+.7,p[2]]})}g.box(.08,.08,u1-u0,{...IRON,R:SRy(PI/2),at:sfG((u0+u1)/2,v1+.4,1.25)})}
  /* Union Square: granite steps and paving a little above the streets, the Dewey Monument (a granite column with
     Victory on top), palms round the edges, a cafe at the Powell St corner, the Westin St. Francis across Powell St,
     Macy's on Geary St */
  {const u0=12,u1=134.5,v0=221.5,v1=302.5,cu=73,cv=262;const yp=sfHigh(u0,u1,v0,v1)+.3;
    sfPatch(g,u0+2,v0+2,u1-2,v1-2,0,{c:0xb9b2a6,r:.75,mode:10},6,()=>yp);
    for(const[a,b,o]of[[[u0+2,v0+2],[u1-2,v0+2],[0,-1]],[[u1-2,v0+2],[u1-2,v1-2],[1,0]],[[u1-2,v1-2],[u0+2,v1-2],[0,1]],[[u0+2,v1-2],[u0+2,v0+2],[-1,0]]])
      sfWall(g,a,b,-2,0,o,{c:0xa8a298,r:.8,mode:7},6,false),sfWall(g,a,b,0,yp-sfRoad(...a)+.02,o,{c:0x9a948a,r:.8,mode:7},6);
    const P=(u,v,y)=>sfP(u,v,y);g.box(5,3.4,5,{c:0x8f8a82,r:.6,mode:7,R:SR,at:P(cu,cv,yp+1.7)});g.box(3.6,1.4,3.6,{c:0x9a948c,r:.6,mode:7,R:SR,at:P(cu,cv,yp+4.1)});
    g.cyl(.95,.85,22,20,{c:0xd8d0c0,r:.45,mode:7,at:P(cu,cv,yp+15.8)});g.box(2.4,1.2,2.4,{c:0xd8d0c0,r:.5,at:P(cu,cv,yp+27.4)});
    g.cyl(.55,.3,3.2,10,{c:0x4a5a50,r:.4,m:.7,at:P(cu,cv,yp+29.6)});g.sph(.4,{c:0x4a5a50,r:.4,m:.7,at:P(cu,cv,yp+31.4)});for(const s of[-1,1])g.box(.1,2.2,1.4,{c:0x4a5a50,r:.4,m:.7,R:SRy(s*.5),at:P(cu+s*.7,cv,yp+30.6)});
    for(const[a,b]of[[cu-30,cv],[cu+30,cv],[cu,cv-22],[cu,cv+22]]){g.box(9,.6,9,{c:0x6a7a4a,r:.9,R:SR,at:P(a,b,yp+.3)})}
    for(let u=u0+5;u<u1-2;u+=10)for(const v of[v0+5,v1-5])(SC.extraTrees=SC.extraTrees||[]).push([...sw(u,v),'palm',yp]);
    for(let v=v0+15;v<v1-10;v+=12)for(const u of[u0+5,u1-5])(SC.extraTrees=SC.extraTrees||[]).push([...sw(u,v),'palm',yp]);
    sBox(g,u0+10,v1-10,yp,8,6,3.2,{c:0x2c4250,r:.1,m:.5});sBox(g,u0+10,v1-10,yp+3.2,9,7,.25,{c:0x7a8088,m:.6,r:.4});
    occupied.push([...sw(cu,cv),6])}
  // the Westin St. Francis (1904): twelve storeys round light courts facing Powell St, and the 1972 tower behind
  {const y=sfRoad(-10,262);const top=sfMass(g,-96,-10.5,221,303,50,{c:0xd8ccb2,r:.62,mode:9},y);
    for(const v of[242,282])sBox(g,-12,v,y+9,10,14,top-y-8,{c:0x8a8f94,r:.6});   // the light courts (shaded)
    sBox(g,-53,262,top-1.2,87,83,1.6,CRN);sBox(g,-53,262,top+.4,80,76,3.4,{c:0xd8ccb2,r:.7,mode:3});
    sfMass(g,-136,-100,232,292,118,{c:0xbfb7a8,r:.45,mode:9},y);sBox(g,-6,262,y+4.2,4,14,.4,{c:0x2a2420,r:.5});sfSignOn(sg,-4,262,y+4.7,[1,0],7.5,1.3,A.R.stfrancis,.05);
    for(const v of[230,250,274,294]){const p=sfP(-9.8,v,y+12);g.cyl(.05,.05,6,6,{c:0xd8dadc,m:.6,at:[p[0],p[1]+3,p[2]]});g.box(.04,1.1,1.8,{c:[0xb0201a,0x1a3a8a,0xf2f2f2,0xb0201a][(v/10|0)%4],r:.6,R:SR,at:[p[0],p[1]+5.2,p[2]+.9]})}}
  // Macy's facing the square from across Geary St, its name on the top floor
  {const y=sfRoad(70,200);const top=sfMass(g,12,134,116,198.5,36,{c:0xd8d2c8,r:.55,mode:9},y);sBox(g,73,157,top-1,123,83.5,1.2,CRN);sfSignOn(sg,73,198.5,top-5,[0,1],22,5.5,A.R.macys,.1)}
  // the Grand Hyatt across Stockton St, and the Sir Francis Drake (1928) on the corner of Powell and Sutter with its sign
  sfMass(g,160,222,328,398,110,{c:0xcfc6b4,r:.42,mode:9});
  {const y=sfRoad(-30,450);const top=sfMass(g,-48,-10.5,430,472,70,{c:0xc4a184,r:.7,mode:9},y);sBox(g,-29,451,top,26,30,8,{c:0xc4a184,r:.7,mode:9});sBox(g,-29,451,top+8,18,22,6,{c:0xd8c8b0,r:.7,mode:7});
    g.cyl(.4,.1,9,8,{c:0xd8dadc,m:.6,at:sfP(-29,451,top+18)});sBox(g,-10,469,y+8,1.0,.6,14,{c:0x121212,r:.4});sfSignOn(sg,-9.6,469,y+15,[1,0],1.3,2.6,{...A.R.drake},.05)}
  /* Nob Hill. The Fairmont (1907): a white palazzo filling the block between Mason and Powell, its columned entrance on
     Mason St, flags along the top, the 1961 tower at the Powell St corner; the Mark Hopkins across California St with
     its crown (the Top of the Mark); the brownstone Pacific-Union Club; Huntington Park and its fountain; Grace
     Cathedral's twin towers and spire; the Ritz-Carlton's colonnade on Stockton St */
  {const y=sfRoad(-73,786);const top=sfMass(g,-136,-12,746,826,32,{c:0xf0eadc,r:.72,mode:9},y);sBox(g,-74,786,top-1.2,125,81,1.6,CRN);
    sBox(g,-74,786,top+.4,118,74,3.6,{c:0x6a7a78,r:.6,m:.2});for(let v=752;v<822;v+=6)sCyl(g,-137.5,v,y,.55,.5,10,12,{c:0xf4efe4,r:.6});sBox(g,-138.5,786,y+10,3,70,1.2,CRN);
    for(let v=750;v<826;v+=9){const p=sfP(-135,v,top+4);g.cyl(.05,.05,5,6,{c:0xd8dadc,m:.6,at:[p[0],p[1]+2.5,p[2]]});g.box(.04,1,1.6,{c:[0xb0201a,0xf2f2f2,0x1a3a8a][(v/9|0)%3],r:.6,R:SR,at:[p[0],p[1]+4.4,p[2]-.8]})}
    sfSignOn(sg,-136,786,y+12,[-1,0],8,1,A.R.fairmont,.6);sfMass(g,-58,-12,792,826,82,{c:0xe8e2d6,r:.45,mode:9},y)}
  {const y=sfRoad(-200,700);const top=sfMass(g,-232,-160,662,722,70,{c:0xd8cfbf,r:.62,mode:9},y);sBox(g,-196,692,top,40,34,10,{c:0xd8cfbf,r:.62,mode:9});
    sBox(g,-196,692,top+10,26,22,5,{c:0x9a5a3a,r:.6});g.add(roofP(),{c:0x9a5a3a,r:.6,s:[14,4,12],R:SR,at:sfP(-196,692,top+15)});sfSignOn(sg,-196,722,top+7,[0,1],12,1.5,A.R.mark,.2);
    sfMass(g,-283,-232,642,722,24,{c:0xd8cfbf,r:.62,mode:9},y)}
  {const y=sfRoad(-182,775);const top=sfMass(g,-206,-160,748,802,16,{c:0x6a4a36,r:.78,mode:9},y);sBox(g,-183,775,top,47,55,1.2,{c:0x7a5a44,r:.7});
    for(let k=0;k<12;k++){const p=sfP(-159,750+k*4.4,y+.15);g.box(.05,1.8,4.3,{...BRASS,R:SR,at:[p[0],p[1]+.9,p[2]]})}}
  {const y=sfRoad(-244,786);sfPatch(g,-283,744,-205,828,.05,{c:0x6e7a52,r:.9},6);const p=sfP(-244,786,y);g.cyl(3,3,.6,20,{c:0xc9c2b4,r:.6,at:[p[0],y+.3,p[2]]});g.cyl(.6,.4,2,10,{c:0xc9c2b4,r:.6,at:[p[0],y+1.4,p[2]]});
    g.cyl(2.7,2.7,.05,20,{c:0x3f6a7a,r:.1,m:.3,at:[p[0],y+.62,p[2]]});for(let k=0;k<14;k++)(SC.extraTrees=SC.extraTrees||[]).push([...sw(-280+(k%7)*12,752+(k/7|0)*68),'round',sfRoad(-280+(k%7)*12,752+(k/7|0)*68)])}
  {const y=sfRoad(-300,786)-.5,GR={c:0xb8b4aa,r:.7,mode:7};const n0=-418,n1=-322;sBox(g,(n0+n1)/2,786,y,n1-n0,28,26,GR);g.add(roofP(),{c:0x7a8486,r:.6,m:.2,s:[(n1-n0)/2,9,14],R:SR,at:sfP((n0+n1)/2,786,y+26)});
    for(const s of[-1,1]){sBox(g,-320,786+s*9.5,y,12,10,46,GR);g.cyl(4.2,0,10,4,{...GR,rot:[0,PI/4+9*PI/180,0],at:sfP(-320,786+s*9.5,y+51)})}sBox(g,-316,786,y,6,9,18,GR);
    g.cyl(4.6,4.6,.4,20,{c:0x3a5a8a,r:.15,m:.3,e:.06,R:mulR(SR,eul([0,0,PI/2])),at:sfP(-313,786,y+19)});
    sBox(g,-372,786,y+26,10,10,8,GR);g.cyl(3.6,0,22,8,{...GR,at:sfP(-372,786,y+45)});for(const s of[-1,1])sBox(g,-372,786+s*16,y,20,6,14,GR)}
  {const y=sfRoad(160,786);sfMass(g,166,272,748,824,30,{c:0xe4dccc,r:.65,mode:9},y);for(let v=756;v<818;v+=5.4)sCyl(g,163,v,y+4,.6,.55,18,12,{c:0xf2ede4,r:.6});sBox(g,162.5,787,y+22,3,66,2,CRN)}
  /* the Cable Car Barn & Powerhouse (1887, rebuilt 1907): red brick with round-arched windows, the corner tower at
     Washington and Mason with the museum's sign, the car barn doors on Mason St and the chimney */
  {const u0=-232,u1=-158,v0=1059,v1=1141.5;const y=sfRoad(-170,1060);const BRK={c:0x8a3b2a,r:.85,mode:4},DR={c:0xd8c8a6,r:.8,mode:7};
    const top=sfMass(g,u0,u1,v0,v1,12,BRK,y);sBox(g,(u0+u1)/2,(v0+v1)/2,top-.6,u1-u0+.8,v1-v0+.8,.9,DR);
    for(const[a,b,o]of[[[u1,v0+4],[u1,v1-4],[1,0]],[[u0+4,v0],[u1-4,v0],[0,-1]],[[u0+4,v1],[u1-4,v1],[0,1]]]){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let t=3;t<L-2;t+=6.5){const u=lerp(a[0],b[0],t/L),v=lerp(a[1],b[1],t/L);const F=sfFace(u,v,o,sfRoad(u,v));
        archWin(g,F,0,F.o[1]-F.o[1]+6.4,.12,2.2,3.6,false,DR,SF_GL)}}
    for(const v of[1080,1100,1120])sBox(g,u1+.2,v,y,.4,6,5.2,{c:0x3a2a1e,r:.7,mode:2});
    sBox(g,u1-6,v0+6,y,12,12,19,BRK);sBox(g,u1-6,v0+6,y+19,13,13,1,DR);sfSignOn(sg,u1,1100,y+9.5,[1,0],18,1.7,A.R.barn,.2);sfSignOn(sg,(u0+u1)/2,v0,y+9.5,[0,-1],16,3,A.R.muni,.2);
    sfSignOn(sg,u1-6,v0,y+15,[0,-1],10,1,A.R.barn,.2);sCyl(g,u0+10,v1-12,y,1.8,1.4,30,14,BRK);
    for(let u=u0+8;u<u1-8;u+=10)sBox(g,u,(v0+v1)/2,top,6,v1-v0-12,1.4,{c:0x9fb4bc,r:.1,m:.4})}
  addStatic(g.mesh());addStatic(sg.mesh({tex:A.tex,cast:false}));if(!gl.empty)addStatic(gl.mesh({alpha:.4,cast:false}));
  sfLandmarks2(R)}
/* grid u,v of a latitude and longitude */
function sfGeo(lat,lon){const e=(lon+122.40785)*87970,n=(lat-37.78563)*111000;return[e*SFC+n*SFS,-e*SFS+n*SFC]}
/* a sailing ship or a steamer moored at a pier, in a frame at grid (u,v) with its bow towards `dir` (grid) */
function sfShip(g,u,v,ang,kind){const y=0;const F={R:SRy(ang),at:sfP(u,v,y)};const P=lp=>placeIn(F,lp);const R=F.R;
  const hull=(L,B,H,col,band)=>{g.box(B,H,L,{c:col,r:.6,R,at:P([0,H/2-1.5,0])});g.add(sphP(1,14,8),{c:col,r:.6,s:[B/2,H/2,6],R,at:P([0,H/2-1.5,L/2])});g.box(B+.05,.5,L,{c:band,r:.6,R,at:P([0,H-1.8,0])});g.box(B-.6,.3,L-1,{c:0x8a6a4a,r:.9,mode:2,R,at:P([0,H-1.4,0])})};
  if(kind==='barque'){const L=72,B=12;hull(L,B,8.5,0x1c1e22,0xe8e2d0);g.seg(P([0,7,L/2+4]),P([0,13,L/2+18]),.35,{c:0x8a6a4a});
    for(const[z,h]of[[20,46],[2,48],[-17,42]]){g.cyl(.35,.55,h,8,{c:0x8a6a4a,R,at:P([0,7+h/2,z])});for(let k=0;k<5;k++){const yy=16+k*(h-12)/5,w=B*1.9*(1-k*.15);g.seg(P([-w/2,yy,z]),P([w/2,yy,z]),.16,{c:0x5a4030})}}
    for(const[a,b]of[[[0,53,20],[0,13,L/2+18]],[[0,53,20],[0,55,2]],[[0,55,2],[0,49,-17]],[[0,49,-17],[0,7,-L/2]]])g.seg(P(a),P(b),.05,{c:0x1a1a1a});
    for(const s of[-1,1])for(const[z,h]of[[20,46],[2,48],[-17,42]])g.seg(P([s*B/2,7,z]),P([0,7+h*.8,z]),.04,{c:0x1a1a1a})}
  else if(kind==='ferry'){const L=58,B=13;hull(L,B,4.5,0x1a1a1a,0xf2efe6);g.box(B-1,4,L-12,{c:0xf2efe6,r:.6,mode:2,R,at:P([0,5,0])});g.box(B-2,3.4,L-20,{c:0xf2efe6,r:.6,mode:2,R,at:P([0,8.7,0])});
    for(const s of[-1,1]){g.cx(5.4,2.2,{c:0xf2efe6,r:.6,R,at:P([s*(B/2+1),4.4,0])},20)}g.cyl(1.2,1.3,9,12,{c:0x1a1a1a,R,at:P([0,14,4])});g.box(.6,3,7,{c:0x1a1a1a,R,at:P([0,14,-4])});g.box(B-3,1.8,6,{c:0xf2efe6,R,at:P([0,11.5,L/2-14])})}
  else{const L=48,B=10;hull(L,B,6,0x30363c,0xd8d2c0);for(const[z,h]of[[12,34],[0,36],[-12,33]]){g.cyl(.3,.45,h,8,{c:0x8a6a4a,R,at:P([0,5+h/2,z])});g.seg(P([0,9,z]),P([0,8,z-11]),.18,{c:0x6a5038});g.seg(P([0,5+h*.8,z]),P([0,5+h*.55,z-10]),.14,{c:0x6a5038})}
    g.seg(P([0,5,L/2+2]),P([0,9,L/2+12]),.25,{c:0x8a6a4a});g.box(4,2.4,6,{c:0xe8e2d0,R,at:P([0,6,-L/2+6])})}}
function sfLandmarks2(R){const g=new GB(),sg=new GB(),gl=new GB(),lt=new GB();const A=sfAtlas();const CRN={c:0xf2ede0,r:.7,mode:7};
  const BRK={c:0x8a3b2a,r:.85,mode:4},BRK2={c:0x9a4a32,r:.85,mode:4};
  /* Lombard Street's crooked block (1922): eight hairpins of red brick down from Hyde St to Leavenworth St, hedged flower
     beds of hydrangeas between the bends, brick steps down both sides */
  {const u0=SF.H+SF.KB+1,u1=sfU('Leavenworth')-SF.KB-1,vc=SF.LO;const n=8;const pts=[];
    for(let k=0;k<=240;k++){const t=k/240;const ph=t*n*PI;pts.push([lerp(u0,u1,t),vc+6.2*Math.sin(ph)*Math.min(1,Math.min(t,1-t)*14)])}
    for(let k=0;k+1<pts.length;k++)sfStrip(g,pts[k],pts[k+1],4.6,.06,{c:0x8f3e2c,r:.88,mode:4},10);
    for(const s of[-1,1]){sfPatch(g,u0-1,vc+s*8.6,u1+1,vc+s*10.5,.15,{c:0x9a5a44,r:.88,mode:4},4);sfWall(g,[u0-1,vc+s*8.6],[u1+1,vc+s*8.6],-.1,.15,[0,-s],{c:0x7a7874,r:.8,mode:7},4)}
    const HY=[0x6a8ad8,0xd86aa8,0x9a6ad8,0xe8a0c0,0x5a9ad0,0xf2f2f2];
    for(let k=0;k<n;k++){const t=(k+.5)/n,u=lerp(u0,u1,t);const s=k%2?1:-1;   // the bed inside each bend
      for(let q=0;q<9;q++){const uu=u+(R()-.5)*10,vv=vc-s*(3.2+R()*3.4);const p=sfG(uu,vv,.4);g.add(sphP(1,8,6),{c:HY[R()*HY.length|0],r:.85,s:[.9+R()*.5,.6+R()*.3,.9+R()*.5],at:p})}
      for(let q=-6;q<=6;q+=1.5){const p=sfG(u+q,vc-s*7.6,.45);g.box(1.6,.9,.8,{c:0x3f6a32,r:.9,R:SR,at:p})}}
    for(const s of[-1,1])for(let u=u0;u<u1;u+=14){(SC.extraTrees=SC.extraTrees||[]).push([...sw(u+R()*6,SF.LO+s*12.2),'bush',sfRoad(u,SF.LO+s*12)+.15])}}
  /* the Alice Marble courts on top of the hill: green courts inside a tall wire fence */
  {const u0=-860,u1=-750,v0=1900,v1=1976,y=sfHigh(u0,u1,v0,v1)+.2;sfPatch(g,u0,v0,u1,v1,0,{c:0x3f6a4a,r:.8},6,()=>y);sfWall(g,[u0,v0],[u1,v0],-6,0,[0,-1],{c:0x8a8478,r:.9,mode:7},6,false);
    for(const uc of[-830,-780]){sfPatch(g,uc-11,v0+10,uc+11,v1-10,.02,{c:0x5a7aa0,r:.7},6,()=>y);for(const s of[-1,1])sBox(g,uc+s*5.5,(v0+v1)/2,y,.08,v1-v0-24,.04,SF_M.WL)}
    for(let u=u0;u<=u1;u+=4)for(const v of[v0,v1]){const p=sfP(u,v,y);g.cyl(.05,.05,3.6,6,{c:0x3a3c3e,m:.6,at:[p[0],y+1.8,p[2]]})}
    for(const v of[v0,v1]){const a=sfP(u0,v,y+1.8),b=sfP(u1,v,y+1.8);gl.box(u1-u0,3.6,.02,{c:0x2a2c2e,r:.6,R:SR,at:lerp3(a,b,.5)})}}
  /* Hyde & Beach: Victorian Park round the turntable, the Buena Vista on the corner, Ghirardelli Square's brick blocks and
     its sign over the bay, the Maritime Museum (the 1939 Aquatic Park Bathhouse, white and shaped like a ship), the
     bleachers down to the beach, the Municipal Pier curving out round the cove, the Cannery */
  {const y=sfRoad(-707,2491);sfMass(g,-722,-693,2479,2503,12,{c:0xf0ece0,r:.72,mode:9},y);sBox(g,-707,2503.6,y+3,29,1.6,.5,{c:0x1f4a32,r:.6});sfSignOn(sg,-707,2503.6,y+4.2,[0,1],6,1.1,A.R.bv,.9);
    sBox(g,-722.4,2491,y+3,.6,24,.5,{c:0x1f4a32,r:.6})}
  {const y=sfRoad(-950,2460),B2={c:0x9a4a32,r:.85,mode:9};sfMass(g,-1014,-892,2486,2503,18,B2,y);sfMass(g,-1014,-996,2422,2486,14,B2,y);sfMass(g,-1010,-930,2422,2440,12,B2,y);sfMass(g,-930,-892,2422,2470,16,B2,y);
    sBox(g,-901,2494,y+18,12,12,14,BRK);g.cyl(7.5,0,6,4,{c:0x6a4a3a,r:.6,rot:[0,PI/4+9*PI/180,0],at:sfP(-901,2494,y+35)});sfSignOn(sg,-901,2500,y+27,[0,1],4,4,{...A.R.coit},.1);
    {const F=sfFace(-955,2499,[0,1],y+18);for(const a of[-24,24])g.box(.3,7,.3,{c:0x3a3c3e,m:.6,R:F.R,at:F.P(a,3.5,-2)});g.box(52,.4,.4,{c:0x3a3c3e,m:.6,R:F.R,at:F.P(0,7,-2)});
      decal(lt,F.P(0,4,-1.8),F.X,[0,1,0],50,6,A.R.ghir,{e:.35})}
    sfPatch(g,-990,2442,-934,2484,.3,{c:0x9a5a44,r:.88,mode:4},6)}
  {const y=sfRoad(-1020,2540)-.2,W={c:0xf4f2ea,r:.6,mode:9};sBox(g,-1020,2550,y,70,22,8,W);for(const s of[-1,1])sCyl(g,-1020+s*35,2550,y,11,11,8,20,W);sBox(g,-1020,2552,y+8,52,16,4.5,W);sBox(g,-1020,2553,y+12.5,32,10,3.6,W);
    for(const s of[-1,1])sCyl(g,-1020+s*26,2552,y+8,8,8,4.5,20,W);sBox(g,-1020,2560.5,y+3,92,.2,1.4,{c:0x2a4a6a,r:.2,m:.3});const p=sfP(-1020,2553,y);g.cyl(.25,.12,14,8,{c:0xd8dadc,m:.5,at:[p[0],y+23,p[2]]});
    sfSignOn(sg,-1020,2539,y+6,[0,-1],10,1.25,A.R.maritime,.1)}
  {for(let k=0;k<8;k++){const v=2526+k*3.2,y=sfRoad(-800,2526)-k*.55;sBox(g,-815,v+1.6,y-1.2,110,3.2,1.2,{c:0xb8b2a6,r:.85,mode:3})}}
  {const c0=sfGeo(37.8065,-122.4237),R2=230;const P=t=>[c0[0]-170+Math.sin(t)*R2*.2,c0[1]+40+t*0+0];   // the pier: north from Van Ness, then curving east
    let prev=null;for(let k=0;k<=60;k++){const t=k/60;const a=t*PI*.75;const u=sfU('Van Ness')+R2*(1-Math.cos(a))*.9,v=2570+R2*1.4*Math.sin(a);const q=[u,v];
      if(prev){const m=[(q[0]+prev[0])/2,(q[1]+prev[1])/2],L=Math.hypot(q[0]-prev[0],q[1]-prev[1]),ang=Math.atan2(q[1]-prev[1],q[0]-prev[0]);
        g.box(L+.3,.9,7,{c:0xc8c2b6,r:.85,mode:3,R:SRy(ang),at:sfP(m[0],m[1],3.3)});if(k%2===0)for(const s of[-1,1]){const o=[m[0]-Math.sin(ang)*s*3,m[1]+Math.cos(ang)*s*3];g.cyl(.35,.35,9,6,{c:0x8a8478,r:.9,at:sfP(o[0],o[1],-1.6)})}}
      prev=q}}
  {const y=sfRoad(-510,2560);sfMass(g,-575,-452,2527,2598,14,BRK2,y);for(let u=-570;u<-456;u+=6){const F=sfFace(u,2527,[0,-1],sfRoad(u,2527));archWin(g,F,0,5,.1,2.2,3.2,false,CRN,SF_GL)};sfSignOn(sg,-513,2527,y+11.5,[0,-1],12,1.5,A.R.cannery,.1)}
  /* the piers over the water (where the ground survey shows a deck): timber on piles, sheds on the bigger ones; the
     Hyde Street Pier's ships: the barque Balclutha, the ferry Eureka, the schooner C.A. Thayer */
  {for(let u=-765;u<700;u+=10)for(let v=2630;v<3300;v+=10){const[x,z]=sw(u+5,v+5);if(demH(x,z)<1.6)continue;sBox(g,u+5,v+5,2.7,10.2,10.2,.7,{c:0x7a6a58,r:.9,mode:2});
      if(((u/10|0)+(v/10|0))%3===0)g.cyl(.3,.3,7,6,{c:0x4a4038,r:.9,at:sfP(u+5,v+5,-1)})}
    for(const[u0,u1,v0,v1]of[[-500,-430,2680,2800],[-330,-250,2660,2780],[60,180,2640,2760]]){let ok=0;for(let u=u0;u<u1;u+=10)for(let v=v0;v<v1;v+=10){const[x,z]=sw(u,v);if(demH(x,z)>1.6)ok++}
      if(ok>((u1-u0)*(v1-v0)/100)*.6)sBox(g,(u0+u1)/2,(v0+v1)/2,3.4,u1-u0-10,v1-v0-10,8,{c:0xc8c2b4,r:.7,mode:11})}
    sfShip(g,-708,2740,PI/2,'barque');sfShip(g,-760,2790,-PI/2,'schooner');sfShip(g,-735,2905,PI/2,'ferry');
    // the Fisherman's Wharf sign: the crab in the wheel at Jefferson and Taylor
    {const u=sfU('Taylor')+9,v=2612,y=sfRoad(u,v);const p=sfP(u,v,y);g.cyl(.12,.12,6,8,{c:0x2a2c2e,m:.5,at:[p[0],y+3,p[2]]});decal(sg,sfP(u,v+.1,y+7.5),sgvec(1,0),[0,1,0],4,4,A.R.wharf);decal(sg,sfP(u,v-.1,y+7.5),sgvec(-1,0),[0,1,0],4,4,A.R.wharf)}}
  /* North Beach and Telegraph Hill: Saints Peter and Paul's twin spires over Washington Square, Coit Tower (1933) on top */
  {const y=sfRoad(57,1800),W={c:0xf2efe6,r:.65,mode:7};sBox(g,57,1818,y,34,52,20,W);g.add(roofP(),{c:0xd8d2c4,r:.6,s:[17,7,26],R:SR,at:sfP(57,1818,y+20)});
    for(const s of[-1,1]){sBox(g,57+s*12,1795,y,8,8,40,W);sBox(g,57+s*12,1795,y+40,6,6,6,W);g.cyl(3.2,0,12,8,{...W,at:sfP(57+s*12,1795,y+52)})}
    g.cyl(4,4,.4,20,{c:0x3a5a8a,r:.15,e:.05,R:mulR(SR,eul([PI/2,0,0])),at:sfP(57,1791,y+14)})}
  {const[u,v]=sfGeo(37.8024,-122.4058);const y=sfRoad(u,v);const p=sfP(u,v,y);const W={c:0xeee8da,r:.6,mode:7};
    g.cyl(5.6,5.3,58,24,{...W,at:[p[0],y+29,p[2]]});for(let k=0;k<24;k++){const a=k/24*2*PI;g.box(.5,56,.5,{...W,at:[p[0]+Math.cos(a)*5.5,y+29,p[2]+Math.sin(a)*5.5]})}
    g.cyl(5.8,5.8,6,24,{...W,at:[p[0],y+61,p[2]]});for(let k=0;k<12;k++){const a=k/12*2*PI;g.box(1.2,3.8,.6,{c:0x2a3038,r:.3,R:eul([0,-a,0]),at:[p[0]+Math.cos(a)*5.85,y+61,p[2]+Math.sin(a)*5.85]})}
    g.cyl(5.9,5.6,1.2,24,{...W,at:[p[0],y+64.6,p[2]]});g.cyl(10,10,6,20,{...W,at:[p[0],y+3,p[2]]});g.cyl(16,16,.3,28,{c:0x9a948a,r:.85,mode:3,at:[p[0],y+.15,p[2]]})}
  /* the skyline: the Transamerica Pyramid, 555 California, 101 California, the Embarcadero Center, the Ferry Building and
     its clock tower, and south of Market the Salesforce Tower, 181 Fremont, the Millennium Tower, One Rincon Hill */
  {const T=(lat,lon,su,sv,h,col,o={})=>{const[u,v]=sfGeo(lat,lon);const y=sfRoad(u,v)-1;sBox(g,u,v,y,su,sv,h+1,Object.assign({c:col,r:.3,m:.3,mode:9},o),o.rot||0);return[u,v,y+h]};
    {const[u,v]=sfGeo(37.7952,-122.4028);const y=sfRoad(u,v);const p=sfP(u,v,y);g.cyl(37.5,4.5,212,4,{c:0xeeeae2,r:.4,mode:9,rot:[0,PI/4+9*PI/180,0],at:[p[0],y+106,p[2]]});
      for(const s of[-1,1])g.box(12,40,8,{c:0xeeeae2,r:.4,R:SR,at:sfP(u+s*17,v,y+176)});g.cyl(3,.3,48,4,{c:0xeeeae2,r:.4,rot:[0,PI/4+9*PI/180,0],at:[p[0],y+236,p[2]]});g.sph(.6,{c:0xff3020,e:1,at:[p[0],y+260,p[2]]})}
    {const[u,v,t]=T(37.7920,-122.4035,52,42,237,0x4a2a26,{r:.25,m:.35});for(let k=-4;k<=4;k++)sBox(g,u+k*5.8,v-21.5,sfRoad(u,v),3,2,237,{c:0x4a2a26,r:.25,m:.35})}
    {const[u,v]=sfGeo(37.7928,-122.3984);const y=sfRoad(u,v);g.cyl(22,22,183,24,{c:0x6a8094,r:.2,m:.45,mode:9,at:sfP(u,v,y+91.5)})}
    T(37.7947,-122.3994,50,40,172,0xd8d2c4,{r:.5});T(37.7950,-122.3980,45,36,125,0xd8d2c4,{r:.5});T(37.7953,-122.3968,45,36,125,0xd8d2c4,{r:.5});T(37.7955,-122.3954,50,40,173,0xd8d2c4,{r:.5});
    T(37.7917,-122.4000,40,40,212,0x8a9aa4);T(37.7902,-122.4008,36,36,160,0xb8b4aa,{r:.5});
    {const[u,v]=sfGeo(37.7955,-122.3937);const y=4;sBox(g,u,v,y-4,36,200,16,{c:0xd8ccb0,r:.6,mode:9},-.55);sBox(g,u,v,y,14,14,50,{c:0xd8ccb0,r:.6,mode:7},-.55);sBox(g,u,v,y+50,10,10,12,{c:0xd8ccb0,r:.6,mode:7},-.55);
      g.cyl(3,0,9,4,{c:0x7a8a80,r:.5,at:sfP(u,v,y+66)});for(const a of[0,PI/2,PI,1.5*PI]){const d=sgvec(Math.cos(a-.55),Math.sin(a-.55));g.cyl(2.6,2.6,.1,16,{c:0xf4efe2,e:.3,R:basis(cross3([0,1,0],d),d,[0,1,0]),at:add3(sfP(u,v,y+44),sc3(d,7.1))})}}
    {const[u,v]=sfGeo(37.7897,-122.3972);const y=sfRoad(u,v);const p=sfP(u,v,y);for(let k=0;k<12;k++){const h0=k*25,h1=Math.min(326,h0+25);const r0=27*(1-.25*sstep(150,326,h0)),r1=27*(1-.25*sstep(150,326,h1));
        g.cyl(r0,r1,h1-h0,24,{c:0xc8c6c0,r:.25,m:.3,mode:9,at:[p[0],y+(h0+h1)/2,p[2]],s:[1,1,1]})}
      g.cyl(20,14,16,24,{c:0xd8dadc,r:.3,e:.08,at:[p[0],y+318,p[2]]})}
    T(37.7898,-122.3955,34,34,245,0x9aa8b0,{r:.2});T(37.7883,-122.3962,36,36,197,0x8ea2b0,{r:.2});T(37.7865,-122.3927,34,34,195,0x8aa0aa,{r:.2});T(37.7891,-122.3991,34,34,148,0xb8b4aa,{r:.5});T(37.7874,-122.3983,32,32,140,0x8a9aa4,{r:.2})}
  addStatic(g.mesh());addStatic(sg.mesh({tex:A.tex,cast:false}));addStatic(lt.mesh({tex:A.tex,cast:false,at:.5}));if(!gl.empty)addStatic(gl.mesh({alpha:.35,cast:false}));
  sfFar(R);sfOuter(R)}

/* ---------- beyond the streets: the rest of the city, the bay, Marin and the East Bay, the islands and the bridges ----------
   A coarse far ground (east, north in metres from Powell & Ellis): the peninsula with its hills (Twin Peaks, Mount
   Sutro and Davidson, Pacific Heights, the Presidio), the Marin Headlands over the Golden Gate with Mount Tamalpais
   behind, Angel Island, Yerba Buena and Treasure Island, the East Bay hills; low under the detailed ground and the bay
   elsewhere. Alcatraz, the Golden Gate Bridge and the Bay Bridge's west spans on it. */
const SF_HILLS=[[-3950,-3500,280,900],[-4900,-2500,270,600],[-4800,-5400,285,700],[-2600,1700,110,900],[-6000,1800,100,1500],[-5000,-100,90,500],[300,-5500,130,600],
  [2000,-3000,90,700],[3000,-6500,120,900],[-1000,-12000,400,2500],[-7500,5300,300,1600],[-5200,5600,280,1300],[-9800,6000,330,1800],[-16600,15300,784,3800],
  [-12000,10500,450,3000],[-2140,8500,240,900],[3758,2657,105,450],[14500,9000,480,3500],[15500,1000,460,3500],[16000,-7000,420,3500],[-4200,9200,200,1200]];
function sfFarLand(e,n){
  const peninsula=n<2950+120*Math.sin(e/700)&&e<(n>-900?1550:n>-4000?2600+(n+900)*-.1:3200)&&e>-10500&&n>-22000;
  const marin=e<-2400&&n>4350+Math.max(0,e+5600)*1.4&&!(e>-4600&&n<8200&&e>-3400);
  const angel=Math.hypot(e+2140,n-8500)<1150;
  const yb=Math.hypot(e-3758,n-2657)<520||(Math.abs(e-3550)<550&&Math.abs(n-3700)<600);
  const east=e>7600+600*Math.sin(n/2500);
  return peninsula||marin||angel||yb||east}
function sfFarH(e,n){if(!sfFarLand(e,n))return-18;let h=6+4*fbm(e/900,n/900,2,301);for(const[a,b,hh,r]of SF_HILLS){h+=hh*Math.exp(-((e-a)**2+(n-b)**2)/(r*r))}
  // the headlands and the island cliffs rise straight from the water
  return h}
function sfFar(R){const g=new GB(),b=new GB();
  /* the far ground: every 300 m, sunk out of sight under the detailed terrain */
  {const x0=-24000,x1=21000,z0=-21000,z1=16000,st=300;const nx=Math.round((x1-x0)/st),nz=Math.round((z1-z0)/st);const p=[],c=[],i=[];
    const tx0=GX0+60,tx1=GX0+GNX*TST-60,tz0=GZ0+60,tz1=GZ0+GNZ*TST-60;
    const UC=[lin(0x7a766e),lin(0x86807a),lin(0x6e6c66),lin(0x5f6a4e)],GR=[lin(0x4f5e34),lin(0x66683e),lin(0x7d7248)],SEA=lin(0x26485a);
    for(let k=0;k<=nz;k++)for(let j=0;j<=nx;j++){const x=x0+j*st,z=z0+k*st;const e=x,n=-z;let h=sfFarH(e,n);const inside=x>tx0&&x<tx1&&z>tz0&&z<tz1;if(inside)h=-40;
      p.push(x,h,z);const land=h>-10;const city=land&&(n<3000&&e<9000&&e>-10500&&!(Math.hypot(e+6000,n-1800)<1400))||(e>7600&&h<160);
      const q=hash2(j,k,7)*.999;c.push(...(land?(city?UC[q*4|0]:GR[q*3|0]):SEA))}
    for(let k=0;k<nz;k++)for(let j=0;j<nx;j++){const a=k*(nx+1)+j;i.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}
    upFace(p,i,[0,1,0]);g.add({p,n:computeNormals(p,i),c,i},{r:.95})}
  /* the city beyond the streets: low blocks scattered over the peninsula within a few kilometres */
  {const tx0=GX0,tx1=GX0+GNX*TST,tz0=GZ0,tz1=GZ0+GNZ*TST;let n=0,tries=0;while(n<2600&&tries<40000){tries++;const e=-9000+R()*11500,nn=-7000+R()*10000;const x=e,z=-nn;
      if(x>tx0-40&&x<tx1+40&&z>tz0-40&&z<tz1+40)continue;const h0=sfFarH(e,nn);if(h0<3||Math.hypot(e+6000,nn-1800)<1300)continue;
      const d=Math.hypot(e,nn),tall=d<2500&&R()<.2;const w=18+R()*22,hh=tall?30+R()*60:7+R()*14;
      b.box(w,hh+10,w*(.6+R()*.8),{c:SF_PAINT[R()*SF_PAINT.length|0],r:.8,R:SRy(R()<.5?0:28*PI/180),at:[x,h0+hh/2-5,z]});n++}}
  /* Alcatraz: the rock, the cellhouse on top, the lighthouse, the water tower, the barracks low on the east side */
  {const[u,v]=sfGeo(37.8267,-122.4230);const[x,z]=sw(u,v);const a=.65;const Rr=eul([0,a,0]);const P=(lx,ly,lz)=>add3([x,0,z],placeIn({at:[0,0,0],R:Rr},[lx,ly,lz]));
    g.add(sphP(1,24,10),{c:0x8a8270,r:.95,mode:7,s:[260,40,85],R:Rr,at:[x,-4,z]});g.box(150,14,38,{c:0xe8e4d8,r:.7,mode:9,R:Rr,at:P(10,38,0)});
    g.cyl(2.4,2,24,12,{c:0xf2f0ea,r:.6,at:P(-80,46,10)});g.cyl(1.6,1.6,2.4,10,{c:0xfff2c0,e:.6,at:P(-80,59,10)});
    for(const[lx,lz]of[[60,-26],[90,-20],[110,-10]])g.box(30,10,14,{c:0xd8d0c0,r:.7,mode:9,R:Rr,at:P(lx,12,lz)});
    for(const[dx,dz]of[[-4,-4],[4,-4],[-4,4],[4,4]])g.cyl(.4,.4,20,6,{c:0x5a5a5a,at:P(100+dx,38,30+dz)});g.cyl(6,6,8,14,{c:0x8a8a84,r:.6,at:P(100,52,30)})}
  /* the Golden Gate Bridge (1937): two 227 m towers 1,280 m apart, the deck 67 m over the strait, the main cables, all in
     International Orange */
  {const OR={c:0xc0362c,r:.55,m:.2};const M=[-6210,-3670],d=nrm3([-.174,0,-.985]),lat=[d[2],0,-d[0]];const at=(t,l,y)=>[M[0]+d[0]*t+lat[0]*l,y,M[1]+d[2]*t+lat[2]*l];
    const Rd=basis(lat,[0,1,0],sc3(d,-1));
    for(const t of[-640,640])for(const s of[-1,1]){g.box(10,227,16,{...OR,R:Rd,at:at(t,s*14,113.5)});for(const y of[80,130,170,215])g.box(28,6,10,{...OR,R:Rd,at:at(t,0,y)})}
    g.box(27,6,2100,{...OR,R:Rd,at:at(0,0,64)});g.box(24,.6,2100,{c:0x55585c,r:.8,R:Rd,at:at(0,0,67.2)});
    for(const t of[-640,640])g.box(40,10,40,{c:0x9a948a,r:.85,R:Rd,at:at(t,0,0)});
    for(const s of[-1,1]){const cab=(t0,y0,t1,y1,sag)=>{const n=20;let prev=null;for(let k=0;k<=n;k++){const f=k/n;const t=lerp(t0,t1,f),y=lerp(y0,y1,f)-sag*4*f*(1-f);const q=at(t,s*14,y);if(prev)g.seg(prev,q,1.2,OR);prev=q}};
      cab(-640,227,640,227,152);cab(-983,40,-640,227,30);cab(640,227,983,40,30);
      for(let t=-630;t<=630;t+=30){const f=(t+640)/1280,y=227-152*4*f*(1-f);g.seg(at(t,s*14,67),at(t,s*14,y),.3,OR)}}
    for(const[t0,t1]of[[-1150,-983],[983,1150]])g.box(27,4,t1-t0,{...OR,R:Rd,at:at((t0+t1)/2,0,64)})}
  /* the Bay Bridge (1936): from Rincon Hill to Yerba Buena Island, two suspension spans meeting at a central anchorage,
     silver-grey, and the long crossing on east to Oakland */
  {const GY={c:0x8c9298,r:.5,m:.3};const A0=[1735,-104],A1=[3758,-2657];const d=nrm3([A1[0]-A0[0],0,A1[1]-A0[1]]),lat=[d[2],0,-d[0]],Lb=Math.hypot(A1[0]-A0[0],A1[1]-A0[1]);
    const at=(t,l,y)=>[A0[0]+d[0]*t+lat[0]*l,y,A0[1]+d[2]*t+lat[2]*l];const Rd=basis(lat,[0,1,0],sc3(d,-1));
    g.box(22,8,Lb,{...GY,R:Rd,at:at(Lb/2,0,58)});const T=[.13,.37,.63,.87].map(f=>f*Lb);
    for(const t of T){for(const s of[-1,1])g.box(5,160,8,{...GY,R:Rd,at:at(t,s*11,80)});for(const y of[70,120,158])g.box(24,4,6,{...GY,R:Rd,at:at(t,0,y)})}
    g.box(40,90,60,{c:0x9a948a,r:.8,R:Rd,at:at(Lb/2,0,45)});
    for(const s of[-1,1])for(const[a,b]of[[0,T[0]],[T[0],T[1]],[T[1],Lb/2],[Lb/2,T[2]],[T[2],T[3]],[T[3],Lb]]){const y0=a===0||a===Lb/2?60:160,y1=b===Lb||b===Lb/2?60:160;const sag=(y0===160&&y1===160)?95:20;
      const n=12;let prev=null;for(let k=0;k<=n;k++){const f=k/n;const q=at(lerp(a,b,f),s*11,lerp(y0,y1,f)-sag*4*f*(1-f));if(prev)g.seg(prev,q,1.0,GY);prev=q}}
    const B0=[3758,-2657],B1=[7800,-3400];const d2=nrm3([B1[0]-B0[0],0,B1[1]-B0[1]]);const L2=Math.hypot(B1[0]-B0[0],B1[1]-B0[1]);g.box(26,6,L2,{...GY,R:basis([d2[2],0,-d2[0]],[0,1,0],sc3(d2,-1)),at:[(B0[0]+B1[0])/2,40,(B0[1]+B1[1])/2]})}
  const gm=g.mesh({cast:false});gm.far=true;addStatic(gm);const bm=b.mesh({cast:false});bm.far=true;addStatic(bm)}

/* ---------- street furniture: lamp posts (ornate green lanterns on Powell St below California St, grey cobra heads
   elsewhere), the signal posts and heads at each lit corner, stop signs facing the cross streets where there are no
   lights, white fire hydrants with coloured bonnets, green litter bins, street trees on the quieter streets ---------- */
function sfFurniture(R,heads){const g=new GB(),f=new GB();const KB=SF.KB,HW=SF.HW;
  const GRY={c:0x7c8186,r:.5,m:.6},GRN={c:0x24382e,r:.5,m:.4},GR={c:0x2b2d2f,r:.6,m:.3};
  const NS=SF.NS.map(a=>a[1]),EW=SF.EW.map(a=>a[1]);
  const near=(a,L,d)=>L.some(x=>Math.abs(a-x)<d);
  const ok=(u,v)=>u>SF_AREA.u0&&u<SF_AREA.u1&&v<SF.BE+6&&northOfMkt(u,v,6)&&!sfPierZone(u,v)&&!sfHall(u,v)&&sfDistRoute(u,v)<170;
  const cobra=(u,v,out)=>{const y=sfRoad(u,v)+.15;const p=sfP(u,v,y);g.cyl(.12,.08,8.6,6,{...GRY,at:[p[0],y+4.3,p[2]]});g.cyl(.2,.2,.7,6,{...GRY,at:[p[0],y+.35,p[2]]});
    const a=sfP(u+out[0]*1.9,v+out[1]*1.9,y+8.7);g.seg([p[0],y+8.5,p[2]],a,.08,GRY);g.box(.75,.16,.32,{...GRY,R:SRy(out[0]?0:PI/2),at:a});
    g.box(.55,.04,.24,{c:0xfff1d0,e:.35,R:SRy(out[0]?0:PI/2),at:[a[0],a[1]-.1,a[2]]})};
  const lantern=(u,v)=>{const y=sfRoad(u,v)+.15;const p=sfP(u,v,y);f.cyl(.24,.2,.9,8,{...GRN,at:[p[0],y+.45,p[2]]});f.cyl(.1,.08,4.2,8,{...GRN,at:[p[0],y+2.9,p[2]]});
    f.cyl(.16,.16,.15,8,{...GRN,at:[p[0],y+1.0,p[2]]});f.cyl(.28,.18,.75,8,{c:0xfff4d8,e:.4,r:.3,at:[p[0],y+5.4,p[2]]});f.cyl(.08,.34,.25,8,{...GRN,at:[p[0],y+5.9,p[2]]});
    f.cyl(.03,.03,.35,6,{...GRN,at:[p[0],y+6.2,p[2]]});g.cyl(.2,.24,.18,8,{...GRN,at:[p[0],y+5.0,p[2]]})};
  const hydrant=(u,v,cap)=>{const y=sfRoad(u,v)+.15;const p=sfP(u,v,y);f.cyl(.15,.17,.62,10,{c:0xece9e1,r:.5,m:.2,at:[p[0],y+.31,p[2]]});f.sph(.17,{c:cap,r:.4,at:[p[0],y+.66,p[2]]},10,6);
    f.cyl(.07,.07,.42,8,{c:0xece9e1,r:.5,R:mulR(SR,eul([0,0,PI/2])),at:[p[0],y+.42,p[2]]})};
  const bin=(u,v)=>{const y=sfRoad(u,v)+.15;sBox(g,u,v,y,.62,.62,1.05,{c:0x2d5a3a,r:.55,m:.3});sBox(g,u,v,y+1.05,.66,.66,.1,{c:0x22442c,r:.5,m:.3})};
  const stopSign=(u,v,face)=>{const y=sfRoad(u,v)+.15;const p=sfP(u,v,y);g.cyl(.04,.04,2.4,6,{...GRY,at:[p[0],y+1.2,p[2]]});
    const N=sgvec(face[0],face[1]);const X=cross3([0,1,0],N);const Rh=mulR(basis(X,[0,1,0],N),eul([PI/2,0,PI/8]));
    g.add(cylP(.38,.38,.03,8),{c:0xb3201d,r:.4,R:Rh,at:add3([p[0],y+2.3,p[2]],sc3(N,.05))});g.add(cylP(.42,.42,.02,8),{c:0xf2f2f2,r:.4,R:Rh,at:add3([p[0],y+2.3,p[2]],sc3(N,.03))})};
  /* along every street near the line, both footpaths */
  const L=KB+.7;let n=0;
  for(const u of NS)for(const sd of[-1,1])for(let v=-420;v<SF.BE;v+=34){const pu=u+sd*L;if(near(v,EW,HW+5)||!ok(pu,v))continue;
    const powell=Math.abs(u)<1&&v<sfV('California');if(powell)lantern(pu,v);else cobra(pu,v,[-sd,0]);n++;
    if(v>1250&&!powell&&R()<.5){const q=sfP(pu-sd*.6,v+17,0);if(okPlace(q[0],q[2],1.5))(SC.extraTrees=SC.extraTrees||[]).push([q[0],q[2],'round',sfRoad(pu,v+17)+.15])}}
  for(const v of EW)for(const sd of[-1,1])for(let u=-1180;u<450;u+=34){const pv=v+sd*L;if(near(u,NS,HW+5)||!ok(u,pv))continue;cobra(u,pv,[0,-sd]);n++;
    if(v>1250&&R()<.5){const q=sfP(u+17,pv-sd*.6,0);if(okPlace(q[0],q[2],1.5))(SC.extraTrees=SC.extraTrees||[]).push([q[0],q[2],'round',sfRoad(u+17,pv)+.15])}}
  /* corners: hydrants, bins, stop signs */
  const CAPS=[0x2d5fa8,0xd8c22a,0xb3201d,0x2b2d2f];
  for(const u of NS)for(const v of EW){if(!ok(u,v))continue;const q=KB+1.6;
    if(R()<.55)hydrant(u+q*(R()<.5?-1:1),v+q*(R()<.5?-1:1),CAPS[R()*4|0]);if(R()<.4)bin(u+(R()<.5?-1:1)*(KB+.9),v+(R()<.5?-1:1)*(HW+2.5))}
  for(const x of sfXings()){if(x.sig||x.k!==x.grp[0])continue;const c=x.c,q=KB+1.0;const ns=x.route==='Powell'||x.route==='Hyde';
    if(ns){stopSign(c[0]-q,c[1]-q,[-1,0]);stopSign(c[0]+q,c[1]+q,[1,0])}else{stopSign(c[0]+q,c[1]-q,[0,-1]);stopSign(c[0]-q,c[1]+q,[0,1])}}
  /* the signals: a post at each lit corner, a head for each way in, the lamps lit in the game */
  const posts=new Map();for(const h of heads){const key=h.gu.map(v=>Math.round(v*2)).join(',');if(!posts.has(key)){posts.set(key,1);const[x,z]=sw(h.gu[0],h.gu[1]);const y0=sfRoad(h.gu[0],h.gu[1])+.15;
      g.cyl(.09,.08,4.1,8,{...GR,at:[x,y0+2.05,z]});g.cyl(.14,.14,.4,8,{...GR,at:[x,y0+.2,z]});g.box(.16,.22,.12,{c:0xd8c22a,r:.5,at:[x,y0+1.1,z]})}
    const N=[h.n[0],0,h.n[1]],X=cross3([0,1,0],N),Rh=basis(X,[0,1,0],N);const off=add3(h.p,sc3(N,.16));
    g.box(.36,1.04,.26,{c:0x1b1c1d,r:.5,R:Rh,at:off});g.box(.62,1.3,.03,{c:0x101112,r:.6,R:Rh,at:add3(off,sc3(N,-.14))});
    for(const dy of[.33,0,-.33]){const lc=add3(off,[N[0]*.14,dy,N[2]*.14]);g.add(cylP(.105,.105,.02,12),{c:0x0a0b0b,r:.15,R:mulR(Rh,eul([PI/2,0,0])),at:lc});
      g.add(cylP(.13,.13,.18,10,false),{c:0x1b1c1d,r:.5,s:[1,1,.5],R:mulR(Rh,eul([PI/2,0,0])),at:add3(lc,[N[0]*.08,.07,N[2]*.08])})}}
  addStatic(g.mesh());addStatic(f.mesh())}

/* ---------- people on the pavements: busiest round Union Square, on Nob Hill and at the wharf, thinner on the hill
   streets between ---------- */
function sfPedestrians(R){const W=SC.walkers=[];const KB=SF.KB,HW=SF.HW;
  const busy=(u,v)=>v<330&&Math.abs(u)<200?.75:v>2380?.7:Math.abs(v-sfV('California'))<120&&u>-400?.45:.22;
  const put=(u,v)=>{const[x,z]=sw(u,v);if(!okPlace(x,z,.6)||sfPierZone(u,v)||sfHall(u,v)||!northOfMkt(u,v,4))return;W.push([x,sfRoad(u,v)+.15,z,R()*2*PI])};
  for(const[a,b]of SF_SEGS()){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);const d=[(b[0]-a[0])/L,(b[1]-a[1])/L];
    for(let t=0;t<L;t+=6)for(const sd of[-1,1]){const u=a[0]+d[0]*t,v=a[1]+d[1]*t;if(R()>busy(u,v))continue;const off=sd*(KB+1+R()*2.6);put(u+d[1]*off+(R()-.5)*3*d[0],v-d[0]*off+(R()-.5)*3*d[1])}}
  // the queue for the cable car at Powell & Market, and the crowd at the wharf turntable
  for(let k=0;k<34;k++)put(SF.TO+6.4+R()*2.4,-90+k*1.1+R()*.4);for(let k=0;k<26;k++)put(SF.TB[0]+(R()-.5)*26,SF.TB[1]-12+(R()-.5)*16)}

/* ---------- the city west of Van Ness to the edge of the ground (Pacific Heights, Cow Hollow, the Marina, the
   Western Addition): plain buildings round each block, so the ground never shows bare beyond the drawn streets ---------- */
function sfOuter(R){const g=new GB();const HW=SF.HW,BU=SF_COL,BV=SF_BLK;const x0=GX0+30,x1=GX0+GNX*TST-30,z0=GZ0+30,z1=GZ0+GNZ*TST-30;
  const inT=(u,v)=>{const[x,z]=sw(u,v);return x>x0&&x<x1&&z>z0&&z<z1};
  for(let i=-40;i<40;i++)for(let j=-6;j<28;j++){const ua=-1173.6+i*BU,va=-314.34+j*BV,ub=ua+BU,vb=va+BV;const uc=(ua+ub)/2,vc=(va+vb)/2;
    if(uc>SF_AREA.u0-80)continue;   // sfBlocks and the skyline have the rest
    if(!inT(uc,vc)||!inT(ua,va)||!inT(ub,vb)||!inT(ua,vb)||!inT(ub,va))continue;
    if(!northOfMkt(uc,vc,30)||sfPierZone(uc,vc)||sfRoad(uc,vc)<2||sfRoad(ua+HW,va+HW)<1.5||sfRoad(ub-HW,vb-HW)<1.5)continue;
    const A=[ua+HW,va+HW],B=[ub-HW,vb-HW];const dp=22,res=vc>1000||uc<-1400;
    // the long sides (along u) and the short ends, lots of 8-18 m
    for(const side of[0,1]){const v0=side?B[1]-dp/2:A[1]+dp/2;let u=A[0];while(u<B[0]-6){const w=Math.min(8+R()*10,B[0]-u);const h=res?8+R()*8:10+R()*22;
        sfPlain(g,u+w/2,v0,w-.2,dp,h,R,res?'res':R()<.5?'stuc':'stone');u+=w}}
    for(const side of[0,1]){const u0=side?B[0]-dp/2:A[0]+dp/2;let v=A[1]+dp;while(v<B[1]-dp-4){const w=Math.min(8+R()*8,B[1]-dp-v);const h=res?8+R()*8:10+R()*18;
        sfPlain(g,u0,v+w/2,dp,w-.2,h,R,res?'res':'stuc');v+=w}}}
  addStatic(g.mesh())}
