'use strict';
/* ---------- game state ---------- */
let TRAIN=[],ENG=null,G=null,running=false,paused=false,trainLen=0,TUN=0;
const CAM={mode:0,yaw:.55,pitch:.22,dist:24,cy:0,cp:-.12,pos:[0,10,0],tgt:[0,0,0],ts:null,snap:true};
function buildTrain(job){TRAIN=[];const id=job.eng,el=id==='electric';const e=finishV(el?waratahCar(true,false):buildEngineV(id));e.isEng=true;TRAIN.push(e);if(id==='bigboy')TRAIN.push(finishV(buildBigBoyTender()));if(id==='steam')TRAIN.push(finishV(buildTender()));if(id==='ea')TRAIN.push(finishV(buildEA(true)));if(id==='qj')TRAIN.push(finishV(buildQJTender()));if(id==='hudson')TRAIN.push(finishV(buildHudsonTender()));
  let ci=0;for(const c of consist(job,ENGINES.find(e=>e.id===id)))TRAIN.push(finishV(buildCar(c,id,c==='coach'?ci++:0)));if(el)TRAIN.push(finishV(flipV(waratahCar(true,false))));if(id==='shinkansen')TRAIN.push(finishV(flipV(shinkansenCar(true,false))));if(id==='zero')TRAIN.push(finishV(flipV(zeroCar(true,false))));if(id==='hst')TRAIN.push(finishV(flipV(hstPowerCar())));if(id==='re460')TRAIN.push(finishV(flipV(ewCoach(0,true))));
  trainLen=TRAIN.reduce((a,v)=>a+v.len,0)+(TRAIN.length-1)*.5}
function vehMatrix(sf,sr){const pf=trackAt(sf),pr=trackAt(sr);const Z=nrm3(sub3(pf,pr)),X=nrm3(cross3([0,1,0],Z)),Y=cross3(Z,X);const m=lerp3(pf,pr,.5);return m4R(basis(X,Y,Z),[m[0],m[1]+.12,m[2]])}
/* the train runs toward +s when G.dir=1 and toward -s when G.dir=-1; G.s is always the front of the engine */
function placeTrain(){const d=G.dir,T=J.turn;let off=0;TRAIN.forEach((v,k)=>{if(T&&k===T.n)off+=T.gap||0;const c=G.s-d*(off+v.len/2);v.M=vehMatrix(c+d*v.bh,c-d*v.bh);v.sc=c;off+=v.len+.5});
  if(T)for(let k=0;k<T.n;k++)TRAIN[k].M=rotAbout(TRAIN[k].M,T.tt.C,T.tt.ang)}
function rotAbout(M,C,a){const E=eul([0,a,0]),o=new Float32Array(M);const rv=(x,y,z)=>[E[0]*x+E[3]*y+E[6]*z,E[1]*x+E[4]*y+E[7]*z,E[2]*x+E[5]*y+E[8]*z];
  for(let k=0;k<3;k++){const r=rv(M[k*4],M[k*4+1],M[k*4+2]);o[k*4]=r[0];o[k*4+1]=r[1];o[k*4+2]=r[2]}const t=rv(M[12]-C[0],M[13]-C[1],M[14]-C[2]);o[12]=C[0]+t[0];o[13]=C[1]+t[1];o[14]=C[2]+t[2];return o}

/* ---------- physics ---------- */
function autoDrive(dt){const A=G.auto,it=A.list[0];if(!it){G.auto=null;G.v=0;A.done();return}
  const rem=(it.front-G.s)*G.dir;if(Math.abs(rem)<.15&&Math.abs(G.v)<.35){G.s=it.front;G.v=0;it.t=(it.t||0)+dt;if(it.onPause)it.onPause(dt);if(it.t>=it.pause)A.list.shift();return}
  const want=Math.sign(rem)*Math.min(3,Math.sqrt(2*.45*Math.abs(rem)));G.v+=clamp(want-G.v,-1.5*dt,1.5*dt)}
