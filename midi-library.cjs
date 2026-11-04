'use strict';
const fs=require('fs'),path=require('path');
function parse(b){
 if(b.length<14||b.toString('ascii',0,4)!=='MThd'||b.readUInt32BE(4)<6)throw Error('Invalid MIDI header');if(b.readUInt16BE(8)>1)throw Error('Only MIDI formats 0 and 1 are supported');
 let p=8+b.readUInt32BE(4),division=b.readUInt16BE(12),tracks=b.readUInt16BE(10);if(!division)throw Error('Invalid MIDI tick division');if(division&32768)throw Error('SMPTE unsupported');
 let notes=[],tempos=[],meters=[],ends=[],names=[];
 for(let tr=0;tr<tracks;tr++){
  if(b.toString('ascii',p,p+4)!=='MTrk')throw Error('missing track');let end=p+8+b.readUInt32BE(p+4);p+=8;if(end>b.length)throw Error('Truncated MIDI track');let tick=0,run=0,active=new Map();
  function vl(){let v=0,c,k=0;do{if(p>=end||++k>4)throw Error('bad VLQ');c=b[p++];v=(v<<7)|(c&127)}while(c&128);return v}
  const close=(key,t)=>{let a=active.get(key);if(!a?.length)return;let n=a.shift();n[2]=Math.max(0,t-n[1]);notes.push(n)};
  while(p<end){tick+=vl();let s=b[p];if(s<128){if(!run)throw Error('running status');s=run}else p++;
   if(s===255){let type=b[p++],l=vl();if(type===81&&l===3)tempos.push([tick,60000000/b.readUIntBE(p,3)]);if(type===88)meters.push([tick,b[p],2**b[p+1]]);if(type===3)names[tr]=b.toString('utf8',p,p+l);p+=l;if(type===47)break;continue}
   if(s===240||s===247){let l=vl();p+=l;run=0;continue}run=s;let type=s>>4,ch=s&15,a=b[p++],v=(type===12||type===13)?0:b[p++];
   if(type===9&&v>0){let key=ch+':'+a;if(!active.has(key))active.set(key,[]);active.get(key).push([a,tick,0,v,tr,ch])}
   if(type===8||(type===9&&v===0))close(ch+':'+a,tick);
  }
  for(const [key,a] of active)while(a.length)close(key,tick);ends.push(tick);p=end;
 }
 notes.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);for(const n of notes){n[1]=+(n[1]/division).toFixed(4);n[2]=+(n[2]/division).toFixed(4)}
 const pitched=notes.filter(n=>n[5]!==9),pc=Array(12).fill(0);pitched.forEach(n=>pc[n[0]%12]+=n[2]);
 const keys=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];let keyHint='—';
 if(new Set(pitched.map(n=>n[0]%12)).size>=4){let fits=[];for(let r=0;r<12;r++)for(const [mode,scale] of [['major',[0,2,4,5,7,9,11]],['minor',[0,2,3,5,7,8,10]]]){let inside=scale.reduce((s,x)=>s+pc[(r+x)%12],0);fits.push({r,mode,score:inside/(pc.reduce((a,b)=>a+b,0)||1)})}fits.sort((a,b)=>b.score-a.score||pc[b.r]-pc[a.r]);keyHint=keys[fits[0].r]+' '+fits[0].mode+'?'}
 tempos.sort((a,b)=>a[0]-b[0]);meters.sort((a,b)=>a[0]-b[0]);let beats=Math.max(...ends,...notes.map(n=>Math.round((n[1]+n[2])*division)))/division;
 return {notes,beats:+beats.toFixed(4),bpm:tempos.length?+tempos[0][1].toFixed(2):null,meter:meters.length?meters[0].slice(1):[4,4],meterExplicit:!!meters.length,keyHint,trackNames:names,tempoChanges:tempos.length};
}
const singleNote={id:'Built-in/Single-note-C3.mid',pack:'Built-in',name:'Single note · C3',notes:[[48,0,4,100,0,0]],beats:4,bpm:128,meter:[4,4],meterExplicit:true,keyHint:'C3 · transpose to change note',trackNames:['Single note'],tempoChanges:0,singleShot:true,builtIn:true};
function loadMidi(root){const patterns=[singleNote];function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.isSymbolicLink())continue;const file=path.join(dir,entry.name);if(entry.isDirectory())walk(file);else if(entry.isFile()&&/\.midi?$/i.test(entry.name)){const id=path.relative(root,file).split(path.sep).join('/');if(id===singleNote.id){console.warn('Reserved built-in MIDI name skipped:',id);continue}try{if(fs.statSync(file).size>16*1048576)throw Error('MIDI exceeds 16 MB');patterns.push({id,name:entry.name,pack:id.includes('/')?id.slice(0,id.indexOf('/')):'My MIDI',...parse(fs.readFileSync(file))})}catch(e){console.warn('Skipped MIDI '+id+': '+e.message)}}}}walk(root);return patterns}
module.exports={parse,loadMidi,singleNote};
