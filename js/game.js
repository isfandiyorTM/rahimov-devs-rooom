/* Before the bell: the game. Loaded as a module by index.html, after js/lang.js
   (the text in both languages), sites.js (poster links) and assets.js (pictures). */
const $=id=>document.getElementById(id);
const tr=window.tr;
const step=(p,t)=>{document.querySelector('#bar i').style.width=p+'%';$('lt').textContent=t;return new Promise(r=>setTimeout(r,20))};
let THREE,mergeGeometries,RoundedBoxGeometry,RoomEnvironment;
try{
  THREE=await import('three'); await step(40,tr('loadControls'));
  [{mergeGeometries},{RoundedBoxGeometry},{RoomEnvironment}]=await Promise.all([
    import('three/addons/utils/BufferGeometryUtils.js'),
    import('three/addons/geometries/RoundedBoxGeometry.js'),import('three/addons/environments/RoomEnvironment.js')]);
  await Promise.race([Promise.all([document.fonts.load('800 40px Inter'),document.fonts.load('600 20px Inter')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
  await step(60,tr('loadDesks'));
}catch(e){$('load').innerHTML=`<b>${tr('engineFail')}</b><span>${tr('engineFailText')}</span>`;throw e}

/* ---------- Measurements in metres, solved from the seven photos.
   Origin: middle of the poster wall at floor level. x right, y up, z towards the door. ---------- */
const W=5.12,H=3.1,D=7.1,PAINT=1.94,DESK=.75;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, jit=a=>(rnd()-.5)*2*a;

/* ---------- Renderer ---------- */
const phone=matchMedia('(pointer:coarse)').matches;
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
// Built-in graphics (Intel UHD, basic Radeon, phones) slow down badly when every pixel works out the light of
// four shadow-casting lamps. There the light is baked instead (see "Baked light" below). Decide once, before
// anything is drawn: changing it later makes the browser rebuild every material, a freeze of several seconds.
const gpu=(()=>{try{const g=renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)||''}catch{return''}})();
const gfx=(()=>{try{return JSON.parse(localStorage.getItem('bell-gfx'))||'auto'}catch{return'auto'}})(); // Settings → Graphics
const seen=phone||/intel|uhd|iris|hd graphics|radeon\(tm\) graphics|vega|mali|adreno|powervr|swiftshader|llvmpipe|basic render/i.test(gpu)&&!/nvidia|geforce|quadro|radeon rx|radeon pro|\barc\b/i.test(gpu);
const weak=gfx==='low'||gfx!=='high'&&seen;
renderer.setPixelRatio(Math.min(devicePixelRatio,phone?1.5:weak?1:2));
renderer.toneMapping=THREE.NeutralToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
$('stage').append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#0f1513');
if(!weak)scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
const cam=new THREE.PerspectiveCamera(50,1,.03,120);
const ANISO=Math.min(8,renderer.capabilities.getMaxAnisotropy());

/* ---------- Canvas textures ---------- */
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c}
const live=[];function liveTex(w,h,draw){const c=canvas(w,h,draw),t=tex(c);live.push(()=>{draw(c.getContext('2d'),w,h);t.needsUpdate=true});return t}
function tex(c,{srgb=true,rx=1,ry=1,ox=0,oy=0,wrap=false}={}){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANISO;if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.offset.set(ox,oy);return t}
function image(src,o){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(tex(canvas(i.width,i.height,g=>g.drawImage(i,0,0)),o));i.onerror=no;i.src=src})}

const floorCanvas=canvas(phone?1024:2048,phone?1450:2900,(g,w,h)=>{
  const s=w/W;g.fillStyle='#918970';g.fillRect(0,0,w,h);
  for(let i=0;i<260;i++){const x=rnd()*w,y=rnd()*h,r=(.15+rnd()*.5)*s,k=g.createRadialGradient(x,y,0,x,y,r);const c=['96,92,86','122,108,72','108,104,92','74,72,66','134,122,92'][i%5];k.addColorStop(0,`rgba(${c},.25)`);k.addColorStop(1,`rgba(${c},0)`);g.fillStyle=k;g.fillRect(x-r,y-r,2*r,2*r)}
  // stone chips, denser in cloudy patches as in the real floor
  const blobs=Array.from({length:70},()=>[rnd()*w,rnd()*h,(.2+rnd()*.45)*s]);
  const cols=['#cfc8b6','#bdb6a4','#ded8c8','#a99a78','#8f8a7c','#c2ae84','#5d5a52'];
  const chip=(x,y,r)=>{g.beginPath();const n=5+(rnd()*3|0),a0=rnd()*6;for(let i=0;i<n;i++){const a=a0+i/n*6.283,q=r*(.6+rnd()*.6);g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q*.8)}g.fill()};
  for(let i=0;i<60000;i++){let x,y;if(rnd()<.62){const b=blobs[rnd()*70|0],a=rnd()*6.283,q=Math.sqrt(rnd())*b[2];x=b[0]+Math.cos(a)*q;y=b[1]+Math.sin(a)*q}else{x=rnd()*w;y=rnd()*h}
    g.globalAlpha=.5+rnd()*.5;g.fillStyle=cols[rnd()*7|0];chip(x,y,(.0026+rnd()*rnd()*.0125)*s)}
  g.globalAlpha=1;g.strokeStyle='#4a463c';g.lineWidth=.006*s;for(const m of[-2.5,-1.29,-.07,1.15,2.37]){g.beginPath();g.moveTo((m+W/2)*s,0);g.lineTo((m+W/2)*s,h);g.stroke()}
  g.globalAlpha=1
});
function wallCanvas(len){return canvas(Math.round(len*170),Math.round(H*170),(g,w,h)=>{const s=170,py=h-PAINT*s;
  g.fillStyle='#f3f4f4';g.fillRect(0,0,w,h);g.fillStyle='#e9e5d8';g.beginPath();g.moveTo(0,h);g.lineTo(0,py);let y=py;for(let x=0;x<=w;x+=3){y+=jit(.7)+(py-y)*.2;g.lineTo(x,y)}g.lineTo(w,h);g.fill();
  for(let i=0;i<90;i++){const x=rnd()*w,yy=rnd()*h,r=20+rnd()*110,k=g.createRadialGradient(x,yy,0,x,yy,r),c=rnd()<.5?'255,255,255':'190,182,160';k.addColorStop(0,`rgba(${c},.07)`);k.addColorStop(1,`rgba(${c},0)`);g.fillStyle=k;g.fillRect(x-r,yy-r,2*r,2*r)}

  const k=g.createLinearGradient(0,h-90,0,h);k.addColorStop(0,'rgba(110,100,76,0)');k.addColorStop(1,'rgba(110,100,76,.07)');g.fillStyle=k;g.fillRect(0,h-90,w,90)})}
const stucco=canvas(512,512,(g,w)=>{g.fillStyle='#777';g.fillRect(0,0,w,w);for(let i=0;i<5200;i++){const v=90+rnd()*150|0,x=rnd()*w,y=rnd()*w,a=2+rnd()*7,b=1.5+rnd()*5,r=rnd()*3;g.fillStyle=`rgba(${v},${v},${v},.34)`;for(const dx of[0,-w,w])for(const dy of[0,-w,w]){if(x+dx<-9||x+dx>w+9||y+dy<-9||y+dy>w+9)continue;g.beginPath();g.ellipse(x+dx,y+dy,a,b,r,0,7);g.fill()}}});
const tileC=canvas(256,256,(g,w)=>{g.fillStyle='#e4e4de';g.fillRect(0,0,w,w);for(let i=0;i<2600;i++){g.fillStyle=rnd()<.5?'rgba(255,255,255,.35)':'rgba(150,150,140,.16)';g.fillRect(rnd()*w,rnd()*w,1+rnd()*3,1+rnd()*2)}g.strokeStyle='#b3bbbe';g.lineWidth=9;g.strokeRect(0,0,w,w);g.strokeStyle='#9aa2a4';g.lineWidth=1.5;g.strokeRect(5,5,w-10,w-10)});

/* ---------- Baked light (simple graphics) ----------
   Every standard material is drawn with three.js's cheap unlit shader. Its light is worked out once per corner
   (vertex), not per pixel: the room's soft light plus the lamps, without shadows. The floor and the walls have
   the lamps' light and shadows baked into a texture while loading (bakeLight, below). */
const BK={bP:{value:[]},bK:{value:0},gP:{value:[]},gC:{value:new THREE.Color()},gK:{value:0},rP:{value:new THREE.Vector3()},rK:{value:0},
  sky:{value:new THREE.Color()},gnd:{value:new THREE.Color()},hK:{value:0},amb:{value:0}},
  ENV=1; // the room's soft reflected light, measured off full graphics: white matte gets 1.6 facing up, 1.15 sideways, .7 down
if(weak){const P=THREE.MeshStandardMaterial.prototype,B=THREE.ShaderLib.basic,U='uniform vec3 bP[4],gP[3],gC,rP,sky,gnd;uniform float bK,gK,rK,hK,amb;\nvarying vec3 vLit;\n';
  const lamp=(p,k,r)=>`l=${p}-wp;d=length(l);vLit+=${k}*max(dot(n,l/d),0.)/max(d*d,.01)${r?`*pow2(saturate(1.-pow4(d/${r}.)))`:''};`;
  const vs=U+B.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
  {vec3 wp=(modelMatrix*vec4(transformed,1.)).xyz,n=normalize(mat3(modelMatrix)*normal),l;float d;
   vLit=hK*mix(gnd,sky,.5*n.y+.5)+amb*PI*(1.15+.45*n.y);
   #ifndef USE_LIGHTMAP
   for(int i=0;i<4;i++){${lamp('bP[i]','bK')}}
   for(int i=0;i<3;i++){${lamp('gP[i]','gK*gC',5)}}
   ${lamp('rP','rK',6)}
   #endif
   vLit*=RECIPROCAL_PI;}`);
  const fs=U+B.fragmentShader.replace(/#ifdef USE_LIGHTMAP[\s\S]*?#include <aomap_fragment>/,`reflectedLight.indirectDiffuse=vLit;
  #include <aomap_fragment>
  #ifdef USE_LIGHTMAP
  reflectedLight.indirectDiffuse+=texture2D(lightMap,vLightMapUv).rgb*bK/3.;
  #endif`);
  if(vs===U+B.vertexShader||fs===U+B.fragmentShader)throw new Error('three.js shaders changed');
  P.onBeforeCompile=s=>{Object.assign(s.uniforms,BK);s.vertexShader=vs;s.fragmentShader=fs};P.customProgramCacheKey=()=>'baked'}

/* ---------- Materials ---------- */
const std=(color,roughness=.6,metalness=0,x={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...x});
const M={
 top:std('#f0f0ee',.32),edge:std('#dcdcd9',.5),frame:std('#1a1b1d',.55,.3),
 white:std('#eceef0',.38),black:std('#17181b',.5),key:std('#222326',.62),silver:std('#c6cace',.34,.45),dark:std('#0c0d0f',.4),
 leg:std('#333d47',.42,.45),tip:std('#22b32f',.5),chrome:std('#d4d7da',.16,1),leather:std('#1b1c1f',.48),
 cable:std('#141416',.6),orange:std('#c9672a',.6),pipe:std('#d9c983',.7),winframe:std('#2c2321',.45,.2),reveal:std('#ecc9c0',.9),
 door:std('#232830',.42,.35),glass:new THREE.MeshStandardMaterial({color:'#dfe9ea',transparent:true,opacity:.13,roughness:.06,metalness:0,depthWrite:false}),
 lamp:new THREE.MeshBasicMaterial({color:'#ffffff'}),halo:new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:'#ffffff'}),lampOff:std('#d9dad6',.5),rim:std('#ffffff',.5),
 sky:new THREE.MeshBasicMaterial({color:'#fff4f1',toneMapped:false}),slab:std('#2a302d',.9),cap:std('#cfcdc2',.8),strip:std('#3a3e42',.7),
 off:std('#14171b',.16)
};
const chairMap=tex(canvas(512,1024,(g,w,h)=>{g.fillStyle='#2aa836';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=rnd()<.5?'rgba(255,255,255,.035)':'rgba(0,40,0,.05)';g.fillRect(rnd()*w,rnd()*h,2,2)}
  g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.beginPath();g.ellipse(w/2,h*.19,w*.135,h*.03,0,0,7);g.fill()}));
M.chair=std('#ffffff',.34,0,{map:chairMap,alphaTest:.5});

/* ---------- Geometry builder: collects parts by material, then merges ---------- */
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const P90=Math.PI/2;
class Build{
  constructor(){this.m=new Map()}
  add(mat,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0){let g=geo.index?geo.toNonIndexed():geo.clone();for(const k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z));this.m.has(mat)||this.m.set(mat,[]);this.m.get(mat).push(g);return this}
  box(mat,w,h,d,x,y,z,rx,ry,rz){return this.add(mat,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)}
  rbox(mat,w,h,d,r,x,y,z,rx,ry,rz){return this.add(mat,new RoundedBoxGeometry(w,h,d,2,r),x,y,z,rx,ry,rz)}
  cyl(mat,r,h,x,y,z,rx,ry,rz,n=20,r2=r){return this.add(mat,new THREE.CylinderGeometry(r,r2,h,n),x,y,z,rx,ry,rz)}
  tube(mat,pts,r=.003,seg=24,n=6){return this.add(mat,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',.4),seg,r,n))}
  bar(mat,a,b,t){const A=V(...a),B=V(...b),d=B.clone().sub(A),g=new THREE.BoxGeometry(t,t,d.length());g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,0,1),d.clone().normalize()));const c=A.add(B).multiplyScalar(.5);return this.add(mat,g,c.x,c.y,c.z)}
  parts(){this.done??=[...this.m].map(([mat,l])=>[mergeGeometries(l),mat]);return this.done}
  make(name){const o=new THREE.Group();o.name=name;for(const[g,m]of this.parts()){const e=new THREE.Mesh(g,m);e.castShadow=!m.transparent&&!m.isMeshBasicMaterial;e.receiveShadow=true;o.add(e)}return o}
}

/* ---------- Furniture ---------- */
function deskB(w=.79,d=.6){const b=new Build(),h=DESK,t=.036,x=w/2-.028,z=d/2-.03;
  b.rbox(M.top,w-.003,t,d,.003,0,h-t/2,0);
  for(const s of[-x,x]){for(const e of[-z,z])b.box(M.frame,.04,h-t,.04,s,(h-t)/2,e);
    b.box(M.frame,.04,.035,2*z,s,.05,0);b.box(M.frame,.035,.03,2*z,s,h-t-.016,0);
    b.bar(M.frame,[s,.07,-z],[s,h-.06,z],.028);b.bar(M.frame,[s-.002,.07,z],[s-.002,h-.06,-z],.028)}
  b.box(M.frame,2*x,.035,.03,0,h-t-.02,-z);b.box(M.frame,2*x,.03,.025,0,h-t-.02,z);
  b.cyl(M.white,.034,.004,w*.32,h+.001,-d*.2);b.cyl(M.dark,.018,.005,w*.32,h+.002,-d*.2);return b}

const chairB=(()=>{const b=new Build();
  // S-shaped shell: profile from the top of the back down to the front of the seat, [z, y, half width, side curl]
  const P=[[.262,.822,.115,.0],[.256,.808,.165,.012],[.243,.77,.2,.026],[.226,.715,.208,.034],[.208,.65,.19,.036],[.197,.585,.165,.034],[.196,.53,.158,.03],[.183,.482,.17,.026],[.14,.449,.19,.022],[.06,.436,.205,.016],[-.05,.44,.208,.012],[-.14,.446,.2,.008],[-.195,.436,.18,.002],[-.215,.418,.13,0]];
  const c=new THREE.CatmullRomCurve3(P.map(p=>V(0,p[1],p[0]))),wc=new THREE.CatmullRomCurve3(P.map((p,i)=>V(p[2],p[3],i)));
  const S=52,U=18,T=.0055,pos=[],uv=[],idx=[],at=(s,u,side)=>{const p=c.getPoint(s),t=c.getTangent(s),n=V(0,-t.z,t.y).normalize(),q=wc.getPoint(s),k=Math.abs(u)**2.4;return V(u*q.x,p.y,p.z).addScaledVector(n,-(q.y*k)*-1+side*T*(1-.8*Math.abs(u)**8))};
  for(const side of[1,-1])for(let i=0;i<=S;i++)for(let j=0;j<=U;j++){const u=j/U*2-1,p=at(i/S,u,side);pos.push(p.x,p.y,p.z);uv.push(j/U,1-i/S)}
  const N=(S+1)*(U+1),id=(k,i,j)=>k*N+i*(U+1)+j;
  for(let i=0;i<S;i++)for(let j=0;j<U;j++){const a=id(0,i,j),b2=id(0,i,j+1),d=id(0,i+1,j),e=id(0,i+1,j+1);idx.push(a,b2,d,b2,e,d);idx.push(a+N,d+N,b2+N,b2+N,d+N,e+N)}
  for(let i=0;i<S;i++)for(const j of[0,U]){const a=id(0,i,j),d=id(0,i+1,j);j?idx.push(a,a+N,d,d,a+N,d+N):idx.push(a,d,a+N,d,d+N,a+N)}
  for(let j=0;j<U;j++)for(const i of[0,S]){const a=id(0,i,j),e=id(0,i,j+1);i?idx.push(a,e,a+N,e,e+N,a+N):idx.push(a,a+N,e,e,a+N,e+N)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();b.add(M.chair,g);
  // rim of the handle hole
  const rim=[];for(let i=0;i<=28;i++){const a=i/28*6.2832,p=at(.19+Math.sin(a)*.0305,Math.cos(a)*.272,0);rim.push([p.x,p.y,p.z])}b.tube(M.tip,rim,.0058,40,6);
  for(const s of[-1,1]){b.tube(M.leg,[[s*.215,.015,-.215],[s*.18,.24,-.155],[s*.155,.405,-.1],[s*.15,.428,-.05],[s*.15,.428,.03],[s*.155,.405,.09],[s*.185,.24,.165],[s*.215,.015,.255]],.0115,44,8);
    b.cyl(M.tip,.0145,.03,s*.216,.015,-.217,0,0,0,10);b.cyl(M.tip,.0145,.03,s*.216,.015,.257,0,0,0,10)}
  for(const z of[-.05,.05])b.cyl(M.leg,.009,.3,0,.424,z,0,0,Math.PI/2,8);return b})();

const pad=(w,h,d,r)=>{const s=new THREE.Shape(),x=w/2-.012,y=h/2-.012;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);const g=new THREE.ExtrudeGeometry(s,{depth:d-.024,bevelThickness:.012,bevelSize:.012,bevelSegments:4,curveSegments:8});g.translate(0,0,-(d-.024)/2);return g};
const officeB=(()=>{const b=new Build();b.add(M.leather,pad(.46,.44,.07,.07),0,.45,0,-P90);b.add(M.leather,pad(.45,.33,.05,.055),0,.735,.222,-.12);
  for(const s of[-1,1]){const x=s*.235;b.tube(M.chrome,[[x*.8,.86,.272],[x*.86,.62,.243],[x,.45,.2],[x,.425,.1],[x,.42,-.15],[x,.39,-.215],[x,.2,-.215],[x,.04,-.215],[x,.013,-.18],[x,.013,.1],[x,.013,.23]],.0125,70,10)}
  b.cyl(M.chrome,.0125,.47,0,.013,.23,0,0,Math.PI/2,10);b.cyl(M.chrome,.0125,.47,0,.42,-.1,0,0,Math.PI/2,10);return b})();

/* keyboard: every key is modelled, the letters sit on a thin layer above */
const KEYS=[];{const row=(y,x,l)=>{for(const k of l){if(typeof k==='number'){x+=k;continue}const[t,w=1,h=1]=Array.isArray(k)?k:[k];KEYS.push([x,y,w,h,t]);x+=w}};
 row(0,0,['Esc',1,'F1','F2','F3','F4',.5,'F5','F6','F7','F8',.5,'F9','F10','F11','F12',.25,'Prt','Scr','Pau']);
 row(1.3,0,[...'`1234567890-=',['←',2],.25,'Ins','Hm','PU',.25,'Num','/','*','-']);
 row(2.3,0,[['Tab',1.5],...'QWERTYUIOP[]',['\\',1.5],.25,'Del','End','PD',.25,'7','8','9',['+',1,2]]);
 row(3.3,0,[['Caps',1.75],...'ASDFGHJKL;\'',['Enter',2.25],3.5,'4','5','6']);
 row(4.3,0,[['Shift',2.25],...'ZXCVBNM,./',['Shift',2.75],1.25,'↑',1.25,'1','2','3',['Ent',1,2]]);
 row(5.3,0,[['Ctrl',1.25],['Win',1.25],['Alt',1.25],['',6.25],['Alt',1.25],['Fn',1.25],['Mn',1.25],['Ctrl',1.25],.25,'←','↓','→',.25,['0',2],'.'])}
const KU=.0189,KW=22.5*KU,KD=6.3*KU;
M.legend=new THREE.MeshBasicMaterial({map:tex(canvas(2048,574,(g,w)=>{const s=w/22.5;g.fillStyle='#e8ecee';g.textAlign='center';g.textBaseline='middle';for(const[x,y,kw,kh,t]of KEYS){g.font=`600 ${t.length>1?22:36}px Inter,sans-serif`;g.fillText(t,(x+(t.length>1?kw/2:.36))*s,(y+(t.length>1?.5:.38))*s)}})),transparent:true,depthWrite:false,color:'#b9bec1',polygonOffset:true,polygonOffsetFactor:-2});
function inputB(){const b=new Build(),y=DESK;b.rbox(M.black,KW+.024,.016,KD+.03,.006,0,y+.012,0,.035);
  for(const[x,z,w,h]of KEYS){const k=new THREE.BoxGeometry(w*KU-.0022,.008,h*KU-.0022),p=k.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*(1-.004/(w*KU)));p.setZ(i,p.getZ(i)*(1-.004/(h*KU)))}k.computeVertexNormals();const kx=(x+w/2)*KU-KW/2,kz=(z+h/2)*KU-KD/2;b.add(M.key,k,kx,y+.0235-kz*.035,kz,.035)}
  b.add(M.legend,new THREE.PlaneGeometry(KW,KD),0,y+.0282,0,-Math.PI/2+.035);return b}
