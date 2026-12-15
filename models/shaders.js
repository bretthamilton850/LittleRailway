'use strict';
/* All GLSL for Little Railway. Lighting is linear HDR; post.js-style tone mapping happens in the composite pass
   (or inline when uOut==0, e.g. thumbnails or devices without float render targets). */
const HDR = '#version 300 es\nprecision highp float;precision highp int;\n';

const COMMON = `
uniform vec3 uTop,uHor,uGround,uSunDir,uSunCol,uCam;
uniform float uFogD,uFogH,uFogB,uExp,uTime,uAmbK;
uniform int uOut;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec2 hash22(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fb3(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.3+vn(p*4.07+3.3)*.2;}
vec3 skyCol(vec3 d,float sun){
  float y=d.y,yy=max(y,0.),mu=dot(d,uSunDir);
  vec3 c=mix(uHor,uTop,pow(yy,.5));
  c=mix(c,uHor*1.12,exp(-yy*14.)*.55);
  float g=.78,hg=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.0796;
  c+=uSunCol*hg*.05*(1.-yy*.5);
  c+=uSunCol*pow(max(mu,0.),5.)*.05*(1.-yy);
  c=mix(c,uGround*.5+uHor*.3,smoothstep(0.,-.3,y));
  c+=uSunCol*sun*smoothstep(.99945,.99975,mu)*60.;
  return c;}
vec3 fogIt(vec3 c,vec3 w){
  vec3 v=w-uCam;float d=length(v);vec3 rd=v/max(d,1e-3);float b=uFogH;float h0=max(uCam.y-uFogB,0.);
  float k=abs(rd.y*b)<1e-4?d:(1.-exp(-d*rd.y*b))/(rd.y*b);
  float f=1.-exp(-uFogD*exp(-h0*b)*k);
  vec3 fc=skyCol(normalize(vec3(rd.x,abs(rd.y)*.3+.015,rd.z)),0.);
  return mix(c,fc,clamp(f,0.,1.));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec4 outc(vec3 c,float a){if(uOut==1)return vec4(c,a);return vec4(pow(aces(c*uExp),vec3(1./2.2)),a);}
vec3 bumpN(vec3 N,vec3 p,float h){vec3 dx=dFdx(p),dy=dFdy(p);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);
  if(abs(det)<1e-9)return N;vec3 g=sign(det)*(hx*r1+hy*r2);return normalize(abs(det)*N-g);}
`;

const LIGHT = `
uniform highp sampler2DShadow uSh0,uSh1;uniform float uShT0,uShT1;uniform int uNC;
in vec4 vS0,vS1;
float pcf(highp sampler2DShadow s,vec3 p,float t,float b){
  const vec2 o[8]=vec2[8](vec2(-.94,-.40),vec2(.94,-.77),vec2(-.09,-.93),vec2(.34,.29),vec2(-.92,.46),vec2(-.38,.76),vec2(.97,.75),vec2(.44,-.70));
  float r=0.;for(int i=0;i<8;i++)r+=texture(s,vec3(p.xy+o[i]*t*1.4,p.z-b));return r*.125;}
float shadowF(){
  if(uNC>1){vec3 p=vS0.xyz/vS0.w*.5+.5;if(p.x>.03&&p.x<.97&&p.y>.03&&p.y<.97&&p.z<1.)return pcf(uSh0,p,uShT0,.00025);}
  vec3 q=vS1.xyz/vS1.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;
  float e=smoothstep(0.,.06,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));return mix(1.,pcf(uSh1,q,uShT1,.0005),e);}
vec3 shade(vec3 alb,vec3 N,vec3 V,float ro,float me,float em,float shd,float ao){
  vec3 L=uSunDir;float nl=max(dot(N,L),0.);float nv=max(dot(N,V),1e-3);
  vec3 H=normalize(L+V);float nh=max(dot(N,H),0.);float a=ro*ro;float a2=a*a;float dd=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*dd*dd);
  vec3 F0=mix(vec3(.04),alb,me);vec3 Fs=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);
  float k=(ro+1.)*(ro+1.)/8.;float G=(nl/(nl*(1.-k)+k))*(nv/(nv*(1.-k)+k));vec3 spec=D*Fs*G/max(4.*nl*nv,1e-3);
  vec3 amb=mix(uGround*.45,uTop*.55+uHor*.45,N.y*.5+.5)*ao*uAmbK;
  vec3 Fe=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);
  vec3 env=skyCol(reflect(-V,N),0.)*Fe*(1.-ro*.85)*ao*uAmbK;
  vec3 kd=(1.-me)*(1.-Fe);
  return kd*alb*(uSunCol*nl*shd+amb)+min(spec,vec3(40.))*uSunCol*nl*shd+env*(.45+.55*shd)+alb*em;}
`;

