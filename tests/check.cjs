// Start the real MCP process and native host, with a simulated Chrome extension API and a test DOM.
const cp=require('node:child_process'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),lines=require('node:readline')
const source=n=>fs.readFileSync('extension/'+n,'utf8'),manifest=JSON.parse(source('manifest.json'))
const exe=require('path').resolve('tests/IsolatedBridge.exe')
const id=require('node:crypto').createHash('sha256').update(Buffer.from(manifest.key,'base64')).digest('hex').slice(0,32).replace(/./g,x=>String.fromCharCode(97+parseInt(x,16)))
const origin='chrome-extension://'+id+'/'
assert.equal(origin,require('../native.json').allowed_origins[0])
assert.equal(cp.spawnSync(exe,['chrome-extension://other/']).status,2)
const mcp=cp.spawn(exe,['--mcp'],{stdio:['pipe','pipe','inherit']})
const it=lines.createInterface({input:mcp.stdout})[Symbol.asyncIterator]()
let seq=0,port,host,clicks=0,selection='abc',shownText='Тестовая страница',site='test.invalid'
const send=(name,args={})=>mcp.stdin.write(JSON.stringify({jsonrpc:'2.0',id:++seq,method:'tools/call',params:{name,arguments:args}})+'\n')
const response=async()=>JSON.parse((await it.next()).value)
const result=async()=>{const r=(await response()).result;return JSON.parse(r.content[0].text)}
const hook=()=>({addListener(fn){this.fn=fn}})
const tab={url:'https://test.invalid/',id:11,active:true}
function connectNative(name){
  assert.equal(name,require('../native.json').name)
  host=cp.spawn(exe,[origin],{stdio:['pipe','pipe','inherit']})
  const h=host;let buf=Buffer.alloc(0)
  const p={onMessage:hook(),onDisconnect:hook(),postMessage(data){
    const b=Buffer.from(JSON.stringify(data)),size=Buffer.alloc(4)
    size.writeUInt32LE(b.length);h.stdin.write(Buffer.concat([size,b]))
  },disconnect(){h.stdin.end()}}
  h.stdout.on('data',data=>{
    buf=Buffer.concat([buf,data])
    while(buf.length>=4&&buf.length>=buf.readUInt32LE()+4){
      const size=buf.readUInt32LE()+4
      const msg=JSON.parse(buf.subarray(4,size));buf=buf.subarray(size)
      p.onMessage.fn(msg)
    }
  })
  return port=p
}
class Input {
  constructor(type='text'){this.type=type;this.isConnected=true;this.maxLength=-1;this.ariaLabel=type==='button'?'Показать':''}
  set value(v){this.v=v}get value(){return this.v}
  getClientRects(){return [1]} checkVisibility(){return true}
  closest(){return null} get ownerDocument(){return env.document}
  getRootNode(){return this.ownerDocument}
  matches(s){
    if(s==='input[type=password],input[type=file]')return this.type==='password'
    return s.startsWith(this.type==='button'?'a[href],button':'input,textarea')
  }
  dispatchEvent(){return true} scrollIntoView(){} getAttribute(){return null}
  querySelector(){return null} focus(){env.document.activeElement=this}
}
const field=new Input(),btn=new Input('button'),password=new Input('password');btn.click=()=>{clicks++}
let permitted=true
const chrome={permissions:{contains:async()=>permitted,onRemoved:hook()},runtime:{connectNative,onMessage:hook(),onInstalled:hook(),getURL:x=>origin+x,sendMessage:async()=>{}},tabs:{get:async()=>tab,query:async()=>[tab],onRemoved:hook(),onUpdated:hook()},action:{setBadgeText(){},setBadgeBackgroundColor(){},openPopup:async()=>{throw Error('Unexpected popup')}},contextMenus:{onClicked:hook()},scripting:{executeScript:async x=>{assert.equal(x.target.tabId,11);return [{result:x.func(...x.args),documentId:'d'}]}}}
const env=vm.createContext({crypto,Event,InputEvent:Event,URL,HTMLInputElement:Input,console,chrome,setTimeout,clearTimeout,location:new URL(tab.url),getSelection:()=>({rangeCount:1,toString:()=>selection}),NodeFilter:{},document:{title:'Тест',querySelectorAll:()=>[field,btn,new Input('password')],createTreeWalker(){let once=true;return {nextNode(){if(once){once=false;return {nodeValue:shownText,parentElement:{closest:()=>null}}}}}}}})
env.document.body={ownerDocument:env.document,querySelectorAll:s=>s.startsWith('input,textarea')?[field,password]:s.startsWith('a[href]')?[btn]:[]}
vm.runInContext('globalThis.window=globalThis;document.defaultView=window;',env)
env.importScripts=file=>vm.runInContext(source(file),env)
// Advance only the extension clock. Native messaging and test watchdogs use real time.
let now=Date.now()
const timers=new Map()
env.Date=class extends Date {static now(){return now}}
env.setTimeout=(fn,ms)=>{
  if(ms<10000)return setTimeout(fn,ms)
  const key=Symbol()
  timers.set(key,{at:now+ms,fn})
  return key
}
env.clearTimeout=key=>{if(!timers.delete(key))clearTimeout(key)}
function advance(ms){
  now+=ms
  for(const [key,t] of timers)if(t.at<=now){timers.delete(key);t.fn()}
}
vm.runInContext(source('worker.js'),env)
const ui=(action,data={})=>new Promise(r=>chrome.runtime.onMessage.fn({action,tabId:11,...data},{id:chrome.runtime.id,url:origin+'popup.html'},r))
const wait=async verify=>{for(let i=0;i<100;i++){let s=await ui('status');if(verify(s))return s;await new Promise(r=>setTimeout(r,25))}throw Error('timeout')}