const kbB=inputB();
const mouseB=(()=>{const b=new Build(),g=new THREE.SphereGeometry(1,22,12,0,6.2832,0,Math.PI/2);g.scale(.031,.036,.056);b.add(M.black,g,0,DESK+.001,0);b.cyl(M.key,.009,.007,0,DESK+.03,-.028,0,0,Math.PI/2,14);b.box(M.dark,.0012,.002,.05,0,DESK+.0335,-.022,.35);
  b.tube(M.cable,[[0,DESK+.012,-.055],[0,DESK+.004,-.1],[-.03,DESK+.003,-.135],[-.09,DESK+.003,-.15],[-.2,DESK+.003,-.15],[-.245,DESK+.003,-.19],[-.25,DESK+.003,-.3]],.0018,30,5);return b})();

/* computers. Local +z faces the user */
const SW=.518,SH=.292,AW=.478,AH=.27;
const aioB=(()=>{const b=new Build(),y=.84,h=.315,w=.5;b.rbox(M.white,w,h,.042,.006,0,y+h/2,0);b.box(M.dark,AW+.008,AH+.006,.002,0,y+h/2+.014,.0212);
  b.rbox(M.white,.36,.24,.03,.012,0,y+h/2-.01,-.03);for(let i=0;i<22;i++)b.box(M.edge,.012,.0025,.003,-.22+i*.0209,y+h+.0005,-.01);
  for(const[d,l]of[[.05,.02],[.02,.012],[-.012,.03],[-.05,.018],[-.075,.012]])b.box(M.dark,.002,l,.008,w/2+.0003,y+h/2+d,-.003);b.box(M.dark,.05,.004,.001,0,y+.012,.0213);
  b.rbox(M.silver,.225,.008,.2,.003,0,DESK+.004,-.09);b.rbox(M.silver,.022,.33,.012,.004,-.028,DESK+.165,-.125);b.rbox(M.silver,.022,.33,.012,.004,.028,DESK+.165,-.125);b.rbox(M.silver,.078,.05,.012,.004,0,DESK+.31,-.125);b.rbox(M.silver,.078,.07,.012,.004,0,DESK+.035,-.125);
  b.cyl(M.silver,.018,.075,0,DESK+.25,-.08,Math.PI/2);
  b.tube(M.cable,[[0,y+.05,-.05],[0,DESK+.2,-.137],[0,DESK+.05,-.14],[0,DESK+.006,-.17],[0,DESK+.004,-.215]],.0035,30,6);return b})();
function monB(camOn){const b=new Build(),y=.872,h=.316,w=.53;b.rbox(M.black,w,h,.022,.005,0,y+h/2,0);b.rbox(M.black,.26,.2,.03,.01,0,y+h/2-.02,-.022);b.box(M.silver,.035,.004,.001,-w/2+.035,y+.009,.0113);
  if(camOn)b.rbox(M.black,.085,.026,.02,.005,0,y+h+.012,-.002);
  b.rbox(M.black,.2,.012,.17,.004,0,DESK+.006,-.04);b.rbox(M.black,.045,.26,.02,.006,0,DESK+.13,-.05);
  b.tube(M.cable,[[0,y+.04,-.03],[0,DESK+.16,-.066],[0,DESK+.04,-.068],[0,DESK+.006,-.13],[0,DESK+.004,-.2]],.0035,30,6);return b}
const monPlain=monB(false),monCam=monB(true);

/* what the screens show when switched on */
const screenMats=[g=>{ // code editor
    g.fillStyle='#101714';g.fillRect(0,0,1040,586);g.fillStyle='#17211c';g.fillRect(0,0,210,586);g.fillRect(0,0,1040,38);g.fillStyle='#35c25f';g.fillRect(0,556,1040,30);
    g.font='500 17px Inter,sans-serif';g.fillStyle='#9fb0a7';['src','  App.jsx','  Header.jsx','  Projects.jsx','  style.css','index.html','package.json'].forEach((t,i)=>{g.fillStyle=i===1?'#fff':'#9fb0a7';g.fillText(t,18,72+i*30)});g.fillText('App.jsx',232,25);
    const L=[["import",'#ff8fa3'," { useState } ",'#e6ede9',"from",'#ff8fa3'," 'react'",'#ffd479'],[],["export default function",'#ff8fa3'," App",'#7fd1ff',"() {",'#e6ede9'],["  const",'#ff8fa3'," [projects, setProjects] = ",'#e6ede9',"useState",'#7fd1ff',"([])",'#e6ede9'],[],["  return",'#ff8fa3'," (",'#e6ede9'],["    <main",'#35c25f'," className",'#7fd1ff',"=",'#e6ede9','"wall"','#ffd479',">",'#35c25f'],["      <h1>",'#35c25f',"Rahimov Devs",'#e6ede9',"</h1>",'#35c25f'],["      {projects.map(p => ",'#e6ede9',"<Card",'#35c25f'," key",'#7fd1ff',"={p.id} />)}",'#e6ede9'],["    </main>",'#35c25f'],["  )",'#e6ede9'],["}",'#e6ede9']];
    g.font='500 19px ui-monospace,Menlo,Consolas,monospace';L.forEach((l,i)=>{let x=280;const y=76+i*37;g.fillStyle='#55655d';g.fillText(i+1,232,y);for(let k=0;k<l.length;k+=2){g.fillStyle=l[k+1];g.fillText(l[k],x,y);x+=g.measureText(l[k]).width}})},
  g=>{ // class site
    g.fillStyle='#0d1210';g.fillRect(0,0,1040,586);g.fillStyle='#fff';g.font='800 84px Inter,sans-serif';g.fillText('Rahimov',70,230);g.fillStyle='#35c25f';g.fillText('Devs',70,318);g.fillStyle='#aebab4';g.font='500 24px Inter,sans-serif';g.fillText(tr('scrSite'),72,372);g.font='600 22px Inter,sans-serif';const bw=g.measureText(tr('scrSiteBtn')).width+56;g.fillStyle='#35c25f';g.beginPath();g.roundRect(72,410,bw,56,12);g.fill();g.fillStyle='#06210e';g.fillText(tr('scrSiteBtn'),100,446);
    g.fillStyle='#179a2c';g.beginPath();g.roundRect(660,150,280,280,58);g.fill();g.strokeStyle='#fff';g.lineWidth=20;g.lineCap=g.lineJoin='round';for(const l of[[[760,250],[712,290],[760,330]],[[840,250],[888,290],[840,330]],[[822,220],[780,360]]]){g.beginPath();l.forEach(p=>g.lineTo(...p));g.stroke()}},
  g=>{ // terminal
    g.fillStyle='#0b0d10';g.fillRect(0,0,1040,586);g.font='500 23px ui-monospace,Menlo,Consolas,monospace';[['$ npm create vite@latest my-site','#fff'],['  Project ready','#35c25f'],['$ cd my-site && npm install','#fff'],['  packages added','#8fa199'],['$ npm run dev','#fff'],['',''],['  VITE ready','#35c25f'],['  Local:  http://localhost:5173/','#7fd1ff'],['',''],['$ git push origin main','#fff']].forEach(([t,c],i)=>{g.fillStyle=c||'#fff';g.fillText(t,40,64+i*46)})},
  g=>{ // html lesson
    g.fillStyle='#f6f8f7';g.fillRect(0,0,1040,586);g.fillStyle='#179a2c';g.fillRect(0,0,1040,78);g.fillStyle='#fff';g.font='800 32px Inter,sans-serif';g.fillText(tr('scrLesson'),40,50);
    g.fillStyle='#15201a';g.font='500 24px ui-monospace,Menlo,Consolas,monospace';['<header>',`  <h1>${tr('scrMySite')}</h1>`,'</header>','<main>','  <p>Salom, dunyo!</p>','</main>'].forEach((t,i)=>g.fillText(t,60,150+i*46));
    g.strokeStyle='#b9c4be';g.lineWidth=3;g.strokeRect(610,120,370,300);g.fillStyle='#e5ece8';g.fillRect(610,120,370,40);g.fillStyle='#15201a';g.font='800 32px Inter,sans-serif';g.fillText(tr('scrMySite'),640,222);g.font='400 24px Inter,sans-serif';g.fillText('Salom, dunyo!',640,272)}
].map(d=>new THREE.MeshBasicMaterial({map:liveTex(1040,586,d),toneMapped:false}));
const screenGeo=new THREE.PlaneGeometry(SW,SH),aioGeo=new THREE.PlaneGeometry(AW,AH);

/* ---------- Scene assembly ---------- */
const room=new THREE.Group();room.name='Room';scene.add(room);
const things=[],pcs=[],chairs=[],block=[];
function put(o,x,y,z,ry=0,info){o.position.set(x,y,z);o.rotation.y=ry;room.add(o);if(info){o.userData.info=info;things.push(o)}return o}
const deskStd=deskB();
function desk(x,z,ry,name){put(deskStd.make('Desk'),x,0,z,ry,{t:'Desk',d:`${name}. White top on a black steel frame, about 79 × 60 cm and 75 cm high.`});const s=Math.abs(Math.sin(ry))>.5;block.push([x-(s?.3:.395),x+(s?.3:.395),z-(s?.395:.3),z+(s?.395:.3)])}
let pcN=0;
function pc(x,z,ry,row,type='aio',turn=0,kb=0){
  const o=(type==='aio'?aioB:type==='cam'?monCam:monPlain).make('Computer'),n=++pcN;
  const scr=new THREE.Mesh(type==='aio'?aioGeo:screenGeo,M.off);scr.name='Screen';scr.position.set(0,type==='aio'?1.0115:1.036,type==='aio'?.0226:.0116);o.add(scr);
  const g=new THREE.Group();g.name='Computer '+n;o.position.z=Math.abs(x)>2?-.15:-.13;o.rotation.y=turn;g.add(o);
  const k=kbB.make('Keyboard');k.position.set(kb-.05,0,.12);g.add(k);
  const m=mouseB.make('Mouse');m.position.set(kb+.25,0,.12);g.add(m);

  g.userData={scr,on:false,mat:screenMats[(n*7)%4]};
  put(g,x,0,z,ry,{t:'Computer '+n,d:`${row}. ${type==='aio'?'White all-in-one, about 22 inch':type==='cam'?'Black monitor with a webcam on top':'Black monitor, about 24 inch'}, with keyboard and mouse.`,pc:g});pcs.push(g);return g}
function chair(x,z,ry,B=chairB){const o=B.make('Chair');o.scale.setScalar(.93);put(o,x,0,z,ry,B===chairB?{t:'Student chair',d:'Green one-piece plastic shell with a handle hole, on grey steel legs.'}:{t:'Office chair',d:'Black padded chair on a chrome cantilever frame.'});o.userData.home=[x,z,ry];o.userData.info.chair=o;chairs.push(o);return o}
const seat=(dx,dz,ry,off=.23)=>chair(dx+Math.sin(ry)*off,dz+Math.cos(ry)*off,ry);

const P2=Math.PI/2;
// back row under the posters
[-1.52,-.74,.04,.82,1.6].forEach((x,i)=>desk(x,.36,0,'Back row'));
[-1.52,-.74,.04,.82,1.6].forEach((x,i)=>{pc(x,.37,0,'Back row',i>2?'cam':'mon');seat(x,.36,0,.24)});
// left row
for(let i=0;i<5;i++)desk(-2.25,1.6+i*.79,P2,'Left row');
for(let i=0;i<5;i++){const z=1.6+i*.79;pc(-2.25,z,P2,'Left row');seat(-2.25,z,P2)}
// right row
for(let i=0;i<6;i++)desk(2.25,1.6+i*.79,-P2,'Right row');
for(let i=0;i<6;i++){const z=1.6+i*.79;pc(2.25,z,-P2,'Right row',i<2?'mon':'aio');seat(2.25,z,-P2)}
// island
for(let i=0;i<4;i++){const z=2.45+i*.79;desk(.302,z,P2,'Island, right side');desk(-.302,z,-P2,'Island, left side');pc(.31,z,P2,'Island, right side');seat(.302,z,P2);pc(-.31,z,-P2,'Island, left side');seat(-.302,z,-P2)}
// teacher's corner: standing desk with laptop, side table, smart board, ring light
M.lid=std('#5d636b',.38,.3);M.cream=std('#e9e2cf',.4);M.boardFrame=std('#bcc3c3',.36,.3);M.boardOff=std('#1d2329',.2);M.ringOff=std('#eef0f0',.4);M.ringOn=new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false});M.maroon=std('#6d1626',.75);M.fabric=std('#1a1b20',.88);M.paper=std('#fafaf7',.7);M.blue=std('#2b5fd0',.5);
const STAND=1.02;
const lapCv=canvas(1040,636,()=>{}),lapMat=new THREE.MeshBasicMaterial({map:tex(lapCv),toneMapped:false});
function lapClock(){const g=lapCv.getContext('2d'),d=new Date(),k=g.createLinearGradient(0,0,1040,636);k.addColorStop(0,'#2a2733');k.addColorStop(.55,'#4b4560');k.addColorStop(1,'#1b1922');g.fillStyle=k;g.fillRect(0,0,1040,636);g.fillStyle='#ffffff0d';for(let i=0;i<7;i++){g.beginPath();g.moveTo(0,636-i*46);g.lineTo(560-i*40,0);g.lineTo(660-i*40,0);g.lineTo(0,756-i*46);g.fill()}
 g.fillStyle='#fff';g.textAlign='right';g.font='800 130px Inter,sans-serif';g.fillText(String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),970,430);g.font='600 38px Inter,sans-serif';g.fillText(d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}),966,492);lapMat.map.needsUpdate=true}
{const b=new Build(),w=.82,d=.56,h=STAND;b.rbox(M.top,w,.036,d,.003,0,h-.018,0);b.box(M.white,.775,.33,.018,0,h-.215,-d/2+.045);
 for(const x of[-.385,.385]){b.box(M.frame,.06,h-.1,.075,x,(h-.1)/2+.04,.12);b.box(M.frame,.05,.6,.06,x,.36,.12);b.rbox(M.frame,.075,.045,.54,.008,x,.024,.13);b.box(M.frame,.05,.03,.46,x,h-.052,.01);b.cyl(M.dark,.02,.012,x,.006,-.1);b.cyl(M.dark,.02,.012,x,.006,.36)}
 b.box(M.frame,.74,.075,.03,0,.34,.12);b.box(M.frame,.74,.04,.03,0,h-.06,.12);b.rbox(M.black,.1,.018,.05,.004,.3,h-.046,.25);
 put(b.make('Standing desk'),-1.36,0,5.76,0,{t:"Teacher's standing desk",d:'White top at about 1.02 m, a white front panel, and two black columns on long feet.',focus:[-.55,1.55,4.75]});block.push([-1.79,-.93,5.47,6.18])}
{const b=new Build(),y=0;b.rbox(M.lid,.355,.018,.25,.006,0,y+.012,0);b.box(M.key,.305,.002,.105,0,y+.0215,-.03);for(let i=0;i<5;i++)for(let j=0;j<15;j++)b.box(M.black,.0168,.0025,.0165,-.1425+j*.0203,y+.0232,-.072+i*.0205);b.box(M.dark,.1,.001,.065,0,y+.0215,.072);
 const lid=[-.3];b.rbox(M.lid,.355,.235,.009,.004,0,y+.132,-.163,-.3);b.rbox(M.lid,.1,.012,.01,.003,0,y+.249,-.199,-.3);for(const x of[-.12,.12])b.rbox(M.black,.05,.016,.016,.004,x,y+.018,-.128);
 for(const[x,l]of[[-.13,.02],[-.07,.03],[.02,.018],[.1,.03]])b.box(M.dark,l,.007,.003,x,y+.012,-.1255);
 b.tube(M.cable,[[-.1,.012,-.13],[-.14,.02,-.19],[-.3,.05,-.13],[-.42,.03,.02],[-.45,-.1,.06],[-.44,-.45,.02],[-.5,-.75,.0],[-.62,-1.005,.05]],.0045,60,6);b.tube(M.cable,[[-.17,.012,-.06],[-.26,.006,-.09],[-.31,.006,0],[-.38,.015,.05],[-.43,-.08,.12]],.0025,40,5);
 const o=b.make('Laptop'),sc=new THREE.Mesh(new THREE.PlaneGeometry(.335,.205),M.off);sc.name='Screen';sc.position.set(0,y+.137,-.1585);sc.rotation.x=-.3;o.add(sc);o.userData={scr:sc,on:false,mat:lapMat,wake:lapClock};
 put(o,-1.42,0,5.72,0,{t:"Teacher's laptop",d:'Dark grey laptop on the standing desk, screen towards the front wall.',pc:o,focus:[-1.25,1.45,6.45]});o.position.y=STAND;pcs.push(o)}
{const b=new Build(),w=.73,l=1.32,h=DESK;b.rbox(M.cream,w,.032,l,.003,0,h-.016,0);for(const z of[-l/2+.04,l/2-.04]){for(const x of[-w/2+.05,w/2-.05])b.box(M.frame,.05,h-.03,.045,x,(h-.03)/2,z);b.box(M.frame,w-.06,.045,.045,0,h-.055,z);b.box(M.frame,w-.06,.045,.045,0,.0225,z)}for(const x of[-w/2+.05,w/2-.05])b.box(M.frame,.04,.04,l-.1,x,h-.055,0);
 put(b.make('Side table'),-2.15,0,6.19,0,{t:'Side table',d:'Cream top on a black loop frame, for books, papers and bottles.',focus:[-1.0,1.5,5.2]});block.push([-2.56,-1.77,5.52,6.86])}
{const b=new Build(),h=DESK,bk=['#46587a','#d9d6ca','#e4e0d3','#3d6b59','#d8d4c6','#a8505a'];let y=h;
 bk.forEach((c,i)=>{const t=.011+(i%3)*.005,W_=.25-(i%2)*.012,L_=.18-(i%2)*.008,x=-2.36,z=5.68;b.box(std(c,.5),W_,t,L_,x,y+t/2,z);b.box(M.paper,W_-.006,t*.72,L_+.0012,x,y+t/2,z+.0008);y+=t});
 b.box(std('#2c9a4b',.35),.21,.006,.297,-2.4,h+.003,6.02);b.box(M.paper,.207,.004,.294,-2.4,h+.008,6.02);b.box(M.paper,.21,.012,.297,-2.13,h+.006,6.02);
 b.cyl(std('#7f878c',.35,.5),.036,.19,-2.42,h+.095,6.7,0,0,0,28);b.cyl(M.black,.037,.045,-2.42,h+.212,6.7,0,0,0,28);b.cyl(M.black,.01,.05,-2.42,h+.24,6.7,0,0,Math.PI/2,12);
 b.cyl(M.black,.034,.12,-2.3,h+.06,6.7,0,0,0,26,.03);b.cyl(M.chrome,.0345,.006,-2.3,h+.121,6.7,0,0,0,26);
 put(b.make('Things on the side table'),0,0,0,0,{t:'Books and bottles',d:'A straight stack of books, a paper pile, a steel flask and a mug.',focus:[-1.3,1.45,5.6]})}
// smart board on its stand
const boardMat=new THREE.MeshBasicMaterial({toneMapped:false,map:liveTex(1600,900,(g,w,h)=>{g.fillStyle='#0d1210';g.fillRect(0,0,w,h);g.fillStyle='#35c25f';g.fillRect(0,0,w,14);g.fillStyle='#fff';g.font='800 92px Inter,sans-serif';g.fillText(tr('boardTitle'),90,170);g.fillStyle='#aebab4';g.font='500 38px Inter,sans-serif';g.fillText(tr('boardSub'),92,236);
 g.fillStyle='#18211d';g.beginPath();g.roundRect(90,300,800,480,24);g.fill();g.font='500 38px ui-monospace,Menlo,Consolas,monospace';[['<h1>','Rahimov Devs','</h1>'],['<p>','Salom, dunyo!','</p>'],['<button>','Bosing','</button>'],['<img ','src="cat.jpg"','>']].forEach((l,i)=>{let x=140;const y=400+i*96;l.forEach((t,k)=>{g.fillStyle=k===1?'#fff':'#35c25f';g.fillText(t,x,y);x+=g.measureText(t).width})});
 g.fillStyle='#f6f8f7';g.beginPath();g.roundRect(950,300,560,480,24);g.fill();g.fillStyle='#dbe3de';g.fillRect(950,344,560,3);['#e5604d','#e9b949','#35c25f'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(985+i*32,323,9,0,7);g.fill()});g.fillStyle='#15201a';g.font='800 54px Inter,sans-serif';g.fillText('Rahimov Devs',995,430);g.font='400 34px Inter,sans-serif';g.fillText('Salom, dunyo!',995,490);g.fillStyle='#dfe5e2';g.beginPath();g.roundRect(995,526,160,60,10);g.fill();g.fillStyle='#15201a';g.font='500 28px Inter,sans-serif';g.fillText('Bosing',1028,566)})});
{const b=new Build(),w=1.47,h=.9,y0=.825,yc=y0+h/2;b.rbox(M.boardFrame,w,h,.06,.008,0,yc,0);b.box(M.dark,w-.036,h-.09,.004,0,yc+.028,.0295);b.rbox(M.strip,1.1,.6,.05,.015,0,yc,-.05);
 b.box(M.dark,.05,.012,.002,-w/2+.1,y0+.022,.031);for(let i=0;i<6;i++)b.box(M.dark,.011,.007,.002,-w/2+.165+i*.017,y0+.024,.031);for(const x of[-.22,.32])for(let i=0;i<30;i++)b.box(M.leg,.003,.014,.002,x+i*.0052,y0+.024,.0305);
 for(const x of[-.2,.3]){b.box(M.frame,.05,1.35,.04,x,.72,-.1);b.box(M.frame,.055,.04,.6,x,.09,-.02);for(const z of[-.29,.25]){b.cyl(M.dark,.032,.026,x,.034,z,0,0,P2,18);b.box(M.frame,.034,.03,.04,x,.07,z)}}
 b.box(M.frame,.5,.04,.03,.05,.12,-.1);b.box(M.frame,.5,.04,.03,.05,1.3,-.1);b.box(M.frame,.5,.04,.03,.05,.6,-.1);b.rbox(M.frame,.56,.022,.3,.004,.05,.57,.03);b.box(M.frame,.56,.05,.012,.05,.585,.175);
 b.tube(M.cable,[[.38,y0+.03,-.05],[.39,.7,-.1],[.39,.4,-.12],[.4,.05,-.12],[.55,.012,-.11],[1.22,.012,-.08]],.005,50,6);
 const o=b.make('Smart board'),sc=new THREE.Mesh(new THREE.PlaneGeometry(1.42,.796),M.boardOff);sc.name='Board screen';sc.position.set(0,yc+.028,.0325);o.add(sc);o.userData={scr:sc,on:false,off:M.boardOff,mat:boardMat,slides:[boardMat,...screenMats]};
 put(o,.225,0,6.9,Math.PI,{t:'Smart board',d:'65 inch touch display in a grey frame, on a black rolling stand with a shelf.',pc:o,focus:[.15,1.35,5.35]});pcs.push(o);block.push([-.52,.97,6.55,7.1])}
