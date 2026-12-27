'use strict';
/* ---------- Los Angeles to Long Beach: the container run ----------
   Hobart Yard in Commerce (the engine shed, the empty flatcars on their siding, parked double-stack trains, light
   towers; downtown LA and the San Gabriel Mountains behind), then south down the Alameda Corridor beside Alameda
   Street, under the Century, Artesia and San Diego freeways, past three warehouses where a rail-mounted gantry crane
   lifts the containers onto the flatcars (Vernon, Compton, Carson), past the Wilmington refinery and out onto a pier
   at the Port of Long Beach: the terminal's stacks, two ship-to-shore cranes over the line, the container ship at the
   quay, the Long Beach International Gateway bridge across the channel and the Long Beach towers beyond.
   x runs south along the line, +z (the track's right) is west: the harbour is on the right at the far end. */
const LA_PTS=[[-2950,28,0],[-2750,28,0],[-2550,28,0],[-2350,28,0],[-2150,27.5,0],[-1900,26,-25],[-1500,23,-80],[-1000,19,-100],[-500,15,-60],[0,11,10],
  [500,8,70],[1000,6,90],[1500,4.5,70],[1900,3.5,45],[2150,3.5,40],[2400,3.5,40],[2700,3.5,40],[3000,3.5,40],[3150,3.5,40]];
/* the yard: the points at sp; the wagon siding and the shed road (into the engine shed, LA_SHED) branch off to the left */
const LA_YARD={sp:440,tl:60,sid:[{off:-5,end:120,name:'Wagon siding'},{off:-14,end:300,name:'Shed road'}]};
const LA_SHED=[296,378];
const LA_WH=[{f:.255,name:'Vernon'},{f:.49,name:'Compton'},{f:.715,name:'Carson'}];
const LA_FWY=[{x:-760,name:'I-105'},{x:640,name:'SR-91'},{x:1720,name:'I-405'}];
/* the container colours the trains carry (flatcars flat|0..5) and more for the stacks */
const CTN=[0xb5382a,0x2c63a0,0x3a7046,0xd07a26,0xd9d5cc,0x1d7c82];
const CTN_X=[0x8a8f96,0x6e3a28,0x2a4570,0x9a8a3a,0x4a4e54,0x7a2a3a,0xc89a2a,0x356a8a,0xb5382a,0x2c63a0,0x3a7046,0xd07a26,0xd9d5cc,0x1d7c82];
const laShade=(c,k)=>{const r=(c>>16&255)*k,g=(c>>8&255)*k,b=(c&255)*k;return(Math.min(255,r)<<16)|(Math.min(255,g)<<8)|Math.min(255,b)};
/* the ground's height along the line, from the track's own heights (x south) */
function laBase(x){const P=LA_PTS;let k=0;while(k<P.length-2&&x>P[k+1][0])k++;const f=clamp((x-P[k][0])/(P[k+1][0]-P[k][0]),0,1);return[lerp(P[k][1],P[k+1][1],f),lerp(P[k][2],P[k+1][2],f)]}
/* the harbour: west of the pier's quay at the south end, the shore swinging inland to the north of it */
const laShore=x=>x>=2150?59:59+(2150-x)*1.4;
function laWater(x,z){return z>laShore(x)||(x>3175&&z>-300)}

/* a 40 ft container: bottom centre at `at`, along R's z; `fine` adds the rails, corner posts and doors */
function ctn(g,R,at,col,fine){const P=lp=>[at[0]+R[0]*lp[0]+R[3]*lp[1]+R[6]*lp[2],at[1]+R[1]*lp[0]+R[4]*lp[1]+R[7]*lp[2],at[2]+R[2]*lp[0]+R[5]*lp[1]+R[8]*lp[2]];
  g.box(2.44,2.59,12.19,{c:col,r:.62,m:.12,mode:CORR,R,at:P([0,1.295,0])});
  if(!fine)return;const dk=laShade(col,.62);
  for(const y of[.07,2.52])for(const x of[-1.21,1.21])g.box(.08,.14,12.2,{c:dk,r:.6,m:.2,R,at:P([x,y,0])});
  for(const z of[-6.04,6.04])for(const x of[-1.17,1.17])g.box(.16,2.59,.16,{c:dk,r:.6,m:.2,R,at:P([x,1.295,z])});
  g.box(2.3,2.42,.05,{c:laShade(col,.85),r:.6,m:.1,R,at:P([0,1.295,6.09])});
  for(const x of[-.9,-.35,.35,.9])g.box(.05,2.3,.06,{c:0x8a8c8e,m:.7,r:.35,R,at:P([x,1.295,6.13])});
  g.box(.03,2.4,.03,{c:dk,R,at:P([0,1.295,6.12])})}
function ctnMesh(k){const g=new GB();ctn(g,I3,[0,0,0],CTN[k],true);return g.mesh()}
const I3=[1,0,0,0,1,0,0,0,1];

/* ---------- moving cranes: a gantry crane straddling the line, its trolley running across it ----------
   look 'rmg' (a warehouse's rail-mounted gantry over the line and its stacks) or 'sts' (a ship-to-shore crane on the
   quay, its boom reaching out over the ship). The trolley runs at height Ht, x metres right of the line.
   Godot (props.gd Gantry) moves it along s, the trolley across and the spreader up and down. */
