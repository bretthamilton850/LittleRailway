'use strict';
/* ---------- London: Liverpool Street to Chingford ----------
   The old Great Eastern suburban line, at a little over half its real length (the stations where they really are,
   scaled .55 about Liverpool Street; x east, z south). Out of Liverpool Street's iron-and-glass train shed in the
   City, up onto the brick arches through Shoreditch and Bethnal Green, north on the viaduct to Hackney Downs, down to
   Clapton, across the Lea marshes and the river on another run of arches, then through the terraced suburbs of
   Walthamstow (St James Street, Walthamstow Central, Wood Street) to Highams Park's level crossing and Chingford at the
   edge of Epping Forest. Double track: the line the train runs on, and the other road beside it (scenery, `ldOther`),
   island platforms between them. A run starts at a random hour (daycycle.gd CLOCK) and the clock runs on. */
const LD_K=.55,LD_LAT0=51.5178,LD_LON0=-.0817;
const ldXY=(lat,lon)=>[(lon-LD_LON0)*Math.cos(LD_LAT0*PI/180)*111320*LD_K,-(lat-LD_LAT0)*110540*LD_K];
const LD_ST=[['Liverpool Street',51.5178,-.0817],['Bethnal Green',51.5240,-.0595],['Hackney Downs',51.5489,-.0608],['Clapton',51.5617,-.0570],
  ['St James Street',51.5810,-.0329],['Walthamstow Central',51.5829,-.0197],['Wood Street',51.5866,-.0024],['Highams Park',51.6082,-.0004],['Chingford',51.6331,.0099]];
/* the line: x, rail height, z. On the arches (23.5 m over 16 m streets) from Shoreditch to Hackney Downs, down to Clapton,
   over the Lea marshes on arches again, then at grade up the gentle rise to Chingford */
const LD_PTS=[[-108,16,48],[0,16,0],[300,16.4,-134],[560,22.6,-250],[846,23.5,-377],[1060,23.5,-472],[1175,23.5,-640],[1130,23.5,-950],[990,23.5,-1300],
  [855,23.5,-1640],[797,23.5,-1891],[790,22.5,-2160],[880,19,-2480],[941,18,-2669],[1060,17.5,-2900],[1260,15,-3150],[1480,14.5,-3420],[1680,15.5,-3680],
  [1860,16,-3842],[2120,16.5,-3935],[2363,17,-3958],[2700,18,-4060],[3022,19,-4183],[3170,20,-4420],[3180,22,-4900],[3099,24,-5496],[3170,27,-6050],
  [3360,31,-6620],[3491,34,-7010],[3530,34,-7135]];
/* the Lea: the river down the valley, the marshes either side of it, the reservoirs west of the line */
const ldRiverX=z=>1330+120*Math.sin((z+2800)/900)+.06*(z+3400);
const ldMarsh=(x,z)=>Math.exp(-((x-ldRiverX(z))**2)/(2*430*430))*(1-sstep(-2350,-2650,z)*0)*sstep(-2400,-2750,z)*(1-sstep(-3800,-4100,z));
const LD_RES=[[520,-3350,330,150],[720,-3720,300,140],[300,-3050,240,120]];   // x, z, half sizes
const ldRes=(x,z)=>LD_RES.some(([cx,cz,hx,hz])=>Math.abs(x-cx)<hx&&Math.abs(z-cz)<hz);
const ldForest=(x,z)=>sstep(-6100,-6500,z)*(1-sstep(250,420,Math.hypot(x-3530,z+6980)));   // Epping Forest, Chingford's houses round the station
const LD_PARKS=[[600,-2020,210],[1900,-4250,160],[2700,-5300,180]];                         // Hackney Downs, Lloyd Park, a common
const ldPark=(x,z)=>LD_PARKS.some(([cx,cz,r])=>Math.hypot(x-cx,z-cz)<r);
function ldGround(x,z){let h=16+fbm(x/700,z/700,3,201)*2.5;
  h=lerp(h,17,sstep(-2200,-2600,z));                                     // up a little to Clapton
  h=lerp(h,15.5+(-3900-z)/3100*19,sstep(-3800,-4300,z));                 // the long rise north to the forest
  h=lerp(h,7.6,ldMarsh(x,z));                                            // the marshes
  const dr=Math.abs(x-ldRiverX(z));if(z<-2550&&z>-4000)h=lerp(h,3.5,1-sstep(14,26,dr));   // the river
  for(const[cx,cz,hx,hz]of LD_RES){const d=Math.max(Math.abs(x-cx)-hx,Math.abs(z-cz)-hz);if(d<14)h=lerp(h,d<0?3.5:9,d<0?1:1-sstep(0,14,d))}   // reservoirs inside their banks
  return h}
/* the other road beside ours: 3.8 m to the right, opening out to 7.6 m round each island platform */
function ldOther(s){let w=0;for(const st of SC.stations||[])if(st.s!==undefined)w=Math.max(w,1-sstep(st.len/2+10,st.len/2+130,Math.abs(s-st.s)));return 3.8+3.8*w}

function sceneLondon(){const stations=LD_ST.map(([name,lat,lon])=>({name,at:ldXY(lat,lon),len:platLen('london'),style:'london',sign:'#1e2f5c',signText:'#ffffff',
    flat:[[-12,30],[20,30]],people0:name==='Liverpool Street'?60:name==='Walthamstow Central'?34:22}));
  return{id:'london',closed:false,cell:20,margin:900,flatW:26,water:6,water3:0x2a4a44,wshallow:0x4a6a52,grass:true,ballast:0x77716a,sleeper:0x6a6662,bridgeCol:0x2f4f7a,
  sky:{top:0x5f8cc4,hor:0xd6dadc,sun:[.4,.62,.45],sunC:0xfff0dc,gnd:0x5f6a4e,cloud:.62,exp:.86,fog:1/3400},
  g:{snowL:-999,sandL:-999},tp:{grassA:0x4a6a32,grassB:0x6a8240,dry:0x8a8a5a,rock:0x7a746a,snow:0xffffff,sand:0xb8aa88,grav:0x8a8780},
  pts:LD_PTS,flatStations:true,
  nat:(x,z)=>ldGround(x,z),
  post(x,z,h){return applyFlatSpots(x,z,h)},
  paveF(x,z){if(z>-500&&x<700)return .7*(1-sstep(200,700,Math.hypot(x+60,z-300)));return 0},
  grassK(x,z){return ldMarsh(x,z)>.4?1.2:.85},
  flags(){
    // stations where they really are; the first and last clear of the line's ends
    for(const st of stations)st.s=nearestS(st.at[0],st.at[1]);{const A=stations[0],B=stations[stations.length-1];A.s=A.len/2+14;B.s=Math.min(B.s,TR.L-B.len/2-14)}
    // the arches: wherever the rails are well above the streets, except along the platforms (they stand on made ground)
    SITES.viaducts=[];let a=-1;const keep=s=>stations.some(st=>Math.abs(s-st.s)<st.len/2+8);
    for(let s=0;s<=TR.L;s+=TR.ds){const p=trackAt(s);const up=p[1]-ldGround(p[0],p[2])>2.2&&!keep(s);if(up&&a<0)a=s;if((!up||s+TR.ds>TR.L)&&a>=0){if(s-a>30){SITES.viaducts.push([a,s]);flagRange(a,s,F_BRIDGE|F_NOBRIDGE)}a=-1}}
    // the train shed's roof keeps the rain and snow off the platforms
    {const A=stations[0],F=frS(A.s+8,3.8,0),T=TR.T[sI(A.s)],u=Math.hypot(T[0],T[2]);SITES.roofs=[[F.at[0],F.at[2],T[0]/u,T[2]/u,A.len/2+24,31,trackAt(A.s)[1]+21]]}},
  get stations(){return stations},
  rocks:{n:80,cols:[0x8a847a,0x7a746a,0x9a9488],size:[.3,.9],dens:()=>.2},
  trees:{n:16000,t:[['round',.62],['bush',.26],['pine',.12]],pick:(x,z,h,t)=>t==='pine'&&ldForest(x,z)<.5?'round':t,
    dens:(x,z,h,d)=>{if(h<SC.water+.6||ldRes(x,z))return 0;if(d<14)return 0;const f=ldForest(x,z);if(f>.3)return f;if(ldPark(x,z))return .35;
      const m=ldMarsh(x,z);if(m>.35)return .12;if(z>-1700&&x<1400)return .03;return .07}},
  decorate(R){const st=STN;ldOtherTrack();ldViaducts(R);ldShed(st[0],R);for(const s of st)if(s!==st[0])ldStation(s,R);
    ldCity(R);ldEastEnd(R);ldLea(R);ldHighamsPark(st[7],R);ldChingford(st[8],R);ldSuburbs(R);ldFar()}}}
