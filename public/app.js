import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { unzipSync } from 'fflate';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ================= DATA ================= */
const ZIP = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3KNFxFLTfx99H9YLuUnw1s6yYTc/a6c4769a-08d8-479a-a92d-c49a9a4bcec4.zip';
const CDN = 'https://acdn-us.mitiendanube.com/stores/005/753/308/products/';
const STORE = 'https://www.dollarrichkidz.com/productos/';

const ITEMS = [
  { id:'pk', name:'Artillery Plastic Kidz', type:'tee', price:62000, thumb:'kid-adelante-c33e1b99f3137ed0e017909799520502', url:'plastic-kidz-t92jg',
    desc:'Remera negra heavy con el muñeco de visera violeta y cadena dorada al frente. Atrás, DOLLAR x3 en letras violetas. Estampa DTG.', back:true },
  { id:'dd', name:'Artillery Danger Dog', type:'tee', price:62000, thumb:'timo-enojado-7c26f04fe4855d157817909804363740', url:'best-artillery-timo-1x2nr',
    desc:'Remera washed con DOLLAR y el perro mostrando los dientes. Algodón 16/1 pesado, con strass colocados a mano.' },
  { id:'ng', name:'Artillery Negative Girl', type:'tee', price:62000, thumb:'trip-7cd661bb1434cdc20f17909808030582', url:'best-artillery-negative-girl-1wwhb',
    desc:'Remera washed gris con retrato en blanco y negro, DOLLAR en rojo y Rich Kidz en dorado. Gráfica grande, calce boxy.' },
  { id:'ci', name:'Artillery Car & Ice Cream', type:'tee', price:62000, thumb:'autito-y-helado-104e250323a22a7aab17909792391265', url:'autito-y-helado-xh72g',
    desc:'Remera negra heavy con DOLLAR en llamas celestes, cara con dientes de oro, helado y autos rojos. Cuello rib grueso.' },
  { id:'ck', name:'Artillery Camo Kidz', type:'tee', price:62000, thumb:'kid-camo-98b242f9a59c5f942d17909790024703', url:'kid-camo-pzmel',
    desc:'Remera negra con camuflado gris grande al frente y la firma Dollar Rich Kidz. Algodón heavy 16/1, calce boxy.' },
  { id:'mm', name:'Artillery More Money', type:'short', price:100000, thumb:'dollar-adelante-77663f80553183147617909840099665', url:'artillery-more-money-iduyq',
    desc:'Bermuda de jean arena lavado con billetes de dólar que suben desde la botamanga. Cinco bolsillos, pierna ancha, largo a la rodilla.', back:true },
  { id:'gr', name:'Artillery Grey', type:'short', price:100000, thumb:'camo-gris-280170edeb6f74058a17909829779103', url:'artillery-grey-ypssc',
    desc:'Bermuda cargo camuflada gris, blanco y negro en gabardina pesada, con bolsillos cargo y chapita Dollar Rich Kidz.' },
];
const LOOKS = [
  ['img_2852-dc529b988ba43f9b2d17909802716034','Plastic Kidz'],
  ['img_2863-b6519812c2fe5fc31117909803172045','Plastic Kidz · espalda'],
  ['img_2981-5519ebc18ac17882c917909796553538','Car & Ice Cream + Grey'],
  ['img_2821-a1fb3d962cc2d1f43d17909805517741','Danger Dog'],
  ['img_2959-b4ed8068920dabdf9417909790244784','Camo Kidz'],
  ['img_2868-7c22fa6d2592c9052917909809226297','Negative Girl'],
];
const money = n => '$' + Math.round(n).toLocaleString('es-AR');
const thumbURL = (it, s=480) => `${CDN}${it.thumb}-${s}-0.png`;

/* ================= LOADING ================= */
const loaderBar = document.getElementById('loaderBar');
const loaderTxt = document.getElementById('loaderTxt');
const files = {};