const LIT_VS = HDR + `
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec3 aCol;layout(location=3) in vec3 aMat;layout(location=4) in vec2 aUV;
layout(location=5) in vec4 aI0;layout(location=6) in vec4 aI1;layout(location=7) in vec4 aI2;layout(location=8) in vec4 aI3;layout(location=9) in vec3 aIC;
uniform mat4 uModel,uVP,uSVP0,uSVP1;uniform float uWind,uTime;
out vec3 vW,vN,vC,vM;out vec2 vUV;out vec4 vS0,vS1;
void main(){mat4 M=uModel*mat4(aI0,aI1,aI2,aI3);vec4 w=M*vec4(aPos,1.);
  if(uWind>0.){vec3 o=M[3].xyz;float hh=max(aPos.y,0.);float s=sin(uTime*1.3+o.x*.05+o.z*.07)*.6+sin(uTime*2.3+o.x*.11)*.4;
    w.xz+=vec2(.8,.5)*s*uWind*hh*hh*.004;
    w.xyz+=vec3(sin(uTime*5.+aPos.x*2.+o.z),sin(uTime*4.3+aPos.z*2.+o.x),cos(uTime*5.7+aPos.y*2.))*uWind*.035*min(hh*.15,1.);}
  vW=w.xyz;vN=normalize(transpose(inverse(mat3(M)))*aNor);vC=aCol*aIC;vM=aMat;vUV=aUV;vS0=uSVP0*w;vS1=uSVP1*w;gl_Position=uVP*w;}`;

