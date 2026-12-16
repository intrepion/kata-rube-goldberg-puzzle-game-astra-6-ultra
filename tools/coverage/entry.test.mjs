import assert from 'node:assert/strict';
import {test} from 'node:test';
import {LEVELS} from '../../src/engine.ts';
test('Oddly applies, undoes and simulates an example contraption to a saved completion', async()=>{
 const nodes=new Map(), events={}, frames=[], data=new Map(), timeouts=new Map(), notes=[];
 let timeoutId=0;
 class Audio {
  currentTime=2;destination={};
  async resume(){}
  createOscillator(){
   return {frequency:{},connect(){},start(){notes.push(this.frequency.value);},stop(){}};
  }
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}
 }
 const flushTimers=(delay)=>{for(const [id,[callback,ms]] of timeouts)if(ms===delay){timeouts.delete(id);callback();}};
 const makeTool=tool=>({dataset:{tool},handlers:{},addEventListener(k,f){this.handlers[k]=f;}});
 const ramp=makeTool('ramp'),domino=makeTool('domino'),bumper=makeTool('bumper');
 const get=id=>{
  if(!nodes.has(id))nodes.set(id,{innerHTML:'',handlers:{},attrs:{},
   classList:{add(){},remove(){}},focus(){this.focused=true;},addEventListener(k,f){this.handlers[k]=f;},
   setAttribute(k,v){this.attrs[k]=v;},showModal(){this.open=true;},close(){this.open=false;},getBoundingClientRect(){return {left:20,right:300,top:20,bottom:300};},
  });
  return nodes.get(id);
 };
 const classes=new Set();
 let ghost=null, captured=null;
 const help=get('#help-dialog'), levels=get('#levels-dialog'), closeHelp=get('close-help'), pick=get('pick-first');
 closeHelp.closest=()=>help;pick.dataset={level:'0'};
 const doc={getElementById:get,
  body:{classList:{add(x){classes.add(x);},remove(x){classes.delete(x);}},append(g){ghost=g;}},
  createElement(){return {style:{},remove(){ghost=null;}};},
  querySelector:s=>s==='dialog[open]'?(help.open?help:levels.open?levels:null):s==='#drag-ghost'?ghost:get(s),querySelectorAll:s=>s==='[data-tool]'?[ramp,domino,bumper]:s==='dialog'?[help,levels]:s==='[data-close-dialog]'?[closeHelp]:s==='[data-level]'?[pick]:[],
  documentElement:get('documentElement')};
 doc.documentElement.setPointerCapture=id=>{captured=id;};
 get('#workbench').getBoundingClientRect=()=>({left:20,top:10,right:1020,bottom:610,width:1000,height:600});
 const fake={document:doc,AudioContext:Audio,window:{addEventListener(k,f){events[k]=f;},
  setTimeout(f,delay){const id=++timeoutId;timeouts.set(id,[f,delay]);return id;},
  clearTimeout(id){timeouts.delete(id);}},
  requestAnimationFrame(f){frames.push(f);return 1;},
  localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},
 };
 const savedRamp={id:'restored-ramp',type:'ramp',x:130,y:160,angle:20};
 data.set('oddly-workshop-v1',JSON.stringify({completed:[999,'1'],sound:false,builds:{
   [LEVELS[0].id]:[savedRamp,null,{...savedRamp,id:4},{...savedRamp,id:'bad selector'},
     {...savedRamp,x:180},{...savedRamp,id:'fixed',fixed:true},
     {...savedRamp,id:'unknown',type:'unknown'},{...savedRamp,id:'nan',angle:null},
     {...savedRamp,id:'left',x:-1},{...savedRamp,id:'right',x:1001},
     {...savedRamp,id:'above',y:-1},{...savedRamp,id:'below',y:601}],
 }}));
 const old=Object.fromEntries(Object.keys(fake).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 for(const [k,v] of Object.entries(fake))Object.defineProperty(globalThis,k,{configurable:true,value:v});
 const click=id=>{assert.ok(get('#app').innerHTML.includes('id="'+id+'"'));get(id).handlers.click();};
 const saved=()=>JSON.parse([...data.values()][0]);
 try{
  await import('../../src/main.ts');
  const app=get('#app');
  assert.match(app.innerHTML,/THE DRAWING BOARD/);
  const parts=()=>saved().builds[LEVELS[0].id];
  const key=(key,extra={})=>{
   let prevented=false;
   events.keydown({key,target:{tagName:'DIV',closest:()=>null},preventDefault(){prevented=true;},...extra});
   return prevented;
  };
  assert.match(app.innerHTML,/data-part-id="restored-ramp"/);
  const focused={tagName:'g',closest:()=>({dataset:{partId:'restored-ramp'}})};
  assert.ok(key('ArrowLeft',{target:focused}));
  assert.deepEqual(parts(),[{...savedRamp,x:120}]);
  assert.deepEqual(saved().completed,[]);
  assert.equal(key('Backspace',{target:{tagName:'INPUT'}}),false);
  assert.deepEqual(parts(),[{...savedRamp,x:120}]);
  key('Escape'); assert.equal(key('Backspace'),false);
  click('clear-button');
  const bench={id:'workbench',tagName:'DIV',closest:()=>null};
  ramp.handlers.click({detail:1});
  assert.equal(key('Enter',{target:{tagName:'DIV',id:'elsewhere',closest:()=>null}}),false);
  assert.deepEqual(parts(),[]);
  assert.ok(key('Enter',{target:bench}));
  assert.deepEqual([parts()[0].x,parts()[0].y],[500,300]);
  assert.ok(key('Backspace',{target:{tagName:'g',closest:()=>({dataset:{partId:parts()[0].id}})}}));
  assert.deepEqual(parts(),[]);
  click('help-button'); assert.equal(help.open,true);
  assert.equal(key(' '),false);
  help.handlers.click({target:{},clientX:0,clientY:0}); assert.equal(help.open,true);
  help.handlers.click({target:help,clientX:100,clientY:100}); assert.equal(help.open,true);
  closeHelp.handlers.click(); assert.equal(help.open,false);
  click('levels-button'); assert.equal(levels.open,true);
  levels.handlers.click({target:levels,clientX:100,clientY:310}); assert.equal(levels.open,false);
  const originallyMuted=!app.innerHTML.includes('aria-label="Mute sound"');
  click('sound-button'); assert.equal(saved().sound,originallyMuted); assert.deepEqual(notes,[620]);
  click('sound-button'); assert.equal(saved().sound,!originallyMuted);
  ramp.handlers.click({detail:0});
  assert.equal(parts().length,1);
  const first=parts()[0];
  assert.deepEqual([first.type,first.x,first.y],['ramp',500,300]);
  assert.equal(get('[data-part-id="'+first.id+'"]').focused,true);
  ramp.handlers.click({detail:0});
  assert.equal(parts().length,1);
  assert.ok(key('ArrowRight'));
  assert.ok(key('ArrowUp',{shiftKey:true}));
  assert.deepEqual([parts()[0].x,parts()[0].y],[510,299]);
  assert.ok(key('r'));
  assert.equal(parts()[0].angle,((first.angle+15+540)%360)-180);
  assert.ok(key('r',{shiftKey:true}));
  assert.equal(parts()[0].angle,first.angle);
  click('rotate-right');
  assert.equal(parts()[0].angle,first.angle+15);
  click('rotate-left');
  assert.equal(parts()[0].angle,first.angle);
  assert.ok(key('Delete'));
  assert.deepEqual(parts(),[]);
  assert.ok(key('z',{ctrlKey:true}));
  assert.deepEqual([parts()[0].x,parts()[0].y],[510,299]);
  click('clear-button');
  assert.deepEqual(parts(),[]);
  const pointer=(clientX,clientY,more={})=>({button:0,pointerId:7,clientX,clientY,
   target:{closest:()=>null},preventDefault(){},...more});
  const board=get('#workbench');
  ramp.handlers.pointerdown(pointer(42,42,{button:2}));
  events.pointerup(pointer(42,42));
  assert.doesNotMatch(app.innerHTML,/class="placing"/);
  flushTimers(3200);
  // A plain click selects a part, but does not place it until a board click.
  ramp.handlers.click({detail:1});
  assert.match(app.innerHTML,/class="placing"/);
  ramp.handlers.click({detail:1});
  assert.doesNotMatch(app.innerHTML,/class="placing"/);
  ramp.handlers.click({detail:1});
  board.handlers.pointerdown(pointer(390,250,{button:2}));
  assert.deepEqual(parts(),[]);
  board.handlers.pointerdown(pointer(390,250));
  assert.deepEqual([parts()[0].x,parts()[0].y],[370,240]);
  click('clear-button');
  // A pointer tap switches selection without dragging or creating a part.
  ramp.handlers.pointerdown(pointer(42,42));
  events.pointermove(pointer(45,45));
  assert.equal(ghost,null);
  events.pointerup(pointer(45,45,{pointerId:8}));
  events.pointerup(pointer(45,45));
  assert.match(app.innerHTML,/class="placing"/);
  ramp.handlers.pointerdown(pointer(42,42));
  events.pointerup(pointer(42,42));
  assert.doesNotMatch(app.innerHTML,/class="placing"/);
  // Dropping outside the workbench doesn't add a part or leave a drag ghost.
  ramp.handlers.pointerdown(pointer(42,42));
  events.pointermove(pointer(10,300));
  events.pointermove(pointer(12,350));
  assert.equal(ghost.style.top,'350px');
  events.pointerup(pointer(12,350));
  assert.deepEqual(parts(),[]);
  assert.equal(ghost,null);
  ramp.handlers.click({detail:1}); // suppressed trailing click
  assert.doesNotMatch(app.innerHTML,/class="placing"/);
  ramp.handlers.click({detail:1});
  assert.match(app.innerHTML,/class="placing"/);
  ramp.handlers.click({detail:1});
  ramp.handlers.pointerdown(pointer(0,0));
  assert.equal(captured,7);
  events.pointermove(pointer(400,200,{pointerId:8}));
  assert.equal(ghost,null);
  events.pointermove(pointer(420,210));
  assert.ok(classes.has('dragging-tool'));
  assert.equal(ghost.style.left,'420px');
  events.pointercancel();
  assert.equal(ghost,null);
  assert.equal(classes.has('dragging-tool'),false);
  assert.deepEqual(parts(),[]);
  ramp.handlers.pointerdown(pointer(0,0));
  events.pointermove(pointer(520,290));
  events.pointerup(pointer(520,290));
  assert.deepEqual([parts()[0].x,parts()[0].y],[500,280]);
  assert.equal(ghost,null);
  const selected=parts()[0];
  const onPart={target:{closest:()=>({dataset:{partId:selected.id}})}};
  get('#workbench').handlers.pointerdown(pointer(520,290,onPart));
  events.pointermove(pointer(521,291));
  events.pointerup(pointer(521,291));
  assert.deepEqual([parts()[0].x,parts()[0].y],[500,280],'small pointer jitter is not a drag');
  flushTimers(0);
  get('#workbench').handlers.pointerdown(pointer(520,290,onPart));
  events.pointermove(pointer(550,320));
  const movedTransform=get('[data-part-id="'+selected.id+'"]').attrs.transform;
  const [,tx,ty]=movedTransform.match(/^translate\(([^ ]+) ([^)]+)\)/);
  assert.ok(Math.abs(Number(tx)-530)<1e-8 && Math.abs(Number(ty)-310)<1e-8);
  assert.deepEqual([parts()[0].x,parts()[0].y],[500,280]);
  doc.documentElement.handlers.lostpointercapture();
  assert.match(app.innerHTML,/translate\(500 280\)/);
  get('#workbench').handlers.pointerdown(pointer(520,290,onPart));
  events.pointermove(pointer(545,310));
  events.pointerup(pointer(545,310));
  assert.deepEqual([parts()[0].x,parts()[0].y],[525,300]);
  click('undo-button');
  assert.deepEqual([parts()[0].x,parts()[0].y],[500,280]);
  click('clear-button');
  assert.deepEqual(parts(),[]);
  let time=0;
  const frame=()=>{time+=50;assert.equal(frames.length,1);frames.shift()(time);};
  assert.ok(key(' ',{code:'Space'}));
  assert.match(app.innerHTML,/IN MOTION/);
  assert.equal(key('ArrowLeft',{target:focused}),false,'running locks editing');
  click('help-button'); assert.equal(help.open,true); assert.match(app.innerHTML,/PAUSED/);
  closeHelp.handlers.click(); assert.ok(key(' ',{code:'Space'}));
  frame();frame();
  const beforeHidden=get('#marble').attrs.transform;
  doc.hidden=true;
  frame();frame();
  assert.equal(get('#marble').attrs.transform,beforeHidden);
  doc.hidden=false;
  click('speed-button'); assert.match(app.innerHTML,/Simulation speed 2 times/);
  click('speed-button'); assert.match(app.innerHTML,/Simulation speed 0.5 times/);
  click('speed-button'); assert.match(app.innerHTML,/Simulation speed 1 times/);
  for(let i=0;i<500&&!app.innerHTML.includes('Almost a masterpiece.');i++) frame();
  assert.match(app.innerHTML,/Almost a masterpiece[.]/);
  assert.ok(!app.innerHTML.includes('id="next-level"'));
  assert.deepEqual(saved().completed,[]);
  click('edit-build');
  assert.match(app.innerHTML,/THE DRAWING BOARD/);
  assert.deepEqual(parts(),[]);
  click('hint-button'); assert.match(app.innerHTML,/Try an example arrangement/);
  click('solution-button');
  assert.equal(saved().builds[LEVELS[0].id].length,LEVELS[0].solution.length);
  click('undo-button');
  assert.deepEqual(saved().builds[LEVELS[0].id],[]);
  click('solution-button');
  const design=parts();
  click('play-button');assert.match(app.innerHTML,/IN MOTION/);
  frame();frame();
  click('reset-button');
  assert.match(app.innerHTML,/THE DRAWING BOARD/);
  assert.deepEqual(parts(),design);
  click('play-button');
  frame();frame();
  const position=get('#marble').attrs.transform;
  click('play-button'); assert.match(app.innerHTML,/PAUSED/); frame();
  assert.equal(get('#marble').attrs.transform,position);
  click('play-button');
  for(let i=0;i<500&&!app.innerHTML.includes('MISSION ACCOMPLISHED');i++)frame();
  assert.match(app.innerHTML,/MISSION ACCOMPLISHED/);
  assert.deepEqual(saved().completed,[LEVELS[0].id]);
  assert.match(get('#ball-trail').attrs.d,/^M/);
  click('next-level');
  assert.ok(app.innerHTML.includes(LEVELS[1].title));
  click('levels-button'); assert.match(app.innerHTML,/1 of [0-9]+ puzzles completed/);
  pick.handlers.click(); levels.close();
  assert.ok(app.innerHTML.includes(LEVELS[0].title));
  assert.deepEqual(parts(),design);
  assert.match(app.innerHTML,/Puzzle completed/);
  flushTimers(120);
  click('sound-button');
  click('play-button');
  for(let j=0;j<500&&!app.innerHTML.includes('MISSION ACCOMPLISHED');j++)frame();
  assert.match(app.innerHTML,/MISSION ACCOMPLISHED/);
  flushTimers(120);
  assert.deepEqual(notes.slice(-2),[880,1320],'win plays both notes when sound is on');
  assert.deepEqual(saved().completed,[LEVELS[0].id],'a repeated win does not duplicate the saved level');

  // A complete campaign persists each success once and its final button returns to the chooser.
  for(let i=1;i<LEVELS.length;i++){
   click('levels-button');
   pick.dataset.level=String(i);
   pick.handlers.click(); levels.close();
   assert.ok(app.innerHTML.includes(LEVELS[i].title));
   if(LEVELS[i].inventory.bumper>0){
    bumper.handlers.click({detail:0});
    assert.ok(app.innerHTML.includes('selection-ring" x="-42"'));
    board.handlers.pointerdown(pointer(775,350));
    assert.ok(!app.innerHTML.includes('selection-ring'));
    click('clear-button');
   }
   if(LEVELS[i].inventory.domino>0){
    domino.handlers.click({detail:0});
    assert.match(app.innerHTML,/selection-ring" x="-65"/);
    for(let turn=0;turn<43;turn++) click('rotate-right');
    for(let turn=0;turn<40;turn++) click('undo-button');
    const remainingAngle= saved().builds[LEVELS[i].id][0].angle;
    assert.notEqual(remainingAngle,0,'rotation history is bounded');
    assert.match(app.innerHTML,/id="undo-button"[^>]*disabled/);
   }
   click('hint-button');
   click('solution-button');
   assert.equal(saved().builds[LEVELS[i].id].length,LEVELS[i].solution.length);
   click('play-button');
   for(let j=0;j<550&&!app.innerHTML.includes('MISSION ACCOMPLISHED');j++)frame();
   assert.match(app.innerHTML,/MISSION ACCOMPLISHED/,LEVELS[i].title);
  }
  const all=LEVELS.map(level=>level.id);
  assert.deepEqual(saved().completed,all);
  assert.match(app.innerHTML,/All puzzles/);
  click('next-level');
  assert.equal(levels.open,true);
  assert.ok(app.innerHTML.includes(all.length+' of '+all.length+' puzzles completed'));

 }finally{for(const [k,d] of Object.entries(old))if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
});
