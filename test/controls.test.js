import test from 'node:test';
import assert from 'node:assert/strict';
import {bindFloatingJoystick,bindLookGesture,eyeDirection,firstPersonStep,followHeight,followWeight,movement,turnLook} from '../src/controls.js';

function touchRig(){
 const listeners={},captures=new Set(),knob={style:{}};
 const joystick={style:{},querySelector:()=>knob,getBoundingClientRect:()=>({width:100})};
 const world={addEventListener:(name,cb)=>(listeners[name]??=[]).push(cb),
   getBoundingClientRect:()=>({left:0,top:0,width:400,bottom:800}),
   hasPointerCapture:id=>captures.has(id),
   setPointerCapture:id=>captures.add(id),
   releasePointerCapture:id=>captures.delete(id)};
 const fire=(type,id,x,y,pointerType='touch')=>{
   const event={pointerId:id,clientX:x,clientY:y,button:0,pointerType,preventDefault(){}};
   for(const f of listeners[type]??[])f(event);
 };
 return {joystick,world,captures,fire};
}
test('match the screen-relative analogue movement and GameOn follow framing',()=>{
 assert.deepEqual(movement(.4,-.2),{x:.4,z:-.2});
 const diagonal=movement(1,-1);assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.z)-1)<1e-9);
 assert.deepEqual([followHeight(.5),followHeight(1.1),followHeight(1.7)],[31,33,37]);
 assert.ok(followWeight(.016,false)<1);assert.equal(followWeight(.016,true),1);
});
test('a floating left stick and a right look swipe operate independently',()=>{
 const r=touchRig(),angles=[];
 const stick=bindFloatingJoystick({...r,canStart:()=>true});
 bindLookGesture({...r,canStart:()=>true,isLocked:()=>false,onLook:(...d)=>angles.push(d),onClick(){}});
 r.fire('pointerdown',1,66,640);r.fire('pointerdown',2,355,330);
 r.fire('pointermove',1,66,617);r.fire('pointermove',2,375,308);
 assert.equal(r.joystick.style.left,'66px');assert.ok(Math.abs(stick.vector.z+23/31)<1e-9);
 assert.deepEqual(angles,[[20,-22,true]]);
 r.fire('pointerup',2,375,308);assert.ok(stick.vector.z<0);assert.ok(r.captures.has(1));
 r.fire('pointercancel',1,66,617);assert.equal(stick.vector.z,0);assert.equal(r.joystick.style.left,'');assert.equal(r.captures.size,0);
});
test('mouse clicks request capture, mouse drags look without it, and touch never locks',()=>{
 const r=touchRig(),calls=[];
 bindLookGesture({...r,canStart:()=>true,isLocked:()=>false,onLook:(...d)=>calls.push(d),onClick:()=>calls.push('lock')});
 r.fire('pointerdown',1,300,40,'mouse');r.fire('pointerup',1,300,40,'mouse');
 r.fire('pointerdown',2,300,40,'mouse');r.fire('pointermove',2,314,45,'mouse');r.fire('pointerup',2,314,45,'mouse');
 r.fire('pointerdown',3,302,40);r.fire('pointerup',3,302,40);
 assert.deepEqual(calls,['lock',[14,5,false]]);
});
test('look up/down clamps comfortably, while forward and strafe follow heading',()=>{
 const {yaw,pitch}=turnLook(0,0,100,-10000,true),dir=eyeDirection(yaw,pitch);
 assert.ok(yaw>0&&pitch>0&&pitch<Math.PI/2&&dir.y>.95);
 const forward=firstPersonStep(0,-1,yaw),right=firstPersonStep(1,0,yaw);
 assert.ok(forward.x>0&&forward.z<0);
 assert.ok(Math.abs(forward.x*right.x+forward.z*right.z)<1e-9);
 assert.equal(Math.hypot(forward.x,forward.z),1);
});