// ring light on a tripod
const ring=new THREE.Group();{const b=new Build(),y=1.71;b.add(M.black,new THREE.TorusGeometry(.128,.0215,10,48),0,y,.008);b.box(M.black,.06,.05,.03,0,y-.165,0);b.cyl(M.white,.014,.008,0,y-.165,-.018,P2);b.cyl(M.black,.008,.42,0,1.36,0);b.cyl(M.black,.011,.4,0,.99,0);b.cyl(M.black,.014,.42,0,.62,0);for(const h of[1.18,.82])b.cyl(M.black,.02,.035,0,h,0);b.cyl(M.black,.022,.05,0,.6,0);b.cyl(M.black,.018,.04,0,.3,0);
 for(let i=0;i<3;i++){const a=i*2.094+.5,x=Math.sin(a),z=Math.cos(a);b.bar(M.black,[x*.02,.6,z*.02],[x*.27,.015,z*.24],.013);b.bar(M.black,[x*.01,.3,z*.01],[x*.15,.285,z*.13],.009);b.cyl(M.dark,.012,.02,x*.27,.01,z*.24)}
 b.tube(M.black,[[0,y-.14,0],[.01,y-.09,-.02],[.03,y-.05,-.03],[.045,y-.035,-.035]],.004,20,6);b.rbox(M.black,.085,.035,.02,.004,.05,y-.03,-.04);b.tube(M.cable,[[0,y-.18,.01],[-.03,1.3,.03],[.02,.9,.03],[-.03,.5,.03],[.05,.02,.06],[.4,.012,.02]],.0025,50,5);
 ring.add(b.make('Ring light stand'));const t=new THREE.Mesh(new THREE.TorusGeometry(.128,.0205,12,56),M.ringOff);t.name='Ring lamp';t.scale.z=.7;t.position.set(0,y,-.002);ring.add(t);ring.userData={lamp:t,on:false};
 put(ring,-1.78,0,6.83,0,{t:'Ring light',d:'Ring lamp with a phone holder on a black tripod, for filming lessons.',ring:1,focus:[-1.15,1.65,5.5]})}
// black chairs by the wall (left empty), one at the side table
chair(-.38,6.6,0,officeB);chair(-.9,6.6,0,officeB);chair(-1.62,6.35,P2,officeB);
// high chair at the standing desk
const barB=(()=>{const b=new Build(),cloth=std('#7d8f9c',.88),t=.028,x=.166;
  for(const s of[-x,x]){b.bar(M.frame,[s,.014,.2],[s,.014,-.2],t);                 // base
    b.bar(M.frame,[s,.02,-.012],[s,.7,.19],t);b.bar(M.frame,[s,.69,.187],[s,1.1,.308],t); // rear leg runs up into the back
    b.bar(M.frame,[s,.02,-.186],[s,.69,.012],t);b.bar(M.frame,[s,.7,.2],[s,.7,-.2],t);
    b.bar(M.frame,[s,.03,.19],[s,.235,-.12],.013)}                                  // thin side strut
  for(const z of[-.2,.2]){b.bar(M.frame,[-x,.014,z],[x,.014,z],t);b.bar(M.frame,[-x,.7,z],[x,.7,z],t)}
  b.bar(M.frame,[-x,.5,.13],[x,.3,.071],.013);b.bar(M.frame,[-x,.3,.071],[x,.5,.13],.013);b.bar(M.frame,[-x,1.02,.296],[x,1.02,.296],.02);b.bar(M.frame,[-x,.86,.249],[x,.86,.249],.02);
  b.add(cloth,pad(.36,.41,.05,.035),0,.739,-.002,-P90);b.add(cloth,pad(.33,.275,.045,.02),0,.955,.262,.286);
  return b})();
const stool=put(barB.make('High chair'),-1.195,0,6.14,0,{t:"Teacher's high chair",d:'Tall black steel frame with a grey-blue padded seat and back, for the standing desk.',focus:[-.35,1.45,6.95]});
block.push([-1.375,-1.015,5.93,6.35]);
stool.userData.home=[-1.195,6.14,0];stool.userData.seat=.75;chairs.push(stool);
// waste bin
{const c=canvas(256,128,(g,w,h)=>{g.fillStyle='#2c62d6';g.fillRect(0,0,w,h);g.fillStyle='#173a8c';for(let i=0;i<14;i++)for(let j=0;j<5;j++)g.fillRect(8+i*18,30+j*17,9,8)}),m=std('#fff',.5,0,{map:tex(c,{wrap:true,rx:2.6}),side:THREE.DoubleSide}),b=new Build(),g=new THREE.CylinderGeometry(.18,.135,.29,4,1,true);b.add(m,g,0,.148,0,0,Math.PI/4);b.box(M.blue,.19,.006,.19,0,.006,0);const e=.127;for(const q of[-1,1]){b.rbox(M.blue,.275,.018,.016,.004,0,.295,q*e);b.rbox(M.blue,.016,.018,.275,.004,q*e,.295,0)}
 const o=b.make('Waste bin');o.scale.setScalar(.88);put(o,2.38,0,6.92,.06,{t:'Waste bin',d:'Small blue plastic basket next to the door.'})}
// power strip and the booklet on the left row
{const b=new Build();b.rbox(M.white,.26,.035,.055,.008,-1.12,.018,6.98);for(let i=0;i<4;i++)b.cyl(M.edge,.018,.004,-1.2+i*.052,.037,6.98);b.tube(M.cable,[[-1.0,.012,6.98],[-1.6,.012,7.0],[-2.2,.012,7.0],[-2.46,.012,6.99],[-2.53,.06,6.9],[-2.54,.4,6.81],[-2.54,.9,6.8]],.005,50,6);
room.add(b.make('Small things'))}

/* ---------- Walls, windows, ceiling. Each wall is built flat, then turned into place ---------- */
const shell={};
const AOT=window.ROOM_ASSETS?.ao||{};
async function ao(name,w,h){if(!AOT[name])return null;const t=await image(AOT[name],{srgb:false,rx:1/w,ry:1/h});return t}
async function wall(name,len,holes,place){
  const g=new THREE.Group();g.name=name;place(g);room.add(g);shell[name]=g;
  const s=new THREE.Shape([[-len/2,0],[len/2,0],[len/2,H],[-len/2,H]].map(p=>new THREE.Vector2(...p)));
  for(const[a,b,c,d]of holes)s.holes.push(new THREE.Path([[a,c],[a,d],[b,d],[b,c]].map(p=>new THREE.Vector2(...p))));
  const st=tex(stucco,{srgb:false,rx:1.1,ry:1.1,wrap:true});
  const a=await ao(name,len,H);if(a)a.offset.x=.5;
  const m=std('#fff',.93,0,{map:tex(wallCanvas(len),{rx:1/len,ry:1/H,ox:.5}),bumpMap:st,bumpScale:.8,aoMap:a,aoMapIntensity:.85});
  const e=new THREE.Mesh(new THREE.ShapeGeometry(s),m);e.name=name+' surface';e.receiveShadow=true;g.add(e);
  const cap=new Build().box(M.cap,len+.24,.02,.12,0,H-.01,-.06).make(name+' top');g.add(cap);
  if(name==='Front wall'){const o=new THREE.Mesh(e.geometry.clone().scale(-1,1,1).rotateY(0),m);const i=o.geometry.index.array;for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t}
    o.geometry.rotateY(Math.PI);o.geometry.scale(1,1,1);o.position.z=-.15;o.name='Front wall outside';o.geometry.computeVertexNormals();g.add(o)}
  return g}
const skirting=(g,a,b)=>{const m=new Build().box(M.frame,b-a,.075,.022,(a+b)/2,.0375,.012).make('Cable trunking');g.add(m)};

function windowB(w,h,o={}){const b=new Build(),d=.3,t=.045,z=-d+.03;
  const r=(W_,H_,x,y,rx,ry)=>b.add(M.reveal,new THREE.PlaneGeometry(W_,H_),x,y,-d/2,rx,ry);
  r(w,d,0,0,-P2,0);r(w,d,0,h,P2,0);r(d,h,-w/2,h/2,0,P2);r(d,h,w/2,h/2,0,-P2);
  b.box(M.winframe,w,t,.05,0,t/2,z);b.box(M.winframe,w,t,.05,0,h-t/2,z);for(const s of[-1,1])b.box(M.winframe,t,h,.05,s*(w/2-t/2),h/2,z);
  if(o.split!==undefined)b.box(M.winframe,t,h,.05,o.split,h/2,z);
  b.add(M.sky,new THREE.PlaneGeometry(w,h),0,h/2,-d-.12);
  if(o.bars)for(let x=-w/2+.05;x<w/2;x+=.085)b.box(M.edge,.014,h,.014,x,h/2,-d-.06);
  b.add(M.glass,new THREE.PlaneGeometry(w,h),0,h/2,z);return b.make('Window')}
const sashes=[];
function sash(g,w,h,x,y,open,z=-.262){const b=new Build(),t=.05;b.box(M.winframe,w,t,.035,0,-t/2,0);b.box(M.winframe,w,t,.035,0,-h+t/2,0);for(const s of[-1,1])b.box(M.winframe,t,h,.035,s*(w/2-t/2),-h/2,0);b.add(M.glass,new THREE.PlaneGeometry(w-.08,h-.08),0,-h/2,0);b.box(M.silver,.012,.05,.02,0,-h+.05,.025);
  const o=b.make('Window sash');o.position.set(x,y,z);o.rotation.x=-open;o.userData={open,info:{t:'Window',d:'High window with a tilting pane, set in a deep pink reveal.',sash:o}};g.add(o);things.push(o);sashes.push(o)}

const backW=[-.576,.557,2.475,2.96],L1=[.966,2.405],L2=[4.125,4.87],L3=[5.24,5.99],LY=[2.43,2.925];
const lz=z=>D/2-z;
await wall('Poster wall',W,[backW],g=>{});
await wall('Left wall',D,[L1,L2,L3].map(([a,b])=>[lz(b),lz(a),...LY]),g=>{g.position.set(-W/2,0,D/2);g.rotation.y=P2});
await wall('Right wall',D,[],g=>{g.position.set(W/2,0,D/2);g.rotation.y=-P2});
const DX=1.6,DW=.89,DH=1.975;
await wall('Front wall',W,[[-DX-DW/2,-DX+DW/2,0,DH]],g=>{g.position.set(0,0,D);g.rotation.y=Math.PI});
await step(80,tr('loadPosters'));
{const g=shell['Poster wall'];const w=windowB(1.133,.485,{split:.06});w.position.set(-.0095,2.475,0);g.add(w);sash(g,.52,.23,-.26,2.915,.75);skirting(g,-W/2,W/2);
 const l=shell['Left wall'];for(const[a,b,o]of[[...L1,{split:-.28}],[...L2,{bars:true}],[...L3,{}]]){const w=windowB(b-a,LY[1]-LY[0],o);w.position.set(lz((a+b)/2),LY[0],0);l.add(w)}
 sash(l,.92,.43,lz(1.42),LY[1]-.03,.32);sash(l,.67,.43,lz(5.615),LY[1]-.03,.3);skirting(l,-D/2,D/2);skirting(shell['Right wall'],-D/2,D/2)}

