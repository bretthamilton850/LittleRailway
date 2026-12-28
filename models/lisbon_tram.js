'use strict';
/* ---------- Lisbon's Remodelado 543 (line 28E) ----------
   A 1930s wooden-pattern body on a short four-wheel truck of 900 mm gauge, rebuilt in the 1990s: yellow below the waist,
   ivory round varnished windows, a pale canvas roof; three-window ends with one headlight in the middle of the dash, a
   folding door by each end. Made like Melbourne's W8 (mel_trams.js): one loft, patches and pictures laid on it, and one
   end with its left side built once and laid on twice. Only plain lettering: the operator's badge stays off. */
const LT={len:8.4,Wd:2.38,YL:0xecd05e,IV:0xd2cab6,RF:0xb4ae9e,WD:0x7a4320,WA:1.46,HD:2.44,EV:2.66,TOP:3.04,
  w:d=>2.38-.4*Math.pow(Math.max(0,1-d/1.5),2)-.42*Math.pow(Math.max(0,1-d/.2),2.2),top:d=>3.04-.22*Math.pow(Math.max(0,1-d/.8),3),bot:d=>.6};
const LT_ATLAS=()=>{const yl=mtCss(LT.YL),iv=mtCss(LT.IV),wd=mtCss(LT.WD),dk='#0d0b08',W0=.62,W1=LT.EV;
  const pane=(x,a,b,w,h,o={})=>{x.fillStyle=dk;rrect(x,a-3,b-3,w+6,h+6,7);x.fill();x.fillStyle=wd;rrect(x,a,b,w,h,6);x.fill();if(o.drop){mtGlass(x,a+7,b+7,w-14,h*.3-8,3,{warm:1});mtGlass(x,a+7,b+h*.3+4,w-14,h*.7-11,3,{warm:1,seat:o.seat,seatC:'#4a2c14'})}else mtGlass(x,a+7,b+7,w-14,h-14,3,{warm:1});x.fillStyle='rgba(255,190,120,.25)';x.fillRect(a,b,w,2)};
  const num=(x,cx,cy,s,t='543')=>{x.fillStyle='#16130c';mtText(x,t,cx,cy,s,'Carlito, Arial, sans-serif')};
  return atlas({
  /* the end, x -1..1 by y .62..2.66: the yellow dash, the black waist rail, three windows, the ivory above */
  face:[460,470,(x,w,h)=>{const X=v=>(v+1)/2*w,Y=v=>(W1-v)/(W1-W0)*h;x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle=iv;x.fillRect(0,0,w,Y(LT.WA));x.fillStyle='#2a2620';x.fillRect(0,Y(LT.WA)-3,w,6);x.fillStyle='rgba(60,40,10,.45)';x.fillRect(0,Y(LT.HD),w,2);x.fillRect(0,Y(1.38),w,1.5);x.fillRect(0,Y(.78),w,2);
    for(const[a,b]of[[-.88,-.42],[-.36,.36],[.42,.88]])pane(x,X(a),Y(2.38),X(b)-X(a),Y(1.55)-Y(2.38));num(x,X(-.5),Y(1.1),58);x.fillStyle='#16130c';mtText(x,'28E',X(.52),Y(1.1),50,'Carlito, Arial, sans-serif');
    x.strokeStyle='rgba(70,46,8,.4)';x.lineWidth=2;rrect(x,X(-.82),Y(1.36),X(.82)-X(-.82),Y(.82)-Y(1.36),12);x.stroke()}],
  /* the folding door by the platform */
  door:[190,470,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.fillStyle=dk;x.fillRect(8,8,w-16,h-8);for(const s of[0,1]){const a=11+s*(w/2-9),l=w/2-13;x.fillStyle=yl;x.fillRect(a,12,l,h-14);x.fillStyle=wd;x.fillRect(a+7,20,l-14,h*.56);mtGlass(x,a+13,27,l-26,h*.56-14,3,{warm:1});x.strokeStyle='rgba(70,46,8,.55)';x.lineWidth=2;x.strokeRect(a+9,h*.65,l-18,h*.29)}}],
  bay:[190,236,(x,w,h)=>{x.fillStyle=iv;x.fillRect(0,0,w,h);pane(x,14,12,w-28,h-26,{drop:1,seat:1})}],
  /* the yellow side under the windows, with its number */
  side:[1000,150,(x,w,h)=>{x.fillStyle=yl;x.fillRect(0,0,w,h);x.strokeStyle='rgba(70,46,8,.5)';x.lineWidth=2.4;rrect(x,12,12,w-24,h-26,14);x.stroke();x.fillStyle='rgba(70,46,8,.28)';for(let k=1;k<6;k++)x.fillRect(k*w/6,16,1.5,h-34);num(x,w*.5,h*.5,72)}],
  name:[420,56,(x,w,h)=>{x.fillStyle=iv;x.fillRect(0,0,w,h);x.fillStyle='#2a2620';mtText(x,'C  A  R  R  I  S',w/2,h/2,42,'Carlito, Arial, sans-serif')}],
  dest:[420,70,(x,w,h)=>{x.fillStyle='#07080a';x.fillRect(0,0,w,h);x.fillStyle='#f6f2e4';mtText(x,'28  PRAZERES',w/2,h/2,56,'Carlito, "Arial Narrow", Arial, sans-serif',700,.05)}]})};
