/* ---------- scene: the Scottish Highlands, Fort William to Mallaig (Godot-only) ----------
   An open line west from Fort William on Loch Linnhe, along the north shore of Loch Eil, up a glen to the curved
   concrete viaduct at Glenfinnan (21 arches over the River Finnan, the monument at the head of Loch Shiel below it),
   Glenfinnan station, down past Loch Eilt and its pine islands, over the moor to Arisaig and down to Mallaig, the
   terminus on its sea loch with the harbour and the fishing boats. A turntable at each end (big enough for the Hudson
   and its tender) with a run-round loop. The run goes one way, by day (leaving in the morning, arriving after
   sunset) or as the night sleeper (leaving in the evening, arriving at dawn), picked at random (Godot daycycle.gd).
   x runs west to east along the line, z north. */
const HL_PTS=[[-4820,8,0],[-4500,8,0],[-4200,8,5],[-3800,9,40],[-3300,10,70],[-2800,11,60],[-2400,13,30],[-2000,20,50],[-1600,28,90],[-1250,35,60],
  [-1000,39,0],[-760,40,-20],[-450,40,60],[-140,40,-20],[100,40,-50],[330,40,-55],[560,40,-50],[850,32,-20],[1150,22,20],[1450,18,40],[1800,18,20],
  [2150,19,-20],[2500,21,-30],[2850,24,0],[3150,24,10],[3450,22,0],[3800,14,-20],[4150,8,-10],[4480,6,0],[4820,6,0]];
/* the line's height and place across the glen at x (straight between the control points; the terrain only needs it
   roughly, the corridor beside the track is levelled to the track itself) */
function hlAt(x){const P=HL_PTS;if(x<=P[0][0])return[P[0][1],P[0][2]];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(x<=b[0]){const t=(x-a[0])/(b[0]-a[0]);return[lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}}
  const l=P[P.length-1];return[l[1],l[2]]}
const HL_VIA={x:-450,half:168,floor:10};   // the Finnan's valley across the line, under the viaduct
const HL_MON=[-450,-360];                   // the Glenfinnan Monument, at the head of Loch Shiel
const HL_ISLES=[[1420,250,55],[1700,300,38],[1980,230,46]];   // Loch Eilt's pine islands: x, distance north of the line, radius

/* how much of a loch (or the sea) is at x,z: 0 dry land .. 1 open water */
function hlWater(x,z){const[,tz]=hlAt(x);const dz=z-tz;let f=0;
  // Loch Linnhe and Loch Eil, south of the line from Fort William
  f=Math.max(f,sstep(-70,-150,dz+20*fbm(x/300,z/300,2,211))*(1-sstep(-2500,-2100,x)));
  // Loch Shiel, running south from the viaduct's valley, widening
  {const w=220+Math.max(0,-z-330)*.45;f=Math.max(f,sstep(-300,-380,z)*(1-sstep(w*.8,w,Math.abs(x-HL_VIA.x+40*Math.sin(z/260)))))}
  // Loch Eilt, north of the line, with its islands
  {let e=sstep(80,140,dz)*(1-sstep(400,470,dz))*sstep(850,1050,x)*(1-sstep(2250,2450,x));for(const[ix,id,r]of HL_ISLES){e*=sstep(r*.75,r*1.05,Math.hypot(x-ix,dz-id))}f=Math.max(f,e)}
  // the sea loch at Mallaig, north of the line, and the open sea beyond the end
  f=Math.max(f,sstep(60,120,dz+15*fbm(x/200,z/200,2,212))*sstep(3650,3950,x));f=Math.max(f,sstep(4930,5050,x)*sstep(-200,-60,dz));
  return f}

