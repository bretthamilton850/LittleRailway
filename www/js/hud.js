'use strict';
/* Driving HUD: speed gauge (antique / retro / digital), power lever, brake, whistle pull, camera buttons, mission panel.
   The look follows the engine: steam = brass and wood, diesel = 1939 black/chrome/bakelite, electric = modern panel. */
let HT='steam';
const GA=(v,max)=>-135+270*clamp(v/max,0,1.03);
const gpt=(a,r)=>[100+Math.sin(a*PI/180)*r,100-Math.cos(a*PI/180)*r];
function arcD(r,a0,a1){const[x0,y0]=gpt(a0,r),[x1,y1]=gpt(a1,r);return`M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`}
function ticks(max,step,minor,r1,r2,r3,col,w1,w2){let s='';for(let v=0;v<=max+.01;v+=minor){const a=GA(v,max),big=Math.abs(v/step-Math.round(v/step))<.01;const[x0,y0]=gpt(a,r1),[x1,y1]=gpt(a,big?r3:r2);s+=`<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${col}" stroke-width="${big?w1:w2}" stroke-linecap="round"/>`}return s}
function nums(max,step,r,style){let s='';for(let v=0;v<=max+.01;v+=step){const[x,y]=gpt(GA(v,max),r);s+=`<text x="${x.toFixed(1)}" y="${(y+4.5).toFixed(1)}" text-anchor="middle" ${style}>${v}</text>`}return s}

function buildGauge(){const max=ENG.dial,el=$('#gauge'),st=max>180?40:20;
  if(HT==='electric'){el.innerHTML=`<div class="dig"><div class="top"><span>SPEED</span><span id="dgLim">LIMIT ${Math.round(ENG.vmax*3.6)}</span></div>
    <div class="read"><span class="dg"><span class="ghost">888</span><span class="num" id="dgNum">0</span></span><span class="unit">km/h</span></div><div class="bar" id="dgBar">${'<i></i>'.repeat(32)}</div>
    <div class="foot"><span>DIR <b id="dgDir">F</b></span><span>POWER <b id="dgPw">0</b></span><span>BRAKE <b id="dgBr" class="br">0</b></span></div></div>`;return}
  let s='';
  if(HT==='steam'){
    s=`<svg class="dial" viewBox="0 0 200 200"><defs><radialGradient id="gzb" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#fff2c0"/><stop offset=".35" stop-color="#d6a845"/><stop offset=".75" stop-color="#7a561a"/><stop offset="1" stop-color="#c39434"/></radialGradient>
      <radialGradient id="gzf" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#fbf4df"/><stop offset=".75" stop-color="#eedfb6"/><stop offset="1" stop-color="#c9b07a"/></radialGradient></defs>
      <circle cx="100" cy="100" r="98" fill="url(#gzb)"/><circle cx="100" cy="100" r="87" fill="#5e4212"/><circle cx="100" cy="100" r="84" fill="url(#gzf)"/>
      <circle cx="100" cy="100" r="84" fill="none" stroke="#7a5a2a" stroke-opacity=".25" stroke-width="10"/>
      <path d="${arcD(70,GA(ENG.vmax*3.6,max),135)}" stroke="#9a2318" stroke-width="5" fill="none"/>
      ${ticks(max,st,st/4,74,68,62,'#2a1d0e',2.4,1.1)}${nums(max,st,52,'font-family="Georgia,Times New Roman,serif" font-style="italic" font-size="13" fill="#2a1d0e"')}
      <text x="100" y="128" text-anchor="middle" font-family="Georgia,serif" font-size="8" letter-spacing="1.5" fill="#4a3518">KM PER HOUR</text>
      <text x="100" y="72" text-anchor="middle" font-family="Georgia,serif" font-size="7" letter-spacing="1" fill="#6a5030">L·N·E·R</text>
      <rect x="83" y="136" width="34" height="15" rx="2" fill="#1a120a" stroke="#c39434" stroke-width="2"/><text id="gDir" x="100" y="147.5" text-anchor="middle" font-family="Georgia,serif" font-size="10" fill="#f1d48a">FWD</text>
      <g id="ndl"><path d="M100 112 L97.5 100 L99 40 L100 30 L101 40 L102.5 100 Z" fill="#141008"/><circle cx="100" cy="116" r="6" fill="#141008"/></g>
      <circle cx="100" cy="100" r="8" fill="url(#gzb)" stroke="#5e4212" stroke-width="1"/><path d="M40 70 A68 68 0 0 1 120 34" stroke="#fff" stroke-opacity=".35" stroke-width="7" fill="none" stroke-linecap="round"/></svg>`}
  else{
    s=`<svg class="dial" viewBox="0 0 200 200"><defs><linearGradient id="gzc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f8f9"/><stop offset=".45" stop-color="#8e959b"/><stop offset=".55" stop-color="#dde1e4"/><stop offset="1" stop-color="#5d6368"/></linearGradient>
      <radialGradient id="gzk" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#22261f"/><stop offset="1" stop-color="#0b0c0a"/></radialGradient></defs>
      <circle cx="100" cy="100" r="98" fill="url(#gzc)"/><circle cx="100" cy="100" r="86" fill="#2a2d30"/><circle cx="100" cy="100" r="83" fill="url(#gzk)"/>
      <path d="${arcD(76,GA(0,max),GA(100,max))}" stroke="#3ccf6a" stroke-width="4" fill="none"/><path d="${arcD(76,GA(100,max),GA(ENG.vmax*3.6,max))}" stroke="#f2b51b" stroke-width="4" fill="none"/><path d="${arcD(76,GA(ENG.vmax*3.6,max),135)}" stroke="#e5392b" stroke-width="4" fill="none"/>
      ${ticks(max,st,st/2,70,65,60,'#efe6cc',2.6,1.3)}${nums(max,st,49,'font-family="Trebuchet MS,Arial,sans-serif" font-weight="700" font-size="13" fill="#efe6cc"')}
      <text x="100" y="74" text-anchor="middle" font-family="Trebuchet MS,Arial,sans-serif" font-weight="700" font-size="9" letter-spacing="3" fill="#c9a13b">SPEED</text>
      <text x="100" y="130" text-anchor="middle" font-family="Trebuchet MS,Arial,sans-serif" font-size="8" letter-spacing="1" fill="#9aa09a">KM/H</text>
      <circle id="gF" cx="86" cy="146" r="6" fill="#3a3220"/><circle id="gR" cx="114" cy="146" r="6" fill="#3a2020"/><text x="86" y="160" text-anchor="middle" font-size="7" fill="#9aa09a" font-family="Arial">FWD</text><text x="114" y="160" text-anchor="middle" font-size="7" fill="#9aa09a" font-family="Arial">REV</text>
      <g id="ndl"><path d="M100 114 L98.6 100 L99.4 34 L100 28 L100.6 34 L101.4 100 Z" fill="#ff5a1f"/><path d="M99.4 34 L100 28 L100.6 34Z" fill="#fff"/></g>
      <circle cx="100" cy="100" r="9" fill="url(#gzc)"/><path d="M36 64 A72 72 0 0 1 96 28" stroke="#fff" stroke-opacity=".18" stroke-width="9" fill="none" stroke-linecap="round"/></svg>`}
  el.innerHTML=s}
