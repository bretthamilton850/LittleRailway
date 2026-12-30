"""Bake the game's engines, wagons and routes into data files for Godot.

The scripts in models/ build every engine, carriage, track, terrain, station and prop in code.
This script loads them (models/export.html) in headless Chromium, captures the geometry they build,
and writes godot/data/*.json + *.bin (+ textures as PNG), which the Godot game loads at runtime.

Usage:  python3 tools/export_godot.py [vehicles] [route ...]   (no names: everything)
        needs pip install playwright numpy scipy pillow zstandard; playwright install chromium
        (or set CHROME to an installed Chrome or Chromium)
"""
import asyncio, base64, json, os, sys, struct
import numpy as np
from packing import pack
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'godot', 'data')
PAGE = os.path.join(ROOT, 'models', 'export.html')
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
    const jb=JOBS.find(j=>j.id===arg||j.scenes&&Object.values(j.scenes).includes(arg)),job=jb.id===arg?jb:{...jb,id:arg,eng:Object.keys(jb.scenes).find(e=>jb.scenes[e]===arg)};   // a job with a scene for each engine (the Chicago limiteds)
    buildWorld(job);
    const sc={};for(const k in SC){const v=SC[k];if(typeof v!=='function'&&k!=='pts'&&k!=='stations'&&k!=='flatSpots')sc[k]=v}
    const tr={L:TR.L,N:TR.N,ds:TR.ds,closed:!!TR.closed,P:put(new Float32Array(TR.P.flat())),T:put(new Float32Array(TR.T.flat())),Rt:put(new Float32Array(TR.Rt.flat())),flag:put(new Float32Array(TR.flag))};
    const hf={GX0,GZ0,GNX,GNZ,TST,HF:put(F32(HF)),GRASSW:put(F32(GRASSW)),DTF:put(F32(DTF))};
    const statics=STATIC.map(s=>({m:mesh(s.m),M:A(s.M)}));
    const anims=ANIMS.map(a=>{
      if(a.gantry)return{type:'gantry',look:a.look,s:a.s,x:a.x,Ht:a.Ht,hookY:a.hookY,still:!!a.still,mb:mesh(a.mb),mt:mesh(a.mt),mg:mesh(a.mg),rope:mesh(a.rope),ml:a.ml.map(mesh),picks:a.picks};
      if(a.ship)return{type:'ship',F:Fr(a.F),mesh:mesh(a.mesh),ml:a.ml.map(mesh),bays:a.bays,rows:a.rows,y0:a.y0,cap:a.cap||120};
      if(a.freight)return{type:'freight',ml:a.ml.map(mesh),walks:a.walks,chutes:a.chutes};
      if(a.deck)return{type:'tt',s:a.s,end:a.end,C:A(a.C),F:Fr(a.F),deck:mesh(a.deck)};
      if(a.mh)return{type:'crane',s:a.s,lat:a.lat,th:a.th,Ht:a.Ht,Rch:a.Rch,sg:a.sg,hookY:a.hookY,mb:mesh(a.mb),mh:mesh(a.mh),mg:mesh(a.mg),ml:mesh(a.ml),rope:mesh(a.rope)};
      if(a.stacks)return{type:'barge',F:Fr(a.F),s0:a.s0,mesh:mesh(a.mesh),ml:mesh(a.ml)};
      if(a.path)return{type:'conveyor'};
      return{type:'unknown'}});
    /* the conveyor keeps its ship meshes in a closure: capture them by calling draw() */
    ANIMS.forEach((a,k)=>{if(a.path){const L=[];a.fill=1e-6;a.draw(L);a.fill=0;anims[k]={type:'conveyor',path:a.path.map(A),ship:mesh(L[0].m),shipM:A(L[0].M),hold:mesh(L[1].m),lumps:mesh(L[2].m),nl:L[2].m.inst.n,holdAt:a.holdAt}}});
    const sites={};for(const k in SITES){const v=SITES[k];if(k==='tt')sites.tt=v.map(t=>ANIMS.indexOf(t));else if(v&&typeof v==='object'&&ANIMS.includes(v))sites[k]={anim:ANIMS.indexOf(v)};else sites[k]=v}
    const stn=STN.map(st=>({name:st.name,s:st.s,ps:st.ps,PL:st.PL,i0:st.i0,n:st.n,under:!!st.under,style:st.style||'',br:!!st.br}));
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
    vs['gp9']=V(buildGP9());   // last, so the other vehicles' textures keep their numbers
    vs['f7']=V(buildF7());for(const i of[0,1])vs['coach|f7|'+i]=V(buildCar('coach','f7',i));
    vs['tgv']=V(tgvPowerCar(true));vs['rearcab_tgv']=V(flipV(tgvPowerCar(false)));for(const i of[0,1])vs['coach|tgv|'+i]=V(buildCar('coach','tgv',i));
    for(let k=0;k<6;k++)vs['flat|'+k]=V(buildCar('flat','diesel',k));vs['flat']=vs['flat|0'];   // the Rathole's flatcars, one per kind of load
    vs['class710']=V(class710Car(true));vs['rearcab_class710']=V(flipV(class710Car(true)));for(const i of[0,1])vs['coach|class710|'+i]=V(buildCar('coach','class710',i));
    vs['nrclass']=V(buildNR());for(const i of[0,1])vs['coach|nrclass|'+i]=V(buildCar('coach','nrclass',i));
    vs['black5']=V(buildBlackFive());vs['tender_black5']=V(buildBlackFiveTender());for(const i of[0,1])vs['coach|black5|'+i]=V(buildCar('coach','black5',i));
    vs['gp40']=V(buildGP40());for(const i of[0,1])vs['coach|gp40|'+i]=V(buildCar('coach','gp40',i));
    vs['fortescue']=V(buildFortescue());
    OVC=null;for(const k of[0,1])vs['box|'+k]=V(buildCar('box','',k));vs['hop']=V(buildCar('hop'));for(const k of[0,1])vs['stock|'+k]=V(buildCar('stock','',k));vs['mixed']=vs['flat|0'];   // the Overland Route's mixed freight ('mixed': the longest of them, for check_platforms.py)
    vs['cta7000']=V(ctaCar());vs['rearcab_cta7000']=V(flipV(ctaCar()));for(const i of[0,1])vs['coach|cta7000|'+i]=V(buildCar('coach','cta7000',i));   // every other car turned round: they run in pairs, back to back
    vs['remodelado']=V(buildRemodelado());
    vs['jupiter']=V(buildJupiter());vs['tender_jupiter']=V(buildJupiterTender());for(const i of[0,1])vs['coach|jupiter|'+i]=V(buildCar('coach','jupiter',i));   // 0 the baggage and mail car, 1 the day coaches
    ICE_A=null;vs['ice3']=V(ice3Car(true));vs['rearcab_ice3']=V(flipV(ice3Car(true)));for(const i of[0,1])vs['coach|ice3|'+i]=V(buildCar('coach','ice3',i));   // 1 with a pantograph
    delete E5_A.e5;vs['e5']=V(e5Car(E5S,true));vs['rearcab_e5']=V(flipV(e5Car(E5S,true)));for(const i of[0,1])vs['coach|e5|'+i]=V(buildCar('coach','e5',i));   // 1 with a pantograph
    delete E5_A.e6;vs['e6']=V(e5Car(E6S,true));vs['rearcab_e6']=V(flipV(e5Car(E6S,true)));for(const i of[0,1])vs['coach|e6|'+i]=V(buildCar('coach','e6',i));   // the E6 coupled behind it
    out={vehicles:vs,engines:ENGINES,jobs:JOBS};
  }
  out.meshes=meshes;out.textures=texs;
  const blob=new Uint8Array(off);let o=0;for(const p of parts){blob.set(p,o);o+=p.byteLength}
