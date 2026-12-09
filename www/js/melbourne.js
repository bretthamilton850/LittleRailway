'use strict';
/* ---------- scene: Melbourne's City Circle tram (route 35) round the Hoddle Grid ----------
   Real scale. The grid is turned 20 degrees: Flinders St runs east-north-east. In grid coordinates u runs east along
   Flinders St from Spencer St and v runs north up Spencer St from Flinders St; the nine north-south streets are a
   chain and ten chains apart (201 m between centre lines), so are the five main east-west streets, each 99 ft (30 m)
   between the building lines, with the "little" streets (10 m) half way between. The route runs clockwise: west along
   Flinders St, north up Harbour Esplanade in Docklands, east along La Trobe St and south down Spring St, on the
   outer of the two tracks in the middle of the road (trams keep left like the cars). */
const MCs=Math.cos(20*PI/180),MSn=Math.sin(20*PI/180);
const mw=(u,v)=>[u*MCs-v*MSn,-u*MSn-v*MCs];          // grid -> world x,z
const ml=(x,z)=>[x*MCs-z*MSn,-x*MSn-z*MCs];          // world -> grid (the same matrix)
const MR=basis([MCs,0,-MSn],[0,1,0],[MSn,0,MCs]);    // local x along u, local z along -v (south)
const MRy=a=>mulR(MR,eul([0,a,0]));
const MEL={NS:[['Spencer',0],['King',201],['William',402],['Queen',603],['Elizabeth',804],['Swanston',1005],['Russell',1206],['Exhibition',1407],['Spring',1608]],
  EW:[['Flinders',0],['Collins',201],['Bourke',402],['Lonsdale',603],['La Trobe',804]],LITTLE:[100.5,301.5,502.5,703.5],
  HARB:-480,HW:15,KB:10.5,TO:1.75,R:20,
  YARD:[-235,-45],            // the railway corridor west of Spencer St (Southern Cross station and its yards)
  STN_SX:[-235,-45,215,790]}; // Southern Cross under its wave roof
/* street level (m above the harbour): up from Flinders St to La Trobe St and towards Spring St, down into the old creek
   valley along Elizabeth St; west of Spencer St down to Docklands, La Trobe St staying up on its bridge over the yards */
function melRoad(u,v){const vv=clamp(v,-40,900),uu=clamp(u,-600,1750);
  let h=4.2+.0205*Math.max(0,vv)+.0044*Math.max(0,Math.min(uu,1640))-(2.6+5.2*clamp(vv/804,0,1))*Math.exp(-(((uu-804)/165)**2));
  const lt=Math.exp(-(((v-804)/26)**4));
  const w=lerp(sstep(-240,-10,u),sstep(-430,-30,u),lt);
  return lerp(2.6,h,w)}
const melG=(u,v,dy=0)=>{const[x,z]=mw(u,v);return[x,melRoad(u,v)+dy,z]};
const melP=(u,v,y)=>{const[x,z]=mw(u,v);return[x,y,z]};
/* the Yarra's north bank (v) at u, and its width */
const yarraN=u=>-150-Math.max(0,u-1050)*.55-6*Math.sin(u/140);
const inYard=(u,v)=>u>MEL.YARD[0]&&u<MEL.YARD[1]&&v>24&&v<1100;   // north of Flinders St's footpath
/* the route: the outer track round a rectangle with 20 m corners, starting on Flinders St east of Swanston St */
function melRoute(){const o=MEL.TO,r=MEL.R,W=MEL.HARB-o,E=1608+o,S=-o,N=804+o;const pts=[];
  const line=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/6));for(let k=0;k<n;k++){const t=k/n;pts.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}};
  const arc=(cu,cv,a0,a1)=>{const n=10;for(let k=0;k<n;k++){const a=lerp(a0,a1,k/n);pts.push([cu+Math.cos(a)*r,cv+Math.sin(a)*r])}};
  // s = 0 on La Trobe St just short of the points for the Nicholson St branch, so the branch's own s (which carries on
  // from the points) never runs past the end of the loop
  line([MEL_U0,N],[E-r,N]);arc(E-r,N-r,PI/2,0);line([E,N-r],[E,S+r]);arc(E-r,S+r,0,-PI/2);line([E-r,S],[W+r,S]);arc(W+r,S+r,-PI/2,-PI);line([W,S+r],[W,N-r]);arc(W+r,N-r,PI,PI/2);line([W+r,N],[MEL_U0,N]);
  return pts}
const MEL_U0=1530;
/* ---------- the Nicholson St branch and its depot ----------
   Points on La Trobe St just short of the Spring St corner (J) turn the tram left onto the west track of Spring St,
   north up Nicholson St (past Victoria Pde, Gertrude St and Johnston St, each with its lights) to the depot, round the
   balloon loop through the car shed and back down the east track, which runs straight across La Trobe St onto Spring
   St, joining the City Circle at the end of the corner (M). Grid points every ~2 m, from J to M. */
const MEL_BR={X:[['Victoria Pde',1040,14.5],['Gertrude St',1300,10.5],['Johnston St',1560,10.5]],VD:1720,UE:1740,R2:14,R3:16,SHED:[1652,1728,1716,1786]};
function melBranch(){if(SITES.__melBr)return SITES.__melBr;const o=MEL.TO,r=MEL.R,N=804+o,E=1608+o,uW=1608-o,{VD,UE,R2,R3}=MEL_BR;const pts=[];
  const line=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/2));for(let k=0;k<n;k++){const t=k/n;pts.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}};
  const arc=(cu,cv,rr,a0,a1)=>{const n=Math.max(6,Math.round(Math.abs(a1-a0)*rr/2));for(let k=0;k<n;k++){const a=lerp(a0,a1,k/n);pts.push([cu+Math.cos(a)*rr,cv+Math.sin(a)*rr])}};
  const J=[uW-r,N];arc(uW-r,N+r,r,-PI/2,0);line([uW,N+r],[uW,VD]);arc(uW+R2,VD,R2,PI,PI/2);line([uW+R2,VD+R2],[UE,VD+R2]);
  arc(UE,VD+R2+R3,R3,-PI/2,PI/2);line([UE,VD+R2+2*R3],[E+R2,VD+R2+2*R3]);arc(E+R2,VD+R2+2*R3-R2,R2,PI/2,PI);line([E,VD+2*R3],[E,N-r]);pts.push([E,N-r]);
  const cum=cumG(pts),Lb=cum[cum.length-1];
  const[jx,jz]=mw(...J),[mx,mz]=mw(E,N-r);const sp=nearestS(jx,jz),sm=nearestS(mx,mz);
  const dAt=q=>cum[nearIdx(pts,q)];
  const B={pts,cum,Lb,sp,sm,dAt,uW,E,VD,R2,R3,
    dN:v=>dAt([uW,v]),dS:v=>dAt([E,v]),
    shed:[dAt([MEL_BR.SHED[0],VD+R2]),dAt([MEL_BR.SHED[1],VD+R2])]};
  SITES.__melBr=B;return B}
function sceneMelbourne(){const G2=melRoute();const pts=G2.map(([u,v])=>{const[x,z]=mw(u,v);return[x,melRoad(u,v)-.12,z]});
  const tram=(name,u,v,o={})=>{const[x,z]=mw(u,v);return Object.assign({name,at:[x,z],len:platLen('melbourne'),style:'tram',side:-1,ph:.42,pl:[2.1,3.7,1.55],people0:12,sign:'#00653a',signText:'#ffffff'},o)};
  const stations=[tram('Parliament',1608+MEL.TO,438),tram('Flinders Street Station',940,-MEL.TO,{people0:18}),tram('Market Street',545,-MEL.TO),tram('Docklands',MEL.HARB-MEL.TO,443),
    tram('Melbourne Central',848,804+MEL.TO,{people0:16}),tram('State Library',1048,804+MEL.TO),tram('Russell Street',1290,804+MEL.TO)];   // in order round from s = 0
  const park=(u,v)=>{for(const[a,b,c,d]of MEL_PARKS)if(u>a&&u<b&&v>c&&v<d)return 1;return 0};
  return{id:'melbourne',closed:true,cell:12,margin:700,extra:[mw(1300,1990),mw(1880,1990),mw(1880,1500)],   // the Nicholson St branch and depot
  flatW:4,water:0,water3:0x1e4a5a,wshallow:0x3f7f86,grass:true,street:true,amb:1.55,
  sky:{top:0x3c7bd0,hor:0xcfe0ef,sun:[.22,.82,-.52],sunC:0xfff1dc,gnd:0x7d7c70,cloud:.55,exp:.86,fog:1/3400},
  g:{snowL:-999,sandL:.6},tp:{grassA:0x4a6b32,grassB:0x6c8a3c,dry:0x8f8a60,rock:0x8a8478,snow:0xffffff,sand:0x8f8c86,grav:0x8a8780},pts,
  paveF(x,z){const[u,v]=ml(x,z);return park(u,v)?0:.92},grassK(x,z){const[u,v]=ml(x,z);return park(u,v)?1:0},
  nat(x,z){const[u,v]=ml(x,z);let h=melRoad(u,v)-.3;
    if(inYard(u,v))h=2.25;
    if(u<-528&&v>-260&&v<1150)h=lerp(h,-6,sstep(-528,-560,u));                                   // Victoria Harbour
    const yb=yarraN(u);if(u>-760&&u<1500&&v<yb){h=v>yb-110?lerp(h,-5,sstep(yb,yb-22,v)):3.0;if(v<=yb-110)h=lerp(-5,3,sstep(yb-110,yb-130,v))}   // the Yarra and Southbank
    if(u<-528&&v<=-260)h=-6;
    if(u<-640&&v>1150)h=2.6;
    return h},
  flags(){const s0=nearestS(...mw(-250,804+MEL.TO)),s1=nearestS(...mw(-25,804+MEL.TO));flagRange(Math.min(s0,s1),Math.max(s0,s1),F_NOBRIDGE)},
  stations,
  trees:{n:5200,t:[['round',.8],['bush',.2]],dens:(x,z,h,d)=>{const[u,v]=ml(x,z);if(h<1.2)return 0;return park(u,v)?.9:0}},
  decorate(R){buildMelbourne(R)}}}
SCENES.melbourne=sceneMelbourne;
/* parks: [u0,u1,v0,v1] */
const MEL_PARKS=[[1300,1580,1060,1285],[268,470,822,1070],[1735,1980,30,330],[1640,1960,840,1180],[1200,1620,-220,-75],[-470,-300,-150,-40],[1770,2000,480,640],[1640,1760,500,640]];

/* ---------- geometry helpers in grid coordinates ---------- */
const gvec=(du,dv)=>[du*MCs-dv*MSn,0,-du*MSn-dv*MCs];
/* a surface over the grid rectangle following the street level (yf(u,v) overrides it), dy above it */
function melPatch(g,u0,v0,u1,v1,dy,o,st=10,yf,want=[0,1,0]){const nu=Math.max(1,Math.ceil(Math.abs(u1-u0)/st)),nv=Math.max(1,Math.ceil(Math.abs(v1-v0)/st));const p=[],n=[],uv=[],i=[];
  for(let b=0;b<=nv;b++)for(let a=0;a<=nu;a++){const uu=lerp(u0,u1,a/nu),vv=lerp(v0,v1,b/nv);const[x,z]=mw(uu,vv);p.push(x,(yf?yf(uu,vv):melRoad(uu,vv))+dy,z);n.push(...want);uv.push(uu/6,vv/6)}
  for(let b=0;b<nv;b++)for(let a=0;a<nu;a++){const k=b*(nu+1)+a;i.push(k,k+nu+1,k+1,k+1,k+nu+1,k+nu+2)}
  upFace(p,i,want);g.add({p,n,u:uv,i},o)}
/* flip the winding of a face list so the first face's normal points along want */
function upFace(p,i,want){if(i.length<3)return;const P=k=>[p[k*3],p[k*3+1],p[k*3+2]];const a=P(i[0]),b=P(i[1]),c=P(i[2]);const n=cross3(sub3(b,a),sub3(c,a));
  if(dot3(n,want)<0)for(let k=0;k<i.length;k+=3){const t=i[k+1];i[k+1]=i[k+2];i[k+2]=t}}
/* a vertical face along the grid line a->b from y0 to y1 above the street level (or absolute when abs), facing out (grid) */
function melWall(g,a,b,y0,y1,out,o,st=10,abs=false){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/st));const p=[],nn=[],uv=[],i=[];const N=gvec(out[0],out[1]);
  for(let k=0;k<=n;k++){const u=lerp(a[0],b[0],k/n),v=lerp(a[1],b[1],k/n);const[x,z]=mw(u,v);const h=abs?0:melRoad(u,v);const t=k/n*L;
    p.push(x,h+y0,z,x,h+y1,z);nn.push(...N,...N);uv.push(t/3,y0/3,t/3,y1/3)}
  for(let k=0;k<n;k++){const q=k*2;i.push(q,q+2,q+1,q+1,q+2,q+3)}upFace(p,i,N);g.add({p,n:nn,u:uv,i},o)}
/* a box standing on the street (its base at the lowest corner, sunk a little), grid-aligned: centre u,v, size su x sv */
function melBoxOn(g,u,v,su,sv,h,o,rot=0,lift=0){let y=1e9;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])y=Math.min(y,melRoad(u+a*su/2,v+b*sv/2));
  const at=melP(u,v,y+lift+h/2-.4);g.box(su,h+.8,sv,Object.assign({R:rot?MRy(rot):MR,at:[at[0],y+lift+(h-.8)/2+.4,at[2]]},o));return y+lift}
/* a frame on a facade: origin at grid (u,v) on the street level y0, x along the frontage, z out towards the street */
function melFace(u,v,out,y0){const N=gvec(out[0],out[1]);const X=cross3([0,1,0],N);const R=basis(X,[0,1,0],N);const[x,z]=mw(u,v);const o=[x,y0,z];
  return{R,o,X,N,P:(a,h,d)=>[o[0]+X[0]*a+N[0]*d,o[1]+h,o[2]+X[2]*a+N[2]*d],Ry:t=>mulR(R,eul([0,t,0]))}}

/* ---------- the signalled intersections along the route, and the traffic lanes ----------
   leg: F Flinders St (westbound, v=0), H Harbour Esplanade (northbound, u=-480), L La Trobe St (eastbound, v=804),
   S Spring St (southbound, u=1608). A cross street meets the route as a crossroads (X: traffic straight across both
   halves) or a T from one side (cars come up to the lights and turn left or right into the route street). */
const MEL_X=[
  ['F','Russell',1206,'Tn'],['F','Swanston',1005,'Ts'],['F','Elizabeth',804,'Tn'],['F','Queen',603,'Tn'],['F','William',402,'Tn'],['F','King',201,'Tn'],['F','Spencer',0,'Tn'],
  ['H','Collins St',230,'Te'],
  ['L','Spencer',0,'X'],['L','King',201,'X'],['L','William',402,'X1'],['L','Queen',603,'X'],['L','Elizabeth',804,'X1'],['L','Swanston',1005,'none'],['L','Russell',1206,'X'],['L','Exhibition',1407,'X'],
  ['S','Lonsdale',603,'Tw'],['S','Bourke',402,'Tw'],['S','Collins',201,'Tw'],
  ['F','Exhibition',1407,'Tn']];
const MEL_LEG={F:{d:[-1,0]},H:{d:[0,1]},L:{d:[1,0]},S:{d:[0,-1]}};
const L90=d=>[-d[1],d[0]],R90=d=>[d[1],-d[0]];
function melXings(){if(SITES.__melX)return SITES.__melX;const out=[];const cyc=48;
  MEL_X.forEach(([leg,name,at,kind],k)=>{const g=MEL_LEG[leg];
    // the crossing's centre in grid coordinates, the cross street's direction (unit), its half width
    const ctr=leg==='F'?[at,0]:leg==='L'?[at,804]:leg==='H'?[MEL.HARB,at]:[1608,at];const cdir=g.d[0]?[0,1]:[1,0];
    const hw=MEL.KB;   // all the cross streets are main streets (30 m)
    const along=leg==='F'||leg==='L'?ctr[0]:ctr[1];   // coordinate along the route street
    const sgn=leg==='F'||leg==='S'?-1:1;               // travel direction along that coordinate
    const lf=L90(g.d);const pt=(a,lat)=>[ctr[0]+g.d[0]*a+lf[0]*lat,ctr[1]+g.d[1]*a+lf[1]*lat];   // a along travel from the centre, lat to the left
    const trk=pt(0,MEL.TO);const[tx,tz]=mw(trk[0],trk[1]);const sc=nearestS(tx,tz);
    out.push({k,leg,name,kind,ctr,cdir,pt,rt:g.d,rl:lf,trk,sc,s0:sc-hw-2.5,s1:sc+hw+2.5,stop:sc-hw-4.5,off:(k*17.3)%cyc,cyc,lanes:[]})});
  SITES.__melX=out;return out}
/* a rounded rectangle round the route at lateral offset o from the street centre lines (outward +), clockwise or not,
   as grid points every ~3 m starting on Flinders St at u0 */
function melRing(o,cw,u0=1150){const r=MEL.R+o,W=MEL.HARB-o,E=1608+o,S=-o,N=804+o;const pts=[];
  const line=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/3));for(let k=0;k<n;k++){const t=k/n;pts.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}};
  const arc=(cu,cv,a0,a1)=>{const n=Math.max(4,Math.round(Math.abs(a1-a0)*r/3));for(let k=0;k<n;k++){const a=lerp(a0,a1,k/n);pts.push([cu+Math.cos(a)*r,cv+Math.sin(a)*r])}};
  line([u0,S],[W+r,S]);arc(W+r,S+r,-PI/2,-PI);line([W,S+r],[W,N-r]);arc(W+r,N-r,PI,PI/2);line([W+r,N],[E-r,N]);arc(E-r,N-r,PI/2,0);line([E,N-r],[E,S+r]);arc(E-r,S+r,0,-PI/2);line([E-r,S],[u0,S]);
  if(!cw){pts.reverse()}return pts}
const cumG=pts=>{const c=[0];for(let k=1;k<pts.length;k++)c.push(c[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));return c};
const nearIdx=(pts,q)=>{let b=0,bd=1e18;pts.forEach((p,k)=>{const d=(p[0]-q[0])**2+(p[1]-q[1])**2;if(d<bd){bd=d;b=k}});return b};
/* every lane the cars drive: the two lanes round the route (one each way, beside the tram tracks) and the lanes of
   the cross streets, with where each one must stop for its lights and where it crosses the tram's track */
