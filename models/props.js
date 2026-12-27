'use strict';
/* Scenes (routes and scenery) and the animated machines that live in them. */

/* ---------- small helpers ---------- */
function frameM(F,yaw=0){return m4R(yaw?mulR(F.R,eul([0,yaw,0])):F.R,F.at)}
function logBundle(g,len,o={}){const R=rng(o.seed||3);const rows=o.rows||[[-.5,0],[0,0],[.5,0],[-.25,.42],[.25,.42],[0,.82]];
  for(const[x,y]of rows){const r=.27+R()*.05;g.cz(r,len+R()*.6,{c:0x6e4a2b,r:.95,mode:2,at:[x,y+r,0]},12);for(const s of[1,-1])g.cz(r*.92,.03,{c:0xc89b62,r:.9,at:[x,y+r,s*(len/2+.31)]},12)}}
function shed(g,F,w,d,h,o={}){const P=lp=>placeIn(F,lp);g.box(w,h,d,{c:o.c||0x8a6a4a,r:.9,mode:o.mode||2,R:F.R,at:P([0,h/2,0])});g.add(roofP(),{c:o.roof||0x5a5d62,r:.6,m:.3,mode:6,s:[w+.8,o.rh||1.6,d+.8],R:F.R,at:P([0,h,0])});
  if(o.door)g.box(.1,h*.7,d*.4,{c:0x3a2a1c,R:F.R,at:P([w/2+.05,h*.35,0])})}
/* the freight turntables take the longest engines whole: a 31 m deck, long enough for the DDA40X's 25 m wheelbase and
   the Big Boy with its tender, so the deck's centre stands 15.6 m from the end of the line */
const TT_R=15.6,TT_DECK=31.0;
/* a scene can have bigger turntables (SC.ttR): the Highlands line's take the Hudson and its tender, 34 m, whole */
const ttR=()=>(SC&&SC.ttR)||TT_R,ttDeck=()=>2*ttR()-.2;
function ttFlags(){const TT_R=ttR();flagRange(0,2*TT_R+.2,F_TT);flagRange(TR.L-2*TT_R-.2,TR.L,F_TT);for(const s of[TT_R,TR.L-TT_R]){const F=frS(s,0,0);flatSpot(F,TT_R+2.2,F.at[1]-.6)}
  /* level ground for the short siding beyond the home turntable (the steam engine pushes its wagons onto it) */
  const p0=trackAt(0),t0=tanAt(0);for(const d of[6,16,26,36,46,54])flatSpot({at:[p0[0]-t0[0]*d,0,p0[2]-t0[2]*d]},8,p0[1]-.6)}
function flatSpot(F,r,y){(SC.flatSpots=SC.flatSpots||[]).push([F.at[0],F.at[2],r,y])}
function applyFlatSpots(x,z,h){for(const[fx,fz,r,y]of SC.flatSpots||[]){const d=Math.hypot(x-fx,z-fz);if(d<r+30)h=lerp(y,h,sstep(r,r+30,d))}return h}
function addBoats(n,R,area,col){const bg=new GB();bg.box(2.2,.9,6,{c:col||0xf7f7f2,r:.5,at:[0,.3,0]});bg.cyl(.01,1.1,1.6,4,{c:col||0xf7f7f2,r:.5,rot:[Math.PI/2,Math.PI/4,0],s:[1,1,.9],at:[0,.3,3.6]});bg.box(2.25,.2,6.05,{c:0x1d5fa8,at:[0,.15,0]});
  bg.cyl(.06,.06,6,6,{c:0x8a6a45,at:[0,3.6,.3]});bg.box(.04,4.6,2.6,{c:0xfffdf6,r:.9,at:[0,3.8,-.9]});const bm=bg.mesh();
  let k=0;for(let t=0;t<400&&k<n;t++){const x=area[0]+R()*(area[2]-area[0]),z=area[1]+R()*(area[3]-area[1]);if(heightAt(x,z)<SC.water-3){BOATS.push({m:bm,x,z,yaw:R()*6.28,ph:R()*6.28});k++}}}

/* ---------- turntable: pit, rotating deck; the engine turns with it ---------- */
function buildTurntable(atEnd){const TT_R=ttR(),TT_DECK=ttDeck();const s=atEnd?TR.L-TT_R:TT_R;const F=frS(s,0,0);const C=trackAt(s);const g=new GB();const H=TT_DECK/2;
  g.cyl(TT_R+.3,TT_R+.3,.5,56,{c:0x9a958c,r:.9,mode:3,at:[C[0],C[1]-.55,C[2]]});g.add(torP(TT_R+.1,.25,56,6),{c:0x8d8a84,r:.9,mode:7,at:[C[0],C[1]-.3,C[2]]});
  g.add(torP(H-.6,.09,56,4),{c:0x7a7a7a,m:.8,r:.4,at:[C[0],C[1]-.28,C[2]]});addStatic(g.mesh({cast:false}));
  const d=new GB();for(const x of[-1.25,1.25])d.box(.35,.75,TT_DECK,{c:0x2c2a28,r:.6,m:.4,at:[x,-.5,0]});for(let z=-H+.4;z<=H-.4;z+=.65)d.box(2.6,.13,.26,{c:0x4a3c30,r:.9,mode:2,at:[0,-.1,z]});
  for(const x of[-.7175,.7175])d.box(.08,.29,TT_DECK,{c:0x8a8f96,r:.3,m:.9,at:[x,-.02,0]});d.cyl(.6,.6,.6,16,{c:0x444444,m:.6,at:[0,-.75,0]});
  for(const z of[-H+.6,H-.6])for(const x of[-1.2,1.2])d.cx(.25,.2,{c:0x333333,m:.7,at:[x,-.62,z]},10);for(const sx of[-1,1])d.box(.05,.04,TT_DECK-.4,{c:0xb8bcc0,m:.6,at:[sx*1.55,.45,0]});
  const deck=d.mesh();const TT={s,end:atEnd?TR.L:0,C,F,ang:0,deck,draw(L){L.push({m:deck,M:m4R(mulR(F.R,eul([0,this.ang,0])),C)})}};ANIMS.push(TT);return TT}

/* ---------- a slewing crane that moves along the track: log loader at the camp, jib crane at the dock ---------- */
function makeCrane(o){const sg=Math.sign(o.lat);const Rch=Math.abs(o.lat);const base=new GB(),house=new GB(),grab=new GB(),load=new GB();
  if(o.look==='loader'){const Y=0xe0a21b;for(const x of[-1.2,1.2])base.box(.7,.9,4.4,{c:0x222222,r:.9,at:[x,.45,0]});base.box(2.6,.6,3.2,{c:0x333333,at:[0,1.1,0]});
    house.box(2.6,1.6,3.2,{c:Y,r:.45,m:.1,at:[0,2.2,-.4]});house.box(1.2,1.4,1.3,{c:Y,r:.45,at:[.6,3.6,.6]});house.box(1.12,1.0,.02,{c:0x1c2a32,r:.05,at:[.6,3.65,1.26]});house.box(2.4,1.0,1.0,{c:0x333333,at:[0,2.2,-2.2]});
    house.tube([0,2.8,.6],[0,o.Ht+.4,Rch*.62],.28,.24,{c:Y,r:.45},8);house.tube([0,o.Ht+.4,Rch*.62],[0,o.Ht,Rch],.22,.18,{c:Y,r:.45},8);house.tube([0,2.6,.2],[0,o.Ht*.7,Rch*.45],.1,.1,{c:0x9a9a9a,m:.8},6)}
  else{/* a portal jib crane: lattice legs straddling the two wharf rails on wheeled bogies, a slewing machinery house
       with the driver's cab at the front, an A-frame, counterweight and a lattice jib */
    const B=0x2f5d8a,Y=0xe0a21b,ST={c:B,r:.5,m:.35};
    for(const x of[-2.4,2.4]){for(const z of[-2.6,2.6]){base.box(.45,6.6,.45,{...ST,at:[x,3.9,z]});base.box(.7,.5,.9,{c:0x2a2c2e,at:[x,.6,z]})}
      base.box(.5,.55,6.4,{c:0x2a2c2e,r:.6,m:.4,at:[x,.55,0]});for(const z of[-2.6,-1.4,1.4,2.6])base.add(cylP(.32,.32,.28,12),{c:0x1a1a1a,r:.5,m:.6,rot:[0,0,Math.PI/2],at:[x,.33,z]});
      for(const z of[-3.3,3.3])base.box(.35,.35,.3,{c:Y,at:[x,.6,z]});
      for(let k=0;k<3;k++){const y0=1.2+k*2,y1=y0+2;base.seg([x,y0,-2.5],[x,y1,2.5],.16,ST);base.seg([x,y0,2.5],[x,y1,-2.5],.16,ST)}}
    for(const z of[-2.6,2.6]){base.box(5.3,.6,.5,{...ST,at:[0,7.0,z]});base.seg([-2.4,4.6,z],[0,6.8,z],.18,ST);base.seg([2.4,4.6,z],[0,6.8,z],.18,ST)}
    base.box(5.3,.5,5.7,{...ST,at:[0,7.35,0]});base.add(cylP(1.8,1.8,.4,24),{c:0x3a3e42,r:.5,m:.5,at:[0,7.8,0]});
    house.box(3.4,2.8,4.6,{c:Y,r:.5,m:.2,mode:CORR,at:[0,9.4,-.9]});house.box(3.6,.15,4.8,{c:0x6a6e72,r:.5,m:.4,at:[0,10.85,-.9]});
    house.box(3.42,.7,3.0,{c:0x1b242a,r:.05,m:.4,at:[0,9.8,-1.2]});
    house.box(1.6,2.0,1.6,{c:Y,r:.5,m:.2,at:[.85,9.0,2.1]});house.box(1.5,1.3,.04,{c:0x1b242a,r:.05,m:.4,at:[.85,9.3,2.92]});for(const sx of[.06,1.64])house.box(.04,1.3,1.4,{c:0x1b242a,r:.05,m:.4,at:[sx,9.3,2.1]});
    house.box(3.0,2.2,1.6,{c:0x4a4e52,r:.6,m:.3,at:[0,9.0,-4.0]});
    for(const x of[-1.4,1.4]){house.tube([x,10.9,-2.6],[x*.4,14.2,-.2],.12,.1,{c:Y,r:.45},6);house.tube([x,10.9,1.0],[x*.4,14.2,-.2],.12,.1,{c:Y,r:.45},6)}
    house.box(1.4,.4,.5,{c:Y,at:[0,14.3,-.2]});
    for(const x of[-1.75,1.75]){house.tube([x,8.0,-3.2],[x,8.0,1.2],.03,.03,{c:Y},5);house.tube([x,8.0,-3.2],[x,8.95,-3.2],.03,.03,{c:Y},5)}
    for(const x of[-.55,.55])house.tube([x,9.2,1.4],[x*.25,o.Ht+.3,Rch],.13,.1,{c:Y,r:.45},6);
    for(let k=1;k<12;k++){const t=k/12,t2=(k+.5)/12;const P0=[-.55+.42*t,9.2+(o.Ht-8.9)*t,1.4+(Rch-1.4)*t],P1=[.55-.42*t2,9.2+(o.Ht-8.9)*t2,1.4+(Rch-1.4)*t2];house.tube(P0,P1,.045,.045,{c:Y},4);house.tube([-P0[0],P0[1],P0[2]],[-P1[0],P1[1],P1[2]],.045,.045,{c:Y},4)}
    house.add(cylP(.35,.35,.25,12),{c:0x2a2a2a,m:.6,rot:[0,0,Math.PI/2],at:[0,o.Ht+.3,Rch]});
    house.tube([0,14.4,-.2],[0,o.Ht+.4,Rch],.035,.035,{c:0x222222},4);house.tube([0,14.4,-.2],[0,9.6,-3.6],.035,.035,{c:0x222222},4)}
  grab.box(.6,.5,.6,{c:0x333333,m:.5,at:[0,-.1,0]});for(const x of[-.6,.6])for(const z of[-.35,.35])grab.box(.12,1.1,.12,{c:0x222222,m:.5,rot:[0,0,x*.5],at:[x*.7,-.7,z]});
  logBundle(load,o.loadLen||11.5,{rows:[[-.45,0],[0,0],[.45,0],[-.22,.4],[.22,.4]]});
  const C={s:o.s,lat:o.lat,th:o.th0||0,hookY:0,carry:false,tasks:[],Ht:o.Ht,Rch,sg,
    mb:base.mesh(),mh:house.mesh(),mg:grab.mesh(),ml:load.mesh(),rope:(()=>{const q=new GB();q.box(.05,.05,1,{c:0x1a1a1a});return q.mesh()})(),
    F(){const f=frS(this.s,this.lat,0);if(heightAt(f.at[0],f.at[2])>f.at[1]-1)return onGround(f,o.dy||0);f.at[1]+=.05;return f},
    phi(){return Math.atan2(Math.cos(this.th)*this.sg,Math.sin(this.th))},
    tip(){const F=this.F(),p=this.phi();return placeIn(F,[Math.sin(p)*Rch,this.Ht,Math.cos(p)*Rch])},
    q(t){this.tasks.push(t);return this},
    update(dt){const t=this.tasks[0];if(!t)return;let done=false;
      if(t.t==='move'){const d=t.s-this.s;const st=Math.sign(d)*Math.min(Math.abs(d),dt*5);this.s+=st;done=Math.abs(d)<.05}
      else if(t.t==='swing'){const d=t.th-this.th;this.th+=Math.sign(d)*Math.min(Math.abs(d),dt*1.5);done=Math.abs(d)<.01}
      else if(t.t==='hook'){const d=t.y-this.hookY;this.hookY+=Math.sign(d)*Math.min(Math.abs(d),dt*4);done=Math.abs(d)<.02}
      else if(t.t==='wait'){t.w=(t.w||0)+dt;done=t.w>=t.d}
      else{t.fn&&t.fn();done=true}
      if(done)this.tasks.shift()},
    busy(){return this.tasks.length>0},
    draw(L){const F=this.F();L.push({m:this.mb,M:frameM(F)});L.push({m:this.mh,M:frameM(F,this.phi())});const tp=this.tip();const hk=[tp[0],this.hookY,tp[2]];
      if(tp[1]-hk[1]>.1)L.push({m:this.rope,M:new Float32Array([1,0,0,0, 0,0,-1,0, 0,tp[1]-hk[1],0,0, tp[0],(tp[1]+hk[1])/2,tp[2],1])});
      L.push({m:this.mg,M:m4R(F.R,hk)});if(this.carry)L.push({m:this.ml,M:m4R(F.R,[hk[0],hk[1]-1.35,hk[2]])})}};
  C.hookY=C.F().at[1]+o.Ht-2;ANIMS.push(C);return C}

/* barge that collects bundles of logs */
function makeBarge(s,lat){const F=frS(s,lat,0);F.at[1]=SC.water;const g=new GB();const HUL=0x2e3338,RD=0x8a2a1e;
  /* hull: flat sides with raked ends, a rubbing strake, bulwarks and a timber deck */
  g.box(7,1.6,40,{c:HUL,r:.7,m:.3,at:[0,.3,0]});for(const sz of[-1,1]){g.box(7,1.6,3.6,{c:HUL,r:.7,m:.3,rot:[sz*.45,0,0],at:[0,.55,sz*21.4]});g.box(7.1,.25,.4,{c:RD,at:[0,1.25,sz*23]})}
  g.box(7.2,.3,46.2,{c:RD,r:.6,at:[0,1.05,0]});g.box(7.25,.2,44,{c:0x1a1a1a,r:.6,at:[0,.55,0]});g.box(6.4,.1,44,{c:0x5a4a3a,r:.9,mode:2,at:[0,1.1,0]});
  for(const sx of[-1,1]){g.box(.15,.7,44,{c:HUL,r:.6,at:[sx*3.45,1.5,0]});for(let k=-6;k<=6;k++)g.add(torP(.32,.13,10,6),{c:0x141414,r:.9,rot:[0,0,Math.PI/2],at:[sx*3.7,.95,k*3.2]});
    for(const z of[-18,-6,6])g.cyl(.18,.18,.6,10,{c:0x2a2a2a,m:.5,at:[sx*2.9,1.45,z]})}
  for(const z of[-22,22])g.box(7,.8,.3,{c:HUL,at:[0,1.5,z]});
  /* wheelhouse at the stern: two decks, wrap-round windows, railings, a mast with lights, a funnel and lifebuoys */
  g.box(5.2,2.6,4.2,{c:0xeeeae0,r:.6,at:[0,2.4,20.2]});g.box(5.3,.9,4.3,{c:0x1e2a33,r:.1,m:.4,at:[0,3.1,20.2]});for(let k=0;k<6;k++)g.box(.06,.9,4.32,{c:0xeeeae0,at:[-2.5+k,3.1,20.2]});
  g.box(4.4,2,3.4,{c:0xeeeae0,r:.6,at:[0,4.6,20.5]});g.box(4.5,.7,3.5,{c:0x1e2a33,r:.1,m:.4,at:[0,4.9,20.5]});g.box(5,.2,4,{c:RD,r:.6,at:[0,5.7,20.5]});
  for(const sx of[-1,1]){g.tube([sx*2.6,3.7,18.1],[sx*2.6,3.7,22.3],.03,.03,{c:0xdddddd},4);for(const z of[18.1,20.2,22.3])g.tube([sx*2.6,3.7,z],[sx*2.6,4.6,z],.03,.03,{c:0xdddddd},4)}
  g.cyl(.25,.25,3,8,{c:0x2a2a2a,r:.5,m:.4,at:[1.4,7,21.5]});g.cyl(.27,.27,.4,8,{c:RD,at:[1.4,8.3,21.5]});g.box(.08,3.2,.08,{c:0xdddddd,at:[-1.4,7.3,21.5]});g.box(1.2,.06,.06,{c:0xdddddd,at:[-1.4,8.2,21.5]});
  for(const x of[-1.9,-.9])g.box(.15,.15,.15,{c:x<-1?0xff3020:0x30ff60,e:3,at:[x,8.25,21.5]});
  for(const sx of[-1,1])g.add(torP(.35,.08,14,6),{c:0xf06a1e,r:.6,rot:[0,0,Math.PI/2],at:[sx*2.64,3.0,18.6]});
  g.cyl(.45,.45,.35,10,{c:0xe0a21b,r:.5,rot:[0,0,Math.PI/2],at:[3.5,2.2,18]});g.cyl(.45,.45,.35,10,{c:0xe0a21b,r:.5,rot:[0,0,Math.PI/2],at:[-3.5,2.2,18]});const lb=new GB();logBundle(lb,11.5,{rows:[[-.45,0],[0,0],[.45,0],[-.22,.4],[.22,.4]]});
  const B={F,mesh:g.mesh(),ml:lb.mesh(),stacks:[],t:0,draw(L){const y=Math.sin(TIME*.8)*.12;const F2={at:[F.at[0],F.at[1]+y,F.at[2]],R:F.R};L.push({m:this.mesh,M:frameM(F2)});
    for(const st of this.stacks)L.push({m:this.ml,M:m4R(F.R,placeIn(F2,[st[0],1.15+st[1],st[2]]))})},
    add(s2){const rel=sDist(this.s0,s2);const z=clamp(rel,-16,16);const n=this.stacks.length;this.stacks.push([((n%3)-1)*2.1,Math.floor(n/3)*1.2,z]);if(this.stacks.length>12)this.stacks=this.stacks.slice(3)},s0:s};
  ANIMS.push(B);return B}

/* falling ore and other particles share the smoke sprites */
function spawnP(p,v,o){if(SMK.list.length>=SMK.N)SMK.list.shift();SMK.list.push(Object.assign({p:p.slice(),v:v.slice(),age:0,life:1.6,s0:.5,s1:.9,sh:.4,a:.9,sd:Math.random(),g:9.8,tint:1},o))}

/* ---------- scene: logging line ---------- */
function sceneLogging(){return{id:'logging',closed:false,cell:18,margin:750,flatW:30,water:0,water3:0x0f3e52,wshallow:0x3b8a8a,grass:true,ballast:0x6f6a62,
  sky:{top:0x3b7fd4,hor:0xbcdaf0,sun:[.45,.62,.4],sunC:0xfff0d8,gnd:0x5d6a3a,cloud:.7,exp:.82,fog:1/1500},
  g:{snowL:-999,sandL:1.8},tp:{grassA:0x2f4c24,grassB:0x4d6a2b,dry:0x7a7448,rock:0x6e6a64,snow:0xffffff,sand:0xd6c08a,grav:0x7a6650},
  pts:[[-2300,34,-60],[-2150,34,-55],[-1980,35,-40],[-1700,38,40],[-1400,44,-40],[-1100,48,50],[-760,42,-60],[-420,32,40],[-80,24,-30],[260,16,60],[600,10,150],[920,6,212],[1220,5,232],[1520,5,236],[1820,5,236],[2100,5,236]].map(([x,y,z])=>[x<600?600+(x-600)*.38:x,y,z]),
  nat(x,z){let h=24+fbm(x/320,z/320,4,61)*32+fbm(x/70,z/70,3,62)*4+sstep(400,-2300,x)*45*(.6+.4*fbm(x/400,z/400,2,63))+sstep(200,-900,z)*20;
    const zc=x>1150?246:250+16*Math.sin(x/240);const sea=sstep(600,1000,x);h=lerp(h,-6-Math.max(0,z-zc)*.05,sstep(zc-14,zc+12,z)*sea);
    return h},
  post(x,z,h){if(x>1150&&z>246)h=Math.min(h,-3.5-(z-246)*.08);return applyFlatSpots(x,z,h)},
  paveF(x,z){if(!TR)return 0;const[d,k]=nearestTrack(x,z);if(k<0)return 0;const s=k*TR.ds;if(s<265)return .85*(1-sstep(34,50,d));if(s>TR.L-230&&s<TR.L-20)return .7*(1-sstep(14,24,d));return 0},
  flags(){ttFlags();SITES.load={c:105,half:30};SITES.unload={c:TR.L-138,half:30};for(let q=10;q<=240;q+=20){const F=frS(q,-16,0);flatSpot(F,24,trackAt(q)[1]-.45)}const F2=frS(160,24,0);flatSpot(F2,10,trackAt(160)[1]-.45)},
  rocks:{n:500,cols:[0x8a8a84,0x75736c,0x9a978e],size:[.5,2.2],dens:(x,z,h)=>h>2.5?.6:0},
  trees:{n:24000,t:[['pine',.6],['round',.27],['bush',.13]],dens:(x,z,h,d)=>{if(h<2.5)return 0;const camp=Math.hypot(x-TR.P[0][0]-60,z-TR.P[0][2]);if(camp<120)return 0;
    /* a thick forest: the front row beside the line keeps its old spacing (those are the detailed trees in the Godot game), everything behind it is denser */
    return (d<22?.38:1)*(x<600?1:x<1100?.75:.35)}},
  decorate(R){SITES.tt=[buildTurntable(false),buildTurntable(true)];
    buildVolcano(-900,-2700,620,1700);   // a Cascade volcano (Mount Rainier) on the skyline over the forest
    buildLoggingCamp(R);
    const road=new GB();ribSharp(road,[[-12.5,-.55],[-5.5,-.55]],sI(20),Math.round(170/TR.ds),{c:0x7a6a55,r:.95,mode:5});addStatic(road.mesh({cast:false}));
    SITES.loader=makeCrane({look:'loader',s:60,lat:-8.5,Ht:7.5,dy:0});
    for(let k=0;k<12;k++)occupied.push([...(()=>{const F=frS(20+k*16,-20,0);return[F.at[0],F.at[2]]})(),18]);
    /* dock */const d=new GB();const ds=SITES.unload.c,i0=sI(ds-82),n=Math.round(164/TR.ds);ribSharp(d,[[3,-1.8],[3,.05],[13,.05],[13,-1.8]],i0,n,{c:0x6e5a44,r:.9,mode:2});
    for(let k=0;k<n;k+=4)for(const lat of[4,8.5,12.5]){const F=fr(i0+k,lat,0);d.cyl(.25,.25,8,8,{c:0x4a3a2c,r:.9,mode:2,R:F.R,at:placeIn(F,[0,-3.8,0])})}
    for(const lat of[6.6,11.4])ribSharp(d,[[lat-.06,.05],[lat-.06,.2],[lat+.06,.2],[lat+.06,.05]],i0,n,{c:0x8a8f96,m:.9,r:.3});
    addStatic(d.mesh({ds:true}));buildTimberWharf(R,ds,i0,n);buildSeasideVillage(R,ds);
    SITES.crane=makeCrane({look:'jib',s:ds,lat:9,Ht:15,dy:0});SITES.barge=makeBarge(ds,18);
    addBoats(6,R,[1000,300,2600,900]);
    const lh=new GB();const L0=onGround(frS(TR.L-40,60,0));const[x,y,z]=L0.at;if(heightAt(x,z)>1)for(let k=0;k<4;k++)lh.cyl(2.6-k*.3,2.3-k*.3,4,24,{c:k%2?0xd8262a:0xf7f5f0,r:.6,mode:3,at:[x,y+2+k*4,z]});if(!lh.empty){lh.cyl(1.2,1.2,2,16,{c:0xfff2b0,e:2.2,at:[x,y+17,z]});lh.cyl(1.5,0,1.6,16,{c:0xd8262a,at:[x,y+18.8,z]});addStatic(lh.mesh())}}}}

/* English field boundaries: a patchwork of hawthorn hedgerows on a rough grid between the fields, here and there a
   dry-stone wall; each run stops short of the line, roads, buildings and water */
function buildHedgerows(R){const g=new GB();const STEP=130;
  for(const along of[0,1])for(let a=-1100;a<=1100;a+=STEP)for(let b=-1000;b<1000;b+=STEP){if(R()<.35)continue;
    const jit=(R()-.5)*30,stone=R()<.15,L=STEP;
    for(let k=0;k<L/4;k++){const t=b+k*4,px=along?a+jit:t,pz=along?t:a+jit;if(nearestTrack(px,pz)[0]<14||!okPlace(px,pz,1.5))continue;const y=heightAt(px,pz);if(y<SC.water+.6)continue;
      if(stone)g.box(4.1,.9,.6,{c:0x9a9284,r:.95,mode:3,rot:[0,along?PI/2:0,0],at:[px,y+.4,pz]});
      else g.add(sphP(1,6,4),{c:R()<.5?0x2f4a24:0x37542a,r:.9,s:[2.5,1.1+R()*.35,1.15],rot:[0,along?PI/2:0,0],at:[px,y+.8,pz]})}}
  addStatic(g.mesh())}
/* a village church: a grey stone nave with a slate roof and a square tower with a slender spire, beside the station */
function buildChurch(st){if(!st)return;let F=null;for(const[ds,lat]of[[90,-60],[90,60],[-90,-70],[-90,70],[150,-80],[150,80]]){const f=onGround(frS(st.s+ds,lat,0));if(okPlace(f.at[0],f.at[2],16)){F=f;break}}if(!F)return;const P=lp=>placeIn(F,lp);const g=new GB(),S={c:0xa39c8e,r:.95,mode:3};
  g.box(9,8,22,{...S,R:F.R,at:P([0,4,0])});g.add(roofP(),{c:0x4a4e56,r:.7,mode:8,s:[10,4.5,22.4],R:F.R,at:P([0,8,0])});
  g.box(6,16,6,{...S,R:F.R,at:P([0,8,-13.5])});g.box(6.6,.6,6.6,{c:0x8f887a,r:.95,R:F.R,at:P([0,16.3,-13.5])});g.cyl(3.4,0,13,8,{c:0x4a4e56,r:.7,rot:[0,PI/8,0],at:P([0,23,-13.5])});
  for(const z of[-6,0,6])for(const sx of[-1,1])g.box(.1,3,1.2,{c:0x26323c,r:.1,m:.4,R:F.R,at:P([sx*4.55,4.5,z])});
  for(let k=0;k<12;k++){const q=P([-10+(k%4)*2.2,0,6+Math.floor(k/4)*2.4]);g.box(.5,.8,.15,{c:0x8a867c,r:.95,at:[q[0],heightAt(q[0],q[2])+.4,q[2]]})}   // the churchyard
  addStatic(g.mesh());occupied.push([F.at[0],F.at[2],18])}
/* ---------- scene: country passenger loop ---------- */
function sceneCountry(){const pts=[];const N=28,RR=760;for(let k=0;k<N;k++){const a=k/N*6.2832;const r=RR*(1+.15*Math.sin(2*a+.4)+.07*Math.sin(3*a+1.9)+.03*Math.sin(5*a+.7));pts.push([r*Math.cos(a),14+9*Math.sin(2*a+.5)+4*Math.sin(3*a+1),r*Math.sin(a)*.85])}
  return{id:'country',closed:true,cell:20,margin:900,water:-1.2,water3:0x14404a,wshallow:0x4a8a7a,grass:true,
  sky:{top:0x3b7fd4,hor:0xbcdaf0,sun:[.5,.62,.35],sunC:0xfff0d8,gnd:0x6d7a45,cloud:.85,exp:.82,fog:1/1600},
  g:{snowL:999,sandL:-.4},tp:{grassA:0x34532a,grassB:0x56742f,dry:0x8a8256,rock:0x7a736b,snow:0xf2f4f8,sand:0x9c8a66,grav:0x7f776c},pts,
  nat(x,z){const r=Math.hypot(x,z);let h=14+fbm(x/280,z/280,4,11)*24+fbm(x/60,z/60,3,5)*2.5+sstep(950,1500,r)*120*(.55+.45*fbm(x/200,z/200,2,7));
    const rd=Math.abs(x-(90+60*Math.sin(z/170)));if(rd<40)h=lerp(h,-3.8,1-sstep(10,40,rd));return h},
  flags(){},
  /* each platform stands on solid ground (no viaducts) and takes 10 InterCity 125 coaches */
  stations:[['Ashford',.16],['Brookleigh',.33],['Millbrook',.52],['Hawthorn Hill',.86]].map(([name,f])=>({name,f,len:platLen('country'),style:'country',sign:'#24402c',signText:'#f2e8cc'})),
  rocks:{n:250,cols:[0x9a958a,0x86827a],size:[.4,1.4],dens:(x,z,h)=>.5},
  trees:{n:5000,t:[['round',.5],['pine',.32],['bush',.18]],dens:(x,z,h)=>.35+.65*sstep(-.1,.3,fbm(x/300,z/300,3,51))},
  decorate(R){buildChurch(STN[2]);buildChurch(STN[0]);for(const st of STN)buildTown(st.s,26,{spread:320});buildCountryside(R);buildHedgerows(R);
    const g=new GB();let n=0,t=0;while(n<60&&t<900){t++;const x=(R()-.5)*1800,z=(R()-.5)*1500;if(!okPlace(x,z,3))continue;const[d]=nearestTrack(x,z);if(d<20)continue;const y=heightAt(x,z);if(y<SC.water+.5)continue;
      const RR2=eul([0,R()*6.28,0]);const P=lp=>[x+RR2[0]*lp[0]+RR2[6]*lp[2],y+lp[1],z+RR2[2]*lp[0]+RR2[8]*lp[2]];
      g.add(sphP(1,10,7),{c:0xf0ece2,r:1,s:[.48,.42,.7],R:RR2,at:P([0,.75,0])});g.box(.26,.3,.36,{c:0x2b2522,r:.8,R:RR2,at:P([0,.95,.72])});for(const[a,b]of[[.2,.35],[-.2,.35],[.2,-.35],[-.2,-.35]])g.box(.1,.5,.1,{c:0x2b2522,R:RR2,at:P([a,.25,b])});n++}
    addStatic(g.mesh())}}}

/* ---------- countryside: farms with patchwork fields, and villages between the stations ----------
   Fields are thin sheets laid on the terrain's own grid (same vertices, so they never sink into it), a few dozen
   triangles each; everything else is a handful of boxes merged into the scenery tiles. */
function cropField(fg,x0,z0,nx,nz,col){const c0=Math.round((x0-GX0)/TST),r0=Math.round((z0-GZ0)/TST);if(c0<1||r0<1||c0+nx>=GNX||r0+nz>=GNZ)return false;
  const W=GNX+1,p=[],n=[],i=[];for(let r=0;r<=nz;r++)for(let c=0;c<=nx;c++){const h=HF[(r0+r)*W+c0+c];p.push(GX0+(c0+c)*TST,h+.28,GZ0+(r0+r)*TST);n.push(0,1,0)}
  for(let r=0;r<nz;r++)for(let c=0;c<nx;c++){const a=r*(nx+1)+c,b=a+1,c2=a+nx+1,d=c2+1;i.push(a,c2,b,b,c2,d)}
  fg.add({p,n,i},{c:col,r:.95,mode:2});for(let r=0;r<=nz;r++)for(let c=0;c<=nx;c++)GRASSW[(r0+r)*W+c0+c]=0;return true}
function fieldOk(x0,z0,nx,nz){let lo=1e9,hi=-1e9;for(let r=0;r<=nz;r++)for(let c=0;c<=nx;c++){const x=x0+c*TST,z=z0+r*TST;const h=heightAt(x,z);if(h<SC.water+1)return false;lo=Math.min(lo,h);hi=Math.max(hi,h);
    if(nearestTrack(x,z)[0]<30)return false;for(const o of occupied)if((o[0]-x)**2+(o[1]-z)**2<(o[2]+6)**2)return false}
  return hi-lo<14}
function fenceLine(g,a,b){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(L/10));let prev=null;
  for(let j=0;j<=k;j++){const x=a[0]+(b[0]-a[0])*j/k,z=a[1]+(b[1]-a[1])*j/k,y=heightAt(x,z);g.box(.12,1.2,.12,{c:0x6e5a40,r:.9,at:[x,y+.5,z]});
    if(prev&&j%2===0)g.seg([prev[0],prev[1]+1.0,prev[2]],[x,y+1.0,z],.05,{c:0x8a8478,r:.6,m:.4});if(j%2===0)prev=[x,y,z]}}