function makeGantry(o){const mb=new GB(),mt=new GB(),mg=new GB(),rp=new GB();const X=l=>-l;
  const A=o.legs[0],B=o.legs[1],Z=o.zl,H=o.Ht;
  if(o.look==='rmg'){const Y={c:0xe0a21b,r:.45,m:.25},GY={c:0x3a3e42,r:.6,m:.4};
    for(const l of[A,B]){for(const z of[-Z,Z]){mb.box(.9,H-.6,.9,{...Y,at:[X(l),(H-.6)/2,z]})}
      mb.box(1.1,.9,2*Z+2,{...Y,at:[X(l),.95,0]});mb.box(1.0,1.0,2*Z+1.4,{...Y,at:[X(l),H-1.0,0]});
      for(const z of[-Z-.4,-Z+.9,Z-.9,Z+.4])mb.cx(.38,.3,{...GY,at:[X(l),.38,z]},12);
      mb.seg([X(l),1.6,-Z],[X(l),H-1.6,Z],.22,Y);mb.seg([X(l),1.6,Z],[X(l),H-1.6,-Z],.22,Y)}
    for(const z of[-2.3,2.3]){mb.box(B-A+3.4,1.5,.8,{...Y,at:[X((A+B)/2),H-.75,z]});mb.box(B-A+3.4,.12,.15,{c:0x6a6a6a,m:.8,r:.3,at:[X((A+B)/2),H+.06,z]})}
    mb.box(3,2.6,4,{c:0xe8e6df,r:.5,at:[X(B)-.2,H+1.3,0]});mb.box(3.04,.9,3.2,{c:0x1b242a,r:.1,m:.4,at:[X(B)-.2,H+1.6,0]});
    for(const z of[-Z,Z])mb.box(.5,.5,.5,{c:0xff8a20,e:2,at:[X(A),H+.2,z]});
    mt.box(3.6,1.3,5.6,{...Y,at:[0,.65,0]});mt.box(2.2,1.0,3.2,{c:0xd0cec8,r:.5,at:[0,1.8,0]});
    mt.box(1.8,2.0,1.6,{c:0xe8e6df,r:.5,at:[-1.2,-1.3,-2.6]});mt.box(1.6,1.0,.04,{c:0x1b242a,r:.05,m:.4,at:[-1.2,-1.0,-3.42]})}
  else{const W={c:0xe2e1dc,r:.5,m:.2},BL={c:0x2f6aa0,r:.5,m:.25},GY={c:0x3a3e42,r:.6,m:.4};
    const SILL=15,TIP=o.out,BR=o.back;
    for(const l of[A,B]){for(const z of[-Z,Z]){mb.box(1.4,H+2,1.4,{...W,at:[X(l),(H+2)/2,z]});for(const dz of[-1.2,0,1.2])mb.cx(.45,.4,{...GY,at:[X(l),.45,z+dz]},12);mb.box(1.8,1.2,3.6,{...GY,at:[X(l),1.2,z]})}
      mb.box(1.6,1.6,2*Z+1.4,{...W,at:[X(l),SILL,0]});mb.box(1.6,1.8,2*Z+1.4,{...W,at:[X(l),H+1.2,0]});mb.seg([X(l),SILL+1,-Z],[X(l),H,Z],.5,W)}
    for(const z of[-Z,Z]){mb.box(B-A+1.6,1.8,1.4,{...W,at:[X((A+B)/2),SILL,z]});mb.seg([X(A),SILL+1,z],[X(B),H,z],.45,W)}
    // the boom: two box girders from the backreach out over the water, the trolley's rails on top
    for(const z of[-2.4,2.4]){mb.box(TIP-BR,2.2,1.0,{...W,at:[X((TIP+BR)/2),H+.9,z]});mb.box(TIP-BR,.15,.2,{c:0x6a6a6a,m:.8,r:.3,at:[X((TIP+BR)/2),H+2.08,z]});
      for(let l=BR+4;l<TIP-2;l+=8)mb.seg([X(l),H-.1,z],[X(l+4),H+1.9,z],.2,W)}
    for(let l=BR+2;l<TIP;l+=10)mb.box(.5,.4,5.2,{...W,at:[X(l),H-.1,0]});
    // the A-frame over the legs, forestays to the boom tip and backstays to the backreach
    const AP=[X((A+B)/2+2),H+30];for(const z of[-Z,Z]){mb.seg([X(A),H+2,z*.7],[AP[0],AP[1],z*.3],.9,W);mb.seg([X(B),H+2,z*.7],[AP[0],AP[1],z*.3],.9,W)}
    mb.box(2,2,2*Z*.3+2,{...W,at:[AP[0],AP[1],0]});
    for(const z of[-2.2,2.2]){mb.seg([AP[0],AP[1],z],[X(TIP-4),H+2,z],.35,W);mb.seg([AP[0],AP[1],z],[X(B+18),H+2,z],.35,W);mb.seg([AP[0],AP[1],z],[X(BR+2),H+2,z],.45,W)}
    mb.box(.6,.6,.6,{c:0xff3020,e:3,at:[AP[0],AP[1]+1.4,0]});
    // the machinery house on the backreach, and the stairs' landings on a leg
    mb.box(13,6,9,{...BL,mode:CORR,at:[X(BR+8),H+5.2,0]});mb.box(13.4,.3,9.4,{c:0x6a6e72,r:.6,at:[X(BR+8),H+8.3,0]});
    for(let y=5;y<H;y+=6)mb.box(2.6,.2,2.6,{c:0x6a6e72,m:.4,at:[X(A)+1.8,y,Z+1.6]});
    for(const z of[-Z,Z])mb.box(.4,.4,.4,{c:0xffe9a0,e:2.5,at:[X(B),SILL-1,z]});
    mt.box(5.4,2.0,6.6,{...BL,at:[0,.9,0]});mt.box(4.8,.15,6.0,{c:0x6a6e72,at:[0,1.95,0]});
    mt.box(2.6,2.6,2.6,{c:0xe8e6df,r:.5,at:[-1.4,-1.9,-3.3]});mt.box(2.5,.9,.04,{c:0x1b242a,r:.05,m:.4,at:[-1.4,-1.4,-4.62]});mt.box(2.5,.05,2.4,{c:0x1b242a,r:.05,m:.4,at:[-1.4,-3.22,-3.3]})}
  // the spreader: a frame the length of a container, the headblock on top (its bottom at the hook point)
  const SY={c:0xe8b81e,r:.45,m:.3};mg.box(2.4,.5,12.2,{...SY,at:[0,.25,0]});mg.box(1.6,.7,2.4,{...SY,at:[0,.85,0]});for(const z of[-5.9,5.9])mg.box(2.5,.4,.4,{c:0x2a2c2e,m:.4,at:[0,.2,z]});
  for(const x of[-.6,.6])for(const z of[-1.6,1.6])rp.box(.05,1,.05,{c:0x1a1a1a,m:.6,at:[x,0,z]});
  const G={gantry:true,look:o.look,s:o.s,x:o.x0||0,Ht:H,hookY:frS(o.s,0,0).at[1]+H-5,mb:mb.mesh(),mt:mt.mesh(),mg:mg.mesh(),rope:rp.mesh(),ml:o.ml,picks:o.picks||[],update(){},draw(){}};
  ANIMS.push(G);return G}

/* ---------- the container ship at the quay ----------
   Built in its own frame (track frame at the ship's middle, 44 m right of the line, on the water): +x toward the quay,
   z along the line toward the pier's end (the bow). Bays every 13 m; the ones beside the train carry two tiers already,
   and the cranes put the train's boxes on top of them, quay side first (props.gd Ship). */
const LA_SHIP={lat:44,hw:20,deck:12.4,half:145,bay0:-98,dz:13,nb:18,rows:15,rp:2.5};
function laHullW(z){const S=LA_SHIP;let w=S.hw;if(z>65)w*=Math.sqrt(Math.max(0,1-Math.pow((z-65)/(S.half-65),2.2)));if(z<-128)w*=1-.25*sstep(-128,-S.half,z);return Math.max(w,.3)}
function makeShip(sc,c,ml,R){const S=LA_SHIP;const F=frS(sc,S.lat,0);F.at[1]=SC.water;const g=new GB();
  // the hull: rings along z, navy above the waterline, a red boot-top, a white line along the deck edge
  const prof=[[1,S.deck+1.2,0xe8e6e0],[1,S.deck,0x1c2638],[1,1.1,0x1c2638],[1,.7,0x8a2a22],[.96,-6,0x8a2a22],[.6,-11,0x6a2420],[0,-12,0x6a2420]];
  const p=[],c2=[],i=[];const NZ=80;const zs=[];for(let k=0;k<=NZ;k++)zs.push(-S.half+2*S.half*k/NZ);
  const ring=[];for(const sd of[1,-1])for(let j=0;j<prof.length;j++){const q=sd>0?prof[j]:prof[prof.length-1-j];ring.push([sd*q[0],q[1],q[2]])}
  const nR=ring.length;for(const z of zs){const w=laHullW(z);for(const[fx,y,col]of ring){p.push(fx*w,y,z);c2.push(...lin(col))}}
  for(let k=0;k<NZ;k++)for(let j=0;j<nR-1;j++){const a=k*nR+j,b=a+1,d=a+nR,e=d+1;i.push(a,d,b,b,d,e)}
  g.add({p,n:computeNormals(p,i),c:c2,i},{r:.55,m:.2});
  // the deck and the transom
  const dp=[],di=[];for(const z of zs){const w=laHullW(z)-.3;dp.push(w,S.deck+.2,z,-w,S.deck+.2,z)}for(let k=0;k<NZ;k++){const a=k*2;di.push(a,a+2,a+1,a+1,a+2,a+3)}
  g.add({p:dp,n:computeNormals(dp,di),i:di},{c:0x7a3a30,r:.8});
  {const w=laHullW(-S.half);g.box(2*w,S.deck+12,.3,{c:0x1c2638,r:.55,at:[0,S.deck/2-6,-S.half]})}
  for(const sd of[1,-1])g.box(.3,1.6,S.half*2-40,{c:0x1c2638,r:.6,at:[sd*(S.hw-.15),S.deck+1.4,-20]});
  g.box(2*S.hw*.7,3,22,{c:0x1c2638,r:.6,at:[0,S.deck+1.5,S.half-16]});g.box(2*S.hw*.72,.3,22,{c:0xe8e6e0,at:[0,S.deck+3.05,S.half-16]});
  g.box(14,.4,.4,{c:0xe8e6e0,at:[0,S.deck+8,S.half-10]});g.box(.4,10,.4,{c:0xd8d6d0,at:[0,S.deck+4,S.half-10]});
  // the superstructure aft: white decks with a band of windows on each, the bridge wings across the full beam, the funnel behind
  const sz=-114;for(let k=0;k<7;k++){const y=S.deck+k*3.6;g.box(30,3.6,12,{c:0xeeece6,r:.55,at:[0,y+1.8,sz]});g.box(30.1,1.1,12.1,{c:0x1b242a,r:.08,m:.4,at:[0,y+2.2,sz]})}
  g.box(2*S.hw,2.8,9,{c:0xeeece6,r:.55,at:[0,S.deck+26.6,sz+1.5]});g.box(2*S.hw+.1,1.3,9.1,{c:0x1b242a,r:.08,m:.4,at:[0,S.deck+26.9,sz+1.5]});
  g.box(4,6,4,{c:0xeeece6,at:[0,S.deck+31,sz]});g.box(.3,6,.3,{c:0xd0d0d0,at:[0,S.deck+36,sz]});
  g.box(9,9,8,{c:0x2a2c30,r:.6,at:[0,S.deck+24.5,sz-14]});g.box(9.1,2,8.1,{c:0xb5382a,r:.6,at:[0,S.deck+26,sz-14]});
  for(const sd of[1,-1])g.box(.6,.6,.6,{c:sd>0?0x30ff60:0xff3020,e:3,at:[sd*S.hw,S.deck+28.2,sz+1.5]});
  // the hatch covers in every bay, lashing bridges between them, and the cargo already aboard
  const bays=[],rowsOk=[];const stack=new GB();
  for(let b=0;b<S.nb;b++){const z=S.bay0+b*S.dz;const s=sc+z;const open=Math.abs(s-c)<98;const w=Math.min(laHullW(z-6.2),laHullW(z+6.2));
    g.box(2*w-1.4,.5,12.6,{c:0x5a5e62,r:.6,m:.3,at:[0,S.deck+.45,z]});if(b>0)for(const sd of[1,-1])g.box(.2,4,.2,{c:0x6a6e72,m:.4,at:[sd*(w-1),S.deck+2.6,z-6.5]});
    const ok=[];for(let r=0;r<S.rows;r++){const x=(r-(S.rows-1)/2)*S.rp;if(Math.abs(x)+1.25<w-.8)ok.push(x)}
    ok.sort((a,b2)=>b2-a);rowsOk.push(ok);bays.push([z,s]);
    for(const x of ok){const nt=open?2:3+(R()*3|0);for(let t=0;t<nt;t++)ctn(stack,I3,[x,S.deck+.7+t*2.59,z],CTN_X[R()*CTN_X.length|0],false)}}
  // the Godot ship node draws g and stack together (the cargo aboard as part of the hull)
  for(let k=0;k<stack.P.length;k++)g.P.push(stack.P[k]);const base=(g.P.length-stack.P.length)/3;
  for(const a of['N','C','M','U'])for(const v of stack[a])g[a].push(v);for(const ix of stack.I)g.I.push(ix+base);
  const SH={ship:true,F,mesh:g.mesh(),ml,bays,rows:rowsOk,y0:S.deck+.7+2*2.59,update(){},draw(){}};ANIMS.push(SH);return SH}

