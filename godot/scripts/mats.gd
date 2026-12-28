class_name Mats
## Shaders ported from the old web version's shaders.js (now models/shaders.js). Vertex data:
##   COLOR.rgb = sqrt(linear albedo), COLOR.a = metalness   (terrain: sqrt(grass,rock,snow), a = ao)
##   UV2 = (mode*2 + roughness, emissive)                    (terrain: sand, gravel)
## Procedural material modes: 1 gravel 2 wood 3 concrete 4 brick 5 asphalt 6 paint 7 stone 8 roof 9 windows 10 tiles

const NOISE := """
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec2 hash22(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy);}
global uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
float vn(vec2 p){return texture(noise_tex, p*(1./256.)).r;}   // value noise from a 256x256 texture: one fetch instead of four hashes
vec3 bumpN(vec3 N,vec3 p,float h){vec3 dx=dFdx(p),dy=dFdy(p);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);
  if(abs(det)<1e-9)return N;vec3 g=sign(det)*(hx*r1+hy*r2);return normalize(abs(det)*N-g);}
"""

## the headlights' light on everything they reach: a wide spill over the lineside close to the engine and a long, narrow
## beam down the line. Worked out in the materials themselves, so it falls on ground, trees, buildings, bridges and
## tunnel walls at every graphics quality (headlights.gd sets the lamp's place, strength and direction).
const BEAM := """
global uniform vec4 head_p;   // the lamps: world place, strength (0 = off)
global uniform vec4 head_d;   // the way they point, how far they reach
// (the eye opens up to what the lamps show: dark grass and trees are lifted, pale walls held back)
// the lamps beside the line at night (glows.gd): their light laid out on a map of the route, each spot with its lamps' height
global uniform sampler2D lamp_tex : filter_linear, repeat_disable;
global uniform vec4 lamp_box;   // x, z of the map's corner, 1 / its size
global uniform vec4 lamp_h;     // the lowest lamp, the range of heights, how bright (0 = off)
vec3 lamplight(vec3 P, float up){
  if(lamp_h.z <= 0.) return vec3(0.);
  vec2 q = (P.xz - lamp_box.xy)*lamp_box.zw; if(q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return vec3(0.);
  vec4 t = textureLod(lamp_tex, q, 0.); float dy = P.y - (lamp_h.x + t.a*lamp_h.y); dy /= dy > 0. ? 2.6 : 11.;
  return t.rgb*exp(-dy*dy)*lamp_h.z*up;
}
vec3 headbeam(vec3 P, vec3 N, vec3 alb){
  if(head_p.w <= 0.) return vec3(0.);
  vec3 r = P - head_p.xyz; float L = length(r) + .01; float z = dot(r, head_d.xyz);
  if(z < -.5 || L > head_d.w) return vec3(0.);
  float c = z / L; float edge = 1. - smoothstep(head_d.w*.55, head_d.w, L);
  float spill = smoothstep(.18, .86, c) * smoothstep(-.5, 5., z) / (1. + L*L*.0006);
  float core = smoothstep(.92, .995, c) * smoothstep(4., 26., z) / (1. + L*.011);
  float face = (.4 + .6*max(dot(N, -r/L), 0.)) * (.22 + .78*smoothstep(3., 26., L));   // light bounces about: nothing in the beam goes quite black
  float lum = dot(alb, vec3(.3,.5,.2));
  return mix(alb, vec3(lum), .35)/(.16 + 2.3*lum) * vec3(1., .9, .72) * head_p.w * (spill*1.5 + core*.8) * face * edge;
}
vec3 beam(vec3 P, vec3 N, vec3 alb){
  float lum = dot(alb, vec3(.3,.5,.2));
  return headbeam(P, N, alb) + (mix(alb, vec3(lum), .25) + .035)/(.2 + 2.*lum)*lamplight(P, .55 + .45*max(N.y, 0.));
}
"""

