'use strict';
const $=s=>document.querySelector(s);
const cv=$('#c');
const gl=cv.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
if(!gl){$('#loadMsg').textContent='Sorry, this device needs WebGL 2 to run the game. Try the latest Chrome.';throw new Error('no webgl2')}
const isTouch=matchMedia('(pointer:coarse)').matches;

/* ---------- maths ---------- */
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mod=(a,n)=>((a%n)+n)%n;
const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], sc3=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nrm3=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function m4mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
function m4R(R,p){return new Float32Array([R[0],R[1],R[2],0,R[3],R[4],R[5],0,R[6],R[7],R[8],0,p[0],p[1],p[2],1])}
const basis=(X,Y,Z)=>[X[0],X[1],X[2],Y[0],Y[1],Y[2],Z[0],Z[1],Z[2]];
const I4=m4R([1,0,0,0,1,0,0,0,1],[0,0,0]);
function eul(r){const[a,b,c]=r;const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),scc=Math.sin(c);
  return[cc*cb,scc*cb,-sb, cc*sb*sa-scc*ca,scc*sb*sa+cc*ca,cb*sa, cc*sb*ca+scc*sa,scc*sb*ca-cc*sa,cb*ca]}
function persp(fy,as,n,f){const t=1/Math.tan(fy/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o}
function ortho(l,r,b,t,n,f){const o=new Float32Array(16);o[0]=2/(r-l);o[5]=2/(t-b);o[10]=-2/(f-n);o[12]=-(r+l)/(r-l);o[13]=-(t+b)/(t-b);o[14]=-(f+n)/(f-n);o[15]=1;return o}
function lookAt(e,c,up){const z=nrm3(sub3(e,c)),x=nrm3(cross3(up,z)),y=cross3(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot3(x,e),-dot3(y,e),-dot3(z,e),1])}
const xf=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const xd=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];
function planes(vp){const r=i=>[vp[i],vp[4+i],vp[8+i],vp[12+i]];const R=[r(0),r(1),r(2),r(3)],out=[];
  for(const[s,q]of[[1,R[0]],[-1,R[0]],[1,R[1]],[-1,R[1]],[1,R[2]],[-1,R[2]]]){const a=[R[3][0]+s*q[0],R[3][1]+s*q[1],R[3][2]+s*q[2],R[3][3]+s*q[3]];const l=Math.hypot(a[0],a[1],a[2]);out.push(a.map(v=>v/l))}return out}
const sphereVis=(pl,c,r)=>{for(const p of pl)if(p[0]*c[0]+p[1]*c[1]+p[2]*c[2]+p[3]<-r)return false;return true};
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash2(x,z,s){let h=(Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1442695041))|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function vnoise(x,z,s){const xi=Math.floor(x),zi=Math.floor(z);let fx=x-xi,fz=z-zi;fx=fx*fx*(3-2*fx);fz=fz*fz*(3-2*fz);const a=hash2(xi,zi,s),b=hash2(xi+1,zi,s),c=hash2(xi,zi+1,s),d=hash2(xi+1,zi+1,s);return a+(b-a)*fx+(c-a)*fz+(a-b-c+d)*fx*fz}
function fbm(x,z,o,s){let t=0,a=1,f=1,n=0;for(let i=0;i<o;i++){t+=a*(vnoise(x*f,z*f,s+i*17)*2-1);n+=a;a*=.5;f*=2.03}return t/n}
const lin=h=>[(h>>16)&255,(h>>8)&255,h&255].map(v=>Math.pow(v/255,2.2));

/* ---------- GL ---------- */
let RL={b:[],v:[],t:[]};
const KEEP=RL;
function freeRL(r){r.b.forEach(b=>gl.deleteBuffer(b));r.v.forEach(v=>gl.deleteVertexArray(v));r.t.forEach(t=>gl.deleteTexture(t));r.b=[];r.v=[];r.t=[]}
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)+'\n'+src.split('\n').map((l,i)=>(i+1)+': '+l).join('\n'));return s}
function prog(vs,fs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const inf=gl.getActiveUniform(p,i);u[inf.name.replace('[0]','')]=gl.getUniformLocation(p,inf.name)}return{p,u}}
const EXT_F=!!gl.getExtension('EXT_color_buffer_float');
const PL=prog(LIT_VS,LIT_FS),PT=prog(LIT_VS,TERR_FS),PG=prog(GRASS_VS,GRASS_FS),PD=prog(DEPTH_VS,DEPTH_FS),PS=prog(SKY_VS,SKY_FS),PW=prog(LIT_VS,WATER_FS),
  PSP=prog(SPR_VS,SPR_FS),PP=prog(PT_VS,PT_FS),PDN=prog(FS_VS,DOWN_FS),PUP=prog(FS_VS,UP_FS),PCO=prog(FS_VS,COMP_FS);