function updGauge(kmh){const max=ENG.dial;
  if(HT==='electric'){const n=$('#dgNum');if(!n)return;n.textContent=Math.round(kmh);const on=Math.round(clamp(kmh/max,0,1)*32);const lim=ENG.vmax*3.6/max*32;$('#dgBar').querySelectorAll('i').forEach((b,k)=>{b.className=k<on?(k>=lim?'on hi':'on'):''});
    $('#dgDir').textContent=G.gear>0?'F':'R';$('#dgPw').textContent=G.thr>0?'P'+Math.round(G.thr*4):'0';$('#dgBr').textContent=G.brk>.05?'B'+Math.max(1,Math.round(G.brk*7)):'0';return}
  const n=$('#ndl');if(n)n.setAttribute('transform',`rotate(${GA(kmh,max).toFixed(2)} 100 100)`);
  if(HT==='steam'){const d=$('#gDir');if(d)d.textContent=G.gear>0?'FWD':'REV'}else{const f=$('#gF'),r=$('#gR');if(f){f.setAttribute('fill',G.gear>0?'#7dff6a':'#2a3a20');r.setAttribute('fill',G.gear<0?'#ff5a3c':'#3a2020')}}}

/* ---------- power lever ---------- */
const LN=()=>HT==='steam'?20:HT==='diesel'?8:4;
function buildLever(){const L=$('#lever'),n=LN();let h='<div class="slot"></div>';
  const marks=HT==='steam'?10:n;for(let k=0;k<=marks;k++)h+=`<div class="tk" data-k="${k}" style="bottom:${0}px"></div>`;
  if(HT==='steam')h+='<div class="cap" style="top:-2px">FULL</div><div class="cap" style="bottom:-1px">SHUT</div>';
  else if(HT==='diesel'){for(let k=0;k<=8;k++)h+=`<div class="tl" data-k="${k}">${k}</div>`;h+='<div class="cap" style="bottom:-1px">THROTTLE</div>'}
  else{['0','P1','P2','P3','P4'].forEach((t,k)=>h+=`<div class="tl" data-k="${k}">${t}</div>`);h+='<div class="cap" style="bottom:-1px">POWER</div>'}
  h+='<div id="lvH"><div class="stem"></div><div class="grip"></div></div>';L.innerHTML=h;layoutLever()}