// posters, cropped from the photos: 60 sheets on the back wall, 11 and a certificate on the right wall
function sheets(list){const pos=[],uv=[],idx=[];list.forEach(([x,y,w,h,u0,v0,u1,v1],i)=>{pos.push(x,y,0,x+w,y,0,x+w,y+h,0,x,y+h,0);uv.push(u0,v0,u1,v0,u1,v1,u0,v1);const k=i*4;idx.push(k,k+1,k+2,k,k+2,k+3)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
if(window.ROOM_ASSETS?.posters){const g=shell['Poster wall'],t=await image(window.ROOM_ASSETS.posters),L=[],all=[...Array(14).keys()];
 // rows from the bottom up, and the columns that hold a sheet in each
 [all,all,[0,1,2,3,4,9,10,11,12,13],[0,1,2,3,10,11,12,13],[0,1,2,3,10,11,12,13],[0,1,2,11,12,13]].forEach((cs,j)=>cs.forEach(c=>L.push([-2.023+c*.289+.001,1.206+j*.205+.001,.287,.203,c/14+.0009,j/6+.002,(c+1)/14-.0009,(j+1)/6-.002])));
 const m=new THREE.Mesh(sheets(L),std('#fff',.32,0,{map:t}));m.name='Student posters';m.position.z=.004;m.receiveShadow=true;m.userData.info={t:'Student project wall',d:'60 A4 prints of websites made in class, stepped up on both sides of the sign.',focus:[0,1.7,2.9]};g.add(m);things.push(m)}
if(window.ROOM_ASSETS?.right){const g=shell['Right wall'],t=await image(window.ROOM_ASSETS.right),q=(z,y,w,h,a,b,c,d)=>[z-D/2,y,w,h,a/1640,1-d/410,c/1640,1-b/410],mt=std('#fff',.32,0,{map:t}),e=[20,246,478,711,935,1168,1395,1616];
 const L=e.slice(0,7).map((x,i)=>q(.02+i*.285+.001,1.665,.283,.203,x,254,e[i+1]-4,396));L.push(q(.732,1.872,.282,.202,616,90,832,234),q(1.018,1.872,.284,.248,842,48,1066,236),q(1.306,1.872,.282,.208,1078,82,1294,234),q(1.592,1.872,.42,.297,1306,12,1616,233));
 const m=new THREE.Mesh(sheets(L),mt);m.name='New posters';m.position.z=.004;m.receiveShadow=true;m.userData.info={t:'New project posters',d:'11 more prints on the right wall, with a larger leaderboard sheet at the end.',focus:[.7,1.75,1.2]};g.add(m);things.push(m);
 const b=new Build(),x=.215-D/2,y=2.0;b.rbox(M.door,.335,.25,.018,.004,x,y,.011);const c=b.make('Certificate'),f=new THREE.Mesh(sheets([q(.215-.147,y-.105,.294,.21,94,60,320,222)]),mt);f.name='Certificate print';f.position.z=.0206;c.add(f);c.userData.info={t:'Certificate',d:'Framed certificate in the corner, next to the new posters.',focus:[1.4,1.95,.9]};g.add(c);things.push(c)}
{const g=shell['Poster wall'],tw=.2043,th=.289;const mk=(word,col,y)=>{const n=word.length,t=tex(canvas(n*180,255,(c,w,h)=>{c.fillStyle='#20262c';c.fillRect(0,0,w,h);c.font='800 190px Inter,Arial,sans-serif';c.textAlign='center';c.fillStyle=col;[...word].forEach((l,i)=>c.fillText(l,i*180+90,194));c.strokeStyle='#8d979c';c.lineWidth=2;for(let i=0;i<=n;i++){c.beginPath();c.moveTo(i*180,0);c.lineTo(i*180,h);c.stroke()}}));
  const m=new THREE.Mesh(new THREE.PlaneGeometry(tw*n,th),std('#fff',.28,0,{map:t}));m.name=word;m.position.set(0,y,.004);m.receiveShadow=true;m.userData.info={t:'Rahimov Devs sign',d:'One A4 sheet for every letter, about 1.4 m wide.',focus:[0,1.9,1.9]};g.add(m);things.push(m)};
 mk('Rahimov','#dfe3e5',2.181-th/2);mk('Devs','#35b866',2.181-th*1.5-.003)}

// air conditioner with its blue wind deflector
{const g=shell['Poster wall'],b=new Build(),x=-1.77;b.rbox(M.white,.94,.3,.21,.035,x,2.885,.115);b.box(M.edge,.9,.004,.02,x,2.775,.215);b.box(M.dark,.8,.02,.05,x,2.737,.15);
 const dm=std('#fff',.6,0,{side:THREE.DoubleSide,map:tex(canvas(1024,256,(c,w,h)=>{const k=c.createLinearGradient(0,0,w,0);k.addColorStop(0,'#9cc9d3');k.addColorStop(1,'#b5d8dc');c.fillStyle=k;c.fillRect(0,0,w,h);c.fillStyle='#f5f1e2';for(const[a,q,r]of[[140,120,26],[175,110,34],[215,124,24],[300,170,18],[325,165,22]]){c.beginPath();c.arc(a,q,r,0,7);c.fill()}c.fillStyle='#3d7fb0';c.beginPath();c.ellipse(760,190,190,26,-.05,0,7);c.fill();c.strokeStyle='#274d6b';c.lineWidth=5;for(const[a,q]of[[420,80],[470,60],[620,90],[690,60]]){c.beginPath();c.arc(a,q,12,3.3,5.9);c.arc(a+22,q,12,3.5,6.1);c.stroke()}c.fillStyle='#ffffffaa';for(let i=0;i<160;i++)c.fillRect(480+rnd()*440,20+rnd()*110,4,4)}))});
 const dg=new THREE.PlaneGeometry(1.0,.26,1,10),p=dg.attributes.position;for(let i=0;i<p.count;i++){const v=(p.getY(i)+.13)/.26;p.setXYZ(i,p.getX(i),.05*v*v,.12+v*.25)}dg.computeVertexNormals();b.add(dm,dg,x-.02,2.695,0);
 for(const s of[-.25,.2])b.tube(M.white,[[x+s,3.04,.05],[x+s,3.055,.18],[x+s,3.02,.235],[x+s,2.85,.236],[x+s,2.73,.26]],.006,24,6);
 b.tube(M.pipe,[[x-.44,2.77,.1],[x-.6,2.76,.09],[x-.79,2.755,.08]],.026,16,10);b.cyl(M.white,.055,.012,x-.782,2.755,.08,0,0,P2);
 b.rbox(M.white,.08,.08,.02,.006,-2.13,2.585,.01);b.rbox(M.white,.08,.08,.045,.006,-2.19,2.44,.022);b.cyl(M.black,.02,.03,-2.19,2.43,.055,P2);b.tube(M.cable,[[-2.19,2.425,.07],[-2.27,2.5,.07],[-2.28,2.62,.08],[-2.18,2.72,.1]],.005);
 b.box(M.edge,.03,2.35,.02,-2.19,1.225,.01);
 const o=b.make('Air conditioner');o.userData.info={t:'Air conditioner',d:'Wall unit with a blue wind deflector, a socket below and a cable channel down to the floor.',focus:[-1.7,2.5,1.7]};g.add(o);things.push(o)}
// small wall things
{const b=new Build();b.rbox(M.white,.05,.09,.05,.012,2.47,2.95,.07);b.cyl(M.black,.017,.012,2.47,2.965,.098,P2);b.cyl(M.white,.008,.08,2.47,3.02,.05);b.box(M.dark,.03,.012,.002,2.47,2.92,.096);const o=b.make('Camera');o.userData.info={t:'Security camera',d:'Top right corner, above the poster wall.'};shell['Poster wall'].add(o);things.push(o)}
{const b=new Build(),x=2.7-D/2,y=2.735;b.rbox(M.edge,.19,.19,.02,.005,x,y,.01);for(let i=0;i<4;i++){const s=.15-i*.036;b.box(i%2?M.leg:M.silver,s,s,.008,x,y,.02+i*.003)}const o=b.make('Air vent');o.userData.info={t:'Air vent',d:'Small square vent, high on the right wall.'};shell['Right wall'].add(o);things.push(o)}

// sheets on the front and left walls, switch, trunking, second vent
const rulesMat=std('#fff',.35,0,{map:tex(canvas(420,594,(g,w,h)=>{g.fillStyle='#f8f8f8';g.fillRect(0,0,w,h);g.strokeStyle='#4b5250';g.lineWidth=3;g.beginPath();g.roundRect(18,36,w-36,h-72,10);g.stroke();g.lineWidth=9;g.strokeStyle='#30363a';g.beginPath();g.roundRect(165,96,90,62,8);g.stroke();g.fillStyle='#30363a';g.fillRect(186,172,48,9);g.fillRect(100,212,220,15);for(let i=0;i<5;i++){const y=262+i*50;g.lineWidth=3;g.beginPath();g.arc(62,y+8,11,0,7);g.stroke();g.fillStyle='#777d7b';g.fillRect(90,y,250-(i*41)%70,8);if(i%2===0)g.fillRect(90,y+16,120,8)}}))});
const lostMat=std('#fff',.35,0,{map:tex(canvas(420,594,(g,w,h)=>{g.fillStyle='#f8f8f8';g.fillRect(0,0,w,h);g.strokeStyle='#4b5250';g.lineWidth=3;g.beginPath();g.roundRect(18,36,w-36,h-72,10);g.stroke();g.fillStyle='#2b312e';g.textAlign='center';g.font='700 46px Inter,sans-serif';g.fillText('Qoldirilgan',210,186);g.fillText('buyumlar',210,240);g.fillStyle='#2f6b45';g.beginPath();[[180,300],[240,300],[240,380],[282,380],[210,458],[138,380],[180,380]].forEach(p=>g.lineTo(...p));g.fill()}))});
const planMat=std('#fff',.45,0,{map:tex(canvas(600,400,(g,w,h)=>{g.fillStyle='#f2f5f1';g.fillRect(0,0,w,h);for(let i=0;i<5;i++){g.fillStyle='#2f6b45';g.fillRect(30+i*116,40,52,340);g.fillStyle='#8fb6d6';g.fillRect(30+i*116,[130,40,40,40,205][i],52,42);g.fillStyle='#8b948f';for(let j=0;j<9;j++)g.fillRect(94+i*116,52+j*38,30,5)}g.strokeStyle='#c4ccc7';for(let j=0;j<10;j++){g.beginPath();g.moveTo(20,40+j*38);g.lineTo(w-10,40+j*38);g.stroke()}}))});
{const sheet=(g,m,w,h,x,y,t,d)=>{const e=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);e.name=t;e.position.set(x,y,.004);e.receiveShadow=true;e.userData.info={t,d};g.add(e);things.push(e)},f=shell['Front wall'],l=shell['Left wall'],ri=shell['Right wall'];
 sheet(f,rulesMat,.2,.283,-1.03,1.48,'Classroom rules','Printed A4 rules, half hidden behind the smart board.');sheet(f,rulesMat,.2,.283,.967,1.49,'Classroom rules','Printed A4 rules with a computer icon.');sheet(f,lostMat,.2,.283,2.206,1.625,'Lost things sign','Reads “Qoldirilgan buyumlar”: things left behind go here.');
 sheet(l,lostMat,.2,.283,lz(6.285),1.625,'Lost things sign','Reads “Qoldirilgan buyumlar”: things left behind go here.');sheet(l,planMat,.27,.18,lz(5.905),1.69,'Timetable','Small printed table with five green columns.');
 const b=new Build();b.rbox(M.white,.085,.085,.012,.004,-2.24,.93,.006);b.rbox(M.white,.052,.056,.012,.003,-2.24,.93,.013);b.box(M.cap,.26,.012,.01,-2.41,.935,.005);b.box(M.cap,.042,H,.04,-2.535,H/2,.02);const o=b.make('Light switch');o.userData.info={t:'Light switch',d:'By the door, with the cable channel going to the corner.',light:1};f.add(o);things.push(o);
 const c=new Build();c.box(M.cap,1.25,.03,.018,D/2-.625,.77,.009);ri.add(c.make('Cable channel'));
 const k=new Build();k.rbox(M.white,.08,.12,.03,.005,lz(6.8),.96,.015);k.box(M.edge,.06,.045,.006,lz(6.8),.985,.031);l.add(k.make('Outlet'));
 const v=ri.getObjectByName('Air vent').clone();v.position.x+=6.557-2.7;v.position.y+=.045;v.userData={info:v.userData.info};ri.add(v);things.push(v)}

// door
const doorG=new THREE.Group();doorG.name='Door';{const f=shell['Front wall'],b=new Build(),x=-DX;for(const s of[-1,1])b.box(M.door,.05,DH,.17,x+s*(DW/2-.025),DH/2,-.073);b.box(M.door,DW,.05,.17,x,DH-.025,-.073);f.add(b.make('Door frame'));
 const lw=DW-.1,l=new Build(),t=.075;for(const s of[-1,1])l.box(M.door,t,DH-.06,.05,lw/2+s*(lw/2-t/2),(DH-.06)/2+.01,0);l.box(M.door,lw,.12,.05,lw/2,DH-.11,0);l.box(M.door,lw,.12,.05,lw/2,.07,0);l.add(M.glass,new THREE.PlaneGeometry(lw-.12,DH-.28),lw/2,DH/2-.02,0);
 for(const z of[.05,-.05]){l.cyl(M.dark,.012,.05,lw-.035,1.0,z*.8,P2);l.rbox(M.dark,.135,.022,.016,.006,lw-.095,1.0,z*1.25);l.box(M.dark,.034,.22,.01,lw-.035,.96,z*.56)}l.cyl(M.silver,.009,.062,lw-.035,.89,0,P2);
 doorG.add(l.make('Door leaf'));
 const sm=std('#fff',.18,0,{map:tex(canvas(420,594,(c,w,h)=>{c.fillStyle='#0c1117';c.fillRect(0,0,w,h);const k=c.createLinearGradient(0,140,0,460);k.addColorStop(0,'#0d8f2a');k.addColorStop(1,'#0a7a24');c.fillStyle=k;c.beginPath();c.roundRect(50,137,320,320,68);c.fill();c.strokeStyle='#dfe5e2';c.lineWidth=20;c.lineCap=c.lineJoin='round';for(const l of[[[168,264],[125,300],[168,336]],[[256,264],[299,300],[256,336]],[[232,232],[188,366]]]){c.beginPath();l.forEach(p=>c.lineTo(...p));c.stroke()}}))});
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(.212,.3),sm);sign.name='Door sign';sign.position.set(lw/2,1.42,-.03);sign.rotation.y=Math.PI;doorG.add(sign);const back=new THREE.Mesh(new THREE.PlaneGeometry(.21,.297),rulesMat);back.name='Rules';back.position.set(lw/2,1.42,-.026);doorG.add(back);const wh=new THREE.Mesh(new THREE.PlaneGeometry(.205,.29),M.paper);wh.name='Blank sheet';wh.position.set(lw/2+.208,1.42,-.026);doorG.add(wh);
 doorG.position.set(x-lw/2,0,-.09);doorG.userData={open:0,info:{t:'Door',d:'Dark aluminium door with a glass pane and the </> sign facing the corridor.',door:doorG}};f.add(doorG);things.push(doorG)}

// floor and ceiling
{const a=await ao('Floor',1,1),m=std('#fff',.34,0,{map:tex(floorCanvas),aoMap:a});const f=new THREE.Mesh(new THREE.PlaneGeometry(W,D),m);f.name='Floor';f.rotation.x=-P2;f.position.set(0,0,D/2);f.receiveShadow=true;room.add(f);
 const s=new Build().box(M.slab,W+.24,.12,D+.24,0,-.062,D/2).make('Slab');room.add(s);
 const cc=new Build();cc.box(M.strip,1.36,.012,.075,-1.285,.006,4.355);room.add(cc.make('Floor cable cover'))}
const ceil=new THREE.Group();ceil.name='Ceiling';room.add(ceil);shell.Ceiling=ceil;
{const t=tex(tileC,{wrap:true,rx:W/.6,ry:D/.6}),m=M.ceil=new THREE.MeshBasicMaterial({map:t,aoMap:await ao('Ceiling',1,1),aoMapIntensity:.8});
 // grid lines fall at x=-1.0+0.6n and z=0.22+0.6n
 t.offset.set((-W/2+1.0)/.6,(.22-D)/.6*-1*-1);const c=new THREE.Mesh(new THREE.PlaneGeometry(W,D),m);c.name='Ceiling tiles';c.rotation.x=P2;c.position.set(0,H,D/2);t.offset.y=-.22/.6;ceil.add(c)}
const lamps=[];M.halo.map=tex(canvas(128,128,g=>{const k=g.createRadialGradient(64,64,18,64,64,64);k.addColorStop(0,'rgba(255,255,255,.75)');k.addColorStop(.4,'rgba(255,255,255,.2)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,128,128)}));
{const b=new Build();b.cyl(M.rim,.15,.012,0,-.006,0,0,0,0,36);for(const x of[-1.3,1.1])for(const z of[.52,2.32,4.12,5.92]){const g=b.make('Downlight');const d=new THREE.Mesh(new THREE.CircleGeometry(.132,36),M.lamp);d.name='Lamp';d.rotation.x=P2;d.position.y=-.0126;g.add(d);const a=new THREE.Mesh(new THREE.PlaneGeometry(.95,.95),M.halo);a.name='Halo';a.rotation.x=P2;a.position.y=-.016;g.add(a);g.children[0].castShadow=false;g.position.set(x,H,z);ceil.add(g);lamps.push(d);g.userData.info={t:'Ceiling light',d:'Round LED panel, one of eight set in the 60 × 60 cm ceiling tiles.',light:1};things.push(g)}
 const s=new Build();s.cyl(M.white,.05,.02,0,-.01,0);s.cyl(M.white,.034,.022,0,-.03,0,0,0,0,20,.026);s.cyl(M.dark,.036,.004,0,-.022,0);for(const[x,z]of[[-1.31,3.2],[1.1,3.2],[-1.29,6.81],[1.1,6.81]]){const g=s.make('Smoke detector');g.position.set(x,H,z);ceil.add(g);g.userData.info={t:'Smoke detector',d:'One of four on the ceiling.'};things.push(g)}}
// cables gathered in trays under the desks
{const b=new Build(),y=.64;for(const[x,a,z]of[[-2.5,1.22,5.14],[2.5,1.22,5.93],[0,2.07,5.2]]){const l=z-a,m=(a+z)/2;b.box(M.frame,.09,.004,l,x,y,m);for(const s of[-1,1])b.box(M.frame,.004,.045,l,x+s*.045,y+.02,m);for(let i=0;i<4;i++)b.tube(M.cable,[[x-.027+i*.018,y+.01,a+.04],[x-.027+i*.018,y+.01,m],[x-.027+i*.018,y+.01,z-.04]],.006,6,6)}
 b.box(M.frame,3.8,.004,.09,.04,y,.1);b.box(M.frame,3.8,.045,.004,.04,y+.02,.145);b.rbox(M.black,.035,y,.035,.008,0,y/2,4.355);b.rbox(M.black,.035,y,.035,.008,-2.5,y/2,4.355);b.box(M.strip,.62,.012,.075,-.31,.006,4.355);room.add(b.make('Cable trays'))}

/* ---------- Light ---------- */
await step(92,tr('loadLights'));
const hemi=new THREE.HemisphereLight('#ffffff','#d6d2c4',1);scene.add(hemi);
const bulbs=[[-1.3,1.42],[1.1,1.42],[-1.3,5.02],[1.1,5.02]].map(([x,z],i)=>{const l=new THREE.PointLight('#fffdf8',1,0,2);l.position.set(x,H-.06,z);l.castShadow=true;l.shadow.mapSize.set(phone?512:1024,phone?512:1024);l.shadow.radius=5;l.shadow.bias=-.004;l.shadow.normalBias=.012;l.shadow.camera.near=.1;l.shadow.camera.far=9;l.shadow.intensity=.8;scene.add(l);return l});
const glow=[[0,1.3,1],[-1.6,1.2,3.3],[1.5,1.2,3.6]].map(p=>{const l=new THREE.PointLight('#a9c8ff',0,5,2);l.position.set(...p);scene.add(l);return l});
const ringL=new THREE.PointLight('#ffffff',0,6,2);ringL.position.set(-1.78,1.71,6.6);scene.add(ringL);
Object.assign(BK,{bP:{value:bulbs.map(b=>b.position)},gP:{value:glow.map(g=>g.position)},rP:{value:ringL.position},sky:{value:hemi.color},gnd:{value:hemi.groundColor}});BK.gC.value=glow[0].color;
const S={lights:true,screens:false,night:false,labels:false,measure:false};
function relight(){const on=S.lights,day=!S.night,lit=pcs.filter(p=>p.userData.on).length/pcs.length;
  bulbs.forEach(b=>b.intensity=on?3.5:0);hemi.intensity=on?1:day?.55:.06;scene.environmentIntensity=on?.42:day?.24:.03;
  glow.forEach(g=>g.intensity=lit*(on?.15:day?.5:1.5));for(const l of lamps)l.material=on?M.lamp:M.lampOff;
  M.ceil.color.set(on?'#d5d7d7':day?'#8f908f':'#0d1013');M.halo.opacity=on?.55:0;M.sky.color.set(day?'#fff4f1':'#0b1020');ring.userData.lamp.material=ring.userData.on?M.ringOn:M.ringOff;ringL.intensity=ring.userData.on?(on?.9:1.6):0;renderer.shadowMap.needsUpdate=true;dirty=2;
  BK.bK.value=bulbs[0].intensity;BK.gK.value=glow[0].intensity;BK.rK.value=ringL.intensity;BK.hK.value=hemi.intensity;BK.amb.value=scene.environmentIntensity*ENV}


/* ==================== THE GAME ==================== */
let dirty=0;
let touch=phone;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bell-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('bell-'+k,JSON.stringify(v))}catch{}}};
let roundRnd=Math.random; // the mess of the current round: seeded by the date in the daily challenge
const pick=a=>a[Math.random()*a.length|0],shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=roundRnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const stat=pcs.filter(p=>!p.userData.wake&&!p.userData.slides),laptop=pcs.find(p=>p.userData.wake),board=pcs.find(p=>p.userData.slides);
const greens=chairs.filter(c=>c.userData.info.t==='Student chair'),blacks=chairs.filter(c=>!greens.includes(c));
room.updateMatrixWorld(true);
const boxOf=(o,e=.03)=>new THREE.Box3().setFromObject(o).expandByScalar(e);
const boxes={pc:new Map(pcs.map(p=>[p,boxOf(p===laptop||p===board?p:p.children[0],.02)])),ring:boxOf(ring,-.0),door:boxOf(doorG),bin:null,sash:new Map(sashes.map(s=>[s,boxOf(s,.05)])),
 sw:boxOf(shell['Front wall'].getObjectByName('Light switch').children.find(m=>m.material===M.white),.05),table:new THREE.Box3(V(-2.56,.7,5.52),V(-1.78,1.0,6.86)),lost:new THREE.Box3(V(-2.33,1.46,7.02),V(-2.08,1.79,7.12)),posters:boxOf(shell['Poster wall'].getObjectByName('Student posters'),0),news:boxOf(shell['Right wall'].getObjectByName('New posters'),0),cert:boxOf(shell['Right wall'].getObjectByName('Certificate'))};
boxes.bin=boxOf(room.getObjectByName('Waste bin'),.05);
const aircon=shell['Poster wall'].getObjectByName('Air conditioner'),ledOn=new THREE.MeshBasicMaterial({color:'#3dff6e',toneMapped:false}),ledOff=new THREE.MeshBasicMaterial({color:'#2a302d'});
aircon.userData.led=new THREE.Mesh(new THREE.CircleGeometry(.009,16),ledOff);aircon.userData.led.position.set(-1.77+.36,2.79,.2232);aircon.add(aircon.userData.led);aircon.userData.on=false;boxes.air=new THREE.Box3(V(-2.27,2.62,0),V(-1.27,3.08,.42)); // the unit itself, not its cable channel down the wall
function setAir(on){aircon.userData.on=on;aircon.userData.led.material=on?ledOn:ledOff}boxes.ring.min.y=1.45;

/* fewer draw calls: everything that never moves is merged by material */
{const keep=new Set([...chairs,...Object.values(shell)]),swap=new Set([...pcs.map(p=>p.userData.scr),ring.userData.lamp]),by=new Map(),gone=[];
 for(const g of [...room.children]){if(keep.has(g)||g.isMesh)continue;g.traverse(m=>{if(!m.isMesh||swap.has(m))return;const k=m.material.uuid+m.castShadow;by.has(k)||by.set(k,[m.material,m.castShadow,[]]);let q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();for(const a in q.attributes)if(!['position','normal','uv'].includes(a))q.deleteAttribute(a);by.get(k)[2].push(q.applyMatrix4(m.matrixWorld));gone.push(m)})}
 gone.forEach(m=>m.removeFromParent());for(const[mat,cast,l]of by.values()){const m=new THREE.Mesh(mergeGeometries(l),mat);m.castShadow=cast;m.receiveShadow=true;m.matrixAutoUpdate=false;room.add(m)}}

/* Baked light: each of these surfaces is drawn flat into its own texture, laid out like its picture, lit by the
   four lamps with their soft shadows. Done once while loading; afterwards there are no lamps for the GPU at all.
   Things that move (chairs, the door, the windows) leave no baked shadow behind. */
if(weak){await step(96,tr('loadLights'));
 const surf=[room.getObjectByName('Floor'),...['Poster wall','Left wall','Right wall','Front wall'].map(n=>shell[n].getObjectByName(n+' surface'))],
  off=[],cam1=new THREE.PerspectiveCamera(),uT={value:new THREE.Matrix3()},mat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),bg=scene.background;
 for(const o of[...chairs,doorG,...sashes])o.traverse(m=>{if(m.castShadow){m.castShadow=false;off.push(m)}});
 mat.onBeforeCompile=s=>{s.uniforms.uT=uT;
   s.vertexShader='uniform mat3 uT;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\ngl_Position=vec4((uT*vec3(uv,1.)).xy*2.-1.,0.,1.);');
   s.fragmentShader='#undef DOUBLE_SIDED\n'+s.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.rgb*=3.;')}; // stored ×3 for precision in the dark
 cam1.layers.set(1);bulbs.forEach(b=>{b.intensity=1;b.layers.enable(1)});scene.background=null;scene.updateMatrixWorld(true);renderer.shadowMap.needsUpdate=true;
 for(const s of surf){const m=s.material,b=(s.geometry.computeBoundingBox(),s.geometry.boundingBox),
   rt=new THREE.WebGLRenderTarget(Math.ceil((b.max.x-b.min.x)*100),Math.ceil((b.max.y-b.min.y)*100),{colorSpace:THREE.SRGBColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  m.map.updateMatrix();uT.value.copy(m.map.matrix);rt.texture.repeat.copy(m.map.repeat);rt.texture.offset.copy(m.map.offset);
  s.material=mat;s.layers.enable(1);s.frustumCulled=false;renderer.setRenderTarget(rt);renderer.setClearColor('#5a5a5a',1);renderer.render(scene,cam1);
  s.material=m;s.layers.disable(1);s.frustumCulled=true;m.lightMap=rt.texture}
 renderer.setRenderTarget(null);renderer.setClearColor('#000000',1);scene.background=bg;off.forEach(m=>m.castShadow=true);mat.dispose();
 for(const l of[...bulbs,...glow,ringL,hemi]){l.layers.disable(1);l.shadow?.dispose();scene.remove(l)}renderer.shadowMap.enabled=false;
 const o=shell['Front wall'].getObjectByName('Front wall outside');o.material=o.material.clone();o.material.lightMap=null;relight()}

/* ---------- Things to find ---------- */
const loose=new THREE.Group();scene.add(loose);
const ballGeo=(()=>{const g=new THREE.IcosahedronGeometry(.042,2),p=g.attributes.position,seen={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();const f=seen[k]??=.72+rnd()*.42;p.setXYZ(i,p.getX(i)*f,p.getY(i)*f,p.getZ(i)*f)}g.computeVertexNormals();return g})();
const ballMat=std('#f4f3ec',.85,0,{flatShading:true});
const lostKinds=[
 ['water bottle',()=>{const b=new Build();b.cyl(std('#2f86d6',.25),.032,.17,0,.085,0,0,0,0,24);b.cyl(M.white,.018,.03,0,.185,0,0,0,0,20);b.cyl(std('#ffd34d',.5),.0325,.05,0,.09,0,0,0,0,24);return b.make('Lost')}],
 ['notebook',()=>{const b=new Build();b.box(std('#e2543f',.5),.15,.012,.2,0,.007,0);b.box(M.paper,.146,.008,.197,.003,.007,0);b.box(std('#ffffff',.6),.08,.001,.04,0,.0135,-.04);return b.make('Lost')}],
 ['pencil case',()=>{const b=new Build();b.rbox(std('#8a4fd0',.7),.2,.05,.075,.022,0,.026,0);b.box(M.silver,.16,.004,.004,0,.052,0);return b.make('Lost')}]];
let items=[],held=[];const hand=new THREE.Group();cam.add(hand);scene.add(cam);
hand.position.set(.23,-.2,-.42);
function showHand(){hand.clear();held.slice(-3).forEach((h,i)=>{const o=h.kind==='rubbish'?new THREE.Mesh(ballGeo,ballMat):h.make();o.scale.setScalar(h.kind==='rubbish'?1:.55);o.position.set((i-1)*-.045,i*.03,i*.02);o.traverse(m=>{m.castShadow=false});hand.add(o)})}

/* ---------- Sound, all made in code ----------
   Every sound goes through one mix: a soft compressor and a short classroom echo (a reverb made of fading noise),
   so they all sit in the same room. Things in the room are heard from where they are: left or right, near or far. */
let ac=null,mix=null,wet=null,noise=null,pink=null,brown=null;const soundOn=()=>$('snd').checked,rr=(a,b)=>a+Math.random()*(b-a);
const where=o=>!o?null:o.isVector3?o:o.isBox3?o.getCenter(V(0,0,0)):o.getWorldPosition(V(0,0,0));
function build(){const R=ac.sampleRate,buf=fill=>{const b=ac.createBuffer(1,R*2,R),d=b.getChannelData(0);fill(d);let m=0;for(const v of d)m=Math.max(m,Math.abs(v));for(let i=0;i<d.length;i++)d[i]/=m;return b};
  noise=buf(d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1});
  pink=buf(d=>{let a=0,b=0,c=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;d[i]=a+b+c+w*.1848}});
  brown=buf(d=>{let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l}});
  // the room: under a second of fading stereo noise that gets darker as it dies, after a few early echoes off the walls
  const L=R*.85|0,ir=ac.createBuffer(2,L,R);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<L;i++){const t=i/R,k=Math.min(.92,.25+t);lp+=(1-k)*(Math.random()*2-1-lp);d[i]=lp*Math.exp(-t*7)*Math.min(1,t/.004)}
    for(const e of[.007,.011,.016,.023,.031])d[(e+rr(0,.002))*R|0]+=rr(.2,.45)*(Math.random()<.5?-1:1)}
  const comp=ac.createDynamicsCompressor(),hp=ac.createBiquadFilter(),hs=ac.createBiquadFilter(),verb=ac.createConvolver();
  comp.threshold.value=-18;comp.knee.value=10;comp.ratio.value=4;comp.attack.value=.003;comp.release.value=.2;
  hp.type='highpass';hp.frequency.value=35;hs.type='highshelf';hs.frequency.value=9000;hs.gain.value=-3;
  mix=ac.createGain();mix.gain.value=.8;mix.connect(hp).connect(hs).connect(comp).connect(ac.destination);
  verb.buffer=ir;wet=ac.createGain();wet.gain.value=.6;wet.connect(verb).connect(hp)}
