"""Bake Little Railway's procedural worlds and vehicles into data files for the Godot version.

The web game (www/) builds every engine, carriage, track, terrain, station and prop in code.
This script runs it in headless Chromium, captures the geometry it builds, and writes
godot/data/*.json + *.bin (+ textures as PNG) which the Godot game loads at runtime.

Usage:  python3 tools/export_godot.py            (needs: pip install playwright numpy; playwright install chromium)
"""
import asyncio, base64, json, os, sys, struct, zlib
import numpy as np
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'godot', 'data')
CHUNK = 256.0   # static geometry is cut into CHUNK x CHUNK metre tiles so Godot can cull it

JS = r"""
(()=>{
if(!window.__expPatched){window.__expPatched=true;
  const oUp=upGeo;window.upGeo=g=>{const o=oUp(g);o.cpu=g;return o};
  const oMk=makeTex;window.makeTex=(c,o)=>{const t=oMk(c,o);t.__png=c.toDataURL('image/png');t.__flip=1;t.__rep=!!(o&&o.repeat);return t};
  const oA=alphaTex;window.alphaTex=(size,draw)=>{let cap=null;const oc=document.createElement.bind(document);
    const t=oA(size,(x,S)=>{draw(x,S);cap=x.canvas});
    const im=cap.getContext('2d').getImageData(0,0,size,size),d=im.data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>128){r+=d[i];g+=d[i+1];b+=d[i+2];n++}n=n||1;
    for(let i=0;i<d.length;i+=4)if(d[i+3]<8){d[i]=r/n;d[i+1]=g/n;d[i+2]=b/n}
    const c2=document.createElement('canvas');c2.width=c2.height=size;c2.getContext('2d').putImageData(im,0,0);t.__png=c2.toDataURL('image/png');t.__flip=0;return t};
}
window.__EXP=function(kind,arg){
  const parts=[];let off=0;const put=a=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength).slice();const o=off;parts.push(b);off+=b.byteLength;const pad=(4-off%4)%4;if(pad){parts.push(new Uint8Array(pad));off+=pad}return[o,a.length]};
  const F32=a=>a instanceof Float32Array?a:new Float32Array(a);
  const texs=[],texMap=new Map();const tid=t=>{if(!t)return -1;if(!texMap.has(t)){texMap.set(t,texs.length);texs.push({png:t.__png,flip:t.__flip,rep:t.__rep})}return texMap.get(t)};
  const meshes=[],mMap=new Map(),gMap=new Map();
  const geoRec=geo=>{if(gMap.has(geo))return gMap.get(geo);const g=geo.cpu;if(!g)throw new Error('mesh without cpu copy');
    const r={p:put(F32(g.p)),n:put(F32(g.n)),c:put(F32(g.c)),m:put(F32(g.m)),u:put(F32(g.u)),i:put(g.i instanceof Uint32Array?g.i:new Uint32Array(g.i))};gMap.set(geo,r);return r};
  const mesh=m=>{if(!m)return -1;if(mMap.has(m))return mMap.get(m);
    const r={...geoRec(m.geo),
      tex:tid(m.tex),at:m.at||0,alpha:m.alpha===undefined?1:m.alpha,ds:!!m.ds,leaf:m.leaf||0,wind:m.wind||0,cast:m.cast!==false,water:!!m.water,terrain:!!m.terrain};
    if(m.far)r.far=true;if(m.col)r.col=Array.from(m.col);if(m.sh)r.sh=Array.from(m.sh);
    if(m.inst){r.inst={mats:put(F32(m.inst.mats)),cols:put(F32(m.inst.cols)),n:m.inst.n,dyn:!!m.inst.dyn}}
    meshes.push(r);mMap.set(m,meshes.length-1);return meshes.length-1};
  const A=a=>Array.from(a);const Fr=F=>({at:A(F.at),R:A(F.R)});
  let out={};
  if(kind==='world'){
    const job=JOBS.find(j=>j.id===arg);buildWorld(job);
    const sc={};for(const k in SC){const v=SC[k];if(typeof v!=='function'&&k!=='pts'&&k!=='stations'&&k!=='flatSpots')sc[k]=v}
    const tr={L:TR.L,N:TR.N,ds:TR.ds,closed:!!TR.closed,P:put(new Float32Array(TR.P.flat())),T:put(new Float32Array(TR.T.flat())),Rt:put(new Float32Array(TR.Rt.flat())),flag:put(new Float32Array(TR.flag))};
    const hf={GX0,GZ0,GNX,GNZ,TST,HF:put(F32(HF)),GRASSW:put(F32(GRASSW)),DTF:put(F32(DTF))};
    const statics=STATIC.map(s=>({m:mesh(s.m),M:A(s.M)}));
    const anims=ANIMS.map(a=>{
      if(a.deck)return{type:'tt',s:a.s,end:a.end,C:A(a.C),F:Fr(a.F),deck:mesh(a.deck)};
      if(a.mh)return{type:'crane',s:a.s,lat:a.lat,th:a.th,Ht:a.Ht,Rch:a.Rch,sg:a.sg,hookY:a.hookY,mb:mesh(a.mb),mh:mesh(a.mh),mg:mesh(a.mg),ml:mesh(a.ml),rope:mesh(a.rope)};
      if(a.stacks)return{type:'barge',F:Fr(a.F),s0:a.s0,mesh:mesh(a.mesh),ml:mesh(a.ml)};
      if(a.path)return{type:'conveyor'};
      return{type:'unknown'}});
    /* the conveyor keeps its ship meshes in a closure: capture them by calling draw() */
    ANIMS.forEach((a,k)=>{if(a.path){const L=[];a.fill=1e-6;a.draw(L);a.fill=0;anims[k]={type:'conveyor',path:a.path.map(A),ship:mesh(L[0].m),shipM:A(L[0].M),hold:mesh(L[1].m),lumps:mesh(L[2].m),nl:L[2].m.inst.n,holdAt:a.holdAt}}});
    const sites={};for(const k in SITES){const v=SITES[k];if(k==='tt')sites.tt=v.map(t=>ANIMS.indexOf(t));else if(v&&typeof v==='object'&&ANIMS.includes(v))sites[k]={anim:ANIMS.indexOf(v)};else sites[k]=v}
    const stn=STN.map(st=>({name:st.name,s:st.s,ps:st.ps,PL:st.PL,i0:st.i0,n:st.n,under:!!st.under,style:st.style||''}));
    let people=null;if(PEOPLE){people={a:mesh(PEOPLE.a),b:mesh(PEOPLE.b),list:PEOPLE.list.map(p=>[p.hx,p.y,p.hz,p.ex,p.ez,p.yaw,p.s0,STN.findIndex(st=>st.people.includes(p))])}}
    out={job:A([job.id]),sc,tr,hf,statics,terrain:mesh(TERRAIN),water:mesh(WATER),trees:TREES.map(mesh),anims,sites,stn,people,
      boats:BOATS.map(b=>({m:mesh(b.m),x:b.x,z:b.z,yaw:b.yaw,ph:b.ph})),fogb:FOGB,wires:!!WIRES};
  }else{
    const V=v=>{finishV(v);return{body:mesh(v.body),fine:mesh(v.fine),dec:mesh(v.dec),glass:mesh(v.glass),inter:mesh(v.inter),len:v.len,bh:v.bh,cab:v.cab,smoke:v.smoke,lamps:v.lamps||[],rod:v.rod||null,kind:v.kind||'',soot:v.soot||null,
      parts:v.parts.map(p=>({m:mesh(p.m),kind:p.kind,x:p.x,y:p.y,z:p.z,r:p.r||0,side:p.side||1,scale:p.scale||0,dz:p.dz||0,ph:p.ph||0}))}};
    /* wheels built before the export hook (the game's own first train) have no CPU copy: build them again */
    for(const k in WCACHE)delete WCACHE[k];
    const vs={};
    vs['steam']=V(buildEngineV('steam'));vs['tender']=V(buildTender());vs['diesel']=V(buildEngineV('diesel'));
    vs['electric']=V(waratahCar(true,false));vs['rearcab']=V(flipV(waratahCar(true,false)));
    vs['hst']=V(hstPowerCar());vs['rearcab_hst']=V(flipV(hstPowerCar()));
    vs['bigboy']=V(buildBigBoy());vs['dda40x']=V(buildDDA40X());vs['ea']=V(buildEA(false));vs['booster_ea']=V(buildEA(true));vs['qj']=V(buildQJ());vs['tender_qj']=V(buildQJTender());vs['hudson']=V(buildHudson());vs['re460']=V(buildRe460());vs['rearcab_re460']=V(flipV(ewCoach(0,true)));vs['tender_hudson']=V(buildHudsonTender());vs['tender_bigboy']=V(buildBigBoyTender());
    vs['shinkansen']=V(Object.assign(shinkansenCar(true,false)));vs['rearcab_shinkansen']=V(flipV(shinkansenCar(true,false)));vs['zero']=V(zeroCar(true,false));vs['rearcab_zero']=V(flipV(zeroCar(true,false)));
    for(const e of['steam','diesel','electric','shinkansen','hst','ea','zero','hudson','re460'])for(const i of[0,1])vs['coach|'+e+'|'+i]=V(buildCar('coach',e,i));
    vs['wclass']=V(buildWClass());vs['zclass']=V(buildZClass());vs['gclass']=V(gModule('front'));vs['gmid_gclass']=V(gModule('mid'));vs['rearcab_gclass']=V(flipV(gModule('front')));vs['cablecar']=V(buildCableCar());
    for(const k of['sedan','hatch','suv','ute','van'])for(let c=0;c<8;c++)vs['car|'+k+'|'+c]=V(buildRoadCar(k,c));
    vs['logcar']=V(buildCar('logcar','steam',0));vs['ore']=V(buildCar('ore','diesel',0));vs['coal']=V(buildCar('coal','diesel',0));
    out={vehicles:vs,engines:ENGINES,jobs:JOBS};
  }
  out.meshes=meshes;out.textures=texs;
  const blob=new Uint8Array(off);let o=0;for(const p of parts){blob.set(p,o);o+=p.byteLength}
  let s='';const CH=0x8000;for(let i=0;i<blob.length;i+=CH)s+=String.fromCharCode.apply(null,blob.subarray(i,i+CH));
  return{json:JSON.stringify(out),bin:btoa(s)}};
})();
"""

