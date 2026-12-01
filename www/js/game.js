'use strict';
/* ---------- game state ---------- */
let TRAIN=[],ENG=null,MIS=null,MISS=[],G=null,running=false,paused=false,trainLen=0;
const CAM={mode:0,yaw:.55,pitch:.22,dist:24,cy:0,cp:-.12,pos:[0,10,0],tgt:[0,0,0],ts:null,snap:true};
const CAMNAMES=['Outside','Cab','Trackside'];
function buildTrain(engId,cars){TRAIN=[];const el=engId==='electric';const hasPanto=el&&cars.includes('coach');const e=finishV(el?waratahCar(true,!hasPanto):buildEngineV(engId));e.isEng=true;TRAIN.push(e);if(engId==='steam')TRAIN.push(finishV(buildTender()));
  let ci=0;for(const c of cars)TRAIN.push(finishV(buildCar(c,engId,c==='coach'?ci++:0)));if(el)TRAIN.push(finishV(flipV(waratahCar(true,false))));
  trainLen=TRAIN.reduce((a,v)=>a+v.len,0)+(TRAIN.length-1)*.5}
function vehMatrix(sf,sr){const pf=trackAt(sf),pr=trackAt(sr);const Z=nrm3(sub3(pf,pr)),X=nrm3(cross3([0,1,0],Z)),Y=cross3(Z,X);const m=lerp3(pf,pr,.5);return m4R(basis(X,Y,Z),[m[0],m[1]+.12,m[2]])}
function placeTrain(){let off=0;for(const v of TRAIN){const c=G.s-off-v.len/2;v.M=vehMatrix(c+v.bh,c-v.bh);v.sc=c;off+=v.len+.5}}

/* missions */
function startMission(){const st0=STN[0];G={s:st0.ps+st0.PL-6,v:0,thr:0,brk:0,brkHold:false,gear:1,t:0,lap:0,state:'run',stopT:0,pax:G?G.pax:0,dist:0,step:0,annIdx:-1,lastStop:0,bad:false,hint:0,clack:0,chuff:0,smokeT:0,started:false};
  if(MIS.kind==='lap')G.limit=Math.round(TR.L/(ENG.vmax*.62)+25);
  if(MIS.kind==='stops'){let d=0,s=G.s;for(const k of MIS.seq){const st=STN[k];const tgt=st.ps+st.PL-6;d+=mod(tgt-s,TR.L)||TR.L;s=tgt}G.par=d/(ENG.vmax*.5)+12*MIS.seq.length+10}
  for(const st of STN){st.last=-1;for(const p of st.people){p.x=p.hx;p.z=p.hz;p.s=p.s0;p.state='idle'}}
  CAM.snap=true;CAM.ts=null;setLever(0);placeTrain();updHUD(true)}
function target(){return MIS.kind==='stops'&&G.step<MIS.seq.length?STN[MIS.seq[G.step]]:null}
function alongside(st){const rear=G.s-trainLen;const d=mod(rear-st.ps+4,TR.L);return d<=st.PL-trainLen+8}
function nearStation(st){const d=mod(G.s-st.ps+80,TR.L);return d<st.PL+160}
function board(st){G.state='board';G.boardT=0;G.boardSt=st;st.last=G.t;let n=0;for(const p of st.people)if(p.state==='idle'){p.state='board';n++}G.boardN=n;AU.ding();toast(n?'All aboard!':'Hello '+st.name+'!')}
function missionUpdate(dt){const kmh=Math.abs(G.v)*3.6;
  if(G.state==='done'||G.state==='fail')return;
  if(Math.abs(G.v)>.5)G.started=true;if(G.started)G.t+=dt;
  if(G.state==='board'){G.boardT+=dt;if(G.boardT>3.2){G.pax+=G.boardN;G.state='run';const st=G.boardSt;
      if(MIS.kind==='stops'&&target()===st){G.step++;if(G.step>=MIS.seq.length)return finish(true);toast('Next stop: '+target().name);AU.whistleSoon=1}}return}
  if(Math.abs(G.v)<.15)G.stopT+=dt;else G.stopT=0;
  if(G.stopT>.5){for(const st of STN){if(alongside(st)&&(G.t-st.last>25||st.last<0)){const tg=target();if(MIS.kind!=='stops'||tg===st||MIS.kind==='free'){board(st);return}}}
    const tg=target();if(tg&&nearStation(tg)&&!alongside(tg)&&G.hint<=0){const front=mod(G.s-tg.ps,TR.L);toast(front>tg.PL+2&&front<tg.PL+200?'Too far! Press Direction and back up a little':'Drive forward a little more');G.hint=4}}
  G.hint-=dt;
  const tg=target();if(tg){const d=mod(tg.ps+tg.PL-6-G.s,TR.L);if(d<450&&G.annIdx!==G.step){G.annIdx=G.step;toast('Slow down for '+tg.name)}}
  if(ZONE&&MIS.zone){const inZ=mod(G.s-ZONE.a,TR.L)<ZONE.b-ZONE.a+trainLen;if(inZ&&kmh>42.5&&G.dist>5){return finish(false,'Too fast in the slow zone! The workers need you to go slowly.')}}
  if(MIS.kind==='lap'){if(G.lap>=TR.L)return finish(true);if(G.t>G.limit)return finish(false,'The clock ran out. Try going faster on the straight parts!')}}
function finish(ok,msg){G.state=ok?'done':'fail';let stars=0;
  if(ok){if(MIS.kind==='lap'){const left=(G.limit-G.t)/G.limit;stars=left>.22?3:left>.08?2:1}else{stars=G.t<=G.par?3:G.t<=G.par*1.5?2:1}
    const k=LOC.id+'|'+MIS.id;SAVE[k]=Math.max(SAVE[k]||0,stars);saveIt();AU.chime()}else AU.sad();
  setTimeout(()=>{$('#doneH').textContent=ok?'Well done, driver!':'Oh no!';$('#doneS').innerHTML=ok?[0,1,2].map(i=>i<stars?'★':'<span class="off">★</span>').join(''):'';
    $('#doneP').textContent=ok?`${MIS.name} complete in ${fmtT(G.t)}. ${G.pax} passengers rode with you.`:msg;$('#dNext').classList.toggle('hidden',!ok);$('#doneM').classList.remove('hidden');paused=true},ok?1400:600)}
const fmtT=t=>{t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};

/* ---------- physics ---------- */
function physics(dt){const E=ENG,n=TRAIN.length-1;const av=Math.abs(G.v);G.brk=G.brkHold?Math.min(1,G.brk+dt*3):Math.max(0,G.brk-dt*4);
  const thr=G.state==='board'?0:G.thr;let a=thr*E.acc/(1+.09*n)*Math.max(0,1-(av/E.vmax)**2)*G.gear;
  const dec=G.brk*E.brk/(1+.03*n)+.035+.00022*av*av+(thr===0?.015:0)+(G.state==='board'?2:0);
  let v=G.v+a*dt;if(Math.abs(v)>0){const s=Math.sign(v);const v2=v-s*dec*dt;v=Math.sign(v2)!==s?0:v2}G.v=v;
  G.s+=G.v*dt;G.dist+=Math.abs(G.v*dt);if(G.v>0)G.lap+=G.v*dt;placeTrain();
  for(const veh of TRAIN)for(const p of veh.parts)if(p.kind==='wheel'){p.a=(p.a||0)+G.v*dt/p.r}
  TRAIN[0].wa+=G.v*dt/(TRAIN[0].rod?TRAIN[0].rod.wy:.82)}

