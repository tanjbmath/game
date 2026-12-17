import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './ui.css';
import {bindFloatingJoystick,bindLookGesture,eyeDirection,firstPersonStep,followHeight,followWeight,movement,turnLook} from './controls.js';
import {bridgeDeck,decode,fit,fresh,groundAt,isWater,kit,limits,moveGroup,removePiece,riverWidth,rotated,snap,storageKey,surprise,tau,trailKey,traversal,waterLevel} from './world.js';

const $=s=>document.querySelector(s), note=t=>$('#notice').textContent=t;
const holder=$('#world'),scene=new T.Scene();
scene.background=new T.Color('#c9e2ce');scene.fog=new T.Fog('#c9e2ce',55,105);
let renderer,lightView=false;
try{renderer=new T.WebGLRenderer({antialias:true});}catch{
 lightView=true;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 renderer={domElement:canvas,setPixelRatio(){},setSize(w,h){canvas.width=w;canvas.height=h;},
   setAnimationLoop(f){const frame=t=>{f(t);requestAnimationFrame(frame);};requestAnimationFrame(frame);},
   render(s,cam){s.updateMatrixWorld(true);cam.updateMatrixWorld(true);paintMap(ctx,cam);}};
}
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;holder.appendChild(renderer.domElement);
const mapCam=new T.OrthographicCamera(),eyeCam=new T.PerspectiveCamera(68,1,.08,110);
const world=new T.Group(),crewLayer=new T.Group();scene.add(world,crewLayer);
scene.add(new T.HemisphereLight('#fff5d0','#779266',2.1));
const keyLight=new T.DirectionalLight('#fff2d3',2.4);keyLight.position.set(-6,15,8);scene.add(keyLight);
const box=(w,h,d,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.93}));m.userData.generated=true;return m;};
// Adapt Lumvee2's settlement/landscape.js grass and woodland palette.
const meadow=new T.Color('#80a343'),woodland=new T.Color('#426f43'),sunlit=new T.Color('#a1ad60');
const surface=new T.PlaneGeometry(86,86,184,184);surface.rotateX(-Math.PI/2);
const points=surface.attributes.position,colors=new Float32Array(points.count*3);
const color=new T.Color();
function mottling(x,z){
  return Math.sin(x*.23+z*.39)*.45+Math.sin(x*.49-z*.21+1.5)*.35+
    Math.sin((x*.99+z*.77)+Math.sin(z*.53)*1.3)*.20;
}
for(let i=0;i<points.count;i++){
  const x=points.getX(i),z=points.getZ(i),variation=mottling(x,z);
  const edge=T.MathUtils.smoothstep(Math.hypot(x,z),20,48);
  points.setY(i,-.044+Math.sin(x*.31+z*.23)*.018+Math.sin(z*.41-x*.18)*.010);
  color.copy(meadow).lerp(woodland,Math.max(0,.12+.38*edge-.16*variation));
  color.lerp(sunlit,Math.max(variation,0)*.23);
  color.multiplyScalar(.95+variation*.075);
  color.toArray(colors,i*3);
}
surface.setAttribute('color',new T.BufferAttribute(colors,3));
surface.computeVertexNormals();
scene.add(new T.Mesh(surface,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));

// Small irregular grass tufts, one batch; no texture downloads or collision.
const blade=new T.BufferGeometry();
blade.setAttribute('position',new T.Float32BufferAttribute([
 -.11,0,.04,-.04,0,.04,-.13,.18,.015,
 -.03,0,0,.045,0,0,.016,.25,-.05,
 .042,0,-.025,.11,0,-.025,.14,.16,.008,
 0,0,-.11,0,0,-.035,-.04,.19,-.10,
],3));blade.computeVertexNormals();
const tufts=new T.InstancedMesh(blade,new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:1}),300);
const temp=new T.Object3D(),grass=[];let seed=73591;
const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
for(let i=0;i<tufts.count;i++){
 let x,z,patch;
 do{x=rng()*77-38.5;z=rng()*77-38.5;patch=mottling(x,z);}while(rng()>(.46+patch*.4));
 temp.position.set(x,-.059,z);temp.rotation.y=rng()*Math.PI*2;
 const size=.45+rng()*.60;grass.push({x,z,size,angle:temp.rotation.y});temp.scale.set(size,size,size);temp.updateMatrix();tufts.setMatrixAt(i,temp.matrix);
 color.copy(meadow).lerp(woodland,.26+rng()*.40).multiplyScalar(.82+rng()*.18);
 tufts.setColorAt(i,color);
}
scene.add(tufts);

