/* トップのジオラマ。Blender で作って光を焼き込んだ模型（world.glb と t_*.webp）を three.js で動かす。
   スクロールで玉が進む。作り方は tools/world/README.md */
import {CylinderGeometry,Scene,PerspectiveCamera,WebGLRenderer,TextureLoader,VideoTexture,MeshBasicMaterial,MeshPhongMaterial,ShaderMaterial,PlaneGeometry,SphereGeometry,Mesh,InstancedMesh,Object3D,Color,Vector2,Vector3,DirectionalLight,HemisphereLight,CanvasTexture,SRGBColorSpace,NoColorSpace,Raycaster,MathUtils,DynamicDrawUsage,MultiplyBlending,LinearMipmapLinearFilter} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import PATH from './path.json';

const run=document.getElementById('run');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const thrifty=navigator.connection&&navigator.connection.saveData;
// 置き場が違う所（プレビュー）では、ファイルの取り方を差し替えられるようにしておく
const get=window.__ksGet||(u=>Promise.resolve(u));
if(run&&run.classList.contains('is-3d'))start().catch(e=>{console.warn('3D を出せないので止め絵のまま',e);bail(e)});
function bail(e){run.dataset.err=String((e&&e.message)||e||'');run.classList.remove('is-3d','is-ready');document.body.classList.remove('on-blue')}

