(() => {
  const home=document.getElementById('home');
  const panels=document.createElement('div');
  panels.className='home-tools-grid';
  panels.innerHTML='<article class="card info"><div class="home-tools-heading"><h3>Accesos rápidos</h3></div><div id="home-shortcuts" class="actions"></div><details class="home-shortcut-options"><summary>Personalizar accesos</summary><div id="home-shortcut-options"></div></details></article><article class="card info"><div class="home-tools-heading"><h3>Mayor consumo de RAM</h3><button id="home-process-refresh" type="button">Actualizar</button></div><p class="muted">Procesos de aplicaciones ordenados por memoria utilizada.</p><ul id="home-process-list" aria-live="polite"></ul></article><article class="card info"><div class="home-tools-heading"><h3>Últimos cambios</h3><button id="home-history-refresh" type="button">Actualizar</button></div><ul id="home-recent-list" aria-live="polite"></ul><div class="actions"><button id="home-history-open" type="button">Ver historial completo</button><button id="home-last-undo" type="button">Deshacer último cambio</button></div></article>';
  home.querySelector('.chart-card').after(panels);
  const shortcuts=[
    ['optimize','Optimizar',()=>openOptimization()],
    ['cleanup','Limpieza',()=>document.querySelector('[data-v="cleanup"]').click()],
    ['check','Panel profesional',()=>document.querySelector('[data-v="check"]').click()],
    ['uninstall','Desinstalar aplicaciones',()=>document.querySelector('[data-v="uninstall"]').click()],
    ['memory','Procesos',()=>openPlanSection('performance','mem')],
    ['backup','Copias guardadas',()=>{const button=document.getElementById('backup-list');button.focus();button.click();}]
  ];
  let selected;
  try{selected=JSON.parse(localStorage.getItem('vortex-home-shortcuts'));}
  catch{selected=null;}
  if(!Array.isArray(selected))selected=['optimize','cleanup','check'];
  selected=selected.filter(id=>shortcuts.some(item=>item[0]===id));
  function renderShortcuts(){
    const list=document.getElementById('home-shortcuts');
    list.replaceChildren();
    for(const [id,label,action] of shortcuts){
      if(!selected.includes(id))continue;
      const button=document.createElement('button');
      button.type='button';button.textContent=label;button.onclick=action;
      list.append(button);
    }
    if(!selected.length)list.textContent='Elige tus accesos en Personalizar accesos.';
  }
  for(const [id,label] of shortcuts){
    const wrapper=document.createElement('label');
    const checkbox=document.createElement('input');
    checkbox.type='checkbox';checkbox.checked=selected.includes(id);
    checkbox.onchange=()=>{
      selected=checkbox.checked?[...selected,id]:selected.filter(value=>value!==id);
      localStorage.setItem('vortex-home-shortcuts',JSON.stringify(selected));
      renderShortcuts();
    };
    wrapper.append(checkbox,document.createTextNode(label));
    document.getElementById('home-shortcut-options').append(wrapper);
  }
  renderShortcuts();
  let busy=false;
  async function refresh(){
    if(busy||!visibleUi()||home.hidden||document.body.classList.contains('streamer-mode'))return;
    busy=true;
    const buttons=['home-process-refresh','home-history-refresh'].map(id=>document.getElementById(id));
    buttons.forEach(button=>button.disabled=true);
    try{
      const results=await Promise.allSettled([ut.processes(),ut.history(),ut.profileState()]);
      if(home.hidden||document.body.classList.contains('streamer-mode'))return;
      const processes=document.getElementById('home-process-list');
      const recent=document.getElementById('home-recent-list');
      if(results[0].status==='fulfilled'){
        const apps=results[0].value.slice(0,5);
        processes.replaceChildren(...(apps.length?apps.map(app=>row(app.name+' · '+app.mb+' MB')):[row('No hay procesos disponibles.')]));
      }else processes.replaceChildren(row('No se pudo consultar el consumo.'));
      if(results[1].status==='fulfilled'){
        const entries=results[1].value.slice(0,4);
        recent.replaceChildren(...(entries.length?entries.map(entry=>{
          const item=document.createElement('li');
          const title=document.createElement('strong');
          title.textContent=entry.action;
          const date=document.createElement('time');
          date.dateTime=entry.date;
          date.textContent=new Date(entry.date).toLocaleString(document.documentElement.lang);
          const detail=document.createElement('span');
          detail.textContent=entry.result;
          item.append(title,date,detail);
          return item;
        }):[row('Aún no hay acciones registradas.')]));
      }else recent.replaceChildren(row('No se pudo consultar el historial.'));
      document.getElementById('home-last-undo').disabled=results[2].status!=='fulfilled'||!results[2].value.active.length;
    }finally{busy=false;buttons.forEach(button=>button.disabled=false);}
  }
  document.getElementById('home-process-refresh').onclick=refresh;
  document.getElementById('home-history-refresh').onclick=refresh;
  document.getElementById('home-history-open').onclick=()=>openPlanSection('system','log');
  document.getElementById('home-last-undo').onclick=async()=>{
    const button=document.getElementById('home-last-undo');
    button.disabled=true;
    try{await execute('Deshacer último cambio',ut.undo);}
    finally{await refresh();}
  };
  const privacyObserver=new MutationObserver(()=>{
    if(document.body.classList.contains('streamer-mode')){
      document.getElementById('home-process-list').replaceChildren();
      document.getElementById('home-recent-list').replaceChildren();
      panels.hidden=true;
    }else{panels.hidden=false;refresh();}
  });
  privacyObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
  if(document.body.classList.contains('streamer-mode'))panels.hidden=true;
  document.querySelector('[data-v="home"]').addEventListener('click',refresh);
  refresh();
  setInterval(refresh,15000);
})();