async function run(){
  mcp.stdin.write('{"jsonrpc":"2.0","id":0,"method":"initialize","params":{"protocolVersion":"2025-11-25"}}\n{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n')
  const server=(await response()).result
  assert(server.capabilities.tools);assert.equal(server.serverInfo.version,manifest.version)
  const tools=(await response()).result.tools
  assert.equal(tools.length,11)
  assert(tools.find(t=>t.name==='page_read').inputSchema.properties.domain)
  permitted=false
  assert(!(await ui('share')).session)
  permitted=true
  assert(!(await ui('share',{tabId:7})).session)
  await ui('share');await wait(s=>s.session?.ready)
  send('page_status');let status=await result();assert.equal(status.site,site);assert.equal(status.version,manifest.version)
  for(const args of [{view:'bad'},{domain:'example.org/path'},{domain:'test.invalid',view:'text'},{limit:0},{textLimit:12001}]){
    send('page_read',args);assert((await result()).error)
  }
  send('page_read',{filter:'Показать'});const compact=await result()
  assert.equal(compact.controls.length,1);assert(!('content' in compact))
  send('page_read',{view:'text',filter:'тестовая'});assert((await result()).found)
  send('page_read',{view:'fields'});assert.equal((await result()).controls.length,1)
  send('page_click',{label:'Показ'});assert((await result()).error)
  send('page_click',{label:'Показать'});assert((await result()).clicked);assert.equal(clicks,1);clicks=0
  send('page_read');let r=await result();assert.equal(r.controls.length,2);assert(r.content.includes('Тестовая'));assert.equal(r.controls[0].label,'Поле без подписи')
  tab.active=false;send('page_fill',{id:r.controls[0].id,text:'Заглушка'});assert((await result()).error);assert(!field.value)
  tab.active=true
  send('page_fill',{id:r.controls[0].id,text:'Заглушка'});assert((await result()).filled);assert.equal(field.value,'Заглушка')
  send('page_click',{id:r.controls[1].id});assert((await result()).error)
  send('page_read');r=await result()
  send('page_click',{id:r.controls[1].id});assert((await result()).clicked);assert.equal(clicks,1)
  send('page_read');r=await result()
  const initialPort=port
  const stillSharing=async()=>{
    const session=(await ui('status')).session
    assert(session?.ready && !('until' in session))
    assert.equal(port,initialPort)
    send('page_status')
    const info=await result()
    assert.equal(info.connected,true);assert.equal(info.secondsLeft,null)
  }
  advance(600001)
  await stillSharing()
  send('page_read');r=await result();assert(r.content.includes('Тестовая'))
  tab.url='https://test.invalid/profile';env.location=new URL(tab.url)
  chrome.tabs.onUpdated.fn(11,{status:'loading',url:tab.url},tab)
  await stillSharing()
  send('page_click',{id:r.controls[1].id});assert((await result()).error);assert.equal(clicks,1)
  shownText='Тариф';send('page_read');r=await result();assert(r.content.includes('Тариф'))
  const before=r.controls[0].id
  chrome.tabs.onUpdated.fn(12,{url:'chrome://settings/'},{id:12})
  await stillSharing()
  let next
  env.location.assign=u=>{next=u}
  for(const url of ['chrome://settings/','file:///C:/test','javascript:void(0)','https://user:test@other.invalid/']){
    send('page_navigate',{url});assert((await result()).error);assert(!next)
  }
  send('page_navigate',{url:'https://other.invalid/'});assert((await result()).navigationRequested)
  tab.url=next;env.location=new URL(tab.url)
  chrome.tabs.onUpdated.fn(11,{url:tab.url},tab)
  advance(24*60*60*1000)
  await stillSharing()
  send('page_status');assert.equal((await result()).site,'other.invalid')
  send('page_focus',{id:before});assert((await result()).error)
  send('page_read',{filter:'подписи'});r=await result();assert.equal(r.controls.length,1)
  send('page_focus',{id:r.controls[0].id});assert((await result()).focused)
  send('page_read',{controlOffset:1});r=await result();assert.equal(r.controls.length,1)
  send('page_reveal',{id:r.controls[0].id});assert((await result()).revealed)
  chrome.tabs.onUpdated.fn(11,{url:'chrome://settings/'},tab)
  assert(!(await ui('status')).session)
  await new Promise(r=>setTimeout(r,200))
  await chrome.contextMenus.onClicked.fn({menuItemId:'selected'},tab)
  await wait(s=>s.session?.ready)
  advance(600001)
  selection='changed';send('page_read');r=await result();assert.equal(r.content,'abc');assert.equal(r.controls.length,0)
  send('page_click',{label:'Показать'});assert((await result()).error)
  send('page_read',{view:'text',filter:'Тариф'});assert.deepEqual(await result(),{found:false,controls:[]})
  send('page_navigate',{url:'https://test.invalid/'});assert((await result()).error)
  send('page_scroll',{direction:'down'});assert((await result()).error)
  chrome.tabs.onUpdated.fn(11,{status:'loading'},tab);assert(!(await ui('status')).session);await ui('stop')
  for(const end of [
    ()=>ui('stop'),()=>chrome.tabs.onRemoved.fn(tab.id),
    ()=>chrome.permissions.onRemoved.fn({origins:['https://*/*']}),
    ()=>port.onDisconnect.fn()
  ]){
    await new Promise(r=>setTimeout(r,200))
    await ui('share');await wait(s=>s.session?.ready)
    advance(86400000)
    assert((await ui('status')).session?.ready)
    await end()
    assert(!(await ui('status')).session)
  }
  console.log('PASS | MCP + native messaging + mock Chrome: navigation, 10 min and 24 h simulated, filters, private fields, active tab, stale IDs, selection, stop, tab close, permission revocation, disconnect')
}
const timeout=setTimeout(()=>{console.error('timeout');host?.kill();mcp.kill();process.exit(1)},12000)
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{clearTimeout(timeout);host?.kill();mcp.kill();process.exit(process.exitCode||0)})