/* ---------- smoke ---------- */
const SMK={N:70,list:[],buf:null,vao:null,data:null};
function initSmoke(){SMK.data=new Float32Array(SMK.N*8);const vao=gl.createVertexArray();gl.bindVertexArray(vao);const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2,0,2,3]),gl.STATIC_DRAW);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,SMK.data,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.FLOAT,false,32,0);gl.vertexAttribDivisor(5,1);gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,4,gl.FLOAT,false,32,16);gl.vertexAttribDivisor(6,1);
  gl.bindVertexArray(null);SMK.vao=vao;SMK.buf=b}
function smokeUpdate(dt){const e=TRAIN[0];if(e.smoke&&G){const rate=e.kind==='steam'?5+G.thr*22+Math.abs(G.v)*.6:(1.5+G.thr*12);G.smokeT+=dt*rate;
    while(G.smokeT>1){G.smokeT--;if(SMK.list.length>=SMK.N)SMK.list.shift();const p=xf(e.M,e.smoke);const fw=xd(e.M,[0,0,1]);const st=e.kind==='steam';
      SMK.list.push({p:add3(p,[(Math.random()-.5)*.3,0,(Math.random()-.5)*.3]),v:add3([ (Math.random()-.5)*.8,(st?3.2:2)+Math.random()*1.5+G.thr*2,(Math.random()-.5)*.8],sc3(fw,G.v*.25)),age:0,life:st?3.2+Math.random():1.8,s0:st?.7:.35,s1:st?6.5:2.6,sh:st?(.92-G.thr*.35):.22,a:st?.55:.35,sd:Math.random()})}}
  for(const q of SMK.list){q.age+=dt;q.v[1]*=1-dt*.35;q.v[0]=q.v[0]*(1-dt*.5)+.6*dt;q.v[2]*=1-dt*.5;q.p=add3(q.p,sc3(q.v,dt))}
  SMK.list=SMK.list.filter(q=>q.age<q.life)}

/* ---------- camera ---------- */
let VP,PLN,camF,camR,camU,camEye,fovy=.95,near=.3;
function updateCam(dt){const e=TRAIN[0],M=e.M;const ep=[M[12],M[13],M[14]],Z=[M[8],M[9],M[10]],Y=[M[4],M[5],M[6]];let eye,tgt,up=[0,1,0];
  if(CAM.mode===0){const h=Math.atan2(Z[0],Z[2]);const yaw=h+PI+CAM.yaw;const cp=Math.cos(CAM.pitch);tgt=add3(ep,[0,2.4,0]);const want=add3(tgt,[Math.sin(yaw)*cp*CAM.dist,Math.sin(CAM.pitch)*CAM.dist,Math.cos(yaw)*cp*CAM.dist]);
    want[1]=Math.max(want[1],heightAt(want[0],want[2])+1.3);const k=CAM.snap?1:1-Math.exp(-dt*7);CAM.pos=lerp3(CAM.pos,want,k);eye=CAM.pos;fovy=.95;near=.3}
  else if(CAM.mode===1){eye=xf(M,e.cab);const sw=Math.sin(G.t*7.3)*.006*Math.min(1,Math.abs(G.v)/15);eye[1]+=sw;const cpp=Math.cos(CAM.cp);const d=xd(M,[Math.sin(CAM.cy)*cpp,Math.sin(CAM.cp),Math.cos(CAM.cy)*cpp]);tgt=add3(eye,d);up=Y;fovy=1.12;near=.05}
  else{const dir=G.v<-.2?-1:1;if(!CAM.ts){CAM.ts={s:G.s+dir*140,side:Math.random()<.5?1:-1}}let rel=mod(CAM.ts.s-G.s+TR.L/2,TR.L)-TR.L/2;
    if((dir>0&&rel<-trainLen-60)||(dir<0&&rel>60)||Math.abs(rel)>400){CAM.ts={s:G.s+dir*(130+Math.random()*60),side:-CAM.ts.side};rel=0}
    const i=Math.round(mod(CAM.ts.s,TR.L)/TR.ds)%TR.NS;const F=fr(i,CAM.ts.side*13,0);eye=[F.at[0],Math.max(heightAt(F.at[0],F.at[2]),TR.P[i][1])+2.2,F.at[2]];
    const mid=TRAIN[Math.min(1,TRAIN.length-1)].M;tgt=lerp3(add3(ep,[0,2,0]),[mid[12],mid[13]+2,mid[14]],.4);fovy=.75;near=.3;CAM.pos=eye.slice()}
  CAM.snap=false;camEye=eye;const asp=cv.width/cv.height;const V=lookAt(eye,tgt,up);const Pm=persp(fovy,asp,near,5000);VP=m4mul(Pm,V);PLN=planes(VP);
  camF=nrm3(sub3(tgt,eye));camR=nrm3(cross3(camF,up));camU=cross3(camR,camF)}

/* ---------- render ---------- */
let SUN=[0,1,0],SUNC=[3,3,3],TIME=0;
let OUT=1,NC=2,FOGB=0,GRASSM=null;
function globals(P,sv){const s=LOC.sky,u=P.u;const f3=(n,v)=>{if(u[n])gl.uniform3fv(u[n],v)},f1=(n,v)=>{if(u[n])gl.uniform1f(u[n],v)},i1=(n,v)=>{if(u[n])gl.uniform1i(u[n],v)},m4=(n,v)=>{if(u[n])gl.uniformMatrix4fv(u[n],false,v)};
  f3('uTop',lin(s.top));f3('uHor',lin(s.hor));f3('uGround',lin(s.gnd));f3('uSunDir',SUN);f3('uSunCol',SUNC);f3('uCam',camEye);
  f1('uFogD',s.fog||1/1500);f1('uFogH',1/170);f1('uFogB',FOGB);f1('uExp',s.exp);f1('uTime',TIME);i1('uOut',OUT);m4('uVP',VP);
  if(sv){m4('uSVP0',sv[0]);m4('uSVP1',sv[1])}i1('uSh0',0);i1('uSh1',2);i1('uTex',1);i1('uHF',3);f1('uShT0',1/SH[0].size);f1('uShT1',1/SH[1].size);i1('uNC',NC);f3('uHFI',HFI);
  const tp=LOC.tp;if(tp){f3('uGrassA',lin(tp.grassA));f3('uGrassB',lin(tp.grassB));f3('uDry',lin(tp.dry));f3('uRockC',lin(tp.rock));f3('uSnowC',lin(tp.snow));f3('uSandC',lin(tp.sand));f3('uGravC',lin(tp.grav))}}