const LIT := """
shader_type spatial;
render_mode {RM};
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform float grime = 0.0;
uniform float indoor = 0.0;
uniform float footplate = 0.0;   // a steam engine's cab: pipes and brass shaded round, and the whole cab dimmer at night
uniform float flat_lit = 0.0;
uniform float paint = 0.0;   // rolling stock: a glossy coat that mirrors the sky and catches the sun
global uniform vec3 env_top;
global uniform vec3 env_hor;
global uniform vec3 env_sun;
global uniform vec3 env_sunc;
global uniform float env_k;
global uniform float night_k;
global uniform float wet;
global uniform float snow_cover;   // >0: unshaded cab on Low/Medium, lit by a fixed light baked into the colour
global uniform vec4 roof_a;   // a covered place (a station's glass roof): centre xz, along-axis; half length, half width, roof height
global uniform vec4 roof_b;
float covered(vec3 p){ vec2 d = p.xz - roof_a.xy; return (roof_b.x > 0. && abs(dot(d, roof_a.zw)) < roof_b.x && abs(dot(d, vec2(-roof_a.w, roof_a.z))) < roof_b.y && p.y < roof_b.z) ? 1. : 0.; }
uniform bool use_tex = false;
uniform bool flipv = false;
uniform bool instanced = false;
uniform float at = 0.0;
uniform float wind = 0.0;
uniform float leaf = 0.0;
uniform float lod_cut = 0.0;   // trees: >0 the detailed tree, drawn only nearer than this; <0 the simple far tree, only beyond it
uniform float alpha = 1.0;
uniform vec3 tint = vec3(1.0);
uniform float detail_far = 70.0;
uniform float proc_far = 260.0;
varying vec3 wpos;
varying vec3 wnrm;
varying vec3 vcol;
varying float metal;
varying vec2 matv;
varying vec3 lpos;
{NOISE}
{BEAM}
void vertex(){
  bool lod_hide = false;
  if(lod_cut != 0.0){ vec2 dd = MODEL_MATRIX[3].xz - INV_VIEW_MATRIX[3].xz; lod_hide = (dot(dd,dd) > lod_cut*lod_cut) == (lod_cut > 0.0); }
  vcol = COLOR.rgb*COLOR.rgb*tint; metal = COLOR.a; matv = UV2;
  if(wind > 0.0){
    vec3 o = MODEL_MATRIX[3].xyz; float hh = max(VERTEX.y, 0.0);
    float s = sin(TIME*1.3+o.x*.05+o.z*.07)*.6+sin(TIME*2.3+o.x*.11)*.4;
    vec3 off = vec3(.8,0.,.5)*s*wind*hh*hh*.004;
    off += vec3(sin(TIME*5.+VERTEX.x*2.+o.z), sin(TIME*4.3+VERTEX.z*2.+o.x), cos(TIME*5.7+VERTEX.y*2.))*wind*.035*min(hh*.15,1.);
    mat3 mb = mat3(MODEL_MATRIX); VERTEX += transpose(mb)*off/dot(mb[0],mb[0]);   // = inverse(M)*off for rotate+scale, without a 4x4 inverse per vertex
  }
  if(flipv) UV.y = 1.0-UV.y;
  lpos = VERTEX;
  wpos = (MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
  wnrm = normalize(mat3(MODEL_MATRIX)*NORMAL);
  if(lod_hide) VERTEX = vec3(0.0);   // every triangle of this tree collapses to a point and draws nothing
}
void fragment(){
  vec3 N = normalize(wnrm); if(!FRONT_FACING) N = -N;
  float mode = floor(matv.x*.5+.001); float ro = clamp(matv.x-mode*2.,.04,1.); float me = metal; float em = matv.y;
  vec3 alb = vcol;
  if(use_tex){
    vec4 t = texture(tex, UV);
    if(at > 0.0){ vec2 fw = fwidth(UV)*vec2(textureSize(tex,0)); float lod = max(log2(max(max(fw.x,fw.y),1e-4)),0.); if(t.a*(1.+lod*.45) < at) discard; }
    alb *= t.rgb;
  }
  vec3 P = wpos; float d = length(CAMERA_POSITION_WORLD - P); vec3 glow = vec3(0.);   // lit windows at night
  if(mode > .5 && (d < proc_far || (mode > 8.5 && mode < 9.5))){
    float h = 0., bs = 0.; vec3 an = abs(N); vec2 tc = an.y>.7 ? P.xz : (an.x>an.z ? P.zy : P.xy);
    if(mode < 1.5){ vec2 q=P.xz*6.5; vec2 cl=floor(q),f=fract(q); float md=9.,id=0.;
      for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)); vec2 r=g+hash22(cl+g)-f; float dd=dot(r,r); if(dd<md){md=dd;id=hash(cl+g+.5);} }
      h=1.-sqrt(md)*1.3; alb*=.6+.7*id; alb*=mix(vec3(1.),vec3(1.1,.97,.84),step(.72,fract(id*7.))); bs=.04; }
    else if(mode < 2.5){ h=vn(tc*vec2(2.,26.))*.6+vn(tc*9.)*.4; alb*=.74+.45*vn(tc*vec2(1.3,17.)); bs=.014; }
    else if(mode < 3.5){ h=vn(tc*14.)*.5+vn(tc*41.)*.5; alb*=.84+.2*vn(tc*1.7)+.12*vn(tc*12.); bs=.012; }
    else if(mode < 4.5){ vec2 b=tc/vec2(.25,.085); float row=floor(b.y); b.x+=mod(row,2.)*.5; vec2 f=fract(b); float m=step(.05,f.x)*step(.09,f.y); vec2 bw=fwidth(b); m=mix(m,.86,clamp(max(bw.x,bw.y)*2.-.25,0.,1.));   // the mortar fades out before it can shimmer
      float id=hash(vec2(floor(b.x),row)); alb=mix(vec3(.42,.40,.37),alb*(.72+.55*id),m); h=m*.7+vn(tc*30.)*.2; bs=.02; }
    else if(mode < 5.5){ h=vn(tc*30.); alb*=.8+.4*hash(floor(tc*70.)); bs=.008; }
    else if(mode < 6.5){ alb*=.93+.12*vn(tc*2.5); ro=clamp(ro+(vn(tc*5.)-.5)*.18,.04,1.); }
    else if(mode < 7.5){ h=vn(tc*3.)*.6+vn(tc*11.)*.4; alb*=.78+.25*vn(tc*.9)+.2*vn(tc*7.); bs=.03; }
    else if(mode < 8.5){ vec2 b=tc/vec2(.3,.18); float row=floor(b.y); b.x+=mod(row,2.)*.5; vec2 f=fract(b); h=f.y*.8+vn(tc*20.)*.2; alb*=.78+.35*hash(vec2(floor(b.x),row)); bs=.02; }
    else if(mode < 9.5){ if(an.y<.7){
      // facade: horizontal coordinate runs along the wall whatever way the building faces
      vec2 hn=normalize(N.xz+1e-5); float hx=dot(P.xz,vec2(-hn.y,hn.x)); float st=ro; vec3 glass=vec3(.07,.1,.13); float w=0.;
      if(st<.3){ // curtain wall: tall glass, thin mullions, a spandrel band per floor
        vec2 b=vec2(hx/1.5,P.y/3.6); vec2 f=fract(b); w=step(.05,f.x)*step(f.x,.95)*step(.24,f.y)*step(f.y,.97);
        glass=mix(alb*.35,vec3(.06,.09,.12),.5)*(.85+.3*hash(floor(b)+7.)); alb=mix(alb*.55,glass,w); ro=mix(.35,.06,w); me=mix(.5,.7,w);
      } else if(st<.6){ // office: punched windows
        vec2 b=vec2(hx/2.4,P.y/3.5); vec2 cl=floor(b),f=fract(b); w=step(.14,f.x)*step(f.x,.86)*step(.28,f.y)*step(f.y,.9); float id=hash(cl);
        alb=mix(alb*(.88+.24*vn(vec2(hx,P.y)*.3)),vec3(.08,.11,.14)*(.8+.4*hash(cl+3.))+vec3(.22,.18,.1)*step(.9,id),w); ro=mix(.7,.08,w); me=mix(0.,.5,w);
      } else { // heritage: tall narrow windows with white frames
        vec2 b=vec2(hx/3.,P.y/4.); vec2 cl=floor(b),f=fract(b); w=step(.32,f.x)*step(f.x,.68)*step(.2,f.y)*step(f.y,.84);
        float fr=step(.28,f.x)*step(f.x,.72)*step(.16,f.y)*step(f.y,.88)*(1.-w);
        alb=mix(alb*(.85+.25*vn(vec2(hx,P.y)*.5)),vec3(.07,.09,.1),w); alb=mix(alb,vec3(.8,.78,.72),fr); ro=mix(ro,.1,w); me=mix(me,.4,w);
      }
      h=w*.4; bs=.01;
      if(night_k > 0.){ vec2 wc=floor((st<.3) ? vec2(hx/1.5,P.y/3.6) : ((st<.6) ? vec2(hx/2.4,P.y/3.5) : vec2(hx/3.,P.y/4.)));   /* the window's own cell */ float on=step(st<.3?.7:.55,hash(wc+19.)); glow = mix(vec3(1.,.78,.48),vec3(.85,.9,1.),step(.8,hash(wc+3.)))*.42*w*night_k*on*(.6+.4*hash(wc+7.)); } } }
    else if(mode < 10.5){ vec2 b=tc/vec2(.3,.15); vec2 f=fract(b); vec2 fw=fwidth(b)+1e-4; float m=smoothstep(.05-fw.x,.05+fw.x,f.x)*smoothstep(.07-fw.y,.07+fw.y,f.y); m=mix(m,.86,clamp(max(fw.x,fw.y)*2.5-.25,0.,1.));   // grout fades out before it can shimmer
      alb=mix(vec3(.3),alb*(.92+.1*hash(floor(b))),m); ro=mix(.8,.12,m); h=m*.4; bs=.008; }
    else { // corrugated iron: ridges running down walls and roof slopes, galvanised mottling, rust streaks from the fixings
      vec2 hn=normalize(N.xz+1e-5); float hx = an.y>.97 ? P.x : dot(P.xz,vec2(-hn.y,hn.x)); float vy = an.y>.97 ? P.z : P.y;
      h=.5+.5*sin(hx*82.7); bs=.035*clamp(1.-fwidth(hx*82.7)*.6,0.,1.);   // fades out before it can shimmer
      alb*=.8+.25*vn(vec2(hx*.35,vy*1.2))+.08*vn(vec2(hx*3.,vy*9.));
      float rust=smoothstep(.62,.92,vn(vec2(hx*.9,vy*.45+7.)))*smoothstep(.0,.8,vn(vec2(hx*6.,vy*.3)));
      alb=mix(alb,vec3(.32,.17,.09),rust*.45); ro=mix(ro,.85,rust*.6); me=me*(1.-rust); }
    N = bumpN(N, P, h*bs*clamp(1.-d/detail_far,0.,1.));
  }
  if(grime > 0.0 && em < .5){
    // rolling stock in service: road dirt and brake dust low down, rain streaks, sun-faded and polished patches
    float low = 1. - smoothstep(.35, 2.1, lpos.y);
    float streak = vn(vec2(lpos.z*2.3 + lpos.x*1.7, lpos.y*.35)) * smoothstep(4.5, 1.2, lpos.y);
    float g = clamp(low*.75 + streak*.35, 0., 1.) * grime;
    vec3 dirt = vec3(.075,.062,.05);
    alb = mix(alb, dirt + alb*.35, g*.55) * (.94 + .1*vn(lpos.zy*1.7));
    ro = mix(ro, .82, g*.7); me = me * (1. - g*.5);
  }
  // weather: snow lying on everything that faces up, or rain darkening every surface and glossing the tops
  { float cv = covered(P); float upf = smoothstep(.45, .9, N.y) * (1. - indoor) * (1. - cv);
    if (snow_cover > 0.) { float sn = snow_cover*upf*(.75+.25*vn(P.xz*.7)); alb = mix(alb, vec3(.82,.85,.9), sn); ro = mix(ro, .75, sn); me *= 1.-sn; }
    if (wet > 0.) { alb *= 1. - .28*wet*(1.-indoor)*(1.-cv); ro = mix(ro, ro*.35, wet*upf); } }
  NORMAL = normalize((VIEW_MATRIX*vec4(N,0.)).xyz);
  if(night_k > 0. && indoor <= 0. && flat_lit <= 0. && grime <= 0. && paint <= 0.){
    // lit windows burn brighter after dark, and people come home: dark panes in houses and stations light up here and there
    glow += alb*em*night_k*1.3;
    if(mode < .5 && em < .02 && ro < .215 && me > .22 && me < .52 && dot(vcol, vec3(1.)) < .2){
      float id = vn(vec2(dot(P.xz, vec2(.07,.09)), P.y*.13) + 3.); glow += mix(vec3(1.,.7,.38), vec3(1.,.86,.62), vn(P.xz*.05))*.45*smoothstep(.22, .8, id)*night_k; } }
  ALBEDO = alb; ROUGHNESS = ro; METALLIC = me; EMISSION = alb*em*1.0 + glow;
  if(indoor <= 0. && flat_lit <= 0.) EMISSION += beam(P, N, alb);
  if(flat_lit > 0.0){ float k = max(dot(N, normalize(vec3(.3,.85,.42))), 0.); ALBEDO = alb*(flat_lit*(1.65 + 1.05*k) + em) + vec3(.035,.038,.042)*(1.-ro)*(.4+.6*k); }
  if(paint > 0.0 && em < .5){
    // a lacquered finish: the sky and the ground mirrored at grazing angles (fresnel), a sharp glint of the sun,
    // and a little sky light on the roof and ground bounce under the sides. Cheap enough for every quality level.
    vec3 V = normalize(CAMERA_POSITION_WORLD - P); float ndv = clamp(dot(N, V), 0., 1.);
    vec3 R = reflect(-V, N); float gl = 1. - ro;
    vec3 env = mix(env_hor, env_top, sqrt(clamp(R.y, 0., 1.)));
    env = mix(env, env_hor*.45 + vec3(.04,.035,.03), smoothstep(.2, -.5, R.y));   // a soft horizon: faceted bodies mustn't show it as a zig-zag
    float fr = (.04 + .4*pow(1. - ndv, 4.)) * gl * gl;
    float lit = smoothstep(-.05, .25, dot(N, env_sun));
    float glint = pow(max(dot(R, env_sun), 0.), 12. + 600.*gl*gl) * gl * lit;
    EMISSION += (env*fr*.85 + env_sunc*glint*.9 + env_top*alb*max(N.y,0.)*.12 + vec3(.05,.045,.04)*alb*max(-N.y,0.)) * paint * env_k;
  }
  if(indoor > 0.0){ SPECULAR = .5 - .3*indoor*(1.-me); float fk = 1.;
    if(footplate > 0.){   // the bounce light is the same from every side, which made bright metal look lit from within: shade it by the way it faces, and dim it all after dark
      float fv = clamp(dot(N, normalize(CAMERA_POSITION_WORLD - P)), 0., 1.);
      fk = mix(1., (.44 + .4*fv)*(.88 + .12*N.y), smoothstep(.25, .45, me)) * mix(1., .72, night_k);
      fk = mix(1., fk, footplate);
      if(flat_lit > 0.) ALBEDO *= fk; }
    EMISSION += alb*1.3*indoor*fk; }   // light bouncing round the cab   // inside a cab: much less of the blue sky mirrored in every surface
  {TAIL}
}
"""