function layoutLever(){const L=$('#lever');if(!L||!L.clientHeight)return;const H=L.clientHeight,pad=24,marks=HT==='steam'?10:LN();const y=t=>pad+t*(H-2*pad);
  L.querySelectorAll('.tk').forEach(e=>{const t=+e.dataset.k/marks;e.style.bottom=(y(t)-1)+'px';if(HT==='electric')e.classList.toggle('on',G&&G.thr>=t-.001&&t>0)});
  L.querySelectorAll('.tl').forEach(e=>{e.style.bottom='';e.style.top=(H-y(+e.dataset.k/LN()))+'px'});
  const kH=$('#lvH');if(kH)kH.style.bottom=(y(G?G.thr:0)-20)+'px'}
function setLever(v){if(!G)return;const n=LN();const t=Math.round(clamp(v,0,1)*n)/n;if(t!==G.thr&&running)AU.notch();G.thr=t;layoutLever()}
{const lv=$('#lever');let id=null;const upd=e=>{const r=lv.getBoundingClientRect();const pad=24;setLever((r.bottom-pad-e.clientY)/(r.height-2*pad))};
  lv.addEventListener('pointerdown',e=>{id=e.pointerId;lv.setPointerCapture(id);upd(e);AU.init()});lv.addEventListener('pointermove',e=>{if(e.pointerId===id)upd(e)});
  lv.addEventListener('pointerup',()=>id=null);lv.addEventListener('pointercancel',()=>id=null)}

/* ---------- brake button ---------- */
function buildBrake(){const b=$('#brake');let s;
  if(HT==='steam')s=`<svg viewBox="0 0 100 100"><defs><radialGradient id="bzb" cx="35%" cy="30%"><stop offset="0" stop-color="#fbe29a"/><stop offset=".6" stop-color="#b8892e"/><stop offset="1" stop-color="#6e4c14"/></radialGradient></defs>
    <circle cx="50" cy="50" r="48" fill="#2b1a0e"/><circle cx="50" cy="50" r="40" fill="none" stroke="url(#bzb)" stroke-width="9"/>${[0,72,144,216,288].map(a=>`<line x1="50" y1="50" x2="${50+Math.sin(a*PI/180)*38}" y2="${50-Math.cos(a*PI/180)*38}" stroke="url(#bzb)" stroke-width="6" stroke-linecap="round"/>`).join('')}
    <circle cx="50" cy="50" r="17" fill="url(#bzb)" stroke="#5e4212"/><text x="50" y="54" text-anchor="middle" font-family="Georgia,serif" font-size="10" font-weight="700" fill="#2a1d0e">BRAKE</text></svg>`;
  else if(HT==='diesel')s=`<svg viewBox="0 0 100 100"><defs><radialGradient id="bzr" cx="38%" cy="30%"><stop offset="0" stop-color="#ff9a80"/><stop offset=".55" stop-color="#c4210f"/><stop offset="1" stop-color="#5a0b05"/></radialGradient><linearGradient id="bzc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f8f9"/><stop offset=".5" stop-color="#8e959b"/><stop offset="1" stop-color="#e4e7ea"/></linearGradient></defs>
    <circle cx="50" cy="50" r="48" fill="url(#bzc)"/><circle cx="50" cy="50" r="40" fill="#1a1a1a"/><circle cx="50" cy="48" r="35" fill="url(#bzr)"/><text x="50" y="54" text-anchor="middle" font-family="Trebuchet MS,Arial,sans-serif" font-size="15" font-weight="700" fill="#f4e7c9" letter-spacing="1">BRAKE</text></svg>`;
  else s=`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#2a3138"/><circle cx="50" cy="50" r="40" fill="none" stroke="#ff4a3a" stroke-width="5" style="filter:drop-shadow(0 0 4px #ff4a3a)"/><circle cx="50" cy="50" r="34" fill="#1b2026"/>
    <text x="50" y="55" text-anchor="middle" font-family="Fredoka,Arial,sans-serif" font-size="15" font-weight="600" fill="#fff" letter-spacing="1">BRAKE</text></svg>`;
  b.innerHTML=s}
{const b=$('#brake');const on=v=>{if(!G)return;if(v&&!G.brkHold)AU.brakeApply();if(!v&&G.brkHold)AU.brakeRelease();G.brkHold=v;b.classList.toggle('on',v)};
  b.addEventListener('pointerdown',e=>{AU.init();b.setPointerCapture(e.pointerId);on(true);if(G&&G.thr>0)setLever(0)});b.addEventListener('pointerup',()=>on(false));b.addEventListener('pointercancel',()=>on(false));b.addEventListener('contextmenu',e=>e.preventDefault())}