function drawM(P,m,M,tint){gl.bindVertexArray(m.vao);const u=P.u;gl.uniformMatrix4fv(u.uModel,false,M);
  if(P===PD){gl.uniform1f(u.uAT,m.at||0);if(m.at){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.activeTexture(gl.TEXTURE0)}}
  else{if(u.uTint)gl.uniform3fv(u.uTint,tint||m.tint||[1,1,1]);if(u.uAlpha)gl.uniform1f(u.uAlpha,m.alpha);if(u.uAT)gl.uniform1f(u.uAT,m.at||0);if(u.uLeaf)gl.uniform1f(u.uLeaf,m.leaf||0);if(u.uWind)gl.uniform1f(u.uWind,m.wind||0);
    if(u.uUseTex){if(m.tex){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.uniform1i(u.uUseTex,1);gl.activeTexture(gl.TEXTURE0)}else gl.uniform1i(u.uUseTex,0)}
    if(m.ds)gl.disable(gl.CULL_FACE);else gl.enable(gl.CULL_FACE)}
  if(m.n)gl.drawElementsInstanced(gl.TRIANGLES,m.geo.count,m.geo.itype,0,m.n);else gl.drawElements(gl.TRIANGLES,m.geo.count,m.geo.itype,0)}
gl.useProgram(PD.p);gl.uniform1i(PD.u.uTex,1);
function segM(v,a,b){const d=sub3(b,a),L=Math.hypot(...d);const s=d[1]/L,c=d[2]/L;return m4mul(v.M,new Float32Array([1,0,0,0, 0,c,-s,0, 0,s*L,c*L,0, (a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,1]))}
function partMatrix(v,p){const sx=p.side||1;
  if(p.kind==='wheel')return m4mul(v.M,m4R(eul([p.a||0,0,0]),[p.x,p.y,p.z]));
  const R=v.rod,a=v.wa+(sx>0?0:PI/2),rc=R.rc,wy=R.wy;const pin=[sx*R.px,wy+rc*Math.cos(a),R.wz+rc*Math.sin(a)];
  if(p.kind==='crod')return m4mul(v.M,m4R(eul([0,0,0]),[sx*R.px,pin[1],R.wmid+rc*Math.sin(a)]));
  if(p.kind==='ecc'){const e=[sx*R.ex,wy+R.erc*Math.cos(a+PI/2),R.wz+R.erc*Math.sin(a+PI/2)];return segM(v,e,[sx*R.ex,R.link[1],R.link[0]])}
  const dy=pin[1]-R.cy,cz=pin[2]+Math.sqrt(R.lr*R.lr-dy*dy);
  if(p.kind==='conrod')return segM(v,[sx*R.cx2,pin[1],pin[2]],[sx*R.cx2,R.cy,cz]);
  return m4mul(v.M,m4R(eul([0,0,0]),[sx*R.cx,R.cy,cz]))}
function buildDrawList(){const L=[];for(const s of STATIC)L.push(s);for(const t of TREES)L.push({m:t,M:I4});
  if(PEOPLE){L.push({m:PEOPLE.a,M:I4});L.push({m:PEOPLE.b,M:I4})}
  for(const v of TRAIN){L.push({m:v.body,M:v.M});if(v.dec)L.push({m:v.dec,M:v.M});for(const p of v.parts)L.push({m:p.m,M:partMatrix(v,p)});if(v.isEng&&v.inter&&CAM.mode===1)L.push({m:v.inter,M:v.M})}
  if(CROSS){for(const g of CROSS.gates){const M=m4R(mulR(g.R,eul([-CROSS.ang,0,0])),g.at);L.push({m:CROSS.arm,M});g.lights.forEach((lp,k)=>{const on=CROSS.on&&((TIME*2|0)%2===k);L.push({m:CROSS.lmp,M:m4R(g.R,lp),tint:on?[1,1,1]:[.18,.12,.12]})})}}
  if(WINDMILL)L.push({m:WINDMILL.m,M:m4R(mulR(WINDMILL.R,eul([0,0,WINDMILL.a])),WINDMILL.at)});
  for(const b of BOATS){const y=Math.sin(TIME*1.1+b.ph)*.25;L.push({m:b.m,M:m4R(mulR(eul([0,b.yaw,0]),eul([Math.sin(TIME*.9+b.ph)*.05,0,Math.sin(TIME*.7+b.ph)*.06])),[b.x,LOC.water+y,b.z])})}
  return L}
function shadowPass(c,ctr,E,DL){const S=SH[c];const V=lookAt(SUN,[0,0,0],[0,1,0]);const lc=xf(V,ctr);const t=2*E/S.size;const lx=Math.round(lc[0]/t)*t,ly=Math.round(lc[1]/t)*t;
  const mat=m4mul(ortho(lx-E,lx+E,ly-E,ly+E,-lc[2]-600,-lc[2]+600),V);
  gl.bindFramebuffer(gl.FRAMEBUFFER,S.fb);gl.viewport(0,0,S.size,S.size);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(PD.p);gl.uniformMatrix4fv(PD.u.uSVP,false,mat);
  for(const d of DL){if(!d.m.cast)continue;const cc=xf(d.M,d.m.c);if(Math.hypot(cc[0]-ctr[0],cc[2]-ctr[2])>E*1.45+d.m.r)continue;drawM(PD,d.m,d.M)}return mat}
function grassMesh(){const g=new GB();const R=rng(77);for(let b=0;b<6;b++){const ox=(R()-.5)*.4,oz=(R()-.5)*.4,a=R()*6.28,h=.3+R()*.32,w=.04+R()*.03,bend=.06+R()*.16;const dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx;
    const p=[],n=[],i=[];for(let k=0;k<=3;k++){const t=k/3,y=t*h,off=bend*t*t,ww=w*(1-t*.92);p.push(ox+dx*off-sx*ww,y,oz+dz*off-sz*ww,ox+dx*off+sx*ww,y,oz+dz*off+sz*ww);n.push(dx,.5,dz,dx,.5,dz)}
    for(let k=0;k<3;k++){const q=k*2;i.push(q,q+1,q+2,q+1,q+3,q+2)}const v=.8+R()*.4;g.add({p,n,i},{c:[v*(.95+R()*.1),v,v*(.85+R()*.2)]})}return g.mesh()}
function render(){if(!VP)return;const W=cv.width,H=cv.height;const q=Q();NC=q.casc;const DL=buildDrawList();
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3.5);
  const fh=nrm3([camF[0],0,camF[2]]);let sv;
  if(NC>1){const E0=CAM.mode===1?16:24,E1=170;sv=[shadowPass(0,add3(camEye,sc3(fh,E0*.8)),E0,DL),shadowPass(1,add3(camEye,sc3(fh,E1*.55)),E1,DL)]}
  else{const m=shadowPass(1,add3(camEye,sc3(fh,45)),75,DL);sv=[m,m]}
  gl.disable(gl.POLYGON_OFFSET_FILL);
  setupPost(W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,POST.msFB);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);OUT=EXT_F?1:0;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,SH[NC>1?0:1].tex);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,SH[1].tex);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,HFTEX);gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(PS.p);globals(PS);const t=Math.tan(fovy/2),asp=W/H;gl.uniform3fv(PS.u.uCF,camF);gl.uniform3fv(PS.u.uCR,sc3(camR,t*asp));gl.uniform3fv(PS.u.uCU,sc3(camU,t));gl.uniform1f(PS.u.uCloud,LOC.sky.cloud);
  gl.depthMask(false);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(FSVAO);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  if(TERRAIN){gl.useProgram(PT.p);globals(PT,sv);drawM(PT,TERRAIN,I4)}
  gl.useProgram(PL.p);globals(PL,sv);
  for(const d of DL){const c=xf(d.M,d.m.c);if(!sphereVis(PLN,c,d.m.r))continue;drawM(PL,d.m,d.M,d.tint)}
  if(LOC.grass&&q.grass&&GRASSM){const R=q.grass===1?30:44,sp=q.grass===1?.5:.4;const N=Math.ceil(2*R/sp);gl.useProgram(PG.p);globals(PG,sv);gl.uniform1f(PG.u.uSp,sp);gl.uniform1f(PG.u.uR,R);gl.uniform1i(PG.u.uN,N);gl.uniform1f(PG.u.uWaterY,LOC.water);
    gl.disable(gl.CULL_FACE);gl.bindVertexArray(GRASSM.vao);gl.drawElementsInstanced(gl.TRIANGLES,GRASSM.geo.count,GRASSM.geo.itype,0,N*N)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  if(WATER){gl.useProgram(PW.p);globals(PW,sv);gl.uniform3fv(PW.u.uWater,WATER.col);gl.uniform3fv(PW.u.uShallow,WATER.sh||WATER.col);gl.disable(gl.CULL_FACE);drawM(PW,WATER,I4)}
  gl.depthMask(false);gl.useProgram(PL.p);for(const v of TRAIN)if(v.glass)drawM(PL,v.glass,v.M);
  if(SMK.list.length){const arr=SMK.list.map(q=>[q,Math.hypot(...sub3(q.p,camEye))]).sort((a,b)=>b[1]-a[1]);arr.forEach(([q],k)=>{const f=q.age/q.life;SMK.data.set([q.p[0],q.p[1],q.p[2],lerp(q.s0,q.s1,Math.sqrt(f)),q.a*(1-f)*Math.min(1,q.age*6),q.sh,q.sd,0],k*8)});
    gl.useProgram(PSP.p);globals(PSP);gl.uniform3fv(PSP.u.uR,camR);gl.uniform3fv(PSP.u.uU,camU);gl.bindVertexArray(SMK.vao);gl.bindBuffer(gl.ARRAY_BUFFER,SMK.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,SMK.data,0,arr.length*8);gl.disable(gl.CULL_FACE);gl.drawElementsInstanced(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0,arr.length)}
  if(SNOW){const S=SNOW;for(let k=0;k<S.N;k++){const b=k*3;S.draw[b]=camEye[0]+mod(S.base[b]+TIME*1.2-camEye[0],120)-60;S.draw[b+1]=camEye[1]+mod(S.base[b+1]-TIME*2.2-camEye[1],80)-40;S.draw[b+2]=camEye[2]+mod(S.base[b+2]+Math.sin(TIME*.5+k)*.6-camEye[2],120)-60}
    gl.useProgram(PP.p);globals(PP);gl.uniform1f(PP.u.uPx,H*.07);gl.bindVertexArray(S.vao);gl.bindBuffer(gl.ARRAY_BUFFER,S.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,S.draw);gl.drawArrays(gl.POINTS,0,S.N)}
  gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.DEPTH_TEST);
  /* resolve MSAA, bloom, composite */
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,POST.msFB);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,POST.resFB);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
  const L=POST.lv;gl.activeTexture(gl.TEXTURE0);
  if(EXT_F&&q.bloom){gl.useProgram(PDN.p);gl.uniform1i(PDN.u.uSrc,0);let src=POST.res,sw=W,sh=H;
    for(let i=0;i<L.length;i++){gl.bindTexture(gl.TEXTURE_2D,src);gl.uniform2f(PDN.u.uPx,.5/sw,.5/sh);gl.uniform1f(PDN.u.uThr,i===0?2.4:0);fsPass(PDN,L[i].f,L[i].w,L[i].h);src=L[i].t;sw=L[i].w;sh=L[i].h}
    gl.useProgram(PUP.p);gl.uniform1i(PUP.u.uSrc,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    for(let i=L.length-2;i>=0;i--){gl.bindTexture(gl.TEXTURE_2D,L[i+1].t);gl.uniform2f(PUP.u.uPx,1/L[i+1].w,1/L[i+1].h);fsPass(PUP,L[i].f,L[i].w,L[i].h)}gl.disable(gl.BLEND)}
  gl.useProgram(PCO.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,POST.res);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,L[0].t);gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(PCO.u.uSrc,0);gl.uniform1i(PCO.u.uBloom,1);gl.uniform1f(PCO.u.uExp,LOC.sky.exp);gl.uniform1f(PCO.u.uBloomA,EXT_F&&q.bloom?.11:0);gl.uniform1i(PCO.u.uHdr,EXT_F?1:0);
  fsPass(PCO,null,W,H);gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(null)}