/* handed over in pieces (__PART): one string of a big route's whole blob takes minutes to pass out of the browser */
  window.__blob=blob;return{json:JSON.stringify(out),size:blob.length}};
window.__PART=async function(o,n){const u=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(new Blob([window.__blob.subarray(o,o+n)]))});return u.slice(u.indexOf(',')+1)};
})();
"""

def arr(bin_, rec, dt):
    o, n = rec
    return np.frombuffer(bin_, dtype=dt, count=n, offset=o)

class Writer:
    """Collects packed arrays (packing.py) into one .bin; records are [offset, compressed size, raw size, count, kind].
    kinds: v3 / v2 / f32 / i32 (raw little-endian), c8 (RGBA8, turned into Colors by Godot's Image conversion)."""
    def __init__(self): self.parts = []; self.off = 0; self.cache = {}
    def put(self, a, kind):
        a = np.ascontiguousarray(a); raw = a.tobytes()
        key = (kind, hash(raw), len(raw))
        if key in self.cache: return self.cache[key]
        z = pack(raw); o = self.off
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
        if key[-1]: cell[:] = 0   # far meshes (mountains, skylines, the far basin) are never culled: keep each whole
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
    k = len(texs)   # ones left over from an earlier, bigger export
    while os.path.exists(old := os.path.join(OUT, f'{name}_tex{k}.pngd')):
        os.remove(old); k += 1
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
            for k in ('deck', 'mb', 'mh', 'mg', 'mt', 'ml', 'rope', 'mesh', 'ship', 'hold', 'lumps'):
                if k in a:
                    if isinstance(a[k], list): used |= set(a[k])   # the river barge and cranes: a mesh per kind of load
                    else: used.add(a[k])
        out['meshes'] = [copy_mesh(W, bin_, r) if k in used else None for k, r in enumerate(meshes)]
    else:
        out = {k: v for k, v in js.items() if k not in ('meshes', 'textures')}
        out['meshes'] = [copy_mesh(W, bin_, r) for r in meshes]
    out['textures'] = save_textures(name, js['textures'])
    with open(os.path.join(OUT, name + '.bin'), 'wb') as f: f.write(W.data())
    with open(os.path.join(OUT, name + '.json'), 'w') as f: json.dump(out, f, separators=(',', ':'))
    if out.get('chunks') and out.get('trees') is not None:   # merge chunks and tree tiles to cut draw calls
        sys.path.insert(0, os.path.dirname(__file__)); import optimise_pack; optimise_pack.optimise(os.path.join(OUT, name))
        import bake_glows; bake_glows.bake(name)   # where the lamps are, for their glow at night
    print(name, 'meshes', len(out['meshes']), 'chunks', len(out.get('chunks', [])), 'bin MB', round(W.off / 1e6, 1))


async def main():
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1:]
    jobs = ['vehicles', 'logging', 'scotsman', 'mining', 'mountain', 'sydney', 'shinkansen', 'coal', 'melbourne', 'highlands', 'sanfrancisco', 'rathole', 'london', 'chicago', 'tgvalpes', 'indianpacific', 'capitol', 'century', 'superchief', 'gotthard', 'overland', 'lisboa', 'pacific', 'cologne', 'tohoku']
    bad = [j for j in only if j not in jobs]
    if bad: sys.exit(f'unknown part {bad}; choose from {jobs}')
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None,
                                    args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        pg = await b.new_page(viewport={"width": 915, "height": 412}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://" + PAGE); await pg.wait_for_timeout(3000)
        if errs: sys.exit(f'models/export.html failed to load: {errs}')
        await pg.evaluate(JS)
        for j in jobs:
            if only and j not in only: continue
            r = await pg.evaluate(f"__EXP('{'veh' if j=='vehicles' else 'world'}','{j}')")
            PART = 12 << 20
            blob = b''.join([base64.b64decode(await pg.evaluate('([o,n])=>__PART(o,n)', [o, PART])) for o in range(0, r['size'], PART)])
            await pg.evaluate('window.__blob=null')
            finish(j, json.loads(r['json']), blob, j != 'vehicles')
        if errs: print('ERRORS', errs)
        await b.close()

asyncio.run(main())