function physics(dt){const E=ENG,n=TRAIN.length-1;G.brk=G.brkHold?Math.min(1,G.brk+dt*3):Math.max(0,G.brk-dt*4);
  if(G.auto)autoDrive(dt);
  else{/* the lever sets a target speed: the train speeds up to it, or eases back down when you pull the lever back */
    const av=Math.abs(G.v);const thr=G.lock?0:G.thr;const tgt=thr*E.vmax,sv=G.v*G.gear;let a=0;
    let dec=G.brk*E.brk/(1+.03*n)+(G.lock?3:0);
    if(thr>0&&sv<tgt-.1)a=E.acc/(1+.09*n)*Math.max(.2,1-(av/E.vmax)**2)*(.35+.65*thr)*G.gear;
    else if(sv>tgt+.1||thr===0)dec+=.045+.00022*av*av+Math.min(.9,.3+.03*Math.max(0,sv-tgt));
    let v=G.v+a*dt;if(v!==0){const s=Math.sign(v);const v2=v-s*dec*dt;v=Math.sign(v2)!==s?0:v2}G.v=v}
  G.s+=G.v*G.dir*dt;G.dist+=Math.abs(G.v*dt);
  if(TR.closed)G.s=mod(G.s,TR.L);
  else{const lo=.3,hi=TR.L-.3,back=G.s-G.dir*trainLen;let fix=0;
    if(G.dir>0){if(G.s>hi)fix=hi-G.s;else if(back<lo)fix=lo-back}else{if(G.s<lo)fix=lo-G.s;else if(back>hi)fix=hi-back}
    if(fix){G.s+=fix;if(Math.abs(G.v)>1.5){AU.bump(Math.abs(G.v));toast('Bump! That\'s the end of the line')}G.v=0}}
  placeTrain();
  for(const veh of TRAIN)for(const p of veh.parts)if(p.kind==='wheel'){p.a=(p.a||0)+G.v*dt/p.r}
  TRAIN[0].wa+=G.v*dt/(TRAIN[0].rod?TRAIN[0].rod.wy:.82)}

/* ---------- smoke and particles ---------- */
const SMK={N:160,list:[],buf:null,vao:null,data:null};
function initSmoke(){SMK.data=new Float32Array(SMK.N*8);const vao=gl.createVertexArray();gl.bindVertexArray(vao);const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2,0,2,3]),gl.STATIC_DRAW);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,SMK.data,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.FLOAT,false,32,0);gl.vertexAttribDivisor(5,1);gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,4,gl.FLOAT,false,32,16);gl.vertexAttribDivisor(6,1);
  gl.bindVertexArray(null);SMK.vao=vao;SMK.buf=b}
function smokeUpdate(dt){const e=TRAIN[0];if(e.smoke&&G&&!J.turn){const rate=e.kind==='steam'?5+G.thr*22+Math.abs(G.v)*.6:(1.5+G.thr*12);G.smokeT+=dt*rate;
    while(G.smokeT>1){G.smokeT--;if(SMK.list.length>=SMK.N)SMK.list.shift();const p=xf(e.M,e.smoke);const fw=xd(e.M,[0,0,1]);const st=e.kind==='steam';
      SMK.list.push({p:add3(p,[(Math.random()-.5)*.3,0,(Math.random()-.5)*.3]),v:add3([ (Math.random()-.5)*.8,(st?3.2:2)+Math.random()*1.5+G.thr*2,(Math.random()-.5)*.8],sc3(fw,G.v*.25)),age:0,life:st?3.2+Math.random():1.8,s0:st?.7:.35,s1:st?6.5:2.6,sh:st?(.92-G.thr*.35):.22,a:st?.55:.35,sd:Math.random(),g:0,tint:0})}}
  for(const q of SMK.list){q.age+=dt;if(q.g){q.v[1]-=q.g*dt}else{q.v[1]*=1-dt*.35;q.v[0]=q.v[0]*(1-dt*.5)+.6*dt;q.v[2]*=1-dt*.5}q.p=add3(q.p,sc3(q.v,dt))}
  SMK.list=SMK.list.filter(q=>q.age<q.life)}