function buildFarm(g,fg,x,z,R){const y=heightAt(x,z);const yaw=R()*6.28,RR=eul([0,yaw,0]);const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
  const PG=lp=>{const q=P(lp);return[q[0],heightAt(q[0],q[2])+lp[1],q[2]]};
  // farmhouse: weatherboard with an iron roof and a verandah all round
  const wc=[0xeee8d8,0xe6dcc2,0xd8d0bc,0xb9c4b8][R()*4|0],rc=[0x8a3a2a,0x9aa3a8,0x4f6a4a,0x6b6e72][R()*4|0];
  g.box(11,4.2,9,{c:wc,r:.85,mode:2,R:RR,at:P([0,1.6,0])});g.add(roofP(),{c:rc,r:.5,m:.3,mode:11,s:[14,3,12],R:RR,at:P([0,3.7,0])});
  for(const a of[-1,1])for(const b of[-1,1])g.box(.14,2.6,.14,{c:0xf2eee4,r:.6,R:RR,at:P([a*6.8,1.3,b*5.8])});
  g.box(.8,2.6,.8,{c:0x9a5236,r:.9,mode:4,R:RR,at:P([-2.5,5.8,1])});
  for(const xx of[-3,3]){g.add(quadP(1.2,1.5),{c:0x1e2a33,r:.1,m:.4,R:RR,at:P([xx,2.2,4.53])});g.add(quadP(1.2,1.5),{c:0x1e2a33,r:.1,m:.4,R:mulR(RR,eul([0,Math.PI,0])),at:P([xx,2.2,-4.53])})}
  g.add(quadP(1.1,2.1),{c:0x6a2a24,r:.6,R:RR,at:P([0,1.35,4.53])});g.add(sphP(1,8,6),{c:0x3d6a2a,r:.9,s:[2.4,1.6,2.4],at:PG([7.5,1.2,-6])});
  // barn, silos, a windmill, hay
  const bx=-20-R()*6,bz=(R()-.5)*16,RB=mulR(RR,eul([0,R()<.5?0:Math.PI/2,0]));const PB=lp=>{const q=P([bx,0,bz]);return[q[0]+RB[0]*lp[0]+RB[6]*lp[2],heightAt(q[0],q[2])+lp[1],q[2]+RB[2]*lp[0]+RB[8]*lp[2]]};
  const barnC=[0x8a2e24,0x9aa3a8,0x7a4a30][R()*3|0];g.box(12,6,18,{c:barnC,r:.6,m:barnC===0x9aa3a8?.4:0,mode:barnC===0x7a4a30?2:11,R:RB,at:PB([0,2.6,0])});
  g.add(roofP(),{c:0x8a9296,r:.5,m:.4,mode:11,s:[13,3.6,18.6],R:RB,at:PB([0,5.6,0])});g.add(quadP(5,4.6),{c:0x3a2a20,r:.8,mode:2,R:RB,at:PB([0,2.3,9.03])});
  for(const d of[[-.9,0],[.9,0]])g.add(quadP(.14,4.6),{c:0xf2eee4,r:.6,R:RB,at:PB([d[0]*2.5,2.3,9.05])});
  if(R()<.75)for(let k=0;k<(R()<.5?1:2);k++){const sp=PB([8.5,0,-5+k*5.5]);g.cyl(2.2,2.2,11,14,{c:0xb8bec2,r:.35,m:.6,mode:11,at:[sp[0],sp[1]+5.5,sp[2]]});g.cyl(2.3,.3,1.8,14,{c:0xa8aeb2,r:.35,m:.6,at:[sp[0],sp[1]+11.9,sp[2]]})}
  if(R()<.6){const wp=PG([14+R()*6,0,10+R()*6]);for(const a of[0,1,2,3]){const q=a*Math.PI/2+Math.PI/4;g.seg([wp[0]+Math.cos(q)*1.6,wp[1],wp[2]+Math.sin(q)*1.6],[wp[0]+Math.cos(q)*.25,wp[1]+9,wp[2]+Math.sin(q)*.25],.12,{c:0x8a8f94,r:.5,m:.5})}
    const ra=R()*6.28,fd=[Math.sin(ra),0,Math.cos(ra)],hub=[wp[0]+fd[0]*.4,wp[1]+9.3,wp[2]+fd[2]*.4];for(let b=0;b<12;b++){const a=b/12*6.283,side=cross3([0,1,0],fd);const tip=[hub[0]+side[0]*Math.cos(a)*1.8,hub[1]+Math.sin(a)*1.8,hub[2]+side[2]*Math.cos(a)*1.8];g.seg(hub,tip,.09,{c:0xd8dcde,r:.4,m:.5})}
    g.seg([hub[0]-fd[0]*.4,hub[1],hub[2]-fd[2]*.4],[hub[0]-fd[0]*2.4,hub[1],hub[2]-fd[2]*2.4],.08,{c:0x8a8f94,r:.5,m:.5});g.cyl(1.6,1.6,1.4,12,{c:0x9aa3a8,r:.4,m:.5,mode:11,at:[wp[0]+3,wp[1]+.7,wp[2]]})}
  for(let k=0;k<3+(R()*5|0);k++){const hp=PG([bx+(R()-.5)*14,0,bz+14+R()*8]);g.cz(.75,1.2,{c:0xc8a85a,r:.95,mode:2,R:eul([0,R()*3,0]),at:[hp[0],hp[1]+.72,hp[2]]},12)}
  occupied.push([x,z,9],[...(()=>{const q=P([bx,0,bz]);return[q[0],q[2]]})(),12],[x,z,24]);
  // patchwork fields round the farm, each with a post-and-wire fence
  const COLS=[0x8a7840,0x9a8650,0x5a4026,0x4e3a26,0x4e6a2e,0x5f7436,0x7a7a3a];let nf=0;
  for(let t=0;t<14&&nf<5;t++){const nx=3+(R()*4|0),nz=3+(R()*3|0),a=R()*6.28,dd=60+R()*90;const x0=Math.round((x+Math.cos(a)*dd-nx*TST/2-GX0)/TST)*TST+GX0,z0=Math.round((z+Math.sin(a)*dd-nz*TST/2-GZ0)/TST)*TST+GZ0;
    if(!fieldOk(x0,z0,nx,nz))continue;if(!cropField(fg,x0,z0,nx,nz,COLS[R()*COLS.length|0]))continue;nf++;
    const X1=x0+nx*TST,Z1=z0+nz*TST;fenceLine(g,[x0,z0],[X1,z0]);fenceLine(g,[X1,z0],[X1,Z1]);fenceLine(g,[X1,Z1],[x0,Z1]);fenceLine(g,[x0,Z1],[x0,z0]);
    for(let r=0;r<=nz;r++)for(let c=0;c<=nx;c++)occupied.push([x0+c*TST,z0+r*TST,TST*.55]);
    if(R()<.4)for(let k=0;k<5;k++){const cx=x0+TST*.5+R()*(nx-1)*TST,cz=z0+TST*.5+R()*(nz-1)*TST;g.cz(.7,1.2,{c:0xc8a85a,r:.95,mode:2,R:eul([0,R()*3,0]),at:[cx,heightAt(cx,cz)+.98,cz]},10)}}
  // a few cattle in the home paddock
  for(let k=0;k<4+(R()*4|0);k++){const cp=PG([25+R()*30,0,-25-R()*25]);const RC=eul([0,R()*6.28,0]);const C=lp=>[cp[0]+RC[0]*lp[0]+RC[6]*lp[2],cp[1]+lp[1],cp[2]+RC[2]*lp[0]+RC[8]*lp[2]];
    const col=[0x3a2a20,0x6a3a24,0x2a2a28,0xe8e2d4][R()*4|0];g.box(.75,.8,1.7,{c:col,r:.9,R:RC,at:C([0,1.05,0])});g.box(.5,.5,.6,{c:col,r:.9,R:RC,at:C([0,1.25,1.05])});
    for(const[a,b]of[[.25,.6],[-.25,.6],[.25,-.6],[-.25,-.6]])g.box(.16,.7,.16,{c:col,r:.9,R:RC,at:C([a,.35,b])})}}
/* A village: a church with a spire, a pub, a general store and cottages round a crossroads, with a village green */
function buildVillage(g,rd,x,z,R){const y=heightAt(x,z),yaw=R()*1.5,RR=eul([0,yaw,0]);const W=(u,v)=>[x+RR[0]*u+RR[6]*v,z+RR[2]*u+RR[8]*v];
  for(const[du,dv,len,al]of[[0,0,180,'u'],[0,0,140,'v']])for(let t=-len/2;t<len/2;t+=10){const[px,pz]=al==='u'?W(du+t+5,dv):W(du,dv+t+5);if(nearestTrack(px,pz)[0]<12||heightAt(px,pz)<SC.water+.6)continue;
    rd.box(al==='u'?10.3:7,1.2,al==='u'?7:10.3,{c:0x4a4a48,r:.85,mode:5,R:RR,at:[px,heightAt(px,pz)-.42,pz]})}
  const bld=(u,v,face,fn)=>{const[px,pz]=W(u,v);if(!okPlace(px,pz,7)||nearestTrack(px,pz)[0]<18)return;const py=heightAt(px,pz);const RF=mulR(RR,eul([0,face,0]));const P=lp=>[px+RF[0]*lp[0]+RF[6]*lp[2],py+lp[1],pz+RF[2]*lp[0]+RF[8]*lp[2]];fn(P,RF);occupied.push([px,pz,8])};
  // church
  bld(-30,-20,0,(P,RF)=>{const ST={c:0xb8ac94,r:.9,mode:7};g.box(9,7,18,{...ST,R:RF,at:P([0,3,0])});g.add(roofP(),{c:0x4a4e56,r:.7,mode:8,s:[10,5,18.6],R:RF,at:P([0,6.5,0])});
    g.box(5,13,5,{...ST,R:RF,at:P([0,6,11])});g.cyl(3.4,0,9,4,{c:0x4a4e56,r:.6,R:mulR(RF,eul([0,Math.PI/4,0])),at:P([0,17,11])});g.seg(P([0,21.5,11]),P([0,23,11]),.08,{c:0xc8a040,m:.8,r:.3});g.seg(P([-.5,22.6,11]),P([.5,22.6,11]),.08,{c:0xc8a040,m:.8,r:.3});
    for(const z of[-5,-1,3])for(const s of[-1,1])g.add(quadP(1,2.6),{c:0x2a3a5a,r:.1,m:.4,R:mulR(RF,eul([0,s*Math.PI/2,0])),at:P([s*4.53,3.5,z])});g.add(quadP(1.8,3),{c:0x5a3422,r:.7,R:RF,at:P([0,1.5,13.53])})});
  // pub on the corner, general store opposite
  bld(14,-16,Math.PI,(P,RF)=>{g.box(14,7,9,{c:0xa85a3c,r:.88,mode:4,R:RF,at:P([0,3,0])});g.add(roofP(),{c:0x9aa3a8,r:.5,m:.4,mode:11,s:[15,2.6,10],R:mulR(RF,eul([0,Math.PI/2,0])),at:P([0,6.5,0])});
    g.box(14.6,.15,2.6,{c:0x9aa3a8,r:.5,m:.4,mode:11,R:RF,at:P([0,3.4,5.8])});for(const xx of[-7,-3.5,0,3.5,7])g.box(.12,3.4,.12,{c:0x2f4a34,r:.5,R:RF,at:P([xx,1.7,7])});
    for(const xx of[-5,-2,2,5])for(const yy of[1.6,4.8])g.add(quadP(1.2,1.5),{c:0x1e2a33,r:.1,m:.4,R:RF,at:P([xx,yy,4.53])});g.box(3,.8,.1,{c:0x2f4a34,r:.6,R:RF,at:P([0,6.2,4.6])})});
  bld(16,16,0,(P,RF)=>{g.box(10,5,8,{c:0xe6dcc2,r:.85,mode:2,R:RF,at:P([0,2,0])});g.box(10.2,2.2,.2,{c:0xe6dcc2,r:.85,R:RF,at:P([0,5.4,4])});g.add(roofP(),{c:0x8a3a2a,r:.5,m:.3,mode:11,s:[11,2,9],R:mulR(RF,eul([0,Math.PI/2,0])),at:P([0,4.5,-.3])});
    g.add(quadP(3.4,1.8),{c:0x1e2a33,r:.1,m:.4,R:RF,at:P([-2.4,1.6,4.03])});g.add(quadP(3.4,1.8),{c:0x1e2a33,r:.1,m:.4,R:RF,at:P([2.4,1.6,4.03])});g.add(quadP(1,2.2),{c:0x2f4f6a,r:.6,R:RF,at:P([0,1.1,4.04])});
    g.box(10.4,.12,2.4,{c:0x8a3a2a,r:.5,m:.3,mode:11,R:RF,at:P([0,3,5.1])})});
  // village green with a war memorial and a couple of big trees
  {const[gx,gz]=W(-26,22);if(okPlace(gx,gz,12)){const gy=heightAt(gx,gz);g.box(1.4,.6,1.4,{c:0xb8ac94,r:.9,mode:7,at:[gx,gy+.3,gz]});g.box(.7,3.2,.7,{c:0xc8bca4,r:.9,mode:7,at:[gx,gy+2.2,gz]});
    for(const[a,b]of[[8,6],[-7,-5]])(SC.extraTrees=SC.extraTrees||[]).push([gx+a,gz+b,'round']);occupied.push([gx,gz,14])}}
  // cottages along the roads
  const WC=[0xeee8d8,0xe6dcc2,0xa85a3c,0xc9a37a,0xd8cdb4],RCL=[0x8a3a2a,0x5a5d66,0x9aa3a8,0x6e3a2a];
  for(let k=0;k<26;k++){const al=R()<.6,t=(R()-.5)*(al?160:120),side=R()<.5?1:-1;const u=al?t:side*14,v=al?side*14:t;if(Math.abs(u)<20&&Math.abs(v)<20)continue;
    bld(u,v,al?(side>0?Math.PI:0):(side>0?-Math.PI/2:Math.PI/2),(P,RF)=>{const w=7+R()*2,d=6+R()*2,hh=3+R()*.5,wc=WC[R()*WC.length|0],rc=RCL[R()*RCL.length|0];
      g.box(w,hh+1,d,{c:wc,r:.88,mode:wc===0xa85a3c?4:2,R:RF,at:P([0,hh/2-.3,0])});g.add(roofP(),{c:rc,r:.6,m:rc===0x9aa3a8?.4:0,mode:rc===0x9aa3a8?11:8,s:[d+.7,2.2,w+.7],R:mulR(RF,eul([0,Math.PI/2,0])),at:P([0,hh-.02,0])});
      for(const xx of[-w/4-.3,w/4+.4])g.add(quadP(1.1,1.3),{c:0x1e2a33,r:.1,m:.4,R:RF,at:P([xx,hh*.55,d/2+.03])});g.add(quadP(1,2),{c:[0x5a3422,0x2f4f6a,0x7a2a22,0x3d5a3a][R()*4|0],r:.6,R:RF,at:P([0,1,d/2+.03])});
      if(R()<.6)g.box(.6,1.8,.6,{c:0x9a5236,r:.9,mode:4,R:RF,at:P([w/3,hh+1,-d/5])});if(R()<.5)g.box(w+3,.9,.1,{c:0xf2efe6,r:.7,R:RF,at:P([0,.45,d/2+3])})})}}
function buildCountryside(R){const g=new GB(),fg=new GB(),rd=new GB();
  // villages halfway between each pair of stations, well off the line
  for(let k=0;k<STN.length;k++){const a=STN[k],b=STN[(k+1)%STN.length];let sm=(a.s+b.s)/2;if(b.s<a.s)sm=((a.s+b.s+TR.L)/2)%TR.L;
    for(const lat of[170,-170,230,-230]){const F=frS(sm,lat,0);const[x,z]=[F.at[0],F.at[2]];if(Math.hypot(x,z)>1150||heightAt(x,z)<SC.water+2||!okPlace(x,z,60))continue;buildVillage(g,rd,x,z,R);break}}
  // farms over the open country, inside the ring of hills
  let nf=0;for(let t=0;t<2500&&nf<26;t++){const a=R()*6.283,r=200+R()*950;const x=Math.cos(a)*r,z=Math.sin(a)*r*.85;const h=heightAt(x,z);if(h<SC.water+1.5||nearestTrack(x,z)[0]<55||!okPlace(x,z,35))continue;
    let lo=1e9,hi=-1e9;for(const[dx,dz]of[[-15,-15],[15,-15],[-15,15],[15,15]]){const hh=heightAt(x+dx,z+dz);lo=Math.min(lo,hh);hi=Math.max(hi,hh)}if(hi-lo>6)continue;buildFarm(g,fg,x,z,R);nf++}window.__farms=nf;
  if(!fg.empty)addStatic(fg.mesh({cast:false}));if(!rd.empty)addStatic(rd.mesh({cast:false}));if(!g.empty)addStatic(g.mesh())}

/* ---------- mine load-out bin, dump station, conveyor, ship ---------- */
function makeOreLumps(n){const g=new GB();g.add(sphP(.45,8,6,(x,y,z)=>.8+.4*hash2(Math.round(x*9),Math.round(z*9),Math.round(y*9))),{c:0x8a3b1f,r:.9});const mats=new Float32Array(n*16),cols=new Float32Array(n*3);for(let k=0;k<n;k++){cols.set([.8+hash2(k,1,3)*.4,.8,.8],k*3)}
  return{mats,mesh:mkMesh(g.geo(),{inst:{mats,cols,n,dyn:true},c:[0,0,0],r:1e6}),n}}
function buildMine(R){const sL=SITES.load.c;const F=frS(sL,0,0),P=lp=>placeIn(F,lp);const g=new GB();const S={c:0x6d6f72,r:.5,m:.5,mode:6},RU={c:0x8a3b1f,r:.95};
  for(const x of[-3.6,3.6])for(const z of[-3,3])g.box(.6,16,.6,{...S,R:F.R,at:P([x,8,z])});g.box(8,6,7,{c:0x9c6a3a,r:.6,m:.3,mode:6,R:F.R,at:P([0,14,0])});
  g.add(roofP(),{...S,s:[8.4,2.5,7.4],R:F.R,at:P([0,17,0])});g.cyl(1.6,.5,2.5,12,{...S,R:F.R,at:P([0,9.8,0])});g.box(1,1.6,1,{...S,R:F.R,at:P([0,7.9,0])});
  const sp=onGround(frS(sL,46,0));g.cyl(26,0,16,24,{...RU,R:sp.R,at:placeIn(sp,[0,8,0])});
  const top=P([0,17,0]),bot=placeIn(sp,[0,3,0]);g.seg(bot,top,1.2,{c:0x5a5c5f,m:.4,r:.6});
  for(let k=1;k<5;k++){const q=lerp3(bot,top,k/5);g.box(.4,q[1]-heightAt(q[0],q[2]),.4,{...S,at:[q[0],(q[1]+heightAt(q[0],q[2]))/2,q[2]]})}
  for(const[s,lat]of[[40,-30],[150,-34],[230,40]]){const Fh=onGround(frS(s,lat,0));g.box(5,3.2,9,{c:0xe8b52a,r:.5,R:Fh.R,at:placeIn(Fh,[0,2.4,0])});g.box(5.2,2,3,{c:0xe8b52a,R:Fh.R,at:placeIn(Fh,[0,4.2,3.6])});
    for(const z of[-3,2.8])for(const x of[-2.4,2.4])g.cx(1.1,.9,{c:0x1c1c1c,R:Fh.R,at:placeIn(Fh,[x,1.1,z])},14)}
  shed(g,onGround(frS(sL+60,-30,0)),12,20,6,{c:0xb9bec2,mode:6,roof:0x8a3b1f});addStatic(g.mesh());occupied.push([F.at[0],F.at[2],12],[sp.at[0],sp.at[2],30]);
  SITES.chute=P([0,6.4,0])}
/* ---------- mine site: processing plant, conveyors, workshop, offices, fuel farm, camp, pit machinery, waste dumps ---------- */
const MS={S:{c:0x6d6f72,r:.5,m:.5,mode:6},CLAD:{c:0xc8ccd0,r:.5,m:.3,mode:6},Y:{c:0xe0a21b,r:.45,m:.2},RU:{c:0x8a3b1f,r:.95,mode:7},WH:{c:0xeceae4,r:.6},BL:{c:0x2a5f9a,r:.5},DK:{c:0x1c1c1c,r:.6},GL:{c:0x26323c,r:.1,m:.4}};
const gF=(s,lat,dy=0)=>onGround(frS(Math.max(1,Math.min(TR.L-1,s)),lat,0),dy);
function haulTruck(g,F,sc=1){const P=lp=>placeIn(F,lp.map(v=>v*sc));g.box(5*sc,3.2*sc,9*sc,{c:0xe8b52a,r:.5,R:F.R,at:P([0,2.4,0])});g.box(5.2*sc,2*sc,3*sc,{c:0xe8b52a,R:F.R,at:P([0,4.2,3.6])});
  g.box(4.6*sc,1.2*sc,6*sc,{c:0x8a3b1f,r:.95,R:F.R,at:P([0,4.4,-1.2])});for(const z of[-3,2.8])for(const x of[-2.4,2.4])g.cx(1.1*sc,.9*sc,{c:0x1c1c1c,R:F.R,at:P([x,1.1,z])},10)}
function lattice(g,a,h,w,col){const L=[[-1,-1],[1,-1],[1,1],[-1,1]];for(const[x,z]of L)g.seg([a[0]+x*w,a[1],a[2]+z*w],[a[0]+x*w*.25,a[1]+h,a[2]+z*w*.25],.18,col);
  for(let y=0;y<h-2;y+=h/8){const f0=1-.75*y/h,f1=1-.75*(y+h/8)/h;for(let k=0;k<4;k++){const[x0,z0]=L[k],[x1,z1]=L[(k+1)%4];g.seg([a[0]+x0*w*f0,a[1]+y,a[2]+z0*w*f0],[a[0]+x1*w*f1,a[1]+y+h/8,a[2]+z1*w*f1],.08,col)}}}
function conveyor(g,a,b,h=0){const L=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.round(L/22));let prev=null;
  for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,yy=a[1]+(b[1]-a[1])*t,gy=heightAt(x,z),top=Math.max(yy,gy+2.5);const q=[x,top,z];
    if(prev){g.seg(prev,q,1.6,{c:0xb9bec2,r:.5,m:.3,mode:6});g.seg([prev[0],prev[1]+1.1,prev[2]],[x,top+1.1,z],.3,{c:0x8a8f94,r:.5,m:.4})}
    if(top-gy>1)for(const o of[-.8,.8])g.box(.3,top-gy,.3,{...MS.S,at:[x+o,(top+gy)/2,z]});prev=q}}
function buildMineSite(R){const g=new GB(),rd=new GB();const sL=SITES.load.c;
  // crusher and screening plant beyond the pit, feeding the stockpile by a long conveyor
  const Fc=gF(470,75),C=lp=>placeIn(Fc,lp);
  g.box(14,24,12,{...MS.CLAD,R:Fc.R,at:C([0,12,0])});g.add(roofP(),{...MS.S,s:[14.6,2.4,12.6],R:Fc.R,at:C([0,24,0])});g.box(10,8,10,{...MS.CLAD,R:Fc.R,at:C([12,4,0])});
  g.cyl(6,2,7,12,{...MS.S,at:C([-11,13,0])});for(const x of[-14,-8])for(const z of[-3,3])g.box(.5,10,.5,{...MS.S,R:Fc.R,at:C([x,5,z])});
  for(let y=4;y<24;y+=4.5)for(const z of[-6.02,6.02])g.box(14,.5,.1,{c:0x9aa0a6,r:.5,m:.4,R:Fc.R,at:C([0,y,z])});
  g.box(18,10,10,{...MS.CLAD,c:0xd8c8a0,R:Fc.R,at:C([0,5,-16])});g.add(roofP(),{...MS.S,s:[18.6,2,10.6],R:Fc.R,at:C([0,10,-16])});
  conveyor(g,C([0,22,6]),C([0,8,60]));
  {const sp=gF(sL,46);conveyor(g,C([4,20,-6]),placeIn(sp,[0,15,0]))}
  {const a=gF(410,150).at,b=C([-11,16,0]);rd.box(12,.6,Math.hypot(b[0]-a[0],b[2]-a[2]),{c:0x7c5440,r:.95,mode:5,R:basis(nrm3(cross3([0,1,0],nrm3([b[0]-a[0],0,b[2]-a[2]]))),[0,1,0],nrm3([b[0]-a[0],0,b[2]-a[2]])),at:[(a[0]+b[0])/2,(heightAt(a[0],a[2])+heightAt(b[0],b[2]))/2,(a[2]+b[2])/2]})}
  occupied.push([Fc.at[0],Fc.at[2],26]);
  // second stockpile, a lighting tower ring round the pit, an excavator and trucks in the pit
  {const sp=gF(470,140);g.cyl(22,0,13,20,{...MS.RU,at:placeIn(sp,[0,6.5,0])});occupied.push([sp.at[0],sp.at[2],24])}
  const pc=SITES.pit;for(let k=0;k<8;k++){const a=k/8*6.283,x=pc[0]+Math.cos(a)*226,z=pc[1]+Math.sin(a)*226;if(nearestTrack(x,z)[0]<30)continue;const y=heightAt(x,z);
    g.box(.4,12,.4,{...MS.Y,at:[x,y+6,z]});g.box(2.6,1.2,.4,{c:0xfff4d8,e:.6,at:[x,y+12.4,z]});g.box(2.4,1.4,1.6,{...MS.Y,at:[x,y+.7,z]})}
  {const y=heightAt(pc[0],pc[1]),RR=eul([0,.7,0]),P=lp=>[pc[0]+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],pc[1]+RR[2]*lp[0]+RR[8]*lp[2]];
    g.box(7,2,8,{c:0x2a2a28,r:.6,R:RR,at:P([0,1,0])});g.box(6,3.4,7,{...MS.Y,R:RR,at:P([0,3.7,-1])});g.box(2.4,2.4,2.4,{...MS.Y,R:RR,at:P([-1.8,6.4,2.2])});
    g.seg(P([0,4.5,2.5]),P([0,11,10]),1.1,MS.Y);g.seg(P([0,11,10]),P([0,4,15]),.9,MS.Y);g.box(3.4,2.4,2.4,{c:0x5a5c5f,r:.6,m:.4,R:RR,at:P([0,2.6,15.4])});
    for(let k=0;k<3;k++){const a=1+k*1.3,x=pc[0]+Math.cos(a)*(60+k*35),z=pc[1]+Math.sin(a)*(60+k*35);haulTruck(g,{at:[x,heightAt(x,z),z],R:eul([0,a+1.57,0])})}}
  // waste dumps: flat-topped mounds of red overburden
  for(const[s0,lat,r]of[[680,230,70],[120,560,80]]){const F=gF(s0,lat);if(nearestTrack(F.at[0],F.at[2])[0]<r+20)continue;g.cyl(r,r*.72,22,18,{...MS.RU,c:0x9b5a35,at:placeIn(F,[0,9,0])});occupied.push([F.at[0],F.at[2],r+4])}
  // workshop, warehouse, offices, fuel farm and water tanks on the other side of the line
  const Fw=gF(330,-70);shed(g,Fw,26,40,12,{c:0xc8ccd0,mode:6,roof:0x9aa3a8});for(const z of[-12,0,12])g.add(quadP(7,8),{c:0x3a3e42,r:.6,m:.3,R:mulR(Fw.R,eul([0,Math.PI/2,0])),at:placeIn(Fw,[13.05,4,z])});
  haulTruck(g,{at:placeIn(Fw,[22,0,-8]),R:mulR(Fw.R,eul([0,1.2,0]))});occupied.push([Fw.at[0],Fw.at[2],26]);
  {const Fh=gF(390,-60);shed(g,Fh,18,26,8,{c:0xd8c8a0,mode:6,roof:0x8a3b1f});occupied.push([Fh.at[0],Fh.at[2],17])}
  for(let k=0;k<4;k++){const Fo=gF(250+k*16,-46);g.box(4,3,12,{...MS.WH,R:Fo.R,at:placeIn(Fo,[0,2,0])});g.box(4.4,.3,12.4,{c:0x9aa3a8,r:.5,m:.3,R:Fo.R,at:placeIn(Fo,[0,3.6,0])});
    for(const z of[-4,0,4])g.add(quadP(1.4,1),{...MS.GL,R:mulR(Fo.R,eul([0,Math.PI/2,0])),at:placeIn(Fo,[2.03,2.3,z])});g.box(4.1,.3,12.1,{...MS.BL,R:Fo.R,at:placeIn(Fo,[0,.7,0])});occupied.push([Fo.at[0],Fo.at[2],7])}
  {const Ff=gF(210,-50);g.box(26,1,14,{c:0xb9b2a4,r:.9,mode:3,R:Ff.R,at:placeIn(Ff,[0,.2,0])});for(const z of[-4,0,4]){g.cz(1.8,10,{c:0xeceae4,r:.4,m:.3,R:mulR(Ff.R,eul([0,Math.PI/2,0])),at:placeIn(Ff,[0,2.4,z])},14)}
    for(const x of[-13,13])g.box(.2,1.2,14,{c:0xb9b2a4,r:.9,R:Ff.R,at:placeIn(Ff,[x,.9,0])});occupied.push([Ff.at[0],Ff.at[2],15])}
  for(const[s0,lat]of[[300,-120],[330,-125]]){const F=gF(s0,lat);g.cyl(7,7,6,18,{c:0xb8bec2,r:.4,m:.5,mode:11,at:placeIn(F,[0,3,0])});g.cyl(7.3,.5,1.4,18,{c:0xa8aeb2,r:.4,m:.5,at:placeIn(F,[0,6.7,0])});occupied.push([F.at[0],F.at[2],8])}
  // communications tower and power poles along the access road
  {const Ft=gF(430,-90);lattice(g,Ft.at,42,2.4,{c:0xd8d8d8,r:.5,m:.5});g.box(.8,.8,.8,{c:0xd02b2b,e:.8,at:[Ft.at[0],Ft.at[1]+42.5,Ft.at[2]]});occupied.push([Ft.at[0],Ft.at[2],5])}
  for(let s0=150;s0<1400;s0+=60){const F=gF(s0,-34);g.cyl(.18,.14,10,6,{c:0x6b5a44,r:.9,mode:2,at:placeIn(F,[0,5,0])});g.box(3,.2,.2,{c:0x6b5a44,r:.9,R:F.R,at:placeIn(F,[0,9.4,0])})}
  // the camp: rows of accommodation dongas, a mess hall, a car park of utes
  for(let r=0;r<4;r++)for(let c=0;c<7;c++){const F=gF(470+c*15,-120-r*16);if(!okPlace(F.at[0],F.at[2],5))continue;g.box(3.2,2.8,12,{...MS.WH,R:F.R,at:placeIn(F,[0,1.8,0])});g.box(3.6,.25,12.4,{c:0x9aa3a8,r:.5,m:.3,R:F.R,at:placeIn(F,[0,3.3,0])});
    g.box(1.2,.25,12,{c:0x9aa3a8,r:.5,m:.3,R:F.R,at:placeIn(F,[2.3,2.6,0])});for(const z of[-4,0,4])g.add(quadP(.9,1.8),{c:0x6a7a8a,r:.5,R:mulR(F.R,eul([0,Math.PI/2,0])),at:placeIn(F,[1.63,1.4,z])});occupied.push([F.at[0],F.at[2],7])}
  {const F=gF(540,-190);shed(g,F,16,30,6,{c:0xeceae4,mode:2,roof:0x2a5f9a});occupied.push([F.at[0],F.at[2],17]);
    for(let k=0;k<10;k++){const Fu=gF(470+k*6,-90);const RU=mulR(Fu.R,eul([0,Math.PI/2,0]));g.box(2,1.2,5,{c:[0xeceae4,0xeceae4,0xd02b2b,0x2a5f9a,0x1c1c1c][k%5],r:.4,m:.3,R:RU,at:placeIn(Fu,[0,1,0])});g.box(1.9,.8,2,{c:0x26323c,r:.1,m:.4,R:RU,at:placeIn(Fu,[0,1.9,-1.4])})}}
  if(!rd.empty)addStatic(rd.mesh({cast:false}));addStatic(g.mesh())}
/* ---------- port: stockyard with stacker-reclaimers, conveyors, a second berth and ship, tugs, tank farm, power house ---------- */
function buildPortWorks(R){const g=new GB();const sU=SITES.unload.c;
  // stockyard: long ore windrows on the land side, stacker-reclaimers on rails between them
  for(const[lat,c]of[[60,0x8a3b1f],[95,0x9b5a35],[130,0x7a3a24]]){const a=gF(sU-120,lat).at,b=gF(sU-470,lat).at;const L=Math.hypot(b[0]-a[0],b[2]-a[2]);const Z=nrm3([b[0]-a[0],0,b[2]-a[2]]);
    const RR=basis(nrm3(cross3([0,1,0],Z)),[0,1,0],Z);const y=Math.min(heightAt(a[0],a[2]),heightAt(b[0],b[2]));g.add(roofP(),{c,r:.95,mode:7,s:[26,11,L],R:RR,at:[(a[0]+b[0])/2,y-.5,(a[2]+b[2])/2]});
    for(let k=0;k<6;k++){const t=(k+.5)/6;occupied.push([a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t,16])}}
  for(const[lat,sp]of[[78,sU-250],[113,sU-360]]){const F=gF(sp,lat),P=lp=>placeIn(F,lp);for(const x of[-4,4])g.box(1,1.4,10,{...MS.Y,R:F.R,at:P([x,.7,0])});
    g.box(8,3,6,{...MS.Y,R:F.R,at:P([0,3.4,0])});g.box(3,12,3,{...MS.Y,R:F.R,at:P([0,10,0])});g.seg(P([0,12,0]),P([-26,6,-8]),1.2,MS.Y);g.seg(P([0,13,0]),P([10,9,4]),.9,MS.Y);
    g.box(4,4,4,{c:0x5a5c5f,r:.6,m:.4,R:F.R,at:P([12,8,4.5])});g.cx(3.2,1.2,{...MS.Y,R:F.R,at:P([-27,6,-8.6])},16);g.box(3,3,4,{c:0xeceae4,r:.5,R:F.R,at:P([2,15,0])})}
  for(const lat of[78,113]){const a=gF(sU-120,lat).at,b=gF(sU-470,lat).at;g.seg([a[0],a[1]+1.5,a[2]],[b[0],b[1]+1.5,b[2]],.9,{c:0xb9bec2,r:.5,m:.3,mode:6})}
  conveyor(g,gF(sU-300,150,6).at,gF(sU-300,-8,6).at);conveyor(g,gF(sU-300,-8,6).at,gF(sU-150,-14,8).at);
  // transfer tower
  {const F=gF(sU-300,-8);g.box(7,16,7,{...MS.CLAD,R:F.R,at:placeIn(F,[0,8,0])});g.add(roofP(),{...MS.S,s:[7.6,1.6,7.6],R:F.R,at:placeIn(F,[0,16,0])});occupied.push([F.at[0],F.at[2],6])}
  // second berth: a concrete wharf and a moored bulk carrier, tugs alongside
  {const a=frS(sU-470,-14,0).at,b=frS(sU-220,-14,0).at;const Z=nrm3([b[0]-a[0],0,b[2]-a[2]]),X=nrm3(cross3([0,1,0],Z));const RR=basis(X,[0,1,0],Z);const L=Math.hypot(b[0]-a[0],b[2]-a[2]);const m=[(a[0]+b[0])/2,0,(a[2]+b[2])/2];
    const W=(x,y,z)=>[m[0]-X[0]*x+Z[0]*z,y,m[2]-X[2]*x+Z[2]*z];g.box(16,2.2,L,{c:0x9a958c,r:.85,mode:3,R:RR,at:W(-8,.4,0)});
    for(let z=-L/2+4;z<L/2;z+=8)g.cyl(.4,.4,9,8,{c:0x6e6a64,r:.8,at:W(-1,-4,z)}),g.cyl(.35,.35,.6,8,{c:0x2a2a28,r:.6,at:W(-15.4,1.8,z)});
    for(const z of[-80,-40,0,40,80])g.box(1.4,1.4,1,{c:0x1c1c1c,r:.8,R:RR,at:W(-16.2,.8,z)});
    const SX=-34;g.box(30,10,190,{c:0x2d4a6a,r:.6,m:.3,R:RR,at:W(SX,-1.5,0)});g.box(30.1,5,190.1,{c:0x7a1e18,r:.6,m:.3,R:RR,at:W(SX,-5.5,0)});g.box(29,.3,182,{c:0x8a2a1e,r:.7,R:RR,at:W(SX,3.6,0)});
    for(let z=-75;z<=60;z+=18)g.box(18,1.4,12,{c:0x4a5a6a,r:.6,R:RR,at:W(SX,4.4,z)});g.box(26,16,18,{c:0xf2f2ee,r:.6,mode:9,R:RR,at:W(SX,11,82)});g.box(5,8,5,{c:0x222222,R:RR,at:W(SX,22,86)});
    for(const z of[-60,-20,20])g.box(1,10,1,{c:0xe0a21b,r:.5,R:RR,at:W(SX+8,9,z)}),g.seg(W(SX+8,14,z),W(SX-6,12,z+8),.5,{c:0xe0a21b,r:.5});
    for(const[z,x]of[[-110,-26],[105,-50]]){g.box(9,3,20,{c:0x1c1c1c,r:.6,R:RR,at:W(x,0,z)});g.box(8.6,1.6,19,{c:0xd02b2b,r:.6,R:RR,at:W(x,1.6,z)});g.box(6,4,6,{c:0xf2f2ee,r:.6,R:RR,at:W(x,4.2,z+2)});g.box(1.4,3,1.4,{c:0xe0a21b,R:RR,at:W(x,7.5,z+2)})}}
  // tank farm and power house inland of the wharf
  for(let k=0;k<4;k++){const F=gF(sU-560+((k%2)*26),40+(k>>1)*26);g.cyl(10,10,12,20,{c:0xeceae4,r:.4,m:.3,at:placeIn(F,[0,6,0])});g.cyl(10.2,.5,1.2,20,{c:0xd8d8d8,r:.4,m:.3,at:placeIn(F,[0,12.6,0])});occupied.push([F.at[0],F.at[2],11])}
  {const F=gF(sU-600,110);shed(g,F,22,36,14,{c:0xd8c8a0,mode:4,roof:0x5a5d62});for(const z of[-8,8]){g.cyl(1.8,1.4,40,12,{c:0xb8b0a4,r:.8,mode:4,at:placeIn(F,[0,20,z])});g.cyl(1.9,1.9,1.2,12,{c:0xd02b2b,r:.6,at:placeIn(F,[0,39,z])})}occupied.push([F.at[0],F.at[2],22])}
  // port offices and a navigation beacon at the end of the wharf
  {const F=gF(sU-60,70);g.box(14,9,24,{c:0xeceae4,r:.6,mode:9,R:F.R,at:placeIn(F,[0,4.5,0])});g.box(14.6,.5,24.6,{...MS.BL,R:F.R,at:placeIn(F,[0,9.2,0])});occupied.push([F.at[0],F.at[2],15])}
  {const B=frS(sU+40,-30,0).at;g.cyl(1.6,2,10,10,{c:0xd02b2b,r:.5,at:[B[0],2,B[2]]});g.cyl(1.2,1.2,1,10,{c:0xf2f2ee,e:.6,at:[B[0],7.5,B[2]]})}
  addStatic(g.mesh())}
/* ---------- the port town: a main street of shops with verandahs, a two-storey pub, a servo, a school with an oval,
   a church, a police station, a water tower, and streets of hip-roofed houses with carports and rainwater tanks ---------- */
