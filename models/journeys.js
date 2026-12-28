'use strict';
/* ---------- shared by the great railway journeys (The Flying Scotsman, the Rocky Mountaineer) ---------- */
/* the line as the ground sees it: at x,z the distance to the line, the side (lat, + to its right), the place along it (s)
   and a height blended from every part of the line nearby, so the ground stays smooth where the line loops over itself */
let JL_TR=null,JL_K=null,JL_C=null;
function jLine(x,z){if(JL_TR!==TR){JL_TR=TR;JL_K=[];JL_C=null;for(let k=0;k<TR.N;k+=8)JL_K.push(k)}
  if(JL_C&&JL_C.x===x&&JL_C.z===z)return JL_C;let b=1e18,bk=0,sw=0,sy=0;for(const k of JL_K){const p=TR.P[k],d=(p[0]-x)**2+(p[2]-z)**2;if(d<b){b=d;bk=k}const w=1/((d+300)*(d+300));sw+=w;sy+=w*p[1]}
  const p=TR.P[bk],r=TR.Rt[bk],lat=(x-p[0])*r[0]+(z-p[2])*r[2];return JL_C={x,z,d:Math.sqrt(b),lat:Math.sign(lat||1)*Math.sqrt(b),s:bk*TR.ds,y:sy/sw}}
/* the places worth looking up for: [name, a line about it, x, z, how to photograph it: [the camera's place]] */
function jSights(L){SITES.sights=L.map(([name,text,x,z,eye])=>({name,text,s:nearestS(x,z),...(eye?{eye}:{})}))}
/* a station's train shed: arched roofs of glass on iron ribs, side by side over the platforms, following the line.
   spans: [the middle's distance right of the line, half width, springing height, rise] */