const TERRAIN := """
shader_type spatial;
render_mode cull_back;
uniform vec3 grassA; uniform vec3 grassB; uniform vec3 dry; uniform vec3 rockC; uniform vec3 snowC; uniform vec3 sandC; uniform vec3 gravC;
global uniform float wet;
global uniform float snow_cover;
global uniform vec4 roof_a;   // a covered place (a station's glass roof): centre xz, along-axis; half length, half width, roof height
global uniform vec4 roof_b;
float covered(vec3 p){ vec2 d = p.xz - roof_a.xy; return (roof_b.x > 0. && abs(dot(d, roof_a.zw)) < roof_b.x && abs(dot(d, vec2(-roof_a.w, roof_a.z))) < roof_b.y && p.y < roof_b.z) ? 1. : 0.; }
uniform vec4 portal_p[16]; uniform vec4 portal_d[16]; uniform int n_portal = 0; uniform float proc_far = 260.0;
varying vec3 wpos; varying vec3 w0v; varying vec3 w1v;
{NOISE}
{BEAM}
void vertex(){ w0v = COLOR.rgb*COLOR.rgb; w1v = vec3(UV2, COLOR.a); wpos = (MODEL_MATRIX*vec4(VERTEX,1.)).xyz; }
void fragment(){
  vec3 P = wpos; float d = length(CAMERA_POSITION_WORLD-P);
  // tunnel mouths: the coarse terrain grid cannot step from the hill down to the rails at the portal, so cut a slot
  // for the line (open in front of the portal, under the hill just inside it); retaining walls line the cutting
  for (int i = 0; i < n_portal; i++) {
    vec2 r = P.xz - portal_p[i].xy; float al = dot(r, portal_d[i].xy); float la = abs(dot(r, vec2(-portal_d[i].y, portal_d[i].x)));
    if (al > -40. && al < portal_p[i].w && la < 5.4 && P.y > portal_p[i].z - .25 && (al > 0. || P.y < portal_p[i].z + 6.6)) discard;
  }
  vec3 N = normalize((INV_VIEW_MATRIX*vec4(NORMAL,0.)).xyz);
  bool near = d < proc_far*.6;   // fine grain only where it can be seen
  float m1=vn(P.xz*.011),m2=vn(P.xz*.045+3.),f1=vn(P.xz*1.9),f2=near?vn(P.xz*7.3):.5,f3=near?vn(P.xz*23.):.5;
  vec3 gc=mix(grassA,grassB,smoothstep(.2,.8,m2)); gc=mix(gc,dry,smoothstep(.55,.85,m1)*.55); gc*=(.7+.36*f1)*(.86+.22*f2); float hg=f2*.5+f3*.5;
  float rs=vn(vec2((P.x+P.z)*.12,P.y*1.6))*.6+(near?vn(vec2(P.x*.5-P.z*.4,P.y*5.)):.5)*.4; vec3 rc=rockC*(.55+.7*rs)*(.85+.3*f1); float hr=rs*1.4+f2*.6;
  vec3 sc=snowC*(.9+.1*f1); float hs=f1*.4+f2*.2;
  vec3 sd=sandC*(.86+.18*f2+.08*f1); float hd=sin(P.x*2.7+P.z*.8+vn(P.xz*.4)*7.)*.25+f3*.3+.4;
  vec3 gv=gravC*(.78+.3*hash(floor(P.xz*16.))+.12*vn(P.xz*.3)); float hv=f3;
  vec3 w0=vec3(w0v.x*(1.+hg*1.5),w0v.y*(1.+hr*1.5),w0v.z*(1.+hs*1.5)); vec2 w1=vec2(w1v.x*(1.+hd*1.5),w1v.y*(1.+hv*1.5));
  float mx=max(max(max(w0.x,w0.y),max(w0.z,w1.x)),w1.y); w0=max(w0-mx*.55,0.); w1=max(w1-mx*.55,0.); float ws=w0.x+w0.y+w0.z+w1.x+w1.y+1e-4; w0/=ws; w1/=ws;
  vec3 alb=gc*w0.x+rc*w0.y+sc*w0.z+sd*w1.x+gv*w1.y;
  float mac=vn(P.xz*.0023)*.6+vn(P.xz*.0091+5.)*.4; alb*=.8+.4*mac; alb=mix(alb,alb*vec3(1.06,.97,.9),smoothstep(.55,.8,vn(P.xz*.004+9.))*w0.x*.6); float h=hg*w0.x+hr*w0.y*2.+hs*w0.z+hd*w1.x+hv*w1.y;
  float tro = .95*w0.x+.82*w0.y+.5*w0.z+.92*w1.x+.9*w1.y;
  float cv = covered(P);
  if (snow_cover > 0.) { float sn = snow_cover*smoothstep(.55,.85,N.y)*(.8+.2*f1)*(1.-cv); alb = mix(alb, snowC*(.92+.08*f1), sn); tro = mix(tro, .6, sn); }
  if (wet > 0.) { alb *= 1. - .3*wet*(1.-cv); tro = mix(tro, tro*.4, wet*smoothstep(.6,.95,N.y)*(1.-cv)); }
  ALBEDO = alb; ROUGHNESS = tro;
  if(near) N = bumpN(N,P,h*.05*clamp(1.-d/90.,0.,1.));
  EMISSION = beam(P, N, alb);
  NORMAL = normalize((VIEW_MATRIX*vec4(N,0.)).xyz);
  AO = w1v.z; AO_LIGHT_AFFECT = .5;
}
"""