const LIT_FS = HDR + COMMON + LIGHT + `
in vec3 vW,vN,vC,vM;in vec2 vUV;out vec4 o;
uniform vec3 uTint;uniform float uAlpha,uAT,uLeaf;uniform sampler2D uTex;uniform int uUseTex;
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
  float mode=floor(vM.x*.5+.001);float ro=clamp(vM.x-mode*2.,.04,1.),me=vM.y,em=vM.z;
  vec3 alb=vC*uTint;
  if(uUseTex==1){vec4 t=texture(uTex,vUV);if(uAT>0.){vec2 fw=fwidth(vUV)*256.;float lod=max(log2(max(max(fw.x,fw.y),1e-4)),0.);t.a=t.a*(1.+lod*.45);if(t.a<uAT)discard;}alb*=pow(t.rgb,vec3(2.2));}
  float d=length(uCam-vW);vec3 V=(uCam-vW)/d;
  if(mode>.5){float h=0.,bs=0.;vec3 P=vW;vec3 an=abs(N);vec2 tc=an.y>.7?P.xz:(an.x>an.z?P.zy:P.xy);
    if(mode<1.5){vec2 q=P.xz*6.5;vec2 cl=floor(q),f=fract(q);float md=9.,id=0.;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 r=g+hash22(cl+g)-f;float dd=dot(r,r);if(dd<md){md=dd;id=hash(cl+g+.5);}}
      h=1.-sqrt(md)*1.3;alb*=.6+.7*id;alb*=mix(vec3(1.),vec3(1.1,.97,.84),step(.72,fract(id*7.)));bs=.04;}
    else if(mode<2.5){h=vn(tc*vec2(2.,26.))*.6+vn(tc*9.)*.4;alb*=.74+.45*vn(tc*vec2(1.3,17.));bs=.014;}
    else if(mode<3.5){h=vn(tc*14.)*.5+vn(tc*41.)*.5;alb*=.84+.2*vn(tc*1.7)+.12*vn(tc*12.);bs=.012;}
    else if(mode<4.5){vec2 b=tc/vec2(.25,.085);float row=floor(b.y);b.x+=mod(row,2.)*.5;vec2 f=fract(b);float m=step(.05,f.x)*step(.09,f.y);
      float id=hash(vec2(floor(b.x),row));alb=mix(vec3(.42,.40,.37),alb*(.72+.55*id),m);h=m*.7+vn(tc*30.)*.2;bs=.02;}
    else if(mode<5.5){h=vn(tc*30.);alb*=.8+.4*hash(floor(tc*70.));bs=.008;}
    else if(mode<6.5){alb*=.93+.12*vn(tc*2.5);ro=clamp(ro+(vn(tc*5.)-.5)*.18,.04,1.);}
    else if(mode<7.5){h=vn(tc*3.)*.6+vn(tc*11.)*.4;alb*=.78+.25*vn(tc*.9)+.2*vn(tc*7.);bs=.03;}
    else if(mode<8.5){vec2 b=tc/vec2(.3,.18);float row=floor(b.y);b.x+=mod(row,2.)*.5;vec2 f=fract(b);h=f.y*.8+vn(tc*20.)*.2;alb*=.78+.35*hash(vec2(floor(b.x),row));bs=.02;}
    else if(mode<9.5){if(an.y<.7){vec2 b=vec2(tc.x/3.1,P.y/3.5);vec2 cl=floor(b),f=fract(b);float w=step(.12,f.x)*step(f.x,.88)*step(.22,f.y)*step(f.y,.86);float id=hash(cl);
      alb=mix(alb*(.85+.3*vn(tc*.3)),vec3(.05,.08,.11)+vec3(.12,.1,.06)*step(.85,id),w);ro=mix(ro,.06,w);me=mix(me,.35,w);h=w*.4;bs=.01;}}
    else {vec2 b=tc/vec2(.2,.2);vec2 f=fract(b);float m=step(.06,f.x)*step(.06,f.y);alb=mix(vec3(.3),alb*(.92+.1*hash(floor(b))),m);ro=mix(.8,.12,m);h=m*.4;bs=.008;}
    N=bumpN(N,vW,h*bs*clamp(1.-d/70.,0.,1.));}
  float shd=dot(N,uSunDir)>0.||uLeaf>0.?shadowF():0.;
  vec3 col=shade(alb,N,V,ro,me,em,shd,1.);
  if(uLeaf>0.){float tr=pow(max(dot(-V,uSunDir),0.),3.)*.9+.12;col+=alb*uSunCol*tr*shd*uLeaf*.55;}
  o=outc(fogIt(col,vW),uAlpha);}`;