function audio(){if(ac||!soundOn())return;try{ac=new AudioContext();build()}catch{ac=null}}
// a sound's way out: placed in the room if it has a place, then to the mix and (a little of it) to the echo
function route(n,at,send=.2,roll=.8){let o=n;const p=where(at);
  if(p){o=ac.createPanner();o.panningModel='equalpower';o.distanceModel='inverse';o.refDistance=1.2;o.rolloffFactor=roll;
    if(o.positionX){o.positionX.value=p.x;o.positionY.value=p.y;o.positionZ.value=p.z}else o.setPosition(p.x,p.y,p.z);n.connect(o)}
  o.connect(mix);if(send){const s=ac.createGain();s.gain.value=send;o.connect(s).connect(wet)}return o}
const earP=V(0,0,0),earF=V(0,0,0),earU=V(0,0,0),earQ=new THREE.Quaternion();
function ears(){if(!ac)return;const L=ac.listener;cam.getWorldPosition(earP);cam.getWorldQuaternion(earQ);earF.set(0,0,-1).applyQuaternion(earQ);earU.set(0,1,0).applyQuaternion(earQ);
  if(L.positionX){L.positionX.value=earP.x;L.positionY.value=earP.y;L.positionZ.value=earP.z;L.forwardX.value=earF.x;L.forwardY.value=earF.y;L.forwardZ.value=earF.z;L.upX.value=earU.x;L.upY.value=earU.y;L.upZ.value=earU.z}
  else{L.setPosition(earP.x,earP.y,earP.z);L.setOrientation(earF.x,earF.y,earF.z,earU.x,earU.y,earU.z)}}
// filtered noise: centre f (gliding to sweep), length t, loudness v, attack a, delay d
function burst({f=1000,t=.1,v=.2,q=1,type='bandpass',a=.002,buf=noise,at,send=.2,d=0,sweep}={}){if(!ac||!soundOn())return;
  const n=ac.currentTime+d,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;b.type=type;b.Q.value=q;
  b.frequency.setValueAtTime(f,n);if(sweep)b.frequency.exponentialRampToValueAtTime(sweep,n+t);
  g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+a);g.gain.exponentialRampToValueAtTime(.0001,n+t);
  s.connect(b).connect(g);route(g,at,send);s.start(n,rr(0,Math.max(0,1.9-t)),t+.05)}
// a struck or played note: partials p = [ratio, level, length factor], optional pitch bend and low-pass
function note({f=440,t=.3,v=.1,d=0,type='sine',a=.005,p=[[1,1]],at,send=.3,bend=0,lp}={}){if(!ac||!soundOn())return;
  const n=ac.currentTime+d,g=ac.createGain();let o=g;if(lp){o=ac.createBiquadFilter();o.type='lowpass';o.frequency.value=lp;g.connect(o)}route(o,at,send);
  for(const[r,l,k=1]of p){const s=ac.createOscillator(),e=ac.createGain(),T=t*k;s.type=type;s.frequency.setValueAtTime(f*r,n);if(bend)s.frequency.exponentialRampToValueAtTime(f*r*bend,n+T);
    e.gain.setValueAtTime(0,n);e.gain.linearRampToValueAtTime(v*l,n+a);e.gain.exponentialRampToValueAtTime(.0001,n+T);s.connect(e).connect(g);s.start(n);s.stop(n+T+.05)}}
const bell3=[[1,1],[3.99,.25,.18],[9.2,.06,.07]]; // a soft mallet on a wooden bar
const snd={
 step(){const k=rr(.85,1.15),v=rr(.7,1);burst({buf:brown,type:'lowpass',f:220*k,q:.6,t:.13,v:.55*v,send:.05});note({f:62*k,t:.09,v:.16*v,bend:.55,send:0});burst({f:2600*k,q:1.4,t:.03,v:.03*v,a:.001,send:.08})},
 click(at){const k=rr(.92,1.08);burst({type:'highpass',f:3500*k,q:.7,t:.014,v:.4,a:.0008,at,send:.12});note({f:1750*k,t:.04,v:.07,a:.0008,p:[[1,1],[2.76,.45,.6]],at,send:.12});burst({type:'highpass',f:2800*k,q:.7,t:.012,v:.18,a:.0008,d:.05,at,send:.12})},
 // a computer: its button, the fan spinning up, then a soft start-up chord
 pc(at){snd.click(at);burst({buf:pink,f:160,sweep:520,q:.9,t:1.8,v:.09,a:.5,at,send:.08});
   [523.25,783.99,1046.5,1318.5].forEach((f,i)=>note({f,t:1.6-i*.15,v:.05,d:.28+i*.07,a:.015,p:[[1,1],[2,.22,.5],[3.01,.07,.3]],lp:3200,at,send:.45}))},
 pcOff(at){snd.click(at);burst({buf:pink,f:480,sweep:120,q:.9,t:1.1,v:.06,a:.01,at,send:.08});note({f:659.25,t:.35,v:.035,d:.08,a:.01,at,send:.4});note({f:493.88,t:.5,v:.035,d:.2,a:.01,at,send:.4})},
 slide(at){burst({f:700,sweep:2600,q:1.2,t:.22,v:.08,a:.08,at,send:.2});note({f:1318.5,t:.25,v:.03,d:.12,p:[[1,1],[2,.2,.5]],at,send:.35})},
 // a chair pushed back in: rubber feet juddering over the floor, the legs ringing a little, a bump at the end
 chair(at){if(!ac||!soundOn())return;const n=ac.currentTime,T=rr(.34,.48),s=ac.createBufferSource(),b=ac.createBiquadFilter(),pk=ac.createBiquadFilter(),r=ac.createGain(),g=ac.createGain(),am=ac.createOscillator(),ad=ac.createGain();
   s.buffer=noise;b.type='bandpass';b.Q.value=3;b.frequency.setValueAtTime(rr(520,700),n);b.frequency.linearRampToValueAtTime(rr(330,450),n+T);
   pk.type='peaking';pk.frequency.value=rr(1000,1500);pk.Q.value=9;pk.gain.value=12;
   am.type='sawtooth';am.frequency.setValueAtTime(rr(30,46),n);am.frequency.linearRampToValueAtTime(rr(18,26),n+T);ad.gain.value=.4;r.gain.value=.6;am.connect(ad).connect(r.gain);
   g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.5,n+.035);g.gain.linearRampToValueAtTime(.36,n+T*.75);g.gain.exponentialRampToValueAtTime(.001,n+T);
   s.connect(b).connect(pk).connect(r).connect(g);route(g,at,.2);s.start(n,rr(0,1.4),T+.05);am.start(n);am.stop(n+T+.05);
   note({f:85,t:.14,v:.12,bend:.7,d:T-.03,at,send:.15});burst({buf:brown,type:'lowpass',f:300,q:.7,t:.1,v:.35,d:T-.03,at,send:.1})},
 sit(at){burst({f:rr(260,340),q:3,t:.18,v:.25,at,send:.12});burst({f:rr(1200,1600),q:6,t:.12,v:.05,d:.03,at,send:.12});note({f:95,t:.12,v:.12,bend:.7,d:.02,at,send:.1})},
 paper(){for(let i=0,d=0;i<16;i++,d+=rr(.008,.028))burst({f:rr(1500,7000),q:rr(.7,2.5),t:rr(.012,.045),v:rr(.04,.22),a:.001,d,send:.1})},
 bin(at){snd.paper();[[210,.4,7],[520,.18,9],[1130,.07,12]].forEach(([f,v,q])=>burst({f,q,t:.22,v,a:.002,d:.05,at,send:.25}));note({f:140,t:.16,v:.1,bend:.8,d:.05,at,send:.2})},
 put(at){note({f:rr(380,460),t:.07,v:.18,a:.001,p:[[1,1],[2.3,.4,.6],[4.1,.15,.4]],at,send:.2});burst({f:1200,q:1.5,t:.04,v:.25,a:.001,at,send:.15});note({f:120,t:.08,v:.08,bend:.8,at,send:.1})},
 sash(at,shut){burst({f:shut?900:1400,q:2,t:.05,v:.5,a:.001,at,send:.2});burst({f:500,sweep:shut?300:700,q:4,t:.3,v:.2,a:.05,at,send:.2});
   if(shut){note({f:110,t:.12,v:.1,bend:.8,d:.25,at,send:.2});burst({type:'highpass',f:3000,q:.7,t:.015,v:.15,a:.001,d:.27,at,send:.2})}},
 air(on){const at=boxes.air,sq={type:'square',lp:3500,at,send:.15};snd.click(at);if(on){note({f:2093,t:.09,v:.05,d:.06,...sq});note({f:2637,t:.12,v:.05,d:.17,...sq})}else note({f:1568,t:.14,v:.05,d:.06,...sq})},
 done(){[1046.5,1318.5,1568].forEach((f,i)=>note({f,t:.55,v:.07,d:i*.075,a:.002,p:bell3,send:.35}));note({f:2093,t:.9,v:.025,d:.24,a:.01,p:[[1,1],[2.01,.3,.6]],send:.5})},
 badge(){[1568,2093,2637,3136].forEach((f,i)=>note({f,t:.7,v:.045,d:i*.06,a:.003,p:[[1,1],[2.76,.2,.3],[5.4,.06,.15]],send:.5}));for(let i=0;i<10;i++)note({f:rr(3500,6500),t:.18,v:.012,d:.2+i*rr(.02,.05),a:.002,send:.6})},
 wrong(){note({f:220,t:.16,v:.04,type:'triangle',p:[[1,1],[1.01,.8]],lp:1400,send:.15});note({f:185,t:.26,v:.04,type:'triangle',d:.12,p:[[1,1],[1.01,.8]],lp:1400,send:.15})},
 key(){burst({type:'highpass',f:rr(2500,4000),q:.8,t:.02,v:rr(.08,.14),a:.0008,send:.05});burst({buf:brown,type:'lowpass',f:300,q:.7,t:.03,v:.12,send:0})},
 throw(){burst({f:450,sweep:1700,q:1.4,t:.24,v:.16,a:.07,send:.1})},
 bounce(at,s){const v=Math.min(1,s/4);burst({f:rr(500,900),q:1.5,t:.035,v:.18*v,a:.001,at,send:.15});burst({buf:brown,type:'lowpass',f:250,q:.7,t:.04,v:.25*v,a:.001,at,send:.1})},
 rim(at){note({f:rr(620,700),t:.09,v:.08,a:.001,p:[[1,1],[2.41,.5,.6],[3.9,.2,.4]],at,send:.25});burst({f:1800,q:2,t:.02,v:.1,a:.001,at,send:.2})},
 score(at){burst({f:300,q:5,t:.18,v:.3,at,send:.25});burst({f:2500,q:1,t:.06,v:.08,at,send:.2});note({f:1174.7,t:.25,v:.06,d:.05,p:bell3,send:.35});note({f:1760,t:.45,v:.06,d:.13,p:bell3,send:.4})},
 beep(){note({f:1318.5,t:.14,v:.15,a:.004,p:[[1,1],[2,.12,.5]],send:.15})},
 tick(i,l){const f=i%2?2700:3300;burst({f,q:8,t:.014,v:.45*l,a:.0006,send:.18});note({f:f/2.1,t:.03,v:.04*l,a:.0006,send:.18})},
 // the school bell by the door: a clapper hits a steel dome 24 times a second; every partial rings, fades a little and is hit again
 bell(win){if(!ac||!soundOn())return;const n=ac.currentTime+.05,T=2.8,F=980,out=ac.createGain(),lp=ac.createBiquadFilter();
   lp.type='lowpass';lp.frequency.value=5500;out.gain.value=BELL;out.connect(lp);route(lp,doorG,.5,.3);
   for(const[r,l,tau]of[[1,1,.35],[1.006,.7,.35],[2.43,.55,.18],[2.98,.4,.15],[4.36,.3,.09],[5.53,.22,.07],[7.1,.12,.05]]){
     const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=F*r;g.gain.value=0;o.connect(g).connect(out);
     for(let t=0;t<T;t+=1/24){const h=n+t+rr(-.002,.002);g.gain.setValueAtTime(l*rr(.8,1)*Math.min(1,.3+t/.08),h);g.gain.setTargetAtTime(0,h+.001,tau)}
     g.gain.setTargetAtTime(0,n+T,tau*4);o.start(n);o.stop(n+T+2.5)}
   const c=ac.createOscillator(),cf=ac.createBiquadFilter(),cg=ac.createGain();c.type='sawtooth';c.frequency.value=24;cf.type='highpass';cf.frequency.value=2500;cg.gain.value=.06;c.connect(cf).connect(cg).connect(out);c.start(n);c.stop(n+T);
   if(win)[523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>note({f,t:1.2,v:.05,d:.35+i*.08,a:.005,p:[[1,1],[2,.3,.5],[3.99,.1,.2]],send:.45}));
   else if(win===false)[392,369.99,349.23,329.63].forEach((f,i)=>note({f,t:i<3?.3:.9,v:.06,d:.4+i*.3,type:'triangle',lp:1800,send:.35}))}};
const BELL=.11;
// the air conditioner while it runs: fan noise with a low motor hum, heard from the unit
let hum=null;function humming(dt){ears();if(!ac)return;
  if(!hum){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),b=ac.createBiquadFilter(),m=ac.createOscillator(),mg=ac.createGain(),g=ac.createGain();
    s.buffer=pink;s.loop=true;f.type='lowpass';f.frequency.value=700;b.type='peaking';b.frequency.value=240;b.Q.value=2;b.gain.value=6;m.frequency.value=100;mg.gain.value=.08;
    s.connect(f).connect(b).connect(g);m.connect(mg).connect(g);g.gain.value=0;route(g,boxes.air,.15);s.start();m.start();hum=g}
  hum.gain.setTargetAtTime(soundOn()&&aircon.userData.on&&G.mode==='play'?HUM:0,ac.currentTime,.4)}
const HUM=.12;
// students gathering in the corridor, heard through the door: a murmur plus eight voices,
// each a buzzing tone shaped into vowels that change syllable by syllable. More of them talk as the bell comes closer.
const VOW=[[730,1090],[270,2290],[530,1840],[300,870],[570,840],[440,1020],[660,1720],[390,2300]];
let hall=null;function corridor(dt){if(!ac)return;const n=ac.currentTime;
  if(!hall){const out=ac.createGain(),lp=ac.createBiquadFilter(),s=ac.createBufferSource(),mf=ac.createBiquadFilter(),mg=ac.createGain();
    lp.type='lowpass';lp.frequency.value=1100;out.gain.value=0;out.connect(lp);route(lp,doorG,.6,.3);
    s.buffer=pink;s.loop=true;mf.type='lowpass';mf.frequency.value=450;mg.gain.value=0;s.connect(mf).connect(mg).connect(out);s.start();
    const v=Array.from({length:8},(_,i)=>{const o=ac.createOscillator(),g=ac.createGain(),base=i%3?rr(105,150):rr(190,260),fs=[0,1].map(()=>{const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=6;o.connect(f).connect(g);return f});
      o.type='sawtooth';o.frequency.value=base;g.gain.value=0;g.connect(out);o.start();return{o,fs,g,base,t:rr(0,1)}});
    hall={out,v,mg}}
  const on=G.mode==='play'&&!G.free&&soundOn(),p=on?1-G.left/G.total:0;
  hall.out.gain.setTargetAtTime(on?(.05+.45*p*p)*CROWD:0,n,.6);hall.mg.gain.setTargetAtTime(on?.3+.7*p:0,n,1);
  hall.v.forEach((x,i)=>{x.t-=dt;if(x.t>0)return;
    if(on&&i<2+p*6.5&&Math.random()<.85){if(Math.random()<.25){x.t=.05;x.g.gain.setTargetAtTime(.05,n,.015);return} // a consonant: a short dip
      const[a,b]=VOW[Math.random()*VOW.length|0],k=x.base>170?1.15:1;x.t=rr(.09,.22);x.fs[0].frequency.setTargetAtTime(a*k,n,.025);x.fs[1].frequency.setTargetAtTime(b*k,n,.025);
      x.o.frequency.setTargetAtTime(x.base*rr(.85,1.25),n,.06);x.g.gain.setTargetAtTime(rr(.4,1),n,.02)}
    else{x.t=rr(.2,.9);x.g.gain.setTargetAtTime(0,n,.05)}})}
const CROWD=1;
// the clock: ticks in the last minute, faster near the end
let tickT=0,tickN=0;function ticking(dt){if(G.free||G.mode!=='play')return;const l=G.left,step=l<=10?.25:l<=30?.5:l<=60?1:0;if(!step){tickT=0;return}
  tickT-=dt;if(tickT<=0){tickT=step;snd.tick(tickN++,l<=30?1:.6)}}
// for tests: how loud the mix is right now
let meterA=null;function meter(){if(!ac)return null;if(!meterA){meterA=ac.createAnalyser();meterA.fftSize=8192;mix.connect(meterA)}const d=new Float32Array(8192);meterA.getFloatTimeDomainData(d);let s=0,pk=0;for(const v of d){s+=v*v;pk=Math.max(pk,Math.abs(v))}return{rms:+(10*Math.log10(s/d.length||1e-12)).toFixed(1),peak:+(20*Math.log10(pk||1e-9)).toFixed(1)}}
// for tests: plays one sound into a silent offline mix and measures it
async function renderSound(name,...args){const keep=[ac,mix,wet,noise,pink,brown];ac=new OfflineAudioContext(2,44100*5,44100);build();
  try{snd[name](...args);const b=await ac.startRendering();let pk=0,s=0,c=0,end=0;
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);if(v!==v)return{nan:true};if(v>pk)pk=v;if(v>.001){s+=v*v;c++;end=Math.max(end,i)}}}
    return{peak:+(20*Math.log10(pk||1e-9)).toFixed(1),rms:+(10*Math.log10(s/(c||1)||1e-12)).toFixed(1),len:+(end/44100).toFixed(2)}}finally{[ac,mix,wet,noise,pink,brown]=keep}}

/* ---------- Jobs ---------- */
const G={mode:'menu',free:false,left:300,hint:false,done:{pc:0,chair:0,trash:0,lost:0,light:0,board:0}};
const need={light:1,pc:24,chair:6,trash:6,lost:3,board:1};
const LV={easy:{time:420,chair:4,trash:4,hints:true},normal:{time:300,chair:6,trash:6},hard:{time:180,chair:8,trash:8,hide:true,noHints:true},daily:{time:300,chair:6,trash:6,daily:true}};
// the daily challenge: today's date picks the mess, so every player gets the same room
const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()},dayText=d=>String(d%100).padStart(2,'0')+'.'+String((d/100|0)%100).padStart(2,'0');
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const tag=(lv=G.lv,day=today())=>lv==='daily'?'daily-'+day:lv,lvName=(lv=G.lv,day=today())=>lv==='daily'?tr('dailyOf',dayText(day)):tr({easy:'lvEasy',normal:'lvNormal',hard:'lvHard'}[lv]);
try{for(const k of Object.keys(localStorage))if(/^bell-(best|board)-daily-/.test(k)&&!k.endsWith('-'+today()))localStorage.removeItem(k)}catch{} // only today's daily records are kept
G.lv=LV[store.get('lvl')]?store.get('lvl'):'normal';G.total=300;
const bestKey=()=>'best-'+tag(),getBest=()=>store.get(bestKey(),G.lv==='normal'?store.get('best',null):null);
const boardKey=(k=tag())=>'board-'+k,getBoard=(k=tag())=>store.get(boardKey(k),[]);
const fits=(t,k)=>{const L=getBoard(k),C=cloud[k]?.list;return L.length<10||t>L[L.length-1].t||!!C&&(C.length<10||t>C[C.length-1].t)};
// the shared top 10 of every player, kept on a small Vercel server (see server/); the device's own top 10 is the fallback
const SCORES='https://before-the-bell-scores.vercel.app/api/scores',cloud={};
async function api(opt,q=''){const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);try{const r=await fetch(SCORES+q,{...opt,signal:c.signal});return{status:r.status,data:await r.json().catch(()=>({}))}}finally{clearTimeout(t)}}
async function fetchBoard(k){const c=cloud[k];if(c?.busy||c?.at>Date.now()-20000)return;cloud[k]={...c,busy:true};
  try{const r=await api({},'?tag='+encodeURIComponent(k));if(r.status!==200||!Array.isArray(r.data.list))throw 0;cloud[k]={list:r.data.list,at:Date.now(),id:c?.id}}catch{cloud[k]={...c,busy:false,err:true,at:Date.now()}}
  if(tag()===k)boardUI()}
function boardUI(hi=-1){const k=tag(),c=cloud[k],C=c?.list,L=C||getBoard();fetchBoard(k);$('bhead').textContent=tr(C?'lbAll':'lbTitle',lvName());$('boff').hidden=!(c?.err&&!C);
  $('blist').replaceChildren(...L.map((r,i)=>{const li=document.createElement('li'),n=document.createElement('b'),t=document.createElement('span');li.className=(C?r.id&&r.id===c.id:i===hi)?'me':'';n.textContent=r.n;t.textContent=tr('leftShort',fmt(r.t));li.append(n,t);return li}));
  $('bempty').textContent=tr('boardEmpty');$('bempty').hidden=L.length>0}