SCENES.london=sceneLondon;

/* ---------- the other road, and its overhead line ---------- */
function ribVarP(lat,prof,i0,cnt){const p=[],i=[];const m=prof.length;
  for(let k=0;k<cnt;k++){const s=idx(i0+k);const P=TR.P[s],R=TR.Rt[s],o=lat(s*TR.ds);for(const[a,b]of prof)p.push(P[0]+R[0]*(a+o),P[1]+b,P[2]+R[2]*(a+o))}
  for(let k=0;k<cnt-1;k++)for(let j=0;j<m-1;j++){const a=k*m+j,b=a+1,c=a+m,d=b+m;i.push(a,b,c,b,d,c)}return{p,n:computeNormals(p,i),i}}
function ribVar(g,lat,prof,i0,cnt,o){for(let j=0;j<prof.length-1;j++)g.add(ribVarP(lat,[prof[j],prof[j+1]],i0,cnt),o)}
/* a road beside ours at lat(s) from s0 to s1: ballast, sleepers, rails */
function ldRoad(lat,s0,s1,sleepers=true){const i0=sI(s0),n=Math.round((s1-s0)/TR.ds)+1;for(let c0=0;c0<n-1;c0+=100){const cnt=Math.min(101,n-c0);if(cnt<2)break;const g=new GB();
    ribVar(g,lat,[[-2.4,-.68],[-1.55,-.17],[1.55,-.17],[2.4,-.68]],i0+c0,cnt,{c:SC.ballast,r:.95,mode:1});
    for(const o of[-.7175,.7175]){ribVar(g,lat,[[o-.04,-.17],[o-.04,.12],[o+.04,.12],[o+.04,-.17]],i0+c0,cnt,{c:0x5a4a40,r:.6,m:.5,mode:6});ribVar(g,lat,[[o-.036,.123],[o+.036,.123]],i0+c0,cnt,{c:0xc4c7cb,r:.2,m:1})}
    if(sleepers)for(let s=(i0+c0)*TR.ds;s<(i0+c0+cnt-1)*TR.ds;s+=SC.slStep?SC.slStep(s):.65){const F=frS(s,lat(s),0);const t=TR.T[sI(s)];g.box(2.6,.13,.26,{c:SC.sleeper,r:.9,mode:3,R:basis([t[2],0,-t[0]],[0,1,0],t),at:[F.at[0],F.at[1]-.1,F.at[2]]})}
    addStatic(g.mesh())}}
function ldOtherTrack(){ldRoad(ldOther,0,TR.L);
  const g=new GB();let prev=null;for(let s=0;s<=TR.L;s+=50){const o=ldOther(s);const F=frS(s,o+3.4,0);const cw=frS(s,o,5.62).at,mw=frS(s,o,6.5).at;
    if(!(s<260)){g.box(.28,7.7,.28,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[0,3.15,0])});g.box(3.6,.12,.12,{c:0x7d8288,r:.5,m:.7,R:F.R,at:placeIn(F,[1.7,6.0,0])});g.seg(cw,mw,.04,{c:0x333333,m:.5})}
    if(prev){g.seg(prev[0],cw,.035,{c:0x3a3022,r:.4,m:.8});g.seg(prev[1],mw,.035,{c:0x3a3022,r:.4,m:.8})}prev=[cw,mw]}
  addStatic(g.mesh({cast:false}))}

/* ---------- the brick arches ----------
   Arches of 7.4 m between piers 1.6 m thick, carrying both roads; a band and a parapet along each face. Most arches
   under the city are let as workshops and garages (a brick infill with a roller shutter and a sign), the rest open;
   here and there an iron girder span over a street. */