const WATER := """
shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, unshaded;
uniform vec3 water_col; uniform vec3 shallow_col; uniform vec3 sky_top; uniform vec3 sky_hor; uniform vec3 sky_gnd; uniform vec3 sun_dir; uniform vec3 sun_col;
uniform sampler2D hf : filter_nearest; uniform vec3 hfi; uniform int waves = 5;
varying vec3 wpos;
{NOISE}
vec3 skyCol(vec3 d){ float yy=max(d.y,0.); vec3 c=mix(sky_hor,sky_top,pow(yy,.5)); c=mix(c,sky_hor*1.12,exp(-yy*14.)*.55); return mix(c,sky_gnd*.5+sky_hor*.3,smoothstep(0.,-.3,d.y)); }
float th(vec2 p){ vec2 g=(p-hfi.xy)/hfi.z; vec2 S=vec2(textureSize(hf,0)); g=clamp(g,vec2(0.),S-1.001); ivec2 i=ivec2(floor(g)); vec2 f=g-vec2(i);
  float a=texelFetch(hf,i,0).x,b=texelFetch(hf,i+ivec2(1,0),0).x,c=texelFetch(hf,i+ivec2(0,1),0).x,d=texelFetch(hf,i+ivec2(1,1),0).x; return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
void vertex(){ wpos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz; }
void fragment(){
  vec2 p=wpos.xz; vec2 g=vec2(0.); float t=TIME;
  vec2 D[5]=vec2[5](vec2(.8,.6),vec2(-.6,.8),vec2(.3,-.95),vec2(-.9,-.4),vec2(.1,.99)); float Wf[5]=float[5](.19,.31,.57,.83,1.7); float A[5]=float[5](.22,.13,.08,.05,.025);
  for(int i=0;i<waves;i++){ float ph=dot(D[i],p)*Wf[i]+t*(1.1+float(i)*.45); g+=D[i]*Wf[i]*A[i]*cos(ph); }
  if(waves>3) g+=(vec2(vn(p*1.3+t*.5),vn(p*1.3-t*.45+7.))-.5)*.3;   // fine ripples: High only
  float gnd=th(p); if(gnd>wpos.y+.3) discard;   // under dry land (e.g. city tunnels below sea level)
  float dep=max(wpos.y-gnd,0.); float dist=length(CAMERA_POSITION_WORLD-wpos); g*=mix(1.,.35,smoothstep(80.,500.,dist));
  vec3 N=normalize(vec3(-g.x,1.,-g.y)); vec3 V=(CAMERA_POSITION_WORLD-wpos)/dist; float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);
  vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 refl=skyCol(R);
  vec3 lightc=sun_col*.18+sky_top*.4+sky_hor*.3;
  vec3 body=mix(shallow_col*lightc*1.6, water_col*lightc, 1.-exp(-dep*.45));
  vec3 col=mix(body,refl,clamp(fr+.04,0.,1.))+sun_col*pow(max(dot(R,sun_dir),0.),400.)*6.;
  float foam=waves>2?smoothstep(.5,.0,dep)*smoothstep(.35,.75,vn(p*3.+t*.6)+vn(p*1.1-t*.3)*.5):0.; col=mix(col,vec3(.9)*(sun_col*.3+sky_top*.5+sky_hor*.4),foam*.8);
  float a=clamp(1.-exp(-dep*1.6),0.,1.); a=max(a,fr*.9); a=clamp(a+foam,0.,1.);
  ALBEDO=col; ALPHA=a;
}
"""

