'use strict';
/* Gameplay for each job.
   freight: load at the camp/mine -> haul -> unload at the dock/port -> turntable -> haul back -> turntable -> load again
   loop:    stop at every station round a loop, passengers step off and new ones board
   metro:   Sydney Central -> Hornsby stopping at every station, then switch to the train back */
let JOB=null;let J={};
const TXT={logs:{load:'Load the logs',unload:'Unload the logs',home:'the logging camp',away:'the dock',slow:'Slow down! The dock is coming up.',slowHome:'Slow down for the camp turntable!',loaded:'All loaded! Take the logs to the dock.',done:'Logs delivered to the barge!',unit:'Loads delivered'},
  ore:{load:'Load the ore',unload:'Unload the ore',home:'the mine',away:'the port',slow:'Slow down! The port is coming up.',slowHome:'Slow down for the mine turntable!',loaded:'Hoppers full! Take the ore to the port.',done:'Ore is on its way to the ship!',unit:'Loads delivered'}};
const wagons=()=>TRAIN.filter(v=>v.kind==='logcar'||v.kind==='ore');
const nTurn=()=>ENG.id==='steam'?2:1;
const isStopped=()=>Math.abs(G.v)<.15&&!G.auto;
function offsetOf(v){let off=0;for(const q of TRAIN){if(q===v)return off+q.len/2;off+=q.len+.5}return 0}
function wagonsOff(){const w=wagons();return(offsetOf(w[0])+offsetOf(w[w.length-1]))/2}
function zoneFront(z){return z.c+G.dir*wagonsOff()}
function wagonsIn(z){return wagons().every(v=>Math.abs(v.sc-z.c)<=z.half-v.len/2+3)}
function onTT(){if(!SITES.tt)return null;return SITES.tt.find(t=>Math.abs(G.s-t.end)<3.5&&G.dir===(t.end>0?1:-1))||null}
function alongside(st){if(TR.closed){const rear=G.s-trainLen;return sDist(st.ps-10,rear)<=st.PL+20-trainLen}const a=Math.min(G.s,G.s-G.dir*trainLen),b=Math.max(G.s,G.s-G.dir*trainLen);return a>=st.ps-10&&b<=st.ps+st.PL+10}
function stFront(st){return G.dir>0?st.ps+st.PL-4:st.ps+4}
function showAction(label,fn){J.act={label,fn};const b=$('#actB');b.textContent=label;b.classList.add('show')}
function hideAction(){J.act=null;$('#actB').classList.remove('show')}
$('#actB').addEventListener('click',()=>{if(!J.act)return;const f=J.act.fn;hideAction();AU.init();f()});
function setObj(text,tgt,slow){J.obj=text;J.tgt=tgt;J.slow=slow||null;J.warned=false;if(G)updHUD(true);showMission(6)}
function fade(text,mid){const f=$('#fade');$('#fadeT').textContent=text;f.classList.add('show');setTimeout(()=>{mid();setTimeout(()=>f.classList.remove('show'),500)},900)}
function remaining(){if(J.tgt==null)return null;return TR.closed?sDist(G.s,J.tgt):(J.tgt-G.s)*G.dir}

/* ---------- start ---------- */
function startJob(job){JOB=job;J={obj:'',tgt:null,count:0,pax:0,phase:'',hint:0,act:null};hideAction();
  G={s:0,v:0,thr:0,brk:0,brkHold:false,gear:1,dir:1,t:0,state:'run',clack:0,chuff:0,smokeT:0,lock:false,auto:null,dist:0};
  if(job.kind==='freight'){J.txt=TXT[job.cargo];G.s=SITES.load.c+wagonsOff();J.phase='toLoad';setObj(`Welcome to ${J.txt.home}! Press "${J.txt.load}" to fill the wagons.`,null)}
  else{const st=STN[0];G.s=st.ps+st.PL-4;J.next=0;J.phase='run';setObj('Passengers are boarding at '+st.name,null)}
  placeTrain();CAM.snap=true;CAM.ts=null;setLever(0);updHUD(true)}

/* ---------- per-frame ---------- */
function jobUpdate(dt){if(!G)return;J.hint-=dt;G.t+=dt;
  const r=remaining();if(J.slow&&!J.warned&&r!=null){const v=Math.abs(G.v),a=ENG.brk/(1+.03*TRAIN.length)*.8,need=v*v/(2*a);if(v>4&&r>0&&r<need*1.25+v*2.5+25){toast(J.slow);J.warned=true;AU.bell();showMission(4)}}
  if(J.turn){const T=J.turn;T.t+=dt;T.gap=Math.min(4,T.t*2);const k=clamp((T.t-1.5)/7,0,1);T.tt.ang=(k*k*(3-2*k))*PI;if(T.t>9&&!T.fading){T.fading=true;fade('The engine runs around to the other end of the train…',()=>finishTurn())}return}
  if(JOB.kind==='freight')freightUpdate(dt);else passengerUpdate(dt)}