async function start(){
  const V=run.dataset.v||'',base='/assets/world/',canvas=run.querySelector('canvas');
  const url=n=>base+n+(V?'?v='+V:'');
  const gl=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  
  const R=.42,BLUE=new Color('#1f49c9'),scene=new Scene(),cam=new PerspectiveCamera(27,1,1,400);
  gl.setClearColor(BLUE,1);

  // ---- 道：x から高さと転がった長さを引く ----
  const N=PATH.length,len=[0];
  for(let i=1;i<N;i++)len[i]=len[i-1]+Math.hypot(PATH[i][0]-PATH[i-1][0],PATH[i][1]-PATH[i-1][1]);
  function at(x){let a=0,b=N-1;if(x<=PATH[0][0])return{z:PATH[0][1],s:x-PATH[0][0],a:0};if(x>=PATH[b][0])return{z:PATH[b][1],s:len[b]+x-PATH[b][0],a:0};
    while(b-a>1){const m=a+b>>1;PATH[m][0]>x?b=m:a=m}
    const t=(x-PATH[a][0])/(PATH[b][0]-PATH[a][0]);
    return{z:PATH[a][1]+(PATH[b][1]-PATH[a][1])*t,s:len[a]+(len[b]-len[a])*t,a:Math.atan2(PATH[b][1]-PATH[a][1],PATH[b][0]-PATH[a][0])}}

  // ---- 止まる所ごとの、玉の位置とカメラ。w は横に見せたい幅、h は縦（広い画面／縦長の画面） ----
  const K=[
    {b:6.01,x:-.75,z:2.2,w:[22,15.6],h:[12.6,5.6],yaw:-9,p:13,ox:[0,0],oy:[.17,.1]},
    {b:14.0,x:14.2,z:3.0,w:[15,7.2],h:[13.4,8.0],yaw:-15,p:12,ox:[.14,0],oy:[.13,.1]},
    {b:26.2,x:26.0,z:3.0,w:[18,9.6],h:[13,7.4],yaw:9,p:13,ox:[.14,0],oy:[.15,.1]},
    {b:36.0,x:36.0,z:3.4,w:[17,10.4],h:[12,8.6],yaw:-28,p:14,ox:[.12,0],oy:[.13,.1]},
    {b:48.9,x:49.0,z:1.9,w:[17,8.8],h:[11,4.8],yaw:12,p:19,ox:[.12,0],oy:[.17,.04]},
    {b:58.7,x:58.4,z:2.0,w:[17,8.6],h:[11.6,6.2],yaw:38,p:18,ox:[.12,0],oy:[.16,.04]},
    {b:66.4,x:69.2,z:2.0,w:[21,10.8],h:[13.4,6.6],yaw:-6,p:14,ox:[.1,0],oy:[.16,.04]}];
  const LAST=K.length-1;

  // ---- 読み込み ----
  const tl=new TextureLoader(),ani=Math.min(8,gl.capabilities.getMaxAnisotropy());
  const tex=async(n,srgb=true,flip=false)=>{const t=await tl.loadAsync(await get(url(n)));t.flipY=flip;t.colorSpace=srgb?SRGBColorSpace:NoColorSpace;t.anisotropy=ani;return t};
  const glbFrom=(l,u)=>u.startsWith('data:')?l.parseAsync(Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer,''):l.loadAsync(u);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [glb,ta,tb,tc,td,tf]=await Promise.all([get(url('world.glb')).then(u=>glbFrom(loader,u)).catch(e=>{if(!window.__ksPlain)throw e;return get(window.__ksPlain).then(u=>glbFrom(new GLTFLoader(),u))}),tex('t_a.webp'),tex('t_b.webp'),tex('t_c.webp'),tex('t_d.webp'),tex('t_floor.webp',false,true)]);
  const T={g_a:ta,g_b:tb,g_c:tc,g_d:td};

  // 焼いた光の上に、樹脂のつやだけを足す
  function baked(map){const m=new MeshBasicMaterial({map});
    m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vN2;varying vec3 vP2;')
        .replace('#include <project_vertex>','#include <project_vertex>\nvN2=normalize(mat3(modelMatrix)*normal);vP2=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vN2;varying vec3 vP2;')
        .replace('#include <opaque_fragment>',`vec3 n2=normalize(vN2),v2=normalize(cameraPosition-vP2);
          vec3 r2=reflect(-v2,n2);float sp=smoothstep(.93,.985,dot(r2,normalize(vec3(-.38,.86,.52))));
          float fr=pow(1.-max(dot(n2,v2),0.),4.);
          outgoingLight+=vec3(sp*.2+fr*.09)*smoothstep(.02,.25,dot(outgoingLight,vec3(.33)));
          #include <opaque_fragment>`)};
    m.customProgramCacheKey=()=>'baked';return m}
  const M={};for(const k in T)M[k]=baked(T[k]);
  // 白い iPhone と Web サイトは、床が白くなってからせり上がる
  const rise={value:7};const mr=baked(td),ob=mr.onBeforeCompile;
  mr.onBeforeCompile=s=>{ob(s);s.uniforms.rise=rise;s.vertexShader=s.vertexShader.replace('#include <common>','uniform float rise;\n#include <common>')
    .replace('#include <project_vertex>','float far2=step(62.,(modelMatrix*vec4(transformed,1.)).x);\n#include <project_vertex>\ngl_Position=projectionMatrix*viewMatrix*(modelMatrix*vec4(transformed,1.)-vec4(0.,rise*far2,0.,0.));')};
  mr.customProgramCacheKey=()=>'rise';
  const node={},world=glb.scene;scene.add(world);
  world.traverse(o=>{if(o.name)node[o.name]=o;if(o.isMesh){const g=o.material&&o.material.name;if(M[g])o.material=M[g];o.frustumCulled=true}});
  if(node.static_d)node.static_d.traverse(o=>{if(o.isMesh){o.material=mr;o.frustumCulled=false}});
  const find=re=>Object.keys(node).filter(n=>re.test(n)).map(n=>node[n]);
  const rest=o=>{o.userData.p=o.position.clone();o.userData.q=o.quaternion.clone();o.userData.s=o.scale.clone();return o};

  // ---- 画面の中の動画 ----
  const vids=[['screen_dm','dm',1],['screen_ld','ld',2]].map(([n,k,q])=>{
    const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.preload='none';v.crossOrigin='anonymous';
    const m=new MeshBasicMaterial({color:0xffffff}),holder={v,q,m,on:false,load(){this.load=()=>{};get(`/assets/hero/hero-${k}.mp4`).then(u=>{v.src=u;if(holder.on)v.play().catch(()=>{})})}};
    const crop=t=>{t.repeat.set(.71,1);t.offset.set(.145,0)};
    get(`/assets/hero/hero-${k}.jpg`).then(u=>tl.load(u,t=>{t.colorSpace=SRGBColorSpace;t.flipY=true;crop(t);if(!holder.live){m.map=t;m.needsUpdate=true}}));
    v.addEventListener('playing',()=>{if(holder.live)return;const t=new VideoTexture(v);t.colorSpace=SRGBColorSpace;crop(t);m.map=t;m.needsUpdate=true;holder.live=true},{once:true});
    if(node[n])node[n].traverse(o=>{if(o.isMesh){o.material=m;if(o.geometry.userData.up)return;o.geometry.userData.up=1;const uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));uv.needsUpdate=true}});
    return holder});

  // ---- 床：青い床に、焼いた影。扉を破ると白が広がる ----
  const fu={tex:{value:tf},blue:{value:BLUE},white:{value:new Color('#ffffff')},wipe:{value:0},ball:{value:new Vector3(0,9,0)},sink:{value:0},rise};
  const floor=new Mesh(new PlaneGeometry(900,900),new ShaderMaterial({uniforms:fu,
    vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform sampler2D tex;uniform vec3 blue,white,ball;uniform float wipe,sink,rise;varying vec3 w;
      void main(){vec2 uv=vec2((w.x+12.)/92.,(-w.z+8.)/18.);
        vec2 e=smoothstep(vec2(0.),vec2(.01,.05),uv)*smoothstep(vec2(0.),vec2(.01,.05),1.-uv);
        vec3 s=mix(vec3(1.),pow(texture2D(tex,clamp(uv,0.,1.)).rgb,vec3(2.2)),e.x*e.y);
        s=mix(s,vec3(1.),sink*step(39.,w.x)*(1.-smoothstep(52.6,53.4,w.x)));
        s=mix(s,vec3(1.),clamp(rise/7.,0.,1.)*step(62.5,w.x));
        float d=distance(w.xz,vec2(60.,0.)),aa=fwidth(d)+.001;
        vec3 c=mix(blue,white,1.-smoothstep(wipe-aa,wipe+aa,d));
        float h=max(ball.y-.42,0.);vec2 o=ball.xz+vec2(.42,-.62)*(h+.25);
        float b=(1.-smoothstep(.1,.62+h*.28,distance(w.xz,o)))*.5/(1.+h*.9);
        gl_FragColor=vec4(c*s*(1.-b),1.);
        #include <colorspace_fragment>
      }`}));
  floor.rotation.x=-Math.PI/2;scene.add(floor);

  // ---- 玉 ----
  scene.add(new HemisphereLight(0xffffff,0x5a7be0,2.1));const sun=new DirectionalLight(0xffffff,1.7);sun.position.set(-4,9,6);scene.add(sun);
  const c2=document.createElement('canvas');c2.width=512;c2.height=256;const g=c2.getContext('2d');
  g.fillStyle='#ffbe0b';g.fillRect(0,0,512,256);g.fillStyle='#fff';g.fillRect(0,104,512,48);g.fillStyle='#0d1f5e';g.fillRect(0,100,512,5);g.fillRect(0,151,512,5);
  const bt=new CanvasTexture(c2);bt.colorSpace=SRGBColorSpace;bt.anisotropy=ani;
  const ball=new Mesh(new SphereGeometry(R,48,32),new MeshPhongMaterial({map:bt,shininess:90,specular:0x666666}));
  const pivot=new Object3D();ball.rotation.set(Math.PI/2-.35,0,.3);pivot.add(ball);scene.add(pivot);
  // 道の上に落ちる影
  const sc=document.createElement('canvas');sc.width=sc.height=64;const sg=sc.getContext('2d'),rg=sg.createRadialGradient(32,32,4,32,32,31);rg.addColorStop(0,'rgba(20,34,90,.62)');rg.addColorStop(.5,'rgba(20,34,90,.3)');rg.addColorStop(1,'rgba(20,34,90,0)');sg.fillStyle=rg;sg.fillRect(0,0,64,64);
  const shade=new Mesh(new PlaneGeometry(1.02,.92),new MeshBasicMaterial({map:new CanvasTexture(sc),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));shade.material.map.colorSpace=SRGBColorSpace;scene.add(shade);
  const AIR=[[31.2,40.4],[44.5,53.3]];
  // コイン：道の上と、ジャンプしないと届かない高さに置く
  const COINS=[[9,0],[11.8,1.5],[17.2,1.5],[23,1.6],[27.2,1.7],[33.5,0],[36.2,0],[42.6,1.5],[47.7,0],[50.05,0],[55,1.5],[63.5,1.4]];
  const cg=new CylinderGeometry(.27,.27,.07,28),cm=new MeshPhongMaterial({color:0xffbe0b,shininess:120,specular:0xffffff,emissive:0x5a3c00});
  const coins=COINS.map(([x,dy],i)=>{const m=new Mesh(cg,cm);m.rotation.order='YXZ';m.rotation.x=Math.PI/2;m.position.set(x,at(x).z+dy,0);m.userData={y:m.position.y,got:-1,i};scene.add(m);return m});
  let jy=0,jv=0,got=0,hinted=false,pbx=null;
  const hud=run.querySelector('.run-coins'),hudN=hud.querySelector('b'),hudT=hud.querySelector('span'),hudDone=hud.querySelector('span[hidden]');
  function rainbow(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');['#ff5d5d','#ffbe0b','#3ddc84','#3fa9ff','#b57bff','#ff7ac8'].forEach((k,i)=>{x.fillStyle=k;x.fillRect(0,i*256/6,512,256/6+1)});const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=ani;ball.material.map=t;ball.material.needsUpdate=true}
  let done=false;try{done=localStorage.getItem('ks-coins')==='1'}catch(e){}
  // エンドロール：12 枚そろえた人にだけ、入口が出る
  const rollBtn=run.querySelector('.run-roll'),roll=document.getElementById('roll');
  if(rollBtn&&roll&&roll.showModal){rollBtn.addEventListener('click',()=>roll.showModal());roll.addEventListener('click',e=>{if(e.target===roll)roll.close()})}
  const reward=()=>{if(rollBtn)rollBtn.hidden=false};
  // 2 回目からは、ひとこと挨拶する（回数はこの端末の中だけに置く。どこにも送らない）
  let visits=1;try{const v=JSON.parse(localStorage.getItem('ks-visits')||'{}'),d=new Date().toDateString();visits=(v.n||0)+(v.d===d?0:1)||1;localStorage.setItem('ks-visits',JSON.stringify({n:visits,d}))}catch(e){}
  if(visits>1){hudT.textContent='おかえりなさい。'+visits+' 回目のご訪問です';hud.classList.add('on')}
  if(done){hud.classList.add('on');reward()}

  // ---- コインの雨：3 回続けて押す、または koshin と打つ ----
  const SN=40,rain=new InstancedMesh(cg,cm,SN);rain.instanceMatrix.setUsage(DynamicDrawUsage);rain.frustumCulled=false;rain.visible=false;scene.add(rain);
  const drops=Array.from({length:SN},()=>({p:new Vector3(),v:new Vector3(),w:0}));let rainT=-9;
  function shower(){rainT=now;rain.visible=true;drops.forEach((d,i)=>{d.p.copy(pivot.position);d.p.y+=.3;const a=rnd(i+now*13)*Math.PI*2,r=1.2+rnd(i*3+now)*2.6;d.v.set(Math.cos(a)*r,6.5+rnd(i*7+now*3)*5,Math.sin(a)*r*.7);d.w=rnd(i*11+1)*9})}
  function rainStep(dt){if(!rain.visible)return;const age=now-rainT;if(age>2.6){rain.visible=false;return}
    drops.forEach((d,i)=>{d.v.y-=20*dt;d.p.addScaledVector(d.v,dt);dm.position.copy(d.p);dm.rotation.set(Math.PI/2,d.w+age*7,0,'YXZ');dm.scale.setScalar(Math.max(.0001,(d.p.y<.2?0:1)*Math.min(1,age*8)*(1-MathUtils.smoothstep(age,2,2.6))));dm.updateMatrix();rain.setMatrixAt(i,dm.matrix)});dm.rotation.set(0,0,0);dm.scale.setScalar(1);rain.instanceMatrix.needsUpdate=true}
  let typed='';addEventListener('keydown',e=>{if(e.key&&e.key.length===1){typed=(typed+e.key.toLowerCase()).slice(-6);if(typed==='koshin'&&seen){typed='';shower()}}});

  // ---- 季節：冬は雪、正月は鏡餅、春は桜（?season=snow / newyear / sakura / none で確かめられる） ----
  const day=new Date(),md=(day.getMonth()+1)*100+day.getDate(),ask=new URLSearchParams(location.search).get('season');
  const season=ask||(md>=101&&md<=107?'newyear':md>=1201||md<=228?'snow':md>=325&&md<=410?'sakura':'none');
  const FN=season==='none'?0:season==='sakura'?70:110,petal=season==='sakura';
  const flakes=FN?new InstancedMesh(new SphereGeometry(1,petal?8:6,petal?6:4),new MeshBasicMaterial({color:petal?0xffa8cf:0xffffff}),FN):null;
  if(flakes){flakes.instanceMatrix.setUsage(DynamicDrawUsage);flakes.frustumCulled=false;scene.add(flakes)}
  const wrap=(v,m)=>((v%m)+m)%m;
  function weather(cx){if(!flakes)return;for(let i=0;i<FN;i++){const sp=.45+rnd(i+300)*.5,y=9.5-wrap(rnd(i+100)*9.5+now*sp,9.5),sw=Math.sin(now*(.5+rnd(i+500))+i)*(petal?.5:.22);
      dm.position.set(cx-10+wrap(rnd(i)*20+sw-(cx-10),20),y,-4.5+rnd(i+200)*9.5);const k=(petal?.16:.035+rnd(i+400)*.03)*MathUtils.smoothstep(y,.05,.5);
      if(petal){dm.rotation.set(now*(1+rnd(i+600)),i,now*.7+i);dm.scale.set(k,k*.16,k*.62)}else dm.scale.setScalar(k);dm.updateMatrix();flakes.setMatrixAt(i,dm.matrix)}
    dm.rotation.set(0,0,0);dm.scale.setScalar(1);flakes.instanceMatrix.needsUpdate=true}
  if(season==='newyear'){   // 鏡餅：三方、餅ふたつ、橙、葉
    const g=new Object3D(),ph=(c,sh)=>new MeshPhongMaterial({color:c,shininess:sh,specular:0x333333}),add=(geo,mat,x,y,z,sx,sy,sz)=>{const m=new Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m};
    const sph=new SphereGeometry(1,32,20);
    add(new CylinderGeometry(.62,.5,.42,4),ph(0xe6c79a,20),0,.21,0,1,1,1).rotation.y=Math.PI/4;
    add(sph,ph(0xffffff,40),0,.66,0,.52,.27,.52);add(sph,ph(0xffffff,40),0,1.02,0,.38,.21,.38);
    add(sph,ph(0xff9a1f,70),0,1.36,0,.17,.16,.17);add(sph,ph(0x2f9e55,30),.1,1.5,0,.12,.02,.06).rotation.z=.5;
    const sh2=new Mesh(new PlaneGeometry(2.1,1.9),shade.material);sh2.rotation.x=-Math.PI/2;sh2.position.y=.012;g.add(sh2);
    g.position.set(-7.1,0,1.7);g.rotation.y=.35;g.scale.setScalar(1.2);scene.add(g)}
  try{console.log('%cKoshin Studio','font:900 26px sans-serif;color:#1f49c9');console.log('中まで見てくださって、ありがとうございます。コインは 12 枚あります。画面を 3 回続けて押すと、少しだけ良いことが起きます。\nご相談は https://koshinstudio.com/contact/ へ。')}catch(e){}

  // ---- 弾幕 ----
  const RN=7,RK=18,bullets=new InstancedMesh(new SphereGeometry(.13,14,10),new MeshBasicMaterial(),RN*RK*2);bullets.instanceMatrix.setUsage(DynamicDrawUsage);bullets.frustumCulled=false;
  const cp=new Color('#ff6fae'),cy=new Color('#ffd45e');for(let i=0;i<bullets.count;i++)bullets.setColorAt(i,i<RN*RK?cp:cy);scene.add(bullets);
  const dm=new Object3D();
  function fire(t,k){bullets.visible=k>.01;if(!bullets.visible)return;let n=0;
    for(let set=0;set<2;set++)for(let r=0;r<RN;r++){const age=((t*.17+r/RN+set*.07)%1),turn=Math.floor(t*.17+r/RN)*.4+r*.23+(set?-1:1)*age*1.1;
      for(let i=0;i<RK;i++){const a=turn+i/RK*Math.PI*2,d=age*(set?6.2:7.4);
        const z=4.1+Math.sin(a)*d;dm.position.set(14.55+Math.cos(a)*d,z,-1.75+age*2.6);
        const s=k*Math.min(1,age*7)*Math.min(1,(1-age)*5)*MathUtils.smoothstep(z,.1,.5)*(1-MathUtils.smoothstep(z,7.2,8));dm.scale.setScalar(Math.max(s,.0001));dm.updateMatrix();bullets.setMatrixAt(n++,dm.matrix)}}
    bullets.instanceMatrix.needsUpdate=true}

  const letters=find(/^L_/).map((o,i)=>{rest(o);o.userData.t=-9;o.userData.i=i;return o});
  const rings=find(/^ring_\d+$/).map(rest);rings.forEach(o=>{o.userData.m=M.g_b.clone();o.userData.m.onBeforeCompile=M.g_b.onBeforeCompile;o.userData.m.customProgramCacheKey=M.g_b.customProgramCacheKey;o.traverse(c=>{if(c.isMesh)c.material=o.userData.m})});
  const stars=find(/^star_\d+$/).map(rest),sushi=find(/^sushi_\d+$/).map(rest),man=node.stickman&&rest(node.stickman),plate=node.static_c&&rest(node.static_c);
  const rnd=i=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)};
  const frags=[...find(/^frag_\d+$/),node.knob].filter(Boolean).map((o,i)=>{rest(o);const p=o.position;o.userData.v=new Vector3(3.2+rnd(i)*5.2,1.2+(p.y)*1.5+rnd(i+40)*2,p.z*2.6+(rnd(i+80)-.5)*3);o.userData.w=new Vector3(rnd(i+7)-.5,rnd(i+17)-.5,rnd(i+27)-.5).multiplyScalar(13);return o});

  // ---- 大きさ ----
  const stops=[...run.querySelectorAll('.stop')],navs=[...run.querySelectorAll('.run-nav a')],TOP=108;
  let W=0,H=0,port=0,dpr=Math.min(devicePixelRatio||1,2),free=[];
  function size(){W=run.querySelector('.run-stage').clientWidth;H=run.querySelector('.run-stage').clientHeight;port=W/H<.95?1:0;
    free=stops.map(s=>Math.max(140,H-s.querySelector('.stop-text').offsetHeight-TOP));   // 縦長の画面で、文字の上に空いている高さ
    gl.setPixelRatio(dpr);gl.setSize(W,H,false);cam.aspect=W/H}
  size();addEventListener('resize',size);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
  const HOLD=.86,target=()=>{const r=run.getBoundingClientRect();return MathUtils.clamp(-r.top/(r.height-H)/HOLD,0,1)*LAST};
  const goTo=i=>scrollTo({top:run.getBoundingClientRect().top+scrollY+(run.offsetHeight-H)*HOLD*i/LAST,behavior:'smooth'});
  navs.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();goTo(+a.dataset.to)}));

  // ---- 文字を押すと跳ねる ----
  const ray=new Raycaster(),pt=new Vector2();
  const hit=e=>{const b=canvas.getBoundingClientRect();pt.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(pt,cam);
    const h=ray.intersectObjects(letters,true)[0];if(!h)return;let o=h.object;while(o&&!letters.includes(o))o=o.parent;return o};
  const hop=e=>{if(q>1)return;const o=hit(e);if(o&&now-o.userData.t>.55){o.userData.t=now;return true}};
  let taps=[];
  canvas.addEventListener('click',e=>{if(hop(e))return;taps=[...taps.filter(t=>now-t<.9),now];if(taps.length>=3&&now-rainT>2.6){taps=[];shower()}if(jy===0&&q<5.9){jv=8.6;jy=.001;if(!hinted){hinted=true;hudT.textContent=''}}});canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')hop(e)});

  let mxT=0,myT=0,mxS=0,myS=0;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mxT=e.clientX/innerWidth-.5;myT=e.clientY/innerHeight-.5}},{passive:true});
  const mix=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t);
  let q=target(),now=0,last=0,born=0,cur=-1,seen=true,slow=0,fr=0;
  let fN=0,fT=0;
  const look=new Vector3(),X=new Vector3(1,0,0),Z=new Vector3(0,0,1);

  function frame(ms){
    if(!seen||document.hidden)return;
    fN++;fT+=ms-last;if(fT>=1000){window.__ksfps=Math.round(fN*1000/fT);fN=0;fT=0}
    const dt=Math.min((ms-last)/1000,.05);last=ms;now=ms/1000;if(!born)born=now;
    // 重い端末では画素を減らす
    if(now-born>2){fr++;slow+=dt;if(fr===50){if(slow/50>.03&&dpr>1){dpr=Math.max(1,dpr*.75);size()}fr=0;slow=0}}
    q+=(target()-q)*(1-Math.exp(-dt*7));mxS+=(mxT-mxS)*(1-Math.exp(-dt*4));myS+=(myT-myS)*(1-Math.exp(-dt*4));
    const i=Math.min(LAST-1,Math.floor(q)),t=q-i,a=K[i],b=K[i+1],e=sm(t),f=mix(t,e,.55);
    let bx=mix(a.b,b.b,f);
    // 玉
    const P=at(bx);let y=P.z;
    sushi.forEach((o,k)=>{const sx=[46.5,48.9,51.2][k],g=Math.exp(-(((bx-sx)/.34)**2)),u=o.userData;o.scale.set(u.s.x*(1+.1*g),u.s.y*(1-.26*g),u.s.z*(1+.1*g));y-=.26*g*(1.0)});
    const idle=q<.03?Math.abs(Math.sin(now*2.1))**.7*.0+Math.max(0,Math.sin(now*2.4))*.16*(1-q/.03):0;
    if(jy>0){jv-=22*dt;jy+=jv*dt;if(jy<=0){jy=0;jv=0}}
    y+=jy;pivot.position.set(bx,y+idle,0);pivot.rotation.z=-P.s/R;
    fu.ball.value.copy(pivot.position);
    const air=AIR.some(([u,v])=>bx>u&&bx<v)||bx>56.4;
    {const lo=Math.min(pbx??bx,bx)-.6,hi=Math.max(pbx??bx,bx)+.6;pbx=bx;coins.forEach(c=>{const u=c.userData;c.rotation.y=now*2.4+u.i;if(u.got<0){if(now-born>1&&c.position.x>lo&&c.position.x<hi&&Math.abs(y-u.y)<.75){u.got=now;got++;hudN.textContent=got;hud.classList.add('on');if(got===COINS.length){hudT.hidden=true;hudDone.hidden=false;rainbow();shower();reward();try{localStorage.setItem('ks-coins','1')}catch(e){}}}}else{const k=Math.min((now-u.got)/.35,1);c.position.y=u.y+k*1.4;c.scale.setScalar((1+k)*(1-k*k)+.0001);c.visible=k<1}})}shade.visible=!air;
    if(!air){shade.position.set(bx+Math.sin(P.a)*(R-.012),y-Math.cos(P.a)*(R-.012),0);shade.rotation.set(-Math.PI/2,0,0);shade.rotation.order='ZXY';shade.rotation.z=P.a;shade.scale.setScalar(Math.max(.2,1-idle-(jy)*.35))}
    // カメラ
    const c=k=>mix(Array.isArray(a[k])?a[k][port]:a[k],Array.isArray(b[k])?b[k][port]:b[k],e),tan=Math.tan(cam.fov*Math.PI/360);
    const follow=mix(mix(a.x,b.x,f),bx+mix(a.x-a.b,b.x-b.b,e),.6);
    const fh=mix(free[i],free[i+1],e),dist=port?Math.max(c('h')*H/(2*tan*fh),c('w')/(2*tan*cam.aspect)):Math.max(c('h')/(2*tan),c('w')/(2*tan*cam.aspect)),yaw=c('yaw')*Math.PI/180-(port?0:mxS*.075),pi=c('p')*Math.PI/180+(port?0:myS*.04);
    look.set(follow,c('z'),0);cam.position.set(look.x-Math.sin(yaw)*Math.cos(pi)*dist,look.y+Math.sin(pi)*dist,Math.cos(yaw)*Math.cos(pi)*dist);
    cam.lookAt(look);cam.setViewOffset(W,H,-c('ox')*W,port?H/2-(TOP+fh/2):c('oy')*H,W,H);
    // 文字：最初に上から落ちてきて弾む。押すと跳ねる
    const near=q<1.6;
    letters.forEach(o=>{o.visible=near;if(!near)return;const u=o.userData,s=now-born-.1-u.i*.055,top=/KOSHIN/.test(o.name),up=top?.25:0;let h=0,sq=0;const d=s-up;
      if(d>0&&d<1.4){h=Math.sin(Math.min(d/.34,1)*Math.PI)*.55;if(d>.34)sq=Math.exp(-(d-.34)*6)*Math.cos((d-.34)*20)*.2}
      const j=now-u.t;if(j<.5){h+=Math.sin(j/.5*Math.PI)*1.0;sq-=.08}else if(j<1.3){const k=j-.5;sq+=Math.exp(-k*7)*Math.cos(k*22)*.18}
      if(!top){h=0;sq=Math.abs(sq)*1.2}
      o.position.y=u.p.y+h;o.scale.set(u.s.x*(1+sq*.5),u.s.y*(1-sq),u.s.z*(1+sq*.5))});
    const sk=MathUtils.smoothstep(q,4.3,4.8);fu.sink.value=sk;const dy=-3.4*sk;if(plate)plate.position.y=plate.userData.p.y+dy;sushi.forEach(o=>o.position.y=o.userData.p.y+dy);[...sushi,plate].forEach(o=>{if(o)o.visible=sk<1});
    // 弾幕・棒人間・トゲ・輪・扉
    fire(now,1-MathUtils.smoothstep(Math.abs(q-1),.45,.85));
    if(man){const mx=MathUtils.clamp(mix(21.4,29.6,MathUtils.clamp((q-1.1)/1.05,0,1)),21.4,29.6),mp=at(mx);man.position.set(mx+Math.sin(mp.a)*R,mp.z-Math.cos(mp.a)*R+.035,0);man.rotation.z=mp.a}
    stars.forEach((o,k)=>{o.rotation.z=(k<2?now*.5*(k?1:-1):now*.3)});
    rings.forEach((o,k)=>{const g=Math.exp(-(((bx-o.userData.p.x)/.55)**2)),u=o.userData;o.scale.copy(u.s).multiplyScalar(1+.17*g);u.m.color.setRGB(1+g*.9,1+g*.45,1-g*.75)});
    const ft=Math.max(0,(bx-59.5)/3.4);
    frags.forEach(o=>{const u=o.userData,k=Math.min(ft,1.25);let py=u.p.y+u.v.y*k-7.5*k*k;const land=py<.09,kk=land?Math.min(k,(u.v.y+Math.sqrt(u.v.y*u.v.y+30*(u.p.y-.09)))/15):k;
      o.position.set(u.p.x+u.v.x*kk,Math.max(py,.09),u.p.z+u.v.z*kk);o.quaternion.copy(u.q);o.rotation.x+=u.w.x*kk;o.rotation.y+=u.w.y*kk;o.rotation.z+=u.w.z*kk;if(land)o.rotation.set(0,u.w.y,Math.PI/2)});
    rainStep(dt);weather(look.x);
    fu.wipe.value=ft<=0?0:Math.pow(ft,1.5)*62;
    {const k=MathUtils.clamp((ft-.55)/.9,0,1),z=1-k;rise.value=7*z*z*z}
    if(!hinted&&q>2.4&&got<COINS.length){hinted=true;hudT.textContent=''}
    // 言葉と帯
    const near2=Math.round(q),n=near2;if(n!==cur){cur=n;stops.forEach((s,k)=>s.classList.toggle('on',k===n));navs.forEach(s=>s.toggleAttribute('aria-current',+s.dataset.to===n));}
    run.classList.toggle('white',q>5.2);document.body.classList.toggle('on-blue',ft<.42&&run.getBoundingClientRect().bottom>60);
    vids.forEach(v=>{const on=Math.abs(q-v.q)<1.1;if(on!==v.on){v.on=on;if(on){v.load();if(v.v.src)v.v.play().catch(()=>{})}else v.v.pause()}});
    gl.render(scene,cam)}
  if(done)rainbow();
  gl.compile(scene,cam);
  gl.setAnimationLoop(frame);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gl.setAnimationLoop(null);bail('WebGL の描画が止まりました')});
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(!seen){document.body.classList.remove('on-blue');vids.forEach(v=>{v.v.pause();v.on=false})}}).observe(run);
  run.dataset.readyAt=Math.round(performance.now());run.classList.add('is-ready');setTimeout(()=>{const p=run.querySelector('.run-poster');if(p)p.remove()},600);
}