initSmoke();

/* ---------- audio ---------- */
const AU={ctx:null,on:true,
 init(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}try{this.ctx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}const c=this.ctx;
  this.mst=c.createGain();this.mst.gain.value=this.on?.7:0;this.mst.connect(c.destination);const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=nb;
  this.wind=this.loopN(500,'lowpass',0);this.hiss=this.loopN(3500,'highpass',0);
  this.dO=c.createOscillator();this.dO.type='sawtooth';this.dO2=c.createOscillator();this.dO2.type='square';const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;this.dG=c.createGain();this.dG.gain.value=0;
  this.dO.connect(lp);this.dO2.connect(lp);lp.connect(this.dG);this.dG.connect(this.mst);this.dO.start();this.dO2.start();
  this.eO=c.createOscillator();this.eO.type='sine';this.eO2=c.createOscillator();this.eO2.type='triangle';this.eG=c.createGain();this.eG.gain.value=0;this.eO.connect(this.eG);this.eO2.connect(this.eG);this.eG.connect(this.mst);this.eO.start();this.eO2.start()},
 loopN(f,t,g){const c=this.ctx,s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const fl=c.createBiquadFilter();fl.type=t;fl.frequency.value=f;const gn=c.createGain();gn.gain.value=g;s.connect(fl);fl.connect(gn);gn.connect(this.mst);s.start();return gn},
 burst(f,t,q,vol,dur,att=.005){if(!this.ctx)return;const c=this.ctx,n=c.currentTime,s=c.createBufferSource();s.buffer=this.nb;const fl=c.createBiquadFilter();fl.type=t;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(vol,n+att);g.gain.exponentialRampToValueAtTime(.001,n+dur);s.connect(fl);fl.connect(g);g.connect(this.mst);s.start(n,Math.random()*1.5);s.stop(n+dur+.05)},
 tone(fs,type,vol,dur,att=.05,rel=.25,delay=0,filt){if(!this.ctx)return;const c=this.ctx,n=c.currentTime+delay,g=c.createGain();g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(vol,n+att);g.gain.setValueAtTime(vol,n+dur);g.gain.linearRampToValueAtTime(0,n+dur+rel);
  let out=g;if(filt){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=filt;g.connect(f);out=f}out.connect(this.mst);for(const fq of fs){const o=c.createOscillator();o.type=type;o.frequency.value=fq;o.connect(g);o.start(n);o.stop(n+dur+rel+.05)}},
 horn(){if(!ENG)return;if(ENG.id==='steam'){this.tone([740,880,1110],'sine',.12,1.0,.08,.3);this.burst(2000,'bandpass',2,.06,1.3,.08)}else if(ENG.id==='diesel'){this.tone([311,370,466],'sawtooth',.08,1.0,.04,.2,0,1800)}else{this.tone([660],'square',.06,.35,.02,.08,0,2500);this.tone([550],'square',.06,.45,.02,.15,.4,2500)}},
 chuff(v){this.burst(900+Math.random()*300,'bandpass',.9,v,.22)},
 click(v){this.burst(2600,'highpass',1,v,.05,.002)},
 ding(){this.tone([988],'sine',.12,.25,.005,.6);this.tone([784],'sine',.12,.3,.005,.8,.32)},
 bell(){this.tone([1400,2100],'triangle',.05,.05,.003,.25)},
 chime(){[523,659,784,1046].forEach((f,i)=>this.tone([f],'triangle',.12,.15,.01,.3,i*.13))},
 sad(){[392,330,262].forEach((f,i)=>this.tone([f],'triangle',.12,.2,.01,.3,i*.2))},
 set(on){this.on=on;if(this.mst)this.mst.gain.value=on?.7:0},
 update(dt){if(!this.ctx||!G)return;const c=this.ctx,t=c.currentTime,av=Math.abs(G.v),e=ENG.id;
  this.wind.gain.setTargetAtTime(Math.min(.22,(av/45)**2*.22),t,.2);
  this.dG.gain.setTargetAtTime(e==='diesel'?.07+.09*G.thr:0,t,.2);this.dO.frequency.setTargetAtTime(34+G.thr*26+av/ENG.vmax*12,t,.3);this.dO2.frequency.setTargetAtTime(68+G.thr*52,t,.3);
  this.eG.gain.setTargetAtTime(e==='electric'?.012+.035*Math.min(1,av/8)*(.5+G.thr*.5):0,t,.2);this.eO.frequency.setTargetAtTime(120+av*9,t,.2);this.eO2.frequency.setTargetAtTime(240+av*14,t,.2);
  this.hiss.gain.setTargetAtTime(e==='steam'?.012+.02*G.brk:.008*G.brk,t,.2);
  if(e==='steam'&&(G.thr>0||av>.5)){G.chuff+=dt*(Math.max(av,G.thr*1.5)/(2*PI*.82))*4;if(G.chuff>=1){G.chuff%=1;this.chuff(.08+.18*G.thr)}}
  G.clack+=av*dt;if(G.clack>18&&av>1){G.clack=0;const vol=Math.min(.12,av/40*.12);this.click(vol);const gap=2.4/av;if(gap<.5)setTimeout(()=>this.click(vol*.8),gap*1000)}
  if(this.whistleSoon){this.whistleSoon=0;setTimeout(()=>this.horn(),900)}}};