function melTraffic(){const X=melXings();const KB=MEL.KB,LO=8.35;const lanes=[];
  const outer=melRing(LO,true),inner=melRing(-LO,false);
  const loopLane=(pts,dirSign)=>{const cum=cumG(pts);const xs=[];
    for(const x of X){const tv=[x.rt[0]*dirSign,x.rt[1]*dirSign];const lat=dirSign>0?LO:-LO;
      const sp=[x.ctr[0]-tv[0]*(KB+4.5)+x.rl[0]*lat,x.ctr[1]-tv[1]*(KB+4.5)+x.rl[1]*lat];const i=nearIdx(pts,sp);xs.push([x.k,cum[i],'m',-1,-1])}
    xs.sort((a,b)=>a[1]-b[1]);return{g:pts,cum,xs,loop:true,join:null}};
  lanes.push(loopLane(outer,1),loopLane(inner,-1));
  const zone=(x,q)=>{const d=[q[0]-x.trk[0],q[1]-x.trk[1]];return Math.abs(d[0]*x.rl[0]+d[1]*x.rl[1])};   // distance across the route from the tram's track
  const mark=(x,L)=>{let b0=-1,b1=-1;L.g.forEach((q,k)=>{if(zone(x,q)<2.7){if(b0<0)b0=L.cum[k];b1=L.cum[k]}});return[b0,b1]};
  for(const x of X){const P=(h,xo,y)=>{const l=L90(h);return[x.ctr[0]+l[0]*xo+h[0]*y,x.ctr[1]+l[1]*xo+h[1]*y]};
    if(x.kind==='X'||x.kind==='X1'){for(const h of[x.cdir,[-x.cdir[0],-x.cdir[1]]])for(const off of x.kind==='X'?[5.2,8.4]:[6.8]){const g=[];for(let y=-160;y<=160;y+=3)g.push(P(h,off,y));
        const L={g,cum:cumG(g),loop:false,join:null};const[b0,b1]=mark(x,L);L.xs=[[x.k,160-KB-3.5,'c',b0,b1]];lanes.push(L)}}
    else if(x.kind[0]==='T'){const from={n:[0,1],s:[0,-1],e:[1,0],w:[-1,0]}[x.kind[1]];const h=[-from[0],-from[1]];   // heading in towards the route
      // the route street's lateral axis seen from this approach: y along h, 0 on the route's centre line
      for(const turn of['L','R']){const g=[];const off=turn==='L'?8.4:5.2,r=turn==='L'?6:8;const yt=turn==='L'?-LO:LO;
        for(let y=-160;y<yt-r;y+=3)g.push(P(h,off,y));
        const cx=turn==='L'?off+r:off-r,cy=yt-r;for(let k=0;k<=8;k++){const a=k/8*PI/2;g.push(turn==='L'?P(h,cx-Math.cos(a)*r,cy+Math.sin(a)*r):P(h,cx+Math.cos(a)*r,cy+Math.sin(a)*r))}
        const L={g,cum:cumG(g),loop:false};const[b0,b1]=mark(x,L);L.xs=[[x.k,160-KB-3.5,'c',b0,b1]];
        // where it joins the lane round the route: the left turners the far one (against the tram), right turners the tram's way
        const ring=turn==='L'?(dot2(L90(h),x.rt)>0?lanes[0]:lanes[1]):(dot2(R90(h),x.rt)>0?lanes[0]:lanes[1]);const end=g[g.length-1];
        L.join=[ring===lanes[0]?0:1,ring.cum[nearIdx(ring.g,end)]];lanes.push(L)}}}
  /* the other trams: W and G classes the other way round the City Circle on the inner track, and up and down the
     tram streets that cross it (William, Elizabeth and Swanston), all obeying the lights and calling at stops */
  const TO=MEL.TO,tlanes=[];
  {const pts=melRing(-TO,false),cum=cumG(pts),xs=[];
    for(const x of X){const tv=[-x.rt[0],-x.rt[1]];const sp=[x.ctr[0]-tv[0]*(KB+4.5)-x.rl[0]*TO,x.ctr[1]-tv[1]*(KB+4.5)-x.rl[1]*TO];xs.push([x.k,cum[nearIdx(pts,sp)],'m',-1,-1])}
    xs.sort((a,b)=>a[1]-b[1]);
    // its stops: mid-block, so a tram standing at one never blocks an intersection
    const stops=[[300,TO],[700,TO],[1105,TO],[MEL.HARB+TO,330],[500,804-TO],[905,804-TO],[1305,804-TO],[1608-TO,300]].map(q=>cum[nearIdx(pts,q)]).sort((a,b)=>a-b);   // mid-block, clear of every intersection
    tlanes.push({g:pts,cum,xs,loop:true,stops})}
  const tzone=(x,q)=>{const d=[q[0]-x.trk[0],q[1]-x.trk[1]];return Math.abs(d[0]*x.rl[0]+d[1]*x.rl[1])};
  for(const[u,v0]of[[402,40],[804,40],[1005,-150]])for(const dir of[1,-1]){
    const lat=dir>0?-TO:TO,g=[];const a=dir>0?v0:1060,b=dir>0?1060:v0;for(let k=0;k<=Math.round(Math.abs(b-a)/3);k++)g.push([u+lat,lerp(a,b,k/Math.round(Math.abs(b-a)/3))]);
    const L={g,cum:cumG(g),loop:false,xs:[]};
    for(const x of X){if(Math.abs(x.ctr[0]-u)>1||(x.leg!=='F'&&x.leg!=='L'))continue;
      const vs=x.ctr[1]-dir*(KB+4.5);let b0=-1,b1=-1;g.forEach((q,k)=>{if(tzone(x,q)<3.9){if(b0<0)b0=L.cum[k];b1=L.cum[k]}});
      L.xs.push([x.k,L.cum[nearIdx(g,[u+lat,vs])],'c',b0,b1])}
    L.xs.sort((p,q)=>p[1]-q[1]);L.stops=[300,660].map(v=>L.cum[nearIdx(g,[u+lat,v])]).sort((p,q)=>p-q);tlanes.push(L)}
  /* the lights: a head on each corner post for each way in, facing it */
  const heads=[];for(const x of X){const c=(a,b)=>[x.ctr[0]+x.rt[0]*a+x.rl[0]*b,x.ctr[1]+x.rt[1]*a+x.rl[1]*b];const q=KB+1.3;
    const add=(pt,f,gp,y=3.0)=>{const[xx,zz]=mw(pt[0],pt[1]);const n=gvec(f[0],f[1]);heads.push({k:x.k,g:gp,p:[xx,melRoad(pt[0],pt[1])+y,zz],n:[n[0],n[2]],gu:pt,f})};
    add(c(-q,q),[-x.rt[0],-x.rt[1]],'m');add(c(q,q),[-x.rt[0],-x.rt[1]],'m',3.0);add(c(q,-q),x.rt,'m');add(c(-q,-q),x.rt,'m',3.0);
    const sides=x.kind==='X'||x.kind==='X1'?[1,-1]:x.kind[0]==='T'?[dot2({n:[0,1],s:[0,-1],e:[1,0],w:[-1,0]}[x.kind[1]],x.rl)>0?1:-1]:[1,-1];
    for(const sd of sides){if(sd>0)add(c(q,q),x.rl,'c',2.6);else add(c(-q,-q),[-x.rl[0],-x.rl[1]],'c',2.6)}}
  /* ---- the Nicholson St branch ----
     Its crossings carry on from the route's (k from X.length) and use the tram's s on the branch (sp + distance from
     the points, br). Each cross street is met twice, going up the west track and coming down the east track, two
     crossings sharing one set of lights. Pseudo-crossings (no lights) mark where cars give way to a tram on the
     branch: through the points at La Trobe St, back across it onto Spring St, and in and out of the depot gate. */
  const B=melBranch(),BX=[],bk=()=>X.length+BX.length;
  const bx=(name,d0,d1,stopd,off,pseudo,dr)=>{const x={k:bk(),name,s0:B.sp+d0,s1:B.sp+d1,sc:B.sp+(d0+d1)/2,stop:B.sp+stopd,off,br:true,pseudo:!!pseudo,dr};BX.push(x);return x};
  const nearTrack=(q,d0,d1,lim)=>{for(let k=0;k<B.pts.length;k++){const d=B.cum[k];if(d<d0||d>d1)continue;if(Math.hypot(B.pts[k][0]-q[0],B.pts[k][1]-q[1])<lim)return true}return false};
  const brange=(L,d0,d1,lim=3.2)=>{let b0=-1,b1=-1;L.g.forEach((q,k)=>{if(nearTrack(q,d0,d1,lim)){if(b0<0)b0=L.cum[k];b1=L.cum[k]}});return[b0,b1]};
  const nLanes=[];
  {const nb=[],sb=[];for(let v=832;v<=1950;v+=3)nb.push([1608-LO,v]);for(let v=1950;v>=782;v-=3)sb.push([1608+LO,v]);
    nLanes.push({g:nb,cum:cumG(nb),loop:false,xs:[],join:null},{g:sb,cum:cumG(sb),loop:false,xs:[],join:null})}
  for(const[nm,v,hw]of MEL_BR.X){const off=(bk()*17.3)%48;const dn=B.dN(v),ds=B.dS(v);
    const xn=bx(nm+' & Nicholson St',dn-hw-2.5,dn+hw+2.5,dn-hw-4.5,off,false,1),xs2=bx(nm+' & Nicholson St',ds-hw-2.5,ds+hw+2.5,ds-hw-4.5,off,false,-1);
    // the lights: Nicholson St's both ways (on xn's and xs2's k: the same timing), the cross street's both ways
    const add=(pt,f,gp,k,y=3.0)=>{const[xx,zz]=mw(pt[0],pt[1]);const nv=gvec(f[0],f[1]);heads.push({k,g:gp,p:[xx,melRoad(pt[0],pt[1])+y,zz],n:[nv[0],nv[2]],gu:pt,f})};
    const q=KB+1.3,qv=hw+1.3;
    add([1608-q,v-qv],[0,-1],'m',xn.k);add([1608+q,v-qv],[0,-1],'m',xn.k,3.0);add([1608+q,v+qv],[0,1],'m',xs2.k);add([1608-q,v+qv],[0,1],'m',xs2.k,3.0);
    add([1608-q,v+qv],[-1,0],'c',xn.k,2.6);add([1608+q,v-qv],[1,0],'c',xn.k,2.6);
    // the cross street's lanes, keeping left, across both tracks
    for(const h of[[1,0],[-1,0]])for(const lo of hw>12?[5.2,8.4]:[6.8]){const l=L90(h),g=[];for(let y=-170;y<=170;y+=3)g.push([1608+h[0]*y+l[0]*lo,v+h[1]*y+l[1]*lo]);
      const L={g,cum:cumG(g),loop:false,join:null};let b0=-1,b1=-1;g.forEach((pq,kq)=>{if(Math.abs(pq[0]-1608)<1.75+3.2){if(b0<0)b0=L.cum[kq];b1=L.cum[kq]}});
      const st=170-KB-3.5;L.xs=[[xn.k,st,'c',b0,b1],[xs2.k,st,'c',b0,b1]];lanes.push(L)}
    nLanes[0].xs.push([xn.k,nLanes[0].cum[nearIdx(nLanes[0].g,[1608-LO,v-hw-4.5])],'m',-1,-1]);
    nLanes[1].xs.push([xs2.k,nLanes[1].cum[nearIdx(nLanes[1].g,[1608+LO,v+hw+4.5])],'m',-1,-1])}
  // the give-way places, and which lanes give way there
  const gw=(name,d0,d1,Ls)=>{const x=bx(name,d0-2,d1+2,d0-4,0,true,0);for(const L of Ls){const[b0,b1]=brange(L,d0,d1);if(b0>=0)L.xs.push([x.k,b0-2.5,'n',b0,b1])}};
  gw('Spring St & La Trobe St',0,40,[lanes[0]]);gw('Spring St & La Trobe St',B.Lb-48,B.Lb,[lanes[0]]);
  gw('the depot gate',B.dN(MEL_BR.VD-10),B.dAt([1636,MEL_BR.VD+MEL_BR.R2]),[nLanes[1]]);gw('the depot gate',B.dAt([1636,MEL_BR.VD+MEL_BR.R2+2*MEL_BR.R3]),B.dS(MEL_BR.VD+2*MEL_BR.R3-10),[nLanes[1]]);
  // Nicholson St's southbound cars merge onto Spring St's at the end; the last entry is the merge's own gate
  {const L=nLanes[1],e=L.g[L.g.length-1];const jx=bx('Spring St & La Trobe St',-999,-998,-999,0,true,0);L.xs.push([jx.k,L.cum[L.cum.length-1]-3,'n',-1,-1]);L.join=[0,lanes[0].cum[nearIdx(lanes[0].g,e)]]}
  for(const L of[...nLanes,lanes[0]])L.xs.sort((a,b)=>a[1]-b[1]);
  lanes.push(...nLanes);
  // what the game needs of the branch itself
  {const sh=B.shed;const PK=(u,v,a)=>{const[x,z]=mw(u,v);const f=gvec(Math.cos(a),Math.sin(a));return{p:[+x.toFixed(2),+(melRoad(u,v)).toFixed(2),+z.toFixed(2)],f:[+f[0].toFixed(4),+f[2].toFixed(4)]}};
    SITES.branch={sp:B.sp,sm:B.sm,Lb:B.Lb,name:'Nicholson St Depot',pts:B.pts.flatMap(q=>{const[x,z]=mw(q[0],q[1]);return[+x.toFixed(2),+(melRoad(q[0],q[1])-.12).toFixed(2),+z.toFixed(2)]}),
      park:[B.sp+sh[0]+2,B.sp+sh[1]-2],
      parked:[Object.assign(PK(1690,1745.5,PI),{k:['gclass','gmid_gclass','rearcab_gclass']}),Object.assign(PK(1668,1755,PI),{k:['zclass']}),Object.assign(PK(1702,1755,PI),{k:['wclass']})]}}
  const toW=L=>{const w=[];for(const q of L.g){const[xx,zz]=mw(q[0],q[1]);w.push(+xx.toFixed(2),+(melRoad(q[0],q[1])+.02).toFixed(2),+zz.toFixed(2))}return w};
  SITES.traffic={cyc:48,green:[0,24],amber:[24,27],cgreen:[29,44],camber:[44,47],
    xings:X.map(x=>({name:x.name+(x.leg==='F'?' & Flinders St':x.leg==='L'?' & La Trobe St':x.leg==='S'?' & Spring St':' & Harbour Esplanade'),s0:x.s0,s1:x.s1,stop:x.stop,sc:x.sc,off:x.off})).concat(BX.map(x=>({name:x.name,s0:x.s0,s1:x.s1,stop:x.stop,sc:x.sc,off:x.off,br:true,pseudo:x.pseudo}))),
    lanes:lanes.map(L=>({p:toW(L),loop:L.loop,xs:L.xs,join:L.join||null})).concat(tlanes.map((L,j)=>({p:toW(L),loop:L.loop,xs:L.xs,join:null,tram:true,stops:L.stops,
      /* the cross-street lines are shuttles: at each end a tram changes ends onto the other track */next:L.loop?null:lanes.length+(j%2===1?j+1:j-1)}))),heads:heads.map(h=>({k:h.k,g:h.g,p:h.p.map(v=>+v.toFixed(3)),n:h.n.map(v=>+v.toFixed(4))}))};
  return{X,lanes,heads}}
const dot2=(a,b)=>a[0]*b[0]+a[1]*b[1];
const sgap=(a,b)=>mod(b-a+TR.L/2,TR.L)-TR.L/2;   // signed shortest distance along the loop

/* ---------- streets: asphalt, bluestone kerbs, footpaths, the second track, the tram tracks of the cross streets,
   stop lines and pedestrian crossings ---------- */
const MEL_M={ROAD:{c:0x3a3c40,r:.9,mode:5},LANE:{c:0x45474b,r:.88,mode:5},FOOT:{c:0x9a9893,r:.85,mode:10},KERB:{c:0x5d5e61,r:.8,mode:7},
  WL:{c:0xe9e7df,r:.55},YL:{c:0xe3bf2c,r:.55},RAIL:{c:0xc2c6cc,r:.22,m:.95},GRV:{c:0x18191a,r:.9},BOARD:{c:0x8a6e52,r:.85,mode:2}};
function melStreets(){const rd=new GB(),fp=new GB(),mk=new GB();const{ROAD,FOOT,KERB,WL,YL,RAIL,GRV}=MEL_M;const NS=MEL.NS.map(a=>a[1]),EW=MEL.EW.map(a=>a[1]),KB=MEL.KB,HW=MEL.HW,HB=MEL.HARB;
  const road=(u0,v0,u1,v1)=>melPatch(rd,u0,v0,u1,v1,0,ROAD,8);
  /* the east-west streets: Flinders St from the harbour on east past Spring St, La Trobe St from the harbour to Spring St */
  road(HB-KB,-KB,1900,KB);road(HB-KB,804-KB,1640,804+KB);for(const v of[201,402,603])road(-KB,v-KB,1608+KB,v+KB);
  /* the north-south streets between them, and on north past La Trobe St (Spring St becomes Nicholson St) */
  for(const u of NS){for(let j=0;j<4;j++)road(u-KB,EW[j]+KB,u+KB,EW[j+1]-KB);if(u!==1608)road(u-KB,804+KB,u+KB,1060)}
  /* Spring St on north as Nicholson St, the branch's street, in pieces between its cross streets (which run whole) */
  {const cuts=[804+KB];for(const[,v,hw]of MEL_BR.X){cuts.push(v-hw,v+hw)}cuts.push(1960);for(let i=0;i<cuts.length;i+=2)road(1608-KB,cuts[i],1608+KB,cuts[i+1]);
    for(const[,v,hw]of MEL_BR.X)road(1400,v-hw,1830,v+hw)}
  road(1005-KB,-290,1005+KB,-KB);                                              // Swanston St onto Princes Bridge
  road(HB-KB,-60,HB+KB,-KB);road(HB-KB,KB,HB+KB,804-KB);road(HB-KB,804+KB,HB+KB,980);   // Harbour Esplanade
  road(HB+KB,230-7,-235,230+7);                                                // Collins St, Docklands
  /* the little streets: 7 m of asphalt, a narrow footpath each side */
  for(let i=0;i<8;i++)for(const v of MEL.LITTLE)melPatch(rd,NS[i]+KB,v-3.5,NS[i+1]-KB,v+3.5,0,ROAD,10);
  /* footpaths round every block of the grid (split by its little street), with a bluestone kerb */
  const foot=(u0,v0,u1,v1,ks)=>{melPatch(fp,u0,v0,u1,v1,.15,FOOT,ks?20:10);
    for(const[a,b,o]of[[[u0,v0],[u1,v0],[0,-1]],[[u1,v0],[u1,v1],[1,0]],[[u1,v1],[u0,v1],[0,1]],[[u0,v1],[u0,v0],[-1,0]]])melWall(fp,a,b,-.05,.15,o,KERB);};
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){const u0=NS[i]+KB,u1=NS[i+1]-KB,L=MEL.LITTLE[j];foot(u0,EW[j]+KB,u1,L-3.5,1);foot(u0,L+3.5,u1,EW[j+1]-KB,1)}
  /* the outside edges: the north side of La Trobe St, the south side of Flinders St, Spring St's east side, Docklands */
  for(let i=0;i<8;i++)foot(NS[i]+KB,804+KB,NS[i+1]-KB,804+HW+.5);foot(-KB-6,804+KB,-KB,804+HW+.5);
  for(const[a,b]of[[-235,-KB],[KB,1005-KB],[1005+KB,1900]])foot(a,-HW-.5,b,-KB);
  foot(1608+KB,-KB,1608+HW+.5,804+KB);
  {const cuts=[804+KB];for(const[,v,hw]of MEL_BR.X)cuts.push(v-hw,v+hw);cuts.push(1960);
    for(let i=0;i<cuts.length;i+=2){foot(1608-KB-4.5,cuts[i],1608-KB,cuts[i+1]);   // Nicholson St's footpaths (the east one gives way to the depot's gate)
      if(cuts[i+1]>1700)foot(1608+KB,cuts[i],1608+KB+4.5,1706);else foot(1608+KB,cuts[i],1608+KB+4.5,cuts[i+1])}
    foot(1608+KB,1794,1608+KB+4.5,1960);
    for(const[,v,hw]of MEL_BR.X)for(const sd of[-1,1]){const a=sd<0?v-hw-4.5:v+hw,b=sd<0?v-hw:v+hw+4.5;foot(1400,a,1608-KB-4.5,b);foot(1608+KB+4.5,a,1830,b)}}foot(-KB-4.5,-KB,-KB,804-KB);
  foot(HB+KB,-50,HB+HW,-KB);foot(HB+KB,KB,HB+HW,230-7);foot(HB+KB,230+7,HB+HW,804-KB);foot(HB+KB,804+KB,HB+HW,980);foot(-470,KB,-235,HW);foot(-470,-HW,-235,-KB);
  foot(-235,804+KB,-KB-6,804+HW);foot(-470,804+KB,-235,804+HW);foot(HB+KB,804-HW,-250,804-KB);
  /* the harbour promenade: timber boards on the sea wall west of Harbour Esplanade */
  melPatch(fp,HB-37,-60,HB-KB,980,.18,MEL_M.BOARD,12);melWall(fp,[HB-37,-60],[HB-37,980],-9,.18,[-1,0],{c:0x6f6a62,r:.9,mode:3});melWall(fp,[HB-KB,-60],[HB-KB,980],-.05,.18,[1,0],KERB);
  /* the double track along the route streets (the tram runs on the outer one; the inner one is drawn here) and the
     tracks of the streets it crosses (Swanston, Elizabeth and William, Collins and Bourke) */
  const railsAlong=(a,b,lat)=>{const d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d),n=[-d[1]/L,d[0]/L];for(const o of[-.7175,.7175]){const q=lat+o;
      const A=[a[0]+n[0]*q,a[1]+n[1]*q],B=[b[0]+n[0]*q,b[1]+n[1]*q];stripG(mk,A,B,.072,.035,RAIL);const g0=lat+o+(o>0?-.06:.06);stripG(mk,[a[0]+n[0]*g0,a[1]+n[1]*g0],[b[0]+n[0]*g0,b[1]+n[1]*g0],.04,.033,GRV)}};
  for(const u of[402,804,1005])for(const lat of[-1.75,1.75])railsAlong([u,u===1005?-150:-KB-4],[u,1060],lat);   // Swanston St's on down to Princes Bridge
  for(const v of[201,402])for(const lat of[-1.75,1.75])railsAlong([0,v],[1608-KB,v],lat);
  /* the Nicholson St branch: both its tracks (one polyline, up the west track, round the depot's balloon, down the east
     track), and the depot's two spare roads in the shed */
  {const B=melBranch();const P=B.pts;for(const o of[-.7175,.7175]){const off=k=>{const a=P[Math.max(0,k-1)],b=P[Math.min(P.length-1,k+1)];const d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d)||1;return[P[k][0]-d[1]/L*o,P[k][1]+d[0]/L*o]};
      for(let k=0;k+1<P.length;k++){const A=off(k),C=off(k+1);stripG(mk,A,C,.072,.035,RAIL)}}
    for(const v of[1745.5,1755])railsAlong([1646,v],[1726,v],0)}
  /* the inner track round the route, from the tram's own track frames (3.5 m to its right) */
  {const cnt=TR.N+1;for(const o of[-.7175,.7175]){ribSharp(mk,[[3.5+o-.036,.155],[3.5+o+.036,.155]],0,cnt,RAIL);ribSharp(mk,[[3.5+o+(o>0?-.08:.04),.153],[3.5+o+(o>0?-.04:.08),.153]],0,cnt,GRV)}
    // the tram lanes: a smoother darker asphalt between the yellow lines either side of the tracks
    ribSharp(mk,[[-1.85,.14],[5.35,.14]],0,cnt,MEL_M.LANE);for(const l of[-1.95,5.45])ribSharp(mk,[[l-.06,.15],[l+.06,.15]],0,cnt,YL)}
  /* Harbour Esplanade: the tracks run down the middle of the road on their own reservation, laid in brown clay pavers
     between low kerbs */
  {const HB=MEL.HARB,s0=nearestS(...mw(HB-MEL.TO,32)),s1=nearestS(...mw(HB-MEL.TO,775));const i0=sI(s0),n=Math.round(sDist(s0,s1)/TR.ds);
    const PAV={c:0x86644c,r:.88,mode:10},KC={c:0x8e8c86,r:.8,mode:7};ribSharp(mk,[[-1.95,.148],[5.45,.148]],i0,n,PAV);
    for(const[a,b]of[[-2.35,-1.95],[5.45,5.85]])ribSharp(mk,[[a,.12],[a,.3],[b,.3],[b,.148]],i0,n,KC)}
  /* stop lines and the two white lines of each pedestrian crossing at the lights */
  for(const x of melXings()){const c=(a,b)=>[x.ctr[0]+x.rt[0]*a+x.rl[0]*b,x.ctr[1]+x.rt[1]*a+x.rl[1]*b];
    for(const s of[-1,1]){for(const a of[KB+.6,KB+3.6])stripG(mk,c(s*a,-KB+.4),c(s*a,KB-.4),.3,.03,WL);stripG(mk,c(s*(KB+4.6),s>0?-KB+.4:.2),c(s*(KB+4.6),s>0?-.2:KB-.4),.45,.03,WL)}}
  addStatic(rd.mesh({cast:false}));addStatic(fp.mesh({cast:false}));addStatic(mk.mesh({cast:false}))}
