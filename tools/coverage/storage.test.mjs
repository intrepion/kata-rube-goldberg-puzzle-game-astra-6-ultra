import assert from 'node:assert/strict';
import test from 'node:test';

test('a broken save recovers to an editable first workshop even if persistence is denied', async () => {
 const app={innerHTML:''};
 const callbacks=new Map();
 globalThis.localStorage={
  getItem(){return '{broken';},
  setItem(){throw new Error('Storage unavailable');},
 };
 globalThis.document={
  body:{classList:{remove(){}}},
  querySelector(selector){
   if(selector==='#app')return app;
   return null;
  },
  querySelectorAll(){return [];},
  getElementById(id){return {addEventListener(event,cb){callbacks.set(id+':'+event,cb);}};},
  documentElement:{addEventListener(){}},
 };
 globalThis.window={addEventListener(){},setTimeout(){return 1;},clearTimeout(){}};
 globalThis.requestAnimationFrame=()=>1;
 await import('../../src/main.ts');
 assert.match(app.innerHTML,/A little momentum/);
 assert.match(app.innerHTML,/THE DRAWING BOARD/);
 callbacks.get('undo-button:click')();
 callbacks.get('rotate-left:click')();
 callbacks.get('remove-part:click')();
 callbacks.get('reset-button:click')();
 callbacks.get('hint-button:click')();
 callbacks.get('solution-button:click')();
 assert.match(app.innerHTML,/data-part-id="example-1-0"/);
 callbacks.get('play-button:click')();
 assert.match(app.innerHTML,/IN MOTION/);
 callbacks.get('clear-button:click')();
 callbacks.get('solution-button:click')();
 callbacks.get('rotate-right:click')();
 assert.match(app.innerHTML,/data-part-id="example-1-0"/);
});
