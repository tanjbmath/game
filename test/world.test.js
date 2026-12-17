import test from 'node:test';
import assert from 'node:assert/strict';
import {decode,moveGroup,snap,surprise,traversal,rotated} from '../src/world.js';
const deck={id:1,kind:'platform',x:0,z:0,angle:0,built:true};
const ladder={id:2,kind:'ladder',x:0.1,z:1.5,angle:1,built:true};
test('a ladder snaps to the nearest matching port; disabled snapping preserves position',()=>{
 const joint=snap(ladder,[deck]);assert.equal(joint.attached,1);assert.equal(joint.z,1.64);assert.equal(joint.angle,0);
 assert.equal(snap(ladder,[deck],false).z,1.5);assert.equal(snap({...ladder,x:8},[deck]).attached,null);
});
test('a platform rotation moves its attached pieces while preserving traversal height',()=>{
 const bar=snap(ladder,[deck]), out=moveGroup([deck,bar],1,{x:2,z:3,angle:Math.PI/2});
 assert.ok(Math.abs(out[1].x-3.64)<1e-9);assert.equal(out[1].z,3);assert.equal(traversal(out[1]).high.y,2.12);
 assert.equal(moveGroup([deck,bar],1,{x:24,z:24,angle:Math.PI/2})[0],deck);
});
test('a taken platform port cannot accept another construct',()=>{
 const joint=snap(ladder,[deck]);assert.equal(snap({...ladder,id:3},[deck,joint]).attached,null);
});
test('layouts are deterministic, varied, bounded, and keep valid attachments',()=>{
 for(let i=1;i<200;i++){
  const s=surprise(9387*i);assert.deepEqual(decode(JSON.stringify(s)),s);assert.ok(s.pieces.find(p=>p.kind==='river'));assert.equal(s.pieces.filter(p=>p.attached===6).length,2);
 }
 assert.notDeepEqual(surprise(5),surprise(6));assert.deepEqual(surprise(7),surprise(7));
});
test('rejects broken attachment, unapproved asset, non-finite coordinate and oversize inputs',()=>{
 for(const item of [{...ladder,attached:3},{...ladder,kind:'__proto__'},{...ladder,x:Infinity}])
  assert.throws(()=>decode(JSON.stringify({format:1,pieces:[item]})));
 assert.throws(()=>decode(' '.repeat(40001)));
 assert.throws(()=>decode(JSON.stringify({format:1,pieces:[deck,deck]})));
});

import {bridgeDeck,fit,groundAt,isWater,removePiece,trailKey,waterLevel} from '../src/world.js';
const river={id:10,kind:'river',x:0,z:0,angle:0,built:true};
const bridge={id:11,kind:'bridge',x:0,z:0,angle:0,built:true};
test('bridge seats lower over a river while leaving its deck high enough to cross',()=>{
 const dry=fit(bridge,[]),wet=fit(bridge,[river]);
 assert.ok(wet.y<dry.y);
 assert.ok(wet.y+bridgeDeck>waterLevel);
 assert.ok(wet.feet.every(post=>post.y<-.2));
 assert.ok(Math.abs(groundAt(-3.3,0,[river]))<1e-9);
 assert.ok(isWater(0,0,river));
 assert.equal(isWater(3.3,0,river),false);
});
test('bridge and terrain fitting also work when dragged and rotated together',()=>{
 const moved={...river,x:8,z:-7,angle:Math.PI/2};
 const across={...bridge,x:8,z:-7,angle:Math.PI/2};
 assert.ok(fit(across,[moved]).y<fit(across,[]).y);
 assert.ok(fit(across,[river]).y===fit(across,[]).y);
 const onHill=fit(across,[moved],(_,z)=>z<-7?2.3:.9);
 assert.ok(onHill.y+bridgeDeck>2.3);
 assert.equal(onHill.feet.length,4);
});
test('removing a platform detaches its pieces without deleting them or corrupting saves',()=>{
 const joint=snap(ladder,[deck]);const detached=removePiece([deck,joint],1);
 assert.deepEqual(detached,[{...joint,attached:null}]);
 assert.deepEqual(decode(JSON.stringify({format:1,pieces:detached})).pieces,detached);
 assert.equal(joint.attached,1);
});
test('Lantern Trail records belong to the route, not the piece IDs or array order',()=>{
 const flags=[{...deck,kind:'trail'},{...ladder,kind:'trail'}];
 assert.equal(trailKey(flags),trailKey([{...flags[1],id:99},flags[0]]));
 assert.notEqual(trailKey(flags),trailKey([{...flags[0],x:3},flags[1]]));
 assert.equal(trailKey([{...flags[0],built:false}]),'');
});