function ldViaducts(R){const BR={c:0x8a4a34,r:.9,mode:4},BR2={c:0x7a3e2c,r:.9,mode:4},CAP={c:0x9a8e7e,r:.85,mode:7};
  for(const[a,b]of SITES.viaducts){const g=new GB();const SP=9,n=Math.max(1,Math.round((b-a)/SP)),sp=(b-a)/n;
    for(let i=0;i<=n;i++){const s=a+i*sp;const o=ldOther(s);const W=o+9.6,c0=(-4.8+o+4.8)/2;const F=frS(s,c0,0),top=trackAt(s)[1]-.72;
      const gy=Math.min(...[-1,1].map(e=>{const q=frS(s,c0+e*W/2,0).at;return heightAt(q[0],q[2])}))-.4;const H=top-gy;if(H<.6)continue;
      // the pier
      g.box(W,H,1.6,{...BR,R:F.R,at:[F.at[0],gy+H/2,F.at[2]]});
      if(i===n)break;
      const sm=s+sp/2,Fm=frS(sm,c0,0),tm=trackAt(sm)[1]-.72,gm=Math.min(...[-1,1].map(e=>{const q=frS(sm,c0+e*W/2,0).at;return heightAt(q[0],q[2])}))-.4,Hm=tm-gm;
      const open=sp-1.6,girder=R()<.06&&Hm>5;
      if(girder){// an iron span over a street: two plate girders, the deck between
        for(const e of[-1,1])g.box(.5,2.2,sp-1.4,{c:0x2f4f7a,r:.5,m:.5,R:Fm.R,at:placeIn({at:[Fm.at[0],tm-.9,Fm.at[2]],R:Fm.R},[-e*(W/2-.25),0,0])});
        g.box(W-1,.5,sp-1.4,{c:0x3a3e42,r:.7,m:.3,R:Fm.R,at:[Fm.at[0],tm-.35,Fm.at[2]]});continue}
      const rise=Math.max(0,Math.min(open/2,Hm-2.6)),ys=tm-1.3-rise;   // springing height
      g.box(W,1.3,sp-1.6+.02,{...BR2,R:Fm.R,at:[Fm.at[0],tm-.65,Fm.at[2]]});
      if(rise<.4){g.box(W,Hm-1.3,open,{...BR,R:Fm.R,at:[Fm.at[0],gm+(Hm-1.3)/2,Fm.at[2]]});continue}
      // the arch: slices filled from the soffit up to the band
      const NS=12;for(let j=0;j<NS;j++){const u0=j/NS,u1=(j+1)/NS,zc=-open/2+open*(u0+u1)/2;const yy=ys+rise*Math.sqrt(Math.max(0,1-(2*(u0+u1)/2-1)**2));
        const top2=tm-1.3;if(top2-yy>.05)g.box(W,top2-yy,open/NS+.02,{...BR2,R:Fm.R,at:placeIn({at:[Fm.at[0],(yy+top2)/2,Fm.at[2]],R:Fm.R},[0,0,zc])})}
      // let as a workshop: brick infill, a roller shutter and a sign on each face
      if(Hm>4.5&&R()<.55){const h=ys+rise*.85-gm;g.box(W-1.2,h,open,{c:0x6e4a3a,r:.9,mode:4,R:Fm.R,at:[Fm.at[0],gm+h/2,Fm.at[2]]});
        const col=[0x3a5a7a,0x6a2a2a,0x5a5e62,0x2f4a3a,0x8a6a2a,0x4a4e5a][R()*6|0];
        for(const e of[-1,1]){const Fe={at:placeIn(Fm,[-e*(W/2-.58),0,0]),R:Fm.R};Fe.at[1]=gm;
          g.box(.06,Math.min(3.2,h-.6),Math.min(4.4,open-1.4),{c:col,r:.6,m:.3,mode:CORR,R:Fm.R,at:placeIn(Fe,[-e*.02,Math.min(3.2,h-.6)/2,0])});
          if(R()<.6)g.box(.08,.7,Math.min(5,open-1),{c:[0xf2eee4,0xe8c43a,0x2a2c30,0xb5382a][R()*4|0],r:.5,R:Fm.R,at:placeIn(Fe,[-e*.05,Math.min(3.9,h-.2),0])})}}}
    // parapets and the band along both faces
    {const i0=sI(a),cnt=Math.round((b-a)/TR.ds)+1;for(const e of[-1,1]){const L=s=>e<0?-4.8:ldOther(s)+4.8;
        ribVar(g,L,e<0?[[-.05,-.72],[-.05,1.05],[.38,1.05],[.38,-.72]]:[[-.38,-.72],[-.38,1.05],[.05,1.05],[.05,-.72]],i0,cnt,{...BR,c:0x7e4430});
        ribVar(g,L,e<0?[[-.12,1.05],[-.12,1.2],[.45,1.2],[.45,1.05]]:[[-.45,1.05],[-.45,1.2],[.12,1.2],[.12,1.05]],i0,cnt,CAP);
        ribVar(g,L,e<0?[[-.14,-1.9],[-.14,-1.6],[0,-1.6]]:[[0,-1.6],[.14,-1.6],[.14,-1.9]],i0,cnt,CAP)}
      ribVar(g,s=>0,[[-4.8,-.72],[-4.8,-.7]],i0,cnt,{c:0x5a5650,r:.95})}
    addStatic(g.mesh())}}

/* ---------- a London station: an island platform between the two roads, a canopy with a saw-tooth valance on
   cast-iron columns, a brick building on the platform, lamps, benches; steps down to the street from the arches ---------- */
function ldStation(st,R){const g=new GB(),lt=new GB();const i0=st.i0,n=st.n,PL=st.PL;const yP=trackAt(st.s)[1]+1.0;
  const IRON={c:0x2a3a4a,r:.5,m:.5},CANO={c:0x6a6e72,r:.6,m:.3,mode:6},VAL={c:0xe6dcc2,r:.7},BR={c:0x9a5236,r:.9,mode:4};
  // the far edge's coping and yellow line (the other road's side)
  ribSharp(g,[[5.4,1.012],[5.84,1.012]],i0,n+1,{c:0xf2c21b,r:.6});
  // the canopy over the middle of the platform
  const cl=Math.min(PL*.55,120),k0=Math.round((PL-cl)/2/TR.ds),k1=n-k0;
  for(let k=k0;k<=k1;k+=Math.max(2,Math.round(9/TR.ds))){const F=fr(idx(i0+k),3.8,1.0),P=lp=>placeIn(F,lp);g.cyl(.12,.15,3.3,8,{...IRON,R:F.R,at:P([0,1.65,0])});
    for(const e of[-1,1])g.seg(P([0,2.9,0]),P([e*1.4,3.4,0]),.07,IRON)}
  {const a=i0+k0,c=k1-k0+1;ribSharp(g,[[1.75,3.55],[3.8,3.25],[5.85,3.55]],a,c,{...CANO,c:0x5a5e62});ribSharp(g,[[5.85,3.58],[3.8,3.28],[1.75,3.58]],a,c,CANO);
    for(const e of[1.75,5.85])ribSharp(g,[[e,3.6],[e,3.0]],a,c,VAL)}
  for(let k=k0;k<=k1;k+=Math.max(3,Math.round(10/TR.ds))){const F=fr(idx(i0+k),3.8,1.0);lt.box(.25,.12,1.2,{c:0xfff1d0,e:1.6,R:F.R,at:placeIn(F,[0,3.15,0])})}
  // lamps and benches beyond the canopy, a waiting room in brick under it
  for(let k=4;k<n-2;k+=Math.max(6,Math.round(16/TR.ds))){if(k>k0&&k<k1)continue;const F=fr(idx(i0+k),3.8,1.0),P=lp=>placeIn(F,lp);g.cyl(.07,.09,4.2,8,{...IRON,R:F.R,at:P([0,2.1,0])});
    g.box(.5,.12,1.0,{...IRON,R:F.R,at:P([0,4.2,0])});lt.box(.36,.08,.8,{c:0xfff1d0,e:2,R:F.R,at:P([0,4.12,0])})}
  for(let k=k0+4;k<k1-4;k+=Math.max(8,Math.round(24/TR.ds))){const F=fr(idx(i0+k),3.8,1.0),P=lp=>placeIn(F,lp);g.box(.45,.06,2,{c:0x2f4a3a,r:.6,R:F.R,at:P([0,.46,0])});g.box(.08,.5,2,{c:0x2f4a3a,r:.6,R:F.R,at:P([0,.75,0])})}
  {const F=fr(idx(i0+Math.round(n*.62)),3.8,1.0),P=lp=>placeIn(F,lp);g.box(2.6,2.9,9,{...BR,R:F.R,at:P([0,1.45,0])});
    for(const e of[-1,1])for(const z of[-2.6,0,2.6]){g.box(.05,1.3,1.2,{c:0x1d2832,r:.1,m:.4,R:F.R,at:P([e*1.32,1.6,z])})}
    g.box(2.8,.15,9.2,{c:0x4a4e56,r:.7,R:F.R,at:P([0,2.95,0])})}
  // stairs down from the platform's end where it stands high above the street, and a ticket hall below
  const F0=fr(idx(i0+3),3.8,0),gy=heightAt(F0.at[0],F0.at[2]);if(yP-gy>3){const P=lp=>placeIn(F0,lp);g.box(4,yP-gy,6,{...BR,R:F0.R,at:[...P([0,0,0])].map((v,i)=>i===1?gy+(yP-gy)/2-.05:v)})}
  {const F=onGround(frS(st.s-st.len/2+10,-16,0)),P=lp=>placeIn(F,lp);g.box(10,5.5,14,{...BR,R:F.R,at:P([0,2.75,0])});g.box(10.4,.5,14.4,{c:0xd8cfb8,r:.8,mode:7,R:F.R,at:P([0,5.6,0])});
    for(const z of[-4,0,4])g.add(quadP(1.6,2.6),{c:0x1d2832,r:.1,m:.4,R:mulR(F.R,eul([0,-PI/2,0])),at:P([5.03,1.6,z])});
    sgnBoard(g,F,[5.06,4.4,0],st.name);occupied.push([F.at[0],F.at[2],12])}
  addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}