function sceneHighlands(){
  return{id:'highlands',closed:false,cell:22,margin:1100,flatW:34,water:0,water3:0x14303a,wshallow:0x3d6660,grass:true,ballast:0x726c64,ttR:17.6,rockK:.4,
  sky:{top:0x4f7fb8,hor:0xc6d4de,sun:[-.35,.55,.5],sunC:0xfff0de,gnd:0x5d6440,cloud:.9,exp:.82,fog:1/3800},
  g:{snowL:1020,sandL:1.0},tp:{grassA:0x3f5a26,grassB:0x5f5a30,dry:0x6f6338,rock:0x4a4536,snow:0xe8ecf0,sand:0x6e6858,grav:0x6c665e},
  pts:HL_PTS.map(p=>p.slice()),
  nat(x,z){const[ty,tz]=hlAt(x);const dz=z-tz,d=Math.abs(dz);
    // the glen: the line on its floor, rounded mountains rising either side, rough moor and crags on their flanks
    let h=ty-2.5+sstep(50,760,d)*(250+230*fbm(x/650,z/650,3,201))+fbm(x/240,z/240,4,202)*30*sstep(30,220,d)+fbm(x/60,z/60,3,203)*3.5*sstep(15,60,d);
    h+=560*Math.exp(-((x+3600)**2+(z-1500)**2)/(1000**2));   // Ben Nevis over Fort William
    // the Finnan's valley across the line: floor 30 m under the viaduct, rising north into the hills and falling south to Loch Shiel
    {const ax=Math.abs(x-HL_VIA.x),k=1-sstep(HL_VIA.half,HL_VIA.half+90,ax);if(k>0){const vf=dz>0?HL_VIA.floor+dz*.11:lerp(HL_VIA.floor,1.5,sstep(0,-330,dz));
      const hv=vf+Math.pow(ax/HL_VIA.half,2)*(ty-2-vf)+fbm(x/90,z/90,2,204)*2;h=lerp(h,Math.min(h,hv),k)}}
    // the lochs and the sea
    const w=hlWater(x,z);if(w>0)h=lerp(h,-9-6*fbm(x/400,z/400,2,205),w);
    return h},
  post:(x,z,h)=>applyFlatSpots(x,z,h),flatStations:true,
  flags(){ttFlags();
    /* the viaduct: wherever the line crosses the Finnan's valley well above it; the terrain is not filled in under it */
    let a=-1,b=-1;for(let s=0;s<TR.L;s+=2){const p=trackAt(s);if(Math.abs(p[0]-HL_VIA.x)<HL_VIA.half+60&&SC.nat(p[0],p[2])<p[1]-5){if(a<0)a=s;b=s}}
    SITES.viaduct=[a-6,b+6];flagRange(a-6,b+6,F_BRIDGE|F_NOBRIDGE)},
  paveF(x,z){let k=0;for(const st of this.stations){if(st.s===undefined)continue;const p=trackAt(st.s);k=Math.max(k,.55*(1-sstep(150,260,Math.hypot(x-p[0],z-p[2]))))}return k},
  grassK(x,z,h){return 1-sstep(.2,.6,hlWater(x,z))},
  stations:[{name:'Fort William',at:[-4560,0],len:platLen('highlands'),style:'country',sign:'#173f6b',signText:'#ffffff',flat:[[-14,20],[16,24],[44,30]]},
    {name:'Glenfinnan',at:[330,-55],len:platLen('highlands'),style:'country',sign:'#173f6b',signText:'#ffffff'},
    {name:'Arisaig',at:[3150,10],len:platLen('highlands'),style:'country',sign:'#173f6b',signText:'#ffffff'},
    {name:'Mallaig',at:[4560,0],len:platLen('highlands'),style:'country',sign:'#173f6b',signText:'#ffffff',flat:[[-14,20],[16,24],[44,30]]}],
  rocks:{n:1600,cols:[0x7a7874,0x6a6864,0x8c8a84,0x5e5c58],size:[.5,3.2],dens:(x,z,h)=>h<1.5?0:.15+.85*sstep(40,260,h)},
  /* Scots pines and birches in the glens and round the lochs, gorse and broom on the lower slopes, the open moor above */
  trees:{n:15000,t:[['pine',.55],['round',.25],['bush',.2]],
    dens:(x,z,h,d)=>{if(h<1.2||hlWater(x,z)>.05)return 0;const isle=HL_ISLES.some(([ix,id,r])=>Math.hypot(x-ix,z-hlAt(x)[1]-id)<r*1.1);if(isle)return 1.5;
      const up=h<70?1:h<160?lerp(1,.12,(h-70)/90):h<300?.05:0;return (d<24?.3:1)*up*(.35+.65*sstep(-.15,.25,fbm(x/320,z/320,3,206)))}},
  decorate(R){SITES.tt=[buildTurntable(false),buildTurntable(true)];buildGlenfinnanViaduct(R,{n:21});buildMonument(R);buildHighlandTowns(R);buildMallaigHarbour(R);buildHighlandPoles(R);
    jSights([['Ben Nevis','the highest mountain in Britain, over Fort William',-4180,5],['Loch Eil','sea water, all the way in from the Atlantic',-3000,65],['Glenfinnan Viaduct','twenty-one concrete arches, finished in 1898',-450,60,[-375,64,-105]],['Loch Shiel','with the Glenfinnan Monument at its head',-330,40],['Loch Eilt','and its islands of Scots pine',1250,25],['The Sound of Arisaig','look for the islands of Eigg and Rum',3500,-2]])}}}