const GRASS := """
shader_type spatial;
render_mode cull_disabled, skip_vertex_transform;
uniform sampler2D hf : filter_nearest; uniform vec3 hfi; uniform vec3 cam; uniform float sp; uniform float R; uniform int n; uniform float water_y;
uniform vec3 grassA; uniform vec3 grassB; uniform vec3 dry;
varying vec3 wpos; varying float vt; varying vec3 vc;
{NOISE}
{BEAM}
vec4 hfs(vec2 p){ vec2 g=(p-hfi.xy)/hfi.z; vec2 S=vec2(textureSize(hf,0)); g=clamp(g,vec2(0.),S-1.001); ivec2 i=ivec2(floor(g)); vec2 f=g-vec2(i);
  vec4 a=texelFetch(hf,i,0),b=texelFetch(hf,i+ivec2(1,0),0),c=texelFetch(hf,i+ivec2(0,1),0),d=texelFetch(hf,i+ivec2(1,1),0); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
void vertex(){
  int ix=INSTANCE_ID%n, iz=INSTANCE_ID/n; vec2 base=floor(cam.xz/sp)*sp; vec2 cell=floor(base/sp)+vec2(float(ix),float(iz))-float(n/2);
  vec2 p=cell*sp+(vec2(hash(cell),hash(cell+17.3))-.5)*sp*.95; float dist=length(p-cam.xz);
  vec4 t=hfs(p); float s=clamp(t.y*1.4-.2,0.,1.)*smoothstep(2.8,4.2,t.z)*(1.-smoothstep(R*.55,R,dist))*step(water_y+.35,t.x)*(.65+.7*hash(cell+5.1));
  float a=hash(cell+9.7)*6.2832; float ca=cos(a),sa=sin(a); vec3 lp=vec3(VERTEX.x*ca-VERTEX.z*sa,VERTEX.y,VERTEX.x*sa+VERTEX.z*ca);
  float hgt=VERTEX.y/.62; float wv=sin(TIME*1.9+p.x*.31+p.y*.23)*.6+sin(TIME*3.3+p.x*.9)*.25+.35; lp.xz+=vec2(.55,.35)*wv*hgt*hgt*.32;
  vec3 w=vec3(p.x,t.x-.04,p.y)+lp*s; wpos=w; vt=hgt; vc=vec3(.85+.3*hash(cell+3.3),1.,.9+.2*hash(cell+1.7));
  vec3 nn=normalize(mix(vec3(0,1,0),vec3(NORMAL.x*ca-NORMAL.z*sa,NORMAL.y,NORMAL.x*sa+NORMAL.z*ca),.35));
  NORMAL=normalize((VIEW_MATRIX*vec4(nn,0.)).xyz);
  VERTEX=(VIEW_MATRIX*vec4(w,1.)).xyz;
  if(s<.02) VERTEX=vec3(0.,0.,1e6);
}
void fragment(){
  vec3 P=wpos; float m1=vn(P.xz*.011),m2=vn(P.xz*.045+3.),f1=vn(P.xz*1.9);
  vec3 gc=mix(grassA,grassB,smoothstep(.2,.8,m2)); gc=mix(gc,dry,smoothstep(.55,.85,m1)*.55); gc*=(.78+.42*f1)*vc;
  ALBEDO=gc*(.62+.5*vt); SPECULAR=.15; EMISSION=beam(P,vec3(0.,1.,0.),ALBEDO)*.75; ROUGHNESS=.8; AO=.7+.3*vt; AO_LIGHT_AFFECT=.3;
  NORMAL=normalize((VIEW_MATRIX*vec4(0.,1.,0.,0.)).xyz);   // lit like the ground it grows from, whichever side of a blade is seen
}
"""