/* ---------- whistle / horn pull handle ---------- */
function buildHorn(){$('#hornL').textContent=HT==='steam'?'WHISTLE':'HORN'}
{const w=$('#hornW'),h=$('#hornH');let id=null,y0=0;const set=d=>{h.style.transform=`translateY(${d}px)`};
  w.addEventListener('pointerdown',e=>{id=e.pointerId;w.setPointerCapture(id);y0=e.clientY;w.classList.add('pull');set(26);AU.init();AU.hornOn()});
  w.addEventListener('pointermove',e=>{if(e.pointerId===id)set(clamp(26+e.clientY-y0,14,44))});
  const up=()=>{if(id===null)return;id=null;w.classList.remove('pull');set(0);AU.hornOff()};w.addEventListener('pointerup',up);w.addEventListener('pointercancel',up)}

/* ---------- cameras, direction, mission panel ---------- */
function setCam(m){CAM.mode=m;CAM.snap=true;CAM.ts=null;CAM.cy=0;CAM.cp=-.12;CAM.ly=0;CAM.lp=0;document.querySelectorAll('#camCol .cb').forEach(b=>b.classList.toggle('on',+b.dataset.cam===m))}
$('#camCol').addEventListener('click',e=>{const b=e.target.closest('.cb');if(b)setCam(+b.dataset.cam)});
$('#dirB').addEventListener('click',()=>{if(!G)return;if(Math.abs(G.v)>.4){toast('Stop the train first!');return}G.gear*=-1;AU.notch();toast(G.gear>0?'Going forwards':'Going backwards');updHUD(true)});
let misTimer=null;function showMission(sec=6){const m=$('#mbox');m.classList.add('show');clearTimeout(misTimer);misTimer=setTimeout(()=>m.classList.remove('show'),sec*1000)}
$('#misB').addEventListener('click',()=>showMission(5));
function applyTheme(id){HT=id;const h=$('#hud');h.classList.remove('t-steam','t-diesel','t-electric');h.classList.add('t-'+id);buildGauge();buildLever();buildBrake();buildHorn();setCam(CAM.mode)}
let hudT=0;
function updHUD(force){const kmh=Math.abs(G.v)*3.6;updGauge(kmh);hudT-=1;if(hudT>0&&!force)return;hudT=6;
  const d=$('#dirB');d.classList.toggle('rev',G.gear<0);$('#dirL').textContent=G.gear>0?'Forward':'Reverse';
  $('#pax').textContent=JOB.kind==='freight'?'Loads delivered: '+J.count:'Passengers: '+J.pax;
  $('#mtitle').textContent=JOB.name;let txt=J.obj||'',dist='';const r=remaining();
  if(J.board)txt='Passengers are getting on and off…';
  else if(J.turn)txt='Round and round goes the turntable!';
  else if(J.act)dist='Here!';
  else if(r!=null){const a=Math.abs(r);dist=a<15?'Here!':a>1000?(a/1000).toFixed(1)+' km':Math.round(a/10)*10+' m';if(r<-15&&JOB.kind!=='loop')dist+=' behind'}
  $('#mtext').textContent=txt;$('#mdist').textContent=dist;drawMini();if(HT==='electric')layoutLever()}
let toastT=null;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),2600)}
addEventListener('resize',()=>{if(G)layoutLever()});