gl.vertexAttrib4f(5,1,0,0,0);gl.vertexAttrib4f(6,0,1,0,0);gl.vertexAttrib4f(7,0,0,1,0);gl.vertexAttrib4f(8,0,0,0,1);gl.vertexAttrib4f(9,1,1,1,1);

/* quality presets: fast / good / best */
const QUAL=[{name:'fast',pr:1,samples:2,casc:1,shs:1024,grass:0,bloom:true},{name:'good',pr:1.5,samples:4,casc:2,shs:1536,grass:1,bloom:true},{name:'best',pr:2,samples:4,casc:2,shs:2048,grass:2,bloom:true}];
let quality=isTouch?1:2;try{const q=localStorage.getItem('lr_quality');if(q!==null)quality=clamp(+q,0,2)}catch(e){}
const Q=()=>QUAL[quality];

/* shadow cascades: [0] near and sharp, [1] wide */
const SH=[0,1].map(()=>({tex:gl.createTexture(),fb:gl.createFramebuffer(),size:0}));
function setupShadow(){for(const c of SH){c.size=Q().shs;gl.bindTexture(gl.TEXTURE_2D,c.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,c.size,c.size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,c.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,c.tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT)}gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
setupShadow();

/* HDR render target (multisampled) + bloom chain */
const POST={w:0,h:0,samples:0,lv:[]};
function colTex(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,EXT_F?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,EXT_F?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function fbFor(t){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f}
function setupPost(w,h){const smp=Math.min(Q().samples,gl.getParameter(gl.MAX_SAMPLES));if(POST.w===w&&POST.h===h&&POST.samples===smp)return;
  if(POST.msFB){gl.deleteFramebuffer(POST.msFB);gl.deleteRenderbuffer(POST.cRB);gl.deleteRenderbuffer(POST.dRB);gl.deleteFramebuffer(POST.resFB);gl.deleteTexture(POST.res);POST.lv.forEach(l=>{gl.deleteTexture(l.t);gl.deleteFramebuffer(l.f)})}
  POST.w=w;POST.h=h;POST.samples=smp;
  POST.msFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,POST.msFB);
  POST.cRB=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,POST.cRB);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,smp,EXT_F?gl.RGBA16F:gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,POST.cRB);
  POST.dRB=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,POST.dRB);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,smp,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,POST.dRB);
  POST.res=colTex(w,h);POST.resFB=fbFor(POST.res);POST.lv=[];let lw=w,lh=h;
  for(let i=0;i<5;i++){lw=Math.max(1,lw>>1);lh=Math.max(1,lh>>1);const t=colTex(lw,lh);POST.lv.push({t,f:fbFor(t),w:lw,h:lh})}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
const FSVAO=gl.createVertexArray();{gl.bindVertexArray(FSVAO);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindVertexArray(null)}
function fsPass(P,fb,w,h){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.useProgram(P.p);gl.bindVertexArray(FSVAO);gl.drawArrays(gl.TRIANGLES,0,3)}

/* textures */
function texParams(o={}){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const wr=o.repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr);
  const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4)}
function makeTex(canvas,o){const t=gl.createTexture();RL.t.push(t);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);texParams(o);return t}
function textTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return makeTex(c)}
/* alpha textures (leaves): bleed colour into transparent pixels so mipmaps don't get dark fringes */
function alphaTex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');draw(x,size);const im=x.getImageData(0,0,size,size),d=im.data;
  let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>128){r+=d[i];g+=d[i+1];b+=d[i+2];n++}n=n||1;for(let i=0;i<d.length;i+=4)if(d[i+3]<8){d[i]=r/n;d[i+1]=g/n;d[i+2]=b/n}
  const t=gl.createTexture();RL.t.push(t);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d.buffer));texParams();return t}