const SMOKE := """
shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, unshaded, shadows_disabled;
uniform vec3 sun_col; uniform vec3 sky_top; uniform vec3 sky_hor; uniform vec3 sun_dir; uniform float dark = 1.0;
global uniform float night_k;
varying vec2 vc; varying vec4 cd; varying vec3 sv; varying vec3 lamp_lit; varying float back;
{NOISE}
{BEAM}
void vertex(){
  vec3 c=MODEL_MATRIX[3].xyz; float s=length(MODEL_MATRIX[0].xyz);
  vec3 w=c+(INV_VIEW_MATRIX[0].xyz*VERTEX.x+INV_VIEW_MATRIX[1].xyz*VERTEX.y)*s;
  vc=VERTEX.xy; cd=INSTANCE_CUSTOM;
  // a puff right at the camera (the plume streaming back over the cab) would cover the screen many times over:
  // fade puffs out as they come close and drop them entirely once they're on top of the camera
  vec3 eye=INV_VIEW_MATRIX[3].xyz; float cdist=length(c-eye); float nf=smoothstep(s*.9+.5, s*2.2+3., cdist); cd.x*=nf;
  sv=(VIEW_MATRIX*vec4(sun_dir,0.)).xyz; back=pow(max(dot(normalize(c-eye),sun_dir),0.),6.);
  // what lights a cloud of steam after dark: the lamps it drifts past, the engine's headlight, the fire under it (cd.w below 0)
  lamp_lit=night_k > 0. ? lamplight(c,1.)*.5 : vec3(0.); lamp_lit+=headbeam(c,vec3(0.,1.,0.),vec3(.5))*.35; lamp_lit+=vec3(1.,.42,.12)*max(-cd.w,0.);
  POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(w,1.);
  if(nf<.01||cd.x<.004) POSITION=vec4(0.,0.,2.,1.);
}
void fragment(){
  // each puff turned its own way, a ball of billows: the noise pushes its edge in and out and gives it a face to catch the sun
  float a0=cd.z*6.283; mat2 R=mat2(vec2(cos(a0),sin(a0)),vec2(-sin(a0),cos(a0))); vec2 q=R*vc;
  float n1=vn(q*2.1+cd.z*37.), n2=vn(q*4.7+cd.z*19.+n1), n=n1*.6+n2*.4;
  float r=length(vc)+(.5-n)*.62; float a=smoothstep(1.,.28,r); a*=a*cd.x; if(a<.004) discard;
  float z=sqrt(max(1.-dot(vc,vc)*.8,.05)); vec3 nv=normalize(vec3(vc+(vec2(n1,n2)-.5)*.9,z));
  float sun=max(dot(nv,sv)*.62+.38,0.);
  vec3 l=sun_col*(.1+.27*sun+.22*back*(1.-a))+sky_top*(.26+.08*nv.y)+sky_hor*.32+vec3(.42,.48,.62)*night_k*(.7+.35*nv.y)*(.75+.5*n);   // (by night the moon keeps it pale against the dark)
  l*=.78+.34*n; // darker in the folds
  vec3 c=vec3(cd.y)*(l*dark+lamp_lit*(.7+.3*n))*mix(vec3(1.),vec3(1.45,.72,.48),clamp(cd.w,0.,1.));
  c+=vec3(.13,.15,.2)*night_k*(.45+.35*nv.y+.5*n);   // even sooty smoke stands out from a black sky
  ALBEDO=c; ALPHA=min(a,.96);
}
"""

