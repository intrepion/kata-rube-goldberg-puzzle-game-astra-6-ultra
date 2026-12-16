import test from 'node:test';
import assert from 'node:assert/strict';
import { partArt, startArt, toolIcon } from '../../src/art.ts';

test('starter art and compact parts preserve their silhouettes without fine details', () => {
 for (const [part, detail] of [['ramp','M-53 2h3'],['bumper','m-21 0-3'],['domino','M-2-16v10']]) {
   assert.ok(partArt(part).includes(detail));
   const compact=partArt(part,{small:true});
   assert.ok(compact.includes('<rect') || compact.includes('<circle'));
   assert.ok(!compact.includes(detail));
 }
 assert.match(startArt(), /<g.*stroke=/);
 assert.equal(toolIcon('unknown-icon'),toolIcon('sparkles'));
});