/* ---------- static stock: double-stack well cars, locomotives, trucks ---------- */
function laTrucks(g,F,z,r){for(const x of[-.75,.75])for(const dz of[-.9,.9])g.cx(r,.14,{c:0x1c1c1c,m:.5,R:RX(F),at:placeIn(F,[x,.12+r,z+dz])},10);g.box(2.4,.5,2.8,{c:0x2a2c2e,m:.3,R:F.R,at:placeIn(F,[0,.65,z])})}
function laWell(g,F,R){const P=lp=>placeIn(F,lp);const BR={c:0x5a3a2a,r:.8,m:.2,R:F.R};
  g.box(2.6,1.0,15.4,{...BR,at:P([0,.95,0])});for(const z of[-8.6,8.6])g.box(2.4,1.4,1.6,{...BR,at:P([0,1.6,z])});
  for(const sd of[-1,1])g.box(.1,.9,15.4,{c:0x4a2e22,r:.8,R:F.R,at:P([sd*1.32,1.3,0])});
  ctn(g,F.R,P([0,.65,0]),CTN_X[R()*CTN_X.length|0],false);if(R()<.85)ctn(g,F.R,P([0,3.24,0]),CTN_X[R()*CTN_X.length|0],false);
  laTrucks(g,F,-8.9,.42);laTrucks(g,F,8.9,.42)}
function laLoco(g,F,body,trim){const P=lp=>placeIn(F,lp);const B={c:body,r:.5,m:.2,R:F.R};
  g.box(2.6,.5,21.6,{c:0x2a2c2e,m:.3,R:F.R,at:P([0,1.35,0])});g.box(2.2,2.7,15,{...B,at:P([0,3.0,-2.6])});g.box(3.0,3.4,3.6,{...B,at:P([0,3.3,7.2])});
  g.box(2.8,1.6,1.8,{...B,at:P([0,2.3,9.8])});g.box(2.84,.8,3.64,{c:0x1b242a,r:.08,m:.4,R:F.R,at:P([0,4.2,7.2])});
  g.box(3.04,.35,21.4,{c:trim,r:.5,R:F.R,at:P([0,1.75,0])});for(let k=0;k<3;k++)g.cyl(.8,.8,.25,14,{c:0x2a2c2e,m:.4,R:F.R,at:P([0,4.45,-8+k*2.2])});
  g.box(.5,.6,.5,{c:0x2a2c2e,R:F.R,at:P([0,4.6,-.4])});g.box(2.6,1.2,3.2,{c:0x3a3c3e,m:.3,R:F.R,at:P([0,.9,0])});
  laTrucks(g,F,-7.2,.52);laTrucks(g,F,7.2,.52)}
function laTruck(g,x,y,z,yaw,col,ctnCol){const R=eul([0,yaw,0]);const P=lp=>[x+R[0]*lp[0]+R[6]*lp[2],y+lp[1],z+R[2]*lp[0]+R[8]*lp[2]];
  g.box(2.5,2.2,2.4,{c:col,r:.45,m:.2,R,at:P([0,2.2,7.8])});g.box(2.4,1.2,1.8,{c:col,r:.45,m:.2,R,at:P([0,1.6,9.6])});g.box(2.42,.9,.05,{c:0x1b242a,r:.05,m:.4,R,at:P([0,2.6,9.0])});
  g.box(2.3,1.3,.05,{c:0x1b242a,r:.05,m:.4,R,at:P([0,2.75,8.98])});g.cyl(.12,.12,2.4,6,{c:0x9aa0a6,m:.8,R,at:P([1.1,3.4,6.7])});
  g.box(1.0,.3,13.5,{c:0x2a2c2e,m:.4,R,at:P([0,1.15,0])});
  for(const z2 of[8.6,6.2,-4.6,-5.9])for(const sx of[-1,1])g.cx(.5,.5,{c:0x1c1c1c,r:.8,R,at:P([sx*1.0,.5,z2])},10);
  if(ctnCol!==undefined)ctn(g,R,P([0,1.3,-.6]),ctnCol,false)}

