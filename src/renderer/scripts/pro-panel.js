// Panel profesional: sustituye al chequeo básico.
(()=>{
  const view=document.getElementById('check');
  if(!view)return;
  view.querySelector('#check-run')?.closest('.card')?.setAttribute('hidden','');
  view.querySelector('.intro h2').textContent='Panel profesional';
  view.querySelector('.intro p').textContent='Seguridad, Windows, disco, memoria y drivers en una sola revisión.';
  const nav=document.querySelector('.sidebar [data-v="check"]');
  if(nav)nav.title='Panel profesional';

  const panel=document.createElement('div');
  panel.className='pro';
  panel.innerHTML='<div class="pro-head"><div><h3 id="pro-verdict">Sin revisar</h3><p id="pro-summary" role="status">Pulsa «Analizar» para revisar este equipo.</p></div><button type="button" class="primary" id="pro-run">Analizar</button><button type="button" id="pro-export" disabled>Exportar informe</button></div><ul id="pro-items"></ul>';
  view.append(panel);
  const run=panel.querySelector('#pro-run'),save=panel.querySelector('#pro-export'),list=panel.querySelector('#pro-items'),summary=panel.querySelector('#pro-summary'),verdict=panel.querySelector('#pro-verdict');
  const LABEL={ok:'Bien',warn:'Revisar',bad:'Urgente',unknown:'Sin datos'};
  const GO={
    cleanup:['Limpiar',()=>openPlanSection('network','cleanup')],
    memory:['Ver procesos',()=>openPlanSection('performance','mem')],
    drivers:['Ver drivers',()=>openPlanSection('system','system')],
    security:['Abrir Seguridad',()=>window.ut.openWindowsPage('security')],
    update:['Abrir Windows Update',()=>window.ut.openWindowsPage('update')]
  };
  const make=(tag,text,className='')=>Object.assign(document.createElement(tag),{textContent:text,className});

  run.onclick=async()=>{
    run.disabled=true;save.disabled=true;
    summary.textContent='Analizando… tarda unos segundos.';
    try{
      const report=await window.ut.proReport();
      verdict.textContent=report.verdict;summary.textContent=report.summary;
      list.replaceChildren(...report.items.map(item=>{
        const li=make('li','',item.state),text=make('div','','pro-text');
        text.append(make('strong',item.title),make('span',item.area+' · '+item.detail));
        li.append(make('span',LABEL[item.state],'pro-state'),text);
        if(item.go){const button=make('button',GO[item.go][0]);button.type='button';button.onclick=GO[item.go][1];li.append(button);}
        return li;
      }));
      save.disabled=false;
    }catch(error){summary.textContent=error.message.replace(/^.*Error: /,'');}
    run.disabled=false;
  };
  save.onclick=async()=>{
    try{const {message}=await window.ut.proExport();window.toast(message);}
    catch(error){summary.textContent=error.message.replace(/^.*Error: /,'');}
  };
})();