/* ---------- HUD ---------- */
function buildDial(){const s=$('#dial');const max=ENG.dial;let h='';for(let k=0;k<=10;k++){const a=(-135+27*k)*PI/180;const r1=50,r2=k%2?44:41;h+=`<line x1="${60+Math.sin(a)*r1}" y1="${60-Math.cos(a)*r1}" x2="${60+Math.sin(a)*r2}" y2="${60-Math.cos(a)*r2}" stroke="#1c2433" stroke-width="${k%2?1.5:3}" stroke-linecap="round"/>`;
    if(k%2===0)h+=`<text x="${60+Math.sin(a)*33}" y="${60-Math.cos(a)*33+3.5}" font-size="9" text-anchor="middle" fill="#5b6577" font-family="Fredoka">${max*k/10}</text>`}
  h+=`<path d="M ${60+Math.sin(-135*PI/180)*52} ${60-Math.cos(-135*PI/180)*52} A 52 52 0 1 1 ${60+Math.sin(135*PI/180)*52} ${60-Math.cos(135*PI/180)*52}" fill="none" stroke="#e5392b" stroke-width="3" stroke-dasharray="1 0" opacity=".0"/>`;
  h+=`<g id="needle"><line x1="60" y1="64" x2="60" y2="16" stroke="#e5392b" stroke-width="4" stroke-linecap="round"/></g><circle cx="60" cy="60" r="4" fill="#1c2433"/>`;s.innerHTML=h}
let miniBase=null;
function buildMini(){const c=document.createElement('canvas');c.width=c.height=236;const x=c.getContext('2d');let mn=[1e9,1e9],mx=[-1e9,-1e9];TR.P.forEach(p=>{mn=[Math.min(mn[0],p[0]),Math.min(mn[1],p[2])];mx=[Math.max(mx[0],p[0]),Math.max(mx[1],p[2])]});
  const sc=196/Math.max(mx[0]-mn[0],mx[1]-mn[1]);const off=[(236-(mx[0]-mn[0])*sc)/2,(236-(mx[1]-mn[1])*sc)/2];miniBase={c,map:p=>[off[0]+(p[0]-mn[0])*sc,off[1]+(p[2]-mn[1])*sc]};
  x.lineWidth=9;x.strokeStyle='#c9d3de';x.lineJoin='round';x.beginPath();TR.P.forEach((p,k)=>{const q=miniBase.map(p);k?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])});x.closePath();x.stroke();x.lineWidth=4;x.strokeStyle='#5b6577';x.stroke();
  if(ZONE){x.strokeStyle='#ff8a1e';x.lineWidth=8;x.beginPath();for(let s=ZONE.a;s<=ZONE.b;s+=8){const q=miniBase.map(trackAt(s));s===ZONE.a?x.moveTo(q[0],q[1]):x.lineTo(q[0],q[1])}x.stroke()}
  if(CROSS){const q=miniBase.map(TR.P[CROSS.i]);x.fillStyle='#1c2433';x.fillRect(q[0]-5,q[1]-5,10,10)}}
function drawMini(){if(!miniBase)return;const c=$('#mini'),x=c.getContext('2d');x.clearRect(0,0,236,236);x.drawImage(miniBase.c,0,0);const tg=target();
  STN.forEach(st=>{const q=miniBase.map(trackAt(st.ps+st.PL/2));x.beginPath();x.arc(q[0],q[1],st===tg?12:8,0,7);x.fillStyle=st===tg?'#ffc93c':'#2f7fd8';x.fill();x.lineWidth=3;x.strokeStyle='#fff';x.stroke()});
  const q=miniBase.map(trackAt(G.s-trainLen/2));x.beginPath();x.arc(q[0],q[1],11,0,7);x.fillStyle='#e5392b';x.fill();x.lineWidth=4;x.strokeStyle='#fff';x.stroke()}