function buildRemodelado(){const{len,Wd,YL,IV,RF,WA,HD,EV,TOP}=LT,h=len/2,v=newV(len,4.4),zf=h-.05;v.smooth=true;const A=LT_ATLAS();v.atlas=A.tex;
  const ringD=d=>({w:LT.w(d),bot:LT.bot(d),top:LT.top(d),shape:'mtw'}),ringAt=z=>({...ringD(Math.max(0,zf-Math.abs(z))),z});
  const zs=[];for(const d of[0,.015,.04,.08,.13,.2,.3,.45,.65,.9,1.2,1.5])zs.push(zf-d);const Z=[...zs.map(z=>-z),0,...zs.reverse()];
  v.g.add(profLoftP(Z.map(ringAt),64,(q,rg)=>q[1]<rg.bot+.02?[lin(0x26282a),.8,.1,0]:[lin(RF),.8,.02,0],true,true));
  mtBoth(v,(t,front)=>{const g=t.g,F=t.fg,D=t.dc,P=(gb,...a)=>mtPatch(gb,ringAt,1,...a),zc=zf-1.5,zE=zf-.05,DK={c:0x2a2620,r:.5},ST={c:0xb8bcc0,r:.25,m:.8},BK={c:0x24272a,r:.6,m:.2},IR={c:0x3a3d40,r:.6,m:.3};
    /* the paint: yellow, the dark waist rail, ivory, the roof's gutter */
    for(const[a,b,NU]of[[-zc,zc,1],[zc,zE,14],[-zE,-zc,14]]){P(g,.605,WA,a,b,{c:YL,r:.24,m:.08},.006,NU);P(g,WA,EV,a,b,{c:IV,r:.32},.006,NU,5);P(g,WA-.02,WA+.02,a,b,DK,.022,NU,1);P(F,HD+.004,HD+.02,a,b,{c:0x8a7a58,r:.5},.014,NU,1);P(g,EV-.014,EV+.02,a,b,{c:0x7a7466,r:.6},.032,NU,2)}
    /* the side: a door at each end, six drop windows between, the numbered panel, the name over them */
    const zd=zf-1.32,wz=2*(zd-.5)/6;for(const s of[-1,1])P(D,.64,HD+.0,s*zd-.44,s*zd+.44,{R:A.R.door,r:.2,m:.05},.015,8,5);
    for(let k=0;k<6;k++)P(D,WA+.03,HD-.005,-(zd-.5)+k*wz,-(zd-.5)+(k+1)*wz,{R:A.R.bay,r:.18,m:.05},.013,3,2);P(D,.72,1.4,-(zd-.5),zd-.5,{R:A.R.side,r:.25,m:.06},.013,16,3);P(D,HD+.035,EV-.03,-.8,.8,{R:A.R.name,r:.3},.013,1,2);
    for(let k=0;k<=6;k++)F.box(.03,HD-WA-.04,.05,{c:IV,r:.35,at:[mtSide(ringAt(-(zd-.5)+k*wz),2)+.012,(WA+HD)/2,-(zd-.5)+k*wz]});for(let k=0;k<6;k++)F.box(.045,.025,wz-.14,{c:0x6b3a1c,r:.4,at:[mtSide(ringAt(0),1.6)+.012,WA+.07,-(zd-.5)+(k+.5)*wz]});
    for(const s of[-1,1])for(const q of[-.5,.5]){const z=s*zd+q,x=mtSide(ringAt(z),1.6)+.06;g.tube([x,.95,z],[x,2.1,z],.014,.014,{c:0xa88a48,r:.3,m:.8},6);for(const y of[.95,2.1])F.tube([x-.07,y,z],[x,y,z],.01,.01,ST,5)}
    for(const s of[-1,1]){g.box(.26,.045,.84,{c:0x54483a,r:.8,mode:2,at:[mtSide(ringAt(s*zd),.7)-.02,.42,s*zd]});for(const q of[-.36,.36])F.box(.03,.2,.03,{...BK,at:[mtSide(ringAt(s*zd),.7)-.06,.52,s*zd+q]})}
    g.box(.05,.16,2*(zd-.5),{...BK,at:[Wd/2-.04,.55,0]});
    /* the end: the picture, the bumper, the headlight in the middle, marker lamps, the wiper */
    mtFace(D,ringD,zf,1,.62,EV,A.R.face,.09,{r:.2,m:.06},24,30);mtWrap(g,ringD,zf,.5,.64,1.1,.09,{c:0x2c2f32,r:.5,m:.3,t:.1},9);mtWrap(g,ringD,zf,.32,.52,.8,-.06,{...BK,t:.05},8);mtWrap(g,ringD,zf,EV-.01,EV+.03,1.4,.035,{c:0x7a7466,r:.6,t:.05},10);mtWrap(g,ringD,zf,WA-.02,WA+.02,1.4,.03,{...DK,t:.03},10);
    g.cz(.165,.14,{c:YL,r:.3,at:[0,1.12,zf+.06]},22);mtLamp(g,F,[0,1.12,zf+.13],.135,0xfffae6,front?.8:.12);if(front)t.lamps.push([0,1.12,zf+.18,.13]);
    for(const x of[-.74,.74])mtLamp(g,F,[x,.9,zf-mtDepth(ringD,Math.abs(x),.9)+.02],.05,front?0xfff3d8:0xff2414,front?.35:1);for(const x of[-.74,.74])mtLamp(g,F,[x,1.3,zf-mtDepth(ringD,Math.abs(x),1.3)+.02],.036,0xffa41c,.3);
    g.cz(.02,.05,{c:0x1b1d1f,r:.5,at:[0,2.42,zf+.03]},8);g.tube([0,2.42,zf+.045],[.2,1.95,zf+.035],.008,.008,{c:0x1b1d1f,r:.5},5);F.box(.016,.46,.014,{c:0x101112,r:.7,rot:[0,0,.12],at:[.2,1.92,zf+.026]});
    for(const x of[-.39,.39])F.box(.03,.84,.03,{c:IV,r:.35,at:[x,1.965,zf-mtDepth(ringD,Math.abs(x),1.96)+.02]});for(const s of[-1,1])mtMirror(g,s*mtSide(ringD(.35),2.1),2.1,zf-.35,s,.28);
    /* the lifeguard hung under the end, the coupling pocket */
    for(let k=0;k<4;k++)g.box(1.5,.03,.05,{c:0x6a5236,r:.85,mode:2,at:[0,.17,zf-.55+k*.13]});for(const x of[-.7,-.23,.23,.7]){g.box(.03,.03,.55,{...BK,at:[x,.14,zf-.36]});g.tube([x,.17,zf-.12],[x,.5,zf-.08],.013,.013,BK,5)}for(let k=0;k<3;k++)F.box(1.45,.016,.016,{...BK,at:[0,.24+k*.08,zf-.1]});g.box(.26,.12,.2,{...BK,at:[0,.42,zf+.02]});
    /* the destination box over the windscreen, the roof's boards and ventilators */
    g.add(loftP([{z:zf-.6,w:1.02,h:.2,yc:2.92,e:6},{z:zf-.5,w:1.12,h:.3,yc:2.92,e:7},{z:zf-.04,w:1.12,h:.3,yc:2.92,e:7},{z:zf-.025,w:1.08,h:.27,yc:2.92,e:7}],24,()=>[lin(IV),.3,.04,0],true,true));decal(D,[0,2.92,zf-.018],[1,0,0],[0,1,0],.96,.19,A.R.dest,{r:.15,e:.35});
    for(const x of[.14,.34])g.box(.13,.035,len-3,{c:0x8a8070,r:.9,mode:2,at:[x,TOP+.03,0]});for(const z of[1.3,2.5])g.add(sphP(1,14,8),{c:0x9a9484,r:.75,s:[.15,.09,.19],at:[.66,TOP-.045,z]});
    /* the truck's side frame: a long low bar, axleboxes on leaf springs, the brake gear, the magnetic track brake */
    const X=.86,r=.35;g.box(.09,.13,3.1,{...IR,at:[X,.5,0]});for(const s of[-1,1]){const z=s*.99;g.box(.15,.26,.26,{c:0x4a4e52,r:.55,m:.35,at:[X,r,z]});g.cx(.08,.06,{c:0x8b9094,r:.35,m:.7,at:[X+.09,r,z]},12);for(let k=0;k<4;k++)F.box(.07,.022,.72-k*.15,{c:0x5d6266,r:.45,m:.5,at:[X+.03,.57-k*.024,z]});for(const q of[-.34,.34])g.tube([X,.5,z+q],[X,.62,z+q],.02,.02,IR,6);F.box(.08,.22,.1,{c:0x2a2520,r:.85,at:[.45,r,z-s*(r+.07)]});F.box(.02,.05,.7,{...ST,at:[X,.43,z*1.5]})}g.box(.1,.09,1.0,{c:0x5a5148,r:.6,m:.4,at:[.45,.08,0]});
    g.box(.3,.24,.5,{c:0x33363a,r:.65,at:[.9,.5,2.1]});F.tube([.85,.4,1.7],[.5,.1,1.4],.016,.016,BK,5)});
  const g=v.g,F=v.fg;g.box(1.5,.2,3.2,{c:0x26282a,r:.75,at:[0,.5,0]});for(const s of[-1,1])g.cz(.2,.6,{c:0x33363a,r:.55,m:.35,at:[0,.37,s*.5]},14);
  mtArm(v,-.4,TOP+.02);   // the pantograph
  /* the trolley pole, no longer used here: folded down along the roof onto its hook */
  g.cyl(.12,.12,.12,14,{c:0x55595c,r:.5,m:.5,at:[-.5,TOP+.06,1.7]});g.tube([-.5,TOP+.16,1.7],[-.56,TOP+.24,-3.5],.03,.018,{c:0x6a6e70,r:.5,m:.4},8);g.cx(.05,.04,{c:0x9a8650,r:.35,m:.8,at:[-.56,TOP+.24,-3.56]},10);g.box(.18,.2,.05,{c:0x55595c,r:.5,m:.4,at:[-.55,TOP+.09,-3.1]});for(let k=0;k<2;k++)F.tube([-.4+k*-.2,TOP+.1,1.75],[-.45-k*.1,TOP+.17,1.2],.025,.025,{c:0x9aa0a4,r:.4,m:.6},7);
  const wm=wheelMesh(.35,0,false,false);bbWheels(v,[-.99,.99],wm,.35,.45);v.it.box(Wd-.3,.04,len-.8,{c:0x6b4a2e,r:.7,mode:2,at:[0,.8,0]});v.cab=[0,2.2,h-.95];v.kind='remodelado';return v}