function buildPortTown(R){const g=new GB(),rd=new GB();const sU=SITES.unload.c;const sm=sU-330,F0=gF(sm,300);const T=TR.T[sI(sm)];const yaw=Math.atan2(T[0],T[2]);
  buildSuburb(F0.at[0],F0.at[2],{radius:260,yaw,walls:[0xeceae4,0xd8cdb4,0xc9a37a,0xb7614a,0xe6dcc2,0xcfd8d4],roofs:[0x9aa3a8,0x8a8f94,0x2f4a5a,0x8a3b1f,0x6e6a64]});
  // main street: a straight road parallel to the line, between the town and the stockyard
  const ms=lat=>[...Array(13)].map((_,k)=>gF(sm-240+k*40,lat));for(const F of ms(190))rd.box(14,.8,40.5,{c:0x45484c,r:.85,mode:5,R:F.R,at:placeIn(F,[0,-.25,0])});
  const shop=(s0,side,fn)=>{const F=gF(s0,190+side*17),R0=mulR(F.R,eul([0,side>0?-Math.PI/2:Math.PI/2,0]));if(!okPlace(F.at[0],F.at[2],8))return;const P=lp=>placeIn({at:F.at,R:R0},lp);fn(P,R0);occupied.push([F.at[0],F.at[2],9])};
  const COLS=[0xe6dcc2,0xd8c8a0,0xc9a37a,0xeceae4,0xb7614a,0xcfd8d4];
  for(let k=0;k<14;k++){const s0=sm-200+k*28;for(const side of[-1,1]){if(k===6&&side>0)continue;shop(s0,side,(P,R0)=>{const w=12+R()*6,h=5+R()*2,c=COLS[R()*COLS.length|0];
    g.box(w,h,12,{c,r:.85,mode:R()<.4?4:2,R:R0,at:P([0,h/2,0])});g.box(w,1.6,.3,{c,r:.85,R:R0,at:P([0,h+.6,6])});g.add(quadP(w-2,2.6),{...MS.GL,R:R0,at:P([0,1.6,6.04])});
    g.box(w,.15,3,{c:0x9aa3a8,r:.5,m:.3,mode:11,R:mulR(R0,eul([-.08,0,0])),at:P([0,3.4,7.5])});for(const x of[-w/2+.3,w/2-.3])g.box(.15,3.3,.15,{c:0xeceae4,r:.6,R:R0,at:P([x,1.65,8.9])});
    g.box(w*.5,.8,.1,{c:[0xd02b2b,0x2a5f9a,0x2f7a4a,0xe0a21b][R()*4|0],r:.5,R:R0,at:P([0,h-.2,6.08])})})}}
  // the pub: two storeys with a wraparound verandah, on the corner
  shop(sm-32,1,(P,R0)=>{g.box(24,8,16,{c:0xb7614a,r:.88,mode:4,R:R0,at:P([0,4,0])});g.add(roofP(),{c:0x9aa3a8,r:.5,m:.4,mode:11,s:[17,3,25],R:mulR(R0,eul([0,Math.PI/2,0])),at:P([0,8,0])});
    for(const y of[4,8.2])g.box(24.4,.2,3,{c:0x9aa3a8,r:.5,m:.3,mode:11,R:R0,at:P([0,y,9.5])});for(let x=-12;x<=12;x+=3)g.box(.15,8,.15,{c:0xeceae4,r:.6,R:R0,at:P([x,4,11])});
    g.box(24,.9,.1,{c:0xeceae4,r:.6,R:R0,at:P([0,4.9,11])});for(let x=-10;x<=10;x+=4)for(const y of[1.8,5.8])g.add(quadP(1.4,2),{...MS.GL,R:R0,at:P([x,y,8.04])});g.box(10,1,.1,{c:0x2f4a34,r:.6,R:R0,at:P([0,7,8.06])})});
  // the servo: canopy over pumps
  shop(sm+200,-1,(P,R0)=>{g.box(14,.6,10,{c:0xeceae4,r:.5,R:R0,at:P([0,5.2,6])});g.box(14.2,.8,10.2,{c:0xd02b2b,r:.5,R:R0,at:P([0,5.8,6])});for(const x of[-5,5])g.box(.4,5,.4,{c:0xeceae4,r:.5,R:R0,at:P([x,2.5,6])});
    for(const x of[-2.5,2.5])g.box(.8,1.6,.5,{c:0xd02b2b,r:.5,R:R0,at:P([x,.8,6])});g.box(10,4,6,{c:0xeceae4,r:.6,R:R0,at:P([0,2,-2])})});
  // water tower, church, police station, school and oval
  {const F=gF(sm+60,260);g.cyl(7,7,6,16,{c:0xd8d8d8,r:.4,m:.4,at:placeIn(F,[0,25,0])});g.cyl(7.2,0,2,16,{c:0xb8b8b8,r:.4,m:.4,at:placeIn(F,[0,29,0])});for(const[a,b]of[[-4,-4],[4,-4],[4,4],[-4,4]])g.seg(placeIn(F,[a,0,b]),placeIn(F,[a*.7,22,b*.7]),.4,{c:0x9aa0a6,r:.5,m:.4});occupied.push([F.at[0],F.at[2],8])}
  {const F=gF(sm-150,230);if(okPlace(F.at[0],F.at[2],12)){g.box(10,6,18,{c:0xeceae4,r:.85,mode:2,R:F.R,at:placeIn(F,[0,3,0])});g.add(roofP(),{c:0x8a3b1f,r:.5,m:.3,mode:11,s:[11,4,19],R:F.R,at:placeIn(F,[0,6,0])});
    g.box(3,11,3,{c:0xeceae4,r:.85,mode:2,R:F.R,at:placeIn(F,[0,5.5,10])});g.cyl(2.2,0,4,4,{c:0x8a3b1f,r:.5,rot:[0,yaw+Math.PI/4,0],at:placeIn(F,[0,13,10])});occupied.push([F.at[0],F.at[2],12])}}
  {const F=gF(sm+120,230);if(okPlace(F.at[0],F.at[2],10)){g.box(12,5,16,{c:0xeceae4,r:.6,R:F.R,at:placeIn(F,[0,2.5,0])});g.box(12.2,1,16.2,{c:0x2a4a8a,r:.5,R:F.R,at:placeIn(F,[0,4.2,0])});g.box(.2,1.2,3,{c:0x2a4a8a,e:.2,R:F.R,at:placeIn(F,[6.2,3,0])});occupied.push([F.at[0],F.at[2],10])}}
  {const F=gF(sm+40,420);if(okPlace(F.at[0],F.at[2],60)){const y=F.at[1];rd.cyl(48,48,.6,32,{c:0x4e7a34,r:.95,s:[1,1,.75],at:[F.at[0],y+.05,F.at[2]]});for(const z of[-28,28])rd.box(.2,6,.2,{c:0xeceae4,at:[F.at[0],y+3,F.at[2]+z]});
    const Fs=gF(sm-40,420);for(let k=0;k<3;k++){g.box(8,4,30,{c:0xd8c8a0,r:.85,mode:4,R:Fs.R,at:placeIn(Fs,[k*12-12,2,-10])});g.box(8.4,.3,30.4,{c:0x9aa3a8,r:.5,m:.3,R:Fs.R,at:placeIn(Fs,[k*12-12,4.2,-10])})}
    occupied.push([F.at[0],F.at[2],52],[Fs.at[0],Fs.at[2],28])}}
  if(!rd.empty)addStatic(rd.mesh({cast:false}));addStatic(g.mesh())}
function buildPort(R){const sU=SITES.unload.c;const F=frS(sU,0,0),P=lp=>placeIn(F,[-lp[0],lp[1],lp[2]]);const g=new GB();const S={c:0x6d6f72,r:.5,m:.5,mode:6},Y={c:0xe0a21b,r:.45,m:.2};
  for(const x of[-4.2,4.2]){g.box(.3,1.2,24,{c:0xb9bec2,r:.6,m:.3,mode:6,R:F.R,at:P([x,.6,0])});for(const z of[-11.5,-4,4,11.5])g.box(.4,7,.4,{c:0x8a8f94,r:.5,m:.4,mode:6,R:F.R,at:P([x,3.5,z])})}g.box(9.4,.4,25,{c:0x8a8f94,m:.4,r:.5,mode:6,R:F.R,at:P([0,7.1,0])});
  const i0=sI(sU-80),n=Math.round(160/TR.ds);ribSharp(g,[[-3,-1.8],[-3,.05],[-16,.05],[-16,-1.8]].map(([a,b])=>[a,b]).reverse(),i0,n,{c:0x9a958c,r:.85,mode:3});
  const path=[P([3,-2,0]),P([-6,-1,0]),P([-14,5,0]),P([-22,19,0]),P([-30,19,0]),P([-46,17,0])];
  for(let k=0;k<path.length-1;k++){g.seg(path[k],path[k+1],1.4,{c:0x5a5c5f,m:.4,r:.6})}
  for(const x of[-2,2])for(const z of[-2,2])g.box(.5,19,.5,{...S,R:F.R,at:P([-22+x,9.5,z])});g.box(5,3,5,{...Y,R:F.R,at:P([-22,20,0])});
  for(const x of[-30,-26])for(const z of[-3,3])g.box(.6,19,.6,{...Y,R:F.R,at:P([x,9.5,z])});g.box(5,2,8,{...Y,R:F.R,at:P([-28,19.5,0])});g.seg(P([-30,19,0]),P([-47,16.5,0]),1.2,Y);g.cyl(.8,.5,3,10,{...S,R:F.R,at:P([-47,15,0])});
  addStatic(g.mesh());
  /* the ship: the shiploader's spout drops into one open hold (its hatch covers stacked aside); the ore heaps up in
     the hold and the ship settles lower in the water as she fills */
  const Fs={at:frS(sU,-48,0).at,R:F.R};Fs.at[1]=SC.water;const FM=frameM(Fs),pe=path[path.length-1],dq=sub3(pe,Fs.at);
  const hx=clamp(dq[0]*FM[0]+dq[1]*FM[1]+dq[2]*FM[2],-3,3),hz=dq[0]*FM[8]+dq[1]*FM[9]+dq[2]*FM[10];
  const sh=new GB();const L=130;sh.box(18,9,L,{c:0x7a1e18,r:.6,m:.3,at:[0,-2.5,0]});sh.box(18.1,4,L+.1,{c:0x1d1f22,r:.6,m:.3,at:[0,4,0]});sh.add(sphP(1,20,10),{c:0x7a1e18,r:.6,m:.3,s:[9,4.5,16],at:[0,-2.5,L/2]});sh.add(sphP(1,20,10),{c:0x1d1f22,r:.6,m:.3,s:[9.05,2,16.5],at:[0,4,L/2]});sh.box(9,4,4,{c:0x1d1f22,r:.6,at:[0,7.5,L/2-2]});
  sh.box(17,.3,L-6,{c:0x8a2a1e,r:.7,at:[0,6.1,0]});
  for(let k=-3;k<=3;k++){const z=hz+k*14;if(z<-L/2+22||z>L/2-6)continue;
    for(const[w,d,x,zz]of[[12.6,.35,0,-4.65],[12.6,.35,0,4.65],[.35,9,-6.15,0],[.35,9,6.15,0]])sh.box(w,1.1,d,{c:0x6a6e70,r:.6,m:.3,at:[x,6.8,z+zz]});
    if(k===0){sh.box(12,.1,9,{c:0x0d0d0e,r:1,at:[0,6.3,z]});for(const zz of[-6.2,6.2])sh.box(12,1.6,1.6,{c:0x4a6a3a,r:.6,at:[0,7.1,z+zz*1.02]})}
    else sh.box(12,1.2,9,{c:0x4a6a3a,r:.6,at:[0,7.0,z]})}
  sh.box(16,12,14,{c:0xf2f2ee,r:.6,mode:9,at:[0,12,-L/2+12]});sh.box(4,6,4,{c:0x222222,at:[0,21,-L/2+12]});
  const shipM=sh.mesh();const hold=new GB();hold.cyl(4.3,.6,3.2,16,{c:0x6e2e1a,r:.95,s:[1.35,1,1],at:[0,1.6,0]});const holdM=hold.mesh();
  const lumps=makeOreLumps(60);const holdAt=[hx,5.9,hz];const C={path,u:[],run:0,fill:0,holdAt,draw(L){const sM=m4mul(frameM(Fs),new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,-1.4*this.fill,0,1]));L.push({m:shipM,M:sM});if(this.fill>0)L.push({m:holdM,M:m4mul(sM,new Float32Array([1,0,0,0,0,this.fill,0,0,0,0,1,0,hx,5.9,hz,1]))});L.push({m:lumps.mesh,M:I4})},
    update(dt){this.run=Math.max(0,this.run-dt);const M=lumps.mats;const segL=[];let tot=0;for(let k=0;k<path.length-1;k++){const l=Math.hypot(...sub3(path[k+1],path[k]));segL.push(l);tot+=l}
      if(!this.u.length)for(let k=0;k<lumps.n;k++)this.u.push({u:k/lumps.n*tot,on:false});
      for(let k=0;k<lumps.n;k++){const q=this.u[k];if(this.run>0){q.u+=dt*6;if(q.u>tot){q.u-=tot;q.on=this.feed>0;if(q.on)this.feed--;spawnP(path[path.length-1],[(Math.random()-.5),-2,(Math.random()-.5)],{sh:.35,tint:1,s0:.6,s1:1.1,life:1.5});this.fill=Math.min(1,this.fill+.006)}}
        let u=q.u,j=0;while(j<segL.length-1&&u>segL[j]){u-=segL[j];j++}const p=lerp3(path[j],path[j+1],clamp(u/segL[j],0,1));const s=q.on?1:0;M.set([s,0,0,0,0,s,0,0,0,0,s,0,p[0],p[1]+.9,p[2],1],k*16)}
      gl.bindBuffer(gl.ARRAY_BUFFER,lumps.mesh.ibuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,M)},feed:0};
  ANIMS.push(C);SITES.conveyor=C;SITES.dump=P([0,-1,0]);occupied.push([F.at[0],F.at[2],20])}

/* ---------- scene: iron ore line ---------- */
function sceneMining(){return{id:'mining',closed:false,cell:20,margin:800,flatW:34,water:0,water3:0x0b3d5c,wshallow:0x2ea3a8,grass:true,ballast:0x7c5440,sleeper:0x6d6a66,
  sky:{top:0x3f82cc,hor:0xe6d6c0,sun:[.35,.78,.4],sunC:0xfff1d8,gnd:0x9a5a38,cloud:.25,exp:.78,fog:1/2600},
  g:{snowL:-999,sandL:1.6},tp:{grassA:0x8a8236,grassB:0xa89a48,dry:0xb5a05a,rock:0x8a3f22,snow:0xffffff,sand:0xb5552c,grav:0x7c5440},
  sandF:(x,z,h,nz)=>.5+.35*nz,grassK:()=>.55,
  pts:[[-2300,40,60],[-2120,40,52],[-1940,40,30],[-1650,38,-50],[-1300,34,40],[-950,30,-40],[-560,26,60],[-160,22,-20],[240,18,40],[640,14,-60],[1000,10,-160],[1300,8,-210],[1600,8,-225],[1900,8,-228],[2180,8,-228]].map(([x,y,z])=>[x<640?640+(x-640)*.53:x,y,z]),
  nat(x,z){let h=30+fbm(x/380,z/380,4,71)*16+fbm(x/90,z/90,3,72)*3;const m=fbm(x/700,z/700,3,73);h+=sstep(.22,.3,m)*45+sstep(.35,.42,m)*25;
    const zc=x>1150?-244:-252-14*Math.sin(x/260);h=lerp(h,-6-Math.max(0,zc-z)*.05,sstep(zc+14,zc-12,z)*sstep(600,1000,x));return h},
  post(x,z,h){if(x>1150&&z<-244)h=Math.min(h,-3.5-(-244-z)*.08);const pc=SITES.pit;if(pc){const d=Math.hypot(x-pc[0],z-pc[1]);if(d<220){const dep=70*(1-sstep(40,220,d));h=Math.min(h,h-Math.floor(dep/9)*9)}}return applyFlatSpots(x,z,h)},
  flags(){ttFlags();SITES.load={c:95,half:30};SITES.unload={c:TR.L-142,half:30};const F=frS(230,280,0);SITES.pit=[F.at[0],F.at[2]]},
  /* the Pilbara: rocks everywhere (big outcrops in places), spinifex hummocks over everything, a few scattered trees */
  rocks:{n:3600,cols:[0x8a3e22,0x7a3a24,0x9b5a35,0x6e3320,0xa0522d],size:[.3,3.6],dens:(x,z,h)=>h<2?0:.45+.55*sstep(.0,.4,fbm(x/180,z/180,2,31))},
  trees:{n:9000,t:[['spin',.86],['bush',.08],['gum',.06]],dens:(x,z,h,d)=>h<2?0:(d<22?.5:1)*(.45+.55*sstep(.0,.35,fbm(x/200,z/200,2,74)))},
  decorate(R){SITES.tt=[buildTurntable(false),buildTurntable(true)];buildMine(R);buildPort(R);occupied.push([SITES.pit[0],SITES.pit[1],230]);buildMineSite(R);buildPortWorks(R);buildPortTown(R)}}}

/* ---------- city terminal shed and mountain chalet ---------- */
/* Grand Central City terminus: a glazed iron train shed on arched ribs with glazed end screens, island platforms
   with lamps, benches and departure boards, and a Beaux-Arts headhouse beside it: rusticated base, a columned
   portico under a pediment, a great arched window, a mansard roof, and a clock tower with a copper dome. */
function arcFanP(w,h,seg=12){const p=[0,0,0],n=[0,0,1],i=[];for(let k=0;k<=seg;k++){const a=Math.PI*k/seg;p.push(-Math.cos(a)*w/2,Math.sin(a)*h,0);n.push(0,0,1);if(k)i.push(0,k,k+1)}
  const m=p.length/3;for(let k=0;k<m;k++){p.push(p[k*3],p[k*3+1],p[k*3+2]);n.push(0,0,-1)}for(let k=1;k<=seg;k++)i.push(m,m+k+1,m+k);return{p,n,i}}
function buildTerminal(st){const g=new GB(),gl2=new GB();const i0=sI(st.s-st.len/2-10),n=Math.round((st.len+20)/TR.ds);const prof=[];for(let k=0;k<=16;k++){const a=k/16*Math.PI;prof.push([2-Math.cos(a)*16,9+Math.sin(a)*9])}
  for(let j=0;j<prof.length-1;j++){const pr=ribP([prof[j+1],prof[j]],i0,n+1);(j>3&&j<12?gl2:g).add(pr,j>3&&j<12?{c:0x9fc6d8,r:.05,m:.3}:{c:0x5f6870,r:.5,m:.5,mode:6})}
  const IRON={c:0x3e4a52,r:.45,m:.6},STONE={c:0xd8c8a4,r:.82,mode:7},RUST={c:0xb9a888,r:.88,mode:7},COPPER={c:0x5f9a84,r:.55,m:.3},SLATE={c:0x4a4e56,r:.7,mode:8},GLASS={c:0x24323c,r:.06,m:.5},WH={c:0xf2eee4,r:.6};
  // arched ribs every 6 m, and columns
  for(let k=0;k<=n;k+=Math.max(2,Math.round(6/TR.ds))){const F=fr(i0+k,0,0);for(const lat of[-14,18]){g.box(.6,9,.6,{...IRON,R:F.R,at:placeIn(frS(i0*TR.ds+k*TR.ds,lat,0),[0,4.5,0])})}
    for(let j=0;j<prof.length-1;j++){const A=frS(i0*TR.ds+k*TR.ds,prof[j][0],prof[j][1]+.05).at,B=frS(i0*TR.ds+k*TR.ds,prof[j+1][0],prof[j+1][1]+.05).at;g.seg(A,B,.32,IRON)}
    for(const lat of[-14,18]){const A=frS(i0*TR.ds+k*TR.ds,lat,7.5).at,B=frS(i0*TR.ds+k*TR.ds,lat+(lat<0?3:-3),9.6).at;g.seg(A,B,.22,IRON)}}
  // glazed end screens with mullions
  for(const kk of[0,n]){const s0=(i0+kk)*TR.ds,F=frS(s0,2,9),R0=F.R;const pr=arcFanP(32,9,16);gl2.add(pr,{c:0x9fc6d8,r:.05,m:.3,R:mulR(R0,eul([0,0,0])),at:F.at});
    for(const x of[-12,-8,-4,0,4,8,12]){const hgt=Math.sqrt(Math.max(0,1-(x/16)**2))*9;g.seg(frS(s0,2+x,9).at,frS(s0,2+x,9+hgt).at,.16,IRON)}
    g.box(32,.5,.5,{...IRON,R:R0,at:F.at})}
  // platforms: lamps, benches, departure boards
  for(const lat of[-7,-12])ribSharp(g,[[lat-.8,-.3],[lat-.8,.05],[lat+.8,.05],[lat+.8,-.3]],i0,n,{c:0x7a746b,r:.95,mode:1});
  for(let k=6;k<n-4;k+=Math.max(4,Math.round(14/TR.ds))){const F=fr(i0+k,-9.5,1.0),P=lp=>placeIn(F,lp);
    g.cyl(.09,.07,4,8,{...IRON,R:F.R,at:P([0,2,0])});g.add(sphP(.28,10,8),{c:0xfff4d8,e:.6,R:F.R,at:P([0,4.15,0])});
    g.box(.45,.06,1.8,{c:0x7a5233,r:.7,mode:2,R:F.R,at:P([.9,.46,2])});g.box(.45,.06,1.8,{c:0x7a5233,r:.7,mode:2,R:F.R,at:P([-.9,.46,2])})}
  {const F=fr(i0+Math.round(n*.25),-9.5,1.0),P=lp=>placeIn(F,lp);g.box(.3,1.4,4,{c:0x1a2028,r:.3,R:F.R,at:P([0,4.2,0])});g.box(.32,.9,3.4,{c:0xf0b030,e:.5,R:F.R,at:P([0,4.25,0])});g.cyl(.08,.08,3.5,6,{...IRON,R:F.R,at:P([0,1.75,-1.6])});g.cyl(.08,.08,3.5,6,{...IRON,R:F.R,at:P([0,1.75,1.6])})}
  // the headhouse
  const Fe=onGround(frS(st.s-st.len/2+28,-40,0)),Q=lp=>placeIn(Fe,lp),RR=Fe.R,Rf=mulR(RR,eul([0,-Math.PI/2,0])),Rt=mulR(RR,eul([0,Math.PI/2,0]));const L=72,D=24,H=20;
  g.box(D,7,L,{...RUST,R:RR,at:Q([0,2.5,0])});g.box(D,H-7,L,{...STONE,R:RR,at:Q([0,7+(H-7)/2-.5,0])});
  for(const y of[6.6,H-.4])g.box(D+.8,.7,L+.8,{...STONE,c:0xe6d8b6,R:RR,at:Q([0,y,0])});
  g.add(roofP(),{...SLATE,s:[D+1,6,L+1],R:RR,at:Q([0,H,0])});g.box(.4,.5,L+1,{...COPPER,R:RR,at:Q([0,H+6,0])});
  for(const z of[-L/2+8,-L/2+20,L/2-20,L/2-8])for(const sx of[-1,1]){g.box(3,3,2.6,{...SLATE,R:RR,at:Q([sx*(D/4),H+2.6,z])});g.add(quadP(1.4,1.8),{...GLASS,R:sx<0?Rf:Rt,at:Q([sx*(D/4+1.52),H+2.6,z])})}
  // windows on both long faces, two storeys plus the base
  for(const sx of[-1,1])for(let z=-L/2+4;z<=L/2-4;z+=4.2){if(sx<0&&Math.abs(z)<10)continue;const R=sx<0?Rf:Rt;
    for(const[y,h]of[[3.4,2.4],[10,3.6],[15.6,2.6]]){g.add(quadP(1.9,h+.4),{...WH,R,at:Q([sx*(D/2+.04),y,z])});g.add(quadP(1.5,h),{...GLASS,R,at:Q([sx*(D/2+.07),y,z])});if(y>8)g.box(.4,.4,2.3,{...STONE,c:0xe6d8b6,R:RR,at:Q([sx*(D/2+.15),y+h/2+.4,z])})}}
  // portico on the city side: great arched window, six columns, entablature and pediment
  {const X=-D/2;g.add(quadP(16,12),{...STONE,c:0xe6d8b6,R:Rf,at:Q([X-.05,10,0])});g.add(quadP(12,7),{...GLASS,R:Rf,at:Q([X-.1,9.5,0])});g.add(arcFanP(12,5,14),{...GLASS,R:Rf,at:Q([X-.1,13,0])});
    for(let k=-5;k<=5;k+=2)g.seg(Q([X-.15,6,k]),Q([X-.15,13+Math.sqrt(Math.max(0,1-(k/6)**2))*5,k]),.12,{c:0xe6d8b6,r:.6});g.box(.3,.25,12,{c:0xe6d8b6,r:.6,R:RR,at:Q([X-.15,13,0])});
    for(const z of[-7.5,-4.5,-1.5,1.5,4.5,7.5]){g.cyl(.75,.65,13,12,{...STONE,c:0xece0c4,at:Q([X-4,7.2,z])});g.box(1.8,.6,1.8,{...STONE,R:RR,at:Q([X-4,.95,z])});g.box(1.8,.7,1.8,{...STONE,c:0xece0c4,R:RR,at:Q([X-4,14,z])})}
    g.box(5.4,1.8,19,{...STONE,c:0xe6d8b6,R:RR,at:Q([X-2.9,15.25,0])});g.add(roofP(),{...STONE,c:0xe6d8b6,s:[19.4,3.6,5.6],R:Rf,at:Q([X-2.9,16.15,0])});
    g.box(6,.5,20,{...RUST,R:RR,at:Q([X-3,.25,0])});for(let k=0;k<4;k++)g.box(1.2,.3,20,{...RUST,R:RR,at:Q([X-6.4-k*1.2,.15-k*.3+.3,0])});
    for(const z of[-3,0,3]){g.add(quadP(2.2,4),{c:0x3a2a20,r:.6,R:Rf,at:Q([X-.06,2.2,z])})}}
  // clock tower with belfry, copper dome and lantern
  {const T=lp=>Q([lp[0],lp[1],lp[2]-L/2-6]);g.box(12,40,12,{...STONE,R:RR,at:T([0,19,0])});g.box(12.8,1,12.8,{...STONE,c:0xe6d8b6,R:RR,at:T([0,26.6,0])});g.box(12.8,1,12.8,{...STONE,c:0xe6d8b6,R:RR,at:T([0,38.9,0])});
    for(let a=0;a<4;a++){const Ra=mulR(RR,eul([0,a*Math.PI/2,0])),dn=[Math.sin(a*Math.PI/2),Math.cos(a*Math.PI/2)];const P=(r,y)=>T([dn[0]*r,y,dn[1]*r]);
      g.add(cylP(2.6,2.6,.2,24),{c:0xf6f2e8,r:.4,e:.15,R:mulR(Ra,eul([Math.PI/2,0,0])),at:P(6.06,32.5)});g.add(cylP(2.9,2.9,.15,24),{...COPPER,R:mulR(Ra,eul([Math.PI/2,0,0])),at:P(6.02,32.5)});
      g.box(.15,1.9,.15,{c:0x1a1a1a,R:Ra,at:P(6.2,33.3)});g.box(.15,1.4,.15,{c:0x1a1a1a,R:mulR(Ra,eul([0,0,1.2])),at:P(6.2,32.2)});
      for(const o of[-3,0,3]){g.add(quadP(1.6,4.5),{...GLASS,R:Ra,at:[P(6.05,23.5)[0]+Ra[0]*o,P(6.05,23.5)[1],P(6.05,23.5)[2]+Ra[2]*o]})}}
    g.add(sphP(6.6,16,10),{...COPPER,s:[1,1.2,1],at:T([0,39.4,0])});g.box(13,.6,13,{...STONE,c:0xe6d8b6,R:RR,at:T([0,39.4,0])});
    g.cyl(1.4,1.4,4,8,{...COPPER,at:T([0,48,0])});g.cyl(1.7,0,3,8,{...COPPER,at:T([0,51.5,0])});g.cyl(.1,.1,4,6,{c:0xc8a040,m:.8,r:.3,at:T([0,54,0])});g.add(sphP(.35,8,6),{c:0xc8a040,m:.8,r:.3,at:T([0,56,0])})}
  // smaller tower at the other end
  {const T=lp=>Q([lp[0],lp[1],lp[2]+L/2+4]);g.box(8,28,8,{...STONE,R:RR,at:T([0,13,0])});g.cyl(5.6,0,8,4,{...COPPER,rot:[0,Math.PI/4,0],at:T([0,31,0])});
    for(let a=0;a<4;a++){const Ra=mulR(RR,eul([0,a*Math.PI/2,0])),dn=[Math.sin(a*Math.PI/2),Math.cos(a*Math.PI/2)];g.add(quadP(1.6,4),{...GLASS,R:Ra,at:T([dn[0]*4.05,21,dn[1]*4.05])})}}
  // flags along the roof ridge
  for(const z of[-24,-8,8,24]){g.cyl(.08,.08,5,6,{c:0xd8d8d8,m:.5,r:.4,at:Q([0,H+8.5,z])});g.box(.05,1.2,2,{c:[0xc0302a,0xf4f0e8,0x2a5fb0,0x2f7a4a][(z+24)/16|0],r:.6,R:RR,at:Q([0,H+10.3,z+1])})}
  addStatic(g.mesh({ds:true}));addStatic(gl2.mesh({alpha:.55,cast:false,ds:true}));occupied.push([Fe.at[0],Fe.at[2],44],[placeIn(Fe,[0,0,-L/2-6])[0],placeIn(Fe,[0,0,-L/2-6])[2],10])
  // nothing grows under the shed, and the weather keeps out of it
  for(let q=st.s-st.len/2-12;q<=st.s+st.len/2+12;q+=10){const F=frS(q,2,0);occupied.push([F.at[0],F.at[2],19])}
  {const F=frS(st.s,2,0),T=TR.T[sI(st.s)],u=Math.hypot(T[0],T[2]);(SITES.roofs=SITES.roofs||[]).push([F.at[0],F.at[2],T[0]/u,T[2]/u,st.len/2+14,17.5,trackAt(st.s)[1]+18.5])}}
/* The Alpine Chalet: a grand mountain hotel above the station, with a stone base, timber balconies,
   snow-laden roofs, dormers, a clock tower, warm lit windows and a timber station house on the platform. */
/* just the two sloping faces of roofP(): a snow layer that doesn't paint the gable ends white */
function snowCapP(){const p=[],i=[];const q=(a,b,c,d)=>{const s=p.length/3;p.push(...a,...b,...c,...d);i.push(s,s+1,s+2,s,s+2,s+3)};
  q([-.5,0,.5],[-.5,0,-.5],[0,1,-.5],[0,1,.5]);q([.5,0,-.5],[.5,0,.5],[0,1,.5],[0,1,-.5]);return{p,n:computeNormals(p,i),i}}