async function saveScore(){if($('saveB').disabled)return;const name=($('nick').value.trim().replace(/\s+/g,' ')||tr('player')).slice(0,16),lv=G.roundLv,k=tag(lv,G.roundDay),t=G.result;store.set('nick',name);
  // the shared board first: it may turn the name down; without internet the score is still kept on this device
  $('saveB').disabled=true;$('saveB').textContent=tr('saving');let up=null;
  try{up=await api({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tag:k,t,n:name})})}catch{}
  $('saveB').disabled=false;$('saveB').textContent=tr('save');
  if(up?.status===400&&up.data.error==='rude'){$('mx').textContent=tr('nameRude');$('mx').hidden=false;$('nick').focus();return}
  if(up?.status===200&&Array.isArray(up.data.list))cloud[k]={list:up.data.list,at:Date.now(),id:up.data.id};
  const L=getBoard(k),r={n:name,t,d:Date.now()};L.push(r);L.sort((a,b)=>b.t-a.t);L.length=Math.min(L.length,10);store.set(boardKey(k),L);G.saved=true;
  G.lv=lv;store.set('lvl',lv);menu('end',true);openPanel('bboard','pboard');boardUI(L.indexOf(r));const C=cloud[k]?.list,ci=C?C.findIndex(e=>e.id===cloud[k].id):-1,at=C?ci+1:L.indexOf(r)+1;if(at>0){$('mx').textContent=tr('placeMsg',at);$('mx').hidden=false}if(at===1)confetti(50)}
function lvlUI(){for(const b of document.querySelectorAll('#lvl button')){b.setAttribute('aria-checked',b.dataset.lv===G.lv);b.lastChild.textContent=LV[b.dataset.lv].daily?tr('dailySmall'):tr('minutes',LV[b.dataset.lv].time/60)}}
const names=k=>tr('job_'+k);
function jobs(){const d=G.done;const open=Object.keys(need).filter(k=>d[k]<need[k]),k0=open.includes(G.now)?G.now:open[0];$('jn').textContent=k0?names(k0)+(need[k0]>1?` ${d[k0]}/${need[k0]}`:''):tr('allDone');$('jl').replaceChildren(...Object.keys(need).map(k=>{const l=document.createElement('li'),a=document.createElement('span');a.textContent=names(k);l.className=(d[k]>=need[k]?'ok':'')+(G.just===k?' just':'');l.append(a);if(need[k]>1){const b=document.createElement('b');b.textContent=`${d[k]}/${need[k]}`;l.append(b)}return l}));G.just=null}
let sayT=0;function say(t,s=3){$('say').textContent=t;$('say').hidden=false;sayT=s}
function check(k,quiet){G.now=k;const d=G.done[k],was=G.was?.[k]??0,full=d>=need[k],first=full&&was<need[k];(G.was??={})[k]=d;if(first)G.just=k;jobs();if(full){snd.done()}
  if(!G.free){if(first&&k==='light'&&G.tut){G.tut=false;store.set('tut',true);setTimeout(()=>say(tr('guideNext'),6),900)}if(first){pop('✓ '+names(k),'good');confetti(28)}else if(d>was&&need[k]>1&&!quiet)pop(`+${d-was} · ${d}/${need[k]}`)}
  if(!G.free&&Object.keys(need).every(q=>G.done[q]>=need[q]))setTimeout(()=>finish(true),700);else if(full&&!G.free)say(tr('jobDone',names(k)))}
function pop(t,c=''){const b=$('pops'),e=document.createElement('div');e.className='pop '+c;e.textContent=t;b.append(e);while(b.children.length>3)b.firstChild.remove();setTimeout(()=>e.remove(),1300)}
function confetti(n){if(calm)return;for(let i=0;i<n;i++){const s=document.createElement('i'),a=Math.random()*Math.PI*2,r=90+Math.random()*220;
  s.style.cssText=`--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r-80}px;--r:${Math.random()*720-360}deg;background:${pick(['#35c25f','#ffd34d','#ffffff','#5aa8ff','#ff7a59'])};animation-delay:${Math.random()*.1}s`;$('fx').append(s);setTimeout(()=>s.remove(),1500)}}
const EXTRA=['win','ring','air'];
/* ---------- Badges: kept on this device ---------- */
const BADGES=[['firstWin','🎉'],['stars3','⭐'],['hard3','🔥'],['secret','🎯'],['bank','🧱'],['streak3','🔁'],['coder','💻'],['coder10','⌨️'],['daily','📅'],['daily3','🗓️'],['debug','🐞']];
const got=store.get('badges',{});if(store.get('teacherShot',false)&&!got.secret){got.secret=Date.now();store.set('badges',got)} // found before badges existed
function badge(id){if(got[id])return;got[id]=Date.now();store.set('badges',got);G.newBadges.push(id);pop(tr('badgeGot',tr('badges')[id][0]),'gold');snd.badge();badgeUI()}
function badgeUI(){const B=tr('badges');$('bdhead').textContent=tr('badgeCount',BADGES.filter(([k])=>got[k]).length,BADGES.length);
  $('bdlist').replaceChildren(...BADGES.map(([k,ic])=>{const li=document.createElement('li'),i=document.createElement('i'),b=document.createElement('b'),s=document.createElement('small');li.className=got[k]?'got':'';i.textContent=ic;i.setAttribute('aria-hidden','true');b.textContent=B[k][0];s.textContent=B[k][1];li.append(i,b,s);return li}))}
G.newBadges=[];live.push(badgeUI);badgeUI();
function count(){G.done.pc=stat.filter(p=>p.userData.on).length;G.done.chair=need.chair-greens.filter(c=>c.userData.messy).length;G.done.light=+S.lights;G.done.board=+board.userData.on;
  if(need.win)G.done.win=Math.max(0,need.win-sashes.filter(s=>!s.userData.shut).length);if(need.ring)G.done.ring=+!ring.userData.on;if(need.air)G.done.air=+!aircon.userData.on}

/* ---------- Player ---------- */
const me={x:1.55,z:6.35,yaw:.2,pitch:-.03,vx:0,vz:0,duck:0,duckOn:false,walk:0,sit:null,tall:1.76,t:0},R=.19;
const eye=()=>me.tall-.115;
const solids=()=>chairs.filter(c=>c!==me.sit).map(c=>[c.position.x+Math.sin(c.rotation.y)*.08,c.position.z+Math.cos(c.rotation.y)*.08,.17]).concat([[2.38,6.92,.13],[-1.78,6.83,.13]]);
function push(p){for(let k=0;k<3;k++){
  for(const[cx,cz,r]of solids()){const dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz)||1e-4;if(d<R+r){p.x=cx+dx/d*(R+r);p.z=cz+dz/d*(R+r)}}
  for(const b of block){const cx=Math.max(b[0],Math.min(b[1],p.x)),cz=Math.max(b[2],Math.min(b[3],p.z));let dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);if(d>=R)continue;
    if(d>1e-5){p.x=cx+dx/d*R;p.z=cz+dz/d*R}else{const s=[p.x-b[0],b[1]-p.x,p.z-b[2],b[3]-p.z],i=s.indexOf(Math.min(...s));if(i===0)p.x=b[0]-R;else if(i===1)p.x=b[1]+R;else if(i===2)p.z=b[2]-R;else p.z=b[3]+R}}
  p.x=Math.max(-W/2+R+.02,Math.min(W/2-R-.02,p.x));p.z=Math.max(R+.02,Math.min(D-R-.02,p.z))}
 return p}
const free=(x,z,r)=>!block.some(b=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r);
const keys=new Set(),joy={x:0,y:0};
function sitDown(c){me.sit=c;me.seatPc=stat.map(p=>[p,Math.hypot(p.position.x-c.userData.home[0],p.position.z-c.userData.home[1])]).filter(a=>a[1]<1.1).sort((a,b)=>a[1]-b[1])[0]?.[0]||null;me.duckOn=false;const r=c.rotation.y;me.from=[cam.position.clone(),me.yaw,me.pitch];me.back={x:me.x,z:me.z};me.t=0;let y=r;while(y-me.yaw>Math.PI)y-=2*Math.PI;while(y-me.yaw<-Math.PI)y+=2*Math.PI;me.to=[V(c.position.x+Math.sin(r)*.17,(c.userData.seat||.44)+me.tall*.41,c.position.z+Math.cos(r)*.17),y,-.12];snd.sit(c);say(tr(touch?'standTouch':'standKeys')+(me.seatPc?'. '+tr('sitCode'):''),5)}
function standUp(){const c=me.sit,r=c.rotation.y;let best=null;for(const[a,d]of[[0,.62],[.9,.6],[-.9,.6],[1.6,.55],[-1.6,.55]]){const p={x:c.position.x+Math.sin(r+a)*d,z:c.position.z+Math.cos(r+a)*d},q=push({...p}),e=Math.hypot(p.x-q.x,p.z-q.z);if(!best||e<best[0])best=[e,q]}if(!greens.includes(c))best=[0,me.back]; // tight corner: go back to where you stood
  me.sit=null;me.x=best[1].x;me.z=best[1].z;me.rise=.35;me.riseFrom=cam.position.clone();snd.sit()}
function move(dt){
  let f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joy.y,s=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x;
  const l=Math.hypot(f,s);if(l>1){f/=l;s/=l}
  if(me.sit){me.t=Math.min(1,me.t+dt/(calm?.01:.6));const k=me.t*me.t*(3-2*me.t);cam.position.lerpVectors(me.from[0],me.to[0],k);if(me.t<1){me.yaw=me.from[1]+(me.to[1]-me.from[1])*k;me.pitch=me.from[2]+(me.to[2]-me.from[2])*k}else if(l>.3)standUp();return}
  const run=keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(joy.x,joy.y)>.96,duck=me.duckOn||keys.has('KeyC');
  me.duck+=((duck?1:0)-me.duck)*Math.min(1,dt*9);
  const v=(run?2.7:1.55)*(1-.5*me.duck),sn=Math.sin(me.yaw),cs=Math.cos(me.yaw),tx=(-sn*f+cs*s)*v,tz=(-cs*f-sn*s)*v,a=Math.min(1,dt*11);
  me.vx+=(tx-me.vx)*a;me.vz+=(tz-me.vz)*a;
  const p=push({x:me.x+me.vx*dt,z:me.z+me.vz*dt}),went=Math.hypot(p.x-me.x,p.z-me.z);me.x=p.x;me.z=p.z;
  const was=Math.floor(me.walk/.7);me.walk+=went;if(Math.floor(me.walk/.7)!==was&&went>.001)snd.step();
  const sway=$('bob').checked&&!calm?Math.min(1,went/dt/1.3):0,ph=me.walk/.7*Math.PI,h=(eye()*(1-.42*me.duck));
  me.sw=(me.sw||0)+(sway-(me.sw||0))*Math.min(1,dt*8);me.br=(me.br||0)+dt;
  cam.position.set(me.x+Math.cos(ph)*.012*me.sw*cs,h+Math.abs(Math.sin(ph))*.026*me.sw+(calm?0:Math.sin(me.br*1.5)*.0025),me.z-Math.cos(ph)*.012*me.sw*sn);
  if(me.rise>0){me.rise-=dt;const k=Math.max(0,me.rise/.35);cam.position.lerp(me.riseFrom,k*k)}
  hand.position.y=-.2+Math.sin(ph*1)*.006*me.sw;hand.position.x=.23+Math.cos(ph)*.006*me.sw}

/* ---------- Looking at things and using them ---------- */
const slideTo=(o,x,z,r,fin)=>{const a=[o.position.x,o.position.z,o.rotation.y],t0=performance.now();o.userData.busy=true;const f=()=>{const k=calm?1:Math.min(1,(performance.now()-t0)/420),e=k*k*(3-2*k);o.position.x=a[0]+(x-a[0])*e;o.position.z=a[1]+(z-a[1])*e;o.rotation.y=a[2]+(r-a[2])*e;if(k<1)requestAnimationFrame(f);else{o.userData.busy=false;renderer.shadowMap.needsUpdate=true;fin?.()}};f()};
const swing=(o,ax,v)=>{const a=o.rotation[ax],t0=performance.now();const f=()=>{const k=calm?1:Math.min(1,(performance.now()-t0)/500);o.rotation[ax]=a+(v-a)*k*k*(3-2*k);if(k<1)requestAnimationFrame(f);else renderer.shadowMap.needsUpdate=true};f()};
function setPc(p,on){if(on)p.userData.wake?.();p.userData.on=on;p.userData.scr.material=on?p.userData.mat:p.userData.off||M.off}
const rubbish=()=>held.filter(h=>h.kind==='rubbish').length,lostHeld=()=>held.filter(h=>h.kind==='lost').length;
function targets(){const L=[];
  for(const i of items)L.push({box:i.box,near:.075,label:i.kind==='rubbish'?tr('pickBall'):tr('pickUp',window.itemName(i.name)),use(){items.splice(items.indexOf(i),1);i.o.removeFromParent();held.push(i);showHand();snd.paper();renderer.shadowMap.needsUpdate=true;say(tr(i.kind==='rubbish'?(touch?'toBinTouch':'toBinKeys'):'toTable'))}});
  for(const p of pcs)if(p!==board&&me.sit&&p===me.seatPc&&p.userData.on)L.push({box:boxes.pc.get(p),label:tr('writeCode'),use(){openCode()}});else if(p===bugPc&&p.userData.on)L.push({box:boxes.pc.get(p),label:tr('fixBug'),use(){openBug()}});else if(p!==board)L.push({box:boxes.pc.get(p),label:tr(p===laptop?(p.userData.on?'laptopClose':'laptopWake'):p.userData.on?'pcOff':'pcOn'),use(){const on=!p.userData.on;setPc(p,on);on?snd.pc(boxes.pc.get(p)):snd.pcOff(boxes.pc.get(p));glowLight();if(p!==laptop){count();check('pc')}}});
  L.push({box:boxes.pc.get(board),label:tr(board.userData.on?'nextSlide':'boardOn'),use(){const u=board.userData;if(u.on)u.mat=u.slides[(u.slides.indexOf(u.mat)+1)%u.slides.length];const first=!u.on;setPc(board,true);first?snd.pc(boxes.pc.get(board)):snd.slide(boxes.pc.get(board));count();if(first)check('board')}});
  L.push({box:boxes.sw,near:.07,label:tr(S.lights?'lightsOff':'lightsOn'),use(){S.lights=!S.lights;relight();snd.click(boxes.sw);count();check('light')}});
  if(rubbish())L.push({box:boxes.bin,near:.12,label:tr('throwBalls',rubbish()),use(){G.done.trash+=rubbish();held=held.filter(h=>h.kind!=='rubbish');showHand();snd.bin(boxes.bin);check('trash')}});
  if(lostHeld())for(const b of[boxes.table,boxes.lost])L.push({box:b,near:.1,label:tr('leaveHere',held.filter(h=>h.kind==='lost').map(h=>window.itemName(h.name))),use(){for(const h of held.filter(h=>h.kind==='lost')){h.o.position.set(-2.0-.0*G.done.lost,DESK,5.75+G.done.lost*.27);h.o.rotation.set(0,.3,0);loose.add(h.o);G.done.lost++}held=held.filter(h=>h.kind!=='lost');showHand();snd.put(boxes.table);renderer.shadowMap.needsUpdate=true;check('lost')}});
  for(const c of chairs)if(c!==me.sit&&!c.userData.busy)L.push({box:boxes.chair.get(c),label:tr(c.userData.messy?'pushChair':'sitDown'),use(){if(c.userData.messy){const[x,z,r]=c.userData.home;c.userData.messy=false;snd.chair(c);slideTo(c,x,z,r,()=>boxes.chair.set(c,chairBox(c)));count();check('chair')}else sitDown(c)}});
  L.push({box:boxes.ring,near:.06,label:tr(ring.userData.on?'ringOff':'ringOn'),use(){ring.userData.on=!ring.userData.on;relight();snd.click(boxes.ring);if(need.ring){count();check('ring')}}});
  L.push({box:boxes.air,near:.08,label:tr(aircon.userData.on?'airOff':'airOn'),use(){setAir(!aircon.userData.on);snd.air(aircon.userData.on);if(need.air){count();check('air')}}});
  for(const s of sashes)L.push({box:boxes.sash.get(s),label:tr(s.userData.shut?'winOpen':'winClose'),use(){s.userData.shut=!s.userData.shut;swing(s,'x',s.userData.shut?0:-s.userData.open);snd.sash(boxes.sash.get(s),s.userData.shut);if(need.win){count();check('win')}}});
  L.push({box:boxes.door,label:tr('door'),use(){say(tr(G.free?'doorFree':'doorGame'))}});
  L.push({box:boxes.cert,label:tr('lookCert'),use(){say(tr('certText'))}});
  const ph=posterAt();if(ph){const s=site(ph.no);L.push({box:ph.box,far:3.2,label:s?.name?tr('openNamed',s.name):tr('openPoster',ph.no),use(){if(s)ask(s.url,s.name||tr('project',ph.no));else say(tr('noLink',ph.no),4)}})}
  L.push({box:boxes.sign,far:3.2,label:tr('openRD'),use(){ask('https://rahimovdevs.tech','Rahimov Devs')}});
  return L}
const chairBox=c=>{const b=boxOf(c,.0);b.min.y=.36;return b};boxes.chair=new Map(chairs.map(c=>[c,chairBox(c)]));
const ray=new THREE.Raycaster(),hitP=V(0,0,0),tmp=V(0,0,0),REACH=2.35;let aim=null;
function look(nx=0,ny=0){ray.setFromCamera(new THREE.Vector2(nx,ny),cam);const o=ray.ray.origin;let best=null,bd=1e9;
  for(const t of targets()){const lim=t.far||REACH;let d=1e9;if(t.box.containsPoint(o))d=.01;else if(ray.ray.intersectBox(t.box,hitP))d=hitP.distanceTo(o);
    if(d>lim&&t.near){t.box.getCenter(tmp);const q=tmp.distanceTo(o);if(q<lim&&tmp.sub(o).normalize().angleTo(ray.ray.direction)<t.near*(touch?1.7:1))d=q-.25}
    if(d<=lim&&d<bd){bd=d;best=t}}
  return best}
function use(t=aim){if(G.mode!=='play')return;if(!t){throwBall();return}t.use();aim=null;if(touch)try{navigator.vibrate?.(12)}catch{}}
/* ---------- Student posters open their websites, after asking ---------- */
const posterMeshes=[shell['Poster wall'].getObjectByName('Student posters'),shell['Right wall'].getObjectByName('New posters')].filter(Boolean),posterList=[];
for(const m of posterMeshes){m.updateMatrixWorld(true);const p=m.geometry.attributes.position,list=[];
  for(let q=0;q<p.count/4;q++){const b=new THREE.Box3();for(let k=0;k<4;k++)b.expandByPoint(V(p.getX(q*4+k),p.getY(q*4+k),p.getZ(q*4+k)).applyMatrix4(m.matrixWorld));list.push({mesh:m,quad:q,c:b.getCenter(V(0,0,0)),box:b.expandByScalar(.012)})}
  const side=m.name==='New posters'?'z':'x';list.sort((a,b)=>Math.abs(a.c.y-b.c.y)>.08?b.c.y-a.c.y:a.c[side]-b.c[side]);list.forEach(e=>{e.no=posterList.length+1;posterList.push(e)})}
