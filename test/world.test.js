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
