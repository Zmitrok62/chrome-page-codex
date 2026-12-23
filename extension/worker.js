importScripts('page.js');
let active=null,notice='',sequence=0;
const host='local.codex.page_helper',version='1.3.0';
function badge(s){
  chrome.action.setBadgeBackgroundColor({color:'#007768'});
  chrome.action.setBadgeText({text:s});
  chrome.runtime.sendMessage({update:true}).catch(()=>{});
}
function stop(reason=''){
  ++sequence;
  const old=active;active=null;notice=reason;
  if(old){clearTimeout(old.timer);old.port.disconnect()}
  badge('');
}
function ensure(ok,msg){if(!ok)throw new Error(msg)}
function live(a){ensure(a===active&&Date.now()<a.until,'Доступ закончился.')}
function permitted(url){
  try{
    const u=new URL(url);
    return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&
      u.hostname!=='chromewebstore.google.com'&&!(u.hostname==='chrome.google.com'&&u.pathname.startsWith('/webstore'));
  }catch{return false}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function exec(a,command,args={}){
  live(a);
  const rev=a.rev;
  const tab=await chrome.tabs.get(a.tab);
  live(a);
  if(!permitted(tab.url)){
    stop('Эта страница недоступна. Доступ отключён.');
    throw new Error('Вкладка недоступна.');
  }
  const origin=new URL(tab.url).origin;
  ensure(rev===a.rev&&a.origin===origin,'Переход не завершён.');
  if(command!=='read')ensure(tab.active,'Сначала открой переданную вкладку.');
  if(!a.doc){
    ensure(command==='read'&&!a.selected,'Сначала прочитай новую страницу.');
    const [frame]=await chrome.scripting.executeScript({target:{tabId:a.tab},func:pageTask,args:['init',{selected:false,origin}]});
    live(a);
    ensure(frame?.documentId&&frame.result?.host&&a.rev===rev,'Страница загружается. Повтори чтение.');
    a.doc=frame.documentId;
  }
  const [r]=await chrome.scripting.executeScript({target:{tabId:a.tab,documentIds:[a.doc]},func:pageTask,args:[command,{...args,origin}]});
  ensure(r?.result&&!r.result.error,r?.result?.error||'Страница недоступна.');
  live(a);
  if(command==='read')ensure(a.rev===rev,'Страница сменилась.');
  return r.result;
}
async function request(a,msg){
  live(a);
  const cmd=msg.tool,args=msg.args||{};
  if(cmd==='page_status')return {site:a.host,mode:a.selected?'selection':'page',version,secondsLeft:Math.floor((a.until-Date.now())/1000)};
  if(cmd==='page_read'){
    for(const n of [args.offset??0,args.controlOffset??0])
      ensure(Number.isSafeInteger(n)&&n>=0&&n<=120000,'Некорректное смещение.');
    ensure(typeof (args.filter??'')==='string'&&(args.filter??'').length<=125,'Слишком длинный фильтр.');
    const {view,limit,textLimit}=args;
    ensure(view===undefined||['summary','text','controls','links','fields','full'].includes(view),'Недоступный режим чтения.');
    for(const [value,max] of [[limit,120],[textLimit,12000]])
      ensure(value===undefined||Number.isSafeInteger(value)&&value>=1&&value<=max,'Недопустимый размер ответа.');
    let domain='';
    if(args.domain!==undefined){
      ensure(typeof args.domain==='string'&&args.domain.length<=253&&/^[\p{L}\p{N}.-]+$/u.test(args.domain)&&!args.domain.includes('..')&&!args.domain.startsWith('.'),'Нужен домен без пути.');
      domain=new URL('https://'+args.domain).hostname.replace(/\.$/,'');
      ensure(domain&&(!view||view==='links'),'Для домена используй вид links.');
    }
    const read={offset:args.offset||0,controlOffset:args.controlOffset||0,filter:args.filter||'',domain};
    if(view)read.view=view;
    if(limit)read.limit=limit;
    if(textLimit)read.textLimit=textLimit;
    // Retry reads during navigation, never replay a click or form input.
    for(let i=0;;i++){
      try{return await exec(a,'read',read)}
      catch(e){
        if(i>=5||active!==a||a.selected)throw e;
        await wait(180*(i+1));
      }
    }
  }
  ensure(!a.selected,'Разрешено только чтение выделенного фрагмента.');
  if(cmd==='page_navigate'){
    ensure(typeof args.url==='string'&&args.url.length<=4096&&permitted(args.url),'Нужен обычный адрес HTTP или HTTPS без данных входа.');
    return exec(a,'navigate',{url:new URL(args.url).href});
  }
  if(cmd==='page_scroll'){
    ensure(['up','down','top','bottom'].includes(args.direction),'Неизвестное направление.');
    return exec(a,'scroll',{direction:args.direction});
  }
  ensure(['page_fill','page_click','page_hover','page_focus','page_select','page_reveal','page_press'].includes(cmd),'Неизвестная команда.');
  const action={id:args.id,mode:cmd.slice(5)};
  if(cmd==='page_click'&&args.label!==undefined){
    ensure(args.id===undefined&&typeof args.label==='string'&&args.label.trim()&&args.label.length<125,'Укажи либо ID, либо точную подпись.');
    const {controls}=await exec(a,'read',{view:'controls',exact:args.label,limit:2});
    ensure(controls.length===1&&controls[0].label===args.label,'Нет единственного совпадения. Используй page_read с filter.');
    action.id=controls[0].id;
  }
  ensure(typeof action.id==='string'&&action.id.length<64,'Нужен ID элемента.');
  if(cmd==='page_fill'){
    ensure(typeof args.text==='string'&&args.text.length<=2000,'Недопустимый текст.');
    action.text=args.text;
    action.submitSearch=args.submitSearch===true;
  }
  if(cmd==='page_select'){
    ensure(typeof args.option==='string'&&args.option.length<=200,'Нужен текст одного варианта.');
    action.option=args.option;
  }
  if(cmd==='page_press'){
    ensure(['Enter','Escape','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(args.key),'Недопустимая клавиша.');
    action.key=args.key;
    action.submit=args.key==='Enter'&&args.submit===true;
  }
  return exec(a,'execute',action);
}
async function grant(tab,selected){
  stop();
  const ticket=sequence;
  try{
    ensure(tab?.id&&/^https?:\/\//i.test(tab.url||''),'Выбери обычную страницу сайта. Служебные вкладки и магазин Chrome защищены.');
    const url=new URL(tab.url),origin=url.origin;
    ensure(permitted(tab.url),'Недоступная страница.');
    if(!selected)ensure(await chrome.permissions.contains({origins:['http://*/*','https://*/*']}),'Для переходов между сайтами нужно разрешение Chrome.');
    const [frame]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:pageTask,args:['init',{selected,origin}]});
    ensure(frame?.documentId&&frame.result?.host,frame?.result?.error||'Нет доступа к этой странице.');
    if(sequence!==ticket)return;
    const port=chrome.runtime.connectNative(host);
    const a=active={tab:tab.id,doc:frame.documentId,rev:0,origin,host:frame.result.host,selected,port,until:Date.now()+600000,ready:false};
    a.timer=setTimeout(()=>{if(active===a)stop('Прошло 10 минут. Доступ отключён.')},600000);
    port.onDisconnect.addListener(()=>{
      const err=chrome.runtime.lastError?.message;
      if(active===a)stop(err||'Связь закрыта. Проверь, не включено ли расширение в другом окне.');
    });
    port.onMessage.addListener(async msg=>{
      if(a!==active)return;
      if(msg.ready){a.ready=true;badge(selected?'TXT':'ON');return}
      let result;
      try{result=await request(a,msg)}catch(e){result={error:e.message}}
      if(active===a)port.postMessage({id:msg.id,result});
    });
  }catch(e){if(sequence===ticket)stop(e.message)}
}
chrome.permissions.onRemoved.addListener(changes=>{
  if(active&&!active.selected&&changes.origins?.length)stop('Разрешение Chrome изменилось. Доступ отключён.');
});
chrome.tabs.onRemoved.addListener(id=>{if(id===active?.tab)stop()});
chrome.tabs.onUpdated.addListener((id,change,tab)=>{
  const a=active;
  if(id!==a?.tab||(!change.url&&!change.status))return;
  const current=change.url||tab?.url;
  if(a.selected||!permitted(current)){
    stop('Эта страница недоступна. Доступ отключён.');return;
  }
  const url=new URL(current);
  if(change.status==='loading'||change.url||a.origin!==url.origin){
    a.doc=null;a.rev++;a.origin=url.origin;a.host=url.host;
  }
});
chrome.runtime.onInstalled.addListener(()=>{
  chrome.contextMenus.removeAll(()=>chrome.contextMenus.create({id:'selected',contexts:['selection'],title:'Разрешить Codex прочитать выделение',documentUrlPatterns:['https://*/*','http://*/*']}));
});
chrome.contextMenus.onClicked.addListener((info,tab)=>{if(info.menuItemId==='selected'&&!info.editable&&!info.frameId)grant(tab,true)});
chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(s.id!==chrome.runtime.id||s.url!==chrome.runtime.getURL('popup.html'))return;
  (async()=>{
    if(m.action==='share'){
      const [tab]=await chrome.tabs.query({currentWindow:true,active:true});
      ensure(tab&&tab.id===m.tabId,'Активная вкладка изменилась. Открой панель заново.');
      await grant(tab,false);
    }
    if(m.action==='stop')stop();
    return {notice,session:active?{host:active.host,ready:active.ready,selected:active.selected,until:active.until}:null}
  })().then(reply, e=>reply({notice:e.message}));return true;
});