async function loadZip(){
  const res = await fetch(ZIP);
  if(!res.ok) throw new Error('zip ' + res.status);
  const total = +res.headers.get('content-length') || 1524122;
  const reader = res.body.getReader();
  const chunks = []; let got = 0;
  for(;;){
    const { done, value } = await reader.read();
    if(done) break;
    chunks.push(value); got += value.length;
    loaderBar.style.width = Math.min(100, got/total*100) + '%';
  }
  const buf = new Uint8Array(got); let o = 0;
  for(const c of chunks){ buf.set(c, o); o += c.length; }
  const un = unzipSync(buf);
  for(const k in un) files[k] = URL.createObjectURL(new Blob([un[k]], { type:'image/webp' }));
}

const texLoader = new THREE.TextureLoader();
const loadTex = url => new Promise((ok, ko) => texLoader.load(url, ok, undefined, ko));

/* ================= GARMENT BUILDER =================
   Volume comes from the photo silhouette: distance to the edge -> thickness,
   plus a gentle body curve and the photo's own folds as real relief. */
function makeNormalMap(img, strength=5){
  const S = 512, w = S, h = Math.round(S*img.height/img.width);
  const c = document.createElement('canvas'); c.width=w; c.height=h;
  const x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(img,0,0,w,h);
  const d = x.getImageData(0,0,w,h).data;
  const L = new Float32Array(w*h);
  for(let i=0;i<w*h;i++) L[i] = (d[i*4]*.3 + d[i*4+1]*.59 + d[i*4+2]*.11)/255 * (d[i*4+3]/255);
  const blur = (src, r) => { // separable box blur, two passes
    const a = src.slice(), t = new Float32Array(w*h), n = 2*r+1;
    for(let pass=0; pass<2; pass++){
      for(let y=0;y<h;y++){ let s=0; for(let i=-r;i<=r;i++) s+=a[y*w+Math.min(w-1,Math.max(0,i))];
        for(let xx=0;xx<w;xx++){ t[y*w+xx]=s/n; s+=a[y*w+Math.min(w-1,xx+r+1)]-a[y*w+Math.max(0,xx-r)]; } }
      for(let xx=0;xx<w;xx++){ let s=0; for(let i=-r;i<=r;i++) s+=t[Math.min(h-1,Math.max(0,i))*w+xx];
        for(let y=0;y<h;y++){ a[y*w+xx]=s/n; s+=t[Math.min(h-1,y+r+1)*w+xx]-t[Math.max(0,y-r)*w+xx]; } }
    }
    return a;
  };
  const lo = blur(L, 7);
  const H = new Float32Array(w*h); for(let i=0;i<w*h;i++) H[i] = L[i]-lo[i];
  const out = new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++) for(let xx=0;xx<w;xx++){
    const g = (X,Y)=>H[Math.min(h-1,Math.max(0,Y))*w+Math.min(w-1,Math.max(0,X))];
    const dx = (g(xx+1,y)-g(xx-1,y))*strength, dy = (g(xx,y+1)-g(xx,y-1))*strength;
    let nx=-dx, ny=dy, nz=1; const l=Math.hypot(nx,ny,nz); nx/=l; ny/=l; nz/=l;
    const i=(y*w+xx)*4; out[i]=(nx*.5+.5)*255; out[i+1]=(ny*.5+.5)*255; out[i+2]=(nz*.5+.5)*255; out[i+3]=255;
  }
  x.putImageData(new ImageData(out,w,h),0,0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

const clothUniforms = { uTime:{ value:0 } };
function clothMaterial(map, normalMap, wave){
  const m = new THREE.MeshStandardMaterial({ map, normalMap, normalScale:new THREE.Vector2(.7,.7), roughness:.88, metalness:0, alphaTest:.5, side:THREE.DoubleSide });
  m.userData.wave = wave;
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = clothUniforms.uTime; sh.uniforms.uWave = wave;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWave;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float hang = clamp((0.9 - position.y)/1.9, 0.0, 1.0);
        float w = uWave * hang * hang;
        transformed.z += sin(position.y*3.1 + uTime*1.7 + position.x*1.4) * 0.03 * w;
        transformed.x += sin(uTime*1.25 + position.y*2.2) * 0.015 * w;`);
  };
  return m;
}

function buildGarment(frontTex, backTex, kind){
  const img = frontTex.image;
  const cols = 120, rows = Math.round(cols*img.height/img.width);
  const nx = cols+1, ny = rows+1;
  const worldH = 2, worldW = worldH*img.width/img.height;
  const c = document.createElement('canvas'); c.width=nx; c.height=ny;
  const x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(img,0,0,nx,ny);
  const px = x.getImageData(0,0,nx,ny).data;
  const N = nx*ny, inside = new Uint8Array(N), lum = new Float32Array(N);
  for(let i=0;i<N;i++){ inside[i] = px[i*4+3] > 110 ? 1 : 0; lum[i] = (px[i*4]+px[i*4+1]+px[i*4+2])/765; }
  // chamfer distance to the edge
  const D = new Float32Array(N); const BIG=1e6;
  for(let i=0;i<N;i++) D[i] = inside[i] ? BIG : 0;
  const at = (i,j) => (i<0||j<0||i>=nx||j>=ny) ? 0 : D[j*nx+i];
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const k=j*nx+i; if(!D[k]) continue;
    D[k] = Math.min(D[k], at(i-1,j)+1, at(i,j-1)+1, at(i-1,j-1)+1.414, at(i+1,j-1)+1.414); }
  for(let j=ny-1;j>=0;j--) for(let i=nx-1;i>=0;i--){ const k=j*nx+i; if(!D[k]) continue;
    D[k] = Math.min(D[k], at(i+1,j)+1, at(i,j+1)+1, at(i+1,j+1)+1.414, at(i-1,j+1)+1.414); }
  let Dmax = 0; for(let i=0;i<N;i++) Dmax = Math.max(Dmax, D[i]);
  // soft fold relief: small-scale vs large-scale luminance (kept subtle)
  const boxLum = r => { const o = new Float32Array(N);
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ let s=0,n=0;
      for(let b=-r;b<=r;b++) for(let a=-r;a<=r;a++){ const ii=i+a,jj=j+b; if(ii<0||jj<0||ii>=nx||jj>=ny||!inside[jj*nx+ii]) continue; s+=lum[jj*nx+ii]; n++; }
      o[j*nx+i] = n ? s/n : 0; } return o; };
  const lumS = boxLum(1), lumBlur = boxLum(5);
  // which grid points we use: inside + 1-ring around it
  const use = new Int32Array(N).fill(-1);
  const isUsed = (i,j)=>{ for(let b=-1;b<=1;b++) for(let a=-1;a<=1;a++){ const ii=i+a,jj=j+b; if(ii>=0&&jj>=0&&ii<nx&&jj<ny&&inside[jj*nx+ii]) return true; } return false; };
  const P = kind==='short' ? { hmax:.12, R:12, bow:.28, dome:.35, relief:.08 } : { hmax:.15, R:13, bow:.36, dome:.4, relief:.08 };
  const fp=[], fu=[], bp=[], bu=[];
  let v = 0;
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
    if(!isUsed(i,j)) continue;
    const k = j*nx+i; use[k] = v++;
    const X = (i/cols-.5)*worldW, Y = (.5-j/rows)*worldH;
    const d = D[k], e = Math.min(d/P.R,1);
    const prof = Math.sqrt(Math.max(0, 1-(1-e)*(1-e)));
    const h = d>0 ? P.hmax*(prof*(1-P.dome) + P.dome*Math.pow(d/Dmax,.8)) : 0;
    const rel = d>0 ? Math.max(-.014, Math.min(.014, (lumS[k]-lumBlur[k]) * P.relief)) * e*e : 0;
    const xn = X/(worldW/2);
    const zb = -P.bow*xn*xn;
    fp.push(X, Y, zb + h + rel); fu.push(i/cols, 1-j/rows);
    bp.push(X, Y, zb - h*.9);    bu.push(1-i/cols, 1-j/rows);
  }
  const idxF=[], idxB=[];
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const a=use[j*nx+i], b=use[j*nx+i+1], cc=use[(j+1)*nx+i], dd=use[(j+1)*nx+i+1];
    if(a<0||b<0||cc<0||dd<0) continue;
    idxF.push(a,cc,b, b,cc,dd); idxB.push(a,b,cc, b,dd,cc);
  }
  const mk = (p,u,idx) => { const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u,2));
    g.setIndex(idx); g.computeVertexNormals(); return g; };
  const wave = { value: 0.35 };
  const group = new THREE.Group();
  const front = new THREE.Mesh(mk(fp,fu,idxF), clothMaterial(frontTex, makeNormalMap(frontTex.image), wave));
  const back  = new THREE.Mesh(mk(bp,bu,idxB), clothMaterial(backTex,  makeNormalMap(backTex.image), wave));
  group.add(front, back);
  group.userData = { wave, worldW, worldH };
  return group;
}

/* ================= SHARED SCENE BITS ================= */
function makeRenderer(canvas, maxDpr=2){
  const r = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, maxDpr));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  return r;
}
function makeLights(scene, renderer){
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;
  const key = new THREE.DirectionalLight(0xfff4e6, 2.2); key.position.set(2.5,3,4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff2a1a, 2.6); rim.position.set(-3,1.5,-3); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xffd34c, 1.2); rim2.position.set(3.5,-1,-2.5); scene.add(rim2);
  scene.add(new THREE.AmbientLight(0xffffff, .25));
  return key;
}
function shadowBlob(){
  const c = document.createElement('canvas'); c.width=c.height=128;
  const x = c.getContext('2d'); const g = x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(0,0,0,.55)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,128,128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6,.7), new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(c), transparent:true, depthWrite:false }));
  m.rotation.x = -Math.PI/2; return m;
}
function dragRotate(canvas, state, onStart){
  let down=false, lx=0, ly=0, pinch=0;
  const pts = new Map();
  canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); down=true; lx=e.clientX; ly=e.clientY; state.vel=0; state.touched=performance.now(); onStart&&onStart(); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if(state.onHover) state.onHover(e);
    if(!down) return;
    pts.set(e.pointerId, e);
    if(pts.size===2 && state.zoomable){
      const [a,b] = [...pts.values()]; const d = Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY);
      if(pinch) state.setZoom(state.zoom * (pinch/d)); pinch = d; return;
    }
    const dx = e.clientX-lx, dy = e.clientY-ly; lx=e.clientX; ly=e.clientY;
    state.angle += dx*0.011; state.vel = dx*0.011;
    if(state.zoomable && state.zoom < .8) state.pan = THREE.MathUtils.clamp(state.pan + dy*0.006, -.85, .85);
    else state.tilt = THREE.MathUtils.clamp(state.tilt + dy*0.003, -.25, .25);
    state.touched = performance.now();
  });
  const up = e => { pts.delete(e.pointerId); if(pts.size<2) pinch=0; if(!pts.size) down=false; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  if(state.zoomable) canvas.addEventListener('wheel', e => { e.preventDefault(); state.setZoom(state.zoom*(1+e.deltaY*0.0015)); }, { passive:false });
}

/* ================= MAIN STAGE ================= */
const stageCanvas = document.getElementById('stageCanvas');
const renderer = makeRenderer(stageCanvas);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
const keyLight = makeLights(scene, renderer);
const blob = shadowBlob(); blob.position.y = -1.18; scene.add(blob);
const holder = new THREE.Group(); scene.add(holder);

const st = { angle:0, vel:0, tilt:0, pan:0, zoom:1, zoomable:true, touched:0, target:null,
  setZoom(z){ this.zoom = THREE.MathUtils.clamp(z,.42,1.15); zoomBtn.classList.toggle('on', this.zoom<.8); if(this.zoom>=.8) this.pan*=.0; } };
const zoomBtn = document.getElementById('zoomBtn');
const hint = document.getElementById('hint');
let pointer = { x:0, y:0 };
st.onHover = e => { const r = stageCanvas.getBoundingClientRect(); pointer.x = (e.clientX-r.left)/r.width*2-1; pointer.y = -((e.clientY-r.top)/r.height*2-1); };
dragRotate(stageCanvas, st, () => hint.classList.add('off'));

const garments = {}; const texCache = {};
async function getTex(id){
  if(texCache[id]) return texCache[id];
  const [f,b] = await Promise.all([loadTex(files[id+'_f.webp']), loadTex(files[id+'_b.webp'])]);
  for(const t of [f,b]){ t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
  return texCache[id] = { f, b };
}
// Modelo 3D hecho en Blender (GLB). Si el archivo no está, se usa el armado desde la foto.
let pkModel = null;
function loadPKModel(){
  if(!pkModel) pkModel = new GLTFLoader().loadAsync('models/remera_plastickidz.glb').then(g => {
    const obj = g.scene;
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const s = 2 / size.y; // misma altura de referencia que el armado desde la foto
    obj.scale.setScalar(s); obj.position.copy(c).multiplyScalar(-s);
    const root = new THREE.Group(); root.add(obj); return root;
  }).catch(() => null);
  return pkModel;
}
async function getGarment(id){
  if(garments[id]) return garments[id];
  const it = ITEMS.find(i=>i.id===id);
  if(id === 'pk'){ const m = await loadPKModel(); if(m) return garments[id] = m; }
  const t = await getTex(id);
  return garments[id] = buildGarment(t.f, t.b, it.type);
}

let current = 0, currentObj = null, swapAnim = null;
async function show(i, dir=1){
  current = (i+ITEMS.length)%ITEMS.length;
  const it = ITEMS[current];
  renderProduct(it);
  const g = (await getGarment(it.id)).clone();
  g.userData = { ...garments[it.id].userData };
  const old = currentObj; currentObj = g;
  holder.add(g); g.scale.setScalar(.001);
  swapAnim = { t0:performance.now(), old, neu:g, dir };
  st.angle = -dir*Math.PI*1.2; st.vel = 0; st.target = 0;
  flipTxt.textContent = 'Ver espalda'; flipBtn.classList.remove('on');
  // preload neighbours
  getGarment(ITEMS[(current+1)%ITEMS.length].id); getGarment(ITEMS[(current+ITEMS.length-1)%ITEMS.length].id);
}

const flipBtn = document.getElementById('flipBtn'), flipTxt = document.getElementById('flipTxt');
flipBtn.onclick = () => {
  const turns = Math.round(st.angle/Math.PI);
  const showingBack = Math.abs(turns)%2===1;
  st.target = (turns + 1) * Math.PI;
  const willBack = !showingBack;
  flipTxt.textContent = willBack ? 'Ver frente' : 'Ver espalda';
  flipBtn.classList.toggle('on', willBack);
  hint.classList.add('off');
};
zoomBtn.onclick = () => { st.setZoom(st.zoom < .8 ? 1 : .5); if(st.zoom<.8) st.pan = .35; };
document.getElementById('prevBtn').onclick = () => show(current-1, -1);
document.getElementById('nextBtn').onclick = () => show(current+1, 1);
addEventListener('keydown', e => { if(e.key==='ArrowRight') show(current+1,1); if(e.key==='ArrowLeft') show(current-1,-1); });

function resize(r, cam, canvas, fitH, fitW){
  const w = canvas.clientWidth, h = canvas.clientHeight; if(!w||!h) return;
  r.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix();
  const t = Math.tan(THREE.MathUtils.degToRad(cam.fov/2));
  cam.userData.dist = Math.max(fitH/2/t, fitW/2/(t*cam.aspect));
}
const ease = t => 1-Math.pow(1-t,3);
let stageVisible = true;
new IntersectionObserver(es => stageVisible = es[0].isIntersecting).observe(stageCanvas);

let lastNow = 0, K = 1;
function tickStage(now){
  if(!stageVisible) return;
  const idle = now - st.touched > 2500;
  if(st.target !== null){ st.angle += (st.target - st.angle)*(1-Math.pow(.9,K)); if(Math.abs(st.target-st.angle)<.002) st.target=null; }
  else if(idle){ st.angle += Math.sin(now*.00055)*.0016; st.tilt *= .97; }
  else { st.angle += st.vel*K; st.vel *= Math.pow(.93,K); }
  if(currentObj){
    currentObj.rotation.y = st.angle; currentObj.rotation.x = st.tilt;
    currentObj.position.y = Math.sin(now*.0012)*.025;
    const w = currentObj.userData.wave; if(w) w.value += ((.35 + Math.min(1.6, Math.abs(st.vel)*28)) - w.value)*.08;
    // keep the flip label honest after manual drags
    if(st.target===null){ const back = Math.abs(Math.round(st.angle/Math.PI))%2===1; flipTxt.textContent = back ? 'Ver frente' : 'Ver espalda'; flipBtn.classList.toggle('on', back); }
  }
  if(swapAnim){
    const t = Math.min(1,(now-swapAnim.t0)/750), e = ease(t);
    swapAnim.neu.scale.setScalar(.001 + e*.999);
    if(swapAnim.old){ swapAnim.old.scale.setScalar(Math.max(.001,1-e*1.4)); swapAnim.old.position.x = -swapAnim.dir*e*1.6; swapAnim.old.rotation.y += swapAnim.dir*.12; }
    if(t>=1){ if(swapAnim.old) holder.remove(swapAnim.old); swapAnim = null; }
  }
  const d = camera.userData.dist * st.zoom;
  camera.position.set(0, st.pan*1.0, d); camera.lookAt(0, st.pan*1.0, 0);
  keyLight.position.set(2.5 + pointer.x*2.5, 3 + pointer.y*2, 4);
  renderer.render(scene, camera);
}

/* ================= PRODUCT PANEL ================= */
const $ = id => document.getElementById(id);
let size = null;
function renderProduct(it){
  $('pKicker').textContent = it.type==='tee' ? 'Remera · Heavy 16/1 · DTG' : 'Bermuda · Best Artillery';
  $('pName').textContent = it.name;
  $('pDesc').textContent = it.desc + (it.back ? '' : ' Espalda lisa.');
  $('pPrice').textContent = money(it.price);
  $('pCuotas').textContent = `6 cuotas sin interés de ${money(it.price/6)}`;
  $('pTransfer').textContent = money(it.price*.8);
  $('storeLink').href = STORE + it.url + '/';
  $('idxNow').textContent = String(current+1).padStart(2,'0');
  const sizes = it.type==='tee' ? ['1','2','3','4','5'] : ['42','45','48'];
  size = null;
  $('sizeRow').innerHTML = sizes.map(s=>`<button class="size" data-s="${s}">${s}</button>`).join('');
  $('guideBtn').style.visibility = it.type==='tee' ? 'visible' : 'hidden';
  document.querySelectorAll('.thumb').forEach((t,k)=>t.classList.toggle('on', k===current));
  const on = document.querySelector('.thumb.on'), row = $('thumbs');
  if(on && innerWidth<900) row.scrollTo({ left: on.offsetLeft - row.clientWidth/2 + on.clientWidth/2, behavior:'smooth' });
}
$('sizeRow').addEventListener('click', e => { const b = e.target.closest('.size'); if(!b) return;
  size = b.dataset.s; document.querySelectorAll('.size').forEach(x=>x.classList.toggle('on', x===b)); });
$('thumbs').innerHTML = ITEMS.map((it,k)=>`<button class="thumb" data-k="${k}" role="tab" aria-label="${it.name}"><span class="n">${String(k+1).padStart(2,'0')}</span><img src="${thumbURL(it,240)}" alt="" loading="lazy"></button>`).join('');
$('thumbs').addEventListener('click', e => { const b = e.target.closest('.thumb'); if(!b) return; const k=+b.dataset.k; if(k!==current) show(k, k>current?1:-1);
  document.getElementById('drop').scrollIntoView({ behavior:'smooth' }); });

/* ================= BAG ================= */
const bag = [];
function toast(msg){ const t=$('toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('on'), 2200); }
function renderBag(){
  $('bagCount').textContent = bag.length;
  $('bagBtn').classList.remove('bump'); void $('bagBtn').offsetWidth; $('bagBtn').classList.add('bump');
  if(!bag.length){ $('bagItems').innerHTML = '<p class="empty">Todavía no agregaste nada.</p>'; $('bagTotal').textContent='$0'; $('bagTransfer').textContent=''; return; }
  $('bagItems').innerHTML = bag.map((b,k)=>`<div class="bag-item"><img src="${thumbURL(b.it,240)}" alt=""><div><b>${b.it.name}</b>Talle ${b.size}${b.note?' · '+b.note:''} · ${money(b.price)}</div><button data-k="${k}">Quitar</button></div>`).join('');
  const tot = bag.reduce((s,b)=>s+b.price,0);
  $('bagTotal').textContent = money(tot);
  $('bagTransfer').textContent = `${money(tot*.8)} con transferencia · ${tot>=100000?'envío gratis':'envío gratis desde $100.000'}`;
  $('checkoutBtn').href = STORE + bag[0].it.url + '/';
}
$('bagItems').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if(!b) return; bag.splice(+b.dataset.k,1); renderBag(); });
const openBag = o => { $('drawer').classList.toggle('open',o); $('scrim').classList.toggle('on',o); $('drawer').setAttribute('aria-hidden', !o); };
$('bagBtn').onclick = () => openBag(true); $('closeBag').onclick = () => openBag(false); $('scrim').onclick = () => openBag(false);
$('addBtn').onclick = () => {
  if(!size){ toast('Elegí tu talle'); document.querySelector('.size')?.focus(); $('sizeRow').animate([{transform:'translateX(0)'},{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'translateX(0)'}],{duration:300}); return; }
  const it = ITEMS[current]; bag.push({ it, size, price:it.price }); renderBag(); toast(`${it.name} · talle ${size} al carrito`);
};
$('guideBtn').onclick = () => $('guide').classList.add('on');
$('guideX').onclick = () => $('guide').classList.remove('on');
$('guide').onclick = e => { if(e.target.id==='guide') $('guide').classList.remove('on'); };

/* ================= FIT BUILDER ================= */
const fitCanvas = $('fitCanvas');
const fitR = makeRenderer(fitCanvas, 1.5);
const fitScene = new THREE.Scene();
const fitCam = new THREE.PerspectiveCamera(30, 1, .1, 50);
const fitKey = makeLights(fitScene, fitR);
const fitBlob = shadowBlob(); fitBlob.scale.set(.9,1,1); fitBlob.position.y = -2.05; fitScene.add(fitBlob);
const fitGroup = new THREE.Group(); fitScene.add(fitGroup);
const fs = { angle:0, vel:0, tilt:0, pan:0, zoom:1, zoomable:false, touched:0 };
dragRotate(fitCanvas, fs);
const tees = ITEMS.filter(i=>i.type==='tee'), shorts = ITEMS.filter(i=>i.type==='short');
let fitTop = 'pk', fitBottom = 'mm', fitObjs = {}, fitVisible = false, fitBuilt = false;
new IntersectionObserver(es => { fitVisible = es[0].isIntersecting; if(fitVisible && !fitBuilt && files['pk_f.webp']){ fitBuilt = true; updateFit(); } }, { rootMargin:'200px' }).observe(fitCanvas);
$('pickTop').innerHTML = tees.map(it=>`<button class="pick${it.id===fitTop?' on':''}" data-id="${it.id}" aria-label="${it.name}"><img src="${thumbURL(it,240)}" alt="" loading="lazy"></button>`).join('');
$('pickBottom').innerHTML = shorts.map(it=>`<button class="pick${it.id===fitBottom?' on':''}" data-id="${it.id}" aria-label="${it.name}"><img src="${thumbURL(it,240)}" alt="" loading="lazy"></button>`).join('');
$('pickTop').onclick = e => { const b=e.target.closest('.pick'); if(!b) return; fitTop=b.dataset.id; markPick('pickTop',b); updateFit(); };
$('pickBottom').onclick = e => { const b=e.target.closest('.pick'); if(!b) return; fitBottom=b.dataset.id; markPick('pickBottom',b); updateFit(); };
const markPick = (row,b) => document.querySelectorAll('#'+row+' .pick').forEach(x=>x.classList.toggle('on', x===b));
async function updateFit(){
  const [t,b] = await Promise.all([getGarment(fitTop), getGarment(fitBottom)]);
  fitGroup.clear();
  const top = t.clone(), bot = b.clone();
  // real proportions: tee ~70cm long, bermuda ~55cm -> 2 : 1.57
  bot.scale.setScalar(.8); bot.position.set(0, -1.12, -.04);
  top.position.set(0, .62, .05);
  fitGroup.add(bot, top);
  fitObjs = { top, bot, wave:t.userData.wave };
  const ti = ITEMS.find(i=>i.id===fitTop), bi = ITEMS.find(i=>i.id===fitBottom);
  const sum = ti.price + bi.price;
  $('fitWas').textContent = money(sum); $('fitNow').textContent = money(sum*.9);
  $('fitNum').textContent = String(tees.indexOf(ti)*shorts.length + shorts.indexOf(bi) + 1).padStart(3,'0');
  fs.angle = -Math.PI*.9; fs.vel = 0;
}
$('fitAdd').onclick = () => {
  const ti = ITEMS.find(i=>i.id===fitTop), bi = ITEMS.find(i=>i.id===fitBottom);
  bag.push({ it:ti, size:'a elegir', price:ti.price*.9, note:'fit' }, { it:bi, size:'a elegir', price:bi.price*.9, note:'fit' });
  renderBag(); toast('Fit agregado con 10% off'); openBag(true);
};
function tickFit(now){
  if(!fitVisible || !fitBuilt) return;
  const idle = now - fs.touched > 2500;
  if(idle){ fs.angle += (0 - fs.angle)*(1-Math.pow(.97,K)) + Math.sin(now*.0005)*.002; fs.tilt*=.95; } else { fs.angle += fs.vel*K; fs.vel *= Math.pow(.93,K); }
  fitGroup.rotation.y = fs.angle; fitGroup.rotation.x = fs.tilt;
  if(fitObjs.wave) fitObjs.wave.value += ((.35 + Math.min(1.6, Math.abs(fs.vel)*28)) - fitObjs.wave.value)*.08;
  fitCam.position.set(0, -.2, fitCam.userData.dist); fitCam.lookAt(0,-.2,0);
  fitR.render(fitScene, fitCam);
}

/* ================= LOOKBOOK ================= */
$('lookStrip').innerHTML = LOOKS.map(([f,c])=>`<figure><img src="${CDN}${f}-1024-1024.jpg" alt="${c}" loading="lazy"><figcaption>${c}</figcaption></figure>`).join('');

/* ================= LOOP ================= */
function onResize(){
  resize(renderer, camera, stageCanvas, 2.5, 2.6);
  resize(fitR, fitCam, fitCanvas, 4.25, 2.9);
}
addEventListener('resize', onResize);
function loop(now){
  clothUniforms.uTime.value = now/1000;
  K = lastNow ? Math.min(4, (now-lastNow)/16.67) : 1; lastNow = now;
  tickStage(now); tickFit(now);
  requestAnimationFrame(loop);
}

(async () => {
  try{
    await loadZip();
    loaderTxt.textContent = 'Armando las prendas…';
    onResize();
    await show(0, 1);
    $('loader').classList.add('done');
    if(fitVisible && !fitBuilt){ fitBuilt = true; updateFit(); }
    requestAnimationFrame(loop);
    setTimeout(()=>hint.classList.add('off'), 7000);
  }catch(err){
    console.error(err); loaderTxt.textContent = 'No se pudo cargar. Recargá la página.';
  }
})();