/* ---------- camera ---------- */
let VP,PLN,camF,camR,camU,camEye,fovy=.95,near=.3;
function inTunnel(){return inFlag(G.s,F_TUN)&&inFlag(G.s+G.dir*15,F_TUN)}
function updateCam(dt){const e=TRAIN[0],M=e.M;const ep=[M[12],M[13],M[14]],Z=[M[8],M[9],M[10]],Y=[M[4],M[5],M[6]];let eye,tgt,up=[0,1,0];
  const tun=CAM.mode!==1&&!J.turn&&inTunnel();if(tun!==CAM.tun){CAM.tun=tun;CAM.snap=true;CAM.ts=null}
  if(tun){const a=trackAt(G.s+G.dir*15);const want=[a[0],a[1]+3.1,a[2]];const k=CAM.snap?1:1-Math.exp(-dt*5);CAM.pos=lerp3(CAM.pos,want,k);eye=CAM.pos;tgt=add3(ep,sc3(Z,-6));tgt[1]+=1.6;fovy=1.0;near=.3}
  else if(CAM.mode===0){const h=Math.atan2(Z[0],Z[2]);const yaw=h+PI+CAM.yaw;const cp=Math.cos(CAM.pitch);tgt=add3(ep,[0,2.4,0]);const want=add3(tgt,[Math.sin(yaw)*cp*CAM.dist,Math.sin(CAM.pitch)*CAM.dist,Math.cos(yaw)*cp*CAM.dist]);
    want[1]=Math.max(want[1],heightAt(want[0],want[2])+1.3);const k=CAM.snap?1:1-Math.exp(-dt*7);CAM.pos=lerp3(CAM.pos,want,k);eye=CAM.pos;fovy=.95;near=.3}
  else if(CAM.mode===1){eye=xf(M,e.cab);const sw=Math.sin(G.t*7.3)*.006*Math.min(1,Math.abs(G.v)/15);eye[1]+=sw;const cpp=Math.cos(CAM.cp);const d=xd(M,[Math.sin(CAM.cy)*cpp,Math.sin(CAM.cp),Math.cos(CAM.cy)*cpp]);tgt=add3(eye,d);up=Y;fovy=1.12;near=.05}
  else{const dir=G.dir*(G.v<-.2?-1:1);const pick=k=>{let s=G.s+dir*k;if(!TR.closed)s=clamp(s,20,TR.L-20);let tries=0;while(inFlag(s,F_TUN|F_TT)&&tries++<40)s+=dir*20;return s};
    if(!CAM.ts)CAM.ts={s:pick(140),side:Math.random()<.5?1:-1};let rel=TR.closed?mod(CAM.ts.s-G.s+TR.L/2,TR.L)-TR.L/2:CAM.ts.s-G.s;rel*=dir;
    if(rel<-trainLen-60||rel>420){CAM.ts={s:pick(130+Math.random()*60),side:-CAM.ts.side};rel=0}
    let F=frS(CAM.ts.s,CAM.ts.side*10,0);if(inFlag(CAM.ts.s,F_BRIDGE))F=frS(CAM.ts.s,CAM.ts.side*4.5,0);const ty=trackAt(CAM.ts.s)[1],gy=Math.max(heightAt(F.at[0],F.at[2]),ty);eye=[F.at[0],Math.max(gy+1.8,ty+3.2),F.at[2]];
    const mid=TRAIN[Math.min(1,TRAIN.length-1)].M;tgt=lerp3(add3(ep,[0,2,0]),[mid[12],mid[13]+2,mid[14]],.4);fovy=.75;near=.3;CAM.pos=eye.slice()}
  if((tun||CAM.mode===2)&&(CAM.ly||CAM.lp)){const dv=nrm3(sub3(tgt,eye));const yw=Math.atan2(dv[0],dv[2])+CAM.ly,pt=clamp(Math.asin(clamp(dv[1],-1,1))+CAM.lp,-1.2,1.2);tgt=add3(eye,[Math.sin(yw)*Math.cos(pt)*20,Math.sin(pt)*20,Math.cos(yw)*Math.cos(pt)*20])}
  CAM.snap=false;camEye=eye;const asp=cv.width/cv.height;const V=lookAt(eye,tgt,up);const Pm=persp(fovy,asp,near,5000);VP=m4mul(Pm,V);PLN=planes(VP);
  camF=nrm3(sub3(tgt,eye));camR=nrm3(cross3(camF,up));camU=cross3(camR,camF)}