let hudT=0;
function updHUD(force){const kmh=Math.abs(G.v)*3.6;$('#kmh').textContent=Math.round(kmh);const n=$('#needle');if(n)n.setAttribute('transform',`rotate(${-135+270*Math.min(1.02,kmh/ENG.dial)} 60 60)`);
  hudT-=1;if(hudT>0&&!force)return;hudT=6;const gt=$('#gearTag');gt.textContent=G.gear>0?'FORWARD':'REVERSE';gt.classList.toggle('rev',G.gear<0);$('#pax').textContent='Passengers: '+G.pax;
  $('#mtitle').textContent=MIS.name;let txt='',dist='';const tg=target();
  if(G.state==='board')txt='Passengers are getting on…';
  else if(MIS.kind==='stops'&&tg){const d=mod(tg.ps+tg.PL-6-G.s,TR.L);txt=(MIS.seq.length>1?`Stop ${G.step+1} of ${MIS.seq.length}: `:'')+'stop at '+tg.name;
    if(d>TR.L-tg.PL-60){dist='Here!'}else dist=d>1000?(d/1000).toFixed(1)+' km':Math.round(d/10)*10+' m';
    if(ZONE&&mod(G.s-ZONE.a,TR.L)<ZONE.b-ZONE.a+trainLen){txt='Slow zone: under 40 km/h!';dist=Math.round(kmh)+' km/h'}}
  else if(MIS.kind==='lap'){txt=`Lap: ${Math.min(100,Math.round(G.lap/TR.L*100))}% done`;dist=fmtT(G.limit-G.t)+' left'}
  else if(MIS.kind==='free'){txt='Drive anywhere. Stop at a platform to pick up passengers.';dist=''}
  $('#mtext').textContent=txt;$('#mdist').textContent=dist;drawMini()}
let toastT=null;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),2600)}
function setLever(v){if(!G)return;G.thr=clamp(v,0,1);const lv=$('#lever'),k=$('#lvKnob'),f=$('#lvFill');const H=lv.clientHeight-12-k.clientHeight;k.style.bottom=(6+G.thr*H)+'px';f.style.height=(G.thr*H+k.clientHeight/2)+'px';k.textContent=Math.round(G.thr*5)}

/* ---------- input ---------- */
{const lv=$('#lever');let id=null;const upd=e=>{const r=lv.getBoundingClientRect();const k=$('#lvKnob').clientHeight;let t=1-(e.clientY-r.top-k/2-6)/(r.height-k-12);t=clamp(t,0,1);t=Math.round(t*20)/20;setLever(t)};
  lv.addEventListener('pointerdown',e=>{id=e.pointerId;lv.setPointerCapture(id);upd(e);AU.init()});lv.addEventListener('pointermove',e=>{if(e.pointerId===id)upd(e)});lv.addEventListener('pointerup',()=>id=null);lv.addEventListener('pointercancel',()=>id=null)}
{const b=$('#brake');const on=v=>{if(G)G.brkHold=v;b.classList.toggle('on',v)};b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);on(true);if(G&&G.thr>0)setLever(0)});b.addEventListener('pointerup',()=>on(false));b.addEventListener('pointercancel',()=>on(false));b.addEventListener('contextmenu',e=>e.preventDefault())}
$('#horn').addEventListener('click',()=>{AU.init();AU.horn()});
$('#camB').addEventListener('click',()=>{CAM.mode=(CAM.mode+1)%3;CAM.snap=true;CAM.ts=null;CAM.cy=0;CAM.cp=-.12;$('#camL').textContent=CAMNAMES[CAM.mode]});
$('#dirB').addEventListener('click',()=>{if(!G)return;if(Math.abs(G.v)>.4){toast('Stop the train first!');return}G.gear*=-1;toast(G.gear>0?'Going forwards':'Going backwards');updHUD(true)});
{const ptrs=new Map();let pd=0;cv.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId);if(ptrs.size===2){const a=[...ptrs.values()];pd=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}});
  cv.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const p=ptrs.get(e.pointerId);const dx=e.clientX-p[0],dy=e.clientY-p[1];ptrs.set(e.pointerId,[e.clientX,e.clientY]);
    if(ptrs.size===2){const a=[...ptrs.values()];const d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pd>0)CAM.dist=clamp(CAM.dist*pd/d,8,90);pd=d;return}
    if(CAM.mode===0){CAM.yaw-=dx*.008;CAM.pitch=clamp(CAM.pitch+dy*.005,.03,1.35)}else if(CAM.mode===1){CAM.cy=clamp(CAM.cy-dx*.006,-2.4,2.4);CAM.cp=clamp(CAM.cp+dy*.005,-.7,.6)}});
  const end=e=>{ptrs.delete(e.pointerId);pd=0};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('wheel',e=>{CAM.dist=clamp(CAM.dist*(1+Math.sign(e.deltaY)*.1),8,90);e.preventDefault()},{passive:false})}
const KEYS={};addEventListener('keydown',e=>{if(!G||!running)return;KEYS[e.code]=true;if(e.code==='KeyH')AU.horn();if(e.code==='KeyC')$('#camB').click();if(e.code==='KeyR')$('#dirB').click();if(e.code==='Space'){G.brkHold=true;e.preventDefault()}});
addEventListener('keyup',e=>{KEYS[e.code]=false;if(e.code==='Space'&&G)G.brkHold=false});
function keyInput(dt){if(KEYS.KeyW||KEYS.ArrowUp)setLever(G.thr+dt*.8);if(KEYS.KeyS||KEYS.ArrowDown)setLever(G.thr-dt*.8)}

/* ---------- main loop ---------- */
let last=0;
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!running)return;
  if(!paused){TIME+=dt;keyInput(dt);physics(dt);missionUpdate(dt);smokeUpdate(dt);updatePeople(dt);
    if(CROSS){const rel=mod(CROSS.s-G.s+20,TR.L);const on=rel<170+trainLen*0||mod(G.s-CROSS.s,TR.L)<trainLen+10;CROSS.on=on;CROSS.ang=lerp(CROSS.ang,on?0:1.4,1-Math.exp(-dt*2.2));if(on){CROSS.bellT-=dt;if(CROSS.bellT<=0){CROSS.bellT=.45;const d=Math.hypot(...sub3(TR.P[CROSS.i],camEye));if(d<160)AU.bell()}}}
    if(WINDMILL)WINDMILL.a+=dt*.6;
    if(PEOPLE&&G.state==='run')for(const st of STN){if(!nearStation(st)&&mod(G.s-st.ps,TR.L)>300)for(const p of st.people)if(p.state==='gone'){p.x=p.hx;p.z=p.hz;p.state='back';p.s=0}}
    AU.update(dt);updHUD()}
  updateCam(dt);render()}

/* ---------- resize ---------- */
function resize(){const pr=Math.min(devicePixelRatio||1,Q().pr);cv.width=Math.round(innerWidth*pr);cv.height=Math.round(innerHeight*pr);if(G)setLever(G.thr)}
addEventListener('resize',resize);resize();
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(running&&!paused)openPause();if(AU.ctx)AU.ctx.suspend()}else if(AU.ctx&&AU.on)AU.ctx.resume()});