function buildChalet(st){const g=new GB(),sg=new GB();
  const STONE={c:0x9a948a,r:.92,mode:7},REND={c:0xefe6d2,r:.9,mode:3},TIMB={c:0x6b4226,r:.8,mode:2},DARK={c:0x4a2e1a,r:.8,mode:2},SNOW={c:0xeef2f6,r:.85},SLATE={c:0x4a4440,r:.7,mode:8};
  const LIT={c:0xffd27a,r:.3,e:.7},SHUT={c:0x2f5a3a,r:.7,mode:2},FR={c:0xf4efe6,r:.6};
  // --- station house on the platform
  const F=onGround(frS(st.s,13,0),-.3),P=lp=>placeIn(F,lp);
  g.box(7,4.4,16,{...STONE,R:F.R,at:P([0,1.2,0])});g.box(7.2,3.2,16.2,{...TIMB,R:F.R,at:P([0,5,0])});
  g.add(roofP(),{...SLATE,s:[10.5,4.2,19],R:F.R,at:P([0,6.6,0])});g.add(snowCapP(),{...SNOW,s:[10.8,4.35,19.3],R:F.R,at:P([0,6.75,0])});
  for(const z of[-5,-1.7,1.7,5]){g.box(.12,1.6,1.3,{...LIT,R:F.R,at:P([3.56,2.2,z])});g.box(.14,1.8,.18,{...FR,R:F.R,at:P([3.58,2.2,z])})}
  g.box(4,.2,16,{...TIMB,R:F.R,at:P([5.3,3.9,0])});for(let z=-7.5;z<=7.5;z+=2.5)g.box(.22,3.6,.22,{...DARK,R:F.R,at:P([7,2,z])});
  // --- the hotel, set back up the slope, facing the line
  const H=onGround(frS(st.s,46,0),-.6),Q=lp=>placeIn(H,lp),RR=H.R,RX=mulR(H.R,eul([0,Math.PI/2,0]));const L=64,D=20;
  g.box(D,9,L,{...STONE,R:RR,at:Q([0,.5,0])});                       // stone base storey (runs into the slope)
  g.box(D,8,L,{...REND,R:RR,at:Q([0,9,0])});                         // rendered upper storeys
  g.box(D+.6,.5,L+.6,{...STONE,c:0xb0aa9e,R:RR,at:Q([0,5.1,0])});
  g.add(roofP(),{...SLATE,s:[D+5,10,L+4],R:RR,at:Q([0,13,0])});g.add(snowCapP(),{...SNOW,s:[D+5.4,10.2,L+4.4],R:RR,at:Q([0,13.15,0])});
  for(const sx of[-1,1])g.box(.35,.6,L+4.4,{...DARK,R:RR,at:Q([sx*(D/2+2.55),13,0])});
  // projecting front wing with its own gable toward the line
  const wq=lp=>Q([lp[0]+D/2+5,lp[1],lp[2]]);g.box(12,9,18,{...STONE,R:RR,at:wq([0,.5,0])});g.box(12,9,18,{...REND,R:RR,at:wq([0,9.5,0])});
  g.add(roofP(),{...SLATE,s:[22,9,15],R:RX,at:wq([-1,14,0])});g.add(snowCapP(),{...SNOW,s:[22.4,9.2,15.4],R:RX,at:wq([-1,14.15,0])});
  for(let k=0;k<4;k++)g.box(.25,.25,13-k*3.2,{...DARK,R:RR,at:wq([6.05,14.2+k*1.9,0])});   // timber bands across the gable
  // windows: lit, with frames and green shutters, on every floor of the long facades and the wing
  const win=(at,R,w,h)=>{g.box(.14,h,w,{...LIT,R,at});g.box(.16,h+.3,.18,{...FR,R,at});g.box(.16,.18,w+.3,{...FR,R,at:[at[0],at[1]+h/2,at[2]]})};
  for(const sx of[-1,1])for(let z=-L/2+3.5;z<=L/2-3;z+=4)for(const[y,h]of[[2.8,1.8],[6.8,2],[10.4,2]]){if(sx>0&&Math.abs(z)<9.5&&y<12)continue;
    const at=Q([sx*(D/2+.03),y,z]);win(at,RR,1.4,h);if(y>5)for(const so of[-1.15,1.15])g.box(.12,h,.75,{...SHUT,R:RR,at:Q([sx*(D/2+.06),y,z+so])})}
  for(const y of[2.8,6.8,10.4])for(const z of[-5,0,5])win(wq([6.03,y,z]),RR,1.5,y<5?1.8:2.1);
  // balconies along the front on both upper floors
  for(const y of[5.4,9])for(const z0 of[-L/2+1,9.8]){const len=L/2-10.8,zc=z0+len/2;g.box(1.8,.22,len,{...TIMB,R:RR,at:Q([D/2+.9,y,zc])});
    g.box(.12,.12,len,{...DARK,R:RR,at:Q([D/2+1.75,y+1.05,zc])});g.box(.1,.1,len,{...DARK,R:RR,at:Q([D/2+1.75,y+.45,zc])});
    for(let z=z0;z<=z0+len;z+=.55)g.box(.06,.95,.06,{...DARK,R:RR,at:Q([D/2+1.75,y+.6,z])});
    for(let z=z0;z<=z0+len;z+=4)g.box(.18,.18,.18,{...DARK,R:RR,at:Q([D/2+1.7,y-.4,z])})}
  // dormers on both roof slopes
  for(const sx of[-1,1])for(let z=-L/2+7;z<=L/2-7;z+=8){if(sx>0&&Math.abs(z)<10)continue;const dq=lp=>Q([sx*(D/2-3)+lp[0],lp[1],z+lp[2]]);
    g.box(3,2.6,3,{...REND,R:RR,at:dq([0,14.3,0])});g.add(snowCapP(),{...SNOW,s:[3.8,1.5,4],R:RR,at:dq([0,15.55,0])});g.box(.14,1.4,1.6,{...LIT,R:RR,at:dq([sx*1.52,14.4,0])})}
  // chimneys
  for(const[x,z]of[[-4,-22],[4,-8],[-4,10],[4,24]]){g.box(1.6,7,1.6,{...STONE,R:RR,at:Q([x,18.5,z])});g.box(2,.4,2,{...SNOW,R:RR,at:Q([x,22.1,z])})}
  // clock tower at the north end
  const T=lp=>Q([lp[0]+2,lp[1],lp[2]+L/2+3]);g.box(8,26,8,{...STONE,R:RR,at:T([0,9,0])});g.box(8.6,.6,8.6,{...STONE,c:0xb0aa9e,R:RR,at:T([0,22.3,0])});
  g.box(8,5,8,{...TIMB,R:RR,at:T([0,24.8,0])});for(let a=0;a<4;a++){const Ra=mulR(RR,eul([0,a*Math.PI/2,0]));const n=[Math.sin(a*Math.PI/2),0,Math.cos(a*Math.PI/2)];
    g.cyl(1.7,1.7,.15,24,{c:0xf6f2e8,r:.4,R:mulR(Ra,eul([Math.PI/2,0,0])),at:T([n[0]*4.08,18.5,n[2]*4.08])});
    g.box(.12,1.3,.12,{c:0x1a1a1a,R:mulR(Ra,eul([0,0,0])),at:T([n[0]*4.18,18.9,n[2]*4.18])});g.box(1,.12,.12,{c:0x1a1a1a,R:Ra,at:T([n[0]*4.18+(a%2?0:.3),18.5,n[2]*4.18+(a%2?.3:0)])});
    g.box(.14,2.2,1.4,{...LIT,R:Ra,at:T([n[0]*4.03,25,n[2]*4.03])})}
  g.cyl(6.6,0,10,4,{...SLATE,rot:[0,Math.PI/4,0],at:T([0,27.3,0])});g.cyl(6.75,0,10.15,4,{...SNOW,rot:[0,Math.PI/4,0],at:T([0,27.4,0])});
  g.cyl(.08,.08,4,6,{c:0x8a8a8a,m:.6,r:.4,at:T([0,39,0])});g.box(.05,.9,1.6,{c:0xd02b2b,r:.6,at:T([0,40.3,.8])});
  // grand entrance: porch, steps, lanterns and flags
  g.box(6,.4,8,{...STONE,R:RR,at:wq([7.6,5.2,0])});for(const z of[-3.6,3.6])g.box(.6,5,.6,{...STONE,R:RR,at:wq([9.8,2.5,z])});
  g.box(6.4,.5,8.6,{...SNOW,R:RR,at:wq([7.6,5.65,0])});for(let k=0;k<4;k++)g.box(2.2,.3,8,{...STONE,c:0xb0aa9e,R:RR,at:wq([9.5+k*.6,.15+k*.3-.9,0])});
  g.box(.16,2.6,3,{c:0x5a3422,r:.6,R:RR,at:wq([6.05,1.6,0])});
  for(const z of[-14,-9,9,14]){g.cyl(.1,.1,9,6,{c:0xe6e6e6,r:.4,m:.4,at:wq([14,4.5-1,z])});g.box(.05,1.2,2,{c:[0xd02b2b,0xffffff,0x2b5fd0,0xd02b2b][(z+14)%4|0],r:.6,R:RR,at:wq([14,7.6,z+1])})}
  // hotel sign on the wing gable
  sg.box(.15,2,11,{c:0xffffff,r:.5,R:RR,at:wq([6.2,12.2,0])});
  const tex=textTex(512,96,(x,w,h)=>{x.fillStyle='#24452c';x.fillRect(0,0,w,h);x.strokeStyle='#d9b45a';x.lineWidth=6;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#f2d47a';
    x.font='700 52px Fredoka, Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('ALPINE CHALET HOTEL',w/2,h/2+3)});
  // a path of steps up from the platform, lamps along it
  for(let k=0;k<12;k++){const lat=17+k*1.6;const Fp=frS(st.s+18,lat,0);const y=Math.max(heightAt(Fp.at[0],Fp.at[2]),0);g.box(2.4,.35,3,{...STONE,c:0xb0aa9e,R:Fp.R,at:[Fp.at[0],y,Fp.at[2]]});
    if(k%4===1)for(const dz of[-2,2]){g.cyl(.07,.07,3,6,{c:0x2a2a2a,m:.5,r:.5,at:placeIn(Fp,[0,y-Fp.at[1]+1.5,dz])});g.box(.4,.5,.4,{...LIT,at:placeIn(Fp,[0,y-Fp.at[1]+3.1,dz])})}}
  // grander: a four-storey pavilion with a steep pavilion roof at the south end, round turrets with candle-snuffer
  // roofs on the corners of the front wing, a glazed winter garden, a long glazed loggia, and a lantern on the ridge
  {const V=lp=>Q([lp[0]+1,lp[1],lp[2]-L/2-7]);g.box(18,10,15,{...STONE,R:RR,at:V([0,1,0])});g.box(18,12,15,{...REND,R:RR,at:V([0,12,0])});g.box(18.6,.5,15.6,{...STONE,c:0xb0aa9e,R:RR,at:V([0,6,0])});
    g.cyl(13.6,0,13,4,{...SLATE,rot:[0,Math.atan2(RR[6],RR[8])+Math.PI/4,0],at:V([0,24.5,0])});g.cyl(13.8,0,13.2,4,{...SNOW,rot:[0,Math.atan2(RR[6],RR[8])+Math.PI/4,0],at:V([0,24.65,0])});
    for(const y of[3,7.6,11.4,15.2])for(const z of[-4.5,0,4.5]){const at=V([9.03,y,z]);win(at,RR,1.4,y<5?1.8:2);if(y>5)for(const so of[-1.15,1.15])g.box(.12,2,.75,{...SHUT,R:RR,at:V([9.06,y,z+so])})}
    for(const x of[-5,0,5])win(V([x,11.4,-7.53]),mulR(RR,eul([0,Math.PI/2,0])),1.4,2);
    g.box(2,.22,15,{...TIMB,R:RR,at:V([10,9.6,0])});g.box(.12,.12,15,{...DARK,R:RR,at:V([10.9,10.6,0])});for(let z=-7.3;z<=7.3;z+=.55)g.box(.06,.95,.06,{...DARK,R:RR,at:V([10.9,10.1,z])});
    g.box(1.4,6,1.4,{...STONE,R:RR,at:V([-4,28,4])});g.box(1.8,.4,1.8,{...SNOW,R:RR,at:V([-4,31.1,4])})}
  for(const z of[-9,9]){const C=lp=>wq([lp[0]+6,lp[1],lp[2]+z]);g.cyl(2.4,2.4,18,14,{...REND,at:C([0,9,0])});g.cyl(2.6,2.6,9.2,14,{...STONE,at:C([0,4.1,0])});
    g.cyl(3,0,7,14,{...SLATE,at:C([0,21.5,0])});g.cyl(3.1,0,6.9,14,{...SNOW,c:0xeef2f6,at:C([0,21.8,0])});g.cyl(.06,.06,2,6,{c:0x8a8a8a,m:.6,r:.4,at:C([0,26,0])});
    for(let k=0;k<4;k++){const a=k/4*Math.PI*2+.4;const R2=eul([0,Math.atan2(RR[6],RR[8])+a,0]);g.box(1.1,1.8,.14,{...LIT,R:R2,at:C([Math.sin(a+Math.atan2(RR[6],RR[8]))*0,13.5,0]).map((v,i)=>i===0?v+Math.sin(Math.atan2(RR[6],RR[8])+a)*2.42:i===2?v+Math.cos(Math.atan2(RR[6],RR[8])+a)*2.42:v)})}}
  {const Gw=lp=>Q([lp[0]+D/2+3.5,lp[1],lp[2]-L/2+9]);g.box(7,.6,14,{...STONE,R:RR,at:Gw([0,.3,0])});g.box(6.6,4.4,13.6,{c:0x9fc6d8,r:.05,m:.4,R:RR,at:Gw([0,2.8,0])});
    g.add(roofP(),{c:0x9fc6d8,r:.05,m:.4,s:[7,2,14],R:RR,at:Gw([0,5,0])});for(let z=-6.6;z<=6.6;z+=1.65){g.box(6.7,.12,.12,{c:0xf4efe6,r:.5,R:RR,at:Gw([0,5,z])});g.box(.12,4.4,.12,{c:0xf4efe6,r:.5,R:RR,at:Gw([3.33,2.8,z])})}
    for(const y of[1,2.2,3.4])g.box(.12,.12,13.6,{c:0xf4efe6,r:.5,R:RR,at:Gw([3.33,y+.6,0])})}
  {g.box(2,2.6,6,{...REND,R:RR,at:Q([0,19.6,0])});g.cyl(2.2,0,3.4,4,{...SLATE,rot:[0,Math.atan2(RR[6],RR[8])+Math.PI/4,0],at:Q([0,22.6,0])});for(const sx of[-1,1])g.box(.14,1.6,4,{...LIT,R:RR,at:Q([sx*1.02,19.8,0])})}
  addStatic(g.mesh({ds:true}));addStatic(sg.mesh({tex,cast:true}));occupied.push([F.at[0],F.at[2],14],[H.at[0],H.at[2],50])}

/* ---------- Banff: the town across the line from the station, and the Fairmont Banff Springs ----------
   Banff Avenue runs parallel to the line on a levelled townsite: snow-roofed mountain shops and lodges (stone ground
   floors, timber or log upper storeys, lit shopfronts and signs), houses on the back streets, a stone church with a
   steeple, street lamps. Beyond them, on its own stone podium, the Fairmont Banff Springs: a "Scottish baronial" castle
   of grey-brown Rundle stone with a tall central block under a steep copper roof, wings angled back on either side
   ending in pavilions, turrets with candle-snuffer caps, rows of dormers and lit windows. */
const BANFF_LATS={ave:80,front:58,back:102,houses:128,fairmont:-250};   // the town on the station's side, the hotel across the lake
function buildBanff(st,R){const g=new GB(),rd=new GB(),sg=new GB();
  const STONE={c:0x8c8174,r:.92,mode:7},TRIM={c:0xb8ad98,r:.85,mode:7},COPPER={c:0x4a6258,r:.6,m:.2,mode:8},SNOW={c:0xeef2f6,r:.85},
    LIT={c:0xffd27a,r:.3,e:.7},DARK={c:0x4a2e1a,r:.8,mode:2},SLATE={c:0x4a4440,r:.7,mode:8};
  const frame=(s,lat,yaw=0)=>{const F=frS(s,lat,0);return{at:F.at,R:yaw?mulR(F.R,eul([0,yaw,0])):F.R}};
  // windows on the four faces of a block (frame B, sizes dx across, dz along, from y0 to y1)
  const wins=(B,dx,dz,y0,y1,sp=3.1,rowH=3.3,skipFront=0)=>{for(let y=y0+1.6;y<y1-1.4;y+=rowH){
      for(let z=-dz/2+sp*.8;z<=dz/2-sp*.8;z+=sp)for(const sx of[-1,1]){if(skipFront&&sx===skipFront&&y<y0+4)continue;g.box(.12,1.7,1.1,{...LIT,R:B.R,at:placeIn(B,[sx*(dx/2+.03),y,z])})}
      for(let x=-dx/2+sp*.8;x<=dx/2-sp*.8;x+=sp)for(const sz of[-1,1])g.box(1.1,1.7,.12,{...LIT,R:B.R,at:placeIn(B,[x,y,sz*(dz/2+.03)])})}};
  const turret=(B,lp,r,h,y)=>{const a=placeIn(B,[lp[0],y,lp[2]]);g.cyl(r,r,h,12,{...STONE,at:[a[0],a[1]+h/2,a[2]]});g.cyl(r*1.25,0,h*.75,12,{...COPPER,at:[a[0],a[1]+h+h*.37,a[2]]});
    g.cyl(r*1.27,0,h*.6,12,{...SNOW,at:[a[0],a[1]+h+h*.3,a[2]]});for(let k=0;k<4;k++){const t=k/4*6.283;g.box(.7,1.4,.12,{...LIT,R:eul([0,t,0]),at:[a[0]+Math.sin(t)*(r+.03),a[1]+h*.6,a[2]+Math.cos(t)*(r+.03)]})}};
  const dormers=(B,dx,dz,yr,n)=>{for(let k=0;k<n;k++){const z=-dz/2+dz*(k+.5)/n;for(const sx of[-1,1]){const at=placeIn(B,[sx*dx*.26,yr,z]);g.box(1.8,2.2,1.8,{...STONE,R:B.R,at});
      g.add(snowCapP(),{...SNOW,s:[2.4,1.3,2.2],R:mulR(B.R,eul([0,PI/2,0])),at:placeIn(B,[sx*dx*.26,yr+1.1,z])});g.box(.12,1.2,.9,{...LIT,R:B.R,at:placeIn(B,[sx*(dx*.26+.92),yr,z])})}}};
  /* ---- the Fairmont Banff Springs ---- */
  {const s0=st.s+30,B0=frame(s0,BANFF_LATS.fairmont);
    // stand it on a stone podium on the slope: find the ground under the whole footprint
    let lo=1e9,hi=-1e9;for(const[a,b]of[[-30,-50],[30,-50],[-30,50],[30,50],[0,0],[25,0],[-25,0]]){const q=placeIn(B0,[a,0,b]);const h=heightAt(q[0],q[2]);lo=Math.min(lo,h);hi=Math.max(hi,h)}
    const base=hi+1.5;B0.at=[B0.at[0],base,B0.at[2]];const P=lp=>placeIn(B0,lp);
    g.box(40,base-lo+4,30,{...STONE,c:0x7e7468,R:B0.R,at:P([2,-(base-lo+4)/2+.5,0])});g.box(41,.6,31,{...TRIM,R:B0.R,at:P([2,.6,0])});
    // the central block: eleven storeys under a steep copper roof, a turret at each corner
    const CH=40;g.box(20,CH,26,{...STONE,R:B0.R,at:P([0,CH/2,0])});for(const y of[4,CH-.5])g.box(20.6,.6,26.6,{...TRIM,R:B0.R,at:P([0,y,0])});
    wins(B0,20,26,0,CH);g.add(roofP(),{...COPPER,s:[21,14,27],R:B0.R,at:P([0,CH,0])});g.add(snowCapP(),{...SNOW,s:[21.4,14.2,27.4],R:B0.R,at:P([0,CH+.1,0])});
    for(const[x,z]of[[-10,-13],[10,-13],[-10,13],[10,13]])turret(B0,[x,0,z],2.2,9,CH-1);dormers(B0,21,27,CH+4,5);
    g.box(3,8,3,{...COPPER,R:B0.R,at:P([0,CH+14,0])});g.cyl(2.4,0,6,4,{...COPPER,at:P([0,CH+21,0])});g.cyl(.08,.08,5,6,{c:0x9a9a9a,m:.6,r:.4,at:P([0,CH+26,0])});g.box(.05,1,1.8,{c:0xd02b2b,r:.6,R:B0.R,at:P([0,CH+28,.9])});
    // the entrance on the line side: a stone porte-cochère
    g.box(8,7,12,{...STONE,R:B0.R,at:P([-13,3.5,0])});g.box(8.6,.6,12.6,{...TRIM,R:B0.R,at:P([-13,7.2,0])});g.box(.14,3,4,{c:0x5a3422,r:.6,R:B0.R,at:P([-17.05,1.6,0])});
    for(const z of[-5,5])g.box(.9,6,.9,{...TRIM,R:B0.R,at:P([-16.6,3,z])});
    // two wings angled back from the ends of the central block, each ending in a pavilion with a pyramid roof
    for(const sz of[-1,1]){const a=sz*.5,WL=46,WH=28;const Bw={at:P([Math.sin(Math.abs(a))*WL/2+2,0,sz*(13+Math.cos(a)*WL/2)]),R:mulR(B0.R,eul([0,-a,0]))};const Q=lp=>placeIn(Bw,lp);
      g.box(15,WH,WL,{...STONE,R:Bw.R,at:Q([0,WH/2,0])});for(const y of[4,WH-.5])g.box(15.6,.6,WL+.4,{...TRIM,R:Bw.R,at:Q([0,y,0])});wins(Bw,15,WL,0,WH);
      g.add(roofP(),{...COPPER,s:[16,10,WL+1],R:Bw.R,at:Q([0,WH,0])});g.add(snowCapP(),{...SNOW,s:[16.4,10.2,WL+1.4],R:Bw.R,at:Q([0,WH+.1,0])});dormers(Bw,16,WL,WH+3,8);
      const Bp={at:Q([0,0,sz*(WL/2+7)]),R:Bw.R},PH=34;const Pp=lp=>placeIn(Bp,lp);g.box(17,PH,15,{...STONE,R:Bp.R,at:Pp([0,PH/2,0])});g.box(17.6,.6,15.6,{...TRIM,R:Bp.R,at:Pp([0,PH-.5,0])});wins(Bp,17,15,0,PH);
      g.cyl(13,0,12,4,{...COPPER,rot:[0,Math.atan2(Bp.R[6],Bp.R[8])+PI/4,0],at:Pp([0,PH+6,0])});g.cyl(13.3,0,12.2,4,{...SNOW,rot:[0,Math.atan2(Bp.R[6],Bp.R[8])+PI/4,0],at:Pp([0,PH+6.1,0])});
      for(const[x,z]of[[-8.5,sz*7.5],[8.5,sz*7.5]])turret(Bp,[x,0,z],1.8,7,PH-1);
      for(let k=0;k<3;k++)g.box(1.4,6,1.4,{...STONE,R:Bp.R,at:Pp([-4+k*4,PH+8,-sz*3])})}
    occupied.push([B0.at[0],B0.at[2],70])}
  /* ---- the station house: the CPR's stone and timber station on the platform, BANFF on its gable ---- */
  {const F=onGround(frS(st.s,13,0),-.3),P=lp=>placeIn(F,lp);
    g.box(7,4.4,18,{...STONE,R:F.R,at:P([0,1.2,0])});g.box(7.2,2.4,18.2,{c:0x6b4226,r:.8,mode:2,R:F.R,at:P([0,4.6,0])});
    g.add(roofP(),{...SLATE,c:0x3a2e26,s:[11,4.4,21],R:F.R,at:P([0,5.8,0])});g.add(snowCapP(),{...SNOW,s:[11.3,4.55,21.3],R:F.R,at:P([0,5.95,0])});
    for(const z of[-6,-2.2,2.2,6]){g.box(.12,1.6,1.3,{...LIT,R:F.R,at:P([-3.56,2.2,z])});g.box(.14,1.8,.18,{c:0xf4efe6,r:.6,R:F.R,at:P([-3.58,2.2,z])})}
    g.box(4,.2,18,{c:0x6b4226,r:.8,mode:2,R:F.R,at:P([-5.3,3.9,0])});for(let z=-8.5;z<=8.5;z+=2.8)g.box(.22,3.6,.22,{...DARK,R:F.R,at:P([-7,2,z])});
    sg.box(.12,.9,4.6,{c:0xffffff,r:.5,R:F.R,at:P([-3.7,7.2,0])});occupied.push([F.at[0],F.at[2],14])}
  /* ---- Banff Avenue: the road, lamps, and the shops and lodges along both sides ---- */
  const L0=st.s-st.len/2-40,L1=st.s+st.len/2+40;
  for(let s=L0;s<L1;s+=8){const F=frS(s+4,BANFF_LATS.ave,0);const y=heightAt(F.at[0],F.at[2]);rd.box(12,1.2,8.3,{c:0x6c6e72,r:.85,mode:5,R:F.R,at:[F.at[0],y-.45,F.at[2]]});
    for(const sx of[-1,1]){const Fw=frS(s+4,BANFF_LATS.ave+sx*7.6,0);rd.box(3,1.25,8.3,{c:0xa8a49a,r:.9,mode:3,R:Fw.R,at:[Fw.at[0],heightAt(Fw.at[0],Fw.at[2])-.35,Fw.at[2]]})}
    occupied.push([F.at[0],F.at[2],8])}
  for(let s=L0+10;s<L1;s+=32)for(const sx of[-1,1]){const F=frS(s,BANFF_LATS.ave+sx*6.4,0);const y=heightAt(F.at[0],F.at[2]);g.cyl(.08,.1,4.4,8,{c:0x22262a,m:.5,r:.5,at:[F.at[0],y+2.2,F.at[2]]});g.box(.5,.6,.5,{...LIT,at:[F.at[0],y+4.5,F.at[2]]})}
  const SHOPC=[0xe8dcc0,0x8a9a7a,0x8a3a2a,0x6b4226,0xc8b48a,0x5a6a7a,0xd8d0bc,0x7a5236],SIGNC=[0x2a4a3a,0x7a1f18,0x1f3a5a,0x3a2a1a,0xb08a2a];
  const shop=(s,lat,face,w,d,n,col)=>{const B={...frame(s,lat)};let lo=1e9;for(const[a,b]of[[-d/2,-w/2],[d/2,-w/2],[-d/2,w/2],[d/2,w/2]]){const q=placeIn(B,[a,0,b]);lo=Math.min(lo,heightAt(q[0],q[2]))}
    if(!okPlace(B.at[0],B.at[2],Math.max(w,d)*.55))return;B.at=[B.at[0],lo,B.at[2]];const P=lp=>placeIn(B,lp);const logs=col===0x6b4226||col===0x7a5236;
    g.box(d,4.2,w,{...STONE,R:B.R,at:P([0,2.1,0])});const up=n*3.1;g.box(d,up,w,{c:col,r:.82,mode:logs?2:3,R:B.R,at:P([0,4.2+up/2,0])});
    const gable=w<d+1?PI/2:0,Rr=mulR(B.R,eul([0,gable,0])),rs=gable?[d+1.6,5,w+1.2]:[w+1.6,5,d+1.2];
    g.add(roofP(),{...SLATE,c:0x3c3a3a,s:[gable?w+1.4:d+1.4,4.6,gable?d+1.4:w+1.4],R:gable?B.R:Rr,at:P([0,4.2+up,0])});
    g.add(snowCapP(),{...SNOW,s:[gable?w+1.7:d+1.7,4.75,gable?d+1.7:w+1.7],R:gable?B.R:Rr,at:P([0,4.35+up,0])});
    g.box(.14,2.6,w-2,{...LIT,R:B.R,at:P([face*(d/2+.04),1.8,0])});g.box(.3,.8,w-1,{c:SIGNC[R()*SIGNC.length|0],r:.6,R:B.R,at:P([face*(d/2+.15),3.7,0])});
    for(let k=0;k<n;k++)for(let z=-w/2+2;z<=w/2-2;z+=2.6)g.box(.12,1.5,1.1,{...LIT,R:B.R,at:P([face*(d/2+.03),5.6+k*3.1,z])});
    g.box(d+.4,.25,w+.4,{c:0x3a2a1a,r:.8,mode:2,R:B.R,at:P([0,4.2,0])});occupied.push([B.at[0],B.at[2],Math.max(w,d)*.55])};
  // (in a track frame local +x points away from the side the line's right is on: the front row faces the avenue at -x)
  for(const[lat,face]of[[BANFF_LATS.front,-1],[BANFF_LATS.back,1]]){let s=L0+6;while(s<L1-6){if(Math.abs(s-st.s)<9){s+=18;continue}   // a cross street up from the station
      const w=10+R()*7;shop(s+w/2,lat,face,w,12,1+(R()*2|0),SHOPC[R()*SHOPC.length|0]);s+=w+1.5+R()*2}}
  /* ---- the back streets: houses ---- */
  for(let t=0,made=0;t<260&&made<34;t++){const s=L0-60+R()*(L1-L0+120),lat=BANFF_LATS.houses+(R()-.5)*24;const B=frame(s,lat,(R()-.5)*.3);const hgt=heightAt(B.at[0],B.at[2]);
    if(!okPlace(B.at[0],B.at[2],9)||Math.abs(hgt-heightAt(...[placeIn(B,[6,0,6])[0],placeIn(B,[6,0,6])[2]]))>4)continue;made++;B.at=[B.at[0],hgt-.3,B.at[2]];const P=lp=>placeIn(B,lp);
    const col=SHOPC[R()*SHOPC.length|0];g.box(8,5.4,9,{c:col,r:.82,mode:2,R:B.R,at:P([0,2.7,0])});g.add(roofP(),{...SLATE,c:0x3c3a3a,s:[9.6,4.2,10.4],R:B.R,at:P([0,5.4,0])});
    g.add(snowCapP(),{...SNOW,s:[9.9,4.35,10.7],R:B.R,at:P([0,5.55,0])});for(const sx of[-1,1])for(const z of[-2.2,2.2])g.box(.12,1.3,1.1,{...LIT,R:B.R,at:P([sx*4.03,3.4,z])});
    g.box(1,3,1,{...STONE,R:B.R,at:P([2,7,2.5])});occupied.push([B.at[0],B.at[2],8])}
  /* ---- the stone church at the end of the avenue, its steeple ---- */
  {const B=frame(L1+18,BANFF_LATS.ave,PI/2);const y=heightAt(B.at[0],B.at[2]);B.at=[B.at[0],y-.3,B.at[2]];const P=lp=>placeIn(B,lp);
    g.box(11,8,22,{...STONE,R:B.R,at:P([0,4,0])});g.add(roofP(),{...SLATE,s:[12.4,7,23.4],R:B.R,at:P([0,8,0])});g.add(snowCapP(),{...SNOW,s:[12.7,7.15,23.7],R:B.R,at:P([0,8.15,0])});
    g.box(5.5,16,5.5,{...STONE,R:B.R,at:P([0,8,-13])});g.cyl(4,0,12,4,{...SLATE,rot:[0,Math.atan2(B.R[6],B.R[8])+PI/4,0],at:P([0,22,-13])});g.cyl(.06,.06,2.4,6,{c:0x9a9a9a,m:.6,at:P([0,29,-13])});
    for(let z=-8;z<=8;z+=4)for(const sx of[-1,1])g.box(.12,3,1,{c:0x7a6a9a,r:.2,e:.25,R:B.R,at:P([sx*5.53,4.4,z])});occupied.push([B.at[0],B.at[2],16])}
  const tex=textTex(512,96,(x,w,h)=>{x.fillStyle='#3a2a1e';x.fillRect(0,0,w,h);x.strokeStyle='#d9b45a';x.lineWidth=6;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#f2e6c8';
    x.font='700 60px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText('BANFF',w/2,h/2+3)});
  addStatic(g.mesh({ds:true}));addStatic(rd.mesh({cast:false}));addStatic(sg.mesh({tex,cast:true}))}
/* The chalet's lake: a clear turquoise water surface laid over the hollow, a boathouse and jetty with rowing boats,
   a lakeside gazebo, benches and lamps along a shore path, and a path down to it from the station. */
function buildMountainLake(R,st){const L=MLAKE;const w=new GB();const seg=40,p=[L.x,L.y,L.z],n=[0,1,0],i=[];
  for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2;p.push(L.x+Math.cos(a)*L.a*1.12,L.y,L.z+Math.sin(a)*L.b*1.12);n.push(0,1,0);if(k)i.push(0,k+1,k)}
  w.add({p,n,i},{});addStatic(w.mesh({water:true,cast:false,col:lin(0x1f7a86),sh:lin(0x8fe0d6)}));
  const g=new GB();const WOOD={c:0x6b4226,r:.8,mode:2},DARK={c:0x4a2e1a,r:.8,mode:2},SNOW={c:0xeef2f6,r:.85},SLATE={c:0x4a4440,r:.7,mode:8},STONE={c:0x9a948a,r:.92,mode:7};
  const shore=(a,off=0)=>{const x=L.x+Math.cos(a)*(L.a+off),z=L.z+Math.sin(a)*(L.b+off);return[x,heightAt(x,z),z]};
  // boathouse on the north shore, facing the water, with a jetty
  {const a=Math.PI*.42,[x,y,z]=shore(a,6);const yaw=Math.atan2(Math.cos(a)/L.a,Math.sin(a)/L.b);const RR=eul([0,yaw+Math.PI,0]);const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],L.y+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
    g.box(8,4,10,{...WOOD,R:RR,at:P([0,2.4,0])});g.box(8.4,1.2,10.4,{...STONE,R:RR,at:P([0,-.2,0])});g.add(roofP(),{...SLATE,s:[10,3.6,11.4],R:RR,at:P([0,4.4,0])});g.add(snowCapP(),{...SNOW,s:[10.3,3.75,11.7],R:RR,at:P([0,4.5,0])});
    g.add(quadP(4.6,3),{c:0x2a1c12,r:.8,R:RR,at:P([0,1.9,5.03])});g.box(2.2,.25,22,{...WOOD,R:RR,at:P([0,.35,16])});for(let t=6;t<=26;t+=4)for(const sx of[-1,1])g.cyl(.14,.14,4,6,{...DARK,at:P([sx*1,-1.4,t])});
    for(let k=0;k<3;k++)g.add(sphP(1,10,6),{c:[0xc8443a,0x2f6a8a,0xf2eee4][k],r:.6,s:[.7,.32,2],R:RR,at:P([2.4+k*1.7,.2,12+k*2])});occupied.push([x,z,9])}
  // gazebo on the east shore
  {const[x,y,z]=shore(0,10);if(y>L.y){g.box(6,.4,6,{...STONE,at:[x,y+.2,z]});for(let k=0;k<8;k++){const a=k/8*Math.PI*2;g.cyl(.12,.12,3,6,{c:0xf2eee4,r:.6,at:[x+Math.cos(a)*2.6,y+1.9,z+Math.sin(a)*2.6]})}
    g.cyl(3.6,0,2.4,8,{...SLATE,at:[x,y+4.6,z]});g.cyl(3.7,0,2.5,8,{...SNOW,at:[x,y+4.7,z]});occupied.push([x,z,6])}}
  // shore path lamps and benches
  for(let k=0;k<14;k++){const a=Math.PI*.15+k/14*Math.PI*.75;const[x,y,z]=shore(a,5);if(y<L.y+.5)continue;if(k%2){g.cyl(.07,.07,3.4,6,{c:0x2a2a2a,m:.5,r:.5,at:[x,y+1.7,z]});g.box(.4,.5,.4,{c:0xffd27a,r:.3,e:.7,at:[x,y+3.5,z]})}
    else{const RB=eul([0,Math.atan2(Math.cos(a),Math.sin(a)),0]);g.box(1.8,.08,.45,{...WOOD,R:RB,at:[x,y+.46,z]});g.box(1.8,.45,.06,{...WOOD,R:RB,at:[x+RB[6]*.2,y+.75,z+RB[8]*.2]})}}
  addStatic(g.mesh())}
/* City landmarks around the station square: a plaza with a fountain, a town hall with a clock tower, a cathedral
   with twin spires, and an opera house with a dome */
function buildCityLandmarks(R,st){const g=new GB(),pv=new GB();const F=frS(st.s-st.len/2+28,-100,0),T=TR.T[sI(st.s)];const yaw=Math.atan2(T[0],T[2]);const RR=eul([0,yaw,0]);
  const W=(u,v)=>{const x=F.at[0]+RR[0]*u+RR[6]*v,z=F.at[2]+RR[2]*u+RR[8]*v;return[x,heightAt(x,z),z]};const STONE={c:0xd8c8a4,r:.82,mode:7},COPPER={c:0x5f9a84,r:.55,m:.3},SLATE={c:0x4a4e56,r:.7,mode:8},GLASS={c:0x24323c,r:.06,m:.5};
  // the plaza: paving, a fountain, lamps, trees
  {const[x,y,z]=W(0,0);pv.box(60,1.2,70,{c:0xb8ae9a,r:.9,mode:3,R:RR,at:[x,y-.5,z]});g.cyl(6,6,.9,24,{...STONE,at:[x,y+.45,z]});g.cyl(5.4,5.4,.2,24,{c:0x5fb0c0,r:.1,m:.2,at:[x,y+.82,z]});
    g.cyl(1.2,.8,2.4,12,{...STONE,at:[x,y+1.6,z]});g.cyl(2.2,2.2,.3,16,{...STONE,at:[x,y+2.9,z]});g.cyl(.25,.05,2.2,8,{c:0xd8eef4,r:.1,e:.25,at:[x,y+4.1,z]});
    for(const[a,b]of[[-24,-28],[24,-28],[-24,28],[24,28],[0,-30],[0,30]]){const[lx,ly,lz]=W(a,b);g.cyl(.12,.09,5,8,{c:0x2a2e32,r:.5,m:.5,at:[lx,ly+2.5,lz]});g.add(sphP(.35,8,6),{c:0xfff0c8,e:.6,at:[lx,ly+5.1,lz]})}
    for(const[a,b]of[[-20,-12],[20,-12],[-20,12],[20,12]]){const[tx,,tz]=W(a,b);(SC.extraTrees=SC.extraTrees||[]).push([tx,tz,'round'])}occupied.push([x,z,40])}
  const bld=(u,v,r,fn)=>{const[x,y,z]=W(u,v);if(!okPlace(x,z,r))return;const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];fn(P);occupied.push([x,z,r])};
  // town hall facing the plaza
  bld(62,0,24,P0=>{const P=lp=>P0([-lp[0],lp[1],lp[2]]);g.box(22,16,44,{...STONE,R:RR,at:P([0,7,0])});g.add(roofP(),{...SLATE,s:[23,5,45],R:RR,at:P([0,15,0])});g.box(9,34,9,{...STONE,R:RR,at:P([8,16,0])});
    g.cyl(5.8,0,10,4,{...COPPER,rot:[0,yaw+Math.PI/4,0],at:P([8,38,0])});const Rx=mulR(RR,eul([0,-Math.PI/2,0]));g.add(cylP(2.4,2.4,.2,24),{c:0xf6f2e8,r:.4,e:.15,R:mulR(Rx,eul([Math.PI/2,0,0])),at:P([12.6,27,0])});
    for(let z=-19;z<=19;z+=3.8)for(const y of[4,10]){if(Math.abs(z)<5)continue;g.add(quadP(1.5,2.8),{...GLASS,R:Rx,at:P([11.05,y,z])})}
    for(const z of[-4,-1.3,1.3,4])g.cyl(.5,.45,9,10,{...STONE,c:0xece0c4,at:P([12.4,4.5,z])});g.box(2.4,1.2,10,{...STONE,c:0xece0c4,R:RR,at:P([12.2,9.6,0])})});
  // cathedral with twin spires across the square
  bld(10,92,30,P=>{g.box(20,20,52,{...STONE,c:0xc8b894,R:RR,at:P([0,9,0])});g.add(roofP(),{...SLATE,s:[21,10,53],R:RR,at:P([0,19,0])});
    for(const z of[-6,6]){g.box(8,36,8,{...STONE,c:0xc8b894,R:RR,at:P([-14,17,z])});g.cyl(5.4,0,22,8,{...SLATE,rot:[0,yaw+Math.PI/8,0],at:P([-14,46,z])})}
    const Rx=mulR(RR,eul([0,-Math.PI/2,0]));g.add(cylP(3.4,3.4,.2,20),{c:0x3a5a8a,r:.1,m:.3,e:.15,R:mulR(Rx,eul([Math.PI/2,0,0])),at:P([-18.1,24,0])});g.add(quadP(4,7),{c:0x3a2a20,r:.6,R:Rx,at:P([-18.05,3.5,0])});
    for(let z=-22;z<=22;z+=5.5)for(const sx of[-1,1])g.add(quadP(1.8,6),{c:0x3a5a8a,r:.1,m:.3,R:mulR(RR,eul([0,sx*Math.PI/2,0])),at:P([sx*10.05,10,z])})});
  // opera house with a dome
  bld(14,-84,26,P=>{g.box(40,18,30,{...STONE,c:0xe2d2ae,R:RR,at:P([0,8,0])});g.add(sphP(11,18,10),{...COPPER,s:[1,.8,1],at:P([0,17,0])});g.box(42,1.2,32,{...STONE,c:0xece0c4,R:RR,at:P([0,17.4,0])});
    g.cyl(1.6,1.6,3,10,{...COPPER,at:P([0,27,0])});g.cyl(1.9,0,2,10,{...COPPER,at:P([0,29.5,0])});for(let x=-16;x<=16;x+=4)g.cyl(.6,.55,12,10,{...STONE,c:0xece0c4,at:P([x,6,16.5])});
    g.box(36,1.6,3,{...STONE,c:0xece0c4,R:RR,at:P([0,12.8,16.4])})});
  if(!pv.empty)addStatic(pv.mesh({cast:false}));addStatic(g.mesh())}

/* ---------- scene: mountain express ---------- */
/* the chalet's lake: an ellipse just uphill (south) of the summit station, its surface a few metres below the line */
const MLAKE={x:20,z:-1775,a:200,b:92,y:449,q(x,z){return Math.hypot((x-this.x)/this.a,(z-this.z)/this.b)}};
function sceneMountain(){const raw=[[0,22,2500],[-500,24,2420],[-900,34,2050],[-1050,55,1400],[-950,85,700],[-1100,120,0],[-1000,160,-700],[-750,195,-1400],[-400,220,-2000],[0,228,-2260],[400,222,-2050],[800,200,-1450],[1050,165,-750],[1000,125,0],[1100,90,700],[950,60,1400],[850,35,2050],[450,24,2420]];
  /* climb about 430 m from the city to the chalet, up into the snow */
  const pts=raw.map(([x,y,z])=>[x*.72,22+(y-22)*2.1,z*.72]);
  return{id:'mountain',closed:true,cell:22,margin:900,water:0,water3:0x123f55,wshallow:0x3f8f9a,grass:true,snow:false,
  sky:{top:0x3e78c4,hor:0xd2e2f0,sun:[-.4,.62,.5],sunC:0xfff3e4,gnd:0x7a8a70,cloud:.6,exp:.82,fog:1/2600},
  g:{snowL:255,sandL:.8},tp:{grassA:0x3a5a2a,grassB:0x6a8a3a,dry:0x9a9058,rock:0x6e6a66,snow:0xdde3ec,sand:0xa89a80,grav:0x77706a},pts,
  nat(x,z){const p=sstep(1500,-1500,z);let h=24+410*p+fbm(x/300,z/300,4,81)*(30+110*p)+fbm(x/80,z/80,3,82)*(3+5*p);
    h+=sstep(650,1250,Math.abs(x))*(200+620*p)*(.6+.4*Math.abs(fbm(x/250,z/250,3,83)));h+=sstep(-1450,-2150,z)*560*(.6+.4*fbm(x/200,z/200,2,84));
    const lk=Math.hypot(x/330,(z-150)/520);if(lk<1.4)h=lerp(h,-7,1-sstep(.75,1.35,lk));
    /* a clear mountain lake in a hollow just above the chalet, on the uphill side of the line */
    // the hollow: a gently rising shore round the water, blending into the mountainside further out (a cirque)
    const q=MLAKE.q(x,z);if(q<2.6){const bed=MLAKE.y-1.2-9*Math.max(0,1-q*q),rim=MLAKE.y+1.2+Math.max(0,q-1)*14;h=q<1?lerp(bed,rim,sstep(.8,1.02,q)):lerp(Math.max(rim,Math.min(h,rim+3)),h,sstep(1.5,2.6,q))}
    return h},
  flags(){},flatStations:true,post:(x,z,h)=>applyFlatSpots(x,z,h),
  paveF(x,z){return .45*Math.max(1-sstep(200,320,Math.hypot(x,z-1800)),1-sstep(280,440,Math.hypot(x,z-2100)))},grassK(x,z){return (1-this.paveF(x,z)/.92)*sstep(1,1.12,MLAKE.q(x,z))},
  stations:[{name:'Vancouver',at:[0,1800],len:platLen('mountain'),style:'terminal'},{name:'Banff',at:[0,-1627],len:platLen('mountain'),style:'chalet',flat:[[-14,20],[16,20],[50,30],[85,32],[118,28]]}],
  rocks:{n:1200,cols:[0x8d8c88,0x7a7a78,0x9c9a94,0x6c6b68],size:[.5,3],dens:(x,z,h)=>h<1||MLAKE.q(x,z)<1.08?0:.25+.75*sstep(120,460,h)},
  /* a thick pine forest from the edge of the city up to the snow line (about halfway up), thinning out above it;
     beside the line only the front row is close-set (those are the detailed trees in the Godot game) */
  trees:{n:24000,t:[['pine',.82],['round',.1],['bush',.08]],pick:(x,z,h,t)=>h>245?'snowpine':h<70&&t==='pine'&&z>1300?'round':t,
    dens:(x,z,h,d)=>{if(h<1||h>520||MLAKE.q(x,z)<1.15)return 0;const city=1-sstep(1250,1500,z);const up=h<240?1:h<300?lerp(1,.18,(h-240)/60):h<420?.14:.06;return (d<22?.38:1)*up*(.25+.75*city)*(.75+.25*sstep(-.2,.2,fbm(x/260,z/260,3,85)))}},
  decorate(R){const city=STN[0],ch=STN[1];buildTerminal(city);buildBanff(ch,R);buildMountainLake(R,ch);const F=frS(city.s,-10,0),T0=TR.T[sI(city.s)];buildCityLandmarks(R,city);buildDistrict(F.at[0],F.at[2]+300,{radius:440,hmax:150,yaw:Math.atan2(T0[0],T0[2]),tree:'round',park:.05,dense:true});{const cp=F.at;buildTrackside(0,TR.L,{w:s=>{const p=trackAt(s);return 1-sstep(350,700,Math.hypot(p[0]-cp[0],p[2]-cp[2]-200))},gap:26,towers:.6})}
    for(const st of[city])buildTown(st.s,30,{spread:900,lat0:120,lat1:300});addBoats(5,R,[-400,-600,400,1000],0xf2f0e8)}}}

/* ---------- Sydney: T1 North Shore Line ---------- */
const SYD=[['Central',-33.8832,151.2063,18],[null,-33.8790,151.2068,12],['Town Hall',-33.8731,151.2069,4],['Wynyard',-33.8656,151.2063,4],[null,-33.8612,151.2071,26],[null,-33.8586,151.2084,43],[null,-33.8523,151.2103,46],[null,-33.8488,151.2113,44],
  ['Milsons Point',-33.8461,151.2118,42],[null,-33.8433,151.2104,44],['North Sydney',-33.8406,151.2071,45],['Waverton',-33.8382,151.1978,42],['Wollstonecraft',-33.8323,151.1906,46],['St Leonards',-33.8231,151.1946,58],['Artarmon',-33.8090,151.1847,56],
  ['Chatswood',-33.7969,151.1810,62],['Roseville',-33.7838,151.1776,70],['Lindfield',-33.7759,151.1690,76],['Killara',-33.7660,151.1621,80],['Gordon',-33.7560,151.1540,82],['Pymble',-33.7443,151.1430,88],['Turramurra',-33.7329,151.1290,104],
  ['Warrawee',-33.7234,151.1211,108],['Wahroonga',-33.7181,151.1166,112],['Waitara',-33.7098,151.1039,110],['Hornsby',-33.7030,151.0990,104]];
let SYD_AT=[0,0];   // where Central stands: the origin on the North Shore line, moved to the end of the Indian Pacific's
const SYK=.45,sydXY=(lat,lon)=>[SYD_AT[0]+(lon-151.2063)*92500*SYK,SYD_AT[1]-(lat+33.8832)*110950*SYK],sydLL=(x,z)=>[-33.8832-(z-SYD_AT[1])/(110950*SYK),151.2063+(x-SYD_AT[0])/(92500*SYK)];
function harbourDepth(x,z){const[lat,lon]=sydLL(x,z);const south=lerp(-33.8592+.0010*Math.sin(lon*900)+.0006*Math.sin(lon*2300),-33.8566,1-sstep(.0010,.0028,Math.abs(lon-151.2086))),north=-33.8482-.0007*Math.sin(lon*700+1);
  let d=Math.min(lat-south,north-lat)*110950*SYK;const op=Math.hypot((lat+33.8578)*110950,(lon-151.2152)*92500)*SYK;if(op<70)d=Math.min(d,(op-70));const kp=Math.hypot((lat+33.8505)*110950,(lon-151.2150)*92500)*SYK;if(kp<140)d=Math.min(d,kp-140);return d}
/* Sydney Harbour Bridge (1932): a two-hinged steel arch, 503 m between the bearings. Each of the two arch trusses
   has a lower chord springing from the granite abutments at the water and an upper chord that is deep at the ends
   (57 m) and shallow at the crown (18 m), joined by verticals and diagonals panel by panel; the two trusses are
   tied together by X-bracing along both chords and portal frames where the deck passes through. The deck hangs
   from the arch on hangers in the middle and stands on steel posts near the ends; at each end tall end posts rise
   from the bearings, and a pair of granite-faced pylons flanks the deck. Bridge grey; the deck carries the rails.
   Proportions follow the real bridge, scaled to the span here (the scene squeezes distances, not the shape). */
function buildHarbourBridge(){let a=-1,b=-1;for(let k=0;k<TR.N;k++){const P=TR.P[k];if(harbourDepth(P[0],P[2])>0){if(a<0)a=k;b=k}}if(a<0)return;
  const s0=a*TR.ds-20,s1=b*TR.ds+20,sc=(s0+s1)/2,S=s1-s0;const F=frS(sc,0,0),dy=TR.P[sI(sc)][1];const g=new GB();
  // every piece is placed along the track itself (z = distance from the middle of the span), so the rails stay in the
  // middle of the deck; the arch keeps a fixed level (y measured from the deck at mid-span), the deck follows the rails
  const Fz=z=>frS(sc+z,0,0);const Pd=lp=>placeIn(Fz(lp[2]),[lp[0],lp[1],0]);const Pa=lp=>{const p=placeIn(Fz(lp[2]),[lp[0],0,0]);return[p[0],F.at[1]+lp[1],p[2]]};const Rz=z=>Fz(z).R;
  const GREY=0x6f777c,ST={c:GREY,r:.55,m:.5,mode:6},STd={c:0x5c6468,r:.6,m:.5,mode:6},GR={c:0xc2b49a,r:.9,mode:7},GRd={c:0xab9e86,r:.9,mode:7};
  const W=13.5,NP=28,wat=-dy;   // truss half-spacing, panels, the water's level
  const lo=z=>{const u=2*z/S;return wat+3+.235*S*(1-u*u)};                       // lower chord: a parabola off the bearings
  const up=z=>{const u=2*z/S;return wat+.27*S-.15*S*u*u};                          // upper chord: flatter, deep at the ends
  const dk=z=>Pd([0,0,z])[1]-F.at[1];
  // a member of rectangular section from p to q: tw wide (across the bridge), th deep
  const mem=(p,q,tw,th,o)=>{const d=sub3(q,p),L=Math.hypot(...d),Z=nrm3(d);const X0=Rz((p[2]+q[2])/2);let X=[X0[0],X0[1],X0[2]];const Y=nrm3(cross3(Z,X));X=cross3(Y,Z);g.add(boxP(tw,th,L),Object.assign({},o,{R:basis(X,Y,Z),at:lerp3(p,q,.5)}))};
  const zp=k=>-S/2+S*k/NP;
  for(const lat of[-W,W]){
    for(let k=0;k<NP;k++){const z0=zp(k),z1=zp(k+1),L0=Pa([lat,lo(z0),z0]),L1=Pa([lat,lo(z1),z1]),U0=Pa([lat,up(z0),z0]),U1=Pa([lat,up(z1),z1]);
      mem(L0,L1,2.4,4.2,ST);mem(U0,U1,2.2,2.6,ST);                                                 // chords: the lower one the heavy arch rib
      mem(L0,U0,1.2,1.2,STd);mem(k<NP/2?L0:U0,k<NP/2?U1:L1,.9,.9,STd)}                             // verticals, diagonals sloping to the crown
    mem(Pa([lat,lo(zp(NP)),zp(NP)]),Pa([lat,up(zp(NP)),zp(NP)]),1.2,1.2,STd);
    // the end posts: tall steel posts over the bearings up to the upper chord's ends, and the bearing pins
    for(const e of[-1,1]){const ze=e*S/2,B=Pa([lat,wat+3,ze]);mem(B,Pa([lat,up(ze)+1.5,ze]),3.2,3.2,ST);
      g.box(7,5,9,{...GR,R:Rz(ze),at:Pa([lat,wat+.5,ze])});g.cx(1.4,2.6,{c:0x4e5458,r:.5,m:.6,R:Rz(ze),at:Pa([lat,wat+3.2,ze])},16)}
    // where the arch is above the deck it carries it on hangers, where it is below the deck it holds it up on posts
    for(let k=1;k<NP;k++){const z=zp(k),d=dk(z),y=lo(z);if(y>d+2)mem(Pa([lat,y-2,z]),Pd([lat,0,z]),.5,.5,STd);else if(y<d-3)mem(Pa([lat,y+2,z]),Pd([lat,-2.2,z]),1.4,1.4,STd)}}
  // bracing between the trusses: X along the upper and lower chords, struts at every panel, portal frames at the deck
  for(let k=0;k<NP;k++){const z0=zp(k),z1=zp(k+1);
    for(const f of[up,lo]){const a0=Pa([-W,f(z0),z0]),b0=Pa([W,f(z0),z0]),a1=Pa([-W,f(z1),z1]),b1=Pa([W,f(z1),z1]);
      if(f(z0)>dk(z0)+5&&f(z1)>dk(z1)+5){mem(a0,b1,.6,.6,STd);mem(b0,a1,.6,.6,STd)}
      if(f(z0)>dk(z0)+5)mem(a0,b0,.9,.9,STd)}}
  for(const s of[-1,1]){let z=0;for(let k=0;k<=NP;k++){const zz=zp(k);if(Math.abs(lo(zz)-dk(zz))<6&&zz*s>0)z=zz}
    if(z){const y0=dk(z)+7.5;mem(Pa([-W,y0,z]),Pa([W,y0,z]),1.6,2.6,ST);for(const lat of[-W,W])mem(Pa([lat,y0,z]),Pa([lat*.55,y0-3.5,z]),.9,.9,STd)}}
  // the deck in 10 m pieces: rail bed in the middle, roadways, footways, steel rails, cross girders and stringers below
  for(let z=-S/2-45;z<S/2+45;z+=10){const zc=z+5,R=Rz(zc);
    g.box(2*W+5,1.4,10.05,{c:0x5d6266,r:.6,m:.4,mode:6,R,at:Pd([0,-1.7,zc])});for(const lat of[-W+3.5,-7.5,7.5])g.box(lat*lat>100?6:5,.1,10.05,{c:0x3e4144,r:.85,mode:5,R,at:Pd([lat,-.95,zc])});
    for(const lat of[-W-1.7,W+1.7]){g.box(2.2,.15,10.05,{c:0x9a9a96,r:.8,mode:3,R,at:Pd([lat,-.9,zc])});g.box(.08,1.1,10.05,{c:GREY,r:.5,m:.5,R,at:Pd([lat+Math.sign(lat)*1.1,-.4,zc])})}
    g.box(2*W+5,1.1,.5,{c:0x4e5458,r:.6,m:.4,R,at:Pd([0,-2.8,z])});for(const lat of[-9,-3,3,9])g.box(.5,.9,10.05,{c:0x4e5458,r:.6,m:.4,R,at:Pd([lat,-2.8,zc])})}
  // the granite pylons, a pair at each end either side of the deck: battered shafts with banded courses, an arched
  // opening through each at deck level, a cornice, then a stepped top with a lookout storey
  for(const z of[-S/2-12,S/2+12])for(const lat of[-W-4,W+4]){const R=Rz(z),base=wat-1,top=wat+.177*S,h=top-base;
    g.box(15,h*.55,20,{...GR,R,at:Pa([lat,base+h*.275,z])});g.box(14,h*.46,19,{...GR,R,at:Pa([lat,base+h*.77,z])});
    for(let k=1;k<8;k++)g.box(15.2-(k>4?1:0),.35,20.2-(k>4?1:0),{...GRd,R,at:Pa([lat,base+h*k/8.6,z])});
    g.box(15.4,1.4,20.4,{...GRd,R,at:Pa([lat,top-1.2,z])});g.box(11,h*.09,15,{...GR,R,at:Pa([lat,top+h*.045,z])});g.box(11.6,.8,15.6,{...GRd,R,at:Pa([lat,top+h*.09,z])});
    g.box(7.5,h*.06,10,{...GR,R,at:Pa([lat,top+h*.12,z])});g.box(8,.6,10.5,{...GRd,R,at:Pa([lat,top+h*.15,z])});
    for(const zz of[-4.5,0,4.5])g.box(11.2,h*.05,1.6,{c:0x2e2b28,r:.9,R,at:Pa([lat,top+h*.045,z+zz])});            // lookout openings
    const sgn=Math.sign(lat);g.box(2.4,7,9,{c:0x2e2b28,r:.9,R,at:Pa([lat-sgn*6.4,dk(z)+2.5,z])});g.cx(4.5,2.4,{c:0x2e2b28,r:.9,R:mulR(R,eul([0,0,PI/2])),at:Pa([lat-sgn*6.4,dk(z)+6,z])},16)}
  // approach spans: steel girders on granite piers beyond the pylons
  for(const e of[-1,1])for(let k=0;k<3;k++){const z=e*(S/2+30+k*22),p=Pd([0,0,z]);const gy=heightAt(p[0],p[2])-p[1]-1;if(gy<-3)for(const lat of[-W+2,W-2])g.box(5,-2.4-gy,6,{...GR,R:Rz(z),at:Pd([lat,(gy-2.4)/2,z])})}
  addStatic(g.mesh());flagRange(s0-40,s1+40,F_NOBRIDGE)}

/* Sydney Opera House (Utzon, 1973) on Bennelong Point: a pink granite podium with the Monumental Steps on its
   south side, and on it two groups of tiled shells side by side, the Concert Hall to the west and the Joan Sutherland
   Theatre to the east, plus a small group for the Bennelong restaurant by the steps. Every shell is a pair of
   half-shells symmetric about its hall's axis, each a curved triangle standing on a vertex, cut from one sphere; the
   main shells of each hall face north and south back to back, and their open mouths are closed by amber glass. */
function sailShell(g,C,RR,H,dir,o){   // one shell (both halves), its foot at C, height H, facing dir (+1 north, -1 south)
  const T=lp=>{const q=[lp[0]*dir,lp[1],lp[2]*dir];return[C[0]+RR[0]*q[0]+RR[6]*q[2],C[1]+q[1],C[2]+RR[2]*q[0]+RR[8]*q[2]]};
  // the spherical solution: each half-shell is a triangle cut from a sphere. Corners (in units of H, foot at the
  // origin): the foot on the axis, the tip at the front of the ridge, the outer corner down on the podium; the sphere's
  // centre is the point the three are equally far from, so every edge is an arc of one great circle.
  const F=[0,0,0],Tp=[0,H,.85*H],Cs=[0,-.55*H,.45*H],N=16,vid=(i,j)=>i*(i+1)/2+j;
  // the corners stay put; between them the skin bows out onto a big sphere centred well below the podium
  const sph=(p,r)=>add3(Cs,sc3(nrm3(sub3(p,Cs)),r)),rad=p=>Math.hypot(...sub3(p,Cs));
  for(const sx of[-1,1]){const Sd=[sx*.5*H,0,.78*H],rF=rad(F),rT=rad(Tp),rS=rad(Sd);
    const p=[],q=[],pi=[],qi=[];
    for(let i=0;i<=N;i++)for(let j=0;j<=i;j++){const u=i/N,v=i?j/i:0,wF=1-u,wT=u*(1-v),wS=u*v;const pt=sph(lerp3(lerp3(F,Tp,u),lerp3(F,Sd,u),v),(wF*rF+wT*rT+wS*rS)*(1+.16*(wF*wT+wT*wS+wS*wF)));
      const inn=add3(pt,sc3(nrm3(sub3(Cs,pt)),.35));p.push(...T(pt));q.push(...T(inn))}
    const flip=(sx*dir>0)!==(dir<0);
    for(let i=0;i<N;i++)for(let j=0;j<=i;j++){const a=vid(i,j),b=vid(i+1,j),c=vid(i+1,j+1),tri=[[a,b,c]];if(j<i)tri.push([a,c,vid(i,j+1)]);
      for(const[x,y,z]of tri){if((sx>0)!==(dir<0)){pi.push(x,y,z);qi.push(x,z,y)}else{pi.push(x,z,y);qi.push(x,y,z)}}}
    g.add({p,n:computeNormals(p,pi),i:pi},o.tile);g.add({p:q,n:computeNormals(q,qi),i:qi},o.under);
    // the amber glass closing the mouth: a fan from the floor under the tip up to the mouth's arc
    const gp=[...T([0,0,.8*H])],gi=[];const M=10;for(let k=0;k<=M;k++)gp.push(...T(sph(lerp3(Tp,Sd,k/M),((1-k/M)*rT+k/M*rS)*(1+.16*(1-k/M)*k/M))));
    for(let k=1;k<=M;k++)gi.push(0,k,k+1);const gi2=[];for(let k=0;k<gi.length;k+=3)gi2.push(gi[k],gi[k+2],gi[k+1]);
    g.add({p:gp,n:computeNormals(gp,gi),i:gi},o.glass);g.add({p:gp,n:computeNormals(gp,gi2),i:gi2},o.glass);
    for(let k=1;k<M;k+=3){const top=sph(lerp3(Tp,Sd,k/M),((1-k/M)*rT+k/M*rS)*(1+.16*(1-k/M)*k/M));g.seg(T(top),T([top[0],0,top[2]]),.1,{c:0x2a2520,r:.4,m:.6})}}}   // mullions
function buildOperaHouse(){const[x,z]=sydXY(-33.8572,151.2153);const y=heightAt(x,z)-.5;const g=new GB();const RR=eul([0,.35,0]);
  const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
  const PG={c:0xc89a82,r:.85,mode:3,R:RR},PGd={c:0xae836e,r:.85,mode:3,R:RR};
  // the podium: pink granite, the broad Monumental Steps down its south side to the forecourt
  const ph=7,L=84,Wd=52;g.box(Wd,ph,L,{...PG,at:P([0,ph/2,4])});g.box(Wd+1,.5,L+1,{...PGd,at:P([0,ph+.25,4])});
  for(let k=0;k<12;k++)g.box(Wd-4,ph*(1-k/12),1.1,{...PG,c:k%2?0xc89a82:0xbf927b,at:P([0,ph*(1-k/12)/2,4-L/2-.55-k*1.1])});
  g.box(Wd+20,.6,34,{...PGd,at:P([0,.3,4-L/2-26])});   // the forecourt
  const o={tile:{c:0xf3f0e6,r:.22,m:.04},under:{c:0xd9d3c3,r:.6},glass:{c:0x3a2a14,r:.05,m:.7}};
  // two halls side by side; along each axis, north to south: A1 and A2 face north, A3, A4 and the louvre shell face south
  for(const[hx,k]of[[-13,1],[13,.86]]){const base=[0,ph,0];
    for(const[zz,hh,dir]of[[16,.68,1],[-2,1,1],[-2,.82,-1],[-15,.62,-1],[-25,.42,-1]])sailShell(g,P([hx,ph,zz]),RR,26*k*hh,dir,o)}
  // the Bennelong restaurant's small group by the steps, on the west
  for(const[zz,hh,dir]of[[-40,.42,1],[-40,.36,-1]])sailShell(g,P([-21,ph,zz]),RR,26*hh,dir,o);
  addStatic(g.mesh())}
function buildCentral(st){const F=onGround(frS(st.s+20,34,0),-.5),P=lp=>placeIn(F,lp);const g=new GB();const SS={c:0xd2b48a,r:.85,mode:8};
  g.box(20,14,120,{...SS,R:F.R,at:P([0,7,0])});g.add(roofP(),{c:0x7a3a2a,mode:8,s:[22,4,122],R:F.R,at:P([0,14,0])});const T=placeIn(F,[0,0,-60]);
  g.box(11,48,11,{...SS,R:F.R,at:[T[0],T[1]+24,T[2]]});g.cyl(8,0,10,4,{c:0x7a6a50,rot:[0,Math.PI/4,0],at:[T[0],T[1]+53,T[2]]});
  for(let k=0;k<4;k++){const a=k*PI/2;const dir=[Math.sin(a),0,Math.cos(a)];const cp=add3([T[0],T[1]+40,T[2]],sc3(dir,5.6));g.cz(2.6,.2,{c:0xf4efe0,e:.3,R:basis(cross3([0,1,0],dir),[0,1,0],dir),at:cp},20)}
  addStatic(g.mesh());occupied.push([F.at[0],F.at[2],62])}
let URB=[];
// the line runs from Town Hall: Central is passed through, and every other station after Wynyard is closed,
// keeping North Sydney, Chatswood and Hornsby: 11 stops
/* Sydney's real skyline: the towers that make the city recognisable from the harbour and the line, each at its real
   street position (sydXY) and at .55 of its real height, so they stand in the same proportion to the Harbour Bridge
   (built at about half size). The random city blocks round them are kept lower (hmax ~100) so these read as the
   skyline. Returns the circles they take up, for buildDistrict to leave empty. */
function buildSydneySkyline(){const g=new GB();const HS=.55,YAW=-.12;const out=[];
  const GL=(c,r=.14,m=.4)=>({c,r,m,mode:9}),PL=c=>({c,r:.6,m:.2}),WH={c:0xeceae4,r:.5,m:.1};
  const freeAt=(x,z,r)=>{if(!okPlace(x,z,r)||heightAt(x,z)<SC.water+1.5||harbourDepth(x,z)>-r)return false;for(let a=0;a<8;a++){const px=x+Math.cos(a*.785)*r,pz=z+Math.sin(a*.785)*r;
    const[d,k]=nearestTrack(px,pz);if(d<14&&!(k>=0&&(TR.flag[k]&F_TUN)&&heightAt(px,pz)>TR.P[k][1]+12))return false}return true};
  const site=(name,lat,lon,r,fn,yaw=YAW)=>{let[x,z]=sydXY(lat,lon);let ok=freeAt(x,z,r);
    for(let t=1;!ok&&t<=6;t++)for(const[a,b]of[[1,0],[0,1],[-1,0],[0,-1]]){if(freeAt(x+a*t*8,z+b*t*8,r)){x+=a*t*8;z+=b*t*8;ok=true;break}}
    if(!ok){(SITES.skySkip=SITES.skySkip||[]).push(name);return}
    let y=1e9;for(let a=0;a<8;a++)y=Math.min(y,heightAt(x+Math.cos(a*.785)*r*.7,z+Math.sin(a*.785)*r*.7));y-=.3;const RR=eul([0,yaw,0]);
    const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
    // a granite plinth and the street-level lobby glazing, then the tower
    g.box(r*1.5,2,r*1.5,{c:0xb6b0a6,r:.85,mode:3,R:RR,at:P([0,-.6,0])});fn(P,RR,yaw);occupied.push([x,z,r]);out.push([x,z,r])};
  const box=(P,RR,w,h,d,y0,o,dx=0,dz=0)=>g.box(w,h,d,{...o,R:RR,at:P([dx,y0+h/2,dz])});
  const plant=(P,RR,w,d,y)=>{box(P,RR,w,3,d,y,{c:0x9aa0a6,r:.6,mode:6})};
  // Sydney Tower (Centrepoint, 309 m): a slender shaft inside a hyperboloid of steel cables, the gold turret near the top, the spire
  site('Sydney Tower',-33.8704,151.2089,22,(P,RR)=>{box(P,RR,40,15,38,0,GL(0x8c9aa4,.3,.3));box(P,RR,41,1,39,15,PL(0xcfcac0));
    const S0=16,T0=150;g.cyl(2.8,2.5,T0-S0,16,{c:0xd4d0c6,r:.5,m:.2,at:P([0,(S0+T0)/2,0])});
    for(let j=0;j<28;j++){const a=j/28*Math.PI*2;g.seg(P([Math.cos(a)*8,S0,Math.sin(a)*8]),P([Math.cos(a+2.2)*4,T0-3,Math.sin(a+2.2)*4]),.26,{c:0xb8bcc0,r:.4,m:.7})}
    const GOLD={c:0xd0a64a,r:.28,m:.85},DK={c:0x2a3640,r:.06,m:.6},TR_=10.5;g.cyl(2.8,TR_,5,32,{...GOLD,at:P([0,T0+2.5,0])});g.cyl(TR_,TR_,5,32,{...GOLD,at:P([0,T0+7.5,0])});
    g.cyl(TR_+.3,TR_+.3,4,32,{...DK,at:P([0,T0+12,0])});g.cyl(TR_,TR_,3.6,32,{...GOLD,at:P([0,T0+15.8,0])});g.cyl(TR_+.3,TR_+.3,3.2,32,{...DK,at:P([0,T0+19.2,0])});
    g.cyl(TR_,3.5,3.6,32,{...GOLD,at:P([0,T0+22.6,0])});g.cyl(1.1,.4,30,10,{c:0xe8e4dc,r:.4,m:.3,at:P([0,T0+39.4,0])});g.add(sphP(.7,8,6),{c:0xff3020,e:1.2,at:P([0,T0+54.6,0])})});
  // Crown Sydney (271 m), Barangaroo: a white glass sculpture of three twisting petals, swelling then tapering
  site('Crown Sydney',-33.8613,151.2017,20,(P,RR,yaw)=>{const N=36,H=271*HS;for(let i=0;i<N;i++){const u=(i+.5)/N,sw=1+.22*Math.sin(u*Math.PI)-.35*u*u;
      for(const k of[0,1,2]){const a=yaw+k*2.094+u*.9;const R2=eul([0,a,0]);g.box(16*sw,H/N+.25,10*sw,{...GL(0xe6ecef,.12,.35),R:R2,at:P([Math.sin(a)*4.6*sw,u*H,Math.cos(a)*4.6*sw])})}}
    g.box(36,10,34,{...GL(0x9fb0b8),R:RR,at:P([0,5,0])})});
  // One Sydney Harbour (R1, 247 m): slim white residential tower north of Crown
  site('One Sydney Harbour',-33.8598,151.2021,13,(P,RR)=>{const H=247*HS;g.cyl(11,10,H,24,{...GL(0xd8e2e6,.14,.35),s:[1,1,.7],at:P([0,H/2,0])});for(let y=6;y<H;y+=3.4)g.cyl(11.4,11.4,.35,24,{...WH,s:[1,1,.72],at:P([0,y,0])})});
  // the three International Towers (217, 178, 168 m), Barangaroo South: blue-grey glass with vertical sunshade fins
  for(const[n,lat,lon,h]of[['ITB 1',-33.8642,151.2022,217],['ITB 2',-33.8656,151.2025,178],['ITB 3',-33.8670,151.2027,168]])
    site(n,lat,lon,15,(P,RR)=>{const H=h*HS;box(P,RR,20,H,24,0,GL(0x6f8a9c));for(let t=-9;t<=9;t+=3)box(P,RR,.3,H-4,.9,2,{c:0xb89a6e,r:.7},t,12.4);for(let t=-9;t<=9;t+=3)box(P,RR,.3,H-4,.9,2,{c:0xb89a6e,r:.7},t,-12.4);plant(P,RR,10,10,H)});
  // Salesforce Tower (263 m), 180 George St: tall, slim, pale glass with white fins
  site('Salesforce Tower',-33.8619,151.2079,14,(P,RR)=>{const H=263*HS;box(P,RR,18,H,28,0,GL(0xb4c6d0,.12,.4));for(let t=-13;t<=13;t+=2.6)for(const s of[-1,1])box(P,RR,.8,H,.35,0,WH,s*9.2,t);box(P,RR,19,6,29,H,WH)});
  // Quay Quarter Tower (206 m): five glass boxes stacked and shifted, each turned to the harbour
  site('Quay Quarter',-33.8616,151.2104,15,(P,RR)=>{const H=206*HS,n=5;for(let i=0;i<n;i++)box(P,RR,22,H/n+.1,24,i*H/n,GL(0x8fb1bf,.1,.45),[0,3,-2,4,-1][i],[0,-3,2,-1,3][i]);plant(P,RR,12,12,H)});
  // Governor Phillip Tower (227 m): dark glass and grey stone, crowned by steel blades
  site('Governor Phillip Tower',-33.8637,151.2117,14,(P,RR)=>{const H=227*HS;box(P,RR,22,H-8,22,0,GL(0x37434c,.1,.5));box(P,RR,22.6,H-8,6,0,PL(0x8a8a86),0,0);
    for(const t of[-8,0,8])box(P,RR,1.2,20,18,H-8,{c:0xb8bcbe,r:.35,m:.7},t,0)});
  // 1 Bligh (139 m): an oval glass tower with its rooftop sunshade frame
  site('1 Bligh',-33.8646,151.2108,12,(P,RR,yaw)=>{const H=139*HS;g.cyl(12,12,H,32,{...GL(0xa8cccf,.08,.5),s:[1,1,.62],rot:[0,yaw,0],at:P([0,H/2,0])});
    for(let j=0;j<16;j++){const a=j/16*Math.PI*2;g.seg(P([Math.cos(a)*12,H,Math.sin(a)*7.4]),P([Math.cos(a)*10,H+9,Math.sin(a)*6]),.4,WH)}g.cyl(10.4,10.4,.6,32,{...WH,s:[1,1,.6],rot:[0,yaw,0],at:P([0,H+9,0])})});
  // Deutsche Bank Place (240 m): glass tower with the white steel frame standing up past the roof
  site('Deutsche Bank Place',-33.8657,151.2101,13,(P,RR)=>{const H=240*HS;box(P,RR,22,H-18,22,0,GL(0x6a8aa0));
    for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])box(P,RR,1.2,H,1.2,0,WH,a*11.4,b*11.4);for(let k=0;k<3;k++){const y=H-18+k*6;
      for(const[a,b,c,d]of[[-1,-1,1,-1],[-1,1,1,1],[-1,-1,-1,1],[1,-1,1,1]]){g.seg(P([a*11.4,y,b*11.4]),P([c*11.4,y+6,d*11.4]),.5,WH);g.seg(P([c*11.4,y,d*11.4]),P([a*11.4,y+6,b*11.4]),.5,WH)}}});
  // Chifley Tower (244 m): pink granite and blue glass, stepping in at the top, with its mast
  site('Chifley Tower',-33.8667,151.2120,15,(P,RR)=>{const H=244*HS;box(P,RR,26,H*.8,26,0,GL(0x5a7896,.16,.35));for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])box(P,RR,3,H*.8,3,0,PL(0xb59088),a*12,b*12);
    box(P,RR,20,H*.12,20,H*.8,GL(0x5a7896,.16,.35));box(P,RR,14,H*.08,14,H*.92,PL(0xb59088));g.cyl(.8,.3,16,8,{c:0xd8d8d4,r:.4,m:.5,at:P([0,H+8,0])})});
  // MLC Centre (228 m): white octagonal tower of vertical quartz-faced columns
  site('MLC Centre',-33.8686,151.2097,15,(P,RR,yaw)=>{const H=228*HS;g.cyl(13.5,13.5,H,8,{...GL(0x3e4a52,.1,.5),rot:[0,yaw+.39,0],at:P([0,H/2,0])});
    for(let j=0;j<16;j++){const a=yaw+j/16*Math.PI*2+.2;g.box(1.6,H,1.2,{...WH,rot:[0,a,0],at:P([Math.cos(a)*13.6,H/2,-Math.sin(a)*13.6])})}g.cyl(14,13,3,8,{...WH,rot:[0,yaw+.39,0],at:P([0,H+1.5,0])})});
  // Australia Square (170 m): the round tower, white ribs, the revolving restaurant on top
  site('Australia Square',-33.8654,151.2077,14,(P,RR)=>{const H=170*HS;g.cyl(12.5,12.5,H,40,{...GL(0x4a5862,.12,.4),at:P([0,H/2,0])});
    for(let j=0;j<20;j++){const a=j/20*Math.PI*2;g.box(.9,H,1.4,{...WH,rot:[0,-a,0],at:P([Math.cos(a)*12.6,H/2,Math.sin(a)*12.6])})}g.cyl(13.6,13.6,3,40,{c:0x2a3640,r:.06,m:.6,at:P([0,H+1.5,0])});g.cyl(14,12,1.2,40,{...WH,at:P([0,H+3.6,0])})});
  // Citigroup Centre (243 m), Park St: grey-green glass with a glass pyramid lantern
  site('Citigroup Centre',-33.8736,151.2076,15,(P,RR,yaw)=>{const H=243*HS;box(P,RR,24,H-16,24,0,GL(0x5f7c7a));for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1]])box(P,RR,a?1:25,H-16,b?1:25,0,PL(0x9aa29e),a*12,b*12);
    g.cyl(17,1,16,4,{...GL(0x8fb0b0,.08,.6),rot:[0,yaw+Math.PI/4,0],at:P([0,H-8,0])})});
  // World Tower (230 m) and Greenland Centre (235 m), at the south end of the city
  site('World Tower',-33.8762,151.2072,14,(P,RR)=>{const H=230*HS;box(P,RR,22,H-12,26,0,GL(0x4f6b80));box(P,RR,16,8,18,H-12,GL(0x4f6b80));box(P,RR,10,4,10,H-4,PL(0xa8acb0));g.cyl(.6,.2,14,8,{c:0xd8d8d4,r:.4,m:.5,at:P([0,H+7,0])})});
  site('Greenland Centre',-33.8742,151.2074,14,(P,RR)=>{const H=235*HS;box(P,RR,24,H,22,0,GL(0x8ea4b4,.1,.45));for(let y=12;y<H;y+=9)box(P,RR,24.6,.8,22.6,y,WH);box(P,RR,25,4,23,H,WH)});
  // North Sydney: Victoria Cross (168 m), 100 Mount St (150 m), Northpoint (150 m)
  site('Victoria Cross',-33.8393,151.2077,14,(P,RR)=>{const H=168*HS;box(P,RR,24,H,24,0,GL(0x45606e));for(let y=14;y<H;y+=14)box(P,RR,24.5,1,24.5,y,WH);plant(P,RR,12,12,H)},.2);
  site('100 Mount St',-33.8402,151.2085,14,(P,RR)=>{const H=150*HS;box(P,RR,22,H,30,0,GL(0x7d97a8,.1,.45));box(P,RR,22.6,H,4,0,PL(0xd8d4ca),0,-13);plant(P,RR,10,12,H)},.2);
  site('Northpoint',-33.8380,151.2081,14,(P,RR)=>{const H=150*HS;box(P,RR,26,H,20,0,{c:0x9a8a74,r:.6,m:.1,mode:9});box(P,RR,26.6,4,20.6,H,PL(0x7a6e60))},.2);
  if(!g.empty)addStatic(g.mesh());return out}
