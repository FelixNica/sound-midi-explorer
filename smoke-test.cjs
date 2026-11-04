'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert'),net=require('net'),readline=require('readline'),{spawn}=require('child_process');
const {parse,loadMidi}=require('./midi-library.cjs');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-smoke-'));
 let child,adapter,logs='';
 try{
  const sampleRoot=path.join(temp,'samples'),midiRoot=path.join(temp,'midi');fs.mkdirSync(sampleRoot);fs.mkdirSync(midiRoot);
  // A tiny generated format-0 note, not a bundled library asset.
  const track=Buffer.from([0,0x90,48,100,0x83,0x60,0x80,48,0,0,0xff,0x2f,0]);
  const header=Buffer.from('4d546864000000060000000101e04d54726b00000000','hex');header.writeUInt32BE(track.length,18);
  const fixture=Buffer.concat([header,track]);fs.writeFileSync(path.join(midiRoot,'test.mid'),fixture);
  const parsed=parse(fixture);assert.equal(parsed.notes.length,1);assert.equal(parsed.notes[0][0],48);assert.equal(parsed.notes[0][2],1);
  assert.throws(()=>parse(Buffer.from('invalid')));assert.equal(loadMidi(midiRoot).length,2);
  const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
  // Copy only source to a temporary app so test state never touches this app.
  const app=path.join(temp,'app');fs.mkdirSync(app);
  for(const name of ['server.cjs','midi-library.cjs','studio.js','studio.html','studio.css','engine.js','studio-mcp.cjs'])fs.copyFileSync(path.join(__dirname,name),path.join(app,name));
  fs.writeFileSync(path.join(app,'config.json'),JSON.stringify({sampleRoot,midiRoot,port}));
  child=spawn(process.execPath,[path.join(app,'server.cjs')],{env:{...process.env,SAMPLE_ROOT:sampleRoot,MIDI_ROOT:midiRoot,PORT:String(port)},stdio:['ignore','pipe','pipe']});
  for(const stream of [child.stdout,child.stderr])stream.on('data',b=>logs+=b);
  const base='http://127.0.0.1:'+port;let health;
  for(let n=0;n<60;n++){try{const r=await fetch(base+'/api/health');health=await r.json();break}catch{await pause(50)}}
  assert(health,'Server failed to start: '+logs);assert.equal(health.count,0);
  const library=await (await fetch(base+'/api/library')).json();assert.equal(library.files.length,0);assert.equal(library.state.matches.length,0);
  const midi=await (await fetch(base+'/api/midi')).json();assert.equal(midi.length,2);assert(midi[0].singleShot);assert(midi.some(p=>p.id==='test.mid'));
  assert.equal((await fetch(base+'/midi-file?id=test.mid')).status,200);
  for(const name of ['/','/studio.js','/studio.css','/engine.js'])assert.equal((await fetch(base+name)).status,200);
  const html=await (await fetch(base+'/')).text();assert(html.includes('id="single-note"'));assert(!html.includes('id="hear-pattern"'));
  adapter=spawn(process.execPath,[path.join(app,'studio-mcp.cjs')],{env:{...process.env,STUDIO_URL:base},stdio:['pipe','pipe','pipe']});
  let sequence=0;const pending=new Map();readline.createInterface({input:adapter.stdout}).on('line',line=>{const m=JSON.parse(line);const cb=pending.get(m.id);if(cb){pending.delete(m.id);cb(m)}});
  const rpc=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>reject(Error('MCP timeout')),5000);pending.set(id,m=>{clearTimeout(timer);m.error?reject(Error(m.error.message)):resolve(m.result)});adapter.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')});
  const init=await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'portable-smoke-test',version:'1'}});assert(init.capabilities.tools);
  const tools=await rpc('tools/list');assert(tools.tools.some(t=>t.name==='studio_clients'));
  const result=await rpc('tools/call',{name:'studio_clients',arguments:{}});assert.deepEqual(JSON.parse(result.content[0].text).clients,[]);
  console.log('PASS: portable startup; empty audio library; generated MIDI parsing; single note; HTTP assets; MIDI download; MCP initialization, tool listing and client discovery.');
 }finally{
  const children=[adapter,child].filter(Boolean);
  await Promise.all(children.map(p=>new Promise(r=>{if(p.exitCode!==null||p.signalCode)return r();p.once('exit',r);p.kill()})));
  fs.rmSync(temp,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