/* terrain: vC = (grass, rock, snow) weights, vM = (sand, gravel, ao) */
const TERR_FS = HDR + COMMON + LIGHT + `
in vec3 vW,vN,vC,vM;in vec2 vUV;out vec4 o;
uniform vec3 uGrassA,uGrassB,uDry,uRockC,uSnowC,uSandC,uGravC;
void main(){vec3 N=normalize(vN);vec3 P=vW;float d=length(uCam-P);vec3 V=(uCam-P)/d;
  float m1=vn(P.xz*.011),m2=vn(P.xz*.045+3.),f1=vn(P.xz*1.9),f2=vn(P.xz*7.3),f3=vn(P.xz*23.);
  vec3 gc=mix(uGrassA,uGrassB,smoothstep(.2,.8,m2));gc=mix(gc,uDry,smoothstep(.55,.85,m1)*.55);gc*=(.7+.36*f1)*(.86+.22*f2);float hg=f2*.5+f3*.5;
  float rs=vn(vec2((P.x+P.z)*.12,P.y*1.6))*.6+vn(vec2(P.x*.5-P.z*.4,P.y*5.))*.4;vec3 rc=uRockC*(.55+.7*rs)*(.85+.3*f1);float hr=rs*1.4+f2*.6;
  vec3 sc=uSnowC*(.9+.1*f1);float hs=f1*.4+f2*.2;
  vec3 sd=uSandC*(.86+.18*f2+.08*f1);float hd=sin(P.x*2.7+P.z*.8+vn(P.xz*.4)*7.)*.25+f3*.3+.4;
  vec3 gv=uGravC*(.55+.8*hash(floor(P.xz*11.)));float hv=f3;
  vec3 w0=vec3(vC.x*(1.+hg*1.5),vC.y*(1.+hr*1.5),vC.z*(1.+hs*1.5));vec2 w1=vec2(vM.x*(1.+hd*1.5),vM.y*(1.+hv*1.5));
  float mx=max(max(max(w0.x,w0.y),max(w0.z,w1.x)),w1.y);w0=max(w0-mx*.55,0.);w1=max(w1-mx*.55,0.);float ws=w0.x+w0.y+w0.z+w1.x+w1.y+1e-4;w0/=ws;w1/=ws;
  vec3 alb=gc*w0.x+rc*w0.y+sc*w0.z+sd*w1.x+gv*w1.y;float h=hg*w0.x+hr*w0.y*2.+hs*w0.z+hd*w1.x+hv*w1.y;
  float ro=.95*w0.x+.82*w0.y+.5*w0.z+.92*w1.x+.9*w1.y;
  N=bumpN(N,P,h*.05*clamp(1.-d/90.,0.,1.));
  float ao=vM.z;float shd=dot(N,uSunDir)>0.?shadowF():0.;
  vec3 col=shade(alb,N,V,ro,0.,0.,shd*mix(1.,ao,.5),ao);
  col+=uSunCol*w0.z*pow(hash(floor(P.xz*35.+floor(uCam.xz*2.))),60.)*shd*1.5;
  o=outc(fogIt(col,P),1.);}`;

/* grass: one clump per instance on a grid that follows the camera */
const GRASS_VS = HDR + `
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec3 aCol;
uniform mat4 uVP,uSVP0,uSVP1;uniform vec3 uCam;uniform float uTime,uSp,uR,uWaterY;uniform int uN;
uniform highp sampler2D uHF;uniform vec3 uHFI;
out vec3 vW,vN,vC;out float vT;out vec4 vS0,vS1;
float hsh(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec4 hf(vec2 p){vec2 g=(p-uHFI.xy)/uHFI.z;vec2 S=vec2(textureSize(uHF,0));g=clamp(g,vec2(0.),S-1.001);ivec2 i=ivec2(floor(g));vec2 f=g-vec2(i);
  vec4 a=texelFetch(uHF,i,0),b=texelFetch(uHF,i+ivec2(1,0),0),c=texelFetch(uHF,i+ivec2(0,1),0),d=texelFetch(uHF,i+ivec2(1,1),0);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
void main(){int ix=gl_InstanceID%uN,iz=gl_InstanceID/uN;vec2 base=floor(uCam.xz/uSp)*uSp;vec2 cell=floor(base/uSp)+vec2(ix,iz)-float(uN/2);
  vec2 p=cell*uSp+(vec2(hsh(cell),hsh(cell+17.3))-.5)*uSp*.95;float dist=length(p-uCam.xz);
  vec4 t=hf(p);float s=clamp(t.y*1.4-.2,0.,1.)*smoothstep(2.8,4.2,t.z)*(1.-smoothstep(uR*.55,uR,dist))*step(uWaterY+.35,t.x)*(.65+.7*hsh(cell+5.1));
  float a=hsh(cell+9.7)*6.2832;float ca=cos(a),sa=sin(a);vec3 lp=vec3(aPos.x*ca-aPos.z*sa,aPos.y,aPos.x*sa+aPos.z*ca);
  float hgt=aPos.y/.62;float wv=sin(uTime*1.9+p.x*.31+p.y*.23)*.6+sin(uTime*3.3+p.x*.9)*.25+.35;lp.xz+=vec2(.55,.35)*wv*hgt*hgt*.32;
  vec3 w=vec3(p.x,t.x-.04,p.y)+lp*s;vW=w;vN=normalize(mix(vec3(0,1,0),vec3(aNor.x*ca-aNor.z*sa,aNor.y,aNor.x*sa+aNor.z*ca),.35));vC=aCol;vT=hgt;
  vS0=uSVP0*vec4(w,1.);vS1=uSVP1*vec4(w,1.);gl_Position=s<.02?vec4(2.,2.,2.,1.):uVP*vec4(w,1.);}`;