/* ---------- the scene ---------- */
function sceneContainer(){return{id:'container',closed:false,cell:16,margin:1500,flatW:12,water:0,water3:0x1d4658,wshallow:0x3f7a78,grass:true,ballast:0x7a756e,sleeper:0x6a645c,bridgeCol:0x9a9a96,
  sky:{top:0x4a86cc,hor:0xd8d6cc,sun:[.38,.72,.42],sunC:0xfff2dc,gnd:0x8a7a5a,cloud:.3,exp:.86,fog:1/4200},
  g:{snowL:-999,sandL:-999},tp:{grassA:0x7a7a46,grassB:0xa49456,dry:0xb4a476,rock:0x8a7a68,snow:0xffffff,sand:0xc8b48a,grav:0x8e8b86},
  pts:LA_PTS,
  nat(x,z){const[y,zc]=laBase(x);let h=y-.4+fbm(x/300,z/300,3,171)*1.2+fbm(x/60,z/60,2,172)*.3;
    {const d=Math.max(z-laShore(x),Math.min(x-3175,z+300));if(d>-4)h=lerp(h,-12,sstep(-4,4,d))}
    return h},
  post(x,z,h){return applyFlatSpots(x,z,h)},
  paveF(x,z){if(!TR)return 0;if(laWater(x,z))return 0;const[d,k]=nearestTrack(x,z);const s=k>=0?k*TR.ds:0;
    if(x>2100&&z<60)return 1;                                               // the terminal and the pier
    if(k>=0&&s<780&&d<75)return .95;                                        // the yard
    for(const w of SITES.loads||[])if(k>=0&&Math.abs(s-w.c)<150&&d<60)return .95;
    return 0},
  flags(){ttFlags();const L=TR.L;
    SITES.loads=LA_WH.map(w=>({c:Math.round(w.f*L),half:30,name:w.name}));SITES.load=SITES.loads[0];SITES.unload={c:Math.round(L-170),half:30};
    SITES.yard=LA_YARD;SITES.shed=LA_SHED;
    for(let q=10;q<=760;q+=16)for(const lat of[-8,-20,-34,10,26]){const F=frS(q,lat,0);flatSpot(F,14,trackAt(q)[1]-.45)}
    for(const w of SITES.loads)for(let q=w.c-130;q<=w.c+130;q+=16)for(const lat of[-14,0,12,24]){const F=frS(q,lat,0);flatSpot(F,12,trackAt(q)[1]-.45)}},
  rocks:{n:150,cols:[0x9a8a72,0x8a7a64,0xa89a80],size:[.3,1.2],dens:(x,z,h)=>.3},
  trees:{n:2600,t:[['palm',.42],['round',.33],['bush',.25]],
    dens:(x,z,h,d)=>{if(h<1.2||laWater(x,z))return 0;if(x>2080&&z<70)return 0;const[,k]=nearestTrack(x,z);if(k>=0&&k*TR.ds<800&&d<90)return 0;return(d<30?.15:.6)*(.25+.75*sstep(.1,.5,fbm(x/260,z/260,2,173)))}},
  decorate(R){SITES.tt=[buildTurntable(false),buildTurntable(true)];
    const ml=CTN.map((c,k)=>ctnMesh(k));
    laYard(R);laFreeways(R);SITES.loads.forEach((w,k)=>laWarehouse(R,w,k,ml));laRefinery(R);laPort(R,ml);laCorridor(R);laFar(R)}}}
SCENES.container=sceneContainer;

/* ---------- Hobart Yard ---------- */
function laYard(R){const g=new GB();const Y=LA_YARD;
  // three storage roads on the left beyond the shed: double-stack trains waiting to go, and parked locomotives
  const ROADS=[-26,-31,-36];for(const lat of ROADS){const n=Math.floor((720-40)/4);for(let k=0;k<n;k++){const s=40+k*4+2,F=frS(s,lat,0),P=lp=>placeIn(F,lp);
      g.box(3.4,.3,4.05,{c:0x6a655e,r:.95,R:F.R,at:P([0,-.32,0])});for(let z=-1.75;z<2;z+=.65)g.box(2.5,.12,.24,{c:0x5a4a3a,r:.9,mode:2,R:F.R,at:P([0,-.12,z])});
      for(const x of[-.7175,.7175])g.box(.08,.18,4.02,{c:0x8a8f96,r:.35,m:.85,R:F.R,at:P([x,.03,0])})}}
  const at=(s,lat,rev)=>{const F=frS(s,lat,0);F.at[1]=trackAt(s)[1];return rev?{at:F.at,R:mulR(F.R,eul([0,PI,0]))}:F};
  for(let k=0;k<24;k++)laWell(g,at(70+k*18.4,ROADS[0]),R);
  laLoco(g,at(56,ROADS[1],true),0xd8b41e,0xb02a1f);laLoco(g,at(79,ROADS[1],true),0xd8b41e,0xb02a1f);for(let k=0;k<14;k++)laWell(g,at(104+k*18.4,ROADS[1]),R);
  for(let k=0;k<9;k++)laWell(g,at(320+k*18.4,ROADS[2]),R);laLoco(g,at(640,ROADS[2]),0xe0742a,0x1c1c1c);laLoco(g,at(663,ROADS[2]),0xe0742a,0x1c1c1c);
  // the engine shed over the shed road: steel frame, corrugated walls with a band of windows, a big door open toward
  // the points, a shallow roof with smoke vents, lit inside
  {const s0=LA_SHED[0],s1=LA_SHED[1],L=s1-s0,sc=(s0+s1)/2,lat=Y.sid[1].off,F=frS(sc,lat,0),P=lp=>placeIn(F,lp);const Wc={c:0xa8aaa6,r:.6,m:.25,mode:CORR,R:F.R},Fr={c:0x2f5d8a,r:.5,m:.3,R:F.R};
    F.at[1]=trackAt(sc)[1]-.4;
    for(const sd of[-1,1]){g.box(.3,9,L,{...Wc,at:P([sd*4.6,4.5,0])});g.box(.34,1.4,L-2,{c:0x26323c,r:.1,m:.4,R:F.R,at:P([sd*4.62,6.6,0])});
      for(let z=-L/2;z<=L/2;z+=8)g.box(.5,9.2,.5,{...Fr,at:P([sd*4.75,4.6,z])})}
    g.box(9.5,9,.3,{...Wc,at:P([0,4.5,-L/2])});for(const sd of[-1,1])g.box(2.2,9,.3,{...Wc,at:P([sd*3.6,4.5,L/2])});g.box(9.5,2.6,.3,{...Wc,at:P([0,7.7,L/2])});
    g.box(5.2,.6,.6,{...Fr,at:P([0,6.2,L/2+.1])});g.box(10.4,.4,L+1,{c:0x5a5e62,r:.6,m:.3,R:F.R,at:P([0,9.2,0])});
    for(let z=-L/2+6;z<L/2;z+=12)g.box(1.4,1.2,2.4,{c:0x3a3c3e,r:.7,R:F.R,at:P([0,10,z])});
    for(let z=-L/2+4;z<L/2;z+=10)g.box(1.2,.15,.6,{c:0xfff2c8,e:2,R:F.R,at:P([0,8.8,z])});
    for(let z=-L/2+3;z<L/2-2;z+=3)g.box(.8,.12,.3,{c:0x7a756e,r:.9,R:F.R,at:P([0,.25,z])});
    g.box(9.2,.2,L-.6,{c:0x4a4744,r:.9,R:F.R,at:P([0,.05,0])});
    occupied.push([F.at[0],F.at[2],L/2+6])}
  // the fuel rack beside the shed road outside the door, the sand tower and a fuel tank
  {const F=onGround(frS(404,-19.6,0));g.box(3,10,3,{c:0x8a8c8e,m:.3,R:F.R,at:placeIn(F,[0,5,0])});g.box(1.6,3,1.6,{c:0x8a8c8e,m:.3,R:F.R,at:placeIn(F,[0,11.5,0])});
    g.seg(placeIn(F,[0,9,0]),placeIn(F,[2.6,6.5,0]),.3,{c:0x5a5e62,m:.4});occupied.push([F.at[0],F.at[2],5])}
  // the yard office and staff car park, on the right past the points
  {const F=onGround(frS(560,24,0)),P=lp=>placeIn(F,lp);g.box(22,7,12,{c:0xd8cfb8,r:.8,mode:8,R:F.R,at:P([0,3.5,0])});g.box(22.4,.4,12.4,{c:0x6a6e72,R:F.R,at:P([0,7.1,0])});
    for(let z=-9;z<=9;z+=3)g.box(1.8,1.4,.08,{c:0x26323c,r:.1,m:.4,R:F.R,at:P([-6.05,3.6,z]).map((v,i)=>v)});
    for(let k=0;k<10;k++)laTruck(g,...placeIn(F,[-14,0,-18+k*4]),0,[0xb8bcc0,0x2a3a5a,0x8a1a1a,0xe8e6e0][k%4]);occupied.push([F.at[0],F.at[2],22])}
  // the intermodal ramp on the right beyond the loop: containers on chassis waiting for trains, and a parked RTG crane
  for(let k=0;k<26;k++){const s=290+k*17,F=onGround(frS(s,36+(k%2)*16,0)),yaw=Math.atan2(F.R[6],F.R[8]);laTruck(g,F.at[0],F.at[1],F.at[2],yaw,[0xe8e6e0,0x2c63a0,0xb5382a,0x2a2c30][k%4],R()<.8?CTN_X[R()*CTN_X.length|0]:undefined)}
  // light towers along the yard
  for(let s=60;s<760;s+=110)for(const lat of[-42,46]){const F=onGround(frS(s,lat,0));g.cyl(.35,.5,30,8,{c:0x8a8c8e,m:.6,r:.4,at:[F.at[0],F.at[1]+15,F.at[2]]});
    g.box(4,2,.6,{c:0x3a3c3e,R:F.R,at:[F.at[0],F.at[1]+30,F.at[2]]});for(const x of[-1.4,0,1.4])g.box(1,.8,.2,{c:0xfff4d8,e:2.4,R:F.R,at:placeIn({at:[F.at[0],F.at[1]+30,F.at[2]],R:F.R},[x,0,-.35])})}
  // the yard's chain-link fence along Hobart's west side
  for(let s=20;s<780;s+=3){const F=onGround(frS(s,-46,0));if(s%6<1)g.box(.08,2.2,.08,{c:0x8a8c8e,m:.6,r:.5,R:F.R,at:[F.at[0],F.at[1]+1.1,F.at[2]]});g.box(.05,.05,3,{c:0x8a8c8e,m:.6,R:F.R,at:[F.at[0],F.at[1]+2.15,F.at[2]]})}
  addStatic(g.mesh());
  for(let s=0;s<780;s+=12)for(const lat of[-10,-30,10,30,44]){const F=frS(s,lat,0);occupied.push([F.at[0],F.at[2],12])}}