boxes.sign=boxOf(shell['Poster wall'].getObjectByName('Rahimov'),.01).union(boxOf(shell['Poster wall'].getObjectByName('Devs'),.01));
const posterAt=()=>{const h=ray.intersectObjects(posterMeshes,false)[0];if(!h||h.distance>3.2)return null;const q=Math.floor(h.faceIndex/2);return posterList.find(e=>e.mesh===h.object&&e.quad===q)||null};
function site(n){const s=window.SITES?.[n],url=typeof s==='string'?s:s?.url;return /^https?:\/\/[^\s]+$/i.test(url||'')?{url,name:typeof s==='object'&&s.name||''}:null}
function ask(url,name){G.mode='ask';G.askUrl=url;document.exitPointerLock?.();keys.clear();sid=null;thumb=null;drag=null;stick(0,0);arc.visible=false;
  $('askT').textContent=tr('askOpen');$('askN').textContent=name||'';$('askN').hidden=!name;$('askU').textContent=url.replace(/^https?:\/\//i,'').replace(/\/$/,'');$('askI').textContent=tr('askNote');
  $('askNo').textContent=tr('askNo');$('askYes').textContent=tr('askYes');$('ask').hidden=false;$('askYes').focus({preventScroll:true})}
function closeAsk(go){if(G.mode!=='ask')return;$('ask').hidden=true;if(go){try{window.open(G.askUrl,'_blank','noopener')}catch{}menu('pause')}else resume()}

/* ---------- Writing code at a desk: the result appears on the smart board ---------- */
let codeLine='',codeTyped='',codeKind=0,typedKind=0;
// the typing course: five HTML lines, then five CSS, then five JavaScript; spaces around symbols do not matter
const STEPS=['HTML','CSS','JavaScript'],COURSE=15,norm=s=>s.replace(/[“”„]/g,'"').replace(/[‘’]/g,"'").replace(/\s+/g,' ').replace(/ ?([{}:;(),=+<>"]) ?/g,'$1').replace(/;}/g,'}').replace(/;$/,'').trim(); // the last ; is optional in CSS and JavaScript
function drawResult(g,w,h){g.fillStyle='#0d1210';g.fillRect(0,0,w,h);g.fillStyle='#35c25f';g.fillRect(0,0,w,14);g.fillStyle='#fff';g.font='800 72px Inter,sans-serif';g.fillText(tr('resultTitle'),90,140);
  // a browser window showing what the typed line does: HTML adds an element, CSS restyles a small page, JavaScript runs
  const k=typedKind,line=codeTyped,js=k===2?line:'',css=k===1?/^\s*([\w]+)\s*\{\s*([\w-]+)\s*:\s*([^;}]+?)\s*;?\s*\}\s*$/.exec(line):null,rule=(sel,prop)=>css&&css[1]===sel&&css[2]===prop?css[3]:null;
  const str=/"([^"]*)"/.exec(js)?.[1],title=/^document\.title\s*=/.test(js)?str:null,pageBg=rule('body','background')||(/^document\.body\.style\.background\s*=/.test(js)?str:null)||'#f6f8f7';
  g.fillStyle='#f6f8f7';g.beginPath();g.roundRect(90,190,1420,520,24);g.fill();g.save();g.beginPath();g.roundRect(90,253,1420,457,[0,0,24,24]);g.clip();g.fillStyle=pageBg;g.fillRect(90,253,1420,457);g.restore();
  g.fillStyle='#dbe3de';g.fillRect(90,250,1420,3);['#e5604d','#e9b949','#35c25f'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(130+i*36,220,10,0,7);g.fill()});
  g.font='500 26px Inter,sans-serif';if(title){const tw=g.measureText(title).width;g.fillStyle='#35c25f33';g.beginPath();g.roundRect(244,200,tw+32,40,10);g.fill();g.fillStyle='#15201a';g.fillText(title,260,230)}else{g.fillStyle='#6b7771';g.fillText(['index.html','style.css','script.js'][k],260,230)}
  const x=150,y=420;g.fillStyle='#15201a';
  if(k===0){const m=/^<(h1|h2|p|button|li)>(.*)<\/\1>$/.exec(line),tag=m?.[1],t=m?.[2]||'';
    if(tag==='h1'){g.font='800 110px Inter,sans-serif';g.fillText(t,x,y+20)}else if(tag==='h2'){g.font='800 82px Inter,sans-serif';g.fillText(t,x,y)}
    else if(tag==='p'){g.font='400 58px Inter,sans-serif';g.fillText(t,x,y)}else if(tag==='li'){g.font='400 58px Inter,sans-serif';g.beginPath();g.arc(x+14,y-20,10,0,7);g.fill();g.fillText(t,x+50,y)}
    else if(tag==='button'){g.font='500 52px Inter,sans-serif';const bw=g.measureText(t).width+80;g.fillStyle='#dfe5e2';g.beginPath();g.roundRect(x,y-70,bw,100,16);g.fill();g.strokeStyle='#9aa7a0';g.lineWidth=3;g.stroke();g.fillStyle='#15201a';g.fillText(t,x+40,y)}}
  else{// a small sample page: a heading, a sentence and a button
    const hs=Math.min(120,Math.max(30,parseInt(rule('h1','font-size'))||64));g.fillStyle=rule('h1','color')||'#15201a';g.font=`800 ${hs}px Inter,sans-serif`;g.fillText('Rahimov Devs',x,250+Math.max(110,hs+40));
    const py=470;g.fillStyle='#15201a';g.font='400 44px Inter,sans-serif';const pt=tr('cssDemoP'),pw=g.measureText(pt).width,al=rule('p','text-align');g.fillText(pt,al==='center'?800-pw/2:al==='right'?1450-pw:x,py);
    const bt=tr('cssDemoBtn');g.font='500 38px Inter,sans-serif';const bw=g.measureText(bt).width+60,br=Math.min(36,parseInt(rule('button','border-radius'))||8);g.fillStyle='#dfe5e2';g.beginPath();g.roundRect(x,530,bw,72,br);g.fill();g.strokeStyle='#9aa7a0';g.lineWidth=3;g.stroke();g.fillStyle='#15201a';g.fillText(bt,x+30,580);
    const log=/^console\.log\((.*)\)\s*;?$/.exec(js);
    if(log){const parts=log[1].split('+').map(s=>s.trim()),out=parts.every(p=>/^-?\d+(\.\d+)?$/.test(p))?String(parts.reduce((a,b)=>a+ +b,0)):parts.map(p=>p.replace(/^"(.*)"$/,'$1')).join('');
      g.save();g.beginPath();g.roundRect(90,253,1420,457,[0,0,24,24]);g.clip();g.fillStyle='#1b2420';g.fillRect(90,600,1420,110);g.restore();g.font='500 32px ui-monospace,Menlo,Consolas,monospace';g.fillStyle='#8fa198';g.fillText('> '+line,120,645);g.fillStyle='#fff';g.fillText(out,120,690)}
    if(/^alert\(/.test(js)&&str!=null){g.fillStyle='#0008';g.beginPath();g.roundRect(90,253,1420,457,[0,0,24,24]);g.fill();g.fillStyle='#fff';g.beginPath();g.roundRect(450,300,700,300,20);g.fill();
      g.fillStyle='#15201a';g.font='600 34px Inter,sans-serif';g.fillText(tr('jsSays'),500,370);g.font='400 44px Inter,sans-serif';g.fillText(str,500,450);g.fillStyle='#35c25f';g.beginPath();g.roundRect(960,510,150,64,32);g.fill();g.fillStyle='#fff';g.font='600 32px Inter,sans-serif';g.fillText('OK',1010,553)}}
  g.font='500 40px ui-monospace,Menlo,Consolas,monospace';let cx=90;const cy=800;for(const[s,c]of line.split(/(<[^>]+>|"[^"]*")/).filter(Boolean).map(s=>[s,s[0]==='<'||s[0]==='"'?'#35c25f':'#fff'])){g.fillStyle=c;g.fillText(s,cx,cy);cx+=g.measureText(s).width}}
const resultCanvas=canvas(1600,900,drawResult),resultTex=tex(resultCanvas),resultMat=new THREE.MeshBasicMaterial({toneMapped:false,map:resultTex});
const redrawResult=()=>{drawResult(resultCanvas.getContext('2d'),1600,900);resultTex.needsUpdate=true};live.push(redrawResult);
function openCode(){G.mode='code';document.exitPointerLock?.();keys.clear();sid=null;thumb=null;drag=null;stick(0,0);arc.visible=false;
  const S=tr('codeSteps'),step=store.get('codeStep',0);
  if(step<COURSE){codeKind=step/5|0;codeLine=S[codeKind][step%5];$('codeS').textContent=tr('codeStep',codeKind+1,STEPS[codeKind],step%5+1,5)}
  else{const all=S.flatMap((l,k)=>l.map(x=>[k,x])).filter(([,x])=>x!==codeLine);[codeKind,codeLine]=all[Math.random()*all.length|0];$('codeS').textContent=tr('codeAll')}
  $('codeT').textContent=tr('codeT',STEPS[codeKind]);$('codeL').replaceChildren(...codeLine.split(/(<[^>]+>|"[^"]*")/).filter(Boolean).map(s=>{if(s[0]!=='<'&&s[0]!=='"')return document.createTextNode(s);const i=document.createElement('i');i.textContent=s;return i}));
  const inp=$('codeI');inp.value='';inp.disabled=false;inp.className='';$('codeM').textContent='';$('codeM').className='';$('codeNo').textContent=tr('askNo');$('codeGo').textContent=tr('codeNext');$('codeGo').hidden=true;$('codeGo').dataset.done='';
  $('code').hidden=false;setTimeout(()=>inp.focus({preventScroll:true}),50)}
function codeInput(){const v=$('codeI').value,inp=$('codeI'),msg=$('codeM');
  if(norm(v)===norm(codeLine)){codeTyped=codeLine;typedKind=codeKind;const step=store.get('codeStep',0);let ok=tr('codeOk');
    if(step<COURSE&&codeLine===tr('codeSteps')[step/5|0][step%5]){store.set('codeStep',step+1);if(step===COURSE-1)ok=tr('codeFinish');else if(step%5===4)ok=tr('codeUnlock',STEPS[(step+1)/5|0])}
    badge('coder');const lines=store.get('lines',0)+1;store.set('lines',lines);if(lines>=10)badge('coder10');redrawResult();const u=board.userData,first=!u.on;u.mat=resultMat;setPc(board,true);first?snd.pc(boxes.pc.get(board)):snd.slide(boxes.pc.get(board));count();if(first)check('board');
    inp.disabled=true;inp.className='good';msg.className='good';msg.textContent=ok;$('codeNo').textContent=tr('codeLook');$('codeGo').hidden=false;$('codeGo').dataset.done='1';snd.done();$('codeGo').focus({preventScroll:true});
    if(!G.free&&!G.codeDone){G.codeDone=true;G.left=Math.min(G.total,G.left+10);pop(tr('codeBonus'),'gold')}return}
  const ok=norm(codeLine).startsWith(norm(v));inp.className=v?ok?'good':'bad':'';msg.className=ok?'':'bad';msg.textContent=ok?'':tr('typo')}
function closeCode(lookAtBoard){if(G.mode!=='code')return;$('code').hidden=true;$('codeI').blur();
  if(lookAtBoard){if(me.sit){me.t=1;cam.position.copy(me.to[0])}const b=board.getWorldPosition(V(0,0,0));me.yaw=Math.atan2(-(b.x-cam.position.x),-(b.z-cam.position.z));me.pitch=Math.atan2(1.24-cam.position.y,Math.hypot(b.x-cam.position.x,b.z-cam.position.z))}resume()}

/* ---------- The broken computer: find the line with the bug ---------- */
const bugPc=[...stat].sort((a,b)=>a.getWorldPosition(V(0,0,0)).distanceTo(V(1.2,0,4.8))-b.getWorldPosition(V(0,0,0)).distanceTo(V(1.2,0,4.8)))[0];
function drawBug(g,w,h){const ok=G.bugFixed;g.fillStyle='#f6f8f7';g.fillRect(0,0,w,h);g.fillStyle=ok?'#179a2c':'#d9432f';g.fillRect(0,0,w,78);g.fillStyle='#fff';g.font='800 32px Inter,sans-serif';g.fillText(tr(ok?'bugScrOk':'bugScrT'),40,50);
  const cx=w/2,cy=300;g.lineWidth=18;g.lineCap=g.lineJoin='round';
  if(ok){g.strokeStyle='#179a2c';g.beginPath();g.arc(cx,cy,110,0,7);g.stroke();g.beginPath();g.moveTo(cx-50,cy);g.lineTo(cx-10,cy+40);g.lineTo(cx+55,cy-35);g.stroke()}
  else{g.fillStyle='#d9432f';g.beginPath();g.moveTo(cx,cy-120);g.lineTo(cx+130,cy+100);g.lineTo(cx-130,cy+100);g.closePath();g.fill();g.fillStyle='#fff';g.fillRect(cx-9,cy-55,18,90);g.beginPath();g.arc(cx,cy+65,11,0,7);g.fill();
    g.fillStyle='#15201a';g.font='500 26px Inter,sans-serif';const s=tr('bugScrS');g.fillText(s,cx-g.measureText(s).width/2,500)}}
const bugCanvas=canvas(1040,586,drawBug),bugTex=tex(bugCanvas),redrawBug=()=>{drawBug(bugCanvas.getContext('2d'),1040,586);bugTex.needsUpdate=true};live.push(redrawBug);
bugPc.userData.mat=new THREE.MeshBasicMaterial({map:bugTex,toneMapped:false});
let bug=null;
function openBug(){G.mode='bug';document.exitPointerLock?.();keys.clear();sid=null;thumb=null;drag=null;stick(0,0);arc.visible=false;
  const all=tr('bugs'),i=store.get('bugNext',0)%all.length;bug={...all[i],i};
  $('bugT').textContent=tr('bugT');$('bugS').textContent=tr('bugS');$('bugM').textContent='';$('bugM').className='';$('bugNo').textContent=tr('askNo');$('bugGo').textContent=tr('bugNext');$('bugGo').hidden=true;
  $('bugL').replaceChildren(...bug.c.map((t,k)=>{const b=document.createElement('button'),n=document.createElement('i'),c=document.createElement('span');n.textContent=k+1;c.textContent=t;b.append(n,c);b.onclick=()=>pickBug(k,b);return b}));
  $('bug').hidden=false;setTimeout(()=>$('bugL').firstChild?.focus({preventScroll:true}),50)}
function pickBug(k,b){if(!bug||bug.done)return;const msg=$('bugM');
  if(k!==bug.bad){b.classList.remove('wrong');void b.offsetWidth;b.classList.add('wrong');msg.className='bad';msg.textContent=tr('bugWrong');snd.wrong();return}
  bug.done=true;b.classList.add('fixed');b.lastChild.textContent=bug.fix;for(const x of $('bugL').children)x.disabled=true;msg.className='good';msg.textContent=bug.why;snd.done();
  store.set('bugNext',bug.i+1);const n=store.get('bugs',0)+1;store.set('bugs',n);if(n>=5)badge('debug');
  if(!G.bugFixed){G.bugFixed=true;redrawBug()}if(!G.free&&!G.bugDone){G.bugDone=true;G.left=Math.min(G.total,G.left+10);pop(tr('bugBonus'),'gold')}
  $('bugNo').textContent=tr('close');$('bugGo').hidden=false;$('bugGo').focus({preventScroll:true})}
function closeBug(){if(G.mode!=='bug')return;$('bug').hidden=true;bug=null;resume()}

/* ---------- Throwing paper balls at the bin ---------- */
const flying=[],binC=boxes.bin.getCenter(V(0,0,0)),binR=(boxes.bin.max.x-boxes.bin.min.x)/2-.05,binTop=boxes.bin.max.y-.05,BALL=.04;
const topOf=b=>b[0]===-1.79?1.02:b[0]===-.52?1.95:.76; // teacher's standing desk, the smart board, the rest are desk height
let streak=0;const teacherSpot=()=>me.x>-1.95&&me.x<-.75&&me.z>6.15;
function throwBall(){if(G.mode!=='play'||me.sit||!rubbish())return false;
  let i=held.length-1;while(held[i].kind!=='rubbish')i--;held.splice(i,1);showHand();
  const d=V(0,0,-1).applyQuaternion(cam.quaternion),o=new THREE.Mesh(ballGeo,ballMat);
  o.position.copy(cam.position).addScaledVector(d,.3);o.position.y-=.06;loose.add(o);
  flying.push({o,v:d.clone().multiplyScalar(6).add(V(0,1.4,0)),far:Math.hypot(me.x-binC.x,me.z-binC.z)>2.6,teach:teacherSpot(),t:0,still:0});
  snd.throw();if(touch)try{navigator.vibrate?.(8)}catch{}return true}
function scored(f,k){flying.splice(k,1);f.o.removeFromParent();streak++;G.shots++;G.done.trash++;snd.score(binC);
  let bonus=0;
  if(f.teach&&!G.teachDone){G.teachDone=true;bonus=10;pop(tr('teacherShot'),'gold');confetti(40);store.set('teacherShot',true);badge('secret')}
  else if(f.bank){bonus=3;pop(tr('bankShot'),'gold');badge('bank')}else if(f.far){bonus=5;pop(tr('longShot'),'gold')}
  else pop(streak>1?tr('streak',streak):tr('hit'),'good');
  if(streak===3){badge('streak3');if(!bonus)confetti(18)}if(bonus&&!G.free)G.left=Math.min(G.total,G.left+bonus);check('trash',true)}
function fly(dt){for(let k=flying.length-1;k>=0;k--){const f=flying[k],p=f.o.position,v=f.v,n=Math.ceil(dt/.006),h=dt/n;let gone=false;f.t+=dt;
  for(let s=0;s<n;s++){const px=p.x,py=p.y,pz=p.z;v.y-=9.8*h;p.addScaledVector(v,h);
    const bd=Math.hypot(p.x-binC.x,p.z-binC.z);
    if(py>=binTop&&p.y<binTop&&bd<binR){scored(f,k);gone=true;break}
    if(p.y<binTop+BALL&&bd>=binR&&bd<binR+BALL+.02){ // the rim or the side of the bin: bounce away from its middle
      const nx=(p.x-binC.x)/bd,nz=(p.z-binC.z)/bd,vn=v.x*nx+v.z*nz;if(vn<0){f.bank=1;if(vn<-.5)snd.rim(p);v.x-=1.6*vn*nx;v.z-=1.6*vn*nz}p.x=binC.x+nx*(binR+BALL+.021);p.z=binC.z+nz*(binR+BALL+.021)}
    let floor=BALL;
    for(const b of block)if(p.x>b[0]-BALL&&p.x<b[1]+BALL&&p.z>b[2]-BALL&&p.z<b[3]+BALL){const top=topOf(b)+BALL;
      if(py>=top-.002)floor=Math.max(floor,top);else if(p.y<top){f.bank=1;if(px<=b[0]-BALL||px>=b[1]+BALL){v.x*=-.4;p.x=px}else{v.z*=-.4;p.z=pz}}}
    if(p.y<floor){p.y=floor;if(v.y<-.7)snd.bounce(p,-v.y);if(floor>BALL)f.bank=1;else if(v.y<-.6&&!f.miss)f.miss=1;v.y=-v.y*.38;v.x*=.72;v.z*=.72;if(Math.abs(v.y)<.25)v.y=0}
    if(p.y<=floor+1e-4){const fr=Math.max(0,1-h*4);v.x*=fr;v.z*=fr}
    const lx=W/2-BALL;if(Math.abs(p.x)>lx){p.x=Math.sign(p.x)*lx;v.x*=-.5;f.bank=1}if(p.z<BALL){p.z=BALL;v.z*=-.5;f.bank=1}if(p.z>D-BALL){p.z=D-BALL;v.z*=-.5;f.bank=1}if(p.y>H-BALL){p.y=H-BALL;v.y*=-.5;f.bank=1}}
  if(gone)continue;
  const sp=v.length();f.o.rotation.x+=dt*sp*6;f.o.rotation.z+=dt*sp*3;
  if(f.miss===1){f.miss=2;streak=0;pop(tr('miss'))}
  f.still=sp<.06?f.still+dt:0;
  if(f.still>.25||f.t>8){flying.splice(k,1);f.o.castShadow=true;items.push({kind:'rubbish',o:f.o,box:boxOf(f.o,.05)});renderer.shadowMap.needsUpdate=true}}}
// the aiming arc: where a ball would fly, green when it would drop into the bin
const arcN=48,arcPts=new Float32Array(arcN*3),arcGeo=new THREE.BufferGeometry();arcGeo.setAttribute('position',new THREE.BufferAttribute(arcPts,3));
const arcMat=new THREE.LineDashedMaterial({color:'#ffffff',dashSize:.07,gapSize:.05,transparent:true,opacity:.8}),arc=new THREE.Line(arcGeo,arcMat);arc.frustumCulled=false;arc.visible=false;scene.add(arc);
const spotMat=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.85,depthTest:false,side:THREE.DoubleSide}),spot=new THREE.Mesh(new THREE.RingGeometry(.07,.1,32).rotateX(-Math.PI/2),spotMat);spot.renderOrder=2;arc.add(spot);
function showArc(on){arc.visible=on;if(!on)return false;const d=V(0,0,-1).applyQuaternion(cam.quaternion),p=cam.position.clone().addScaledVector(d,.3),v=d.multiplyScalar(6).add(V(0,1.4,0));p.y-=.06;let n=0,inBin=false,wall=false;
  for(;n<arcN-1;n++){arcPts.set([p.x,p.y,p.z],n*3);const py=p.y;for(let s=0;s<3;s++){v.y-=9.8*.012;p.addScaledVector(v,.012)}
    if(py>=binTop&&p.y<binTop&&Math.hypot(p.x-binC.x,p.z-binC.z)<binR){inBin=true;p.y=binTop}
    let fl=BALL;for(const b of block)if(p.x>b[0]&&p.x<b[1]&&p.z>b[2]&&p.z<b[3])fl=Math.max(fl,topOf(b)+BALL);
    if(p.y<fl&&!inBin)p.y=fl;wall=Math.abs(p.x)>W/2||p.z<0||p.z>D;if(inBin||p.y<=fl||wall){n++;break}}
  arcPts.set([p.x,Math.max(p.y,BALL),p.z],n*3);arcGeo.setDrawRange(0,n+1);arcGeo.attributes.position.needsUpdate=true;arc.computeLineDistances();arcMat.color.set(inBin?'#35c25f':'#ffffff');spotMat.color.set(inBin?'#35c25f':'#ffffff');spot.position.set(p.x,Math.max(p.y,BALL)-BALL+.005,p.z);spot.scale.setScalar(inBin?1.4:1);spot.visible=!wall;return inBin}
const mark=new THREE.Box3Helper(new THREE.Box3(),'#35c25f');mark.visible=false;mark.material.transparent=true;mark.material.opacity=.75;scene.add(mark);

/* ---------- Hints ---------- */
const spots=[];
function hints(){const L=[],d=G.done;if(G.hint){if(d.light<1)L.push(boxes.sw);items.forEach(i=>L.push(i.box));greens.filter(c=>c.userData.messy).forEach(c=>L.push(boxes.chair.get(c)));if(rubbish())L.push(boxes.bin);if(lostHeld())L.push(boxes.table);if(d.pc<need.pc)stat.filter(p=>!p.userData.on).forEach(p=>L.push(boxes.pc.get(p)));if(d.board<1)L.push(boxes.pc.get(board));if(need.win)sashes.filter(s=>!s.userData.shut).forEach(s=>L.push(boxes.sash.get(s)));if(need.ring&&ring.userData.on)L.push(boxes.ring);if(need.air&&aircon.userData.on)L.push(boxes.air)}
  while(spots.length<L.length){const s=document.createElement('span');$('labels').append(s);spots.push(s)}
  spots.forEach((s,i)=>{const b=L[i];if(!b){s.style.visibility='hidden';return}b.getCenter(tmp);tmp.y=b.max.y+.08;tmp.project(cam);const v=tmp.z<1&&Math.abs(tmp.x)<1&&Math.abs(tmp.y)<1;s.style.visibility=v?'visible':'hidden';if(v)s.style.transform=`translate(${(tmp.x+1)/2*innerWidth}px,${(1-tmp.y)/2*innerHeight}px)`})}
function guide(){const e=$('guide'),on=G.mode==='play'&&!G.free&&G.tut&&G.done.light<1&&!me.sit;e.hidden=!on;if(!on)return;
  const c=boxes.sw.getCenter(V(0,0,0)),v=c.clone().applyMatrix4(cam.matrixWorldInverse);c.project(cam);
  if(v.z<0&&Math.abs(c.x)<.85&&Math.abs(c.y)<.85){e.className='';e.style.transform=`translate(${(c.x+1)/2*innerWidth}px,${(1-c.y)/2*innerHeight}px) translate(-50%,-100%) translateY(-14px)`}
  else{const r=v.x>0;e.className=r?'r':'l';e.style.transform=`translate(${r?innerWidth-80:80}px,${innerHeight*.45}px) translate(-50%,-50%)`}
  $('gt').textContent=tr('guideLight')}
function hint(v){G.hint=v;$('hint').setAttribute('aria-pressed',v)}

/* ---------- Set up a round ---------- */
function glowLight(){const lit=pcs.filter(p=>p.userData.on).length/pcs.length;glow.forEach(g=>g.intensity=lit*(S.lights?.15:.5))}
function setup(isFree){const L=LV[G.lv];G.roundLv=G.lv;G.roundDay=today();if(!isFree)fetchBoard(tag(G.lv,G.roundDay));roundRnd=L.daily&&!isFree?seeded(G.roundDay):Math.random;G.saved=false;G.free=isFree;G.total=G.left=isFree?300:L.time;shown=fmt(G.left);$('left').textContent=shown;$('clock').className='';need.chair=L.chair;need.trash=L.trash;G.now='light';Object.assign(G.done,{pc:0,chair:0,trash:0,lost:0,light:0,board:0});items.forEach(i=>i.o.removeFromParent());loose.clear();items=[];held=[];flying.length=0;streak=0;G.shots=0;G.teachDone=false;G.codeDone=false;G.teachTold=false;G.newBadges=[];G.bugDone=false;if(G.bugFixed){G.bugFixed=false;redrawBug()}showHand();hint(!isFree&&!!L.hints);
  for(const c of chairs){const[x,z,r]=c.userData.home;c.userData.messy=false;c.position.set(x,0,z);c.rotation.y=r}
  pcs.forEach(p=>{setPc(p,isFree&&p!==board?Math.random()<.6:false)});Object.assign(me,{x:1.5,z:6.3,yaw:.22,pitch:-.04,vx:0,vz:0,duck:0,duckOn:false,sit:null,rise:0});setPc(laptop,true);board.userData.mat=boardMat;if(isFree)setPc(board,true);ring.userData.on=false;S.lights=isFree;S.night=false; // the player is placed first, so the mess never depends on where they stood
  if(!isFree){for(const c of shuffle([...greens]).slice(0,need.chair)){const[x,z,r]=c.userData.home,o=.3+roundRnd()*.16;c.userData.messy=true;c.position.set(x+Math.sin(r)*o,0,z+Math.cos(r)*o);c.rotation.y=r+(roundRnd()<.5?-1:1)*(.35+roundRnd()*.6)}
    for(let n=0,g=0;n<need.trash&&g<900;g++){const x=(roundRnd()-.5)*(W-.8),z=.9+roundRnd()*(D-1.7);if(!free(x,z,.13)||items.some(i=>Math.hypot(i.o.position.x-x,i.o.position.z-z)<.9)||chairs.some(c=>Math.hypot(c.position.x-x,c.position.z-z)<.36)||Math.hypot(me.x-x,me.z-z)<.8)continue;const o=new THREE.Mesh(ballGeo,ballMat);o.position.set(x,.036,z);o.rotation.set(roundRnd()*6,roundRnd()*6,0);o.castShadow=true;loose.add(o);items.push({kind:'rubbish',o,box:boxOf(o,.05)});n++}need.trash=items.length;
    const desks=shuffle([...stat]);lostKinds.forEach(([name,make],i)=>{const o=make(),p=desks[i];(L.hide?tmp.set(-.12,.002,.12):tmp.set(-.3,DESK+.002,-.08)).applyAxisAngle(V(0,1,0),p.rotation.y);o.position.copy(p.position).add(tmp);o.rotation.y=p.rotation.y+roundRnd();loose.add(o);loose.updateMatrixWorld(true);items.push({kind:'lost',name,make,o,box:boxOf(o,.03)})})}
  room.updateMatrixWorld(true);chairs.forEach(c=>boxes.chair.set(c,chairBox(c)));
  keys.clear();
  // a different mess every round: one to three surprise jobs
  for(const k of EXTRA){delete need[k];delete G.done[k]}setAir(false);
  for(const s of sashes){s.userData.shut=!isFree;s.rotation.x=isFree?-s.userData.open:0}
  if(!isFree){const n={easy:1,normal:1+(roundRnd()<.5),hard:2+(roundRnd()<.5),daily:1+(roundRnd()<.5)}[G.lv];for(const k of shuffle([...EXTRA]).slice(0,n)){need[k]=1;G.done[k]=0;
    if(k==='win'){const open=shuffle([...sashes]).slice(0,2+(roundRnd()<.5));open.forEach(s=>{s.userData.shut=false;s.rotation.x=-s.userData.open});need.win=open.length}
    if(k==='ring')ring.userData.on=true;if(k==='air')setAir(true)}}
  relight();count();G.was={...G.done};jobs()}

/* ---------- Menu, pause and result ---------- */
const keysHelp=()=>$('keys').innerHTML=tr(touch?'keysTouch':'keysDesk').map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
const fmt=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
function menu(kind,win){G.mode=kind;hum?.gain.setTargetAtTime(0,ac.currentTime,.1);hall?.out.gain.setTargetAtTime(0,ac.currentTime,.1);G.win=win;document.exitPointerLock?.();$('menu').hidden=false;$('hud').hidden=kind!=='pause';$('stars').hidden=kind!=='end';mark.visible=false;keys.clear();sid=null;thumb=null;drag=null;st.style.left=st.style.bottom='';stick(0,0);
  const best=getBest(),B={menu:[[tr('startGame'),()=>begin(false)],[tr('lookAround'),()=>begin(true)]],pause:[[tr('carryOn'),resume],[tr(G.free?'startGame':'startAgain'),()=>begin(false)],[tr(G.free?'leave':'lookAround'),()=>G.free?menu('menu'):begin(true)]],end:[[tr('playAgain'),()=>begin(false)],[tr('keepWalking'),()=>{G.free=true;resume()}]]}[kind];
  $('mt').textContent=tr(kind==='menu'?'title':kind==='pause'?'paused':win?'classReady':'bellRang');
  const jobsLeft=Object.keys(need).filter(k=>G.done[k]<need[k]).length;
  $('lvl').hidden=kind==='pause';lvlUI();boardUI();
  const canSave=kind==='end'&&win&&!G.saved&&fits(G.result,tag(G.roundLv,G.roundDay));$('save').hidden=!canSave;if(canSave&&!$('nick').value)$('nick').value=store.get('nick','');
  $('mp').textContent=kind==='menu'?tr(LV[G.lv].daily?'goalDaily':'goal',LV[G.lv].time/60):kind==='pause'?(G.free?tr('takeTime'):tr('leftBefore',fmt(G.left))):win?tr('finishedWith',fmt(G.left)):tr('notFinished',jobsLeft)+' '+tr(touch?'hintTouch':'hintKeys');
  // one short line under it: the record, a new record, balls thrown in
  const x=kind==='menu'?(best?tr('record',fmt(best)):''):kind==='end'?[win?(best>G.left?tr('record',fmt(best)):tr('newBest')):'',G.shots?tr('shotsStat',G.shots):'',G.newBadges.length?tr('badgeGot',G.newBadges.map(k=>tr('badges')[k][0]).join(', ')):''].filter(Boolean).join(' · '):'';
  $('mx').textContent=x;$('mx').hidden=!x;
  if(kind==='end'){const q=G.left/G.total,n=win?q>=.5?3:q>=.25?2:1:0;$('stars').innerHTML='★'.repeat(n)+`<i>${'★'.repeat(3-n)}</i>`;$('stars').setAttribute('aria-label',tr('stars',n));G.stars=n}
  $('share').hidden=!(kind==='end'&&win);
  $('go').replaceChildren(...B.map(([t,f])=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;return b}))}
// share a won round on Telegram: on phones the link opens the Telegram app
$('share').onclick=()=>{const url=new URL('./',location.href).href,lv=lvName(G.roundLv,G.roundDay),text=tr('shareText',fmt(G.left),lv,G.stars);window.open('https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text),'_blank','noopener')};
function lock(){if(touch)return;try{const p=el.requestPointerLock?.();p?.catch?.(()=>noLock())}catch{noLock()}}
let dragLook=false;function noLock(){if(!dragLook){dragLook=true;say(tr('dragLook'),5)}}
// browsers only allow full screen after a touch, so the first tap anywhere asks for it
let filling=false;function fill(){if(!touch||filling||!document.fullscreenEnabled||document.fullscreenElement)return;filling=true;try{Promise.resolve(document.documentElement.requestFullscreen({navigationUI:'hide'})).catch(()=>{}).finally(()=>filling=false)}catch{filling=false}}
document.addEventListener('pointerup',e=>{if(e.pointerType==='touch')fill()},{capture:true,once:true});
function resume(){fill();me.tall=+document.querySelector('[name=h]:checked').value;store.set('h',me.tall);store.set('snd',soundOn());store.set('bob',$('bob').checked);audio();ac?.resume?.();G.mode='play';$('menu').hidden=true;$('hud').hidden=false;$('clock').hidden=$('jobs').hidden=G.free;$('hint').hidden=G.free||!!LV[G.lv].noHints;lock();el.parentNode.focus({preventScroll:true})}
function begin(f){G.tut=!f&&!store.get('tut',false);setup(f);resume();$('jt').setAttribute('aria-expanded',false);say(tr(f?'freeStart':'gameStart'),6)}
function finish(win){if(G.mode!=='play'||G.free)return;if(win&&Object.keys(need).some(k=>G.done[k]<need[k]))return;snd.bell(win);if(win){confetti(80);G.result=Math.max(1,Math.floor(G.left));badge('firstWin');if(G.left/G.total>=.5){badge('stars3');if(G.roundLv==='hard')badge('hard3')}
  if(G.roundLv==='daily'){const D=store.get('dailyWins',[]);if(!D.includes(G.roundDay)){D.push(G.roundDay);store.set('dailyWins',D.slice(-30))}badge('daily');if(D.length>=3)badge('daily3')}}if(win&&G.left>(getBest()??0))store.set(bestKey(),G.left);menu('end',win)}

/* ---------- Input ---------- */
const el=renderer.domElement;const turnBy=(dx,dy,k)=>{me.yaw-=dx*k;me.pitch=Math.max(-1.45,Math.min(1.4,me.pitch-dy*k))};
document.addEventListener('mousemove',e=>{if(G.mode==='play'&&document.pointerLockElement===el)turnBy(Math.max(-250,Math.min(250,e.movementX)),Math.max(-250,Math.min(250,e.movementY)),.0021)});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===el)dragLook=false;else if(G.mode==='play'&&!touch&&!dragLook)menu('pause')});
document.addEventListener('pointerlockerror',()=>noLock());
let drag=null,thumb=null;const lookSpeed=()=>touch?Math.max(.0024,Math.min(.0058,2.05/Math.min(innerWidth,innerHeight))):.0034;
el.addEventListener('pointerdown',e=>{if(G.mode!=='play')return;if(document.pointerLockElement===el){if(e.button===0)use();else if(e.button===2)throwBall();return}
  if(e.button===2){throwBall();return}
  // the left thumb can land anywhere in the lower left part of the screen: the stick comes to it
  if(e.pointerType==='touch'&&sid===null&&!thumb&&e.clientX<innerWidth*.42&&e.clientY>innerHeight*.4){thumb={id:e.pointerId,x:e.clientX,y:e.clientY,m:0,on:false};return}
  if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:0};try{el.setPointerCapture(e.pointerId)}catch{}});
el.addEventListener('pointermove',e=>{
  if(thumb?.id===e.pointerId){const dx=e.clientX-thumb.x,dy=e.clientY-thumb.y;thumb.m=Math.max(thumb.m,Math.hypot(dx,dy));if(!thumb.on&&thumb.m>8){thumb.on=true;const w=st.offsetWidth/2;st.style.left=Math.max(6,Math.min(innerWidth*.5-w,thumb.x-w))+'px';st.style.bottom=Math.max(6,innerHeight-thumb.y-w)+'px'}if(thumb.on)stickTo(e.clientX,e.clientY);return}
  if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;const k=lookSpeed();turnBy(dx,dy,k)});
const tapUse=e=>use(look(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)||undefined);
const up=e=>{if(thumb?.id===e.pointerId){const tap=!thumb.on;thumb=null;stick(0,0);st.style.left=st.style.bottom='';if(tap&&e.type==='pointerup')tapUse(e);return}
  if(!drag||drag.id!==e.pointerId)return;const tap=drag.m<9;drag=null;if(tap&&!touch&&e.type==='pointerup')lock();if(tap&&e.type==='pointerup')tapUse(e)};
el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('contextmenu',e=>e.preventDefault());
for(const k of['gesturestart','dblclick'])document.addEventListener(k,e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest?.('#menu'))e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(G.mode==='ask'){if(e.code==='Escape'){e.preventDefault();closeAsk(false)}return}if(G.mode==='bug'){if(e.code==='Escape'){e.preventDefault();closeBug()}return}if(G.mode==='code'){if(e.code==='Escape'){e.preventDefault();closeCode(false)}else if(e.code==='Enter'&&$('codeGo').dataset.done){e.preventDefault();G.mode='play';openCode()}return}if(G.mode!=='play'){return}
  if(/^(Key[WASDC]|Arrow|Shift)/.test(e.code)){keys.add(e.code);e.preventDefault()}else if(e.code==='KeyE'||e.code==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)use()}else if(e.code==='KeyQ'){if(!e.repeat)throwBall()}else if(e.code==='KeyH'&&!G.free&&!LV[G.lv].noHints)hint(!G.hint);else if(e.code==='Escape'||e.code==='KeyP')menu('pause')});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();if(!touch&&G.mode==='play'&&!G.free)menu('pause')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play')menu('pause')});