/* ---------- freight ---------- */
function freightUpdate(dt){const P=J.phase,T=J.txt;
  if(P==='toLoad'||P==='readyLoad'){const ok=isStopped()&&G.dir===1&&wagonsIn(SITES.load);if(ok&&P==='toLoad'){J.phase='readyLoad';showAction(T.load,startLoad)}else if(!ok&&P==='readyLoad'){J.phase='toLoad';hideAction()}
    else if(!ok&&isStopped()&&J.hint<=0&&G.dir===1&&Math.abs(wagonsCenter()-SITES.load.c)<120&&J.tgt!=null){toast(wagonsCenter()<SITES.load.c?'Drive forward a little more':'Back up a little');J.hint=4}}
  else if(P==='toUnload'||P==='readyUnload'){const ok=isStopped()&&wagonsIn(SITES.unload);if(ok&&P==='toUnload'){J.phase='readyUnload';showAction(T.unload,startUnload)}else if(!ok&&P==='readyUnload'){J.phase='toUnload';hideAction()}
    else if(!ok&&isStopped()&&J.hint<=0&&Math.abs(wagonsCenter()-SITES.unload.c)<120){toast((wagonsCenter()-SITES.unload.c)*G.dir<0?'Drive forward a little more':'Too far! Back up a little');J.hint=4}}
  else if(P==='toTT'||P==='readyTT'){const tt=onTT();if(tt&&P==='toTT'){J.phase='readyTT';showAction('Turn around',()=>startTurn(tt))}else if(!tt&&P==='readyTT'){J.phase='toTT';hideAction()}}}
const wagonsCenter=()=>{const w=wagons();return w.reduce((a,v)=>a+v.sc,0)/w.length};
function startLoad(){J.phase='loading';G.lock=true;setLever(0);setCam(0);CAM.yaw=JOB.cargo==='logs'?-1.2:-.9;CAM.dist=Math.max(CAM.dist,34);
  const done=()=>{G.lock=false;J.phase='toUnload';toast(T().loaded);AU.whistleSoon=1;setObj(`Take the ${JOB.cargo} to ${T().away}`,zoneFront(SITES.unload),T().slow)};
  if(JOB.cargo==='logs'){const C=SITES.loader;const base=C.F().at[1];for(const v of wagons()){C.q({t:'move',s:v.sc}).q({t:'swing',th:PI}).q({t:'hook',y:heightAt(...(()=>{const F=frS(v.sc,-17,0);return[F.at[0],F.at[2]]})())+3.1})
      .q({t:'call',fn:()=>{C.carry=true;AU.burst(300,'lowpass',1,.15,.3)}}).q({t:'hook',y:base+C.Ht-1.5}).q({t:'swing',th:0}).q({t:'hook',y:v.M[13]+1.55+1.4})
      .q({t:'call',fn:()=>{C.carry=false;v.load=1;AU.burst(200,'lowpass',1,.25,.4)}}).q({t:'hook',y:base+C.Ht-1.5})}C.q({t:'move',s:SITES.load.c-40}).q({t:'call',fn:done})}
  else{const list=wagons().map(v=>({front:SITES.load.c+offsetOf(v),pause:2.6,v,onPause(dt){v.load=Math.min(1,v.load+dt/2.3);const c=SITES.chute;for(let k=0;k<2;k++)spawnP([c[0]+(Math.random()-.5)*.8,c[1],c[2]+(Math.random()-.5)*.8],[0,-1,0],{sh:.32,tint:1,s0:.5,s1:.9,life:.9});AU.pour(dt)}}));
    list.sort((a,b)=>a.front-b.front);G.auto={list,done}}}