/* a dark blue name board with white letters (drawn into the shared sign texture by buildStation's own boards) */
function sgnBoard(g,F,lp,name){g.box(.12,.9,6,{c:0x1e2f5c,r:.5,R:F.R,at:placeIn(F,lp)});g.box(.13,.08,5.6,{c:0xe87722,r:.5,R:F.R,at:placeIn(F,[lp[0],lp[1]-.3,lp[2]])})}

/* ---------- Liverpool Street: four great spans of iron and glass over nine roads and their islands ---------- */
const LD_SHED={spans:[-26.6,-11.4,3.8,19,34.2],h0:10,rise:10,s0:-6,s1:250};
function ldShed(st,R,o={}){const g=new GB(),gl=new GB(),lt=new GB();const S=LD_SHED,sc=st.s;const F0=frS(sc,0,0);F0.at[1]=trackAt(sc)[1]+1.0;
  const P=(lat,y,s)=>placeIn(F0,[-lat,y,s-sc]),RR=F0.R;const IRON={c:0x5e6a72,r:.45,m:.55},CREAM={c:0xd8d2c0,r:.6,m:.2};
  // the other platform roads: every 7.6 m across the shed, each running out past the roof and drawing in to our road or the other
  const tgL=o.left||(s=>0),tgR=o.right||ldOther;
  for(let k=-3;k<=4;k++){if(k===0||k===1)continue;const lat0=k*7.6,e0=S.s1+30,e1=e0+28*Math.abs(k)+30;
    ldRoad(s=>lerp(lat0,(k<0?tgL:tgR)(s),sstep(e0,e1,s)),1,e1-2,true);
    {const Fb=frS(1.2,lat0,0),Pb=lp=>placeIn(Fb,lp);g.box(2.6,.35,.35,{c:0xb02a1f,r:.5,R:Fb.R,at:Pb([0,.95,0])});for(const x of[-.9,.9])g.box(.25,1.1,.25,{c:0x2a2a2a,R:Fb.R,at:Pb([x,.45,0])})}}
  // island platforms in every gap but ours (buildStation lays ours), and the side platforms at the edges
  for(let k=-3;k<=4;k++){const c=(k+.5)*7.6;if(k===0)continue;const half=k===-4||k===4?1.9:2.08,lat=k===4?34.2:c;
    const i0=sI(12),cnt=Math.round((S.s1-30)/TR.ds);if(k===4){ribVar(g,()=>0,[[30.4+1.72,-.7],[30.4+1.72,1.0],[36,1.0],[36,-.7]],i0,cnt,{c:0xb3ada2,r:.85,mode:3});continue}
    ribVar(g,()=>0,[[c-half,-.7],[c-half,1.0],[c+half,1.0],[c+half,-.7]],i0,cnt,{c:0xb3ada2,r:.85,mode:3});for(const e of[-1,1])ribVar(g,()=>0,[[c+e*half-(e>0?.42:0),1.012],[c+e*half+(e<0?.42:0),1.012]],i0,cnt,{c:0xf2c21b,r:.6})}
  {const i0=sI(12),cnt=Math.round((S.s1-30)/TR.ds);ribVar(g,()=>0,[[-28.5,-.7],[-28.5,1.0],[-22.8-1.72,1.0],[-22.8-1.72,-.7]],i0,cnt,{c:0xb3ada2,r:.85,mode:3})}
  // the roof: each span a pointed arch of ribs every 9 m, glazed down the middle, zinc toward the eaves; purlins along
  const L=S.s1-S.s0;for(let j=0;j<S.spans.length-1;j++){const a=S.spans[j],b=S.spans[j+1],c=(a+b)/2,w=(b-a)/2;const N=16;const pr=[];
    for(let q=0;q<=N;q++){const t=q/N*PI;pr.push([c-w*Math.cos(t),S.h0+S.rise*Math.pow(Math.sin(t),.75)])}
    for(let q=0;q<N;q++){const A=pr[q],B=pr[q+1];const glass=q>2&&q<N-3;const mid=[(A[0]+B[0])/2,(A[1]+B[1])/2];const len=Math.hypot(B[0]-A[0],B[1]-A[1]);const ang=Math.atan2(B[1]-A[1],-(B[0]-A[0]));
      const Rq=mulR(RR,eul([0,0,ang]));(glass?gl:g).box(len+.05,.06,L,glass?{c:0xa8c4cc,r:.05,m:.3,R:Rq,at:P(mid[0],mid[1],(S.s0+S.s1)/2)}:{c:0x6a7074,r:.55,m:.45,mode:6,R:Rq,at:P(mid[0],mid[1],(S.s0+S.s1)/2)});
      g.box(.22,.16,L,{...IRON,R:Rq,at:P(A[0],A[1]-.1,(S.s0+S.s1)/2)})}
    for(let s=S.s0;s<=S.s1;s+=9)for(let q=0;q<N;q++){const A=pr[q],B=pr[q+1];g.seg(P(A[0],A[1]-.2,s),P(B[0],B[1]-.2,s),.2,IRON)}
    // the ridge's ventilator and the glazed end screen's valance at the country end
    g.box(2.4,1.2,L,{c:0x5a6064,r:.5,m:.4,R:RR,at:P(c,S.h0+S.rise+.6,(S.s0+S.s1)/2)});
    for(let q=0;q<N;q++){const A=pr[q],B=pr[q+1];const yA=A[1]-1.6,yB=B[1]-1.6;{const p=[...P(A[0],yA,S.s1),...P(B[0],yB,S.s1),...P(B[0],B[1],S.s1),...P(A[0],A[1],S.s1)],i=[0,1,2,0,2,3];gl.add({p,n:computeNormals(p,i),i},{c:0xa8c4cc,r:.05,m:.3})}}
    for(let q=0;q<N;q+=2){const A=pr[q];g.box(.16,1.6,.16,{...IRON,R:RR,at:P(A[0],A[1]-.8,S.s1)})}
    // lamps hanging over the platforms
    for(let s=10;s<S.s1-6;s+=18){const at=P(c,S.h0-2.4,s);g.seg(P(c,S.h0+S.rise-.4,s),at,.03,{c:0x2a2a2a});lt.box(1.2,.3,.6,{c:0xfff1d0,e:2.2,R:RR,at})}}
  // the columns on the islands, their capitals and the arched spandrels between them
  for(const lat of S.spans)for(let s=S.s0;s<=S.s1;s+=9){g.cyl(.32,.4,S.h0,12,{...IRON,R:RR,at:P(lat,S.h0/2,s)});g.box(1.2,.6,1.2,{...IRON,R:RR,at:P(lat,S.h0-.3,s)});g.box(.9,.4,.9,{...IRON,R:RR,at:P(lat,.2,s)});
    if(s+9<=S.s1)for(let q=0;q<8;q++){const u=(q+.5)/8,y=S.h0-.2-1.6*Math.sin(u*PI)*.0-1.4*(1-Math.sin(u*PI));g.box(.3,.4,9/8,{...IRON,R:RR,at:P(lat,y,s+u*9)})}}
  // the concourse at the buffer end: its back wall with the departure boards, the Gothic front in yellow brick
  if(!o.noFront){const z=S.s0-1;g.box(66,S.h0+6,1,{c:0xb89a6a,r:.85,mode:4,R:RR,at:P(3.8,(S.h0+6)/2-1,z)});
    for(const lat of[-14,4,22]){g.box(10,2.4,.3,{c:0x121416,r:.4,R:RR,at:P(lat,6.2,z+.6)});lt.box(9.4,1.9,.05,{c:0xffb030,e:.9,R:RR,at:P(lat,6.2,z+.78)})}
    lt.add(cylP(1.1,1.1,.12,24),{c:0xf6f2e8,e:.5,R:mulR(RR,eul([PI/2,0,0])),at:P(4,10.4,z+.6)});
    const Fh=frS(sc+S.s0-sc-20,3.8,0);Fh.at[1]=F0.at[1]-1;const Q=lp=>placeIn(Fh,lp);
    g.box(70,18,34,{c:0xc8a878,r:.85,mode:4,R:RR,at:Q([0,9,0])});for(let y=4.5;y<18;y+=4.5)g.box(70.4,.5,34.4,{c:0xa8503a,r:.85,mode:4,R:RR,at:Q([0,y,0])});
    g.add(roofP(),{c:0x4a4e56,r:.7,mode:8,s:[34.6,6,70.4],R:mulR(RR,eul([0,PI/2,0])),at:Q([0,18,0])});
    {const T=lp=>Q([lp[0]+30,lp[1],lp[2]-12]);g.box(9,34,9,{c:0xc8a878,r:.85,mode:4,R:RR,at:T([0,17,0])});g.add(roofP(),{c:0x4a4e56,r:.7,mode:8,s:[9.4,9,9.4],R:RR,at:T([0,34,0])});
      for(const[dx,dz,yaw]of[[0,-4.6,0],[4.6,0,PI/2],[0,4.6,PI],[-4.6,0,-PI/2]]){lt.add(cylP(1.4,1.4,.1,24),{c:0xf6f2e8,e:.4,R:mulR(RR,eul([PI/2,yaw,0])),at:T([dx,28,dz])})}}
    for(let x=-30;x<=30;x+=6)g.add(arcFanP(2.4,2,12),{c:0x1d2832,r:.1,m:.4,R:mulR(RR,eul([0,PI,0])),at:Q([x,3.4,-17.05])});
    occupied.push([Fh.at[0],Fh.at[2],44])}
  else{const z=S.s0-1;g.box(66,S.h0+6,1,{c:0xd8cbb0,r:.85,mode:7,R:RR,at:P(3.8,(S.h0+6)/2-1,z)});for(const lat of[-14,4,22]){g.box(10,2.4,.3,{c:0x121416,r:.4,R:RR,at:P(lat,6.2,z+.6)});lt.box(9.4,1.9,.05,{c:0x2a6ad8,e:.9,R:RR,at:P(lat,6.2,z+.78)})}}
  // trains standing at the other platforms
  for(const[k,cars,liv]of[[-3,4,0],[-2,5,1],[2,4,0],[3,5,2],[4,3,1]]){const lat=k*7.6;for(let c=0;c<cars;c++){const s=16+c*20.6+10;ldEMU(g,lt,frS(s,lat,0),o.liv??liv,c===0,c===cars-1,o.yellow!==false)}}
  // the throat: OLE gantries over every road beyond the roof
  for(let s=S.s1+20;s<S.s1+190;s+=45){const F=frS(s,-28,0);g.box(.4,8,.4,{c:0x7d8288,m:.6,R:F.R,at:placeIn(F,[0,4,0])});const F2=frS(s,36,0);g.box(.4,8,.4,{c:0x7d8288,m:.6,R:F2.R,at:placeIn(F2,[0,4,0])});
    const A=frS(s,-28,7.8).at,B=frS(s,36,7.8).at;g.seg(A,B,.3,{c:0x7d8288,m:.6})}
  for(let s=-40;s<S.s1+200;s+=10){for(const lat of[-36,44]){const F=frS(s,lat,0);occupied.push([F.at[0],F.at[2],12])}for(let lat=-30;lat<=40;lat+=14){const F=frS(s,lat,0);occupied.push([F.at[0],F.at[2],8])}}
  addStatic(g.mesh());addStatic(gl.mesh({alpha:.42,cast:false,ds:true}));addStatic(lt.mesh({cast:false}))}