/* a flat strip from grid a to b, width w, dy above the street */
function stripG(g,a,b,w,dy,o){const d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d);if(L<.01)return;const n=[-d[1]/L*w/2,d[0]/L*w/2];const m=Math.max(1,Math.ceil(L/10));const p=[],nn=[],i=[];
  for(let k=0;k<=m;k++){const t=k/m,u=a[0]+d[0]*t,v=a[1]+d[1]*t;for(const s of[-1,1]){const uu=u+n[0]*s,vv=v+n[1]*s;const[x,z]=mw(uu,vv);p.push(x,melRoad(uu,vv)+dy,z);nn.push(0,1,0)}}
  for(let k=0;k<m;k++){const q=k*2;i.push(q,q+2,q+1,q+1,q+2,q+3)}upFace(p,i,[0,1,0]);g.add({p,n:nn,i},o)}

/* ---------- street furniture: the overhead (span-wire poles carrying the street lights), traffic signals, trees,
   bins and seats ---------- */
function melFurniture(R,heads){const g=new GB(),w=new GB();const POLE={c:0x3f4d45,r:.55,m:.4},GR={c:0x2b2d2f,r:.6,m:.3},WIRE={c:0x2a2622,r:.5,m:.6};
  const cnt=TR.N+1;
  /* contact wires over both tracks (5.5 m above the rail), seen edge-on as thin ribbons */
  for(const l of[0,3.5]){ribSharp(w,[[l-.012,5.68],[l+.012,5.68]],0,cnt,WIRE);ribSharp(w,[[l,5.66],[l,5.7]],0,cnt,WIRE);ribSharp(w,[[l-.006,6.35],[l+.006,6.35]],0,cnt,WIRE)}
  /* span-wire poles both sides about every 30 m (closer round the corners), each with a street light arm */
  const tramPole=(F,sd)=>{const at=F.at,y0=melRoad(...ml(at[0],at[2]))+.15;const base=[at[0],y0,at[2]];g.cyl(.17,.13,7.6,10,{...POLE,at:[base[0],y0+3.8,base[2]]});g.cyl(.26,.26,.9,10,{...POLE,at:[base[0],y0+.45,base[2]]});
      g.cyl(.08,.04,.5,8,{...POLE,at:[base[0],y0+7.85,base[2]]});const arm=add3(base,sc3([-F.R[0],0,-F.R[2]],-sd*2.6));g.tube([base[0],y0+7.2,base[2]],[arm[0],y0+7.6,arm[2]],.06,.05,POLE);
      g.box(.9,.16,.38,{c:0x9aa0a6,r:.4,m:.6,R:F.R,at:[arm[0],y0+7.55,arm[2]]});g.box(.7,.04,.26,{c:0xfff6dc,e:.35,R:F.R,at:[arm[0],y0+7.46,arm[2]]})};
  let last=-99;for(let s=0;s<TR.L-8;s+=2){const k=sI(s),t0=TR.T[k],t1=TR.T[sI(s+6)];const bend=Math.abs(t0[0]*t1[2]-t0[2]*t1[0])>.02;const gap=bend?12:30;
    if(s-last<gap)continue;let blocked=false;for(const x of melXings())if(Math.abs(sgap(s,x.sc))<MEL.KB+4)blocked=true;if(blocked)continue;
    let nearStop=false;for(const st of SC.stations)if(Math.abs(sgap(s,st.s))<st.len/2+2)nearStop=true;
    last=s;const L=frS(s,-9.1,0),Rr=frS(s,12.6,0);tramPole(L,-1);tramPole(Rr,1);
    const yL=L.at[1],yR=Rr.at[1];const pa=[L.at[0],melRoad(...ml(L.at[0],L.at[2]))+6.5,L.at[2]],pb=[Rr.at[0],melRoad(...ml(Rr.at[0],Rr.at[2]))+6.5,Rr.at[2]];
    w.tube(pa,pb,.012,.012,WIRE,4);for(const l of[0,3.5]){const F=frS(s,l,0);const top=lerp3(pa,pb,(l+9.1)/21.7);w.tube(top,[F.at[0],F.at[1]+5.7,F.at[2]],.01,.01,WIRE,4);
      w.cyl(.05,.05,.18,6,{c:0x6a5a3a,r:.5,at:[top[0],top[1]-.1,top[2]]})}
    // street trees between the poles on the footpaths of the leafy streets (La Trobe, Spring, Harbour Esplanade)
    const[gu,gv]=ml(...[frS(s,0,0).at[0],frS(s,0,0).at[2]]);// (Flinders St has its London planes along both footpaths, Harbour Esplanade its Norfolk Island pines)
    const harb=gu<MEL.HARB+60&&gv>-20,flin=gv<30&&gu>-470&&gu<1000;const leafy=gv>700||gu>1500||harb||flin;
    if(leafy&&!nearStop)for(const lat of[-10.6,13.6]){const F=frS(s+15,lat,0);const[u2,v2]=ml(F.at[0],F.at[2]);if(okPlace(F.at[0],F.at[2],1.5))(SC.extraTrees=SC.extraTrees||[]).push([F.at[0],F.at[2],harb?'pine':'round',melRoad(u2,v2)+.15])}}
  /* Harbour Esplanade's waterfront: a row of Norfolk Island pines along the promenade, and the short white bollards
     along the edge of the sea wall */
  {const HB=MEL.HARB;for(let v=-30;v<970;v+=19){const[x,z]=mw(HB-24,v);if(okPlace(x,z,2))(SC.extraTrees=SC.extraTrees||[]).push([x,z,'pine',melRoad(HB-24,v)+.18])}
    for(let v=-55;v<978;v+=3.2)gBox(g,HB-35.8,v,melRoad(HB-35.8,v)+.18,.22,.22,.85,{c:0xe8e8e4,r:.5});
    for(let v=-50;v<975;v+=30){const p=melP(HB-31,v,melRoad(HB-31,v)+.18);g.cyl(.07,.06,5,8,{c:0x2b2d2f,r:.5,m:.4,at:[p[0],p[1]+2.5,p[2]]});g.box(.5,.15,.3,{c:0x9aa0a6,r:.4,m:.5,R:MR,at:[p[0],p[1]+5,p[2]]})}}
  /* traffic signals: a post at each corner with a head for each way in (the lamps are lit in the game) */
  const posts=new Map();for(const h of heads){const key=h.gu.map(v=>Math.round(v*2)).join(',');if(!posts.has(key)){posts.set(key,1);const[x,z]=mw(h.gu[0],h.gu[1]);const y0=melRoad(h.gu[0],h.gu[1])+.15;
      g.cyl(.09,.08,3.9,10,{...GR,at:[x,y0+1.95,z]});g.cyl(.14,.14,.4,10,{...GR,at:[x,y0+.2,z]});g.box(.16,.22,.12,{c:0xd8c22a,r:.5,at:[x,y0+1.1,z]})}
    const N=[h.n[0],0,h.n[1]],X=cross3([0,1,0],N),Rh=basis(X,[0,1,0],N);const c=h.p;const off=add3(c,sc3(N,.16));
    g.box(.36,1.04,.26,{c:0x1b1c1d,r:.5,R:Rh,at:off});g.box(.62,1.3,.03,{c:0x101112,r:.6,R:Rh,at:add3(off,sc3(N,-.14))});
    for(const dy of[.33,0,-.33]){const lc=add3(off,[N[0]*.14,dy,N[2]*.14]);g.add(cylP(.105,.105,.02,16),{c:0x0a0b0b,r:.15,R:mulR(Rh,eul([PI/2,0,0])),at:lc});
      g.add(cylP(.13,.13,.18,12,false),{c:0x1b1c1d,r:.5,s:[1,1,.5],R:mulR(Rh,eul([PI/2,0,0])),at:add3(lc,[N[0]*.08,.07,N[2]*.08])})}
    g.box(.06,.06,.3,{c:0x1b1c1d,R:Rh,at:add3(off,sc3(N,-.3))})}
  addStatic(g.mesh());addStatic(w.mesh({cast:false}))}

/* ---------- buildings ----------
   Along the route every lot gets a proper street front: Victorian and Edwardian shops and offices (rendered or red
   brick, pilasters, string courses, a heavy cornice and parapet, framed windows, a cantilevered verandah over the
   footpath with its shop sign), interwar Art Deco blocks, post-war offices and glass towers on podiums. Round the rest
   of each block and inside it, plainer buildings and the CBD towers. */
const MEL_SHOPS=['CAFE','BOOKS','CHEMIST','NEWSAGENCY','TAILORS','DUMPLINGS','GELATO','BAR & GRILL','SHOES','BANK','CAMERAS','FLORIST','NOODLE HOUSE','PIZZERIA','JEWELLERS',
  'HATTERS','ESPRESSO','RECORDS','BAKERY','OUTFITTERS','OPTOMETRIST','TOBACCONIST','SOUVENIRS','BISTRO','SUSHI','HOTEL','TAILOR','PHARMACY','BARBER','DELI'];