/* ---------- the Glenfinnan Viaduct: mass concrete, 21 round arches of 15 m on slender piers, curving across the
   valley; a plain parapet each side ---------- */
function buildGlenfinnanViaduct(R,o={}){const[s0,s1]=o.range||SITES.viaduct;if(!(s1>s0))return;const g=new GB();
  const C0={c:o.c0||0x9c988f,r:.92,mode:3},C1={c:o.c1||0x8f8b83,r:.92,mode:3},CAP={c:o.cap||0xa8a49b,r:.9,mode:3};const SPAN=15,PW=2.2,W=5.6;
  const n=o.n||Math.max(1,Math.round((s1-s0)/SPAN));const step=(s1-s0)/n,r=(step-PW)/2;   // the arches fill the span exactly
  const deckB=s=>trackAt(s)[1]-.72;   // underside of the ballast
  for(let k=0;k<=n;k++){const s=s0+k*step;const F=frS(s,0,0);const p=trackAt(s);const gy=heightAt(p[0],p[2]);const yb=deckB(s);const ys=yb-1.1-r;   // springing
    // a pier from below ground to the springing, with an impost band; the end ones are abutments
    const end=k===0||k===n;const pw=end?6:PW;const top=end?yb:ys+.25;const hgt=top-(gy-1.5);
    if(hgt>.5){const P=lp=>placeIn(F,lp);g.box(W+(end?.6:.4),hgt,pw,{...(k%2?C0:C1),R:F.R,at:[P([0,0,0])[0],(top+gy-1.5)/2,P([0,0,0])[2]]});
      g.box(W+.7,.35,pw+.3,{...CAP,R:F.R,at:[P([0,0,0])[0],ys+.25,P([0,0,0])[2]]})}
    if(k===n)break;
    // the arch: smooth walls from the deck down to the round arch and out over half of each pier, the soffit under it,
    // and an arch ring standing proud on both faces. Points come from the line itself (frS steps from sample to sample)
    const NS=28,at=(sm,lat,y)=>{const a=trackAt(sm-.6),b=trackAt(sm+.6),q=trackAt(sm),dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;return[q[0]+dz/l*lat,y,q[2]-dx/l*lat]};
    const mid=s+step/2,yA=t=>ys+Math.sin(t)*r,uA=t=>-Math.cos(t)*r,M=k%2?C0:C1;
    const quad=(a,b,c,d,out,m)=>{const e1=sub3(b,a),e2=sub3(d,a);let n=nrm3(cross3(e1,e2));let pts=[a,b,c,d];if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0){pts=[a,d,c,b];n=[-n[0],-n[1],-n[2]]}g.add({p:pts.flat(),n:[...n,...n,...n,...n],i:[0,1,2,0,2,3]},m)};
    const us=[[-r-PW/2,ys],[-r,ys]];for(let q=1;q<NS;q++){const t=q/NS*PI;us.push([uA(t),yA(t)])}us.push([r,ys],[r+PW/2,ys]);
    for(let q=0;q<us.length-1;q++){const[u0,y0]=us[q],[u1,y1]=us[q+1],s0_=mid+u0,s1_=mid+u1;for(const sx of[-1,1]){const L=sx*W/2,o=sub3(at(s0_,L,0),at(s0_,0,0));quad(at(s0_,L,y0),at(s1_,L,y1),at(s1_,L,deckB(s1_)),at(s0_,L,deckB(s0_)),o,M)}
      if(q>0&&q<us.length-2)quad(at(s0_,-W/2,y0),at(s1_,-W/2,y1),at(s1_,W/2,y1),at(s0_,W/2,y0),[0,-1,0],M)}
    for(let q=0;q<NS;q++){const t0=q/NS*PI,t1=(q+1)/NS*PI,R1=r+.5,P=(t,rr,lat)=>at(mid-Math.cos(t)*rr,lat,ys+Math.sin(t)*rr);
      for(const sx of[-1,1]){const L=sx*(W/2+.12),L0=sx*W/2,o=sub3(at(mid,L,0),at(mid,0,0));quad(P(t0,r,L),P(t1,r,L),P(t1,R1,L),P(t0,R1,L),o,CAP);quad(P(t0,r,L0),P(t1,r,L0),P(t1,r,L),P(t0,r,L),[0,-1,0],CAP);quad(P(t0,R1,L0),P(t1,R1,L0),P(t1,R1,L),P(t0,R1,L),[0,1,0],CAP)}}}
  // the deck edge and the parapets along the whole length
  for(let s=s0;s<s1;s+=2){const F=frS(s+1,0,0);const p=trackAt(s+1);const yb=deckB(s+1);
    g.box(W+.5,.45,2.05,{...CAP,R:F.R,at:[p[0],yb-.2,p[2]]});
    for(const sx of[-1,1]){const q=placeIn(F,[sx*(W/2+.05),0,0]);g.box(.35,1.25,2.05,{...C0,R:F.R,at:[q[0],yb+.62,q[2]]});g.box(.45,.12,2.05,{...CAP,R:F.R,at:[q[0],yb+1.28,q[2]]})}}
  addStatic(g.mesh());const[a,b]=[trackAt(s0),trackAt(s1)];occupied.push([(a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(a[0]-b[0],a[2]-b[2])/2])}