/* a suburban electric car standing in the shed: white, a dark window band, coloured doors and a band under the
   windows (0 orange, 1 red, 2 teal), the yellow cab front, a pantograph on the first */
function ldEMU(g,lt,F,liv,head,tail,yellow=true){const P=lp=>placeIn(F,lp);const R=F.R;const band=[0xe87722,0xc8302a,0x1d8a8a,0x2a4a9a][liv];const front=yellow?0xf2c21b:0x9aa3ab;
  g.box(2.8,2.6,20,{c:0xeceae4,r:.4,m:.2,R,at:P([0,2.25,0])});g.box(2.6,.5,20,{c:0xdcdad4,r:.4,R,at:P([0,3.75,0])});g.box(2.84,.95,19.4,{c:0x1b242a,r:.08,m:.4,R,at:P([0,2.75,0])});
  g.box(2.86,.18,19.6,{c:band,r:.5,R,at:P([0,2.12,0])});for(const z of[-5,5])g.box(2.88,2.1,1.6,{c:band,r:.5,R,at:P([0,1.95,z])});
  g.box(2.6,.7,20,{c:0x2a2c2e,r:.7,R,at:P([0,.72,0])});for(const z of[-7,7])g.box(2.4,.6,2.6,{c:0x2a2c2e,m:.3,R,at:P([0,.45,z])});
  if(head){g.box(2.82,2.6,.12,{c:front,r:.5,R,at:P([0,2.0,10.05])});g.box(2.4,.9,.14,{c:0x121416,r:.05,m:.5,R,at:P([0,2.9,10.06])});for(const x of[-.9,.9])lt.box(.3,.2,.05,{c:0xfff4d8,e:1.2,R,at:P([x,1.25,10.12])});g.box(1.6,.6,.6,{c:0x3a3c3e,R,at:P([0,4.1,-6])})}
  if(tail){g.box(2.82,2.6,.12,{c:front,r:.5,R,at:P([0,2.0,-10.05])});lt.box(.3,.2,.05,{c:0xff2a1a,e:1.2,R,at:P([.9,1.25,-10.12])})}}

