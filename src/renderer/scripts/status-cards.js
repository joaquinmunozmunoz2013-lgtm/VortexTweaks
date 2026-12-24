// Tarjetas de estado en Inicio: discos, batería, pantalla, seguridad y Windows.
(()=>{
  const chart=document.querySelector('#home .chart-card');
  if(!chart)return;
  const section=document.createElement('div');
  section.className='card info';
  section.innerHTML='<div class="status-head"><h3>Estado del equipo</h3><button type="button" id="status-refresh">Actualizar</button></div><div id="status-grid" class="status-grid" aria-live="polite"><p class="muted">Consultando…</p></div><div class="actions"><button type="button" data-tool="windowsupdate">Windows Update</button><button type="button" data-tool="windowssecurity">Seguridad de Windows</button></div>';
  chart.before(section);

  const element=(tag,text,className)=>{const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;return node;};
  const tile=(title,...children)=>{const node=element('div','','status-tile');node.append(element('h4',title),...children);return node;};
  // Mismos GB que la casilla «Disco libre» de arriba.
  const gb=bytes=>Math.round(bytes/1e9)+' GB';
  const state=(label,value,good,bad)=>element('p',label+': '+(value===null?'no disponible':value?good:bad),value===false?'status-warn':'');

  async function refresh(){
    const button=section.querySelector('#status-refresh'),grid=section.querySelector('#status-grid');
    button.disabled=true;
    try{
      const s=await window.ut.pcStatus();
      const tiles=s.drives.map(drive=>{
        const bar=document.createElement('progress');
        bar.max=drive.total;bar.value=drive.total-drive.free;bar.setAttribute('aria-label','Espacio usado en '+drive.letter+':');
        return tile('Disco '+drive.letter+':',element('strong',gb(drive.free)+' libres'),bar,element('p','de '+gb(drive.total),'muted'));
      });
      const ram=s.memory;
      tiles.push(tile('Memoria',element('strong',(ram.used/1e9).toFixed(1)+' GB en uso'),Object.assign(document.createElement('progress'),{max:ram.total,value:ram.used}),element('p','de '+(ram.total/1e9).toFixed(1)+' GB','muted')));
      tiles.push(tile('Gráfica',element('strong',s.gpu===null?'—':s.gpu+' %'),element('p',s.gpu===null?'Windows no da este dato':'Uso de la GPU ahora','muted')));
      const link=s.connection;
      tiles.push(tile('Conexión',element('strong',link.ms===null?'—':link.ms+' ms'),element('p',link.ms===null?'Ping no disponible':'Ping a internet','muted'),...(link.wifi?[element('p','Wi-Fi: '+link.wifi,'muted')]:[])));
      if(s.startupApps!==null)tiles.push(tile('Arranque',element('strong',s.startupApps+(s.startupApps===1?' programa':' programas')),element('p','Se abren al iniciar Windows','muted')));
      if(s.lastUpdate){
        const days=Math.floor((Date.now()-new Date(s.lastUpdate+'T00:00:00'))/864e5);
        tiles.push(tile('Windows Update',element('strong',new Date(s.lastUpdate+'T00:00:00').toLocaleDateString('es')),element('p',days>45?'Hace '+days+' días: busca actualizaciones':'Última actualización instalada',days>45?'status-warn':'muted')));
      }
      if(s.recycleBin)tiles.push(tile('Papelera',element('strong',s.recycleBin.items?(s.recycleBin.bytes/1e6).toFixed(1)+' MB':'Vacía'),element('p',s.recycleBin.items+(s.recycleBin.items===1?' elemento':' elementos'),'muted')));
      if(s.battery)tiles.push(tile('Batería',element('strong',s.battery.percent+' %'),element('p',s.battery.charging?'Con cargador':'Usando batería','muted')));
      for(const screen of s.displays)tiles.push(tile('Pantalla',element('strong',screen.hz?screen.hz+' Hz':'—'),element('p',screen.width+' × '+screen.height+' · escala '+screen.scale+' %','muted')));
      const av=s.antivirus;
      tiles.push(tile('Seguridad',
        element('p',av?'Antivirus: '+av.name+(av.on?(av.old?' (sin actualizar)':' activo'):' desactivado'):'Antivirus: no disponible',av&&(!av.on||av.old)?'status-warn':''),
        state('Firewall',s.firewall,'activo','desactivado en algún perfil'),
        element('p',s.restart?'Hay un reinicio pendiente':'Sin reinicios pendientes',s.restart?'status-warn':'')));
      tiles.push(tile('Windows',element('strong',s.windows.name),element('p','Compilación '+s.windows.build,'muted')));
      grid.replaceChildren(...tiles);
    }catch(error){grid.replaceChildren(element('p','No se pudo consultar el estado.','muted'));window.toast(error.message);}
    finally{button.disabled=false;}
  }
  section.querySelector('#status-refresh').onclick=refresh;
  section.querySelectorAll('[data-tool]').forEach(button=>button.onclick=async()=>{
    try{window.toast((await window.ut.openTool(button.dataset.tool)).message);}catch(error){window.toast(error.message);}
  });
  setTimeout(refresh,1500);
})();