/* ---------- the Glenfinnan Monument: a round stone tower with a battlemented top and the lone Highlander on it,
   in a low eight-sided walled enclosure on the flat at the head of the loch ---------- */
function buildMonument(R){const[x,z]=HL_MON;const y=heightAt(x,z);const g=new GB();const ST={c:0x8e877a,r:.95,mode:7},ST2={c:0x7d776c,r:.95,mode:7};
  g.cyl(3.0,3.0,1.2,20,{...ST2,at:[x,y+.3,z]});g.cyl(2.3,2.1,16,20,{...ST,at:[x,y+8.5,z]});g.cyl(2.7,2.7,.6,20,{...ST2,at:[x,y+16.6,z]});
  for(let k=0;k<12;k++){const a=k/12*PI*2;g.box(.7,.8,.5,{...ST,rot:[0,-a,0],at:[x+Math.cos(a)*2.45,y+17.3,z+Math.sin(a)*2.45]})}
  g.cyl(.55,.55,.6,10,{...ST2,at:[x,y+17.2,z]});g.cyl(.32,.4,1.4,10,{c:0x5a5248,r:.7,at:[x,y+18.2,z]});g.add(sphP(.22,10,8),{c:0x5a5248,r:.7,at:[x,y+19.1,z]});
  for(const sx of[-1,1])g.tube([x+sx*.3,y+18.7,z],[x+sx*.45,y+18.1,z+.1],.08,.07,{c:0x5a5248,r:.7},6);
  for(let k=0;k<8;k++){const a=k/8*PI*2,a2=(k+1)/8*PI*2,R0=11;const ax=x+Math.cos(a)*R0,az=z+Math.sin(a)*R0,bx=x+Math.cos(a2)*R0,bz=z+Math.sin(a2)*R0;const L=Math.hypot(bx-ax,bz-az);
    if(k===6)continue;g.box(L,1.1,.6,{...ST2,rot:[0,-Math.atan2(bz-az,bx-ax),0],at:[(ax+bx)/2,heightAt((ax+bx)/2,(az+bz)/2)+.45,(az+bz)/2]})}
  addStatic(g.mesh());occupied.push([x,z,14])}

/* ---------- the towns: white harled houses with grey slate roofs; Fort William spreads up the hill from the loch,
   Glenfinnan has its church, Arisaig a few cottages, Mallaig climbs the hill behind the harbour ---------- */
function buildHighlandTowns(R){const W=[0xf3f1ea,0xe9e6dc,0xdedad0,0xf0ead8,0xcfcac0],RF=[0x3c3f46,0x464a52,0x35383e];
  const fw=STN[0],gl=STN[1],ar=STN[2],ml=STN[3];
  buildTown(fw.s+260,60,{spread:900,lat0:30,lat1:260,walls:W,roofs:RF,w:7,h:4,hv:3});
  buildTown(ml.s-200,40,{spread:600,lat0:28,lat1:200,walls:W,roofs:RF,w:7,h:4,hv:2.5});
  buildTown(ar.s,14,{spread:420,lat0:30,lat1:150,walls:W,roofs:RF});buildTown(gl.s+80,6,{spread:240,lat0:40,lat1:120,walls:W,roofs:RF});buildChurch(gl)}