/* ---------- the City round the terminus, its towers, and the East End along the arches ---------- */
function ldCity(R){const A=STN[0];const avoid=[];for(let s=-60;s<A.len+420;s+=30)for(const lat of[-10,8,26]){const F=frS(s,lat,0);avoid.push([F.at[0],F.at[2],30])}
  const T=TR.T[sI(A.s)],yaw=Math.atan2(T[0],T[2]);
  // the City's landmarks, where they really stand and as tall
  const g=new GB(),out=[];const at=(lat,lon)=>ldXY(lat,lon);const G=(x,z)=>heightAt(x,z)-.5;
  {const[x,z]=at(51.5145,-.0803),y=G(x,z);const N=28,p=[],c=[],i=[];for(let k=0;k<=24;k++){const t=k/24,h=180*t,r=(t<.85?14+10*Math.sin(t*PI*.95):(1-t)/.15*12+.6);for(let a=0;a<N;a++){const q=a/N*2*PI;p.push(x+Math.cos(q)*r,y+h,z+Math.sin(q)*r);c.push(...lin((a+k*3)%7<2?0x2a3a3a:0x5f8a8a))}}
    for(let k=0;k<24;k++)for(let a=0;a<N;a++){const a2=(a+1)%N;const A1=k*N+a,B1=k*N+a2,C1=A1+N,D1=B1+N;i.push(A1,C1,B1,B1,C1,D1)}g.add({p,n:computeNormals(p,i),c,i},{r:.15,m:.5});out.push([x,z,40])}   // 30 St Mary Axe
  const tower=(lat,lon,w,d,h,col,o={})=>{const[x,z]=at(lat,lon),y=G(x,z);g.box(w,h,d,{c:col,r:o.r||.18,m:.35,mode:9,rot:[0,o.rot||0,0],at:[x,y+h/2,z]});if(o.spire)g.seg([x,y+h,z],[x,y+h+o.spire,z],.8,{c:0xd8dde0,m:.5});
    if(o.slope){g.add({p:[x-w/2,y+h,z-d/2,x+w/2,y+h,z-d/2,x+w/2,y+h,z+d/2,x-w/2,y+h,z+d/2,x-w/2,y+h+o.slope,z+d/2,x+w/2,y+h+o.slope,z+d/2],n:Array(18).fill(0),i:[0,1,5,0,5,4,3,4,5,3,5,2,0,4,3,1,2,5]},{c:col,r:.18,m:.35,rot:[0,o.rot||0,0]})}
    out.push([x,z,Math.max(w,d)*.7+10])};
  tower(51.5162,-.0813,40,40,202,0x6e8aa0,{spire:28});                        // Heron Tower and its mast
  tower(51.5146,-.0833,48,52,278,0x7a96a8);                                   // 22 Bishopsgate
  {const[x,z]=at(51.5137,-.0821),y=G(x,z),h=225;const pr=[];for(let k=0;k<=10;k++){const t=k/10;pr.push([t*h,46-38*t])}for(let k=0;k<10;k++)g.box(pr[k][1],h/10,44,{c:0x8fa3ae,r:.15,m:.4,mode:9,at:[x+(46-pr[k][1])/2,y+pr[k][0]+h/20,z]});out.push([x,z,40])}   // the Cheesegrater
  {const[x,z]=at(51.5112,-.0835),y=G(x,z);for(let k=0;k<12;k++){const t=k/12;g.box(42+20*t,14,34,{c:0x6e8aa0,r:.14,m:.4,mode:9,at:[x,y+t*160+7,z]})}out.push([x,z,40])}   // the Walkie-Talkie
  tower(51.5208,-.0790,32,32,164,0x5f6a70);                                   // Broadgate Tower
  tower(51.5198,-.0880,40,46,110,0xc8c2b6,{r:.5});tower(51.5150,-.0900,36,36,140,0x7d97a8);tower(51.5175,-.0760,30,40,90,0xb8b4aa,{r:.5});
  {const[x,z]=at(51.5045,-.0865),y=G(x,z);const S=lp=>lp;for(let k=0;k<6;k++){const r0=30*(1-k/6),r1=30*(1-(k+1)/6),h0=k*52,h1=(k+1)*52;g.cyl(r1+.5,r0,h1-h0,4,{c:0x9ab0c0,r:.12,m:.5,mode:9,rot:[0,PI/4,0],at:[x,y+(h0+h1)/2,z]})}g.seg([x,y+312,z],[x,y+318,z],.6,{c:0xb8c8d0})}   // the Shard
  const m=g.mesh();m.far=true;addStatic(m);
  buildDistrict(-140,420,{radius:640,hmax:130,yaw:yaw+.3,towers:1.2,park:.02,dense:true,avoid:avoid.concat(out),tree:'round'});
  buildDistrict(-560,-120,{radius:420,hmax:70,yaw:yaw+.3,towers:.5,park:.04,dense:true,avoid,tree:'round'})}
/* Shoreditch, Bethnal Green and Hackney beside the arches: warehouses, terraces and council towers */
function ldEastEnd(R){const g=new GB();const avoid=[];for(let s=0;s<3300;s+=30)for(const lat of[-4,12]){const F=frS(s,lat,0);avoid.push([F.at[0],F.at[2],22])}
  for(const[s,lat,r]of[[700,-260,300],[700,260,300],[1500,-300,320],[1600,300,300],[2300,-280,300],[2400,300,300]]){const F=frS(s,lat,0);const T=TR.T[sI(s)];
    buildDistrict(F.at[0],F.at[2],{radius:r,hmax:28,yaw:Math.atan2(T[0],T[2]),towers:.15,park:.05,dense:true,avoid,tree:'round'})}
  // council tower blocks: tall slabs of flats among green space
  for(const[s,lat]of[[1250,-170],[1350,-230],[1900,180],[2050,-200],[2600,220]]){const F=onGround(frS(s,lat,0));if(!okPlace(F.at[0],F.at[2],22))continue;const P=lp=>placeIn(F,lp);const h=48+R()*30;
    g.box(18,h,30,{c:[0xc8c4b8,0xb8b0a0,0xd8d2c4][R()*3|0],r:.6,mode:9,R:F.R,at:P([0,h/2,0])});g.box(18.6,1.2,30.6,{c:0x6a6e72,R:F.R,at:P([0,h+.6,0])});
    for(let y=3;y<h;y+=2.8)g.box(18.4,.18,30.4,{c:0x8a8a84,r:.7,R:F.R,at:P([0,y,0])});occupied.push([F.at[0],F.at[2],26])}
  addStatic(g.mesh())}

/* ---------- the terraced suburbs: streets of two-storey brick terraces, slate roofs, chimney stacks and bay windows
   (lit windows at night, mode 9), gardens behind, a plane tree or two; laid square to the line in patches along it ---------- */