const SYD_SKIP=new Set(['Central','Milsons Point','Waverton','St Leonards','Roseville','Killara','Pymble','Warrawee','Waitara']);
const SYD_BUSY={'Town Hall':34,Wynyard:34,'North Sydney':30,Chatswood:30,Hornsby:26};
function sceneSydney(){SYD_AT=[0,0];URB=[['Central',650],['Town Hall',550],['Wynyard',550],['North Sydney',380],['St Leonards',260],['Chatswood',360],['Hornsby',240]].map(([n,r])=>{const q=SYD.find(e=>e[0]===n);const[x,z]=sydXY(q[1],q[2]);return[x,z,r]});const pts=SYD.map(([n,lat,lon,y])=>{const[x,z]=sydXY(lat,lon);return[x,y,z]});
  const stations=[];return{id:'sydney',closed:false,cell:24,margin:700,flatW:36,water:0,water3:0x0e4466,wshallow:0x2a8a9a,grass:true,
  sky:{top:0x2f7ad6,hor:0xc6def2,sun:[.45,.7,.5],sunC:0xfff2dc,gnd:0x6d7a50,cloud:.5,exp:.84,fog:1/3200},
  paveF(x,z){let w=0;for(const[cx,cz,r]of URB)w=Math.max(w,1-sstep(r*.55,r,Math.hypot(x-cx,z-cz)));return w*.45},grassK(x,z){let w=0;for(const[cx,cz,r]of URB)w=Math.max(w,1-sstep(r*.55,r,Math.hypot(x-cx,z-cz)));return 1-.6*w},
  g:{snowL:-999,sandL:1.2},tp:{grassA:0x3b5a2a,grassB:0x5f7a36,dry:0x8a8456,rock:0x8f7a5e,snow:0xffffff,sand:0xd9c08a,grav:0x8e8c86},pts,
  nat(x,z){const[lat]=sydLL(x,z);const ys=SYD.filter(q=>q[0]);let h=40;for(let k=0;k<ys.length-1;k++){const a=ys[k],b=ys[k+1];if(lat>=a[1]&&lat<=b[1]||lat<=a[1]&&lat>=b[1]){h=lerp(a[3],b[3],(lat-a[1])/(b[1]-a[1]));break}}
    if(lat<-33.8832)h=18;if(lat>-33.7030)h=104;if(lat<-33.858)h=Math.max(h,lerp(16,30,sstep(-33.8828,-33.8800,lat)));let u=0;for(const[cx,cz,r]of URB)u=Math.max(u,1-sstep(r*.7,r*1.3,Math.hypot(x-cx,z-cz)));h+=(6+fbm(x/400,z/400,4,91)*22*(1-.8*u))*(lat<-33.858?sstep(-33.8830,-33.8805,lat)*.8+.2:1)+fbm(x/90,z/90,3,92)*3*(1-u);
    const hd=harbourDepth(x,z);if(hd>-40)h=lerp(h,-14,sstep(-30,30,hd));return h},
  flags(){const sOf=name=>{const q=SYD.find(r=>r[0]===name);const[x,z]=sydXY(q[1],q[2]);return nearestS(x,z)};
    for(const r of SYD)if(r[0]&&!SYD_SKIP.has(r[0])){const s=sOf(r[0]);stations.push({name:r[0],s,len:platLen('sydney'),style:r[0]==='Town Hall'||r[0]==='Wynyard'?'under':'sydney',under:r[0]==='Town Hall'||r[0]==='Wynyard',sign:'#1c2b4a',signText:'#ffffff',people0:SYD_BUSY[r[0]]||18})}
    {const A=stations[0],B=stations[stations.length-1];A.s=Math.max(A.s,A.len/2+12);B.s=Math.min(B.s,TR.L-B.len/2-12)}
    flagRange(Math.max(sOf('Central'),100)+96,sOf('Wynyard')+250,F_TUN)},
  get stations(){return stations},
  rocks:{n:350,cols:[0xc8a070,0xb88f5e,0xd4b07e],size:[.5,2],dens:(x,z,h,d)=>{const[lat]=sydLL(x,z);return lat<-33.8?0:.6}},
  trees:{n:8000,t:[['gum',.5],['round',.35],['bush',.15]],dens:(x,z,h,d)=>{if(h<1.5)return 0;const[lat]=sydLL(x,z);if(lat<-33.86)return .05;return .55}},
  decorate(R){buildHarbourBridge();buildOperaHouse();{const q=SYD[0],[x,z]=sydXY(q[1],q[2]);buildCentral({s:Math.max(nearestS(x,z),100)})}
    const sky=buildSydneySkyline();const at=n=>{const q=SYD.find(r=>r[0]===n);return sydXY(q[1],q[2])};const cbd=at('Town Hall'),wy=at('Wynyard');buildDistrict((cbd[0]+wy[0])/2+90,(cbd[1]+wy[1])/2,{radius:600,hmax:105,avoid:sky,yaw:-.12,tree:'round',park:.03,dense:true});
    const cen=at('Central');buildDistrict(cen[0]+40,cen[1]-60,{radius:320,hmax:80,avoid:sky,yaw:-.12,towers:.6,park:.04,dense:true});
    {const urb=s=>{const p=trackAt(s);let u=0;for(const[cx,cz,r]of URB)u=Math.max(u,1-sstep(r*.6,r*1.15,Math.hypot(p[0]-cx,p[2]-cz)));return u};buildTrackside(0,TR.L,{w:urb,gap:22})}
    for(const[n,r,h,tw]of[['North Sydney',340,80,1],['Chatswood',290,120,.95],['St Leonards',230,105,.85],['Hornsby',200,50,.35]]){const p=at(n);buildDistrict(p[0]+50,p[1],{radius:r,hmax:h,towers:tw,yaw:.2,park:.04,dense:true,avoid:sky})}
    // suburbs of streets and bungalows round every old station site north of the harbour, and between them
    for(let k=0;k<SYD.length;k++){const r=SYD[k];if(!r[0]||['Central','Town Hall','Wynyard','Milsons Point'].includes(r[0]))continue;const[x,z]=sydXY(r[1],r[2]);
      const kk=nearestTrack(x,z)[1];const T=kk>=0?TR.T[kk]:[0,0,1];buildSuburb(x,z,{radius:r[0]==='North Sydney'?380:300,yaw:Math.atan2(T[0],T[2])+.08*((k%3)-1)})}
    addBoats(10,R,[-1200,-1200,800,-780],0x2f6b3a)}}}