function dataTex(w,h,data){const t=gl.createTexture();RL.t.push(t);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}

function upGeo(g){gl.bindVertexArray(null);const B=(d,tg=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();RL.b.push(b);gl.bindBuffer(tg,b);gl.bufferData(tg,d,gl.STATIC_DRAW);return b};
  const o={p:B(g.p),n:B(g.n),c:B(g.c),m:B(g.m),u:B(g.u),ib:B(g.i,gl.ELEMENT_ARRAY_BUFFER),count:g.i.length,itype:g.i instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
  let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let k=0;k<g.p.length;k+=3)for(let j=0;j<3;j++){mn[j]=Math.min(mn[j],g.p[k+j]);mx[j]=Math.max(mx[j],g.p[k+j])}
  o.c0=lerp3(mn,mx,.5);o.r0=Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2+.01;return o}
function mkMesh(geo,o={}){gl.bindVertexArray(null);const vao=gl.createVertexArray();RL.v.push(vao);gl.bindVertexArray(vao);
  const A=(b,l,s)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0)};
  A(geo.p,0,3);A(geo.n,1,3);A(geo.c,2,3);A(geo.m,3,3);A(geo.u,4,2);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,geo.ib);
  const m=Object.assign({geo,vao,n:0,tint:null,alpha:1,ds:false,detail:0,tex:null,cast:true,c:geo.c0,r:geo.r0,water:false},o);
  if(o.inst){const I=o.inst;const ib=gl.createBuffer();RL.b.push(ib);gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,I.mats,I.dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
    for(let k=0;k<4;k++){gl.enableVertexAttribArray(5+k);gl.vertexAttribPointer(5+k,4,gl.FLOAT,false,64,k*16);gl.vertexAttribDivisor(5+k,1)}
    const cb=gl.createBuffer();RL.b.push(cb);gl.bindBuffer(gl.ARRAY_BUFFER,cb);gl.bufferData(gl.ARRAY_BUFFER,I.cols,gl.STATIC_DRAW);gl.enableVertexAttribArray(9);gl.vertexAttribPointer(9,3,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(9,1);
    m.ibuf=ib;m.n=I.n;
    if(!o.c){let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let k=0;k<I.n;k++)for(let j=0;j<3;j++){const v=I.mats[k*16+12+j];mn[j]=Math.min(mn[j],v);mx[j]=Math.max(mx[j],v)}
      m.c=lerp3(mn,mx,.5);m.r=Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2+geo.r0*2+Math.hypot(...geo.c0)*2}}
  gl.bindVertexArray(null);return m}

/* ---------- geometry primitives ---------- */
function computeNormals(p,idx){const n=new Float32Array(p.length);for(let k=0;k<idx.length;k+=3){const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3;
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz}
  for(let k=0;k<n.length;k+=3){const l=Math.hypot(n[k],n[k+1],n[k+2])||1;n[k]/=l;n[k+1]/=l;n[k+2]/=l}return n}
function boxP(w,h,d){const p=[],n=[],u=[],i=[];const H=[w/2,h/2,d/2];
  const F=[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]];
  for(const[N,U,Vv]of F){const b=p.length/3;for(const[su,sv]of[[-1,-1],[1,-1],[1,1],[-1,1]]){for(let j=0;j<3;j++)p.push((N[j]+U[j]*su+Vv[j]*sv)*H[j]);n.push(...N);u.push((su+1)/2,(sv+1)/2)}i.push(b,b+1,b+2,b,b+2,b+3)}
  return{p,n,u,i}}
function cylP(rb,rt,h,seg=16,caps=true){const p=[],n=[],u=[],i=[];const sl=(rb-rt)/h,l=Math.hypot(1,sl);
  for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,s=Math.sin(a),c=Math.cos(a);p.push(s*rb,-h/2,c*rb,s*rt,h/2,c*rt);n.push(s/l,sl/l,c/l,s/l,sl/l,c/l);u.push(j/seg,0,j/seg,1)}
  for(let j=0;j<seg;j++){const a=j*2,b=a+2;i.push(a,b,a+1,b,b+1,a+1)}
  const cap=(y,r,up)=>{if(r<=0)return;const b=p.length/3;p.push(0,y,0);n.push(0,up,0);u.push(.5,.5);for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2;p.push(Math.sin(a)*r,y,Math.cos(a)*r);n.push(0,up,0);u.push(.5+Math.sin(a)*.5,.5+Math.cos(a)*.5)}
    for(let j=0;j<seg;j++){if(up>0)i.push(b,b+1+j,b+2+j);else i.push(b,b+2+j,b+1+j)}};
  if(caps){cap(h/2,rt,1);cap(-h/2,rb,-1)}return{p,n,u,i}}
