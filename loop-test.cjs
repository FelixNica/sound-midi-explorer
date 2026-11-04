'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
let schedule;
const sandbox={module:{exports:{}},setInterval:fn=>(schedule=fn,1),clearInterval(){}};
vm.runInNewContext(fs.readFileSync(__dirname+'/engine.js','utf8'),sandbox);
const E=sandbox.module.exports;
const pattern={beats:16.0104,meter:[4,4],notes:[[36,0,.5,100,0,0],[41,15.5,.5104,100,0,0]]};
const settings={mode:'pattern',bpm:99,part:'0:0',transpose:0,root:'48',pitch:true,gate:true,loop:true,autoBrowse:'off',volume:.35};
const p=E.plan(pattern,settings);
assert.equal(p.beats,16);assert(Math.abs(p.duration-16*60/99)<1e-10);
assert.equal(p.events[1].duration,.5104*60/99,'Preserve the release tail across the loop boundary');
assert.equal(E.plan({...pattern,beats:16.1,notes:[[36,0,16.1,100,0,0]]},settings).beats,20,'Keep meaningful overruns');
assert.equal(E.plan({...pattern,notes:[...pattern.notes,[36,16.005,.005,100,0,0]]},settings).beats,20,'Do not omit a next-bar onset');
assert.equal(E.plan({...pattern,beats:16,notes:[[36,0,1,100,0,0]]},settings).beats,16,'Keep intentional rest inside the loop');
assert.equal(E.plan({beats:6.01,meter:[3,4],notes:[[36,0,1,100,0,0],[36,5.5,.51,100,0,0]]},settings).beats,6,'Respect meter');
async function main(){
 const starts=[],gain={setValueAtTime(){},linearRampToValueAtTime(){}};
 const ctx={currentTime:0,createGain:()=>({gain,connect(){},disconnect(){}}),createBufferSource:()=>({playbackRate:{value:1},connect(){},disconnect(){},start(when){starts.push(when)},stop(){}})};
 const engine=new E.Engine();engine.ctx=ctx;engine.master={gain:{value:1}};engine.context=async()=>ctx;engine.decode=async()=>({buffer:{duration:4},pitch:null});
 await engine.start(pattern,settings,{id:'generated-test'},()=>assert.fail('Loop stopped unexpectedly'));
 for(let step=1;step<=Math.ceil((p.duration*3+.2)/.025);step++){ctx.currentTime=step*.025;schedule()}
 const downbeats=starts.filter((_,i)=>i%2===0);
 assert.equal(downbeats.length,4);
 for(let i=1;i<downbeats.length;i++)assert(Math.abs(downbeats[i]-downbeats[i-1]-p.duration)<1e-9,'Loop boundary must remain gapless and drift-free');
 assert.equal(engine.metrics.late,0);engine.stop();
 console.log('PASS: tiny tail overrun, meaningful extensions, next-bar notes, rests, meter, preserved release tails and four drift-free loop downbeats at 99 BPM.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