/* ---------- render ---------- */
let SUN=[0,1,0],SUNC=[3,3,3],TIME=0;
let OUT=1,NC=2,FOGB=0,GRASSM=null;
function globals(P,sv){const s=LOC.sky,u=P.u;const f3=(n,v)=>{if(u[n])gl.uniform3fv(u[n],v)},f1=(n,v)=>{if(u[n])gl.uniform1f(u[n],v)},i1=(n,v)=>{if(u[n])gl.uniform1i(u[n],v)},m4=(n,v)=>{if(u[n])gl.uniformMatrix4fv(u[n],false,v)};
  f3('uTop',lin(s.top));f3('uHor',lin(s.hor));f3('uGround',lin(s.gnd));f3('uSunDir',SUN);f3('uSunCol',sc3(SUNC,1-.88*TUN));f3('uCam',camEye);f1('uAmbK',1-.72*TUN);
  f1('uFogD',(s.fog||1/1500)*(1+TUN*6));f1('uFogH',1/170);f1('uFogB',FOGB);f1('uExp',s.exp);f1('uTime',TIME);i1('uOut',OUT);m4('uVP',VP);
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
  for(const v of TRAIN){L.push({m:v.body,M:v.M});if(v.dec)L.push({m:v.dec,M:v.M});
    for(const p of v.parts){if(p.kind==='load'){const k=v.load||0;if(v.kind==='ore'){if(k>.02)L.push({m:p.m,M:m4mul(v.M,m4R([1,0,0,0,1,0,0,0,1],[p.x,p.y-2*(1-k),p.z]))})}else if(k>=1)L.push({m:p.m,M:m4mul(v.M,m4R([1,0,0,0,1,0,0,0,1],[p.x,p.y,p.z]))});continue}
      L.push({m:p.m,M:partMatrix(v,p)})}
    if(v.isEng&&v.inter&&CAM.mode===1)L.push({m:v.inter,M:v.M})}
  for(const a of ANIMS)if(a.draw)a.draw(L);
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
  if(SMK.list.length){const arr=SMK.list.map(q=>[q,Math.hypot(...sub3(q.p,camEye))]).sort((a,b)=>b[1]-a[1]);arr.forEach(([q],k)=>{const f=q.age/q.life;SMK.data.set([q.p[0],q.p[1],q.p[2],lerp(q.s0,q.s1,Math.sqrt(f)),q.a*(1-f)*Math.min(1,q.age*6),q.sh,q.sd,q.tint||0],k*8)});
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

/* ---------- HUD map ---------- */
let miniBase=null;
function buildMini(){const c=document.createElement('canvas');c.width=c.height=236;const x=c.getContext('2d');let mn=[1e9,1e9],mx=[-1e9,-1e9];TR.P.forEach(p=>{mn=[Math.min(mn[0],p[0]),Math.min(mn[1],p[2])];mx=[Math.max(mx[0],p[0]),Math.max(mx[1],p[2])]});
  const sc=196/Math.max(mx[0]-mn[0],mx[1]-mn[1]);const off=[(236-(mx[0]-mn[0])*sc)/2,(236-(mx[1]-mn[1])*sc)/2];miniBase={c,map:p=>[off[0]+(p[0]-mn[0])*sc,off[1]+(p[2]-mn[1])*sc]};
  x.lineWidth=9;x.strokeStyle='#c9d3de';x.lineJoin='round';x.lineCap='round';x.beginPath();TR.P.forEach((p,k)=>{const q=miniBase.map(p);k?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])});if(TR.closed)x.closePath();x.stroke();x.lineWidth=4;x.strokeStyle='#5b6577';x.stroke();
  const zone=(z,col)=>{x.strokeStyle=col;x.lineWidth=9;x.beginPath();for(let s=z.c-z.half;s<=z.c+z.half;s+=6){const q=miniBase.map(trackAt(s));s===z.c-z.half?x.moveTo(q[0],q[1]):x.lineTo(q[0],q[1])}x.stroke()};
  if(SITES.load)zone(SITES.load,'#3cae4a');if(SITES.unload)zone(SITES.unload,'#2f7fd8');
  for(const t of SITES.tt||[]){const q=miniBase.map(t.C);x.beginPath();x.arc(q[0],q[1],7,0,7);x.fillStyle='#1c2433';x.fill();x.lineWidth=2;x.strokeStyle='#fff';x.stroke()}}
function drawMini(){if(!miniBase)return;const c=$('#mini'),x=c.getContext('2d');x.clearRect(0,0,236,236);x.drawImage(miniBase.c,0,0);const tg=JOB.kind!=='freight'?STN[J.next]:null;const r0=STN.length>8?5:8;
  STN.forEach(st=>{const q=miniBase.map(trackAt(st.ps+st.PL/2));const on=st===tg;x.beginPath();x.arc(q[0],q[1],on?r0+4:r0,0,7);x.fillStyle=on?'#ffc93c':'#2f7fd8';x.fill();x.lineWidth=on?3:2;x.strokeStyle='#fff';x.stroke()});
  if(JOB.kind==='freight'&&J.tgt!=null){const q=miniBase.map(trackAt(J.tgt));x.beginPath();x.arc(q[0],q[1],11,0,7);x.lineWidth=4;x.strokeStyle='#ffc93c';x.stroke()}
  const q=miniBase.map(trackAt(G.s-G.dir*trainLen/2));x.beginPath();x.arc(q[0],q[1],10,0,7);x.fillStyle='#e5392b';x.fill();x.lineWidth=4;x.strokeStyle='#fff';x.stroke()}