/* ---------- scene: the Shinkansen high-speed line ----------
   ~28 km, mostly west to east: Shin-Minami (a big modern city) -> rice paddies and farm villages -> a mountain valley,
   climbing to about 80 m and down again -> along a river with forest on the far side of the line -> over the river on
   a long bridge -> Kitagawa. Gentle curves only (it's laid out for 300 km/h). */
const SHK_PTS=[[-14200,12,0],[-12600,12,40],[-11000,13,0],[-9000,15,-120],[-7000,17,-90],[-5000,22,40],[-3600,34,90],[-2000,58,10],[0,80,-100],
  [2000,60,-60],[3300,40,0],[4800,24,10],[6600,18,70],[8500,16,40],[10000,15,0],[11000,16,-280],[12100,14,-620],[14200,12,-700]];
function shkAt(x){const P=SHK_PTS;if(x<=P[0][0])return[P[0][1],P[0][2]];for(let k=0;k<P.length-1;k++){const a=P[k],b=P[k+1];if(x<=b[0]){const t=(x-a[0])/(b[0]-a[0]),u=t*t*(3-2*t);return[lerp(a[1],b[1],u),lerp(a[2],b[2],u)]}}const L=P[P.length-1];return[L[1],L[2]]}
/* the river: alongside the line on its south side through the river section, then on east under the bridge */
function shkRiverZ(x){return x<10000?shkAt(x)[1]-190+18*Math.sin(x/530):-190+26*Math.sin(x/700)}
const shkRiverOn=x=>sstep(2900,3500,x);
const SHK_VALLEY=x=>sstep(-4600,-3400,x)*(1-sstep(2800,4300,x));
function sceneShinkansen(){
  return{id:'shinkansen',closed:false,cell:24,margin:1300,flatW:30,water:0,water3:0x14485a,wshallow:0x3c8f8a,grass:true,ballast:0x8a867e,sleeper:0x6d6a66,bridgeCol:0x8a9096,
  sky:{top:0x3d7fd0,hor:0xcfe0ee,sun:[.4,.6,.35],sunC:0xfff3e0,gnd:0x6a7a58,cloud:.5,exp:.84,fog:1/3200},
  g:{snowL:-999,sandL:-999},tp:{grassA:0x3f6a2c,grassB:0x6a8c3a,dry:0x9a9a58,rock:0x6e6a64,snow:0xffffff,sand:0xb8a882,grav:0x7a7268},
  pts:SHK_PTS,
  nat(x,z){const[ty,tz]=shkAt(x);const dz=Math.abs(z-tz);
    // the land round the line sits a little below it and rolls gently; the valley walls rise steeply either side
    let h=ty-2.5+fbm(x/600,z/600,3,141)*7+fbm(x/120,z/120,2,142)*1.5;
    const v=SHK_VALLEY(x);h+=v*sstep(240,900,dz)*(300+220*fbm(x/400,z/400,3,143))*(.75+.25*sstep(-2500,-1000,x));
    h+=(1-v)*sstep(1400,2600,dz)*(60+60*fbm(x/700,z/700,2,144));
    // the river channel
    const on=shkRiverOn(x);if(on>0){const rz=shkRiverZ(x),d=Math.abs(z-rz);const bed=-3.5+Math.min(d,40)*.02;h=lerp(h,bed,on*(1-sstep(38,86,d)))}
    return h},
  flags(){},flatStations:true,post:(x,z,h)=>applyFlatSpots(x,z,h),
  paveF(x,z){const c1=Math.hypot(x+13300,z-80),c2=Math.hypot(x-13300,z+760);return .55*Math.max(1-sstep(700,950,c1),1-sstep(560,800,c2))},grassK(x,z){return 1-this.paveF(x,z)/.6},
  stations:[{name:'Shin-Minami',at:[-13650,30],len:platLen('shinkansen'),style:'city',people0:40},{name:'Kitagawa',at:[13650,-700],len:platLen('shinkansen'),style:'city',people0:36}],
  rocks:{n:700,cols:[0x8d8c88,0x7a7a78,0x9c9a94],size:[.5,2.8],dens:(x,z,h)=>SHK_VALLEY(x)*sstep(30,140,h-shkAt(x)[0])},
  /* forest along the river on the north side of the line, pines up the valley walls, a few trees in the farmland */
  trees:{n:26000,t:[['round',.5],['pine',.42],['bush',.08]],pick:(x,z,h,t)=>SHK_VALLEY(x)>.5&&t==='round'?'pine':t,
    dens:(x,z,h,d)=>{const[ty,tz]=shkAt(x);if(shkRiverOn(x)>0&&Math.abs(z-shkRiverZ(x))<95)return 0;if(Math.abs(x)>11800&&Math.abs(z-tz)<1100)return 0;
      const front=d<22?.38:1;const v=SHK_VALLEY(x);if(v>.3)return front*v*(h-ty<300?.75:.25);
      const forest=sstep(3400,4200,x)*(1-sstep(10300,10900,x))*sstep(10,40,z-tz);if(forest>0)return front*forest;
      return front*(x<-11000?0:.05)}},
  decorate(R){const A=STN[0],B=STN[1];
    for(const[st,c,r,hm]of[[A,[-13250,240],880,240],[B,[13350,-980],720,200]]){buildDistrict(c[0],c[1],{radius:r,hmax:hm,yaw:-.02,tree:'round',park:.04,dense:true,towers:1.1});buildShinStation(st)}
    buildTrackside(0,TR.L,{w:s=>{const p=trackAt(s);return Math.abs(p[0])>11300?1:0},gap:28,towers:.8});
    buildShinFarmland(R);buildRiverside(R);buildNoiseWalls()}}}
/* the station: a long island platform under a white wave-form roof, glass screens along the platform edges, and a
   glass-and-steel concourse building beside the tracks */
function buildShinStation(st){const g=new GB(),gl=new GB();const i0=sI(st.s-st.len/2),n=Math.round(st.len/TR.ds);
  for(let k=0;k<=n;k+=Math.max(2,Math.round(12/TR.ds))){const F=fr(idx(i0+k),3.9,1.0),P=lp=>placeIn(F,lp);g.cyl(.22,.22,6,10,{c:0xe8e9e7,r:.4,m:.3,R:F.R,at:P([0,3,0])});
    g.box(14,.5,Math.max(12,TR.ds*Math.round(12/TR.ds))+.2,{c:0xf2f3f1,r:.4,m:.2,R:mulR(F.R,eul([0,0,.04])),at:P([-1,6.3,0])});
    for(const sx of[-1,1])g.box(.6,.9,Math.max(12,TR.ds*Math.round(12/TR.ds))+.2,{c:0xd8dad8,r:.4,R:F.R,at:P([sx*6.9-1,6,0])})}
  for(let k=2;k<n-2;k+=Math.max(2,Math.round(6/TR.ds))){const F=fr(idx(i0+k),2.05,1.0);gl.box(.05,1.3,5.2,{c:0x9fc6d8,r:.05,m:.3,R:F.R,at:placeIn(F,[0,.65,0])});g.box(.12,.08,5.2,{c:0x8a8f96,r:.4,m:.5,R:F.R,at:placeIn(F,[0,1.32,0])})}
  for(let k=10;k<n-10;k+=Math.max(10,Math.round(30/TR.ds))){const F=fr(idx(i0+k),4.4,1.0),P=lp=>placeIn(F,lp);g.box(.2,.6,2.6,{c:0x1a2028,r:.3,R:F.R,at:P([0,4.6,0])});g.box(.22,.4,2.3,{c:0x6ad0ff,e:.5,R:F.R,at:P([0,4.6,0])})}
  const Fb=onGround(frS(st.s,-34,0)),Q=lp=>placeIn(Fb,lp);g.box(26,18,90,{c:0xd8dcdf,r:.3,m:.2,mode:9,R:Fb.R,at:Q([0,9,0])});gl.box(26.2,10,60,{c:0x8fb8cc,r:.05,m:.4,R:Fb.R,at:Q([0,6,0])});
  g.box(30,1,96,{c:0xf2f3f1,r:.4,R:Fb.R,at:Q([0,18.5,0])});for(let z=-42;z<=42;z+=12)g.box(.6,18,.6,{c:0x9aa0a6,r:.4,m:.5,R:Fb.R,at:Q([13.4,9,z])});
  g.box(4,.6,30,{c:0xf2f3f1,r:.4,R:Fb.R,at:Q([-15,4.5,0])});occupied.push([Fb.at[0],Fb.at[2],48]);
  addStatic(g.mesh());addStatic(gl.mesh({alpha:.5,cast:false,ds:true}))}
/* sound walls along the line through both cities */
function buildNoiseWalls(){const g=new GB();for(let k=0;k<TR.N;){const p=TR.P[k];if(Math.abs(p[0])>11300&&!(TR.flag[k]&F_BRIDGE)){let e=k;while(e<TR.N&&Math.abs(TR.P[e][0])>11300)e++;
    for(const sx of[-1,1])ribSharp(g,sx<0?[[-6.2,-.4],[-6.2,2.2],[-6.4,2.2],[-6.4,-.4]]:[[6.4,-.4],[6.4,2.2],[6.2,2.2],[6.2,-.4]],k,e-k,{c:0xb8bcc0,r:.7,mode:3});k=e}else k++}
  addStatic(g.mesh())}
/* farmland: patchwork rice paddies and vegetable fields on the terrain grid, farm compounds (a house with a dark tiled
   hip roof, a white kura storehouse, plastic greenhouse tunnels), a few small villages with a shrine and its red torii */
function buildShinFarmland(R){const g=new GB(),fg=new GB();const COLS=[0x3f7a2a,0x4f8a30,0x5c9636,0x7a9a3a,0xa89a42,0x5e4a32];let nf=0;
  for(let t=0;t<2600&&nf<70;t++){const x=-11000+R()*6200;const[ty,tz]=shkAt(x);const side=R()<.5?-1:1,off=60+R()*900;const z=tz+side*off;if(heightAt(x,z)<SC.water+1.5||nearestTrack(x,z)[0]<45||!okPlace(x,z,30))continue;
    const y=heightAt(x,z),yaw=R()*.3,RR=eul([0,yaw,0]);const P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
    g.box(11,4,8,{c:0xe8e0cc,r:.85,mode:2,R:RR,at:P([0,1.6,0])});g.add(roofP(),{c:0x3d4148,r:.7,mode:8,s:[13,3.2,10],R:RR,at:P([0,3.6,0])});g.box(11.4,.4,.3,{c:0x5a3a22,r:.8,R:RR,at:P([0,1,4.1])});
    g.box(5,5,5,{c:0xf2f0ea,r:.8,R:RR,at:P([-11,2.5,2])});g.add(roofP(),{c:0x3d4148,r:.7,mode:8,s:[6.4,2.4,6.4],R:RR,at:P([-11,5,2])});g.box(5.05,1.2,5.05,{c:0x2a2c30,r:.8,R:RR,at:P([-11,.6,2])});
    for(let k=0;k<(R()*4|0);k++)g.cz(2.6,16,{c:0xe8eef0,r:.2,m:.05,s:[1,1,1],R:RR,at:P([10+k*6,0,-14])},10);
    (SC.extraTrees=SC.extraTrees||[]).push([P([6,0,-6])[0],P([6,0,-6])[2],'round']);occupied.push([x,z,22]);
    for(let f=0;f<5;f++){const nx=3+(R()*5|0),nz=2+(R()*4|0),a=R()*6.28,dd=60+R()*120;const x0=Math.round((x+Math.cos(a)*dd-nx*TST/2-GX0)/TST)*TST+GX0,z0=Math.round((z+Math.sin(a)*dd-nz*TST/2-GZ0)/TST)*TST+GZ0;
      if(!fieldOk(x0,z0,nx,nz))continue;if(cropField(fg,x0,z0,nx,nz,COLS[R()*COLS.length|0])){for(let r=0;r<=nz;r++)for(let c=0;c<=nx;c++)occupied.push([x0+c*TST,z0+r*TST,TST*.55])}}
    nf++}
  // the patchwork: rice paddies and vegetable plots filling the land either side of the line, in blocks between farm tracks
  const PAD=[0x3f7a2a,0x4f8a30,0x5c9636,0x36702a,0x7a9a3a,0xa89a42,0x6a5236,0x58702e];
  for(let x=-11000;x<-4700;x+=TST*5)for(const side of[-1,1])for(let off=34;off<760;off+=TST*4){if(R()<.18)continue;const[ty,tz]=shkAt(x);const nx=4,nz=3;
    const x0=Math.round((x-GX0)/TST)*TST+GX0,z0=Math.round((tz+side*(off+nz*TST/2)-nz*TST/2-GZ0)/TST)*TST+GZ0;if(!fieldOk(x0,z0,nx-1,nz-1))continue;
    if(cropField(fg,x0,z0,nx-1,nz-1,PAD[R()*PAD.length|0]))for(let r=0;r<nz;r++)for(let c=0;c<nx;c++)occupied.push([x0+c*TST,z0+r*TST,TST*.55])}
  // villages: a cluster of houses, a shrine and its torii gate
  for(const vx of[-10200,-7600,-5600]){const[ty,tz]=shkAt(vx);const vz=tz+(vx%2?260:-260);if(!okPlace(vx,vz,40))continue;const y0=heightAt(vx,vz);
    for(let k=0;k<16;k++){const a=R()*6.28,r=20+R()*70,x=vx+Math.cos(a)*r,z=vz+Math.sin(a)*r;if(!okPlace(x,z,7))continue;const y=heightAt(x,z),RR=eul([0,R()*.4,0]);
      g.box(8,3.4,7,{c:[0xe8e0cc,0xd8d0bc,0xc9b89a][R()*3|0],r:.85,mode:2,R:RR,at:[x,y+1.4,z]});g.add(roofP(),{c:[0x3d4148,0x4a3a34,0x2f4a5a][R()*3|0],r:.7,mode:8,s:[9.6,2.6,8.6],R:RR,at:[x,y+3.1,z]});occupied.push([x,z,7])}
    const sx=vx+40,sz=vz+60;if(okPlace(sx,sz,10)){const y=heightAt(sx,sz);g.box(5,2.6,6,{c:0x8a5a30,r:.8,mode:2,at:[sx,y+1.3,sz]});g.add(roofP(),{c:0x2f5a4a,r:.6,s:[7,2.4,8],at:[sx,y+2.6,sz]});
      for(const dx of[-1.6,1.6])g.cyl(.18,.18,4.2,8,{c:0xd8382a,r:.6,at:[sx+dx,y+2.1,sz+12]});g.box(4.6,.3,.4,{c:0x2a2a2a,r:.6,at:[sx,y+4.3,sz+12]});g.box(4.0,.25,.3,{c:0xd8382a,r:.6,at:[sx,y+3.7,sz+12]});occupied.push([sx,sz,12])}}
  // utility poles along the farm roads beside the line
  for(let x=-11000;x<-4600;x+=55){const[ty,tz]=shkAt(x);const z=tz+48,y=heightAt(x,z);g.cyl(.14,.12,9,6,{c:0x9a958c,r:.8,at:[x,y+4.5,z]});g.box(.1,.1,1.6,{c:0x9a958c,r:.8,at:[x,y+8.6,z]})}
  addStatic(fg.mesh({cast:false}));addStatic(g.mesh())}
/* along the river: a riverside road and embankment path, a few fishing huts, boats, a weir */
function buildRiverside(R){const g=new GB();for(let x=3600;x<10200;x+=380){const rz=shkRiverZ(x);const z=rz-52,y=heightAt(x,z);if(y<1)continue;
    if(R()<.35){const RR=eul([0,R()*.5,0]);g.box(4,2.6,5,{c:0x7a5a3a,r:.85,mode:2,R:RR,at:[x,y+1.3,z]});g.add(roofP(),{c:0x3d4148,r:.7,s:[5,1.6,6],R:RR,at:[x,y+2.6,z]})}}
  for(let k=0;k<8;k++){const x=4000+R()*6000,z=shkRiverZ(x)+(R()-.5)*30;g.add(sphP(1,10,6),{c:[0xf2eee4,0x2f6a8a,0xc8443a][k%3],r:.6,s:[.8,.35,2.6],R:eul([0,R()*.6,0]),at:[x,.25,z]})}
  addStatic(g.mesh())}


/* ---------- scene: coal line ----------
   A colliery branch in green hills. At the bottom, the coal yard: the main line runs straight in past the
   unloading hopper to a turntable at the end; on the left, two sidings leave it through one set of points, the
   wagon road (where the empties wait) and the engine road (where the engine starts). The line then climbs into the
   hills to the pit: a winding tower and engine house, a washery, a conveyor up to the loading bin over the track,
   and a turntable at the top. Godot lays the sidings' rails and works the points (track.gd, jobs.gd). */
const COAL_PTS=[[-2400,20,0],[-2200,20,0],[-2000,20,0],[-1800,21,4],[-1550,25,40],[-1250,34,-20],[-950,46,50],[-620,60,-10],[-300,74,-90],[40,88,-40],[380,100,60],[720,110,30],[1040,117,-40],[1320,120,-60],[1600,120,-60],[1880,120,-60]];
const COAL={sp:330,tl:36,sid:[{off:-4.6,end:110,name:'Wagon siding'},{off:-9.2,end:226,name:'Engine siding'}]};
/* Steam-era Newcastle and the Hunter Valley: the yard sits on a terrace above the harbour (wharf, coal cranes, a collier
   and a barque, Nobbys lighthouse at the mouth), the town climbs the hill on the left (terraces, pubs, Christ Church
   Cathedral); the line then runs up the valley past vineyards and homesteads among the gums to the colliery. */
const HV_WHARF=[-2800,-1900];
const hvShore=x=>250+(1-sstep(HV_WHARF[0]-150,HV_WHARF[0],x)*(1-sstep(HV_WHARF[1],HV_WHARF[1]+150,x)))*30*Math.sin(x/260)+sstep(-1800,-1150,x)*1100;
const HV_NOBBYS=[-3020,640];
const hvTown=(x,z)=>(1-sstep(-1950,-1750,x))*sstep(-40,-60,z)*(1-sstep(-460,-520,z));
function sceneCoal(){return{id:'coal',closed:false,cell:20,margin:800,flatW:34,water:0,water3:0x1d4a5a,wshallow:0x4a8a80,grass:true,ballast:0x4f4c49,sleeper:0x5a564f,
  sky:{top:0x3f86d8,hor:0xd6dfe2,sun:[.42,.68,.4],sunC:0xfff0d6,gnd:0x6a6a3c,cloud:.55,exp:.84,fog:1/2000},
  g:{snowL:-999,sandL:1.4},tp:{grassA:0x4a6a2a,grassB:0x6e7c36,dry:0x8e8650,rock:0x7a6c5c,snow:0xffffff,sand:0xcdb98a,grav:0x5a5650},
  pts:COAL_PTS,
  /* the line climbs a valley: the floor follows the line's own rise, the hills either side get higher toward the pit;
     at the Newcastle end the right-hand side falls away to the harbour and Nobbys stands at its mouth */
  nat(x,z){const P=COAL_PTS;let k=0;while(k<P.length-2&&x>P[k+1][0])k++;const f=clamp((x-P[k][0])/(P[k+1][0]-P[k][0]),0,1);
    const y0=lerp(P[k][1],P[k+1][1],f),zc=lerp(P[k][2],P[k+1][2],f),rise=sstep(-2100,1300,x),off=Math.abs(z-zc);
    const harb=(z>zc?1:0)*(1-sstep(-1500,-1100,x));
    let h=y0-2.5+fbm(x/90,z/90,3,82)*2.5+sstep(50,320,off)*(25+70*rise)*(.65+.35*fbm(x/400,z/400,3,81))*(1-harb)+fbm(x/250,z/250,3,84)*6*sstep(40,120,off);
    const d=z-hvShore(x);if(d>-180){h=lerp(h,2.2,sstep(-180,-12,d));h=lerp(h,-7,sstep(-12,26,d))}
    const dn=Math.hypot(x-HV_NOBBYS[0],z-HV_NOBBYS[1]);if(dn<120)h=Math.max(h,lerp(28,-7,sstep(35,120,dn))+fbm(x/30,z/30,2,85)*2);
    return h},
  post(x,z,h){return applyFlatSpots(x,z,h)},
  paveF(x,z){let p=.5*hvTown(x,z);if(TR){const[d,k]=nearestTrack(x,z);if(k>=0){const s=k*TR.ds;if(s<COAL.sp+60)p=Math.max(p,.7*(1-sstep(16,26,d)));if(s>TR.L-330)p=Math.max(p,.7*(1-sstep(20,34,d)))}}return p},
  flags(){ttFlags();SITES.unload={c:128,half:30};SITES.load={c:TR.L-142,half:30};SITES.yard=COAL;
    for(let q=10;q<=COAL.sp+80;q+=20){const F=frS(q,-6,0);flatSpot(F,22,trackAt(q)[1]-.45)}
    for(let q=10;q<=240;q+=15){const F=frS(q,-22,0);flatSpot(F,12,trackAt(q)[1]-.45)}   // the storage roads and engine shed
    for(let q=TR.L-320;q<=TR.L-10;q+=20){const F=frS(q,-20,0);flatSpot(F,34,trackAt(q)[1]-.45)}},
  rocks:{n:700,cols:[0x8a7a62,0x6e6252,0x9a8a70],size:[.4,2.4],dens:(x,z,h)=>x<-1700?.15:.5},
  trees:{n:7000,t:[['gum',.62],['round',.24],['bush',.14]],
    dens:(x,z,h,d)=>{if(h<3)return 0;if(hvTown(x,z)>.2||(x<-1500&&z>60))return 0;return(d<22?.3:1)*(.12+.88*sstep(.05,.45,fbm(x/300,z/300,2,83)))}},
  decorate(R){SITES.tt=[buildTurntable(false),buildTurntable(true)];buildCoalYard(R);buildYardStock(R);buildColliery(R);buildNewcastle(R);buildHunter(R)}}}
/* the yard: the unloading hopper over the main line with a conveyor out to the stockpile, the yard office, a coaling
   stage and water tank by the engine road, lamps; everything kept clear of the sidings (left) and the loop (right) */
function buildCoalYard(R){const g=new GB();const S={c:0x5a5e62,r:.5,m:.5,mode:6},CL={c:0x7d8a8e,r:.5,m:.3,mode:6},RF={c:0x3d4a52,r:.55,m:.35,mode:6},CO={c:0x17171a,r:.95};
  const sU=SITES.unload.c,F=frS(sU,0,0),P=lp=>placeIn(F,lp);
  // the hopper house: a steel portal shed over the line, open at the ends, clad sides, a pit between the rails
  for(let z=-16;z<=16;z+=8)for(const x of[-3.9,3.9]){g.box(.4,8,.4,{...S,R:F.R,at:P([x,4,z])})}
  for(const x of[-4,4])g.box(.12,4.5,32.4,{...CL,R:F.R,at:P([x,5.6,0])});g.add(roofP(),{...RF,s:[9.4,2.4,33],R:F.R,at:P([0,8,0])});
  g.box(2.6,.1,30,{c:0x101012,r:.9,R:F.R,at:P([0,-.02,0])});for(let z=-14;z<=14;z+=1.2)g.box(2.4,.08,.12,{c:0x3a3a3a,m:.6,R:F.R,at:P([0,.05,z])});
  g.box(4,6,6,{...CL,R:F.R,at:P([7,3,-10])});g.add(roofP(),{...RF,s:[4.4,1.4,6.4],R:F.R,at:P([7,6,-10])});   // the control cabin
  // the conveyor from the pit out to the stockpile on the right, over the loop line, and the heap
  // (it comes up out of the ground in a transfer house beyond the loop line, so engines on the loop pass under nothing)
  const Ft=onGround(frS(sU+4,13,0));g.box(4,6,4,{...CL,R:Ft.R,at:placeIn(Ft,[0,3,0])});g.add(roofP(),{...RF,s:[4.4,1.2,4.4],R:Ft.R,at:placeIn(Ft,[0,6,0])});
  const a=placeIn(Ft,[0,5,0]),pile=onGround(frS(sU+20,58,0)),b=placeIn(pile,[0,15,0]);conveyor(g,a,b);
  g.cyl(22,0,15,28,{...CO,R:pile.R,at:placeIn(pile,[0,7.5,0])});for(let k=0;k<26;k++){const q=placeIn(pile,[(R()-.5)*38,0,(R()-.5)*38]);g.add(sphP(1.2+R()*1.4,7,5),{...CO,s:[1,.5,1],at:[q[0],heightAt(q[0],q[2])+.3,q[2]]})}
  // the yard office, by the main line on the right just past the points
  const Fo=onGround(frS(COAL.sp+40,22,0));g.box(14,5,8,{c:0xa65a3a,r:.85,mode:8,R:Fo.R,at:placeIn(Fo,[0,2.5,0])});g.add(roofP(),{c:0x3a3e44,r:.6,s:[15,3,9],R:Fo.R,at:placeIn(Fo,[0,5,0])});
  for(const x of[-4,0,4])g.box(1.4,1.4,.1,{c:0x26323c,r:.1,m:.4,R:Fo.R,at:placeIn(Fo,[x,2.8,-4.05])});
  // at the end of the engine road: a water tank on its tower and a coaling stage
  const Fw=onGround(frS(COAL.sid[1].end+12,-15.5,0));for(const x of[-2,2])for(const z of[-2,2])g.box(.4,7,.4,{...S,R:Fw.R,at:placeIn(Fw,[x,3.5,z])});
  g.cyl(3.2,3.2,4,20,{c:0x3e4246,r:.6,m:.4,R:Fw.R,at:placeIn(Fw,[0,9,0])});g.seg(placeIn(Fw,[3,10,0]),placeIn(Fw,[5.6,7,0]),.35,{c:0x2a2c2f,m:.4});
  const Fc=onGround(frS(COAL.sid[1].end+50,-16,0));g.box(5,4.5,18,{c:0x4a3a2c,r:.9,mode:2,R:Fc.R,at:placeIn(Fc,[0,2.25,0])});g.box(5.2,.6,18.2,{...S,R:Fc.R,at:placeIn(Fc,[0,4.8,0])});
  for(let k=0;k<5;k++)g.box(1.4,1.1,1.1,{c:0x2a2c2f,m:.3,R:Fc.R,at:placeIn(Fc,[-1.2,5.6,-6+k*3])});
  // lamps along the yard
  for(let s=60;s<COAL.sp+40;s+=60){const Fl=onGround(frS(s,s<230?-12.6:-14,0));g.cyl(.12,.12,8,8,{...S,at:placeIn(Fl,[0,4,0])});g.box(.8,.25,.4,{c:0x2a2c2f,R:Fl.R,at:placeIn(Fl,[.3,8,0])});g.box(.6,.06,.3,{c:0xfff2c0,e:1.2,R:Fl.R,at:placeIn(Fl,[.3,7.85,0])})}
  addStatic(g.mesh());
  for(let s=0;s<COAL.sp+60;s+=10){for(const lat of[-9,4,9]){const Fo2=frS(s,lat,0);occupied.push([Fo2.at[0],Fo2.at[2],lat<0?14:9])}}
  occupied.push([pile.at[0],pile.at[2],30],[Fo.at[0],Fo.at[2],12],[Fw.at[0],Fw.at[2],8],[Fc.at[0],Fc.at[2],14])}
/* ---------- the rest of the yard: storage roads with parked trains, and a brick engine shed ----------
   Three roads left of the engine siding (scenery only, not joined to the player's points): a long rake of loaded
   coal wagons and a guard's van, a set of red carriages, the empties; two steam engines at and in the shed. */
const YARD_ROADS=[-16,-21,-26],SHED=[165,215];
function yardRoad(g,lat,s0,s1){const n=Math.ceil((s1-s0)/4);for(let k=0;k<n;k++){const s=s0+k*4+2,F=frS(s,lat,0),P=lp=>placeIn(F,lp);
    g.box(3.4,.3,4.05,{c:0x4f4c49,r:.95,R:F.R,at:P([0,-.32,0])});for(let z=-1.75;z<2;z+=.7)g.box(2.5,.12,.24,{c:0x5a4a3a,r:.9,mode:2,R:F.R,at:P([0,-.12,z])});
    for(const x of[-.7175,.7175])g.box(.08,.18,4.02,{c:0x8a8f96,r:.35,m:.85,R:F.R,at:P([x,.03,0])})}
  for(const sb of[s0,s1]){const F=frS(sb,lat,0),P=lp=>placeIn(F,lp);g.box(2.6,.5,.4,{c:0xb02a1f,r:.6,R:F.R,at:P([0,.95,0])});
    for(const x of[-.72,.72])g.box(.25,1,.25,{c:0x2a2c2e,m:.4,R:F.R,at:P([x,.5,0])})}}
const RX=F=>mulR(F.R,eul([0,0,PI/2]));
function wheelset(g,F,z,r){for(const x of[-.75,.75])g.cx(r,.14,{c:0x1c1c1c,m:.5,R:RX(F),at:placeIn(F,[x,.12+r,z])},12)}
function coalWagon(g,F,full){const P=lp=>placeIn(F,lp),W={c:0x3a2e26,r:.92,mode:2,R:F.R};
  g.box(2.1,.3,5.6,{c:0x1e1e20,m:.3,R:F.R,at:P([0,1.0,0])});g.box(2.6,1.7,5.8,{...W,at:P([0,2.05,0])});
  for(const z of[-2.9,-1,1,2.9])g.box(2.66,1.72,.12,{c:0x1e1e20,m:.4,R:F.R,at:P([0,2.05,z])});
  if(full){g.box(2.4,.3,5.6,{c:0x141416,r:.95,R:F.R,at:P([0,2.95,0])});g.add(sphP(1,8,5),{c:0x141416,r:.95,s:[1.1,.35,2.4],R:F.R,at:P([0,3.05,0])})}
  for(const z of[-3.05,3.05])for(const x of[-.85,.85])g.cyl(.12,.12,.35,6,{c:0x2a2c2e,m:.5,R:mulR(F.R,eul([PI/2,0,0])),at:P([x,1.05,z])});
  wheelset(g,F,-1.8,.45);wheelset(g,F,1.8,.45)}
function guardsVan(g,F){const P=lp=>placeIn(F,lp);g.box(2.1,.3,6.2,{c:0x1e1e20,m:.3,R:F.R,at:P([0,1.0,0])});
  g.box(2.6,2.4,4.6,{c:0x6a2a1e,r:.85,mode:2,R:F.R,at:P([0,2.4,-.6])});g.box(2.8,.2,6.4,{c:0x4a4e52,r:.6,R:F.R,at:P([0,3.7,0])});
  for(const x of[-1.1,1.1])g.box(.1,2.4,.1,{c:0x2a2c2e,R:F.R,at:P([x,2.4,2.9])});g.box(2.6,.8,.08,{c:0x2a2c2e,m:.4,R:F.R,at:P([0,1.6,3.05])});
  for(const sd of[-1,1])g.box(.06,.7,.9,{c:0x26323c,m:.4,r:.1,R:F.R,at:P([sd*1.32,2.8,-1.4])});wheelset(g,F,-2,.45);wheelset(g,F,2,.45)}
function carriage(g,F){const P=lp=>placeIn(F,lp),C={c:0x6a1e1a,r:.75,R:F.R};
  g.box(2.4,.4,17.6,{c:0x1e1e20,m:.3,R:F.R,at:P([0,1.05,0])});g.box(2.8,2.5,17.8,{...C,at:P([0,2.5,0])});
  g.add(cylP(1.55,1.55,17.9,16),{c:0x4a4e52,r:.7,s:[1,1,.28],R:mulR(F.R,eul([PI/2,0,0])),at:P([0,3.75,0])});
  for(let k=-6;k<=6;k++)for(const sd of[-1,1])g.box(.06,.9,.9,{c:0x26323c,m:.4,r:.1,R:F.R,at:P([sd*1.42,2.9,k*1.3])});
  for(const sd of[-1,1])g.box(.04,.08,17.6,{c:0xc8a040,m:.6,R:F.R,at:P([sd*1.42,2.3,0])});
  for(const z of[-6.5,6.5]){wheelset(g,F,z-.9,.42);wheelset(g,F,z+.9,.42)}}