function jShed(st,spans,o={}){const g=new GB(),gl=new GB();const ext=o.ext??6,i0=sI(st.s-st.len/2-ext),n=Math.round((st.len+2*ext)/TR.ds);const IR={c:o.iron||0x4a5a52,r:.5,m:.5},s0=i0*TR.ds;
  let lo=1e9,hi=-1e9,top=0;for(const[c,w,h0,rise]of spans){lo=Math.min(lo,c-w);hi=Math.max(hi,c+w);top=Math.max(top,h0+rise);const pr=[];for(let k=0;k<=14;k++){const a=k/14*PI;pr.push([c-Math.cos(a)*w,h0+Math.sin(a)*rise])}
    for(let j=0;j<14;j++){const q=ribP([pr[j+1],pr[j]],i0,n+1),lit=j>2&&j<11;(lit?gl:g).add(q,lit?{c:0xa8c8d4,r:.05,m:.3}:{c:o.roof||0x5a6066,r:.6,m:.2,mode:6})}
    for(let k=0;k<=n;k+=Math.max(2,Math.round(8/TR.ds))){const s=s0+k*TR.ds;for(let j=0;j<14;j++)g.seg(frS(s,pr[j][0],pr[j][1]+.05).at,frS(s,pr[j+1][0],pr[j+1][1]+.05).at,.28,IR)}
    for(const s of[s0,s0+n*TR.ds]){for(let j=1;j<14;j++)g.seg(frS(s,pr[j][0],h0).at,frS(s,pr[j][0],pr[j][1]).at,.14,IR);g.seg(frS(s,c-w,h0).at,frS(s,c+w,h0).at,.4,IR)}}
  const cols=new Set();for(const[c,w]of spans){cols.add(+(c-w).toFixed(1));cols.add(+(c+w).toFixed(1))}
  for(const lat of cols){if(Math.abs(lat)<3||Math.abs(lat+6.5)<2.6)continue;for(let k=0;k<=n;k+=Math.max(2,Math.round(8/TR.ds))){const F=frS(s0+k*TR.ds,lat,0);g.box(.45,spans[0][2]+.6,.45,{...IR,R:F.R,at:placeIn(F,[0,spans[0][2]/2-.3,0])});for(const e of[-1,1])if(lat+e*2>lo&&lat+e*2<hi)g.seg(placeIn(F,[0,spans[0][2]-1.6,0]),frS(s0+k*TR.ds,lat+e*2.4,spans[0][2]+.9).at,.16,IR)}}
  /* the other roads and platforms under it, with trains standing in them: cars [road, metres along, livery] */
  const e0=st.s-st.len/2+4,e1=st.s+st.len/2-4;for(const lat of o.roads||[])ldRoad(()=>lat,e0,e1);for(const[lat,w]of o.plats||[])for(let s=e0;s<e1;s+=8){const F=frS(s+4,lat,0);g.box(w,1.7,8.05,{c:0xa8a298,r:.9,mode:3,R:F.R,at:placeIn(F,[0,.2,0])});for(const e of[-1,1])g.box(.35,.04,8.05,{c:0xe8e4d8,r:.7,R:F.R,at:placeIn(F,[e*(w/2-.4),1.07,0])});if((s-e0)%32<8)g.box(.6,.5,2.4,{c:0x6a4a34,r:.8,mode:2,R:F.R,at:placeIn(F,[0,1.3,0])})}
  for(const[lat,ds,q]of o.cars||[])for(let k=0;k<5;k++){const F=frS(st.s+ds-44+k*20.6,lat,0),P=c=>placeIn(F,c),B={r:.4,R:F.R};g.box(2.8,2.7,20,{c:[0x5a2028,0x1f4636][q],...B,at:P([0,2.3,0])});g.cyl(1.42,1.42,20,16,{c:0xa8a8a0,r:.7,R:mulR(F.R,eul([PI/2,0,0])),at:P([0,2.75,0])});for(let z=-8.4;z<9;z+=2.1)g.box(2.84,.95,1.4,{c:0x24303a,r:.1,m:.4,R:F.R,at:P([0,2.8,z])});g.box(2.84,.12,19.6,{c:0xc8a450,...B,at:P([0,2.05,0])});for(const z of[-6.6,6.6])for(const d of[-1.2,1.2])g.cx(.46,1.7,{c:0x2a2826,r:.6,R:mulR(F.R,eul([0,0,PI/2])),at:P([0,.55,z+d])},12)}
  /* lamps under the roof */
  for(let k=6;k<n;k+=Math.round(16/TR.ds))for(const[c,,h0]of spans){const F=frS(s0+k*TR.ds,c,h0-.4);g.box(.35,.3,1.6,{c:0xfff2d0,e:.9,R:F.R,at:F.at})}
  addStatic(g.mesh({ds:true}));addStatic(gl.mesh({alpha:.5,cast:false,ds:true}));const mid=(lo+hi)/2,hw=(hi-lo)/2;
  for(let q=-st.len/2-ext;q<=st.len/2+ext;q+=12){const F=frS(st.s+q,mid,0);occupied.push([F.at[0],F.at[2],hw+1])}
  const F=frS(st.s,mid,0),T=TR.T[sI(st.s)],u=Math.hypot(T[0],T[2]);(SITES.roofs=SITES.roofs||[]).push([F.at[0],F.at[2],T[0]/u,T[2]/u,st.len/2+ext+2,hw+1,trackAt(st.s)[1]+top+1])}
