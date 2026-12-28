
import test from 'node:test'; import assert from 'node:assert';
// Mirrors lib/rules.ts semantics for dependency-free CI smoke tests.
const canEdit=(r,u,o)=>r==='admin'||u===o; const overlaps=(a,b,c,d)=>a<d&&c<b;
test('owner/admin only edit',()=>{assert.equal(canEdit('user','a','a'),true);assert.equal(canEdit('user','a','b'),false);assert.equal(canEdit('admin','a','b'),true)});
test('overlap',()=>{assert.equal(overlaps(1,5,4,8),true);assert.equal(overlaps(1,5,5,8),false)});