const SKY := """
shader_type sky;
uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; uniform vec3 sun_dir; uniform vec3 sun_col; uniform float cloud; uniform float night = 0.0; uniform float sun_vis = 1.0; uniform float haze = 0.0; uniform vec3 haze_col = vec3(.7);
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
global uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
float vn(vec2 p){return texture(noise_tex, p*(1./256.)).r;}   // value noise from a 256x256 texture: one fetch instead of four hashes
uniform int oct = 6;
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){if(i>=oct)break;s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s+a*.5;}
vec3 skyc(vec3 d){float yy=max(d.y,0.);vec3 c=mix(hor,top,pow(yy,.5));c=mix(c,hor*1.12,exp(-yy*14.)*.55);float mu=max(dot(d,sun_dir),0.);
  c+=sun_col*(pow(mu,8.)*.05+pow(mu,96.)*.12);return mix(c,gnd*.5+hor*.3,smoothstep(0.,-.3,d.y));}
void sky(){
  vec3 d=EYEDIR; float mu=max(dot(d,sun_dir),0.);
  {
  vec3 c=skyc(d);
  if(!AT_CUBEMAP_PASS) c+=sun_col*smoothstep(.99955,.9998,mu)*6.*sun_vis;
  if(night>0.&&d.y>0.){vec3 q3=floor(d*420.);float st=hash(q3.xy+q3.z*7.31);c+=vec3(.9,.92,1.)*step(.9975,st)*night*(1.-smoothstep(.6,1.,cloud))*(.6+.4*hash(q3.zy))*smoothstep(0.,.15,d.y);}
  if(d.y>0.&&cloud>0.){vec2 q=d.xz/(d.y+.08)*.75;float n=fb(q);float n2=fb(q+sun_dir.xz*.04);
    float cov=smoothstep(.47,.75,n)*smoothstep(0.,.18,d.y)*cloud;float lit=clamp(.55+(n-n2)*6.,.25,1.2);
    vec3 cc=(sun_col*.32*lit+top*.35+hor*.35)*(1.+pow(mu,8.)*1.5*(1.-cov));c=mix(c,cc,cov*.94);}
  c=mix(c,skyc(normalize(vec3(d.x,.015,d.z))),pow(clamp(1.-d.y*6.,0.,1.),2.)*.5);
  c=mix(c,haze_col,haze);   // mist and fog: the sky goes the colour of the fog
  COLOR=c;
  }
}
"""

static var cache := {}
static var detail := 260.0

## the sky colours mirrored by glossy rolling stock (and dimmed underground through env_k)
static func set_env(top: Vector3, hor: Vector3, sun_dir: Vector3, sun_col: Vector3) -> void:
	RenderingServer.global_shader_parameter_set("env_top", top)
	RenderingServer.global_shader_parameter_set("env_hor", hor)
	RenderingServer.global_shader_parameter_set("env_sun", sun_dir.normalized())
	RenderingServer.global_shader_parameter_set("env_sunc", sun_col)

## the shared noise texture every shader samples (registered once as a global shader parameter)
static func register_noise() -> void:
	var have: Array = Array(RenderingServer.global_shader_parameter_get_list()).map(func(x): return String(x))
	for nm in ["wet", "snow_cover", "night_k"]:   # weather, time of day (see weather.gd); declared before any shader that reads them compiles
		if not nm in have:
			RenderingServer.global_shader_parameter_add(nm, RenderingServer.GLOBAL_VAR_TYPE_FLOAT, 0.0)
	for nm in ["roof_a", "roof_b", "head_p", "head_d", "lamp_box", "lamp_h"]:   # one covered place where no rain or snow lies (weather.gd); the headlights
		if not nm in have:
			RenderingServer.global_shader_parameter_add(nm, RenderingServer.GLOBAL_VAR_TYPE_VEC4, Vector4.ZERO)
	if not "env_k" in have:   # the sky that glossy paint mirrors (set_env)
		RenderingServer.global_shader_parameter_add("env_k", RenderingServer.GLOBAL_VAR_TYPE_FLOAT, 1.0)
	for nm in ["env_top", "env_hor", "env_sun", "env_sunc"]:
		if not nm in have:
			RenderingServer.global_shader_parameter_add(nm, RenderingServer.GLOBAL_VAR_TYPE_VEC3, Vector3(0.5, 0.6, 0.8))
	if not "lamp_tex" in have:
		RenderingServer.global_shader_parameter_add("lamp_tex", RenderingServer.GLOBAL_VAR_TYPE_SAMPLER2D, ImageTexture.create_from_image(Image.create(1, 1, false, Image.FORMAT_RGBA8)))
	if "noise_tex" in have:
		return
	var im := Image.create(256, 256, false, Image.FORMAT_L8)
	var rng := RandomNumberGenerator.new()
	rng.seed = 1234
	var d := PackedByteArray()
	d.resize(256 * 256)
	for i in d.size():
		d[i] = rng.randi() % 256
	im.set_data(256, 256, false, Image.FORMAT_L8, d)
	im.generate_mipmaps()
	RenderingServer.global_shader_parameter_add("noise_tex", RenderingServer.GLOBAL_VAR_TYPE_SAMPLER2D, ImageTexture.create_from_image(im))