function startUnload(){J.phase='unloading';G.lock=true;setLever(0);setCam(0);CAM.yaw=JOB.cargo==='logs'?1.3:1.0;CAM.dist=Math.max(CAM.dist,38);
  const done=()=>{G.lock=false;J.count++;J.phase='toTT';toast(T().done);AU.chime();setObj('Drive on to the turntable at the end of the line',G.dir>0?TR.L-.5:.5,null)};
  if(JOB.cargo==='logs'){const C=SITES.crane,B=SITES.barge;const base=C.F().at[1];for(const v of wagons()){C.q({t:'move',s:v.sc}).q({t:'swing',th:0}).q({t:'hook',y:v.M[13]+1.55+1.4})
      .q({t:'call',fn:()=>{C.carry=true;v.load=0}}).q({t:'hook',y:base+C.Ht-1.5}).q({t:'swing',th:PI}).q({t:'hook',y:SC.water+1.4+1.35+Math.floor(B.stacks.length/3)*1.2})
      .q({t:'call',fn:()=>{C.carry=false;B.add(C.s);AU.burst(200,'lowpass',1,.25,.4)}}).q({t:'hook',y:base+C.Ht-1.5})}C.q({t:'swing',th:0}).q({t:'call',fn:done})}
  else{const dp=SITES.dump;const list=wagons().map(v=>({front:SITES.unload.c+offsetOf(v),pause:2.8,v,onPause(dt){v.load=Math.max(0,v.load-dt/2.3);const p=xf(v.M,[0,.8,0]);for(let k=0;k<2;k++)spawnP([p[0]+(Math.random()-.5)*1.5,p[1],p[2]+(Math.random()-.5)*2],[0,-1,0],{sh:.32,tint:1,s0:.5,s1:.9,life:.6});
      SITES.conveyor.run=4;SITES.conveyor.feed+=dt*8;AU.pour(dt)}}));list.sort((a,b)=>a.front-b.front);G.auto={list,done}}}
const T=()=>J.txt;
function startTurn(tt){J.phase='turning';G.lock=true;setLever(0);setCam(0);CAM.yaw=-.9;CAM.pitch=.45;CAM.dist=Math.max(CAM.dist,36);AU.burst(120,'lowpass',1,.2,6,.5);
  J.turn={tt,t:0,n:nTurn(),M0:TRAIN.slice(0,nTurn()).map(v=>v.M.slice())}}
function finishTurn(){const T0=J.turn;const d=G.dir,rear=G.s-d*trainLen;G.dir=-d;G.s=rear-d*2;T0.tt.ang=0;J.turn=null;G.lock=false;G.v=0;placeTrain();CAM.snap=true;
  if(T0.tt.end>0){J.phase='toTT';setObj(`Head back to ${T().home} and drive onto the turntable`,.5,T().slowHome)}
  else{J.phase='toLoad';setObj(`Drive forward and stop with the wagons beside the ${JOB.cargo==='logs'?'log loader':'loading bin'}`,zoneFront(SITES.load),null)}}

/* ---------- passengers ---------- */
function passengerUpdate(dt){const n=STN.length;
  if(J.board){J.board.t+=dt;if(J.board.t>4.5){const st=J.board.st;J.pax+=J.board.nb;J.board=null;G.lock=false;afterStop(st)}return}
  if(J.phase==='switch')return;
  const st=STN[J.next];if(!st)return;
  if(isStopped()&&alongside(st)){J.board={st,t:0,...swapPassengers(st,J.pax>0)};G.lock=true;setLever(0);AU.ding();toast(J.board.na?`${J.board.na} off, ${J.board.nb} on at ${st.name}`:`All aboard at ${st.name}!`);return}
  const past=TR.closed?sDist(st.ps+st.PL,G.s):(G.s-stFront(st))*G.dir;if(Math.abs(G.v)>2&&past>40&&past<400){toast(`Oops, you missed ${st.name}!`);advance()}}
function advance(){const n=STN.length;if(JOB.kind==='metro'){J.next+=G.dir;if(J.next<0||J.next>=n){J.next=clamp(J.next,0,n-1)}}else J.next=(J.next+1)%n;nextObj()}
function nextObj(){const st=STN[J.next];let txt='Next stop: '+st.name;
  if(JOB.id==='mountain')txt=st.name==='Alpine Chalet'?'Take the passengers up into the mountains to Alpine Chalet':'Take everyone back down to Grand Central City';
  if(JOB.kind==='metro'){const end=G.dir>0?STN[n1()]:STN[0];txt=`Next stop: ${st.name}  ·  to ${end.name}`}
  setObj(txt,stFront(st),`Slow down for ${st.name}!`)}
const n1=()=>STN.length-1;
function afterStop(st){if(JOB.kind==='metro'){const last=G.dir>0?n1():0;if(STN.indexOf(st)===last){J.phase='switch';setObj(`End of the line at ${st.name}.`,null);
      showAction(G.dir>0?'Switch to the train back to Central':'Switch to the train to Hornsby',()=>fade(G.dir>0?'Changing to the platform for Central…':'Changing to the platform for Hornsby…',()=>{G.dir=-G.dir;G.s=stFront(st);G.v=0;placeTrain();CAM.snap=true;J.phase='run';J.next=STN.indexOf(st)+G.dir;nextObj();toast('Doors closing, please stand clear')}));return}}
  advance()}