// Cheap contact shadows keep small builds grounded without enabling a shadow map on phones.
const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
const shadeCtx=shadeCanvas.getContext('2d');
const shade=shadeCtx.createRadialGradient(32,32,3,32,32,31);
shade.addColorStop(0,'rgba(32,50,28,.55)');shade.addColorStop(.46,'rgba(32,50,28,.29)');shade.addColorStop(1,'rgba(32,50,28,0)');
shadeCtx.fillStyle=shade;shadeCtx.fillRect(0,0,64,64);
const shadeMap=new T.CanvasTexture(shadeCanvas);
const shadeGeo=new T.PlaneGeometry(1,1);shadeGeo.rotateX(-Math.PI/2);
const shadeMat=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false,opacity:.7});
function contactShadow(w,d){const m=new T.Mesh(shadeGeo,shadeMat);m.scale.set(w,1,d);m.position.y=.009;m.renderOrder=1;return m;}
const mods={}, loader=new GLTFLoader();
await Promise.all(['hero','cottageBlue','scaffold','wheelbarrow','rock','mountain','bridge'].map(async name=>{
  mods[name]=await loader.loadAsync(import.meta.env.BASE_URL+'art/'+name+'.glb');
})).catch(e=>{note('The art did not load. Reload to try again.');throw e;});
function model(name,size,metric='width'){
 const root=mods[name].scene.clone(true),bounds=new T.Box3().setFromObject(root),span=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3());
 const scale=size/(metric==='height'?span.y:Math.max(span.x,span.z));
 const g=new T.Group();root.scale.multiplyScalar(scale);root.position.set(-c.x*scale,-bounds.min.y*scale,-c.z*scale);g.add(root);return g;
}
function person(){
 const g=new T.Group(),root=cloneRig(mods.hero.scene);
 const b=new T.Box3().setFromObject(root),sc=1.46/(b.max.y-b.min.y);root.scale.multiplyScalar(sc);root.position.y=-b.min.y*sc;
 g.add(root);
 const mixer=new T.AnimationMixer(root),idle=mixer.clipAction(mods.hero.animations.find(c=>c.name==='Idle')),walk=mixer.clipAction(mods.hero.animations.find(c=>c.name==='Running_A')),work=mixer.clipAction(mods.hero.animations.find(c=>c.name.includes('Slash')||c.name.includes('Slice')));
 let last=idle;idle.play();
 return {g,tick(dt,act){const next=act==='work'?work:act==='walk'?walk:idle;
   if(next!==last){last.fadeOut(.12);next.reset().fadeIn(.12).play();last=next;}mixer.update(dt);}};
}
const hero=person();hero.g.add(contactShadow(1.05,.89));hero.g.position.set(0,0,11);scene.add(hero.g);
function add(g,w,h,d,c,x,y,z){const m=box(w,h,d,c);m.position.set(x,y,z);g.add(m);return m;}
function visual(kind){
 if(kind==='cottage')return model('cottageBlue',4.4);
 if(kind==='mountain')return model('mountain',8);
 if(kind==='rock')return model('rock',1.45);
 if(kind==='bridge'){
   const b=model('bridge',6.3);b.rotation.y=Math.PI/3;
   const d=new T.Box3().setFromObject(b).getSize(new T.Vector3()),scaled=new T.Group(),g=new T.Group();
   scaled.add(b);scaled.scale.set(6.75/d.x,.81/d.y,2.05/d.z);g.add(scaled);
   add(g,6.65,.16,1.58,'#946a43',0,bridgeDeck-.08,0);
   return g;
 }
 const g=new T.Group(),wood='#ad7945',light='#e3ab58',green='#68977e';
 if(kind==='platform'){
   for(const x of [-1.06,1.06])for(const z of [-1.06,1.06])add(g,.24,2.12,.24,wood,x,1.06,z);
   for(let i=0;i<8;i++)add(g,2.55,.19,.307,i%2?light:'#ca985e',0,2.03,i*.31-1.08);
 }
 if(kind==='ladder'){
   for(const x of [-.46,.46])add(g,.15,2.27,.15,wood,x,1.1,-.085).rotation.x=-.3;
   for(let i=1;i<=7;i++)add(g,1,.13,.12,light,0,i*.285,.25-i*.094);
 }
 if(kind==='slide'){
   const dy=2.1,dz=2.65,l=Math.hypot(dy,dz),angle=Math.atan2(dy,dz);
   add(g,1.25,.16,l,green,0,1.14,-.11).rotation.x=angle;
   for(const x of [-.64,.64])add(g,.12,.30,l,'#e7cb78',x,1.28,-.11).rotation.x=angle;
   for(const x of [-.57,.57])add(g,.14,1.96,.15,wood,x,.98,-1.4);
 }
 if(kind==='river'){
   function ribbon(width,end,y,color){
     const sh=new T.Shape();
     for(let side=0;side<2;side++)for(let i=0;i<=22;i++){
       const z=(side?11-i:i-11)*end/11;
       const x=Math.sin(z*.66)*.28+(side?-1:1)*width*riverWidth(z,end);
       if(!side&&!i)sh.moveTo(x,z);else sh.lineTo(x,z);
     }
     sh.closePath();const m=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.78}));
     m.rotation.x=Math.PI/2;m.position.y=y;m.userData.generated=true;g.add(m);
   }
   ribbon(2.68,6.9,waterLevel,'#4d9aab');
   for(let i=0;i<10;i++)add(g,.08,.015,.52,'#88c4bd',Math.sin(i*13)*1.8,waterLevel+.012,(i-4.5)*1.2);
 }
 if(kind==='star'){
   const shape=new T.Shape();
   for(let i=0;i<10;i++){const angle=i*Math.PI/5,r=i%2?.18:.35,x=Math.sin(angle)*r,y=Math.cos(angle)*r;if(i)shape.lineTo(x,y);else shape.moveTo(x,y);}
   shape.closePath();
   const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.13,bevelEnabled:true,bevelSize:.028,bevelThickness:.025,bevelSegments:1,steps:1}),new T.MeshStandardMaterial({color:'#ffd66c',roughness:.49,emissive:'#925419',emissiveIntensity:.24}));
   m.userData.generated=true;m.position.y=.56;m.rotation.y=.65;g.add(m);
 }
 if(kind==='trail'){add(g,.11,1.64,.11,wood,0,.82,0);add(g,.78,.43,.085,'#ffe17b',.36,1.35,0);}
 return g;
}
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),center=new T.Vector3();
let state=fresh(),plan=null,mode='build',selected=null,openTray=null,pieceId=null,move=false,snapping=true,angle=0,first=false,yaw=0,pitch=0,facing=0,playZoom=1,zoom=innerWidth<600?48:30;
let draft=null,draftMesh=null;
let ride=null,flags=new Set(),ridetime=null,stars=new Set();
const bestKey='gameon:town-workshop:trail-bests:1';
let bests={};try{bests=JSON.parse(localStorage.getItem(bestKey)||'{}')??{};}catch{}
function resetTrail(){flags.clear();ridetime=null;stars.clear();}
function resetPlay(){ride=null;resetTrail();hero.g.position.set(0,0,11);facing=0;followReady=false;}
function trailHud(){
 const key=trailKey(state.pieces),count=key?key.split(';').length:0;
 const total=state.pieces.filter(p=>p.built&&p.kind==='star').length;
 $('#trailStatus').hidden=mode!=='play'||!(count||total);
 $('#trailStatus').textContent=[
   count&&('Trail '+flags.size+'/'+count+(Number.isFinite(bests[key])?' · Best '+bests[key].toFixed(1)+'s':'')),
   total&&('Stars '+stars.size+'/'+total)
 ].filter(Boolean).join('  |  ');
}
const history=[],jobs=new Map(),rendered=new Map();
let rivers=[],mountains=[];
const floorRay=new T.Raycaster(),upHit=new T.Vector3(),down=new T.Vector3(0,-1,0);
function landAt(x,z){
 let y=groundAt(x,z,rivers);
 for(const {p,g} of mountains)if(Math.hypot(x-p.x,z-p.z)<5.75){
   floorRay.set(upHit.set(x,20,z),down);
   const hit=floorRay.intersectObject(g,true).find(r=>r.object.geometry!==shadeGeo);if(hit)y=Math.max(y,hit.point.y);
 }
 return y;
}
const allGroundVertices=Float32Array.from({length:points.count},(_,i)=>points.getY(i));
let riverSignature=null;
function refreshGround(active) {
 const next=active.filter(p=>p.kind==='river'&&(plan||p.built));
 const signature=JSON.stringify(next);
 rivers=next;
 if(signature===riverSignature)return;
 riverSignature=signature;
 for(let i=0;i<points.count;i++){
   points.setY(i,allGroundVertices[i]+groundAt(points.getX(i),points.getZ(i),rivers));
 }
 points.needsUpdate=true;surface.computeVertexNormals();
 for(const [i,{x,z,size,angle}] of grass.entries()){
   temp.position.set(x,-.059,z);temp.rotation.y=angle;
   temp.scale.setScalar(groundAt(x,z,rivers)<-.08?0:size);temp.updateMatrix();tufts.setMatrixAt(i,temp.matrix);
 }
 tufts.instanceMatrix.needsUpdate=true;
}
function seat(p,g,lift=0,pieces=(plan??state).pieces){
 const parent=p.attached&&pieces.find(o=>o.id===p.attached);
 const pose=fit(parent||p,rivers,landAt);
 const y=pose.y;
 g.position.set(p.x,y+lift,p.z);g.rotation.y=p.angle;
 for(const child of [...g.children])if(child.userData.foundation)remove(child);
 if(p.kind==='bridge'||p.kind==='platform')for(const f of pose.feet){
   const top=y+(p.kind==='bridge'?bridgeDeck-.12:.11);
   if(top-f.y<.08)continue;
   const beam=add(g,.23,top-f.y,.23,'#78573c',f.x,(f.y+top)/2-y,f.z);
   beam.userData.foundation=true;
   if(lift){beam.material.transparent=true;beam.material.opacity=.72;}
 }
 // Show the water preview just above the terrain until the player confirms.
 if(p.kind==='river'&&(lift||!p.built&&!plan))g.position.y=-waterLevel+.027;
}