function ldSuburbs(R){const g=new GB(),rd=new GB(),far=new GB();const WALL=[0xa05a40,0x8e4e36,0xb06a4a,0x9a6a4a,0xc8b090,0xd8cdb8,0x7e4a38],ROOF=[0x4a4e56,0x55585e,0x5e4a44,0x3e4248];
  const ok=(x,z,r)=>{if(!okPlace(x,z,r))return false;const[d,k]=nearestTrack(x,z);if(d<r+11)return false;if(k>=0&&d<r+15&&(TR.flag[k]&F_NOBRIDGE))return false;
    if(heightAt(x,z)<SC.water+1.2||ldRes(x,z)||ldPark(x,z)||ldMarsh(x,z)>.3||ldForest(x,z)>.3)return false;return true};
  const PITCH=46;
  for(let s=330;s<TR.L-120;s+=215)for(const side of[-1,1])for(let off=40;off<900;off+=PITCH){const F=frS(s,side*off,0);const x=F.at[0],z=F.at[2];
    const T=TR.T[sI(s)],yaw=Math.atan2(T[0],T[2]);const RR=eul([0,yaw,0]);const len=170+R()*25,near=off<120;
    // two terraces back to back facing their own streets, gardens between
    for(const face of[-1,1])for(const[q0,q1]of ldRuns(R,s,side*off+face*13,RR,len,ok)){const lat=side*off+face*13;const len=q1-q0;const Fr0=frS(s,lat,0);const Fr={at:placeIn({at:Fr0.at,R:RR},[0,0,(q0+q1)/2]),R:RR};const cx=Fr.at[0],cz=Fr.at[2];
      const along=[];for(let q=-len/2;q<=len/2;q+=10)along.push(placeIn({at:[cx,0,cz],R:RR},[0,0,q]));
      const y0=Math.min(heightAt(cx,cz),heightAt(...placeIn(Fr,[0,0,len/2]).filter((v,i)=>i!==1)),heightAt(...placeIn(Fr,[0,0,-len/2]).filter((v,i)=>i!==1)))-.3;
      const P=lp=>{const q=placeIn({at:[cx,y0,cz],R:RR},lp);return q};const wc=WALL[R()*WALL.length|0],rc=ROOF[R()*ROOF.length|0],H=6.6;
      const D=9,fs=-face*side;   // which way the fronts face: toward the street on the outside of the pair
      const tg=near?g:far;tg.box(D,H,len,{c:wc,r:.72,mode:9,R:RR,at:P([0,H/2,0])});
      tg.add(roofP(),{c:rc,r:.7,mode:8,s:[D+.6,3,len+.4],R:RR,at:P([0,H-.02,0])});
      if(near){for(let z=-len/2+2.5;z<len/2-2;z+=5)g.box(1.1,3.6,2.8,{c:wc,r:.85,mode:4,R:RR,at:P([fs*(D/2+.55),1.8,z])});
        for(let z=-len/2;z<=len/2;z+=10)g.box(.8,1.6,1.4,{c:laShadeL(wc,.85),r:.9,mode:4,R:RR,at:P([0,H+2.4,z])})}
      // the street in front: asphalt, pavements, lamp posts, a plane tree now and then
      const st=P([fs*(D/2+7),0,0]);rd.box(10,.3,len+18,{c:0x4a4c50,r:.88,mode:5,R:RR,at:[st[0],heightAt(st[0],st[2])-.08,st[2]]});
      if(near)for(let z=-len/2+8;z<len/2;z+=30){const q=P([fs*(D/2+3),0,z]);const gy=heightAt(q[0],q[2]);g.cyl(.07,.09,6,6,{c:0x2a3a3a,m:.5,at:[q[0],gy+3,q[2]]});g.box(.4,.15,.6,{c:0xfff1d0,e:1.6,at:[q[0],gy+6,q[2]]});
        if(R()<.4)(SC.extraTrees=SC.extraTrees||[]).push([...(()=>{const t=P([fs*(D/2+2.5),0,z+15]);return[t[0],t[2]]})(),'round'])}
      if(R()<.5){const t=P([-fs*(D/2+5),0,(R()-.5)*len*.8]);(SC.extraTrees=SC.extraTrees||[]).push([t[0],t[2],'round'])}   // a tree in a back garden
      for(const q of along)occupied.push([q[0],q[2],9])}}
  // shop parades round each suburban station
  for(const st of STN.slice(3)){for(const e of[-1,1]){const F=frS(st.s+e*80,e>0?-34:42,0);const Fg=onGround(F);if(!okPlace(Fg.at[0],Fg.at[2],30))continue;const P=lp=>placeIn(Fg,lp);
      g.box(12,10,60,{c:[0xc8b090,0xa05a40,0xd8cdb8][R()*3|0],r:.7,mode:9,R:Fg.R,at:P([0,5,0])});
      for(let z=-27;z<30;z+=6){g.box(.1,2.6,5.4,{c:0x1d2832,r:.1,m:.4,R:Fg.R,at:P([e>0?6.05:-6.05,1.6,z])});g.box(.16,.8,5.6,{c:[0xb5382a,0x2c63a0,0x3a7046,0xd07a26,0x2a2c30,0xe8c43a][R()*6|0],r:.5,R:Fg.R,at:P([e>0?6.1:-6.1,3.3,z])})}
      occupied.push([Fg.at[0],Fg.at[2],32])}}
  addStatic(g.mesh());addStatic(far.mesh());addStatic(rd.mesh({cast:false}))}
/* the stretches along a row (length len, square to the line at s, lat across it) with room for houses: at least 30 m */
function ldRuns(R,s,lat,RR,len,ok){const F=frS(s,lat,0);const out=[];let a=null;for(let q=-len/2;q<=len/2+.1;q+=10){const p=placeIn({at:F.at,R:RR},[0,0,q]);const good=ok(p[0],p[2],7);
    if(good&&a===null)a=q;if((!good||q+10>len/2+.1)&&a!==null){const b=good?q:q-10;if(b-a>=30)out.push([a-3,b+3]);a=null}}return out}
const laShadeL=(c,k)=>((Math.min(255,(c>>16&255)*k)|0)<<16)|((Math.min(255,(c>>8&255)*k)|0)<<8)|(Math.min(255,(c&255)*k)|0);

/* ---------- the Lea: the river and its narrowboats, the reservoirs' banks, pylons striding up the valley ---------- */
function ldLea(R){const g=new GB();
  for(let k=0;k<7;k++){const z=-2700-k*170,x=ldRiverX(z)+(k%2?7:-7);const yaw=Math.atan2(ldRiverX(z-10)-ldRiverX(z+10),-20);const RR=eul([0,yaw,0]);const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],6+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
    g.box(2.1,1,20,{c:[0x2f4a3a,0x6a2a22,0x2a3a5a][k%3],r:.6,R:RR,at:P([0,.2,0])});g.box(1.9,1.2,13,{c:[0xd8b43a,0xe8e6e0,0xb5382a][k%3],r:.6,R:RR,at:P([0,1.2,-1])});g.box(2.0,.12,13.2,{c:0x2a2c30,R:RR,at:P([0,1.85,-1])})}
  for(const[cx,cz,hx,hz]of LD_RES){for(const e of[-1,1]){g.box(hx*2+20,2.6,4,{c:0x6a7a4a,r:.95,at:[cx,8.4,cz+e*(hz+5)]});g.box(4,2.6,hz*2+20,{c:0x6a7a4a,r:.95,at:[cx+e*(hx+5),8.4,cz]})}}
  let prev=null;for(let z=-2300;z>-4300;z-=330){const x=ldRiverX(z)-260+R()*20;if(!okPlace(x,z,6))continue;const y=heightAt(x,z);const ST={c:0x9a9ca0,m:.6,r:.45};
    for(const a of[-2.4,2.4])for(const b of[-2.4,2.4])g.seg([x+a,y,z+b],[x+a*.25,y+34,z+b*.25],.25,ST);g.box(16,.4,.5,{...ST,at:[x,y+30,z]});g.box(11,.4,.5,{...ST,at:[x,y+36,z]});
    const tips=[[x+7.6,y+29.4,z],[x-7.6,y+29.4,z],[x,y+35.4,z]];if(prev)for(let k=0;k<3;k++){const a=prev[k],b=tips[k],mm=lerp3(a,b,.5);mm[1]-=5;g.seg(a,mm,.05,{c:0x2a2a2a});g.seg(mm,b,.05,{c:0x2a2a2a})}prev=tips;occupied.push([x,z,8])}
  addStatic(g.mesh())}