function steamLoco(g,F){const P=lp=>placeIn(F,lp),BK={c:0x18181a,r:.55,m:.3,R:F.R},AX=mulR(F.R,eul([PI/2,0,0]));
  g.box(2.2,.35,11,{...BK,at:P([0,1.3,.6])});g.box(2.7,.12,10.4,{...BK,at:P([0,1.62,.6])});
  g.cyl(.82,.82,6.6,16,{...BK,R:AX,at:P([0,2.55,1.5])});g.cyl(.88,.88,1.3,16,{...BK,R:AX,at:P([0,2.55,5.2])});
  g.cyl(.3,.24,1.2,10,{...BK,at:P([0,3.85,5.3])});g.cyl(.36,.4,.6,10,{...BK,at:P([0,3.55,2.4])});g.cyl(.28,.3,.55,10,{c:0xb08a3a,m:.7,r:.3,R:F.R,at:P([0,3.55,.6])});
  g.box(2.7,.6,.25,{c:0xb02a1f,r:.6,R:F.R,at:P([0,1.35,6.15])});
  g.box(2.6,2.3,2.6,{...BK,at:P([0,2.75,-3.4])});g.box(2.9,.15,3,{...BK,at:P([0,3.98,-3.4])});
  for(const sd of[-1,1])g.box(.06,.8,.8,{c:0x26323c,m:.4,r:.1,R:F.R,at:P([sd*1.31,3.1,-3])});
  for(const z of[3.1,1.4,-.3,-2])for(const x of[-.78,.78])g.cx(.7,.16,{c:0x18181a,m:.4,R:RX(F),at:P([x,.82,z])},14);
  for(const x of[-.78,.78])g.box(.06,.12,5.4,{c:0x9a9a9a,m:.8,r:.3,R:F.R,at:P([x*1.16,.85,.55])});
  wheelset(g,F,4.9,.42);
  const T=lp=>P([lp[0],lp[1],lp[2]-8.6]);g.box(2.6,2.2,5.8,{...BK,at:T([0,2.2,0])});g.box(2.3,.5,4.4,{c:0x141416,r:.95,R:F.R,at:T([0,3.45,.4])});
  for(const z of[-2,0,2])for(const x of[-.75,.75])g.cx(.5,.14,{c:0x18181a,m:.4,R:RX(F),at:T([x,.62,z])},12);
}
function buildYardStock(R){const g=new GB(),B={c:0x8e4a34,r:.88,mode:8};
  yardRoad(g,YARD_ROADS[0],12,205);yardRoad(g,YARD_ROADS[1],12,SHED[1]-2);yardRoad(g,YARD_ROADS[2],12,SHED[1]-2);
  const at=(s,lat,rev)=>{const F=frS(s,lat,0);return rev?{at:F.at,R:mulR(F.R,eul([0,PI,0]))}:F};
  // road 1: twenty loaded coal wagons and the guard's van, ready to go to the wharf
  let s=20;for(let k=0;k<20;k++,s+=6.7)coalWagon(g,at(s,YARD_ROADS[0]),true);guardsVan(g,at(s+.3,YARD_ROADS[0]));
  // road 2: a set of four red carriages, and an engine at the shed door
  for(let k=0;k<4;k++)carriage(g,at(26+k*18.8,YARD_ROADS[1]));steamLoco(g,at(SHED[0]-3,YARD_ROADS[1],true));
  // road 3: the empties back from the wharf, and a second engine inside the shed
  for(let k=0;k<12;k++)coalWagon(g,at(22+k*6.7,YARD_ROADS[2]),false);steamLoco(g,at(SHED[0]+20,YARD_ROADS[2],true));
  // the engine shed over roads 2 and 3: brick side walls with arched windows, a back wall, a gabled roof with smoke vents
  {const sc=(SHED[0]+SHED[1])/2,L=SHED[1]-SHED[0],F=frS(sc,-23.5,0),P=lp=>placeIn(F,lp);
    for(const x of[-4.9,4.9]){g.box(.5,7,L,{...B,R:F.R,at:P([x,3.5,0])});for(let z=-L/2+4;z<L/2-2;z+=5)g.box(.08,2.4,1.6,{c:0x26323c,r:.1,m:.4,R:F.R,at:P([x*1.052,4,z])})}
    g.box(10.3,7,.5,{...B,R:F.R,at:P([0,3.5,L/2])});
    for(const x of[-2.5,2.5]){g.box(.8,7,.6,{...B,R:F.R,at:P([x*2,3.5,-L/2])});g.box(4.2,1.4,.6,{...B,R:F.R,at:P([x,6.3,-L/2])})}
    g.box(.6,7,.6,{...B,R:F.R,at:P([0,3.5,-L/2])});
    g.add(roofP(),{c:0x4a4e52,r:.6,m:.3,s:[11.2,3.4,L+.6],R:F.R,at:P([0,7,0])});
    for(let z=-L/2+6;z<L/2;z+=12){g.box(1.6,1.2,3,{c:0x3a3c3e,r:.7,R:F.R,at:P([0,10.6,z])})}
    occupied.push([F.at[0],F.at[2],L/2+4])}
  addStatic(g.mesh());
  for(let q=10;q<=SHED[1]+10;q+=10)for(const lat of YARD_ROADS){const F=frS(q,lat,0);occupied.push([F.at[0],F.at[2],4])}}
/* the colliery at the top: the loading bin over the line fed by a conveyor from the washery, the winding tower over the
   shaft with its engine house and chimney, a spoil heap, the pit-head baths and offices; all left of the line, as the
   run-round loop is on the right */
function buildColliery(R){const g=new GB();const S={c:0x5a5e62,r:.5,m:.5,mode:6},BR={c:0x8a4a32,r:.85,mode:8},CO={c:0x17171a,r:.95},RF={c:0x3a3e44,r:.6,m:.3,mode:6};
  const sL=SITES.load.c,F=frS(sL,0,0),P=lp=>placeIn(F,lp);
  // the loading bin: a steel box on four legs over the track, a roof, the chute down to the wagons
  for(const x of[-3.6,3.6])for(const z of[-3,3])g.box(.6,16,.6,{...S,R:F.R,at:P([x,8,z])});g.box(8,6,7,{c:0x3c3f42,r:.6,m:.4,mode:6,R:F.R,at:P([0,14,0])});
  g.add(roofP(),{...S,s:[8.4,2.5,7.4],R:F.R,at:P([0,17,0])});g.cyl(1.6,.5,2.5,12,{...S,R:F.R,at:P([0,9.8,0])});g.box(1,1.6,1,{...S,R:F.R,at:P([0,7.9,0])});
  SITES.chute=P([0,6.4,0]);
  // the washery on the left and its conveyor up to the bin; the coal stockpile beside it
  const Fw=onGround(frS(sL+30,-42,0));g.box(22,16,18,{c:0x6a6e70,r:.6,m:.3,mode:6,R:Fw.R,at:placeIn(Fw,[0,8,0])});g.add(roofP(),{...RF,s:[23,4,19],R:Fw.R,at:placeIn(Fw,[0,16,0])});
  for(let k=0;k<4;k++)g.box(.1,1.2,14,{c:0x26323c,r:.1,m:.4,R:Fw.R,at:placeIn(Fw,[11.05,4+k*3.2,0])});
  conveyor(g,placeIn(Fw,[10,14,0]),P([-3,17,0]));
  const pile=onGround(frS(sL-40,-46,0));g.cyl(20,0,13,28,{...CO,R:pile.R,at:placeIn(pile,[0,6.5,0])});
  // the winding tower: a steel headframe over the shaft with its sheave wheels, the brick engine house and chimney
  const Fh=onGround(frS(sL+90,-60,0));lattice(g,Fh.at,34,5,{c:0x2c2f33,r:.5,m:.5});
  for(const x of[-1.2,1.2]){const c=placeIn(Fh,[x,33,0]);g.add(torP(3,.25,24,6),{c:0x2c2f33,m:.6,r:.4,R:mulR(Fh.R,eul([0,PI/2,0])),at:c});g.cx(.4,.8,{c:0x2c2f33,R:Fh.R,at:c},10)}
  g.box(6,4,6,{...BR,R:Fh.R,at:placeIn(Fh,[0,2,0])});
  const Fe=onGround(frS(sL+90,-92,0));g.box(16,11,12,{...BR,R:Fe.R,at:placeIn(Fe,[0,5.5,0])});g.add(roofP(),{c:0x4a3a34,r:.7,s:[17,4,13],R:Fe.R,at:placeIn(Fe,[0,11,0])});
  for(const z of[-3.5,0,3.5])g.box(.1,4,1.6,{c:0x26323c,r:.1,m:.4,R:Fe.R,at:placeIn(Fe,[8.05,6,z])});
  g.seg(placeIn(Fe,[6,9,0]),placeIn(Fh,[0,33,0]),.12,{c:0x1a1a1a,m:.7});g.seg(placeIn(Fe,[6,9.5,0]),placeIn(Fh,[0,33.5,0]),.12,{c:0x1a1a1a,m:.7});
  const Fc=onGround(frS(sL+125,-92,0));g.cyl(2.6,1.7,38,16,{...BR,R:Fc.R,at:placeIn(Fc,[0,19,0])});g.cyl(1.9,1.9,1.2,16,{c:0x5a3022,R:Fc.R,at:placeIn(Fc,[0,38.5,0])});
  // the pit-head baths and offices, a spoil heap behind, mine cars on a short track
  const Fb=onGround(frS(sL-10,-90,0));g.box(26,7,12,{...BR,R:Fb.R,at:placeIn(Fb,[0,3.5,0])});g.add(roofP(),{c:0x4a3a34,r:.7,s:[27,3,13],R:Fb.R,at:placeIn(Fb,[0,7,0])});
  for(let k=-5;k<=5;k++)g.box(1.2,1.6,.1,{c:0x26323c,r:.1,m:.4,R:Fb.R,at:placeIn(Fb,[k*2.2,4,-6.05])});
  const Fs=onGround(frS(sL+60,-170,0));g.cyl(55,0,32,24,{c:0x2a2826,r:.95,s:[1,1,.7],R:Fs.R,at:placeIn(Fs,[0,16,0])});
  for(let k=0;k<6;k++){const Fm=onGround(frS(sL+70+k*3.4,-48,0));g.box(1.6,1.1,2.6,{c:0x3a3c3e,m:.3,R:Fm.R,at:placeIn(Fm,[0,1.1,0])});g.box(1.4,.5,2.4,{...CO,R:Fm.R,at:placeIn(Fm,[0,1.8,0])})}
  addStatic(g.mesh());
  occupied.push([F.at[0],F.at[2],12],[Fw.at[0],Fw.at[2],20],[pile.at[0],pile.at[2],26],[Fh.at[0],Fh.at[2],10],[Fe.at[0],Fe.at[2],14],[Fc.at[0],Fc.at[2],6],[Fb.at[0],Fb.at[2],18],[Fs.at[0],Fs.at[2],60]);
  for(let s=TR.L-340;s<TR.L;s+=10)for(const lat of[4,9]){const Fo=frS(s,lat,0);occupied.push([Fo.at[0],Fo.at[2],9])}}   // the run-round loop

/* ---------- Newcastle, steam era ---------- */
const wF=(x,z,yaw=0,dy=0)=>({at:[x,heightAt(x,z)+dy,z],R:eul([0,yaw,0])});
function hvTerrace(g,F,w,col,R){const P=lp=>placeIn(F,lp);const BR={c:col,r:.88,mode:8,R:F.R};
  g.box(w,7.2,10,{...BR,at:P([0,2.6,0])});g.add(roofP(),{c:0x6a6e72,r:.55,m:.35,s:[w+.3,2.2,10.4],R:F.R,at:P([0,6.2,0])});
  g.box(.5,1.6,.9,{...BR,at:P([w/2-.6,8.6,-1])});                                                     // chimney
  g.box(w,.15,2.4,{c:0x5c6064,r:.5,m:.4,R:F.R,at:P([0,3.3,-6.1])});g.box(w,.12,2.4,{c:0x5c6064,r:.5,m:.4,R:F.R,at:P([0,6.0,-6.1])});
  for(const x of[-w/2+.2,w/2-.2])g.box(.14,5.8,.14,{c:0xe8e2d0,R:F.R,at:P([x,3.1,-7.2])});
  g.box(w-.4,.9,.06,{c:0x2a2c2e,m:.5,R:F.R,at:P([0,3.9,-7.2])});                                      // iron lace balcony rail
  for(const y of[1.6,4.6]){g.box(1.1,1.5,.08,{c:0x26323c,r:.1,m:.4,R:F.R,at:P([-w/4,y,-5.03])});g.box(1,2,.08,{c:0x3a2418,R:F.R,at:P([w/4,y-.2,-5.03])})}}
function hvPub(g,F){const P=lp=>placeIn(F,lp);const C={c:0xd8c8a0,r:.85,mode:7,R:F.R};
  g.box(14,9,14,{...C,at:P([0,4.5,0])});g.box(14.4,.8,14.4,{c:0x8a3a2a,R:F.R,at:P([0,9.2,0])});
  for(const[a,b,w,d]of[[0,-8.2,16,2.6],[-8.2,0,2.6,16]]){g.box(w,.15,d,{c:0x5c6064,m:.4,R:F.R,at:P([a,3.4,b])});g.box(w,.12,d,{c:0x5c6064,m:.4,R:F.R,at:P([a,7,b])});
    g.box(w===16?w:.06,.9,w===16?.06:d,{c:0x2a2c2e,m:.5,R:F.R,at:P([a+(w===16?0:-1.2),4,b+(w===16?-1.2:0)])})}
  for(const[x,z]of[[-9.4,-9.4],[-9.4,-1],[-1,-9.4],[6,-9.4],[-9.4,6]])g.box(.18,6.8,.18,{c:0xe8e2d0,R:F.R,at:P([x,3.4,z])});
  for(let k=-2;k<=2;k++)for(const y of[2,6])g.box(1.3,1.8,.08,{c:0x26323c,r:.1,m:.4,R:F.R,at:P([k*2.6,y,-7.05])})}
function buildNewcastle(R){const g=new GB(),rd=new GB();
  // the wharf: a stone quay and timber deck along the shore, four hydraulic coal cranes over the water
  const zq=hvShore(-2300),[x0,x1]=HV_WHARF;
  g.box(x1-x0,9.6,4,{c:0x8a8272,r:.95,mode:7,at:[(x0+x1)/2,-2.6,zq+2]});
  g.box(x1-x0,.5,14,{c:0x5a4a3a,r:.9,mode:2,at:[(x0+x1)/2,2.3,zq+9]});
  for(let x=x0+6;x<x1;x+=12)for(const dz of[3,9,15])g.box(.5,10,.5,{c:0x3a2e24,r:.9,at:[x,-2.8,zq+dz]});
  for(let x=x0+40;x<x1;x+=40)g.cyl(.35,.4,.9,10,{c:0x2a2c2e,m:.5,at:[x,2.9,zq+15]});                   // bollards
  for(const cx of[-2560,-2440,-2320,-2200]){const b=[cx,2.55,zq+8];lattice(g,b,16,2.2,{c:0x5a4a3a,r:.8});
    g.box(3.6,3,4,{c:0x6a3a2a,r:.8,mode:8,at:[cx,19,zq+8]});g.add(roofP(),{c:0x4a4e52,r:.6,m:.3,s:[4,1.4,4.4],at:[cx,20.5,zq+8]});
    g.seg([cx,18,zq+9],[cx,23,zq+26],.35,{c:0x3a3e42,m:.5});g.seg([cx,21,zq+8],[cx,23,zq+26],.12,{c:0x1a1a1a,m:.6});
    g.seg([cx,23,zq+26],[cx,13,zq+26],.05,{c:0x1a1a1a,m:.6});g.box(2.4,2,2.4,{c:0x2a2c2e,m:.4,at:[cx,12,zq+26]});g.box(2.2,.6,2.2,{c:0x17171a,r:.95,at:[cx,13.2,zq+26]})}
  // a coal rail siding along the wharf: rails and a few loaded wagons waiting for the cranes
  for(const dz of[6.5,8.1])g.box(x1-x0-40,.18,.12,{c:0x5a5a5a,m:.7,at:[(x0+x1)/2,2.65,zq+dz]});
  for(let k=0;k<7;k++){const x=-2600+k*8.6;g.box(7.4,2.2,2.6,{c:0x4a3a2c,r:.9,mode:2,at:[x,4.1,zq+7.3]});g.box(7,.6,2.3,{c:0x17171a,r:.95,at:[x,5.3,zq+7.3]});
    for(const dx of[-2.6,2.6])g.cx(.45,2.4,{c:0x1c1c1c,at:[x+dx,3.2,zq+7.3]},10)}
  // the collier alongside: black hull, red boot-topping, white bridge, a tall funnel, two masts with derricks
  {const cx=-2380,cz=zq+34,L=88,B=13;g.box(L,7,B,{c:0x1a1a1c,r:.6,at:[cx,1.5,cz]});g.box(L+.2,1.2,B+.2,{c:0x8a2a1e,r:.6,at:[cx,-1.6,cz]});
    g.add(sphP(1,16,8),{c:0x1a1a1c,r:.6,s:[10,3.5,B/2],at:[cx+L/2,3.2,cz]});g.box(L,.4,B-.4,{c:0x6a5a48,r:.9,at:[cx,5.2,cz]});
    g.box(12,6,B-2,{c:0xeeeae0,r:.6,at:[cx-4,8.2,cz]});g.box(8,2.6,B-1,{c:0xeeeae0,r:.6,at:[cx-4,12.4,cz]});for(let k=-3;k<=3;k++)g.box(.06,.9,1,{c:0x26323c,m:.4,at:[cx+.05,12.6,cz+k*1.6]});
    g.cyl(1.6,1.7,10,16,{c:0x1a1a1c,r:.5,at:[cx-14,13,cz]});g.cyl(1.66,1.66,1.6,16,{c:0xb8302a,r:.5,at:[cx-14,15.5,cz]});
    for(const mx of[cx+26,cx-34]){g.cyl(.3,.4,20,8,{c:0x8a6a4a,at:[mx,15,cz]});g.seg([mx,9,cz],[mx+(mx>cx?-10:10),6,cz],.18,{c:0x8a6a4a})}
    g.box(16,2.4,B-1,{c:0xeeeae0,r:.6,at:[cx-L/2+9,6.4,cz]})}
  // a barque at the far end of the wharf: hull, three masts with their yards
  {const cx=-2730,cz=zq+30,L=56,B=10;g.box(L,5.5,B,{c:0x2a2e36,r:.6,at:[cx,1,cz]});g.box(L+.1,.6,B+.1,{c:0xe8e2d0,at:[cx,3.1,cz]});
    g.add(sphP(1,16,8),{c:0x2a2e36,r:.6,s:[7,2.8,B/2],at:[cx+L/2,1.8,cz]});g.seg([cx+L/2+5,3.5,cz],[cx+L/2+16,8,cz],.25,{c:0x8a6a4a});
    for(const[mx,mh]of[[cx+16,30],[cx,32],[cx-16,27]]){g.cyl(.3,.45,mh,8,{c:0x8a6a4a,at:[mx,3.7+mh/2,cz]});
      for(let k=0;k<4;k++){const y=10+k*(mh-9)/4,w=B*1.5*(1-k*.17);g.seg([mx,y,cz-w/2],[mx,y,cz+w/2],.14,{c:0x6a5038})}}
    for(const[a,b]of[[[cx+16,33,cz],[cx+L/2+15,8,cz]],[[cx+16,33,cz],[cx,35,cz]],[[cx,35,cz],[cx-16,30,cz]],[[cx-16,30,cz],[cx-L/2,4,cz]]])g.seg(a,b,.04,{c:0x1a1a1a})}
  // a stone breakwater out to Nobbys and its lighthouse on the headland
  {const[nx,nz]=HV_NOBBYS,a=[nx+60,hvShore(nx+60)-20];const n=30;for(let k=0;k<=n;k++){const x=lerp(a[0],nx+10,k/n),z=lerp(a[1],nz-60,k/n);g.box(9,4,9,{c:0x8a8478,r:.95,mode:7,R:eul([0,k*.7,0]),at:[x,.6,z]})}
    const y=heightAt(nx,nz);g.cyl(2.6,3,10,16,{c:0xf2f0ea,r:.6,at:[nx,y+5,nz]});g.cyl(1.9,1.9,2.4,12,{c:0xfff2c0,e:.6,r:.2,at:[nx,y+11.2,nz]});g.cyl(0,2.2,1.6,12,{c:0x2a2c2e,m:.5,at:[nx,y+13.2,nz]});
    g.box(8,3.4,6,{c:0xf2f0ea,r:.7,at:[nx+9,y+1.7,nz+3]});g.add(roofP(),{c:0xb04a32,r:.7,s:[8.6,1.6,6.6],at:[nx+9,y+3.4,nz+3]})}
  // the Customs House by the yard: brick with sandstone dressings and a clock tower
  {const F=onGround(frS(28,46,0));const P=lp=>placeIn(F,lp);const BR={c:0xa8583a,r:.85,mode:8,R:F.R},SS={c:0xd8c49a,r:.9,mode:7,R:F.R};
    g.box(26,9,14,{...BR,at:P([0,4.5,0])});g.box(26.4,.8,14.4,{...SS,at:P([0,9,0])});g.add(roofP(),{c:0x5a5e62,r:.6,m:.3,s:[26.4,3.4,14.4],R:F.R,at:P([0,9.4,0])});
    for(let k=-5;k<=5;k++)for(const y of[2.6,6.4])g.box(1.1,1.8,.08,{c:0x26323c,r:.1,m:.4,R:F.R,at:P([k*2.2,y,7.05])});
    g.box(5.4,24,5.4,{...BR,at:P([-10,12,0])});g.box(5.8,.6,5.8,{...SS,at:P([-10,9.2,0])});g.box(5.8,4,5.8,{...SS,at:P([-10,22,0])});
    g.cyl(0,4.2,5,4,{c:0x3a5a52,r:.5,m:.3,R:mulR(F.R,eul([0,PI/4,0])),at:P([-10,26.5,0])});
    for(const[lp,ry]of[[[-10,22,2.95],0],[[-10,22,-2.95],0],[[-7.05,22,0],PI/2],[[-12.95,22,0],PI/2]])g.add(cylP(1.5,1.5,.1,20),{c:0xf4f0e2,R:mulR(F.R,ry?eul([0,0,PI/2]):eul([PI/2,0,0])),at:P(lp)});
    occupied.push([F.at[0],F.at[2],18])}
  // the signal box at the yard throat: brick base, timber cabin with windows all round, a gabled iron roof
  {const F=onGround(frS(COAL.sp-10,-30,0));const P=lp=>placeIn(F,lp);g.box(6,3.4,4,{c:0x9a4e34,r:.85,mode:8,R:F.R,at:P([0,1.7,0])});
    g.box(6.4,3,4.4,{c:0xd8cfb4,r:.85,mode:2,R:F.R,at:P([0,4.9,0])});g.box(6.5,1.4,4.5,{c:0x26323c,r:.1,m:.4,R:F.R,at:P([0,5.1,0])});
    g.add(roofP(),{c:0x8a3a2a,r:.6,s:[7.2,1.6,5.2],R:F.R,at:P([0,6.4,0])});g.box(.8,.1,5,{c:0x7a6a5a,R:F.R,at:P([3.6,3.5,0])});occupied.push([F.at[0],F.at[2],7])}
  // the town on the hill: rows of terraces facing the line, corner pubs, Christ Church Cathedral on the top
  const cols=[0xa25a3e,0x9a4e36,0xb06848,0x8e4a34,0xc0a080,0xa86a4a];
  for(let zr=-70;zr>=-420;zr-=34){let x=-2420+((zr/34)&1)*8;while(x<-1980){const w=6.4+R()*.8,n=3+(R()*5|0);
      for(let k=0;k<n&&x<-1980;k++,x+=w){if(!okPlace(x,zr,5)||nearestTrack(x,zr)[0]<26)continue;const F=wF(x,zr,PI);hvTerrace(g,F,w,cols[R()*cols.length|0],R);occupied.push([x,zr,6])}
      if(R()<.4&&okPlace(x+8,zr,9)){const F=wF(x+8,zr,PI);hvPub(g,F);occupied.push([x+8,zr,10]);x+=18}else x+=10}
    for(let t=-2440;t<-1960;t+=10){if(nearestTrack(t+5,zr+14)[0]<20)continue;rd.box(10.3,1.2,7,{c:0x4a4a48,r:.85,mode:5,at:[t+5,heightAt(t+5,zr+14)-.42,zr+14]})}}
  {const x=-2160,z=-470,F=wF(x,z,PI/2,-1);const P=lp=>placeIn(F,lp);const SS={c:0xd2b98a,r:.9,mode:7,R:F.R};
    g.box(16,15,42,{...SS,at:P([0,7.5,0])});g.add(roofP(),{c:0x4a5056,r:.6,s:[16.6,7,42.6],R:F.R,at:P([0,15,0])});g.box(26,13,10,{...SS,at:P([0,6.5,6])});
    g.box(10,34,10,{...SS,at:P([0,17,-24])});for(const[a,b]of[[-4.4,-28.4],[4.4,-28.4],[-4.4,-19.6],[4.4,-19.6]])g.cyl(.6,.9,4,6,{...SS,at:P([a,36,b])});
    for(const y of[8,24])for(const sd of[-1,1])g.box(.1,5,2,{c:0x26323c,r:.1,m:.4,R:F.R,at:P([sd*5.05,y,-24])});
    for(let k=-3;k<=3;k++)for(const sd of[-1,1])g.box(.1,6,1.8,{c:0x2a3a5a,r:.1,m:.3,R:F.R,at:P([sd*8.05,7.5,k*5.4])});occupied.push([x,z,30])}
  addStatic(g.mesh());addStatic(rd.mesh())}
/* ---------- the Hunter Valley: vineyards, homesteads with windmills and tanks ---------- */
function buildHunter(R){const g=new GB();const V={c:0x4a6a2a,r:.9},PO={c:0x8a7a62,r:.9};
  for(let t=0,made=0;t<300&&made<22;t++){const s=700+R()*(TR.L-1500),lat=(R()<.5?-1:1)*(70+R()*190);const F=onGround(frS(s,lat,0));const yaw=R()*.4-.2,RR=mulR(F.R,eul([0,yaw,0]));
    const W=40+R()*30,D=30+R()*20;let ok=okPlace(F.at[0],F.at[2],Math.max(W,D)*.6),hs=[];
    for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){const q=placeIn({at:F.at,R:RR},[a*W/2,0,b*D/2]);hs.push(heightAt(q[0],q[2]));if(nearestTrack(q[0],q[2])[0]<30)ok=false}
    if(!ok||Math.max(...hs)-Math.min(...hs)>5)continue;made++;
    for(let x=-W/2;x<=W/2;x+=3){const a=placeIn({at:F.at,R:RR},[x,0,0]);const y=heightAt(a[0],a[2]);g.box(.9,1.1,D,{...V,R:RR,at:[a[0],y+.75,a[2]]});
      for(const z of[-D/2,D/2]){const q=placeIn({at:F.at,R:RR},[x,0,z]);g.box(.12,1.6,.12,{...PO,at:[q[0],heightAt(q[0],q[2])+.8,q[2]]})}}
    occupied.push([F.at[0],F.at[2],Math.max(W,D)*.6])}
  for(let t=0,made=0;t<200&&made<6;t++){const s=500+R()*(TR.L-1000),lat=(R()<.5?-1:1)*(60+R()*160);const F=onGround(frS(s,lat,0));if(!okPlace(F.at[0],F.at[2],24))continue;made++;
    const RR=mulR(F.R,eul([0,R()*6.28,0])),Q={at:F.at,R:RR},P=lp=>placeIn(Q,lp);
    g.box(12,4,10,{c:0xece4cc,r:.85,mode:2,R:RR,at:P([0,2,0])});g.add(roofP(),{c:0x8a9094,r:.5,m:.4,s:[16,3.2,14],R:RR,at:P([0,4,0])});
    for(const[a,b]of[[-7.6,-6.6],[7.6,-6.6],[-7.6,6.6],[7.6,6.6],[0,-6.6],[0,6.6]])g.box(.16,3.6,.16,{c:0xe8e2d0,R:RR,at:P([a,1.8,b])});
    g.box(.6,3,.6,{c:0x9a4e34,mode:8,R:RR,at:P([3,6.4,0])});
    g.cyl(1.8,1.8,2.6,14,{c:0xb8bcc0,r:.5,m:.5,at:P([9,2.8,4])});g.box(3.8,1.4,3.8,{c:0x6a5a48,at:P([9,.7,4])});      // rainwater tank on its stand
    const wm=P([-14,0,8]);lattice(g,wm,10,1.4,{c:0x8a8a88,m:.5});const hub=[wm[0],wm[1]+10.5,wm[2]];
    for(let k=0;k<12;k++){const a=k*PI/6;g.seg(hub,[hub[0]+Math.cos(a)*2.2,hub[1]+Math.sin(a)*2.2,hub[2]+.4],.07,{c:0xb8bcc0,m:.5})}
    g.box(.1,1.2,2.4,{c:0xb8bcc0,m:.5,at:[hub[0],hub[1],hub[2]-1.6]});
    occupied.push([F.at[0],F.at[2],22])}
  addStatic(g.mesh())}

/* ---------- scene: the Tōkaidō Shinkansen, Tokyo to Shin-Osaka ----------
   About 15 km with one stop halfway: Tokyo (towers) -> tea fields and rice paddies under Mount Fuji -> the Sekigahara
   hills (pine-covered, the line climbing through a pass) -> Kyoto (low roofs and the five-storey pagoda of Tō-ji) ->
   along the Yodo river -> Shin-Osaka. Run by day. */
const TK_PTS=[[-7700,12,0],[-6200,12,20],[-4800,13,-40],[-3600,16,30],[-2700,30,-20],[-1900,44,25],[-1100,30,-30],[-450,19,10],[0,18,0],[1300,16,30],[3300,14,-20],[4800,13,-30],[6100,12,10],[7700,12,0]];
const TK_KYOTO=0;
const TK_ST=[['Tokyo',-6750],['Kyoto',TK_KYOTO],['Shin-Osaka',6750]];
function tkAt(x){const P=TK_PTS;if(x<=P[0][0])return[P[0][1],P[0][2]];for(let k=0;k<P.length-1;k++){const a=P[k],b=P[k+1];if(x<=b[0]){const t=(x-a[0])/(b[0]-a[0]),u=t*t*(3-2*t);return[lerp(a[1],b[1],u),lerp(a[2],b[2],u)]}}const L=P[P.length-1];return[L[1],L[2]]}
const TK_HILLS=x=>sstep(-3300,-2600,x)*(1-sstep(-1300,-700,x));                   // the Sekigahara pass
const TK_RIVER_ON=x=>sstep(1500,2000,x)*(1-sstep(6000,6300,x));                   // the Yodo river, on the south side
const tkRiverZ=x=>tkAt(x)[1]-200+22*Math.sin(x/480);
const TK_FUJI=[-4500,3700,900,2900];                                              // x, z, height, base radius (broad, as the real one is)
const tkCity=x=>{let w=0;for(const[,sx]of TK_ST)w=Math.max(w,1-sstep(600,950,Math.abs(x-sx)));return w};
function sceneTokaido(){
  return{id:'shinkansen',closed:false,cell:28,margin:2300,flatW:30,water:0,water3:0x1a4c5e,wshallow:0x3c8f8a,grass:true,ballast:0x8a867e,sleeper:0x6d6a66,bridgeCol:0x8a9096,
  sky:{top:0x3a7fd4,hor:0xd3e2ee,sun:[.35,.75,.3],sunC:0xfff6e6,gnd:0x6a7a58,cloud:.45,exp:.84,fog:1/5200},
  g:{snowL:-999,sandL:-999},tp:{grassA:0x3f6a2c,grassB:0x6a8c3a,dry:0x9a9a58,rock:0x6e6a64,snow:0xffffff,sand:0xb8a882,grav:0x7a7268},
  pts:TK_PTS,
  nat(x,z){const[ty,tz]=tkAt(x);const dz=Math.abs(z-tz);
    let h=ty-2.5+fbm(x/600,z/600,3,141)*6+fbm(x/120,z/120,2,142)*1.4;
    const v=TK_HILLS(x);h+=v*sstep(160,700,dz)*(180+140*fbm(x/380,z/380,3,143));       // the pass between pine hills
    h+=(1-v)*sstep(1500,2300,dz)*(70+70*fbm(x/700,z/700,2,144));                        // low hills far off
    
    const on=TK_RIVER_ON(x);if(on>0){const d=Math.abs(z-tkRiverZ(x));h=lerp(h,-3.5+Math.min(d,40)*.02,on*(1-sstep(40,90,d)))}
    return h},
  flags(){},flatStations:true,post:(x,z,h)=>applyFlatSpots(x,z,h),
  paveF(x,z){return .55*tkCity(x)*(1-sstep(600,900,Math.abs(z-tkAt(x)[1])))},grassK(x,z){return 1-this.paveF(x,z)/.6},
  stations:TK_ST.map(([name,x],k)=>({name,at:[x,tkAt(x)[1]],len:platLen('shinkansen'),style:'city',people0:k===0?44:34})),
  rocks:{n:500,cols:[0x8d8c88,0x7a7a78,0x9c9a94],size:[.5,2.4],dens:(x,z,h)=>TK_HILLS(x)*sstep(30,120,h-tkAt(x)[0])},
  trees:{n:20000,t:[['round',.5],['pine',.42],['bush',.08]],pick:(x,z,h,t)=>TK_HILLS(x)>.4&&t==='round'?'pine':t,
    dens:(x,z,h,d)=>{const[ty,tz]=tkAt(x);if(TK_RIVER_ON(x)>0&&Math.abs(z-tkRiverZ(x))<95)return 0;if(tkCity(x)>.3&&Math.abs(z-tz)<1000)return 0;
      if(Math.hypot(x-TK_FUJI[0],z-TK_FUJI[1])<TK_FUJI[3]*.7)return 0;const front=d<22?.38:1;const v=TK_HILLS(x);if(v>.3)return front*v*.8;return front*.06}},
  decorate(R){
    const big={Tokyo:[900,260,1.2],Kyoto:[560,32,.15],'Shin-Osaka':[700,210,1.05]};
    STN.forEach((st,k)=>{const[r,hm,tw]=big[st.name];const p=trackAt(st.s);for(const side of[-1,1])buildDistrict(p[0],p[2]+side*(r*.55+60),{radius:r*.6,hmax:hm,yaw:-.02,tree:'round',park:.05,dense:true,towers:tw});buildShinStation(st)});
    buildTrackside(0,TR.L,{w:s=>{const x=trackAt(s)[0];return Math.abs(x-TK_KYOTO)<950?0:tkCity(x)},gap:28,towers:.8});   // (Kyoto keeps to low roofs)
    buildFuji();buildTokaidoFarms(R);buildToji();buildTkNoiseWalls()}}}
/* Mount Fuji: the long concave slopes steepening to a flattened, cratered top; gullies fluting the upper flanks, the
   snowcap reaching down them in fingers; blue-grey volcanic slopes above a dark forest skirt */
function buildFuji(){buildVolcano(...TK_FUJI)}
function buildVolcano(fx,fz,fh,fr){const g=new GB();const N=160,M=44,p=[],c=[],m=[],i=[];
  const gul=th=>Math.pow(.5+.5*Math.sin(th*17+1.3),6)*.7+Math.pow(.5+.5*Math.sin(th*41+.4),8)*.3;   // gullies: deep, narrow, irregular
  const crown=.016;   // the crater rim's radius as a fraction of the base
  for(let a=0;a<=M+2;a++){const top=a>M;const u=Math.min(a,M)/M;
    for(let k=0;k<=N;k++){const th=k/N*2*PI,gv=gul(th);
      let r,y;
      if(!top){const prof=Math.pow(u,2.05);   // height rises slowly over the long foot, steeply near the top
        r=fr*((1-u)*(1-crown)+crown)*(.985+.012*Math.sin(th*3+.7)+.008*Math.sin(th*7));
        y=fh*prof-20-gv*fh*.035*u*u*(1-u)*4;   // gullies cut deepest on the upper middle flanks
      }else{r=fr*crown*(a===M+1?.75:.2);y=fh-(a===M+1?14:40)}   // the crater: a lip, then down into it
      const sl=.72+.05*Math.sin(th*5+2)+.025*Math.sin(th*13);   // the snowline, lower where gullies hold the snow
      const snow=top||u>sl-gv*.16;
      const col=snow?lin(u>sl+.08||top?0xf4f6f8:0xdfe4ea):u<.1?lin(0x2c4a2c):u<.2?lin(0x46573e):lin(u>.5?0x4e4a58:u>.3?0x485264:0x4c5a5c);
      p.push(fx+Math.cos(th)*r,y,fz+Math.sin(th)*r);c.push(...col);m.push(snow?.45:.9,0,0)}}
  for(let a=0;a<M+2;a++)for(let k=0;k<N;k++){const q=a*(N+1)+k;i.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}
  g.add({p,n:computeNormals(p,i),c,m,i},{});const vm=g.mesh({cast:false});vm.far=true;addStatic(vm);occupied.push([fx,fz,fr*.8])}   // (far: drawn at any distance)