## how far the procedural surface detail (planks, bark, corrugation, terrain grain) is worked out
static func set_detail(far: float) -> void:
	detail = far
	for k in cache:
		var m = cache[k]
		if m is ShaderMaterial:
			m.set_shader_parameter("proc_far", far)
	if terrain_mat:
		terrain_mat.set_shader_parameter("proc_far", far)
static var water_mats: Array[ShaderMaterial] = []

static func shader(key: String, code: String) -> Shader:
	if not cache.has(key):
		var s := Shader.new()
		s.code = code
		cache[key] = s
	return cache[key]

static func lit_shader(cull: String, blend: bool) -> Shader:
	var rm := cull + (", blend_mix, depth_draw_opaque" if blend else "")
	var tail := "ALPHA = alpha;" if blend else ""
	return shader("lit|" + rm, LIT.replace("{RM}", rm).replace("{NOISE}", NOISE).replace("{BEAM}", BEAM).replace("{TAIL}", tail))

## Material for a mesh record (exported flags: tex, at, alpha, ds, leaf, wind, water, terrain)
static func for_record(pack: Dictionary, r: Dictionary, instanced := false) -> Material:
	if r.get("terrain", false):
		return terrain(pack)
	if r.get("water", false):
		return water(pack, r)
	var blend: bool = r.get("alpha", 1.0) < 1.0
	var key := "%s|%s|%s|%s|%s|%s|%s|%s" % [pack.name, r.get("tex", -1), r.get("at", 0), r.get("alpha", 1), r.get("ds", false), r.get("leaf", 0), r.get("wind", 0), instanced]
	if cache.has(key):
		return cache[key]
	var m := ShaderMaterial.new()
	m.shader = lit_shader("cull_disabled" if r.get("ds", false) else "cull_back", blend)
	var tex := LRData.texture(pack, int(r.get("tex", -1)))
	if tex:
		m.set_shader_parameter("tex", tex)
		m.set_shader_parameter("use_tex", true)
		m.set_shader_parameter("flipv", int(pack.meta.textures[int(r.tex)].flip) == 1)
	m.set_shader_parameter("at", r.get("at", 0.0))
	m.set_shader_parameter("wind", r.get("wind", 0.0))
	m.set_shader_parameter("leaf", r.get("leaf", 0.0))
	m.set_shader_parameter("alpha", r.get("alpha", 1.0))
	m.set_shader_parameter("instanced", instanced)
	m.set_shader_parameter("proc_far", detail)
	if pack.name == "vehicles":
		m.set_shader_parameter("grime", 1.0)
		m.set_shader_parameter("paint", 1.0)
	if blend:
		m.render_priority = 1
	cache[key] = m
	return m

static var terrain_mat: ShaderMaterial

static func terrain(pack: Dictionary) -> ShaderMaterial:
	if terrain_mat and terrain_mat.get_meta("pack", "") == pack.name:
		return terrain_mat
	var m := ShaderMaterial.new()
	m.shader = shader("terrain", TERRAIN.replace("{NOISE}", NOISE).replace("{BEAM}", BEAM))
	var tp: Dictionary = pack.meta.sc.tp
	for k in [["grassA", "grassA"], ["grassB", "grassB"], ["dry", "dry"], ["rockC", "rock"], ["snowC", "snow"], ["sandC", "sand"], ["gravC", "grav"]]:
		var c := LRData.lin(tp[k[1]])
		if pack.name == "mining" and k[1] == "sand":   # a browner red for the flats
			c = LRData.lin(0x8e5a40)
		if pack.name == "mining":   # the red desert reads too bright and orange under Godot's lighting
			var l := (c.r + c.g + c.b) / 3.0
			c = Color(lerpf(c.r, l, 0.25), lerpf(c.g, l, 0.25), lerpf(c.b, l, 0.25)) * 0.7
		m.set_shader_parameter(k[0], Vector3(c.r, c.g, c.b))
	m.set_meta("pack", pack.name)
	m.set_shader_parameter("proc_far", detail)
	terrain_mat = m
	return m

static var water_waves := 5

static func set_water_quality(n: int) -> void:
	water_waves = n
	for m in water_mats:
		if is_instance_valid(m):
			m.set_shader_parameter("waves", n)

static func water(pack: Dictionary, r: Dictionary) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = shader("water", WATER.replace("{NOISE}", NOISE))
	var c: Array = r.get("col", [0.02, 0.1, 0.12])
	var s: Array = r.get("sh", c)
	m.set_shader_parameter("water_col", Vector3(c[0], c[1], c[2]))
	m.set_shader_parameter("shallow_col", Vector3(s[0], s[1], s[2]))
	m.render_priority = 2
	m.set_shader_parameter("waves", water_waves)
	water_mats.append(m)
	return m

static func v(c: Color) -> Vector3:
	return Vector3(c.r, c.g, c.b)
