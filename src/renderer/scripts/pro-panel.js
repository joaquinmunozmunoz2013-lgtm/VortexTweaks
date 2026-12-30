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
  panel.innerHTML='<div class="pro-head"><div><h3 id="pro-verdict">Sin revisar</h3><p id="pro-summary" role="status">Pulsa «Analizar» para revisar este equipo.</p></div><button type="button" class="primary" id="pro-run">Analizar</button><button type="button" id="pro-export" disabled>Exportar informe</button></div><ul id="pro-items"></ul>'
    +'<div class="pro-compare"><h3>Comparar antes/después</h3><p>Mide el uso real de CPU, RAM y espacio libre de este equipo, antes y después de aplicar un perfil. No mide FPS: lo que notes en un juego depende de tu PC y del juego.</p>'
    +'<div class="pro-compare-actions"><button type="button" id="pro-before" class="primary">Medir ahora (antes)</button><button type="button" id="pro-after" disabled>Medir ahora (después)</button><span id="pro-compare-status" role="status"></span></div>'
    +'<div class="pro-compare-view" id="pro-compare-view" hidden><div class="pro-compare-track" id="pro-compare-track"><div class="pro-compare-layer pro-compare-after"><b>Después</b><ul id="pro-after-stats"></ul></div>'
    +'<div class="pro-compare-clip" id="pro-compare-clip"><div class="pro-compare-layer pro-compare-before" id="pro-compare-inner"><b>Antes</b><ul id="pro-before-stats"></ul></div></div>'
    +'<div class="pro-compare-handle" id="pro-compare-handle" tabindex="0" role="slider" aria-label="Arrastra para comparar antes y después" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><svg class="ni" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg></div></div></div></div>';
  view.append(panel);
  const run=panel.querySelector('#pro-run'),save=panel.querySelector('#pro-export'),list=panel.querySelector('#pro-items'),summary=panel.querySelector('#pro-summary'),verdict=panel.querySelector('#pro-verdict');

  // Comparar antes/después: datos reales de este equipo, con un divisor que se arrastra.
  // El panel «antes» recorta su ancho (overflow:hidden) sobre un contenido de ancho fijo,
  // en vez de clip-path: capturePage no siempre pinta bien el contenido detrás de un clip-path.
  (()=>{
    const beforeBtn=panel.querySelector('#pro-before'),afterBtn=panel.querySelector('#pro-after'),status=panel.querySelector('#pro-compare-status');
    const compareView=panel.querySelector('#pro-compare-view'),track=panel.querySelector('#pro-compare-track'),clip=panel.querySelector('#pro-compare-clip'),inner=panel.querySelector('#pro-compare-inner'),handle=panel.querySelector('#pro-compare-handle');
    const beforeList=panel.querySelector('#pro-before-stats'),afterList=panel.querySelector('#pro-after-stats');
    let before=null,dragging=false;
    const row=(label,value)=>'<li><span>'+label+'</span><b>'+value+'</b></li>';
    const rows=s=>row('CPU',s.cpu+' %')+row('RAM',s.ram+' %')+row('Disco libre',s.freeGB+' GB')+row('Puntuación',s.score+'/100');
    const setPercent=percent=>{
      percent=Math.max(0,Math.min(100,percent));
      const trackWidth=track.getBoundingClientRect().width;
      inner.style.width=trackWidth+'px';
      clip.style.width=percent+'%';
      handle.style.left=percent+'%';
      handle.setAttribute('aria-valuenow',Math.round(percent));
    };
    addEventListener('resize',()=>{if(!compareView.hidden)setPercent(Number(handle.getAttribute('aria-valuenow'))||50);});
    const percentFromClientX=clientX=>{const r=track.getBoundingClientRect();return r.width?(clientX-r.left)/r.width*100:50;};
    handle.onpointerdown=event=>{dragging=true;track.classList.add('dragging');handle.setPointerCapture(event.pointerId);};
    handle.onpointermove=event=>{if(dragging)setPercent(percentFromClientX(event.clientX));};
    handle.onpointerup=event=>{dragging=false;track.classList.remove('dragging');try{handle.releasePointerCapture(event.pointerId);}catch{}};
    handle.onkeydown=event=>{
      const current=Number(handle.getAttribute('aria-valuenow'))||50;
      if(event.key==='ArrowLeft')setPercent(current-5);
      else if(event.key==='ArrowRight')setPercent(current+5);
      else return;
      event.preventDefault();
    };
    beforeBtn.onclick=async()=>{
      before=await window.ut.stats();
      beforeList.innerHTML=rows(before);
      afterBtn.disabled=false;
      status.textContent='Antes medido a las '+new Date().toLocaleTimeString('es');
    };
    afterBtn.onclick=async()=>{
      const after=await window.ut.stats();
      afterList.innerHTML=rows(after);
      compareView.hidden=false;
      setPercent(50);
      status.textContent='Comparando con este equipo tal cual está ahora.';
    };
  })();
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