/* ---------- input ---------- */
const KEYS={};addEventListener('keydown',e=>{if(!G||!running)return;KEYS[e.code]=true;if(e.code==='KeyH')AU.horn();if(e.code==='KeyC')setCam((CAM.mode+1)%3);if(e.code==='KeyR')$('#dirB').click();if(e.code==='Enter'&&J.act)$('#actB').click();if(e.code==='Space'){if(!G.brkHold)AU.brakeApply();G.brkHold=true;e.preventDefault()}});
addEventListener('keyup',e=>{KEYS[e.code]=false;if(e.code==='Space'&&G){if(G.brkHold)AU.brakeRelease();G.brkHold=false}});
function keyInput(dt){if(KEYS.KeyW||KEYS.ArrowUp)setLever(G.thr+dt*.8);if(KEYS.KeyS||KEYS.ArrowDown)setLever(G.thr-dt*.8)}

/* ---------- drag on the scene to look around; pinch to zoom ---------- */
const PTR=new Map();let pinch0=0;
cv.addEventListener('pointerdown',e=>{if(!running||paused)return;PTR.set(e.pointerId,[e.clientX,e.clientY]);pinch0=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!PTR.has(e.pointerId))return;const o=PTR.get(e.pointerId),dx=e.clientX-o[0],dy=e.clientY-o[1];PTR.set(e.pointerId,[e.clientX,e.clientY]);
  if(PTR.size>=2){const[a,b]=[...PTR.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch0)CAM.dist=clamp(CAM.dist*pinch0/Math.max(d,1),8,120);pinch0=d;return}
  if(CAM.mode===1){CAM.cy=clamp(CAM.cy-dx*.005,-2.8,2.8);CAM.cp=clamp(CAM.cp-dy*.004,-.9,.7)}
  else if(CAM.mode===0&&!CAM.tun){CAM.yaw-=dx*.006;CAM.pitch=clamp(CAM.pitch+dy*.004,.02,1.35)}
  else{CAM.ly=(CAM.ly||0)-dx*.005;CAM.lp=clamp((CAM.lp||0)-dy*.004,-.9,.9)}});
for(const t of['pointerup','pointercancel'])cv.addEventListener(t,e=>{PTR.delete(e.pointerId);pinch0=0});
cv.addEventListener('wheel',e=>{CAM.dist=clamp(CAM.dist*(e.deltaY>0?1.1:.9),8,120);e.preventDefault()},{passive:false});
cv.style.touchAction='none';

/* ---------- main loop ---------- */
let last=0;
function simStep(dt){TIME+=dt;keyInput(dt);physics(dt);jobUpdate(dt);if(J.turn)placeTrain();smokeUpdate(dt);updatePeople(dt);for(const a of ANIMS)if(a.update)a.update(dt);
  TUN=lerp(TUN,!J.turn&&inTunnel()?1:0,1-Math.exp(-dt*3))}
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!running)return;
  if(!paused){simStep(dt);AU.update(dt);updHUD()}
  updateCam(dt);render()}

/* ---------- resize ---------- */
function resize(){const pr=Math.min(devicePixelRatio||1,Q().pr);cv.width=Math.round(innerWidth*pr);cv.height=Math.round(innerHeight*pr);if(G)setLever(G.thr)}
addEventListener('resize',resize);resize();
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(running&&!paused)openPause();if(AU.ctx)AU.ctx.suspend()}else if(AU.ctx&&AU.on)AU.ctx.resume()});