/* ---------- the Alameda Corridor: Alameda Street beside the line, industry both sides, a power line ---------- */
function laCorridor(R){const g=new GB(),rd=new GB();const L=TR.L;const S0=820,S1=L-980,RL=-46;
  // Alameda Street: six lanes and a median with palms, the line's left side
  {const i0=sI(S0),n=Math.round((S1-S0)/TR.ds);ribSharp(rd,[[RL-14,-.25],[RL+14,-.25]],i0,n,{c:0x46484c,r:.9,mode:5});ribSharp(rd,[[RL-1.5,-.08],[RL+1.5,-.08]],i0,n,{c:0x8a8a80,r:.9});
    for(const off of[-10.5,-7,7,10.5])for(let s=S0;s<S1;s+=9){const F=frS(s,RL+off,0);F.at[1]=trackAt(s)[1]-.22;rd.box(.15,.04,3,{c:0xe8e6e0,r:.6,R:F.R,at:F.at})}
    for(const off of[-3.6,3.6]){const F0=frS(S0,RL+off,0);for(let s=S0;s<S1;s+=4){const F=frS(s,RL+off,0);F.at[1]=trackAt(s)[1]-.22;rd.box(.15,.04,4,{c:0xe8c43a,r:.6,R:F.R,at:F.at})}}
    for(let s=S0;s<S1;s+=24)(SC.extraTrees=SC.extraTrees||[]).push([...(()=>{const F=frS(s,RL,0);return[F.at[0],F.at[2]]})(),'palm',trackAt(s)[1]-.1]);
    for(let s=S0+12;s<S1;s+=48)for(const sd of[-1,1]){const F=frS(s,RL+sd*15.5,0);F.at[1]=trackAt(s)[1];g.cyl(.12,.16,9,8,{c:0x8a8c8e,m:.6,at:[F.at[0],F.at[1]+4.5,F.at[2]]});
      const T=placeIn(F,[sd*2.2,9,0]);g.seg([F.at[0],F.at[1]+9,F.at[2]],T,.12,{c:0x8a8c8e,m:.6});g.box(.6,.2,.3,{c:0xfff2c8,e:1.5,at:[T[0],T[1]-.1,T[2]]})}
    // traffic on it
    for(let s=S0+20;s<S1;s+=R()*60+18){const lane=[-12,-8.8,-5.3,5.3,8.8,12][R()*6|0];const F=frS(s,RL+lane,0);F.at[1]=trackAt(s)[1]-.25;const yaw=Math.atan2(F.R[6],F.R[8])+(lane<0?PI:0);
      if(R()<.3)laTruck(g,F.at[0],F.at[1],F.at[2],yaw,[0xe8e6e0,0x2c63a0,0xb5382a,0x2a2c30,0x3a7046][R()*5|0],CTN_X[R()*CTN_X.length|0]);
      else{const Rr=eul([0,yaw,0]),c=[0xe8e6e0,0x2a2c30,0x8a8f96,0xb5382a,0x2c4a7a,0xc8c0a8][R()*6|0];const P=lp=>[F.at[0]+Rr[0]*lp[0]+Rr[6]*lp[2],F.at[1]+lp[1],F.at[2]+Rr[2]*lp[0]+Rr[8]*lp[2]];
        g.box(1.8,.8,4.5,{c,r:.3,m:.4,R:Rr,at:P([0,.7,0])});g.box(1.6,.6,2.4,{c:0x1b242a,r:.08,m:.4,R:Rr,at:P([0,1.3,-.2])})}}
    for(let s=S0;s<S1;s+=10){const F=frS(s,RL,0);occupied.push([F.at[0],F.at[2],16])}}
  // the power line on the right: lattice pylons every 280 m, three wires
  {let prev=null;for(let s=860;s<L-1100;s+=280){const F=onGround(frS(s,58,0)),P=lp=>placeIn(F,lp);const ST={c:0x9a9ca0,m:.6,r:.45,R:F.R};
      for(const x of[-2.2,2.2])for(const z of[-2.2,2.2])g.seg(P([x,0,z]),P([x*.25,26,z*.25]),.25,ST);for(let y=4;y<26;y+=5)g.box(4.4*(1-y/34),.2,.2,{...ST,at:P([0,y,0])});
      g.box(14,.4,.5,{...ST,at:P([0,24,0])});g.box(9,.4,.5,{...ST,at:P([0,29,0])});g.seg(P([0,24,0]),P([0,31,0]),.3,ST);
      const tips=[P([6.6,23.4,0]),P([-6.6,23.4,0]),P([0,28.4,0])];if(prev)for(let k=0;k<3;k++){const a=prev[k],b=tips[k],m=lerp3(a,b,.5);m[1]-=4;g.seg(a,m,.05,{c:0x2a2a2a});g.seg(m,b,.05,{c:0x2a2a2a})}prev=tips;occupied.push([F.at[0],F.at[2],8])}}
  // industry: warehouses, plants and yards both sides, set square to the line, with car parks and trucks
  const used=[];let placed=0;
  for(let t=0;t<2600&&placed<240;t++){const s=820+R()*(L-1900),sd=R()<.5?-1:1,lat=sd*(72+R()*560);const F=frS(s,lat,0);const x=F.at[0],z=F.at[2];
    const w=30+R()*70,d=30+R()*90,h=8+R()*9;if(laWater(x,z)||laWater(x+40,z+40)||!okPlace(x,z,Math.max(w,d)*.6))continue;
    if(x>2050||(x>1450&&z>100))continue;
    const y=heightAt(x,z),Rr=F.R,P=lp=>placeIn({at:[x,y,z],R:Rr},lp);const col=[0xd8d0bc,0xc8c4b8,0xb8a890,0xe0dccf,0x9aa0a4,0xc4b49a,0xa8b0b0][R()*7|0];
    g.box(w,h,d,{c:col,r:.85,mode:R()<.5?CORR:8,R:Rr,at:P([0,h/2-.5,0])});g.box(w+.3,.5,d+.3,{c:laShade(col,.8),r:.7,R:Rr,at:P([0,h,0])});
    for(let k=0;k<3+R()*5;k++)g.box(2+R()*3,1.4,2+R()*3,{c:0xb8bcc0,m:.4,r:.4,R:Rr,at:P([(R()-.5)*(w-6),h+.7,(R()-.5)*(d-6)])});
    for(let k=0;k<Math.floor(d/14);k++)g.box(.1,3.6,3.2,{c:0x5a5e62,m:.3,r:.5,R:Rr,at:P([-sd*(w/2+.05),1.3,-d/2+7+k*14])});
    if(R()<.35)g.box(.1,1.2,w*.6,{c:0x2c63a0,R:mulR(Rr,eul([0,PI/2,0])),at:P([0,h-2,d/2+.06])});
    const pk=P([-sd*(w/2+14),0,0]);rd.box(22,.12,d,{c:0x55575a,r:.95,R:Rr,at:[pk[0],heightAt(pk[0],pk[2])+.08,pk[2]]});
    for(let k=0;k<d/6;k++)if(R()<.5){const q=P([-sd*(w/2+14+(R()-.5)*12),0,-d/2+3+k*6]);g.box(1.8,1.3,4.4,{c:[0xe8e6e0,0x2a2c30,0x8a8f96,0xb5382a,0x2c4a7a][R()*5|0],r:.3,m:.4,R:mulR(Rr,eul([0,PI/2,0])),at:[q[0],heightAt(q[0],q[2])+.75,q[2]]})}
    occupied.push([x,z,Math.max(w,d)*.62+10]);placed++}
  addStatic(g.mesh());addStatic(rd.mesh({cast:false}))}