/* ---------- menu ---------- */
const SEL={loc:0,eng:0,cars:['coach','coach','coach'],mis:0};let step=0;const THUMB={};
const STEPS=['Place','Engine','Carriages','Mission'];
function locArt(l){const id=l.id;const sky=id==='peaks'?['#9fbde0','#e4edf6']:id==='coast'?['#56b3f1','#d2ecfb']:['#6fb3ee','#d4ebfa'];
  let s=`<svg class="pic" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="320" height="200" fill="url(#g${id})"/>`;
  if(id==='valley')s+=`<circle cx="262" cy="46" r="18" fill="#fff6cf"/><path d="M0 120 Q60 80 130 112 T320 100 V200 H0Z" fill="#7fb547"/><path d="M0 150 Q90 120 180 146 T320 138 V200 H0Z" fill="#4f8a2e"/><path d="M200 200 Q215 160 250 150 Q285 140 320 150 V200Z" fill="#3d8fc4" opacity=".85"/><g fill="#2f5a2a"><circle cx="60" cy="132" r="11"/><circle cx="76" cy="136" r="9"/><circle cx="276" cy="118" r="10"/></g><g fill="#fff"><ellipse cx="120" cy="160" rx="7" ry="5"/><ellipse cx="138" cy="166" rx="7" ry="5"/></g><rect x="222" y="86" width="12" height="32" fill="#ece3cf"/><g stroke="#6b4a2f" stroke-width="3"><line x1="228" y1="88" x2="244" y2="72"/><line x1="228" y1="88" x2="212" y2="104"/><line x1="228" y1="88" x2="212" y2="72"/><line x1="228" y1="88" x2="244" y2="104"/></g>`;
  if(id==='peaks')s+=`<path d="M0 130 L60 50 L100 100 L160 30 L220 96 L270 56 L320 110 V200 H0Z" fill="#8a93a3"/><path d="M45 70 L60 50 L76 70 L66 66 L58 74Z M144 52 L160 30 L178 54 L166 50 L156 58Z M258 72 L270 56 L284 74 L274 70Z" fill="#fff"/><path d="M0 150 Q100 125 200 145 T320 138 V200 H0Z" fill="#eef3f9"/><g fill="#2c5226">${[30,52,240,262,290].map(x=>`<path d="M${x} 168 l10 -30 l10 30z"/><path d="M${x+3} 150 l7 -18 l7 18z" fill="#fff"/>`).join('')}</g>`;
  if(id==='coast')s+=`<circle cx="70" cy="44" r="18" fill="#fff6cf"/><path d="M0 120 Q80 96 160 118 L200 128 V200 H0Z" fill="#6aa83d"/><rect x="0" y="128" width="320" height="72" fill="#2b86c7"/><path d="M0 128 Q90 116 170 132 Q190 140 200 150 L0 160Z" fill="#e6d29a"/><rect x="252" y="70" width="12" height="52" fill="#fff"/><rect x="252" y="80" width="12" height="9" fill="#d8262a"/><rect x="252" y="99" width="12" height="9" fill="#d8262a"/><path d="M249 70 h18 l-9 -10z" fill="#d8262a"/><path d="M200 150 h30 l-6 8 h-20z" fill="#fff"/><path d="M215 148 v-26 l14 24z" fill="#fff"/><g fill="#3f7f2a"><path d="M40 124 q10 -26 2 -40 q16 8 14 18z"/></g>`;
  s+=`<g><rect x="0" y="176" width="320" height="8" fill="#8a8379"/><g fill="#4e4136">${Array.from({length:22},(_,k)=>`<rect x="${k*15}" y="176" width="7" height="8"/>`).join('')}</g><rect x="0" y="176" width="320" height="2" fill="#6b6560"/><rect x="0" y="182" width="320" height="2" fill="#6b6560"/></g></svg>`;return s}
function stars(n){return`<span class="stars" aria-label="${n} of 3 stars">${[0,1,2].map(i=>i<n?'★':'<span class="off">★</span>').join('')}</span>`}
function renderMenu(){$('#steps').innerHTML=STEPS.map((s,i)=>`<button class="${i===step?'on':''}" data-step="${i}">${i+1}. ${s}</button>`).join('');let h='';const L=LOCS[SEL.loc];
  if(step===0){h=`<h2>Where shall we go today?</h2><div class="cards">${LOCS.map((l,i)=>`<button class="card ${i===SEL.loc?'sel':''}" data-loc="${i}">${locArt(l)}<h3>${l.name}</h3><p>${l.blurb}</p></button>`).join('')}</div>`}
  else if(step===1){h=`<h2>Pick your engine</h2><div class="cards">${ENGINES.map((e,i)=>`<button class="card ${i===SEL.eng?'sel':''}" data-eng="${i}"><img class="pic" alt="${e.type}" src="${THUMB[e.id]||''}"><div class="tag">${e.type}</div><h3>${e.name}</h3><p>${e.blurb}</p><div class="stat"><span>Speed</span><i style="--w:${e.sp}%"></i></div><div class="stat"><span>Power</span><i style="--w:${e.pw}%"></i></div></button>`).join('')}</div>`}
  else if(step===2){const E=ENGINES[SEL.eng];h=`<h2>Hook up some carriages <span style="font-size:16px;color:#4a6a8a">(up to ${MAXCARS})</span></h2><div class="strip"><div class="veh"><img alt="${E.name}" src="${THUMB[E.id]||''}">${E.name}</div>${SEL.cars.map((c,i)=>`<div class="veh"><img alt="${CARS.find(x=>x.id===c).name}" src="${THUMB[c+'|'+E.id]||''}"><button class="x" data-rm="${i}" aria-label="Remove">×</button>${CARS.find(x=>x.id===c).name}</div>`).join('')||''}${SEL.cars.length?'':'<div class="empty">Just the engine. Add some carriages below!</div>'}</div>
    <div class="cards">${CARS.map(c=>`<div class="card"><img class="pic" alt="${c.name}" src="${THUMB[c.id+'|'+E.id]||''}"><h3>${c.name}</h3><p>${c.blurb}</p><button class="add" data-add="${c.id}" ${SEL.cars.length>=MAXCARS?'disabled style="opacity:.4"':''}>+ Add</button></div>`).join('')}</div>`}
  else{const ms=missionsFor(L);h=`<h2>Choose a mission in ${L.name}</h2><div class="mlist">${ms.map((m,i)=>`<button class="mrow ${i===SEL.mis?'sel':''}" data-mis="${i}"><div class="num">${i+1}</div><div class="grow"><h3>${m.name}</h3><p>${m.desc}</p></div>${m.kind!=='free'?stars(SAVE[L.id+'|'+m.id]||0):''}</button>`).join('')}</div>`}
  $('#mbody').innerHTML=h;$('#backB').style.visibility=step?'visible':'hidden';$('#nextB').textContent=step<3?'Next':'All aboard!';
  const E=ENGINES[SEL.eng];$('#sumT').textContent=`${L.name} · ${E.name} the ${E.type.toLowerCase()} · ${SEL.cars.length} carriage${SEL.cars.length===1?'':'s'}`}
$('#mbody').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.loc!==undefined){SEL.loc=+d.loc;SEL.mis=0}if(d.eng!==undefined)SEL.eng=+d.eng;if(d.add&&SEL.cars.length<MAXCARS)SEL.cars.push(d.add);if(d.rm!==undefined)SEL.cars.splice(+d.rm,1);if(d.mis!==undefined)SEL.mis=+d.mis;
  const y=$('#mbody').scrollTop;renderMenu();$('#mbody').scrollTop=y;if(d.add){const s=$('.strip');if(s)s.scrollLeft=s.scrollWidth}});