const GRASS_FS = HDR + COMMON + LIGHT + `
in vec3 vW,vN,vC;in float vT;out vec4 o;uniform vec3 uGrassA,uGrassB,uDry;
void main(){vec3 P=vW;float m1=vn(P.xz*.011),m2=vn(P.xz*.045+3.),f1=vn(P.xz*1.9);
  vec3 gc=mix(uGrassA,uGrassB,smoothstep(.2,.8,m2));gc=mix(gc,uDry,smoothstep(.55,.85,m1)*.55);gc*=(.78+.42*f1)*vC;
  vec3 alb=gc*(.32+.6*vT);vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(uCam-P);
  float shd=shadowF();vec3 col=shade(alb,N,V,.8,0.,0.,shd,.55+.45*vT);
  col+=alb*uSunCol*(pow(max(dot(-V,uSunDir),0.),3.)*.45+.05)*shd*vT;
  o=outc(fogIt(col,P),1.);}`;

const DEPTH_VS = HDR + `layout(location=0) in vec3 aPos;layout(location=4) in vec2 aUV;layout(location=5) in vec4 aI0;layout(location=6) in vec4 aI1;layout(location=7) in vec4 aI2;layout(location=8) in vec4 aI3;
uniform mat4 uModel,uSVP;out vec2 vUV;void main(){vUV=aUV;gl_Position=uSVP*uModel*mat4(aI0,aI1,aI2,aI3)*vec4(aPos,1.);}`;
const DEPTH_FS = HDR + `in vec2 vUV;uniform sampler2D uTex;uniform float uAT;out vec4 o;void main(){if(uAT>0.&&texture(uTex,vUV).a<uAT)discard;o=vec4(1.);}`;

const SKY_VS = HDR + `layout(location=0) in vec3 aPos;out vec2 vP;void main(){vP=aPos.xy;gl_Position=vec4(aPos.xy,.99999,1.);}`;
const SKY_FS = HDR + COMMON + `in vec2 vP;out vec4 o;uniform vec3 uCF,uCR,uCU;uniform float uCloud;
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
void main(){vec3 d=normalize(uCF+uCR*vP.x+uCU*vP.y);vec3 c=skyCol(d,1.);
  if(d.y>0.&&uCloud>0.){vec2 q=d.xz/(d.y+.08)*.75+vec2(uTime*.003,uTime*.0008);float n=fb(q);float n2=fb(q+uSunDir.xz*.04);
    float cov=smoothstep(.47,.75,n)*smoothstep(0.,.18,d.y)*uCloud;float lit=clamp(.55+(n-n2)*6.,.25,1.2);
    float mu=max(dot(d,uSunDir),0.);vec3 cc=(uSunCol*.32*lit+uTop*.35+uHor*.35)*(1.+pow(mu,8.)*1.5*(1.-cov));
    c=mix(c,cc,cov*.94);}
  c=mix(c,skyCol(normalize(vec3(d.x,.015,d.z)),0.),pow(clamp(1.-d.y*6.,0.,1.),2.)*.5);
  o=outc(c,1.);}`;