/* ---------- sounds: sustained whistle/horn, brakes, lever notches ---------- */
AU.hornOn=function(){this.init();if(!this.ctx||this.hn||!ENG)return;const c=this.ctx,t=c.currentTime,out=c.createGain();out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(1,t+.07);const nodes=[];
  const osc=(type,f,g,dest,bend)=>{const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f*(bend||1),t);o.frequency.exponentialRampToValueAtTime(f,t+.18);const gn=c.createGain();gn.gain.value=g;o.connect(gn);gn.connect(dest);o.start(t);nodes.push(o);
    const l=c.createOscillator();l.frequency.value=5+Math.random();const lg=c.createGain();lg.gain.value=f*.004;l.connect(lg);lg.connect(o.frequency);l.start(t);nodes.push(l)};
  if(ENG.id==='steam'){for(const[f,g]of[[587,.07],[740,.05],[880,.04],[1174,.015]])osc('sine',f,g,out,.94);const s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=1.3;const ng=c.createGain();ng.gain.value=.05;s.connect(bp);bp.connect(ng);ng.connect(out);s.start(t);nodes.push(s)}
  else{const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=ENG.id==='diesel'?1500:2400;lp.connect(out);
    if(ENG.id==='diesel'){osc('sawtooth',277,.05,lp,.97);osc('sawtooth',349,.045,lp,.97);osc('sawtooth',415,.035,lp,.97)}else{osc('square',622,.03,lp,1);osc('square',523,.03,lp,1)}}
  out.connect(this.mst);this.hn={out,nodes,t0:t}};
AU.hornOff=function(){const h=this.hn;if(!h)return;this.hn=null;const c=this.ctx,t=Math.max(c.currentTime,h.t0+.35);h.out.gain.setTargetAtTime(0,t,ENG&&ENG.id==='steam'?.09:.05);for(const n of h.nodes)n.stop(t+.6)};
AU.horn=function(){this.hornOn();setTimeout(()=>this.hornOff(),900)};
AU.notch=function(){if(!this.ctx)return;this.burst(2800,'bandpass',5,.05,.05,.001);this.tone([180],'sine',.04,.02,.002,.05)};
AU.brakeApply=function(){if(!this.ctx||!ENG)return;if(ENG.id==='steam')this.burst(650,'bandpass',.8,.09,.8,.05);else this.burst(3000,'highpass',.7,.08,.5,.01)};
AU.brakeRelease=function(){if(!this.ctx||!ENG)return;if(ENG.id==='steam')this.burst(1100,'bandpass',.6,.06,1.1,.2);else{this.burst(2200,'highpass',.7,.13,1.5,.02);this.burst(5000,'highpass',.7,.05,.8,.01)}};
AU.brakeUpdate=function(dt){if(!this.ctx||!G)return;const c=this.ctx,t=c.currentTime;
  if(!this.bk){const fr=this.loopN(240,'lowpass',0);const o=c.createOscillator();o.type='sine';o.frequency.value=3000;const o2=c.createOscillator();o2.type='triangle';o2.frequency.value=4400;
    const sg=c.createGain();sg.gain.value=0;o.connect(sg);o2.connect(sg);const s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=3200;bp.Q.value=8;s.connect(bp);bp.connect(sg);sg.connect(this.mst);o.start();o2.start();s.start();this.bk={fr,sg,o,o2,pv:0}}
  const B=this.bk,v=Math.abs(G.v),b=G.brk;
  B.fr.gain.setTargetAtTime(b*Math.min(1,v/12)*.2,t,.1);
  const sq=v>.2?Math.exp(-(((v-2.2)/2.0)**2))*b*(.6+.4*Math.sin(t*2.3+Math.sin(t*5.1))):0;B.sg.gain.setTargetAtTime(sq*.05,t,.08);
  B.o.frequency.setTargetAtTime(2800+380*Math.sin(t*1.7)+v*60,t,.05);B.o2.frequency.setTargetAtTime(4300+500*Math.sin(t*1.3),t,.05);
  if(B.pv>.35&&v<.05&&b>.2){this.tone([52],'sine',.18,.05,.005,.3);this.burst(160,'lowpass',1,.12,.35,.005)}B.pv=v};
{const _u=AU.update.bind(AU);AU.update=function(dt){_u(dt);this.brakeUpdate(dt)}}

AU.bump=function(v){if(!this.ctx)return;this.burst(140,'lowpass',1,Math.min(.45,v*.06),.6,.003);this.burst(2400,'bandpass',3,Math.min(.15,v*.02),.25,.002)};
AU.pour=function(dt){if(!this.ctx)return;this._pt=(this._pt||0)-dt;if(this._pt<=0){this._pt=.16+Math.random()*.1;this.burst(380+Math.random()*200,'lowpass',.8,.07,.35,.01)}};