$('#steps').addEventListener('click',e=>{const b=e.target.closest('button');if(b){step=+b.dataset.step;renderMenu();$('#mbody').scrollTop=0}});
$('#backB').addEventListener('click',()=>{if(step>0){step--;renderMenu();$('#mbody').scrollTop=0}});
$('#nextB').addEventListener('click',()=>{AU.init();if(step<3){step++;renderMenu();$('#mbody').scrollTop=0}else startGame()});

function startGame(){$('#loading').classList.remove('hidden');$('#loadMsg').textContent='Laying the tracks…';$('#loadH').textContent=LOCS[SEL.loc].name;try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{});screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}
  setTimeout(()=>{try{const L=LOCS[SEL.loc];ENG=ENGINES[SEL.eng];MISS=missionsFor(L);MIS=MISS[SEL.mis];G=null;
    buildWorld(L,ENG.id,MIS);buildTrain(ENG.id,SEL.cars);const s=L.sky;SUN=nrm3(s.sun);SUNC=sc3(lin(s.sunC),3.1);
    buildDial();buildMini();startMission();CAM.mode=0;CAM.yaw=-.55;CAM.pitch=.22;CAM.dist=Math.max(22,Math.min(40,trainLen*.35));$('#camL').textContent=CAMNAMES[0];
    $('#menu').classList.add('hidden');$('#hud').classList.remove('hidden');$('#loading').classList.add('hidden');running=true;paused=false;resize();setLever(0);
    setTimeout(()=>toast(MIS.kind==='free'?'Push the GO lever up to start!':MIS.desc),300)}catch(err){console.error(err);$('#loadMsg').textContent='Oops, something went wrong: '+err.message}},60)}
function openPause(){paused=true;$('#pauseInfo').textContent=`${LOC.name} · ${MIS.name}`;$('#pauseM').classList.remove('hidden')}
$('#pause').addEventListener('click',openPause);
$('#resB').addEventListener('click',()=>{$('#pauseM').classList.add('hidden');paused=false;AU.init()});
$('#restB').addEventListener('click',()=>{$('#pauseM').classList.add('hidden');restart()});
$('#sndB').addEventListener('click',()=>{AU.set(!AU.on);$('#sndB').textContent='Sound: '+(AU.on?'on':'off')});
$('#qB').addEventListener('click',()=>{quality=(quality+1)%3;try{localStorage.setItem('lr_quality',quality)}catch(e){}$('#qB').textContent='Graphics: '+Q().name;setupShadow();resize()});
$('#qB').textContent='Graphics: '+Q().name;
function toMenu(){running=false;paused=false;['#pauseM','#doneM','#hud'].forEach(s=>$(s).classList.add('hidden'));$('#menu').classList.remove('hidden');step=3;renderMenu()}
function restart(){$('#doneM').classList.add('hidden');SMK.list=[];startMission();paused=false}
$('#menuB').addEventListener('click',()=>{step=0;toMenu();step=0;renderMenu()});
$('#dMenu').addEventListener('click',toMenu);$('#dAgain').addEventListener('click',restart);
$('#dNext').addEventListener('click',()=>{SEL.mis=(SEL.mis+1)%MISS.length;$('#doneM').classList.add('hidden');const sameZone=!!MISS[SEL.mis].zone||!!MIS.zone;MIS=MISS[SEL.mis];if(sameZone){startGame()}else{restart();toast(MIS.desc)}});

/* ---------- thumbnails ---------- */
function makeThumbs(){OUT=0;NC=1;const ow=cv.width,oh=cv.height;cv.width=400;cv.height=250;
  LOC={sky:{top:0x5aa0e6,hor:0xe4f1fb,gnd:0x9aa38a,cloud:0,exp:1.05}};SUN=nrm3([.6,.75,.45]);SUNC=sc3(lin(0xfff4e0),3);TIME=0;
  const gnd=new GB();gnd.cyl(40,40,.2,48,{c:0xb8c4a8,r:.95,at:[0,-.1,0]});for(let z=-14;z<=14;z+=.65)gnd.box(2.6,.13,.26,{c:0x5a4a3c,r:.9,mode:2,at:[0,.0,z]});for(const x of[-.7175,.7175])gnd.box(.08,.14,30,{c:0x8a8f96,r:.3,m:.9,at:[x,.07,0]});
  gnd.box(.01,.01,.01,{c:0});const gm=gnd.mesh({cast:false});const shot=(veh,key)=>{veh=finishV(veh);const L=veh.len;const eye=[L*.62+4,L*.2+2.6,L*.5+3];const tgt=[0,1.9,0];camEye=eye;const V=lookAt(eye,tgt,[0,1,0]);fovy=.62;VP=m4mul(persp(fovy,1.6,.5,500),V);
    camF=nrm3(sub3(tgt,eye));camR=nrm3(cross3(camF,[0,1,0]));camU=cross3(camR,camF);const M0=m4R([1,0,0,0,1,0,0,0,1],[0,.12,0]);veh.M=M0;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,400,250);gl.clearColor(.85,.92,.98,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PS.p);globals(PS);const t=Math.tan(fovy/2);gl.uniform3fv(PS.u.uCF,camF);gl.uniform3fv(PS.u.uCR,sc3(camR,t*1.6));gl.uniform3fv(PS.u.uCU,sc3(camU,t));gl.uniform1f(PS.u.uCloud,0);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(FSVAO);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,SH[1].tex);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,SH[1].tex);gl.activeTexture(gl.TEXTURE0);gl.useProgram(PL.p);globals(PL,[I4,I4]);gl.enable(gl.CULL_FACE);drawM(PL,gm,I4);drawM(PL,veh.body,M0);if(veh.dec)drawM(PL,veh.dec,M0);for(const p of veh.parts){drawM(PL,p.m,partMatrix(veh,p))}
    if(veh.glass){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);drawM(PL,veh.glass,M0);gl.disable(gl.BLEND)}THUMB[key]=cv.toDataURL('image/jpeg',.85)};
  for(const e of ENGINES){const v=buildEngineV(e.id);shot(v,e.id);for(const c of CARS)shot(buildCar(c.id,e.id),c.id+'|'+e.id)}
  freeRL(RL);RL={b:[],v:[],t:[]};cv.width=ow;cv.height=oh;LOC=null}

/* ---------- boot ---------- */
async function boot(){try{await Promise.race([document.fonts.load('700 40px Fredoka'),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  try{makeThumbs()}catch(e){console.error(e)}
  $('#loading').classList.add('hidden');$('#menu').classList.remove('hidden');renderMenu();requestAnimationFrame(frame)}
window.__LR={CAM,SEL,startGame:()=>startGame(),get G(){return G},set cam(m){CAM.mode=m;CAM.snap=true;CAM.ts=null},setThr:v=>setLever(v),get running(){return running},toMenu,get STN(){return STN},get TR(){return TR},teleport:s=>{G.s=s;placeTrain();CAM.snap=true}};
boot();