/* a place on the ground, turned by yaw, sunk to the lowest corner of its footprint: P(right, up, forward) */
function jAt(x,z,yaw=0,r=8){const RR=eul([0,yaw,0]);const y0=Math.min(...[[0,0],[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>heightAt(x+a*r,z+b*r)));const P=(a,b,c)=>[x+RR[0]*a+RR[6]*c,y0+b,z+RR[2]*a+RR[8]*c];P.R=RR;P.y=y0;return P}
/* a steel arch between two points a and b, its foot at y0, H high, with a deck hung or standing at yd (the Tyne Bridge, the canyon) */
function jArch(g,a,b,y0,H,yd,W,col,o={}){const N=o.n||18,C={c:col,r:.5,m:.4};const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L;const P=(u,v,y)=>[a[0]+dx*u+nx*v,y,a[1]+dz*u+nz*v];const f=u=>y0+H*(1-(2*u-1)**2),dp=o.depth||H*.1;
  for(const s of[-1,1])for(let k=0;k<N;k++){const u=k/N,v=(k+1)/N;g.seg(P(u,s*W,f(u)),P(v,s*W,f(v)),1.5,C);g.seg(P(u,s*W,f(u)+dp),P(v,s*W,f(v)+dp),1.2,C);g.seg(P(u,s*W,f(u)),P(v,s*W,f(v)+dp),.5,C);g.seg(P(u,s*W,f(u)),P(u,s*W,f(u)+dp),.5,C);if(Math.abs(f(u)-yd)>2)g.seg(P(u,s*W,f(u)),P(u,s*W,yd),.45,C);if(s>0&&k%2===0&&Math.abs(f(u)-yd)>7)g.seg(P(u,-W,f(u)+dp),P(u,W,f(u)+dp),.5,C)}
  if(!o.noDeck){const m=P(.5,0,yd);g.box(W*2+1,1.2,L*(o.over||1.5),{c:o.deck||0x5a5e60,r:.7,m:.2,rot:[0,Math.atan2(dx,dz),0],at:m})}}
/* a church: a nave and a tower, with or without a spire */
function jChurch(g,x,z,yaw,o={}){const P=jAt(x,z,yaw,8),S={c:o.c||0xa39c8e,r:.95,mode:7,R:P.R};g.box(9,8,22,{...S,at:P(0,3.6,0)});g.add(roofP(),{c:0x4a4e56,r:.7,mode:8,s:[10,4.6,22.4],R:P.R,at:P(0,7.6,0)});g.box(6,17,6,{...S,at:P(0,8,-13.5)});if(o.spire!==false)g.cyl(3.6,0,13,8,{c:0x4a4e56,r:.7,at:P(0,23,-13.5)});else for(const a of[-1,1])for(const b of[-1,1])g.box(1,2.4,1,{...S,at:P(a*2.5,17.4,-13.5+b*2.5)});
  for(const w of[-6,0,6])for(const s of[-1,1])g.box(.1,3,1.2,{c:0x26323c,r:.1,m:.4,R:P.R,at:P(s*4.55,4.3,w)});occupied.push([x,z,15])}
/* a great cathedral: nave, choir and transepts, a tower over the crossing, a pair at the west front */
function jMinster(g,x,z,yaw,o={}){const P=jAt(x,z,yaw,20),c=o.c||0xd8ccb0,S={c,r:.9,mode:7,R:P.R},SL={c:0x5a5e66,r:.65,mode:8},k=o.k||1;const bx=(w,h,d,a,y,b)=>g.box(w*k,h*k,d*k,{...S,at:P(a*k,y*k,b*k)});
  const win=(a,y,b,w,h,ry)=>{const R=mulR(P.R,eul([0,ry,0]));g.add(quadP(w*k,h*k),{c:0x2a3448,r:.15,m:.4,e:.06,R,at:P(a*k,y*k,b*k)})};
  bx(13,24,96,0,11,0);g.add(roofP(),{...SL,s:[14*k,8*k,97*k],R:P.R,at:P(0,23*k,0)});bx(25,11,92,0,5,0);bx(58,24,13,0,11,6);g.add(roofP(),{...SL,s:[14*k,8*k,59*k],R:mulR(P.R,eul([0,PI/2,0])),at:P(0,23*k,6*k)});
  bx(17,o.tower||50,17,0,(o.tower||50)/2,6);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])for(const[q,r,t]of[[0,6,o.tower||50],[1,-46,o.west||44]]){const w=q?4.4:8;const cx=q?a*9.5:a*8,cz=q?r+b*w:r+b*8;bx(1.8,5,1.8,q?cx+b*0+(a>0?0:0):cx,t+2,cz)}
  for(const s of[-1,1]){bx(10,o.west||44,10,s*9.5,(o.west||44)/2,-46);for(const y of[14,27,38])win(s*9.5,y,-51.05,4,8,PI);for(const y of[27,38])win(s*14.55,y,-46,4,8,s*PI/2)}
  win(0,15,-48.1,7,15,PI);for(let b=-38;b<46;b+=7){if(Math.abs(b-6)<9)continue;for(const s of[-1,1]){win(s*6.55,18,b,3,7,s*PI/2);win(s*12.55,5.6,b,3,6,s*PI/2);bx(1.2,14,1.2,s*13.4,6.5,b+3.5);g.seg(P(s*13.4*k,13*k,(b+3.5)*k),P(s*6.6*k,20*k,(b+3.5)*k),.7*k,{c,r:.9})}}
  for(const s of[-1,1])for(const w of[-1,0,1])win(s*29.05,14,6+w*3.4,2.4,14,s*PI/2);for(const w of[0,1,2,3]){const a=w*PI/2;for(const q of[-3.4,3.4])win(Math.sin(a)*8.55+Math.cos(a)*q,(o.tower||50)-9,6+Math.cos(a)*8.55-Math.sin(a)*q,3.2,11,a)}occupied.push([x,z,52*k])}