/* ---------- the freeways crossing over the line: the Century (I-105, the Metro C Line in its median), Artesia (SR-91)
   and San Diego (I-405) ---------- */
function laFreeways(R){const g=new GB();
  for(const f of LA_FWY){const s=nearestS(f.x,laBase(f.x)[1]);const F0=frS(s,0,0);const y0=trackAt(s)[1]+10.5;const T=tanAt(s);const yaw=Math.atan2(T[0],T[2])+PI/2;
    const Rr=eul([0,yaw,0]),P=lp=>[F0.at[0]+Rr[0]*lp[0]+Rr[6]*lp[2],y0+lp[1],F0.at[2]+Rr[2]*lp[0]+Rr[8]*lp[2]];const CON={c:0xc4c0b6,r:.85,R:Rr};
    const half=900,W=f.name==='I-105'?44:36;
    for(let z=-half;z<half;z+=40){const p=P([0,0,z+20]);const gy=heightAt(p[0],p[2]);const top=y0;
      g.box(W,1.6,40.4,{...CON,at:[p[0],top-.8,p[2]]});g.box(W-1,.1,40.4,{c:0x4a4c50,r:.9,R:Rr,at:[p[0],top+.02,p[2]]});
      for(const sd of[-1,1])g.box(.5,1.1,40.4,{...CON,at:P([sd*(W/2-.25),.55,z+20])});
      if(f.name==='I-105')for(const sd of[-1,1])g.box(.08,.15,40.4,{c:0x8a8f96,m:.8,R:Rr,at:P([sd*.72,.1,z+20])});
      const dTr=Math.abs(z+20);if(dTr>18&&!(dTr>28&&dTr<64)){for(const sd of[-1,1]){const c=P([sd*W*.28,0,z+20]);g.cyl(1.2,1.2,top-gy,12,{c:0xc4c0b6,r:.85,at:[c[0],gy+(top-gy)/2-.8,c[2]]})}g.box(W*.75,1.6,2.4,{...CON,at:P([0,-2.2,z+20])})}
      for(let k=0;k<2;k++)if(R()<.8){const lane=(R()<.5?-1:1)*(4+R()*(W/2-9));const q=P([lane,0,z+R()*40]);
        if(R()<.25)laTruck(g,q[0],top,q[2],yaw+(lane<0?PI:0),[0xe8e6e0,0x2c63a0,0xb5382a][R()*3|0],CTN_X[R()*CTN_X.length|0]);
        else g.box(1.8,1.3,4.4,{c:[0xe8e6e0,0x2a2c30,0x8a8f96,0xb5382a,0x2c4a7a][R()*5|0],r:.3,m:.4,R:Rr,at:[q[0],top+.75,q[2]]})}
      occupied.push([p[0],p[2],W*.6])}
    // a green freeway sign over the lanes beside the line
    {const p=P([0,0,-60]);g.box(W*.9,.4,.4,{c:0x8a8c8e,m:.6,R:Rr,at:[p[0],y0+7,p[2]]});g.box(8,3,.2,{c:0x1e6a3a,r:.5,R:Rr,at:P([-W*.2,6,-60.3])});g.box(6,.5,.22,{c:0xe8e6e0,R:Rr,at:P([-W*.2,6.4,-60.35])})}}
  addStatic(g.mesh())}
function nearestS(x,z){let best=1e18,bs=0;for(let i=0;i<TR.N;i++){const p=TR.P[i],d=(p[0]-x)**2+(p[2]-z)**2;if(d<best){best=d;bs=i*TR.ds}}return bs}

/* ---------- a warehouse stop: the distribution centre on the right, the container stack between it and the line,
   the rail-mounted gantry crane over both, trucks at the dock doors ---------- */
const LA_RMG={legs:[-6,22],zl:7,Ht:16,rows:[7,10,13,16]};
function laWarehouse(R,w,k,ml){const g=new GB();const c=w.c,X=LA_RMG;
  // the crane's rails, and the stack: rows of containers along the line, the first row (by the line) one high with
  // the boxes for the train waiting on it (props.gd Gantry picks), the rest two to four high
  for(const lat of X.legs)for(let s=c-125;s<c+125;s+=4){const F=frS(s,lat,0);F.at[1]=trackAt(s)[1]-.35;g.box(1.2,.3,4.02,{c:0x8a8a84,r:.9,R:F.R,at:F.at});g.box(.12,.2,4.02,{c:0x8a8f96,m:.85,r:.35,R:F.R,at:[F.at[0],F.at[1]+.22,F.at[2]]})}
  for(const lat of X.legs)for(const s of[c-125,c+125]){const F=frS(s,lat,0);F.at[1]=trackAt(s)[1];g.box(1.6,1.2,.6,{c:0xb02a1f,R:F.R,at:[F.at[0],F.at[1]+.6,F.at[2]]})}
  const picks=[];let j=0;
  for(const lat of X.rows)for(let s=c-114;s<=c+114;s+=13){const F=frS(s,lat,0);const y=trackAt(s)[1]-.4;
    const n=lat===X.rows[0]?1:2+(R()*3|0);for(let t=0;t<n;t++)ctn(g,F.R,[F.at[0],y+t*2.59,F.at[2]],CTN_X[R()*CTN_X.length|0],false);
    if(lat===X.rows[0]&&Math.abs(s-c)<100){picks.push([s,lat,y+2.59,j%6]);j++}}
  SITES['rmg'+k]=makeGantry({look:'rmg',s:c-40,legs:X.legs,zl:X.zl,Ht:X.Ht,x0:6,ml,picks});
  // the distribution centre: a long tilt-up concrete building, dock doors on the stack side, a blue band and the
  // office at one end with glass
  {const F=onGround(frS(c,62,0)),P=lp=>placeIn(F,lp);const L=300,W=60,H=13;const col=[0xd8d0bc,0xe0dccf,0xc8c0b0][k];
    g.box(W,H,L,{c:col,r:.85,mode:6,R:F.R,at:P([0,H/2-.4,0])});g.box(W+.4,.6,L+.4,{c:laShade(col,.85),R:F.R,at:P([0,H,0])});
    g.box(.12,1.4,L,{c:[0x2c63a0,0x3a7046,0xb5382a][k],R:F.R,at:P([W/2+.07,H-2.2,0])});
    for(let z=-L/2+8;z<L/2-6;z+=7)g.box(.12,3.4,3.2,{c:0x5a5e62,m:.3,r:.5,R:F.R,at:P([W/2+.07,1.4,z])});
    g.box(14,10,24,{c:0x2a3a4a,r:.1,m:.5,R:F.R,at:P([-W/2-6,5,L/2-16])});
    for(let n=0;n<16;n++)g.box(1.6,.8,1.6,{c:0xb8bcc0,m:.4,r:.4,R:F.R,at:P([(R()-.5)*(W-8),H+.6,(R()-.5)*(L-10)])});
    for(let n=0;n<7;n++){const q=P([-W/2-14,0,-L/2+30+n*36]);laTruck(g,q[0],heightAt(q[0],q[2]),q[2],Math.atan2(F.R[6],F.R[8])+(n%2?PI:0),[0xe8e6e0,0x2c63a0,0xb5382a,0x2a2c30][n%4],R()<.7?CTN_X[R()*CTN_X.length|0]:undefined)}
    occupied.push([F.at[0],F.at[2],L/2+10])}
  // the truck lane on the left, a sign at the gate
  for(let s=c-150;s<c+150;s+=10){const F=frS(s,-16,0);occupied.push([F.at[0],F.at[2],10])}
  for(let n=0;n<5;n++){const F=frS(c-110+n*50,-15,0);F.at[1]=trackAt(c)[1]-.4;laTruck(g,F.at[0],F.at[1],F.at[2],Math.atan2(F.R[6],F.R[8]),[0xe8e6e0,0x2c63a0,0xb5382a,0x2a2c30][n%4],CTN_X[R()*CTN_X.length|0])}
  for(let s=c-125;s<c+125;s+=10){const F=frS(s,12,0);occupied.push([F.at[0],F.at[2],14])}
  addStatic(g.mesh())}