let MEL_ATL=null;
function melAtlas(){if(MEL_ATL)return MEL_ATL;const reg={};const BG=['#1f3b2c','#5a1f22','#1c2a44','#e8dcc0','#222222','#7a5a1e','#2c4c5a','#f2f0ea'];
  MEL_SHOPS.forEach((n,k)=>{reg['s'+k]=[320,56,(x,w,h)=>{const bg=BG[k%BG.length];x.fillStyle=bg;x.fillRect(0,0,w,h);const light=bg==='#e8dcc0'||bg==='#f2f0ea';x.fillStyle=light?'#2a2a2a':(k%3?'#f1e3b5':'#ffffff');
    x.font=`700 ${k%2?34:30}px ${k%2?'Georgia, serif':'Arial, sans-serif'}`;x.textAlign='center';x.textBaseline='middle';x.fillText(n,w/2,h/2+2);x.strokeStyle=light?'#555':'#c9a75a';x.lineWidth=2;x.strokeRect(4,4,w-8,h-8)}]});
  reg.stop=[256,96,(x,w,h)=>{x.fillStyle='#00653a';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='700 44px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('TRAM',w/2,h/2+3)}];
  reg.c35=[96,96,(x,w,h)=>{x.fillStyle='#78be20';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='700 54px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('35',w/2,h/2+3)}];
  reg.fss=[1024,96,(x,w,h)=>{x.fillStyle='#e8d6a6';x.fillRect(0,0,w,h);x.fillStyle='#3a2a1a';x.font='700 64px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('FLINDERS STREET STATION',w/2,h/2+4)}];
  reg.clocks=[512,128,(x,w,h)=>{x.fillStyle='#1b1b1b';x.fillRect(0,0,w,h);for(let k=0;k<9;k++){const cx=28+k*57;x.fillStyle='#f4efe2';x.beginPath();x.arc(cx,58,24,0,7);x.fill();x.strokeStyle='#111';x.lineWidth=2;x.beginPath();x.moveTo(cx,58);x.lineTo(cx+Math.cos(k)*16,58+Math.sin(k)*16);x.moveTo(cx,58);x.lineTo(cx,40);x.stroke();
    x.fillStyle='#d8c890';x.font='700 11px Arial';x.textAlign='center';x.fillText(['FRANKSTON','SANDRINGHAM','WERRIBEE','GLEN WAVERLEY','LILYDALE','BELGRAVE','HURSTBRIDGE','CRAIGIEBURN','SUNBURY'][k],cx,104)}}];
  reg.clock=[128,128,(x,w,h)=>{x.fillStyle='#f4efe2';x.beginPath();x.arc(64,64,60,0,7);x.fill();x.strokeStyle='#222';x.lineWidth=4;x.beginPath();x.arc(64,64,58,0,7);x.stroke();for(let k=0;k<12;k++){const a=k/12*6.283;x.fillStyle='#222';x.fillRect(64+Math.cos(a)*48-2,64+Math.sin(a)*48-2,4,4)}
    x.lineWidth=5;x.beginPath();x.moveTo(64,64);x.lineTo(64+30,64-12);x.moveTo(64,64);x.lineTo(64-6,64-44);x.stroke()}];
  reg.parl=[512,64,(x,w,h)=>{x.fillStyle='#d9ceb4';x.fillRect(0,0,w,h);x.fillStyle='#4a3c28';x.font='700 30px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PARLIAMENT HOUSE',w/2,h/2+2)}];
  reg.slv=[512,64,(x,w,h)=>{x.fillStyle='#d6cdb8';x.fillRect(0,0,w,h);x.fillStyle='#3e3428';x.font='700 26px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('STATE LIBRARY VICTORIA',w/2,h/2+2)}];
  reg.mc=[512,96,(x,w,h)=>{x.fillStyle='#1a1d22';x.fillRect(0,0,w,h);x.fillStyle='#ffffff';x.font='700 40px Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('MELBOURNE CENTRAL',w/2,h/2+3)}];
  reg.yj=[512,64,(x,w,h)=>{x.fillStyle='#2b1d16';x.fillRect(0,0,w,h);x.fillStyle='#e8d29a';x.font='700 30px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('YOUNG & JACKSON',w/2,h/2+2)}];
  reg.forum=[256,64,(x,w,h)=>{x.fillStyle='#0f2a4a';x.fillRect(0,0,w,h);x.fillStyle='#f2d36a';x.font='700 40px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('FORUM',w/2,h/2+2)}];
  reg.princess=[512,64,(x,w,h)=>{x.fillStyle='#e9e0cc';x.fillRect(0,0,w,h);x.fillStyle='#6a1a1a';x.font='700 30px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PRINCESS THEATRE',w/2,h/2+2)}];
  reg.graf=[512,256,(x,w,h)=>{const R=rng(77);x.fillStyle='#555';x.fillRect(0,0,w,h);for(let k=0;k<90;k++){x.fillStyle=`hsl(${R()*360|0},${60+R()*35|0}%,${40+R()*30|0}%)`;x.beginPath();x.ellipse(R()*w,R()*h,10+R()*60,6+R()*30,R()*3,0,7);x.fill()}
    x.font='700 54px Arial Black, Arial';for(let k=0;k<6;k++){x.fillStyle=`hsl(${R()*360|0},90%,60%)`;x.save();x.translate(R()*w*.8,40+R()*h*.8);x.rotate((R()-.5)*.6);x.fillText(['WOW','ART','MELB','ZAP','LOVE','HOSIER'][k],0,0);x.restore()}}];
  MEL_ATL=atlas(reg);return MEL_ATL}
/* a lot on a street front. A: the grid point where it starts on the building line, D: the direction along the street
   front (grid), O: out towards the street, W wide, Dp deep. kind: vic, brick, deco, modern, tower, glass, simple. */
const MEL_GL={c:0x1d2832,r:.07,m:.55},MEL_GLB={c:0x2c4250,r:.06,m:.6};
function melLot(g,sg,A,D,O,W,Dp,kind,R,o={}){const cu=A[0]+D[0]*W/2,cv=A[1]+D[1]*W/2;const B=[A[0]+D[0]*W,A[1]+D[1]*W];
  const y0=Math.max(melRoad(A[0],A[1]),melRoad(B[0],B[1]))+.15;const F=melFace(cu,cv,O,y0);const P=F.P,RF=F.R;
  const RX=F.R;   // quads facing the street: quadP faces +z, the frame's z is out
  const box=(w,h,d,a,y,dd,oo)=>g.box(w,h,d,Object.assign({R:RF,at:P(a,y,dd)},oo));
  const quad=(w,h,a,y,dd,oo,gg=g)=>gg.add(quadP(w,h),Object.assign({R:RX,at:P(a,y,dd)},oo));
  const lo=Math.min(melRoad(A[0],A[1]),melRoad(B[0],B[1]),melRoad(cu-O[0]*Dp,cv-O[1]*Dp))+.15-y0-1;   // down to the lowest ground under it
  const body=(h,oo,w=W,d=Dp,dd=-Dp/2)=>box(w,h-lo,d,0,(h+lo)/2,dd,oo);
  const pick=a=>a[R()*a.length|0];
  const REN=[0xe3d6b8,0xd9bd86,0xe2c6b2,0xcbc6b8,0xbfc4a8,0xd4cdbd,0xe8e2d4,0xc9a77c],DRES=[0xe8dcc0,0xd6c8a4,0xf0e8d4],BRK=[0xa0513a,0x8f4632,0xae5c40,0x9b5b44];
  const VER=[0x2f4a3a,0x5a2226,0x2b3a52,0xe6dcc6,0x1f2224,0x6a5226];
  if(kind==='vic'||kind==='brick'){const nF=o.floors||2+(R()*3|0),gh=4.6,fh=4.0,H=gh+nF*fh;const brick=kind==='brick';const bcol=brick?pick(BRK):pick(REN),dress=brick?pick(DRES):(R()<.5?0xf2ecdc:bcol);
    body(H+.4,{c:bcol,r:.85,mode:brick?4:3});
    const nb=Math.max(1,Math.round(W/3.7)),bw=W/nb;
    // shopfront: a dark glass front with mullions and a recessed door, a stall-board below, then the verandah
    quad(W-.6,3.3,0,2.0,.02,MEL_GL);box(W-.4,.5,.1,0,.25,.05,{c:0x3a3530,r:.7});for(let k=1;k<nb;k++)box(.35,3.6,.12,-W/2+k*bw,1.8,.06,{c:dress,r:.8,mode:7});
    for(let k=0;k<=Math.round(W/1.6);k++)box(.05,3.0,.04,-W/2+.3+k*(W-.6)/Math.round(W/1.6),2.1,.05,{c:0x2a2a2a,r:.5,m:.5});
    if(!o.noVer){const vc=pick(VER);box(W,.1,2.9,0,3.85,1.45,{c:0x7d8288,r:.5,m:.4,mode:6});box(W,.48,.08,0,3.7,2.9,{c:vc,r:.5});box(W,.06,2.85,0,3.62,1.43,{c:0xd8d4ca,r:.8});
      for(const a of[-W/2+.8,W/2-.8])g.tube(P(a,6.4,0),P(a,3.9,2.8),.025,.025,{c:0x222222,m:.6,r:.4},5);
      if(sg&&R()<.75){const A2=melAtlas();const k=R()*MEL_SHOPS.length|0;decal(sg,P(0,3.7,2.95),F.X,[0,1,0],Math.min(W-1,4.6),.42,A2.R['s'+k])}}
    // upper floors: framed windows (arched heads on the rendered ones), sills, string courses, pilasters
    for(let f=0;f<nF;f++){const yb=gh+f*fh;box(W+.1,.22,.16,0,yb+.1,.08,{c:dress,r:.8,mode:7});
      for(let k=0;k<nb;k++){const a=-W/2+(k+.5)*bw,ww=Math.min(1.25,bw*.42),wh=2.1;const yc=yb+1.95;
        box(ww+.34,wh+.3,.08,a,yc,.04,{c:dress,r:.75,mode:7});quad(ww,wh,a,yc,.085,MEL_GL);box(.05,wh,.03,a,yc,.09,{c:0xf0ece0,r:.6});
        box(ww+.55,.14,.24,a,yc-wh/2-.2,.12,{c:dress,r:.8,mode:7});
        if(!brick&&R()<.6)g.add(cylP(ww/2+.17,ww/2+.17,.1,12,true),{c:dress,r:.8,s:[1,1,1],R:mulR(RF,eul([PI/2,0,0])),at:P(a,yc+wh/2+.05,.05)});else box(ww+.6,.22,.16,a,yc+wh/2+.3,.1,{c:dress,r:.8,mode:7})}
      for(let k=0;k<=nb;k++)box(.42,fh,.12,-W/2+k*bw,yb+fh/2,.06,{c:dress,r:.8,mode:brick?4:7})}
    box(W+.5,.55,.55,0,H+.1,.2,{c:dress,r:.8,mode:7});box(W+.2,.2,.3,0,H-.3,.12,{c:dress,r:.8});box(W,1.2,.3,0,H+.95,.05,{c:dress,r:.8,mode:7});
    if(R()<.55){g.add(roofP(),{c:dress,r:.8,s:[Math.min(W*.4,5),1.4,.3],R:RF,at:P(0,H+1.55,.05)});box(.5,2.4,.32,0,H+1.6,.06,{c:dress,r:.8})}
    if(R()<.4)for(const a of[-W/2+.3,W/2-.3])box(.5,1.6,.34,a,H+1.4,.06,{c:dress,r:.8,mode:7});
    return H}
  if(kind==='deco'){const nF=o.floors||6+(R()*6|0),fh=3.6,H=4.8+nF*fh;const bcol=pick([0xe7dcc4,0xd8ccb2,0xcfc2a4,0xe4d8c8]);
    body(H,{c:bcol,r:.8,mode:3});quad(W-.6,3.6,0,2.2,.02,MEL_GL);box(W,.35,1.8,0,4.3,.9,{c:0x2a2c2e,r:.5,m:.3});
    const nb=Math.max(2,Math.round(W/2.2)),bw=W/nb;for(let k=0;k<nb;k++)quad(bw-.7,H-6.4,-W/2+(k+.5)*bw,4.8+(H-6.4)/2+.6,.02,MEL_GLB);
    for(let f=0;f<nF;f++)box(W-.4,.55,.06,0,4.8+f*fh+.3,.04,{c:0x8a7c66,r:.7});
    for(let k=0;k<=nb;k++)box(.5,H-4.2,.3,-W/2+k*bw,(H+4.8)/2-.2,.12,{c:bcol,r:.75,mode:7});
    box(W*.66,5,Dp*.6,0,H+2.5,-Dp*.35,{c:bcol,r:.8,mode:3});box(W*.32,4,Dp*.3,0,H+7,-Dp*.4,{c:bcol,r:.8,mode:3});g.cyl(.25,.08,6,8,{c:0xa8a8a0,r:.4,m:.6,at:P(0,H+12,-Dp*.4)});
    return H}
  if(kind==='modern'||kind==='simple'){const H=o.h||(kind==='simple'?10+R()*26:22+R()*45);const col=pick([0xa8a49c,0xbdb8ae,0x8f969c,0xc9c2b4,0x9aa0a4,0xb4ada2,0x7f8a90]);
    body(H,{c:col,r:.55,m:.15,mode:9});box(W+.1,4.2,.1,0,2.1,.05,MEL_GL);box(W+.4,.6,Dp+.4,0,H+.3,-Dp/2,{c:0x8a8f94,r:.6});
    if(R()<.5)box(W,.3,2.4,0,4.4,1.2,{c:0x2a2c2e,r:.5,m:.3});if(R()<.6)box(W*.35,3,Dp*.3,(R()-.5)*W*.3,H+1.5,-Dp*.5,{c:0x9aa0a6,r:.6,mode:6});
    return H}
  if(kind==='glass'||kind==='tower'){const pod=kind==='tower'?14+R()*6:0,H=o.h||(kind==='tower'?90+R()*120:40+R()*60);const col=pick([0x5f7f98,0x6e8aa0,0x4f6f86,0x7d97a8,0x5a7a7a,0x87a0ae,0x3f5566]);
    if(pod){body(pod,{c:pick(REN),r:.6,mode:9});quad(W-.6,4,0,2.3,.02,MEL_GL)}
    const tw=pod?Math.min(W,Dp)*.82:W,td=pod?Math.min(W,Dp)*.82:Dp;const yb=pod?pod-1:lo;box(tw,H-yb,td,0,(H+yb)/2,-Dp/2,{c:col,r:.12,m:.4,mode:9});
    box(tw+.4,1.2,td+.4,0,H+.6,-Dp/2,{c:0x8a8f94,r:.5,m:.3});if(!pod)box(W+.1,4.4,.1,0,2.2,.05,MEL_GL);if(R()<.5)box(tw*.5,5,td*.5,0,H+3.2,-Dp/2,{c:col,r:.15,m:.4,mode:9});
    return H}
  return 0}

/* places the landmarks take (grid rectangles u0,u1,v0,v1): the street fronts and the block fill keep clear of them */
const MEL_RES=[[1018,1112,15,96],[960,992,15,48],[1220,1270,15,62],[412,482,15,64],[1114,1126,15,96],
  [818,992,612,790],[1018,1194,706,790],[214,390,818,1070],[1218,1302,818,905],[1515,1594,306,388],[1525,1594,506,588],
  [240,300,112,190],[1312,1372,216,272],[1416,1474,138,186],[1500,1594,100,186],[400,452,418,470],[812,860,614,668],
  // Nicholson St and its cross streets, the depot, the Royal Exhibition Building in the Carlton Gardens
  [1608-17,1608+17,820,1960],[1400,1830,1040-22,1040+22],[1400,1830,1300-18,1300+18],[1400,1830,1560-18,1560+18],[1618,1785,1700,1800],[1290,1575,1075,1265]];
const melFree=(u0,u1,v0,v1)=>{const a=Math.min(u0,u1),b=Math.max(u0,u1),c=Math.min(v0,v1),d=Math.max(v0,v1);return!MEL_RES.some(r=>a<r[1]&&b>r[0]&&c<r[3]&&d>r[2])};

/* a CBD building on the street level: a podium and a shaft, set back towards the top, a crown or plant room, now and
   then a mast; the low ones a plainer block with a parapet and roof plant */
function melTower(g,u,v,su,sv,h,R,tall){const pick=a=>a[R()*a.length|0];const lo=Math.min(melRoad(u-su/2,v-sv/2),melRoad(u+su/2,v+sv/2))-1;const y0=Math.max(melRoad(u-su/2,v-sv/2),melRoad(u+su/2,v+sv/2));
  const GL=[0x5f7f98,0x6e8aa0,0x7d97a8,0x8a9aa4,0x9fa8ae,0x4f6a7e,0x8fa6a0,0xa8b0b4,0x6a7a86],ST=[0xb9b2a4,0xc8c2b6,0xa8a094,0x9aa3ab,0xd2cabc,0x8f8a80];
  if(!tall){const col=pick(ST);gBox(g,u,v,lo,su,sv,y0+h-lo,{c:col,r:.6,m:.1,mode:9});gBox(g,u,v,y0+h,su+.5,sv+.5,.8,{c:0x8a8f94,r:.6});gBox(g,u,v,y0,su+.2,sv+.2,4.2,{c:0x2a3238,r:.15,m:.4});
    if(R()<.7)gBox(g,u+(R()-.5)*su*.4,v+(R()-.5)*sv*.4,y0+h+.8,su*.3,sv*.3,2.6,{c:0x9aa0a6,r:.6,mode:6});return}
  const col=pick(GL),pod=8+R()*10,inset=Math.min(su,sv)*.08;gBox(g,u,v,lo,su,sv,y0+pod-lo,{c:pick(ST),r:.5,mode:9});gBox(g,u,v,y0,su+.2,sv+.2,4.4,{c:0x26303a,r:.12,m:.45});
  const w1=su-2*inset,d1=sv-2*inset;const style=R();
  if(style<.35){const h1=h*.72;gBox(g,u,v,y0+pod,w1,d1,h1-pod,{c:col,r:.12,m:.45,mode:9});gBox(g,u,v,y0+h1,w1*.8,d1*.8,h-h1,{c:col,r:.12,m:.45,mode:9});gBox(g,u,v,y0+h,w1*.55,d1*.55,6,{c:0x8a8f94,r:.4,m:.3})}
  else if(style<.65){gBox(g,u,v,y0+pod,w1,d1,h-pod,{c:col,r:.12,m:.45,mode:9});for(let f=pod+12;f<h-4;f+=24)gBox(g,u,v,y0+f,w1+.4,d1+.4,.7,{c:0xd8dadc,r:.5,m:.2});gBox(g,u,v,y0+h,w1+.6,d1+.6,4,{c:0xd8dadc,r:.4,m:.3})}
  else{gBox(g,u,v,y0+pod,w1,d1,h-pod,{c:pick(ST),r:.55,m:.15,mode:9});for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])gBox(g,u+a*w1/2,v+b*d1/2,y0+pod,1.2,1.2,h-pod+1,{c:0xd8d4ca,r:.6});gBox(g,u,v,y0+h,w1*.7,d1*.7,5,{c:0x9aa0a6,r:.5,mode:6})}
  if(h>150&&R()<.5){const p=melP(u,v,0);g.cyl(.5,.12,14+R()*20,8,{c:0xd8dadc,r:.4,m:.6,at:[p[0],y0+h+14,p[2]]})}}
/* building fill beyond the grid: a jittered grid of blocks over a rectangle, kept off parks, water, landmarks and the yards */
function melFill(g,R,u0,u1,v0,v1,step,hmin,hmax,ptall){for(let u=u0;u<u1;u+=step)for(let v=v0;v<v1;v+=step){const su=step*(.55+R()*.3),sv=step*(.55+R()*.3);const cu=u+step/2,cv=v+step/2;
    if(!melFree(cu-su/2,cu+su/2,cv-sv/2,cv+sv/2)||MEL_PARKS.some(([a,b,c,d])=>cu+su/2>a&&cu-su/2<b&&cv+sv/2>c&&cv-sv/2<d)||inYard(cu,cv)||inYard(cu-su/2,cv)||inYard(cu+su/2,cv))continue;
    const[x,z]=mw(cu,cv);if(heightAt(x,z)<1||!okPlace(x,z,Math.max(su,sv)*.6))continue;const tall=R()<ptall;melTower(g,cu,cv,su,sv,tall?hmin*2+R()*(hmax-hmin*2):hmin+R()*hmin,R,tall)}}
function melBlocks(R){const g=new GB(),sg=new GB();const NS=MEL.NS.map(a=>a[1]),EW=MEL.EW.map(a=>a[1]),HW=MEL.HW;
  /* a run of lots along a street front from a to b (grid), facing out; detail on the route's own streets */
  const front=(a,b,O,dp,mix,minW,maxW)=>{const D=[Math.sign(b[0]-a[0]),Math.sign(b[1]-a[1])],L=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);let t=0;
    while(t<L-3){let w=Math.min(minW+R()*(maxW-minW),L-t);if(L-t-w<minW*.7)w=L-t;const A=[a[0]+D[0]*t,a[1]+D[1]*t],B=[A[0]+D[0]*w,A[1]+D[1]*w];
      const back=[B[0]-O[0]*dp,B[1]-O[1]*dp];if(melFree(A[0],back[0],A[1],back[1])){let r=R(),k='simple';for(const[kk,p]of mix){if(r<p){k=kk;break}r-=p}melLot(g,sg,A,D,O,w,dp,k,R)}t+=w}};
  const ROUTE_MIX=[['vic',.36],['brick',.2],['deco',.14],['modern',.16],['tower',.14]],SIDE_MIX=[['simple',.55],['vic',.2],['modern',.15],['tower',.1]];
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){const u0=NS[i]+HW,u1=NS[i+1]-HW,L=MEL.LITTLE[j];
    for(const half of[0,1]){const v0=half?L+5:EW[j]+HW,v1=half?EW[j+1]-HW:L-5;const onRoute=(half===0&&j===0)||(half===1&&j===3);const O=half?[0,1]:[0,-1];
      // the main street front (Flinders St along the bottom of the lowest blocks, La Trobe St along the top of the highest)
      const yLine=half?v1:v0;const dp=24;if(half)front([u1,yLine],[u0,yLine],O,dp,onRoute?ROUTE_MIX:SIDE_MIX,onRoute?9:14,onRoute?22:30);else front([u0,yLine],[u1,yLine],O,dp,onRoute?ROUTE_MIX:SIDE_MIX,onRoute?9:14,onRoute?22:30);
      // the side streets, behind the corner lots; Spring St's west side has the full detail
      const vs0=half?v0:v0+dp,vs1=half?v1-dp:v1;if(vs1-vs0>8){front([u0,vs1],[u0,vs0],[-1,0],20,SIDE_MIX,12,26);front([u1,vs0],[u1,vs1],[1,0],i===7?22:20,i===7?ROUTE_MIX:SIDE_MIX,i===7?9:12,i===7?22:26)}
      // inside: offices and towers, taller towards the middle of the city
      const iu0=u0+21,iu1=u1-21,iv0=half?v0+2:v0+dp+1,iv1=half?v1-dp-1:v1-2;const core=Math.exp(-((((u0+u1)/2-700)/520)**2))*(.6+.4*Math.exp(-((((v0+v1)/2-300)/300)**2)));
      const nc=Math.max(1,Math.round((iu1-iu0)/32));for(let c=0;c<nc;c++){const a=lerp(iu0,iu1,c/nc)+1,b=lerp(iu0,iu1,(c+1)/nc)-1;if(!melFree(a,b,iv0,iv1)||iv1-iv0<6)continue;
        const tall=R()<.5+.4*core;const h=tall?45+R()*(80+190*core):16+R()*34;melTower(g,(a+b)/2,(iv0+iv1)/2,b-a,iv1-iv0,h,R,tall)}}}
  /* north of La Trobe St: shops and offices facing it, with more behind (RMIT, the old gaol and Flagstaff Gardens are landmarks) */
  for(let i=0;i<8;i++){const u0=NS[i]+HW,u1=NS[i+1]-HW,v0=804+HW;front([u0,v0],[u1,v0],[0,-1],28,i===5?[['brick',.4],['modern',.6]]:ROUTE_MIX,10,24);
    for(let c=0;c<5;c++){const a=lerp(u0,u1,c/5)+1.5,b=lerp(u0,u1,(c+1)/5)-1.5;for(const[q0,q1]of[[v0+30,v0+105],[v0+110,1040]]){if(!melFree(a,b,q0,q1))continue;melTower(g,(a+b)/2,(q0+q1)/2,b-a,q1-q0,R()<.45?40+R()*110:14+R()*30,R,R()<.45)}}}
  /* west of Spencer St on the north side of Flinders St and along Harbour Esplanade: Docklands glass */
  front([-470,HW],[-245,HW],[0,-1],26,[['glass',.6],['modern',.4]],18,34);
  front([MEL.HARB+HW,HW+2],[MEL.HARB+HW,222],[-1,0],30,[['glass',.7],['tower',.3]],22,40);front([MEL.HARB+HW,238],[MEL.HARB+HW,410],[-1,0],30,[['glass',.7],['tower',.3]],22,40);
  front([-245,240],[-245,410],[1,0],24,[['modern',1]],20,40);
  for(const[u,v,w,d,h]of[[-380,120,60,90,62],[-300,330,50,70,44],[-390,330,40,60,96],[-300,120,40,60,120]])melBoxOn(g,u,v,w,d,h,{c:[0x6e8aa0,0x87a0ae,0x5a7a7a][h%3],r:.12,m:.4,mode:9});
  /* the rest of Docklands north of La Trobe St and across the harbour, NewQuay's apartment towers */
  for(const[u,v,w,d,h]of[[-420,880,60,60,38],[-330,900,70,60,52],[-430,980,50,50,70],[-760,980,40,40,95],[-840,1040,45,45,120],[-700,1060,40,40,80],[-900,960,40,40,60],[-980,1100,50,50,88]])
    melBoxOn(g,u,v,w,d,h,{c:[0xd8d4ca,0x9fb4c0,0xc4ccd2,0x7d97a8][(u+v)&3],r:.2,m:.3,mode:9});
  melFill(g,R,-40,1640,1045,1400,46,14,95,.3);melFill(g,R,1380,1640,1400,1960,34,8,22,.05);melFill(g,R,1640,1900,1500,1960,34,8,20,.05);melFill(g,R,1060,1380,1400,2250,40,8,26,.05);melFill(g,R,1380,2000,1960,2250,36,8,20,.03);melFill(g,R,1900,2150,1180,1960,40,8,22,.04);melFill(g,R,1640,2100,-10,1500,44,10,40,.15);melFill(g,R,-470,-250,15,420,44,20,110,.5);melFill(g,R,-1000,-640,880,1300,50,20,120,.5);
  melFill(g,R,-450,-250,830,1100,40,14,70,.4);melFill(g,R,-700,150,-900,-300,50,12,60,.35);melFill(g,R,1100,1700,-900,-320,50,10,45,.2);
  addStatic(g.mesh());if(!sg.empty)addStatic(sg.mesh({tex:melAtlas().tex,cast:false}))}

/* ---------- landmark helpers ---------- */
const gBox=(g,u,v,y,su,sv,h,o,rot=0)=>g.box(su,h,sv,Object.assign({R:rot?MRy(rot):MR,at:melP(u,v,y+h/2)},o));
const gCyl=(g,u,v,y,r0,r1,h,n,o)=>g.cyl(r0,r1,h,n,Object.assign({at:melP(u,v,y+h/2)},o));
/* a textured panel: the rectangle (w x h) at c in the plane of X (right) and Y (up), tiled every tile m with the
   atlas region (so a big face keeps its pattern's scale) */
function texPanel(sg,c,X,Y,w,h,rect,tile=0){const nx=tile?Math.max(1,Math.round(w/tile)):1,ny=tile?Math.max(1,Math.round(h/tile)):1;
  for(let a=0;a<nx;a++)for(let b=0;b<ny;b++){const cc=add3(c,add3(sc3(X,-w/2+(a+.5)*w/nx),sc3(Y,-h/2+(b+.5)*h/ny)));decal(sg,cc,X,Y,w/nx,h/ny,rect)}}
/* a pointed (Gothic) or round-headed window: dark glass and a stone surround, in the frame F at (a,y,d) */
function archWin(g,F,a,y,d,w,h,pointed,stone,glass=MEL_GL){const R=F.R;g.box(w+.36,h+.2,.1,{...stone,R,at:F.P(a,y,d)});g.add(quadP(w,h-w*.5),Object.assign({R,at:F.P(a,y-w*.25,d+.06)},glass));
  const top=y+h/2-w*.5;const n=6;for(let k=0;k<n;k++){const t0=k/n*PI,t1=(k+1)/n*PI;const r=w/2;const p0=[Math.cos(t0)*r,Math.sin(t0)*r*(pointed?1.5:1)],p1=[Math.cos(t1)*r,Math.sin(t1)*r*(pointed?1.5:1)];
    const P0=F.P(a+p0[0],top+p0[1],d+.06),P1=F.P(a+p1[0],top+p1[1],d+.06),C=F.P(a,top,d+.06);g.add({p:[...C,...P0,...P1],n:[...F.N,...F.N,...F.N],i:dot3(cross3(sub3(P0,C),sub3(P1,C)),F.N)>0?[0,1,2]:[0,2,1]},glass)}
  g.box(w+.5,.18,.2,{...stone,R,at:F.P(a,y-h/2-.08,d+.08)})}
/* a spire: an octagonal pyramid with pinnacles round its foot */
function spire(g,c,r,h,o,pin=true){g.cyl(r,0,h,8,{...o,rot:[0,PI/8,0],at:[c[0],c[1]+h/2,c[2]]});if(pin)for(let k=0;k<4;k++){const a=k*PI/2+PI/4;g.cyl(r*.18,0,h*.18,6,{...o,at:[c[0]+Math.cos(a)*r*1.15,c[1]+h*.09,c[2]+Math.sin(a)*r*1.15]})}}
/* a column with base and capital */
function column(g,p,r,h,o,cap=0){g.cyl(r*1.4,r*1.4,.35,12,{...o,at:[p[0],p[1]+.17,p[2]]});g.cyl(r,r*.88,h-.9,14,{...o,at:[p[0],p[1]+.35+(h-.9)/2,p[2]]});
  g.cyl(r*.95,r*(cap?1.6:1.35),.55,12,{...o,at:[p[0],p[1]+h-.27,p[2]]});g.box(r*3,.18,r*3,{...o,at:[p[0],p[1]+h-.05,p[2]]})}

/* ---------- the south side of Flinders St west of the station, and the Flinders St viaduct (1891) ----------
   West from the station the line runs behind a bluestone retaining wall with an iron palisade on top (Elizabeth to
   Queen St), over the brick vaults of Banana Alley at Market St, then out on the open viaduct: riveted steel plate
   girders on rows of red-brick piers with bluestone plinths and caps, lawns and gardens under it, an iron railing
   along its edges and the overhead masts above. Past William St it swings back behind the apartment towers between
   King and Spencer St, then curves north over Flinders St on a girder bridge into Southern Cross. */
const MEL_VIA={v0:-46,v1:-80,R:130};
const melViaV=u=>lerp(MEL_VIA.v0,MEL_VIA.v1,sstep(270,170,u));
function melViaPath(YV){const P=[];const yAt=u=>lerp(YV,13.5,sstep(615,430,u));
  for(let u=630;u>=-5;u-=5)P.push([u,melViaV(u),yAt(u)]);
  const R=MEL_VIA.R;for(let k=1;k<=40;k++){const a=k/40*PI/2;P.push([-5-Math.sin(a)*R,MEL_VIA.v1+R*(1-Math.cos(a)),13.5])}
  for(let v=60;v<=215;v+=10)P.push([-135,v,lerp(13.5,3.6,sstep(58,210,v))]);
  return P}
function melViaduct(R,YV){const vg=new GB(),gg=new GB(),sg=new GB();const vpath=melViaPath(YV);const HW2=11;
  const BRK={c:0x9a4a32,r:.88,mode:4},BLUE={c:0x4f5256,r:.85,mode:7},GIRD={c:0x46524f,r:.55,m:.45,mode:6},GIRD2={c:0x3a4442,r:.6,m:.4},
    SLAB={c:0x625e58,r:.9,mode:3},BAL={c:0x77716a,r:.95,mode:1},IRON={c:0x1f2421,r:.5,m:.5},MAST={c:0x80868a,r:.45,m:.6},LAWN={c:0x5a8a3a,r:.95};
  const gyAt=(u,v)=>inYard(u,v)?2.25:melRoad(u,v)-.3;
  const zone=u=>u>560?'wall':u>470?'vault':'open';
  let run=0,lastPier=-99,lastMast=-99;
  for(let k=0;k<vpath.length-1;k++){const a=vpath[k],b=vpath[k+1];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];const d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d);const ang=Math.atan2(d[1],d[0]);
    const Rr=MRy(-ang),deck=melP(m[0],m[1],m[2]);const side=sd=>gvec(-d[1]/L*sd,d[0]/L*sd);const at=(sd,o,y)=>{const e=add3(deck,sc3(side(sd),o));return[e[0],y,e[2]]};
    const crossesRoad=Math.abs(m[1])<16&&m[0]<-20,onYardEnd=m[0]<-100&&m[1]>40;const z=m[1]<-20&&m[0]>0?zone(m[0]):'open';
    // the deck: a concrete slab, ballast, girders under it
    vg.box(L+.5,.7,21,{...SLAB,R:Rr,at:[deck[0],m[2]-.35,deck[2]]});vg.box(L+.5,.2,20,{...BAL,R:Rr,at:[deck[0],m[2]+.05,deck[2]]});
    for(const o of[-5,0,5]){const e=at(1,o,m[2]-1.35);vg.box(L+.1,1.3,.5,{...GIRD2,R:Rr,at:e})}
    // the outer plate girders: web, flanges and stiffeners, and the railing on top
    for(const sd of[-1,1]){const e=at(sd,10.6,m[2]-.75);vg.box(L+.6,1.7,.14,{...GIRD,R:Rr,at:e});
      for(const y of[m[2]+.1,m[2]-1.6]){vg.box(L+.6,.07,.46,{...GIRD,R:Rr,at:at(sd,10.6,y)})}
      const ns=Math.max(1,Math.round(L/1.4));for(let q=0;q<ns;q++){const t=(q+.5)/ns-.5;const c=add3(at(sd,10.72,m[2]-.75),sc3(gvec(d[0]/L,d[1]/L),t*L));vg.box(.09,1.62,.16,{...GIRD,R:Rr,at:c})}
      {const nr=Math.max(1,Math.round(L/2.4));for(let q=0;q<nr;q++){const t=q/nr-.5;const c=add3(at(sd,10.75,m[2]+.7),sc3(gvec(d[0]/L,d[1]/L),t*L));vg.box(.07,1.2,.07,{...IRON,R:Rr,at:c})}
        for(const y of[m[2]+1.27,m[2]+.65])vg.box(L+.06,.06,.06,{...IRON,R:Rr,at:at(sd,10.75,y)})}}
    run+=L;const gy=gyAt(m[0],m[1]),clear=m[2]-.7-gy;
    if(z==='vault'&&clear>.5){// Banana Alley: solid brick vaults, their arches onto the street fitted with shopfronts
      vg.box(L+.12,clear+.4,19,{...BRK,R:Rr,at:at(1,0,gy+(clear+.4)/2-.4)});
      const F=melFace(m[0],m[1]+HW2-.4,[0,1],gy+.3);const aw=Math.min(3.4,L*.7),ah=Math.max(1.6,clear-.9);
      archWin(vg,F,0,ah/2+.1,.02,aw,ah,false,{c:0x8a3e2a,r:.85,mode:4},{c:0x232628,r:.25,m:.3});
      if(k%2===0){const pc=[0x2f4a3a,0x7a2a26,0x1f3a5a,0xd8c49a][(k>>1)%4];vg.box(aw*.9,.45,.06,{c:pc,r:.6,R:F.R,at:F.P(0,ah*.78,.06)});vg.box(.9,ah*.62,.05,{c:pc,r:.6,R:F.R,at:F.P(aw*.18,ah*.31+.1,.05)})}}
    else if(z==='wall'&&clear>.3){// the bluestone retaining wall with the iron palisade along its top, and the bank behind
      const wt=m[2]-.4;const fw=at(1,HW2-.5,0);vg.box(L+.12,wt-gy+.3,1.0,{...BLUE,R:Rr,at:[fw[0],gy+(wt-gy+.3)/2-.3,fw[2]]});vg.box(L+.14,.2,1.15,{c:0x5d6064,r:.8,mode:7,R:Rr,at:[fw[0],wt+.1,fw[2]]});
      vg.box(L+.1,clear,19,{c:0x6b5a45,r:.95,R:Rr,at:at(1,-1,gy+clear/2)});
      const nb=Math.max(1,Math.round(L/.22));for(let q=0;q<nb;q++){const t=(q+.5)/nb-.5;const c=add3(at(1,HW2-.5,wt+.95),sc3(gvec(d[0]/L,d[1]/L),t*L));vg.box(.035,1.5,.035,{...IRON,R:Rr,at:c})}
      for(const y of[wt+.35,wt+1.55])vg.box(L+.06,.06,.05,{...IRON,R:Rr,at:at(1,HW2-.5,y)})}
    else if(!crossesRoad&&clear>1.6&&run-lastPier>=9.5){lastPier=run;// a row of piers under the deck
      const p=melP(a[0],a[1],0);const pa=[a[0],a[1]];const ga=gyAt(...pa),h=a[2]-.7-ga;
      for(const o of onYardEnd?[-6,6]:[-7.2,0,7.2]){const c=add3(p,sc3(side(1),o));const[cu,cv]=ml(c[0],c[2]);if(cu<-20&&Math.abs(cv)<27)continue;const y0=ga-.5;
        vg.box(2.5,1.4,5.1,{...BLUE,R:Rr,at:[c[0],y0+.7,c[2]]});vg.box(2.0,h-1.2,4.6,{...BRK,R:Rr,at:[c[0],y0+.9+(h-1.2+.5)/2-.25,c[2]]});
        vg.box(2.35,.45,4.95,{...BLUE,R:Rr,at:[c[0],a[2]-.7-.22,c[2]]});vg.box(2.2,.12,4.8,{c:0x6a6c70,r:.8,mode:7,R:Rr,at:[c[0],y0+1.45,c[2]]})}
      // cross-girder over the pier row
      vg.box(1.0,.8,21,{...GIRD2,R:Rr,at:[p[0],a[2]-1.1,p[2]]})}
    if(crossesRoad)for(const sd of[-1,1]){vg.box(L+.4,1.5,.6,{c:0x3d4f5c,r:.5,m:.5,mode:6,R:Rr,at:at(sd,10.5,m[2]-.9)})}
    // the overhead: a portal of galvanised masts across the deck every 50 m or so
    if(run-lastMast>=48){lastMast=run;for(const sd of[-1,1]){const c=at(sd,10.2,m[2]+3.6);vg.box(.32,7.2,.32,{...MAST,R:Rr,at:c});vg.box(.6,.25,.6,{...MAST,R:Rr,at:at(sd,10.2,m[2]+.12)})}
      vg.box(.35,.55,21,{...MAST,R:Rr,at:at(1,0,m[2]+7.05)});for(const o of[-6,-2,2,6]){vg.box(.06,1.3,.06,{...MAST,R:Rr,at:at(1,o,m[2]+6.2)})}}}
  // the rails on the viaduct, and the contact wires over them
  for(const off of[-6,-2,2,6]){for(let k=0;k<vpath.length-1;k++){const[a,b]=[vpath[k],vpath[k+1]];const d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d),n=[-d[1]/L,d[0]/L];
      for(const r of[-.7175,.7175]){const pa=melP(a[0]+n[0]*(off+r),a[1]+n[1]*(off+r),a[2]+.15),pb=melP(b[0]+n[0]*(off+r),b[1]+n[1]*(off+r),b[2]+.15);vg.seg(pa,pb,.08,MEL_M.RAIL)}
      const wa=melP(a[0]+n[0]*off,a[1]+n[1]*off,a[2]+5.6),wb=melP(b[0]+n[0]*off,b[1]+n[1]*off,b[2]+5.6);vg.seg(wa,wb,.025,{c:0x3a2e22,r:.5,m:.6})}}
  addStatic(vg.mesh());
  /* the footpath: wide in front of the wall and the vaults, then a strip with the lawns and gardens behind it out to
     the viaduct, then the footpath in front of the towers */
  const FOOT=MEL_M.FOOT;melPatch(gg,470,-35,632,-MEL.HW,.12,FOOT,10);melPatch(gg,-40,-21.5,470,-MEL.HW,.12,FOOT,10);
  melWall(gg,[190,-21.5],[470,-21.5],-.1,.28,[0,1],{c:0x5d5e61,r:.8,mode:7});
  melPatch(gg,190,-64,470,-21.5,.2,LAWN,8);
  // garden beds of low shrubs along the lawn, and young trees between the pier rows
  for(let u=200;u<465;u+=14){const v=-25.5;gBox(gg,u,v,melRoad(u,v)+.2,9,2.4,.55,{c:0x3d5e2a,r:.95});gBox(gg,u,v,melRoad(u,v)+.2,9.3,2.7,.25,{c:0x4a3a2c,r:.95})}
  for(let u=212;u<470;u+=26){const[x,z]=mw(u,-31);(SC.extraTrees=SC.extraTrees||[]).push([x,z,'round',melRoad(u,-31)+.2])}
  /* the apartment towers between King and Spencer St (the viaduct runs behind them): shops along the street, balconies
     in white bands up the street face, one with bronze fins */
  const apt=(u0,u1,v0,v1,h,col,fins)=>{const cu=(u0+u1)/2,cv=(v0+v1)/2,W=u1-u0,D=v0-v1;const y0=Math.max(melRoad(u0,v0),melRoad(u1,v0))+.15;const lo=Math.min(melRoad(u0,v1),melRoad(u1,v1))-1;
    gBox(gg,cu,cv,lo,W,D,9.5+y0-lo,{c:0x3a3f44,r:.4,m:.2,mode:9});const F=melFace(cu,v0,[0,-1],y0);
    gg.add(quadP(W-1,3.6),{...MEL_GL,R:F.R,at:F.P(0,2.1,.03)});gg.box(W+.2,.35,2.6,{c:0x2a2c2e,r:.5,m:.3,R:F.R,at:F.P(0,4.3,1.2)});
    for(let k=0;k<Math.floor(W/7);k++){const A2=melAtlas();const s2=(R()*MEL_SHOPS.length)|0;decal(sg,F.P(-W/2+3.5+k*7,4.75,.06),F.X,[0,1,0],5,.5,A2.R['s'+s2])}
    gBox(gg,cu,cv-1.5,y0+9.5,W-3,D-3,h-9.5,{c:col,r:.15,m:.35,mode:9});
    for(let y=12.4;y<h-1;y+=3.1){gg.box(W-2.6,.2,1.3,{c:0xe8e6e0,r:.6,R:F.R,at:F.P(0,y,-.05)});gg.box(W-2.6,.95,.05,{c:0x9fb8c4,r:.1,m:.4,R:F.R,at:F.P(0,y+.58,.58)})}
    if(fins)for(let a=-W/2+2;a<W/2-1.5;a+=1.6)gg.box(.22,h-10,.5,{c:0x8a5636,r:.55,m:.25,R:F.R,at:F.P(a,9.5+(h-10)/2,1.3)});
    gBox(gg,cu,cv-1.5,y0+h,W-6,D-8,3,{c:0x8a8f94,r:.5})};
  apt(-2,58,-21.5,-58,118,0x5f7685,false);apt(64,118,-21.5,-56,96,0x6e8796,true);apt(124,184,-21.5,-54,64,0x8a949a,false);
  /* west of the rail bridge: a multi-storey car park and offices on the south side, with gums along a gravel strip */
  {const y0=melRoad(-300,-25)+.15;gBox(gg,-300,-48,y0-1,80,44,19,{c:0x9c9a94,r:.85,mode:3});const F=melFace(-300,-26,[0,-1],y0);
    for(let y=3.2;y<18;y+=3.1){gg.box(76,1.2,.1,{c:0x1c1e20,r:.4,R:F.R,at:F.P(0,y+.9,.03)});gg.box(80.4,.3,.3,{c:0xb8b6b0,r:.8,R:F.R,at:F.P(0,y-.1,.1)})}
    gg.box(14,2.2,.15,{c:0x1f4a8a,r:.5,R:F.R,at:F.P(-28,17,.12)});
    gBox(gg,-205,-50,y0-1,50,46,30,{c:0x7a8a94,r:.15,m:.35,mode:9});gBox(gg,-400,-50,y0-1,50,46,24,{c:0xa8a49c,r:.55,mode:9});
    for(let u=-455;u<-160;u+=22){const[x,z]=mw(u,-19);(SC.extraTrees=SC.extraTrees||[]).push([x,z,'gum',melRoad(u,-19)+.15])}}
  addStatic(gg.mesh());addStatic(sg.mesh({tex:melAtlas().tex,cast:false}))}

/* ---------- Flinders Street: the station, the viaduct, Federation Square, St Paul's and its neighbours ---------- */
function melFlinders(R){const g=new GB(),sg=new GB();const A=melAtlas();
  const OCH={c:0xd9a95a,r:.8,mode:3},RED={c:0xa6472e,r:.82,mode:4},CRM={c:0xeadcb8,r:.8,mode:7},CU={c:0x6c9a80,r:.45,m:.35},SL={c:0x4e535a,r:.7,mode:8};
  /* Flinders Street Station (1910): the long ochre and red-brick front along Flinders St from the dome at Swanston St */
  const vF=-MEL.HW;for(let u0=630;u0<945;u0+=35){const u1=Math.min(u0+35,945),cu=(u0+u1)/2,W=u1-u0;const y0=Math.max(melRoad(u0,vF),melRoad(u1,vF))+.15;const F=melFace(cu,vF,[0,1],y0);
    const lo=Math.min(melRoad(u0,vF),melRoad(u1,vF))+.15-y0-1;const H=15;g.box(W,H-lo,24,{...OCH,R:F.R,at:F.P(0,(H+lo)/2,-12)});
    const nb=Math.round(W/5.8),bw=W/nb;for(let k=0;k<nb;k++){const a=-W/2+(k+.5)*bw;
      archWin(g,F,a,2.7,.02,bw*.62,4.6,false,RED,MEL_GL);for(const y of[7.8,11.6]){g.box(1.9,2.6,.08,{...RED,R:F.R,at:F.P(a,y,.04)});g.add(quadP(1.5,2.2),{...MEL_GL,R:F.R,at:F.P(a,y,.09)});g.box(2.3,.16,.22,{...CRM,R:F.R,at:F.P(a,y-1.42,.1)})}}
    for(let k=0;k<=nb;k++)g.box(.7,H-5.4,.2,{...RED,R:F.R,at:F.P(-W/2+k*bw,5.4+(H-5.4)/2,.1)});
    for(const y of[5.4,9.6,H])g.box(W+.1,.35,.3,{...CRM,R:F.R,at:F.P(0,y,.14)});g.box(W,1.4,.35,{...OCH,R:F.R,at:F.P(0,H+.9,.1)});g.box(W+.3,.3,.5,{...RED,R:F.R,at:F.P(0,H+1.7,.12)});
    if((u0/35|0)%2)g.add(roofP(),{...OCH,s:[6,2.2,.4],R:F.R,at:F.P(0,H+1.8,.12)});
    // cast-iron balconies along the first floor, and every third bay a pavilion raised over the roof with its cupola
    for(let k=0;k<nb;k++){const ax=-W/2+(k+.5)*bw;g.box(2.4,.12,.7,{...CRM,R:F.R,at:F.P(ax,6.45,.35)});g.box(2.4,.05,.04,{c:0x23302a,r:.5,m:.5,R:F.R,at:F.P(ax,7.4,.68)});
      for(let q=0;q<9;q++)g.box(.025,.9,.025,{c:0x23302a,r:.5,m:.5,R:F.R,at:F.P(ax-1.15+q*.29,6.95,.68)})}
    if((u0/35|0)%3===1){g.box(12,5,22,{...OCH,R:F.R,at:F.P(0,H+2.4,-11)});for(const y of[H+2,H+4.8])g.box(12.4,.35,22.4,{...RED,R:F.R,at:F.P(0,y,-11)});
      for(const a of[-3.6,0,3.6])archWin(g,F,a,H+3.1,.02,1.4,2.6,false,RED);g.add(roofP(),{...OCH,s:[13,3,1],R:F.R,at:F.P(0,H+5,.3)});
      g.cyl(3,3,2.6,8,{...OCH,rot:[0,PI/8,0],at:F.P(0,H+6.5,-11)});g.add(sphP(3.2,14,8),{...CU,s:[1,1.25,1],at:F.P(0,H+7.8,-11)});g.cyl(.12,.03,2.5,6,{...CU,at:F.P(0,H+12,-11)})}
    g.add(roofP(),{...SL,s:[24,4,W],R:mulR(F.R,eul([0,PI/2,0])),at:F.P(0,H,-12)})}
  {// the clock tower over the Elizabeth St entrance
    const cu=812,y0=melRoad(cu,vF)+.15,F=melFace(cu,vF,[0,1],y0);g.box(10,40,10,{...OCH,R:F.R,at:F.P(0,19,-4)});for(const y of[15.6,26,36])g.box(10.6,.5,10.6,{...RED,R:F.R,at:F.P(0,y,-4)});
    for(const[x,z,a]of[[0,1.02,0],[5.02,-4,PI/2],[-5.02,-4,-PI/2],[0,-9.02,PI]])decal(sg,F.P(x,31,z),mulR(F.R,eul([0,a,0])).slice(0,3),[0,1,0],4.2,4.2,A.R.clock);
    g.cyl(4,4,4,8,{...OCH,rot:[0,PI/8,0],at:F.P(0,41,-4)});g.add(sphP(4.2,16,8),{...CU,s:[1,.9,1],at:F.P(0,43,-4)});g.cyl(.4,.1,4,8,{...CU,at:F.P(0,49,-4)});archWin(g,F,0,4,.1,4.5,7,false,RED,MEL_GL)}
  {// the dome and the main entrance under the clocks, at the corner of Swanston St
    const y0=melRoad(975,vF)+.15;const c=melP(968,-36,y0);g.box(46,21,34,{...OCH,R:MR,at:melP(968,-36,y0+10)});
    const Fc=melFace(980,-24,[Math.SQRT1_2,Math.SQRT1_2],y0);g.box(16,25,6,{...OCH,R:Fc.R,at:Fc.P(0,12.5,-2)});archWin(g,Fc,0,6.5,1.05,9,12,false,RED,MEL_GL);
    decal(sg,Fc.P(0,14.3,1.08),Fc.X,[0,1,0],10,2.4,A.R.clocks);decal(sg,Fc.P(0,19.5,1.08),Fc.X,[0,1,0],14,1.3,A.R.fss);g.add(roofP(),{...OCH,s:[17,4,1.2],R:Fc.R,at:Fc.P(0,25,-.4)});
    const Fs=melFace(968,vF,[0,1],y0);decal(sg,Fs.P(-4,17.5,.05),Fs.X,[0,1,0],30,2.6,A.R.fss);
    g.cyl(10.5,10.5,7,24,{...OCH,at:[c[0],y0+24.5,c[2]]});for(let k=0;k<12;k++){const a=k/12*2*PI;g.box(1.1,7.2,.5,{...RED,rot:[0,a,0],at:[c[0]+Math.sin(a)*10.7,y0+24.5,c[2]+Math.cos(a)*10.7]})}
    g.add(sphP(10.8,28,14),{...CU,s:[1,.95,1],at:[c[0],y0+28,c[2]]});g.cyl(1.6,1.6,4,12,{...OCH,at:[c[0],y0+40,c[2]]});g.add(sphP(1.8,12,8),{...CU,at:[c[0],y0+42.5,c[2]]});g.cyl(.2,.05,3,6,{...CU,at:[c[0],y0+45.5,c[2]]})}
  /* the platforms behind, under their long verandahs, level with the viaduct */
  const YV=9.2;for(let p=0;p<6;p++){const v=-52-p*16;gBox(g,790,v,YV-1.1,330,8,1.1,{c:0x8e8a82,r:.9,mode:3});gBox(g,790,v,YV+4.3,326,9,.25,{c:0x7d8288,r:.6,m:.3,mode:6});
    for(let u=640;u<950;u+=12){gCyl(g,u,v,YV,.12,.12,4.3,8,{c:0x2f4a3a,r:.5,m:.4})}}
  /* the viaduct to Southern Cross and the south side of Flinders St west of the station (melViaduct) */
  melViaduct(R,YV);melPatch(g,1185,-26,1900,-MEL.HW,.12,MEL_M.FOOT,10);
  for(let u=1190;u<1900;u+=3)gBox(g,u,-25.5,melRoad(u,-25)+.1,.08,.08,1.2,{c:0x2a2c2e,r:.5,m:.5});melWall(g,[1185,-25.6],[1900,-25.6],1.1,1.25,[0,1],{c:0x2a2c2e,r:.5,m:.5});
  /* St Paul's Cathedral (Butterfield, 1891): Barrabool sandstone over a bluestone base, slate roofs, the west front
     with two towers facing Swanston St and the great central spire over the crossing */
  {const SS={c:0xb79f7a,r:.85,mode:7},BS={c:0x55575a,r:.85,mode:7},SP={c:0xa4977f,r:.8,mode:7};const y0=Math.max(melRoad(1020,15),melRoad(1100,96))+.15;
    gBox(g,1060,58,y0-2,76,24,21,SS);gBox(g,1060,58,y0-2,76.4,24.4,4.5,BS);g.add(roofP(),{...SL,s:[24,9,76],R:MRy(PI/2),at:melP(1060,58,y0+19)});
    for(const s of[-1,1]){gBox(g,1060,58+s*16,y0-2,70,8,12,SS);g.add(roofP(),{...SL,s:[8,3,70],R:MRy(PI/2),at:melP(1060,58+s*16,y0+10)})}
    gBox(g,1069,58,y0-2,18,62,22,SS);g.add(roofP(),{...SL,s:[18,8,62],R:MR,at:melP(1069,58,y0+20)});
    const Fs=melFace(1060,58-20,[0,-1],y0);for(let k=-4;k<=4;k++){if(k===1||k===2)continue;archWin(g,Fs,k*7.6,6,.05,2.2,6.5,true,SS);g.box(.9,9,1.1,{...SS,R:Fs.R,at:Fs.P(k*7.6+3.8,4.5,.5)});const pp=Fs.P(k*7.6+3.8,9.2,.5);g.cyl(.45,0,2.6,4,{...SS,rot:[0,PI/4,0],at:[pp[0],pp[1]+1.3,pp[2]]})}
    const Fw=melFace(1022,58,[-1,0],y0);archWin(g,Fw,0,5.5,.05,4.2,9,true,BS,{c:0x2a2018,r:.7});g.add(cylP(3.4,3.4,.3,24),{c:0x2a3a5a,r:.1,m:.3,R:mulR(Fw.R,eul([PI/2,0,0])),at:Fw.P(0,14.5,.1)});
    for(let k=0;k<8;k++){const a=k/8*PI;g.box(.12,6.6,.08,{...SS,R:mulR(Fw.R,eul([0,0,a])),at:Fw.P(0,14.5,.28)})}
    for(const s of[-1,1]){const c=melP(1028,58+s*14,y0);gBox(g,1028,58+s*14,y0-2,9,9,36,SS);for(const yy of[12,24])gBox(g,1028,58+s*14,y0+yy,9.6,9.6,.8,SP);spire(g,[c[0],y0+34,c[2]],5.2,30,SP)}
    const cc=melP(1069,58,y0);gBox(g,1069,58,y0+18,15,15,24,SS);for(const yy of[30,41])gBox(g,1069,58,y0+yy,15.6,15.6,.9,SP);spire(g,[cc[0],y0+42,cc[2]],8.4,54,SP);
    const Ft=melFace(1069,58-7.6,[0,-1],y0);for(const a of[-3.6,0,3.6])archWin(g,Ft,a,34,.05,1.6,6,true,SS)}
  /* Young & Jackson (1853) on the opposite corner: three storeys of stone, its name along the parapet */
  {const y0=Math.max(melRoad(960,15),melRoad(990,48))+.15;gBox(g,976,31.5,y0-1.5,30,33,15.5,{c:0xcbb894,r:.85,mode:7});gBox(g,976,31.5,y0+13.6,30.6,33.6,.6,{c:0xe8dcc0,r:.8});
    for(const[F,w]of[[melFace(976,15,[0,-1],y0),30],[melFace(991,31.5,[1,0],y0),33]]){decal(sg,F.P(0,12.6,.06),F.X,[0,1,0],Math.min(w-4,16),1.8,A.R.yj);
      for(let k=0;k<Math.floor(w/4.2);k++){const a=-w/2+2.1+k*4.2;for(const y of[5.5,9.4])archWin(g,F,a,y,.02,1.3,2.4,false,{c:0xe8dcc0,r:.8});g.add(quadP(3,3.2),{...MEL_GL,R:F.R,at:F.P(a,1.9,.02)})}}}
  /* the Forum Theatre (1929): a Moorish fantasy in red and cream with a domed corner tower */
  {const y0=Math.max(melRoad(1221,15),melRoad(1268,62))+.15;gBox(g,1245,38.5,y0-1.5,47,47,21.5,{c:0xa65a3e,r:.85,mode:4});for(const yy of[6,12,18])gBox(g,1245,38.5,y0+yy,47.3,47.3,.5,{c:0xeadcb8,r:.8});
    const c=melP(1226,20,y0);gBox(g,1226,20,y0-1,8,8,32,{c:0xb4684a,r:.85,mode:4});g.cyl(3.6,3.6,3,8,{c:0xeadcb8,r:.8,at:[c[0],y0+32.5,c[2]]});g.add(sphP(4,14,10),{c:0x7a9a8a,r:.4,m:.3,s:[1,1.4,1],at:[c[0],y0+35.5,c[2]]});
    g.cyl(.25,.05,5,6,{c:0xc9a44a,r:.3,m:.8,at:[c[0],y0+43,c[2]]});const Ft=melFace(1226,16,[0,-1],y0);decal(sg,Ft.P(0,26,.06),Ft.X,[0,1,0],6,1.5,A.R.forum);
    for(const F of[melFace(1245,15,[0,-1],y0),melFace(1221,38.5,[-1,0],y0)])for(let k=0;k<6;k++){const a=-17+k*6.8;archWin(g,F,a,9,.02,2.6,5,false,{c:0xeadcb8,r:.8});archWin(g,F,a,15.5,.02,1.6,3,true,{c:0xeadcb8,r:.8})}}
  /* the Immigration Museum, once the Customs House (1876): a cream palazzo with a two-storey portico */
  {const y0=Math.max(melRoad(417,15),melRoad(482,64))+.15;const ST={c:0xe2d6ba,r:.8,mode:7};gBox(g,449.5,39.5,y0-1.5,63,47,20,ST);gBox(g,449.5,39.5,y0+18.5,64,48,1.2,{c:0xece4d0,r:.8});
    const F=melFace(449.5,15,[0,-1],y0);g.box(24,3.6,5,{...ST,R:F.R,at:F.P(0,1.8,2.5)});for(let k=0;k<6;k++)column(g,F.P(-10+k*4,3.6,3.6),.55,10.5,ST,1);g.box(24,1.4,5,{...ST,R:F.R,at:F.P(0,14.8,2.6)});
    g.add(roofP(),{...ST,s:[25,3.2,5.2],R:F.R,at:F.P(0,15.5,2.6)});for(let k=0;k<12;k++){const a=-29+k*5.27;if(Math.abs(a)<12)continue;for(const y of[5,10,15])archWin(g,F,a,y,.02,1.5,2.8,false,ST)}}
  /* Hosier Lane: bluestone cobbles, and paint over every wall */
  {melPatch(g,1114,15,1126,96,.1,{c:0x4c4e52,r:.85,mode:10},6);for(const[u,o]of[[1114.05,1],[1125.95,-1]]){const F=melFace(u,55,[o,0],melRoad(u,55)+.1);texPanel(sg,F.P(0,4.5,.02),F.X,[0,1,0],78,9,A.R.graf,9)}}
  /* Federation Square (2002): angular buildings faced in a pinwheel of sandstone, zinc and glass round a sloping
     sandstone plaza, the glass Atrium, and the big screen */
  {const FD=atlas({fed:[256,256,(x,w,h)=>{const R2=rng(31);const C=['#c9a66e','#b88f58','#8e9496','#a7adb0','#5f7480','#d4b680','#777f84'];for(let k=0;k<44;k++){x.fillStyle=C[R2()*C.length|0];x.beginPath();
      const cx=R2()*w,cy=R2()*h,s=20+R2()*70,a=R2()*6.28;x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*s,cy+Math.sin(a)*s);x.lineTo(cx+Math.cos(a+1.1)*s*.8,cy+Math.sin(a+1.1)*s*.8);x.closePath();x.fill()}
      x.strokeStyle='rgba(40,40,40,.5)';x.lineWidth=2;for(let k=0;k<28;k++){x.beginPath();x.moveTo(R2()*w,R2()*h);x.lineTo(R2()*w,R2()*h);x.stroke()}}],
      screen:[256,144,(x,w,h)=>{const gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#1e5aa8');gr.addColorStop(1,'#2fa86a');x.fillStyle=gr;x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='700 30px Arial';x.textAlign='center';x.fillText('FED SQUARE',w/2,h/2+10)}]});
    const fg=new GB();const y0=melRoad(1100,-15)+.15;melPatch(g,1020,-128,1185,-16,.15,{c:0xc4a06a,r:.85,mode:10},10,(u,v)=>y0-.15-Math.max(0,(-v-40))*.05);
    const blk=(u,v,su,sv,h,rot)=>{gBox(g,u,v,y0-2,su,sv,h+2,{c:0x8e9496,r:.6,m:.3},rot);const R2=MRy(rot);const c=melP(u,v,y0+h/2);
      for(const[ax,len,d]of[[[1,0,0],su,sv],[[0,0,1],sv,su]])for(const s of[-1,1]){const X=[R2[0]*ax[0]+R2[6]*ax[2],0,R2[2]*ax[0]+R2[8]*ax[2]];const N=s>0?cross3(X,[0,1,0]):cross3([0,1,0],X);
        texPanel(fg,add3(c,sc3(N,d/2+.03)),s>0?X:sc3(X,-1),[0,1,0],len,h,FD.R.fed,7)}};
    blk(1052,-42,46,40,15,.12);blk(1150,-38,52,40,19,-.1);blk(1146,-112,46,28,13,.25);blk(1040,-108,30,30,11,-.2);
    const at=melP(1104,-60,y0);g.box(13,19,80,{c:0xcfe0e8,r:.05,m:.6,R:MRy(.08),at:[at[0],y0+9.5,at[2]]});for(let k=-6;k<=6;k++)g.box(13.2,.25,.3,{c:0x8a9096,r:.4,m:.6,R:MRy(.08),at:[at[0],y0+2+k*1.3+8,at[2]+k*0]});
    const sp=melP(1178,-20,y0);g.box(5,34,7,{c:0x9a9fa2,r:.5,m:.4,R:MRy(.35),at:[sp[0],y0+17,sp[2]]});texPanel(fg,[sp[0]+.1,y0+20,sp[2]+3.6],[1,0,0],[0,1,0],4.8,26,FD.R.fed,6);
    const Fq=melFace(1100,-70,[0,-1],y0);decal(fg,Fq.P(0,8,-23),Fq.X,[0,1,0],9,5,FD.R.screen,{e:.4});addStatic(fg.mesh({tex:FD.tex}))}
  addStatic(g.mesh());addStatic(sg.mesh({tex:A.tex,cast:false}))}

/* ---------- Docklands: Southern Cross's dune roof and its yards, the La Trobe St bridge, the stadium, Central Pier,
   the Melbourne Star and the Bolte Bridge ---------- */
function melDocklands(R){const g=new GB(),gl=new GB();const CON={c:0x9c9a94,r:.85,mode:3},WH={c:0xdfe2e3,r:.45,m:.2},STEEL={c:0x7d8288,r:.4,m:.7};
  const YD=2.25;
  /* the yards: ballast and track from Flinders St north past La Trobe St */
  for(let u=-225;u<=-55;u+=12){gBox(g,u,562,YD-.3,3,1076,.55,{c:0x7a746b,r:.95,mode:1});for(const r of[-.7175,.7175])gBox(g,u+r,562,YD+.25,.07,1076,.14,MEL_M.RAIL)}
  /* trains standing in the yards and at the platforms: V/Line VLocity sets (white, the red and purple band) and
     Metro X'Trapolis sets (blue and white), three cars each */
  {const VL=[{c:0xe9ecee,r:.4,m:.2},{c:0x7a1f5e,r:.4},{c:0xd0262e,r:.4}],XT=[{c:0x2a5aa8,r:.35,m:.3},{c:0xf2f4f5,r:.4},{c:0xf2c21a,r:.4}];
    const sets=[[-213,300,VL],[-189,460,XT],[-165,610,VL],[-141,330,XT],[-117,690,VL],[-93,420,XT],[-69,560,VL],[-201,900,XT],[-153,980,VL],[-105,880,VL],[-81,1040,XT]];
    for(const[u,v0,P]of sets)for(let k=0;k<3;k++){const v=v0+k*25.6;gBox(g,u,v,YD+.9,2.9,25,3.2,P[0]);gBox(g,u,v,YD+1.25,2.92,24.6,.35,P[1]);gBox(g,u,v,YD+2.15,2.93,23.4,.85,{c:0x14181c,r:.1,m:.4});
      gBox(g,u,v,YD+4.1,2.4,24,.2,{c:0x8a8e92,r:.6});for(const dv of[-8,8])gBox(g,u,v+dv,YD+.3,2.4,2.6,.6,{c:0x222426,r:.7})
      if(k===0||k===2){gBox(g,u,v+(k===0?-12.6:12.6),YD+.9,2.7,.3,3.0,P[2])}}}

  for(let v=25;v<1100;v+=10){const h=melRoad(-45,v)-YD;if(h>.6&&!(v>213&&v<792))gBox(g,-46,v+5,YD-.5,1.4,10,h+.6,CON)}
  /* Southern Cross station (2006): platforms under the undulating roof, glass along Spencer St */
  const yr=(u,v)=>YD+11.5+6.0*Math.pow(Math.sin(PI*(u+235)/63.3),2)*Math.pow(Math.sin(PI*(v-215)/63.9),2);
  melPatch(g,-237,213,-43,780,.35,{c:0xa9afb4,r:.45,m:.45,mode:6},6,yr);melPatch(g,-237,213,-43,780,0,{c:0xa9adb0,r:.6,m:.2},8,yr,[0,-1,0]);
  /* the roof's vents: a domed cowl on each crest, with a dark louvred skirt, and the ribs between the crests */
  for(let u=-235+31.65;u<-43;u+=63.3)for(let v=215+31.95;v<780;v+=63.9){const p=melP(u,v,yr(u,v)+.2);g.cyl(5.4,6.2,1.6,16,{c:0x3a3f44,r:.5,m:.4,at:[p[0],p[1]+.6,p[2]]});g.add(sphP(1,16,8),{c:0xd2d6d9,r:.35,m:.3,s:[5.6,2.6,5.6],at:[p[0],p[1]+1.3,p[2]]})}
  for(let u=-235;u<=-43;u+=63.3/4)for(let v=215;v<780;v+=8){const a=melP(u,v,yr(u,v)+.38),b=melP(u,v+8,yr(u,v+8)+.38);g.tube(a,b,.13,.13,{c:0x6f767c,r:.4,m:.5},4)}
  for(const u of[-203.4,-140.1,-76.8])for(let v=247;v<790;v+=63.9){gCyl(g,u,v,YD,.55,.55,yr(u,v)-YD-1,10,STEEL);for(let k=0;k<4;k++){const a=k*PI/2+PI/4;const top=melP(u+Math.cos(a)*6,v+Math.sin(a)*6,yr(u+Math.cos(a)*6,v+Math.sin(a)*6)-.2);g.tube(melP(u,v,yr(u,v)-5),top,.25,.2,STEEL)}}
  for(let p=0;p<7;p++){const u=-213+p*24;gBox(g,u,500,YD,7,560,1.05,{c:0x8e8a82,r:.9,mode:3});for(let v=240;v<770;v+=24){gBox(g,u,v,YD+1.05,.18,.18,3.2,{c:0x5a5e62,r:.4,m:.6});gBox(g,u,v,YD+3.9,.9,.5,.35,{c:0x1c2a3a,r:.3});gBox(g,u+1.6,v+6,YD+1.05,.5,1.8,.45,{c:0x6a6e72,r:.5,m:.4})}}   // lamp posts with departure screens, benches
  melWall(gl,[-43,213],[-43,792],YD,YD+19.5,[1,0],{c:0x9fb6c0,r:.05,m:.5},12,true);for(let v=213;v<=792;v+=6)gBox(g,-43,v,YD,.25,.25,19.5,STEEL);
  /* La Trobe St on its bridge over the yards */
  for(let u=-250;u<-30;u+=2){const y=Math.min(melRoad(u,804),melRoad(u+2,804))-.4;gBox(g,u+1,804,y-1.6,2.1,31,1.6,CON);for(const s of[-1,1]){gBox(g,u+1,804+s*15.3,y+.3,2.1,.5,1.2,CON);gBox(g,u+1,804+s*15.3,y+1.5,2.1,.08,.08,STEEL)}}   // under the road, following its rise
  for(const u of[-205,-145,-85]){const y=melRoad(u,804);for(const v of[792,804,816])gCyl(g,u,v,YD,.9,.9,y-1.7-YD,12,CON)}
  /* Marvel Stadium (2000): its oval, the white cladding and the closed roof */
  {const cu=-357,cv=605,a=100,b=165;const c=melP(cu,cv,YD);g.cyl(1,1.05,13,64,{c:0x8c9296,r:.7,s:[a,1,b],R:MR,at:[c[0],YD+6.5,c[2]]});
    g.cyl(1.05,1.1,16,64,{c:0xe8ebec,r:.45,m:.15,mode:9,s:[a,1,b],R:MR,at:[c[0],YD+21,c[2]]});g.cyl(1.1,1.1,1.2,64,{c:0x2f5f9a,r:.4,s:[a,1,b],R:MR,at:[c[0],YD+29.6,c[2]]});
    g.add(sphP(1,48,12),{c:0xd8dcde,r:.4,m:.3,s:[a*1.06,14,b*1.06],R:MR,at:[c[0],YD+29,c[2]]});for(let k=0;k<24;k++){const t=k/24*2*PI;const p=melP(cu+Math.cos(t)*a*1.1,cv+Math.sin(t)*b*1.1,YD);g.box(1.4,30,1.4,{...STEEL,at:[p[0],YD+15,p[2]]})}
    for(const t of[PI,PI*.85,PI*1.15]){const p=melP(cu+Math.cos(t)*a*1.06,cv+Math.sin(t)*b*1.06,YD);g.box(8,5,3,{c:0x1c2228,r:.3,R:MRy(-t),at:[p[0],YD+2.5,p[2]]})}}
  /* Central Pier: the 1916 cargo sheds on their timber pier out in Victoria Harbour */
  {const y=2.9;gBox(g,-615,322,y-.5,180,52,.5,{c:0x7a6048,r:.9,mode:2});for(let u=-700;u<-528;u+=8)for(const v of[298,322,346])gCyl(g,u,v,-4,.3,.3,y-.4+4,8,{c:0x4e3e30,r:.9});
    gBox(g,-620,322,y,150,34,8.5,{c:0xe6dcc4,r:.8,mode:3});g.add(roofP(),{c:0x8a3a2a,r:.6,m:.2,mode:6,s:[36,4,152],R:MRy(PI/2),at:melP(-620,322,y+8.5)});
    const F=melFace(-620,322-17,[0,-1],y);for(let k=-7;k<=7;k++)archWin(g,F,k*9.6,4.2,.02,4,6,false,{c:0xb04a32,r:.7},{c:0x2a3036,r:.3})}
  /* the Melbourne Star at Waterfront City (2013): a 120 m wheel facing the city */
  {const hc=melP(-1150,1280,2.6+64);const Rw=mulR(MR,eul([0,0,PI/2])),r=56;const ax=gvec(1,0),pv=gvec(0,1);
    for(const s of[-3,3])g.add(torP(r,.55,72,6),{c:0xe8eaec,r:.35,m:.6,R:Rw,at:add3(hc,sc3(ax,s))});g.cz(2.2,8,{...STEEL,R:mulR(MR,eul([0,PI/2,0])),at:hc});
    for(let k=0;k<21;k++){const t=k/21*2*PI;const d=add3(sc3(pv,Math.cos(t)),[0,Math.sin(t),0]);for(const s of[-3,3])g.tube(add3(hc,sc3(ax,s*.3)),add3(add3(hc,sc3(ax,s)),sc3(d,r)),.12,.12,{c:0xc8ccd0,r:.4,m:.6},5);
      const gp=add3(hc,sc3(d,r+2.2));g.add(sphP(2.1,12,8),{c:0xb8d4e0,r:.08,m:.5,s:[1,1.15,1],at:gp})}
    for(const s of[-1,1])for(const t of[-1,1])g.tube(add3(hc,sc3(ax,s*5)),add3(melP(-1150+s*14,1280+t*30,2.6),[0,0,0]),.9,1.2,{c:0xd8dadc,r:.4,m:.4},10)}
  /* the Bolte Bridge (1999) across the Yarra to the west, with its two tall grey pylons */
  {for(let v=-650;v<950;v+=30){gBox(g,-1400,v+15,23,32,30.2,2.2,CON);if(v%90===0)gBox(g,-1400,v,-6,6,5,29,CON)}for(const s of[-1,1]){const p=melP(-1400+s*22,150,0);g.cyl(5,3.2,140,4,{c:0x8f9497,r:.55,m:.3,rot:[0,PI/4+.35,0],at:[p[0],70,p[2]]});g.cyl(3.3,.8,6,4,{c:0x8f9497,r:.55,rot:[0,PI/4+.35,0],at:[p[0],143,p[2]]})}}
  addStatic(g.mesh());addStatic(gl.mesh({alpha:.55,cast:false}))}

/* ---------- La Trobe St: Melbourne Central and its glass cone over Coop's Shot Tower, the State Library, the old gaol ---------- */
function melLaTrobe(R){const g=new GB(),gl=new GB(),sg=new GB();const A=melAtlas();
  {const y0=melRoad(905,789)+.15;const lo=melRoad(820,620)-1;gBox(g,905,701,lo,172,176,y0+26-lo,{c:0x8a5e48,r:.8,mode:4});gBox(g,905,701,y0+25.5,173,177,1.2,{c:0x5a5e62,r:.6});
    const F=melFace(905,789.6,[0,1],y0);g.box(120,18,.3,{...MEL_GLB,mode:9,R:F.R,at:F.P(12,15,.1)});g.box(40,6,.3,{...MEL_GL,R:F.R,at:F.P(-60,3,.15)});g.box(44,.5,4,{c:0x2a2c2e,r:.4,m:.4,R:F.R,at:F.P(-60,6.4,2)});
    decal(sg,F.P(-60,8.5,.35),F.X,[0,1,0],16,3,A.R.mc);for(let k=0;k<9;k++)g.box(.6,24,.6,{c:0x3a3c40,r:.5,m:.4,R:F.R,at:F.P(-48+k*15,12,.5)});
    // Coop's Shot Tower (1888), 50 m of red brick, under the cone (seen through its glass)
    const c=melP(905,690,y0);g.cyl(5.2,4.2,50,12,{c:0x9a4a32,r:.88,mode:4,at:[c[0],y0+25,c[2]]});g.cyl(5,5,2,12,{c:0xd8c8a4,r:.8,at:[c[0],y0+50,c[2]]});g.cyl(3,0,3,12,{c:0x5a5e62,r:.6,at:[c[0],y0+52.5,c[2]]});
    for(let y=8;y<48;y+=7)g.cyl(4.95-.02*y,4.95-.02*y,.5,12,{c:0xd8c8a4,r:.8,at:[c[0],y0+y,c[2]]});
    gl.cyl(24,1.2,46,32,{c:0xa9c6d2,r:.05,m:.5,at:[c[0],y0+26+23,c[2]]},false);for(let k=0;k<16;k++){const a=k/16*2*PI;g.tube([c[0]+Math.cos(a)*24.2,y0+26,c[2]+Math.sin(a)*24.2],[c[0]+Math.cos(a)*1.4,y0+72,c[2]+Math.sin(a)*1.4],.18,.12,{c:0xd8dadc,r:.35,m:.7},5)}
    for(const t of[.25,.5,.75])g.add(torP(24-22.8*t,.12,32,4),{c:0xd8dadc,r:.35,m:.7,at:[c[0],y0+26+46*t,c[2]]});
    // the office tower on the Lonsdale St corner (211 m)
    const tc=melP(836,641,0);const yb=melRoad(836,641)-1;g.box(42,212-yb+y0,46,{c:0x5d7488,r:.12,m:.45,mode:9,R:MR,at:[tc[0],(212+y0+yb)/2,tc[2]]});
    g.box(34,8,38,{c:0x7d8a94,r:.3,m:.4,R:MR,at:[tc[0],y0+212+4,tc[2]]});g.box(20,8,22,{c:0x7d8a94,r:.3,m:.4,R:MR,at:[tc[0],y0+212+12,tc[2]]});g.cyl(.5,.15,18,8,{c:0xc8ccd0,r:.4,m:.6,at:[tc[0],y0+212+25,tc[2]]})}
  /* the State Library (1856-1913): the portico to Swanston St behind its lawn, the wings, and the great dome over the
     octagonal reading room */
  {const ST={c:0xd8ccb2,r:.82,mode:7},LT={c:0xe8e0cc,r:.8,mode:7};const y0=Math.max(melRoad(1020,748),melRoad(1192,748))+.15;const yl=melRoad(1020,748)+.15;
    melPatch(g,1020.5,709,1048,787,.18,{c:0x5a8a38,r:.95},8);melPatch(g,1020.5,744,1048,752,.2,{c:0xc8bca0,r:.85,mode:10},8);
    gBox(g,1120,748,yl-1,144,78,y0+20-yl+1,ST);gBox(g,1120,748,y0+19.5,145,79,1.2,LT);gBox(g,1079,748,yl-1,62,40,y0+25-yl+1,ST);
    const Fw=melFace(1048,748,[-1,0],yl);g.box(30,3,8,{...LT,R:Fw.R,at:Fw.P(0,1.5,4)});for(let k=0;k<8;k++)column(g,Fw.P(-12.25+k*3.5,3,6.4),.7,15,LT,1);
    g.box(30,2.2,8,{...LT,R:Fw.R,at:Fw.P(0,19.1,4.2)});g.add(roofP(),{...LT,s:[31,4.6,8.4],R:Fw.R,at:Fw.P(0,20.2,4.2)});decal(sg,Fw.P(0,19.1,8.25),Fw.X,[0,1,0],20,1.6,A.R.slv);
    for(const s of[-1,1])for(let k=0;k<3;k++){archWin(g,Fw,s*(20+k*5.5),7,.02,1.9,3.6,false,LT);archWin(g,Fw,s*(20+k*5.5),14,.02,1.9,3.6,false,LT)}
    for(let k=0;k<40;k++){const p=Fw.P(-38+k*1.9,y0+20.6-yl,.2);g.cyl(.13,.1,.8,8,{...LT,at:[p[0],p[1]+.4,p[2]]})}g.box(78,.25,.5,{...LT,R:Fw.R,at:Fw.P(0,y0+21.15-yl,.2)});
    for(const s of[-1,1])g.box(.7,18,.4,{...LT,R:Fw.R,at:Fw.P(s*16.5,9,.2)});
    const Fn=melFace(1120,787,[0,1],melRoad(1120,789)+.15);for(let k=-11;k<=11;k++){for(const y of[5,12])archWin(g,Fn,k*6.2,y,.02,1.8,3.4,false,LT);g.box(.7,18,.3,{...LT,R:Fn.R,at:Fn.P(k*6.2+3.1,9,.15)})}
    decal(sg,Fn.P(0,19.2,.62),Fn.X,[0,1,0],22,1.8,A.R.slv);
    const c=melP(1128,748,y0);g.cyl(20,20,11,8,{...ST,rot:[0,PI/8,0],at:[c[0],y0+25.5,c[2]]});
    g.cyl(20.6,20.6,1,8,{...LT,rot:[0,PI/8,0],at:[c[0],y0+31.4,c[2]]});g.add(sphP(19.6,32,12),{c:0x5c7a74,r:.4,m:.4,s:[1,.72,1],at:[c[0],y0+31.8,c[2]]});
    for(let k=0;k<16;k++){const a=k/16*2*PI;g.tube([c[0]+Math.cos(a)*19.7,y0+32,c[2]+Math.sin(a)*19.7],[c[0]+Math.cos(a)*3,y0+45.5,c[2]+Math.sin(a)*3],.2,.15,{c:0x4a6660,r:.4,m:.4},5)}
    g.cyl(3,3,4,12,{...LT,at:[c[0],y0+47,c[2]]});g.add(sphP(3.2,12,8),{c:0x5c7a74,r:.4,m:.4,at:[c[0],y0+49,c[2]]});
    for(let k=0;k<8;k++){const a=k/8*2*PI+PI/8;const p=[c[0]+Math.cos(a)*20.1,y0+25,c[2]+Math.sin(a)*20.1];g.box(4.5,4,.3,{c:0x1d2832,r:.07,m:.5,rot:[0,-a+PI/2,0],at:p})}}
  /* the Old Melbourne Gaol (1845-64): bluestone, small barred windows */
  {const BS={c:0x5b5d61,r:.88,mode:7};const y0=melRoad(1260,830)+.15;gBox(g,1262,862,y0-1,62,20,13,BS);gBox(g,1236,836,y0-1,24,30,9,BS);g.add(roofP(),{c:0x4a4e56,r:.7,mode:8,s:[20,4,62],R:MRy(PI/2),at:melP(1262,862,y0+12)});
    const F=melFace(1262,852,[0,-1],y0);for(let k=-6;k<=6;k++)for(const y of[3,7,10.5]){g.add(quadP(.7,1.1),{c:0x111214,r:.5,R:F.R,at:F.P(k*4.6,y,.02)});for(const dx of[-.2,0,.2])g.box(.03,1.1,.04,{c:0x2a2a2a,m:.6,R:F.R,at:F.P(k*4.6+dx,y,.05)})}}
  /* Flagstaff Gardens: gravel paths across the lawns, and the flagpole */
  {melPatch(g,270,936,468,944,.06,{c:0xb8a888,r:.95,mode:1},10);melPatch(g,365,824,373,1066,.06,{c:0xb8a888,r:.95,mode:1},10);const p=melP(369,940,melRoad(369,940));g.cyl(.18,.08,22,8,{c:0xeeeeee,r:.4,at:[p[0],p[1]+11,p[2]]})}
  addStatic(g.mesh());addStatic(gl.mesh({alpha:.42,cast:false}));addStatic(sg.mesh({tex:A.tex,cast:false}))}

/* ---------- Spring St: Parliament House, the Old Treasury, the Windsor, the Princess Theatre; St Patrick's and the
   Royal Exhibition Building beyond ---------- */
function melSpring(R){const g=new GB(),sg=new GB();const A=melAtlas();const PS={c:0xd3cbb6,r:.82,mode:7},PL={c:0xe2dccc,r:.8,mode:7};
  /* Parliament House (1856-1929): the great stair and the Doric colonnade facing down Bourke St */
  {const y0=melRoad(1623,403)+.15;const F=melFace(1625,403,[-1,0],y0);
    for(let k=0;k<14;k++)g.box(84-k*.5,(k+1)*.43+.6,1.1,{...PS,R:F.R,at:F.P(0,((k+1)*.43-.6)/2,-k*1.1-.55)});const yp=6;
    g.box(96,yp+1,18,{...PS,R:F.R,at:F.P(0,yp/2-.5,-24)});for(let k=0;k<14;k++)column(g,F.P(-39+k*6,yp,-18),.95,15,PL);
    g.box(86,2.6,4,{...PL,R:F.R,at:F.P(0,yp+16.3,-18)});decal(sg,F.P(0,yp+16.3,-15.98),F.X,[0,1,0],26,2,A.R.parl);for(let k=0;k<28;k++)g.cyl(.22,.18,1.2,8,{...PL,at:F.P(-40.5+k*3,yp+18.2,-17)});
    g.box(86,.35,4.4,{...PL,R:F.R,at:F.P(0,yp+19,-18)});
    for(let k=0;k<14;k++){const p=F.P(-39+k*6,yp+19.2,-18);g.cyl(.35,.25,.5,10,{...PL,at:[p[0],p[1]+.25,p[2]]});g.add(sphP(.42,10,8),{...PL,s:[1,1.2,1],at:[p[0],p[1]+.85,p[2]]});g.cyl(.08,.02,.5,6,{...PL,at:[p[0],p[1]+1.5,p[2]]})}
    for(let k=0;k<13;k++){for(const y of[yp+4,yp+10])archWin(g,F,-36+k*6,y,-24.95,1.7,3.4,false,PL);}
    for(const sd of[-1,1]){g.add(roofP(),{...PL,s:[31,4,15],R:F.R,at:F.P(sd*62,yp+19,-26)});for(let k=0;k<3;k++)for(const y of[yp+4,yp+11])archWin(g,F,sd*(56+k*6),y,-18.95,1.7,3.4,false,PL)}g.box(150,yp+24,110,{...PS,R:F.R,at:F.P(0,(yp+24)/2-1,-80)});
    for(const s of[-1,1]){g.box(30,yp+20,14,{...PS,R:F.R,at:F.P(s*62,(yp+20)/2-1,-26)});for(let k=0;k<4;k++)column(g,F.P(s*(52+k*6.5),yp,-18.5),.7,12,PL);for(let k=0;k<4;k++)archWin(g,F,s*(52+k*6.5+3.2),yp+7,-18.9,1.6,3.2,false,PL)}
    for(const s of[-1,1])for(const d of[-2,-9]){const p=F.P(s*44,0,d);g.cyl(.25,.18,4.5,8,{c:0x5d4a2e,r:.4,m:.7,at:[p[0],p[1]+2.25,p[2]]});for(const dx of[-.5,0,.5])g.add(sphP(.32,10,8),{c:0xfff2d0,e:.4,at:[p[0]+dx,p[1]+4.7,p[2]]})}}
  /* the Old Treasury (1862) at the top of Collins St */
  {const y0=melRoad(1623,201)+.15;const F=melFace(1640,201,[-1,0],y0);g.box(76,21,60,{...PS,R:F.R,at:F.P(0,9.5,-30)});g.box(77,1.2,61,{...PL,R:F.R,at:F.P(0,20.6,-30)});
    g.box(28,23,4,{...PS,R:F.R,at:F.P(0,10.5,1.5)});for(let k=0;k<5;k++){archWin(g,F,-10+k*5,3.8,3.55,2.6,5,false,PL);archWin(g,F,-10+k*5,11,3.55,2.2,4,false,PL);archWin(g,F,-10+k*5,17.2,3.55,1.8,3,false,PL)}
    for(const s of[-1,1])for(let k=0;k<4;k++)for(const y of[4,11,17])archWin(g,F,s*(18+k*5),y,.02,1.8,3.4,false,PL);g.box(78,3.6,.3,{c:0xbfb59c,r:.9,mode:7,R:F.R,at:F.P(0,1.8,.1)})}
  /* the Hotel Windsor (1884) and the Princess Theatre (1886) facing them across Spring St */
  {melLot(g,null,[1593,306.5],[0,1],[1,0],81,68,'vic',R,{floors:4,noVer:true});const y0=melRoad(1593,347)+.15;for(const v of[310,383]){gBox(g,1588,v,y0+20,10,10,5,{c:0xd9cdb4,r:.8});g.cyl(4.6,1,5,4,{c:0x4a4e56,r:.7,mode:8,rot:[0,PI/4,0],R:MR,at:melP(1588,v,y0+27.5)})}
    gBox(g,1594,347,y0+3.6,1.4,76,.25,{c:0x6a1f22,r:.5});}
  {const y0=melRoad(1593,547)+.15;const F=melFace(1593,547,[1,0],y0);const CR={c:0xe9dfca,r:.8,mode:7};g.box(80,20,60,{...CR,R:F.R,at:F.P(0,9,-30)});
    for(const[a,h,w]of[[-26,7,12],[0,10,16],[26,7,12]]){g.box(w,3,10,{...CR,R:F.R,at:F.P(a,21,-5)});g.cyl(w*.72,w*.36,h,4,{c:0x3d4148,r:.65,mode:8,rot:[0,PI/4,0],R:F.R,at:F.P(a,22.5+h/2,-5)});g.cyl(.3,.1,3,6,{c:0xc9a44a,r:.3,m:.8,at:F.P(a,23+h+1.5,-5)})}
    g.add(sphP(.9,10,8),{c:0xc9a44a,r:.3,m:.8,s:[.6,1.4,.6],at:F.P(0,34.8,-5)});decal(sg,F.P(0,12.6,.06),F.X,[0,1,0],16,2,A.R.princess);
    for(let k=-6;k<=6;k++){archWin(g,F,k*6,7,.02,2.4,4,false,{c:0xd8cbb0,r:.8});archWin(g,F,k*6,16,.02,2,3.4,false,{c:0xd8cbb0,r:.8})}g.box(30,.4,4,{c:0x2a2c2e,r:.5,R:F.R,at:F.P(0,4.4,2)})}
  /* Spring St's east side between them: terraces and offices */
  for(const[a,b]of[[15,150],[252,326],[652,789]]){let t=a;while(t<b-6){const w=Math.min(10+R()*14,b-t);melLot(g,sg,[1623,t],[0,1],[-1,0],w,22,R()<.7?'vic':'deco',R);t+=w}}
  /* St Patrick's Cathedral (Wardell, 1858-1939) on Eastern Hill: bluestone, three spires */
  {const BS={c:0x4f5257,r:.85,mode:7},LS={c:0x6a6d70,r:.8,mode:7},SL={c:0x4a4e56,r:.7,mode:8};const y0=melRoad(1900,600)+3;
    gBox(g,1915,600,y0-3,100,26,25,BS);g.add(roofP(),{...SL,s:[26,12,100],R:MRy(PI/2),at:melP(1915,600,y0+22)});gBox(g,1940,600,y0-3,22,64,24,BS);g.add(roofP(),{...SL,s:[22,10,64],R:MR,at:melP(1940,600,y0+21)});
    for(const s of[-1,1]){const p=melP(1868,600+s*12,0);gBox(g,1868,600+s*12,y0-3,10,10,42,BS);spire(g,[p[0],y0+39,p[2]],5.6,40,LS)}
    const c=melP(1940,600,0);gBox(g,1940,600,y0+18,15,15,24,BS);spire(g,[c[0],y0+42,c[2]],8,62,LS);const F=melFace(1865,600,[-1,0],y0);archWin(g,F,0,8,.05,5,13,true,BS,{c:0x2a3448,r:.1,m:.3})}
  /* the Royal Exhibition Building (1880) in the Carlton Gardens: the long nave and transept, towers, the great dome */
  {const BR={c:0xc39a72,r:.82,mode:4},CR={c:0xe4d2ae,r:.8,mode:7},DM={c:0x8c6b56,r:.5,m:.3};const y0=melRoad(1800,1050)+.4;
    gBox(g,1800,1050,y0-1,190,46,21,BR);g.add(roofP(),{c:0x6a6e74,r:.6,mode:8,s:[46,10,190],R:MRy(PI/2),at:melP(1800,1050,y0+20)});gBox(g,1800,1050,y0-1,44,110,23,BR);g.add(roofP(),{c:0x6a6e74,r:.6,mode:8,s:[44,10,110],R:MR,at:melP(1800,1050,y0+22)});
    for(const[u,v]of[[1705,1027],[1705,1073],[1895,1027],[1895,1073],[1778,995],[1822,995]]){const p=melP(u,v,0);gBox(g,u,v,y0-1,8,8,32,CR);g.add(sphP(4.4,12,8),{...DM,s:[1,1.3,1],at:[p[0],y0+32,p[2]]})}
    const c=melP(1800,1050,0);g.cyl(16,16,16,8,{...CR,rot:[0,PI/8,0],at:[c[0],y0+30,c[2]]});for(let k=0;k<8;k++){const a=k/8*2*PI;g.box(3,8,.3,{c:0x1d2832,r:.07,m:.5,rot:[0,-a+PI/2,0],at:[c[0]+Math.cos(a)*15.6,y0+31,c[2]+Math.sin(a)*15.6]})}
    g.add(sphP(16,28,14),{...DM,s:[1,1.25,1],at:[c[0],y0+38,c[2]]});g.cyl(2.6,2.6,6,10,{...CR,at:[c[0],y0+60,c[2]]});g.add(sphP(2.8,12,8),{...DM,s:[1,1.4,1],at:[c[0],y0+63.5,c[2]]});g.cyl(.3,.05,5,6,{c:0xc9a44a,m:.8,r:.3,at:[c[0],y0+68,c[2]]});
    const F=melFace(1800,995,[0,-1],y0);archWin(g,F,0,9,.02,10,16,false,CR);g.add(roofP(),{...CR,s:[46,8,2],R:F.R,at:F.P(0,23,0)})}
  addStatic(g.mesh());addStatic(sg.mesh({tex:A.tex,cast:false}))}

/* ---------- the skyline: the CBD's own towers, Southbank across the river, Princes Bridge ---------- */
function melSkyline(R){const g=new GB();const T=(u,v,su,sv,h,col,o={})=>{const lo=melRoad(u,v)-1.5;gBox(g,u,v,lo,su,sv,h-lo+melRoad(u,v),Object.assign({c:col,r:.12,m:.45,mode:9},o),o.rot||0);return melRoad(u,v)+h};
  /* Rialto (1986): twin towers of blue-grey glass, 251 and 185 m */
  {const t=T(256,150,30,34,251,0x3f5566);T(286,128,24,30,185,0x4a6072);gBox(g,256,150,t,10,10,6,{c:0x8a8f94,r:.5})}
  /* 120 Collins (1991): granite, gabled top and its spire; 101 Collins (1991) with its open crown */
  {const t=T(1342,244,40,44,214,0x8c8078,{r:.5,m:.15});g.add(roofP(),{c:0x8c8078,r:.5,s:[40,16,44],R:MR,at:melP(1342,244,t)});const p=melP(1342,244,0);g.cyl(.8,.2,44,8,{c:0xd8dadc,r:.4,m:.6,at:[p[0],t+38,p[2]]})}
  {const t=T(1445,162,44,40,196,0xb09a8a,{r:.5,m:.15});for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])gBox(g,1445+a*19,162+b*17,t,4,4,40,{c:0xb09a8a,r:.5});gBox(g,1445,162,t+36,44,40,3,{c:0xb09a8a,r:.5});gBox(g,1445,162,t,14,14,26,{c:0x8a8f94,r:.5})}
  /* Collins Place (1980): two towers turned at 45 degrees */
  for(const[u,v]of[[1522,140],[1572,150]])T(u,v,34,34,188,0x9a9488,{r:.6,m:.1,rot:PI/4});
  /* Bourke Place (1991), 254 m with its stepped white top */
  {const t=T(426,444,44,46,226,0x9fa8ae);gBox(g,426,444,t,32,34,12,{c:0xd8d8d4,r:.5});gBox(g,426,444,t+12,18,20,12,{c:0xd8d8d4,r:.5});const p=melP(426,444,0);g.cyl(.6,.15,12,8,{c:0xd8dadc,r:.4,m:.6,at:[p[0],t+30,p[2]]})}
  /* Southbank: Eureka (2006) with its gold crown and red stripe, Australia 108 (2020) with its gold starburst,
     Prima Pearl, the Arts Centre spire, Hamer Hall, Crown, and the rest */
  {const y=3.0;const e=melP(760,-360,0);g.box(40,297,36,{c:0x2a3a4a,r:.1,m:.5,mode:9,R:MR,at:[e[0],y+148.5,e[2]]});g.box(40.4,30,36.4,{c:0xd4af48,r:.2,m:.9,R:MR,at:[e[0],y+282,e[2]]});
    g.box(.5,230,36.6,{c:0xb02a22,r:.4,R:MR,at:[add3(e,sc3(gvec(1,0),20))[0],y+115,add3(e,sc3(gvec(1,0),20))[2]]});
    const a=melP(650,-600,0);g.box(44,316,40,{c:0x47586a,r:.1,m:.5,mode:9,R:MR,at:[a[0],y+158,a[2]]});g.box(54,12,50,{c:0xc9a44a,r:.25,m:.85,R:MR,at:[a[0],y+222,a[2]]});
    const pp=melP(860,-470,0);g.cyl(16,15,254,12,{c:0x8fa6b4,r:.1,m:.5,mode:9,at:[pp[0],y+127,pp[2]]});
    const s=melP(1070,-480,0);g.cyl(14,13,20,8,{c:0xe8e6e0,r:.6,at:[s[0],y+10,s[2]]});for(let k=0;k<8;k++){const t=k/8*2*PI;g.tube([s[0]+Math.cos(t)*12,y+20,s[2]+Math.sin(t)*12],[s[0],y+162,s[2]],.6,.15,{c:0xf2f0ea,r:.4,m:.4},5)}
    for(let k=1;k<12;k++){const f=k/12;g.add(torP(12*(1-f),.25,16,4),{c:0xf2f0ea,r:.4,m:.4,at:[s[0],y+20+142*f,s[2]]})}
    const hh=melP(1050,-320,0);g.cyl(30,30,16,24,{c:0x9a8e7e,r:.7,at:[hh[0],y+8,hh[2]]});for(const[u,v,h]of[[320,-250,150],[400,-262,120],[480,-250,150]])T(u,v,30,24,h-3+3,0x6a7f90);
    const RR=rng(55);for(let k=0;k<200;k++){const u=150+RR()*900,v=-300-RR()*520;if(Math.hypot(u-760,v+360)<60||Math.hypot(u-650,v+600)<60||Math.hypot(u-860,v+470)<45||Math.hypot(u-1070,v+480)<50||Math.hypot(u-1050,v+320)<50)continue;
      const h=25+Math.pow(RR(),1.6)*190;const p=melP(u,v,0);g.box(22+RR()*20,h,22+RR()*20,{c:[0x6a7f90,0x8a9aa4,0xb8b4aa,0x5d7488,0xa8b4bc][RR()*5|0],r:.15,m:.4,mode:9,R:MR,at:[p[0],y+h/2-1,p[2]]})}}
  /* Princes Bridge (1888): bluestone piers, three wrought-iron spans, lamps along the parapets */
  {const yd=melRoad(1005,-200);for(const v of[-190,-228])gBox(g,1005,v,-3,38,7,yd-3,{c:0x5d5f63,r:.85,mode:7});for(let v=-150;v>-270;v-=6){gBox(g,1005,v-3,yd-2.4,32,6.2,2.2,{c:0x4a5a62,r:.5,m:.4,mode:6})}
    for(const s of[-1,1]){melPatch(g,1005+s*10.5,-270,1005+s*15,-15,.15,MEL_M.FOOT,10);gBox(g,1005+s*15.2,-145,yd,.4,250,1.2,{c:0x3d4f4a,r:.5,m:.5});
      for(let v=-30;v>-270;v-=24){const p=melP(1005+s*15,v,0);g.cyl(.16,.12,5.4,8,{c:0x2f3e3a,r:.5,m:.5,at:[p[0],yd+2.7,p[2]]});for(const dx of[-.45,.45])g.add(sphP(.3,10,8),{c:0xfff2d0,e:.35,at:[p[0]+dx,yd+5.6,p[2]]})}}}
  addStatic(g.mesh())}

/* ---------- tram stops: a level-access platform on the kerb side of the track, tactile edge, railing along the
   traffic lane, a glass-roofed shelter with seats and the passenger information display, the green stop flag ---------- */
function buildTramStop(st,i0,n){const g=new GB(),gl=new GB(),sg=new GB();const A=melAtlas();const ph=st.ph;
  const FRAME={c:0x3a3f44,r:.45,m:.5},RAIL={c:0xc9ced2,r:.35,m:.7};
  ribSharp(g,[[-4.2,-.3],[-4.2,ph],[-1.47,ph],[-1.47,-.3]],i0,n+1,{c:0xa8a49c,r:.85,mode:3});ribSharp(g,[[-1.47,ph],[-1.47,ph+.003]],i0,n+1,{c:0xa8a49c});
  ribSharp(g,[[-2.1,ph+.004],[-1.5,ph+.004]],i0,n+1,{c:0xe8c21e,r:.6});ribSharp(g,[[-4.1,ph+.004],[-3.9,ph+.004]],i0,n+1,{c:0xe8e6de,r:.6});
  for(const[e,d]of[[i0,-1],[idx(i0+n),1]]){const F=fr(e,-2.83,0);for(let k=0;k<6;k++)g.box(2.7,ph*(1-k/6),.8,{c:0xa8a49c,r:.85,mode:3,R:F.R,at:placeIn(F,[0,ph*(1-k/6)/2,d*(.4+k*.8)])})}
  // the railing along the traffic side, broken where the shelter stands
  const L=n*TR.ds;for(let k=0;k<=n;k++){const F=fr(i0+k,-4.05,ph);if(k%2===0)g.box(.06,1.1,.06,{...RAIL,R:F.R,at:placeIn(F,[0,.55,0])})}
  ribSharp(g,[[-4.08,ph+1.1],[-4.02,ph+1.1]],i0,n+1,RAIL);ribSharp(g,[[-4.05,ph+.55],[-4.05,ph+.6]],i0,n+1,RAIL);
  // the shelter: posts, a glass roof on a dark frame, glass back and ends, a bench, the information screen, the name
  const c0=i0+Math.round(n*.35),c1=i0+Math.round(n*.75);for(const k of[c0,Math.round((c0+c1)/2),c1]){const F=fr(k,-3.75,ph);g.box(.12,2.9,.12,{...FRAME,R:F.R,at:placeIn(F,[0,1.45,0])})}
  for(let k=c0;k<c1;k++){const F=fr(k,-2.95,ph);gl.box(1.9,.04,TR.ds+.02,{c:0xbcd4dc,r:.05,m:.4,R:F.R,at:placeIn(F,[0,2.92,0])});g.box(1.9,.08,.06,{...FRAME,R:F.R,at:placeIn(F,[0,2.95,0])});
    const Fb=fr(k,-3.85,ph);gl.box(.03,2.0,TR.ds+.02,{c:0xbcd4dc,r:.05,m:.4,R:Fb.R,at:placeIn(Fb,[0,1.3,0])})}
  for(const k of[c0,c1]){const F=fr(k,-3.0,ph);gl.box(1.6,2.0,.03,{c:0xbcd4dc,r:.05,m:.4,R:F.R,at:placeIn(F,[0,1.3,0])})}
  ribSharp(g,[[-3.9,ph+2.88],[-1.98,ph+2.88]],c0,c1-c0+1,FRAME);ribSharp(g,[[-1.98,ph+2.75],[-1.98,ph+3.0]],c0,c1-c0+1,FRAME);
  {const F=fr(Math.round((c0+c1)/2)+2,-3.55,ph);g.box(.45,.06,3.2,{c:0x7a5a3a,r:.7,mode:2,R:F.R,at:placeIn(F,[0,.48,0])});for(const z of[-1.3,1.3])g.box(.4,.46,.06,{...FRAME,R:F.R,at:placeIn(F,[0,.23,z])})}
  {const F=fr(c0+1,-2.5,ph);g.box(.9,.5,.12,{c:0x111214,r:.3,R:F.R,at:placeIn(F,[0,2.45,0])});g.box(.8,.4,.02,{c:0xff9a2a,e:.7,R:F.R,at:placeIn(F,[0,2.45,-.07])});g.box(.04,.4,.04,{...FRAME,R:F.R,at:placeIn(F,[0,2.85,0])})}
  const tex=textTex(512,96,(x,w,h)=>{x.fillStyle='#00653a';x.fillRect(0,0,w,h);x.fillStyle='#ffffff';let fs=48;x.font=`700 ${fs}px Arial, sans-serif`;while(x.measureText(st.name).width>w-30&&fs>20){fs-=3;x.font=`700 ${fs}px Arial, sans-serif`}
    x.textAlign='center';x.textBaseline='middle';x.fillText(st.name,w/2,h/2+3)});
  const nm=new GB();for(const s of[-1,1]){const F=fr(Math.round((c0+c1)/2),-2.95,ph);nm.box(1.8,.5,.04,{c:[1,1,1],r:.5,R:mulR(F.R,eul([0,s>0?0:PI,0])),at:placeIn(F,[0,3.25,s*.04])})}
  for(const k of[c0,c1]){const F=fr(k,-2.95,ph);const Fx={R:mulR(F.R,eul([0,PI/2,0]))};for(const s of[-1,1])nm.box(.04,.5,3.6,{c:[1,1,1],r:.5,R:F.R,at:placeIn(F,[s*.02,3.25,0])})}
  addStatic(nm.mesh({tex,cast:false}));
  // the stop flag at the front end: the green TRAM sign and the route number
  {const F=fr(idx(i0+n-2),-3.7,ph);g.cyl(.05,.05,3.2,8,{...FRAME,R:F.R,at:placeIn(F,[0,1.6,0])});for(const s of[-1,1]){decal(sg,placeIn(F,[0,2.9,s*.04]),sc3([F.R[0],F.R[1],F.R[2]],s),[0,1,0],.8,.3,A.R.stop);decal(sg,placeIn(F,[.25,2.45,s*.04]),sc3([F.R[0],F.R[1],F.R[2]],s),[0,1,0],.3,.3,A.R.c35)}}
  addStatic(g.mesh());addStatic(gl.mesh({alpha:.4,cast:false}));addStatic(sg.mesh({tex:A.tex,cast:false}));
  occupied.push(...[0,.25,.5,.75,1].map(f=>{const F=fr(idx(i0+Math.round(n*f)),-3,0);return[F.at[0],F.at[2],3.5]}))}
/* people on the footpaths of the route's streets, standing about, waiting at the corners */
function melPedestrians(R){const W=SC.walkers=[];for(let s=0;s<TR.L;s+=7){if(R()<.35)continue;for(const lat of[-12.7,15.2]){if(R()<.45)continue;const F=frS(s+R()*6,lat+(R()-.5)*2.4,0);
    const[u,v]=ml(F.at[0],F.at[2]);if(!okPlace(F.at[0],F.at[2],.6))continue;W.push([F.at[0],melRoad(u,v)+.15,F.at[2],R()*2*PI])}}
  for(const x of melXings())for(const[a,b]of[[-1,1],[1,1],[-1,-1],[1,-1]])for(let k=0;k<3;k++){if(R()<.4)continue;const q=[x.ctr[0]+x.rt[0]*a*(MEL.KB+2+R()*2)+x.rl[0]*b*(MEL.KB+1+R()*3),x.ctr[1]+x.rt[1]*a*(MEL.KB+2+R()*2)+x.rl[1]*b*(MEL.KB+1+R()*3)];
    const[xx,zz]=mw(q[0],q[1]);W.push([xx,melRoad(q[0],q[1])+.15,zz,R()*2*PI])}}
/* ---------- the whole city ---------- */
/* ---------- the depot: a brick car shed (four roads, a sawtooth roof, arched doors at the street end), its yard, the
   offices; the Royal Exhibition Building across Nicholson St; the branch's poles and wires ---------- */
function melDepot(R){const g=new GB(),w=new GB(),KB=MEL.KB;const B=melBranch();const[s0,s1,t0,t1]=MEL_BR.SHED;const y0=melRoad(1700,1750);
  const BRK={c:0x8a3b2a,r:.85,mode:7},DRS={c:0xb9a88a,r:.8,mode:7},RF={c:0x6f7478,r:.55,m:.4},CON={c:0x8d8a84,r:.9,mode:3},GL={c:0x3d5566,r:.15,m:.5};
  melPatch(g,1618.5,1706,1790,1794,.03,CON,8);                                               // the yard
  const H=8.5,doors=[1734,1745.5,1755,1766];
  // the long walls, and the end walls with a door for each road (the far end only where the balloon runs through)
  for(const v of[t0,t1]){gBox(g,(s0+s1)/2,v,y0,s1-s0,.6,H,BRK);for(let u=s0+6;u<s1-3;u+=8){gBox(g,u,v,y0+3,2.4,.7,3.2,GL);gBox(g,u,v,y0+2.7,2.8,.75,.3,DRS)}}
  for(const[u,open]of[[s0,doors],[s1,[1734,1766]]]){let a=t0;for(const d of[...open,t1+2.25]){const b=d-2.25;if(b>a)gBox(g,u,(a+b)/2,y0,.7,b-a,H,BRK);
      if(d<t1){gBox(g,u,d,y0+5.4,.75,4.5,H-5.4,BRK);gBox(g,u,d,y0+5.4,.8,4.9,.4,DRS)}a=d+2.25}
    gBox(g,u,(t0+t1)/2,y0+H,.8,t1-t0+.6,.6,DRS);gBox(g,u,(t0+t1)/2,y0+H+.6,.6,14,2.4,BRK);gBox(g,u,(t0+t1)/2,y0+H+2.9,.8,15,.5,DRS)}
  // the sawtooth roof: north lights
  const n=7,dv=(t1-t0)/n;for(let i=0;i<n;i++){const va=t0+i*dv;const yb=y0+H,yt=y0+H+3.2;
    g.box(s1-s0+.4,.18,Math.hypot(dv,3.2),{...RF,R:mulR(MR,eul([Math.atan2(3.2,dv),0,0])),at:melP((s0+s1)/2,va+dv/2,(yb+yt)/2)});
    gBox(g,(s0+s1)/2,va+dv-.1,yb,s1-s0,.2,3.2,GL)}
  // inside: the inspection pits' edges, lamps
  for(const v of doors)for(const u of[s0+10,s0+30,s0+50])g.box(.5,.12,.5,{c:0xfff4d8,e:2.2,R:MR,at:melP(u,v,y0+H-.4)});
  // the offices by the gate, a fence round the yard
  gBox(g,1772,1712,y0,24,12,9,BRK);for(let u=1764;u<1782;u+=4)gBox(g,u,1705.9,y0+4.5,1.8,.3,2,GL);gBox(g,1772,1712,y0+9,25,13,.4,DRS);
  for(const[a,b]of[[[1620,1794],[1790,1794]],[[1790,1706],[1790,1794]],[[1636,1706],[1760,1706]]]){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0;t<=L;t+=3){const u=lerp(a[0],b[0],t/L),v=lerp(a[1],b[1],t/L);gBox(g,u,v,y0,.08,.08,2.2,{c:0x3a3c3e,m:.6,r:.5})}
    gBox(g,(a[0]+b[0])/2,(a[1]+b[1])/2,y0+2.1,Math.abs(b[0]-a[0])+.1,Math.abs(b[1]-a[1])+.1,.06,{c:0x3a3c3e,m:.6,r:.5})}
  /* the Royal Exhibition Building (1880) in the Carlton Gardens: the great hall, its dome on an octagonal drum, the
     towers at the corners */
  {const cu=1430,cv=1170,yb=melRoad(cu,cv)-.5,ST={c:0xd8c8a6,r:.8,mode:7},TR={c:0x8a3b2a,r:.8,mode:7},DM={c:0x9aa6a4,r:.45,m:.5};
    gBox(g,cu,cv,yb,150,46,18,ST);gBox(g,cu,cv,yb,50,120,20,ST);gBox(g,cu,cv,yb+18,152,47,1.2,TR);gBox(g,cu,cv,yb+20,52,122,1.2,TR);
    for(const[du,dv]of[[-75,0],[75,0],[0,-60]]){gBox(g,cu+du,cv+dv,yb,16,16,24,ST);gBox(g,cu+du,cv+dv,yb+24,17,17,1,TR)}
    const dc=melP(cu,cv,yb+28);g.cyl(11,11,10,8,{...ST,at:dc});g.add(sphP(1,20,10),{...DM,s:[11,14,11],at:melP(cu,cv,yb+33)});g.cyl(1.6,1.6,6,8,{...ST,at:melP(cu,cv,yb+49)});g.add(sphP(1,10,6),{...DM,s:[1.8,2.4,1.8],at:melP(cu,cv,yb+53)})}
  /* Nicholson St's street fronts: two- and three-storey Victorian terraces and shops, verandahs over the footpath
     (not opposite the Carlton Gardens, the depot, or across the cross streets) */
  {const COLS=[0xb5654a,0xd8c8a6,0xc9b48c,0x8a5a44,0xe2d6bc,0x9c7a5a,0xcfc0a0,0x7a4a38],TRIM={c:0xeee6d4,r:.7,mode:7},WIN={c:0x2c3640,r:.2,m:.4},VER={c:0x5a6a5a,r:.6,m:.3};
    for(const sd of[-1,1]){const uf=1608+sd*(KB+4.5);let v=826;while(v<1940){const w=7+R()*7;const vm=v+w/2;
      const skip=MEL_BR.X.some(([,x,hw])=>vm>x-hw-6&&vm<x+hw+6)||(sd<0&&vm>1058&&vm<1288)||(sd>0&&vm>1696&&vm<1800);
      if(!skip){const fl=2+(R()<.35?1:0),H=fl*3.6+1.2,d=14,uc=uf+sd*d/2,y=melRoad(uf,vm)-.3;const col={c:COLS[R()*COLS.length|0],r:.85,mode:7};
        gBox(g,uc,vm,y,d,w-.3,H,col);gBox(g,uf+sd*.15,vm,y+H-.6,.4,w-.2,.8,TRIM);
        for(let f=0;f<fl;f++)for(let q=-1;q<=1;q+=2)if(w>9||q<0)gBox(g,uf+sd*.02,vm+q*w/4,y+1+f*3.6+(f?0:.4),.12,1.3,2.1,WIN);
        if(R()<.55){gBox(g,uf-sd*1.6,vm,y+3.2,3.2,w-.2,.12,VER);for(const q of[-w/2+.4,w/2-.4])gBox(g,uf-sd*3.05,vm+q,y,.12,.12,3.2,VER)}}
      v+=w}}}
  /* the branch's overhead: a span-wire pole each side every ~30 m up Nicholson St, a wire over each track */
  const POLE={c:0x3f4d45,r:.55,m:.4},WIRE={c:0x2a2622,r:.5,m:.6};
  for(let v=840;v<1700;v+=30){if(MEL_BR.X.some(([,x,hw])=>Math.abs(v-x)<hw+4))continue;const ya=melRoad(1608,v);for(const u of[1608-KB-1.5,1608+KB+1.5])g.cyl(.17,.13,7.6,10,{...POLE,at:melP(u,v,ya+3.8)});
    g.tube(melP(1608-KB-1.5,v,ya+6.6),melP(1608+KB+1.5,v,ya+6.6),.02,.02,WIRE,4)}
  const P=B.pts;for(let k=0;k+4<P.length;k+=4){const a=P[k],b=P[k+4];w.tube(melP(a[0],a[1],melRoad(...a)+5.68),melP(b[0],b[1],melRoad(...b)+5.68),.014,.014,WIRE,4)}
  addStatic(g.mesh({cast:true}));addStatic(w.mesh({cast:false}))}
function buildMelbourne(R){const T=melTraffic();melStreets();melFurniture(R,T.heads);melDepot(R);melFlinders(R);melDocklands(R);melLaTrobe(R);melSpring(R);melSkyline(R);melBlocks(R);melPedestrians(R)}