/* a castle: a curtain wall round its rock, the great hall and towers inside */
function jCastle(g,x,z,r,o={}){const c=o.c||0x8c8074,S={c,r:.95,mode:7};const N=16,q=k=>{const a=k/N*6.2832,x1=x+Math.cos(a)*r*(1+.12*Math.sin(a*3)),z1=z+Math.sin(a)*r*.78;return[x1,heightAt(x1,z1),z1]};const yt=heightAt(x,z);
  for(let k=0;k<N;k++){const a=q(k),b=q(k+1),L=Math.hypot(b[0]-a[0],b[2]-a[2]),lo=Math.min(a[1],b[1])-3,t=Math.max(a[1],b[1],yt-6)+5;const yaw=-Math.atan2(b[2]-a[2],b[0]-a[0]);g.box(L+1,t-lo,2,{...S,rot:[0,yaw,0],at:[(a[0]+b[0])/2,(t+lo)/2,(a[2]+b[2])/2]});for(let m=0;m<L;m+=3)g.box(1.5,1.2,2,{...S,rot:[0,yaw,0],at:[lerp(a[0],b[0],m/L),t+.6,lerp(a[2],b[2],m/L)]});if(k%4===0){g.cyl(3.4,3.2,t-lo+4,12,{...S,at:[a[0],(t+lo)/2+2,a[2]]})}}
  for(const[a,b,w,h,d,ry]of o.b||[[0,0,16,18,30,.2],[-r*.4,r*.25,12,13,20,.9],[r*.42,-r*.2,14,14,18,-.4],[r*.1,-r*.45,11,24,11,0]]){const y=Math.min(heightAt(x+a,z+b),yt)-3,R=eul([0,ry,0]);g.box(w,h+3,d,{...S,R,at:[x+a,y+(h+3)/2,z+b]});if(d>w+2)g.add(roofP(),{c:0x55575c,r:.8,mode:8,s:[w+.6,5,d+.6],R,at:[x+a,y+h+3,z+b]});else for(let m=0;m<12;m++){const t=m/12*6.283;g.box(1.4,1.4,1.4,{...S,at:[x+a+Math.cos(t)*w*.48,y+h+3.6,z+b+Math.sin(t)*d*.48]})}
    for(let yy=5;yy<h;yy+=4.4)for(const s of[-1,1])for(let m=-d/2+3;m<d/2-2;m+=4.5)g.box(.2,1.8,1,{c:0x1c2026,r:.3,R,at:[x+a+R[0]*s*(w/2+.05)+R[6]*m,y+yy,z+b+R[2]*s*(w/2+.05)+R[8]*m]})}occupied.push([x,z,r+4])}
/* fields beside the line between s0 and s1: crops, and hedges round them on English ones */
function jFields(R,s0,s1,cols,o={}){const fg=new GB(),h=new GB();const HE=[0x37542a,0x2f4a24,0x40602e];for(let s=s0;s<s1;s+=TST*4)for(const side of[-1,1])for(let off=o.gap||34;off<(o.far||620);off+=TST*4){if(R()<(o.skip||.18))continue;const F=frS(s,side*off,0);
    const x0=Math.round((F.at[0]-GX0)/TST)*TST+GX0,z0=Math.round((F.at[2]-GZ0)/TST)*TST+GZ0;if(!fieldOk(x0,z0,3,3))continue;if(R()<(o.crop??.6)&&!cropField(fg,x0,z0,3,3,cols[R()*cols.length|0]))continue;
    if(o.hedge&&off<460)for(const[ax,az,al]of[[-.5,0,1],[0,-.5,0]])for(let t=0;t<TST*4;t+=10){if(R()<.06)continue;const x=x0+(al?ax*TST:t+5),z=z0+(al?t+5:az*TST);if(nearestTrack(x,z)[0]<16||!okPlace(x,z,2))continue;const y=heightAt(x,z);h.box(al?1.7:10.6,1.7+R()*.5,al?10.6:1.7,{c:HE[R()*3|0],r:.95,at:[x,y+.7,z]});if(R()<.07)(SC.extraTrees=SC.extraTrees||[]).push([x,z,'round'])}
    for(let r=0;r<4;r++)for(let c=0;c<4;c++)occupied.push([x0+c*TST,z0+r*TST,TST*.5])}
  if(!fg.empty)addStatic(fg.mesh({cast:false}));if(!h.empty)addStatic(h.mesh())}