/* ---------- menu: pick the train, then the job ---------- */
const SEL={eng:0,job:'logging'};let step=0;const THUMB={};
const STEPS=['Train','Job'];
function jobArt(id){const sky={logging:['#7fb8e8','#dceefa'],country:['#6fb3ee','#d4ebfa'],mining:['#3f82cc','#f1dcc0'],mountain:['#8fb4e0','#e8f0f8'],sydney:['#2f7ad6','#cfe3f5'],shinkansen:['#e8865a','#ffd9b0']}[id];
  let s=`<svg class="pic" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="320" height="200" fill="url(#g${id})"/>`;
  const pines=(xs,y,c)=>xs.map(x=>`<path d="M${x} ${y} l12 -38 l12 38z" fill="${c}"/>`).join('');
  if(id==='logging')s+=`<rect y="130" width="320" height="70" fill="#2b86c7"/><path d="M0 70 L0 176 H190 Q210 150 200 120 L180 70Z" fill="#3e6b2e"/>${pines([0,22,44,66,88,120,148],140,'#1f4a22')}${pines([10,34,58,96,130],168,'#2a5a26')}<rect x="216" y="138" width="90" height="12" rx="3" fill="#5a4a3a"/>${[0,1,2,3,4].map(k=>`<circle cx="${226+k*16}" cy="132" r="7" fill="#a67a4a" stroke="#6b4a2f" stroke-width="2"/>`).join('')}<g stroke="#2f5d8a" stroke-width="5"><line x1="196" y1="176" x2="196" y2="80"/><line x1="196" y1="84" x2="270" y2="110"/></g><line x1="262" y1="108" x2="262" y2="124" stroke="#222" stroke-width="2"/>`;
  if(id==='country')s+=`<circle cx="262" cy="46" r="18" fill="#fff6cf"/><path d="M0 120 Q60 80 130 112 T320 100 V200 H0Z" fill="#7fb547"/><path d="M0 150 Q90 120 180 146 T320 138 V200 H0Z" fill="#4f8a2e"/><rect x="40" y="128" width="70" height="30" fill="#c96a48"/><path d="M34 130 L75 106 L116 130Z" fill="#6b3a2a"/><rect x="30" y="158" width="120" height="8" fill="#b8b2a6"/><rect x="52" y="140" width="10" height="12" fill="#2a3a4a"/><rect x="86" y="140" width="10" height="12" fill="#2a3a4a"/><g fill="#fff"><ellipse cx="220" cy="150" rx="7" ry="5"/><ellipse cx="238" cy="156" rx="7" ry="5"/></g>`;
  if(id==='mining')s+=`<circle cx="70" cy="44" r="18" fill="#fff4d6"/><path d="M0 132 Q80 110 170 126 T320 120 V200 H0Z" fill="#c0643a"/><path d="M180 132 L210 92 L250 92 L280 132Z" fill="#9a4a2a"/><rect x="214" y="70" width="30" height="28" fill="#7a7a7a"/><path d="M218 98 L229 112 L240 98Z" fill="#555"/><g fill="#3d6b2a"><circle cx="40" cy="134" r="10"/><circle cx="120" cy="128" r="8"/></g><rect x="20" y="150" width="60" height="18" fill="#7a3a24"/><rect x="88" y="150" width="60" height="18" fill="#7a3a24"/><path d="M22 150 q28 -12 56 0z M90 150 q28 -12 56 0z" fill="#8a3b1f"/>`;
  if(id==='mountain')s+=`<path d="M0 130 L60 50 L100 100 L160 30 L220 96 L270 56 L320 110 V200 H0Z" fill="#8a93a3"/><path d="M45 70 L60 50 L76 70 L66 66 L58 74Z M144 52 L160 30 L178 54 L166 50 L156 58Z M258 72 L270 56 L284 74 L274 70Z" fill="#fff"/><path d="M0 150 Q100 125 200 145 T320 138 V200 H0Z" fill="#6f9a52"/><rect x="200" y="112" width="56" height="34" fill="#8a5a36"/><path d="M194 114 L228 92 L262 114Z" fill="#5a3a26"/><rect x="210" y="122" width="10" height="10" fill="#ffd98a"/><rect x="236" y="122" width="10" height="10" fill="#ffd98a"/>${pines([20,44,280],168,'#2c5226')}`;
  if(id==='sydney')s+=`<rect y="128" width="320" height="72" fill="#1f6fae"/><path d="M0 128 V96 H40 V128Z M260 128 V100 H320 V128Z" fill="#7b8a96"/><path d="M40 128 Q150 30 260 128" fill="none" stroke="#5a6672" stroke-width="7"/><line x1="40" y1="104" x2="260" y2="104" stroke="#5a6672" stroke-width="5"/>${[70,100,130,160,190,220].map(x=>`<line x1="${x}" y1="${x<150?128-((x-40)*(260-x))/120:128-((x-40)*(260-x))/120}" x2="${x}" y2="104" stroke="#5a6672" stroke-width="2"/>`).join('')}<rect x="24" y="74" width="18" height="54" fill="#c9b48a"/><rect x="258" y="74" width="18" height="54" fill="#c9b48a"/><path d="M120 150 q12 -22 24 0z M138 150 q14 -26 28 0z M158 150 q10 -18 20 0z" fill="#f4efe4"/><rect x="236" y="40" width="14" height="60" fill="#9aa6b2"/><rect x="290" y="30" width="18" height="70" fill="#8a96a2"/>`;
  s+=`<g><rect x="0" y="176" width="320" height="8" fill="#8a8379"/><g fill="#4e4136">${Array.from({length:22},(_,k)=>`<rect x="${k*15}" y="176" width="7" height="8"/>`).join('')}</g><rect x="0" y="176" width="320" height="2" fill="#6b6560"/><rect x="0" y="182" width="320" height="2" fill="#6b6560"/></g></svg>`;return s}
