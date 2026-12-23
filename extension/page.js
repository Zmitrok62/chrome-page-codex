// Chrome serializes this whole function into an isolated world. No code comes from MCP.
function pageTask(command, args) {
  function check(ok, reason) { if (!ok) throw new Error(reason); }
  try {
    check(location.origin === args.origin,'Сайт изменился. Прочитай страницу заново.');
    const key='__cpTabState';
    if(command==='init'){
      const state=globalThis[key]={refs:new Map(),href:location.href,selected:args.selected};
      if(args.selected){
        const s=getSelection();
        check(s?.rangeCount&&!s.isCollapsed&&!s.anchorNode?.parentElement?.closest('input,textarea,[contenteditable]'),'Выдели текст вне формы.');
        state.excerpt=s.toString().slice(0,24000);
      }
      return {title:document.title.slice(0,200),host:location.host};
    }
    const state=globalThis[key];
    check(state&&state.href===location.href,'Страница изменилась. Прочитай её заново.');
    const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
    const hidden='[hidden],[inert]';
    const edit='[contenteditable]:not([contenteditable=false])';
    const fields='input,textarea,select,'+edit;
    const confidential=/password|passwd|passcode|парол|(?:^|[\s_-])pin\b|token|cc-|one-time|otp|секрет|security|card.?num|cvv|cvc|код подтверж|ключ api|api.?key|номер карты|код из смс/i;
    const interactive='a[href],button,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=option],[role=checkbox],[role=switch],[role=radio],[aria-haspopup],[aria-expanded],[onclick],[tabindex="0"]';
    const opaque=fields+',script,style,noscript,template,iframe,[aria-hidden=true],[role=textbox],'+hidden;
    function shown(el){
      return el.isConnected&&el.getClientRects().length>0&&
        el.checkVisibility({opacityProperty:true,visibilityProperty:true})&&!el.closest(hidden);
    }
    function label(el){
      const ids=(el.getAttribute('aria-labelledby')||'').split(/\s+/).slice(0,5);
      const labelled=ids.map(id=>id&&el.getRootNode().getElementById?.(id)?.textContent).join(' ').trim();
      const named=clean(el.ariaLabel||labelled||el.labels?.[0]?.innerText||el.placeholder||el.getAttribute('data-placeholder')||el.title||el.alt);
      const fallback=el.matches(fields)?'':clean(el.innerText||el.querySelector('img[alt]')?.alt);
      return (named||fallback||clean(el.name||el.id)||
        (el.matches('input[type=search],[role=searchbox]')||el.closest('[role=search]')?'Поиск':
          el.matches(fields)?'Поле без подписи':'Элемент без подписи')).slice(0,125);
    }
    function modeOf(el){
      if(!shown(el)||el.matches(':disabled,[aria-disabled=true]')||el.closest('[aria-disabled=true]'))return '';
      const form=el.form||el.closest('form');
      if(form?.querySelector('input[type=password]')||el.matches('input[type=password],input[type=file]')||el.querySelector('input[type=file]'))return '';
      if(el.matches(fields)){
        if(confidential.test([el.name,el.id,el.autocomplete,label(el)].join(' ')))return '';
        if(el.matches('select'))return el.multiple?'':'select';
        if(el.matches('input[type=button],input[type=submit],input[type=checkbox],input[type=radio]'))return 'click';
        if(el.isContentEditable)return el.parentElement?.isContentEditable?'':'fill';
        if(el.readOnly)return el.matches('input[type=search],[role=searchbox]')?'click':'';
        return ['text','search','textarea','url','email','tel','number','date','time'].includes(el.type)?'fill':'';
      }
      if(el.closest(edit)||el.matches('a')&&!/^https?:$/.test(el.protocol))return '';
      return el.matches(interactive)?'click':'';
    }
    function searchForm(el){
      const form=el.form;
      if(!form||el.tagName!=='INPUT'||!['search','text'].includes(el.type))return null;
      if(form.querySelector('input[type=password],input[type=file]'))return null;
      if(!/^https?:$/.test(new URL(form.action,el.ownerDocument.baseURI).protocol))return null;
      return el.type==='search'||el.closest('[role=search]')||el.matches('[role=searchbox]')||
        /search|поиск/i.test(label(el)+' '+new URL(form.action,el.ownerDocument.baseURI).pathname)?form:null;
    }
    const contexts=[];
    function collect(root,depth=0){
      if(depth>6||contexts.length>=48)return;
      contexts.push(root);
      for(const el of root.querySelectorAll('*')){
        if(contexts.length>=48)break;
        if(el.shadowRoot&&shown(el))collect(el.shadowRoot,depth+1);
        if(el.tagName==='IFRAME'&&shown(el)){
          try{
            const doc=el.contentDocument;
            if(doc?.body&&doc.defaultView.origin===window.origin)collect(doc.body,depth+1);
          }catch{} // Cross-origin and sandboxed frames are outside this grant.
        }
      }
    }
    if(command==='read'){
      const offset=args.offset||0, start=args.controlOffset||0;
      const q=clean(args.filter).toLowerCase(),domain=args.domain||'';
      const view=args.view||(domain?'links':q||start?'controls':offset?'text':'summary');
      const full=view==='full';
      const textLimit=args.textLimit??(full||view==='text'?12000:500);
      const limit=args.limit??(full?120:8);
      const wantsText=state.selected||full||view==='text'||view==='summary';
      const findText=q&&(state.selected||view==='text');
      const cap=findText?120000:Math.min(120000,offset+textLimit+1);
      let text='',controls=[],total=0,nextPage,ambiguous=false;
      state.refs.clear();
      if(state.selected)text=state.excerpt;
      else{
        check(document.body,'Страница загружается. Повтори чтение.');
        collect(document.body);
        const prefix=Array.from(crypto.getRandomValues(new Uint32Array(2)),x=>x.toString(36)).join('')+'-';
        if(wantsText)for(const root of contexts){
          if(text.length>=cap)break;
          const walk=root.ownerDocument.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
            acceptNode(n){
              if(n.nodeType===3)return NodeFilter.FILTER_ACCEPT;
              if(n.matches(opaque)||(!n.checkVisibility({opacityProperty:true,visibilityProperty:true})&&getComputedStyle(n).display!=='contents'))return NodeFilter.FILTER_REJECT;
              return NodeFilter.FILTER_SKIP;
            }
          });
          let prev,n;
          while(text.length<cap&&(n=walk.nextNode())){
            const str=clean(n.nodeValue);if(!str)continue;
            const b=n.parentElement?.closest('li,tr,p,div,h1,h2,h3,h4,article,section');
            text+=(b===prev?' ':'\n')+str.slice(0,Math.max(0,cap-text.length-1));prev=b;
          }
        }
        // Fields come first even if a large navigation menu precedes them.
        const passes=view==='text'?[]:view==='fields'?[fields]:[fields,interactive];
        scan:for(const pass of passes)for(const root of contexts){
          for(const el of root.querySelectorAll(pass)){
            if(pass===interactive&&el.matches(fields))continue;
            const link=el.matches('a[href]');
            if(view==='links'&&!link&&!domain)continue;
            const mode=modeOf(el);
            if(!mode)continue;
            const l=label(el),kind=el.getAttribute('role')||el.type||el.localName;
            const ref={el,l,mode,href:el.href,doc:el.ownerDocument,initialURL:el.ownerDocument.URL};
            if(domain){
              const host=link?el.hostname.toLowerCase().replace(/\.$/,''):'';
              if(host!==domain&&!host.endsWith('.'+domain)){
                if(mode==='click'&&/^(следующая страница|далее|next page|next)$/i.test(l)){
                  if(nextPage)ambiguous=true;
                  nextPage=ref;
                }
                continue;
              }
            }
            if(args.exact&&(mode!=='click'||l!==args.exact||l.length>=125))continue;
            if(q&&!clean([l,kind,link?el.host:''].join(' ')).toLowerCase().includes(q))continue;
            if(total++<start)continue;
            if(controls.length>=limit)break scan;
            const id=prefix+total;
            state.refs.set(id,ref);
            const details={id,action:mode,label:l,kind};
            if(link){
              details.site=el.host;
              if(full||el.target==='_blank')details.newTab=el.target==='_blank';
            }
            if(el.matches('[aria-expanded]'))details.expanded=el.getAttribute('aria-expanded');
            if(el.matches('[aria-checked],input[type=radio],input[type=checkbox]'))details.checked=el.checked??el.getAttribute('aria-checked');
            if(mode==='select'){
              const n=full||q?25:5;
              details.options=Array.from(el.options).slice(0,n).map(o=>clean(o.text).slice(0,70));
              if(el.options.length>n)details.optionCount=el.options.length;
            }
            if(mode==='fill'&&el.form)details.searchForm=!!searchForm(el);
            controls.push(details);
          }
        }
        if(!total&&nextPage&&!ambiguous){
          const id=prefix+'next';
          state.refs.set(id,nextPage);
          return {controls:[],nextPage:{id,label:nextPage.l,site:nextPage.el.host||location.host}};
        }
      }
      const result={};
      if(!state.selected&&wantsText)result.title=document.title.slice(0,200);
      if(findText){
        const match=text.toLowerCase().indexOf(q,offset);
        result.found=match>=0;
        if(match>=0){
          const width=Math.min(textLimit,320);
          const begin=Math.max(0,match-Math.min(95,Math.max(0,width-q.length)));
          result.content=text.slice(begin,begin+width);
          if(text.toLowerCase().indexOf(q,match+q.length)>=0)result.nextOffset=match+q.length;
        }
      }else if(wantsText){
        result.content=text.slice(offset,offset+textLimit);
        if(text.length>offset+textLimit)result.nextOffset=offset+textLimit;
      }
      if(view!=='text'||state.selected)result.controls=controls;
      if(start+controls.length<total)result.nextControlOffset=start+controls.length;
      return result;
    }
    check(!state.selected,'Доступно только выделение.');
    if(command==='navigate'){
      const url=new URL(args.url);
      check(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password,'Недоступный адрес.');
      state.refs.clear();
      location.assign(url.href);
      return {navigationRequested:true};
    }
    if(command==='scroll'){
      const delta=Math.round(innerHeight*.79);
      const direction=args.direction;
      let y=direction==='top'?0:direction==='bottom'?document.scrollingElement.scrollHeight:
        scrollY+(direction==='down'?delta:-delta);
      window.scrollTo({top:y,behavior:'instant'});
      return {scrollY:Math.round(scrollY)};
    }
    check(command==='execute','Неизвестная операция.');
    const item=state.refs.get(args.id);
    check(item,'Нужен новый ID из page_read.');
    const {el,doc}=item,win=doc.defaultView;
    function verify(){
      check(win&&win.document===doc&&doc.URL===item.initialURL&&el.ownerDocument===doc&&
        modeOf(el)===item.mode&&label(el)===item.l&&item.href===el.href,'Элемент изменился. Повтори чтение.');
      let w=win;
      while(w!==window){
        check(w.frameElement&&shown(w.frameElement),'Фрейм недоступен.');w=w.parent;
      }
    }
    verify();
    state.refs.clear();
    el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    if(args.mode==='hover'){
      const rect=el.getBoundingClientRect();
      for(const name of ['pointerover','mouseover','pointerenter','mouseenter','mousemove']){
        const Mouse=name.startsWith('pointer')?win.PointerEvent:win.MouseEvent;
        el.dispatchEvent(new Mouse(name,{view:win,composed:true,bubbles:!name.endsWith('enter'),clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2,pointerType:'mouse'}));
      }
      return {hoverDispatched:true};
    }
    if(args.mode==='reveal')return {revealed:true};
    function inCurrentTab(node,attribute,action){
      if(!node)return action();
      const old=node.getAttribute(attribute);
      const target=old??(attribute==='formtarget'?node.form?.getAttribute('target'):null)??doc.querySelector('base[target]')?.target;
      if(target?.toLowerCase()!=='_blank')return action();
      node.setAttribute(attribute,'_self');
      try{return action()}finally{
        if(node.getAttribute(attribute)==='_self'){
          if(old===null)node.removeAttribute(attribute);
          else node.setAttribute(attribute,old);
        }
      }
    }
    if(args.mode==='click'){
      check(item.mode==='click','Для поля используй ввод или фокус.');
      if(el.matches('a[href]')&&!el.hasAttribute('download')){
        inCurrentTab(el,'target',()=>el.click());
      }else if(el.form&&el.type==='submit'){
        inCurrentTab(el,'formtarget',()=>el.click());
      }else el.click();
      return {clicked:true};
    }
    el.focus({preventScroll:true});
    verify();
    check(el.getRootNode().activeElement===el,'Поле не получило фокус.');
    if(args.mode==='focus')return {focused:true};
    const dispatch=type=>el.dispatchEvent(new win.Event(type,{bubbles:true,composed:true}));
    if(args.mode==='select'){
      check(item.mode==='select','Нужен элемент select.');
      const opts=Array.from(el.options).filter(o=>!o.matches(':disabled')&&clean(o.text)===clean(args.option));
      check(opts.length===1,'Нет единственного доступного варианта с таким текстом.');
      el.selectedIndex=opts[0].index;dispatch('input');dispatch('change');return {selected:true};
    }
    if(args.mode==='fill'){
      check(item.mode==='fill'&&typeof args.text==='string'&&args.text.length<=2000,'Ожидается текст до 2000 символов.');
      const search=args.submitSearch&&searchForm(el);
      if(args.submitSearch)check(search&&args.text.trim(),'Нужна поисковая форма и непустой запрос.');
      const originalAction=search&&search.action;
      let submitted=false;
      const recordSubmit=()=>{submitted=true};
      if(search)search.addEventListener('submit',recordSubmit,true);
      try{
        const event={bubbles:true,composed:true,data:args.text,inputType:'insertReplacementText'};
        check(el.dispatchEvent(new win.InputEvent('beforeinput',{...event,cancelable:true})),'Сайт отменил ввод.');
        verify();
        if(el.isContentEditable){
          check(!el.querySelector('img,video,iframe,[contenteditable=false],table,svg'),'Сложный редактор не поддерживается.');
          el.textContent=args.text;
          const range=doc.createRange();range.selectNodeContents(el);range.collapse(false);
          const selection=win.getSelection();selection.removeAllRanges();selection.addRange(range);
        }else{
          const proto=el.tagName==='TEXTAREA'?win.HTMLTextAreaElement.prototype:win.HTMLInputElement.prototype;
          check(el.maxLength<0||args.text.length<=el.maxLength,'Превышена длина поля.');
          const old=el.value;
          const setter=Object.getOwnPropertyDescriptor(proto,'value').set;
          setter.call(el,args.text);
          if(args.text&&el.value===''){setter.call(el,old);throw new Error('Формат значения не подходит.')}
        }
        el.dispatchEvent(new win.InputEvent('input',event));dispatch('change');
        const matched=(el.isContentEditable?el.textContent:el.value)===args.text;
        if(!search)return {filled:true,matched};
        if(!submitted&&matched){
          verify();
          check(search===searchForm(el)&&search.action===originalAction,'Поисковая форма изменилась.');
          inCurrentTab(search,'target',()=>win.HTMLFormElement.prototype.requestSubmit.call(search));
        }
        return {filled:true,matched,submitRequested:submitted};
      }finally{if(search)search.removeEventListener('submit',recordSubmit,true)}
    }
    if(args.mode==='press'){
      const key=args.key;
      const form=el.form;
      const init={key,code:key,bubbles:true,composed:true,cancelable:true};
      const submit=key==='Enter'&&args.submit;
      if(submit)check(item.mode==='fill'&&form&&el.tagName==='INPUT','Для отправки нужна однострочная форма.');
      let down,up,submitted=false;
      const record=()=>{submitted=true};
      if(submit)form.addEventListener('submit',record,true);
      try{
        down=el.dispatchEvent(new win.KeyboardEvent('keydown',init));
        up=el.dispatchEvent(new win.KeyboardEvent('keyup',init));
      }finally{if(submit)form.removeEventListener('submit',record,true)}
      if(submitted)return {submitRequested:true};
      if(submit&&down&&up){
        check(el.form===form,'Форма изменилась.');
        verify();
        check(!form.querySelector('input[type=password],input[type=file]'),'Защищённая форма.');
        const action=new URL(form.action,doc.baseURI);
        check(['http:','https:'].includes(action.protocol),'Недоступное действие формы.');
        inCurrentTab(form,'target',()=>win.HTMLFormElement.prototype.requestSubmit.call(form));
        return {submitRequested:true};
      }
      return {keyDispatched:true,handled:!down||!up};
    }
    throw new Error('Неизвестное действие.');
  }catch(e){return {error:e.message}}
}