/* ---------- the Wilmington refinery: tanks, columns, pipe racks, a flare ---------- */
function laRefinery(R){const g=new GB();const x0=1520,z0=250;
  for(let k=0;k<22;k++){const x=x0+(k%6)*60+(R()-.5)*8,z=z0+Math.floor(k/6)*58+(R()-.5)*8;if(!okPlace(x,z,26)||laWater(x,z))continue;const r=12+R()*10,h=10+R()*6,y=heightAt(x,z);
    g.cyl(r,r,h,28,{c:0xe8e6e0,r:.5,m:.2,at:[x,y+h/2,z]});g.cyl(r*.98,r*.6,1.6,28,{c:0xdcdad2,r:.5,at:[x,y+h+.8,z]});g.seg([x+r,y,z],[x+r*.3,y+h,z],.15,{c:0x8a8c8e,m:.5});occupied.push([x,z,r+4])}
  const ux=1800,uz=170;for(let k=0;k<8;k++){const x=ux+(k%4)*16,z=uz+Math.floor(k/4)*22,y=heightAt(x,z),h=24+R()*26,r=1.6+R()*1.6;
    g.cyl(r,r,h,16,{c:0xb8bcc0,m:.5,r:.35,at:[x,y+h/2,z]});for(let yy=6;yy<h;yy+=8)g.cyl(r+.6,r+.6,.3,16,{c:0x8a8c8e,m:.5,at:[x,y+yy,z]})}
  for(let k=0;k<6;k++)g.box(70,1.2,3,{c:0x7a7e82,m:.5,r:.5,at:[ux+24,heightAt(ux,uz)+6+k*.1,uz-14+k*12]});
  {const y=heightAt(ux+90,uz+40);g.cyl(1.2,1.4,60,10,{c:0xb02a1f,r:.6,at:[ux+90,y+30,uz+40]});g.cyl(1.3,1.3,3,10,{c:0xe8e6e0,at:[ux+90,y+52,uz+40]})}
  occupied.push([ux+30,uz+20,70]);
  // pumpjacks in the oil field between the line and the refinery
  for(let k=0;k<14;k++){const x=1250+R()*500,z=110+R()*260;if(!okPlace(x,z,6)||laWater(x,z))continue;const y=heightAt(x,z),yaw=R()*6.28,Rr=eul([0,yaw,0]),P=lp=>[x+Rr[0]*lp[0]+Rr[6]*lp[2],y+lp[1],z+Rr[2]*lp[0]+Rr[8]*lp[2]];
    g.box(1.6,.5,6,{c:0x4a4e52,R:Rr,at:P([0,.25,0])});g.seg(P([-.6,.5,0]),P([0,4,0]),.2,{c:0x5a5e62});g.seg(P([.6,.5,0]),P([0,4,0]),.2,{c:0x5a5e62});
    g.box(.5,.6,6,{c:0x2a2c30,R:mulR(Rr,eul([.2,0,0])),at:P([0,4.4,0])});g.box(1.4,2.2,1,{c:0x2a2c30,R:Rr,at:P([0,4,3.2])});g.box(1,1.6,.6,{c:0xd8b41e,R:Rr,at:P([0,1.6,-2.4])});occupied.push([x,z,6])}
  addStatic(g.mesh())}

/* ---------- the Port of Long Beach ---------- */
function laPort(R,ml){const g=new GB(),st=new GB();const L=TR.L,c=SITES.unload.c;
  // the quay: a concrete apron along the line's right side with a wall into the water, fenders and bollards, the
  // pier's end beyond the turntable
  const q0=L-1000;{const i0=sI(q0),n=Math.round((L-33-q0)/TR.ds)+1;ribSharp(g,[[3,-.6],[21,-.6],[21,-5]],i0,n,{c:0xb8b4aa,r:.9,mode:3})}
  for(let s=q0+6;s<L;s+=12){const F=frS(s,20.4,0),P=lp=>placeIn(F,lp);g.box(.7,2.4,2.2,{c:0x1a1a1a,r:.9,R:F.R,at:P([.6,-2.2,0])});g.cyl(.25,.35,.7,10,{c:0x2a2c2e,m:.4,R:F.R,at:P([-.8,-.25,4])})}
  for(const lat of[-13,17])for(let s=q0;s<L-40;s+=4){const F=frS(s,lat,0);g.box(.14,.12,4.02,{c:0x8a8f96,m:.85,r:.35,R:F.R,at:placeIn(F,[0,-.5,0])})}
  {const F=frS(L,0,0);F.at[1]=trackAt(L)[1];g.box(90,6,8,{c:0xb8b4aa,r:.9,mode:3,R:F.R,at:placeIn(F,[-20,-3.6,14])})}
  // the cranes: two that work the train, two more along the quay
  SITES.sts0=makeGantry({look:'sts',s:c+30,legs:[-13,17],zl:6,Ht:44,out:66,back:-36,x0:4,ml});
  SITES.sts1=makeGantry({look:'sts',s:c-30,legs:[-13,17],zl:6,Ht:44,out:66,back:-36,x0:4,ml});
  for(const s of[c+122,c-150,L-760,L-880]){const G=makeGantry({look:'sts',s,legs:[-13,17],zl:6,Ht:44,out:66,back:-36,ml});G.still=true}
  SITES.ship=makeShip(c-10,c,ml,R);
  // a second ship further along the quay, lying loaded
  {const F=frS(L-760,44,0);F.at[1]=0;const s2=new GB();const w=19;s2.box(2*w,13,250,{c:0x2a3a2a,r:.6,R:F.R,at:placeIn(F,[0,5.5,0])});s2.box(2*w,3,250,{c:0x8a2a22,R:F.R,at:placeIn(F,[0,-.5,0])});
    for(let z=-90;z<100;z+=13)for(let x=-16;x<=16;x+=2.5){const n=3+(R()*4|0);for(let t=0;t<n;t++)ctn(st,F.R,placeIn(F,[x,12.7+t*2.59,z]),CTN_X[R()*CTN_X.length|0],false)}
    s2.box(30,24,12,{c:0xeeece6,R:F.R,at:placeIn(F,[0,24,-110])});addStatic(s2.mesh())}
  // the terminal on the left: blocks of stacked containers with aisles, rubber-tyred gantries over some, light masts,
  // trucks; the gate and offices at the north end
  for(let bz=0;bz<7;bz++)for(let bx=0;bx<9;bx++){const s=L-960+bx*104,lat=-30-bz*44;if(s>L-60)continue;const F0=frS(s,lat,0);if(laWater(F0.at[0],F0.at[2]))continue;
    for(let row=0;row<7;row++)for(let col=0;col<6;col++){if(R()<.08)continue;const F=frS(s+col*13.2,lat-row*2.7,0);const y=heightAt(F.at[0],F.at[2]);const n=1+(R()*4|0);
      for(let t=0;t<n;t++)ctn(st,F.R,[F.at[0],y+t*2.59,F.at[2]],CTN_X[R()*CTN_X.length|0],false)}
    if(R()<.45){const F=frS(s+33,lat-8,0),y=heightAt(F.at[0],F.at[2]),P=lp=>placeIn({at:[F.at[0],y,F.at[2]],R:F.R},lp);const Yc={c:0xe0a21b,r:.45,m:.25,R:F.R};
      for(const x of[-12,12])for(const z of[-5,5])g.box(.8,17,.8,{...Yc,at:P([x,8.5,z])});for(const x of[-12,12])g.box(.9,.9,11,{...Yc,at:P([x,1,0])});
      for(const z of[-5,5])g.box(25,1.4,.9,{...Yc,at:P([0,17,z])});g.box(3.4,2,4,{...Yc,at:P([R()*10-5,18,0])})}
    }
  for(let s=L-940;s<L-40;s+=120)for(const lat of[-26,-170,-330]){const F=onGround(frS(s,lat,0));g.cyl(.4,.6,36,8,{c:0x8a8c8e,m:.6,r:.4,at:[F.at[0],F.at[1]+18,F.at[2]]});g.box(5,2,1,{c:0x3a3c3e,at:[F.at[0],F.at[1]+36,F.at[2]]});g.box(4,1.2,.3,{c:0xfff4d8,e:2.2,R:F.R,at:[F.at[0],F.at[1]+35.6,F.at[2]]})}
  // the Long Beach International Gateway across the back channel: white towers, fans of stays, the deck on its approaches
  {const g=new GB();const z=760;const deck=x=>{const t=clamp((x-1400)/900,0,1),u=clamp((3900-x)/900,0,1);return Math.min(8+t*(62-8),8+u*54)};const BG={c:0xe6e4de,r:.6,m:.1};
    for(let x=1400;x<3900;x+=20){const y0=deck(x),y1=deck(x+20),m=(y0+y1)/2;g.seg([x,y0,z],[x+20,y1,z],.1,BG);g.box(20.2,1.6,30,{...BG,R:eul([0,0,Math.atan2(y1-y0,20)]),at:[x+10,m-.8,z]});
      for(const sd of[-1,1])g.box(20.2,1,.4,{c:0xc8c6c0,R:eul([0,0,Math.atan2(y1-y0,20)]),at:[x+10,m+.5,z+sd*14.8]});
      if(x<2350||x>3050){if((x/40|0)%2===0&&m>6)g.cyl(1.6,1.6,m,10,{...BG,at:[x+10,m/2,z]})}}
    for(const tx of[2450,2950]){for(const sd of[-1,1])g.seg([tx,-4,z+sd*15],[tx,157,z+sd*3],2.2,BG);g.box(3,2,30,{...BG,at:[tx,60,z]});
      for(let k=1;k<=10;k++)for(const sd of[-1,1])for(const dir of[-1,1]){const a=[tx,157-k*7,z+sd*3.5],b=[tx+dir*k*22,62,z+sd*14];g.seg(a,b,.12,{c:0xd8d6d0,m:.3})}}
    for(const tx of[2450,2950])g.box(.8,.8,.8,{c:0xff3020,e:3,at:[tx,159,z]});
    const bm=g.mesh();bm.far=true;addStatic(bm)}
  // tugboats in the harbour
  for(let k=0;k<3;k++){const b=new GB();b.box(9,3,24,{c:0x2a2c30,r:.6,at:[0,.5,0]});b.box(8,4,8,{c:0xeeece6,at:[0,4,-2]});b.box(8.1,1,8.1,{c:0x1b242a,r:.1,at:[0,5,-2]});b.box(9.2,.8,24.2,{c:0xb02a1f,at:[0,2,0]});
    BOATS.push({m:b.mesh(),x:2300+k*380,z:260+k*160,yaw:R()*6.28,ph:R()*6})}
  addStatic(g.mesh());addStatic(st.mesh())}