function sphP(r,ws=16,hs=12,dispF){const p=[],n=[],u=[],i=[];
  for(let y=0;y<=hs;y++){const ph=y/hs*Math.PI;for(let x=0;x<=ws;x++){const th=x/ws*Math.PI*2;const sx=Math.sin(ph)*Math.sin(th),sy=Math.cos(ph),sz=Math.sin(ph)*Math.cos(th);const k=dispF?dispF(sx,sy,sz):1;p.push(sx*r*k,sy*r*k,sz*r*k);n.push(sx,sy,sz);u.push(x/ws,1-y/hs)}}
  for(let y=0;y<hs;y++)for(let x=0;x<ws;x++){const a=y*(ws+1)+x,b=a+ws+1,c=a+1,d=b+1;i.push(a,b,c,c,b,d)}
  return{p,n:dispF?computeNormals(p,i):n,u,i}}
function torP(R,r,seg=24,ts=8){const p=[],n=[],i=[];for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,dx=Math.sin(a),dz=Math.cos(a);for(let k=0;k<=ts;k++){const b=k/ts*Math.PI*2,cb=Math.cos(b),sb=Math.sin(b);p.push((R+r*cb)*dx,r*sb,(R+r*cb)*dz);n.push(cb*dx,sb,cb*dz)}}
  for(let j=0;j<seg;j++)for(let k=0;k<ts;k++){const a=j*(ts+1)+k,b=(j+1)*(ts+1)+k,c=a+1,d=b+1;i.push(a,b,c,b,d,c)}return{p,n,i}}
/* roof prism: x -.5..5, y 0..1, z -.5..5 */
function roofP(){const p=[],i=[];const q=(a,b,c,d)=>{const s=p.length/3;p.push(...a,...b,...c,...d);i.push(s,s+1,s+2,s,s+2,s+3)};const t=(a,b,c)=>{const s=p.length/3;p.push(...a,...b,...c);i.push(s,s+1,s+2)};
  // every face wound to face outwards (the slopes and underside used to face in, so one renderer culled them)
  q([-.5,0,.5],[0,1,.5],[0,1,-.5],[-.5,0,-.5]);q([.5,0,-.5],[0,1,-.5],[0,1,.5],[.5,0,.5]);t([-.5,0,.5],[.5,0,.5],[0,1,.5]);t([.5,0,-.5],[-.5,0,-.5],[0,1,-.5]);q([-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]);
  return{p,n:computeNormals(p,i),i}}
function loftP(rings,np,colF,capS,capE){const p=[],c=[],m=[],i=[];
  const pt=(rg,j)=>{const th=j/np*2*Math.PI,ct=Math.cos(th),st=Math.sin(th),e=2/(rg.e||5);return[(rg.x||0)+rg.w/2*Math.sign(ct)*Math.pow(Math.abs(ct),e),rg.yc+rg.h/2*Math.sign(st)*Math.pow(Math.abs(st),e),rg.z]};
  const push=(q,rg,k)=>{p.push(...q);const r=colF(q,rg,k);c.push(...r[0]);m.push(r[1],r[2],r[3])};
  rings.forEach((rg,k)=>{for(let j=0;j<np;j++)push(pt(rg,j),rg,k)});
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<np;j++){const a=k*np+j,b=k*np+(j+1)%np,cc=(k+1)*np+j,d=(k+1)*np+(j+1)%np;i.push(a,b,cc,b,d,cc)}
  const cap=(k,front)=>{const rg=rings[k];const b=p.length/3;push([0,rg.yc,rg.z],rg,k);for(let j=0;j<np;j++)push(pt(rg,j),rg,k);for(let j=0;j<np;j++){const x=b+1+j,y=b+1+(j+1)%np;if(front)i.push(b,x,y);else i.push(b,y,x)}};
  if(capS)cap(0,false);if(capE)cap(rings.length-1,true);
  return{p,n:computeNormals(p,i),c,m,i}}

