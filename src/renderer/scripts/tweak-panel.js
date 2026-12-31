// Ventana de detalle de un ajuste: qué cambia, cuándo ayuda, cómo se deshace y la prueba de 10 minutos.
(()=>{
  const make=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text)el.textContent=text;return el;};
  const STATES={change:'Cambiará',same:'Ya está así',run:'Se ejecutará',unknown:'No se pudo comprobar'};
  const panel=make('dialog','tweak-panel');
  panel.setAttribute('aria-labelledby','tweak-panel-title');
  document.body.append(panel);
  let card=null,trials={},timer=0,working=false;

  const nameOf=node=>node.querySelector('h3').textContent;
  const left=end=>{const s=Math.max(0,Math.ceil((end-Date.now())/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  const value=v=>v===null||v===undefined?'sin definir':String(v);

  function tags(){
    document.querySelectorAll('.grid:not(#profile-grid)>.tweak').forEach(node=>{
      const end=trials[nameOf(node)];
      let tag=node.querySelector('.trial-tag');
      if(!end){tag?.remove();return;}
      if(!tag)node.querySelector('.tweak-title').after(tag=make('span','trial-tag'));
      tag.textContent='A prueba · quedan '+left(end);
    });
    const clock=panel.querySelector('.trial-clock');
    if(clock&&card&&trials[nameOf(card)])clock.textContent='Quedan '+left(trials[nameOf(card)]);
  }
  window.showTrials=next=>{
    const before=card&&trials[nameOf(card)];
    trials=next||{};
    clearInterval(timer);
    if(Object.keys(trials).length)timer=setInterval(()=>{if(!document.hidden)tags();},1000);
    tags();
    if(panel.open&&!working&&before!==trials[nameOf(card)])render();
  };

  async function run(action,requested){
    const name=nameOf(card),target=card;
    let failed='';
    working=true;
    panel.querySelectorAll('.tweak-panel-actions button').forEach(b=>b.disabled=true);
    await execute(name,async()=>{
      try{
        const response=await action(name);
        failed=(response.results||[]).filter(r=>!r.ok).map(r=>r.label+(r.note?': '+r.note:'')).join('. ');
        return response;
      }catch(error){failed=error.message.replace(/^.*Error: /,'');throw error;}
    },requested);
    await syncProfiles().catch(()=>{});
    working=false;
    if(panel.open&&card===target)render(failed&&'No se completó. '+failed,true);
  }

  function render(message='',focusAction=false){
    const name=nameOf(card),power=card.querySelector('.power-switch'),on=power?.getAttribute('aria-checked')==='true',end=trials[name];
    const impact=card.querySelector('.impact');
    panel.style.setProperty('--category',getComputedStyle(card).getPropertyValue('--category'));

    const head=make('header'),close=make('button','tweak-panel-close','✕'),title=make('h2','',name);
    title.id='tweak-panel-title';title.tabIndex=-1;
    close.type='button';close.setAttribute('aria-label','Cerrar');close.onclick=()=>panel.close();
    const icon=card.querySelector('.icon').cloneNode(true);
    head.append(icon,title,close);

    const body=make('div','tweak-panel-body');
    body.append(make('p','tweak-panel-lead',card.querySelector('p').textContent));
    const section=(heading,...nodes)=>{const s=make('section');s.append(make('h3','',heading),...nodes);body.append(s);return s;};
    const detail=card.querySelector('.tweak-detail').textContent;
    if(detail)section(card.dataset.gain?'Cuándo ayuda':'Ten en cuenta',make('p','',detail.replace(/^Rendimiento: /,'')));
    // Sin una explicación propia solo se muestra el nivel.
    section('Impacto',make('strong',impact.className,impact.textContent),...(/^Requiere revisar/.test(impact.title)?[]:[make('p','',impact.title)]));
    const changes=make('ul','tweak-panel-changes');
    changes.append(make('li','','Comprobando…'));
    section('Qué cambia',changes);
    if(power)section('Cómo se deshace',make('p','','Apaga el ajuste y Windows vuelve al valor que tenía antes de activarlo.'));

    const actions=make('footer','tweak-panel-actions'),status=make('p','tweak-panel-status',message);
    status.setAttribute('role','status');
    const button=(label,primary,action)=>{const b=make('button',primary?'primary':'',label);b.type='button';b.onclick=action;actions.append(b);return b;};
    if(!power)button('Ejecutar',true,()=>run(n=>ut.toggleButton(n)));
    else if(end){
      actions.append(make('p','trial-clock','Quedan '+left(end)));
      button('Conservar',true,async()=>{
        try{await ut.keepTrial(name);toast('El ajuste queda activo.',name,'success');}
        catch(error){toast(error.message.replace(/^.*Error: /,''),name,'warning');}
        await syncProfiles().catch(()=>{});
        if(panel.open)render('',true);
      });
      button('Deshacer ahora',false,()=>run(n=>ut.toggleButton(n),false));
    }else if(on)button('Apagar',false,()=>run(n=>ut.toggleButton(n),false));
    else{
      button('Activar',true,()=>run(n=>ut.toggleButton(n),true));
      button('Probar 10 minutos',false,()=>run(n=>ut.startTrial(n),true));
      actions.append(make('p','tweak-panel-hint','La prueba se deshace sola si no pulsas Conservar, o si cierras la app.'));
    }
    panel.replaceChildren(head,body,status,actions);
    if(focusAction)actions.querySelector('button')?.focus();

    const shown=card;
    ut.previewTweak(name).then(list=>{
      if(card!==shown||!changes.isConnected)return;
      changes.replaceChildren(...list.map(({label,state,values=[]})=>{
        const item=make('li');
        item.append(make('span','',label),make('small','',on&&state==='same'?'Activo':STATES[state]));
        if(values.length){
          const more=make('details'),dl=make('dl');
          more.append(make('summary','','Detalle técnico'),dl);
          for(const v of values)dl.append(make('dt','',v.where),make('dd','','Ahora: '+value(v.now)+'. '+(v.before===undefined?'Pasará a: '+value(v.next):'Antes: '+value(v.before))));
          item.append(more);
        }
        return item;
      }));
    }).catch(()=>{if(changes.isConnected)changes.replaceChildren(make('li','','No se pudo comprobar el estado actual.'));});
  }

  function open(target){
    card=target;
    render();
    if(!panel.open)panel.showModal();
    panel.querySelector('h2').focus();
  }
  panel.addEventListener('click',event=>{if(event.target===panel)panel.close();});
  panel.addEventListener('close',()=>{card?.querySelector('.tweak-open')?.focus({preventScroll:true});});
  document.querySelector('main').addEventListener('click',event=>{
    const target=event.target.closest('.grid:not(#profile-grid)>.tweak');
    if(!target||!target.querySelector('.tweak-open'))return;
    if(event.target.closest('button:not(.tweak-open),.impact'))return;
    open(target);
  });
  window.openTweakPanel=open;
})();
