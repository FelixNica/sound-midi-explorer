// Dependency-free MCP stdio adapter for the studio's local Chrome control bridge.
const readline=require('readline');
const BASE=process.env.STUDIO_URL||'http://127.0.0.1:42741';
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(BASE))throw Error('STUDIO_URL must be a loopback URL');
const response=data=>({content:[{type:'text',text:JSON.stringify(data)}]});
async function request(route,body){const r=await fetch(BASE+route,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json',Origin:BASE}:{},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(23000)});const data=await r.json();if(!r.ok)throw Error(data.error||r.statusText);return data}
async function dispatch(m){if(m.method==='initialize')return {protocolVersion:'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'dragomir-studio',version:'3.0.0'},instructions:'Controls the local studio in Chrome. Use studio_clients, then pass its clientId to tools. The page must be open and refreshed. Tests change local selections; use a separate test instance for favorites tests.'};
 if(m.method==='ping')return {};
 if(m.method==='tools/list'){const tools=await request('/api/automation/tools');return {tools:[{name:'studio_clients',description:'List connected studio browser tabs, active state, and current audio diagnostics.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true}},...tools.map(t=>({...t,inputSchema:{...t.inputSchema,properties:{...t.inputSchema.properties,clientId:{type:'string',description:'Connected browser tab ID; omit to use the focused tab.'}}}}))]}}
 if(m.method==='tools/call'){const name=m.params?.name,args={...m.params?.arguments};try{if(name==='studio_clients')return response(await request('/api/automation/status'));const clientId=args.clientId;delete args.clientId;return await request('/api/automation/call',{name,args,clientId})}catch(e){return {isError:true,content:[{type:'text',text:e.message}]}}}
 if(m.method?.startsWith('notifications/'))return undefined;
 const e=Error('Method not found');e.code=-32601;throw e;
}
readline.createInterface({input:process.stdin,crlfDelay:Infinity}).on('line',async line=>{if(!line.trim())return;let m;try{m=JSON.parse(line);const result=await dispatch(m);if(m.id!==undefined)process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:result??{}})+'\n')}catch(e){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m?.id??null,error:{code:e.code||-32603,message:e.message}})+'\n')}});
