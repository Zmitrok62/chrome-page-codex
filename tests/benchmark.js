// Deterministic local search fixture, no real sites or account data.
function benchmarkPage() {
  const box=document.createElement('main');
  document.body.replaceChildren(box);
  document.title='онлайн декодер qr кода — результаты поиска';
  for(let i=1;i<=90;i++){
    const a=document.createElement('a');
    a.href='https://'+(i===53?'master-qr.ru':'example'+i+'.invalid')+'/qr';
    a.textContent='Декодер QR-кода онлайн — сервис '+i;
    const p=document.createElement('p');
    p.textContent='Распознайте код с фотографии, из файла или с камеры. Выберите изображение и прочитайте результат без регистрации. Страница '+i+'.';
    box.append(a,p);
  }
  const next=document.createElement('a');
  next.href='https://search.invalid/page-2';next.textContent='Следующая страница';box.append(next);
  const task=(cmd,args={})=>pageTask(cmd,{...args,origin:location.origin});
  task('init',{selected:false});
  const read=args=>{
    const r=task('read',args);
    if(r.error)throw Error(r.error);
    return r;
  };
  return {
    overview:read({}),
    filtered:read({filter:'master-qr.ru'}),
    domain:read({domain:'master-qr.ru'}),
    full:read({view:'full'})
  };
}