let persisted=null;
try{persisted=localStorage.getItem(storageKey);if(persisted)state=decode(persisted);}catch{note('Could not open this saved map. Use Import to recover a backup.');}
const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{note('Save space unavailable. Export a backup.');}};
function remove(g){
 g.removeFromParent();g.traverse(o=>{if(o.userData.generated)o.geometry.dispose();if(o.userData.generated||o.userData.previewMaterial)o.material.dispose();});
}
const stage=(kind)=>model(kind==='cottage'?'scaffold':'wheelbarrow',kind==='cottage'?3.4:1.1);
function clearJobs(){for(const j of jobs.values()){remove(j.worker.g);remove(j.marker);}jobs.clear();}
function rebuild(){
 for(const {g} of rendered.values())remove(g);
 rendered.clear();const active=(plan??state).pieces;
 refreshGround(active);mountains=[];
 for(const p of active){
   const g=visual(p.kind);if(!plan&&p.kind!=='river'&&p.kind!=='bridge'){const d=kit[p.kind].radius;g.add(contactShadow(d*2.9,d*2.35));}g.position.set(p.x,0,p.z);g.rotation.y=p.angle;g.userData.id=p.id;
   if(plan){
     g.traverse(o=>{if(o.isMesh){if(!o.userData.generated)o.material=o.material.clone();o.userData.previewMaterial=true;o.material.transparent=true;o.material.opacity=.49;}});
   }
   g.visible=Boolean(plan||p.built)&&draft?.existing!==p.id&&!(mode==='play'&&stars.has(p.id));world.add(g);rendered.set(p.id,{g});
   if(p.kind==='mountain'&&(plan||p.built)){g.updateMatrixWorld(true);mountains.push({p,g});}
 }
 for(const p of active)seat(p,rendered.get(p.id).g);
 for(const j of jobs.values()){j.marker.visible=!plan;j.worker.g.visible=!plan;}
 camera();
}
const checkpoint=()=>{history.push(JSON.stringify(state));if(history.length>25)history.shift();};
function notify(t){note(t);}
const follow=new T.Vector3(),desired=new T.Vector3();
const compact=matchMedia('(pointer: coarse), (max-width: 760px)'),reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let followReady=false;
function camera(dt=0){
 const pos=hero.g.position,w=holder.clientWidth,h=holder.clientHeight,a=w/Math.max(1,h);
 const playing=mode==='play',span=playing?followHeight(a)*playZoom:zoom;
 mapCam.left=-span*a/2;mapCam.right=span*a/2;mapCam.top=span/2;mapCam.bottom=-span/2;mapCam.near=.1;mapCam.far=145;
 if(playing){
   desired.set(pos.x,pos.y*.71,pos.z-(compact.matches?2:3.25));
   if(!followReady||follow.distanceTo(desired)>12){follow.copy(desired);followReady=true;}
   else if(dt)follow.lerp(desired,followWeight(dt,reduceMotion.matches));
   mapCam.position.set(follow.x,follow.y+27,follow.z+24);mapCam.lookAt(follow);
 }else{
   mapCam.position.set(center.x+27,33,center.z+32);mapCam.lookAt(center);
 }
 mapCam.updateProjectionMatrix();mapCam.updateMatrixWorld(true);
 if(playing&&first){
   const d=eyeDirection(yaw,pitch),height=1.31;
   eyeCam.aspect=a;eyeCam.updateProjectionMatrix();
   eyeCam.position.set(pos.x,pos.y+height,pos.z);eyeCam.lookAt(pos.x+d.x,pos.y+height+d.y,pos.z+d.z);
 }
 hero.g.visible=!playing||!first;
 if(draft&&!$('#placementControls').hidden){
   const p=draft.item,r=kit[p.kind].radius;
   const screen=(x,z)=>new T.Vector3(x,0,z).project(mapCam);
   const low=Math.max(...[-r,r].flatMap(dx=>[-r,r].map(dz=>(1-screen(p.x+dx,p.z+dz).y)*h/2)));
   const sx=(1+screen(p.x,p.z).x)*w/2;
   $('#placementControls').style.left=T.MathUtils.clamp(sx-holder.getBoundingClientRect().left-10,86,w-106)+'px';
   $('#placementControls').style.bottom=Math.max(57,h-Math.min(h-34,low+72)-10)+'px';
 }
}
function setMode(next){
 if(plan){notify('Confirm or cancel the town plan first.');return;}
 if(draft){notify('Confirm or cancel the piece first.');return;}
 if(mode!==next){clearPlayInput();followReady=false;}
 mode=next;syncCameraControls();if(next==='play'){setTray(null);stars.clear();}for(const p of state.pieces)if(p.kind==='star'&&p.built)rendered.get(p.id).g.visible=true;$('#editor').hidden=next!=='build';$('#playControls').hidden=next!=='play';$('#view').hidden=next!=='play'||lightView;
 for(const k of ['build','play'])$('#'+k).setAttribute('aria-pressed',String(next===k));
 if(next==='play'){
   const p=hero.g.position;
   if(blocked(p.x,p.z)){
     const spot=Array.from({length:625},(_,i)=>[-24+(i%25)*2,-24+Math.floor(i/25)*2])
       .filter(([x,z])=>!blocked(x,z)).sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z))[0];
     if(spot)p.set(spot[0],landAt(...spot),spot[1]);
   }
 }
 trailHud();
 if(next==='play')notify(playHint());
 else notify('Drag a piece to move it. Drag empty ground to pan.');
 camera();
}
function setPlan(v){clearDraft();if(v){center.set(0,0,0);zoom=Math.max(zoom,Math.min(65,25*holder.clientHeight/holder.clientWidth));}plan=v;$('#approve').hidden=!v;$('#cancelPlan').hidden=!v;rebuild();}
const terrainKinds=new Set(['mountain','river','rock']);
function setTray(kind){
 openTray=kind;$('#tray').hidden=!kind;$('#placementControls').hidden=Boolean(kind)||!draft;$('#tray').dataset.side=kind??'terrain';
 $('#trayTitle').textContent=kind==='terrain'?'Terrain':'Constructs';$('#attach').hidden=!draft?.item.attached;
 $('#terrainTools').hidden=kind!=='terrain';$('#mapFiles').hidden=kind!=='terrain';
 for(const key of ['terrain','constructs'])$('#'+key+'Selector').setAttribute('aria-expanded',String(key===kind));
 document.querySelectorAll('[data-kind]').forEach(b=>b.hidden=(terrainKinds.has(b.dataset.kind)?'terrain':'constructs')!==kind);
}
for(const key of ['terrain','constructs'])$('#'+key+'Selector').onclick=()=>setTray(openTray===key?null:key);
$('#closeTray').onclick=()=>{const prev=openTray;setTray(null);if(prev)$('#'+prev+'Selector').focus();};
function setPiece(k){
 clearDraft();selected=k;pieceId=null;move=false;$('#attach').hidden=true;$('#move').textContent='Move';
 document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===k)));
}
for(const [kind,v] of Object.entries(kit)){
 const b=document.createElement('button');b.dataset.kind=kind;b.textContent=v.label;
 let start=null,suppressClick=false;
 b.onpointerdown=e=>{if(e.button!==0)return;start={id:e.pointerId,x:e.clientX,y:e.clientY,active:false};b.setPointerCapture(e.pointerId);};
 b.onpointermove=e=>{
   if(start?.id!==e.pointerId||plan)return;
   if(!start.active){
     if(Math.hypot(e.clientX-start.x,e.clientY-start.y)<10)return;
     start.active=true;suppressClick=true;clearDraft();selected=kind;
   }
   const p=pointAt(e.clientX,e.clientY);if(!p)return;
   // Keep the source tray open until release to retain touch capture.
   const item=newItem(p);if(item){stageDraft(snap(item,state.pieces,snapping),null,true);}
 };
 b.onpointerup=e=>{
   if(start?.id!==e.pointerId)return;
   if(start.active&&draft){setTray(null);notify('Drag to move, turn the ring, then ✓ to build.');}
   start=null;if(suppressClick)setTimeout(()=>{suppressClick=false;},0);
 };
 b.onpointercancel=()=>{if(start?.active)clearDraft();start=null;suppressClick=false;};
 b.onclick=()=>{if(suppressClick||plan)return;setPiece(kind);setTray(null);notify('Tap the meadow to place '+v.label.toLowerCase()+'.');};$('#kit').append(b);
}
function nextId(){return Math.max(0,...state.pieces.map(p=>p.id))+1;}
const bounded=v=>T.MathUtils.clamp(v,-limits.edge,limits.edge);
function restoreAttachments(id){
 for(const p of state.pieces)if(p.attached===id){const g=rendered.get(p.id)?.g;if(g)seat(p,g);}
}
function clearDraft(){
 if(draft?.existing)restoreAttachments(draft.existing);
 if(draft?.existing){const g=rendered.get(draft.existing)?.g;if(g)g.visible=Boolean(state.pieces.find(p=>p.id===draft.existing)?.built);}
 draft=null;removeDraftMesh();$('#placementControls').hidden=true;
}
function removeDraftMesh(){if(draftMesh){remove(draftMesh);draftMesh=null;}}
function stageDraft(item,existing=null,keepTray=false){
 const prior=draft?.existing;if(prior&&prior!==existing){restoreAttachments(prior);const g=rendered.get(prior)?.g;if(g)g.visible=true;}
 draft={item,existing};if(!keepTray)setTray(null);
 if(existing){const g=rendered.get(existing)?.g;if(g)g.visible=false;}
 if(!draftMesh||draftMesh.userData.kind!==item.kind){
   removeDraftMesh();draftMesh=visual(item.kind);draftMesh.userData.kind=item.kind;
   draftMesh.traverse(o=>{if(o.isMesh){if(!o.userData.generated)o.material=o.material.clone();o.userData.previewMaterial=true;
     o.material.transparent=true;o.material.opacity=.72;}});
   world.add(draftMesh);
 }
 const group=existing?moveGroup(state.pieces,existing,item):state.pieces;
 seat(item,draftMesh,.018,group);
 if(existing)for(const p of group)if(p.attached===existing){
   const g=rendered.get(p.id)?.g;if(g)seat(p,g,.018,group);
 }
 $('#deletePlacement').hidden=!existing;
 const degrees=Math.round((item.angle%tau+tau)%tau*180/Math.PI)%360;
 $('#rotationDial').setAttribute('aria-valuenow',degrees);
 $('#rotationDial').style.setProperty('--angle',degrees+'deg');$('#rotationDegrees').textContent=degrees+'°';camera();
}
function confirmDraft(){
 if(!draft)return;const {item,existing}=draft;
 if(state.pieces.some(q=>q.id!==existing&&Math.hypot(q.x-item.x,q.z-item.z)<.55&&
   !(q.kind!==item.kind&&[q.kind,item.kind].some(k=>k==='river'||k==='mountain')))){
   notify('That spot is already occupied. Tap a new spot or cancel.');return;
 }
 const group=existing?moveGroup(state.pieces,existing,item):null;
 if(existing&&group===state.pieces){notify('The connected pieces would be outside the map.');return;}
 checkpoint();
 if(existing)state.pieces=group;
 else{state.pieces.push(item);angle=item.angle;}
 if(jobs.has(existing)){const j=jobs.get(existing);remove(j.worker.g);remove(j.marker);jobs.delete(existing);}
 resetTrail();
 clearDraft();pieceId=null;move=false;$('#attach').hidden=true;$('#move').textContent='Move';save();rebuild();
 notify(kit[item.kind].label+(existing?' moved.':(item.attached?' snapped. The crew is coming.':' planned. The crew is coming.')));
}
$('#confirmPlacement').onclick=confirmDraft;
$('#cancelPlacement').onclick=()=>{clearDraft();pieceId=null;move=false;$('#move').textContent='Move';notify('Placement cancelled.');};
function turnDraft(a){
 if(!draft)return;
 stageDraft({...draft.item,angle:(a%tau+tau)%tau,attached:null},draft.existing);
}
const dial=$('#rotationDial');
function dialAt(e){const b=dial.getBoundingClientRect();turnDraft(Math.atan2(e.clientX-b.left-b.width/2,-(e.clientY-b.top-b.height/2)));}
dial.onpointerdown=e=>{dial.setPointerCapture(e.pointerId);dialAt(e);};
dial.onpointermove=e=>{if(dial.hasPointerCapture(e.pointerId))dialAt(e);};
dial.onkeydown=e=>{
 if(!draft)return;
 const sign={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
 if(sign){e.preventDefault();turnDraft(draft.item.angle+sign*(e.shiftKey?Math.PI/4:Math.PI/36));}
 if(e.key==='Enter'){e.preventDefault();confirmDraft();}
 if(e.key==='Escape')$('#cancelPlacement').click();
};
function picked(){
 const target=ray.intersectObjects([...rendered.values()].map(v=>v.g).filter(g=>g.visible),true);
 for(const hit of target){
   let g=hit.object;while(g&&!g.userData.id)g=g.parent;
   if(g)return state.pieces.find(p=>p.id===g.userData.id);
 }
 // Construction sites are also movable before their meshes appear.
 const point=ray.ray.intersectPlane(plane,new T.Vector3());
 return point&&state.pieces.find(p=>!p.built&&Math.hypot(p.x-point.x,p.z-point.z)<Math.min(1.4,kit[p.kind].radius));
}
function newItem(p) {
 if(!selected)return null;
 if(state.pieces.length>=limits.pieces){notify('This playtest allows 100 pieces per map.');return null;}
 return {id:nextId(),kind:selected,x:bounded(p.x),z:bounded(p.z),angle,built:false,attached:null};
}
function placeAt(p,item,existing=null){
 stageDraft(snap({...item,x:bounded(p.x),z:bounded(p.z)},state.pieces,snapping),existing);
}
function commitAt(p){
 if(plan)return;
 if(draft){placeAt(p,draft.item,draft.existing);return;}
 const spec=move||!selected?picked():null;
 if(spec){stageDraft({...spec},spec.id);notify('Drag to move. ✓ applies; × cancels.');return;}
 const item=newItem(p);
 if(item){placeAt(p,item);notify('Drag to move, turn the ring, then tap ✓ to build.');}
 else if(!selected)notify('Choose a piece in Terrain or Constructs, or drag a build to move it.');
}
$('#deletePlacement').onclick=()=>{
 if(!draft?.existing)return;
 const id=draft.existing;checkpoint();clearJobs();clearDraft();state.pieces=removePiece(state.pieces,id);
 resetTrail();save();rebuild();notify('Piece removed. Undo brings it back.');
};
$('#build').onclick=()=>setMode('build');$('#play').onclick=()=>setMode('play');
function playHint(){
 if(first)return compact.matches?'Left thumb to move. Swipe the right side to look.':'Click the right side to capture the mouse. WASD to move, E to use, Esc to release.';
 return 'Drag on the left to walk, or use WASD. Use interacts with nearby objects.';
}
function syncCameraControls(){
 $('#view').textContent=first?'Overhead':'First person';
 $('#crosshair').hidden=mode!=='play'||!first;
}
$('#view').onclick=()=>{
 if(lightView||mode!=='play')return;
 clearPlayInput();
 first=!first;if(first){yaw=facing;pitch=0;}
 followReady=false;syncCameraControls();notify(playHint());camera();
};
$('#move').onclick=()=>{if(plan)return;clearDraft();move=!move;pieceId=null;$('#attach').hidden=true;$('#move').textContent=move?'Cancel move':'Move';if(move)setTray(null);notify(move?'Tap a finished piece to select it.':'Choose a piece or tap the ground to place it.');};
$('#attach').onclick=()=>{if(draft?.item.attached)stageDraft({...draft.item,attached:null},draft.existing);};
$('#snap').onclick=()=>{snapping=!snapping;$('#snap').setAttribute('aria-pressed',String(snapping));$('#snap').textContent=snapping?'Snap on':'Snap off';if(draft)stageDraft(snap(draft.item,state.pieces,snapping),draft.existing);};
$('#undo').onclick=()=>{if(plan||!history.length)return;clearJobs();state=decode(history.pop());resetTrail();setPiece(selected);save();rebuild();notify('Last edit undone.');};
$('#random').onclick=()=>{setPlan(surprise(Date.now()));notify('Preview only. Reroll, cancel, or build this plan.');};
$('#cancelPlan').onclick=()=>{setPlan(null);notify('Plan cancelled. Your map is unchanged.');};
$('#approve').onclick=()=>{if(!plan)return;if(state.pieces.length&&!confirm('Replace this slot with the new plan? You can undo.'))return;checkpoint();clearJobs();state=plan;resetPlay();setPlan(null);save();notify('Town planned. The crews will build it in waves.');};
$('#export').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download='gameon-map.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('#import').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{if(file.size>40000)throw Error('Map file is too large.');const input=decode(await file.text());
  if(state.pieces.length&&!confirm('Replace this slot with the imported map? You can undo.'))return;
  checkpoint();clearJobs();state=input;resetPlay();setPlan(null);save();notify('Imported map is ready.');}catch(err){notify(err.message);}
};