function jobsFor(e){return JOBS.filter(j=>j.cat===e.cat&&!j.godotOnly)}   // the coal line's yard and points are in the Godot game only
function renderMenu(){const E=ENGINES[SEL.eng],js=jobsFor(E);if(!js.find(j=>j.id===SEL.job))SEL.job=js[0].id;const one=js.length===1;
  $('#steps').innerHTML=STEPS.map((s,i)=>`<button class="${i===step?'on':''}" data-step="${i}" ${i&&one?'disabled style="opacity:.45"':''}>${i+1}. ${s}</button>`).join('');let h='';
  if(step===0){h=`<h2>Pick your train</h2><div class="cards">${ENGINES.map((e,i)=>e.cat==='tram'?'':`<button class="card ${i===SEL.eng?'sel':''}" data-eng="${i}"><img class="pic" alt="${e.type}" src="${THUMB[e.id]||''}"><div class="tag">${e.type}</div><h3>${e.name}</h3><p>${e.blurb}</p><div class="stat"><span>Speed</span><i style="--w:${e.sp}%"></i></div><div class="stat"><span>Power</span><i style="--w:${e.pw}%"></i></div></button>`).join('')}</div>`}
  else{h=`<h2>What job shall ${E.name} do today?</h2><div class="cards">${js.map(j=>`<button class="card ${j.id===SEL.job?'sel':''}" data-job="${j.id}">${jobArt(j.id)}<h3>${j.name}</h3><p>${j.blurb}</p></button>`).join('')}</div>`}
  $('#mbody').innerHTML=h;$('#backB').style.visibility=step?'visible':'hidden';$('#nextB').textContent=step===0&&!one?'Next':'All aboard!';
  const J0=JOBS.find(j=>j.id===SEL.job);$('#sumT').textContent=`${E.name} the ${E.type.toLowerCase()} · ${J0.name}`}
$('#mbody').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.eng!==undefined){SEL.eng=+d.eng;SEL.job=jobsFor(ENGINES[SEL.eng])[0].id}if(d.job)SEL.job=d.job;
  const y=$('#mbody').scrollTop;renderMenu();$('#mbody').scrollTop=y});
$('#steps').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled){step=+b.dataset.step;renderMenu();$('#mbody').scrollTop=0}});
$('#backB').addEventListener('click',()=>{if(step>0){step--;renderMenu();$('#mbody').scrollTop=0}});
$('#nextB').addEventListener('click',()=>{AU.init();const one=jobsFor(ENGINES[SEL.eng]).length===1;if(step===0&&!one){step=1;renderMenu();$('#mbody').scrollTop=0}else startGame()});

function startGame(){const J0=JOBS.find(j=>j.id===SEL.job),E0=ENGINES[SEL.eng];const job={...J0,eng:E0&&E0.cat===J0.cat?E0.id:J0.eng};running=false;$('#loading').classList.remove('hidden');$('#loadMsg').textContent='Laying the tracks…';$('#loadH').textContent=job.name;try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{});screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}
  setTimeout(()=>{try{ENG=ENGINES.find(e=>e.id===job.eng);G=null;J={};SMK.list=[];TUN=0;
    buildWorld(job);buildTrain(job);const s=SC.sky;SUN=nrm3(s.sun);SUNC=sc3(lin(s.sunC),3.1);
    applyTheme(ENG.id);startJob(job);buildMini();CAM.mode=0;CAM.yaw=-.55;CAM.pitch=.22;CAM.dist=Math.max(22,Math.min(40,trainLen*.35));CAM.snap=true;CAM.tun=false;setCam(0);
    ['#menu','#pauseM','#doneM','#loading'].forEach(q=>$(q).classList.add('hidden'));$('#hud').classList.remove('hidden');running=true;paused=false;resize();setLever(0);
    setTimeout(()=>toast('Push the lever up to get going!'),2500)}catch(err){console.error(err);$('#loadMsg').textContent='Oops, something went wrong: '+err.message}},60)}