/* green tea rows on the slopes below Fuji, rice paddies and farm compounds on the plain */
function buildTokaidoFarms(R){const g=new GB(),fg=new GB();const PAD=[0x3f7a2a,0x4f8a30,0x5c9636,0x36702a,0x7a9a3a,0xa89a42,0x2f5a26,0x58702e];
  for(const[x0,x1]of[[-5900,-3500],[1700,5900]])for(let x=x0;x<x1;x+=TST*5)for(const side of[-1,1])for(let off=40;off<900;off+=TST*4){if(R()<.2)continue;const[ty,tz]=tkAt(x);const nx=4,nz=3;
    const gx=Math.round((x-GX0)/TST)*TST+GX0,gz=Math.round((tz+side*(off+nz*TST/2)-nz*TST/2-GZ0)/TST)*TST+GZ0;if(!fieldOk(gx,gz,nx-1,nz-1)||!okPlace(gx+TST*1.5,gz+TST,30))continue;
    if(cropField(fg,gx,gz,nx-1,nz-1,PAD[R()*PAD.length|0]))for(let r=0;r<nz;r++)for(let c=0;c<nx;c++)occupied.push([gx+c*TST,gz+r*TST,TST*.55])}
  for(let n=0,t=0;t<1500&&n<40;t++){const x=(R()<.5?-5800+R()*2300:1800+R()*4000);const[ty,tz]=tkAt(x);const z=tz+(R()<.5?-1:1)*(60+R()*700);if(heightAt(x,z)<SC.water+1.5||nearestTrack(x,z)[0]<45||!okPlace(x,z,24))continue;
    const y=heightAt(x,z),RR=eul([0,R()*.3,0]),P=lp=>[x+RR[0]*lp[0]+RR[6]*lp[2],y+lp[1],z+RR[2]*lp[0]+RR[8]*lp[2]];
    g.box(11,4,8,{c:0xe8e0cc,r:.85,mode:2,R:RR,at:P([0,1.6,0])});g.add(roofP(),{c:0x3d4148,r:.7,mode:8,s:[13,3.2,10],R:RR,at:P([0,3.6,0])});
    g.box(5,5,5,{c:0xf2f0ea,r:.8,R:RR,at:P([-11,2.5,2])});g.add(roofP(),{c:0x3d4148,r:.7,mode:8,s:[6.4,2.4,6.4],R:RR,at:P([-11,5,2])});occupied.push([x,z,20]);n++}
  // the tea gardens: rounded hedge rows on the lower slopes toward Fuji
  for(let k=0;k<6;k++){const x=-5200+k*320,z=Math.min(TK_FUJI[1]-TK_FUJI[3]*.75,1500)+R()*120;if(!okPlace(x,z,60))continue;for(let r=0;r<10;r++){const y=heightAt(x,z+r*6);g.add(cylP(.9,.9,90,8,false),{c:0x2f6a2a,r:.8,s:[1,1,.7],rot:[0,0,PI/2],at:[x,y+.6,z+r*6]})}occupied.push([x,z+30,60])}
  // utility poles beside the farm road
  for(let x=-5900;x<-3500;x+=55){const[ty,tz]=tkAt(x);const z=tz+48,y=heightAt(x,z);g.cyl(.14,.12,9,6,{c:0x9a958c,r:.8,at:[x,y+4.5,z]});g.box(.1,.1,1.6,{c:0x9a958c,r:.8,at:[x,y+8.6,z]})}
  addStatic(fg.mesh({cast:false}));addStatic(g.mesh())}
/* Tō-ji's five-storey pagoda by the line in Kyoto: five dark roofs with upturned eaves, white walls, the bronze spire */
function buildToji(){const x=TK_KYOTO+420,z=tkAt(TK_KYOTO)[1]-260,y=heightAt(x,z);const g=new GB();
  g.box(14,1.6,14,{c:0xb9b2a4,r:.9,mode:3,at:[x,y+.8,z]});
  for(let k=0;k<5;k++){const w=10-k*1.1,yy=y+1.6+k*8.4;g.box(w,6,w,{c:0xe8e0cc,r:.85,at:[x,yy+3,z]});for(const sx of[-1,1])for(const sz of[-1,1])g.box(.5,6,.5,{c:0x7a2a1a,r:.8,at:[x+sx*w/2,yy+3,z+sz*w/2]});
    g.add(roofP(),{c:0x2e3236,r:.7,mode:8,s:[w+6,2.4,w+6],at:[x,yy+6.2,z]});g.add(roofP(),{c:0x2e3236,r:.7,mode:8,s:[w+6,2.4,w+6],rot:[0,PI/2,0],at:[x,yy+6.2,z]})}
  g.cyl(.4,.25,14,10,{c:0x8a6a3a,m:.7,r:.4,at:[x,y+1.6+5*8.4+7,z]});for(let k=0;k<9;k++)g.cyl(1.1,1.1,.15,12,{c:0x8a6a3a,m:.7,r:.4,at:[x,y+1.6+5*8.4+3+k*1.1,z]});
  addStatic(g.mesh());occupied.push([x,z,16])}
function buildTkNoiseWalls(){const g=new GB();for(let k=0;k<TR.N;){const p=TR.P[k];if(tkCity(p[0])>.5&&!(TR.flag[k]&F_BRIDGE)){let e=k;while(e<TR.N&&tkCity(TR.P[e][0])>.5)e++;
    for(const sx of[-1,1])ribSharp(g,sx<0?[[-6.2,-.4],[-6.2,2.2],[-6.4,2.2],[-6.4,-.4]]:[[6.4,-.4],[6.4,2.2],[6.2,2.2],[6.2,-.4]],k,e-k,{c:0xb8bcc0,r:.7,mode:3});k=e}else k++}
  addStatic(g.mesh())}

const SCENES={logging:sceneLogging,country:sceneCountry,mining:sceneMining,mountain:sceneMountain,sydney:sceneSydney,shinkansen:sceneTokaido,coal:sceneCoal,highlands:()=>sceneHighlands()};

/* ---------- detailed logging camp and timber wharf ---------- */
const CORR=11;   /* shader mode: corrugated iron (ridges, galvanised mottling, rust streaks) */
/* a corrugated-iron shed: walls, gable roof with overhang, gutters, a roller door on the track side, small windows */
function tinShed(g,F,w,d,h,o={}){const P=lp=>placeIn(F,lp),R=F.R,wc=o.c||0x9aa1a6,rc=o.roof||0x8e959a;
  g.box(w,.3,d,{c:0x8a8680,r:.9,mode:3,R,at:P([0,.1,0])});
  for(const[sx,sz,lw,ld]of[[1,0,.12,d],[-1,0,.12,d],[0,1,w,.12],[0,-1,w,.12]])g.box(lw,h,ld,{c:wc,r:.55,m:.4,mode:CORR,R,at:P([sx*w/2,h/2+.2,sz*d/2])});
  const rh=o.rh||w*.22,rl=Math.hypot(w/2+.5,rh);for(const sx of[-1,1])g.box(rl,.08,d+.9,{c:rc,r:.5,m:.45,mode:CORR,R:mulR(R,eul([0,0,-sx*Math.atan2(rh,w/2+.5)])),at:P([sx*(w/4+.25),h+.2+rh/2,0])});
  for(const sz of[-1,1]){g.add({p:[-w/2,0,0, w/2,0,0, 0,rh,0],n:[0,0,1,0,0,1,0,0,1],i:[0,1,2,0,2,1]},{c:wc,r:.55,m:.4,mode:CORR,R,at:P([0,h+.2,sz*(d/2)])})}
  for(const sx of[-1,1]){g.box(.18,.16,d+.9,{c:0x7a8086,r:.4,m:.6,R,at:P([sx*(w/2+.55),h+.12,0])});g.tube(P([sx*(w/2+.5),h+.1,d/2+.3]),P([sx*(w/2+.5),.25,d/2+.3]),.06,.06,{c:0x7a8086,r:.4,m:.6},6)}
  const ds=o.door||1;if(ds){const dw=Math.min(d*.5,5.5),dh=Math.min(h-.6,4.2);g.box(.06,dh,dw,{c:o.dc||0x6e7478,r:.45,m:.5,mode:CORR,R,at:P([ds*(w/2+.05),dh/2+.2,0])});
    g.box(.14,.3,dw+.4,{c:0x50565a,r:.5,m:.5,R,at:P([ds*(w/2+.1),dh+.35,0])});for(const zz of[-1,1])g.box(.14,dh+.3,.15,{c:0x50565a,r:.5,m:.5,R,at:P([ds*(w/2+.1),dh/2+.3,zz*(dw/2+.08)])})}
  for(const z of[-d/2+1.5,d/2-1.5])if(Math.abs(z)>2.2){g.box(.08,.9,1.3,{c:0x1b242a,r:.05,m:.4,R,at:P([-ds*(w/2+.04),h*.62,z])});g.box(.1,.08,1.45,{c:0xe8e4dc,r:.6,R,at:P([-ds*(w/2+.06),h*.62-.49,z])})}
  if(o.sign){g.box(.1,1.1,Math.min(d*.6,9),{c:o.signC||0xf2efe6,r:.6,R,at:P([ds*(w/2+.12),h-.2,0])})}}
/* a weatherboard cottage (site office) with a verandah, windows, steps, a brick chimney and a tin roof */
function cottage(g,F,w,d,h,o={}){const P=lp=>placeIn(F,lp),R=F.R,wc=o.c||0xe6dcc4,tr=o.trim||0x2f5a3a;
  g.box(w+.4,.7,d+.4,{c:0x6a645c,r:.9,mode:3,R,at:P([0,.15,0])});g.box(w,h,d,{c:wc,r:.75,mode:2,R,at:P([0,h/2+.5,0])});
  const rh=w*.3;for(const sx of[-1,1])g.box(Math.hypot(w/2+.6,rh),.08,d+1.2,{c:o.roof||0x8a2e24,r:.5,m:.3,mode:CORR,R:mulR(R,eul([0,0,-sx*Math.atan2(rh,w/2+.6)])),at:P([sx*(w/4+.3),h+.5+rh/2,0])});
  for(const sz of[-1,1]){g.add({p:[-w/2,0,0, w/2,0,0, 0,rh,0],n:[0,0,1,0,0,1,0,0,1],i:[0,1,2,0,2,1]},{c:wc,r:.75,mode:2,R,at:P([0,h+.5,sz*d/2])})}
  const fx=w/2;for(const z of[-d/2+1.4,d/2-1.4,0]){if(z===0){g.box(.08,2.1,1.0,{c:tr,r:.5,R,at:P([fx+.03,1.55,z])});g.box(.1,.08,1.15,{c:0xf4f0e6,R,at:P([fx+.05,2.62,z])});continue}
    g.box(.06,1.2,1.0,{c:0x1b242a,r:.05,m:.4,R,at:P([fx+.03,1.95,z])});for(const yy of[1.33,2.57])g.box(.1,.08,1.15,{c:0xf4f0e6,R,at:P([fx+.05,yy,z])});for(const zz of[-.55,.55])g.box(.1,1.3,.08,{c:0xf4f0e6,R,at:P([fx+.05,1.95,z+zz])});g.box(.1,1.2,.05,{c:0xf4f0e6,R,at:P([fx+.05,1.95,z])})}
  /* verandah on the front */g.box(2.2,.15,d,{c:0x7a5a3c,r:.85,mode:2,R,at:P([fx+1.1,.55,0])});g.box(2.6,.06,d+.4,{c:0x9aa0a4,r:.5,m:.4,mode:CORR,R:mulR(R,eul([0,0,-.18])),at:P([fx+1.2,h+.15,0])});
  for(let k=0;k<5;k++){const z=-d/2+.2+k*(d-.4)/4;g.box(.14,h-.4,.14,{c:0xf0ece2,r:.6,R,at:P([fx+2.1,(h-.4)/2+.6,z])});g.box(.06,.08,(d-.4)/4,{c:0xf0ece2,R,at:P([fx+2.1,1.4,z+(k<4?(d-.4)/8:0)])})}
  for(let k=0;k<3;k++)g.box(.35,.18,1.4,{c:0x7a5a3c,r:.85,mode:2,R,at:P([fx+2.35+k*.35,.45-k*.17,0])});
  g.box(.9,2.2,.9,{c:0x9a4a32,r:.9,mode:4,R,at:P([-w/2+.7,h+1.1,d/2-1.2])});g.box(1.05,.15,1.05,{c:0x6a645c,R,at:P([-w/2+.7,h+2.25,d/2-1.2])});
  if(o.tank){g.cyl(1.0,1.0,2.2,16,{c:0x9aa0a4,r:.5,m:.4,mode:CORR,at:P([-w/2-1.3,1.6,-d/2+1.2])});g.cyl(1.05,.2,.3,16,{c:0x8a9094,m:.4,at:P([-w/2-1.3,2.85,-d/2+1.2])});g.box(2.3,.5,2.3,{c:0x7a5a3c,mode:2,R,at:P([-w/2-1.3,.25,-d/2+1.2])})}}
/* a deck of logs: a pyramid of rows, mixed girths and bark, cut ends showing, steel stanchions holding the ends */
function logDeck(g,F,len,n,o={}){const P=lp=>placeIn(F,lp),R=F.R,Rn=rng(o.seed||7);const barks=[0x5e3f26,0x6e4a2b,0x4f3a28,0x725438];let y0=.15;
  for(let row=0;row<n;row++){const cnt=n-row;const rr=.36;for(let k=0;k<cnt;k++){const r=.27+Rn()*.14,x=(k-(cnt-1)/2)*rr*2.05,L=len*(.92+Rn()*.12),zo=(Rn()-.5)*.6;
      const bark=barks[Rn()*4|0];g.add(cylP(r,r*.94,L,12),{c:bark,r:.97,mode:2,R:mulR(R,eul([Math.PI/2,0,0])),at:P([x,y0+r,zo])});
      for(const s of[1,-1]){g.add(cylP(r*.9,r*.9,.03,12),{c:0xc89b62,r:.9,R:mulR(R,eul([Math.PI/2,0,0])),at:P([x,y0+r,zo+s*(L/2+.01)])});g.add(cylP(r*.35,r*.35,.035,10),{c:0x9a6a3a,r:.9,R:mulR(R,eul([Math.PI/2,0,0])),at:P([x,y0+r,zo+s*(L/2+.012)])})}}
    y0+=rr*1.75}
  const hw=n*.37+.2;for(const z of[-len/2+1.2,len/2-1.2]){for(const sx of[-1,1])g.box(.16,y0+.4,.16,{c:0x3a3e42,r:.5,m:.6,R,at:P([sx*hw,(y0+.4)/2,z])});g.box(hw*2+.3,.22,.35,{c:0x6a5038,r:.9,mode:2,R,at:P([0,.08,z])})}}
/* a logging truck with a loaded trailer */
function logTruck(g,F,o={}){const P=lp=>placeIn(F,lp),R=F.R,cc=o.c||0xc23a22,K={c:0x1e2022,r:.6};
  g.box(1.1,.35,13,{...K,R,at:P([0,1.05,0])});g.box(2.45,1.5,2.0,{c:cc,r:.35,m:.2,R,at:P([0,2.2,5.2])});g.box(2.35,.95,.04,{c:0x1b242a,r:.05,m:.4,R,at:P([0,2.6,6.21])});
  g.box(2.3,1.0,1.9,{c:cc,r:.35,m:.2,R,at:P([0,1.65,6.9])});g.box(2.0,.6,.08,{c:0x9aa0a6,r:.3,m:.8,R,at:P([0,1.5,7.86])});for(const sx of[-1,1]){g.box(.06,.6,.9,{c:0x1b242a,r:.05,R,at:P([sx*1.23,2.6,5.2])});g.tube(P([sx*1.0,2.0,4.2]),P([sx*1.0,3.6,4.2]),.08,.08,{c:0x9aa0a6,m:.8,r:.3},8)}
  for(const z of[6.6,3.6,2.4,-3.2,-4.4,-5.6])for(const sx of[-1,1])g.add(cylP(.52,.52,.36,14),{c:0x161616,r:.85,R:mulR(R,eul([0,0,Math.PI/2])),at:P([sx*1.05,.52,z])});
  for(const z of[3.0,-.2,-3.6])g.box(2.5,.2,.3,{...K,R,at:P([0,1.35,z])}),[-1,1].forEach(sx=>g.box(.14,1.8,.14,{...K,R,at:P([sx*1.2,2.2,z])}));
  const lg=new GB();logDeck(lg,{at:[0,0,0],R:eul([0,0,0])},8.5,3,{seed:o.seed||4});g.add({p:lg.P,n:lg.N,c:lg.C,m:lg.M,i:lg.I},{R,at:P([0,1.35,-.3])})}
/* a crawler dozer parked in the yard */
function dozer(g,F){const P=lp=>placeIn(F,lp),R=F.R,Y=0xe0a21b;for(const sx of[-1,1]){g.box(.6,.9,3.6,{c:0x1e1e1e,r:.8,R,at:P([sx*1.1,.45,0])});for(const z of[-1.4,1.4])g.add(cylP(.45,.45,.62,12),{c:0x2a2a2a,r:.7,R:mulR(R,eul([0,0,Math.PI/2])),at:P([sx*1.1,.45,z])})}
  g.box(1.6,1.0,3.2,{c:Y,r:.45,m:.1,R,at:P([0,1.35,.1])});g.box(1.5,1.3,1.3,{c:Y,r:.45,R,at:P([0,2.5,-.6])});g.box(1.4,.9,1.2,{c:0x1b242a,r:.05,m:.4,R,at:P([0,2.6,-.6])});g.box(3.0,1.1,.25,{c:Y,r:.5,R,at:P([0,.7,2.4])});g.tube(P([.4,1.9,.8]),P([.4,2.8,.8]),.06,.06,{c:0x222222},6)}
/* post and rail fence between two frames */
function fence(g,a,b,h=1.1){const L=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.round(L/2.6));for(let k=0;k<=n;k++){const t=k/n,x=lerp(a[0],b[0],t),z=lerp(a[2],b[2],t),y=heightAt(x,z);g.box(.14,h,.14,{c:0x6a5038,r:.9,mode:2,at:[x,y+h/2,z]})}
  for(const yy of[.45,.95]){const ya=heightAt(a[0],a[2])+yy,yb=heightAt(b[0],b[2])+yy;g.seg([a[0],ya,a[2]],[b[0],yb,b[2]],.08,{c:0x7a5e42,r:.9,mode:2})}}

function buildLoggingCamp(R){const g=new GB(),gs=new GB();
  /* log decks beside the loader, a mix of long and short logs */
  for(let k=0;k<6;k++){const F=onGround(frS(50+k*14,-19,0),-.15);logDeck(g,F,10+(k%3)*1.2,5+(k%2),{seed:k+3})}
  for(let k=0;k<5;k++){const F=onGround(frS(140+k*15,-21,0),-.15);logDeck(g,F,8+(k%2)*2,4+(k%3),{seed:k+11})}
  /* loose logs and chocks near the loader */
  for(let k=0;k<6;k++){const F=onGround(frS(30+R()*190,-12-R()*4,0),.05);const r=.3+R()*.1;g.add(cylP(r,r,6+R()*5,12),{c:0x5e3f26,r:.97,mode:2,R:mulR(F.R,eul([Math.PI/2,0,R()*.4])),at:placeIn(F,[0,r,0])})}
  /* the mill: an open-sided shed on posts over a saw bench, with sawn timber stacked beside it and a sawdust heap */
  {const F=onGround(frS(175,-40,0));const P=lp=>placeIn(F,lp),Rr=F.R;for(const x of[-5,5])for(let z=-10;z<=10;z+=5)gs.box(.3,5.2,.3,{c:0x6a5038,r:.9,mode:2,R:Rr,at:P([x,2.6,z])});
    for(const sx of[-1,1])gs.box(Math.hypot(5.8,1.6),.08,21.5,{c:0x8e959a,r:.5,m:.45,mode:CORR,R:mulR(Rr,eul([0,0,-sx*Math.atan2(1.6,5.8)])),at:P([sx*2.9,6.0,0])});
    gs.box(10.4,.3,22,{c:0x8a8680,r:.9,mode:3,R:Rr,at:P([0,.1,0])});gs.box(1.4,.9,14,{c:0x5a5048,r:.8,R:Rr,at:P([0,.75,0])});gs.add(cylP(.75,.75,.06,24),{c:0xb8bcc0,m:.9,r:.25,R:mulR(Rr,eul([0,0,Math.PI/2])),at:P([0,1.4,1])});
    gs.box(2.2,1.6,2.0,{c:0x2f5d8a,r:.5,R:Rr,at:P([1.6,1.0,1])});const lg=new GB();logBundle(lg,8,{rows:[[0,0]]});g.add({p:lg.P,n:lg.N,c:lg.C,m:lg.M,i:lg.I},{R:Rr,at:P([0,1.2,-3])});
    for(let k=0;k<4;k++){const z=-8+k*4.6;for(let j=0;j<6;j++)for(let i=0;i<5;i++)gs.box(.24,.14,3.6,{c:j%2?0xd0a874:0xc89a64,r:.85,mode:2,R:Rr,at:P([8.2+i*.26,.3+j*.17,z])});for(const zz of[-1.3,0,1.3])gs.box(1.5,.1,.1,{c:0x6a5038,R:Rr,at:P([8.7,.2,z+zz])})}
    gs.add(sphP(1,14,8),{c:0xc9a46e,r:1,s:[3.2,1.8,3.6],R:Rr,at:P([-8.5,0,6])})}
  /* site office cottage, workshop and bunkhouse sheds, fuel tank and drums, a water tank */
  cottage(gs,onGround(frS(28,-38,0)),6,10,3.0,{tank:true});
  tinShed(gs,onGround(frS(95,-44,0)),10,16,5.5,{door:1,c:0x9aa1a6,sign:1});
  tinShed(gs,onGround(frS(220,-36,0)),8,12,4.2,{door:1,c:0x6f8a6a,roof:0x8a2e24});
  tinShed(gs,onGround(frS(160,26,0)),12,18,6,{door:-1,c:0xa8aeb3});
  {const F=onGround(frS(132,-40,0));const P=lp=>placeIn(F,lp);gs.add(cylP(1.3,1.3,6,18),{c:0xd8d4cc,r:.5,m:.3,R:mulR(F.R,eul([Math.PI/2,0,0])),at:P([0,2.2,0])});for(const z of[-2,2])gs.box(2.4,.9,.4,{c:0x6a6e72,R:F.R,at:P([0,.45,z])});
    for(let k=0;k<7;k++)gs.cyl(.3,.3,.9,12,{c:[0x2f5d8a,0xb8361e,0x3a6a3a][k%3],r:.5,m:.4,at:P([2.4+(k%3)*.66,.45,-1.5+(k/3|0)*.66])})}
  {const F=onGround(frS(206,-44,0));const P=lp=>placeIn(F,lp);for(const x of[-1.4,1.4])for(const z of[-1.4,1.4])gs.box(.25,4,.25,{c:0x6a5038,mode:2,R:F.R,at:P([x,2,z])});gs.box(3.4,.25,3.4,{c:0x6a5038,mode:2,R:F.R,at:P([0,4.1,0])});
    gs.cyl(1.6,1.6,2.6,20,{c:0x9aa0a4,r:.5,m:.4,mode:CORR,at:P([0,5.5,0])});gs.cyl(1.65,.25,.4,20,{c:0x8a9094,m:.4,at:P([0,7.0,0])})}
  /* vehicles: a loaded truck waiting, an empty one, the dozer */
  logTruck(gs,onGround(frS(60,-46,0)),{seed:5});logTruck(gs,onGround(frS(245,-48,0)),{c:0x2f6a9a,seed:9});dozer(gs,onGround(frS(120,-30,0)));
  /* a fence round the yard and a gate, light poles, stumps, firewood */
  {const pts=[[8,-56],[60,-58],[120,-60],[180,-58],[250,-56]].map(([s,l])=>frS(s,l,0).at);for(let k=0;k<pts.length-1;k++)fence(gs,pts[k],pts[k+1])}
  for(const s of[40,110,190]){const F=onGround(frS(s,-28,0));const P=lp=>placeIn(F,lp);gs.cyl(.13,.1,9,8,{c:0x6a5038,mode:2,at:P([0,4.5,0])});gs.box(1.6,.12,.12,{c:0x6a5038,R:F.R,at:P([0,8.6,0])});for(const x of[-.7,.7])gs.box(.35,.25,.4,{c:0xfff2c0,e:.4,R:F.R,at:P([x,8.45,0])})}
  for(let k=0;k<26;k++){const F=onGround(frS(20+R()*220,(R()<.5?-1:1)*(32+R()*30),0));const r=.4+R()*.35;gs.cyl(r,r*1.1,.4+R()*.5,10,{c:0x7a5a3a,r:.9,mode:2,at:placeIn(F,[0,.25,0])});gs.cyl(r*.9,r*.9,.02,10,{c:0xc8a06a,at:placeIn(F,[0,.5+R()*.2,0])})}
  addStatic(g.mesh());addStatic(gs.mesh({ds:true}))}

/* A timber-town by the sea behind the dock: an esplanade along the line, streets climbing the hill, painted
   weatherboard cottages with iron roofs, a two-storey hotel, a store, a church, and boatsheds and a jetty on the shore. */
function buildSeasideVillage(R,ds){const g=new GB(),rd=new GB();const s0=Math.max(300,ds-420),s1=Math.min(TR.L-15,ds+90);
  const WC=[0xf2eee4,0xdfe8ec,0xcfe0d4,0xf0e6c4,0xe8d4c8,0xd6e2ee,0xc9dcc8],RC=[0x8a3a2a,0x9aa3a8,0x4f6a4a,0x6b6e72,0x2f4a5a];
  // esplanade road along the line, and streets running up the hill every 70 m
  ribSharp(rd,[[-30,-.4],[-22,-.4]],sI(s0),Math.round((s1-s0)/TR.ds),{c:0x4a4a48,r:.85,mode:5});
  for(let sc=s0+40;sc<s1-20;sc+=70)for(let lat=-34;lat>-190;lat-=8){const F=frS(sc,lat,0);const y=heightAt(F.at[0],F.at[2]);rd.box(7,1.4,8.4,{c:0x4a4a48,r:.85,mode:5,R:F.R,at:[F.at[0],y-.55,F.at[2]]})}
  const house=(sc,lat,face,big)=>{const F=frS(sc,lat,0);const[x,z]=[F.at[0],F.at[2]];if(!okPlace(x,z,big?9:6.5))return false;if(heightAt(x,z)<SC.water+1.2)return false;
    const RF=mulR(F.R,eul([0,face,0]));const w=big?14:8+R()*2.5,d=big?10:7+R()*2;
    const P=lp=>[x+RF[0]*lp[0]+RF[6]*lp[2],0,z+RF[2]*lp[0]+RF[8]*lp[2]];const ys=[[-w/2,-d/2],[w/2,-d/2],[-w/2,d/2],[w/2,d/2]].map(([a,b])=>{const q=P([a,0,b]);return heightAt(q[0],q[2])});
    const y0=Math.min(...ys),dy=Math.max(...ys)-y0;if(dy>4.5)return false;const Q=lp=>{const q=P(lp);return[q[0],y0+lp[1],q[2]]};
    const wc=big?0xf0e6c4:WC[R()*WC.length|0],rc=RC[R()*RC.length|0],hh=big?7:3.2+R()*.5;
    g.box(w,hh+dy+.6,d,{c:wc,r:.85,mode:2,R:RF,at:Q([0,(hh+dy-.6)/2+.3,0])});g.add(roofP(),{c:rc,r:.5,m:.35,mode:11,s:[w+.8,big?2.4:2+R(),d+.8],R:RF,at:Q([0,hh+dy-.02,0])});
    for(const xx of big?[-5,-2,2,5]:[-w/4-.3,w/4+.4])for(const yy of big?[1.8,5]:[hh*.55])g.add(quadP(1.1,1.4),{c:0x1e2a33,r:.1,m:.4,R:RF,at:Q([xx,yy+dy,d/2+.03])});
    g.add(quadP(1,2.1),{c:[0x2f4f6a,0x7a2a22,0x3d5a3a,0x5a3422][R()*4|0],r:.6,R:RF,at:Q([big?0:.2,1.05+dy,d/2+.03])});
    if(big||R()<.6){const vh=big?3.6:hh*.85;g.box(w+.2,.12,2.4,{c:rc,r:.5,m:.35,mode:11,R:mulR(RF,eul([-.1,0,0])),at:Q([0,vh+dy,d/2+1.2])});for(let px=-w/2+.2;px<=w/2;px+=big?3.4:w-.4)g.box(.13,vh,.13,{c:0xf2eee4,r:.6,R:RF,at:Q([px,vh/2+dy,d/2+2.3])});
      if(big){g.box(w+.2,.12,2.4,{c:0x8a3a2a,r:.5,mode:11,R:RF,at:Q([0,7+dy,d/2+1.2])});g.box(w,.9,.08,{c:0xf2eee4,r:.6,R:RF,at:Q([0,4.1+dy,d/2+2.35])})}}
    if(!big&&R()<.5)g.box(.6,1.8,.6,{c:0x9a5236,r:.9,mode:4,R:RF,at:Q([w/3,hh+dy+1,-d/5])});
    occupied.push([x,z,Math.max(w,d)*.62+1]);return true};
  // hotel and store on the esplanade, then rows of cottages up the hill
  house(ds-200,-42,0,true);house(ds-130,-40,0,false);
  {const F=frS(ds-60,-48,0);const[x,z]=[F.at[0],F.at[2]];if(okPlace(x,z,12)&&heightAt(x,z)>SC.water+1.5){const y=heightAt(x,z),RF=F.R;const P=lp=>placeIn({at:[x,y,z],R:RF},lp);
    g.box(8,6,14,{c:0xf2eee4,r:.85,mode:2,R:RF,at:P([0,2.6,0])});g.add(roofP(),{c:0x9aa3a8,r:.5,m:.35,mode:11,s:[9,4,14.6],R:RF,at:P([0,5.6,0])});g.box(3.4,8,3.4,{c:0xf2eee4,r:.85,mode:2,R:RF,at:P([0,4,8.6])});
    g.cyl(2.6,0,4.5,4,{c:0x9aa3a8,r:.5,m:.35,R:mulR(RF,eul([0,Math.PI/4,0])),at:P([0,10.2,8.6])});for(const zz of[-4,0,4])g.add(quadP(1,2.2),{c:0x2a3a5a,r:.1,m:.4,R:mulR(RF,eul([0,Math.PI/2,0])),at:P([4.03,3,zz])});occupied.push([x,z,12])}}
  let n=0;for(let sc=s0+10;sc<s1;sc+=11+R()*5)for(const lat of[-40,-58,-76,-96,-116,-138,-160]){if(R()<.18)continue;const face=lat%2?0:Math.PI;if(house(sc+(R()-.5)*4,lat+(R()-.5)*4,(Math.round(-lat/18)%2)?0:Math.PI,false))n++}
  // boatsheds on stilts and a small jetty on the shore west of the wharf, rowing boats pulled up on the sand
  for(let sc=ds-330;sc<ds-110;sc+=14+R()*8){const F=frS(sc,16+R()*3,0);const[x,z]=[F.at[0],F.at[2]];const gy=heightAt(x,z);if(gy>1.5||gy<-3||!okPlace(x,z,5))continue;
    const RF=mulR(F.R,eul([0,Math.PI/2,0]));const P=lp=>placeIn({at:[x,.9,z],R:RF},lp);const c=[0xc8443a,0x2f6a8a,0xe8e2d0,0x3d6a4a][R()*4|0];
    g.box(4.2,2.8,6,{c,r:.85,mode:2,R:RF,at:P([0,1.6,0])});g.add(roofP(),{c:0x9aa3a8,r:.5,m:.35,mode:11,s:[4.8,1.6,6.6],R:RF,at:P([0,3,0])});g.add(quadP(2.6,2.2),{c:0x3a2a20,r:.8,R:RF,at:P([0,1.3,3.03])});
    for(const a of[-1.8,1.8])for(const b of[-2.6,2.6])g.box(.22,gy<0?3.6:2,.22,{c:0x4a3a2c,r:.9,mode:2,R:RF,at:P([a,-.6,b])});occupied.push([x,z,5])}
  {const sj=ds-220,F=frS(sj,18,0),F2=frS(sj,60,0);const a=[F.at[0],.6,F.at[2]],b=[F2.at[0],.6,F2.at[2]];const L=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const RJ=basis(nrm3(cross3([0,1,0],nrm3([b[0]-a[0],0,b[2]-a[2]]))),[0,1,0],nrm3([b[0]-a[0],0,b[2]-a[2]]));g.box(2.4,.25,L,{c:0x7a6248,r:.9,mode:2,R:RJ,at:[(a[0]+b[0])/2,.6,(a[2]+b[2])/2]});
    for(let t=0;t<=L;t+=4)for(const sx of[-1.1,1.1]){const px=a[0]+(b[0]-a[0])*t/L+RJ[0]*sx,pz=a[2]+(b[2]-a[2])*t/L+RJ[2]*sx;g.cyl(.14,.14,5,6,{c:0x4a3a2c,r:.9,at:[px,-1.9,pz]})}}
  for(let k=0;k<7;k++){const F=frS(ds-320+R()*200,12+R()*6,0);const[x,z]=[F.at[0],F.at[2]];const gy=heightAt(x,z);if(gy<-.5||gy>1.6)continue;const RB=eul([0,R()*6.28,0]);
    g.add(sphP(1,10,6),{c:[0xf2eee4,0x2f6a8a,0xc8443a,0x3d6a4a][R()*4|0],r:.6,s:[.75,.35,2.1],R:RB,at:[x,gy+.25,z]})}
  if(!rd.empty)addStatic(rd.mesh({cast:false}));if(!g.empty)addStatic(g.mesh())}
function buildTimberWharf(R,ds,i0,n){const g=new GB();
  /* the wharf face: fender piles, a timber kerb, bollards, ladders, lamps */
  for(let k=0;k<n;k+=2){const F=fr(i0+k,13.25,0);g.cyl(.22,.22,5.4,8,{c:0x3e3026,r:.9,mode:2,at:placeIn(F,[0,-2.4,0])})}
  ribSharp(g,[[12.6,.05],[12.6,.35],[13.1,.35],[13.1,.05]],i0,n,{c:0x5a4636,r:.9,mode:2});
  for(let k=6;k<n;k+=12){const F=fr(i0+k,12.2,0);const P=lp=>placeIn(F,lp);g.cyl(.22,.26,.55,12,{c:0x2a2c2e,r:.5,m:.6,at:P([0,.3,0])});g.cyl(.34,.34,.1,12,{c:0x2a2c2e,r:.5,m:.6,at:P([0,.62,0])})}
  for(let k=12;k<n;k+=24){const F=fr(i0+k,13.05,0);for(const dx of[-.25,.25])g.box(.05,4.2,.05,{c:0x8a9094,m:.8,r:.4,R:F.R,at:placeIn(F,[0,-1.75,dx])});for(let r=0;r<12;r++)g.box(.05,.04,.5,{c:0x8a9094,m:.8,R:F.R,at:placeIn(F,[0,-3.6+r*.35,0])})}
  for(let k=3;k<n;k+=10){const F=fr(i0+k,3.4,0);const P=lp=>placeIn(F,lp);g.cyl(.09,.07,6.5,8,{c:0x3a3e42,r:.5,m:.6,at:P([0,3.3,0])});g.box(.9,.1,.1,{c:0x3a3e42,R:F.R,at:P([.35,6.55,0])});g.box(.4,.18,.3,{c:0xfff2c0,e:.6,R:F.R,at:P([.7,6.45,0])})}
  /* packs of sawn timber waiting to ship, clear of the crane rails */
  for(const off of[-62,-50,48,60]){const F=frS(ds+off,9,.05);const P=lp=>placeIn(F,lp);for(let j=0;j<5;j++)for(let i=0;i<8;i++)g.box(.28,.16,5.2,{c:j%2?0xd2aa78:0xc8996a,r:.85,mode:2,R:F.R,at:P([(i-3.5)*.3,.25+j*.19,0])});for(const zz of[-2,0,2])g.box(2.6,.12,.12,{c:0x6a5038,R:F.R,at:P([0,.12,zz])})}
  /* the timber store at the shore end: corrugated, roller doors facing the line, a sign */
  tinShed(g,onGround(frS(ds+90,24,0)),12,26,7.5,{door:-1,c:0xa8aeb3,sign:1,signC:0x2f5d8a});
  tinShed(g,onGround(frS(ds+118,26,0)),9,12,5,{door:-1,c:0x8a2e24,roof:0x9aa0a4});
  /* mooring lines from the barge to the bollards */
  for(const off of[-20,20]){const a=frS(ds+off,12.2,.6).at,b=frS(ds+off*1.15,15.5,SC.water+1.4-trackAt(ds)[1]).at;g.tube(a,b,.04,.04,{c:0xd8c8a0,r:.9},5)}
  /* a small tug lying off the end of the wharf */
  {const F=frS(ds+75,40,0);F.at[1]=SC.water;const P=lp=>placeIn(F,lp);g.box(4,1.6,11,{c:0x1e2a33,r:.6,R:F.R,at:P([0,.1,0])});g.box(4.1,.5,11.1,{c:0x9a2a1e,r:.6,R:F.R,at:P([0,1.0,0])});
    g.box(3,2.2,4,{c:0xf2efe6,r:.6,R:F.R,at:P([0,2.3,1])});g.box(3.05,.7,4.05,{c:0x1b242a,r:.05,m:.4,R:F.R,at:P([0,2.9,1])});g.cyl(.4,.4,2.2,10,{c:0x1e1e1e,at:P([0,3.6,-1.6])});
    for(let k=0;k<6;k++)g.add(torP(.3,.12,10,6),{c:0x141414,r:.9,R:mulR(F.R,eul([0,0,Math.PI/2])),at:P([2.1,.6,-4+k*1.6])})}
  addStatic(g.mesh({ds:true}))}
