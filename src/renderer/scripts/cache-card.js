// Limpieza de cachés de programas: analizar, marcar y borrar (la confirmación la pide la app).
(()=>{
  const view=document.getElementById('cleanup');
  if(!view)return;
  const card=document.createElement('div');
  card.className='card info';
  card.innerHTML='<h3>Cachés de programas</h3><p class="muted">Navegadores, Discord, gráficos, miniaturas e informes de errores. No toca contraseñas, cookies ni historial.</p><div class="actions"><button type="button" id="cache-scan">Analizar</button><button type="button" id="cache-clean" disabled>Borrar seleccionadas</button></div><p id="cache-status" role="status"></p><ul id="cache-results"></ul>';
  view.append(card);
  const scanButton=card.querySelector('#cache-scan'),cleanButton=card.querySelector('#cache-clean'),status=card.querySelector('#cache-status'),list=card.querySelector('#cache-results');
  const size=bytes=>(bytes/1e6).toFixed(1)+' MB';
  const selected=()=>[...list.querySelectorAll('input:checked')].map(input=>input.value);
  list.onchange=()=>{cleanButton.disabled=!selected().length;};

  async function scan(){
    status.textContent='Analizando…';list.replaceChildren();cleanButton.disabled=true;
    const found=await window.ut.scanCaches();
    status.textContent=found.length?'Marca lo que quieras borrar. Total: '+size(found.reduce((sum,c)=>sum+c.bytes,0)):'No hay cachés que borrar.';
    list.replaceChildren(...found.map(cache=>{
      const item=document.createElement('li'),label=document.createElement('label'),box=document.createElement('input');
      box.type='checkbox';box.value=cache.id;
      label.append(box,' '+cache.name+' · '+size(cache.bytes));
      item.append(label);
      return item;
    }));
  }
  const guard=action=>async()=>{
    scanButton.disabled=true;cleanButton.disabled=true;
    try{await action();}catch(error){status.textContent=error.message;}
    finally{scanButton.disabled=false;}
  };
  scanButton.onclick=guard(scan);
  cleanButton.onclick=guard(async()=>{
    const {message}=await window.ut.cleanCaches(selected());
    await scan();
    window.toast(message);
  });
})();
