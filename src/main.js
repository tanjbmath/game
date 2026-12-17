import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './ui.css';
import {decode,fresh,kit,limits,moveGroup,rotated,snap,storageKey,surprise,tau,traversal} from './world.js';

const $=s=>document.querySelector(s), note=t=>$('#notice').textContent=t;
const holder=$('#world'),scene=new T.Scene();
scene.background=new T.Color('#c9e2ce');scene.fog=new T.Fog('#c9e2ce',55,105);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true});}catch{note('This preview needs a browser with WebGL.');throw new Error('WebGL unavailable');}
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;holder.appendChild(renderer.domElement);
const mapCam=new T.OrthographicCamera(),eyeCam=new T.PerspectiveCamera(68,1,.08,110);
const world=new T.Group(),crewLayer=new T.Group();scene.add(world,crewLayer);
scene.add(new T.HemisphereLight('#fff5d0','#779266',2.1));
const keyLight=new T.DirectionalLight('#fff2d3',2.4);keyLight.position.set(-6,15,8);scene.add(keyLight);
const box=(w,h,d,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.93}));m.userData.generated=true;return m;};
const turf=box(74,.15,74,'#91b96d');turf.position.y=-.15;scene.add(turf);
const mat=new T.MeshStandardMaterial({color:'#a8c679',roughness:1});
const patch=new T.InstancedMesh(new T.CircleGeometry(1,6),mat,170),temp=new T.Object3D();scene.add(patch);
for(let i=0;i<170;i++){
  temp.position.set(Math.sin(i*38.2)*36,-.069,Math.sin(i*64.18)*36);temp.rotation.x=-Math.PI/2;
  temp.scale.setScalar(.16+((i*13)%23)/17);temp.updateMatrix();patch.setMatrixAt(i,temp.matrix);
}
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
const hero=person();hero.g.position.set(0,0,11);scene.add(hero.g);
function add(g,w,h,d,c,x,y,z){const m=box(w,h,d,c);m.position.set(x,y,z);g.add(m);return m;}
function visual(kind){
 if(kind==='cottage')return model('cottageBlue',4.4);
 if(kind==='mountain')return model('mountain',8);
 if(kind==='rock')return model('rock',1.45);
 if(kind==='bridge'){const b=model('bridge',6.3);b.rotation.y=Math.PI/3;const d=new T.Box3().setFromObject(b).getSize(new T.Vector3());const g=new T.Group();g.add(b);g.scale.set(6.75/d.x,.81/d.y,2.05/d.z);return g;}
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
       const x=Math.sin(z*.66)*.28+(side?-1:1)*width*Math.sqrt(Math.max(.06,1-(z/end)**6));
       if(!side&&!i)sh.moveTo(x,z);else sh.lineTo(x,z);
     }
     sh.closePath();const m=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.78}));
     m.rotation.x=Math.PI/2;m.position.y=y;m.userData.generated=true;g.add(m);
   }
   ribbon(2.94,7.2,.025,'#c1ae73');ribbon(2.68,6.9,.034,'#4d9aab');
   for(let i=0;i<10;i++)add(g,.08,.015,.52,'#88c4bd',Math.sin(i*13)*1.8,.041,(i-4.5)*1.2);
 }
 if(kind==='trail'){add(g,.11,1.64,.11,wood,0,.82,0);add(g,.78,.43,.085,'#ffe17b',.36,1.35,0);}
 return g;
}
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),center=new T.Vector3();
let state=fresh(),plan=null,mode='build',selected='cottage',pieceId=null,move=false,snapping=true,angle=0,first=false,yaw=0,zoom=innerWidth<600?48:30;
let ride=null,flags=new Set(),ridetime=null;
function resetPlay(){ride=null;flags.clear();ridetime=null;hero.g.position.set(0,0,11);}
const history=[],jobs=new Map(),rendered=new Map();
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
 for(const p of active){
   const g=visual(p.kind);g.position.set(p.x,0,p.z);g.rotation.y=p.angle;g.userData.id=p.id;
   if(plan){
     g.traverse(o=>{if(o.isMesh){if(!o.userData.generated)o.material=o.material.clone();o.userData.previewMaterial=true;o.material.transparent=true;o.material.opacity=.49;}});
   }
   g.visible=Boolean(plan||p.built);world.add(g);rendered.set(p.id,{g});
 }
 for(const j of jobs.values()){j.marker.visible=!plan;j.worker.g.visible=!plan;}
 camera();
}
const checkpoint=()=>{history.push(JSON.stringify(state));if(history.length>25)history.shift();};
function notify(t){note(t);}
function camera(){
 const pos=hero.g.position,w=holder.clientWidth,h=holder.clientHeight,a=w/Math.max(1,h);
 const v=mode==='play'?pos:center,x=v.x,z=v.z;
 mapCam.left=-zoom*a/2;mapCam.right=zoom*a/2;mapCam.top=zoom/2;mapCam.bottom=-zoom/2;mapCam.near=.1;mapCam.far=145;
 mapCam.position.set(x+27,33,z+32);mapCam.lookAt(x,0,z);mapCam.updateProjectionMatrix();
 eyeCam.aspect=a;eyeCam.updateProjectionMatrix();
 eyeCam.position.set(pos.x,pos.y+1.4,pos.z);eyeCam.lookAt(pos.x+Math.sin(yaw)*9,pos.y+.9,pos.z-Math.cos(yaw)*9);
 hero.g.visible=mode!=='play'||!first;
}
function setMode(next){
 if(plan){notify('Confirm or cancel the town plan first.');return;}
 mode=next;$('#editor').hidden=next!=='build';$('#playControls').hidden=next!=='play';$('#view').hidden=next!=='play';
 for(const k of ['build','play'])$('#'+k).setAttribute('aria-pressed',String(next===k));
 if(next==='play')notify('Walk with the arrows or WASD. Get close to a ladder, slide, or flag and press Use.');
 else notify('Pick a piece, then tap the ground. Drag to pan; scroll or +/- to zoom.');
 camera();
}
function setPlan(v){if(v){center.set(0,0,0);zoom=Math.max(zoom,Math.min(65,25*holder.clientHeight/holder.clientWidth));}plan=v;$('#approve').hidden=!v;$('#cancelPlan').hidden=!v;rebuild();}
function setPiece(k){
 selected=k;pieceId=null;move=false;$('#attach').hidden=true;$('#move').textContent='Move';
 document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===k)));
}
for(const [kind,v] of Object.entries(kit)){
 const b=document.createElement('button');b.dataset.kind=kind;b.textContent=v.label;b.onclick=()=>{setPiece(kind);notify('Tap the meadow to place '+v.label.toLowerCase()+'.');};$('#kit').append(b);
}
function nextId(){return Math.max(0,...state.pieces.map(p=>p.id))+1;}
const bounded=v=>T.MathUtils.clamp(v,-limits.edge,limits.edge);
function commitAt(p){
 if(plan)return;
 if(move&&!pieceId){
   const picks=[...rendered.entries()].filter(([,v])=>v.g.visible).map(([,v])=>v.g);
   const hit=ray.intersectObjects(picks,true)[0];let g=hit?.object;
   while(g&&!g.userData.id)g=g.parent;
   if(g?.userData.id){
     pieceId=g.userData.id;
     const spec=state.pieces.find(x=>x.id===pieceId);
     $('#attach').hidden=!spec.attached;notify('Selected '+kit[spec.kind].label+'. Tap its new position or rotate it.');
   }else notify('Tap the piece you want to move.');
   return;
 }
 if(pieceId&&move){
   const item=state.pieces.find(s=>s.id===pieceId);if(!item?.built)return;
   const attached=snap({...item,x:bounded(p.x),z:bounded(p.z)},state.pieces,snapping);
   checkpoint();state.pieces=moveGroup(state.pieces,item.id,attached);save();rebuild();
   $('#attach').hidden=!attached.attached;notify(kit[item.kind].label+' moved'+(attached.attached?' and snapped.':'.'));return;
 }
 if(state.pieces.length>=limits.pieces){notify('This playtest allows 100 pieces per map.');return;}
 const item=snap({id:nextId(),kind:selected,x:bounded(p.x),z:bounded(p.z),angle,built:false,attached:null},state.pieces,snapping);
 if(state.pieces.some(q=>Math.hypot(q.x-item.x,q.z-item.z)<.55&&!(new Set([q.kind,item.kind]).size===2&&[q.kind,item.kind].every(k=>k==='bridge'||k==='river')))){notify('That spot is already occupied.');return;}
 checkpoint();state.pieces.push(item);save();rebuild();
 notify(kit[selected].label+(item.attached?' snapped to a platform.':' planned. The crew is on its way.'));
}
$('#build').onclick=()=>setMode('build');$('#play').onclick=()=>setMode('play');
$('#view').onclick=()=>{first=!first;$('#view').textContent=first?'Overhead':'First person';camera();};
$('#move').onclick=()=>{if(plan)return;move=!move;pieceId=null;$('#attach').hidden=true;$('#move').textContent=move?'Cancel move':'Move';notify(move?'Tap a finished piece to select it.':'Tap the ground to place a new piece.');};
$('#attach').onclick=()=>{const item=state.pieces.find(p=>p.id===pieceId);if(!item?.attached)return;checkpoint();item.attached=null;save();$('#attach').hidden=true;notify('Piece detached. Tap to move it.');};
$('#rotate').onclick=()=>{
 if(!pieceId){angle=(angle+Math.PI/4)%tau;notify('Next piece rotated '+Math.round(angle*180/Math.PI)+'°.');return;}
 const p=state.pieces.find(p=>p.id===pieceId);if(!p?.built||p.attached){notify('Detach that piece before rotating it on its own.');return;}
 const turn={...p,angle:(p.angle+Math.PI/4)%tau};
 checkpoint();state.pieces=moveGroup(state.pieces,p.id,turn);save();rebuild();
};
$('#snap').onclick=()=>{snapping=!snapping;$('#snap').setAttribute('aria-pressed',String(snapping));$('#snap').textContent=snapping?'Snap on':'Snap off';};
$('#undo').onclick=()=>{if(plan||!history.length)return;clearJobs();state=decode(history.pop());setPiece(selected);save();rebuild();notify('Last edit undone.');};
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