$('pause').onclick=()=>menu('pause');$('hint').onclick=()=>hint(!G.hint);
$('bugNo').onclick=closeBug;$('bugGo').onclick=()=>{G.mode='play';openBug()};$('bug').addEventListener('pointerdown',e=>{if(e.target===$('bug'))closeBug()});
$('codeI').addEventListener('input',codeInput);$('codeI').addEventListener('keydown',e=>{if(e.key.length===1||e.key==='Backspace')snd.key()});$('codeNo').onclick=()=>closeCode(!!$('codeGo').dataset.done);$('codeGo').onclick=()=>{G.mode='play';openCode()};
$('askNo').onclick=()=>closeAsk(false);$('askYes').onclick=()=>closeAsk(true);$('ask').addEventListener('pointerdown',e=>{if(e.target===$('ask'))closeAsk(false)});
$('do').addEventListener('pointerdown',e=>{e.preventDefault();use()});$('throw').addEventListener('pointerdown',e=>{e.preventDefault();throwBall()});
const PANELS=[['bset','pset'],['bkeys','pkeys'],['bboard','pboard'],['bbadge','pbadge']];
function openPanel(b,p,open=true){for(const[b2,p2]of PANELS){$(p2).hidden=true;$(b2).setAttribute('aria-expanded',false)}$(p).hidden=!open;$(b).setAttribute('aria-expanded',open)}
for(const[b,p]of PANELS)$(b).onclick=()=>openPanel(b,p,$(p).hidden);
$('save').addEventListener('submit',e=>{e.preventDefault();saveScore()});$('jt').onclick=()=>$('jt').setAttribute('aria-expanded',$('jt').getAttribute('aria-expanded')!=='true');

const st=$('stick'),knob=st.firstElementChild;let sid=null;
function stick(x,y){joy.x=x;joy.y=y;knob.style.transform=`translate(${x*st.offsetWidth*.31}px,${y*st.offsetWidth*.31}px)`}
function stickTo(cx,cy){const r=st.getBoundingClientRect(),q=r.width*.36;let x=(cx-r.left-r.width/2)/q,y=(cy-r.top-r.height/2)/q;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick(x,y)}
const sm=e=>{if(e.pointerId===sid)stickTo(e.clientX,e.clientY)};
st.addEventListener('pointerdown',e=>{if(thumb)return;sid=e.pointerId;st.setPointerCapture(sid);sm(e)});st.addEventListener('pointermove',sm);for(const k of['pointerup','pointercancel'])st.addEventListener(k,e=>{if(e.pointerId===sid){sid=null;stick(0,0)}});
function setTouch(v){touch=v;document.body.classList.toggle('touch',v);st.hidden=!v;keysHelp();if(v&&document.pointerLockElement){dragLook=true;document.exitPointerLock()}}
setTouch(touch);
// the graphics choice is made before the first frame, so a change reloads the page
for(const i of document.querySelectorAll('[name=g]')){i.checked=i.value===gfx;i.onchange=()=>{store.set('gfx',i.value);try{sessionStorage.setItem('bell-gfx-open','1')}catch{}location.reload()}}
try{if(sessionStorage.getItem('bell-gfx-open')){sessionStorage.removeItem('bell-gfx-open');openPanel('bset','pset')}}catch{}
live.push(()=>$('gfxA').textContent=tr('gfxAutoS',seen));live.at(-1)();
function setLang(l){window.setLang(l);live.forEach(f=>f());keysHelp();jobs();if(['menu','pause','end'].includes(G.mode))menu(G.mode,G.win);$('say').hidden=true}
for(const b of document.querySelectorAll('#lang button'))b.onclick=()=>setLang(b.dataset.l);
for(const b of document.querySelectorAll('#lvl button'))b.onclick=()=>{G.lv=b.dataset.lv;store.set('lvl',G.lv);if(G.mode!=='play')menu(G.mode,G.win)};
addEventListener('pointerdown',e=>{if((e.pointerType==='touch')!==touch&&e.pointerType!=='pen')setTouch(e.pointerType==='touch')},true);
el.addEventListener('webglcontextlost',e=>{e.preventDefault();if(G.mode==='play')menu('pause');$('oops').hidden=false});$('again').onclick=()=>location.reload();
for(const i of document.querySelectorAll('[name=h]'))if(+i.value===store.get('h',1.76))i.checked=true;
$('snd').checked=store.get('snd',true);$('bob').checked=store.get('bob',!calm);

/* ---------- Main loop ---------- */
let ratio=renderer.getPixelRatio(),slow=0,frames=0,shown='';
function size(){renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect>=1?66:Math.min(104,2*Math.atan(Math.tan(32*Math.PI/180)/cam.aspect)*180/Math.PI); // upright screens: keep 64 degrees across, as far as it stays natural
  cam.updateProjectionMatrix()}
addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));
let last=0;
function tick(n){const raw=(n-last)/1000,dt=Math.min(.12,Math.max(.001,raw));last=n;
  if(G.mode==='play'){for(let q=dt;q>1e-4&&G.mode==='play';q-=.03)move(Math.min(q,.03));fly(dt);humming(dt);corridor(dt);ticking(dt);if(!G.free&&!G.teachTold&&rubbish()&&teacherSpot()){G.teachTold=true;say(tr('teacherHint'),4)}
    if(!G.free){G.left=Math.max(0,G.left-Math.min(raw,.25));const t=fmt(Math.ceil(G.left));if(t!==shown){shown=t;$('left').textContent=t;$('clock').className=G.left<=60?'late':'';if(G.left<=10&&G.left>0)snd.beep()}if(G.left<=0)finish(false)}
    if(sayT>0&&(sayT-=dt)<=0)$('say').hidden=true;
    // drop the picture size a little when the device is slow
    frames++;slow+=raw>.03?1:0;if(frames>=50){if(slow>28&&ratio>.6){ratio=Math.max(.6,ratio*.82);renderer.setPixelRatio(ratio);size()}frames=slow=0}}
  cam.quaternion.setFromEuler(new THREE.Euler(me.pitch,me.yaw,0,'YXZ'));cam.updateMatrixWorld();
  if(G.mode==='play'){aim=look();const can=rubbish()>0&&!me.sit,lab=aim?.label||(can?tr('throwOne'):'');$('dot').className=aim?'on':'';if($('act').dataset.l!==lab){$('act').dataset.l=lab;$('act').innerHTML='<kbd>E</kbd>';$('act').append(lab);$('do').textContent=lab}$('act').hidden=!lab;$('do').hidden=!touch||!aim;$('throw').hidden=!touch||!can;$('throw').classList.toggle('on',showArc(can));mark.visible=!!aim&&aim.box!==boxes.posters&&aim.box!==boxes.news;if(aim)mark.box.copy(aim.box)}
  guide();if(G.mode!=='play')arc.visible=false;if(G.mode!=='end'||frames%2===0)renderer.render(scene,cam);hints();requestAnimationFrame(tick)}
size();setup(false);cam.position.set(me.x,eye(),me.z);
window.__game={BK,renderSound,meter,openCode,closeCode,codeLine:()=>codeLine,getBoard,saveScore,posterList,posterAt,site,ask,closeAsk,sound:()=>({ctx:ac?.state,hall:hall?+hall.out.gain.value.toFixed(3):null,hum:hum?+hum.gain.value.toFixed(3):null,tickT:+tickT.toFixed(2)}),throwBall,fly,flying,showArc,G,me,cam,look,use,begin,menu,targets,push,free,items:()=>items,held:()=>held,boxes,chairs,greens,pcs,need,renderer,sitDown,keys,finish,move,block,THREE,scene};
S.lights=true;relight();
await step(100,'Ready');requestAnimationFrame(tick);$('load').remove();menu('menu');

// keep a copy of the game so it opens without internet (see sw.js)
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