def arr(bin_, rec, dt):
    o, n = rec
    return np.frombuffer(bin_, dtype=dt, count=n, offset=o)

class Writer:
    """Collects zlib-compressed arrays into one .bin; records are [offset, compressed size, raw size, count, kind].
    kinds: v3 / v2 / f32 / i32 (raw little-endian), c8 (RGBA8, turned into Colors by Godot's Image conversion)."""
    def __init__(self): self.parts = []; self.off = 0; self.cache = {}
    def put(self, a, kind):
        a = np.ascontiguousarray(a); raw = a.tobytes()
        key = (kind, hash(raw), len(raw))
        if key in self.cache: return self.cache[key]
        z = zlib.compress(raw, 6); o = self.off
        self.parts.append(z); self.off += len(z)
        cnt = {'v3': len(raw) // 12, 'v2': len(raw) // 8, 'f32': len(raw) // 4, 'i32': len(raw) // 4, 'c8': len(raw) // 4}[kind]
        rec = [o, len(z), len(raw), cnt, kind]; self.cache[key] = rec
        return rec
    def data(self): return b''.join(self.parts)

def enc_c8(C, A):
    """albedo stored with a square-root curve so dark linear colours keep precision; alpha channel carries A"""
    q = np.empty((len(C), 4), np.uint8)
    q[:, :3] = np.clip(np.round(np.sqrt(np.clip(C, 0, 1)) * 255), 0, 255)
    q[:, 3] = np.clip(np.round(np.clip(A, 0, 1) * 255), 0, 255)
    return q

def emit(W, P, N, C, Mm, U, I, textured, terrain=False):
    rec = {'p': W.put(P.astype(np.float32), 'v3'), 'n': W.put(N.astype(np.float32), 'v3')}
    if terrain:   # c = grass,rock,snow weights; m = sand,gravel,ao
        rec['c'] = W.put(enc_c8(C, Mm[:, 2]), 'c8'); rec['m'] = W.put(Mm[:, :2].astype(np.float32), 'v2')
    else:         # c = linear albedo; m = mode*2+rough, metal, emissive
        rec['c'] = W.put(enc_c8(C, Mm[:, 1]), 'c8'); rec['m'] = W.put(Mm[:, [0, 2]].astype(np.float32), 'v2')
    if textured: rec['u'] = W.put(U.astype(np.float32), 'v2')
    T = I.reshape(-1, 3).astype(np.int64)
    # Some parts were built mirrored, which turns their triangles inside out (missing walls and roofs).
    # Wind every triangle so it faces the way its vertex normals point...
    cr = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    nn = N[T[:, 0]] + N[T[:, 1]] + N[T[:, 2]]
    bad = np.einsum('ij,ij->i', cr, nn) < 0
    T[bad] = T[bad][:, [0, 2, 1]]
    # ...then reverse them all, because Godot treats clockwise as front-facing
    rec['i'] = W.put(T[:, [0, 2, 1]].astype(np.int32).reshape(-1), 'i32')
    return rec

PROPS = ('tex', 'at', 'alpha', 'ds', 'leaf', 'wind', 'cast', 'water', 'terrain', 'col', 'sh', 'far')

def geom(bin_, r):
    return (arr(bin_, r['p'], np.float32).reshape(-1, 3), arr(bin_, r['n'], np.float32).reshape(-1, 3),
            arr(bin_, r['c'], np.float32).reshape(-1, 3), arr(bin_, r['m'], np.float32).reshape(-1, 3),
            arr(bin_, r['u'], np.float32).reshape(-1, 2), arr(bin_, r['i'], np.uint32).reshape(-1))

def copy_mesh(W, bin_, r):
    o = {k: r[k] for k in PROPS if k in r}
    P, N, C, Mm, U, I = geom(bin_, r)
    o.update(emit(W, P, N, C, Mm, U, I, r['tex'] >= 0, r.get('terrain')))
    if 'inst' in r:
        I_ = r['inst']; n = I_['n']
        M = arr(bin_, I_['mats'], np.float32).reshape(n, 4, 4)   # column-major: M[k][col][row]
        cols = arr(bin_, I_['cols'], np.float32).reshape(n, 3)
        buf = np.zeros((n, 16), np.float32)
        for row in range(3):
            buf[:, row * 4:row * 4 + 3] = M[:, 0:3, row]; buf[:, row * 4 + 3] = M[:, 3, row]
        buf[:, 12:15] = cols; buf[:, 15] = 1
        o['inst'] = {'buf': W.put(buf.reshape(-1), 'f32'), 'n': n, 'dyn': I_['dyn']}
    return o

def chunk_meshes(W, bin_, items, meshes):
    """Merge static meshes by material, transform to world, and cut into CHUNK tiles by triangle centre."""
    groups = {}
    for it in items:
        r = meshes[it['m']]
        key = tuple(r.get(k) for k in ('tex', 'at', 'alpha', 'ds', 'leaf', 'wind', 'cast', 'water', 'terrain', 'far'))
        P, N, C, Mm, U, I = geom(bin_, r)
        P = P.astype(np.float64); N = N.astype(np.float64)
        M = np.array(it['M'], dtype=np.float64).reshape(4, 4)
        if not np.allclose(M, np.eye(4)):
            R = M[:3, :3].T; t = M[3, :3]
            P = P @ R.T + t; N = N @ np.linalg.inv(R)
            N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        groups.setdefault(key, []).append((P, N, C, Mm, U, I.reshape(-1, 3), r))
    out = []
    for key, lst in groups.items():
        base = 0; Ps, Ns, Cs, Ms, Us, Is = [], [], [], [], [], []
        for P, N, C, Mm, U, I, r in lst:
            Ps.append(P); Ns.append(N); Cs.append(C); Ms.append(Mm); Us.append(U); Is.append(I.astype(np.int64) + base); base += len(P)
        P = np.concatenate(Ps); N = np.concatenate(Ns); C = np.concatenate(Cs); Mm = np.concatenate(Ms); U = np.concatenate(Us); I = np.concatenate(Is)
        cen = P[I].mean(axis=1)
        cell = np.floor(cen[:, [0, 2]] / CHUNK).astype(np.int64)
        ids = cell[:, 0] * 100003 + cell[:, 1]
        r0 = lst[0][6]
        for cid in np.unique(ids):
            T = I[ids == cid]
            used, inv = np.unique(T.ravel(), return_inverse=True)
            rec = {k: r0[k] for k in PROPS if k in r0}
            rec.update(emit(W, P[used], N[used], C[used], Mm[used], U[used], inv, r0['tex'] >= 0, r0.get('terrain')))
            pu = P[used]; rec['aabb'] = [float(v) for v in np.concatenate([pu.min(0), pu.max(0) - pu.min(0)])]
            out.append(rec)
    return out

def track_arrays(W, bin_, d):
    return {k: (W.put(arr(bin_, v, np.float32), 'f32') if isinstance(v, list) else v) for k, v in d.items()}

def save_textures(name, texs):
    names = []
    for k, t in enumerate(texs):
        fn = f'{name}_tex{k}.pngd'
        with open(os.path.join(OUT, fn), 'wb') as f:
            f.write(base64.b64decode(t['png'].split(',', 1)[1]))
        names.append({'file': fn, 'flip': t.get('flip', 0), 'rep': bool(t.get('rep'))})
    return names

def finish(name, js, bin_, world):
    W = Writer()
    meshes = js['meshes']
    if world:
        out = {k: v for k, v in js.items() if k not in ('meshes', 'textures', 'statics', 'tr', 'hf', 'terrain')}
        out['tr'] = track_arrays(W, bin_, js['tr']); out['hf'] = track_arrays(W, bin_, js['hf'])
        st = chunk_meshes(W, bin_, js['statics'], meshes)
        te = chunk_meshes(W, bin_, [{'m': js['terrain'], 'M': [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}], meshes)
        for c in te: c['terrain'] = True
        out['chunks'] = st + te
        used = set([js['water']] + js['trees'] + [b['m'] for b in js['boats']])
        if js['people']: used |= {js['people']['a'], js['people']['b']}
        for a in js['anims']:
            for k in ('deck', 'mb', 'mh', 'mg', 'ml', 'rope', 'mesh', 'ship', 'hold', 'lumps'):
                if k in a: used.add(a[k])
        out['meshes'] = [copy_mesh(W, bin_, r) if k in used else None for k, r in enumerate(meshes)]
    else:
        out = {k: v for k, v in js.items() if k not in ('meshes', 'textures')}
        out['meshes'] = [copy_mesh(W, bin_, r) for r in meshes]
    out['textures'] = save_textures(name, js['textures'])
    with open(os.path.join(OUT, name + '.bin'), 'wb') as f: f.write(W.data())
    with open(os.path.join(OUT, name + '.json'), 'w') as f: json.dump(out, f, separators=(',', ':'))
    if out.get('chunks') and out.get('trees') is not None:   # merge chunks and tree tiles to cut draw calls
        sys.path.insert(0, os.path.dirname(__file__)); import optimise_pack; optimise_pack.optimise(os.path.join(OUT, name))
    print(name, 'meshes', len(out['meshes']), 'chunks', len(out.get('chunks', [])), 'bin MB', round(W.off / 1e6, 1))


AUDIO_JS = r"""
async()=>{
  const SR=32000,out={};
  const enc=buf=>{const d=buf.getChannelData(0);let pk=0;for(const v of d)pk=Math.max(pk,Math.abs(v));const k=pk>1?1/pk:1;const b=new Int16Array(d.length);for(let i=0;i<d.length;i++)b[i]=Math.max(-32767,Math.min(32767,d[i]*k*32767));
    const u=new Uint8Array(b.buffer);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return{pcm:btoa(s),gain:pk>1?pk:1}};
  const keep={ctx:AU.ctx,mst:AU.mst,nb:AU.nb,hn:AU.hn,on:AU.on};const eng=ENG;
  async function R(name,dur,fn,e){const c=new OfflineAudioContext(1,Math.round(SR*dur),SR);AU.ctx=c;AU.mst=c.createGain();AU.mst.gain.value=1;AU.mst.connect(c.destination);
    const nb=c.createBuffer(1,SR*2,SR),d=nb.getChannelData(0);let seed=7;for(let i=0;i<d.length;i++){seed=(seed*16807)%2147483647;d[i]=seed/1073741823.5-1}AU.nb=nb;AU.hn=null;if(e)ENG=ENGINES.find(q=>q.id===e);
    fn(c);out[name]=enc(await c.startRendering())}
  const osc=(c,type,f,g,dest)=>{const o=c.createOscillator();o.type=type;o.frequency.value=f;const gn=c.createGain();gn.gain.value=g;o.connect(gn);gn.connect(dest);o.start(0);return o};
  const noiseLoop=(c,f,t)=>{const s=c.createBufferSource();s.buffer=AU.nb;s.loop=true;const fl=c.createBiquadFilter();fl.type=t;fl.frequency.value=f;s.connect(fl);fl.connect(AU.mst);s.start(0)};
  await R('chuff',.3,()=>AU.burst(1050,'bandpass',.9,.5,.22));
  await R('click',.08,()=>AU.burst(2600,'highpass',1,.5,.05,.002));
  await R('ding',1.4,()=>AU.ding());await R('bell',.35,()=>AU.bell());await R('chime',1.0,()=>AU.chime());await R('sad',1.0,()=>AU.sad());
  await R('notch',.12,()=>AU.notch());
  for(const e of['steam','diesel','electric']){await R('brake_on_'+e,1.6,()=>AU.brakeApply(),e);await R('brake_off_'+e,1.6,()=>AU.brakeRelease(),e);await R('horn_'+e,4.0,()=>AU.hornOn(),e)}
  await R('stop_thud',.5,()=>{AU.tone([52],'sine',.18,.05,.005,.3);AU.burst(160,'lowpass',1,.12,.35,.005)});
  await R('bump',.7,()=>{AU.burst(140,'lowpass',1,.45,.6,.003);AU.burst(2400,'bandpass',3,.15,.25,.002)});
  await R('pour',.4,()=>AU.burst(480,'lowpass',.8,.3,.35,.01));
  await R('wind',2,c=>noiseLoop(c,500,'lowpass'));await R('hiss',2,c=>noiseLoop(c,3500,'highpass'));await R('brake_rub',2,c=>noiseLoop(c,240,'lowpass'));
  await R('diesel_a',2,c=>{const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;lp.connect(AU.mst);osc(c,'sawtooth',47,1,lp)});
  await R('diesel_b',2,c=>{const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;lp.connect(AU.mst);osc(c,'square',94,1,lp)});
  await R('elec_a',2,c=>osc(c,'sine',120,1,AU.mst));await R('elec_b',2,c=>osc(c,'triangle',240,1,AU.mst));
  await R('squeal',2,c=>{osc(c,'sine',3000,1,AU.mst);osc(c,'triangle',4400,1,AU.mst);const s=c.createBufferSource();s.buffer=AU.nb;s.loop=true;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=3200;bp.Q.value=8;s.connect(bp);bp.connect(AU.mst);s.start(0)});
  Object.assign(AU,keep);ENG=eng;return{rate:SR,clips:out}}
"""

async def shot(pg, sel, path, hide_css=''):
    await pg.add_style_tag(content=hide_css) if hide_css else None
    el = await pg.query_selector(sel)
    await el.screenshot(path=path, omit_background=True)

async def export_ui(pg):
    UI = os.path.join(OUT, 'ui'); os.makedirs(UI, exist_ok=True)
    lay = {}
    # sounds
    r = await pg.evaluate(AUDIO_JS)
    SND = os.path.join(OUT, 'snd'); os.makedirs(SND, exist_ok=True)
    meta = {'rate': r['rate'], 'clips': {}}
    for k, v in r['clips'].items():
        open(os.path.join(SND, k + '.pcm'), 'wb').write(base64.b64decode(v['pcm'])); meta['clips'][k] = {'gain': v['gain']}
    json.dump(meta, open(os.path.join(SND, 'sounds.json'), 'w'))
    # engine thumbnails and job pictures for the menu
    th = await pg.evaluate("Object.fromEntries(ENGINES.map(e=>[e.id,THUMB[e.id]]))")
    for k, v in th.items(): open(os.path.join(UI, f'thumb_{k}.pngd'), 'wb').write(base64.b64decode(v.split(',', 1)[1]))
    for j in ['logging', 'country', 'mining', 'mountain', 'sydney']:
        await pg.evaluate(f"""(()=>{{let d=document.getElementById('__art');if(!d){{d=document.createElement('div');d.id='__art';d.style.cssText='position:fixed;left:0;top:0;width:640px;height:400px;z-index:99';document.body.appendChild(d)}}d.innerHTML=jobArt('{j}');d.firstChild.style.cssText='width:640px;height:400px;display:block'}})()""")
        await (await pg.query_selector('#__art')).screenshot(path=os.path.join(UI, f'job_{j}.png'))
    await pg.evaluate("document.getElementById('__art').remove()")
    # HUD pieces for each engine theme
    for eng, job in [('steam', 'country'), ('diesel', 'mining'), ('electric', 'sydney')]:
        await pg.evaluate(f"__LR.toMenu();__LR.SEL.eng=ENGINES.findIndex(e=>e.id==='{eng}');__LR.SEL.job='{job}';__LR.startGame()")
        for _ in range(90):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate("__LR.running"): break
        await pg.evaluate("paused=true;document.querySelector('#c').style.visibility='hidden';document.querySelector('#mini').style.visibility='hidden';document.body.style.background='transparent';document.documentElement.style.background='transparent';$('#mbox').classList.remove('show');$('#toast').classList.remove('show')")
        await pg.wait_for_timeout(500)
        async def css(c):
            await pg.evaluate("(c)=>{let s=document.getElementById('__hide');if(!s){s=document.createElement('style');s.id='__hide';document.head.appendChild(s)}s.textContent=c}", c)
            await pg.wait_for_timeout(120)
        async def cap(sel, name, c=''):
            await css(c); await (await pg.query_selector(sel)).screenshot(path=os.path.join(UI, name + '.png'), omit_background=True)
        rect = lambda sel: pg.evaluate(f"(()=>{{const r=document.querySelector('{sel}').getBoundingClientRect();return[r.x,r.y,r.width,r.height]}})()")
        L = {}
        if eng != 'electric':
            await cap('#gauge', f'gauge_{eng}', '#ndl{visibility:hidden}')
            await pg.evaluate("$('#ndl').setAttribute('transform','rotate(0 100 100)')")
            await cap('#gauge', f'needle_{eng}', '#gauge,#gauge *{filter:none!important;box-shadow:none!important;background:none!important}'+'#gauge svg *{visibility:hidden} #gauge svg #ndl,#gauge svg #ndl *{visibility:visible}')
            L['dirtext'] = await rect('#gDir') if eng == 'steam' else None
            if eng == 'diesel': L['lampF'] = await rect('#gF'); L['lampR'] = await rect('#gR')
            await css('#gDir{visibility:hidden}' if eng == 'steam' else '#gF,#gR{visibility:hidden}')
            await cap('#gauge', f'gauge_{eng}', '#ndl{visibility:hidden}' + ('#gDir{visibility:hidden}' if eng == 'steam' else '#gF,#gR{visibility:hidden}'))
            # a face for each dial range this look is used with (the Big Boy's 120, the InterCity 125's 240, ...)
            theme_of = {'steam': 'steam', 'bigboy': 'steam', 'diesel': 'diesel', 'hst': 'diesel', 'dda40x': 'diesel', 'ea': 'diesel', 'qj': 'steam', 'hudson': 'steam'}
            dials = await pg.evaluate("ENGINES.map(e=>[e.id,e.dial])")
            for eid, dial in dials:
                if theme_of.get(eid) == eng:
                    await pg.evaluate(f"ENG.dial={dial};buildGauge()")
                    await cap('#gauge', f'gauge_{eng}_{int(dial)}', '#ndl{visibility:hidden}' + ('#gDir{visibility:hidden}' if eng == 'steam' else '#gF,#gR{visibility:hidden}'))
        else:
            L['lim'] = await rect('#dgLim')
            await pg.evaluate("$('#dgNum').textContent='';$('#dgDir').textContent='';$('#dgPw').textContent='';$('#dgBr').textContent='';$('#dgLim').style.visibility='hidden';$('#dgBar').querySelectorAll('i').forEach(b=>b.className='')")
            L['num'] = await rect('#dgNum'); L['dir'] = await rect('#dgDir'); L['pw'] = await rect('#dgPw'); L['br'] = await rect('#dgBr')
            L['bars'] = await pg.evaluate("[...$('#dgBar').querySelectorAll('i')].map(b=>{const r=b.getBoundingClientRect();return[r.x,r.y,r.width,r.height]})")
            await cap('#gauge', f'gauge_{eng}')
        L['gauge'] = await rect('#gauge')
        await cap('#lever', f'lever_{eng}', '#lvH{visibility:hidden}')
        await cap('#lvH', f'handle_{eng}', '#lever>*:not(#lvH){visibility:hidden}#lever{background:none!important;border-color:transparent!important;box-shadow:none!important}')
        L['lever'] = await rect('#lever'); L['handle'] = await rect('#lvH')
        await cap('#brake', f'brake_{eng}'); await pg.evaluate("$('#brake').classList.add('on')"); await cap('#brake', f'brake_on_{eng}'); await pg.evaluate("$('#brake').classList.remove('on')")
        L['brake'] = await rect('#brake')
        await cap('#hornW', f'cord_{eng}', '#hornH{visibility:hidden}'); await cap('#hornH', f'hornh_{eng}')
        L['hornW'] = await rect('#hornW'); L['hornH'] = await rect('#hornH')
        lay[eng] = L
    await css('')
    # theme-independent buttons
    for m in range(3):
        await pg.evaluate(f"setCam({m})")
        for k in range(3): await cap(f'#camCol .cb[data-cam="{k}"]', f'cam{k}_{"on" if k == m else "off"}')
    lay['cam'] = [await rect(f'#camCol .cb[data-cam="{k}"]') for k in range(3)]
    await cap('#dirB', 'dir_fwd'); await pg.evaluate("G.gear=-1;updHUD(true)"); await cap('#dirB', 'dir_rev'); await pg.evaluate("G.gear=1;updHUD(true)")
    lay['dirB'] = await rect('#dirB')
    await cap('#pause', 'pause'); await cap('#misB', 'mission'); lay['pause'] = await rect('#pause'); lay['misB'] = await rect('#misB'); lay['pax'] = await rect('#pax'); lay['mini'] = await rect('#mini')
    lay['viewport'] = [915, 412]
    json.dump(lay, open(os.path.join(UI, 'layout.json'), 'w'), indent=1)
    from PIL import Image
    for e in ('steam', 'diesel'):
        fn = os.path.join(UI, f'needle_{e}.png'); im = Image.open(fn).convert('RGBA'); a = np.array(im); a[a[:, :, 3] < 90] = 0; Image.fromarray(a).save(fn)
    for f in os.listdir(UI):
        if f.endswith('.png'): os.replace(os.path.join(UI, f), os.path.join(UI, f[:-4] + '.pngd'))
    print('ui', len(os.listdir(UI)), 'files; sounds', len(meta['clips']))
    import subprocess   # the engine, rail and horn sounds are synthesised separately
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'make_sounds.py')], check=True)

async def main():
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1:]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        pg = await b.new_page(viewport={"width": 915, "height": 412}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://" + os.path.join(ROOT, 'www', 'index.html')); await pg.wait_for_timeout(6000)
        await pg.evaluate(JS)
        jobs = ['vehicles', 'logging', 'country', 'mining', 'mountain', 'sydney', 'shinkansen', 'coal', 'melbourne', 'highlands', 'sanfrancisco', 'ui']
        for j in jobs:
            if only and j not in only: continue
            if j == 'ui': await export_ui(pg); continue
            r = await pg.evaluate(f"__EXP('{'veh' if j=='vehicles' else 'world'}','{j}')")
            finish(j, json.loads(r['json']), base64.b64decode(r['bin']), j != 'vehicles')
        if errs: print('ERRORS', errs)
        await b.close()

asyncio.run(main())
