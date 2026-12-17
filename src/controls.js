// Screen axes: right (+x) and down (+z). Match GameOn's analogue joystick;
// preserve gentle input, and cap diagonals so they are never faster.
export function movement(x,z) {
 const magnitude=Math.max(1,Math.hypot(x,z));
 return {x:x/magnitude,z:z/magnitude};
}

export function bindFloatingJoystick({world,joystick,canStart}) {
 const knob=joystick.querySelector('i'),vector={x:0,z:0};
 let active=null;
 function release(e) {
   if(e&&e.pointerId!==active?.id)return;
   const held=active;active=null;vector.x=vector.z=0;
   for(const k of ['left','top','bottom','transform'])joystick.style[k]='';
   knob.style.transform='';
   if(held&&world.hasPointerCapture(held.id))world.releasePointerCapture(held.id);
 }
 world.addEventListener('pointerdown',e=>{
   if(active||!canStart()||e.button!==0)return;
   const rect=world.getBoundingClientRect();
   if(e.clientX<rect.left||e.clientX>=rect.left+rect.width/2||e.clientY<rect.top||e.clientY>=rect.bottom)return;
   const radius=joystick.getBoundingClientRect().width*.31;
   if(!(radius>0))return;
   e.preventDefault();active={id:e.pointerId,x:e.clientX,y:e.clientY,radius};
   joystick.style.left=(e.clientX-rect.left)+'px';joystick.style.top=(e.clientY-rect.top)+'px';
   joystick.style.bottom='auto';joystick.style.transform='translate(-50%,-50%)';
   world.setPointerCapture(e.pointerId);
 });
 world.addEventListener('pointermove',e=>{
   if(active?.id!==e.pointerId)return;
   if(!canStart()){release();return;}
   const {x,z}=movement((e.clientX-active.x)/active.radius,(e.clientY-active.y)/active.radius);
   vector.x=x;vector.z=z;
   knob.style.transform=`translate(${x*active.radius}px,${z*active.radius}px)`;
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(type,release);
 return {vector,release};
}

export function turnLook(yaw,pitch,dx,dy,touch) {
 const rate=touch?.007:.0037, limit=Math.PI*.465;
 return {yaw:Math.atan2(Math.sin(yaw+dx*rate),Math.cos(yaw+dx*rate)),
   pitch:Math.min(limit,Math.max(-limit,pitch-dy*rate))};
}
export function eyeDirection(yaw,pitch) {
 const cos=Math.cos(pitch);
 return {x:Math.sin(yaw)*cos,y:Math.sin(pitch),z:-Math.cos(yaw)*cos};
}
// Strafe and walk on the ground; looking vertically never slows walking.
export function firstPersonStep(x,z,yaw) {
 return {x:x*Math.cos(yaw)-z*Math.sin(yaw),z:x*Math.sin(yaw)+z*Math.cos(yaw)};
}
export const followHeight=aspect=>aspect<.9?31:aspect<1.4?33:37;
export const followWeight=(dt,reduced)=>reduced||!dt?1:1-Math.exp(-dt*9);

// First person uses a distinct pointer in the right half; ending either thumb
// must not release the other one. A mouse click can opt into pointer lock.
export function bindLookGesture({world,canStart,isLocked,onLook,onClick}) {
 let active=null;
 function release(e){
   if(e&&e.pointerId!==active?.id)return;
   const held=active;active=null;
   if(held&&world.hasPointerCapture(held.id))world.releasePointerCapture(held.id);
 }
 world.addEventListener('pointerdown',e=>{
   if(active||!canStart()||e.button!==0||isLocked())return;
   const r=world.getBoundingClientRect();
   if(e.clientX<r.left+r.width/2||e.clientX>=r.left+r.width||e.clientY<r.top||e.clientY>=r.bottom)return;
   active={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse',moved:false};
   world.setPointerCapture(e.pointerId);
 });
 world.addEventListener('pointermove',e=>{
   if(active?.id!==e.pointerId||isLocked())return;
   if(!canStart()){release(e);return;}
   const dx=e.clientX-active.x,dy=e.clientY-active.y;
   active.x=e.clientX;active.y=e.clientY;
   active.moved ||= Math.abs(dx)+Math.abs(dy)>1;
   onLook(dx,dy,active.touch);
 });
 world.addEventListener('pointerup',e=>{
   if(active?.id!==e.pointerId)return;
   const click=!active.touch&&!active.moved&&canStart();
   release(e);
   if(click)onClick();
 });
 for(const type of ['pointercancel','lostpointercapture'])world.addEventListener(type,release);
 return {release};
}