/* ---------- beyond the ground: the San Gabriels, downtown LA, Long Beach, the Palos Verdes hills, the far basin ---------- */
function laFar(R){const g=new GB();
  // a ridge: a strip of terrain far off, rising from the basin to its crest
  const ridge=(x0,z0,x1,z1,depth,hmax,seed,col)=>{const N=120,M=10,p=[],c=[],i=[];const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux;
    for(let a=0;a<=M;a++)for(let k=0;k<=N;k++){const t=k/N,u=a/M;const prof=Math.sin(Math.PI*Math.min(1,u*1.25))*(u<.8?1:1);const hh=hmax*(.45+.55*fbm(t*9,u*2,4,seed))*Math.pow(prof,1.2)*sstep(0,.12,t)*sstep(1,.88,t);
      p.push(x0+dx*t+nx*depth*u,hh-5,z0+dz*t+nz*depth*u);const k2=hh/hmax;c.push(...lin(k2>.75?laShade(col,1.15):col))}
    for(let a=0;a<M;a++)for(let k=0;k<N;k++){const q=a*(N+1)+k;i.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1)}
    g.add({p,n:computeNormals(p,i),c,i},{r:.95})};
  ridge(-12500,26000,-12500,-26000,9000,2400,181,0x6a6458);     // the San Gabriel Mountains, north beyond downtown
  ridge(-2000,9000,7000,9000,5000,420,182,0x6e6a4e);            // the Palos Verdes hills, west across the harbour
  // the far basin, level with the ground at the grid's edges, so no water shows beyond it inland
  const basin=(xa,za,xb,zb)=>{const N=24,p=[],c=[],i=[];for(let a=0;a<=N;a++)for(let k=0;k<=N;k++){const x=xa+(xb-xa)*k/N,z=za+(zb-za)*a/N;p.push(x,laBase(clamp(x,-2950,3150))[0]-2.5,z);c.push(...lin(0x8a8270))}
    for(let a=0;a<N;a++)for(let k=0;k<N;k++){const q=a*(N+1)+k;i.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}g.add({p,n:computeNormals(p,i),c,i},{r:.95})};
  basin(-26000,-26000,4500,GZ0+30);basin(-26000,GZ0+GNZ*TST-30,1500,26000);basin(-26000,GZ0+30,GX0+30,GZ0+GNZ*TST-30);
  // a skyline: towers with lit windows (mode 9), a few landmarks among them
  const towers=(cx,cz,n,hmin,hmax,rad,seed)=>{const r=rng(seed);for(let k=0;k<n;k++){const a=r()*6.28,d=Math.sqrt(r())*rad,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;const h=hmin+(hmax-hmin)*Math.pow(r(),2),w=22+r()*22;
      g.box(w,h,w*(.7+r()*.6),{c:[0x6e8aa0,0x8fa3ae,0xb8b4aa,0x5f7f98,0xc8c2b6][r()*5|0],r:.2,m:.3,mode:9,rot:[0,r()*.5,0],at:[x,h/2,z]})}};
  towers(-7600,-900,34,60,230,650,183);
  g.cyl(19,22,310,24,{c:0x9aa6ae,r:.25,m:.4,mode:9,at:[-7550,155,-860]});g.cyl(16,16,8,24,{c:0xd8e4ec,e:.6,at:[-7550,314,-860]});            // a round tower with a crown
  g.box(36,300,52,{c:0x5f7f98,r:.15,m:.5,mode:9,at:[-7700,150,-1060]});g.seg([-7700,300,-1060],[-7700,345,-1060],1.4,{c:0xd8dde0,m:.5});   // the tallest, with its spire
  towers(2700,-3100,16,40,120,420,184);
  // the Vincent Thomas Bridge, far across the harbour: green towers and the suspension cables
  {const z=3300,x0=2700,x1=3700;const GR={c:0x4a7a5a,r:.6,m:.3};for(const tx of[x0+150,x1-150])for(const sd of[-1,1])g.seg([tx,0,z+sd*8],[tx,110,z+sd*8],2.4,GR);
    for(let x=x0;x<x1;x+=25){const t=(x-x0)/(x1-x0);g.box(25.2,2,18,{...GR,at:[x+12.5,56,z]});const yc=56+54*Math.pow(2*Math.abs((x+12.5-(x0+x1)/2)/(x1-x0-300)),2);for(const sd of[-1,1])g.box(25.2,.6,.6,{c:0x9ab8a0,at:[x+12.5,Math.min(110,yc),z+sd*8]})}}
  const m=g.mesh({cast:false});m.far=true;addStatic(m)}