class GB{constructor(){this.P=[];this.N=[];this.C=[];this.M=[];this.U=[];this.I=[]}
  add(pr,o={}){const base=this.P.length/3,R=o.R||(o.rot?eul(o.rot):null),s=o.s,at=o.at||[0,0,0];const c=o.c!==undefined?(Array.isArray(o.c)?o.c:lin(o.c)):[1,1,1];
    const mr=(o.mode||0)*2+Math.min(o.r!==undefined?o.r:.6,.999),mm=o.m||0,me=o.e||0;const n=pr.p.length/3;
    for(let k=0;k<n;k++){let x=pr.p[k*3],y=pr.p[k*3+1],z=pr.p[k*3+2],nx=pr.n[k*3],ny=pr.n[k*3+1],nz=pr.n[k*3+2];
      if(s){x*=s[0];y*=s[1];z*=s[2];nx/=s[0];ny/=s[1];nz/=s[2]}
      if(R){const X=R[0]*x+R[3]*y+R[6]*z,Y=R[1]*x+R[4]*y+R[7]*z,Z=R[2]*x+R[5]*y+R[8]*z;x=X;y=Y;z=Z;const NX=R[0]*nx+R[3]*ny+R[6]*nz,NY=R[1]*nx+R[4]*ny+R[7]*nz,NZ=R[2]*nx+R[5]*ny+R[8]*nz;nx=NX;ny=NY;nz=NZ}
      const l=Math.hypot(nx,ny,nz)||1;this.P.push(x+at[0],y+at[1],z+at[2]);this.N.push(nx/l,ny/l,nz/l);
      if(pr.c)this.C.push(pr.c[k*3],pr.c[k*3+1],pr.c[k*3+2]);else this.C.push(c[0],c[1],c[2]);
      if(pr.m)this.M.push(pr.m[k*3],pr.m[k*3+1],pr.m[k*3+2]);else this.M.push(mr,mm,me);
      this.U.push(pr.u?pr.u[k*2]:0,pr.u?pr.u[k*2+1]:0)}
    for(const ix of pr.i)this.I.push(ix+base);return this}
  box(w,h,d,o){return this.add(boxP(w,h,d),o)}
  cyl(rb,rt,h,seg,o,caps=true){return this.add(cylP(rb,rt,h,seg,caps),o)}
  cz(r,len,o,seg=18){return this.add(cylP(r,r,len,seg),Object.assign({rot:[Math.PI/2,0,0]},o))}
  cx(r,len,o,seg=18){return this.add(cylP(r,r,len,seg),Object.assign({rot:[0,0,Math.PI/2]},o))}
  sph(r,o,ws=16,hs=10){return this.add(sphP(r,ws,hs),o)}
  tube(a,b,r1,r2,o,seg=7){const d=sub3(b,a),L=Math.hypot(...d),Y=nrm3(d);let X=cross3(Y,[0,0,1]);if(Math.hypot(...X)<1e-3)X=cross3(Y,[1,0,0]);X=nrm3(X);const Z=cross3(X,Y);return this.add(cylP(r1,r2,L,seg),Object.assign({},o,{R:basis(X,Y,Z),at:lerp3(a,b,.5)}))}
  seg(a,b,t,o){const d=sub3(b,a),L=Math.hypot(...d),Z=nrm3(d);let X=cross3([0,1,0],Z);if(Math.hypot(...X)<1e-3)X=[1,0,0];X=nrm3(X);const Y=cross3(Z,X);return this.add(boxP(t,t,L),Object.assign({},o,{R:basis(X,Y,Z),at:lerp3(a,b,.5)}))}
  geo(){const big=this.P.length/3>65000;return upGeo({p:new Float32Array(this.P),n:new Float32Array(this.N),c:new Float32Array(this.C),m:new Float32Array(this.M),u:new Float32Array(this.U),i:big?new Uint32Array(this.I):new Uint16Array(this.I)})}
  mesh(o){return mkMesh(this.geo(),o)}
  get empty(){return this.I.length===0}}
