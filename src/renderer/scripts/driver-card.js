// Drivers: buscar los que faltan o tienen versión nueva e instalarlos (la confirmación la pide la app).
(()=>{
  const view=document.getElementById('system');
  if(!view)return;
  const card=document.createElement('div');
  card.className='card info';
  card.innerHTML='<h3>Drivers</h3><p class="muted">Busca dispositivos sin driver y versiones nuevas en Windows Update. Para la tarjeta gráfica, el fabricante suele tener una más nueva.</p><div class="actions"><button type="button" id="driver-scan">Buscar drivers</button><button type="button" id="driver-open">Abrir Windows Update</button></div><p id="driver-status" role="status"></p><ul id="driver-results"></ul>';
  view.prepend(card);
  const scanButton=card.querySelector('#driver-scan'),status=card.querySelector('#driver-status'),list=card.querySelector('#driver-results');
  const busy=on=>{for(const button of card.querySelectorAll('button:not(#driver-open)'))button.disabled=on;};
  const row=(text,button)=>{const item=document.createElement('li');item.append(text+' ');if(button)item.append(button);return item;};

  async function scan(){
    status.textContent='Revisando dispositivos…';list.replaceChildren();
    const missing=await window.ut.missingDrivers();
    list.replaceChildren(...missing.map(d=>row('⚠ '+d.name+': '+d.problem+'.')));
    const summary=missing.length?missing.length+' con problema. ':'No falta ningún driver. ';
    status.textContent=summary+'Buscando versiones nuevas en Windows Update; puede tardar casi una hora. Deja la app abierta.';
    let updates;
    try{updates=await window.ut.driverUpdates();}
    catch{status.textContent=summary+'Windows Update no respondió. Usa «Abrir Windows Update».';return;}
    for(const update of updates){
      const button=document.createElement('button');
      button.type='button';button.textContent='Descargar e instalar';
      button.onclick=guard(async()=>{
        status.textContent='Instalando… no apagues el PC.';
        status.textContent=(await window.ut.installDriver(update.id)).message;
      });
      list.append(row((/firmware/i.test(update.name)?'⚠ Firmware: instálalo con el cargador puesto y sin apagar. ':'')+update.name+' · '+update.date+' · '+(update.bytes/1e6).toFixed(0)+' MB',button));
    }
    status.textContent=summary+updates.length+' con versión nueva en Windows Update.';
  }
  function guard(action){
    return async()=>{
      busy(true);
      try{await action();}catch(error){status.textContent=error.message.replace(/^.*Error: /,'');}
      finally{busy(false);}
    };
  }
  scanButton.onclick=guard(scan);
  card.querySelector('#driver-open').onclick=()=>window.ut.openDriverSettings();
})();