function openPause(){paused=true;$('#pauseInfo').textContent=`${JOB.name} · ${ENG.name}`+(JOB.kind==='freight'?` · ${J.count} load${J.count===1?'':'s'} delivered`:` · ${J.pax} passengers`);$('#pauseM').classList.remove('hidden')}
$('#pause').addEventListener('click',openPause);
$('#resB').addEventListener('click',()=>{$('#pauseM').classList.add('hidden');paused=false;AU.init()});
$('#restB').addEventListener('click',()=>{$('#pauseM').classList.add('hidden');startGame()});
$('#sndB').addEventListener('click',()=>{AU.set(!AU.on);$('#sndB').textContent='Sound: '+(AU.on?'on':'off')});
$('#qB').addEventListener('click',()=>{quality=(quality+1)%3;try{localStorage.setItem('lr_quality',quality)}catch(e){}$('#qB').textContent='Graphics: '+Q().name;setupShadow();resize()});
$('#qB').textContent='Graphics: '+Q().name;
function toMenu(){running=false;paused=false;hideAction();$('#fade').classList.remove('show');['#pauseM','#doneM','#hud'].forEach(s=>$(s).classList.add('hidden'));$('#menu').classList.remove('hidden');step=0;renderMenu()}
$('#menuB').addEventListener('click',toMenu);
$('#dMenu').addEventListener('click',toMenu);$('#dAgain').addEventListener('click',startGame);$('#dNext').addEventListener('click',toMenu);

/* ---------- thumbnails ---------- */
function makeThumbs(){OUT=0;NC=1;const ow=cv.width,oh=cv.height;cv.width=400;cv.height=250;
  TUN=0;LOC={sky:{top:0x5aa0e6,hor:0xe4f1fb,gnd:0x9aa38a,cloud:0,exp:1.05}};SUN=nrm3([.6,.75,.45]);SUNC=sc3(lin(0xfff4e0),3);TIME=0;
  const gnd=new GB();gnd.cyl(40,40,.2,48,{c:0xb8c4a8,r:.95,at:[0,-.1,0]});for(let z=-14;z<=14;z+=.65)gnd.box(2.6,.13,.26,{c:0x5a4a3c,r:.9,mode:2,at:[0,.0,z]});for(const x of[-.7175,.7175])gnd.box(.08,.14,30,{c:0x8a8f96,r:.3,m:.9,at:[x,.07,0]});
  gnd.box(.01,.01,.01,{c:0});const gm=gnd.mesh({cast:false});const shot=(veh,key)=>{veh=finishV(veh);const L=veh.len;const eye=[L*.62+4,L*.2+2.6,L*.5+3];const tgt=[0,1.9,0];camEye=eye;const V=lookAt(eye,tgt,[0,1,0]);fovy=.62;VP=m4mul(persp(fovy,1.6,.5,500),V);
    camF=nrm3(sub3(tgt,eye));camR=nrm3(cross3(camF,[0,1,0]));camU=cross3(camR,camF);const M0=m4R([1,0,0,0,1,0,0,0,1],[0,.12,0]);veh.M=M0;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,400,250);gl.clearColor(.85,.92,.98,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PS.p);globals(PS);const t=Math.tan(fovy/2);gl.uniform3fv(PS.u.uCF,camF);gl.uniform3fv(PS.u.uCR,sc3(camR,t*1.6));gl.uniform3fv(PS.u.uCU,sc3(camU,t));gl.uniform1f(PS.u.uCloud,0);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(FSVAO);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,SH[1].tex);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,SH[1].tex);gl.activeTexture(gl.TEXTURE0);gl.useProgram(PL.p);globals(PL,[I4,I4]);gl.enable(gl.CULL_FACE);drawM(PL,gm,I4);drawM(PL,veh.body,M0);if(veh.dec)drawM(PL,veh.dec,M0);for(const p of veh.parts){drawM(PL,p.m,partMatrix(veh,p))}
    if(veh.glass){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);drawM(PL,veh.glass,M0);gl.disable(gl.BLEND)}THUMB[key]=cv.toDataURL('image/jpeg',.85)};
  for(const e of ENGINES)shot(e.id==='electric'?waratahCar(true,true):buildEngineV(e.id),e.id)
  freeRL(RL);RL={b:[],v:[],t:[]};cv.width=ow;cv.height=oh;LOC=null}

/* ---------- boot ---------- */
async function boot(){try{await Promise.race([document.fonts.load('700 40px Fredoka'),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  try{makeThumbs()}catch(e){console.error(e)}
  $('#loading').classList.add('hidden');$('#menu').classList.remove('hidden');renderMenu();requestAnimationFrame(frame)}
window.__LR={CAM,SEL,startGame:()=>startGame(),get G(){return G},get J(){return J},get JOB(){return JOB},get SITES(){return SITES},get TRAIN(){return TRAIN},set cam(m){setCam(m)},setThr:v=>setLever(v),get running(){return running},toMenu,get STN(){return STN},get TR(){return TR},act:()=>J.act&&$('#actB').click(),sim:sec=>{for(let k=0;k<sec*20;k++)simStep(.05)},teleport:s=>{G.s=s;G.v=0;placeTrain();CAM.snap=true}};
boot();