/* a line made longer: the country between its stations drawn out, everything that must keep its shape left alone.
   st: the stations in the old plan's x, f: how many times further apart they are to stand, keep: the stretches [a, b] of the
   old plan that keep their size (in order, the first from the start of the line and the last to its end). X(u) the new place
   of old x u, U(x) the way back; N(x) for the noise in the ground, which must not be drawn out with it: the shift of the kept
   stretch behind and of the one ahead, and how far between them (0..1). out(x) how much x is in drawn-out country */
function jStretch(st,f,keep){const K=[];let sh=0;const kn=[[st[0]-9000,st[0]-9000]];const inK=(a,b)=>keep.reduce((m,[p,q])=>m+Math.max(0,Math.min(b,q)-Math.max(a,p)),0);let x=st[0];
  const cuts=[...new Set([...st,...keep.flat()])].filter(u=>u>=st[0]&&u<=st[st.length-1]).sort((a,b)=>a-b);
  for(let i=0;i<cuts.length;i++){kn.push([cuts[i],x]);if(i===cuts.length-1)break;const a=cuts[i],b=cuts[i+1],m=(a+b)/2,g=st.findIndex((q,k)=>k<st.length-1&&m>q&&m<st[k+1]),ga=st[g],gb=st[g+1],k=inK(ga,gb),kept=keep.some(([p,q])=>m>p&&m<q);x+=(b-a)*(kept?1:((gb-ga)*(Array.isArray(f)?f[g]:f)-k)/((gb-ga)-k))}
  kn.push([st[st.length-1]+9000,x+9000]);const go=(v,p,q)=>{let k=0;while(k<kn.length-2&&v>kn[k+1][p])k++;const a=kn[k],b=kn[k+1];return a[q]+(v-a[p])/(b[p]-a[p])*(b[q]-a[q])};const X=u=>go(u,0,1),U=v=>go(v,1,0);
  const W=keep.map(([p,q])=>[X(p),X(q),X((p+q)/2)-(p+q)/2]);W[0][0]=-1e9;W[W.length-1][1]=1e9;
  const N=v=>{for(let k=0;k<W.length;k++){if(v<=W[k][1]&&v>=W[k][0])return[W[k][2],W[k][2],0];if(k<W.length-1&&v>W[k][1]&&v<W[k+1][0])return[W[k][2],W[k+1][2],sstep(0,1,(v-W[k][1])/(W[k+1][0]-W[k][1]))]}return[0,0,0]};
  /* the line's points: more of them where it is drawn out, with easy curves there (bend: metres, or a function of the old x) */
  const pts=(P,bend=0)=>{const o=[];for(let i=0;i<P.length;i++){const a=P[i];o.push([X(a[0]),...a.slice(1)]);if(i===P.length-1)break;const b=P[i+1];if(b[0]<=a[0])continue;const L=X(b[0])-X(a[0]),n=L>(b[0]-a[0])*1.15?Math.round(L/170):1;for(let k=1;k<n;k++){const v=lerp(X(a[0]),X(b[0]),k/n),t=clamp((U(v)-a[0])/(b[0]-a[0]),0,1);o.push([v,lerp(a[1],b[1],t),lerp(a[2],b[2],t)])}}
    for(const p of o){const w=W.findIndex((q,k)=>k<W.length-1&&p[0]>q[1]&&p[0]<W[k+1][0]);if(w<0)continue;const a=W[w][1],b=W[w+1][0],t=(p[0]-a)/(b-a),n=Math.max(1,Math.round((b-a)/760)),B=typeof bend==='function'?bend(U(p[0])):bend;p[2]+=B*Math.sin(t*n*2*PI)*Math.min(1,Math.min(p[0]-a,b-p[0])/260)}return o};
  return{X,U,N,pts,W,out:v=>W.every(([a,b])=>v<a||v>b)}}
/* the line's z where it passes x (the nearest bit of it to the plan's middle) */
function jZ(x){let b=1e18,z=0;for(const p of TR.P){const d=(p[0]-x)**2+p[2]*p[2]*1e-4;if(d<b){b=d;z=p[2]}}return z}