/* ---------- Mallaig: a stone quay out into the sea loch beside the station, the fish market sheds, a little
   lighthouse on the pier head, the fishing boats at their moorings ---------- */
function buildMallaigHarbour(R){const st=STN[3];const g=new GB();const STONE={c:0x8a857c,r:.95,mode:7},TAR={c:0x55524e,r:.9,mode:3};
  // the side of the line the water is on
  const n=frS(st.s,40,0),dir=Math.sign(hlWater(n.at[0],n.at[2])-hlWater(frS(st.s,-40,0).at[0],frS(st.s,-40,0).at[2]))||1;
  const F=frS(st.s-30,dir*34,0);const y0=1.8;const P=lp=>placeIn(F,lp);
  // the quay along the shore and the pier reaching out
  g.box(18,y0+9,180,{...STONE,R:F.R,at:[P([0,0,0])[0],y0-4.5,P([0,0,0])[2]]});g.box(18.4,.3,180,{...TAR,R:F.R,at:[P([0,0,0])[0],y0+.15,P([0,0,0])[2]]});
  const F2=frS(st.s-60,dir*120,0);const Q=lp=>placeIn(F2,lp);const yawR=mulR(F2.R,eul([0,PI/2,0]));g.box(12,y0+9,150,{...STONE,R:yawR,at:[Q([0,0,0])[0],y0-4.5,Q([0,0,0])[2]]});
  g.box(12.4,.3,150,{...TAR,R:yawR,at:[Q([0,0,0])[0],y0+.15,Q([0,0,0])[2]]});
  for(let k=-6;k<=6;k++){const b=placeIn(F2,[dir*k*11,0,0]);g.cyl(.25,.3,.6,8,{c:0x2a2a2a,r:.6,at:[b[0],y0+.6,b[2]]})}
  // a lighthouse at the pier head
  {const L=placeIn(F2,[-dir*78,0,0]);g.cyl(1.6,1.4,7,14,{c:0xf2f0ea,r:.6,at:[L[0],y0+3.5,L[2]]});g.cyl(1.0,1.0,1.4,12,{c:0xfff0b0,r:.3,e:.5,at:[L[0],y0+7.7,L[2]]});g.cyl(1.3,.2,1,12,{c:0x9a2a22,r:.5,at:[L[0],y0+8.9,L[2]]})}
  // the fish market sheds on the quay
  for(const[ds,len]of[[-60,40],[10,28]]){const S=frS(st.s+ds,dir*30,0);const p=placeIn(S,[0,0,0]);g.box(11,6,len,{c:0xd8d4ca,r:.9,mode:3,R:S.R,at:[p[0],y0+3,p[2]]});
    g.add(roofP(),{c:0x3a5a7a,r:.6,m:.3,s:[12,2.6,len+.6],R:S.R,at:[p[0],y0+6,p[2]]});for(let q=-len/2+4;q<len/2-2;q+=6){const dpos=placeIn(S,[-dir*5.53,0,q]);g.box(.1,3.2,3,{c:0x2c3e50,r:.6,R:S.R,at:[dpos[0],y0+1.6,dpos[2]]})}occupied.push([p[0],p[2],len/2+4])}
  addStatic(g.mesh());const c=placeIn(F2,[0,0,0]);occupied.push([c[0],c[2],80]);
  addBoats(9,R,[c[0]-260,c[2]-260,c[0]+260,c[2]+260],0xf2efe6)}

/* ---------- telegraph poles along the line (not on the viaduct) ---------- */
function buildHighlandPoles(R){const g=new GB();const[v0,v1]=SITES.viaduct;const WOOD={c:0x4a3a2a,r:.9,mode:2};
  for(let s=80;s<TR.L-80;s+=55){if(s>v0-20&&s<v1+20)continue;if(STN.some(st=>Math.abs(s-st.s)<st.len/2+20))continue;const F=onGround(frS(s,-6.5,0));if(!okPlace(F.at[0],F.at[2],1))continue;
    g.cyl(.12,.15,8,6,{...WOOD,at:[F.at[0],F.at[1]+4,F.at[2]]});for(const y of[7.3,6.7])g.box(1.6,.12,.12,{...WOOD,R:F.R,at:[F.at[0],F.at[1]+y,F.at[2]]})}
  addStatic(g.mesh())}
