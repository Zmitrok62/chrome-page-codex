const $=id=>document.getElementById(id);
const origins=['https://*/*','http://*/*'];
let seq=0,pending=false;
async function refresh(action='status',tabId){
  const n=++seq;
  const [{session:s,notice},granted]=await Promise.all([
    chrome.runtime.sendMessage({action,tabId}),chrome.permissions.contains({origins})
  ]);
  if(n!==seq)return;
  $('state').textContent=s?(s.ready?'Доступ включён · без таймера':'Подключение…'):'Доступ отключён';
  $('site').textContent=s?s.host:'Одна вкладка без ограничения времени';
  $('desc').textContent=s?.selected?'Доступно только выделение до перехода на другую страницу.':'При смене сайта доступ сохраняется. Клики и ввод выполняются сразу. Перед открытием личных данных отключи доступ или закрой вкладку.';
  $('permissions').hidden=granted||!!s;
  $('forget').hidden=!granted||!!s;
  $('notice').textContent=notice||'';
  $('share').hidden=!!s;
  $('stop').hidden=!s;
}
$('share').onclick=async()=>{
  if(pending)return;
  pending=true;$('share').disabled=true;$('tip').textContent='';
  try{
    const tab=chrome.tabs.query({currentWindow:true,active:true});
    const granted=await chrome.permissions.request({origins});
    if(!granted)throw Error('Для переходов между сайтами нужно разрешение Chrome.');
    await refresh('share',(await tab)[0]?.id);
  }catch(e){$('tip').textContent=e.message}
  finally{pending=false;$('share').disabled=false}
};
$('forget').onclick=async()=>{
  await chrome.permissions.remove({origins});
  $('tip').textContent='Разрешение отозвано.';
  await refresh();
};
$('stop').onclick=()=>{ $('tip').textContent='';refresh('stop') };
chrome.runtime.onMessage.addListener(m=>{if(m.update&&!pending)refresh()});
refresh();setInterval(()=>{if(!pending)refresh()},1200);