const WATER_FS = HDR + COMMON + LIGHT + `in vec3 vW,vN,vC,vM;in vec2 vUV;out vec4 o;uniform vec3 uWater,uShallow;uniform highp sampler2D uHF;uniform vec3 uHFI;
float th(vec2 p){vec2 g=(p-uHFI.xy)/uHFI.z;vec2 S=vec2(textureSize(uHF,0));g=clamp(g,vec2(0.),S-1.001);ivec2 i=ivec2(floor(g));vec2 f=g-vec2(i);
  float a=texelFetch(uHF,i,0).x,b=texelFetch(uHF,i+ivec2(1,0),0).x,c=texelFetch(uHF,i+ivec2(0,1),0).x,d=texelFetch(uHF,i+ivec2(1,1),0).x;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
void main(){vec2 p=vW.xz;vec2 g=vec2(0.);float t=uTime;
  vec2 D[5]=vec2[5](vec2(.8,.6),vec2(-.6,.8),vec2(.3,-.95),vec2(-.9,-.4),vec2(.1,.99));float Wf[5]=float[5](.19,.31,.57,.83,1.7);float A[5]=float[5](.22,.13,.08,.05,.025);
  for(int i=0;i<5;i++){float ph=dot(D[i],p)*Wf[i]+t*(1.1+float(i)*.45);g+=D[i]*Wf[i]*A[i]*cos(ph);}
  g+=(vec2(vn(p*1.3+t*.5),vn(p*1.3-t*.45+7.))-.5)*.3;
  float gnd=th(p);if(gnd>vW.y+.3)discard;float dep=max(vW.y-gnd,0.);float dist=length(uCam-vW);g*=mix(1.,.35,smoothstep(80.,500.,dist));
  vec3 N=normalize(vec3(-g.x,1.,-g.y));vec3 V=(uCam-vW)/dist;float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);
  vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 refl=skyCol(R,0.);
  float shd=shadowF();vec3 lightc=uSunCol*.18*(.4+.6*shd)+uTop*.4+uHor*.3;
  vec3 deep=uWater*lightc;vec3 shallow=uShallow*lightc*1.6;vec3 body=mix(shallow,deep,1.-exp(-dep*.45));
  vec3 col=mix(body,refl,clamp(fr+.04,0.,1.))+uSunCol*pow(max(dot(R,uSunDir),0.),400.)*6.*shd;
  float foam=smoothstep(.5,.0,dep)*smoothstep(.35,.75,vn(p*3.+t*.6)+vn(p*1.1-t*.3)*.5);col=mix(col,vec3(.9)*(uSunCol*.3*shd+uTop*.5+uHor*.4),foam*.8);
  float a=clamp(1.-exp(-dep*1.6),0.,1.);a=max(a,fr*.9);a=clamp(a+foam,0.,1.);
  o=outc(fogIt(col,vW),a);}`;