let pointer=null,pinch=null;
const touches=new Map();
function pointAt(x,y,height=0){
 const b=holder.getBoundingClientRect();
 ray.setFromCamera(new T.Vector2((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2),mapCam);
 return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-height),new T.Vector3());
}
function dragAt(x,y){
 if(!pointer?.item||!pointer.dragged)return;
 const p=pointAt(x,y);if(!p)return;
 placeAt({x:p.x+pointer.ox,z:p.z+pointer.oz},pointer.item,pointer.existing);
}
holder.addEventListener('pointerdown',e=>{
 if(mode!=='build')return;
 if(e.button!==0&&e.pointerType!=='touch')return;
 holder.setPointerCapture(e.pointerId);
 if(e.pointerType==='touch'&&mode==='build'){
   touches.set(e.pointerId,[e.clientX,e.clientY]);
   if(touches.size>1){
     const [a,b]=[...touches.values()];
     if(pointer?.dragged){if(pointer.before)stageDraft(pointer.before.item,pointer.before.existing);else clearDraft();}
     pinch=Math.max(12,Math.hypot(a[0]-b[0],a[1]-b[1]));pointer=null;return;
   }
 }
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};
 if(mode!=='build'||plan)return;
 const p=pointAt(e.clientX,e.clientY);if(!p)return;
 let obj=picked();
 if(draft){
   const hit=draftMesh&&ray.intersectObject(draftMesh,true).length;
   if(hit||Math.hypot(p.x-draft.item.x,p.z-draft.item.z)<kit[draft.item.kind].radius+.4){
     obj=draft.item;pointer.existing=draft.existing;
   }else obj=null;
 }else if(obj)pointer.existing=obj.id;
 // Empty-ground drags pan. Choose a kit item and tap to create its draggable preview.
 if(obj){pointer.item=obj;pointer.ox=obj.x-p.x;pointer.oz=obj.z-p.z;pointer.before=draft;}
});
holder.addEventListener('pointermove',e=>{
 if(mode!=='build')return;
 if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch!==null&&touches.size>1){
   const [a,b]=[...touches.values()],span=Math.max(12,Math.hypot(a[0]-b[0],a[1]-b[1]));
   changeZoom(zoom*(pinch/span-1));pinch=span;return;
 }
 if(pointer?.id!==e.pointerId)return;
 const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;
 if(mode!=='build'||Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy)<6&&!pointer.dragged)return;
 pointer.dragged=true;
 if(pointer.item){dragAt(e.clientX,e.clientY);return;}
 const v=rotated(-dx*zoom/holder.clientHeight,-dy*zoom/holder.clientHeight,.68);center.x=bounded(center.x+v.x);center.z=bounded(center.z+v.z);camera();
});
holder.addEventListener('pointerup',e=>{
 if(mode!=='build')return;
 touches.delete(e.pointerId);
 if(pinch!==null){if(!touches.size)pinch=null;return;}
 if(pointer?.id!==e.pointerId)return;
 if(pointer.dragged)dragAt(e.clientX,e.clientY);
 const dragged=pointer.dragged;pointer=null;
 if(mode==='build'&&!dragged){const p=pointAt(e.clientX,e.clientY);if(p)commitAt(p);}
});
holder.addEventListener('pointercancel',e=>{
 if(pointer?.id===e.pointerId&&pointer.dragged){if(pointer.before)stageDraft(pointer.before.item,pointer.before.existing);else clearDraft();}
 pointer=null;touches.delete(e.pointerId);if(!touches.size)pinch=null;
});
function dragAcrossMap(dt){
 if(mode!=='build'||!pointer?.item||!pointer.dragged)return;
 const w=holder.clientWidth,h=holder.clientHeight,band=42;
 const edge=(n,size)=>Math.max(0,1-(size-n)/band)-Math.max(0,1-n/band);
 const dx=edge(pointer.x,w),dz=edge(pointer.y,h);
 if(!dx&&!dz)return;
 const v=rotated(dx*dt*12,dz*dt*12,.68);
 center.x=bounded(center.x+v.x);center.z=bounded(center.z+v.z);camera();dragAt(pointer.x,pointer.y);
}
function changeZoom(delta){
 if(mode==='play'){if(!first)playZoom=T.MathUtils.clamp(playZoom+delta*.022,.58,1.65);}
 else zoom=T.MathUtils.clamp(zoom+delta,12,65);
 camera();
}
holder.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY*.035);},{passive:false});
const keys=new Set(),keyboard={KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'};
const stick=bindFloatingJoystick({world:holder,joystick:$('#joystick'),canStart:()=>mode==='play'&&!ride});
function clearPlayInput(){
 keys.clear();stick.release();look.release();
 if(document.pointerLockElement===holder)document.exitPointerLock();
}
function rotateEye(dx,dy,touch){
 ({yaw,pitch}=turnLook(yaw,pitch,dx,dy,touch));facing=yaw;
}
const look=bindLookGesture({
 world:holder,canStart:()=>mode==='play'&&first,
 isLocked:()=>document.pointerLockElement===holder,onLook:rotateEye,
 onClick:()=>{
   const fallback=()=>notify('Mouse capture unavailable here. Drag on the right side to look.');
   try{if(!holder.requestPointerLock){fallback();return;}holder.requestPointerLock()?.catch(fallback);}catch{fallback();}
 }
});
document.addEventListener('mousemove',e=>{
 if(mode==='play'&&first&&document.pointerLockElement===holder)rotateEye(e.movementX,e.movementY,false);
});
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===holder)look.release();
 if(first&&mode==='play')notify(document.pointerLockElement===holder?'WASD to move · E to use · Esc to release mouse':playHint());
});
document.addEventListener('pointerlockerror',()=>{if(first&&mode==='play')notify('Mouse capture unavailable here. Drag on the right side to look.');});
for(const event of ['blur','resize'])window.addEventListener(event,clearPlayInput);
document.addEventListener('visibilitychange',clearPlayInput);
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'&&draft)$('#cancelPlacement').click();
 if(e.code==='KeyE'&&!e.repeat&&mode==='play')use();
 if(e.key==='+'||e.key==='=')changeZoom(-3);
 if(e.key==='-')changeZoom(3);
 if(mode==='play'&&keyboard[e.code]){e.preventDefault();keys.add(e.code);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function nearby(){
 const p=hero.g.position;
 return state.pieces.filter(i=>i.built&&['ladder','slide','trail'].includes(i.kind))
 .map(i=>{
   const path=i.kind==='trail'?null:traversal(i);
   if(path){
     const parent=state.pieces.find(o=>o.id===i.attached);
     path.high.y+=fit(parent||i,rivers,landAt).y;
     path.low.y=walkHeight(path.low.x,path.low.z,0);
   }
   const start=path?(i.kind==='slide'?path.high:path.low):{x:i.x,z:i.z,y:walkHeight(i.x,i.z,0)};
   const x=start.x-p.x,z=start.z-p.z,d=Math.hypot(x,z,(start.y-p.y)*1.3);
   // In first person prefer the object the player is looking toward, but
   // preserve easy use right at the base/edge of a climb or slide.
   const horizontal=Math.hypot(x,z),front=horizontal<.5?1:(x*Math.sin(yaw)-z*Math.cos(yaw))/horizontal;
   return {i,path,d,score:d+(first?(1-front)*.8:0)};
 }).sort((a,b)=>(a.d>1.75)-(b.d>1.75)||a.score-b.score)[0];
}
function use(){
 if(ride)return;
 const item=nearby();
 if(!item||item.d>1.75){notify('Get closer to a ladder, the top of a slide, or a trail flag.');return;}
 const {i,path}=item;
 if(i.kind==='trail'){
   const total=state.pieces.filter(x=>x.kind==='trail'&&x.built).length;
   if(flags.size===total){flags.clear();ridetime=null;}
   if(flags.has(i.id)){notify('This flag is already lit.');return;}
   ridetime??=performance.now();flags.add(i.id);
   const seconds=(performance.now()-ridetime)/1000,key=trailKey(state.pieces);
   if(flags.size===total&&total>1&&(!Number.isFinite(bests[key])||seconds<bests[key])){
     bests[key]=seconds;bests=Object.fromEntries(Object.entries(bests).slice(-80));
     try{localStorage.setItem(bestKey,JSON.stringify(bests));}catch{}
   }
   notify(flags.size===total?'Trail complete! '+seconds.toFixed(1)+' seconds.':`Lantern Trail · ${flags.size}/${total} flags`);
   trailHud();
   return;
 }
 ride={p:path,slide:i.kind==='slide',time:0,duration:i.kind==='slide'?.85:1.25};notify(i.kind==='slide'?'Wheee!':'Climbing…');
}
$('#action').onclick=use;
function crossing(p,x,z){
 const v=rotated(x-p.x,z-p.z,-p.angle);
 return Math.abs(v.x)<3.39&&Math.abs(v.z)<.84;
}
function blocked(x,z){
 const bridge=state.pieces.some(p=>p.built&&p.kind==='bridge'&&crossing(p,x,z));
 if(!bridge&&rivers.some(r=>isWater(x,z,r)))return true;
 for(const p of state.pieces)if(p.built&&['cottage','rock'].includes(p.kind)){
   const v=rotated(x-p.x,z-p.z,-p.angle);
   if(Math.hypot(v.x,v.z)<kit[p.kind].radius*.86)return true;
 }
 return false;
}
function walkHeight(x,z,current) {
 let y=landAt(x,z);
 for(const p of state.pieces)if(p.built){
   if(p.kind==='bridge'&&crossing(p,x,z))y=Math.max(y,fit(p,rivers,landAt).y+bridgeDeck);
   if(p.kind==='platform'&&current-y>1.2&&Math.hypot(x-p.x,z-p.z)<1.65)y=Math.max(y,fit(p,rivers,landAt).y+2.12);
 }
 return y;
}
function play(dt){
 const p=hero.g.position;
 if(ride){
   ride.time+=dt;const t=Math.min(1,ride.time/ride.duration),u=ride.slide?t*t:t;
   const a=ride.slide?ride.p.high:ride.p.low,b=ride.slide?ride.p.low:ride.p.high;
   p.set(T.MathUtils.lerp(a.x,b.x,u),T.MathUtils.lerp(a.y,b.y,u),T.MathUtils.lerp(a.z,b.z,u));hero.tick(dt,'idle');
   if(t===1)ride=null;return;
 }
 const has=(key,arrow)=>keys.has(key)||keys.has(arrow);
 const {x:dx,z:dz}=movement(+has('KeyD','ArrowRight')-+has('KeyA','ArrowLeft')+stick.vector.x,
   +has('KeyS','ArrowDown')-+has('KeyW','ArrowUp')+stick.vector.z);
 for(const star of state.pieces)if(star.kind==='star'&&star.built&&!stars.has(star.id)&&Math.hypot(star.x-p.x,star.z-p.z,landAt(star.x,star.z)-p.y)<1){
   stars.add(star.id);rendered.get(star.id).g.visible=false;
   const total=state.pieces.filter(o=>o.built&&o.kind==='star').length;
   notify(stars.size===total?'Star hunt complete! Switch to Build to set up a new hunt.':`Found a star · ${stars.size}/${total}`);trailHud();
 }
 if(!dx&&!dz){
   p.y=walkHeight(p.x,p.z,p.y);
   hero.tick(dt,'idle');return;
 }
 const v=first?firstPersonStep(dx,dz,yaw):{x:dx,z:dz};
 if(!first)facing=Math.atan2(v.x,-v.z);
 const x=bounded(p.x+v.x*dt*4.15),z=bounded(p.z+v.z*dt*4.15);
 if(!blocked(x,p.z)&&walkHeight(x,p.z,p.y)-p.y<.88)p.x=x;
 if(!blocked(p.x,z)&&walkHeight(p.x,z,p.y)-p.y<.88)p.z=z;
 p.y=walkHeight(p.x,p.z,p.y);
 hero.g.rotation.y=Math.atan2(v.x,v.z);hero.tick(dt,'walk');
}
function labor(dt){
 if(plan)return;
 let terrainChanged=false,trailChanged=false;
 const queue=state.pieces.filter(p=>!p.built&&!jobs.has(p.id));
 for(const p of queue.slice(0,Math.max(0,3-jobs.size))){
   const worker=person(),marker=stage(p.kind);marker.position.set(p.x,landAt(p.x,p.z),p.z);marker.visible=false;
   crewLayer.add(worker.g,marker);jobs.set(p.id,{worker,marker,t:0});
 }
 for(const [id,j] of jobs){
   const p=state.pieces.find(p=>p.id===id);if(!p)continue;
   const shown=rendered.get(id)?.g,total=kit[p.kind].seconds;j.t+=dt;
   const t=j.t/total,walk=t<.22,f=Math.min(t/.22,1),work=Math.max(0,(t-.22)/.78);
   const wiggle=walk?0:Math.sin(j.t*5)*.17;
   const x=p.x+(1-f)*3+1.2+wiggle,z=p.z+(1-f)*3+.75;
   j.worker.g.position.set(x,landAt(x,z),z);
   j.worker.g.rotation.y=walk?-2.1:-1.55;j.worker.tick(dt,walk?'walk':'work');
   j.marker.visible=!walk;
   if(shown&&draft?.existing!==id&&p.kind!=='cottage'&&work>.16){
     shown.visible=true;shown.scale.set(1,Math.max(.04,work),1);
     if(p.kind==='river')shown.scale.z=Math.max(.06,work);
     if(p.kind==='mountain')j.marker.position.y=.38*Math.sin(j.t*8)**2;
   }
   if(t>=1){
     p.built=true;
     if(draft?.existing===id)draft.item.built=true;
     if(shown){shown.visible=draft?.existing!==id;shown.scale.setScalar(1);}
     terrainChanged ||= p.kind==='river'||p.kind==='mountain';trailChanged ||= p.kind==='trail'||p.kind==='star';
     remove(j.worker.g);remove(j.marker);jobs.delete(id);save();
   }
 }
 if(terrainChanged)rebuild();
 if(trailChanged){resetTrail();trailHud();}
}
// Lightweight overhead view for browsers without WebGL. It uses the same map,
// interaction, collision and saves; the immersive camera is WebGL-only.
function paintMap(ctx,cam){
 const w=ctx.canvas.width,h=ctx.canvas.height;
 const pt=(x,y,z)=>{const v=new T.Vector3(x,y,z).project(cam);return [(v.x+1)*w/2,(1-v.y)*h/2];};
 const poly=(arr,color,stroke)=>{
   ctx.beginPath();arr.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();
   if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.25;ctx.stroke();}
 };
 ctx.fillStyle='#b5c983';ctx.fillRect(0,0,w,h);
 poly([pt(-24,0,-24),pt(-24,0,24),pt(24,0,24),pt(24,0,-24)],'#88aa60','#6c9050');
 for(let i=0;i<90;i++){
   const x=Math.sin(i*195.3)*23,z=Math.cos(i*29.8)*23,[px,py]=pt(x,0,z);
   ctx.fillStyle=i%2?'#99b96c':'#7b9d51';ctx.beginPath();ctx.ellipse(px,py,3+i%4,1.5,0,0,tau);ctx.fill();
 }
 const arr=(plan??state).pieces.filter(p=>draft?.existing!==p.id&&rendered.get(p.id)?.g.visible).map(p=>({p,g:rendered.get(p.id).g}));
 if(draft)arr.push({p:draft.item,g:draftMesh,preview:true});
 arr.push({p:{kind:'hero',x:hero.g.position.x,z:hero.g.position.z,angle:hero.g.rotation.y},g:hero.g});
 arr.sort((a,b)=>(a.p.kind==='river'?-100:a.p.x+a.p.z)-(b.p.kind==='river'?-100:b.p.x+b.p.z));
 for(const {p,g,preview} of arr){
   const x=g.position.x,z=g.position.z,y=g.position.y;
   ctx.globalAlpha=preview?.65:plan?.74:1;
   const local=(dx,dy,dz)=>{const d=rotated(dx,dz,g.rotation.y);return pt(x+d.x,y+dy,z+d.z);};
   const slab=(dx,dz,start,end,color)=>poly([local(-dx,end,start),local(dx,end,start),local(dx,end,dz),local(-dx,end,dz)],color,'#475d49');
   if(p.kind==='river'){
     const path=[];
     for(const side of [1,-1])for(let i=0;i<19;i++){
       const z=(i-9)*.76*side;
       path.push(local(Math.sin(z*.66)*.28+side*2.68*riverWidth(z),waterLevel,z));
     }
     poly(path,'#65aebd','#d0bd87');continue;
   }
   if(p.kind==='bridge'){
     slab(3.35,.95,-.95,bridgeDeck,'#bc8e60');
     ctx.lineWidth=.65;ctx.strokeStyle='#896741';
     for(let i=1;i<13;i++){const x=-3.35+i*6.7/13;ctx.beginPath();ctx.moveTo(...local(x,bridgeDeck,-.93));ctx.lineTo(...local(x,bridgeDeck,.93));ctx.stroke();}
     for(const z of [-.94,.94]){ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...local(-3.4,bridgeDeck+.12,z));ctx.lineTo(...local(3.4,bridgeDeck+.12,z));ctx.stroke();}
     continue;
   }
   if(p.kind==='platform'){slab(1.28,1.28,-1.28,2.12,'#d2a55f');}
   if(p.kind==='ladder'||p.kind==='slide'){
     const path=traversal({...p,x,z,angle:g.rotation.y});
     poly([local(-.55,0,path.low.z-z),local(.55,0,path.low.z-z),local(.55,2.12,-1.25),local(-.55,2.12,-1.25)],p.kind==='slide'?'#8eb092':'#c28c4b','#64573d');
   }
   if(p.kind==='cottage'){slab(2,1.6,-1.6,1.25,'#d8af74');poly([local(-2,1.3,-1.7),local(-2,2.55,0),local(2,2.55,0),local(2,1.3,1.7),local(2,1.3,-1.7)],'#547c9b','#385a77');continue;}
   if(p.kind==='mountain'){
     const a=local(-3.8,0,-1),b=local(-2.3,0,2.8),c=local(2.6,0,2.5),d=local(3.2,0,-1.8),peak=local(-.5,4.4,-.4);
     poly([a,b,peak],'#94a58b','#637863');poly([b,c,peak],'#839778','#617564');poly([c,d,peak],'#637b66','#526e61');
     poly([peak,local(-1.35,3.36,-.53),local(-.96,3.27,.45),local(-.37,3.12,.4),local(.29,3.35,-.68)],'#d6e3c8');
     continue;
   }
   const [px,py]=pt(x,y+.27,z);
   if(['star','trail','hero','rock'].includes(p.kind)){
     ctx.font=p.kind==='hero'?'20px system-ui':'18px system-ui';
     ctx.textAlign='center';ctx.fillText({star:'⭐',terrain:'',trail:'🚩',hero:'🧑',rock:'🪨'}[p.kind],px,py);
   }
 }
 ctx.globalAlpha=1;
}
function resize(){renderer.setSize(holder.clientWidth,holder.clientHeight,false);camera();}
window.addEventListener('resize',resize);resize();setPiece(selected);setTray(null);rebuild();
notify(lightView?'Lightweight view · Build a town or press Play.':persisted?'Your meadow is ready. Pick a piece or press Play.':'Start with an empty meadow. Open Terrain or Constructs.');
let last=performance.now(),hudClock=0;
renderer.setAnimationLoop(now=>{const dt=Math.min(.075,(now-last)/1000);last=now;if(document.hidden)return;labor(dt);dragAcrossMap(dt);
 if(mode==='play'){
   play(dt);hudClock+=dt;
   if(hudClock>.14){
     hudClock=0;const near=nearby();
     const active=!ride&&near?.d<=1.75;
     $('#action').textContent=active?{ladder:'Climb',slide:'Slide',trail:'Light flag'}[near.i.kind]:'Use';
     $('#crosshair').classList.toggle('can-use',active);
   }
 }
 camera(dt);renderer.render(scene,mode==='play'&&first?eyeCam:mapCam);});