/* ---------- Highams Park: the level crossing at the platform's end, barriers up, and the old signal box ---------- */
function ldHighamsPark(st,R){const g=new GB(),lt=new GB();const s=st.s+st.len/2+30;const F=frS(s,0,0);const T=TR.T[sI(s)];const yaw=Math.atan2(T[0],T[2])+PI/2;const RR=eul([0,yaw,0]);
  const y=trackAt(s)[1];const P=lp=>[F.at[0]+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],F.at[2]+RR[2]*lp[0]+RR[8]*lp[2]];
  g.box(9,.3,240,{c:0x4a4c50,r:.88,mode:5,R:RR,at:P([0,-.05,0])});for(const z of[-5.5,11.5])for(let x=-4;x<=4;x+=2)g.box(.5,.04,1.4,{c:0xf2eee4,r:.6,R:RR,at:P([x,.12,z])});
  for(const[e,zz]of[[-1,-6.5],[1,13.5]]){const b=P([e*5.4,0,zz]);g.box(.5,1.2,.5,{c:0xe8e6e0,r:.5,R:RR,at:[b[0],y+.6,b[2]]});
    g.seg([b[0],y+1.1,b[2]],[b[0],y+8,b[2]],.1,{c:0xe8e6e0});for(let k=0;k<6;k++){const a=lerp3([b[0],y+1.1,b[2]],[b[0],y+8,b[2]],(k+.5)/6);g.box(.24,1.1,.24,{c:k%2?0xe8e6e0:0xc8302a,r:.5,at:a})}
    const L=P([e*5.4,0,zz+e*1.2]);g.box(.3,3.4,.3,{c:0x2a2c2e,at:[L[0],y+1.7,L[2]]});for(const dx of[-.35,.35])lt.box(.24,.24,.1,{c:0x5a0a06,e:.4,R:RR,at:[L[0]+dx,y+3.1,L[2]]})}
  {const b=P([10,0,-12]);const RB=RR;g.box(4,3.4,7,{c:0x9a5236,r:.9,mode:4,R:RB,at:[b[0],y+1.7,b[2]]});g.box(4.2,2.4,7.2,{c:0x2f4a3a,r:.6,R:RB,at:[b[0],y+4.6,b[2]]});
    g.box(4.25,1.3,6.8,{c:0x1d2832,r:.1,m:.4,R:RB,at:[b[0],y+4.8,b[2]]});g.add(roofP(),{c:0x4a4e56,r:.7,mode:8,s:[5,1.8,8],R:RB,at:[b[0],y+5.8,b[2]]});occupied.push([b[0],b[2],7])}
  for(let z=-110;z<=110;z+=10){const q=P([0,0,z]);occupied.push([q[0],q[2],8])}
  addStatic(g.mesh());addStatic(lt.mesh({cast:false}))}

/* ---------- Chingford: the terminus building past the buffers, its forecourt and buses, the forest behind ---------- */
function ldChingford(st,R){const g=new GB();const F=onGround(frS(TR.L+16,4,0)),P=lp=>placeIn(F,lp);
  g.box(34,7,10,{c:0xa85a3c,r:.88,mode:4,R:F.R,at:P([0,3.5,0])});g.add(roofP(),{c:0x4a4e56,r:.7,mode:8,s:[11,3.4,34.6],R:mulR(F.R,eul([0,PI/2,0])),at:P([0,7,0])});
  for(let x=-14;x<=14;x+=4)g.box(1.3,2.2,.06,{c:0x1d2832,r:.1,m:.4,R:F.R,at:P([x,3.6,5.03])});g.box(3,3,.08,{c:0x5a2a22,r:.6,R:F.R,at:P([0,1.5,5.04])});
  for(const x of[-10,10])g.box(.9,3,.9,{c:0xa85a3c,r:.9,mode:4,R:F.R,at:P([x,9.2,0])});
  for(let k=0;k<3;k++){const q=P([-12+k*12,0,18]);const RR=mulR(F.R,eul([0,PI/2,0]));g.box(2.55,3.2,11,{c:0xc8302a,r:.4,m:.2,R:RR,at:[q[0],q[1]+1.9,q[2]]});g.box(2.58,1.1,10.4,{c:0x1b242a,r:.08,m:.4,R:RR,at:[q[0],q[1]+2.4,q[2]]})}
  occupied.push([F.at[0],F.at[2],30]);addStatic(g.mesh())}

/* ---------- beyond: Canary Wharf to the south-east, the Olympic Park's stadium and the Orbit, Alexandra Palace
   on its hill to the north-west, the far basin ---------- */
function ldFar(){const g=new GB();const G=(x,z)=>14;
  {const[cx,cz]=[2600,900];for(const[dx,dz,h,w,col]of[[0,0,235,52,0xb8c4cc],[90,-40,200,46,0x7a96a8],[-80,30,200,44,0x8fa3ae],[160,60,150,40,0x6e8aa0],[-150,-60,160,40,0x9aa6ae],[60,120,120,38,0xc8c2b6],[-40,-140,110,36,0x5f7f98]])
      g.box(w,h,w,{c:col,r:.15,m:.4,mode:9,at:[cx+dx,G()+h/2,cz+dz]});g.cyl(.5,30,20,4,{c:0xd8dde0,m:.6,rot:[0,PI/4,0],at:[cx,G()+245,cz]})}   // One Canada Square's pyramid
  {const[cx,cz]=[2700,-1500];g.cyl(120,130,40,40,{c:0xe8e6e0,r:.5,at:[cx,G()+20,cz]});g.cyl(110,110,4,40,{c:0x6a6e72,at:[cx,G()+42,cz]});
    for(let k=0;k<40;k++){const t=k/40;const a=t*PI*5,r=12+8*Math.sin(t*PI);g.seg([cx+260+Math.cos(a)*r,G()+t*114,cz+60+Math.sin(a)*r],[cx+260+Math.cos(a+.4)*r,G()+(t+1/40)*114,cz+60+Math.sin(a+.4)*r],1.6,{c:0xb02a1f,r:.5,m:.3})}}
  {const cx=-3200,cz=-3000;g.add(sphP(1,24,10),{c:0x5f6a4e,r:.95,s:[900,70,700],at:[cx,0,cz]});g.box(140,18,30,{c:0xc8a878,r:.85,at:[cx,64,cz]});g.box(8,40,8,{c:0xc8a878,r:.85,at:[cx-60,80,cz]})}
  const basin=(xa,za,xb,zb)=>{const N=24,p=[],c=[],i=[];for(let a=0;a<=N;a++)for(let k=0;k<=N;k++){const x=xa+(xb-xa)*k/N,z=za+(zb-za)*a/N;p.push(x,14+Math.max(0,-z-3900)/3100*14,z);c.push(...lin(0x6a6e5a))}
    for(let a=0;a<N;a++)for(let k=0;k<N;k++){const q=a*(N+1)+k;i.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}g.add({p,n:computeNormals(p,i),c,i},{r:.95})};
  const X0=GX0+30,X1=GX0+GNX*TST-30,Z0=GZ0+30,Z1=GZ0+GNZ*TST-30;basin(-30000,-30000,X0,30000);basin(X1,-30000,30000,30000);basin(X0,-30000,X1,Z0);basin(X0,Z1,X1,30000);
  const m=g.mesh({cast:false});m.far=true;addStatic(m)}