const SPR_VS = HDR + `layout(location=0) in vec3 aPos;layout(location=5) in vec4 aI0;layout(location=6) in vec4 aI1;uniform mat4 uVP;uniform vec3 uR,uU;
out vec2 vC;out float vA,vS,vSd,vT;out vec3 vW;void main(){vT=aI1.w;vec3 w=aI0.xyz+(uR*aPos.x+uU*aPos.y)*aI0.w;vW=w;vC=aPos.xy;vA=aI1.x;vS=aI1.y;vSd=aI1.z;gl_Position=uVP*vec4(w,1.);}`;
const SPR_FS = HDR + COMMON + `in vec2 vC;in float vA,vS,vSd,vT;in vec3 vW;out vec4 o;
void main(){float r=length(vC);float n=vn(vC*2.2+vSd*13.)*.55+vn(vC*5.+vSd*7.)*.3+vn(vC*11.)*.15;float a=smoothstep(1.,.1,r+(n-.5)*.8)*vA;if(a<.004)discard;
  vec3 l=uSunCol*(.17+.12*vC.y+.1*dot(normalize(vec3(vC,.6)),uSunDir))+uTop*.3+uHor*.3;vec3 c=vec3(vS)*l*(.7+.35*n)*mix(vec3(1),vec3(1.45,.72,.48),vT);o=outc(fogIt(c,vW),a);}`;
const PT_VS = HDR + `layout(location=0) in vec3 aPos;uniform mat4 uVP;uniform float uPx;out vec3 vW;void main(){vec4 p=uVP*vec4(aPos,1.);vW=aPos;gl_Position=p;gl_PointSize=clamp(uPx/p.w,1.,14.);}`;
const PT_FS = HDR + COMMON + `in vec3 vW;out vec4 o;void main(){vec2 c=gl_PointCoord*2.-1.;float a=smoothstep(1.,.1,length(c));if(a<.01)discard;o=outc(fogIt(uSunCol*.25+uTop*.6+uHor*.5,vW),a*.85);}`;

/* post processing */
const FS_VS = HDR + `layout(location=0) in vec3 aPos;out vec2 vUV;void main(){vUV=aPos.xy*.5+.5;gl_Position=vec4(aPos.xy,0.,1.);}`;
const DOWN_FS = HDR + `in vec2 vUV;out vec4 o;uniform sampler2D uSrc;uniform vec2 uPx;uniform float uThr;
void main(){vec3 c=texture(uSrc,vUV+uPx*vec2(-1,-1)).rgb+texture(uSrc,vUV+uPx*vec2(1,-1)).rgb+texture(uSrc,vUV+uPx*vec2(-1,1)).rgb+texture(uSrc,vUV+uPx*vec2(1,1)).rgb;c*=.25;
  if(uThr>0.){float l=max(max(c.r,c.g),c.b);c*=max(l-uThr,0.)/max(l,1e-4);c=min(c,vec3(60.));}o=vec4(c,1.);}`;
const UP_FS = HDR + `in vec2 vUV;out vec4 o;uniform sampler2D uSrc;uniform vec2 uPx;
void main(){vec3 c=texture(uSrc,vUV).rgb*4.;c+=(texture(uSrc,vUV+vec2(uPx.x,0)).rgb+texture(uSrc,vUV-vec2(uPx.x,0)).rgb+texture(uSrc,vUV+vec2(0,uPx.y)).rgb+texture(uSrc,vUV-vec2(0,uPx.y)).rgb)*2.;
  c+=texture(uSrc,vUV+uPx).rgb+texture(uSrc,vUV-uPx).rgb+texture(uSrc,vUV+vec2(uPx.x,-uPx.y)).rgb+texture(uSrc,vUV+vec2(-uPx.x,uPx.y)).rgb;o=vec4(c/16.,1.);}`;
const COMP_FS = HDR + `in vec2 vUV;out vec4 o;uniform sampler2D uSrc,uBloom;uniform float uExp,uBloomA;uniform int uHdr;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(uSrc,vUV).rgb;
  if(uHdr==1){c+=texture(uBloom,vUV).rgb*uBloomA;c=aces(c*uExp);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.1),0.);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.18);}
  vec2 q=vUV-.5;c*=mix(.8,1.,smoothstep(.75,.25,length(q*vec2(1.15,1.))));
  c+=(hash(gl_FragCoord.xy+fract(uExp*91.))-.5)/255.;o=vec4(c,1.);}`;