let pointer=null;
holder.addEventListener('pointerdown',e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};holder.setPointerCapture(e.pointerId);});
holder.addEventListener('pointermove',e=>{
 if(pointer?.id!==e.pointerId)return;
 const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;
 if(mode==='play'&&first){yaw-=dx*.012;return;}
 if(mode!=='build'||Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy)<6)return;
 const v=rotated(-dx*zoom/holder.clientHeight,-dy*zoom/holder.clientHeight,.68);center.x=bounded(center.x+v.x);center.z=bounded(center.z+v.z);camera();
});
holder.addEventListener('pointerup',e=>{
 if(pointer?.id!==e.pointerId)return;const d=Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy);pointer=null;
 if(mode!=='build'||d>=6)return;
 const b=holder.getBoundingClientRect(),point=new T.Vector3();
 ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),mapCam);
 if(ray.ray.intersectPlane(plane,point))commitAt(point);
});
holder.addEventListener('pointercancel',()=>{pointer=null;});
function changeZoom(delta){zoom=T.MathUtils.clamp(zoom+delta,12,65);camera();}
holder.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY*.035);},{passive:false});
const keys=new Set(),keyboard={w:'up',a:'left',s:'down',d:'right',ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'};
window.addEventListener('keydown',e=>{if(e.key==='e'&&!e.repeat&&mode==='play')use();if(e.key==='+'||e.key==='=')changeZoom(-3);if(e.key==='-')changeZoom(3);if(mode==='play'&&keyboard[e.key]){e.preventDefault();keys.add(keyboard[e.key]);}});
window.addEventListener('keyup',e=>keys.delete(keyboard[e.key]));window.addEventListener('blur',()=>keys.clear());
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key);
 b.onclick=e=>{if(e.detail===0){keys.add(b.dataset.key);setTimeout(()=>keys.delete(b.dataset.key),210);}};
});
function use(){
 if(ride)return;
 const p=hero.g.position;
 const item=state.pieces.filter(i=>i.built&&['ladder','slide','trail'].includes(i.kind))
 .map(i=>{
   const path=i.kind==='trail'?null:traversal(i),start=path?(i.kind==='slide'?path.high:path.low):{x:i.x,z:i.z,y:0};
   return {i,path,d:Math.hypot(start.x-p.x,start.z-p.z,(start.y-p.y)*1.3)};
 }).sort((a,b)=>a.d-b.d)[0];
 if(!item||item.d>1.75){notify('Get closer to a ladder, the top of a slide, or a trail flag.');return;}
 const {i,path}=item;
 if(i.kind==='trail'){
   const total=state.pieces.filter(x=>x.kind==='trail'&&x.built).length;
   if(flags.size===total){flags.clear();ridetime=null;}
   if(flags.has(i.id)){notify('This flag is already lit.');return;}
   ridetime??=performance.now();flags.add(i.id);
   notify(flags.size===total?'Trail complete! '+((performance.now()-ridetime)/1000).toFixed(1)+' seconds.':`Lantern Trail · ${flags.size}/${total} flags`);
   return;
 }
 ride={p:path,slide:i.kind==='slide',time:0,duration:i.kind==='slide'?.85:1.25};notify(i.kind==='slide'?'Wheee!':'Climbing…');
}
$('#action').onclick=use;
function blocked(x,z){
 let water=false,bridge=false;
 for(const p of state.pieces)if(p.built){
   const v=rotated(x-p.x,z-p.z,-p.angle);
   if(p.kind==='river'&&Math.abs(v.z)<6.9&&Math.abs(v.x-Math.sin(v.z*.66)*.28)<2.68*Math.sqrt(Math.max(.06,1-(v.z/6.9)**6)))water=true;
   if(p.kind==='bridge'&&Math.abs(v.x)<3.4&&Math.abs(v.z)<.84)bridge=true;
   if(['cottage','mountain','rock'].includes(p.kind)&&Math.hypot(v.x,v.z)<kit[p.kind].radius*.86)return true;
 }
 return water&&!bridge;
}
function play(dt){
 const p=hero.g.position;
 if(ride){
   ride.time+=dt;const t=Math.min(1,ride.time/ride.duration),u=ride.slide?t*t:t;
   const a=ride.slide?ride.p.high:ride.p.low,b=ride.slide?ride.p.low:ride.p.high;
   p.set(T.MathUtils.lerp(a.x,b.x,u),T.MathUtils.lerp(a.y,b.y,u),T.MathUtils.lerp(a.z,b.z,u));hero.tick(dt,'idle');
   if(t===1)ride=null;return;
 }
 const dx=+keys.has('right')-+keys.has('left'),dz=+keys.has('down')-+keys.has('up');
 if(!dx&&!dz){hero.tick(dt,'idle');return;}
 const v=rotated(dx/Math.hypot(dx,dz),dz/Math.hypot(dx,dz),first?-yaw:.68);
 const x=bounded(p.x+v.x*dt*4.15),z=bounded(p.z+v.z*dt*4.15);
 if(!blocked(x,p.z))p.x=x;if(!blocked(p.x,z))p.z=z;
 if(p.y>0&&!state.pieces.some(o=>o.built&&o.kind==='platform'&&Math.hypot(p.x-o.x,p.z-o.z)<1.67))p.y=0;
 hero.g.rotation.y=Math.atan2(v.x,v.z);hero.tick(dt,'walk');
}
function labor(dt){
 if(plan)return;
 const queue=state.pieces.filter(p=>!p.built&&!jobs.has(p.id));
 for(const p of queue.slice(0,Math.max(0,3-jobs.size))){
   const worker=person(),marker=stage(p.kind);marker.position.set(p.x,0,p.z);marker.visible=false;
   crewLayer.add(worker.g,marker);jobs.set(p.id,{worker,marker,t:0});
 }
 for(const [id,j] of jobs){
   const p=state.pieces.find(p=>p.id===id);if(!p)continue;
   const shown=rendered.get(id)?.g,total=kit[p.kind].seconds;j.t+=dt;
   const t=j.t/total,walk=t<.22,f=Math.min(t/.22,1),work=Math.max(0,(t-.22)/.78);
   const wiggle=walk?0:Math.sin(j.t*5)*.17;
   j.worker.g.position.set(p.x+(1-f)*3+1.2+wiggle,0,p.z+(1-f)*3+.75);
   j.worker.g.rotation.y=walk?-2.1:-1.55;j.worker.tick(dt,walk?'walk':'work');
   j.marker.visible=!walk;
   if(shown&&p.kind!=='cottage'&&work>.16){
     shown.visible=true;shown.scale.set(1,Math.max(.04,work),1);
     if(p.kind==='river')shown.scale.z=Math.max(.06,work);
     if(p.kind==='mountain')j.marker.position.y=.38*Math.sin(j.t*8)**2;
   }
   if(t>=1){
     p.built=true;if(shown){shown.visible=true;shown.scale.setScalar(1);}
     remove(j.worker.g);remove(j.marker);jobs.delete(id);save();
   }
 }
}
function resize(){renderer.setSize(holder.clientWidth,holder.clientHeight,false);camera();}
window.addEventListener('resize',resize);resize();setPiece(selected);rebuild();
notify(persisted?'Your meadow is ready. Pick a piece or press Play.':'Start with an empty meadow. Choose a piece or tap Surprise Me.');
let last=performance.now();
renderer.setAnimationLoop(now=>{const dt=Math.min(.075,(now-last)/1000);last=now;if(document.hidden)return;labor(dt);if(mode==='play')play(dt);camera();renderer.render(scene,mode==='play'&&first?eyeCam:mapCam);});
